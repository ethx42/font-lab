import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { chmod, mkdtemp, readFile, readdir, rename, rm, truncate } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { createReleaser } from './release'
import { createWorker, WorkerError } from './worker'

/** A release takes the place of the previous one only when it is whole, wherever it stops and whoever else works in the folder. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const labs: { stop: () => void }[] = [], dirs: string[] = []
const at = (...p: string[]) => join(root, ...p)
const folder = async () => { const d = await mkdtemp(join(tmpdir(), 'fontlab-builds-')); dirs.push(d); return d }
const builds = async (dir: string) => (await readdir(dir)).filter((f) => f.startsWith('build')).sort()
const failed = (run: Promise<unknown>) => run.then(() => { throw new Error('it was released') }, (e) => ({ status: e.status, message: e.message as string }))
const KEPT = /no se terminó.*El release anterior \(rev 0\) sigue intacto/

beforeAll(async () => {
  root = await folder()
  lab = createLab({ root })
  labs.push(lab)
  app = createApp(lab)
})
afterAll(async () => { labs.forEach((l) => l.stop()); await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))) })

type Compiler = { request: (cmd: string, p: any) => Promise<any> }
/** It writes one file per half of the family; `fail` breaks it at that one. */
const compiler = (state: { fail?: number; built: number } = { built: 0 }): Compiler => ({
  request: async (cmd, p) => {
    if (cmd === 'metrics') return { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
    if (++state.built === state.fail) throw new Error('boom')
    const name = `static/${state.built}-Regular.ttf`
    await Bun.write(join(p.outDir, name), `half ${state.built}`)
    return { files: [{ name, path: join(p.outDir, name), bytes: 6, kind: 'ttf' }] }
  },
})
const releaser = (worker: Compiler, on = lab) => async (id: string) => createReleaser(on.store, worker as never).release(await on.store.get(id))

describe('a release that fails', () => {
  test('leaves the previous one whole, for an upright with its italic too, and says so', async () => {
    await lab.store.create('Familia', 'familia')
    const italic = await lab.store.createItalic('familia'), state: { fail?: number; built: number } = { built: 0 }, release = releaser(compiler(state))
    const files = async () => (await Promise.all((await readdir(at('familia', 'build'), { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map(async (f) => [f.name, Bun.hash(await readFile(join(f.parentPath, f.name)))]))).sort()
    expect([(await release('familia')).companion?.id, state.built]).toEqual([italic.id, 2])
    await Bun.write(at('familia', 'build', 'lettering', 'logo.svg'), '<svg/>')
    const before = await files()
    // the paths its QA reads are those of its final place
    for (const path of JSON.parse(await readFile(at('familia', 'build', 'release.json'), 'utf8')).paths) expect(existsSync(path)).toBe(true)
    // the upright breaks, then the italic
    for (const [built, fail] of [[2, 3], [3, 5]]) {
      Object.assign(state, { built, fail })
      expect(await failed(release('familia'))).toEqual({ status: 500, message: expect.stringMatching(KEPT) })
      expect(await files()).toEqual(before)
    }
    expect(await builds(at('familia'))).toEqual(['build'])
    state.fail = undefined
    await release('familia')
    expect(await files()).not.toEqual(before)
    // what was exported beside it stays
    expect(await readFile(at('familia', 'build', 'lettering', 'logo.svg'), 'utf8')).toBe('<svg/>')
  }, 60_000)

  test('with no previous one it promises none', async () => {
    await lab.store.create('Primera', 'primera')
    const { message } = await failed(releaser(compiler({ built: 0, fail: 1 }))('primera'))
    expect(message).toMatch(/no se terminó/)
    expect(message).not.toContain('anterior')
    expect(await builds(at('primera'))).toEqual([])
  }, 30_000)

  test('one with a file missing or cut short does not take the place of the previous one', async () => {
    await lab.store.create('Entera', 'entera')
    const worker = compiler()
    let harm = async (_: string) => {}
    // the harm comes once the compiler has done its part
    const release = releaser({ request: async (cmd, p) => { const r = await worker.request(cmd, p); if (cmd === 'metrics') await harm(p.paths[0]); return r } })
    await release('entera')
    const before = await readFile(at('entera', 'build', 'release.json'), 'utf8')
    for (const how of [(f: string) => rm(f), (f: string) => truncate(f, 3), (f: string) => rm(join(f, '..', '..'), { recursive: true })]) {
      harm = async (f) => { if (f.includes('build.next')) await how(f) }
      expect(await failed(release('entera'))).toEqual({ status: 500, message: expect.stringMatching(KEPT) })
      expect([await readFile(at('entera', 'build', 'release.json'), 'utf8'), await readFile(at('entera', 'build', 'static', '1-Regular.ttf'), 'utf8')]).toEqual([before, 'half 1'])
    }
  }, 60_000)

  test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('in a folder that cannot be written, says so and what to do', async () => {
    await lab.store.create('Cerrada', 'cerrada')
    const release = releaser(compiler())
    await release('cerrada')
    for (const locks of ['kept', 'gone']) {
      if (locks === 'gone') for (const f of await readdir(at('cerrada'))) if (f.endsWith('.lock')) await rm(at('cerrada', f))
      await chmod(at('cerrada'), 0o555)
      const e = await failed(release('cerrada')).finally(() => chmod(at('cerrada'), 0o755))
      expect(e).toEqual({ status: 500, message: 'El release no se terminó: el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («cerrada», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo. El release anterior (rev 0) sigue intacto.' })
    }
  }, 30_000)

  test('the compiler running out of disk, or of permission, is not blamed on the design', async () => {
    await lab.store.create('Llena', 'llena')
    const said = async (error: string) => (await failed(releaser({ request: async () => { throw new WorkerError(`build_release: ${error}`) } })('llena'))).message
    expect(await said("OSError: [Errno 28] No space left on device: '/x/a.ttf'")).toBe('El release no se terminó: el disco está lleno. Libera espacio y vuelve a intentarlo.')
    expect(await said("PermissionError: [Errno 13] Permission denied: '/x/a.ttf'")).toMatch(/no tiene permiso para escribir.*«llena»/)
    expect(await said('ValueError: bad outline')).toMatch(/el compilador falló.*deshaz el último cambio/)
  }, 30_000)
})

describe('a cut in the middle of the change', () => {
  test('is read where it is, and put right by whoever writes there next or by the next start', async () => {
    await lab.store.create('Cambio', 'cambio')
    const get = async (on = app) => (await on.request('/files/cambio/build/fonts.css')).text(), before = await readdir(at('cambio'))
    await Bun.write(at('cambio', 'build', 'fonts.css'), 'old')
    // between the two steps: the old one is out and the new one is not in. The read-only lab reads it too, and writes nothing
    await rename(at('cambio', 'build'), at('cambio', 'build.prev'))
    await Bun.write(at('cambio', 'build.next-1', 'fonts.css'), 'new')
    expect([await get(), await get(createApp(lab, { readOnly: true }))]).toEqual(['old', 'old'])
    expect((await readdir(at('cambio'))).sort()).toEqual([...before, 'build.next-1', 'build.prev'].sort())
    await lab.releaser.settle()
    expect([await builds(at('cambio')), await readFile(at('cambio', 'build', 'fonts.css'), 'utf8')]).toEqual([['build'], 'old'])
    // after the second: only the leftovers go, and the piece exported beside the old one is kept
    await Bun.write(at('cambio', 'build.prev', 'fonts.css'), 'older')
    await Bun.write(at('cambio', 'build.prev', 'lettering', 'logo.svg'), '<svg/>')
    expect(await get()).toBe('old')
    await lab.releaser.settle()
    expect([await builds(at('cambio')), await get(), await readFile(at('cambio', 'build', 'lettering', 'logo.svg'), 'utf8')]).toEqual([['build'], 'old', '<svg/>'])
  }, 30_000)
})

describe('two labs on the same folder', () => {
  test('one leaves alone the release the other is making, and says so if asked for its own', async () => {
    await lab.store.create('Dos labs', 'dos-labs')
    const other = createLab({ root }), inside = Promise.withResolvers<void>(), go = Promise.withResolvers<void>(), worker = compiler()
    labs.push(other)
    const run = releaser({ request: async (cmd, p) => { const r = await worker.request(cmd, p); if (cmd === 'build_release') inside.resolve(), await go.promise; return r } })('dos-labs')
    await inside.promise
    const mine = await builds(at('dos-labs'))
    await other.releaser.settle()
    expect([mine.length, await builds(at('dos-labs'))]).toEqual([1, mine])
    expect(await failed(releaser(compiler(), other)('dos-labs'))).toEqual({ status: 409, message: expect.stringMatching(/Otro laboratorio.*release.*Espera/) })
    go.resolve()
    expect((await run).files.length).toBe(3)
    expect([await builds(at('dos-labs')), await readFile(at('dos-labs', 'build', 'static', '1-Regular.ttf'), 'utf8')]).toEqual([['build'], 'half 1'])
  }, 60_000)

  /** A server of its own process. `json` waits until it answers. */
  const start = (port: number, dir: string) => {
    const proc = Bun.spawn([process.execPath, '--no-env-file', join(import.meta.dir, 'index.ts')], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), FONTLAB_PROJECTS_DIR: dir }, stdout: 'ignore', stderr: 'inherit' })
    const json = async (method: string, path: string, body?: unknown) => {
      for (;;) {
        try {
          const r = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) })
          return { status: r.status, body: (await r.json()) as any }
        } catch (e) {
          if (proc.exitCode !== null || proc.killed) throw e
          await Bun.sleep(50)
        }
      }
    }
    return { proc, json, stop: () => (proc.kill(), proc.exited) }
  }
  const port = async () => { const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => new Response('') }), p = s.port!; await s.stop(true); return p }

  test('a second server that starts in the middle of a release touches nothing, and what a killed one left goes', async () => {
    const dir = await folder(), home = join(dir, 'demo'), first = start(await port(), dir), started = [first]
    const left = async () => (await builds(home)).filter((f) => f !== 'build'), begun = async () => { while (!(await left()).length) await Bun.sleep(5) }
    try {
      await first.json('GET', '/api/projects')
      const run = first.json('POST', '/api/projects/demo/release', {})
      await begun()
      const second = start(await port(), dir)
      started.push(second)
      expect((await second.json('GET', '/api/projects')).body.length).toBe(1)
      const { status, body } = await run
      expect([status, body.files.length > 10]).toEqual([200, true])
      for (const f of body.files) expect([f.name, Bun.file(join(home, 'build', f.name)).size]).toEqual([f.name, f.bytes])
      await second.stop()
      const good = await readFile(join(home, 'build', 'release.json'), 'utf8'), cut = first.json('POST', '/api/projects/demo/release', {}).catch(() => {})
      await begun()
      first.proc.kill(9)
      await first.proc.exited
      await cut
      expect([(await left()).length, await readFile(join(home, 'build', 'release.json'), 'utf8')]).toEqual([1, good])
      const third = start(await port(), dir)
      started.push(third)
      await third.json('GET', '/api/projects')
      while ((await left()).length) await Bun.sleep(20)
      expect(await readFile(join(home, 'build', 'release.json'), 'utf8')).toBe(good)
      expect((await third.json('POST', '/api/projects/demo/release', {})).status).toBe(200)
    } finally {
      await Promise.all(started.map((s) => s.stop()))
    }
  }, 180_000)
})

describe('one that hangs', () => {
  /** In the place of the compiler: it writes down its number, and stays in the job that `stuck` names. */
  const SCRIPT = `import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
for await (const line of console) {
  const { id, cmd, payload: p } = JSON.parse(line), stuck = process.argv[2]
  if (existsSync(stuck) && readFileSync(stuck, 'utf8') === cmd) { writeFileSync(stuck + '.pid', String(process.pid)); await new Promise(() => setInterval(() => {}, 1000)) }
  const name = 'static/x-Regular.ttf', done = cmd === 'metrics' ? { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] } : { ots: [], fontbakery: [] }
  if (cmd === 'build_release') { mkdirSync(p.outDir + '/static', { recursive: true }); writeFileSync(p.outDir + '/' + name, 'fuente') }
  console.log(JSON.stringify({ id, ok: true, result: cmd === 'build_release' ? { files: [{ name, path: p.outDir + '/' + name, bytes: 6, kind: 'ttf' }] } : done }))
}`
  const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch { return false } }
  const until = async (is: () => boolean) => { for (let i = 0; i < 500 && !is(); i++) await Bun.sleep(20); expect(is()).toBe(true) }

  test('is stopped by the designer, with its process, and the lab goes on', async () => {
    const dir = await folder(), script = join(dir, 'compiler.ts'), stuck = join(dir, 'stuck'), pid = `${stuck}.pid`
    await Bun.write(script, SCRIPT)
    const batch = createWorker('batch', { cmd: [process.execPath, script, stuck] }), mine = createApp({ ...lab, batch, releaser: createReleaser(lab.store, batch) })
    labs.push(batch)
    const call = async (path: string, method = 'POST') => { const r = await mine.request(`/api/projects/colgada${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: '{}' }); return { status: r.status, body: (await r.json()) as any } }
    await lab.store.create('Colgada', 'colgada')
    for (const [work, job, said] of [['release', 'build_release', /Se detuvo el release.*no se cambió ningún archivo/], ['qa', 'build_release', /Se detuvo el QA/], ['qa', 'qa', /Se detuvo el QA/]] as const) {
      await Bun.write(stuck, job)
      const run = call(`/${work}`)
      await until(() => existsSync(pid))
      const number = Number(await readFile(pid, 'utf8'))
      // the other kind is not what is running
      expect((await call(`/${work === 'qa' ? 'release' : 'qa'}/stop`)).body).toEqual({ stopped: false })
      expect((await call(`/${work}/stop`)).body).toEqual({ stopped: true, error: expect.stringMatching(said), ...(job === 'qa' && { release: expect.objectContaining({ rev: 0 }) }) })
      expect(await Promise.race([run, Bun.sleep(3000).then(() => 'still waiting')])).toMatchObject({ status: 200, body: { stopped: true, error: expect.stringMatching(said) } })
      await until(() => !alive(number))
      expect([batch.busy, (await readdir(at('colgada'))).filter((f) => f.startsWith('build.next'))]).toEqual([false, []])
      await Promise.all([stuck, pid].map((f) => rm(f)))
    }
    // and what comes next is done
    expect([(await call('/qa')).status, (await call('/qa/stop')).body, (await call('', 'DELETE')).status]).toEqual([200, { stopped: false }, 200])
  }, 60_000)
})

describe('one that is stopped in its last steps says what really happened', () => {
  type Step = 'metrics' | 'release in place' | 'qa' | 'result in place'
  /** The work waits at `step`, is stopped there and goes on. */
  const stopAt = async (id: string, work: 'release' | 'qa', step: Step) => {
    const here = Promise.withResolvers<void>(), go = Promise.withResolvers<void>(), { move, open } = disk
    const wait = async (is: boolean) => { if (is) here.resolve(), await go.promise }
    const base = compiler(), batch = { request: async (cmd: string, p: any) => { await wait(cmd === step); return cmd === 'qa' ? { ots: [], fontbakery: [] } : base.request(cmd, p) } }
    const mine = createApp({ ...lab, releaser: createReleaser(lab.store, batch as never) })
    const call = async (path: string) => { const r = await mine.request(`/api/projects/${id}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); return (await r.json()) as any }
    disk.move = async (from, to) => { await wait(step === 'release in place' && String(from).includes('build.next')); return move(from, to) }
    disk.open = (async (path: string, ...rest: any[]) => { await wait(step === 'result in place' && String(path).includes('qa.json')); return (open as any)(path, ...rest) }) as never
    try {
      const run = call(work)
      await here.promise
      const stop = call(`${work}/stop`)
      await Bun.sleep(30)
      go.resolve()
      return { stop: await stop, run: await run, there: JSON.parse(await readFile(at(id, 'build', 'release.json'), 'utf8')).rev as number, checked: existsSync(at(id, 'build', 'qa.json')) }
    } finally {
      Object.assign(disk, { move, open })
    }
  }
  let ids: string[]
  beforeAll(async () => {
    for (const name of ['Sola', 'Pareja']) await lab.store.create(name, name.toLowerCase())
    ids = ['sola', 'pareja', (await lab.store.createItalic('pareja')).id]
  })
  const no = { stopped: false }, left = (rev: number, said: string) => ({ stopped: true, error: expect.stringContaining(said), release: expect.objectContaining({ rev }) })
  const made = (rev: number) => left(rev, `no hay resultado nuevo. Puedes repetirlo cuando quieras. El release que hizo antes de comprobarlo (rev ${rev}) sí quedó`)
  /** What the stop says, what whoever waits gets, the release that is there and whether it was checked: `was` is the previous release, `now` the new one. */
  const cases: [string, 'release' | 'qa', Step, (was: number, now: number) => object][] = [
    ['a release, in time: the previous one stays', 'release', 'metrics', (was) => { const said = left(was, `El release anterior (rev ${was}) sigue intacto`); return { stop: said, run: said, there: was, checked: false } }],
    ['a release, too late: the new one is there', 'release', 'release in place', (_, now) => ({ stop: no, run: expect.objectContaining({ rev: now, css: expect.any(String) }), there: now, checked: false })],
    ['a QA, while it makes its release: the previous one stays', 'qa', 'metrics', (was) => { const said = left(was, 'no hay resultado nuevo'); return { stop: said, run: said, there: was, checked: false } }],
    ['a QA, as its release takes its place: no result, and that release is there', 'qa', 'release in place', (_, now) => ({ stop: made(now), run: made(now), there: now, checked: false })],
    ['a QA, too late: its result is there', 'qa', 'result in place', (_, now) => ({ stop: no, run: expect.objectContaining({ rev: now, ots: [], release: expect.objectContaining({ rev: now }) }), there: now, checked: true })],
  ]
  // on its own, and for an upright and its italic asked from either half
  for (const [name, work, step, then] of cases) test(name, async () => {
    for (const id of ids) {
      const p = await lab.store.get(id), now = (await lab.store.save(p, { author: 'designer', message: 'x' })).rev
      await rm(at(id, 'build'), { recursive: true, force: true })
      await Bun.write(at(id, 'build', 'release.json'), JSON.stringify({ rev: p.rev, paths: [] }))
      expect(await stopAt(id, work, step)).toEqual(then(p.rev, now) as never)
      expect(await builds(at(id))).toEqual(['build'])
    }
  }, 60_000)
})
