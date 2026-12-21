import { describe, expect, test } from 'bun:test'
import { type Glyph, sideBearing } from '../build'
import { autoKern, kernGroups } from '../kerning'
import { resolve } from '../params'
import { type Project, buildMaster, glyphDefs, masterParams, newProject, projectToIR } from '../project'
import { GLYPHS, figureFea, withPnum } from '.'
import { PNUM_SIDES } from './figures'

const FIGS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const p = newProject('pnum')
const built = p.masters.map((m) => ({ m, gs: new Map(buildMaster(p, m).map((g) => [g.name, g])) }))
const points = (g: Glyph) => g.contours.flatMap((c) => c.flatMap((s) => (s.kind === 'L' ? [s.p0, s.p1] : [s.p0, s.c1, s.c2, s.p1])))

describe('proportional figures (pnum)', () => {
  test('an unencoded alternate per figure: the tabular outline out of its cell, spaced by its own side kinds', () => {
    for (const { m, gs } of built) {
      const c = resolve(masterParams(m))
      for (const n of FIGS) {
        const tab = gs.get(n)!, alt = gs.get(`${n}.pnum`)!
        expect(alt.unicode).toBeNull()
        expect(alt.category).toBe('figure')
        const [a, b] = [points(alt), points(tab)]
        expect(a.length).toBe(b.length)
        const dx = a[0].x - b[0].x
        a.forEach((q, i) => (expect(q.x - b[i].x).toBeCloseTo(dx, 6), expect(q.y).toBe(b[i].y)))
        const [left, right] = PNUM_SIDES[n]
        expect(Math.abs(alt.lsb - sideBearing(c, left, 'figure'))).toBeLessThanOrEqual(1)
        expect(Math.abs(alt.rsb - sideBearing(c, right, 'figure'))).toBeLessThanOrEqual(1)
      }
      const advances = FIGS.map((n) => gs.get(`${n}.pnum`)!.advance)
      expect(new Set(advances).size).toBeGreaterThan(5)
      // the 1 loses most of its cell; the 7 and the 1 no longer carry the cell's white
      expect(gs.get('one.pnum')!.advance).toBeLessThan(gs.get('one')!.advance * 0.8)
      for (const n of ['one', 'seven']) expect(gs.get(`${n}.pnum`)!.lsb + gs.get(`${n}.pnum`)!.rsb).toBeLessThan(gs.get(n)!.lsb + gs.get(n)!.rsb)
    }
  })

  test('the 1 is open on the left and a stem on the right, the 7 a bar on the left and a diagonal on the right', () => {
    expect(PNUM_SIDES.one).toEqual(['open', 'stem'])
    expect(PNUM_SIDES.seven).toEqual(['open', 'diag'])
    expect(Object.keys(PNUM_SIDES)).toEqual(FIGS)
  })

  test('shape edits of a figure reach its alternate; its centring deltas do not', () => {
    const build = (glyphEdits: Project['glyphEdits']) => new Map(buildMaster({ ...p, glyphEdits }, p.masters[1]).map((g) => [g.name, g]))
    const shape = build({ one: { paramDeltas: { weight: 24 } } }), centred = build({ one: { paramDeltas: { weight: 24 }, lsb: 30, rsb: -30 } })
    const plain = built[1].gs.get('one.pnum')!, alt = shape.get('one.pnum')!
    expect(alt.xMax - alt.xMin).toBeCloseTo(shape.get('one')!.xMax - shape.get('one')!.xMin, 6)
    expect(alt.xMax - alt.xMin).toBeGreaterThan(plain.xMax - plain.xMin)
    expect(centred.get('one')!.xMin).not.toBe(shape.get('one')!.xMin)
    expect(JSON.stringify(centred.get('one.pnum'))).toBe(JSON.stringify(alt))
  })

  test('pnum maps every default figure to its alternate and tnum maps it back, for sans only', () => {
    const fea = projectToIR(p).features!
    const block = (tag: string) => fea.match(new RegExp(`feature ${tag} \\{([^}]*)\\} ${tag};`))![1]
    for (const n of FIGS) {
      expect(block('pnum')).toContain(`sub ${n} by ${n}.pnum;`)
      expect(block('tnum')).toContain(`sub ${n}.pnum by ${n};`)
    }
    for (const lib of ['deco', 'elastic', 'fractura', 'organic'] as const) {
      expect(glyphDefs('latin-es', lib).some((d) => d.feature)).toBe(false)
      expect(figureFea(glyphDefs('latin-es', lib))).toBe('')
    }
    // text set with pnum on: the digits reach the alternates, nothing else moves
    const gs = [...built[1].gs.values()]
    const on = new Map(withPnum(gs, glyphDefs(p.charset)).map((g) => [g.name, g]))
    FIGS.forEach((n, i) => (expect(on.get(`${n}.pnum`)!.unicode).toBe(0x30 + i), expect(on.get(n)!.unicode).toBeNull()))
    for (const g of gs) if (!FIGS.includes(g.name) && !g.name.endsWith('.pnum')) expect(on.get(g.name)).toBe(g)
  })
})

describe('defaults unchanged', () => {
  test('default figures stay tabular and centred, mapped from the digits; the alternates come after them in the glyph order', () => {
    const ir = projectToIR(p)
    FIGS.forEach((n, i) => expect(ir.cmap[String(0x30 + i)]).toBe(n))
    for (const { gs } of built) {
      expect(new Set(FIGS.map((n) => gs.get(n)!.advance)).size).toBe(1)
      for (const n of FIGS) expect(Math.abs(gs.get(n)!.lsb - gs.get(n)!.rsb)).toBeLessThanOrEqual(1)
    }
    const lastFig = Math.max(...FIGS.map((n) => ir.glyphOrder.indexOf(n)))
    for (const n of FIGS) expect(ir.glyphOrder.indexOf(`${n}.pnum`)).toBeGreaterThan(lastFig)
    expect(GLYPHS.filter((d) => d.feature === 'pnum').map((d) => [d.name, d.unicode])).toEqual(FIGS.map((n) => [`${n}.pnum`, null]))
  })

  test('tabular figures never kern; the alternates kern through their own classes and leave every other pair as it was', () => {
    const defs = glyphDefs(p.charset)
    const reg = p.masters[1]
    const gs = [...built[1].gs.values()]
    const pairs = autoKern(gs, defs, reg.params)
    const groups = kernGroups(defs)
    const members = (cls: string) => groups[cls.slice(1)]
    expect(pairs.some((k) => [k.left, k.right].some((c) => members(c).some((n) => FIGS.includes(n))))).toBe(false)
    for (const n of FIGS) expect([groups[`KL_${n}.pnum`], groups[`KR_${n}.pnum`]]).toEqual([[`${n}.pnum`], [`${n}.pnum`]])
    const mine = pairs.filter((k) => k.left.includes('.pnum') || k.right.includes('.pnum'))
    expect(mine.length).toBeGreaterThan(0)
    const without = autoKern(gs.filter((g) => !g.name.endsWith('.pnum')), defs.filter((d) => !d.feature), reg.params)
    expect(pairs.filter((k) => !mine.includes(k))).toEqual(without)
  })
})
