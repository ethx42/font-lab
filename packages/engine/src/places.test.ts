import { expect, test } from 'bun:test'
import { newProject, placeAt, probesOf, projectToIR, sameAt, type Project } from './index'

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
