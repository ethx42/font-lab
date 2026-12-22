import { describe, expect, test } from 'bun:test'
import type { Params } from '../../params'
import { buildGlyphs } from '../../build'
import { polyArea, flatten, type Contour, type Seg } from '../../geometry'
import { glyphCodepoints } from '../../glyphs/types'
import { paramsAt, projectToIR } from '../../project'
import { ORGANIC_FORMS, ORGANIC_GLYPHS, organicFea } from '.'
import { ANCHOR_LOCS, webAnchoring } from './anchoring'
import { organicProject } from './presets'
import { blendedStraight, organicity, organicityFailures, VF_BLENDS } from './organicity'

type G = ReturnType<typeof buildGlyphs>[number]
const P = organicProject('t')
const at = (wght: number, GROW: number) => paramsAt(P, { wght, GROW })
const build = (p: Partial<Params>) => buildGlyphs(ORGANIC_GLYPHS, p as Params)
const sig = (gs: G[]) => Object.fromEntries(gs.map((g) => [g.name, g.contours.map((c) => c.map((s) => s.kind).join('')).join('|')]))
const area = (c: Contour) => polyArea(flatten(c, 6))
const mid = (a: Contour, b: Contour): Contour =>
  a.map((s, i): Seg => {
    const d = b[i] as any, m = (k: string) => ({ x: ((s as any)[k].x + d[k].x) / 2, y: ((s as any)[k].y + d[k].y) / 2 })
    return s.kind === 'L' ? { kind: 'L', p0: m('p0'), p1: m('p1') } : { kind: 'C', p0: m('p0'), c1: m('c1'), c2: m('c2'), p1: m('p1') }
  })

/** Corners the variable font interpolates between (wght × GROW), plus the diagonal. */
const pairs: [string, Params, Params][] = [
  ['GROW 0 → 100 at wght 400', at(400, 0), at(400, 100)],
  ['GROW 0 → 100 at wght 900', at(900, 0), at(900, 100)],
  ['wght 400 → 900 at GROW 100', at(400, 100), at(900, 100)],
  ['Sobria → Black (diagonal)', at(400, 0), at(900, 100)],
]

describe('organic library (Espina)', () => {
  test('fixed topology: every master and slider extreme has the same contours and segment kinds', () => {
    const sets = [at(400, 100), at(900, 100), at(400, 0), at(900, 0), { ...at(400, 100), taper: 0, swell: 1, branch: 0, web: 0, drip: 1, hook: 0, engrave: 1, chaos: 1, spacing: 1.4 }].map((p) => sig(build(p)))
    for (const s of sets.slice(1)) expect(s).toEqual(sets[0])
  }, 60_000)

  for (const [name, a, b] of pairs)
    test(`${name}: every contour keeps its winding (ink CW, engraved cuts CCW) and never collapses halfway`, () => {
      const A = build(a), B = build(b)
      const bad: string[] = []
      A.forEach((g, gi) =>
        g.contours.forEach((c, ci) => {
          const d = B[gi].contours[ci], aa = area(c), ab = area(d), am = area(mid(c, d))
          if (Math.sign(aa) !== Math.sign(ab) || Math.sign(am) !== Math.sign(aa) || Math.abs(am) < 0.2 * Math.min(Math.abs(aa), Math.abs(ab))) bad.push(`${g.name}#${ci}`)
        }),
      )
      expect(bad).toEqual([])
    }, 30_000)

  test('full Spanish coverage (unicase lowercase, figures, ¡¿«»€) with finite outlines', () => {
    for (const g of build(at(900, 100))) {
      expect(Number.isFinite(g.advance) && g.advance > 0).toBe(true)
      expect(g.contours.every((c) => c.every((s) => Number.isFinite(s.p0.x) && Number.isFinite(s.p0.y)))).toBe(true)
    }
    const cps = new Set(ORGANIC_GLYPHS.flatMap(glyphCodepoints))
    const want = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZabcdefghijklmnñopqrstuvwxyzÁÉÍÓÚÜáéíóúü0123456789.,:;¡!¿?\'"‘’“”-–—()«»/€& '
    expect([...want].filter((ch) => !cps.has(ch.codePointAt(0)!))).toEqual([])
    expect(projectToIR(P).masters).toHaveLength(4)
  }, 60_000)

  test('calt rotates three forms of every letter and digit; ss01, ss02 and swsh only name glyphs that exist', () => {
    const fea = organicFea(), names = new Set(ORGANIC_GLYPHS.map((g) => g.name))
    for (const f of ['calt', 'ss01', 'ss02', 'swsh']) expect(fea).toContain(`feature ${f} {`)
    const refs = [...fea.matchAll(/\[([^\]]+)\]/g)].flatMap((m) => m[1].split(' ')).concat([...fea.matchAll(/ by ([\w.]+);/g)].map((m) => m[1]))
    expect(refs.filter((n) => !names.has(n))).toEqual([])
    for (const n of ['E.v1', 'E.v2', 'A.ss01', 'O.ss01', 'two.v1', 'L_A', 'E_N', 'S.swsh']) expect(names.has(n)).toBe(true)
    // a repeated letter or digit takes the form after its nearest earlier occurrence (ESTE: E … E.v1; 2026: 2 … 2.v1)
    expect(fea).toContain("sub E @ESP_NOT_E @ESP_NOT_E @ESP_E' by E.v1;")
    expect(fea).toContain("sub two @ESP_NOT_two @ESP_two' by two.v1;")
    // ss02 joins a pair in any of its calt forms; swsh only fires on a word's last letter
    expect(fea).toContain('sub [L L.v1 L.v2] [A A.v1 A.v2 A.ss01] by L_A;')
    expect(fea).toContain("ignore sub @ESP_SWSH_IN' @ESP_LETTER;")
  })

  test('the variable font between its masters (edge midpoints and centre) keeps every straight run under 10 % of cap height', () => {
    const rows = blendedStraight(VF_BLENDS.masters.map(({ wght, GROW }) => at(wght, GROW)), VF_BLENDS.weights)
    expect(rows.filter((r) => r.straight >= 0.1).map((r) => `${r.name} ${(r.straight * 100).toFixed(1)} %`)).toEqual([])
  }, 60_000)

  for (const [wght, GROW] of [[400, 100], [900, 100], [400, 0], [900, 0]])
    test(`organicity at wght ${wght} / GROW ${GROW} meets every §8 limit, for every form`, () => {
      const rows = organicity(at(wght, GROW))
      // loud: the failing glyphs and numbers are the assertion message
      expect(organicityFailures(rows)).toEqual([])
      expect(rows.every((r) => r.junctions > 0 && r.membranes === r.junctions)).toBe(true)
    }, 30_000)

  test('no web is built in mid-air: at the 4 masters and the 5 blends every mooring sits in a stroke\'s ink, and orbs, sectors and sheets hold on at enough points', () => {
    const rows = webAnchoring(VF_BLENDS.masters.map(({ wght, GROW }) => at(wght, GROW)))
    expect(rows.length).toBe(ORGANIC_FORMS.length * ANCHOR_LOCS.length)
    expect(rows.reduce((n, r) => n + r.webs, 0)).toBeGreaterThan(0)
    expect(rows.flatMap((r) => r.fails.map((f) => `${f} @ ${r.loc}`))).toEqual([])
  }, 90_000)
})
