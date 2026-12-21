/**
 * Round-5 spikes (analysis-nature-of-code §7): the hero before vs A (counter field) vs B (coherent noise) vs A+B, with a
 * zoom on s/q → propuestas/lettering-spikes.png, plus metrics for the hero and the emblem.
 * Usage: bun scripts/lettering-spikes.ts [out-dir] [field] [reach]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { compose, newComposition, organicSource, renderSvg, straightness, thickToHair, type Composition, type Scene, type Style } from '@lab/lettering'
import { skeletonFor } from '../packages/lettering/src/organic/skeletons'
import { PIECES } from './lettering'

const out = resolve(process.argv[2] ?? join(import.meta.dir, '..', 'propuestas'))
const field = Number(process.argv[3] ?? 0.7), reach = Number(process.argv[4] ?? 0.35)
const VARIANTS: [string, Partial<Style>][] = [['antes', {}], ['A · campo', { field, reach }], ['B · ruido', { noise: 1 }], ['A+B', { field, reach, noise: 1 }]]

const variant = (name: string, extra: Partial<Style>): Composition => {
  const p = PIECES.find((x) => x.name === name)!
  return newComposition(p.name, p.text, { ...p.patch, style: { ...p.patch.style, ...extra } })
}

/** Ink overlap of the image with its left↔right flip (ink: red channel off the background by > 40). */
const overlap = (img: { width: number; height: number; pixels: Buffer }) => {
  const { width: w, height: h, pixels } = img
  let inter = 0, uni = 0
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const a = pixels[(y * w + x) * 4] > 40, b = pixels[(y * w + w - 1 - x) * 4] > 40
    inter += +(a && b)
    uni += +(a || b)
  }
  return inter / uni
}

/**
 * Ink inside each counter of s, a and q (ellipse < 0.85, world space), from every ribbon of every owner and kind, split
 * into webs (any letter's, the emblem's mirror twins included) and everything else, by kind.
 */
const intrusions = (comp: Composition, scene: Scene) =>
  scene.letters.filter((l) => /[saq]/.test(l.char)).flatMap((l) => {
    const plan = organicSource().plan({ index: l.index, char: l.char, seed: comp.seed, style: comp.style, override: comp.letters[l.index] ?? null })!
    const sk = skeletonFor(l.char, comp.letters[l.index]?.variant ?? 0)!
    const [q0, q1, , q3] = l.quad, h = plan.ascent + plan.descent
    const ux = { x: (q1.x - q0.x) / plan.advance, y: (q1.y - q0.y) / plan.advance }, uy = { x: (q3.x - q0.x) / h, y: (q3.y - q0.y) / h }
    const det = ux.x * uy.y - ux.y * uy.x
    // world → letter frame (inverse of the placement affine read off the letter's quad)
    const local = (p: { x: number; y: number }) => {
      const dx = p.x - q0.x, dy = p.y - q0.y
      return { x: (dx * uy.y - dy * uy.x) / det, y: (ux.x * dy - ux.y * dx) / det - plan.ascent }
    }
    return sk.counters.map((c, ci) => {
      let own = 0
      const other: Record<string, number> = {}
      for (const r of scene.ribbons) {
        const web = !!r.web
        for (const p of r.pts) {
          const q = local(p)
          if (((q.x - c.c.x) / c.rx) ** 2 + ((q.y - c.c.y) / c.ry) ** 2 >= 0.85) continue
          if (web) own++
          else other[r.kind] = (other[r.kind] ?? 0) + 1
        }
      }
      const rest = Object.entries(other).sort((x, y) => y[1] - x[1])
      return `${l.char}${l.index}${sk.counters.length > 1 ? `.${ci}` : ''} web ${own} · other ${rest.reduce((t, [, n]) => t + n, 0)}${rest.length ? ` (${rest.map(([k, n]) => `${k} ${n}`).join(', ')})` : ''}`
    })
  })

const report = (label: string, comp: Composition, scene: Scene, img: { width: number; height: number; pixels: Buffer }) => {
  const st = straightness(scene)
  console.log(`${label.padEnd(24)} max straight ${(Math.max(...Object.values(st)) * 100).toFixed(1)}% · thick:hair ${thickToHair(scene).toFixed(0)}:1 · overlap ${overlap(img).toFixed(3)}`)
  for (const line of intrusions(comp, scene)) console.log(`    ${line}`)
}

const heroes: { label: string; png: Buffer; scene: Scene }[] = []
for (const [label, extra] of VARIANTS) {
  for (const piece of ['nasqa', 'nasqa-emblem']) {
    const comp = variant(piece, extra)
    const scene = compose(comp, organicSource())
    const img = new Resvg(renderSvg(scene, { finish: comp.finish })).render()
    report(`${piece} ${label}`, comp, scene, img)
    if (piece === 'nasqa') heroes.push({ label, png: img.asPng(), scene })
    else if (process.env.EMBLEMS) await Bun.write(join(process.env.EMBLEMS, `emblem-${label.replace(/[^A-Za-z+]/g, '')}.png`), img.asPng())
  }
}

// sheet: one column per variant, the whole hero on top and below a zoom on its own s and q (noise refits the layout,
// so each column frames its letters; the zoom scale is the same everywhere)
const { width: W, height: H } = heroes[0].scene
const sqBox = (sc: Scene) => {
  const sq = sc.letters.filter((l) => l.char === 's' || l.char === 'q')
  return { x0: Math.min(...sq.map((l) => l.box.x0)) - 30, x1: Math.max(...sq.map((l) => l.box.x1)) + 30, y0: Math.min(...sq.map((l) => l.box.y0)) - 10 }
}
const zw = sqBox(heroes[0].scene).x1 - sqBox(heroes[0].scene).x0, zh = zw * 0.8
const C = 600, top = 40, h1 = Math.round((C * H) / W), h2 = Math.round(C * 0.8)
const col = (h: (typeof heroes)[number], i: number) => {
  const href = `data:image/png;base64,${h.png.toString('base64')}`
  const b = sqBox(h.scene), zx0 = (b.x0 + b.x1) / 2 - zw / 2, zy0 = b.y0
  return (
    `<text x="${i * C + 16}" y="28" font-family="Helvetica" font-size="20" fill="#d8d8d8">${h.label}</text>` +
    `<svg x="${i * C}" y="${top}" width="${C}" height="${h1}" viewBox="0 0 ${W} ${H}"><image width="${W}" height="${H}" href="${href}"/></svg>` +
    `<svg x="${i * C}" y="${top + h1 + 8}" width="${C}" height="${h2}" viewBox="${zx0} ${zy0} ${zw} ${zh}"><image width="${W}" height="${H}" href="${href}"/></svg>` +
    (i ? `<rect x="${i * C - 1}" y="0" width="2" height="${top + h1 + 8 + h2}" fill="#333"/>` : '')
  )
}
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${C * heroes.length}" height="${top + h1 + 8 + h2}"><rect width="100%" height="100%" fill="#000"/>${heroes.map(col).join('')}</svg>`
await Bun.write(join(out, 'lettering-spikes.png'), new Resvg(sheet, { font: { loadSystemFonts: true } }).render().asPng())
console.log('wrote', join(out, 'lettering-spikes.png'))
