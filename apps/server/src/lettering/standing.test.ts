import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from '../app'
import { disk } from '../disk'
import { createLab } from '../lab'
import { letteringOf } from './store'

let root: string, lab: ReturnType<typeof createLab>
const real = { ...disk }
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-standing-'))
  lab = createLab({ root })
})
afterAll(async () => {
  Object.assign(disk, real)
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

test('a proposal for a piece that was applied when the lab stopped is answered as accepted: not open, not out of date by its own save', async () => {
  await lab.store.create('Media', 'media')
  const app = createApp(lab), L = letteringOf(lab), who = { author: 'designer', message: 'x' }
  const tool = async (name: string, input: object = {}) => (await (await app.request(`/api/tools/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'media', input }) })).json()) as { text: string; data: any }
  const first = await L.save('media', { ...newComposition('rotulo', 'nano', {}), text: 'antes' }, who)
  const { id } = await L.propose('media', { author: 'agent', title: 'texto', rationale: 'r', composition: { ...first, text: 'agent' } })
  // the save is made and the note of it is not
  disk.rename = async (from, to) => { if (String(to).endsWith('proposals.json')) throw Object.assign(new Error('stop'), { code: 'EIO' }); return real.rename(from, to) }
  expect(await L.resolve(id, 'accepted').catch((e) => e.code)).toBe('EIO')
  Object.assign(disk, real)

  const all = await tool('list_proposals')
  expect(all.text).toContain(`${id} [accepted] agent: texto · lettering piece "rotulo", made on rev 1`)
  expect(all.text).not.toMatch(/out of date/i)
  expect(all.data).toEqual([expect.objectContaining({ id, status: 'accepted', appliedRev: 2 })])
  expect((await tool('list_proposals', { status: 'open' })).text).toBe('No proposals.')
  expect((await tool('list_proposals', { status: 'accepted' })).data).toHaveLength(1)
  expect((await tool('get_project')).data.openLetteringProposals).toBeUndefined()
  expect((await tool('compose_lettering', { name: 'rotulo', patch: { text: 'otro' }, title: 'otro', rationale: 'r' })).text).not.toContain('Also open')
  // looking writes nothing: it is noted when somebody accepts or rejects it
  expect((await L.proposals('media')).find((p) => p.id === id)!.status).toBe('open')
}, 60_000)
