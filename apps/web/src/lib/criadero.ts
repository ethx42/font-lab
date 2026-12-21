import { create } from 'zustand'
import { LITTER, candidate, choose, poolSize, type Breed, type Candidate, type Child, type Level, type Litter } from '@lab/engine'
import { hash } from '@lab/lettering'
import { useStore } from './store'

export type Pt = { x: number; y: number }
export type Box = { x0: number; y0: number; x1: number; y1: number }
/** A drawn tile: `frame` is the part to show. With `pins` (the centres of its first and last letters, say) it takes the parent's
 * frame, laid on the parent's pins, so it shows only its own change; without them it shows its own frame. */
export type Drawn = { svg: string; frame: Box; pins?: [Pt, Pt] } | { error: string }
/** How the kept child was reached: the picks (0-based slots) in each generation, the level that bred it and the locks it had. */
export type Steps = { generation: number; picks: number[]; level: Level; locks?: string[] }[]

/** What the Criadero needs to know about one kind of letter, built from the open piece (a new object whenever the piece changes). */
export type Kind<G> = {
  /** the mode that shows it; one session at a time, whatever the mode */
  host: 'lettering' | 'fuente'
  /** what the session grew from, the root genome aside: another value starts it over */
  piece: string
  root: G
  breed: Breed<G>
  /** draws a child, fast; an error is shown in its tile */
  draw: (g: G) => Drawn | Promise<Drawn>
  /** tiles in flight at once, when `draw` works off the main thread */
  parallel?: number
  /** cache key of whatever else changes a tile (finish, colours…) */
  skin: string
  background: string
  /** caption of the first tile of generation 0 */
  rootLabel: string
  /** tooltip of each level */
  levels: Record<Level, string>
  /** parts the designer can hold still, offered as chips; ids as the breed names them */
  locks?: { id: string; label: string; title: string }[]
  notes?: { text: string; warn?: boolean }[]
  /** one-time work before the first litter, a small piece per call; true while some is left */
  prepare?: () => boolean
  /** a word on one child's tile, when it carries something the tile does not show */
  mark?: (g: G) => { text: string; title: string } | undefined
  /** creates the proposal, a patch of the genome alone, and says how to look at it */
  propose: (g: G, steps: Steps) => Promise<{ id: string; show?: () => void }>
}

/** One generation: its parents, the slots picked in the previous one, how it is drawn, and the current picks (ids of children). */
export type Gen = { parents: unknown[]; from: number[]; seed: number; level: Level; locks: string[]; picks: number[] }

// the session holds any kind; each kind's own functions are the only ones that look inside its genomes
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyKind = Kind<any>
type CState = {
  open: Kind<unknown>['host'] | null
  kind: AnyKind | null
  /** piece and root genome the session grew from */
  root: string
  gens: Gen[]
  at: number
  saving: boolean
  /** key of the genome last kept as a proposal, and the proposal id */
  saved: { key: string; id: string } | null
}

/** Selection session for the open piece. In memory only: nothing reaches the server until "Guardar como propuesta". */
export const useCriadero = create<CState>()(() => ({ open: null, kind: null, root: '', gens: [], at: 0, saving: false, saved: null }))
const C = useCriadero

export const LEVELS: { id: Level; label: string }[] = [
  { id: 'menos', label: 'Menos' },
  { id: 'media', label: 'Media' },
  { id: 'mas', label: 'Más' },
]

// ---- litters: drawn in slices, so a kind that measures its candidates never blocks the page ----------

type Job = { kind: AnyKind; gen: Gen; at: number; pool: Candidate<unknown>[]; litter?: Litter<unknown>; error?: string }
const jobs = new Map<string, Job>()
const jobOf = (kind: AnyKind, gen: Gen, at: number): Job => {
  const k = `${hash(kind.piece)}:${gen.parents.map((p) => hash(kind.breed.key(p))).join('x')}:${at}:${gen.seed}:${gen.level}:${[...gen.locks].sort().join(',')}`
  if (!jobs.has(k)) {
    if (jobs.size > 60) jobs.delete(jobs.keys().next().value!)
    const job: Job = { kind, gen, at, pool: [] }
    jobs.set(k, job)
    // a plain litter costs nothing
    if (!kind.breed.describe && !kind.breed.accept) work(job, Infinity)
  }
  return jobs.get(k)!
}
const work = (job: Job, ms: number) => {
  const { kind, gen, at, pool } = job
  try {
    const spec = { ...gen, locks: new Set(gen.locks), generation: at }, total = poolSize(kind.breed, spec), t0 = performance.now()
    while (pool.length < total && (pool.length === 0 || performance.now() - t0 < ms)) pool.push(candidate(kind.breed, spec, pool.length))
    if (pool.length === total) job.litter = choose(pool)
  } catch (e) {
    // a kind that throws ends its litter with the parent and the reason, never with skeletons forever
    job.error = e instanceof Error ? e.message : String(e)
    job.litter = { children: [{ id: 0, genome: gen.parents[0] }], rejected: [], near: 0 }
  }
}
/** The litter of generation `at`; until it is drawn, the first parent alone and `done: false`. `error`: why it could not be bred. */
export const litterOf = ({ kind, gens, at }: Pick<CState, 'kind' | 'gens' | 'at'>): Litter<unknown> & { done: boolean; error?: string } => {
  if (!kind || !gens[at]) return { children: [], rejected: [], near: 0, done: true }
  const { litter, error } = jobOf(kind, gens[at], at)
  return litter ? { ...litter, done: true, ...(error && { error }) } : { children: [{ id: 0, genome: gens[at].parents[0] }], rejected: [], near: 0, done: false }
}
/** Draws a few more candidates of the current litter; true while some are left. */
export const advanceLitter = (ms = 8) => {
  const { kind, gens, at } = C.getState()
  if (!kind || !gens[at]) return false
  const job = jobOf(kind, gens[at], at)
  if (!job.litter) work(job, ms)
  return !job.litter
}
export const LITTER_SIZE = LITTER.size

// ---- session --------------------------------------------------------------------------------------

const current = (patch: Partial<Gen>) => {
  const { gens, at } = C.getState()
  C.setState({ gens: gens.map((g, i) => (i === at ? { ...g, ...patch } : g)) })
}
/** Slots of the current picks. A pick that another level or lock drew out of the litter does not count. */
export const pickedSlots = (picks: number[], children: Child<unknown>[]) => picks.map((id) => children.findIndex((c) => c.id === id)).filter((i) => i >= 0)

/** Another piece, or a new genome (an accepted proposal, a save from elsewhere), starts the session over from it. */
export const syncCriadero = (kind: AnyKind) => {
  const root = `${kind.host}:${kind.piece}:${kind.breed.key(kind.root)}`
  C.setState(C.getState().root === root ? { kind } : { kind, root, at: 0, saved: null, gens: [{ parents: [kind.root], from: [], seed: 1, level: 'media', locks: [], picks: [] }] })
}
export const openCriadero = (kind: AnyKind) => (syncCriadero(kind), C.setState({ open: kind.host }))
export const closeCriadero = () => C.setState({ open: null })

/** Click picks one parent (again: none); `add` (shift) toggles a second one, keeping the last two. */
export const pick = (slot: number, add = false) => {
  const s = C.getState(), kids = litterOf(s).children, id = kids[slot]?.id
  if (id === undefined) return
  const cur = pickedSlots(s.gens[s.at].picks, kids).map((i) => kids[i].id)
  current({ picks: add ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id].slice(-2)) : cur.length === 1 && cur[0] === id ? [] : [id] })
}
export const clearPicks = () => current({ picks: [] })

/** Next generation from the picks: one parent → its mutants; two → crosses of both, mutated. Later generations are dropped. */
export const breed = () => {
  const s = C.getState(), g = s.gens[s.at], kids = litterOf(s).children, from = pickedSlots(g.picks, kids)
  if (!from.length) return
  C.setState({ gens: [...s.gens.slice(0, s.at + 1), { parents: from.map((i) => kids[i].genome), from, seed: 1, level: g.level, locks: g.locks, picks: [] }], at: s.at + 1 })
}

/** Double click: breed from this one alone. */
export const breedFrom = (slot: number) => {
  const id = litterOf(C.getState()).children[slot]?.id
  if (id !== undefined) current({ picks: [id] }), breed()
}

/** Another litter from the same parents. */
export const reroll = () => current({ seed: C.getState().gens[C.getState().at].seed + 1, picks: [] })
/** Picks stay: a child keeps its direction and only moves nearer or farther. */
export const setLevel = (level: Level) => current({ level })
export const stepLevel = (d: 1 | -1) => {
  const { gens, at } = C.getState()
  const i = LEVELS.findIndex((l) => l.id === gens[at].level)
  setLevel(LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i + d))].id)
}
/** Holds a part still in this litter and the next ones, or lets it go. */
export const toggleLock = (id: string) => {
  const { gens, at } = C.getState(), { locks } = gens[at]
  current({ locks: locks.includes(id) ? locks.filter((x) => x !== id) : [...locks, id] })
}
export const go = (k: number) => C.setState((s) => ({ at: Math.max(0, Math.min(s.gens.length - 1, k)) }))

const stepsTo = (gens: Gen[], at: number, slot: number): Steps => [
  ...gens.slice(1, at + 1).map((g, k) => ({ generation: k, picks: g.from, level: gens[k].level, locks: gens[k].locks })),
  { generation: at, picks: [slot], level: gens[at].level, locks: gens[at].locks },
]

/** One proposal per explicit save (never per pick). */
export const saveCriadero = async () => {
  const s = C.getState(), { kind, root } = s
  if (s.saving || !kind || !s.gens[s.at]) return
  const kids = litterOf(s).children, slots = pickedSlots(s.gens[s.at].picks, kids)
  if (slots.length !== 1) return
  C.setState({ saving: true })
  try {
    const { genome } = kids[slots[0]]
    const { id, show } = await kind.propose(genome, stepsTo(s.gens, s.at, slots[0]))
    // the mark belongs to the session it was saved from, not to one opened meanwhile
    if (C.getState().root === root) C.setState({ saved: { key: kind.breed.key(genome), id } })
    useStore.getState().toast({ text: `Propuesta ${id} creada. Acéptala o recházala en Propuestas.`, ...(show && { action: { label: 'Ver', run: show } }) })
  } catch (e) {
    useStore.getState().toast({ text: e instanceof Error ? e.message : String(e), tone: 'error' })
  } finally {
    C.setState({ saving: false })
  }
}
