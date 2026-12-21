import { describe, expect, test } from 'bun:test'
import { breedLitter, candidate, type Level, type LitterSpec } from './breed'
import { FONT_ROOT, type FontGenome, dormant, fontBreed, fontLock, fontPatch, fontProject, fontProposal, lookOf } from './breed-font'
import type { Glyph } from './build'
import { PARAM_SPECS, type Params, paramApplies } from './params'
import { type Project, buildWithParams, defaultMaster, glyphDefs, masterParams, newProject, paramsAt } from './project'

const demo = newProject('demo', 'Lab Sans')
const breed = fontBreed(demo)
const spec = (level: Level, more: Partial<LitterSpec<FontGenome>> = {}): LitterSpec<FontGenome> => ({ parents: [FONT_ROOT], generation: 0, seed: 7, level, ...more })
const SLOW = 60_000

const points = (g: Glyph) => g.contours.flat().flatMap((s) => [s.p0, s.p1, ...(s.kind === 'C' ? [s.c1, s.c2] : [])]).flatMap((q) => [q.x - g.lsb, q.y])
/** Largest coordinate difference of the named glyphs between two projects, on every master and between them; the ink is
 * compared from its own left edge, so a new rhythm (spacing) does not count. */
const drift = (a: Project, b: Project, names: Set<string>) =>
  Math.max(...[...a.masters.map((m) => m.location), { wght: 550 }].map((loc) => {
    const [x, y] = [a, b].map((p) => buildWithParams(p, paramsAt(p, loc), names))
    return Math.max(...x.map((g, i) => { const [u, v] = [points(g), points(y[i])]; return u.length === v.length ? Math.max(0, ...u.map((n, k) => Math.abs(n - v[k]))) : Infinity }))
  }))

describe('Criadero de fuentes', () => {
  test('a litter is full, deterministic, and every child moves all masters together within the ranges', () => {
    const l = breedLitter(breed, spec('media'))
    expect(l.children).toHaveLength(9)
    expect(l.children[0].genome).toBe(FONT_ROOT)
    expect(breedLitter(fontBreed(demo), spec('media')).children.map((c) => breed.key(c.genome))).toEqual(l.children.map((c) => breed.key(c.genome)))
    const ref = demo.masters.map(masterParams)
    for (const { genome } of l.children.slice(1)) {
      const kid = fontProject(demo, genome).masters.map(masterParams)
      for (const s of PARAM_SPECS) {
        const k = s.key as keyof (typeof kid)[0]
        if (s.options) expect(new Set(kid.map((q) => q[k])).size).toBe(1)
        else if (k === 'weight') {
          // the weight scales with each master, and a master at the end of the range stops there
          const scale = (kid[1].weight as number) / (ref[1].weight as number)
          kid.forEach((q, i) => expect(q.weight).toBe(Math.min(s.max!, Math.max(s.min!, Math.round((ref[i].weight as number) * scale)))))
        } else {
          const moved = kid.map((q, i) => (q[k] as number) - (ref[i][k] as number))
          moved.forEach((d) => expect(d).toBeCloseTo(moved[0], 9))
          for (const q of kid) {
            expect(q[k] as number).toBeGreaterThanOrEqual(s.min!)
            expect(q[k] as number).toBeLessThanOrEqual(s.max!)
          }
        }
      }
      expect(genome.shift.slant ?? 0).toBe(0)
    }
  }, SLOW)

  test('levels scale the same draws: Menos refines, Más goes farther, and a child keeps its direction', () => {
    const far = (level: Level) => Array.from({ length: 12 }, (_, i) => candidate(breed, spec(level), i + 1).genome)
    const [menos, mas] = [far('menos'), far('mas')]
    const reach = (gs: FontGenome[]) => gs.reduce((s, g) => s + Math.hypot(...Object.entries(g.shift).map(([k, v]) => v! / (PARAM_SPECS.find((x) => x.key === k)!.max! - PARAM_SPECS.find((x) => x.key === k)!.min!))), 0)
    expect(reach(mas)).toBeGreaterThan(2.5 * reach(menos))
    expect(menos.every((g) => !Object.keys(g.options).length)).toBe(true)
    // where Menos moves a param, Más moves it the same way, unless a new terminal or serif made it meaningless
    menos.forEach((g, i) => Object.entries(g.shift).forEach(([k, v]) => {
      const meaningless = !paramApplies(demo.library, { ...masterParams(defaultMaster(demo)), ...mas[i].options }, k as keyof Params)
      if (k !== 'ascender' && !meaningless) expect(Math.sign(mas[i].shift[k as 'weight'] ?? 0)).toBe(Math.sign(v!))
    }))
  }, SLOW)

  test('a param or a group locked stays as the parent had it', () => {
    const kids = (locks: string[]) => breedLitter(breed, spec('mas', { locks: new Set(locks) })).children.slice(1).map((c) => c.genome)
    expect(kids([fontLock.param('weight')]).every((g) => g.shift.weight === undefined)).toBe(true)
    const shape = PARAM_SPECS.filter((s) => s.group === 'Forma').map((s) => s.key)
    expect(kids([fontLock.group('Forma')]).every((g) => shape.every((k) => !(k in g.shift) && !(k in g.options)))).toBe(true)
  }, SLOW)

  test('a locked letter keeps its outline exactly, on every master and between them, through generations and crosses', () => {
    const p: Project = { ...demo, glyphEdits: { a: { paramDeltas: { aperture: 0.08 }, nudges: [{ stroke: 0, node: 1, dx: 6, dy: 0 }], note: 'mía' }, aacute: { lsb: 4 } } }
    const b = fontBreed(p), locks = new Set([fontLock.glyph('a')])
    const g0 = breedLitter(b, { ...spec('mas', { locks }), parents: [FONT_ROOT] }).children
    const g1 = breedLitter(b, { parents: [g0[1].genome, g0[2].genome], generation: 1, seed: 3, level: 'mas', locks }).children
    const g2 = breedLitter(b, { parents: [g1[3].genome], generation: 2, seed: 4, level: 'mas', locks }).children
    const names = new Set(glyphDefs(p.charset, p.library).filter((d) => d.name === 'a' || d.base === 'a').map((d) => d.name))
    expect(names.size).toBeGreaterThan(5)
    for (const { genome } of [...g0, ...g1, ...g2].slice(1)) {
      const kid = fontProject(p, genome)
      expect(drift(p, kid, names)).toBeLessThan(1e-9)
      // the designer's own edit is still there, under the compensation
      expect(kid.glyphEdits.a).toMatchObject({ nudges: p.glyphEdits.a.nudges, note: 'mía' })
      expect(kid.glyphEdits.aacute.lsb).toBe(4)
      // the lines it stands on, its weight and the family's terminals do not move
      for (const k of ['xHeight', 'weight'] as const) expect(genome.shift[k]).toBeUndefined()
      expect(genome.options).toEqual({})
    }
    // the rest of the font did change
    expect(new Set(g2.map((c) => b.key(c.genome))).size).toBe(g2.length)
    expect(drift(p, fontProject(p, g2[1].genome), new Set(['n', 'o']))).toBeGreaterThan(5)
    // unlocked, it rejoins the family
    expect(Object.keys(candidate(b, { parents: [g2[1].genome], generation: 3, seed: 1, level: 'menos' }, 1).genome.held)).toEqual([])
  }, SLOW)

  test('a lock taken after a pick keeps the letter as that pick drew it', () => {
    const pick = breedLitter(breed, spec('mas')).children[2].genome, locks = new Set([fontLock.glyph('a')])
    const kids = breedLitter(breed, { parents: [pick], generation: 1, seed: 5, level: 'mas', locks }).children.slice(1)
    const names = new Set(['a', 'aacute', 'adieresis'])
    for (const { genome } of kids) expect(drift(fontProject(demo, pick), fontProject(demo, genome), names)).toBeLessThan(1e-9)
    expect(kids.some((c) => drift(demo, fontProject(demo, c.genome), names) > 5)).toBe(true)
  }, SLOW)

  test('a shift the child does not read is not proposed', () => {
    const asleep: FontGenome = { shift: { serifLength: 0.2, weight: 5 }, options: {}, held: { e: { serifLength: 0.1 } } }
    const { masters, glyphEdits } = fontPatch(demo, asleep)
    expect(masters.every((m) => !('serifLength' in m.params) && m.params.weight !== undefined)).toBe(true)
    expect(glyphEdits?.e.paramDeltas).toEqual({ weight: -5 })
    expect(fontPatch(demo, { ...asleep, options: { serif: 'slab' } }).masters.every((m) => m.params.serifLength !== undefined)).toBe(true)
    expect(dormant(demo, asleep)).toEqual(['serifLength'])
    // a first litter only shifts what its own options read, even in a library that ignores the ascenders
    const elastic: Project = { ...newProject('el', 'Elastic'), library: 'elastic' }, b = fontBreed(elastic)
    expect([1, 2, 3, 4, 5, 6].flatMap((seed) => dormant(elastic, b.mutate(FONT_ROOT, 'mas', new Set(), seed)))).toEqual([])
  })

  test('accept: the parents pass, broken heights and clogged bolds do not', () => {
    const judge = (g: FontGenome) => breed.accept!(g, [FONT_ROOT])
    expect(judge(FONT_ROOT)).toBeNull()
    expect(judge({ shift: { capHeight: 60, ascender: -100 }, options: {}, held: {} })).toBe('alturas imposibles')
    // the Bold's 8 loses a counter
    expect(judge({ shift: { weight: 32, width: -0.25 }, options: {}, held: {} })).toBe('contraformas cegadas en el peso mayor')
    // unusual is not wrong: a light, wide, high-contrast display cut passes
    expect(judge({ shift: { weight: -20, width: 0.25, contrast: 0.4, xHeight: -60 }, options: {}, held: {} })).toBeNull()
  }, SLOW)

  test('describe: 1 is about where a difference starts to show', () => {
    const at = (shift: FontGenome['shift']) => { const a = breed.describe!(FONT_ROOT), b = breed.describe!({ ...FONT_ROOT, shift }); return Math.hypot(...Array.from(a, (v, i) => v - b[i])) }
    // looked at in pairs: 15 units of x-height, 4 % of width, 4 units of stem each just show
    for (const shift of [{ xHeight: 15 }, { width: 0.04 }, { weight: 4 }]) {
      expect(at(shift)).toBeGreaterThan(0.6)
      expect(at(shift)).toBeLessThan(1.6)
    }
    expect(lookOf([])).toEqual([])
  })

  test('the proposal patches every master at once and leaves kerning, metadata and features alone', () => {
    const g: FontGenome = { shift: { weight: 10, width: 0.05 }, options: { terminal: 'round' }, held: { e: {} } }
    const { patch, rationale, title } = fontProposal(demo, g, [{ generation: 0, picks: [3], level: 'mas' }, { generation: 1, picks: [1], level: 'menos', locks: [fontLock.group('Color'), fontLock.param('width'), fontLock.glyph('e')] }])
    expect(patch.masters.map((m) => m.id)).toEqual(demo.masters.map((m) => m.id))
    expect(patch.masters.map((m) => m.params.weight)).toEqual(demo.masters.map((m) => Math.round(m.params.weight * (1 + 10 / 88))))
    expect(patch.glyphEdits?.e.paramDeltas).toEqual({ weight: -10, width: -0.05 })
    expect(Object.keys(patch).sort()).toEqual(['glyphEdits', 'masters'])
    expect(title).toBe('Criadero: generación 1, cría #2')
    expect(rationale).toContain('G0 #4 (Más) → G1 #2 (Menos)')
    expect(rationale).toContain('Quietos: Color, Ancho.')
    expect(fontPatch(demo, FONT_ROOT).masters.every((m) => !Object.keys(m.params).length)).toBe(true)
    expect(defaultMaster(fontProject(demo, g)).params.terminal).toBe('round')
  })
})
