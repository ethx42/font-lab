import type { Candidate, Level, LitterSpec, Project } from '@lab/engine'
import {
  KNOBS, LIQUID_VARIATION, ORGANIC_KNOBS, hash, letterLock, liquidBreed, liquidChild, liquidPatch, liquidProposal, liquidRoot, liquidStyle, liquidVariants, mergeComposition, organicGenomeBreed, organicPatch,
  organicProposal, organicRoot, organicTile, organicVariants, type Composition, type LiquidGenome, type OrganicGenome,
} from '@lab/lettering'
import { api } from './api'
import type { Drawn, Kind } from './criadero'
import type { TileJob } from './criadero.worker'
import { projectFor, saveLettering, useLettering } from './lettering'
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
  if (useLettering.getState().dirty) await saveLettering()
  still()
  const { projectId, comp, dirty, conflict } = useLettering.getState()
  if (!projectId || !comp || dirty || conflict) throw new Error('El lettering tiene cambios sin guardar: guárdalos y vuelve a intentarlo.')
  const id = (await api.lettering.propose(projectId, input(comp))).data?.proposalId ?? ''
  useLettering.setState({ proposals: await api.lettering.proposals(projectId).catch(() => useLettering.getState().proposals) })
  return { id, show: () => useLettering.setState({ previewProposal: id }) }
}

const bare = (comp: Composition) => ({ ...comp, rev: 0, updatedAt: '' })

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

const charsOf = (comp: Composition) => [...(comp.layout.case === 'upper' ? comp.text.toUpperCase() : comp.layout.case === 'lower' ? comp.text.toLowerCase() : comp.text)]
/** What each letter carries besides the genome's seed and variant (a letter with nothing else is no override). */
const placedOf = (comp: Composition) =>
  comp.letters.map((l) => {
    const { seed: _s, variant: _v, ...rest } = l ?? {}
    return Object.keys(rest).length ? rest : null
  })

// ---- tiles and measures drawn by a few workers ---------------------------------------------------------

const WORKERS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))
type Waiting = { resolve: (out: Done) => void; worker: Worker }
type Done = Drawn | { candidates: Candidate<OrganicGenome>[] }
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

/** The organic candidates, two at a time to whichever worker is free: a slow child (counters on) holds up only its own pair. */
const measured = (piece: Composition) => (spec: LitterSpec<OrganicGenome>, ids: number[]) =>
  new Promise<Candidate<OrganicGenome>[]>((resolve, reject) => {
    const out: Candidate<OrganicGenome>[] = [], chunks = Array.from({ length: Math.ceil(ids.length / 2) }, (_, i) => ids.slice(2 * i, 2 * i + 2))
    let next = 0, open = 0, failed = false
    const send = () => {
      if (next >= chunks.length && !open) return resolve(out)
      while (!failed && open < WORKERS && next < chunks.length) {
        open++
        void inWorker<{ candidates: Candidate<OrganicGenome>[] }>({ job: 'measure', piece, spec, ids: chunks[next++] }).then((r) => {
          open--
          if ('error' in r) return (failed = true), reject(new Error(r.error))
          out.push(...r.candidates)
          send()
        })
      }
    }
    send()
  })

const ORGANIC_TIPS: Record<Level, string> = {
  menos: 'Retoques: los mandos se mueven poco y cambia alrededor de una letra; la semilla de la palabra y el espejo, quietos',
  media: 'Parientes: los mandos se mueven como cuando los tocas a mano y cambian una o dos letras; a veces otra semilla para la palabra o el espejo',
  mas: 'Otra dirección: mandos lejos, tres letras de media, y más a menudo otra semilla, el espejo o las corrientes del crecimiento',
}
const KNOB_LOCKS = [
  { id: 'espejo', label: 'Espejo', title: 'Fijar el espejo: ninguna cría lo enciende ni lo apaga' },
  { id: 'weight', label: 'Peso', title: 'Fijar el peso del trazo' },
]

/** The organic brush: a genome is what the designer rolls by hand (knobs, seeds, Espejo, letters), measured and drawn in workers. */
const organicKind = (comp: Composition): Kind<OrganicGenome> | string => {
  const chars = charsOf(comp), placed = placedOf(comp)
  const letters = chars.flatMap((ch, i) => (organicVariants(ch) ? [{ id: letterLock(i), label: ch, title: `Fijar la letra ${i + 1} (${ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra` }] : []))
  if (!letters.length) return `El pincel no dibuja ninguna letra de «${comp.text}»: no hay nada que criar.`
  const genes = new Set<string>([...ORGANIC_KNOBS, 'cppn', 'genome'])
  // every render input the genome does not carry
  const style = Object.fromEntries(Object.entries(comp.style).filter(([k]) => !genes.has(k)))
  return {
    host: 'lettering',
    piece: `${comp.name}:${JSON.stringify([comp.text, comp.layout.case])}`,
    root: organicRoot(comp),
    breed: organicGenomeBreed(comp),
    measure: measured(comp),
    draw: async (g) => inWorker({ job: 'organic', comp: organicTile(comp, g) }),
    parallel: WORKERS,
    skin: `${hash(JSON.stringify({ ...bare(comp), seed: 0, style, layout: { ...comp.layout, mirror: false }, letters: placed }))}`,
    background: comp.finish.background,
    rootLabel: 'Actual',
    levels: ORGANIC_TIPS,
    locks: [...KNOB_LOCKS, ...letters],
    notes: comp.finish.texture === 'rd' ? [{ text: 'Las crías se ven con el rayado simple; al aplicarla, la pieza conserva sus estrías.', warn: true }] : [],
    propose: (g, steps) => propose(comp.name, (c) => organicProposal(c, g, steps)),
    apply: (g, label) => applyTo(comp.name, label, (c) => mergeComposition(c, organicPatch(c, g))),
  }
}

const LEVEL_TIPS = Object.fromEntries((['menos', 'media', 'mas'] as const).map((l) => {
  const v = LIQUID_VARIATION[l]
  return [l, `Mandos ±${Math.round(v.knobs * 100)} % · ${v.letters} letras de media${v.seed ? ` · semilla nueva ${Math.round(v.seed * 100)} %` : ''}`]
})) as Record<'menos' | 'media' | 'mas', string>

const fontKey = (p: Project) => `${p.id}@${p.rev}@${hash(JSON.stringify(p.masters))}`

const liquidKind = (comp: Composition): Kind<LiquidGenome> | string => {
  const st = liquidStyle(comp.liquid), cap = st.caption
  const chars = charsOf(comp)
  const locks = chars.flatMap((ch, i) => (liquidVariants(ch, st) ? [{ id: letterLock(i), label: ch, title: `Fijar la letra ${i + 1} (${ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra` }] : []))
  if (!locks.length) return `Líquida no dibuja ninguna letra de «${comp.text}» (solo a–z): no hay nada que criar.`
  const caption = cap && projectFor(cap.font).then((project) => project && { key: fontKey(project), project })
  // a remote caption font stays as first fetched; the open project changes as the designer works on it
  const live = useStore.getState().project, font = cap && (live.id === cap.font ? fontKey(live) : cap.font)
  const placed = placedOf(comp)
  // every render input the genome does not carry: the edition (1 when absent), the caption and its font, all the rest of the piece
  const style = Object.fromEntries(Object.entries(st).filter(([k]) => !(KNOBS as readonly string[]).includes(k)))
  return {
    host: 'lettering',
    piece: `${comp.name}:${JSON.stringify([comp.text, comp.layout.case, st.edition ?? 1, placed])}`,
    root: liquidRoot(comp),
    breed: liquidBreed(comp),
    draw: async (g) => inWorker({ job: 'liquid', comp: liquidChild(comp, g), caption: caption ? await caption : null }),
    parallel: WORKERS,
    skin: `${hash(JSON.stringify({ ...bare(comp), seed: 0, liquid: { ...style, edition: st.edition ?? 1 }, letters: placed, font }))}`,
    background: comp.finish.background,
    rootLabel: 'Actual',
    levels: LEVEL_TIPS,
    locks,
    notes: st.edition === 2 ? [] : [{ text: 'Pieza de la primera edición: aquí Ritmo solo cambia alturas y las crías varían menos. «Pasar a la nueva», en el inspector, la lleva a las letras y el ritmo actuales (cambia su aspecto; se puede deshacer).', warn: true }],
    propose: (g, steps) => propose(comp.name, (c) => liquidProposal(c, g, steps)),
    apply: (g, label) => applyTo(comp.name, label, (c) => mergeComposition(c, liquidPatch(c, g))),
  }
}

/** The kind that breeds this piece, or why it cannot be bred. */
export const letteringKind = (comp: Composition): Kind<OrganicGenome> | Kind<LiquidGenome> | string =>
  comp.source.kind === 'organic'
    ? organicKind(comp)
    : comp.source.kind === 'liquid'
      ? liquidKind(comp)
      : 'Esta pieza toma sus letras de una fuente ya dibujada, y el Criadero cría letras que se dibujan aquí: Orgánico (pincel) o Líquida.'
