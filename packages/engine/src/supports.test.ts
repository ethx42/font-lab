import { describe, expect, test } from 'bun:test'
import { runChecks, type Check } from './checks'
import { outlineOf } from './outline-ops'
import { type Project, buildMaster, newProject, projectToIR } from './project'
import { organicProject } from './styles/organic/presets'
import { MAX_CUTS, roomOf, releaseIR, supportsOf } from './supports'

const p = newProject('x', 'X'), path = (q: Project): Check | undefined => runChecks(q).find((c) => c.id === 'compat.path')
const points = (gs: Record<string, { contours: unknown[][] }>) => Object.values(gs).reduce((s, g) => s + g.contours.reduce((a, c) => a + c.length, 0), 0)

describe('supports of the variable font', () => {
  const ir = releaseIR(p), plain = projectToIR(p)
  test('travel apart: what the static fonts read is the same', () => {
    const { supports, ...rest } = ir
    expect(rest).toEqual(plain)
    expect(supports!.length).toBeGreaterThan(0)
    expect(supports!.every((s) => !p.masters.some((m) => m.location.wght === s.location.wght))).toBe(true)
  })
  test('a letter takes only the ones it needs, and the family stays within its room', () => {
    const times = new Map<string, number>()
    for (const s of ir.supports!) for (const n of Object.keys(s.glyphs)) times.set(n, (times.get(n) ?? 0) + 1)
    expect(Math.max(...times.values())).toBeLessThanOrEqual(MAX_CUTS)
    expect(times.has('j')).toBe(true)
    expect(times.has('hyphen')).toBe(false)
    const extra = ir.supports!.reduce((s, m) => s + points(m.glyphs), 0), base = plain.masters.reduce((s, m) => s + points(m.glyphs), 0)
    expect(extra).toBeLessThan(roomOf(3, base / 3))
  })
  test('a letter drawn as outlines blends in a straight line already', () => {
    const only = new Set(['j']), drawn = { ...p, glyphEdits: { j: { drawing: outlineOf(p, 'j') } } } as Project
    expect(supportsOf(p, only).list.length).toBeGreaterThan(0)
    expect(supportsOf(drawn, only)).toEqual({ list: [], strayed: [], known: true })
  })
  test('no axis, or a single master: nothing to blend', () => {
    expect(releaseIR({ ...p, axes: [], masters: [p.masters[1]] }).supports).toBeUndefined()
    expect(supportsOf({ ...p, masters: [p.masters[1]] }).list).toEqual([])
  })
})

describe('compat.path', () => {
  test('is silent when the font keeps its word', () => expect(path(p)).toBeUndefined())
  test('names the letters that stay out, and why: a grown face has no room for all of them', () => {
    const q = organicProject('e', 'E'), only = new Set(['A', 'n', 'o', 'e']), built = q.masters.map((m) => ({ master: m, glyphs: buildMaster(q, m, only), kern: [] }))
    const found = supportsOf(q, only), check = runChecks(q, built).find((c) => c.id === 'compat.path')!
    expect(found.strayed.map((s) => s.why)).toContain('room')
    expect([check.severity, [...check.glyphs!].sort()]).toEqual(['warn', found.strayed.map((s) => s.name).sort()])
    expect(check.detail).toContain('demasiado grande')
  })
  test('says so when nobody can tell: two axes without a master on every corner', () => {
    const q: Project = { ...p, axes: [...p.axes, { tag: 'wdth', name: 'Width', min: 75, default: 100, max: 100 }], masters: p.masters.map((m) => ({ ...m, location: { ...m.location, wdth: 100 } })), instances: p.instances.map((i) => ({ ...i, location: { ...i.location, wdth: 100 } })) }
    // a master at the far end of the second axis, on one weight only
    q.masters.push({ ...q.masters[1], id: 'narrow', name: 'Narrow', location: { wght: 400, wdth: 75 }, params: { ...q.masters[1].params, width: 0.8 } })
    expect(path(q)?.severity).toBe('warn')
  })
  test('leaves masters that do not blend to their own check', () => {
    const q = { ...p, masters: p.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, terminal: 'round' as const } })) }
    expect(runChecks(q).map((c) => c.id)).toContain('compat.discrete')
    expect(path(q)).toBeUndefined()
  })
  test('looks only at the letters it is given', () => {
    const only = new Set(['n', 'o']), built = p.masters.map((m) => ({ master: m, glyphs: buildMaster(p, m, only), kern: [] }))
    expect(runChecks(p, built).find((c) => c.id === 'compat.path')).toBeUndefined()
  })
})
