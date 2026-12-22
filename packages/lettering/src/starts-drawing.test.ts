import { expect, test } from 'bun:test'
import { buildMaster, outlineOf, type Glyph } from '@lab/engine'
import { STARTS } from './starts'

const NAMES = ['n', 'a', 'H', 'O', 'eight', 'comma']
const points = (g: Glyph) => g.contours.flat().flatMap((s) => [s.p0.x, s.p0.y, ...(s.kind === 'C' ? [s.c1.x, s.c1.y, s.c2.x, s.c2.y] : [])])

for (const s of STARTS)
  if (s.id !== 'lienzo') test(`${s.id}: a letter converted into an outline looks the same on every master`, () => {
    const p = s.make('x', 'X'), q = { ...p, glyphEdits: Object.fromEntries(NAMES.map((n) => [n, { drawing: outlineOf(p, n) }])) }, only = new Set(NAMES)
    for (const m of p.masters) {
      const a = buildMaster(p, m, only), b = buildMaster(q, m, only)
      a.forEach((g, i) => {
        const x = points(g), y = points(b[i])
        expect([g.name, b[i].advance, y.length]).toEqual([g.name, g.advance, x.length])
        expect(Math.max(0, ...x.map((v, k) => Math.abs(v - y[k])))).toBeLessThan(0.03)
      })
    }
  }, 60_000)
