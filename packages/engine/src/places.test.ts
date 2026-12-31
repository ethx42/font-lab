import { expect, test } from 'bun:test'
import * as engine from './index'
import { newProject, placeAt, placesProblem, probesOf, projectProblem, projectToIR, sameAt, sayPlace, wholePlaces, type PlaceNote, type Project } from './index'

const x = newProject('x', 'X'), grow = { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }
/** Two axes, a master at each end of the second, and one instance that names only the weight. */
const p: Project = {
  ...x, axes: [...x.axes, grow],
  masters: x.masters.flatMap((m) => [0, 100].map((GROW) => ({ ...m, id: `${m.id}${GROW}`, location: { ...m.location, GROW } }))),
  instances: [{ name: 'Plain', location: { wght: 400 }, weightClass: 350 }],
}

test('a master takes the name and the weight class of the instance at its place, also when that leaves an axis out', () => {
  const at = projectToIR(p).masters.filter((m) => m.location.wght === 400)
  expect(at.map((m) => [m.location.GROW, m.style, m.weightClass])).toEqual([[0, 'Plain', 350], [100, 'Regular', 400]])
})

test('what goes to the compiler says every axis of each instance, and no other: it asks for them all', () => {
  const dead = { ...p, instances: [...p.instances, { name: 'Dead', location: { wght: 700, GONE: 5 }, weightClass: 700 }] }
  expect(projectToIR(dead).instances!.map((i) => i.location)).toEqual([{ wght: 400, GROW: 0 }, { wght: 700, GROW: 0 }])
})

test('what goes to the compiler says every axis of each master, and no other', () => {
  // one is whole and names a tag that is no axis; the other leaves the second axis out, and nothing has completed it on the way
  const handed = moved(moved(p, 'regular0', { wght: 400, GROW: 0, GONE: 5 }), 'bold0', { wght: 800 })
  expect(projectToIR(handed).masters.map((m) => m.location)).toEqual([300, 400, 800].flatMap((wght) => [0, 100].map((GROW) => ({ wght, GROW }))))
})

test('a master that leaves an axis out goes to the compiler in the order and with the weight of the place that is written there', () => {
  // the default is no 400, which is the weight of a place that says none
  const q = { ...x, axes: [{ ...x.axes[0]!, default: 500 }], masters: x.masters.map((m) => ({ ...m })), instances: [] }
  const handed = { ...q, masters: [q.masters[2]!, { ...q.masters[1]!, location: {} }, q.masters[0]!] as unknown as Project['masters'] }
  expect(projectToIR(handed).masters.map((m) => [m.location, m.weightClass])).toEqual([300, 500, 800].map((wght) => [{ wght }, wght]))
})

test('a weight that a typeface with no such axis writes in its places is still the weight of each master', () => {
  const q = { ...x, axes: [grow], masters: x.masters.map((m, GROW) => ({ ...m, location: { ...m.location, GROW } })), instances: [] }
  expect(projectToIR(q).masters.map((m) => [m.location, m.weightClass])).toEqual([300, 400, 800].map((w, GROW) => [{ GROW }, w]))
})

test('the masters go to the compiler in the order of the first axis, whichever it is, and one with no weight said anywhere is a Regular', () => {
  const [a, b, c] = x.masters as [Project['masters'][number], Project['masters'][number], Project['masters'][number]]
  const q = { ...x, axes: [grow, ...x.axes], masters: [{ ...a, location: { GROW: 100, wght: 300 } }, { ...b, location: { GROW: 0, wght: 800 } }], instances: [] }
  expect(projectToIR(q).masters.map((m) => m.location.GROW)).toEqual([0, 100])
  expect(projectToIR({ ...q, axes: [grow], masters: [{ ...c, location: { GROW: 0 } }] }).masters[0]!.weightClass).toBe(400)
})

test('a typeface with no axes keeps the place of each master as written: completed by none, all would stand at one', () => {
  const still = { ...x, axes: [] }
  expect(projectToIR(still).masters.map((m) => m.location)).toEqual([{ wght: 300 }, { wght: 400 }, { wght: 800 }])
})

test('a place says every axis of the typeface and no other, and two places are compared so', () => {
  expect([placeAt(p.axes, { wght: 1, gone: 2 }), sameAt(p.axes, {}, { wght: 400 }), sameAt(p.axes, { GROW: 1 }, {})]).toEqual([{ wght: 1, GROW: 0 }, true, false])
})

test('the supports look at an instance that leaves an axis out where it stands: at the default', () => {
  const q = { ...x, axes: [{ ...x.axes[0]!, default: 550 }], instances: [{ name: 'Mid', location: {}, weightClass: 550 }] }
  expect([...probesOf(q)[0]!.named]).toEqual([550])
})

test('a place left out takes the default of its axis, not its start nor zero, and a zero that is said stays', () => {
  const axes = [{ ...x.axes[0]!, default: 400 }, { ...grow, default: 50 }]
  expect([placeAt(axes, {}), placeAt(axes, { GROW: 0 })]).toEqual([{ wght: 400, GROW: 50 }, { wght: 400, GROW: 0 }])
})

const size = { tag: 'opsz', name: 'Size', min: 12, default: 12, max: 72 }
/** A master at each corner of weight and size, and every instance at the small size. */
const corners = (): Project => {
  const q = newProject('c', 'C')
  return { ...q, axes: [...q.axes, size], masters: q.masters.flatMap((m) => [12, 72].map((opsz) => ({ ...m, id: `${m.id}${opsz}`, location: { ...m.location, opsz } }))), instances: q.instances.map((i) => ({ ...i, location: { ...i.location, opsz: 12 } })) }
}
const places = (q: Project) => [...q.masters, ...(q.instances ?? [])].map((x) => x.location)
/** `q` with the master `id`, or the instance of that name, at `location`. */
const moved = (q: Project, id: string, location: Record<string, number>): Project => ({ ...q, masters: q.masters.map((m) => (m.id === id ? { ...m, location } : m)), instances: q.instances.map((i) => (i.name === id ? { ...i, location } : i)) })
const at = (q: Project, id: string) => q.masters.find((m) => m.id === id)?.location ?? q.instances.find((i) => i.name === id)?.location

test('a place of a master or an instance that leaves an axis out is written whole, at the default of the axis', () => {
  const whole = corners(), short = moved(moved(whole, 'regular12', { wght: 400 }), 'Bold', { wght: 700 })
  expect(places(wholePlaces(short))).toEqual(places(whole))
  const q = { ...short, axes: [short.axes[0]!, { ...size, min: 8, default: 14 }], masters: [{ ...short.masters[0]!, id: 'one', location: { wght: 300 } }] }
  expect(at(wholePlaces(q), 'one')).toEqual({ wght: 300, opsz: 14 })
})

test('completing only adds: a whole typeface is the same object, a tag that is no axis stays beside a whole place, and what was given is not touched', () => {
  const whole = corners(), kept = moved(whole, 'bold72', { wght: 800, opsz: 72, GONE: 5 })
  expect(wholePlaces(whole)).toBe(whole)
  expect(wholePlaces(kept)).toBe(kept)
  const short = moved(kept, 'regular12', { wght: 400 }), before = structuredClone(short)
  expect(at(wholePlaces(short), 'bold72')).toEqual({ wght: 800, opsz: 72, GONE: 5 })
  expect(short).toEqual(before)
})

test('a value that is there and is no number is not a missing one: it is left for the door to refuse', () => {
  const q = moved(corners(), 'regular12', { wght: 400, opsz: null as never })
  expect(at(wholePlaces(q), 'regular12')).toEqual({ wght: 400, opsz: null as never })
})

test('a place that leaves an axis out and names a tag that is no axis is a slip of the hand: it stays short, of a master as of an instance', () => {
  const q = moved(moved(corners(), 'regular12', { wght: 400, opzs: 12 }), 'Bold', { wght: 700, opzs: 12 })
  expect([at(wholePlaces(q), 'regular12'), at(wholePlaces(q), 'Bold')]).toEqual([{ wght: 400, opzs: 12 }, { wght: 700, opzs: 12 }])
})

test('a master whose default is where another one stands stays short, and the others are completed all the same', () => {
  const q = moved(moved(moved(corners(), 'regular72', { wght: 400 }), 'bold12', { wght: 800 }), 'Bold', { wght: 400 })
  const w = wholePlaces(q)
  expect([at(w, 'bold12'), at(w, 'regular72')]).toEqual([{ wght: 800, opsz: 12 }, { wght: 400 }])
})

test('an instance is completed also where another one stands, and so are two that leave the same axis out: each keeps its name', () => {
  const q = moved(moved(corners(), 'Bold', { wght: 400 }), 'Light', { wght: 500 }), two = moved(q, 'Medium', { wght: 500 })
  const w = wholePlaces(two)
  expect([at(w, 'Regular'), at(w, 'Bold'), at(w, 'Light'), at(w, 'Medium')]).toEqual([400, 400, 500, 500].map((wght) => ({ wght, opsz: 12 })))
  expect(w.instances.map((i) => i.name)).toEqual(two.instances.map((i) => i.name))
})

test('two masters that leave the same axis out and would both stand at one point both stay short', () => {
  const q = moved(moved(corners(), 'regular12', { wght: 400 }), 'regular72', { wght: 400 })
  expect([at(wholePlaces(q), 'regular12'), at(wholePlaces(q), 'regular72')]).toEqual([{ wght: 400 }, { wght: 400 }])
})

test('a typeface without a list of instances has its masters completed all the same', () => {
  const { instances: _, ...rest } = moved(corners(), 'regular12', { wght: 400 }), q = rest as Project
  expect(at(wholePlaces(q), 'regular12')).toEqual({ wght: 400, opsz: 12 })
  expect('instances' in wholePlaces(q) ? wholePlaces(q).instances : undefined).toBeUndefined()
})

test('what nobody has checked yet does not stop it: with no places to read it comes back as it is', () => {
  const q = moved(corners(), 'regular12', { wght: 400 }), odd = (over: object) => ({ ...q, ...over }) as Project
  for (const o of [odd({ axes: undefined }), odd({ axes: [null] }), odd({ masters: undefined }), odd({ masters: [{ id: 'a' }, ...q.masters] }), odd({ masters: [null] })]) expect(wholePlaces(o)).toBe(o)
  for (const instances of [null, {}, [{ name: 'A' }]]) {
    const w = wholePlaces(odd({ instances }))
    expect([at({ ...w, instances: [] }, 'regular12'), w.instances as unknown]).toEqual([{ wght: 400, opsz: 12 }, instances])
  }
})

test('the refusal of a place that is not whole names who it is, the axis, and what kept the default from being taken', () => {
  const none = 'has no place on the axis opsz'
  const why = (id: string, location: Record<string, number>) => projectProblem(moved(corners(), id, location))
  expect(why('regular12', { wght: 400, opzs: 12 })).toBe(`master "regular12" ${none}, and it names opzs, which is no axis of this typeface`)
  expect(why('Bold', { wght: 700, opzs: 12 })).toBe(`instance "Bold" ${none}, and it names opzs, which is no axis of this typeface`)
  expect(why('regular72', { wght: 400 })).toBe(`master "regular72" ${none}, and at the default it would stand where master "regular12" does`)
  expect([why('regular12', { wght: 400 }), why('Bold', { wght: 700, opsz: 12, GONE: 5 })]).toEqual([`master "regular12" ${none}`, null])
})

test('the data of a place that is not whole says what the file has: a name that was never written is not made up', () => {
  // as of a file edited by hand: the door takes no such project, and a release reads it as it is
  const nameless = (q: Project) => { const drop = <T extends { name: string }>({ name: _, ...rest }: T) => rest; return { ...q, axes: q.axes.map(drop), masters: q.masters.map(drop), instances: q.instances.map(drop) } as unknown as Project }
  const said = (id: string, location: Record<string, number>) => placesProblem(nameless(moved(corners(), id, location)))
  const axis = { tag: 'opsz' }
  const stray: PlaceNote = { code: 'place-unknown-axis', data: { kind: 'master', id: 'regular12', axis, stray: 'opzs' } }
  expect(said('regular12', { wght: 400, opzs: 12 })).toEqual(stray)
  expect(sayPlace(stray)).toBe('master "regular12" has no place on the axis opsz, and it names opzs, which is no axis of this typeface')
  const taken: PlaceNote = { code: 'place-taken', data: { kind: 'master', id: 'regular72', axis, other: { id: 'regular12' } } }
  expect(said('regular72', { wght: 400 })).toEqual(taken)
  // an instance has no id: with no name, its kind and the axis are all there is to say of it
  const instance: PlaceNote = { code: 'place-missing', data: { kind: 'instance', axis } }
  const short = nameless(corners())
  short.instances[0]!.location = { wght: 300 }
  expect(placesProblem(short)).toEqual(instance)
})

/** Each master in the order given and in the other one: what is said of two must not depend on which comes first. */
const eitherWay = <T,>(q: Project, f: (q: Project) => T): T[] => [q, { ...q, masters: [...q.masters].reverse() }].map(f)

test('a master under a mistyped tag stands nowhere: the one beside it is completed, and the refusal names the mistyped one and its tag', () => {
  const q = moved(moved(corners(), 'regular12', { wght: 400 }), 'regular72', { wght: 400, opzs: 72 })
  expect(eitherWay(q, (x) => { const w = wholePlaces(x); return [at(w, 'regular12'), at(w, 'regular72'), projectProblem(w)] })).toEqual(Array(2).fill([
    { wght: 400, opsz: 12 }, { wght: 400, opzs: 72 }, 'master "regular72" has no place on the axis opsz, and it names opzs, which is no axis of this typeface',
  ]))
})

test('beside a mistyped master, two that would stand at one point still keep each other short', () => {
  const q = moved(moved(moved(corners(), 'light12', { wght: 400, opzs: 12 }), 'regular12', { wght: 400 }), 'regular72', { wght: 400 })
  expect(eitherWay(q, (x) => { const w = wholePlaces(x); return [at(w, 'regular12'), at(w, 'regular72')] })).toEqual(Array(2).fill([{ wght: 400 }, { wght: 400 }]))
})

test('a whole master stands where it says, whatever other tag it names', () => {
  const q = moved(moved(corners(), 'regular12', { wght: 400, opsz: 12, GONE: 5 }), 'regular72', { wght: 400 })
  expect(eitherWay(q, (x) => { const w = wholePlaces(x); return [at(w, 'regular72'), projectProblem(w)] })).toEqual(Array(2).fill([
    { wght: 400 }, 'master "regular72" has no place on the axis opsz, and at the default it would stand where master "regular12" does',
  ]))
})

test('a master that leaves two axes out gets both, and when it cannot the refusal names the first axis of the typeface', () => {
  const q = moved(corners(), 'bold12', {}), free = { ...q, masters: q.masters.filter((m) => m.id !== 'regular12') }
  expect(at(wholePlaces(free), 'bold12')).toEqual({ wght: 400, opsz: 12 })
  expect(projectProblem(wholePlaces(q))).toBe('master "bold12" has no place on the axis wght, and at the default it would stand where master "regular12" does')
})

test('with a mistyped tag and another master at its default, the refusal names the tag: that is what to mend', () => {
  expect(projectProblem(moved(corners(), 'regular72', { wght: 400, opzs: 72 }))).toBe('master "regular72" has no place on the axis opsz, and it names opzs, which is no axis of this typeface')
})

test('two masters of one name are still two: one does not land on the other', () => {
  const q = corners(), twin = { ...q, masters: q.masters.map((m) => (m.id === 'regular72' ? { ...m, id: 'regular12', location: { wght: 400 } as Record<string, number> } : m)) }
  expect(wholePlaces(twin)).toBe(twin)
})

test('a default that changes after the places were written moves neither a master nor an instance', () => {
  const w = wholePlaces(moved(moved(corners(), 'regular12', { wght: 400 }), 'Bold', { wght: 700 }))
  const later = wholePlaces({ ...w, axes: [w.axes[0]!, { ...size, default: 40 }] })
  expect([at(later, 'regular12'), at(later, 'Bold')]).toEqual([{ wght: 400, opsz: 12 }, { wght: 700, opsz: 12 }])
})

test('the places alone are asked about in the words of the door, and nothing else is', () => {
  const { placesProblem } = engine, whole = corners(), said = (q: Project) => sayPlace(placesProblem(q)!)
  const heavy = { ...whole, masters: whole.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, weight: 401 } })) }
  expect([placesProblem(whole), placesProblem(heavy)]).toEqual([null, null])
  for (const [who, location] of [['regular12', { wght: 400, opzs: 12 }], ['regular72', { wght: 400 }], ['Bold', { wgth: 700 }]] as const) {
    const q = moved(heavy, who, location), alone = moved(whole, who, location)
    expect([said(q), said(alone)]).toEqual(Array(2).fill(projectProblem(alone)))
    expect(said(q)).toContain(`"${who}" has no place on the axis`)
  }
})

test('a place nobody knows is said as data: whose it is, the axis, and what kept the default from being taken', () => {
  const q = corners(), note = (id: string, location: Record<string, number>) => engine.placesProblem(moved(q, id, location)), at = (tag: string) => ({ tag, name: q.axes.find((a) => a.tag === tag)!.name }), named = (id: string) => ({ id, name: q.masters.find((m) => m.id === id)!.name }), master = (id: string) => ({ kind: 'master' as const, ...named(id) })
  expect(note('regular12', { wght: 400, opzs: 12 })).toEqual({ code: 'place-unknown-axis', data: { ...master('regular12'), axis: at('opsz'), stray: 'opzs' } })
  expect(note('regular72', { wght: 400 })).toEqual({ code: 'place-taken', data: { ...master('regular72'), axis: at('opsz'), other: named('regular12') } })
  expect(note('Bold', { opsz: 12 })).toEqual({ code: 'place-missing', data: { kind: 'instance', name: 'Bold', axis: at('wght') } })
})

test('of two places nobody knows, the one named is the one that the door names: a master before an instance', () => {
  const q = moved(moved(corners(), 'regular12', { wght: 400, opzs: 12 }), 'Bold', { wgth: 700 }), why = sayPlace(engine.placesProblem(q)!)
  expect(why).toStartWith('master "regular12"')
  expect(why).toBe(projectProblem(q)!)
})

test('the question of the places reads what nobody has checked: with no places to read it has nothing to say', () => {
  const { placesProblem } = engine, q = corners(), odd = (over: object) => ({ ...q, ...over }) as Project
  expect([odd({ axes: undefined }), odd({ axes: [null] }), odd({ masters: undefined }), odd({ masters: [{ id: 'a' }, ...q.masters] }), odd({ masters: [null] }), odd({ instances: undefined }), odd({ instances: [{ name: 'A' }] })].map(placesProblem)).toEqual(Array(7).fill(null))
})

test('of two faults the door names the one of the first master, its parameter before the place of the next', () => {
  const q = moved(corners(), 'regular12', { wght: 400, opzs: 12 })
  const both = { ...q, masters: q.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, weight: 401 } })) }
  expect(both.masters[0]!.id).not.toBe('regular12')
  expect(projectProblem(both)).toBe('master "light12": weight is 401, out of range (1 to 400)')
})
