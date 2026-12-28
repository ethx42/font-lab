import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import * as fs from 'node:fs/promises'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FAILURES, failureOf, newComposition, type FailureCode } from '@lab/lettering'
import { createAgents } from './agent'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { namesIn } from './names'
import { oneWeight } from './one-weight.fixture'
import { createReleaser } from './release'
import { WorkerError, WorkerLost, createWorker } from './worker'

/** A failure of the lab says what happened with a code, for programs, and whether to send the same again. */

let root: string, lab: ReturnType<typeof createLab>
const real = { ...disk }, ends: (() => Promise<unknown>)[] = [], INTERNAL = 'Internal server error (see the server log)'
let quiet: { mockRestore: () => void }[]
const fresh = async () => {
  const at = await mkdtemp(join(tmpdir(), 'fontlab-codes-')), its = createLab({ root: at })
  ends.push(async () => { await its.stop(); await rm(at, { recursive: true, force: true }) })
  return { root: at, lab: { ...its, agents: createAgents(its, { key: async () => undefined }) } }
}
beforeEach(async () => { quiet = (['error', 'warn'] as const).map((how) => spyOn(console, how).mockImplementation(() => {})); ({ root, lab } = await fresh()) })
afterEach(async () => { Object.assign(disk, real); await Promise.all(ends.splice(0).map((f) => f())); quiet.forEach((q) => q.mockRestore()) })

const refusal = (code: string) => Object.assign(new Error(`${code}: /a/path/of/the/server`), { code })
/** The disk takes `room` new files and refuses the next with that code. */
const full = (code: string, room = 0) => { let asked = 0; disk.open = (async (path: string, flags: string, mode?: number) => { if (flags === 'wx' && asked++ >= room) throw refusal(code); return real.open(path, flags, mode) }) as typeof disk.open }
const unread = (code: string) => { disk.read = async () => { throw refusal(code) } }
const ask = async (method: string, path: string, body: unknown = {}, on: object = {}, headers = {}) => {
  const r = await createApp({ ...lab, ...on }, { readOnly: false }).request(path, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(method !== 'GET' && { body: JSON.stringify(body) }) })
  return { status: r.status, body: (await r.json()) as any, again: r.headers.has('idempotent-replayed') }
}
const over = (worker: object) => ({ releaser: createReleaser(lab.store, worker as never) })
const kern = { author: 'agent:t', title: 'Kern', rationale: 'x', patch: { kerning: { manual: { 'n o': -5 } } } }
const logo = () => ({ composition: newComposition('logo', 'n', {}), message: 'x' })

/** How each comes about, through its own route. TypeScript asks for all of them. */
const WAYS: Record<FailureCode, (() => Promise<{ status: number; body: unknown }>) | 'stop.test.ts'> = {
  'disk-full': () => (full('EDQUOT'), ask('POST', '/api/projects', { family: 'Otra' })),
  'disk-refused': () => (full('EBUSY'), ask('POST', '/api/projects/una/proposals', kern)),
  'saved-in-part': async () => {
    await ask('PUT', '/api/projects/una/lettering/logo', logo())
    full('ENOSPC', 1)
    return ask('POST', '/api/projects/una/lettering/logo/export', { formats: ['svg', 'png'] })
  },
  'applied-not-noted': async () => {
    const { id } = (await ask('POST', '/api/projects/una/proposals', kern)).body
    full('ENOSPC', 2)
    return ask('POST', `/api/proposals/${id}/accept`)
  },
  'erased-in-part': async () => {
    const { entry } = (await ask('DELETE', '/api/projects/una')).body
    disk.rm = (async () => { throw refusal('EBUSY') }) as typeof disk.rm
    return ask('DELETE', `/api/trash/${entry}`)
  },
  unreadable: () => (unread('EIO'), ask('GET', '/api/projects/una')),
  busy: async () => {
    await ask('PUT', '/api/projects/una/lettering/logo', logo())
    const all = await Promise.all(Array.from({ length: 14 }, async () => {
      const r = await createApp(lab, { readOnly: false }).request('/api/projects/una/lettering/render', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'logo', format: 'png', width: 40 }) })
      return { status: r.status, body: r.ok ? null : await r.json() }
    }))
    return all.find((r) => r.status !== 200)!
  },
  'work-failed': () => ask('POST', '/api/projects/una/release', {}, over({ request: async () => { throw new WorkerLost('batch worker exited with code 9') } })),
  'timed-out': async () => {
    const slow = createWorker('slow', { cmd: [process.execPath, '-e', 'setInterval(() => {}, 1000)'] })
    try { return await ask('POST', '/api/projects/una/release', {}, over({ request: (cmd: string, p: unknown) => slow.request(cmd, p, 100) })) } finally { await slow.stop() }
  },
  'still-running': 'stop.test.ts',
  'not-set-up': () => ask('POST', '/api/agent/run', { projectId: 'una', goal: 'x' }),
}
test.each(Object.entries(WAYS).flatMap(([code, way]) => (typeof way === 'string' ? [] : [[code as FailureCode, way] as const])))('%s is told by its route', async (code, way) => {
  await lab.store.create('Una', 'una', oneWeight)
  const { status, body } = await way()
  expect([status >= 500, body]).toEqual([true, { ...(code === 'unreadable' && { trouble: expect.anything() }), error: expect.any(String), code, again: FAILURES[code] === 'case' ? true : FAILURES[code] }])
  expect((body as { error: string }).error).not.toContain('/a/path')
}, 60_000)
test('a compiler that died can be asked again, and one that answered with an error would give it again', async () => {
  await lab.store.create('Una', 'una', oneWeight)
  const said = async (script: string, work = 'release') => {
    const worker = createWorker('batch', { cmd: [process.execPath, '-e', `for await (const line of console) { const { id } = JSON.parse(line); ${script} }`] })
    try { return (await ask('POST', `/api/projects/una/${work}`, {}, over(worker))).body } finally { await worker.stop() }
  }
  for (const work of ['release', 'qa']) {
    expect(await said('process.exit(9)', work)).toMatchObject({ code: 'work-failed', again: true })
    expect(await said("console.log(JSON.stringify({ id, ok: false, error: 'KeyError: x' }))", work)).toMatchObject({ code: 'work-failed', again: false })
  }
}, 60_000)

test('what another program holds is let go, and a permission is given by somebody', async () => {
  const p = await lab.store.create('Una', 'una', oneWeight), save = () => ask('PUT', '/api/projects/una', { project: p, message: 'x' })
  for (const [code, again] of [['EBUSY', true], ['EACCES', false], ['EPERM', false], ['EROFS', false]] as const) {
    full(code)
    expect([code, await save()]).toEqual([code, { status: 500, body: { error: expect.stringMatching(/^No se guardó: /), code: 'disk-refused', again }, again: false }])
    Object.assign(disk, real)
  }
  // a disk that breaks in the middle of a write has no code: whoever saves keeps its own rule
  full('EIO')
  expect((await save()).body).toEqual({ error: INTERNAL })
})

test('held after a part was done, the same request is another one', async () => {
  await lab.store.create('Una', 'una', oneWeight)
  await ask('PUT', '/api/projects/una/lettering/logo', logo())
  full('EBUSY', 1)
  expect((await ask('POST', '/api/projects/una/lettering/logo/export', { formats: ['svg', 'png'] })).body).toMatchObject({ code: 'saved-in-part', again: false })
})

test('a folder of names that is forbidden stays so, and one that was away comes back', async () => {
  const folder = (code: string) => namesIn(root, 'why').then(() => { throw new Error(`read, with ${code}`) }, (e) => e.what)
  const reads = spyOn(fs, 'readdir')
  try {
    for (const [code, again] of [['EACCES', false], ['EPERM', false], ['EIO', true], ['EMFILE', true]] as const) {
      reads.mockImplementation((async () => { throw refusal(code) }) as never)
      expect([code, await folder(code)]).toEqual([code, { code: 'unreadable', again }])
      expect([code, (await ask('GET', '/api/projects?all=1')).body]).toEqual([code, { error: expect.stringContaining('cannot be read'), code: 'unreadable', again }])
    }
  } finally { reads.mockRestore() }
})

test('the one that is told elsewhere is', async () => {
  for (const [code, where] of Object.entries(WAYS)) if (typeof where === 'string') expect(await Bun.file(join(import.meta.dir, where)).text()).toContain(`status: 503, body: { error: said, code: '${code}', again: false`)
})

test('what a program is told to send again is done again, with its key too, and what had changed something is not', async () => {
  await lab.store.create('Una', 'una', oneWeight)
  const file = 'static/x-Regular.ttf', broken = new Set(['build_release', 'qa']), asked: string[] = []
  const on = over({ request: async (cmd: string, p: { outDir: string }) => {
    asked.push(cmd)
    if (broken.has(cmd)) throw new WorkerLost(`${cmd}: it died`)
    if (cmd === 'metrics') return { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
    if (cmd === 'qa') return { ots: [], fontbakery: [] }
    await Bun.write(join(p.outDir, file), 'x')
    return { files: [{ name: file, path: join(p.outDir, file), bytes: 1, kind: 'ttf' }] }
  } })
  const send = (work: string, key: string) => ask('POST', `/api/projects/una/${work}`, {}, on, { 'Idempotency-Key': key })
  expect(await send('release', 'r')).toMatchObject({ status: 500, body: { code: 'work-failed', again: true }, again: false })
  broken.delete('build_release')
  expect(await send('release', 'r')).toMatchObject({ status: 200, again: false })
  // the QA of another document makes its release first: the same failure is not one that left nothing
  await lab.store.update('una', (p) => ({ ...p, meta: { ...p.meta, designer: 'otra' } }), { author: 'd', message: 'x' })
  const first = await send('qa', 'q')
  expect(first).toMatchObject({ status: 500, body: { code: 'work-failed', again: false }, again: false })
  expect([await send('qa', 'q'), asked.filter((x) => x === 'qa').length]).toEqual([{ ...first, again: true }, 1])
  // with its release there, it is
  expect(await send('qa', 'q2')).toMatchObject({ status: 500, body: { code: 'work-failed', again: true } })
  broken.clear()
  expect(await send('qa', 'q2')).toMatchObject({ status: 200, again: false })
}, 60_000)

test('no route leaves a failure for the designer without its code, however the disk refuses', async () => {
  const stop = { request: async () => { throw new WorkerError('it broke') } }, coded = new Set<string>(), bare: unknown[] = []
  const failures: Record<string, () => void> = {
    full: () => { full('ENOSPC'); disk.move = async () => { throw refusal('ENOSPC') } },
    held: () => { full('EBUSY'); disk.rm = (async () => { throw refusal('EBUSY') }) as typeof disk.rm },
    unread: () => unread('EACCES'),
    away: () => unread('EIO'),
  }
  const routes = createApp(lab).routes.filter((r) => r.method !== 'ALL')
  for (const [how, fail] of Object.entries(failures)) {
    const { lab: its, root: at } = await fresh(), on = createApp({ ...its, releaser: createReleaser(its.store, stop as never) }, { readOnly: false })
    const send = (method: string, path: string, body: object = {}) => on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(method !== 'GET' && { body: JSON.stringify(body) }) })
    const json = async (r: Response | Promise<Response>) => (await (await r).json()) as any
    await Bun.write(join(at, '_encargos', 'liquid.json'), JSON.stringify({ a: { pieces: [], at: '', status: 'pedido' } }))
    // each route has a typeface of its own, because one may take it away
    for (const [i, { method, path }] of routes.entries()) {
      const id = `t${i}`, p = await its.store.create('Una', id, oneWeight), gone = await its.store.create('Dos', `g${i}`), url = `/api/projects/${id}`
      const piece = await json(send('PUT', `${url}/lettering/logo`, logo())), pid = (await json(send('POST', `${url}/proposals`, kern))).id
      // drawn as it is made, which takes a while
      const drawn = path.includes('lettering-proposals')
      if (drawn) await send('POST', '/api/tools/compose_lettering', { projectId: id, input: { name: 'logo', patch: { text: 'o' }, rationale: 'x' } })
      const lid = drawn && (await json(send('GET', `${url}/lettering/proposals`)))[0].id, { entry } = await its.store.remove(gone.id)
      // everything that a route may ask for
      const lettering = path.includes('/lettering/'), body = { ...kern, family: 'Tres', message: 'x', project: { ...p, meta: { ...p.meta, designer: 'x' } }, rev: 0, with: id, key: 'k', goal: 'x', projectId: id, input: { pairs: { 'n o': -4 }, rationale: 'x' }, name: 'logo', formats: ['svg'], composition: { ...piece, text: 'u' }, digest: 'x' }
      const strict = /\/(accept|render|export|repair|encargos)(?=$|\/:species)/.exec(path)?.[1], few = { accept: {}, render: { name: 'logo' }, export: { formats: ['svg'] }, repair: { digest: 'x' }, encargos: { char: 'a', status: 'descartado' } }[strict ?? '']
      const to = path.replace(':pid', drawn ? lid : pid).replace(':id', id).replace(':entry', entry).replace(':name', path.includes('tools') ? 'set_kerning' : 'logo').replace(':rev', '0').replace(':species', 'liquid').replace(':runId', 'x').replace('*', 'release.json')
      fail()
      const r = await send(method, to, few ?? (lettering && method === 'PUT' ? { composition: body.composition, message: 'x' } : body)), said = r.status >= 500 ? await r.json() : void (await r.body?.cancel())
      Object.assign(disk, real)
      if (r.status < 500) continue
      const failed = failureOf(said)
      if (failed) expect(Object.keys(FAILURES)).toContain(failed.code)
      if (failed) coded.add(`${method} ${path}`)
      else if (JSON.stringify(said) !== JSON.stringify({ error: INTERNAL })) bare.push([how, method, to, said])
      expect(JSON.stringify(said)).not.toContain('/a/path')
    }
  }
  expect(bare).toEqual([])
  // those that write are not left out of this by a refusal that comes first; these write only with more than this in place, or nothing
  const quietly = routes.filter((r) => r.method !== 'GET' && !coded.has(`${r.method} ${r.path}`)).map((r) => r.path)
  expect(quietly.filter((path) => !/\/stop$|\/preview$|\/repair$|\/from-piece$|\/pair$/.test(path))).toEqual([])
}, 120_000)

test('only these failures have no code, because their words are for nobody', async () => {
  const files = (await readdir(import.meta.dir, { recursive: true })).filter((f) => f.endsWith('.ts') && !/\.(test|fixture)\.ts$/.test(f))
  const lines = (await Promise.all(files.map(async (f) => (await Bun.file(join(import.meta.dir, f)).text()).split('\n')))).flat()
  expect(lines.flatMap((l) => /HttpError\(5\d\d, (.*), null\b/.exec(l)?.[1] ?? []).sort()).toEqual(["'Rasterizer failed (see the server log)'", "'Render abandoned'", "'Request abandoned'"])
  // and an answer is given its status nowhere else
  expect(lines.filter((l) => /c\.(json|text|body)\(.*, 5\d\d\b/.test(l)).map((l) => l.trim())).toEqual([`return c.json({ error: '${INTERNAL}' }, 500)`])
})

test('a failure that nobody foresaw has no code, and says nothing of the server', async () => {
  await lab.store.create('Una', 'una', oneWeight)
  const { status, body } = await ask('POST', '/api/projects/una/preview', {}, { preview: { get: async () => { throw new Error('ENOENT: /a/path/of/the/server') } } })
  expect([status, body]).toEqual([500, { error: INTERNAL }])
})

test('a failure is read whatever its code, also one of a newer lab; what is not whole is none', () => {
  const newer = { error: 'Algo que este laboratorio no conoce.', code: 'of-tomorrow', again: true }
  expect(failureOf({ ...newer, more: 1 })).toEqual(newer)
  for (const body of [undefined, null, 'x', [], {}, { ...newer, error: 1 }, { ...newer, code: undefined }, { ...newer, again: 'true' }]) expect(failureOf(body)).toBeUndefined()
})
