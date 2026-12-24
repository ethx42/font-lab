import { describe, expect, test } from 'bun:test'
import { type Project, allDefs, bare, buildMaster, contourArea, contourPoints, defaultMaster, flatten, frameOf, isStatic, italicOf, judge, readFont, masterParams, lintGlyph, outlineOf, projectToIR, releaseIR, retouchBase, runChecks, signature, skinBudget, skinCache, skinList } from '@lab/engine'
import '../libraries'
import { startOf } from '../starts'
import { pointInPoly } from '../geom'
import { split } from './slice'

const make = (start: string): Project => { const p = startOf(start as 'neutra')!.make('x', 'X'); return { ...p, kerning: { ...p.kerning, auto: false } } }
const wear = (p: Project, id: string, knobs = {}, seed = 1): Project => ({ ...p, skin: { id, seed, knobs } })
const letters = (p: Project, names: string, m = defaultMaster(p)) => new Map(buildMaster(p, m, new Set(names.split(' '))).map((g) => [g.name, g]))
const O = 'M60 240 C60 60 180 -10 300 -10 C420 -10 540 60 540 240 C540 420 420 510 300 510 C180 510 60 420 60 240 Z M190 250 C190 350 230 400 300 400 C370 400 410 350 410 250 C410 150 370 100 300 100 C230 100 190 150 190 250 Z'
/** The o drawn with the pen, on every master. */
const free = (p: Project): Project => ({ ...p, glyphEdits: { o: { drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: O, adv: 600 }])) } } } })
const area = (cs: { contours: Parameters<typeof contourArea>[0][] }) => Math.abs(cs.contours.reduce((n, c) => n + contourArea(c), 0))
const IDS = skinList().map((s) => s.id), SAMPLE = 'a n o g eacute odieresis H S zero ampersand'

test('another version is offered only where the seed changes the drawing', () => {
  const p = make('neutra'), n = (q: Project) => letters(q, 'n').get('n')!.contours
  for (const { id, seeded, knobs } of skinList()) {
    const k = typeof seeded === 'string' ? { [seeded]: knobs[seeded].max } : {}
    if (seeded) expect(n(wear(p, id, k, 1))).not.toEqual(n(wear(p, id, k, 2)))
    if (seeded !== true) expect(n(wear(p, id, {}, 1))).toEqual(n(wear(p, id, {}, 2)))
  }
})

test('the picker gets every skin with knobs in range', () => {
  expect(IDS.sort()).toEqual(['cortes', 'eco', 'espinas', 'facetas', 'hueso'])
  for (const s of skinList()) for (const k of Object.values(s.knobs)) expect(k.min <= k.default && k.default <= k.max && !!k.label && !!k.hint).toBe(true)
})

describe.each(IDS)('%s', (id) => {
  test.each(['neutra', 'egipcia', 'condensada'])('dresses %s, accents too, always the same, with finite points', (start) => {
    const p = make(start), plain = letters(p, SAMPLE), a = letters(wear(p, id), SAMPLE), again = letters(wear(p, id), SAMPLE)
    for (const [name, g] of a) {
      // facets change curves only: a grotesque H has none
      if (!(id === 'facetas' && name === 'H')) expect(g.contours).not.toEqual(plain.get(name)!.contours)
      expect(g.contours).toEqual(again.get(name)!.contours)
      expect(g.contours.flat().every((s) => Number.isFinite(s.p0.x) && Number.isFinite(s.p0.y))).toBe(true)
      expect(area(g)).toBeGreaterThan(0)
    }
  })

  test('the sides are the body\'s: what grows never narrows the letter, and figures keep one cell', () => {
    const p = make('neutra'), plain = letters(p, 'n H o'), on = letters(wear(p, id), 'n H o'), figures = letters(wear(p, id), 'zero one two seven')
    const more = [...plain].map(([n, g]) => on.get(n)!.advance - g.advance)
    expect(Math.min(...more)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...more) - Math.min(...more)).toBeLessThanOrEqual(1)
    expect(new Set([...figures.values()].map((g) => g.advance)).size).toBe(1)
  })

  test('works on a letter drawn with the pen, and on its accent', () => {
    const p = free(make('neutra')), plain = letters(p, 'o odieresis'), on = letters(wear(p, id), 'o odieresis')
    for (const n of ['o', 'odieresis']) {
      expect(signature(on.get(n)!.contours)).not.toBe(signature(plain.get(n)!.contours))
      // still an o: the counter is open
      const g = on.get(n)!, x = g.advance / 2, inside = g.contours.reduce((w, c) => w + (pointInPoly({ x, y: 250 }, flatten(c, 8)) ? Math.sign(contourArea(c)) : 0), 0)
      expect(inside).toBe(0)
    }
  })

  test('the drawing underneath is what the editor and the checks read', () => {
    const p = free(make('neutra')), on = wear(p, id)
    expect(outlineOf(on, 'o')).toEqual(outlineOf(p, 'o'))
    expect(lintGlyph(on, 'o')).toEqual(lintGlyph(p, 'o'))
    expect(bare(on)).toEqual(p)
  })
})

// one test for each pair, so a busy machine is timed letter set by letter set
const VARIABLE = skinList().filter((s) => !s.static).map((s) => s.id), FAMILIES = ['neutra', 'egipcia', 'condensada', 'romana', 'didona', 'romana cursiva', 'didona cursiva']
test.each(VARIABLE.flatMap((id) => FAMILIES.map((start) => [id, start] as const)))('%s keeps its structure on every weight and every glyph of %s, so the axis works', (id, start) => {
  const [name, italic] = start.split(' '), upright = wear(make(name), id), p = italic ? italicOf(upright) : upright, [first, ...rest] = p.masters.map((m) => buildMaster(p, m))
  for (const other of rest) for (const [i, g] of other.entries()) if (signature(g.contours) !== signature(first[i].contours)) throw new Error(`${id} ${start} ${g.name}`)
})

/** An 8 and a cursive e, each in one stroke of the pen over itself. */
const LOOPS = {
  eight: 'M250 370 C130 440 90 500 90 570 C90 660 160 712 250 712 C340 712 410 660 410 570 C410 500 370 440 250 370 C110 290 60 240 60 160 C60 60 140 -12 250 -12 C360 -12 440 60 440 160 C440 240 390 290 250 370 Z',
  e: 'M20 180 C200 180 400 260 400 390 C400 470 340 500 280 500 C160 500 90 380 90 240 C90 90 170 0 290 0 C380 0 440 50 470 110',
}
/** Whether a point is ink as a font fills it: turns of the outline around it, never the area, which an 8 does not have. */
const filled = ({ contours }: { contours: Parameters<typeof flatten>[0][] }, x: number) => (y: number) =>
  contours.map((c) => flatten(c, 12)).reduce((w, q) => w + q.reduce((n, a, i) => { const b = q[(i + 1) % q.length]; return a.y <= y !== b.y <= y && a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y) > x ? n + (b.y > a.y ? 1 : -1) : n }, 0), 0) !== 0
test.each(IDS)('%s respects a stroke that crosses itself: counters open, no hole at the crossing, one structure when it can vary', (id) => {
  const p = make('neutra'), ref = frameOf(masterParams(defaultMaster(p)))
  const on = wear({ ...p, glyphEdits: Object.fromEntries(Object.entries(LOOPS).map(([n, d]) => [n, { drawing: { kind: 'strokes', strokes: [{ d }], ref, lsb: 40, rsb: 40 } }])) }, id)
  const drawn = p.masters.map((m) => [letters(bare(on), 'eight e', m), letters(on, 'eight e', m)] as const)
  for (const [plain, dressed] of drawn) {
    const [was, g] = [plain.get('eight')!, dressed.get('eight')!], x = g.advance / 2
    expect([g.undressed, dressed.get('e')!.undressed]).toEqual([undefined, undefined])
    expect([160, 370, 570].map(filled(was, was.advance / 2))).toEqual([false, true, false])
    // bone is pierced and its horns go where they like; a cut may fall on the crossing
    if (id !== 'hueso') expect([160, 570].map(filled(g, x))).toEqual([false, false])
    if (id !== 'hueso' && id !== 'cortes') expect(filled(g, x)(370)).toBe(true)
  }
  if (!isStatic(on)) for (const n of ['eight', 'e']) expect(new Set(drawn.map(([, l]) => signature(l.get(n)!.contours))).size).toBe(1)
})

test('a static skin releases one font per master, without an axis and without nagging', () => {
  const p = wear(make('neutra'), 'cortes'), ir = projectToIR(p)
  expect([isStatic(p), ir.axes, ir.masters.length]).toEqual([true, [], p.masters.length])
  expect(releaseIR(p).supports).toBeUndefined()
  expect(projectToIR(wear(make('neutra'), 'facetas')).axes!.length).toBe(1)
  const found = runChecks(p)
  expect(found.filter((c) => c.severity === 'error')).toEqual([])
  expect(found.some((c) => c.id.startsWith('compat'))).toBe(false)
  expect(found.some((c) => c.id === 'skin.static')).toBe(true)
}, 20_000)

test('the judge compares the letter that wears the skin: putting one on is no change, and a change under one is seen', () => {
  const p = make('neutra'), dark = (q: Project): Project => ({ ...q, glyphEdits: { u: { paramDeltas: { weight: 40 } } } }), was = readFont(p)
  expect(judge(was, readFont(wear(p, 'cortes')))).toEqual([])
  const under = judge(readFont(wear(p, 'cortes')), readFont(dark(wear(p, 'cortes'))))
  expect(under.map((f) => f.id)).toContain('colour:u')
  expect(under).toEqual(judge(was, readFont(dark(p))))
})

test('seed and knobs matter, unknown skins are refused, knobs out of range are held', () => {
  const p = make('neutra'), at = (...a: Parameters<typeof wear>) => letters(wear(...a), 'n').get('n')!.contours
  expect(at(p, 'espinas', {}, 1)).not.toEqual(at(p, 'espinas', {}, 2))
  expect(at(p, 'cortes', { cortes: 4 })).not.toEqual(at(p, 'cortes'))
  expect(at(p, 'cortes', { cortes: 400, nada: 3 })).toEqual(at(p, 'cortes', { cortes: 9 }))
  expect(() => at(p, 'nope')).toThrow('Unknown skin')
})

test('a cut keeps all the ink, splits a ring in two and leaves an uncut shape alone', () => {
  const ring = letters(make('neutra'), 'o').get('o')!.contours, total = (cs: typeof ring) => cs.reduce((n, c) => n + contourArea(c), 0)
  const [under, over] = split(ring, { x: 0, y: 1 }, 200)
  expect([under.length, over.length]).toEqual([1, 1])
  expect(Math.abs((total(under) + total(over)) / total(ring) - 1)).toBeLessThan(0.001)
  expect(split(ring, { x: 0, y: 1 }, 5000)).toEqual([ring, []])
  expect(Math.max(...under.flatMap((c) => contourPoints(c)).map((q) => q.y))).toBeLessThan(201)
})

test('the cache is bounded by what it weighs', () => {
  const was = skinBudget.bytes
  skinBudget.bytes = 200_000
  const p = wear(make('neutra'), 'cortes', {}, 77)
  buildMaster(p, defaultMaster(p))
  expect(skinCache().bytes).toBeLessThanOrEqual(200_000)
  expect(skinCache().letters).toBeLessThan(allDefs(p).length)
  skinBudget.bytes = was
})

describe('over the designer\'s own work', () => {
  const p = make('neutra'), one = (q: Project, name: string) => letters(q, name).get(name)!
  const nudged: Project = { ...p, glyphEdits: { n: { nudges: [{ stroke: 0, node: 1, dx: 40, dy: 0 }] } } }
  const { xHeight, capHeight, ascender, descender, width, weight, slant, spacing } = defaultMaster(p).params
  const own: Project = { ...p, glyphEdits: { o: { drawing: { kind: 'strokes', strokes: [{ d: 'M80 0 C80 300 200 500 300 500 C400 500 520 300 520 0' }, { d: 'M150 200 L450 200' }], ref: { xHeight, capHeight, ascender, descender, width, weight, slant, spacing }, lsb: 50, rsb: 50 } } } }
  const base = retouchBase(one(p, 'n').contours), touched: Project = { ...p, glyphEdits: { n: { retouch: { sig: base.sig, moves: [[0, 0, 40, 0]] } } } }

  test.each(IDS)('%s follows a nudge', (id) => {
    expect(one(nudged, 'n').contours).not.toEqual(one(p, 'n').contours)
    expect(one(wear(nudged, id), 'n').contours).not.toEqual(one(wear(p, id), 'n').contours)
  })

  test.each(IDS)('%s dresses a skeleton drawn by hand, and its accents', (id) => {
    for (const name of ['o', 'oacute']) {
      const g = one(wear(own, id), name)
      expect(g.undressed).toBeUndefined()
      expect(g.contours).not.toEqual(one(own, name).contours)
      expect(g.contours).not.toEqual(one(wear(p, id), name).contours)
    }
  })

  test('a retouched point shows under a skin of contours, and not under one of strokes', () => {
    expect(one(touched, 'n').contours).not.toEqual(one(p, 'n').contours)
    for (const s of skinList()) {
      const [a, b] = [one(wear(touched, s.id), 'n').contours, one(wear(p, s.id), 'n').contours]
      if (s.on === 'contours') expect(a).not.toEqual(b)
      else expect(a).toEqual(b)
    }
  })
})

/** One closed outline on every master, as the o of the family. */
const penned = (p: Project, d: (id: string) => string): Project => ({ ...p, glyphEdits: { o: { drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: d(m.id), adv: 600 }])) } } } })

test('hueso keeps the small pieces that have no line of their own: the dots of Ü in Fractura', () => {
  const p = make('fractura'), top = (g: { contours: Parameters<typeof contourArea>[0][] }) => Math.max(...g.contours.flat().map((s) => s.p0.y))
  const U = letters(wear(p, 'hueso'), 'U Udieresis')
  expect(U.get('Udieresis')!.undressed).toBeUndefined()
  expect(top(U.get('Udieresis')!)).toBeGreaterThan(top(U.get('U')!) + 30)
})

test('facetas stays by the letter when another weight has parallel tangents', () => {
  const p = penned(make('neutra'), (id) => `M0 0C100 30 200 ${id === 'bold' ? -30 : 30} 300 0L300 -400L0 -400Z`)
  for (const m of p.masters) expect(Math.max(...letters(wear(p, 'facetas'), 'o', m).get('o')!.contours.flat().flatMap((s) => [Math.abs(s.p0.x), Math.abs(s.p0.y)]))).toBeLessThan(700)
})

test('espinas with no density and no claws adds nothing, on outlines too', () => {
  const p = free(make('neutra')), bald = letters(wear(p, 'espinas', { densidad: 0, garras: 0 }), 'o').get('o')!
  expect(bald.contours.length).toBe(letters(p, 'o').get('o')!.contours.length)
})

test('new spacing gives new thorns, cached or not', () => {
  const at = (spacing: number, seed: number) => { const p = make('neutra'); return letters(wear({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, spacing } })) }, 'espinas', { largo: 2 }, seed), 'H').get('H')! }
  const ink = (g: ReturnType<typeof at>) => { const xs = g.contours.flat().map((s) => s.p0.x); return Math.round(Math.max(...xs) - Math.min(...xs)) }
  at(1.4, 31)
  expect(ink(at(0.4, 31))).toBeLessThan(ink(at(1.4, 31)))
})
