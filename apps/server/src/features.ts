import { defsOf, featureCode, type Check, type Project } from '@lab/engine'
import { HttpError, badRequest } from './errors'
import { parseLocation, previewKey, type Preview } from './preview'
import { releasable } from './release'
import type { Vet } from './store'
import { FeaturesError, WorkerError, WorkerLost } from './worker'

/** Why the feature code of a project does not compile, as the compiler tells it. `line`: of that code, from 1. `glyphs`: those it names and the font does not have. */
type Problem = { detail: string; line?: number; glyphs?: string[] }

const codeOf = (p: Project) => p.features?.extra?.trim() ?? ''

/**
 * All that decides whether the feature code of a project compiles, '' when it has none: that code, what the lab writes before it, and the letters it can name.
 * The classes of the kerning are there or not by how the letters are drawn, so code that names them depends on everything.
 */
const basisOf = (p: Project) => {
  if (!codeOf(p)) return ''
  const q = releasable(p), defs = defsOf(q)
  return new Bun.CryptoHasher('sha256').update(JSON.stringify([featureCode(q, defs), defs.map((d) => d.name), /@K[LR]_/.test(codeOf(p)) && previewKey(q, {})])).digest('hex')
}

const problemIn = (p: Project, { detail, below }: { detail: string; below: number | null }): Problem => {
  const line = below === null ? 0 : p.features.extra.split('\n').length - below, glyphs = /missing from the glyph set: (.+)/.exec(detail)?.[1].split(' ')
  return { detail, ...(line > 0 && { line }), ...(glyphs && { glyphs }) }
}

const NAMED = 30
const whyOf = ({ detail, line, glyphs }: Problem) =>
  `${line ? `en la línea ${line} de su código, ` : ''}${glyphs ? `nombran glifos que la tipografía no tiene: ${glyphs.slice(0, NAMED).join(' ')}${glyphs.length > NAMED ? '…' : ''}` : `el compilador dice «${detail}»`}.`

const unknownWhy = (e: unknown) => (e instanceof HttpError ? e.message : e instanceof WorkerLost ? 'El compilador se cerró. Vuelve a intentarlo.' : 'El compilador falló. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.')
/** The compiler gave no answer, which is no verdict on the code. */
const unanswered = (e: unknown, accepting: boolean) => {
  if (!(e instanceof HttpError)) console.error(e)
  const why = unknownWhy(e), again = e instanceof WorkerLost
  const said = accepting ? `No se pudo comprobar si las funciones OpenType de la propuesta compilan. ${why}`
    : `The lab could not check whether the OpenType features compile, so this change was not proposed or applied. ${again ? 'Call it again in a moment.' : `Tell the user why, in the words of the lab: ${why}`}`
  return e instanceof HttpError ? e.saying(said) : new HttpError(503, said, { code: 'work-failed', again })
}

/** Whether the feature code of a project compiles, asked of the compiler itself. Any other failure is thrown: it says nothing of the code. */
export const createFeatures = (preview: Preview) => {
  const compile = (p: Project) => preview.get(p, parseLocation(p, undefined))
  const ask = async (p: Project): Promise<Problem | null> => {
    const q = releasable(p)
    try {
      await compile(q)
      return null
    } catch (e) {
      if (e instanceof FeaturesError) return problemIn(q, e)
      // some code gets through the reading and breaks the font later: it is to blame when the compiler takes the font without it. A drawing that fails is not
      const said = e instanceof WorkerError && !(e instanceof WorkerLost) && /^compile_preview: (.+)/s.exec(e.message)?.[1]
      if (!said || !(await compile({ ...q, features: { ...q.features, extra: '' } }).then(() => true, () => false))) throw e
      return { detail: said.slice(0, 300) }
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
    check: async (from, to, accepting) => {
      const same = codeOf(from) === codeOf(to)
      let problem: Problem | null
      try {
        problem = await problemOf(to)
        // broken before is not the doing of this change: run_checks tells of it
        if (!problem || (same && (await problemOf(from)))) return
      } catch (e) {
        if (!same) throw unanswered(e, accepting)
        return console.warn(`[font-lab] OpenType features not checked: ${e instanceof Error ? e.message : e}`)
      }
      if (accepting) throw new HttpError(409, `Con esta propuesta la tipografía se quedaría sin vista previa ni release. Sus funciones OpenType no compilarían: ${whyOf(problem)} Recházala y pide otra que lo corrija.`)
      const where = `${problem.line ? `Line ${problem.line} of the code` : 'The compiler says'}: ${problem.detail}.`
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
