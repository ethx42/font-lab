import { defsOf, featureCode, isStatic, kernGroups, type Check, type FontIR, type Project } from '@lab/engine'
import { sayBroken, type Broken } from '@lab/lettering'
import { HttpError, badRequest } from './errors'
import { previewKey } from './preview'
import { releasable } from './release'
import type { Vet } from './store'
import { FeaturesError, OverLimit, WorkerError, WorkerLost, type Worker } from './worker'

/** `inside`: the compiler reads the code and then breaks, and `detail` is of its own insides. `over`: it takes more than it may. */
type Problem = Broken & { inside?: true; over?: true }

const codeOf = (p: Project) => p.features?.extra?.trim() ?? ''

const namesClasses = (p: Project) => /@K[LR]_/.test(codeOf(p))
/** A release makes a variable font too, and it does not take all that a static one does. */
const isVariable = (p: Project) => p.masters.length > 1 && p.axes.length > 0 && !isStatic(p)

/**
 * All that decides whether the feature code of a project compiles, '' when it has none: that code, what the lab writes before it, the letters it can name, and whether there is a variable font.
 * The classes of the kerning are there or not by how the letters are drawn, so code that names them depends on everything.
 */
const basisOf = (p: Project) => {
  if (!codeOf(p)) return ''
  const q = releasable(p), defs = defsOf(q)
  return new Bun.CryptoHasher('sha256').update(JSON.stringify([featureCode(q, defs), defs.map((d) => d.name), isVariable(q), namesClasses(p) && previewKey(q, {})])).digest('hex')
}

/** A font with the letters of the project and none of their drawings, which no feature code reads: it breaks where a release would, in a small part of the time. */
export const hollowIR = (p: Project, kerned: boolean): FontIR => {
  const defs = defsOf(p), names = defs.map((d) => d.name).filter((n) => n !== '.notdef'), glyphOrder = ['.notdef', ...names]
  const glyphs = Object.fromEntries(glyphOrder.map((n) => [n, { advance: 500, contours: [] }]))
  const master = (wght: number) => ({ name: `${wght}`, style: 'Regular', weightClass: 400, location: { wght }, italic: false, glyphs, kerning: kerned ? [[names[0], names[0], 0] as [string, string, number]] : [] })
  return {
    family: 'Check', version: '1.000', upm: 1000, metrics: { ascender: 800, descender: -200, xHeight: 500, capHeight: 700, stem: 80 }, glyphOrder, cmap: { 32: names[0] },
    kernClasses: kernGroups(defs), features: featureCode(p, defs), instances: [],
    ...(isVariable(p) ? { axes: [{ tag: 'wght', name: 'Weight', min: 0, default: 0, max: 1 }], masters: [master(0), master(1)] } : { axes: [], masters: [master(0)] }),
  }
}

const HEAVY = 'necesitan demasiado tiempo o demasiada memoria para compilar. Suele deberse a sustituciones con clases muy grandes.'
const whyOf = (x: Problem) => x.over ? HEAVY : x.inside ? 'el compilador entiende su código, pero no puede hacer la tipografía con él. Suele ser un número demasiado grande o algo que una fuente variable no admite.' : sayBroken(x)
const refusalFor = (x: Problem) => x.over ? `Con esta propuesta la vista previa y el release se quedarían parados: sus funciones OpenType ${HEAVY} Recházala y pide otra con menos combinaciones.`
  : `Con esta propuesta la tipografía se quedaría sin vista previa ni release. Sus funciones OpenType no compilarían: ${whyOf(x)} Recházala y pide otra que lo corrija.`
const whereOf = (x: Problem) => x.over ? 'They take the compiler too much time or memory: a rule with large classes one after another is written out in every combination. Use smaller classes or shorter rules.'
  : x.inside ? `The compiler reads the code but cannot build the font with it (${x.detail}). It is usually a number out of range, or something that a variable font cannot carry.`
  : `${x.line ? `Line ${x.line} of the code` : 'The compiler says'}: ${x.detail}.`

/** No answer in the time there is. */
class Late extends Error {}
const isLate = (e: unknown) => e instanceof Late || (e instanceof HttpError && e.what === 'timed-out')
const unknownWhy = (e: unknown) => isLate(e) ? 'El laboratorio va lento o está ocupado con otra comprobación. Vuelve a intentarlo en un momento.'
  : e instanceof HttpError ? e.message : e instanceof WorkerLost ? 'El compilador se cerró. Vuelve a intentarlo.' : 'El compilador falló. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.'
/** The compiler gave no answer, which is no verdict on the code. */
const unanswered = (e: unknown, accepting: boolean) => {
  if (!(e instanceof HttpError || e instanceof Late)) console.error(e)
  const why = unknownWhy(e), late = isLate(e), again = late || e instanceof WorkerLost
  const said = accepting ? `No se pudo comprobar si las funciones OpenType de la propuesta compilan. ${why}`
    : `The lab could not check whether the OpenType features compile, so this change was not proposed or applied. ${again ? 'Call it again in a moment.' : `Tell the user why, in the words of the lab: ${why}`}`
  return late ? new HttpError(503, said, 'busy') : e instanceof HttpError ? e.saying(said) : new HttpError(503, said, { code: 'work-failed', again })
}

/**
 * Whether the feature code of a project compiles, asked of the compiler itself: `worker`, which has limits and serves nobody else. Any other failure is thrown: it says nothing of the code.
 * `drawKerned`: whether the project has any kerning.
 */
export const createFeatures = (worker: Pick<Worker, 'request'>, drawKerned: (p: Project) => Promise<boolean>) => {
  const ask = async (p: Project): Promise<Problem | null> => {
    const q = releasable(p), ir = hollowIR(q, namesClasses(q) && (await drawKerned(q)))
    const compile = (features: string) => worker.request('check_features', { ir: { ...ir, features } })
    // it starts now if it had not, and that time is not the code's
    await worker.request('ping')
    try {
      await compile(ir.features!)
      return null
    } catch (e) {
      if (e instanceof OverLimit) return { detail: e.message, over: true }
      if (e instanceof FeaturesError) return e.in(q.features.extra)
      // some code gets through the reading and breaks the font later: it is to blame when the compiler takes the font without it
      const said = e instanceof WorkerError && !(e instanceof WorkerLost) && /^check_features: (.+)/s.exec(e.message)?.[1]
      if (!said) throw e
      if (/^MemoryError/.test(said)) return { detail: said, over: true }
      if (!(await compile(featureCode({ ...q, features: { ...q.features, extra: '' } })).then(() => true, () => false))) throw e
      return { detail: said.split(/\s+/).join(' ').slice(0, 300), inside: true }
    }
  }

  const answers = new Map<string, Promise<Problem | null>>()
  const problemOf = (p: Project, basis = basisOf(p)): Promise<Problem | null> => {
    if (!basis) return Promise.resolve(null)
    const known = answers.get(basis)
    if (known) return known
    const answer = ask(p)
    answers.set(basis, answer)
    answer.catch(() => answers.delete(basis))
    if (answers.size > 64) answers.delete(answers.keys().next().value!)
    return answer
  }

  const vet: Vet = {
    basis: (from, to) => { const [was, is] = [basisOf(from), basisOf(to)]; return was === is ? '' : `${was} ${is}` },
    check: async (from, to, accepting, until = Infinity) => {
      const inTime = (p: Project) => { const answer = problemOf(p); return until === Infinity ? answer : Promise.race([answer, Bun.sleep(Math.max(0, until - performance.now())).then(() => { throw new Late('no answer in time') })]) }
      const same = codeOf(from) === codeOf(to)
      let problem: Problem | null
      try {
        problem = await inTime(to)
        // broken before is not the doing of this change: run_checks tells of it
        if (!problem || (same && (await inTime(from)))) return
      } catch (e) {
        if (!same) throw unanswered(e, accepting)
        return console.warn(`[font-lab] OpenType features not checked: ${e instanceof Error ? e.message : e}`)
      }
      if (accepting) throw new HttpError(409, refusalFor(problem))
      const where = whereOf(problem)
      throw badRequest(same
        ? `This change would leave the OpenType features of the font not compiling, so it was not proposed or applied. ${where} Keep the glyphs that they name, or change the features first with set_features and send this once the designer accepts it.`
        : `The OpenType features would not compile, so this change was not proposed or applied. ${where} Fix the code and send it whole again. It is AFDKO .fea syntax: every statement ends in ";" (the line given is where the reading stopped, so the fault may be just before it) and every block with its own tag ("} liga;"). include() is not allowed. It can only name glyphs that the font has: get_project lists them under "glyphs", and one still in a proposal counts once it is accepted. For restore, choose a revision whose features compile.`)
    },
  }

  /** The same as a check, to go with the others. */
  const checkOf = (p: Project): Promise<Check | null> => problemOf(p).then(
    (problem) => problem && { id: 'features-compile', severity: 'error', title: 'Las funciones OpenType no compilan', detail: whyOf(problem), fix: 'Corrige su código: mientras siga así no hay vista previa ni release.' },
    (e) => ({ id: 'features-compile', severity: 'warn', title: 'No se pudo comprobar si las funciones OpenType compilan', detail: unknownWhy(e) }),
  )

  return { vet, checkOf }
}

export type Features = ReturnType<typeof createFeatures>
