import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, relative, sep } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { disk, erase, there } from './disk'
import { createLab } from './lab'
import { oneWeight } from './one-weight.fixture'
import { createReleaser } from './release'
import { WorkerError, createWorker } from './worker'

/** What the designer and the agents are told when the disk does not take a change, and what is left there. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const real = { ...disk }, at = (...p: string[]) => join(root, ...p)
const quiet = spyOn(console, 'error').mockImplementation(() => {})
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-full-'))
  lab = createLab({ root })
  app = createApp(lab, { readOnly: false })
})
afterEach(() => void Object.assign(disk, real))
afterAll(async () => { quiet.mockRestore(); await lab.stop(); await rm(root, { recursive: true, force: true }) })

const call = async (method: string, path: string, body: unknown = {}, on = app, headers = {}) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(method !== 'GET' && { body: JSON.stringify(body) }) })
  return { status: r.status, body: (await r.json()) as any, ...(r.headers.has('idempotent-replayed') && { before: true }) }
}
const refusal = (code: string) => Object.assign(new Error(`${code}: /a/path/of/the/server`), { code })
/** From here on the disk takes `room` new files and no more. The one it refuses is refused when it is opened or, `half` way, when it is written. */
const full = (code: string, room = 0, half = false) => {
  const state = { asked: 0 }
  disk.open = (async (path: string, flags: string, mode?: number) => {
    if (flags !== 'wx' || state.asked++ < room) return real.open(path, flags, mode)
    if (!half) throw refusal(code)
    const f = await real.open(path, flags, mode), write = f.writeFile.bind(f)
    return Object.assign(f, { writeFile: async (text: string) => { await write(text.slice(0, text.length / 2)); throw refusal(code) } })
  }) as typeof disk.open
  return state
}
const tree = async () => (await Promise.all((await readdir(root, { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && !f.name.endsWith('.lock')).map(async (f) => `${join(f.parentPath, f.name)} ${Bun.hash(await readFile(join(f.parentPath, f.name)))}`))).sort()
const kern = (value: number) => ({ author: 'agent:t', title: `Kern ${value}`, rationale: 'x', patch: { kerning: { manual: { 'n o': value } } } })
const piece = (name: string, text: string) => ({ composition: newComposition(name, text, {}), message: 'x' })
const FULL = 'No se guardó: el disco está lleno. Libera espacio y vuelve a intentarlo.'

/** A typeface with a proposal and a piece with another, and every way of changing them. `tool`: as an agent does, through the MCP server too. */
const ways = async (id: string) => {
  const p = await lab.store.create('Llena', id), url = `/api/projects/${id}`
  const logo = (await call('PUT', `${url}/lettering/logo`, piece('logo', 'nano'))).body, tool = (name: string, input: object) => () => call('POST', `/api/tools/${name}`, { projectId: id, input })
  const pid = (await call('POST', `${url}/proposals`, kern(-8))).body.id as string
  await call('POST', '/api/tools/compose_lettering', { projectId: id, input: { name: 'logo', patch: { text: 'nana' }, rationale: 'x' } })
  const lid = (await call('GET', `${url}/lettering/proposals`)).body[0].id as string
  return {
    'saves the typeface': () => call('PUT', url, { project: { ...p, meta: { ...p.meta, designer: 'otra' } }, message: 'x' }),
    'makes another': () => call('POST', '/api/projects', { family: `Nueva ${id}` }),
    'makes its italic': () => call('POST', `${url}/italic`),
    'proposes': () => call('POST', `${url}/proposals`, kern(-3)),
    'accepts': () => call('POST', `/api/proposals/${pid}/accept`),
    'rejects': () => call('POST', `/api/proposals/${pid}/reject`),
    'restores': () => call('POST', `${url}/restore`, { rev: 0 }),
    'saves the piece': () => call('PUT', `${url}/lettering/logo`, { composition: { ...logo, text: 'otra' }, message: 'x' }),
    'makes a piece': () => call('PUT', `${url}/lettering/nueva`, piece('nueva', 'no')),
    'accepts the piece': () => call('POST', `/api/lettering-proposals/${lid}/accept`),
    'an agent proposes': tool('set_kerning', { pairs: { 'n o': -5 }, rationale: 'x' }),
    'an agent proposes a piece': tool('compose_lettering', { name: 'logo', patch: { text: 'nena' }, rationale: 'x' }),
    'an agent exports a piece': tool('export_lettering', { name: 'logo', formats: ['svg'] }),
  }
}

test('whoever changes something is told what happened and what to do, and what there was stays as it was', async () => {
  const all = await ways('llena'), events: string[] = [], emit = lab.bus.emit.bind(lab.bus)
  const heard = spyOn(lab.bus, 'emit').mockImplementation(((type: never, data: never) => { events.push(type); return emit(type, data) }) as never)
  try {
    const before = await tree()
    for (const [way, change] of Object.entries(all)) for (const [code, half] of [['ENOSPC', false], ['ENOSPC', true], ['EDQUOT', true], ['EROFS', false]] as const) {
      const { asked } = full(code, 0, half), { status, body } = await change()
      const why = { ENOSPC: /^No se guardó: el disco está lleno\. Libera espacio y vuelve a intentarlo\.$/, EDQUOT: /^No se guardó: se acabó el espacio que tu usuario tiene asignado en el disco\..* vuelve a intentarlo\.$/, EROFS: /^No se guardó: .*: su disco es de solo lectura\..* vuelve a intentarlo\.$/ }[code]
      expect([way, code, asked, status, body]).toEqual([way, code, 0, 500, { error: expect.stringMatching(why), code: code === 'EROFS' ? 'disk-refused' : 'disk-full', again: false }])
      expect([way, code, await tree()]).toEqual([way, code, before])
    }
    Object.assign(disk, real)
    expect([(await call('GET', '/api/projects/llena')).body.rev, (await call('GET', '/api/projects/llena/history')).body.length, (await call('GET', '/api/projects')).body.map((p: any) => p.id), events]).toEqual([0, 1, ['llena'], []])
    // with room again, the same thing goes in
    expect((await all['saves the typeface']()).body.rev).toBe(1)
  } finally {
    heard.mockRestore()
  }
}, 60_000)

test('a disk that fills up in the middle of a change leaves the document whole, and says what went in', async () => {
  for (const [way, files] of [['saves the typeface', 2], ['accepts', 3], ['saves the piece', 2], ['accepts the piece', 3], ['restores', 2]] as const) for (let room = 0; room < files; room++) {
    const id = `medias-${way.replace(/\W/g, '-')}-${room}`, all = await ways(id), file = way.includes('piece') ? at(id, 'lettering', 'logo.json') : at(id, 'project.json')
    const was = await readFile(file, 'utf8'), rev = JSON.parse(was).rev as number
    full('ENOSPC', room, true)
    const { status, body } = await all[way]()
    Object.assign(disk, real)
    // the third is the note of the proposal: by then the document has it
    const went = room === 2
    expect([way, room, status, body.error]).toEqual([way, room, 500, went ? `La propuesta se aplicó (revisión ${rev + 1}), pero no se pudo anotar como aceptada: el disco está lleno. Libera espacio y vuelve a intentarlo. No se aplicará dos veces.` : FULL])
    const now = await readFile(file, 'utf8')
    expect([way, room, went ? JSON.parse(now).rev : now, (await tree()).filter((f) => f.includes('.tmp'))]).toEqual([way, room, went ? rev + 1 : was, []])
    // sent again it goes in, once
    expect([way, room, (await all[way]()).status, JSON.parse(await readFile(file, 'utf8')).rev]).toEqual([way, room, 200, rev + 1])
  }
}, 60_000)

test('a typeface that could not be made leaves nothing, and its name free', async () => {
  const { 'makes its italic': italic } = await ways('recta')
  const before = await tree(), names = async () => (await readdir(root)).sort(), had = await names()
  for (const [change, files, id] of [[() => call('POST', '/api/projects', { family: 'Libre' }), 2, 'libre'], [italic, 4, 'recta-italica']] as const) {
    for (let room = 0; room < files; room++) {
      full('ENOSPC', room, true)
      expect([id, room, await change()]).toEqual([id, room, { status: 500, body: { error: FULL, code: 'disk-full', again: false } }])
      Object.assign(disk, real)
      expect([id, room, await tree(), await names()]).toEqual([id, room, before, had])
    }
  }
  for (const [change, id] of [[() => call('POST', '/api/projects', { family: 'Libre' }), 'libre'], [italic, 'recta-italica']] as const) expect((await change()).body.id).toBe(id)
}, 60_000)

test('a QA whose result finds no room says that it ended', async () => {
  const name = 'static/x-Regular.ttf', results: Record<string, unknown> = { qa: { ots: [], fontbakery: [] }, metrics: { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] } }
  const worker = { request: async (cmd: string, p: any) => results[cmd] ?? (await Bun.write(join(p.outDir, name), 'fuente'), { files: [{ name, path: join(p.outDir, name), bytes: 6, kind: 'ttf' }] }) }
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, worker as never) }, { readOnly: false })
  await lab.store.create('Probada', 'probada', oneWeight)
  expect((await call('POST', '/api/projects/probada/release', {}, on)).status).toBe(200)
  full('ENOSPC')
  expect(await call('POST', '/api/projects/probada/qa', {}, on)).toEqual({ status: 500, body: { error: 'El QA se terminó, pero su resultado no se guardó: el disco está lleno. Libera espacio y vuelve a intentarlo.', code: 'disk-full', again: false } })
}, 60_000)

// Windows keeps who may write in another place, and root may write anything
test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('a folder nobody lets the lab write in is named, and one that may not be read is no change lost', async () => {
  const { 'saves the typeface': save, proposes } = await ways('cerrada'), before = await tree()
  const own = 'No se guardó: el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («cerrada», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  const past = 'No se guardó: el laboratorio no tiene permiso para escribir en la carpeta «cerrada/history», dentro de la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  const all = 'No se guardó: el laboratorio no tiene permiso para escribir en la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  const shut = async (dirs: string[], fn: () => Promise<void>) => { for (const d of dirs) await chmod(d, 0o555); try { await fn() } finally { for (const d of dirs) await chmod(d, 0o755) } }
  await shut([at('cerrada'), at('cerrada', 'history')], async () => { for (const [change, error] of [[save, past], [proposes, own]] as const) expect(await change()).toEqual({ status: 500, body: { error, code: 'disk-refused', again: false } }) })
  await shut([root], async () => {
    expect(await call('POST', '/api/projects', { family: 'Fuera' })).toEqual({ status: 500, body: { error: all, code: 'disk-refused', again: false } })
    expect(await call('DELETE', '/api/projects/cerrada')).toEqual({ status: 500, body: { error: all, code: 'disk-refused', again: false } })
  })
  expect(await tree()).toEqual(before)
  // with its past open, it is its own folder that refuses
  await shut([at('cerrada')], async () => expect(await save()).toEqual({ status: 500, body: { error: own, code: 'disk-refused', again: false } }))
  disk.json = async (path) => { if (basename(path) === 'proposals.json') throw refusal('EACCES'); return real.json(path) }
  expect(await call('GET', '/api/projects/cerrada/proposals')).toEqual({ status: 500, body: { error: 'Internal server error (see the server log)' } })
}, 60_000)

const inside = (what: string, name: string) => `No se guardó: el laboratorio no tiene permiso para ${what} «${name}», dentro de la carpeta de proyectos. Da permiso de escritura a `
test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('what is told is what refuses, and giving it the permission is enough', async () => {
  const { 'saves the typeface': save } = await ways('negada'), gone = () => call('DELETE', '/api/projects/negada'), bin = at('_papelera')
  await mkdir(bin, { recursive: true })
  for (const [path, mode, change, error] of [
    [at('negada', 'project.json'), 0o444, save, `${inside('cambiar el archivo', 'negada/project.json')}ese archivo y vuelve a intentarlo.`],
    [bin, 0o555, gone, `${inside('escribir en la carpeta', '_papelera')}esa carpeta y vuelve a intentarlo.`],
    // a folder that changes place has its own way up written in it
    [at('negada'), 0o555, gone, 'No se guardó: el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («negada», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.'],
  ] as const) {
    await chmod(path, mode)
    try { expect(await change()).toEqual({ status: 500, body: { error, code: 'disk-refused', again: false } }) } finally { await chmod(path, 0o755) }
    expect((await change()).status).toBe(200)
    if (change === gone) expect((await call('POST', `/api/trash/${(await readdir(bin)).find((f) => f.startsWith('negada--'))}/restore`)).status).toBe(200)
  }
}, 60_000)

test('when nothing there says why it may not be written, only that is told', async () => {
  const { proposes } = await ways('rara')
  full('EPERM')
  expect(await proposes()).toEqual({ status: 500, body: { error: 'No se guardó: el sistema dice que el laboratorio no tiene permiso para escribir en «rara/proposals.json», dentro de la carpeta de proyectos, y no dice qué lo impide. Revisa los permisos de ese lugar y que ningún otro programa lo tenga abierto, y vuelve a intentarlo.', code: 'disk-refused', again: false } })
})

test('a request that a full disk refused is done when it is sent again with its key, and one that had changed something is not', async () => {
  const all = await ways('repetida'), url = '/api/projects/repetida', rev = async () => (await call('GET', url)).body.rev, p = (await call('GET', url)).body
  const { run } = lab.calls, sent = (k: string, method: string, path: string, body: unknown) => (again = false) => call(method, path, body, app, { 'Idempotency-Key': k, ...(again && { 'X-Lab-Run': run }) })
  // refused at the first file, and at the document with its save already in the history
  for (const room of [0, 1]) {
    const put = sent(`lleno-${room}`, 'PUT', url, { project: { ...p, rev: room, meta: { ...p.meta, designer: `d${room}` } }, message: 'x' })
    full('ENOSPC', room)
    expect([room, await put()]).toEqual([room, { status: 500, body: { error: FULL, code: 'disk-full', again: false } }])
    // still full: it is tried again, and refused again
    expect([room, await put(true), await rev()]).toEqual([room, { status: 500, body: { error: FULL, code: 'disk-full', again: false } }, room])
    Object.assign(disk, real)
    const done = await put(true)
    expect([room, done.status, done.before, await rev()]).toEqual([room, 200, undefined, room + 1])
    // and from then on it is done once
    expect([room, await put(true), await rev()]).toEqual([room, { ...done, before: true }, room + 1])
  }
  // the key is still of one request
  expect((await sent('lleno-0', 'PUT', url, {})()).status).toBe(422)

  const pid = (await all.proposes()).body.id, accept = sent('a-medias', 'POST', `/api/proposals/${pid}/accept`, {})
  full('ENOSPC', 2)
  const half = await accept()
  Object.assign(disk, real)
  expect([half.status, half.body.error]).toEqual([500, expect.stringMatching(/^La propuesta se aplicó \(revisión 3\)/)])
  expect([await accept(true), await rev()]).toEqual([{ ...half, before: true }, 3])

  // two pictures asked for and one made: some of it is there
  const both = sent('dos', 'POST', '/api/tools/export_lettering', { projectId: 'repetida', input: { name: 'logo', formats: ['svg', 'png'] } })
  full('ENOSPC', 1)
  const one = await both()
  Object.assign(disk, real)
  expect(one).toEqual({ status: 500, body: { error: 'Se guardó solo una parte: el disco está lleno. Libera espacio y vuelve a intentarlo. Antes de repetirlo, mira lo que ya quedó.', code: 'saved-in-part', again: false } })
  expect(await both(true)).toEqual({ ...one, before: true })
}, 60_000)

test('a release that changed nothing is made when it is sent again; a QA that ended, or that made a release first, is not done twice', async () => {
  const name = 'static/x-Regular.ttf', asked: string[] = [], metrics = { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
  let checks = async (): Promise<unknown> => ({ ots: [], fontbakery: [] })
  const worker = { request: async (cmd: string, q: any) => {
    asked.push(cmd)
    return cmd === 'qa' ? checks() : cmd === 'metrics' ? metrics : (await Bun.write(join(q.outDir, name), 'fuente'), { files: [{ name, path: join(q.outDir, name), bytes: 6, kind: 'ttf' }] })
  } }
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, worker as never) }, { readOnly: false }), times = (cmd: string) => asked.filter((x) => x === cmd).length
  await lab.store.create('Dos veces', 'dos-veces', oneWeight)
  const ask = (work: string, k: string) => call('POST', `/api/projects/dos-veces/${work}`, {}, on, { 'Idempotency-Key': k })
  full('ENOSPC')
  expect((await ask('release', 'r')).body.error).toMatch(/^El release no se terminó: el disco está lleno/)
  Object.assign(disk, real)
  expect([(await ask('release', 'r')).status, times('build_release')]).toEqual([200, 2])
  full('ENOSPC')
  const unsaved = await ask('qa', 'q')
  Object.assign(disk, real)
  expect([unsaved.status, await ask('qa', 'q'), times('qa')]).toEqual([500, { ...unsaved, before: true }, 1])
  // another document: the QA makes its release, and then fails
  await lab.store.update('dos-veces', (p) => ({ ...p, meta: { ...p.meta, designer: 'otra' } }), { author: 'd', message: 'x' })
  checks = async () => { throw new Error('roto') }
  const broken = await ask('qa', 'q2')
  expect([broken.status, await ask('qa', 'q2'), times('build_release'), times('qa')]).toEqual([500, { ...broken, before: true }, 3, 2])
}, 60_000)

test('an italic that cannot be made leaves the link its upright had, or says where it is', async () => {
  const kept = async () => JSON.parse(await readFile(at('madre', 'pair.json'), 'utf8')), names = async () => (await readdir(at('madre'))).filter((f) => f.startsWith('pair'))
  await lab.store.create('Madre', 'madre')
  const { id } = (await call('POST', '/api/projects/madre/italic')).body, { entry } = (await call('DELETE', `/api/projects/${id}`)).body, was = await kept()
  for (let room = 0; room < 5; room++) {
    full('ENOSPC', room)
    expect([room, await call('POST', '/api/projects/madre/italic')]).toEqual([room, { status: 500, body: { error: FULL, code: 'disk-full', again: false } }])
    Object.assign(disk, real)
    expect([room, await kept(), await names()]).toEqual([room, was, ['pair.json']])
  }
  // the way back is refused too
  full('ENOSPC', 2)
  disk.rename = (async (from: string, to: string) => { if (from.endsWith('.antes')) throw refusal('EIO'); return real.rename(from, to) }) as typeof disk.rename
  const { status, body } = await call('POST', '/api/projects/madre/italic', {}, app, { 'Idempotency-Key': 'enlace' })
  Object.assign(disk, real)
  const file = /«madre\/(pair\.json\.\w{8}\.antes)»/.exec(body.error)?.[1]
  expect([status, body.error]).toEqual([500, `${FULL} Tampoco se pudo reponer el enlace que había antes entre una redonda y su cursiva. Está en «madre/${file}», dentro de la carpeta de proyectos: para recuperarlo, cambia el nombre de ese archivo a «pair.json».`])
  // said again, since it is not where it was
  expect((await call('POST', '/api/projects/madre/italic', {}, app, { 'Idempotency-Key': 'enlace' })).before).toBe(true)
  await real.rename(at('madre', file!), at('madre', 'pair.json'))
  expect([await kept(), (await call('POST', `/api/trash/${entry}/restore`)).status, (await lab.store.companion('madre'))?.project.id]).toEqual([was, 200, id])
}, 60_000)

test('a link that had not changed when its undo was refused is not told as lost', async () => {
  await lab.store.create('Abuela', 'abuela')
  const { id } = (await call('POST', '/api/projects/abuela/italic')).body
  await call('DELETE', `/api/projects/${id}`)
  const was = await readFile(at('abuela', 'pair.json'), 'utf8')
  // room for the copy of the old link, and not for the new one
  full('ENOSPC', 1)
  disk.rename = (async (from: string, to: string) => { if (from.endsWith('.antes')) throw refusal('EIO'); return real.rename(from, to) }) as typeof disk.rename
  expect(await call('POST', '/api/projects/abuela/italic')).toEqual({ status: 500, body: { error: FULL, code: 'disk-full', again: false } })
  expect([await readFile(at('abuela', 'pair.json'), 'utf8'), (await readdir(at('abuela'))).filter((f) => f.startsWith('pair'))]).toEqual([was, ['pair.json']])
})

test('what the compiler or the lab may not read is not told as a folder that may not be written', async () => {
  await lab.store.create('Leída', 'leida', oneWeight)
  const there = at('leida', 'project.json'), said = async (e: unknown) => (await call('POST', '/api/projects/leida/release', {}, createApp({ ...lab, releaser: createReleaser(lab.store, { request: async () => { throw e } } as never) }, { readOnly: false }))).body.error
  const again = 'Vuelve a intentarlo; si se repite, deshaz el último cambio.'
  expect(await said(new WorkerError(`metrics: PermissionError: [Errno 13] Permission denied: '${there}'`))).toBe(`El release no se terminó: el compilador falló. ${again}`)
  expect(await said(new WorkerError('metrics: PermissionError: [Errno 13] Permission denied'))).toBe(`El release no se terminó: el compilador falló. ${again}`)
  expect(await said(refusal('EACCES'))).toBe(`El release no se terminó: el laboratorio falló. ${again}`)
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('a history that may not even be looked into is named by whatever change needs it', async () => {
  const all = await ways('ciega'), named = (name: string) => ({ status: 500, body: { error: `${inside('escribir en la carpeta', name)}esa carpeta y vuelve a intentarlo.`, code: 'disk-refused', again: false } })
  for (const [folder, changes] of [['ciega/history', ['saves the typeface', 'accepts', 'restores']], ['ciega/lettering/history/logo', ['saves the piece', 'accepts the piece']]] as const) {
    await chmod(at(folder), 0)
    try { for (const way of changes) expect([way, await all[way]()]).toEqual([way, named(folder)]) } finally { await chmod(at(folder), 0o755) }
  }
  expect((await all['saves the typeface']()).status).toBe(200)
})

/** Every operation of the disk goes by a name, the same each time the work is done; `refuse` stops the one of that name, for as long as it is set. */
const listening = () => {
  const seen = new Set<string>(), state: { name?: string; code: string; hit: boolean } = { code: '', hit: false }
  const plain = (path: string) => relative(root, String(path)).split(sep).join('/').replace(/[0-9a-f]{8}(?=\.tmp|\/|$)/g, '#').replace(/history\/(.*\/)?\d+\.json/, 'history/$1N.json')
  const ask = (name: string) => { seen.add(name); if (name === state.name) throw state.hit = true, refusal(state.code) }
  for (const op of ['mkdir', 'rm', 'stat', 'list', 'read', 'json', 'append'] as const) disk[op] = (async (path: string, ...rest: unknown[]) => { ask(`${op} ${plain(path)}`); return (real[op] as any)(path, ...rest) }) as never
  for (const op of ['rename', 'move'] as const) disk[op] = async (from, to) => { ask(`${op} ${plain(String(from))} > ${plain(String(to))}`); return real[op](from, to) }
  disk.open = (async (path: string, flags: string, mode?: number) => {
    ask(`open:${flags} ${plain(path)}`)
    const f = await real.open(path, flags, mode), { writeFile } = f
    return Object.assign(f, { writeFile: async (x: string) => { ask(`write ${plain(path)}`); return writeFile.call(f, x) }, sync: async () => { ask(`sync ${plain(path)}`) } })
  }) as typeof disk.open
  return { seen, state }
}
/**
 * Whether `text` begins as `said` does, with anything at each `*`. In plain text, and so is the table below, because on Windows with Bun 1.3.10 a place that tries
 * many patterns in turn is not to be trusted (scripts/test.ts met it too): a row that one of them spares was once taken for one that none does.
 */
const fits = (text: string, said: string) => {
  const [first = '', ...rest] = said.split('*')
  let at = text.startsWith(first) ? first.length : -1
  for (const part of rest) { if (at < 0) break; const next = text.indexOf(part, at); at = next < 0 ? -1 : next + part.length }
  return at >= 0
}
const CAUSES = {
  ENOSPC: 'el disco está lleno. Libera espacio y vuelve a intentarlo.',
  EDQUOT: 'se acabó el espacio que tu usuario tiene asignado en el disco. * y vuelve a intentarlo.',
  EROFS: 'el laboratorio no tiene permiso para escribir en la carpeta de *: su disco es de solo lectura. * y vuelve a intentarlo.',
  EACCES: 'el sistema dice que el laboratorio no tiene permiso para escribir en *, y no dice qué lo impide. * y vuelve a intentarlo.',
  EPERM: 'el sistema dice que el laboratorio no tiene permiso para escribir en *, y no dice qué lo impide. * y vuelve a intentarlo.',
}
const UNREAD = 'el laboratorio no pudo leer *. Da permiso de lectura en ese lugar y vuelve a intentarlo.', LOOKS = ['stat', 'list', 'read', 'json', 'open:r']
const DOCUMENTS = ['.json', '.svg', '.css', '.html'], reads = (how: string) => how === 'read' || how === 'json'
/** What a lab does without: the work is done all the same. `cut`: after one that stopped halfway. */
const SPARED: ((x: { how: string; path: string; kind: string; cut: boolean }) => boolean)[] = [
  // no lock, the line of a list, and a folder that is opened only to flush it
  ({ how, path }) => path.startsWith('.locks') && !how.includes(':'), ({ how }) => how === 'append', ({ how }) => how === 'open:r',
  // who could read the document before, and whether there is a pair
  ({ how, path }) => how === 'stat' && !path.includes('build.next') && DOCUMENTS.some((x) => path.endsWith(x)),
  ({ how, path }) => how === 'stat' && ['/release.json', '/qa.json'].some((x) => path.endsWith(x)), ({ how, path }) => reads(how) && path === 'tabla/pair.json',
  // a piece of its own letters asks nothing of its typeface
  ({ how, path, kind }) => kind === 'export' && reads(how) && path === 'tabla/project.json',
  // what is done by then: the document is in its place
  ({ how, path, kind, cut }) => how === 'sync' && ((kind === 'save' && !cut && path === 'tabla') || (kind === 'export' && path === 'tabla/build/lettering') || (kind === 'qa' && path === 'tabla/build')),
  ({ how, path, kind, cut }) => kind === 'release' && !cut && (how === 'rm' || ((how === 'stat' || how === 'list') && path === 'tabla/build.prev/lettering')),
  ({ how, path, kind, cut }) => kind === 'release' && cut && how === 'rm' && path.startsWith('tabla/build.next'),
]

test('whatever the disk refuses in a release, a QA, an export or a save, the answer says what it was', async () => {
  const name = 'static/x-Regular.ttf', results: Record<string, unknown> = { qa: { ots: [], fontbakery: [] }, metrics: { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] } }
  const worker = { request: async (cmd: string, q: any) => results[cmd] ?? (await Bun.write(join(q.outDir, name), 'fuente'), { files: [{ name, path: join(q.outDir, name), bytes: 6, kind: 'ttf' }] }) }
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, worker as never) }, { readOnly: false }), url = '/api/projects/tabla'
  await lab.store.create('Tabla', 'tabla', oneWeight)
  // the plain finish: the others are painted point by point, a second each time
  const logo = piece('logo', 'l')
  expect((await call('PUT', `${url}/lettering/logo`, { ...logo, composition: { ...logo.composition, finish: { ...logo.composition.finish, kind: 'mono' } } })).status).toBe(200)
  let n = 0
  const release = () => call('POST', `${url}/release`, {}, on), qa = () => call('POST', `${url}/qa`, {}, on)
  const take = () => call('POST', '/api/tools/export_lettering', { projectId: 'tabla', input: { name: 'logo', formats: ['svg'] } }, on)
  const save = async () => { const p = JSON.parse(await readFile(at('tabla', 'project.json'), 'utf8')); return call('PUT', url, { project: { ...p, meta: { ...p.meta, designer: `d${n++}` } }, message: 'x' }, on) }
  /** A lab that stopped once the new release was in its place, with the pieces still beside the old one. */
  const cut = async () => { await rm(at('tabla', 'build', 'lettering'), { recursive: true, force: true }); await mkdir(at('tabla', 'build.prev', 'lettering'), { recursive: true }) }
  const whole = () => rm(at('tabla', 'build.prev'), { recursive: true, force: true })
  const works = { release: { run: release }, qa: { run: qa }, export: { run: take }, save: { run: save }, 'release after a cut': { run: release, before: cut }, 'qa after a cut': { run: qa, before: cut }, 'export after a cut': { run: take, before: cut } }
  const wrong: unknown[] = [], sleep = spyOn(Bun, 'sleep').mockImplementation(async () => {}), said: Record<string, number> = {}, met = new Set<string>()
  try {
    await release()
    for (const [work, { run, before = whole }] of Object.entries(works) as [string, { run: typeof release; before?: () => Promise<void> }][]) {
      Object.assign(disk, real)
      const { seen, state } = listening()
      for (let i = 0; i < 2; i++) expect([work, (await before(), await run()).status]).toEqual([work, 200])
      const starts = work.startsWith('release') ? ['El release no se terminó: '] : work.startsWith('qa') ? ['El QA no se terminó: ', 'El QA se terminó, pero su resultado no se guardó: '] : ['No se guardó: ']
      const kind = work.split(' ')[0], fresh = [...seen].filter((op) => !met.has(`${kind}: ${op}`) || op.includes('build.prev'))
      for (const op of fresh) {
        const how = op.slice(0, op.indexOf(' ')), path = op.slice(how.length + 1), looks = LOOKS.includes(how), spared = SPARED.some((x) => x({ how, path, kind: kind!, cut: work !== kind }))
        for (const code of (looks ? ['EACCES', 'EPERM'] : Object.keys(CAUSES)) as (keyof typeof CAUSES)[]) {
          await before()
          Object.assign(state, { name: op, code, hit: false })
          const { status, body } = await run()
          state.name = undefined
          // a document that cannot be opened has its own reason, and Windows one for a folder that does not move
          const own = reads(how) && ['tabla/project.json', 'tabla/lettering/logo.json'].includes(path) && ['tipografía', 'pieza'].map((x) => `El laboratorio no tiene permiso para leer el archivo de la ${x} `)
          const moves = process.platform === 'win32' && op.startsWith('move ') && ['EACCES', 'EPERM'].includes(code) && ['*Otro programa tiene abierta la carpeta del proyecto']
          const right = !state.hit || spared ? status === 200 : status !== 200 && (own || moves || starts.map((x) => `${x}${looks ? UNREAD : CAUSES[code]}`)).some((x) => fits(body.error, x))
          if (!right) wrong.push([work, op, code, status, body.error, { hit: state.hit, spared }])
          if (state.hit) { said[work] = (said[work] ?? 0) + 1; met.add(`${kind}: ${op}`) }
        }
        // nothing of it lasts
        expect([work, op, (await run()).status]).toEqual([work, op, 200])
      }
    }
  } finally { sleep.mockRestore() }
  expect(wrong).toEqual([])
  // the table is as long as the work is: one that no longer listens would pass empty
  for (const work of Object.keys(works)) expect([work, said[work]! > (work.includes('cut') ? 5 : 30)]).toEqual([work, true])
}, 240_000)

test('what the worker was doing on the disk is what is told, whichever way the system says no', async () => {
  await lab.store.create('Taller', 'taller', oneWeight)
  const said = async (op: 'writing' | 'reading', code: string, path: (outDir: string) => string, work = 'release') => (await call('POST', `/api/projects/taller/${work}`, {}, createApp({ ...lab, releaser: createReleaser(lab.store, { request: async (_: string, q: any) => { throw new WorkerError('x', undefined, { op, code, path: path(q.outDir ?? '') }) } } as never) }, { readOnly: false }))).body.error
  for (const work of ['release', 'qa']) {
    for (const [code, why] of Object.entries(CAUSES)) {
      const text = await said('writing', code, (d) => join(d, 'a.ttf'), work)
      expect([text, fits(text, `El release no se terminó: ${why}`)]).toEqual([text, true])
    }
    for (const code of ['EACCES', 'EPERM']) {
      const text = await said('reading', code, () => at('taller', 'project.json'), work)
      expect([text, fits(text, `El release no se terminó: ${UNREAD}`)]).toEqual([text, true])
      // a font of the system is none of the typeface's
      expect(await said('reading', code, () => join(root, '..', 'Arial.ttf'), work)).toMatch(/^El release no se terminó: el compilador falló\./)
    }
  }
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('what does not let a folder go is found, and the rest of it goes', async () => {
  const top = at('_borra'), shut = join(top, 'a', 'b', 'c'), others = ['1.ttf', 'a/2.ttf', 'a/b/3.ttf', 'z/4.ttf']
  const make = async () => { for (const f of [...others, 'a/b/c/5.ttf']) await Bun.write(join(top, f), 'x') }
  const refused = async (mode: number) => {
    await make()
    await chmod(shut, mode)
    try { return await erase(top).then(() => 'gone', (e) => e) } finally { await chmod(shut, 0o755) }
  }
  expect(await refused(0o555)).toMatchObject({ code: 'EACCES', writing: join(shut, '5.ttf'), shut: { path: shut, file: false } })
  for (const f of others) expect([f, await Bun.file(join(top, f)).exists()]).toEqual([f, false])
  // it could be written in, but nobody can tell what it holds
  expect(await refused(0o333)).toMatchObject({ code: 'EACCES', reading: shut })
  // it could be listed, but nothing in it can be reached
  expect(await refused(0o444)).toMatchObject({ code: 'EACCES', writing: join(shut, '5.ttf'), shut: { path: shut, file: false } })
  await erase(top)
  expect(await there(top)).toBe(false)
  // an empty one lets nobody look, and goes all the same: what is gone is no failure
  await mkdir(shut, { recursive: true })
  await chmod(shut, 0)
  expect(await erase(top).then(() => 'gone', (e) => e)).toBe('gone')
  expect(await there(top)).toBe(false)
})

test('a folder that something is put into while it goes is no question of permission', async () => {
  const top = at('_llena'), real = disk.rm
  await Bun.write(join(top, 'a', '1.ttf'), 'x')
  let asked = 0
  disk.rm = (async (...how: Parameters<typeof real>) => { if (!asked++) throw refusal('ENOTEMPTY'); return real(...how) }) as typeof disk.rm
  await erase(top)
  expect(await there(top)).toBe(false)
  disk.rm = async () => { throw refusal('ENOTEMPTY') }
  await Bun.write(join(top, 'a', '1.ttf'), 'x')
  expect(await erase(top).catch((e) => e)).toMatchObject({ code: 'ENOTEMPTY', writing: top, shut: undefined })
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('the real worker says which operation it was, and a folder of the release before that does not go is named', async () => {
  const worker = createWorker('prueba'), shut = at('cierra'), closed = join(shut, 'x.ttf')
  await mkdir(shut)
  await Bun.write(closed, 'x')
  try {
    await chmod(closed, 0)
    expect(await worker.request('metrics', { paths: [closed] }).catch((e) => e)).toMatchObject({ code: 'EACCES', reading: closed })
    await chmod(shut, 0o555)
    const { drawIR } = await import('./ir'), ir = await drawIR(await lab.store.create('Real', 'real', oneWeight)), outDir = join(shut, 'build')
    expect(await worker.request('build_release', { ir, outDir }).catch((e) => e)).toMatchObject({ code: 'EACCES', writing: outDir, shut: { path: shut } })
  } finally { await chmod(shut, 0o755); await worker.stop(); await rm(shut, { recursive: true }) }

  const fake = { request: async (cmd: string, q: any) => cmd === 'metrics' ? { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] } : cmd === 'qa' ? { ots: [], fontbakery: [] } : (await Bun.write(join(q.outDir, 'static/x-Regular.ttf'), 'fuente'), { files: [{ name: 'static/x-Regular.ttf', path: join(q.outDir, 'static/x-Regular.ttf'), bytes: 6, kind: 'ttf' }] }) }
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, fake as never) }, { readOnly: false }), ask = (work: string) => call('POST', `/api/projects/real/${work}`, {}, on)
  expect((await ask('release')).status).toBe(200)
  await chmod(at('real', 'build', 'static'), 0o555)
  const warned = spyOn(console, 'warn').mockImplementation(() => {}), why = 'el laboratorio no tiene permiso para escribir en la carpeta «real/build.prev/static», dentro de la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  try {
    expect((await ask('release')).status).toBe(200)
    expect((await ask('release')).body.error).toStartWith(`El release no se terminó: ${why}`)
    expect((await ask('qa')).body.error).toBe(`El QA no se terminó: ${why}`)
  } finally { warned.mockRestore(); await chmod(at('real', 'build.prev', 'static'), 0o755) }
  expect((await ask('release')).status).toBe(200)
}, 120_000)
