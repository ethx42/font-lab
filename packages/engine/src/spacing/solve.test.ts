import { describe, expect, test } from 'bun:test'
import type { Glyph } from '../build'
import type { GlyphCategory } from '../glyphs/types'
import { type Contour, bounds, pt } from '../geometry'
import { perceptFont } from '../perception'
import { buildMaster, newProject } from '../project'
import { balanceFonts, solveSpacing } from './solve'

const poly = (...xy: number[]): Contour => {
  const ps = Array.from({ length: xy.length / 2 }, (_, i) => pt(xy[2 * i], xy[2 * i + 1]))
  return ps.map((p, i) => ({ kind: 'L' as const, p0: p, p1: ps[(i + 1) % ps.length] }))
}
const box = (x0: number, y0: number, x1: number, y1: number) => poly(x0, y0, x1, y0, x1, y1, x0, y1)
const glyph = (name: string, contours: Contour[], advance: number, category: GlyphCategory = 'lower'): Glyph => {
  const b = bounds(contours)!
  return { name, unicode: name.codePointAt(0)!, category, advance, lsb: b.xMin, rsb: advance - b.xMax, contours, xMin: b.xMin, xMax: b.xMax, yMin: b.yMin, yMax: b.yMax, anchorX: advance / 2 }
}

/** Letters drawn and spaced like the controls, and an i set `loose` units too far from its left neighbour. */
const synthetic = (loose: number) => {
  const stems = [box(60, 0, 140, 500), box(360, 0, 440, 500)]
  const caps = [box(70, 0, 160, 700), box(430, 0, 520, 700)]
  return perceptFont(
    [...'nohum'].map((c) => glyph(c, stems, 500)).concat(glyph('i', [box(60 + loose, 0, 140 + loose, 500)], 200 + loose), glyph('H', caps, 590, 'upper'), glyph('O', caps, 590, 'upper')),
    { xHeight: 500, capHeight: 700 },
  )
}

describe('tabular figures', () => {
  test('a centred glyph keeps its cell: sidebearing deltas move its ink by half their difference, equal deltas change nothing', () => {
    const p = newProject('cell')
    const one = (lsb?: number, rsb?: number) => buildMaster({ ...p, glyphEdits: lsb === undefined ? {} : { one: { lsb, rsb } } }, p.masters[1]).find((g) => g.name === 'one')!
    const base = one(), moved = one(30, -10)
    expect(moved.advance).toBe(base.advance)
    expect(moved.xMin - base.xMin).toBeCloseTo(20, 6)
    expect([moved.lsb - base.lsb, moved.rsb - base.rsb]).toEqual([20, -20])
    expect(JSON.stringify(one(12, 12))).toBe(JSON.stringify(base))
  })
})

describe('white equilibrium spacing', () => {
  test('a side set too loose is pulled back to the white of the controls; sides spaced like them stay put', () => {
    const r = balanceFonts([{ id: 'm', font: synthetic(80) }])
    const by = (c: string, side: string) => r.sides.find((s) => s.char === c && s.side === side)!
    expect(by('i', 'left').status).toBe('proposed')
    expect(Math.abs(by('i', 'left').solved + 80)).toBeLessThan(6)
    expect(by('i', 'right').status).toBe('within-deadband')
    for (const c of 'hum') for (const side of ['left', 'right']) expect(by(c, side).status).toBe('within-deadband')
    // the controls are the yardstick: they are never candidates
    expect(r.sides.some((s) => 'noHO'.includes(s.char))).toBe(false)
    expect(JSON.stringify(balanceFonts([{ id: 'm', font: synthetic(80) }]))).toBe(JSON.stringify(r))
  })

  test('nothing to do on a font whose letters are spaced like its controls', () => {
    expect(balanceFonts([{ id: 'm', font: synthetic(0) }]).sides.filter((s) => s.status === 'proposed')).toEqual([])
  })

  test(
    'Lab Sans: the j gap narrows within the descender clearance, G| returns to the control spread, tabular figures only move their ink',
    () => {
      const sol = solveSpacing(newProject('spacing'))
      expect(sol.sides.some((s) => 'noHO0'.includes(s.char))).toBe(false)
      expect(sol.centring.find((c) => c.char === '1')!.perMaster.every((m) => m.offset! < -30)).toBe(true)

      // tabular figures: one degree of freedom, so their sides always move by opposite amounts, and the build honours it
      const figs = sol.sides.filter((s) => s.band === 'fig')
      expect(figs.every((s) => s.centred)).toBe(true)
      for (const l of figs.filter((s) => s.side === 'left')) {
        const r = figs.find((s) => s.glyph === l.glyph && s.side === 'right')!
        expect([r.status, r.delta]).toEqual([l.status, -l.delta || 0])
      }
      const one = figs.find((s) => s.char === '1' && s.side === 'left')!
      expect(one.status).toBe('proposed')
      expect(one.delta).toBeLessThan(-30)
      const oneR = figs.find((s) => s.char === '1' && s.side === 'right')!
      one.after.forEach((a, i) => expect(Math.abs(a.dev - oneR.after[i].dev)).toBeLessThan(0.05))
      const fe = sol.groups.find((g) => g.id === 'figures')!.edits
      for (const e of Object.values(fe)) expect(e.lsb).toBe(-e.rsb!)
      // the proportional alternates own their spacing: a centring move never reaches them
      expect(Object.keys(fe).some((n) => n.endsWith('.pnum'))).toBe(false)

      const j = sol.sides.find((s) => s.glyph === 'j' && s.side === 'left')!
      expect(j.status).toBe('proposed')
      expect(j.delta).toBeLessThan(-40)
      expect(j.delta).toBeGreaterThan(j.solved)
      expect(j.after.every((a, i) => a.dev < j.perMaster[i].dev - 0.25)).toBe(true)

      const G = sol.sides.find((s) => s.glyph === 'G' && s.side === 'right')!
      expect(G.status).toBe('proposed')
      G.after.forEach((a, i) => expect(Math.abs(a.residual)).toBeLessThanOrEqual(sol.masters[i].spread.cap))

      // proposals carry sidebearing deltas only, and no glyph sits in two groups
      const names = sol.groups.flatMap((g) => Object.keys(g.edits))
      expect(new Set(names).size).toBe(names.length)
      for (const g of sol.groups) for (const e of Object.values(g.edits)) expect(Object.keys(e).every((k) => k === 'lsb' || k === 'rsb')).toBe(true)
    },
    120_000,
  )

  test(
    'proportional figures (pnum) are measured as text set with the feature: their own side kinds, no cell, and the cell white gone',
    () => {
      const p = newProject('pnum')
      const tab = solveSpacing(p, { masters: ['regular'] }), pro = solveSpacing(p, { masters: ['regular'], figures: 'proportional' })
      const figs = pro.sides.filter((s) => s.band === 'fig')
      expect(figs.length).toBeGreaterThan(10)
      expect(figs.every((s) => s.glyph.endsWith('.pnum') && !s.centred)).toBe(true)
      expect(pro.centring).toEqual([])
      expect(figs.some((s) => s.char === '0')).toBe(false)
      const side = (sol: typeof pro, ch: string, s: 'left' | 'right') => sol.sides.find((x) => x.char === ch && x.side === s)!
      expect([side(pro, '1', 'left').kind, side(pro, '1', 'right').kind, side(pro, '7', 'left').kind, side(pro, '7', 'right').kind]).toEqual(['open', 'stem', 'open', 'diag'])
      // in units: the 1 and the 7 shed the white their cell gave them; the 1's stem and the 7's diagonal sit at the 00 white
      for (const ch of '17') {
        const white = (sol: typeof pro) => side(sol, ch, 'left').perMaster[0].white + side(sol, ch, 'right').perMaster[0].white
        expect(white(pro)).toBeLessThan(white(tab) * 0.75)
        expect(Math.abs(side(pro, ch, 'right').perMaster[0].dev)).toBeLessThan(0.1)
      }
      for (const g of pro.groups) for (const n of Object.keys(g.edits)) expect(/^(zero|one|two|three|four|five|six|seven|eight|nine)$/.test(n)).toBe(false)
    },
    60_000,
  )
})
