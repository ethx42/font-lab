import { expect, test } from 'bun:test'
import { buildMaster, defsOf, masterParams, outlineOf, signature, type Glyph, type Project } from '@lab/engine'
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

const close = (a: Glyph, b: Glyph) => Math.max(Math.abs(a.advance - b.advance), Math.abs(a.lsb - b.lsb), Math.abs(a.rsb - b.rsb)) <= 1

for (const s of STARTS.filter((x) => !['lienzo', 'osario', 'espina'].includes(x.id)))
  test(`${s.id}: what hangs from a converted letter keeps its margins, and one structure on every master whatever the knobs do`, () => {
    const off: string[] = [], p = s.make('x', 'X'), defs = defsOf(p), hung = defs.filter((d) => d.base), bases = new Set(hung.map((d) => d.base!).filter((n) => defs.some((d) => d.name === n)))
    const q: Project = { ...p, glyphEdits: Object.fromEntries([...bases].map((n) => [n, { drawing: outlineOf(p, n) }])) }, only = new Set(hung.map((d) => d.name))
    for (const m of p.masters) {
      const b = buildMaster(q, m, only)
      buildMaster(p, m, only).forEach((g, i) => close(g, b[i]) || off.push(`${m.id} ${g.name}: ${g.lsb}|${g.advance}|${g.rsb} → ${b[i].lsb}|${b[i].advance}|${b[i].rsb}`))
    }
    for (const d of [-60, 45, 90]) {
      const masters = q.masters.map((m) => ({ ...m, params: { ...m.params, xHeight: masterParams(m).xHeight + d } })), built = masters.map((m) => buildMaster({ ...q, masters }, m, only))
      built[0].forEach((g, i) => new Set(built.map((b) => signature(b[i].contours))).size > 1 && off.push(`xHeight ${d} ${g.name}: ${built.map((b) => b[i].contours.length).join('/')}`))
    }
    expect(off).toEqual([])
  }, 60_000)

test('espina: a redrawn letter passes to its turns, and its swash and its alternate stay as they were', () => {
  const p = STARTS.find((s) => s.id === 'espina')!.make('x', 'X'), names = ['A.v1', 'A.ss01', 'A.swsh'], only = new Set(names), q = { ...p, glyphEdits: { A: { drawing: outlineOf(p, 'O') } } }
  const at = (x: Project) => new Map(buildMaster(x, p.masters[0], only).map((g) => [g.name, points(g)])), a = at(p), b = at(q)
  expect(names.map((n) => Bun.deepEquals(a.get(n), b.get(n)))).toEqual([false, true, true])
}, 60_000)
