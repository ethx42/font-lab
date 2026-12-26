import { afterAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app'
import { createLab } from './lab'

const root = await mkdtemp(join(tmpdir(), 'fontlab-auto-')), lab = createLab({ root })
afterAll(async () => { lab.stop(); await rm(root, { recursive: true, force: true }) })

test('auto mode through the tools needs the switch of the server, like the agent of the app', async () => {
  await lab.store.create('Auto', 'auto')
  const closed = createApp(lab, { allowAuto: false }), open = createApp(lab, { allowAuto: true })
  const send = async (name: string, input: object, mode: string, on = closed) => {
    const r = await on.request(`/api/tools/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'auto', input, mode, author: 'agent:mcp' }) })
    return { status: r.status, body: (await r.json()) as any }
  }
  const state = async () => [(await lab.store.get('auto')).rev, (await (await closed.request('/api/projects/auto/lettering')).json() as any).length]
  const meta = { meta: { designer: 'Agente' }, rationale: 'x' }, piece = { name: 'p', patch: { text: 'no' }, rationale: 'x' }
  for (const [name, input] of [['set_meta', meta], ['compose_lettering', piece]] as const) expect(await send(name, input, 'auto')).toMatchObject({ status: 403, body: { error: expect.stringContaining('FONTLAB_ALLOW_AUTO=1') } })
  expect(await state()).toEqual([0, 0])
  // a harness sends its mode with everything: what changes nothing, and a drawing, which is always a proposal, still answer
  expect((await send('get_project', {}, 'auto')).status).toBe(200)
  expect(await send('draw_glyph', { glyph: 'l', strokes: [{ d: 'M 100 0 L 100 700' }], rationale: 'x' }, 'auto')).toMatchObject({ status: 200, body: { data: { proposalId: expect.any(String) } } })
  expect((await send('set_meta', meta, 'propose')).status).toBe(200)
  expect(await state()).toEqual([0, 0])
  expect((await send('set_meta', meta, 'auto', open)).status).toBe(200)
  expect(await state()).toEqual([1, 0])
}, 30_000)
