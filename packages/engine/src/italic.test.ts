import { expect, test } from 'bun:test'
import { buildMaster, buildWithParams, contoursToSvgPath, defaultMaster, fracturaProject, frameOf, italicOf, italicPlan, italicProblem, masterParams, newProject, PARAM_LIMITS, projectProblem, projectToIR, signature, type Params, type Project } from './index'

const lean = (p: Project, slant: number): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, slant } })) })

test('a family that leans is named as an italic; an upright one and the fractura are not', () => {
  const p = newProject('x', 'X'), up = projectToIR(p), it = projectToIR(lean(p, 9))
  expect([up.masters.map((m) => m.style), up.instances!.map((i) => i.name), up.masters.some((m) => m.italic)]).toEqual([['Light', 'Regular', 'ExtraBold'], p.instances.map((i) => i.name), false])
  expect(it.masters.map((m) => m.style)).toEqual(['Light Italic', 'Italic', 'ExtraBold Italic'])
  expect(it.instances!.map((i) => i.name)).toEqual(['Light Italic', 'Italic', 'Medium Italic', 'SemiBold Italic', 'Bold Italic', 'ExtraBold Italic'])
  expect([it.slant, it.masters.every((m) => m.italic)]).toEqual([9, true])
  const f = projectToIR(fracturaProject('f', 'F'))
  expect([f.slant, ...f.masters.map((m) => m.style)].join()).not.toContain('Italic')
})

const book = (over: Partial<Params> = {}): Project => {
  const p = newProject('r', 'R')
  return { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'bracket', contrast: 0.56, stress: -18, xHeight: 452, ascender: 706, ...over } })) }
}
const names = (it: Project) => Object.keys(it.glyphEdits).filter((n) => it.glyphEdits[n].drawing)

test('the italic of a book roman is cursive: its own lowercase, not the roman leaning', () => {
  const p = book(), it = italicOf(p), q = masterParams(it.masters[1])
  expect(names(it)).toEqual(expect.arrayContaining([...'abcdefghijklmnopqrstuvwxyz']))
  expect([p.glyphEdits, it.meta.family, it.id === p.id, q.slant >= 9 && q.slant <= 12, q.width < p.masters[1].params.width]).toEqual([{}, 'R', false, true, true])
  const at = (n: string) => buildWithParams(it, q, new Set([n]))[0]
  // f goes below the line; i, n and u leave with a hook instead of standing on serifs
  expect(at('f').yMin).toBeLessThan(q.descender * 0.8)
  expect(projectToIR(it).masters.map((m) => m.style)).toEqual(['Light Italic', 'Italic', 'ExtraBold Italic'])
})

test('italic masters interpolate and keep the weight of the knobs', () => {
  const it = italicOf(book()), [light, , bold] = it.masters.map((m) => buildWithParams(it, masterParams(m)))
  light.forEach((g, i) => expect([g.name, signature(g.contours)]).toEqual([g.name, signature(bold[i].contours)]))
  expect(bold.find((g) => g.name === 'n')!.advance).toBeGreaterThan(light.find((g) => g.name === 'n')!.advance)
})

test('a sans changes only its a; other libraries have no italic to derive', () => {
  expect(names(italicOf(newProject('s')))).toEqual(['a'])
  expect(() => italicOf(fracturaProject('f', 'F'))).toThrow()
})

test('what the designer drew is carried leaning; what was adjusted takes the cursive form, and the plan says so', () => {
  const p = book(), reg = defaultMaster(p), at = (n: string) => buildMaster(p, reg, new Set([n]))[0]
  const outline = { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: 'M50 0L150 0L150 400L50 400Z', adv: 200 }])) }
  const strokes = { kind: 'strokes' as const, strokes: [{ d: 'M0 0L0 400', ws: [1, 1] }], ref: frameOf(masterParams(reg)), lsb: 50, rsb: 50 }
  const retouch = (n: string) => ({ sig: signature(at(n).contours), moves: [[0, 0, 0, 12] as [number, number, number, number]] })
  const q: Project = {
    ...p, glyphEdits: { n: { drawing: outline }, l: { drawing: strokes }, H: { retouch: retouch('H') }, O: { retouch: { ...retouch('O'), sig: 'LL' } }, u: { retouch: retouch('u') }, e: { lsb: 40, note: 'abierta' } },
    kerning: { ...p.kerning, manual: { 'H O': -5, 'H u': -6, 'H uacute': -7, 'n H': -8 } },
  }
  const frozen = structuredClone(q), it = italicOf(q), plan = italicPlan(q)
  expect(plan).toEqual({ drawn: ['n', 'l'], recast: ['u', 'e'], retouched: ['H'], asleep: ['O'], pairs: ['H u', 'H uacute'] })
  expect([q, it.glyphEdits.n, it.glyphEdits.l, it.glyphEdits.H]).toEqual([frozen, q.glyphEdits.n, q.glyphEdits.l, q.glyphEdits.H])
  expect([Object.keys(it.glyphEdits.e), it.glyphEdits.e.note, it.glyphEdits.u.drawing?.kind]).toEqual([['drawing', 'note'], 'abierta', 'strokes'])
  expect(it.kerning.manual).toEqual({ 'H O': -5, 'n H': -8 })
  const tilt = (n: string) => { const d = contoursToSvgPath(buildMaster(it, defaultMaster(it), new Set([n]))[0].contours), pts = [...d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]), left = (y: number) => Math.min(...pts.filter((k) => Math.abs(k[1] - y) < 1).map((k) => k[0])); return Math.atan2(left(400) - left(0), 400) * 180 / Math.PI }
  expect(tilt('n')).toBeCloseTo(11, 0)
  expect(tilt('l')).toBeCloseTo(11, 0)
})

test('an empty canvas gets no letters it did not have', () => {
  const p = { ...book(), blank: { kept: ['o'] } }, it = italicOf(p)
  expect(names(it)).toEqual(['o'])
})

test('the italic of any upright the door lets in passes it too', () => {
  for (const serif of ['none', 'slab', 'bracket'] as const) for (const [key, range] of PARAM_LIMITS) for (const value of range) {
    const b = newProject('x', 'X'), p = { ...b, masters: b.masters.map((m) => ({ ...m, params: { ...m.params, serif, [key]: value } })) }
    if (projectProblem(p) || italicProblem(p)) continue
    const italic = italicOf(p)
    expect(`${serif} ${key} ${value}: ${projectProblem(italic)}`).toBe(`${serif} ${key} ${value}: null`)
    if (key === 'width') expect(italic.masters[0].params.width).toBeLessThanOrEqual(value)
  }
})
