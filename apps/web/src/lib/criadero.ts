import { create } from 'zustand'
import { VARIATION, criaderoProposal, litter, rootGenome, type Composition, type Genome, type Lineage, type Variation } from '@lab/lettering'
import { api } from './api'
import { saveLettering, useLettering } from './lettering'
import { useStore } from './store'

/** One generation: its parents, the slots picked in the previous one, its seed and variation level, and the current picks. */
export type Gen = { parents: Genome[]; from: number[]; seed: number; level: Variation; picks: number[] }

type CState = {
  open: boolean
  /** piece name and root genome the session grew from: another piece, or a new genome, starts over */
  root: string
  gens: Gen[]
  at: number
  saving: boolean
  /** genome (joined) last kept as a proposal, and the proposal id */
  saved: { key: string; id: string } | null
}

/** Selection session for the open lettering piece. In memory only: nothing reaches the server until "Guardar como propuesta". */
export const useCriadero = create<CState>()(() => ({ open: false, root: '', gens: [], at: 0, saving: false, saved: null }))
const C = useCriadero

export const LEVELS: { id: Variation; label: string }[] = [
  { id: 'menos', label: 'Menos' },
  { id: 'media', label: 'Media' },
  { id: 'mas', label: 'Más' },
]

const litters = new WeakMap<Gen, Genome[]>()
/** The genomes of generation `at` (generation k's child seeds depend on k, so a gen's place is part of it). */
export const litterOf = (gens: Gen[], at: number) => {
  const g = gens[at]
  if (!litters.has(g)) litters.set(g, litter({ parents: g.parents, generation: at, seed: g.seed, sigma: VARIATION[g.level] }))
  return litters.get(g)!
}

const rootKey = (c: Composition) => `${c.name}:${rootGenome(c).join(',')}`
const toast = (text: string, tone?: 'error') => useStore.getState().toast({ text, tone })
const current = (patch: Partial<Gen>) => {
  const { gens, at } = C.getState()
  C.setState({ gens: gens.map((g, i) => (i === at ? { ...g, ...patch } : g)) })
}

/** Another piece, or a new genome (an accepted proposal, a save from elsewhere), starts the session over from it. */
export const syncCriadero = (comp: Composition) => {
  const root = rootKey(comp)
  if (C.getState().root !== root) C.setState({ root, at: 0, saved: null, gens: [{ parents: [rootGenome(comp)], from: [], seed: 1, level: 'media', picks: [] }] })
}

export const openCriadero = () => {
  const comp = useLettering.getState().comp
  if (!comp || comp.source.kind !== 'organic') return
  syncCriadero(comp)
  useLettering.setState({ selected: null })
  C.setState({ open: true })
}
export const closeCriadero = () => C.setState({ open: false })

/** Click picks one parent (again: none); `add` (shift) toggles a second one, keeping the last two. */
export const pick = (slot: number, add = false) => {
  const { gens, at } = C.getState()
  if (slot < 0 || slot >= litterOf(gens, at).length) return
  const cur = gens[at].picks
  current({ picks: add ? (cur.includes(slot) ? cur.filter((x) => x !== slot) : [...cur, slot].slice(-2)) : cur.length === 1 && cur[0] === slot ? [] : [slot] })
}
export const clearPicks = () => current({ picks: [] })

/** Next generation from the picks: one parent → its mutants; two → crosses of both, mutated. Later generations are dropped. */
export const breed = () => {
  const { gens, at } = C.getState()
  const g = gens[at]
  if (!g.picks.length) return
  const kids = litterOf(gens, at)
  C.setState({ gens: [...gens.slice(0, at + 1), { parents: g.picks.map((i) => kids[i]), from: g.picks, seed: 1, level: g.level, picks: [] }], at: at + 1 })
}

/** Double click: breed from this one alone. */
export const breedFrom = (slot: number) => (current({ picks: [slot] }), breed())

/** Another litter from the same parents. */
export const reroll = () => current({ seed: C.getState().gens[C.getState().at].seed + 1, picks: [] })
/** Picks stay: a child keeps its direction and only moves nearer or farther (child seeds leave σ out). */
export const setLevel = (level: Variation) => current({ level })
export const stepLevel = (d: 1 | -1) => {
  const { gens, at } = C.getState()
  const i = LEVELS.findIndex((l) => l.id === gens[at].level)
  setLevel(LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i + d))].id)
}
export const go = (k: number) => C.setState((s) => ({ at: Math.max(0, Math.min(s.gens.length - 1, k)) }))

const lineageOf = (gens: Gen[], at: number, slot: number): Lineage => [
  ...gens.slice(1, at + 1).map((g, k) => ({ generation: k, picks: g.from, sigma: VARIATION[gens[k].level] })),
  { generation: at, picks: [slot], sigma: VARIATION[gens[at].level] },
]

/** One proposal per explicit save (never per pick): compose_lettering with the genome's style patch, merged over the saved piece. */
export const saveCriadero = async () => {
  const s = C.getState()
  const g = s.gens[s.at]
  const { projectId } = useLettering.getState()
  if (s.saving || g?.picks.length !== 1 || !projectId) return
  C.setState({ saving: true })
  try {
    // the server merges the patch over its saved copy: flush the working copy first so the proposal is the picked tile
    if (useLettering.getState().dirty) await saveLettering()
    const L = useLettering.getState()
    if (!L.comp || L.dirty || L.conflict) throw new Error('El lettering tiene cambios sin guardar: guárdalos y vuelve a intentarlo.')
    const slot = g.picks[0]
    const genome = litterOf(s.gens, s.at)[slot]
    const r = await api.lettering.propose(projectId, criaderoProposal(L.comp, genome, lineageOf(s.gens, s.at, slot)))
    const id = r.data?.proposalId ?? ''
    C.setState({ saved: { key: genome.join(','), id } })
    useLettering.setState({ proposals: await api.lettering.proposals(projectId).catch(() => useLettering.getState().proposals) })
    useStore.getState().toast({ text: `Propuesta ${id} creada. Acéptala o recházala en Propuestas.`, action: { label: 'Ver', run: () => useLettering.setState({ previewProposal: id }) } })
  } catch (e) {
    toast(e instanceof Error ? e.message : String(e), 'error')
  } finally {
    C.setState({ saving: false })
  }
}
