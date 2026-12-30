import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject } from '@lab/engine'
import { createLab } from './lab'
import { specimen } from './tools'
import * as ir from './ir'

let root: string, lab: ReturnType<typeof createLab>
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-places-')); lab = createLab({ root }) })
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('a specimen names the instance at its place, also one that leaves an axis out', async () => {
  const x = newProject('dos', 'Dos')
  await lab.store.create('Dos', 'dos', () => ({ ...x, axes: [...x.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }], masters: x.masters.map((m) => ({ ...m, location: { ...m.location, GROW: 0 } })), instances: [{ name: 'Plain', location: { wght: 400 }, weightClass: 400 }] }))
  const drawn = spyOn(ir, 'renderPng')
  await specimen(lab, 'dos', { text: 'n', locations: [400, { wght: 400, GROW: 50 }] as never })
  expect(drawn.mock.calls[0]![1].rows!.map((r) => r.label)).toEqual(['Plain', 'wght 400 GROW 50'])
  drawn.mockRestore()
})
