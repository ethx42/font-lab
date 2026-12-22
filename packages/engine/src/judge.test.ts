import { describe, expect, test } from 'bun:test'
import { accept, canAccept, isAccepted, openLetters, unaccept, wanted } from './accepted'
import { breedLitter } from './breed'
import { FONT_ROOT, fontBreed } from './breed-font'
import { runChecks } from './checks'
import { judge, readFont } from './judge'
import { SLOW, all, edit, ids, lab, make, read, repaired, says } from './judge-cases'
import type { Project } from './project'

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
    expect(ids(back, 'better')).toEqual(expect.arrayContaining(['alike:I/T', 'alike:rli/rti']))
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
  test('a check is accepted by letters: a new one with the same trouble comes back', () => {
    const c = runChecks(lab).find((x) => x.id === 'spacing.negative')!, p = accept(lab, c)
    expect(openLetters(lab, c)).toEqual(c.glyphs!)
    expect(openLetters(p, c)).toBeNull()
    expect(openLetters(p, { ...c, glyphs: [...c.glyphs!, 'q'] })).toEqual(['q'])
    expect(unaccept(p, c)).toEqual(lab)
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
  const before: [string, number, number, (string | null)[]][] = [
    ['neutra', 1581316783, 0, [null, null, null, alike, null, null, null, alike, null, null, alike, null]],
    ['romana', 201632927, 0, [null, null, 'color desigual', null, null, null, null, null, null, null, null, null]],
    ['fractura', 3246635255, 1, [alike, null, null, alike, null, null, shut, shut, alike, null, null, null]],
  ]
  for (const [id, litter, first, verdicts] of before) test(id, () => {
    const b = fontBreed(make(id)), { children } = breedLitter(b, { parents: [FONT_ROOT], generation: 0, seed: 7, level: 'mas' })
    expect(verdicts.map((_, i) => b.accept!(b.mutate(FONT_ROOT, 'mas', new Set(), i * 3 + first), [FONT_ROOT]))).toEqual(verdicts)
    expect(Bun.hash.crc32(JSON.stringify(children.map((c) => b.key(c.genome))))).toBe(litter)
  }, SLOW)
})
