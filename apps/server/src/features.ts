import { defsOf, featureCode, kernGroups, type Check, type Project } from '@lab/engine'
import { HttpError, badRequest } from './errors'
import { parseLocation, previewKey, type Preview } from './preview'
import { releasable } from './release'
import type { Vet } from './store'
import { WorkerError } from './worker'

/** What the compiler says of the project's feature code: the line counts from its first one, and `message` is for the designer. */
export type FeatureProblem = { line?: number; detail: string; message: string }

const codeOf = (p: Project) => p.features?.extra?.trim() ?? ''

/**
 * All that decides whether the feature code of a project compiles, and '' when it has none: what the compiler reads before it, the code, and the letters it can name.
 * Kerning goes first, but it says nothing of what follows, unless the code names its classes: those are there or not by how the letters are drawn. Cheap: it is worked out inside a save.
 */
const basisOf = (p: Project): string => {
  if (!codeOf(p)) return ''
  const q = releasable(p), defs = defsOf(q)
  return new Bun.CryptoHasher('sha256').update(JSON.stringify([featureCode(q, defs), p.features.extra, defs.map((d) => d.name), /@K[LR]_/.test(p.features.extra) && [kernGroups(defs), previewKey(q, {})]])).digest('hex')
}

/** What the compiler said, so that accepting asks again only when something it depends on has changed since the proposal. */
const answers = new WeakMap<Preview, Map<string, FeatureProblem | null>>()

/** Whether the feature code of a project compiles with the letters it has, asked of the compiler itself. Any other failure is thrown: it says nothing of the code. */
export const featuresProblem = async (preview: Preview, p: Project): Promise<FeatureProblem | null> => {
  const basis = basisOf(p), known = answers.get(preview) ?? new Map<string, FeatureProblem | null>()
  if (!basis) return null
  if (known.has(basis)) return known.get(basis)!
  const problem = await compiled(preview, p)
  answers.set(preview, known.set(basis, problem))
  if (known.size > 64) known.delete(known.keys().next().value!)
  return problem
}

const compiled = (preview: Preview, p: Project): Promise<FeatureProblem | null> => {
  const q = releasable(p)
  return preview.get(q, parseLocation(q, undefined)).then(() => null, (e) => {
    if (!(e instanceof HttpError) || !e.extra.features) throw e
    // the project's code goes last, after what the lab writes: its lines are counted from the end
    const { detail, below } = e.extra.features as { detail: string; below: number | null }, line = below === null ? 0 : p.features.extra.split('\n').length - below
    const lacking = /are missing from the glyph set: (.+)/.exec(detail)?.[1]
    const message = `Las funciones OpenType no compilan${line > 0 ? ` (línea ${line} de su código)` : ''}: ${lacking ? `nombran glifos que la fuente no tiene: ${lacking}` : `el compilador dice «${detail}»`}.`
    return { detail, message, ...(line > 0 && { line }) }
  })
}

/** A change that leaves the feature code not compiling, by the code or by a letter it names, leaves the font without preview or release: it is refused. */
export const vetFeatures = (preview: Preview): Vet => ({
  // one that touches none of it changes nothing of the answer, whatever that is
  basis: (from, to) => { const [was, is] = [from, to].map(basisOf); return was === is ? '' : `${was} ${is}` },
  check: (from, to, accepting) => check(preview, from, to, accepting),
})
const check = async (preview: Preview, from: Project, to: Project, accepting = false) => {
  const same = codeOf(from) === codeOf(to)
  const problem = await featuresProblem(preview, to).catch((e) => {
    // nobody can tell, but it was asked when it was proposed
    if (accepting) return void console.warn(`[font-lab] features not checked: ${e instanceof Error ? e.message : e}`)
    if (e instanceof WorkerError) throw new HttpError(503, `The font compiler could not check the OpenType features, so nothing was proposed or changed: ${e.message}. Try again in a moment; if it says that uv could not be run, the user has to install it (README) and restart the lab.`)
    throw e
  })
  // already so before: not the doing of this change, and run_checks tells of it
  if (!problem || (same && (await featuresProblem(preview, from).catch(() => null)))) return
  if (accepting) throw badRequest(problem.message)
  const where = `${problem.line ? `Line ${problem.line} of their code: ` : ''}${problem.detail}`
  if (same) throw badRequest(`This change leaves the OpenType features of the font not compiling, so nothing was proposed or changed. ${where}. Keep the letters they name, or change the features first with set_features, and send this once the designer accepts it.`)
  throw badRequest(`The OpenType features do not compile, so nothing was proposed or changed. ${where}. Fix the code and send it whole again: it is AFDKO .fea syntax, every feature block closes with its own tag ("} liga;"), include() is not allowed, and it can only name glyphs the font already has (get_project lists them under "glyphs"; one that is still a proposal does not count until it is accepted).`)
}

/** The same as a check, beside the others. */
export const featuresCheck = async (preview: Preview, p: Project): Promise<Check | null> =>
  featuresProblem(preview, p).then(
    (problem) => problem && { id: 'features-compile', severity: 'error', title: 'Las funciones OpenType no compilan', detail: problem.message, fix: 'Mientras sigan así no hay vista previa real ni release.' },
    (e) => ({ id: 'features-compile', severity: 'warn', title: 'No se pudo comprobar si las funciones OpenType compilan', detail: e instanceof Error ? e.message : String(e) }),
  )
