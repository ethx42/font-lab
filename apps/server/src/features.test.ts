import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { featureCode, outlineOf, projectToIR, type Project } from '@lab/engine'
import { createApp } from './app'
import { createFeatures } from './features'
import { createLab } from './lab'
import { oneWeight } from './one-weight.fixture'
import { createPreview, type Preview } from './preview'
import { WorkerError, WorkerLost, createWorker } from './worker'

/** OpenType features that do not compile leave a font without preview or release: they are refused before that, and told where they are already. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, json?: unknown, on = app) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any }
}
const tool = (name: string, input: object, projectId = 'fea', mode = 'propose', on = app) => call('POST', `/api/tools/${name}`, { projectId, input, mode, author: 'agent:t' }, on)
const good = 'feature ss02 {\n  sub a by b;\n} ss02;', bad = 'feature ss02 {\n  sub a by b;\n  sub noexiste by b;\n} ss02;'
const kern = (v: number) => ({ title: `kern ${v}`, patch: { kerning: { manual: { 'n o': v } } } }), use = (extra: string) => ({ title: 'usa', patch: { features: { extra } } })
const project = async (id: string): Promise<Project> => (await call('GET', `/api/projects/${id}`)).body
/** The designer's own save, which nobody checks. */
const edit = async (id: string, change: (p: Project) => Partial<Project>) => { const p = await project(id); return call('PUT', `/api/projects/${id}`, { project: { ...p, ...change(p) }, message: 'edit' }) }
const accept = (pid: string, basedOn?: string) => call('POST', `/api/proposals/${pid}/accept`, { basedOn })
/** A proposal that nobody has checked, as those of before are. */
const unchecked = async (id: string, patch: object) => {
  const file = join(root, id, 'proposals.json'), all = JSON.parse(await readFile(file, 'utf8').catch(() => '[]')), pid = `${id}~espera${all.length}`
  await writeFile(file, JSON.stringify([...all, { id: pid, projectId: id, author: 'agent:t', title: 'f', rationale: 'x', patch, status: 'open', baseRev: 0, createdAt: new Date().toISOString() }]))
  return pid
}
/** Stands before the compiler while `run` lasts. */
const between = async <T>(get: (real: Preview['get']) => Preview['get'], run: () => Promise<T>) => {
  const real = lab.preview.get
  lab.preview.get = get(real)
  try { return await run() } finally { lab.preview.get = real }
}
/** One letter more, drawn. */
const alternate = (p: Project, name: string): Partial<Project> => ({ extra: [{ name, category: 'lower' }], glyphEdits: { [name]: { drawing: outlineOf(p, 'a') } } })
const letter = { strokes: [{ d: 'M 100 0 L 100 500' }], adv: 300, rationale: 'x' }
const canvas = async (id: string, glyphs: string[]) => {
  expect((await call('POST', '/api/projects', { family: id, id, start: 'lienzo' })).status).toBe(201)
  for (const glyph of glyphs) expect((await accept((await tool('draw_glyph', { glyph, ...letter }, id)).body.data.proposalId)).status).toBe(200)
}
const without = (g: string) => ({ title: `quita ${g}`, patch: { glyphEdits: { [g]: { drawing: null } } } })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-fea-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Fea', 'fea', oneWeight)
})
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('are refused when proposed, or applied in auto mode, saying the line, the reason and the way out', async () => {
  const auto = createApp({ ...lab, allowAuto: true })
  for (const mode of ['propose', 'auto'])
    expect(await tool('set_features', { extra: bad, rationale: 'x' }, 'fea', mode, auto)).toMatchObject({ status: 400, body: { error: expect.stringMatching(/would not compile, so this change was not proposed or applied\. Line 3 of the code: .*noexiste\. Fix the code/) } })
  for (const [extra, why] of [
    // it is told where the reading stopped, not where the ; was missing
    ['feature ss02 {\n  sub a by b\n} ss02;', /Line 3 of the code: Expected.*fault may be just before it/],
    ['\n\nfeature liga {', /Line 3 of the code: /],
    ['include(x.fea);', /include\(\) is not allowed/],
    // it gets through the reading, and breaks the font when it is written
    ['feature kern { pos a 999999; } kern;', /The compiler says: .*999999/],
  ] as const) expect([extra, await call('POST', '/api/projects/fea/proposals', use(extra))]).toEqual([extra, { status: 400, body: { error: expect.stringMatching(why) } }])
  expect([(await call('GET', '/api/projects/fea/proposals')).body.length, (await project('fea')).rev]).toEqual([0, 0])
  expect((await tool('set_features', { extra: good, rationale: 'x' })).status).toBe(200)
  expect((await tool('set_features', { extra: good, rationale: 'x' }, 'fea', 'auto', auto)).body.data).toEqual({ rev: 1 })
  expect((await call('POST', '/api/projects/fea/preview', { location: 400 })).status).toBe(200)
  expect((await call('POST', '/api/projects/fea/release', {})).status).toBe(200)
  await edit('fea', () => ({ features: { extra: '' } }))
}, 120_000)

test('one from before the check is refused when it is accepted, in the words of the designer, and stays open', async () => {
  const pid = await unchecked('fea', { features: { extra: bad } }), { rev } = await project('fea')
  expect(await accept(pid)).toEqual({ status: 409, body: { error: 'Con esta propuesta la tipografía se quedaría sin vista previa ni release. Sus funciones OpenType no compilarían: en la línea 3 de su código, nombran glifos que la tipografía no tiene: noexiste. Recházala y pide otra que lo corrija.' } })
  expect([(await project('fea')).rev, (await lab.store.proposalById(pid)).status]).toEqual([rev, 'open'])
  expect((await tool('run_checks', { proposalId: pid })).body.text).toMatch(/Checks it adds:\n- \[error\] Las funciones OpenType no compilan: en la línea 3 .*noexiste/)
  // on another version of the document it is the version that is told
  expect((await accept(pid, '0'.repeat(32))).body).toMatchObject({ error: expect.stringContaining('otra versión del documento'), mark: expect.any(String) })
  expect((await call('POST', `/api/proposals/${pid}/reject`, {})).status).toBe(200)
}, 120_000)

test('broken already, nothing else is to blame: the designer saves, restores and accepts, and run_checks tells of it', async () => {
  expect((await edit('fea', () => ({ features: { extra: bad } }))).status).toBe(200)
  const { rev } = await project('fea')
  expect((await tool('run_checks', {})).body.data[0]).toMatchObject({ id: 'features-compile', severity: 'error', detail: expect.stringContaining('noexiste') })
  expect((await tool('run_checks', {})).body.data[0].accepted).toBeUndefined()
  const other = (await call('POST', '/api/projects/fea/proposals', kern(-3))).body.id
  expect((await tool('run_checks', { proposalId: other })).body.text).toMatch(/Already so without it:\n- \[error\] Las funciones/)
  expect((await accept(other)).status).toBe(200)
  // a letter more changes what the code can name, and it was broken without it
  expect((await tool('add_glyph', { name: 'n.ss03', ...letter })).status).toBe(200)
  const mends = (await call('POST', '/api/projects/fea/proposals', use(good))).body.id
  expect((await tool('run_checks', { proposalId: mends })).body.text).toMatch(/Checks it settles:\n(- .*\n)*- \[error\] Las funciones/)
  expect((await accept(mends)).status).toBe(200)
  // an agent does not go back to it, and the designer may
  expect(await tool('restore', { rev, rationale: 'x' })).toMatchObject({ status: 400, body: { error: expect.stringContaining('choose a revision whose features compile') } })
  expect((await call('POST', '/api/projects/fea/restore', { rev })).status).toBe(200)
  expect((await edit('fea', () => ({ features: { extra: '' } }))).status).toBe(200)
}, 180_000)

test('a change of the letters that breaks them is refused too, when proposed and when accepted', async () => {
  const id = 'huecos', propose = (body: object) => call('POST', `/api/projects/${id}/proposals`, body)
  await canvas(id, ['a', 'b', 'c'])
  // sound when it was proposed: another one takes its letter to the features before it is accepted
  const late = (await propose(without('c'))).body.id
  expect((await accept((await propose(use('feature ss01 { sub a by b; } ss01;\nfeature ss02 { sub a by c; } ss02;'))).body.id)).status).toBe(200)
  const { rev } = await project(id)
  expect(await propose(without('b'))).toMatchObject({ status: 400, body: { error: expect.stringMatching(/would leave the OpenType features .*not compiling.*Line 1 .*\bb\b.*set_features/) } })
  expect(await accept(late)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/línea 2 .*no tiene: c\. /) } })
  expect([(await project(id)).rev, (await lab.store.proposalById(late)).status]).toEqual([rev, 'open'])
  // letter and code together are one change
  expect((await propose({ title: 'las dos', patch: { ...without('b').patch, ...use('feature ss02 { sub a by c; } ss02;').patch } })).status).toBe(201)
}, 180_000)

describe('a compiler that does not answer', () => {
  const quiet = async (run: () => Promise<void>) => { const said = (['warn', 'error'] as const).map((how) => spyOn(console, how).mockImplementation(() => {})); try { await run() } finally { said.forEach((s) => s.mockRestore()) } }

  test('is a failure of the lab with its code, and what does not touch the features goes on', () => quiet(async () => {
    const id = 'muda'
    await lab.store.create('Muda', id, oneWeight)
    await edit(id, () => ({ features: { extra: good } }))
    let n = 0
    for (const [e, code, again] of [[new WorkerLost('exited with code 9'), 'work-failed', true], [new WorkerError('compile_preview: KeyError: /a/path'), 'work-failed', false], [new WorkerError('preview: TypeError: x'), 'work-failed', false]] as const)
      await between(() => async () => { throw e }, async () => {
        const tag = `ss0${3 + n++}`, failed = (error: RegExp) => ({ status: 503, body: { error: expect.stringMatching(error), code, again } })
        const said = await call('POST', `/api/projects/${id}/proposals`, use(good.replaceAll('ss02', tag)))
        expect(said).toEqual(failed(/^The lab could not check whether .* was not proposed or applied\./))
        expect(said.body.error).not.toContain('/a/path')
        const pid = await unchecked(id, { features: { extra: good.replaceAll('ss02', tag) } })
        expect(await accept(pid)).toEqual(failed(/^No se pudo comprobar .* compilan\. El compilador/))
        expect((await lab.store.proposalById(pid)).status).toBe('open')
        const added = await tool('add_glyph', { name: `n.${tag}`, ...letter }, id)
        expect(added.status).toBe(200)
        expect((await accept(added.body.data.proposalId)).status).toBe(200)
        expect((await tool('run_checks', {}, id)).body.data[0]).toMatchObject({ id: 'features-compile', severity: 'warn' })
      })
  }), 120_000)

  test('says that uv is missing, and is asked again the next time', () => quiet(async () => {
    const worker = createWorker('missing', { cmd: [join(root, 'no-such-uv')] }), { vet } = createFeatures(createPreview(worker)), p = { ...(await project('muda')), features: { extra: '' } }
    for (const _ of [1, 2]) await expect(vet.check(p, { ...p, features: { extra: good } }, false)).rejects.toMatchObject({ status: 503, what: 'not-set-up', message: expect.stringMatching(/was not proposed.*Falta uv/) })
    await worker.stop()
  }), 60_000)
})

test('only what can change the answer is asked about', async () => {
  const p = { ...(await project('muda')), extra: undefined, features: { extra: good } }, { basis } = lab.features.vet
  expect(basis(p, { ...p, kerning: { ...p.kerning, strength: 0.5 }, glyphEdits: { o: { lsb: 9 } }, meta: { ...p.meta, designer: 'x' } })).toBe('')
  expect(basis({ ...p, features: { extra: '' } }, { ...p, features: { extra: ' ' }, ...alternate(p, 'a.ss01') })).toBe('')
  expect(basis(p, { ...p, ...alternate(p, 'a.ss01') })).not.toBe('')
  // the classes of the kerning are there or not by how it is
  const classy = { ...p, features: { extra: 'feature ss05 { sub @KR_o by a; } ss05;' } }
  expect(basis(classy, { ...classy, kerning: { ...p.kerning, strength: 0.5 } })).not.toBe('')
  expect(projectToIR(p).features).toBe(featureCode(p))
})

test('what was answered when it was proposed is not asked again, nor what has no features', async () => {
  const id = 'rapida'
  await lab.store.create('Rapida', id, oneWeight)
  const propose = async (body: object) => (await call('POST', `/api/projects/${id}/proposals`, body)).body.id as string
  const plain = await propose(kern(-4)), code = await propose(use(good.replaceAll('ss02', 'ss07')))
  await between(() => async () => { throw new Error('nobody should ask') }, async () => {
    for (const pid of [plain, code, await propose(kern(-5))]) expect((await accept(pid)).status).toBe(200)
  })
  expect(await project(id)).toMatchObject({ rev: 3, kerning: { manual: { 'n o': -5 } } })
}, 60_000)

describe('while an accept is being checked', () => {
  test('the designer saves at once, and the accept goes on top of it', async () => {
    const id = 'lenta', code = good.replaceAll('ss02', 'ss08'), gate = Promise.withResolvers<void>(), asked = Promise.withResolvers<void>()
    await lab.store.create('Lenta', id, oneWeight)
    const pid = await unchecked(id, { features: { extra: code } })
    await between((get) => async (...a) => { asked.resolve(); await gate.promise; return get(...a) }, async () => {
      const accepted = accept(pid)
      await asked.promise
      const saved = await Promise.race([edit(id, () => ({ glyphEdits: { o: { lsb: 7 } } })), Bun.sleep(5000).then(() => 'still waiting')])
      gate.resolve()
      expect(saved).toMatchObject({ status: 200 })
      expect(await accepted).toMatchObject({ status: 200, body: { project: { rev: 2, glyphEdits: { o: { lsb: 7 } }, features: { extra: code } } } })
    })
  }, 60_000)

  test('what it depends on changes meanwhile: it is asked again, about what there is now', async () => {
    const id = 'cambia'
    await canvas(id, ['a', 'b'])
    const pid = await unchecked(id, { features: { extra: good.replaceAll('ss02', 'ss09') } })
    let asked = 0
    await between((get) => async (...a) => {
      if (!asked++) expect((await edit(id, (p) => ({ glyphEdits: { a: p.glyphEdits.a }, blank: { kept: p.blank!.kept.filter((n) => n !== 'b') } }))).status).toBe(200)
      return get(...a)
    }, async () => expect(await accept(pid)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/no tiene: b\. /) } }))
    expect([asked, (await project(id)).features.extra]).toEqual([2, ''])
  }, 60_000)

  test('one that never stops changing is busy, and nothing is applied', async () => {
    const id = 'inquieta'
    await lab.store.create('Inquieta', id, oneWeight)
    const pid = await unchecked(id, { features: { extra: good.replaceAll('ss02', 'ss19') } })
    let n = 0
    await between((get) => async (...a) => { await edit(id, (p) => alternate(p, `a.ss${10 + n++}`)); return get(...a) }, async () =>
      expect(await accept(pid)).toEqual({ status: 503, body: { error: expect.stringContaining('no deja de cambiar'), code: 'busy', again: true } }))
    expect([n, (await project(id)).features.extra]).toEqual([6, ''])
  }, 120_000)
})
