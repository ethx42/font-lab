import { describe, expect, test } from 'bun:test'
import { accept, asleep, canAccept, checksChange, isAccepted, openLetters, unaccept, unacceptKeys, wanted } from './accepted'
import { breedLitter } from './breed'
import { FONT_ROOT, fontBreed } from './breed-font'
import { runChecks } from './checks'
import { judge, readFont } from './judge'
import { SLOW, all, bars, edit, ids, lab, make, read, repaired, says, tail } from './judge-cases'
import type { GlyphEdit, Project } from './project'

describe('what a change did', () => {
  const found = says(repaired)
  test('a tail on the l and bars on the I: apart from each other, closer to the t and the T, and rli reads rti', () => {
    expect(ids(found, 'better')).toContain('alike:I/l')
    expect(ids(found, 'worse')).toEqual(expect.arrayContaining(['alike:rli/rti', 'alike:I/T', 'alike:l/t']))
    // worse first, and each letter named once with the one that changed
    expect(found.map((f) => f.change)).toEqual([...found.map((f) => f.change)].sort().reverse())
    expect(found.find((f) => f.id === 'alike:I/T')).toMatchObject({ letters: ['I', 'T'], glyphs: ['I'], text: 'La I y la T se parecen más a 10 px en Regular.' })
  })

  test('undone, the same things turn round', () => {
    const back = judge(readFont(repaired), read)
    expect(ids(back, 'worse')).toContain('alike:I/l')
    expect(ids(back, 'better')).toContain('alike:rli/rti')
    // I and T never came near enough for their parting to be good news
    expect(ids(back, 'better')).not.toContain('alike:I/T')
  }, SLOW)

  test('it never says how a font reads, nor gives a mark', () => {
    for (const f of found) expect(f.text).not.toMatch(/legib|se lee|puntu|nota/i)
  })

  test('counters that fill in, a weight that meets the next, heights that cross, masters that part', () => {
    const heavy = says(all(lab, { weight: 32, width: -0.25 }))
    expect(heavy.some((f) => f.kind === 'counter' && f.change === 'worse')).toBe(true)
    // half the alphabet at once is one thing, said once
    expect(heavy.length).toBeLessThan(12)
    expect(heavy.find((f) => f.id === 'alike:familia')).toMatchObject({ change: 'worse', letters: [] })
    expect(says(all(lab, { weight: 34 }, 'light')).find((f) => f.kind === 'step')?.text).toBe('Light y Regular quedan casi con el mismo grosor.')
    expect(says(all(lab, { ascender: -100 })).find((f) => f.kind === 'broken')?.text).toStartWith('Las mayúsculas quedan más altas que las ascendentes')
    const split = says({ ...lab, masters: lab.masters.map((m) => (m.id === 'bold' ? { ...m, params: { ...m.params, serif: 'slab' as const } } : m)) })
    expect(split.find((f) => f.kind === 'broken')).toMatchObject({ change: 'worse' })
  }, SLOW)

  test('a letter alone gets darker than the line', () => {
    expect(says(edit(lab, { u: { paramDeltas: { weight: 40 } } })).find((f) => f.id === 'colour:u')).toMatchObject({ change: 'worse', letters: ['u'] })
  })

  test('kerning alone closes a run', () => {
    const f = says({ ...lab, kerning: { ...lab.kerning, manual: { 'r n': -80 } } }).find((x) => x.id === 'alike:rn/m')
    expect(f).toMatchObject({ change: 'worse', glyphs: ['r', 'n'] })
  })

  test('what breaks the file is said of any letter touched, and a letter left empty is missed', () => {
    expect(says(edit(lab, { ntilde: { rsb: -3000 } })).map((f) => f.text)).toContain('Hay letras sin ancho: ntilde.')
    const none: GlyphEdit = { drawing: { kind: 'outline', masters: Object.fromEntries(lab.masters.map((m) => [m.id, { d: '', adv: 500 }])) } }
    const gone = edit(lab, { o: none })
    expect(says(gone).find((f) => f.id === 'broken:lost')).toMatchObject({ change: 'worse', text: 'Se queda sin dibujo: o.' })
    expect(judge(readFont(gone), read).find((f) => f.id === 'broken:lost')).toMatchObject({ change: 'better' })
  }, SLOW)

  test('experimental: only the file and the weights', () => {
    const free = (p: Project): Project => ({ ...p, brief: { ...p.brief, intent: 'experimental' } })
    expect(judge(read, readFont(free(repaired)))).toEqual([])
    expect(judge(read, readFont(free(all(lab, { ascender: -100 })))).map((f) => f.kind)).toContain('broken')
  }, SLOW)

  test('a font that cannot be drawn is said, not passed over', () => {
    const wrong = { ...lab, library: 'nadie' } as unknown as Project
    let said = ''
    try { said = says(wrong).map((f) => f.kind).join() } catch (e) { said = String(e) }
    expect(said).not.toBe('')
  })

  test('taking the letters that did not change from the last state gives the same answer', () => {
    for (const p of [repaired, edit(lab, { a: { paramDeltas: { weight: 20 } }, i: { lsb: 40 } }), all(repaired, { xHeight: 30 }), edit(repaired, { I: {} })])
      expect(judge(read, readFont(p, readFont(repaired, read)))).toEqual(says(p))
    // on a canvas the edits decide which letters there are, both ways
    const names = (r: ReturnType<typeof readFont>) => r.exam.built.map((b) => b.glyphs.map((g) => g.name))
    const empty = make('lienzo'), one = edit(empty, { l: tail }), two = edit({ ...empty, blank: { kept: ['n'] } }, { l: tail, I: bars })
    for (const [a, b] of [[empty, one], [one, empty], [one, two], [two, one]]) expect(names(readFont(b, readFont(a)))).toEqual(names(readFont(b)))
    // the dotless i takes its drawing from the i
    const dots = edit(lab, { dotlessi: { lsb: 5 } }), drawn = edit(dots, { i: tail })
    expect(readFont(drawn, readFont(dots)).exam.built).toEqual(readFont(drawn).exam.built)
    const more = edit(two, { l: { ...tail, paramDeltas: { weight: 60 } } })
    expect(judge(readFont(two), readFont(more, readFont(two, readFont(one))))).toEqual(judge(readFont(two), readFont(more)))
  }, SLOW)
})

describe('lo quiero así', () => {
  const bad = says(repaired).find((f) => f.id === 'alike:I/T')!
  test('an accepted notice is quiet until it gets clearly worse, and can be taken back', () => {
    const p = accept(repaired, bad)
    expect(isAccepted(p, bad)).toBe(true)
    expect(isAccepted(p, { ...bad, to: bad.to + 0.02 })).toBe(true)
    expect(isAccepted(p, { ...bad, to: bad.to + 0.05 })).toBe(false)
    expect(isAccepted(repaired, bad)).toBe(false)
    expect(unaccept(p, bad)).toEqual(repaired)
    // months later, with nothing changed since, it can still be read and taken back
    expect(wanted(p)).toMatchObject([{ id: 'alike:I/T', letters: ['I', 'T'], text: 'La I y la T se parecen.' }])
    expect(unaccept(p, wanted(p)[0])).toEqual(repaired)
  })
  test('a notice about many is accepted for each of them: easing the change brings nothing back', () => {
    const worse = (k: number) => says(all(lab, { weight: 32 * k, width: -0.25 * k })).filter((f) => f.change === 'worse' && f.kind !== 'broken')
    const p = worse(1).reduce(accept, lab)
    expect(worse(1).some((f) => f.each)).toBe(true)
    for (const k of [1, 0.75]) expect(worse(k).filter((f) => f.kind !== 'colour' && f.kind !== 'uneven' && !isAccepted(p, f)).map((f) => f.text)).toEqual([])
    expect(wanted(p).length).toBeLessThan(10)
    expect(wanted(p).reduce(unaccept, p)).toEqual(lab)
    // a quarter of news is news
    const many = worse(1).find((f) => f.each)!
    expect(isAccepted(p, { ...many, each: [...many.each!, ...many.each!.map((x) => ({ ...x, id: `${x.id}'` }))] })).toBe(false)
  }, SLOW)
  test('each pair of weights is wanted on its own', () => {
    const close = says(all(lab, { weight: 34 }, 'light')).find((f) => f.kind === 'step')!, p = accept(lab, close)
    expect(wanted(p)[0].text).toBe('Light y Regular, casi con el mismo grosor.')
    expect(isAccepted(p, says(all(lab, { weight: -66 }, 'bold')).find((f) => f.kind === 'step')!)).toBe(false)
  }, SLOW)
  test('keys nobody wrote here do no harm', () => {
    expect(wanted({ ...lab, accepted: { ['__proto__:a']: 1, 'valueOf:a': 1, 'broken:x': 1, 'alike:': 1, 'alike:I': 1, 'check:x/': 1, 'counter:a': 1 } }).map((f) => f.id)).toEqual(['counter:a'])
  })
  test('a check is accepted by letters: a new one with the same trouble comes back', () => {
    const c = runChecks(lab).find((x) => x.id === 'spacing.negative')!, p = accept(lab, c)
    expect(openLetters(lab, c)).toEqual(c.glyphs!)
    expect(openLetters(p, c)).toBeNull()
    expect(openLetters(p, { ...c, glyphs: [...c.glyphs!, 'q'] })).toEqual(['q'])
    expect(unaccept(p, c)).toEqual(lab)
  })
  test('an accepted check that says nothing now can still be taken back, and one that turns serious is news', () => {
    const c = runChecks(lab).find((x) => x.id === 'spacing.negative')!, p = accept(lab, c)
    expect(asleep(p, [c])).toEqual([])
    expect(unacceptKeys(p, asleep(p, []))).toEqual(lab)
    expect(checksChange([{ ...c, severity: 'info' }], [c]).added).toEqual([c])
    expect(checksChange([c], [{ ...c, severity: 'info' }]).settled).toEqual([c])
    expect(checksChange([c], [c])).toEqual({ added: [], settled: [] })
  })
  test('what breaks the file cannot be accepted', () => {
    const f = says(all(lab, { ascender: -100 })).find((x) => x.kind === 'broken')!
    expect(canAccept(f)).toBe(false)
    expect(accept(lab, f)).toBe(lab)
    expect(openLetters({ accepted: { 'check:x/a': 1 } }, { id: 'x', severity: 'error', title: '', detail: '', glyphs: ['a'] })).toEqual(['a'])
  })
})

describe('the Criadero judges with this module, and breeds what it bred before', () => {
  const shut = 'contraformas cegadas en el peso mayor', alike = 'letras que se confunden'
  // taken on main before the rules moved here (cbfe2a7)
  // fonts of their own, not starting points, which are tuned from time to time
  // saved then, so with the strokes of then
  const old: Project = { ...lab, masters: lab.masters.map((m) => ({ ...m, params: { ...m.params, edge: 'classic' as const } })) }
  const roman = { ...old, masters: old.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'bracket' as const, contrast: 0.5, stress: -18, xHeight: 455 } })) }
  const before: [string, Project, number, number, (string | null)[]][] = [
    ['sans', old, 1581316783, 0, [null, null, null, alike, null, null, null, alike, null, null, alike, null]],
    ['roman', roman, 1693683932, 0, [null, null, null, null, null, alike, null, null, null, null, null, null]],
    ['fractura', make('fractura'), 3246635255, 1, [alike, null, null, alike, null, null, shut, shut, alike, null, null, null]],
  ]
  for (const [id, p, litter, first, verdicts] of before) test(id, () => {
    const b = fontBreed(p), { children } = breedLitter(b, { parents: [FONT_ROOT], generation: 0, seed: 7, level: 'mas' })
    expect(verdicts.map((_, i) => b.accept!(b.mutate(FONT_ROOT, 'mas', new Set(), i * 3 + first), [FONT_ROOT]))).toEqual(verdicts)
    expect(Bun.hash.crc32(JSON.stringify(children.map((c) => b.key(c.genome))))).toBe(litter)
  }, SLOW)
})
