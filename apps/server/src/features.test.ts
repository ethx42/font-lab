import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Project } from '@lab/engine'
import { createApp } from './app'
import { createLab } from './lab'
import { vetFeatures } from './features'
import { createPreview } from './preview'
import { createWorker } from './worker'

/** OpenType features that do not compile leave a font without preview or release: they are refused before that, and told where they are already. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, json?: unknown, on = app) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any }
}
const tool = (name: string, input: object, projectId = 'fea', mode = 'propose', on = app) => call('POST', `/api/tools/${name}`, { projectId, input, mode, author: 'agent:t' }, on)
const good = 'feature ss02 {\n  sub a by b;\n} ss02;', bad = 'feature ss02 {\n  sub a by b;\n  sub noexiste by b;\n} ss02;'
const kern = (v: number) => ({ title: `kern ${v}`, patch: { kerning: { manual: { 'n o': v } } } })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-fea-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Fea', 'fea')
})
afterAll(async () => { lab.stop(); await rm(root, { recursive: true, force: true }) })

test('are refused when proposed, or applied in auto mode, saying the line, the reason and the way out', async () => {
  for (const mode of ['propose', 'auto'])
    expect(await tool('set_features', { extra: bad, rationale: 'x' }, 'fea', mode, createApp(lab, { allowAuto: true }))).toMatchObject({ status: 400, body: { error: expect.stringMatching(/do not compile, so nothing was proposed or changed\. Line 3 .*noexiste.*Fix the code/s) } })
  expect((await call('POST', '/api/projects/fea/proposals', { title: 't', patch: { features: { extra: 'feature liga {' } } })).status).toBe(400)
  expect([(await call('GET', '/api/projects/fea/proposals')).body.length, (await call('GET', '/api/projects/fea')).body.rev]).toEqual([0, 0])
  expect((await tool('set_features', { extra: good, rationale: 'x' })).status).toBe(200)
  expect((await call('GET', '/api/projects/fea/proposals')).body.length).toBe(1)
}, 60_000)

test('run_checks tells of them in a proposal that is already there, and in the font', async () => {
  const file = join(root, 'fea', 'proposals.json'), [mine] = JSON.parse(await readFile(file, 'utf8'))
  await writeFile(file, JSON.stringify([mine, { ...mine, id: 'fea~vieja', patch: { features: { extra: bad } } }]))
  expect((await tool('run_checks', { proposalId: 'fea~vieja' })).body.text).toMatch(/Checks it adds:\n- \[error\] Las funciones OpenType no compilan: .*línea 3.*noexiste/)
  expect((await tool('run_checks', { proposalId: mine.id })).body.text).not.toContain('no compilan')
  expect(await call('POST', '/api/proposals/fea~vieja/accept', {})).toMatchObject({ status: 409, body: { error: expect.stringMatching(/Las funciones OpenType no compilan.*noexiste/) } })
  const p: Project = (await call('GET', '/api/projects/fea')).body
  await call('PUT', '/api/projects/fea', { project: { ...p, features: { extra: bad } } })
  expect((await tool('run_checks', {})).body.text).toContain('Las funciones OpenType no compilan')
  // a proposal about something else is not to blame, and one that mends them is told as such
  const other = (await call('POST', '/api/projects/fea/proposals', kern(-3))).body.id
  expect((await tool('run_checks', { proposalId: other })).body.text).toMatch(/Already so without it:\n- \[error\] Las funciones/)
  expect((await tool('run_checks', { proposalId: mine.id })).body.text).toMatch(/Checks it settles:\n(- .*\n)*- \[error\] Las funciones/)
  // and an agent going back to the revision that has them is refused as well
  await call('PUT', '/api/projects/fea', { project: { ...p, rev: 1, features: { extra: '' } } })
  expect((await tool('restore', { rev: 1, rationale: 'x' })).status).toBe(400)
}, 60_000)

test('a change of the letters that breaks them is refused too, when proposed and when accepted', async () => {
  const id = 'huecos', use = (extra: string) => ({ title: 'usa', patch: { features: { extra } } }), without = (g: string) => ({ title: `quita ${g}`, patch: { glyphEdits: { [g]: { drawing: null } } } })
  const propose = (body: object) => call('POST', `/api/projects/${id}/proposals`, body), accept = (pid: string) => call('POST', `/api/proposals/${pid}/accept`, {})
  expect((await call('POST', '/api/projects', { family: 'Huecos', id, start: 'lienzo' })).status).toBe(201)
  for (const glyph of ['a', 'b', 'c']) expect((await accept((await tool('draw_glyph', { glyph, strokes: [{ d: 'M 100 0 L 100 500' }], adv: 300, rationale: 'x' }, id)).body.data.proposalId)).status).toBe(200)
  // sound when it was proposed: another one takes its letter to the features before it is accepted
  const late = await propose(without('c'))
  expect((await accept((await propose(use('feature ss01 { sub a by b; } ss01;\nfeature ss02 { sub a by c; } ss02;'))).body.id)).status).toBe(200)
  const rev = (await call('GET', `/api/projects/${id}`)).body.rev
  expect(await propose(without('b'))).toMatchObject({ status: 400, body: { error: expect.stringMatching(/leaves the OpenType features .*not compiling.*\bb\b.*set_features/s) } })
  expect(await accept(late.body.id)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/no compilan.*\bc\b/s) } })
  expect([(await call('GET', `/api/projects/${id}`)).body.rev, (await call('GET', `/api/projects/${id}/proposals`)).body.find((p: { id: string }) => p.id === late.body.id).status]).toEqual([rev, 'open'])
  // letter and code together are one change
  expect((await propose({ title: 'las dos', patch: { ...without('b').patch, ...use('feature ss02 { sub a by c; } ss02;').patch } })).status).toBe(201)
}, 90_000)

test('without the compiler, features are refused with the reason, and what does not touch them goes on', async () => {
  const worker = createWorker('missing', { cmd: [join(root, 'no-such-uv')] }), vet = vetFeatures(createPreview(worker))
  const p = await lab.store.get('fea'), using = (extra: string): Project => ({ ...p, features: { ...p.features, extra } })
  // twice: the first failure must not leave the compiler waiting for ever
  for (const tag of ['ss03', 'ss04']) await expect(vet.check(p, using(good.replaceAll('ss02', tag)))).rejects.toMatchObject({ status: 503, message: expect.stringMatching(/could not check the OpenType features, so nothing was proposed.*uv/s) })
  expect(vet.basis(using(good), { ...using(good), kerning: { ...p.kerning, strength: 0.5 } })).toBe('')
  // the classes of the kerning are there or not by how it is
  const classy = using('feature ss05 { sub @KR_o by a; } ss05;')
  expect(vet.basis(classy, { ...classy, kerning: { ...p.kerning, strength: 0.5 } })).not.toBe('')
  worker.stop()
}, 60_000)

describe('while an accept is being checked', () => {
  /** A typeface with a proposal of features that nobody has asked the compiler about. */
  const waiting = async (id: string, extra: string) => {
    await lab.store.create('Lenta', id)
    const mine = { id: `${id}~espera1`, projectId: id, author: 'agent:t', title: 'f', rationale: 'x', patch: { features: { extra } }, status: 'open', baseRev: 0, createdAt: new Date().toISOString() }
    await writeFile(join(root, id, 'proposals.json'), JSON.stringify([mine]))
    return mine.id
  }
  const edit = async (id: string, change: (p: Project) => Partial<Project>) => {
    const p: Project = (await call('GET', `/api/projects/${id}`)).body
    return call('PUT', `/api/projects/${id}`, { project: { ...p, ...change(p) }, author: 'designer', message: 'edit' })
  }

  test('the designer saves at once, and the accept goes on top of it', async () => {
    const code = good.replaceAll('ss02', 'ss08'), pid = await waiting('lenta', code), get = lab.preview.get, gate = Promise.withResolvers<void>(), asked = Promise.withResolvers<void>()
    lab.preview.get = async (...a) => { asked.resolve(); await gate.promise; return get(...a) }
    try {
      const accept = call('POST', `/api/proposals/${pid}/accept`, {})
      await asked.promise
      const saved = await Promise.race([edit('lenta', () => ({ glyphEdits: { o: { lsb: 7 } } })), Bun.sleep(3000).then(() => 'still waiting')])
      gate.resolve()
      expect(saved).toMatchObject({ status: 200 })
      expect(await accept).toMatchObject({ status: 200, body: { project: { rev: 2, glyphEdits: { o: { lsb: 7 } }, features: { extra: code } } } })
    } finally {
      gate.resolve()
      lab.preview.get = get
    }
  }, 60_000)

  test('what it depends on changes meanwhile: it is asked again, about what there is now', async () => {
    const id = 'cambia'
    expect((await call('POST', '/api/projects', { family: 'Cambia', id, start: 'lienzo' })).status).toBe(201)
    const take = (glyph: string) => tool('draw_glyph', { glyph, strokes: [{ d: 'M 100 0 L 100 500' }], adv: 300, rationale: 'x' }, id)
    for (const glyph of ['a', 'b']) await call('POST', `/api/proposals/${(await take(glyph)).body.data.proposalId}/accept`, {})
    const file = join(root, id, 'proposals.json'), all = JSON.parse(await readFile(file, 'utf8')), pid = `${id}~espera1`
    await writeFile(file, JSON.stringify([...all, { ...all[0], id: pid, status: 'open', patch: { features: { extra: good.replaceAll('ss02', 'ss09') } } }]))
    const get = lab.preview.get
    let asked = 0
    lab.preview.get = async (...a) => { if (!asked++) expect((await edit(id, (p) => ({ glyphEdits: { a: p.glyphEdits.a }, blank: { kept: p.blank!.kept.filter((n) => n !== 'b') } }))).status).toBe(200); return get(...a) }
    try {
      // sound for the letters it was asked about first, and not for the ones there are by the time it would be saved
      expect(await call('POST', `/api/proposals/${pid}/accept`, {})).toMatchObject({ status: 409, body: { error: expect.stringMatching(/no compilan.*\bb\b/s) } })
      expect([asked, (await call('GET', `/api/projects/${id}`)).body.features.extra]).toEqual([2, ''])
    } finally {
      lab.preview.get = get
    }
  }, 60_000)

  test('what cannot change the answer, or was answered when it was proposed, is not asked about', async () => {
    await lab.store.create('Rapida', 'rapida')
    const propose = async (body: object) => (await call('POST', '/api/projects/rapida/proposals', body)).body.id as string, get = lab.preview.get
    const code = await propose({ title: 'f', patch: { features: { extra: good.replaceAll('ss02', 'ss07') } } })
    let asks = 0
    lab.preview.get = async () => { asks++; throw new Error('nobody should ask') }
    try {
      expect((await call('POST', `/api/proposals/${code}/accept`, {})).status).toBe(200)
      expect((await call('POST', `/api/proposals/${await propose(kern(-5))}/accept`, {})).body.project.kerning.manual).toEqual({ 'n o': -5 })
      expect(asks).toBe(0)
    } finally {
      lab.preview.get = get
    }
  }, 60_000)
})
