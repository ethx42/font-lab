/**
 * Webs before vs after (style.silk): the hero with the recipe orb webs and with grown webs, whole and counter by counter,
 * the grown webs' fastenings on ink marked (orange: the main piece's anchors; cyan: strays and hanging strands; red: any
 * loose end) → propuestas/lettering-telaranas.png; prints each counter's reading and species, SVG sizes, points, timings.
 * Usage: bun scripts/lettering-telaranas.ts [out-dir] [silk]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { compose, newComposition, organicSource, renderSvg, thickToHair, webSupport, type Composition, type Scene } from '@lab/lettering'
import { type Species, readCounter, speciesFor } from '../packages/lettering/src/organic/silk'
import { skeletonFor } from '../packages/lettering/src/organic/skeletons'
import { stream } from '../packages/lettering/src/rng'
import { PIECES } from './lettering'

const out = resolve(process.argv[2] ?? join(import.meta.dir, '..', 'propuestas'))
const silk = Number(process.argv[3] ?? 0.5)
const ZOOM = 3

const variant = (name: string, s: number): Composition => {
  const p = PIECES.find((x) => x.name === name)!
  return newComposition(p.name, p.text, { ...p.patch, style: { ...p.patch.style, silk: s } })
}

/** Each counter's world box (its letter's frame read off the quad) with the species grown there. */
const counters = (comp: Composition, scene: Scene) =>
  scene.letters.flatMap((l) => {
    const sk = skeletonFor(l.char, comp.letters[l.index]?.variant ?? 0)
    if (!sk) return []
    const plan = organicSource().plan({ index: l.index, char: l.char, seed: comp.seed, style: comp.style, override: comp.letters[l.index] ?? null })!
    const bones = plan.build(new Set()).ribbons.filter((r) => r.kind === 'bone')
    const [q0, q1, , q3] = l.quad, h = plan.ascent + plan.descent
    const world = (x: number, y: number) => ({ x: q0.x + ((q1.x - q0.x) * x) / plan.advance + ((q3.x - q0.x) * (y + plan.ascent)) / h, y: q0.y + ((q1.y - q0.y) * x) / plan.advance + ((q3.y - q0.y) * (y + plan.ascent)) / h })
    const rng = stream(comp.seed, 'organic', l.index, l.char, comp.letters[l.index]?.seed ?? 0)
    let prev: Species | undefined
    return sk.counters.map((c, ci) => {
      const rd = readCounter(c, bones)
      const species = (prev = speciesFor(rd, rng.fork('nests').fork(ci).fork('silk').fork('species'), prev))
      const R = Math.max(rd.radius, Math.min(c.rx, c.ry)) * 1.6
      const a = world(rd.c.x - R, rd.c.y - R), b = world(rd.c.x + R, rd.c.y + R)
      return { label: `${l.char}${l.index}${sk.counters.length > 1 ? `.${ci}` : ''}`, species, rd, box: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), s: Math.abs(b.x - a.x) } }
    })
  })

const shots: { comp: Composition; scene: Scene; png: Buffer; svgKB: number }[] = []
for (const s of [0, silk]) {
  const comp = variant('nasqa', s)
  const t0 = performance.now()
  const scene = compose(comp, organicSource())
  const svg = renderSvg(scene, { finish: comp.finish })
  const ms = performance.now() - t0
  shots.push({ comp, scene, png: new Resvg(svg, { fitTo: { mode: 'zoom', value: ZOOM } }).render().asPng(), svgKB: svg.length / 1024 })
  console.log(`hero silk ${s}: svg ${(svg.length / 1024).toFixed(0)} KB, ${scene.stats.points} pts, compose+svg ${Math.round(ms)} ms, thick:hair ${thickToHair(scene).toFixed(0)}:1`)
}
for (const name of ['nasqa-diagonal', 'nasqa-emblem']) {
  const [a, b] = [0, silk].map((s) => {
    const comp = variant(name, s)
    const t0 = performance.now()
    const scene = compose(comp, organicSource())
    const svg = renderSvg(scene, { finish: comp.finish })
    return { kb: svg.length / 1024, pts: scene.stats.points, ms: performance.now() - t0, th: thickToHair(scene) }
  })
  console.log(`${name}: svg ${a.kb.toFixed(0)} → ${b.kb.toFixed(0)} KB (${b.kb >= a.kb ? '+' : ''}${(b.kb - a.kb).toFixed(0)}), pts ${a.pts} → ${b.pts}, ${Math.round(a.ms)} → ${Math.round(b.ms)} ms, thick:hair ${a.th.toFixed(0)} → ${b.th.toFixed(0)}:1`)
}
console.log(`hero svg delta: ${(shots[1].svgKB - shots[0].svgKB).toFixed(0)} KB`)

const cs = counters(shots[1].comp, shots[1].scene)
for (const c of cs) console.log(`  ${c.label.padEnd(5)} closed ${c.rd.closed.toFixed(2)} radius ${c.rd.radius.toFixed(0)} narrow ${c.rd.narrow.toFixed(0)} gap ${Math.round((c.rd.gap * 180) / Math.PI)}° → ${c.species}`)

// sheet: the whole hero before | after on top, then every counter as a before/after pair, labelled with its species
const { width: W, height: H } = shots[0].scene
const C = 900, top = 44, h1 = Math.round((C * H) / W), T = 300, per = 3
const href = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`
const support = webSupport(shots[1].scene)
const ring = (p: { x: number; y: number }, r: number, c: string, w: number) => `<circle cx="${p.x * ZOOM}" cy="${p.y * ZOOM}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const marks = (r: number, w: number) =>
  support.map((ws) => {
    const main = (p: { x: number; y: number }) => ws.anchors.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 2)
    return [...ws.held.map((p) => ring(p, r * (main(p) ? 1 : 0.7), main(p) ? '#ff7a2e' : '#33d6ff', w)), ...ws.loose.map((p) => ring(p, r * 1.4, '#ff2a2a', w * 1.5))].join('')
  }).join('')
const crop = (png: Buffer, box: { x: number; y: number; s: number }, x: number, y: number, marked = false) =>
  `<svg x="${x}" y="${y}" width="${T}" height="${T}" viewBox="${box.x * ZOOM} ${box.y * ZOOM} ${box.s * ZOOM} ${box.s * ZOOM}"><image width="${W * ZOOM}" height="${H * ZOOM}" href="${href(png)}"/>${marked ? marks((box.s * ZOOM) / 42, (box.s * ZOOM) / 170) : ''}</svg>`
const text = (x: number, y: number, s: string, size = 20) => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${size}" fill="#d8d8d8">${s}</text>`
let body = text(16, 30, 'antes · receta (orbe en cada hueco)') + text(C + 16, 30, `después · seda ${silk}: cada hueco teje según su forma, anclada en tinta`)
body += shots.map((s, i) => `<svg x="${i * C}" y="${top}" width="${C}" height="${h1}" viewBox="0 0 ${W * ZOOM} ${H * ZOOM}"><image width="${W * ZOOM}" height="${H * ZOOM}" href="${href(s.png)}"/>${i ? marks(14, 4) : ''}</svg>`).join('')
const y0 = top + h1 + 20
const before = counters(shots[0].comp, shots[0].scene)
cs.forEach((c, i) => {
  const x = (i % per) * (2 * T + 20), y = y0 + Math.floor(i / per) * (T + 40)
  const b = before.find((o) => o.label === c.label)!
  const had = shots[0].scene.ribbons.some((r) => r.web && r.letter === +c.label.slice(1).split('.')[0] && r.pts.some((p) => p.x > b.box.x && p.x < b.box.x + b.box.s && p.y > b.box.y && p.y < b.box.y + b.box.s))
  // what actually grew there (after any downgrade): the webs of this letter whose anchors centre on the crop
  const inBox = (p: { x: number; y: number }) => p.x > c.box.x && p.x < c.box.x + c.box.s && p.y > c.box.y && p.y < c.box.y + c.box.s
  const mid = (ps: { x: number; y: number }[]) => ({ x: ps.reduce((t, p) => t + p.x, 0) / ps.length, y: ps.reduce((t, p) => t + p.y, 0) / ps.length })
  const grown = support.filter((w) => w.letter === +c.label.slice(1).split('.')[0] && w.anchors.length && inBox(mid(w.anchors)))
  const after = grown.map((w) => `${w.kind} (${w.anchors.length} en tinta)`).join(' + ') || 'nada'
  body += text(x + 8, y + 26, `${c.label}: ${had ? 'orbe de receta' : 'sin tela'} → ${after}`, 17)
  body += crop(shots[0].png, b.box, x, y + 36) + crop(shots[1].png, c.box, x + T, y + 36, true)
})
const Wt = Math.max(2 * C, per * (2 * T + 20)), Ht = y0 + Math.ceil(cs.length / per) * (T + 40) + 44
body += text(16, Ht - 16, `anclajes en tinta: naranja, la pieza principal de cada tela · cian, hilos sueltos y hebras colgantes · rojo, extremo en el aire (${support.reduce((n, w) => n + w.loose.length, 0)})`, 17)
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wt}" height="${Ht}"><rect width="100%" height="100%" fill="#000"/>${body}</svg>`
await Bun.write(join(out, 'lettering-telaranas.png'), new Resvg(sheet, { font: { loadSystemFonts: true } }).render().asPng())
console.log('wrote', join(out, 'lettering-telaranas.png'))
