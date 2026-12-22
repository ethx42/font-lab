import { describe, expect, test } from 'bun:test'
import {
  addContours, contourArea, contourPoints, defsOf, drawingProblem, frameOf, insertPoint, masterParams, mixAt, movePoints, newProject, outlineOf, ownFea, paramsAt, parsePath, pathContours, previewIR,
  projectToIR, removePoint, retouchBase, setSegment, signature, tidyOutline, type Drawing, type DrawnStroke, type GlyphEdit, type Outline, type Project,
} from './index'
import { buildMaster, buildWithParams } from './project'

const p = newProject('x', 'X'), [light, regular, bold] = p.masters
const edit = (q: Project, name: string, e: GlyphEdit): Project => ({ ...q, glyphEdits: { ...q.glyphEdits, [name]: { ...q.glyphEdits[name], ...e } } })
const one = (q: Project, name: string, m = q.masters[1]) => buildMaster(q, m, new Set([name]))[0]
const close = (a: number, b: number, eps = 0.02) => expect(Math.abs(a - b)).toBeLessThan(eps)

test('SVG paths: every command, relative ones and nonsense', () => {
  expect(signature(pathContours('M0 0h100v100H0z'))).toBe('LLLL')
  const [c] = pathContours('m10,10 q50 100 100 0 t100 0 l0-50 Z')
  expect(signature([c])).toBe('CCLL')
  expect(c[1].p1).toEqual({ x: 210, y: 10 })
  expect(parsePath('M0 0 10 10 20 0').length).toBe(1)
  for (const bad of ['L10 10', 'M0 0 A5 5 0 0 1 10 10', 'M0 0 L1', 'M0 0 L1e9 0', '<svg>']) expect(() => parsePath(bad), bad).toThrow()
})

describe('outline', () => {
  test('converting changes nothing: base, accent and font', () => {
    const q = ['a', 'n', 'i', 'g', 'O', 'eight'].reduce((acc, n) => edit(acc, n, { drawing: outlineOf(p, n) }), p)
    const a = projectToIR(p), b = projectToIR(q)
    expect([b.glyphOrder, b.features]).toEqual([a.glyphOrder, a.features])
    a.masters.forEach((m, i) => {
      for (const [name, g] of Object.entries(m.glyphs)) {
        const h = b.masters[i].glyphs[name], flat = (x: typeof g) => (x.contours.flat(2).filter((v) => typeof v === 'number') as number[]).sort((u, v) => u - v)
        expect([m.name, name, h.advance]).toEqual([m.name, name, g.advance])
        flat(g).forEach((v, k) => close(v, flat(h)[k]))
      }
      expect(b.masters[i].kerning).toEqual(m.kerning)
    })
  })
  test('converting keeps a letter with its own slant and spacing where it was', () => {
    const q = edit(p, 'n', { paramDeltas: { slant: 6, spacing: 0.3 } }), a = one(q, 'n'), b = one(edit(q, 'n', { drawing: outlineOf(q, 'n') }), 'n')
    expect(b.advance).toBe(a.advance)
    a.contours[0].forEach((s, i) => close(s.p0.x, b.contours[0][i].p0.x))
  })
  test('a weight in between is the linear blend the variable font makes', () => {
    const q = edit(p, 'n', { drawing: outlineOf(p, 'n') }), mid = previewIR(q, { wght: 600 }).masters[0].glyphs.n, [r, b] = [one(q, 'n', regular), one(q, 'n', bold)]
    expect(mixAt(q, { wght: 600 })).toEqual({ regular: 0.5, bold: 0.5 })
    close(mid.advance, (r.advance + b.advance) / 2, 1)
    close(mid.contours[0][0][0], (r.contours[0][0].p0.x + b.contours[0][0].p0.x) / 2)
    expect(paramsAt(p, { wght: 600 }).mix).toBeUndefined()
  })
  test('structure changes on every master, movement only where asked', () => {
    const o = outlineOf(p, 'n'), sig = (x: Outline) => new Set(Object.values(x.masters).map((l) => signature(pathContours(l.d))))
    const steps = [insertPoint(o, 0, 0, 0.5), setSegment(o, 0, 0, 'C'), removePoint(o, 0, 0), removePoint(o, 0, 2), addContours(o, pathContours('M0 0H50V50H0Z'))]
    for (const s of steps) expect([sig(s).size, drawingProblem(s, p.masters.map((m) => m.id)), [...sig(s)][0] === [...sig(o)][0]]).toEqual([1, null, false])
    const moved = movePoints(o, 'bold', () => ({ x: 5, y: 0 }))
    expect([moved.masters.light, moved.masters.bold.d === o.masters.bold.d]).toEqual([o.masters.light, false])
  })
  test('mismatched or missing layers are refused with a reason', () => {
    const o = outlineOf(p, 'n'), ids = p.masters.map((m) => m.id)
    expect(drawingProblem({ ...o, masters: { ...o.masters, bold: o.masters.regular } }, ids)).toBeNull()
    expect(drawingProblem({ ...o, masters: { ...o.masters, bold: { d: 'M0 0H9V9Z', adv: 9 } } }, ids)).toContain('differ in structure')
    expect(drawingProblem({ kind: 'outline', masters: { light: o.masters.light } }, ids)).toContain('missing regular, bold')
  })
  test('a shape inside another one is a hole, whatever way it was drawn', () => {
    const d = 'M0 0H100V100H0Z M20 20H80V80H20Z', t = tidyOutline({ kind: 'outline', masters: { regular: { d, adv: 100 } } }) as Outline
    const [out, hole] = pathContours(t.masters.regular.d).map(contourArea)
    expect([out < 0, hole > 0]).toEqual([true, true])
  })
  test('slant and spacing knobs act as a difference', () => {
    const lean = (deg: number, spacing = 1) => (q: Project): Project => ({ ...q, masters: q.masters.map((m) => ({ ...m, params: { ...m.params, slant: deg, spacing } })) })
    const it = lean(10)(p), q = edit(it, 'l', { drawing: outlineOf(it, 'l') })
    one(it, 'l').contours[0].forEach((s, i) => close(s.p0.x, one(q, 'l').contours[0][i].p0.x))
    one(lean(0)(p), 'l').contours[0].forEach((s, i) => close(s.p0.x, one(lean(0)(q), 'l').contours[0][i].p0.x, 0.05))
    expect(one(lean(10, 1.4)(q), 'l').advance).toBeGreaterThan(one(q, 'l').advance)
  })
})

describe('retouch', () => {
  const base = retouchBase(one(p, 'n').contours), q = edit(p, 'n', { retouch: { sig: base.sig, moves: [[0, 0, 12, 0]] } })
  test('moves its point on every weight and survives the knobs', () => {
    for (const m of [light, regular, bold]) expect(contourPoints(one(q, 'n', m).contours[0])).not.toEqual(contourPoints(one(p, 'n', m).contours[0]))
    const wide = { ...q, masters: q.masters.map((m) => ({ ...m, params: { ...m.params, width: 1.2, weight: m.params.weight + 10 } })) }
    expect(signature(one(wide, 'n').contours)).toBe(base.sig)
    expect(one(wide, 'n').contours).not.toEqual(one({ ...wide, glyphEdits: {} }, 'n').contours)
  })
  test('sleeps while the structure is another one', () => {
    const slab = (x: Project): Project => ({ ...x, masters: x.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'slab' } })) })
    expect(one(slab(q), 'n').contours).toEqual(one(slab(p), 'n').contours)
  })
  test('accents follow a retouched base', () => {
    const cs = retouchBase(one(p, 'a').contours), r = edit(p, 'a', { retouch: { sig: cs.sig, moves: [[0, 3, 0, 20]] } })
    expect(one(r, 'aacute').contours.length).toBe(one(p, 'aacute').contours.length)
    expect(one(r, 'aacute').contours).not.toEqual(one(p, 'aacute').contours)
  })
})

describe('own skeleton', () => {
  const drawing: Drawing = { kind: 'strokes', strokes: [{ d: 'M60 0V520', ends: ['serif', 'flat'] }, { d: 'M60 300C160 520 320 520 340 260L340 0' }], ref: frameOf(masterParams(regular)), lsb: 60, rsb: 60 }
  const q = edit(p, 'h', { drawing })
  test('weights come from the knobs and stay compatible', () => {
    const sigs = p.masters.map((m) => signature(one(q, 'h', m).contours))
    expect(new Set(sigs).size).toBe(1)
    const stem = (g: ReturnType<typeof one>) => { const xs = g.contours[0].map((s) => s.p0.x); return Math.max(...xs) - Math.min(...xs) }
    expect(stem(one(q, 'h', bold))).toBeGreaterThan(stem(one(q, 'h', light)) * 2)
  })
  test('it follows the x-height and wears the serif when there is one', () => {
    const tall = { ...q, masters: q.masters.map((m) => ({ ...m, params: { ...m.params, xHeight: 600 } })) }
    close(one(tall, 'h').contours[0].reduce((y, s) => Math.max(y, s.p0.y), 0), 600, 1)
    const slab = { ...q, masters: q.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'slab' as const } })) }
    expect(one(slab, 'h').contours.length).toBe(one(q, 'h').contours.length + 1)
  })
})

describe('a scribble with the pen', () => {
  const look = (d: string, ends?: DrawnStroke['ends']) => { const q = edit(p, 'l', { drawing: { kind: 'strokes', strokes: [{ d, ...(ends && { ends }) }], ref: frameOf(masterParams(regular)), lsb: 50, rsb: 50 } }); return q.masters.map((m) => signature(buildMaster(q, m, new Set(['l']))[0].contours)) }
  test('keeps one structure on every weight, however it crosses itself', () => {
    for (const [d, ends] of [['M404 249C419 -87 112 61 140 293C110 -166 110 -54 353 -106', ['serif-l', 'flat']], ['M374 415C287 585 414 441 -41 99C279 701 82 85 242 660', undefined], ['M50 100C500 700 60 720 460 90C420 40 90 60 50 100Z', undefined]] as [string, DrawnStroke['ends']][])
      expect([d, new Set(look(d, ends)).size]).toEqual([d, 1])
  })
})

describe('the glyphs of the font', () => {
  test('an empty canvas holds what is drawn, its accents, and what is kept', () => {
    const q = edit({ ...p, blank: { kept: ['o'] } }, 'a', { drawing: outlineOf(p, 'a') }), names = new Set(defsOf(q).map((d) => d.name))
    expect(['a', 'aacute', 'o', 'ocircumflex', 'space', '.notdef', 'n', 'eacute'].map((n) => names.has(n))).toEqual([true, true, true, true, true, true, false, false])
    expect(Object.keys(projectToIR(q).cmap)).not.toContain('110')
  })
  test('own glyphs join once drawn, and their names turn features on', () => {
    const q: Project = { ...p, extra: [{ name: 'a.ss01', category: 'lower' }, { name: 'f_i', category: 'lower' }, { name: 'b.ss01', category: 'lower' }] }
    const r = ['a.ss01', 'f_i'].reduce((acc, n) => edit(acc, n, { drawing: outlineOf(p, 'n') }), q), fea = projectToIR(r).features!
    expect([fea.includes('sub \\a by \\a.ss01;'), fea.includes('sub \\f \\i by \\f_i;'), fea.includes('b.ss01')]).toEqual([true, true, false])
    const evil = 'a.ss01 by b;} ss01; include(x); feature ss02 {'
    expect([ownFea(['a', evil]), defsOf(edit({ ...p, extra: [{ name: evil, category: 'lower' }] }, evil, { drawing: outlineOf(p, 'n') })).some((d) => d.name === evil)]).toEqual(['', false])
    expect(ownFea(['a', 'f', 'i', 'f_i', 'a.sc']).match(/feature \w+/g)).toEqual(['feature smcp', 'feature liga'])
    expect(ownFea(['a', 'a.alt', 'a.alt2'])).toBe('feature salt {\n  sub \\a by \\a.alt;\n} salt;')
  })
  test('without drawings nothing about the build changes', () => {
    expect(buildWithParams(p, masterParams(regular)).length).toBe(defsOf(p).length)
    expect(JSON.stringify(paramsAt(p, { wght: 500 }))).not.toContain('mix')
  })
})

test('an i whose dot meets its stem on one master only still gives one dotless i', () => {
  const o = outlineOf(p, 'i'), at = (id: string, dot: number) => `M80 0H160V520H80Z M80 ${dot}H160V${dot + 90}H80Z`
  const drawing: Drawing = { ...o, masters: { light: { d: at('light', 640), adv: 240 }, regular: { d: at('regular', 620), adv: 240 }, bold: { d: at('bold', 500), adv: 240 } } }
  for (const kind of [drawing, { ...drawing, masters: { ...drawing.masters, regular: { d: at('regular', 500), adv: 240 }, bold: { d: at('bold', 640), adv: 240 } } }]) {
    const q = edit(p, 'i', { drawing: kind })
    for (const name of ['dotlessi', 'iacute', 'idieresis']) expect([name, new Set(q.masters.map((m) => signature(one(q, name, m).contours))).size]).toEqual([name, 1])
    expect(q.masters.map((m) => one(q, 'dotlessi', m).contours.length)).toEqual([1, 1, 1])
  }
})
