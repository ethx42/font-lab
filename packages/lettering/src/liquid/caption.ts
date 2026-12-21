/**
 * Pie: a small technical caption under the word, set in a real font (Lab Sans through the engine adapter): a mark, two
 * lines with a rule leading into the second one, and outlined pills. Returned as flat polygons (holes wind the other
 * way) in a frame that starts at (0, 0), sized to `width` × `height` world units.
 */
import { type Pt, boxValid, emptyBox, flattenOutline, growBox } from '../geom'
import type { LetterSource, PlanCtx } from '../types'
import type { LiquidCaption } from './style'

type Polys = Pt[][]
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
const capsule = (x0: number, y0: number, x1: number, y1: number, ccw = false): Pt[] => {
  const r = (y1 - y0) / 2, n = 10
  const arc = (cx: number, a0: number) => Array.from({ length: n + 1 }, (_, i) => ({ x: cx + r * Math.cos(a0 + (Math.PI * i) / n), y: y0 + r + r * Math.sin(a0 + (Math.PI * i) / n) }))
  const p = [...arc(x1 - r, -Math.PI / 2), ...arc(x0 + r, Math.PI / 2)]
  return ccw ? p.reverse() : p
}

/** Text run in a source's units (em 1000), baseline at y = 0; returns polygons and the advance. */
const run = (src: LetterSource, style: PlanCtx['style'], text: string, size: number, track = 0.04): { polys: Polys; width: number } => {
  const s = size / 1000
  const polys: Polys = []
  let x = 0
  for (const char of text) {
    if (/\s/u.test(char)) {
      x += src.spaceAdvance + track * 1000
      continue
    }
    const plan = src.plan({ index: 0, char, seed: 1, style, override: null })
    if (!plan) continue
    for (const o of plan.build(new Set()).fills.flat()) polys.push(flattenOutline(o, 6).map((p) => ({ x: (p.x + x) * s, y: p.y * s })))
    x += plan.advance + track * 1000
  }
  return { polys, width: Math.max(0, x - track * 1000) * s }
}

/** Shift a run so its baseline sits at (x, y). */
const at = (r: Polys, x: number, y: number) => r.map((poly) => poly.map((p) => ({ x: p.x + x, y: p.y + y })))

export const captionBlobs = (cap: LiquidCaption, src: LetterSource, style: PlanCtx['style'], box: { width: number; height: number }): { polys: Polys; width: number; height: number } => {
  const { width: W, height: H } = box
  // two lines of caps: cap height ≈ 0.7 em, line pitch 1.25 em
  const em = H / 2.1
  const capH = em * 0.7
  const line1 = H * 0.36, line2 = line1 + em * 1.25
  const polys: Polys = []
  const mid = W / 2
  // centre: lead word, rule into line 2, line 1 aligned with the start of the text
  const lead = run(src, style, cap.lead.toUpperCase(), em)
  const l1 = run(src, style, cap.lines[0].toUpperCase(), em), l2 = run(src, style, cap.lines[1].toUpperCase(), em)
  const textW = Math.max(l1.width, l2.width), rule = em * 3.2
  const block = lead.width + (lead.width ? em * 0.5 : 0) + rule + em * 0.45 + textW
  const x0 = mid - block / 2 + em * 0.6
  const xRule = x0 + lead.width + (lead.width ? em * 0.5 : 0), xText = xRule + rule + em * 0.45
  polys.push(...at(lead.polys, x0, line2), ...at(l1.polys, xText, line1), ...at(l2.polys, xText, line2))
  const hair = Math.max(em * 0.07, 1)
  polys.push(rect(xRule, line2 - capH / 2 - hair / 2, xRule + rule, line2 - capH / 2 + hair / 2))
  // left: a small mark, three bars leaning like the letters (our own, typographic)
  const mw = em * 1.5, mh = capH * 1.7, mx = Math.max(0, x0 - em * 3.6 - mw), my = line2 - capH * 1.35
  for (let b = 0; b < 3; b++) {
    const bx = mx + (mw * b) / 2.6
    polys.push([{ x: bx + mh * 0.22, y: my }, { x: bx + mh * 0.22 + em * 0.24, y: my }, { x: bx + em * 0.24, y: my + mh }, { x: bx, y: my + mh }])
  }
  polys.push(rect(mx, my + mh + hair * 2, mx + mw + em * 0.3, my + mh + hair * 3))
  // right: outlined pills with short words
  let px = xText + textW + em * 2.2
  for (const t of cap.pills) {
    const r = run(src, style, t.toUpperCase(), em * 0.62)
    const pw = r.width + em * 1.0, y0 = line2 - capH * 1.25, y1 = line2 + capH * 0.25
    polys.push(capsule(px, y0, px + pw, y1), capsule(px + hair, y0 + hair, px + pw - hair, y1 - hair, true))
    polys.push(...at(r.polys, px + (pw - r.width) / 2, line2 - capH * 0.14))
    px += pw + em * 0.35
  }
  const b = emptyBox()
  for (const p of polys) for (const q of p) growBox(b, q)
  if (!boxValid(b)) return { polys: [], width: 0, height: 0 }
  return { polys: polys.map((p) => p.map((q) => ({ x: q.x - b.x0, y: q.y - b.y0 }))), width: b.x1 - b.x0, height: b.y1 - b.y0 }
}
