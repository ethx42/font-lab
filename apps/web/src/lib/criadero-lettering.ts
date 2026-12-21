import type { Project } from '@lab/engine'
import { CPPN_AMOUNT, KNOBS, LIQUID_VARIATION, VARIATION, criaderoProposal, hash, letterLock, liquidBreed, liquidChild, liquidProposal, liquidRoot, liquidStyle, liquidVariants, organicBreed, organicSource, rootGenome, tileComposition, type Composition, type Genome, type LiquidGenome, type Scene } from '@lab/lettering'
import { api } from './api'
import type { Box, Drawn, Kind, Steps } from './criadero'
import type { TileJob } from './criadero.worker'
import { projectFor, renderLocal, saveLettering, useLettering } from './lettering'
import { useStore } from './store'

/** Where the ink is, with a little air (the canvas fit leaves room the tiles need for detail). */
const frameOf = (scene: Scene): Box => {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const grow = (x: number, y: number, r = 0) => ((b.x0 = Math.min(b.x0, x - r)), (b.y0 = Math.min(b.y0, y - r)), (b.x1 = Math.max(b.x1, x + r)), (b.y1 = Math.max(b.y1, y + r)))
  for (const r of scene.ribbons) r.pts.forEach((p, i) => grow(p.x, p.y, r.hw[i]))
  for (const bl of scene.blobs) for (const p of bl.poly) grow(p.x, p.y)
  if (b.x0 >= b.x1) return { x0: 0, y0: 0, x1: scene.width, y1: scene.height }
  const m = 0.06 * Math.max(b.x1 - b.x0, b.y1 - b.y0)
  return { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(scene.width, b.x1 + m), y1: Math.min(scene.height, b.y1 + m) }
}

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

/** The organic brush: its CPPN genome steers the ornament, so tiles are aligned on their letters. */
const organicKind = (comp: Composition): Kind<Genome> => ({
  host: 'lettering',
  piece: comp.name,
  root: rootGenome(comp),
  breed: organicBreed,
  draw: (g): Drawn => {
    const r = renderLocal(tileComposition(comp, g), organicSource(), true)
    if ('error' in r) return r
    const { letters } = r.scene, at = (i: number) => letters.at(i)?.center ?? { x: 0, y: 0 }
    return { svg: r.svg, frame: frameOf(r.scene), pins: [at(0), at(-1)] }
  },
  skin: `${hash(JSON.stringify({ ...bare(comp), style: { ...comp.style, genome: null } }))}`,
  background: comp.finish.background,
  rootLabel: comp.style.cppn ? 'Actual' : 'Actual, con CPPN',
  levels: { menos: `σ ${VARIATION.menos}`, media: `σ ${VARIATION.media}`, mas: `σ ${VARIATION.mas}` },
  notes: [
    ...(comp.style.cppn ? [] : [{ text: `La CPPN está apagada en la pieza: las crías la encienden (influencia ${CPPN_AMOUNT}) y la propuesta también.`, warn: true }]),
    ...(comp.finish.texture === 'rd' ? [{ text: 'Textura RD: la camada se pinta sin RD; la propuesta la conserva.', warn: true }] : []),
  ],
  propose: (g, steps: Steps) => propose(comp.name, (c) => criaderoProposal(c, g, steps.map(({ level, ...s }) => ({ ...s, sigma: VARIATION[level] })))),
})

// ---- the liquid species: tiles drawn by a few workers ---------------------------------------------

const WORKERS = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))
type Waiting = { resolve: (d: Drawn) => void; worker: Worker }
const pool: { worker: Worker; busy: number }[] = []
const waiting = new Map<number, Waiting>()
let jobId = 0
const spawn = () => {
  const worker = new Worker(new URL('./criadero.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<{ id: number } & Drawn>) => {
    const w = waiting.get(data.id)
    waiting.delete(data.id)
    const slot = pool.find((p) => p.worker === worker)
    if (slot) slot.busy--
    const { id: _, ...out } = data
    w?.resolve(out as Drawn)
  }
  worker.onerror = (e) => {
    // a worker that cannot start or breaks fails its tiles, which say so, and is replaced
    const i = pool.findIndex((p) => p.worker === worker)
    if (i >= 0) pool.splice(i, 1)
    for (const [id, w] of waiting) if (w.worker === worker) waiting.delete(id), w.resolve({ error: e.message || 'No se pudo pintar la cría' })
    worker.terminate()
  }
  const slot = { worker, busy: 0 }
  pool.push(slot)
  return slot
}
const inWorker = (job: Omit<TileJob, 'id'>) =>
  new Promise<Drawn>((resolve) => {
    const slot = pool.length < WORKERS ? spawn() : pool.reduce((a, b) => (b.busy < a.busy ? b : a)), id = ++jobId
    slot.busy++
    waiting.set(id, { resolve, worker: slot.worker })
    slot.worker.postMessage({ ...job, id } satisfies TileJob)
  })

const LEVEL_TIPS = Object.fromEntries((['menos', 'media', 'mas'] as const).map((l) => {
  const v = LIQUID_VARIATION[l]
  return [l, `Mandos ±${Math.round(v.knobs * 100)} % · ${v.letters} letras de media${v.seed ? ` · semilla nueva ${Math.round(v.seed * 100)} %` : ''}`]
})) as Record<'menos' | 'media' | 'mas', string>

const fontKey = (p: Project) => `${p.id}@${p.rev}@${hash(JSON.stringify(p.masters))}`

const liquidKind = (comp: Composition): Kind<LiquidGenome> | string => {
  const st = liquidStyle(comp.liquid), cap = st.caption
  const chars = [...(comp.layout.case === 'upper' ? comp.text.toUpperCase() : comp.layout.case === 'lower' ? comp.text.toLowerCase() : comp.text)]
  const locks = chars.flatMap((ch, i) => (liquidVariants(ch, st) ? [{ id: letterLock(i), label: ch, title: `Fijar la letra ${i + 1} (${ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra` }] : []))
  if (!locks.length) return `Líquida no dibuja ninguna letra de «${comp.text}» (solo a–z): no hay nada que criar.`
  const caption = cap && projectFor(cap.font).then((project) => project && { key: fontKey(project), project })
  // a remote caption font stays as first fetched; the open project changes as the designer works on it
  const live = useStore.getState().project, font = cap && (live.id === cap.font ? fontKey(live) : cap.font)
  // what each letter carries besides the genome's seed and variant (a letter with nothing else is no override)
  const placed = comp.letters.map((l) => {
    const { seed: _s, variant: _v, ...rest } = l ?? {}
    return Object.keys(rest).length ? rest : null
  })
  // every render input the genome does not carry: the edition (1 when absent), the caption and its font, all the rest of the piece
  const style = Object.fromEntries(Object.entries(st).filter(([k]) => !(KNOBS as readonly string[]).includes(k)))
  return {
    host: 'lettering',
    piece: `${comp.name}:${JSON.stringify([comp.text, comp.layout.case, st.edition ?? 1, placed])}`,
    root: liquidRoot(comp),
    breed: liquidBreed(comp),
    draw: async (g) => inWorker({ comp: liquidChild(comp, g), caption: caption ? await caption : null }),
    parallel: WORKERS,
    skin: `${hash(JSON.stringify({ ...bare(comp), seed: 0, liquid: { ...style, edition: st.edition ?? 1 }, letters: placed, font }))}`,
    background: comp.finish.background,
    rootLabel: 'Actual',
    levels: LEVEL_TIPS,
    locks,
    notes: st.edition === 2 ? [] : [{ text: 'Pieza de la primera edición: aquí Ritmo solo cambia alturas y las crías varían menos. «Pasar a la nueva», en el inspector, la lleva a las letras y el ritmo actuales (cambia su aspecto; se puede deshacer).', warn: true }],
    propose: (g, steps) => propose(comp.name, (c) => liquidProposal(c, g, steps)),
  }
}

/** The kind that breeds this piece, or why it cannot be bred. */
export const letteringKind = (comp: Composition): Kind<Genome> | Kind<LiquidGenome> | string =>
  comp.source.kind === 'organic'
    ? organicKind(comp)
    : comp.source.kind === 'liquid'
      ? liquidKind(comp)
      : 'Esta pieza toma sus letras de una fuente ya dibujada, y el Criadero cría letras que se dibujan aquí: Orgánico (pincel) o Líquida.'
