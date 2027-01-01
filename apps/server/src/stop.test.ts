import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app'
import { inBuild, lockOf } from './builds'
import { disk } from './disk'
import { tryLock } from './file-lock'
import { checksOf } from './ir'
import { createLab, LEAVING } from './lab'
import { createReleaser } from './release'
import { oneWeight } from './one-weight.fixture'
import { WorkerError, createWorker } from './worker'

/** A release or a QA is stopped by its name, ends with its process and its locks, and the answer says what really happened. */

let root: string, lab: ReturnType<typeof createLab>
const stops: (() => Promise<unknown>)[] = [], dirs: string[] = []
const at = (...p: string[]) => join(root, ...p)
const folder = async () => { const d = await mkdtemp(join(tmpdir(), 'fontlab-stop-')); dirs.push(d); return d }
/** What is left of a stopped one goes behind its answer. */
const builds = async (id: string) => {
  for (let i = 0; ; i++, await Bun.sleep(10)) {
    const found = (await readdir(at(id))).filter((f) => f.startsWith('build')).sort()
    if (i === 500 || !found.some((f) => f.startsWith('build.next'))) return found
  }
}
const revOf = async (id: string) => JSON.parse(await readFile(at(id, 'build', 'release.json'), 'utf8')).rev as number
const until = async (is: () => boolean) => { for (let i = 0; i < 1000 && !is(); i++) await Bun.sleep(10); expect(is()).toBe(true) }
/** ms, or -1 if it takes longer than `limit`. */
const within = async (limit: number, run: Promise<unknown>) => { const t = performance.now(); return Promise.race([run.then(() => Math.round(performance.now() - t)), Bun.sleep(limit).then(() => -1)]) }
const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }

type Compiler = { request: (cmd: string, p: any) => Promise<any> }
const METRICS = { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
/** `before` each of its jobs. */
const compiler = (before: (cmd: string) => unknown = () => {}): Compiler => ({
  request: async (cmd, p) => {
    await before(cmd)
    if (cmd === 'qa') return { ots: [], fontbakery: [] }
    if (cmd === 'metrics') return METRICS
    const name = 'static/x-Regular.ttf'
    await Bun.write(join(p.outDir, name), 'fuente')
    return { files: [{ name, path: join(p.outDir, name), bytes: 6, kind: 'ttf' }] }
  },
})
/** The routes over that compiler. `ask` names what it asks. */
const over = (worker: unknown) => {
  const app = createApp({ ...lab, releaser: createReleaser(lab.store, worker as never) })
  const call = async (path: string, body: object = {}, headers: Record<string, string> = {}, method = 'POST') => {
    const r = await app.request(`/api/projects/${path}`, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })
    return { status: r.status, body: (await r.json()) as any }
  }
  return { app, call, ask: (path: string, key: string) => call(path, {}, { 'Idempotency-Key': key }), stop: (path: string, key: string) => call(`${path}/stop`, { key }) }
}
/** Something that waits where it is told, and says that it got there. */
const gate = () => {
  const here = Promise.withResolvers<void>(), go = Promise.withResolvers<void>()
  return { here: here.promise, go: () => go.resolve(), wait: async () => { here.resolve(); await go.promise } }
}

beforeAll(async () => {
  root = await folder()
  lab = createLab({ root })
  stops.push(lab.stop)
})
afterAll(async () => { await Promise.all(stops.map((f) => f())); await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))) })

/** In the place of the compiler: it stays in the job that the file `stuck` names, and writes down its number. */
const SCRIPT = `import { existsSync, readFileSync, renameSync, writeFileSync, mkdirSync } from 'node:fs'
for await (const line of console) {
  const { id, cmd, payload: p } = JSON.parse(line), stuck = process.argv[2]
  if (existsSync(stuck) && readFileSync(stuck, 'utf8') === cmd) { writeFileSync(stuck + '.part', String(process.pid)); renameSync(stuck + '.part', stuck + '.pid'); await new Promise(() => setInterval(() => {}, 1000)) }
  const name = 'static/x-Regular.ttf', done = cmd === 'metrics' ? ${JSON.stringify(METRICS)} : { ots: [], fontbakery: [] }
  if (cmd === 'build_release') { mkdirSync(p.outDir + '/static', { recursive: true }); writeFileSync(p.outDir + '/' + name, 'fuente') }
  console.log(JSON.stringify({ id, ok: true, result: cmd === 'build_release' ? { files: [{ name, path: p.outDir + '/' + name, bytes: 6, kind: 'ttf' }] } : done }))
}`
/** `deaf`: it hears neither the end of its input nor a signal. */
const hanging = async (deaf = false) => {
  const dir = await folder(), script = join(dir, 'compiler.ts'), stuck = join(dir, 'stuck'), pid = `${stuck}.pid`
  await Bun.write(script, deaf ? `for (const name of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(name, () => {})\n${SCRIPT}` : SCRIPT)
  const worker = createWorker('batch', { cmd: [process.execPath, script, stuck] })
  stops.push(worker.stop)
  return {
    worker,
    stick: (job: string) => Bun.write(stuck, job),
    stuck: async () => { await until(() => existsSync(pid)); return Number(await readFile(pid, 'utf8')) },
    free: () => Promise.all([stuck, pid].map((f) => rm(f, { force: true }))),
  }
}

describe('while the compiler works', () => {
  test('its process and its locks are gone when the stop answers, its files right after, and the lab goes on', async () => {
    const batch = await hanging(), { call, ask, stop } = over(batch.worker)
    await lab.store.create('Colgada', 'colgada', oneWeight)
    for (const [i, [work, job, said]] of ([['release', 'build_release', /Se detuvo el release.*no se cambió ningún archivo/], ['qa', 'build_release', /Se detuvo el QA.*no hay resultado nuevo/], ['qa', 'qa', /El release que hizo antes de comprobarlo \(rev 0\) sí quedó/], ['release', 'metrics', /El release anterior \(rev 0\) sigue intacto/]] as const).entries()) {
      await batch.stick(job)
      const run = ask(`colgada/${work}`, `k${i}`), pid = await batch.stuck()
      const t = performance.now(), { body } = await stop(`colgada/${work}`, `k${i}`), ms = Math.round(performance.now() - t)
      expect([body, alive(pid), await builds('colgada')]).toEqual([{ stopped: true, message: expect.stringMatching(said), ...(i > 1 && { release: expect.objectContaining({ rev: 0 }) }) }, false, i > 1 ? ['build'] : []])
      console.log(`[measured] ${process.platform}: ${work} stopped in ${job}: ${ms} ms`)
      expect(ms).toBeLessThan(5000)
      expect(await run).toEqual({ status: 200, body })
      const lock = tryLock(lockOf(at('colgada'), '.release.lock'))
      expect([batch.worker.busy, typeof lock]).toEqual([false, 'object'])
      if (typeof lock === 'object') lock.free()
      await batch.free()
    }
    expect((await call('colgada/qa')).status).toBe(200)
    expect((await call('colgada', {}, {}, 'DELETE')).status).toBe(200)
  }, 60_000)

  test('what others asked of the same compiler is done: another typeface, and another release of this one', async () => {
    const batch = await hanging(), { ask, stop } = over(batch.worker)
    for (const id of ['una', 'otra']) await lab.store.create(id, id, oneWeight)
    await batch.stick('build_release')
    const first = ask('una/release', 'una-1')
    await batch.stuck()
    const second = ask('una/release', 'una-2'), other = ask('otra/release', 'otra-1')
    await until(() => existsSync(lockOf(at('otra'), '.release.lock')))
    await batch.free()
    expect((await stop('una/release', 'una-1')).body.stopped).toBe(true)
    expect((await first).body.stopped).toBe(true)
    for (const { status, body } of await Promise.all([second, other])) expect([status, body.stopped, body.files.length]).toEqual([200, undefined, 3])
  }, 60_000)

  test('one that waits for the compiler with another typeface is stopped at once, and that one goes on', async () => {
    const batch = await hanging(), { promise: waiting, resolve } = Promise.withResolvers<void>()
    let asked = 0
    const { ask, stop } = over({ request: (...a: Parameters<typeof batch.worker.request>) => { const run = batch.worker.request(...a); if (a[0] === 'build_release' && ++asked === 2) resolve(); return run } })
    for (const id of ['primero', 'segundo']) await lab.store.create(id, id, oneWeight)
    await batch.stick('build_release')
    const first = ask('primero/release', 'p1'), pid = await batch.stuck(), second = ask('segundo/release', 's1')
    await waiting
    const { body } = await stop('segundo/release', 's1')
    expect(body).toEqual({ stopped: true, message: expect.stringContaining('Se detuvo el release') })
    expect([(await second).body, alive(pid), await builds('segundo')]).toEqual([body, true, []])
    expect((await stop('primero/release', 'p1')).body.stopped).toBe(true)
    expect([(await first).body.stopped, alive(pid)]).toEqual([true, false])
  }, 60_000)
})

describe('with a compiler that does not listen', () => {
  test('it is ended by force, and nothing of the release stays', async () => {
    const batch = await hanging(true), { ask, stop } = over(batch.worker)
    await lab.store.create('Sorda', 'sorda', oneWeight)
    await batch.stick('build_release')
    const run = ask('sorda/release', 's'), pid = await batch.stuck(), { body } = await stop('sorda/release', 's')
    expect([body, alive(pid), await builds('sorda')]).toEqual([{ stopped: true, message: expect.stringContaining('Se detuvo el release') }, false, []])
    expect((await run).body).toEqual(body)
  }, 30_000)

  // Windows ends it with a program of its own, and here it is this process that is not allowed to
  test.skipIf(process.platform === 'win32')('that cannot be ended either, the answer does not say that it stopped', async () => {
    const batch = await hanging(true), { ask, stop } = over(batch.worker), { kill } = process
    await lab.store.create('Terca', 'terca', oneWeight)
    expect((await ask('terca/release', 'before')).status).toBe(200)
    await batch.stick('build_release')
    const run = ask('terca/release', 't'), pid = await batch.stuck()
    process.kill = ((to: number, name?: string | number) => { if (to === pid && name === 'SIGKILL') throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); return kill.call(process, to, name) }) as never
    try {
      const { body } = await stop('terca/release', 't')
      const said = 'No se pudo detener el proceso que hacía el trabajo (batch), y puede seguir en marcha. Si el ordenador va lento, reinícialo antes de repetirlo. El release anterior (rev 0) sigue intacto.'
      expect([body, alive(pid), await builds('terca')]).toEqual([{ stopped: false, message: said, release: expect.objectContaining({ rev: 0 }) }, true, ['build']])
      expect(await run).toEqual({ status: 503, body: { error: said, code: 'still-running', again: false, unended: true } })
    } finally {
      process.kill = kill
      if (alive(pid)) kill.call(process, pid, 'SIGKILL')
    }
  }, 30_000)
})

describe('while it waits', () => {
  test('its turn behind another of the same typeface: it answers at once, and the other goes on', async () => {
    const { here, go, wait } = gate(), { ask, stop } = over(compiler((cmd) => (cmd === 'build_release' ? wait() : undefined)))
    await lab.store.create('Cola', 'cola', oneWeight)
    const first = ask('cola/release', 'c1')
    await here
    for (const work of ['release', 'qa']) {
      const run = ask(`cola/${work}`, `c-${work}`)
      await Bun.sleep(50)
      const [ms, waited] = await Promise.all([within(2000, stop(`cola/${work}`, `c-${work}`)), within(2000, run)])
      expect([ms, waited]).not.toContain(-1)
      expect((await run).body).toEqual({ stopped: true, message: expect.stringContaining('Se detuvo el') })
    }
    go()
    expect((await first).body.files.length).toBe(3)
  }, 30_000)

  test.each([['.release.lock', 'the other lab that releases', 'candado-uno'], ['.build.lock', 'the other lab that uses the folder', 'candado-dos']] as const)('for %s, of %s', async (kind, _, id) => {
    const { promise: compiled, resolve } = Promise.withResolvers<void>(), { ask, stop } = over(compiler((cmd) => { if (cmd === 'metrics') resolve() }))
    await lab.store.create(id, id, oneWeight)
    await inBuild(at(id), async () => {})
    const lock = tryLock(lockOf(at(id), kind))
    if (typeof lock !== 'object') throw new Error('not locked')
    try {
      const run = ask(`${id}/release`, id)
      // drawn, compiled and waiting; the lock of releases is asked for before that
      await (kind === '.build.lock' ? compiled : Bun.sleep(300))
      await Bun.sleep(300)
      expect(await within(1000, stop(`${id}/release`, id))).not.toBe(-1)
      expect((await run).body).toEqual({ stopped: true, message: expect.stringContaining('Se detuvo el release') })
      expect(await builds(id)).toEqual([])
    } finally {
      lock.free()
    }
  }, 30_000)

  test('and what another program has open of it makes nobody wait: it goes when it is let go, and a lab that stops waits for that', async () => {
    const home = await folder(), own = createLab({ root: home }), dir = join(home, 'tomada'), { here, go, wait } = gate(), was = Object.getOwnPropertyDescriptor(process, 'platform')!, { rm: real } = disk
    stops.push(own.stop)
    await own.store.create('Tomada', 'tomada', oneWeight)
    await Bun.write(join(dir, 'build', 'release.json'), '{"rev":0,"paths":[]}')
    const r = createReleaser(own.store, compiler((cmd) => (cmd === 'metrics' ? wait() : undefined)) as never), run = r.release('tomada', 'k').catch((e) => e)
    await here
    // as Windows says it, for 700 ms
    let held = true
    disk.rm = (async (path: string, how: object) => { if (held && String(path).includes('build.next')) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return real(path, how) }) as typeof disk.rm
    Object.defineProperty(process, 'platform', { ...was, value: 'win32' })
    try {
      const said = r.stop('release', 'tomada', 'k'), t = performance.now()
      go()
      expect(await said).toMatchObject({ stopped: true, release: { rev: 0 } })
      expect(performance.now() - t).toBeLessThan(400)
      expect((await run).status).toBe(409)
      expect((['.release.lock', '.build.lock'] as const).map((kind) => { const lock = tryLock(lockOf(dir, kind)); if (typeof lock === 'object') lock.free(); return typeof lock })).toEqual(['object', 'object'])
      expect((await own.store.save(await own.store.get('tomada'), { author: 'designer', message: 'x' })).rev).toBe(1)
      const stopped = own.stop()
      expect(await within(200, stopped)).toBe(-1)
      held = false
      await stopped
      expect((await readdir(dir)).filter((f) => f.startsWith('build'))).toEqual(['build'])
    } finally { disk.rm = real; Object.defineProperty(process, 'platform', was) }
  }, 30_000)

  test('to know whether the features of the typeface are to blame for a failure: it is told at once too', async () => {
    const { here, go, wait } = gate(), worker = { request: async () => { throw new WorkerError('build_release: x') } }
    await lab.store.create('Culpa', 'culpa', oneWeight)
    const r = createReleaser(lab.store, worker as never, undefined, async () => { await wait(); return null }), run = r.release('culpa', 'k').catch((e) => e)
    await here
    try {
      expect(await within(2000, r.stop('release', 'culpa', 'k'))).toBeGreaterThanOrEqual(0)
      expect((await run).extra).toMatchObject({ stopped: true })
    } finally { go() }
  }, 30_000)

  test('to put right what is left of an old release: it is told at once too', async () => {
    const home = await folder(), own = createLab({ root: home }), dir = join(home, 'vieja'), was = Object.getOwnPropertyDescriptor(process, 'platform')!, { rm: real } = disk, { promise: here, resolve } = Promise.withResolvers<void>()
    stops.push(own.stop)
    await own.store.create('Vieja', 'vieja', oneWeight)
    await Bun.write(join(dir, 'build', 'release.json'), '{"rev":0,"paths":[]}')
    await mkdir(join(dir, 'build.prev'))
    let tries = 0
    disk.rm = (async (path: string, how: object) => { if (String(path).endsWith('build.prev')) { if (++tries === 14) resolve(); throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }) } return real(path, how) }) as typeof disk.rm
    Object.defineProperty(process, 'platform', { ...was, value: 'win32' })
    try {
      const r = createReleaser(own.store, compiler() as never), run = r.release('vieja', 'k').catch((e) => e)
      // the next wait is of 640 ms, and the one after of 1280
      await here
      const t = performance.now()
      expect(await r.stop('release', 'vieja', 'k')).toMatchObject({ stopped: true, release: { rev: 0 } })
      expect(performance.now() - t).toBeLessThan(300)
      expect((await run).status).toBe(409)
    } finally { disk.rm = real; Object.defineProperty(process, 'platform', was) }
  }, 30_000)

  test('for its letters to be drawn: nothing is compiled, and what others drew there is answered', async () => {
    let asked = 0
    const { ask, stop } = over(compiler(() => void asked++))
    const p = await lab.store.create('Dibujo', 'dibujo'), run = ask('dibujo/release', 'd1')
    await Bun.sleep(50)
    const checks = checksOf(p)
    expect((await stop('dibujo/release', 'd1')).body.stopped).toBe(true)
    expect([(await run).body.stopped, asked]).toEqual([true, 0])
    expect(await checks).toBeArray()
  }, 60_000)
})

test('what is not the compiler of releases goes on: a preview, and a piece being exported there', async () => {
  const batch = await hanging(), { app, ask, stop } = over(batch.worker), { here, go, wait } = gate()
  await lab.store.create('Vecina', 'vecina', oneWeight)
  await batch.stick('build_release')
  const run = ask('vecina/release', 'v1')
  await batch.stuck()
  const preview = app.request('/api/projects/vecina/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  const piece = inBuild(at('vecina'), async (build) => { await wait(); await Bun.write(join(build, 'lettering', 'logo.svg'), '<svg/>') })
  await here
  expect((await stop('vecina/release', 'v1')).body.stopped).toBe(true)
  go()
  await piece
  expect([(await run).body.stopped, (await preview).status, await readFile(at('vecina', 'build', 'lettering', 'logo.svg'), 'utf8')]).toEqual([true, 200, '<svg/>'])
}, 60_000)

describe('no wait for the disk keeps a stop from answering', () => {
  type Call = 'open' | 'stat' | 'list' | 'mkdir' | 'rm' | 'json' | 'read'
  /** The first `call` for a path that `is` does not come back until `go`. */
  const stuck = (call: Call, is: (path: string) => boolean) => {
    const { here, go, wait } = gate(), real = disk[call] as (path: string, ...rest: unknown[]) => Promise<unknown>
    let met = false
    Object.assign(disk, { [call]: async (path: string, ...rest: unknown[]) => { if (!met && is(String(path).replaceAll('\\', '/'))) { met = true; await wait() } return real(path, ...rest) } })
    return { here, go, back: () => { go(); Object.assign(disk, { [call]: real }) } }
  }
  /** A lab with a typeface and its release, and what a cut one left if `old`. */
  const own = async (old = false) => {
    const home = await folder(), lab = createLab({ root: home }), dir = join(home, 'lenta')
    stops.push(lab.stop)
    await lab.store.create('Lenta', 'lenta', oneWeight)
    await createReleaser(lab.store, compiler() as never).release('lenta')
    if (old) await Bun.write(join(dir, 'build.next-old', 'x'), 'x')
    const locks = () => (['.release.lock', '.build.lock'] as const).map((kind) => { const lock = tryLock(lockOf(dir, kind)); if (typeof lock === 'object') lock.free(); return typeof lock })
    return { lab, dir, locks, made: async () => (await readdir(dir)).filter((f) => f.startsWith('build')).sort() }
  }
  const next = '/lenta/build\\.next-[0-9a-f]{8}'
  const both: [string, Call, RegExp][] = [
    ['the document is read', 'json', /\/lenta\/project\.json$/],
    ['the other half is looked for', 'json', /\/lenta\/pair\.json$/],
    ['the folder of the locks is made', 'mkdir', /\/\.locks$/],
    ['it looks whether the typeface is there still', 'stat', /\/lenta$/],
    ['it looks for what a cut one left', 'stat', /\/lenta\/build\.prev$/],
  ]
  const places: ['release' | 'qa', string, Call, RegExp][] = [
    ...both.flatMap((x) => [['release', ...x], ['qa', ...x]] as ['release' | 'qa', string, Call, RegExp][]),
    ['release', 'what others left is listed', 'list', /\/lenta$/],
    ['release', 'what others left is erased', 'rm', /build\.next-old$/],
    ['release', 'its folder is made', 'mkdir', new RegExp(`${next}$`)],
    ['release', 'its styles are written', 'open', new RegExp(`${next}/fonts\\.css`)],
    ['release', 'its own file is written', 'open', new RegExp(`${next}/release\\.json.*tmp$`)],
    ['release', 'its files are measured', 'stat', new RegExp(`${next}/static/x-Regular\\.ttf$`)],
    ['release', 'its files are listed', 'list', new RegExp(`${next}/static$`)],
    ['release', 'a font goes down to the disk', 'open', new RegExp(`${next}/static/x-Regular\\.ttf$`)],
    ['release', 'it looks for the one before', 'stat', /\/lenta\/build$/],
    ['qa', 'the release is read', 'read', /\/lenta\/build\/release\.json$/],
  ]
  test.each(places)('a %s, while %s', async (work, _, call, path) => {
    const old = call === 'rm', { lab, dir, locks, made } = await own(old), before = await readFile(join(dir, 'build', 'release.json'), 'utf8'), s = stuck(call, (p) => path.test(p)), { open } = disk
    let begun = 0
    try {
      const r = createReleaser(lab.store, compiler() as never), run = r[work]('lenta', 'k').catch((e) => e)
      await Promise.race([s.here, run.then((x) => { throw new Error(`it never got there: ${JSON.stringify(x)}`) })])
      disk.open = (async (...a: Parameters<typeof open>) => { if (String(a[0]).includes('build.next')) begun++; return open(...a) }) as typeof open
      const said = r.stop(work, 'lenta', 'k')
      expect(await within(1000, said)).not.toBe(-1)
      expect(await said).toMatchObject({ stopped: true, release: { rev: 0 } })
      expect([(await run).status, locks()]).toEqual([409, ['object', 'object']])
      // what cannot be cut is counted: a lab that stops waits for it
      const over = lab.stop()
      if (/build\.next/.test(path.source)) expect(await within(100, over)).toBe(-1)
      s.go()
      await over
      expect([await made(), await readFile(join(dir, 'build', 'release.json'), 'utf8')]).toEqual([['build'], before])
      expect(begun).toBe(0)
    } finally { s.back(); disk.open = open }
  }, 30_000)

  test('what is left of it is erased, and that is not waited for either', async () => {
    const { lab, locks, made } = await own(), { here, go, wait } = gate(), s = stuck('rm', (p) => p.includes('build.next'))
    try {
      const r = createReleaser(lab.store, compiler((cmd) => (cmd === 'metrics' ? wait() : undefined)) as never), run = r.release('lenta', 'k').catch((e) => e)
      await here
      const said = r.stop('release', 'lenta', 'k')
      go()
      expect(await within(1000, said)).not.toBe(-1)
      expect([(await said).stopped, (await run).status, locks()]).toEqual([true, 409, ['object', 'object']])
      s.go()
      await lab.stop()
      expect(await made()).toEqual(['build'])
    } finally { s.back() }
  }, 30_000)

  test('a typeface that is deleted meanwhile does not come back with what was under way', async () => {
    const { lab, dir } = await own(), s = stuck('mkdir', (p) => p.includes('build.next'))
    try {
      const r = createReleaser(lab.store, compiler() as never), run = r.release('lenta', 'k').catch((e) => e)
      await s.here
      await r.stop('release', 'lenta', 'k')
      const gone = lab.store.remove('lenta')
      expect(await within(100, gone)).toBe(-1)
      s.go()
      await Promise.all([gone, run])
      await lab.stop()
      expect(existsSync(dir)).toBe(false)
    } finally { s.back() }
  }, 30_000)

  test('one that never ends keeps only its own typeface from being deleted: others are created and brought back', async () => {
    const { lab, dir } = await own(), s = stuck('mkdir', (p) => p.includes('build.next'))
    try {
      const { entry } = await lab.store.create('Otra', 'otra', oneWeight).then(() => lab.store.remove('otra'))
      const r = createReleaser(lab.store, compiler() as never), run = r.release('lenta', 'k').catch((e) => e)
      await s.here
      await r.stop('release', 'lenta', 'k')
      const gone = lab.store.remove('lenta')
      expect(await within(100, gone)).toBe(-1)
      expect(await within(2000, Promise.all([lab.store.create('Nueva', 'nueva', oneWeight), lab.store.recover(entry)]))).not.toBe(-1)
      expect(existsSync(join(dir, 'project.json'))).toBe(true)
      s.go()
      expect((await gone).id).toBe('lenta')
      await run
      expect(existsSync(dir)).toBe(false)
    } finally { s.back() }
  }, 30_000)

  test.each([
    ['its folder was made', 'mkdir', /\/lenta\/build\.next-[^/]*$/],
    ['its styles were written', 'stat', /\/lenta\/build\.next-[^/]*\/fonts\.css$/],
    ['its own file was written', 'stat', /\/lenta\/build\.next-[^/]*\/release\.json$/],
  ] as [string, Call, RegExp][])('a typeface that another lab deletes while %s comes back under its own id, and no empty folder does', async (_, call, path) => {
    const { lab, dir } = await own(), other = createLab({ root: join(dir, '..') }), s = stuck(call, (p) => path.test(p))
    stops.push(other.stop)
    try {
      const r = createReleaser(lab.store, compiler() as never), run = r.release('lenta', 'k').catch((e) => e)
      await s.here
      expect((await r.stop('release', 'lenta', 'k')).stopped).toBe(true)
      const { entry } = await other.store.remove('lenta')
      s.go()
      await run
      await lab.stop()
      expect(existsSync(dir)).toBe(false)
      expect((await other.store.recover(entry)).id).toBe('lenta')
    } finally { s.back() }
  }, 30_000)

  test('its turn behind a piece that this lab is exporting there', async () => {
    const { lab, dir, made } = await own(), { here, go, wait } = gate(), compiled = gate(), piece = inBuild(dir, wait)
    await here
    const r = createReleaser(lab.store, compiler((cmd) => { if (cmd === 'metrics') { compiled.go(); void compiled.wait() } }) as never), run = r.release('lenta', 'k').catch((e) => e)
    await compiled.here
    await Bun.sleep(200)
    try {
      expect(await within(1000, r.stop('release', 'lenta', 'k'))).not.toBe(-1)
      expect((await run).status).toBe(409)
    } finally { go() }
    await piece
    await lab.stop()
    expect(await made()).toEqual(['build'])
  }, 30_000)

  test('the first move of the change, that another program refuses: nothing had moved, and nothing does', async () => {
    const { lab, dir, made } = await own(), before = await readFile(join(dir, 'build', 'release.json'), 'utf8'), { move } = disk, refused = gate()
    let tries = 0
    disk.move = async (from, to) => { if (String(from).endsWith('build')) { if (++tries === 4) void refused.wait(); throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }) } return move(from, to) }
    try {
      const r = createReleaser(lab.store, compiler() as never), run = r.release('lenta', 'k').catch((e) => e)
      // the next wait is of 800 ms, and the one after of 1600
      await refused.here
      expect(await within(500, r.stop('release', 'lenta', 'k'))).not.toBe(-1)
      expect([(await run).status, tries]).toEqual([409, 4])
      await lab.stop()
      expect([await made(), await readFile(join(dir, 'build', 'release.json'), 'utf8')]).toEqual([['build'], before])
    } finally { disk.move = move }
  }, 30_000)
})

describe('in its last steps the answer is what really happened', () => {
  type Step = 'metrics' | 'release written' | 'release in place' | 'release not in place' | 'qa' | 'result in place'
  /** The work waits at `step`, is stopped there and goes on. */
  const stopAt = async (id: string, work: 'release' | 'qa', step: Step) => {
    const { here, go, wait } = gate(), { move, open } = disk, key = crypto.randomUUID()
    const { ask, stop } = over(compiler((cmd) => (cmd === step ? wait() : undefined)))
    disk.move = async (from, to) => {
      if (step.endsWith('in place') && step.startsWith('release') && String(from).includes('build.next')) {
        await wait()
        if (step === 'release not in place') throw Object.assign(new Error('EIO'), { code: 'EIO' })
      }
      return move(from, to)
    }
    disk.open = (async (path: string, ...rest: any[]) => { if ((step === 'result in place' && String(path).includes('qa.json')) || (step === 'release written' && /build\.next.*release\.json/.test(String(path)))) await wait(); return (open as any)(path, ...rest) }) as never
    try {
      const run = ask(`${id}/${work}`, key)
      // one that ends before is seen below
      await Promise.race([here, run])
      const said = stop(`${id}/${work}`, key)
      await Bun.sleep(30)
      go()
      const answers = { stop: (await said).body, run: await run }
      // asked again, it says the same
      expect((await stop(`${id}/${work}`, key)).body).toEqual(answers.stop)
      return { ...answers, there: await revOf(id), checked: existsSync(at(id, 'build', 'qa.json')) }
    } finally {
      Object.assign(disk, { move, open })
    }
  }
  let ids: string[]
  beforeAll(async () => {
    for (const name of ['Sola', 'Pareja']) await lab.store.create(name, name.toLowerCase(), oneWeight)
    ids = ['sola', 'pareja', (await lab.store.createItalic('pareja')).id]
  })
  const rev = (n: number) => expect.objectContaining({ rev: n }), both = (body: object) => ({ stop: body, run: { status: 200, body } })
  const stopped = (n: number, said: string) => both({ stopped: true, message: expect.stringContaining(said), release: rev(n) })
  const late = (n: number, message: string) => ({ stopped: false, message, release: rev(n) })
  /** What the stop says, what whoever waits gets, the release that is there and whether it was checked: `was` is the previous release, `now` the new one. */
  const cases: [string, 'release' | 'qa', Step, (was: number, now: number) => object][] = [
    ['a release, in time: the previous one stays', 'release', 'metrics', (was) => ({ ...stopped(was, `no se cambió ningún archivo. Puedes repetirlo cuando quieras. El release anterior (rev ${was}) sigue intacto.`), there: was, checked: false })],
    ['a release that only lacks taking its place: the previous one stays', 'release', 'release written', (was) => ({ ...stopped(was, `El release anterior (rev ${was}) sigue intacto.`), there: was, checked: false })],
    ['a release, too late: the new one is there', 'release', 'release in place', (_, now) => ({ stop: late(now, 'La orden de detenerlo llegó tarde: el release se terminó.'), run: { status: 200, body: expect.objectContaining({ rev: now, css: expect.any(String) }) }, there: now, checked: false })],
    ['a release that failed by itself: its own error, and the previous one stays', 'release', 'release not in place', (was) => ({ stop: late(was, 'No hizo falta detenerlo: falló por su cuenta. Su propio aviso dice por qué.'), run: { status: 500, body: { error: expect.stringContaining('El release no se terminó'), code: 'work-failed', again: false } }, there: was, checked: false })],
    ['a QA, while it makes its release: the previous one stays', 'qa', 'metrics', (was) => ({ ...stopped(was, 'Se detuvo el QA antes de terminar: no hay resultado nuevo. Puedes repetirlo cuando quieras.'), there: was, checked: false })],
    ['a QA, as its release takes its place: no result, and that release is there', 'qa', 'release in place', (_, now) => ({ ...stopped(now, `El release que hizo antes de comprobarlo (rev ${now}) sí quedó.`), there: now, checked: false })],
    ['a QA that only lacks saving its result: no result, and its release is there', 'qa', 'qa', (_, now) => ({ ...stopped(now, `(rev ${now}) sí quedó.`), there: now, checked: false })],
    ['a QA, too late: its result is there', 'qa', 'result in place', (_, now) => ({ stop: late(now, 'La orden de detenerlo llegó tarde: el QA se terminó.'), run: { status: 200, body: expect.objectContaining({ rev: now, ots: [] }) }, there: now, checked: true })],
  ]
  // on its own, and for an upright and its italic asked from either half
  for (const [name, work, step, then] of cases) test(name, async () => {
    for (const id of ids) {
      const p = await lab.store.get(id), now = (await lab.store.save(p, { author: 'designer', message: 'x' })).rev
      await rm(at(id, 'build'), { recursive: true, force: true })
      await Bun.write(at(id, 'build', 'static', 'vieja.ttf'), 'fuente')
      await Bun.write(at(id, 'build', 'release.json'), JSON.stringify({ rev: p.rev, paths: [], files: [{ name: 'static/vieja.ttf', bytes: 6 }] }))
      expect(await stopAt(id, work, step)).toEqual(then(p.rev, now) as never)
      expect(await builds(id)).toEqual(['build'])
    }
  }, 60_000)
})

test('whoever waited for a QA that was stopped hears which is the last that finished', async () => {
  const here = Promise.withResolvers<void>()
  // it works until the stop reaches it
  const { ask, stop } = over({ request: (_cmd: string, _p: unknown, _ms: unknown, signal: AbortSignal) => new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason), { once: true }); here.resolve() }) })
  await lab.store.create('Antigua', 'antigua', oneWeight)
  await Bun.write(at('antigua', 'build', 'qa.json'), JSON.stringify({ rev: 7, mark: 'm7', ots: [], fontbakery: [] }))
  const run = ask('antigua/qa', 'a1')
  await here.promise
  expect((await stop('antigua/qa', 'a1')).body.stopped).toBe(true)
  expect((await run).body).toMatchObject({ stopped: true, kept: { rev: 7, mark: 'm7' } })
}, 30_000)

test('it stops only what it names, and says so when there is nothing with that name', async () => {
  const { here, go, wait } = gate(), { call, ask, stop } = over(compiler((cmd) => (cmd === 'build_release' ? wait() : undefined)))
  for (const id of ['nombre', 'ajena']) await lab.store.create(id, id, oneWeight)
  const run = ask('nombre/release', 'n1')
  await here
  const none = { status: 200, body: { stopped: false, message: 'No hay nada que detener: ese trabajo no está en marcha en este laboratorio.' } }
  // another name, another kind of work, another typeface
  for (const [path, key] of [['nombre/release', 'n2'], ['nombre/qa', 'n1'], ['ajena/release', 'n1']]) expect(await stop(path, key)).toEqual(none)
  for (const body of [{}, { key: '' }, { key: 1 }]) expect((await call('nombre/release/stop', body)).status).toBe(400)
  expect((await stop('nadie/release', 'n1')).status).toBe(404)
  go()
  expect((await run).body.files.length).toBe(3)
  expect((await createApp(lab, { readOnly: true }).request('/api/projects/nombre/release/stop', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"key":"n1"}' })).status).toBe(403)
}, 30_000)

test('a page that closes or loses the connection does not stop it', async () => {
  const { here, go, wait } = gate(), { app } = over(compiler((cmd) => (cmd === 'build_release' ? wait() : undefined)))
  await lab.store.create('Cerrada', 'cerrada', oneWeight)
  const server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: app.fetch }), page = new AbortController()
  try {
    const run = fetch(`http://127.0.0.1:${server.port}/api/projects/cerrada/release`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: page.signal }).then(() => 'answered', () => 'gone')
    await here
    page.abort()
    expect(await run).toBe('gone')
    await Bun.sleep(100)
    go()
    await until(() => existsSync(at('cerrada', 'build', 'release.json')))
  } finally {
    await server.stop(true)
  }
}, 30_000)

describe('a lab that is stopped answers when nothing of it is left', () => {
  const own = async () => { const at = await folder(), lab = createLab({ root: at }); stops.push(lab.stop); await lab.store.create('Última', 'ultima', oneWeight); return { lab, dir: join(at, 'ultima') } }
  const locks = (dir: string) => (['.release.lock', '.build.lock'] as const).map((kind) => { const lock = tryLock(lockOf(dir, kind)); if (typeof lock === 'object') lock.free(); return typeof lock === 'object' ? 'free' : lock })
  /** A release that waits as it takes its place, with both of its locks. */
  const takingPlace = async (lab: ReturnType<typeof createLab>) => {
    const { here, go, wait } = gate(), { move } = disk
    disk.move = async (from, to) => { if (String(from).includes('build.next')) await wait(); return move(from, to) }
    const run = createReleaser(lab.store, compiler() as never).release('ultima')
    await here
    return { run, go, back: () => { go(); disk.move = move } }
  }

  test('a release that is taking its place is waited for, with its locks', async () => {
    const { lab, dir } = await own(), { run, go, back } = await takingPlace(lab)
    try {
      const stopped = lab.stop()
      expect([await within(300, stopped), locks(dir)]).toEqual([-1, ['busy', 'busy']])
      go()
      await stopped
      expect([locks(dir), existsSync(join(dir, 'build', 'release.json'))]).toEqual([['free', 'free'], true])
      expect((await run).files.length).toBe(3)
    } finally { back() }
  }, 30_000)

  test('one that is being drawn is told to end, as when the designer stops it', async () => {
    const { lab, dir } = await own(), run = lab.releaser.release('ultima').catch((e) => e)
    await until(() => locks(dir)[0] === 'busy')
    expect(await within(LEAVING.ms, lab.stop())).not.toBe(-1)
    expect([locks(dir), (await readdir(dir)).filter((f) => f.startsWith('build')), await run]).toEqual([['free', 'free'], [], expect.objectContaining({ status: 409, extra: { stopped: true, release: undefined } })])
  }, 30_000)

  test('a save that began is finished', async () => {
    const { lab, dir } = await own(), { here, go, wait } = gate(), { rename } = disk
    disk.rename = async (from, to) => { if (to === join(dir, 'project.json')) await wait(); return rename(from, to) }
    try {
      const saved = lab.store.save(await lab.store.get('ultima'), { author: 'designer', message: 'x' })
      await here
      const stopped = lab.stop()
      expect(await within(200, stopped)).toBe(-1)
      go()
      await stopped
      expect(JSON.parse(await readFile(join(dir, 'project.json'), 'utf8')).rev).toBe((await saved).rev)
    } finally { go(); disk.rename = rename }
  }, 30_000)

  test('what does not end is not waited for without a limit, and the log says what it was', async () => {
    const { lab } = await own(), { ms } = LEAVING, said = spyOn(console, 'warn').mockImplementation(() => {}), { run, back } = await takingPlace(lab)
    LEAVING.ms = 200
    try {
      expect(await within(5000, lab.stop())).toBeGreaterThanOrEqual(190)
      expect(said.mock.calls).toEqual([['[font-lab] stopped without waiting any longer for the work under way: ultima']])
    } finally { LEAVING.ms = ms; said.mockRestore(); back(); await run }
  }, 30_000)
})
