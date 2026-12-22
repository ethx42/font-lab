import { describe, expect, test } from 'bun:test'
import { STARTS } from '@lab/lettering/src/starts'
import { judge, readFont } from './judge'
import { SLOW, all, bars, edit, ids, lab, make, says, tail } from './judge-cases'
import { dice, nudge } from './judge-fixtures'
import { glyphDefs } from './project'

describe('silence', () => {
  for (const s of STARTS) test(`${s.label}: the same font, drawn again, gives nothing`, () => {
    const p = s.make('x', 'X')
    expect(judge(readFont(p), readFont(JSON.parse(JSON.stringify(p))))).toEqual([])
  }, SLOW)

  test('what nobody would see is not said: a unit more on every margin, a hair of weight, a name', () => {
    const names = glyphDefs(lab.charset, lab.library).map((d) => d.name)
    expect(says(edit(lab, Object.fromEntries(names.map((n) => [n, { lsb: 1 }]))))).toEqual([])
    expect(says(all(lab, { weight: 1 }))).toEqual([])
    expect(says({ ...lab, meta: { ...lab.meta, family: 'Otra' }, brief: { ...lab.brief, purpose: 'otra cosa' } })).toEqual([])
  }, SLOW)

  test('small changes at random hardly ever raise a notice', () => {
    const loud = ['neutra', 'romana', 'prisma'].flatMap((id) => {
      const p = make(id), base = readFont(p)
      return Array.from({ length: 24 }, (_, i) => nudge(p, dice(i * 7919 + id.length))).flatMap((c) => { const bad = judge(base, readFont(c.project, base)).filter((f) => f.change === 'worse'); return bad.length ? [`${id}, ${c.what}: ${bad[0].text}`] : [] })
    })
    // 1 in 495 when it was calibrated
    expect(loud.length, loud.join('\n')).toBeLessThanOrEqual(1)
  }, SLOW)

  test('what was already wrong is not blamed on the change', () => {
    // I and l are one stick from the start; the o has nothing to do with it
    const f = says(edit(lab, { o: { paramDeltas: { width: 0.2 } } }))
    expect(f.filter((x) => x.letters.some((l) => 'Il1'.includes(l)))).toEqual([])
    const shut = all(lab, { weight: 32, width: -0.25 })
    expect(judge(readFont(shut), readFont(edit(shut, { n: { lsb: 3 } })))).toEqual([])
  }, SLOW)

  test('a letter that was not there has no before: a canvas being drawn gives nothing', () => {
    const empty = make('lienzo')
    expect(judge(readFont(empty), readFont(edit(empty, { l: tail })))).toEqual([])
    expect(judge(readFont(edit(empty, { l: tail })), readFont(edit(empty, { l: tail, I: bars })))).toEqual([])
  })

  test('letters added to a canvas do not make its grey uneven, nor a new weight its fellows', () => {
    const p = edit(make('lienzo'), { l: tail }), q = { ...p, blank: { kept: ['n', 'o'] } }
    expect(judge(readFont(q), readFont({ ...q, blank: { kept: ['n', 'o', 'm', 'i'] } }))).toEqual([])
    const few = { ...lab, masters: lab.masters.slice(0, 2) }, mid = { ...lab.masters[1], id: 'medium', name: 'Medium', location: { wght: 500 }, params: { ...lab.masters[1].params, weight: 96 } }
    expect(judge(readFont(few), readFont(lab))).toEqual([])
    expect(judge(readFont(lab), readFont({ ...lab, masters: [...lab.masters, mid] }))).toEqual([])
  }, SLOW)

  test('weights without an axis to stand on are no reason to fail', () => {
    const p = { ...lab, axes: [], instances: [] }
    expect(judge(readFont(p), readFont(p))).toEqual([])
  })

  test('a unicase whose heights cross, or a stencil as bold as its regular, is nothing wrong', () => {
    const sigilo = make('sigilo'), prisma = make('prisma')
    expect(ids(judge(readFont(sigilo), readFont(all(sigilo, { capHeight: -14 }))), 'worse')).toEqual([])
    expect(ids(judge(readFont(prisma), readFont(all(prisma, { weight: -20 }, 'stencil'))), 'worse').filter((x) => x === 'step')).toEqual([])
  }, SLOW)
})
