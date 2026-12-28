import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { chmod, mkdir, mkdtemp, readFile, readdir, rename, rm, truncate } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { alone, inBuild, lockOf } from './builds'
import { disk } from './disk'
import { tryLock } from './file-lock'
import { markOf } from './history'
import { createLab } from './lab'
import { createReleaser } from './release'
import { move } from './trash'
import { oneWeight } from './one-weight.fixture'
import { createWorker, WorkerError } from './worker'

/** A release takes the place of the previous one only when it is whole, wherever it stops and whoever else works in the folder. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const labs: { stop: () => Promise<unknown> }[] = [], dirs: string[] = []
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
afterAll(async () => { await Promise.all(labs.map((l) => l.stop())); await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))) })

type Compiler = { request: (cmd: string, p: any) => Promise<any> }
/** It writes one file per half of the family; `fail` breaks it at that one. */
const compiler = (state: { fail?: number; built: number } = { built: 0 }): Compiler => ({
  request: async (cmd, p) => {
    if (cmd === 'qa') return { ots: [], fontbakery: [] }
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
    await lab.store.create('Familia', 'familia', oneWeight)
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
    await lab.store.create('Primera', 'primera', oneWeight)
    const { message } = await failed(releaser(compiler({ built: 0, fail: 1 }))('primera'))
    expect(message).toMatch(/no se terminó/)
    expect(message).not.toContain('anterior')
    expect(await builds(at('primera'))).toEqual([])
  }, 30_000)

  test('one without a font to install is the compiler failing, and the previous one stays', async () => {
    await lab.store.create('Web', 'web', oneWeight)
    await releaser(compiler())('web')
    const before = await readFile(at('web', 'build', 'release.json'), 'utf8')
    const only: Compiler = { request: async (_, p) => { const path = join(p.outDir, 'web/x.woff2'); await Bun.write(path, 'x'); return { files: [{ name: 'web/x.woff2', path, bytes: 1, kind: 'woff2' }] } } }
    expect(await failed(releaser(only)('web'))).toEqual({ status: 500, message: 'El release no se terminó: el compilador falló. Vuelve a intentarlo; si se repite, deshaz el último cambio. El release anterior (rev 0) sigue intacto.' })
    expect([await readFile(at('web', 'build', 'release.json'), 'utf8'), await readFile(at('web', 'build', 'static', '1-Regular.ttf'), 'utf8')]).toEqual([before, 'half 1'])
  }, 30_000)

  test('without uv it says that it is missing and what to do, and leaves nothing for later', async () => {
    await lab.store.create('Sin uv', 'sin-uv', oneWeight)
    await releaser(compiler())('sin-uv')
    const without = createWorker('batch', { cmd: ['uv-that-is-not-here'] })
    labs.push(without)
    const missing = 'Falta uv, el programa que pone en marcha el compilador de fuentes. Instálalo (https://docs.astral.sh/uv/), ejecuta «bun run setup» y vuelve a arrancar el laboratorio.'
    expect(await failed(releaser(without)('sin-uv'))).toEqual({ status: 503, message: `${missing} El release anterior (rev 0) sigue intacto.` })
    expect([await failed(without.request('ping')), without.busy]).toEqual([{ status: 503, message: missing }, false])
  }, 30_000)

  test('one with a file missing or cut short does not take the place of the previous one', async () => {
    await lab.store.create('Entera', 'entera', oneWeight)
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

  test.skipIf(process.platform === 'win32')('once it is in its place it is made, though its folder cannot be flushed', async () => {
    await lab.store.create('Puesta', 'puesta', oneWeight)
    const release = releaser(compiler()), { open } = disk
    await release('puesta')
    let refused = 0
    disk.open = (async (path: string, ...rest: any[]) => {
      if (path === at('puesta') && existsSync(at('puesta', 'build.prev')) && existsSync(at('puesta', 'build'))) throw refused++, Object.assign(new Error('EIO'), { code: 'EIO' })
      return (open as any)(path, ...rest)
    }) as never
    try { expect((await release('puesta')).files[0].name).toBe('static/2-Regular.ttf') } finally { disk.open = open }
    expect([refused, await readFile(at('puesta', 'build', 'static', '2-Regular.ttf'), 'utf8')]).toEqual([1, 'half 2'])
    await lab.releaser.settle()
    expect(await builds(at('puesta'))).toEqual(['build'])
  }, 30_000)

  test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('in a folder that cannot be written, says so and what to do', async () => {
    await lab.store.create('Cerrada', 'cerrada', oneWeight)
    const release = releaser(compiler())
    await release('cerrada')
    for (const locks of ['kept', 'gone']) {
      if (locks === 'gone') await rm(at('.locks'), { recursive: true }), await mkdir(at('.locks'), { mode: 0o555 }), expect(tryLock(lockOf(at('cerrada'), '.release.lock'))).toBe('unknown')
      await chmod(at('cerrada'), 0o555)
      const e = await failed(release('cerrada')).finally(async () => { await chmod(at('cerrada'), 0o755); await chmod(at('.locks'), 0o755) })
      expect(e).toEqual({ status: 500, message: 'El release no se terminó: el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («cerrada», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo. El release anterior (rev 0) sigue intacto.' })
    }
  }, 30_000)

  test('the compiler running out of disk, or of permission, is not blamed on the design', async () => {
    await lab.store.create('Llena', 'llena', oneWeight)
    const said = async (error: string, code?: string) => (await failed(releaser({ request: async (_, { outDir }) => { throw new WorkerError(`build_release: ${error}`, undefined, code ? { op: 'writing', code, path: join(outDir, 'a.ttf') } : undefined) } })('llena'))).message
    expect(await said("OSError: [Errno 28] No space left on device: '/x/a.ttf'", 'ENOSPC')).toBe('El release no se terminó: el disco está lleno. Libera espacio y vuelve a intentarlo.')
    expect(await said("PermissionError: [Errno 13] Permission denied: '/x/a.ttf'", 'EACCES')).toMatch(/no tiene permiso para escribir.*«llena»/)
    expect(await said('ValueError: bad outline')).toMatch(/el compilador falló.*deshaz el último cambio/)
  }, 30_000)
})

describe('a cut in the middle of the change', () => {
  test('is read where it is, and put right by whoever writes there next or by the next start', async () => {
    await lab.store.create('Cambio', 'cambio', oneWeight)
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

  test('does not cost the release when a piece is exported there', async () => {
    await lab.store.create('Exporta', 'exporta', oneWeight)
    await Bun.write(at('exporta', 'build.prev', 'fonts.css'), 'old')
    const call = (path: string, method: string, body: unknown) => app.request(`/api/projects/exporta/lettering/rotulo${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    expect((await call('', 'PUT', { composition: newComposition('rotulo', 'uno', {}) })).status).toBe(200)
    expect((await call('/export', 'POST', { formats: ['svg'] })).status).toBe(200)
    expect([await builds(at('exporta')), await (await app.request('/files/exporta/build/fonts.css')).text(), existsSync(at('exporta', 'build', 'lettering', 'rotulo.svg'))]).toEqual([['build'], 'old', true])
  }, 60_000)
})

describe('a release and the document it was built from', () => {
  const manifest = async (id: string) => JSON.parse(await readFile(at(id, 'build', 'release.json'), 'utf8'))
  /** Another document under the same number, as a change of branch leaves it. */
  const another = async (id: string, purpose: string) => { const p = await lab.store.get(id); await Bun.write(at(id, 'project.json'), JSON.stringify({ ...p, brief: { ...p.brief, purpose } })) }
  const marks = async (id: string, mate: string) => ({ mark: markOf(await lab.store.get(id)), companion: markOf(await lab.store.get(mate)) })
  const said = (r: any) => ({ mark: r.mark, companion: r.companion?.mark })

  test('it carries the mark of both halves, and a QA makes another when either is not the one it had, with the same number too', async () => {
    await lab.store.create('Marcada', 'marcada', oneWeight)
    const mate = (await lab.store.createItalic('marcada')).id, state = { built: 0 }, mine = createReleaser(lab.store, compiler(state) as never)
    expect(said(await mine.release(await lab.store.get('marcada')))).toEqual(await marks('marcada', mate))
    // with nothing changed, the release that is there answers for them
    for (const [made, change] of [[1, async () => {}], [2, () => another('marcada', 'otra redonda')], [3, () => another(mate, 'otra cursiva')], [3, async () => {}]] as const) {
      await change()
      const now = await marks('marcada', mate), qa = await mine.qa(await lab.store.get('marcada'))
      expect([state.built / 2, said(qa), said(await manifest('marcada'))]).toEqual([made, now, now])
    }
    expect([(await lab.store.get('marcada')).rev, (await lab.store.get(mate)).rev]).toEqual([0, 0])
  }, 60_000)

  test('one that says no mark, as those made before, does not answer for any', async () => {
    await lab.store.create('Antigua', 'antigua', oneWeight)
    const state = { built: 0 }, mine = createReleaser(lab.store, compiler(state) as never), p = await lab.store.get('antigua')
    await mine.release(p)
    const { mark: _, ...old } = await manifest('antigua')
    await Bun.write(at('antigua', 'build', 'release.json'), JSON.stringify(old))
    await mine.qa(p)
    expect([state.built, (await manifest('antigua')).mark]).toEqual([2, markOf(p)])
  }, 30_000)

  for (const [how, replace] of [
    ['saved', async (id: string) => void (await lab.store.save(await lab.store.get(id), { author: 'designer', message: 'x' }))],
    ['another with its number', (id: string) => another(id, 'llegó después')],
  ] as const) test(`replaced while it is being made (${how}): it goes in whole, says which one it is, and the next QA makes another`, async () => {
    const id = `medio-${how === 'saved' ? 'a' : 'b'}`
    await lab.store.create('En medio', id, oneWeight)
    const state = { built: 0 }, worker = compiler(state), p = await lab.store.get(id)
    let meanwhile = () => replace(id)
    const mine = createReleaser(lab.store, { request: async (cmd: string, q: any) => { const r = await worker.request(cmd, q); if (cmd === 'build_release') await meanwhile(), (meanwhile = async () => {}); return r } } as never)
    const made = await mine.release(p), now = await lab.store.get(id)
    expect(markOf(now)).not.toBe(markOf(p))
    expect([made.mark, made.rev, (await manifest(id)).mark, await readFile(at(id, 'build', 'static', '1-Regular.ttf'), 'utf8')]).toEqual([markOf(p), p.rev, markOf(p), 'half 1'])
    const qa = await mine.qa(now)
    expect([state.built, said(qa).mark, (await manifest(id)).mark]).toEqual([2, markOf(now), markOf(now)])
  }, 30_000)
})

describe('two labs on the same folder', () => {
  test('one leaves alone the release the other is making, and says so if asked for its own', async () => {
    await lab.store.create('Dos labs', 'dos-labs', oneWeight)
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

  test('one does not check the release the other is replacing', async () => {
    await lab.store.create('Revisa', 'revisa', oneWeight)
    const other = createLab({ root }), inside = Promise.withResolvers<void>(), go = Promise.withResolvers<void>(), worker = compiler()
    labs.push(other)
    await releaser(worker)('revisa')
    const run = releaser({ request: async (cmd, p) => { const r = await worker.request(cmd, p); if (cmd === 'build_release') inside.resolve(), await go.promise; return r } })('revisa')
    await inside.promise
    // its own compiler is never asked: the release that is there answers for the document, but it is on its way out
    const qa = failed(createReleaser(other.store, compiler() as never).qa(await other.store.get('revisa')))
    expect(await qa.finally(() => go.resolve())).toEqual({ status: 409, message: expect.stringMatching(/Otro laboratorio.*revisando.*Espera/) })
    expect((await run).files.length).toBe(3)
  }, 60_000)

  test('one does not delete the typeface the other is releasing, and can once it is made', async () => {
    await lab.store.create('Borrada', 'borrada', oneWeight)
    const other = createLab({ root }), inside = Promise.withResolvers<void>(), go = Promise.withResolvers<void>(), worker = compiler()
    labs.push(other)
    const run = releaser({ request: async (cmd, p) => { const r = await worker.request(cmd, p); if (cmd === 'build_release') inside.resolve(), await go.promise; return r } })('borrada')
    await inside.promise
    expect(await failed(other.store.remove('borrada')).finally(() => go.resolve())).toEqual({ status: 409, message: 'Hay un release o una revisión de QA en marcha en este proyecto. Espera a que termine y bórralo después.' })
    await run
    expect([existsSync(at('borrada', 'project.json')), await builds(at('borrada'))]).toEqual([true, ['build']])
    await other.store.remove('borrada')
    expect(existsSync(at('borrada'))).toBe(false)
  }, 60_000)

  test('one deleted by the other while its release waits for its turn does not come back as a folder', async () => {
    await lab.store.create('Tarde', 'tarde', oneWeight)
    await mkdir(at('.locks'), { recursive: true })
    const held = tryLock(lockOf(at('tarde'), '.release.lock')), run = failed(releaser(compiler())('tarde'))
    if (typeof held !== 'object') throw new Error('not locked')
    // whoever deletes holds the lock until the folder is gone, on every system
    const gone = Bun.sleep(300).then(() => move(at('tarde'), at('fuera'))).finally(held.free)
    expect([(await Promise.all([run, gone]))[0], existsSync(at('tarde'))]).toEqual([{ status: 404, message: 'project "tarde" not found' }, false])
  }, 30_000)

  test('a delete that has its turn keeps it until the folder is gone: nobody releases what is being deleted, nor exports there', async () => {
    await lab.store.create('Turno', 'turno', oneWeight)
    const move = disk.move, waiting: Promise<unknown>[] = []
    let ran = false
    disk.move = async (from, to) => {
      if (from === at('turno')) waiting.push(failed(alone(at('turno'), async () => { ran = true; await Bun.sleep(5000) })), failed(inBuild(at('turno'), (build) => mkdir(join(build, 'lettering'), { recursive: true })))), await Bun.sleep(300)
      return move(from, to)
    }
    const other = createLab({ root })
    labs.push(other)
    try { expect((await other.store.remove('turno')).id).toBe('turno') } finally { disk.move = move }
    expect([await Promise.all(waiting), ran, existsSync(at('turno'))]).toEqual([Array(2).fill({ status: 404, message: 'project "turno" not found' }), false, false])
  }, 30_000)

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
  // Windows ends a program without telling it
  test.skipIf(process.platform === 'win32')('a server that is told to leave in the middle of a release ends it first, and leaves nothing of it', async () => {
    const dir = await folder(), home = join(dir, 'demo'), server = start(await port(), dir)
    try {
      await server.json('GET', '/api/projects')
      const run = server.json('POST', '/api/projects/demo/release', {}).catch(() => {})
      while (!(await builds(home)).length) await Bun.sleep(5)
      const t = performance.now()
      server.proc.kill('SIGINT')
      expect(await server.proc.exited).toBe(0)
      expect(performance.now() - t).toBeLessThan(5000)
      expect(await builds(home)).toEqual([])
      await run
    } finally { await server.stop() }
  }, 60_000)
  describe.skipIf(process.platform === 'win32')('a Ctrl-C while a typeface is being saved', () => {
    /** A server whose saves of `demo` take 700 ms to take their place, one of them on its way, and a page that listens to it. */
    const saving = async () => {
      const dir = await folder(), slow = join(await folder(), 'slow.ts'), file = join(dir, 'demo', 'project.json')
      await Bun.write(slow, `import { disk } from ${JSON.stringify(join(import.meta.dir, 'disk.ts'))}\nconst { rename } = disk\ndisk.rename = async (from, to) => { if (String(to).endsWith('demo/project.json') && process.env.SLOW) await Bun.sleep(700); return rename(from, to) }`)
      const first = start(await port(), dir)
      await first.json('GET', '/api/projects')
      await first.stop()
      const at = await port(), proc = Bun.spawn([process.execPath, '--no-env-file', '--preload', slow, join(import.meta.dir, 'index.ts')], { env: { ...process.env, SLOW: '1', HOST: '127.0.0.1', PORT: String(at), FONTLAB_PROJECTS_DIR: dir }, stdout: 'pipe', stderr: 'inherit' })
      await proc.stdout.getReader().read()
      const page = await fetch(`http://127.0.0.1:${at}/api/events`), news = page.text().catch(() => 'cut')
      const was = await (await fetch(`http://127.0.0.1:${at}/api/projects/demo`)).json() as any
      const answer = fetch(`http://127.0.0.1:${at}/api/projects/demo`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project: was, message: 'x' }) }).then((r) => r.status, () => 'no answer')
      const tmp = async () => (await readdir(join(dir, 'demo'))).filter((f) => f.endsWith('.tmp'))
      while (!(await tmp()).length) await Bun.sleep(5)
      return { proc, answer, news, was: was.rev as number, tmp, rev: async () => JSON.parse(await readFile(file, 'utf8')).rev as number }
    }

    test('that arrives twice is one: the save is finished, its answer leaves, and the page that listens does not hold it', async () => {
      const { proc, answer, news, was, tmp, rev } = await saving(), t = performance.now()
      try {
        proc.kill('SIGINT')
        await Bun.sleep(3)
        proc.kill('SIGINT')
        expect([await proc.exited, await answer, await rev(), await tmp()]).toEqual([0, 200, was + 1, []])
        expect(performance.now() - t).toBeLessThan(3000)
        expect(await news).toContain('event: project:updated')
      } finally { proc.kill(9); await proc.exited }
    }, 30_000)

    test('pressed again ends it at once', async () => {
      const { proc, answer, was, rev } = await saving(), t = performance.now()
      try {
        proc.kill('SIGINT')
        await Bun.sleep(300)
        proc.kill('SIGINT')
        expect(await proc.exited).toBe(0)
        expect(performance.now() - t).toBeLessThan(600)
        expect([await answer, await rev()]).toEqual(['no answer', was])
      } finally { proc.kill(9); await proc.exited }
    }, 30_000)
  })
})
