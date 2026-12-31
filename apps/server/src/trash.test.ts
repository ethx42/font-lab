import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { existsSync } from 'node:fs'
import * as fs from 'node:fs/promises'
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { newProject, type Project } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { createAgents } from './agent'
import { createApp } from './app'
import { providerFrom } from './config'
import { disk } from './disk'
import type { LabEvent } from './events'
import { createLab } from './lab'
import { LETTERING_TOOL_SPECS } from './lettering/specs'
import { TOOL_SPECS } from './specs'
import { createStore, validId } from './store'

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const events: LabEvent[] = []
const call = async (method: string, path: string, json?: unknown, on = app) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any }
}
const at = (...p: string[]) => join(root, ...p)
const piece = (id: string, name: string, font: string) => call('PUT', `/api/projects/${id}/lettering/${name}`, { composition: newComposition(name, 'nano', { source: { kind: 'font', project: font } }) })
/** A project with an id the bin holds, as a lab from before ids were held could make it. */
const squat = async (id: string, family: string) => { const p = newProject(id, family); await Bun.write(at(id, 'project.json'), JSON.stringify(p)); return p }

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-trash-'))
  lab = createLab({ root })
  app = createApp(lab)
  lab.bus.subscribe((e) => void events.push(e))
})
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('delete moves everything to the bin, and restore brings it back the same', async () => {
  const p = await lab.store.create('Una', 'una')
  await call('POST', '/api/projects/una/proposals', { title: 't', patch: { kerning: { manual: { 'n o': -5 } } } })
  await piece('una', 'rotulo', 'una')
  const files = async (...d: string[]) => (await readdir(at(...d), { recursive: true })).sort(), before = await files('una')
  const gone = await call('DELETE', '/api/projects/una')
  expect([gone.status, gone.body]).toEqual([200, { entry: expect.stringMatching(/^una--\d{8}T\d{9}Z$/), id: 'una', family: 'Una', rev: 0, deletedAt: expect.any(String) }])
  expect([existsSync(at('una')), await files('_papelera', gone.body.entry)]).toEqual([false, before])
  expect((await call('GET', '/api/projects')).body).toEqual([])
  expect((await call('GET', '/api/trash')).body).toEqual([gone.body])
  for (const [m, path, body] of [['GET', '/api/projects/una'], ['PUT', '/api/projects/una', { project: p }], ['DELETE', '/api/projects/una'], ['POST', '/api/projects/una/release', {}], ['POST', '/api/projects/una/preview', {}], ['POST', '/api/projects/una/proposals', { title: 't', patch: {} }]] as const) expect([path, m, (await call(m, path, body)).status]).toEqual([path, m, 404])
  expect((await piece('una', 'otro', 'una')).status).toBe(404)
  expect(existsSync(at('una'))).toBe(false)
  const back = await call('POST', `/api/trash/${gone.body.entry}/restore`, {})
  expect([back.status, back.body, await files('una'), (await call('GET', '/api/trash')).body]).toEqual([200, p, before, []])
  expect(events.filter((e) => /project:(deleted|restored)/.test(e.event))).toEqual([{ event: 'project:deleted', data: gone.body }, { event: 'project:restored', data: { entry: gone.body.entry, id: 'una', family: 'Una', rev: 0 } }])
  expect((await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).status).toBe(404)
})

test('the id of a deleted typeface is nobody else\'s while it waits in the bin: the same name, an explicit id, an italic', async () => {
  const born = await lab.store.create('Marea'), sign = await lab.store.create('Letrero', 'letrero')
  await piece(sign.id, 'cartel', born.id)
  const italic = await lab.store.createItalic(born.id)
  const gone = (await call('DELETE', `/api/projects/${born.id}`)).body, bent = (await call('DELETE', `/api/projects/${italic.id}`)).body
  const same = (await call('POST', '/api/projects', { family: 'Marea' })).body, asked = (await call('POST', '/api/projects', { family: 'Otra', id: 'marea' })).body, again = await lab.store.createItalic(same.id)
  expect([same.id, asked.id, again.id]).toEqual(['marea-2', 'marea-3', 'marea-2-italica'])
  expect((await lab.store.create('Marea', 'marea-italica')).id).toBe('marea-italica-2')
  // the piece still waits for the first one, and the question before erasing says so
  expect((await call('GET', `/api/trash/${gone.entry}/uses`)).body.usedBy.map((u: { name: string }) => u.name)).toEqual(['cartel'])
  expect((await call('GET', '/api/projects/marea-2/uses')).body.usedBy).toEqual([])
  for (const [entry, id] of [[gone.entry, 'marea'], [bent.entry, 'marea-italica']]) expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe(id)
  expect((await call('GET', '/api/projects/marea/uses')).body.usedBy.map((u: { name: string }) => u.name)).toEqual(['cartel'])
})

test('two entries of one id, from before ids were held: the first restored takes it, the other a free one no entry holds', async () => {
  const { entry } = (await call('DELETE', `/api/projects/${(await lab.store.create('Gemela', 'gemela')).id}`)).body as { entry: string }, older = entry.replace('--2', '--1')
  await cp(at('_papelera', entry), at('_papelera', older), { recursive: true })
  const third = (await call('DELETE', `/api/projects/${(await lab.store.create('Tercera', 'gemela-2')).id}`)).body
  const ids = [] as string[]
  for (const e of [older, entry, third.entry]) ids.push((await call('POST', `/api/trash/${e}/restore`, {})).body.id)
  expect(ids).toEqual(['gemela', 'gemela-3', 'gemela-2'])
})

test('an entry nothing can be read from still holds its id, and a folder on its way out does not', async () => {
  for (const [id, damage] of [['cubierta', ''], ['portada', '{ "id": "por']]) {
    const { entry } = (await call('DELETE', `/api/projects/${(await lab.store.create(id, id)).id}`)).body
    await Bun.write(at('_papelera', entry, 'project.json'), damage)
    expect((await call('POST', '/api/projects', { family: id })).body.id).toBe(`${id}-2`)
  }
  await mkdir(at('_papelera', 'vuelo--20260101T000000000Z.borrando'))
  await mkdir(at('_papelera', 'ancla--20260101T000000000Z'))
  expect([(await lab.store.create('Vuelo')).id, (await lab.store.create('Ancla')).id]).toEqual(['vuelo', 'ancla-2'])
})

test('the ids the bin holds are read from the names of its folders: a new typeface opens no file in it', async () => {
  for (let i = 0; i < 50; i++) await mkdir(at('_papelera', `monton--2026010${1 + (i % 9)}T0000000${String(i).padStart(2, '0')}Z`), { recursive: true })
  // every document is read through one or the other
  const { json, read } = disk, opened: string[] = []
  Object.assign(disk, { json: (path: string) => (opened.push(path), json(path)), read: (path: string) => (opened.push(path), read(path)) })
  try {
    expect((await lab.store.create('Monton')).id).toBe('monton-2')
    expect(opened.filter((path) => path.includes('_papelera'))).toEqual([])
    // and this is where a read would be seen
    await lab.store.trashed()
    expect(opened.some((path) => path.includes('_papelera'))).toBe(true)
  } finally {
    Object.assign(disk, { json, read })
  }
})

test('with its id taken it comes back under a free one, and everything inside knows', async () => {
  await mkdir(at('una', 'build'), { recursive: true })
  // the second is what a change of release cut short leaves
  for (const build of ['build', 'build.prev']) await Bun.write(at('una', build, 'release.json'), JSON.stringify({ paths: [at('una', 'build', 'x.ttf')] }))
  const { entry } = (await call('DELETE', '/api/projects/una')).body, other = await squat('una', 'Otra')
  const back: Project = (await call('POST', `/api/trash/${entry}/restore`, {})).body
  expect([back.id, back.meta.family, (await call('GET', '/api/projects/una')).body]).toEqual(['una-2', 'Una', other])
  expect((await call('GET', '/api/projects/una-2/lettering/rotulo')).body.source.project).toBe('una-2')
  expect((await call('GET', '/api/projects/una-2/history/0')).body.project.id).toBe('una-2')
  // a release that points into the other project's folder is not taken for its own
  for (const build of ['build', 'build.prev']) expect(await readdir(at('una-2', build))).toEqual(['release.una.json'])
  const [open] = (await call('GET', '/api/projects/una-2/proposals')).body
  expect([open.projectId, open.id.startsWith('una-2~')]).toEqual(['una-2', true])
  expect((await call('POST', `/api/proposals/${open.id}/accept`, {})).body.project).toMatchObject({ id: 'una-2', rev: 1 })
  expect((await call('GET', '/api/projects/una')).body.rev).toBe(0)
})

test('a restore writes back nothing it could not read: it stops, and what is in the trash stays whole', async () => {
  await lab.store.create('Dura', 'dura')
  await piece('dura', 'a', 'dura')
  const { entry } = (await call('DELETE', '/api/projects/dura')).body, inside = (f: string) => at('_papelera', entry, f), error = spyOn(console, 'error').mockImplementation(() => {})
  await squat('dura', 'Otra dura')
  const json = disk.json, before = await Bun.file(inside('project.json')).json()
  try {
    // it is read to say what the entry is and which id it holds, and then to change it
    for (const [f, nth] of [['project.json', 3], ['lettering/a.json', 1], ['history/0.json', 1]] as const) {
      let reads = 0
      disk.json = async (path) => { if (path === inside(f) && ++reads === nth) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return json(path) }
      expect([f, (await call('POST', `/api/trash/${entry}/restore`, {})).status, existsSync(inside(f))]).toEqual([f, 500, true])
      expect((await Bun.file(inside('project.json')).json()).meta).toEqual(before.meta)
    }
  } finally {
    disk.json = json
    error.mockRestore()
  }
  // a damaged one stays as it is, and stops nobody
  await Bun.write(inside('history/0.json'), '{')
  const { body } = await call('POST', `/api/trash/${entry}/restore`, {})
  expect([body.id, await Bun.file(at(body.id, 'history/0.json')).text()]).toEqual(['dura-2', '{'])
  expect((await call('GET', '/api/projects/dura-2/lettering/a')).body.source.project).toBe('dura-2')
})

test('a restore cut short after the relabel is finished by the next one, under whatever id is free', async () => {
  await lab.store.create('Corta', 'corta')
  await piece('corta', 'a', 'corta')
  const { entry } = (await call('DELETE', '/api/projects/corta')).body, inside = (f: string) => at('_papelera', entry, f)
  for (const f of ['project.json', 'lettering/a.json']) await Bun.write(inside(f), (await Bun.file(inside(f)).text()).replaceAll('"corta"', '"corta-2"'))
  expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe('corta')
  expect((await call('GET', '/api/projects/corta/lettering/a')).body.source.project).toBe('corta')
})

describe('nothing brings the folder back', () => {
  test('saves and pieces in flight end before the move, and later ones find nothing', async () => {
    const p = await lab.store.create('Prisa', 'prisa')
    const save = call('PUT', '/api/projects/prisa', { project: p }), art = piece('prisa', 'a', 'prisa'), note = call('POST', '/api/projects/prisa/proposals', { title: 't', patch: {} })
    const gone = call('DELETE', '/api/projects/prisa'), late = [call('PUT', '/api/projects/prisa', { project: p }), piece('prisa', 'b', 'prisa')]
    expect((await gone).status).toBe(200)
    for (const r of await Promise.all([save, art, note, ...late])) expect([200, 201, 404, 409]).toContain(r.status)
    await Bun.sleep(50)
    expect(existsSync(at('prisa'))).toBe(false)
    const kept = await readdir(at('_papelera', (await gone).body.entry))
    expect(kept).toContain('project.json')
  })
  test('a write already under way is waited for; a build refuses the delete until it ends', async () => {
    await lab.store.create('Obra', 'obra')
    const short = Promise.withResolvers<void>(), log: string[] = []
    const work = lab.store.using('obra', async () => { await short.promise; log.push('saved') }), gone = call('DELETE', '/api/projects/obra').then((r) => (log.push('gone'), r))
    await Bun.sleep(30)
    expect(log).toEqual([])
    short.resolve()
    await work
    expect([(await gone).status, log]).toEqual([200, ['saved', 'gone']])

    await lab.store.create('Taller', 'taller')
    const long = Promise.withResolvers<void>(), build = lab.store.using('taller', () => long.promise, true)
    const no = await call('DELETE', '/api/projects/taller')
    expect([no.status, no.body.error, existsSync(at('taller'))]).toEqual([409, expect.stringContaining('en marcha'), true])
    long.resolve()
    await build
    expect((await call('DELETE', '/api/projects/taller')).status).toBe(200)
  })
  test('a real release refuses the delete and leaves its files where they were', async () => {
    await lab.store.create('Fragua', 'fragua')
    const release = call('POST', '/api/projects/fragua/release', {})
    while (!(await readdir(at('fragua'))).some((f) => f.startsWith('build'))) await Bun.sleep(5)
    expect((await call('DELETE', '/api/projects/fragua')).status).toBe(409)
    expect((await release).status).toBe(200)
    expect((await call('DELETE', '/api/projects/fragua')).status).toBe(200)
    expect(existsSync(at('fragua'))).toBe(false)
  }, 60_000)
})

test('the agents at work on it stop; those of other projects go on', async () => {
  await lab.store.create('Con agente', 'con-agente')
  await lab.store.create('Vecina', 'vecina')
  const mute = Bun.serve({ port: 0, fetch: () => new Promise<Response>(() => {}) })
  const agents = createAgents(lab, { provider: async () => ({ ...providerFrom({ DEEPSEEK_API_KEY: 'sk-test' }), baseUrl: `http://localhost:${mute.port}` }) })
  const own = createApp({ ...lab, agents })
  for (const projectId of ['con-agente', 'vecina']) await agents.start({ projectId, goal: 'x' })
  expect((await call('DELETE', '/api/projects/con-agente', undefined, own)).status).toBe(200)
  const statusOf = (id: string) => agents.list().find((r) => r.projectId === id)!.status
  for (let i = 0; i < 100 && statusOf('con-agente') === 'running'; i++) await Bun.sleep(10)
  expect([statusOf('con-agente') === 'running', statusOf('vecina')]).toEqual([false, 'running'])
  for (const r of agents.list()) if (r.status === 'running') agents.stop(r.id)
  mute.stop(true)
})

test('erasing takes one entry off the disk for good, and what an earlier try left behind; the others stay', async () => {
  const drop = async (family: string) => { const { id } = await lab.store.create(family, 'borrar'); return (await call('DELETE', `/api/projects/${id}`)).body.entry as string }
  const a = await drop('Borrar una'), b = await drop('Borrar otra'), left = `${a.replace('--2', '--1')}.borrando`
  await mkdir(at('_papelera', left))
  await mkdir(at('_papelera', 'apuntes.borrando'))
  const names = async () => (await call('GET', '/api/trash')).body.map((e: { entry: string }) => e.entry)
  expect((await call('DELETE', `/api/trash/${a}`, {})).body.entry).toBe(a)
  await lab.store.settled(5000)
  expect([existsSync(at('_papelera', a)), existsSync(at('_papelera', `${a}.borrando`)), existsSync(at('_papelera', left)), existsSync(at('_papelera', 'apuntes.borrando'))]).toEqual([false, false, false, true])
  expect([(await names()).includes(a), (await names()).includes(b)]).toEqual([false, true])
  expect([(await call('DELETE', `/api/trash/${a}`, {})).status, (await call('POST', `/api/trash/${a}/restore`, {})).status]).toEqual([404, 404])
  // asked at once, it either comes back or goes
  const [gone, back] = await Promise.all([call('DELETE', `/api/trash/${b}`, {}), call('POST', `/api/trash/${b}/restore`, {})])
  expect([gone.status, back.status].sort()).toEqual([200, 404])
})

test('only names the bin wrote are accepted', async () => {
  for (const path of ['/api/trash/..%2Funa/restore', '/api/trash/..%2F..%2Fetc--20260101T000000000Z/restore', '/api/trash/%2e%2e--20260101T000000000Z/restore', '/api/trash/una/restore', '/api/trash/una--20260101T000000000Z/restore', '/api/trash/..%5Cuna--20260101T000000000Z/restore']) expect([path, (await call('POST', path, {})).status, (await call('DELETE', path.replace('/restore', ''), {})).status]).toEqual([path, 404, 404])
  for (const id of ['..%2Funa', '%2e%2e', '_papelera', '_encargos', '..%5Cuna']) expect([id, (await call('DELETE', `/api/projects/${id}`)).status]).toEqual([id, 404])
  expect(existsSync(at('una', 'project.json'))).toBe(true)
})

test('uses lists the pieces of other projects set in its letters', async () => {
  await lab.store.create('Letras', 'letras')
  await lab.store.create('Cartel', 'cartel')
  await piece('cartel', 'titulo', 'letras')
  await piece('cartel', 'suyo', 'cartel')
  await piece('letras', 'propio', 'letras')
  expect((await call('GET', '/api/projects/letras/uses')).body).toEqual({ usedBy: [{ project: 'cartel', family: 'Cartel', name: 'titulo', text: 'nano' }] })
  expect((await call('GET', '/api/projects/cartel/uses')).body).toEqual({ usedBy: [] })
  expect((await call('GET', '/api/projects/nadie/uses')).status).toBe(404)
  // in the bin it still knows them, unless a project took the id before the bin held it
  const { entry } = (await call('DELETE', '/api/projects/letras')).body, uses = async () => (await call('GET', `/api/trash/${entry}/uses`)).body.usedBy.map((u: { name: string }) => u.name)
  expect(await uses()).toEqual(['titulo'])
  await squat('letras', 'Otras letras')
  expect(await uses()).toEqual([])
  expect((await call('GET', '/api/trash/letras/uses')).status).toBe(404)
})

test('the read-only demo neither deletes, restores nor shows the bin; no tool reaches it', async () => {
  const demo = createApp(lab, { readOnly: true })
  expect([(await call('DELETE', '/api/projects/una', undefined, demo)).status, (await call('GET', '/api/trash', undefined, demo)).status, (await call('POST', '/api/trash/x/restore', {}, demo)).status, (await call('DELETE', '/api/trash/x', {}, demo)).status, (await call('GET', '/api/trash/x/uses', undefined, demo)).status]).toEqual([403, 403, 403, 403, 403])
  expect(Object.keys({ ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }).filter((n) => /delete|trash|remove|papelera/.test(n))).toEqual([])
})

test('a family with accents gets a clean folder name', async () => {
  expect((await lab.store.create('Lienzo vacío Ñandú')).id).toBe('lienzo-vacio-nandu')
})

const UNREADABLE = 'The trash (_papelera, in the projects folder) cannot be read, so no id can be given out without risking one that it holds. Check that the server may read that folder, then try again.'
/** A lab on a folder of its own, where listing a folder can be made to answer otherwise. */
const alone = async (run: (store: ReturnType<typeof createStore>, root: string, listing: (of: (path: string) => string[] | Error | undefined) => void) => Promise<void>) => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-ids-')), real = fs.readdir as (...a: unknown[]) => Promise<string[]>
  let spy: { mockRestore: () => void } | undefined
  const listing = (of: (path: string) => string[] | Error | undefined) =>
    void (spy = spyOn(fs, 'readdir').mockImplementation((async (path: string, ...rest: unknown[]) => {
      const said = of(path)
      if (said instanceof Error) throw said
      return said ?? real(path, ...rest)
    }) as never))
  try {
    await run(createStore(root), root, listing)
  } finally {
    spy?.mockRestore()
    await rm(root, { recursive: true, force: true })
  }
}
const denied = () => Object.assign(new Error('EACCES: permission denied, scandir'), { code: 'EACCES' })

test('a trash that cannot be read gives out no id: not to a new typeface, an italic, one from a piece or one that comes back', () => alone(async (store, root, listing) => {
  await store.create('Recta', 'recta')
  await store.create('Fuera', 'fuera')
  const { entry } = await store.remove('fuera')
  // its id has another owner now, so where it may come back depends on what the trash holds
  await Bun.write(join(root, 'fuera', 'project.json'), JSON.stringify(newProject('fuera', 'Otra')))
  const before = (await readdir(root)).sort()
  const errors = spyOn(console, 'error').mockImplementation(() => {})
  try {
    listing((path) => (path === join(root, '_papelera') ? denied() : undefined))
    for (const make of [() => store.create('Nueva'), () => store.createItalic('recta'), () => store.recover(entry)]) expect(await make().then((p) => p.id, (e) => [e.status, e.message])).toEqual([503, UNREADABLE])
    expect((await readdir(root)).sort()).toEqual(before)
    expect(existsSync(join(root, '_papelera', entry))).toBe(true)
  } finally {
    errors.mockRestore()
  }
}))

test('a typeface comes back under its own free id though the trash cannot be read', () => alone(async (store, root, listing) => {
  await store.create('Vuelve', 'vuelve')
  const { entry } = await store.remove('vuelve')
  listing((path) => (path === join(root, '_papelera') ? denied() : undefined))
  expect(await store.recover(entry).then((p) => p.id, (e) => [e.status, e.message])).toBe('vuelve')
  expect((await store.get('vuelve')).meta.family).toBe('Vuelve')
}))

const UNLISTED = 'The projects folder cannot be read, so no typeface can be listed or created without risking one that is in it. Check that the server may read that folder, then try again.'
const busy = () => Object.assign(new Error('EMFILE: too many open files, scandir'), { code: 'EMFILE' })
/** `demo` with work in it, and its file as it stands. */
const worked = async (store: ReturnType<typeof createStore>, root: string) => {
  await store.create('Demo')
  const made = await store.get('demo')
  await store.save({ ...made, kerning: { ...made.kerning, manual: { 'n o': -5 } } }, { author: 'designer', message: 'work' })
  return { file: join(root, 'demo', 'project.json'), was: await Bun.file(join(root, 'demo', 'project.json')).text() }
}

test('a projects folder that could not be read, once, is not an empty one: nothing is listed, and nothing is written over', () => alone(async (store, root, listing) => {
  const { file, was } = await worked(store, root), errors = spyOn(console, 'error').mockImplementation(() => {})
  let failing = false
  listing((path) => (path === root && failing ? ((failing = false), busy()) : undefined))
  try {
    for (const ask of [() => store.create('Demo'), () => store.list()]) {
      failing = true
      expect(await ask().then((done) => done, (e) => [e.status, e.message])).toEqual([503, UNLISTED])
    }
    expect(await Bun.file(file).text()).toBe(was)
    expect(await readdir(root)).toEqual(['demo'])
  } finally {
    errors.mockRestore()
  }
}))

test('a lab whose projects folder is not there yet makes its first typeface', async () => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-ids-')), store = createStore(join(root, 'projects'))
  try {
    expect([await store.list(), (await store.create('Primera')).id]).toEqual([[], 'primera'])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('a lab with no trash yet gives ids as ever', () => alone(async (store) => {
  expect((await store.create('Primera')).id).toBe('primera')
}))

test('a server that cannot read the trash starts, says so, and makes no first typeface', async () => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-ids-'))
  // a file where the folder should be: listing it fails, whoever runs this and wherever
  await Bun.write(join(root, '_papelera'), '')
  const server = Bun.spawn([process.execPath, '--no-env-file', resolve(import.meta.dir, 'index.ts')], { env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', PORT: '0', FONTLAB_PROJECTS_DIR: root }, stdout: 'pipe', stderr: 'pipe' })
  try {
    const started = await server.stdout.getReader().read()
    expect(new TextDecoder().decode(started.value)).toContain('Font Lab server on')
    server.kill()
    expect(await new Response(server.stderr).text()).toContain(UNREADABLE)
    expect(await readdir(root)).toEqual(['_papelera'])
  } finally {
    server.kill()
    await server.exited
    await rm(root, { recursive: true, force: true })
  }
}, 30_000)

test('a server that cannot read the projects folder starts, says so, and writes nothing over the typeface that is there', async () => {
  const at = await mkdtemp(join(tmpdir(), 'fontlab-ids-')), root = join(at, 'projects'), unreadable = join(at, 'unreadable.ts')
  const { file, was } = await worked(createStore(root), root)
  // the server is a process of its own: the listing of that one folder is made to fail in it
  await Bun.write(unreadable, `import { mock } from 'bun:test'
import * as fs from 'node:fs/promises'
const real = fs.readdir as (...a: unknown[]) => Promise<string[]>, all = { ...fs }
mock.module('node:fs/promises', () => ({ ...all, readdir: (path: string, ...rest: unknown[]) => path === ${JSON.stringify(root)} ? Promise.reject(Object.assign(new Error('EMFILE: too many open files'), { code: 'EMFILE' })) : real(path, ...rest) }))
`)
  const server = Bun.spawn([process.execPath, '--no-env-file', '--preload', unreadable, resolve(import.meta.dir, 'index.ts')], { env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', PORT: '0', FONTLAB_PROJECTS_DIR: root }, stdout: 'pipe', stderr: 'pipe' })
  try {
    const started = await server.stdout.getReader().read()
    expect(new TextDecoder().decode(started.value)).toContain('Font Lab server on')
    server.kill()
    expect(await new Response(server.stderr).text()).toContain(`no first typeface: ${UNLISTED}`)
    expect(await Bun.file(file).text()).toBe(was)
    expect(await readdir(root)).toEqual(['demo'])
  } finally {
    server.kill()
    await server.exited
    await rm(at, { recursive: true, force: true })
  }
}, 30_000)

/** `base` and its variants up to `-last`, cut as the store cuts them. */
const takenTo = (base: string, last: number) => [base, ...Array.from({ length: last - 1 }, (_, i) => `${base.slice(0, 60)}-${i + 2}`)]
/** Those ids, half of them projects and half waiting in the trash, as the folders would name them: none is made. */
const held = (root: string, ids: string[]) => (path: string) =>
  path === root ? ids.filter((_, i) => i % 2 === 0) : path === join(root, '_papelera') ? ids.filter((_, i) => i % 2).map((id) => `${id}--20260101T000000000Z`) : undefined

test('however many variants of an id are held, the next free one is found', () => alone(async (store, root, listing) => {
  listing(held(root, takenTo('demo', 998)))
  expect((await store.create('Demo')).id).toBe('demo-999')
  listing(held(root, takenTo('otra', 1000)))
  expect((await store.create('Otra')).id).toBe('otra-1001')
}))

test('a long id is cut further only when its number needs the room, and stays one the lab can open', () => alone(async (store, root, listing) => {
  const long = 'a'.repeat(61), other = 'b'.repeat(61)
  listing(held(root, takenTo(long, 998)))
  expect((await store.create('Larga', long)).id).toBe(`${'a'.repeat(60)}-999`)
  listing(held(root, takenTo(other, 999)))
  const made = await store.create('Larguisima', other)
  expect([made.id, validId(made.id)]).toEqual([`${'b'.repeat(59)}-1000`, true])
  expect((await store.get(made.id)).id).toBe(made.id)
}))

test('a typeface whose id the lab could not open is refused before anything is written', () => alone(async (store, root) => {
  const id = 'c'.repeat(65)
  expect(await store.create('Imposible', 'posible', () => newProject(id, 'Imposible')).then((p) => p.id, (e) => [e.status, e.message])).toEqual([400, `invalid project id "${id}"`])
  expect(await readdir(root)).toEqual([])
}))

test('leftovers that another program holds make nobody wait: neither whoever erases another one nor whoever creates', async () => {
  const p = await lab.store.create('Pronto', 'pronto'), { entry } = await lab.store.remove(p.id), real = disk.rm, was = Object.getOwnPropertyDescriptor(process, 'platform')!
  const stuck = Array.from({ length: 4 }, (_, i) => `atascada--2026010${i + 1}T000000000Z.borrando`), tries: string[] = [], gate = Promise.withResolvers<void>()
  for (const f of stuck) await Bun.write(at('_papelera', f, 'a.ttf'), 'x')
  disk.rm = (async (path: string, how: object) => { const one = stuck.find((f) => String(path).endsWith(f)); if (!one) return real(path, how); tries.push(one); await gate.promise; throw Object.assign(new Error('held'), { code: 'EBUSY' }) }) as typeof disk.rm
  Object.defineProperty(process, 'platform', { ...was, value: 'win32' })
  try {
    // the first leftover does not answer until both are done: whoever waited for it would never end
    await lab.store.erase(entry)
    await lab.store.create('Otra pronto', 'otra-pronto')
    expect(tries).toHaveLength(1)
    gate.resolve()
    expect(await lab.store.settled(10_000)).toEqual([])
    // each asked before and after going one by one, and not again
    expect(tries.sort()).toEqual(stuck.flatMap((f) => [f, f]))
  } finally { gate.resolve(); disk.rm = real; Object.defineProperty(process, 'platform', was) }
  for (const f of stuck) await rm(at('_papelera', f), { recursive: true, force: true })
}, 30_000)

test('whoever creates does not wait for one that is being erased and that another program holds', async () => {
  const p = await lab.store.create('Agarrada', 'agarrada'), { entry } = await lab.store.remove(p.id), real = disk.rm, was = Object.getOwnPropertyDescriptor(process, 'platform')!, { promise: here, resolve } = Promise.withResolvers<void>()
  const gate = Promise.withResolvers<void>()
  let held = true
  disk.rm = (async (path: string, how: object) => { if (held && String(path).endsWith(`${entry}.borrando`)) { resolve(); await gate.promise; held = false; throw Object.assign(new Error('held'), { code: 'EBUSY' }) } return real(path, how) }) as typeof disk.rm
  Object.defineProperty(process, 'platform', { ...was, value: 'win32' })
  try {
    let over = false
    const erased = lab.store.erase(entry).then(() => (over = true))
    await here
    await lab.store.create('Mientras', 'mientras')
    expect(over).toBe(false)
    gate.resolve()
    await erased
    expect(existsSync(at('_papelera', `${entry}.borrando`))).toBe(false)
  } finally { gate.resolve(); disk.rm = real; Object.defineProperty(process, 'platform', was) }
}, 30_000)

test('one put back by hand while it goes is erased too, without waiting for what is held, and each is told what stays', async () => {
  const p = await lab.store.create('Devuelta', 'devuelta'), { entry } = await lab.store.remove(p.id), real = disk.rm, was = Object.getOwnPropertyDescriptor(process, 'platform')!, { promise: here, resolve } = Promise.withResolvers<void>()
  // the other erase may take the folder away while this one makes it again: that is this stand-in's own race, and the last to try leaves it there
  const taken = (e: { code?: string }) => { if (e.code !== 'EEXIST') throw e }
  const going = async () => (await readdir(at('_papelera'))).filter((f) => f.startsWith(entry))
  await cp(at('_papelera', entry), at('copia-devuelta'), { recursive: true })
  const gate = Promise.withResolvers<void>()
  const again = Promise.withResolvers<void>()
  let held = true, over = 0
  disk.rm = (async (path: string, how: object) => { if (held && String(path).endsWith(`${entry}.borrando`)) { resolve(); await gate.promise; await mkdir(path, { recursive: true }).catch(taken); throw Object.assign(new Error('held'), { code: 'EBUSY' }) } if (String(path).endsWith(`${entry}.2.borrando`)) again.resolve(); return real(path, how) }) as typeof disk.rm
  Object.defineProperty(process, 'platform', { ...was, value: 'win32' })
  const told = { status: 500, message: expect.stringContaining('parte de sus archivos sigue en el disco') }
  try {
    const end = (e: unknown) => (over++, e), first = lab.store.erase(entry).then(end, end)
    await here
    await rename(at('copia-devuelta'), at('_papelera', entry))
    const second = lab.store.erase(entry).then(end, end)
    await lab.store.create('Entre tanto', 'entre-tanto')
    expect(over).toBe(0)
    await again.promise
    expect((await lab.store.trashed()).some((e) => e.entry === entry)).toBe(false)
    gate.resolve()
    expect(await first).toMatchObject(told)
    expect(await second).toMatchObject(told)
    expect(await going()).toEqual([`${entry}.borrando`])
    held = false
    expect(await lab.store.erase(entry)).toMatchObject({ entry })
    expect(await going()).toEqual([])
  } finally { gate.resolve(); disk.rm = real; Object.defineProperty(process, 'platform', was) }
}, 30_000)

describe('a folder that another program holds for a moment', () => {
  const refusal = () => Object.assign(new Error('held'), { code: 'EBUSY' })
  /** `run` with every move from `from` answered by `how`, which gets the number of the try. */
  const moving = async (from: string, how: (n: number) => Promise<void>, run: () => Promise<void>) => {
    const real = disk.move
    let n = 0
    disk.move = async (a, b) => { if (String(a) === from) await how(++n); return real(a, b) }
    try { await run() } finally { disk.move = real }
    return n
  }
  const jobs = {
    'sent to the trash': async (id: string) => { await lab.store.create('Sujeta', id); return { from: at(id), run: () => lab.store.remove(id), there: () => existsSync(at(id)) } },
    'erased': async (id: string) => { await lab.store.create('Sujeta', id); const { entry } = await lab.store.remove(id); return { from: at('_papelera', entry), run: () => lab.store.erase(entry), there: () => existsSync(at('_papelera', entry)) } },
    'restored': async (id: string) => { await lab.store.create('Sujeta', id); const { entry } = await lab.store.remove(id); return { from: at('_papelera', entry), run: () => lab.store.recover(entry), there: () => existsSync(at('_papelera', entry)) } },
  }
  const job = (id: string, how: keyof typeof jobs) => jobs[how](id)
  for (const [name, job] of Object.entries(jobs)) {
    test(`keeps only who asked waiting while it is ${name}`, async () => {
      const n = name.length, { from, run, there } = await job(`sujeta-${n}`), first = Promise.withResolvers<void>(), made = Promise.withResolvers<void>()
      // the second try does not go on until another typeface is made: with the lock kept through the wait it never would be
      await moving(from, async (i) => { if (i === 1) { first.resolve(); throw refusal() } await made.promise }, async () => {
        const asked = run()
        try {
          await first.promise
          await lab.store.create('Libre', `libre-${n}`)
          expect(there()).toBe(true)
        } finally { made.resolve() }
        await asked
        expect(there()).toBe(false)
      })
    }, 20_000)

    test(`is told after six tries, and stays as it was, when it is ${name}`, async () => {
      const { from, run, there } = await job(`firme-${name.length}`), tries = await moving(from, async () => { throw refusal() }, async () => {
        expect(await run().then(() => 'done', (e) => [e.status, e.message])).toEqual([409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.'])
      })
      expect([tries, there()]).toEqual([6, true])
      await run()
      expect(there()).toBe(false)
    }, 20_000)
  }

  test('what is written while it waits to be deleted goes with it', async () => {
    await lab.store.create('Escrita', 'escrita')
    const first = Promise.withResolvers<void>()
    let saved = false
    await moving(at('escrita'), async () => { first.resolve(); if (!saved) throw refusal() }, async () => {
      const gone = lab.store.remove('escrita')
      await first.promise
      // nothing is written in the middle of a try, and between two of them it is
      while (!saved) {
        const { status } = await piece('escrita', 'tarde', 'escrita')
        expect([200, 404]).toContain(status)
        saved = status === 200
      }
      expect(existsSync(at('_papelera', (await gone).entry, 'lettering', 'tarde.json'))).toBe(true)
    })
  }, 20_000)

  test('a restore that waits is not overtaken by an erase that came later', async () => {
    const { from, run } = await job('espera', 'restored'), entry = basename(from), first = Promise.withResolvers<void>()
    let asked = false
    await moving(from, async () => { first.resolve(); if (!asked) throw refusal() }, async () => {
      const back = run()
      await first.promise
      const gone = lab.store.erase(entry).then(() => 'erased', (e) => e.status)
      await lab.store.create('Entre medias', 'entre-medias')
      asked = true
      await back
      expect([await gone, existsSync(at('espera', 'project.json'))]).toEqual([404, true])
    })
  }, 20_000)

  test('a delete that waits deletes once, and not what has the id later', async () => {
    const { from, run } = await job('doble', 'sent to the trash'), first = Promise.withResolvers<void>()
    let asked = false
    await moving(from, async () => { first.resolve(); if (!asked) throw refusal() }, async () => {
      const one = lab.store.remove('doble')
      await first.promise
      const two = run().then(() => 'deleted', (e) => e.status)
      await lab.store.create('Otra mas', 'otra-mas')
      asked = true
      const back = lab.store.recover(((await one) as { entry: string }).entry)
      expect([await two, (await back).id]).toEqual([404, 'doble'])
      await lab.store.settled(5000)
      expect(existsSync(at('doble', 'project.json'))).toBe(true)
    })
  }, 20_000)

  test('a delete is told after six tries also when somebody is always writing in it', async () => {
    await lab.store.create('Ocupada', 'ocupada')
    const writes: Promise<unknown>[] = []
    const tries = await moving(at('ocupada'), async (i) => {
      // begun in the wait after this try, and still going at the next one; not for ever, should the tries not end
      if (i < 12) setTimeout(() => writes.push(lab.store.using('ocupada', () => Bun.sleep(100 * 2 ** ((i - 1) % 6))).catch(() => {})), 20)
      throw refusal()
    }, async () => {
      expect(await lab.store.remove('ocupada').then(() => 'done', (e) => e.status)).toBe(409)
    })
    expect(tries).toBe(6)
    await Promise.all(writes)
  }, 20_000)

  test('one that comes back under another id is written once, and again only if the id is taken meanwhile', async () => {
    for (const [base, taken] of [['repetida', false], ['repetida-y', true]] as const) {
      await lab.store.create('Repetida', base)
      const { entry } = await lab.store.remove(base), other = `${base}-2`, from = at('_papelera', entry), open = disk.open, first = Promise.withResolvers<void>(), go = Promise.withResolvers<void>()
      await squat(base, 'Otra')
      let wrote = 0
      disk.open = (async (path: string, ...how: [string]) => { if (String(path).startsWith(join(from, 'project.json')) && how[0] === 'wx') wrote++; return open(path, ...how) }) as typeof disk.open
      try {
        await moving(from, async (i) => { if (i === 1) { first.resolve(); throw refusal() } if (i === 2) { await go.promise; throw refusal() } }, async () => {
          const back = lab.store.recover(entry)
          await first.promise
          if (taken) await squat(other, 'Se adelantó')
          go.resolve()
          const { id } = await back
          expect([id, (await lab.store.get(id)).meta.family, wrote]).toEqual([taken ? `${base}-3` : other, 'Repetida', taken ? 2 : 1])
        })
      } finally { go.resolve(); disk.open = open }
    }
  }, 20_000)
})

test('one that this lab does not understand is not restored: it says what the list says, and stays as it was', async () => {
  await lab.store.create('Futura', 'futura')
  const path = join(root, 'futura', 'project.json'), was = JSON.parse(await readFile(path, 'utf8'))
  for (const [change, kind] of [[{ library: 'nube' }, 'newer'], [{ skin: { id: 'escarcha', seed: 1, knobs: {} } }, 'newer'], [{ masters: [] }, 'unclear']] as const) {
    await writeFile(path, JSON.stringify({ ...was, ...change }))
    const { entry } = await lab.store.remove('futura'), kept = join(root, '_papelera', entry), file = await readFile(join(kept, 'project.json'), 'utf8')
    const listed = (await lab.store.trashed()).find((e) => e.entry === entry)!
    const r = await call('POST', `/api/trash/${entry}/restore`)
    expect([kind, r.status, r.body]).toEqual([kind, 422, { error: `${listed.trouble!.why} Sigue en la papelera.`, trouble: listed.trouble }])
    expect(listed.trouble!.kind).toBe(kind)
    expect([(await lab.store.trashed()).find((e) => e.entry === entry), await readFile(join(kept, 'project.json'), 'utf8')]).toEqual([listed, file])
    // it was moved by hand, as the designer would after updating the lab
    await rename(kept, join(root, 'futura'))
  }
})

test('one that opened comes back as it was, byte for byte, with all it holds, whatever it lacks; only under another id does it have to be understood', async () => {
  await lab.store.create('Coja', 'coja')
  await piece('coja', 'rotulo', 'coja')
  const italic = await lab.store.createItalic('coja'), all = async (id: string) => Promise.all((await readdir(at(id), { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort().map(async (f) => [f, await readFile(f, 'utf8')]))
  for (const id of ['coja', italic.id]) for (const key of ['kerning', 'glyphEdits', 'instances', 'axes']) {
    const path = at(id, 'project.json'), was = await readFile(path, 'utf8'), { [key]: _, ...rest } = JSON.parse(was)
    // not as the lab writes it, so that writing it again would show
    await writeFile(path, JSON.stringify(rest))
    const before = await all(id), opened = (await call('GET', `/api/projects/${id}`)).status
    const { entry } = (await call('DELETE', `/api/projects/${id}`)).body, listed = (await lab.store.trashed()).find((e) => e.entry === entry)!
    expect([id, key, opened, listed.trouble]).toEqual([id, key, 200, undefined])
    expect([id, key, (await call('POST', `/api/trash/${entry}/restore`)).status, await all(id)]).toEqual([id, key, 200, before])
    // the other half finds it, and its piece is there
    expect((await call('GET', '/api/projects?all=1')).body.filter((p: any) => ['coja', italic.id].includes(p.id)).map((p: any) => !!p.pair)).toEqual([true, true])
    if (id === 'coja') expect((await call('GET', '/api/projects/coja/lettering/rotulo')).status).toBe(200)
    await writeFile(path, was)
  }
  const path = at('coja', 'project.json'), { kerning: _, ...rest } = JSON.parse(await readFile(path, 'utf8'))
  await writeFile(path, JSON.stringify(rest))
  const { entry } = (await call('DELETE', '/api/projects/coja')).body, kept = await all(join('_papelera', entry))
  await squat('coja', 'Otra')
  const r = await call('POST', `/api/trash/${entry}/restore`)
  expect([r.status, r.body.error]).toEqual([409, 'El sitio de «Coja», «coja», está ocupado, y para volver con otro nombre este laboratorio tendría que entender todo su archivo: no le encaja «kerning». Manda a la papelera la que lo ocupa, o quita su carpeta si está vacía, y vuelve a intentarlo. «Coja» sigue en la papelera.'])
  expect(await all(join('_papelera', entry))).toEqual(kept)
  // the way out that it gives
  await call('DELETE', '/api/projects/coja')
  expect((await call('POST', `/api/trash/${entry}/restore`)).status).toBe(200)
})

test('one whose file has another id than its folder is written again to come back, so it has to be understood', async () => {
  await lab.store.create('Copia', 'copia')
  const path = at('copia', 'project.json'), { kerning: _, ...rest } = JSON.parse(await readFile(path, 'utf8'))
  await writeFile(path, JSON.stringify({ ...rest, id: 'original' }))
  const { entry } = await lab.store.remove('copia'), r = await call('POST', `/api/trash/${entry}/restore`)
  expect([r.status, r.body.error]).toEqual([409, 'El archivo de «Copia» dice que es «original», y para devolverla a su sitio, «copia», este laboratorio tendría que entenderlo todo: no le encaja «kerning». Prueba a actualizar el laboratorio. «Copia» sigue en la papelera.'])
  expect((await lab.store.trashed()).some((e) => e.entry === entry)).toBe(true)
})
