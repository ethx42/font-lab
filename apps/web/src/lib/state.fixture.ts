/**
 * How the tests put a store in a state, and read it: one way in and one way out, so that a change of what the stores hold is a change of this file.
 * `seed` refuses a state that says more than this: a document the work was made on (given by the lab, named by its number and mark, unsaid, or none),
 * at most one later document of the lab with or without a choice to make, a save that is out, and whether there is work not saved.
 * What it cannot see, and the cost is real: of a piece with a mark, neither a wrong mark nor a wrong number, nor a second later document, since its `saved`
 * may be the same work under another number and mark. What ends this is in the product: a piece moving its `saved` with its number and mark, as a typeface does, with the change of the state's shape.
 */
import { markOf } from './mark'

type Store<S> = { getState: () => S; setState: (state: Partial<S> | ((s: S) => Partial<S>)) => void }
type Doc = { rev?: number; updatedAt?: string }
/** What either store says of the document on screen and the lab's. */
type Said = { project?: Doc | null; comp?: Doc | null; saved?: Doc | null; serverRev?: number; serverMark?: string | null; conflict?: { remote?: Doc } | Doc | null; dirty?: boolean; gestureStart?: unknown; saving?: boolean }
const SPOKEN = ['project', 'comp', 'saved', 'serverRev', 'serverMark', 'conflict', 'dirty', 'gestureStart', 'saving'] as const

const work = ({ rev: _, updatedAt: __, ...rest }: Doc) => JSON.stringify(rest)
const same = (a?: Doc | null, b?: Doc | null) => !!a && !!b && (a === b || work(a) === work(b))
const named = (mark: string | null | undefined) => (mark === undefined ? 'undefined' : mark === null ? 'null' : `'${mark}'`)

/** Why this cannot be said: the field, and both values. `null` when it can. */
export const unsayable = (s: Said): string | null => {
  const screen = 'project' in s ? s.project : s.comp, saved = s.saved ?? null, mark = s.serverMark, rev = s.serverRev ?? 0
  const band = !s.conflict ? null : 'remote' in s.conflict ? (s.conflict.remote as Doc) : (s.conflict as Doc)
  const inHand = !!s.dirty || !!s.gestureStart
  // whether `saved` is the very document the work was made on: its mark, and its number, or the one of the lab's answer when it carries none
  const made = !!saved && (saved.rev === undefined || rev === saved.rev) && mark === markOf(saved)
  // With a lab that sends no marks, the work is named by the lab's number alone, and `saved` is the document that was read, which carries an earlier number
  // once the same work has been saved again. So with no mark the number may be later than that of a document the lab gave, with work pending or not.
  // What this gives up: with no mark, «saved again» cannot be told from a number that moved while the document did not, which is what a fault of that kind
  // leaves. The net, `ghost` and `safety` are what catch those. A number earlier than `saved`'s stays refused.
  const renumbered = mark === null && !!saved?.rev && rev > saved.rev
  // a piece in a lab that sends marks: the mark names the work's document by itself. `saved` is the same work as it was last read or sent, which is checked only
  // when nothing is pending. It may carry another number and mark, or none: a save, and the same work saved again, move only `serverRev` and `serverMark`.
  // A typeface moves its `saved` with them
  const answered = !('project' in s) && !!saved && typeof mark === 'string'
  const ofSaved = made || renumbered || answered
  // with no document at all, nothing is said of one: a number or a mark left behind is of nothing, and a save that is out is of the piece that was left
  if (!screen && !saved && !band) return null
  if (s.saving && !screen) return 'saving is true, and there is no document to have sent'
  // clean is the document the work was made on; before any lab is read, this browser's copy of it, which may not say what it was made on
  if (!inHand && screen) {
    if (!same(screen, saved)) return `dirty is false, and the screen is not \`saved\`: rev ${screen.rev} on screen, rev ${saved?.rev} saved`
    // a lab document under another mark than the one the work was made on: the work is named by its mark, and the document is the later one, with no choice to make
    if (!ofSaved && mark !== undefined && !(typeof mark === 'string' && markOf(saved))) return `dirty is false, and the work was made on another than \`saved\`: serverRev ${rev} and serverMark ${named(mark)}, saved.rev ${saved!.rev} and its mark ${named(markOf(saved))}`
  }
  if (band) {
    // the lab's later document is the band's; `saved` is the one the work was made on, or the band's own
    if (saved && !(same(saved, band) && saved.rev === band.rev) && !ofSaved && !(mark === undefined && rev === (saved.rev ?? 0))) return `conflict is up, and \`saved\` is neither what it offers nor what the work was made on: serverRev ${rev} and serverMark ${named(mark)}, saved.rev ${saved.rev} and its mark ${named(markOf(saved))}`
    return null
  }
  // with no mark there is the document the lab gave, under its own number, or none at all
  if (mark === null && !ofSaved && !(rev === 0 && (saved?.rev ?? 0) === 0 && !markOf(saved))) return `serverMark is null, and serverRev is ${rev} while saved.rev is ${saved?.rev} with the mark ${named(markOf(saved))}`
  return null
}

const refused: string[] = []
/** For an `afterEach` of each file that seeds: a refusal that the product caught, in a fake it called, fails the test all the same. */
export const noRefusal = () => {
  const all = refused.splice(0)
  if (all.length) throw new Error(`seed refused: the test asked for it, or the product left it:\n${all.join('\n')}`)
}

export const seed = <S>(store: Store<S>, state: NoInfer<Partial<S> | ((s: S) => Partial<S>)>) => {
  const before = store.getState()
  const asked = typeof state === 'function' ? (state as (s: S) => Partial<S>)(before) : state
  const why = SPOKEN.some((k) => k in (asked as object)) ? unsayable({ ...before, ...asked } as Said) : null
  if (why) {
    refused.push(`seed: ${why}`)
    throw new Error(`seed: ${why}`)
  }
  store.setState(asked)
}

/**
 * For a teardown: what it says is put in the store, whatever the body left there. It never refuses, since a refusal would take the place of the body's
 * failure and skip the rest of the teardown. A state a test starts from goes through `seed`.
 */
export const reset = <S>(store: Store<S>, state: NoInfer<Partial<S> | ((s: S) => Partial<S>)>) => store.setState(state)

/** A typeface on screen as it was opened: the lab's document, or with no lab the one this browser begins with. */
export const begin = <T extends { rev?: number }>(project: T) => ({ project, saved: project, serverRev: project.rev ?? 0, serverMark: markOf(project) })

export const flat = <S>(state: S) => state
