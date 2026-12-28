import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { accept, judge, readFont, type Finding, type Project } from '@lab/engine'
import { createApp } from './app'
import { restDrawing } from './ir'
import { createLab } from './lab'
import { applyPatch, type ProposalPatch } from './patch'

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const post = (path: string, json: unknown) => app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
const tool = async (name: string, input: object, projectId = 'demo') => { const r = await post(`/api/tools/${name}`, { projectId, input }); return { status: r.status, body: await r.json() } }
const propose = async (patch: ProposalPatch, id = 'demo') => (await (await post(`/api/projects/${id}/proposals`, { author: 'agent:test', title: 'x', rationale: 'x', patch })).json()).id as string
const SLOW = 90_000

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-compare-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
  await lab.store.create('Otra', 'otra')
})
afterAll(async () => {
  await lab.stop()
  restDrawing()
  await rm(root, { recursive: true, force: true })
})

const lower: ProposalPatch = { masters: ['light', 'regular', 'bold'].map((id) => ({ id, params: { xHeight: 455 } })) }

test('run_checks on a proposal says what it makes worse and better, in the words the dashboard shows', async () => {
  const p: Project = await lab.store.get('demo'), id = await propose(lower), { status, body } = await tool('run_checks', { proposalId: id })
  expect(status).toBe(200)
  // the dashboard asks the same function for the same two states
  const shown = judge(readFont(p), readFont(applyPatch(p, lower)))
  expect([...body.data.worse, ...body.data.better].map((f: Finding) => f.text).sort()).toEqual(shown.map((f) => f.text).sort())
  expect(shown.length).toBeGreaterThan(0)
  for (const f of shown) expect(body.text).toContain(f.text)
  expect(await lab.store.get('demo')).toEqual(p)
}, SLOW)

test('a proposal that changes nothing to see says so, and one that breaks a check names it', async () => {
  expect((await tool('run_checks', { proposalId: await propose({ meta: { designer: 'Ana' } }) })).body.text).toContain('Nothing to report')
  const { body } = await tool('run_checks', { proposalId: await propose({ masters: [{ id: 'regular', params: { ascender: 660 } }] }) })
  expect(body.text).toContain('Las mayúsculas quedan más altas que las ascendentes')
  expect(body.data.checks.added.map((c: { id: string }) => c.id)).toContain('metrics.ascender')
}, SLOW)

test('a proposal that only puts a skin on says that the skin is not judged', async () => {
  const { body } = await tool('run_checks', { proposalId: await propose({ skin: { id: 'facetas', seed: 1, knobs: {} } }) })
  expect(body.data.worse).toEqual([])
  expect(body.text).toContain('The skin is not judged')
}, SLOW)

test('without a proposal it is the list it was, and what the designer accepted is marked', async () => {
  const before = (await tool('run_checks', {})).body.data
  expect(Array.isArray(before)).toBe(true)
  const c = before.find((x: { id: string }) => x.id === 'spacing.negative')
  await lab.store.update('demo', (p) => accept(p, c), { author: 'designer', message: 'x' })
  const after = (await tool('run_checks', {})).body.data
  expect(after.find((x: { id: string }) => x.id === 'spacing.negative').accepted).toBe(true)
  expect(after.filter((x: { accepted?: boolean }) => x.accepted)).toHaveLength(1)
}, SLOW)

test('a notice the designer wants is listed apart', async () => {
  const p = await lab.store.get('demo'), bad = judge(readFont(p), readFont(applyPatch(p, lower))).find((f) => f.change === 'worse')!
  await lab.store.update('demo', (q) => accept(q, bad), { author: 'designer', message: 'x' })
  const { body } = await tool('run_checks', { proposalId: await propose(lower) })
  expect(body.data.accepted.map((f: Finding) => f.id)).toEqual([bad.id])
  expect(body.data.worse.map((f: Finding) => f.id)).not.toContain(bad.id)
}, SLOW)

test('a proposal that is not there, or of another font, is refused with its reason', async () => {
  const none = await tool('run_checks', { proposalId: 'demo~nadie' }), other = await tool('run_checks', { proposalId: await propose({ meta: { designer: 'x' } }, 'otra') })
  expect([none.status, other.status]).toEqual([404, 400])
  expect(other.body.error).toContain('belongs to otra')
})

test('a check the designer accepted is not news in a proposal', async () => {
  const patch: ProposalPatch = { glyphEdits: { n: { lsb: -90 } } }, ask = async () => (await tool('run_checks', { proposalId: await propose(patch, 'otra') }, 'otra')).body.data
  const c = (await ask()).checks.added.find((x: { id: string }) => x.id === 'spacing.negative')
  expect(c.glyphs).toContain('n')
  await lab.store.update('otra', (p) => accept(p, c), { author: 'designer', message: 'x' })
  const again = await ask()
  expect([again.checks.added.some((x: { id: string }) => x.id === c.id), again.acceptedChecks.map((x: { id: string }) => x.id)]).toEqual([false, [c.id]])
  await lab.store.update('otra', ({ accepted: _, ...p }) => p, { author: 'designer', message: 'x' })
}, SLOW)

test('an agent that restores an old revision leaves what the designer accepted', async () => {
  const { accepted } = await lab.store.get('demo')
  expect(Object.keys(accepted ?? {}).length).toBeGreaterThan(0)
  const r = await post('/api/tools/restore', { projectId: 'demo', input: { rev: 0, rationale: 'x' } }), id = (await r.json()).data.proposalId
  expect((await post(`/api/proposals/${id}/accept`, {})).status).toBe(200)
  expect((await lab.store.get('demo')).accepted).toEqual(accepted)
})

test('an agent cannot accept a notice for the designer', async () => {
  const r = await post('/api/projects/otra/proposals', { author: 'agent:test', title: 'x', rationale: 'x', patch: { accepted: { 'alike:I/l': 1 } } })
  if (r.ok) await post(`/api/proposals/${(await r.json()).id}/accept`, {})
  expect((await lab.store.get('otra')).accepted).toBeUndefined()
})
