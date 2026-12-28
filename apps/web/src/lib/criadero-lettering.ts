import type { Candidate, LitterSpec, Project } from '@lab/engine'
import { hash, mergeComposition, speciesOf, type Composition } from '@lab/lettering'
import { api } from './api'
import type { Drawn, Kind } from './criadero'
import type { TileJob } from './criadero.worker'
import { lacking, lackSays, projectFor, saveByHand, useLettering } from './lettering'
import { useStore } from './store'

/** An autosave may be on its way (the server is slow while it renders a finish). */
const settled = () => new Promise<void>((done) => {
  if (!useLettering.getState().saving) return done()
  const off = useLettering.subscribe((s) => s.saving || (off(), done()))
})

/**
 * The server merges the patch over its saved copy: the working copy is flushed first, so the proposal is the picked tile. `piece` is
 * the one the genome was bred from: if another piece opened while a save was on its way, nothing is proposed.
 */
const propose = async (piece: string, input: (comp: Composition) => Parameters<typeof api.lettering.propose>[1]) => {
  const project = useLettering.getState().projectId
  const still = () => {
    const s = useLettering.getState()
    if (s.projectId !== project || s.comp?.name !== piece) throw new Error(`La propuesta era para «${piece}», pero ahora está abierta otra pieza: no se ha creado. Vuelve a «${piece}» y guárdala otra vez.`)
  }
  await settled()
  still()
  if (((s) => s.dirty || s.gestureStart)(useLettering.getState())) await saveByHand()
  still()
  const { projectId, comp, dirty, conflict } = useLettering.getState()
  if (!projectId || !comp || dirty || conflict) throw new Error('El lettering tiene cambios sin guardar: guárdalos y vuelve a intentarlo.')
  const id = (await api.lettering.propose(projectId, input(comp))).data?.proposalId ?? ''
  useLettering.setState({ proposals: await api.lettering.proposals(projectId).catch(() => useLettering.getState().proposals) })
  return { id, show: () => useLettering.setState({ previewProposal: id }) }
}

/** The designer's pick applied to the open piece, if it is still the one bred, as one edit; undone only while that edit is the
 * last (a save in between keeps it so). */
const applyTo = (piece: string, label: string, recipe: (c: Composition) => Composition) => {
  const s = useLettering.getState()
  if (s.comp?.name !== piece) throw new Error(`La cría era para «${piece}», pero ahora está abierta otra pieza: no se ha aplicado.`)
  s.edit(label, recipe)
  const entry = useLettering.getState().past.at(-1)
  return {
    undo: () => {
      const now = useLettering.getState()
      if (now.past.at(-1) === entry && now.comp?.name === piece && !now.gestureStart) return now.undo(), true
      useStore.getState().toast({ text: `La pieza cambió después de aplicar «${label}»: deshazlo con ⌘Z en el lienzo.` })
      return false
    },
  }
}

// ---- tiles and measures drawn by a few workers ---------------------------------------------------------

const WORKERS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))
type Waiting = { resolve: (out: Done) => void; worker: Worker }
type Done = Drawn | { candidates: Candidate<unknown>[] }
const pool: { worker: Worker; busy: number }[] = []
const waiting = new Map<number, Waiting>()
let jobId = 0
const spawn = () => {
  const worker = new Worker(new URL('./criadero.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<{ id: number } & Done>) => {
    const w = waiting.get(data.id)
    waiting.delete(data.id)
    const slot = pool.find((p) => p.worker === worker)
    if (slot) slot.busy--
    const { id: _, ...out } = data
    w?.resolve(out as Done)
  }
  worker.onerror = (e) => {
    // a worker that cannot start or breaks fails its jobs, which say so, and is replaced
    const i = pool.findIndex((p) => p.worker === worker)
    if (i >= 0) pool.splice(i, 1)
    for (const [id, w] of waiting) if (w.worker === worker) waiting.delete(id), w.resolve({ error: e.message || 'No se pudo pintar la cría' })
    worker.terminate()
  }
  const slot = { worker, busy: 0 }
  pool.push(slot)
  return slot
}
const inWorker = <T extends Done = Drawn>(job: DistributiveOmit<TileJob, 'id'>) =>
  new Promise<T | { error: string }>((resolve) => {
    const slot = pool.length < WORKERS ? spawn() : pool.reduce((a, b) => (b.busy < a.busy ? b : a)), id = ++jobId
    slot.busy++
    waiting.set(id, { resolve: resolve as (out: Done) => void, worker: slot.worker })
    slot.worker.postMessage({ ...job, id } as TileJob)
  })
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** The candidates, two at a time to whichever worker is free: a slow child holds up only its own pair. */
const measured = (piece: Composition) => (spec: LitterSpec<unknown>, ids: number[]) =>
  new Promise<Candidate<unknown>[]>((resolve, reject) => {
    const out: Candidate<unknown>[] = [], chunks = Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(2 * i, 2 * i + 2))
    let next = 0, open = 0, failed = false
    const send = () => {
      if (next >= chunks.length && !open) return resolve(out)
      while (!failed && open < WORKERS && next < chunks.length) {
        open++
        void inWorker<{ candidates: Candidate<unknown>[] }>({ job: 'measure', piece, spec, ids: chunks[next++] }).then((r) => {
          open--
          if ('error' in r) return (failed = true), reject(new Error(r.error))
          out.push(...r.candidates)
          send()
        })
      }
    }
    send()
  })

const fontKey = (p: Project) => `${p.id}@${p.rev}@${p.updatedAt}@${hash(JSON.stringify(p.masters))}`

/** The kind that breeds this piece, or why it cannot be bred. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const letteringKind = (comp: Composition): Kind<any> | string => {
  // nothing is bred of letters that cannot be drawn
  const lack = lacking(comp)
  if (lack) return lackSays(lack)
  const species = speciesOf(comp), b = species.breeding(comp)
  if (typeof b === 'string') return b
  const needs = species.needs(comp), { project: live, projects } = useStore.getState()
  const fonts = Promise.all(needs.map(({ project: id, location }) => projectFor(id).then((project) => project && { key: `${fontKey(project)}@${JSON.stringify(location ?? null)}`, project, location })))
  return {
    host: 'lettering',
    piece: `${comp.name}:${JSON.stringify(b.piece)}`,
    root: b.root,
    breed: b.breed,
    measure: b.measured ? measured(comp) : undefined,
    draw: async (g) => inWorker({ job: 'tile', comp: b.tile(g), fonts: await fonts }),
    parallel: WORKERS,
    // a remote font counts by the date the list gives it; the open project changes as the designer works on it
    skin: `${hash(JSON.stringify([b.carried, needs.map((n) => (live.id === n.project ? fontKey(live) : `${n.project}@${projects.find((p) => p.id === n.project)?.updatedAt}`))]))}`,
    background: comp.finish.background,
    rootLabel: 'Actual',
    levels: b.levels,
    locks: b.locks,
    notes: b.notes,
    propose: (g, steps) => propose(comp.name, (c) => b.proposal(c, g, steps)),
    apply: (g, label) => applyTo(comp.name, label, (c) => mergeComposition(c, b.patch(c, g))),
  }
}
