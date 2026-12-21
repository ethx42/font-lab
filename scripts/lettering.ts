/**
 * Lettering pieces → propuestas/ (PNG + SVG + PDF). Usage: bun scripts/lettering.ts [out-dir] [piece…]
 * Pieces: nasqa (hero, organic + Plata), nasqa-diagonal, nasqa-emblem, nasqa-fractura (font source + Grabado), nasqa-mono.
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import type { Project } from '@lab/engine'
import { assertSafeSvg, compose, fontSource, newComposition, organicSource, renderPdf, renderSvg, straightness, thickToHair, webSupport, type CompositionInput, type LetterSource } from '@lab/lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas'))
const only = new Set(process.argv.slice(3))

const project = async (id: string) => (await Bun.file(join(REPO, 'projects', id, 'project.json')).json()) as Project

type Piece = { name: string; text: string; patch: Partial<CompositionInput>; source: () => Promise<LetterSource> | LetterSource; scale?: number }

export const PIECES: Piece[] = [
  {
    name: 'nasqa',
    text: 'nasqa',
    source: organicSource,
    patch: {
      seed: 11,
      layout: { path: { kind: 'arc', bend: 0.12 }, tracking: -0.06, lead: 1.08, case: 'as-is' },
      style: { grow: 0.78, interlock: 0.62, symmetry: 0.35, chaos: 0.45, weight: 0.092, whip: 0.7, swell: 0.65, web: 0.65, drip: 0.5, hook: 0.75, sigils: 2, silk: 0.5, field: 0.7 },
      finish: { kind: 'silver', intensity: 0.75, ink: '#eef0f2', background: '#000000', grain: 0.5 },
      canvas: { width: 2400, height: 1400, padding: 0.06 },
    },
  },
  {
    name: 'nasqa-diagonal',
    text: 'nasqa',
    source: organicSource,
    patch: {
      seed: 23,
      layout: { path: { kind: 'diagonal', angle: 26 }, tracking: 0.05, lead: 1.45, case: 'as-is' },
      // stagger the bowls so a-s-q-a interlock instead of stacking ring on ring
      letters: [null, { dy: -0.1 }, { dy: 0.08, scale: 1.06 }, { dy: -0.14, scale: 0.96, seed: 1 }, { dx: 0.22, dy: 0.02 }],
      style: { grow: 0.85, interlock: 0.8, symmetry: 0.25, chaos: 0.5, weight: 0.09, whip: 0.75, swell: 0.7, web: 0.5, drip: 0.6, hook: 0.8, sigils: 3, silk: 0.5, field: 0.7 },
      finish: { kind: 'silver', intensity: 0.8, ink: '#eef0f2', background: '#000000', grain: 0.55 },
      canvas: { width: 2000, height: 2000, padding: 0.06 },
    },
  },
  {
    name: 'nasqa-emblem',
    text: 'nasqa',
    source: organicSource,
    patch: {
      seed: 41,
      layout: { path: { kind: 'arc', bend: 0.34 }, tracking: 0.08, lead: 1, case: 'as-is', mirror: true },
      // centre s as the axis, outer letters tilted inward. More air than symmetry: open tracking, a light centre s, and the
      // n and the last a on a lighter growth/web budget with their own seed, so every counter breathes and the word reads at a glance
      letters: [{ rotate: 6, grow: 0.38, web: 0.05, seed: 7 }, null, { scale: 1.12, grow: 0.42 }, null, { rotate: -6, grow: 0.38, web: 0.05, seed: 7 }],
      style: { grow: 0.76, interlock: 0.3, symmetry: 0.95, chaos: 0.35, weight: 0.078, whip: 0.85, swell: 0.6, web: 0.38, drip: 0.55, hook: 0.75, sigils: 4, silk: 0.5, field: 0.7 },
      finish: { kind: 'silver', intensity: 0.7, ink: '#eef0f2', background: '#000000', grain: 0.5 },
      canvas: { width: 2000, height: 2000, padding: 0.08 },
    },
  },
  {
    name: 'nasqa-fractura',
    text: 'nasqa',
    source: async () => fontSource(await project('quebrada')),
    patch: {
      seed: 3,
      source: { kind: 'font', project: 'quebrada' },
      layout: { path: { kind: 'line' }, tracking: 0.02, lead: 1, case: 'as-is' },
      style: { interlock: 0.25, grow: 0.6, hook: 0.7 },
      finish: { kind: 'engrave', intensity: 0.7, ink: '#f1efe9', background: '#0b0b0c', grain: 0.5 },
      canvas: { width: 2400, height: 1100, padding: 0.08 },
    },
  },
  {
    name: 'nasqa-mono',
    text: 'nasqa',
    source: organicSource,
    patch: {
      seed: 11,
      layout: { path: { kind: 'arc', bend: 0.12 }, tracking: -0.06, lead: 1.08, case: 'as-is' },
      style: { grow: 0.78, interlock: 0.62, symmetry: 0.35, chaos: 0.45, weight: 0.092, whip: 0.7, swell: 0.65, web: 0.65, drip: 0.5, hook: 0.75, sigils: 2, silk: 0.5, field: 0.7 },
      finish: { kind: 'mono', intensity: 0.7, ink: '#f1efe9', background: '#000000', grain: 0.5 },
      canvas: { width: 2400, height: 1400, padding: 0.06 },
    },
  },
]

if (import.meta.main) for (const piece of PIECES) {
  if (only.size && !only.has(piece.name)) continue
  const comp = newComposition(piece.name, piece.text, piece.patch)
  const t0 = performance.now()
  const scene = compose(comp, await piece.source())
  const svg = renderSvg(scene, { finish: comp.finish, title: piece.text })
  assertSafeSvg(svg)
  const t1 = performance.now()
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: comp.canvas.width * (piece.scale ?? 1) } }).render()
  await Bun.write(join(out, `lettering-${piece.name}.png`), img.asPng())
  await Bun.write(join(out, `lettering-${piece.name}.svg`), svg)
  const pdf = renderPdf(scene, { finish: comp.finish, title: piece.text })
  await Bun.write(join(out, `lettering-${piece.name}.pdf`), pdf)
  console.log(`${piece.name}: ${scene.stats.ribbons} ribbons, ${scene.stats.points} pts, svg ${(svg.length / 1024).toFixed(0)} KB, pdf ${(pdf.length / 1024).toFixed(0)} KB, compose+svg ${Math.round(t1 - t0)} ms, png ${Math.round(performance.now() - t1)} ms`)
  // §8 metrics: longest straight stroke edge (fraction of cap), thick:hair, left↔right mirror overlap of the ink
  const { width: w, height: h, pixels } = img
  const bg = parseInt(comp.finish.background.slice(1, 3), 16)
  const on = (x: number, y: number) => Math.abs(pixels[(y * w + x) * 4] - bg) > 40
  let inter = 0, uni = 0
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const a = on(x, y), b = on(w - 1 - x, y)
    inter += +(a && b)
    uni += +(a || b)
  }
  const st = straightness(scene)
  console.log(`  straight ${Object.entries(st).map(([k, v]) => `${k} ${(v * 100).toFixed(1)}%`).join(', ')} · thick:hair ${thickToHair(scene).toFixed(0)}:1 · mirror overlap ${(inter / uni).toFixed(3)}`)
  const webs = webSupport(scene)
  if (webs.length) console.log(`  webs ${webs.map((w) => `${w.letter}:${w.kind} ${w.anchors.length} on ink${w.loose.length || w.floating ? ` (${w.loose.length} loose, ${w.floating} floating)` : ''}`).join(' · ')}`)
}
