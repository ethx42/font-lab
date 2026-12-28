import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject, outlineOf } from '@lab/engine'
import { createApp } from './app'
import { createLab } from './lab'
import { LETTERING_TOOL_SPECS } from './lettering/specs'
import { TOOL_SPECS, type ToolSpec } from './specs'

const roots: string[] = [], labs: ReturnType<typeof createLab>[] = []
afterAll(async () => { for (const lab of labs) await lab.stop(); for (const root of roots) await rm(root, { recursive: true, force: true }) })

/** A lab with a typeface at revision 1, a piece, and an empty canvas with n o H O drawn. */
const open = async (allowAuto?: boolean) => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-auto-')), lab = createLab({ root, allowAuto }), app = createApp(lab)
  roots.push(root), labs.push(lab)
  const send = async (method: string, path: string, json?: unknown) => {
    const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
    return { status: r.status, body: (await r.json()) as any }
  }
  const p = await lab.store.create('Lab Sans', 'demo')
  await lab.store.save({ ...p, meta: { ...p.meta, designer: 'Ana' } }, { author: 'designer', message: 'x' })
  await lab.store.create('Lienzo', 'lienzo', (id, family) => { const q = newProject(id, family); return { ...q, blank: { kept: [] }, glyphEdits: Object.fromEntries(['n', 'o', 'H', 'O'].map((n) => [n, { drawing: outlineOf(q, n) }])) } })
  expect((await send('PUT', '/api/projects/demo/lettering/rotulo', { composition: { schemaVersion: 1, name: 'rotulo', text: 'no' } })).status).toBe(200)
  const tool = (name: string, input: object, mode?: string, projectId = 'demo') => send('POST', `/api/tools/${name}`, { projectId, input, mode, author: 'agent:mcp' })
  /** Every file but the lists of proposals. */
  const documents = async () => {
    const files = [...new Bun.Glob('**/*').scanSync({ cwd: root, dot: true })].filter((f) => !f.endsWith('proposals.json')).sort()
    return Object.fromEntries(await Promise.all(files.map(async (f) => [f, Bun.hash(await Bun.file(join(root, f)).bytes()).toString(16)])))
  }
  const waiting = async (id: string) => (await send('GET', `/api/projects/${id}/proposals?status=open`)).body.length + (await send('GET', `/api/projects/${id}/lettering/proposals?status=open`)).body.length
  return { send, tool, documents, waiting }
}

const why = { rationale: 'x' }
/** One call per tool that changes the design, and the project it is made on. A new one needs its line here: without it the test names it. */
const CALLS: Record<string, [input: object, project?: string]> = {
  set_brief: [{ brief: { purpose: 'agente' }, ...why }],
  propose_params: [{ master: 'regular', params: { weight: 100 }, ...why }],
  set_skin: [{ id: 'eco', ...why }],
  draw_glyph: [{ glyph: 'l', strokes: [{ d: 'M100 0V700' }], ...why }],
  add_glyph: [{ name: 'a.ss01', ...why }],
  complete_alphabet: [{ letters: ['h', 'm'], ...why }, 'lienzo'],
  set_glyph_edit: [{ glyph: 'a', edit: { lsb: 3 }, ...why }],
  set_kerning: [{ manual: { 'H O': -12 }, ...why }],
  solve_spacing: [{ all: true }],
  set_meta: [{ meta: { designer: 'Agente' }, ...why }],
  set_features: [{ extra: '# nada', ...why }],
  restore: [{ rev: 0, ...why }],
  compose_lettering: [{ name: 'rotulo', patch: { text: 'on' }, ...why }],
  reroll_letter: [{ name: 'rotulo', index: 0, ...why }],
}
const SPECS: Record<string, ToolSpec> = { ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }
const OFF = /^Nothing was applied: auto mode is off in this lab, .*proposal.*server of the lab.*`bun run dev`/

let off: Awaited<ReturnType<typeof open>>, on: typeof off
beforeAll(async () => { off = await open(false); on = await open(true) }, 60_000)

test('with auto mode off, no tool changes a document: each leaves a proposal, and says that nothing was applied and why', async () => {
  const before = await off.documents()
  for (const name of Object.keys(SPECS).filter((n) => SPECS[n].mutating)) {
    expect(CALLS, `${name} needs a call in CALLS`).toHaveProperty(name)
    const [input, id = 'demo'] = CALLS[name], had = await off.waiting(id), r = await off.tool(name, input, 'auto', id)
    expect([name, r.status, r.body.error, r.body.data?.rev, OFF.test(r.body.text), (await off.waiting(id)) > had]).toEqual([name, 200, undefined, undefined, true, true])
    expect([name, await off.documents()]).toEqual([name, before])
  }
}, 120_000)

test('it is a proposal like any other: the designer accepts it, and only then is it applied', async () => {
  const { body } = await off.tool('set_meta', { meta: { description: 'del agente' }, ...why }, 'auto'), get = async () => (await off.send('GET', '/api/projects/demo')).body
  expect((await get()).meta.description).not.toBe('del agente')
  expect((await off.send('POST', `/api/proposals/${body.data.proposalId}/accept`, {})).status).toBe(200)
  expect((await get()).meta.description).toBe('del agente')
})

test('what leaves no proposal does not say that it did: a look, a dry run, a refusal, or a call in propose mode', async () => {
  const plain = async (name: string, input: object, mode: string, id?: string) => { const r = await off.tool(name, input, mode, id); return [r.status, JSON.stringify(r.body).includes('auto mode is off')] }
  const { body } = await off.tool('set_meta', CALLS.set_meta[0], 'propose')
  expect(body.text).toStartWith('Proposal ')
  expect(await plain('run_checks', { proposalId: body.data.proposalId }, 'auto')).toEqual([200, false])
  expect(await plain('list_proposals', {}, 'auto')).toEqual([200, false])
  expect(await plain('solve_spacing', { dryRun: true }, 'auto')).toEqual([200, false])
  expect(await plain('complete_alphabet', { letters: ['h'], dryRun: true, ...why }, 'auto', 'lienzo')).toEqual([200, false])
  expect(await plain('set_meta', { meta: { vendor: 'TOOLONG' }, ...why }, 'auto')).toEqual([400, false])
}, 60_000)

test('with auto mode on, what does not draw applies at once, as before', async () => {
  const applied: string[] = []
  for (const [name, [input, id]] of Object.entries(CALLS)) {
    const before = await on.documents(), r = await on.tool(name, input, 'auto', id), changed = !Bun.deepEquals(before, await on.documents())
    expect([name, r.status, r.body.text.includes('auto mode is off')]).toEqual([name, 200, false])
    if (changed) applied.push(name)
  }
  expect(applied).toEqual(Object.keys(CALLS).filter((n) => !SPECS[n].gated))
}, 120_000)

test('the designer saves and restores as ever with auto mode off', async () => {
  const { body: p } = await off.send('GET', '/api/projects/demo')
  const saved = await off.send('PUT', '/api/projects/demo', { project: { ...p, meta: { ...p.meta, designer: 'Eva' } } })
  expect([saved.status, saved.body.rev]).toEqual([200, p.rev + 1])
  expect((await off.send('POST', '/api/projects/demo/restore', { rev: p.rev })).body.rev).toBe(p.rev + 2)
})
