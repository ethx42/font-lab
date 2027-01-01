import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defsOf, featureCode, isStatic, newProject, outlineOf, projectToIR, type Project } from '@lab/engine'
import { startOf } from '@lab/lettering'
import { createApp } from './app'
import { PIPELINE_DIR } from './config'
import { HttpError } from './errors'
import { createFeatures, hollowIR } from './features'
import { DRAW_LIMITS } from './ir'
import { createLab } from './lab'
import { oneWeight } from './one-weight.fixture'
import { OverLimit, WorkerError, WorkerLost, createWorker } from './worker'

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
/** Stands before the compiler of the checks while `run` lasts. */
type Compile = (payload: unknown) => Promise<unknown>
const between = async <T>(get: (real: Compile) => Compile, run: () => Promise<T>) => {
  const real = lab.checker.request, mine = get((payload) => real('check_features', payload))
  lab.checker.request = ((cmd: string, payload: unknown) => (cmd === 'check_features' ? mine(payload) : real(cmd, payload))) as typeof real
  try { return await run() } finally { lab.checker.request = real }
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
    ['feature kern { pos a 999999; } kern;', /cannot build the font with it \(.*999999/],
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
    for (const [e, code, again] of [[new WorkerLost('exited with code 9'), 'work-failed', true], [new WorkerError('check_features: KeyError: /a/path'), 'work-failed', false], [new WorkerError('preview: TypeError: x'), 'work-failed', false]] as const)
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
    const worker = createWorker('missing', { cmd: [join(root, 'no-such-uv')] }), { vet } = createFeatures(worker, async () => false), p = { ...(await project('muda')), features: { extra: '' } }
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

const hangs = '@a = [a-z A-Z];\nfeature liga { sub @a @a @a @a by d; } liga;'
/** The verdict of the lab's own compiler, however busy the computer is. */
const decided = async (p: Project) => {
  for (const end = performance.now() + 90_000; ; ) try { return await lab.features.problemOf(p) } catch (e) { if ((e as HttpError).what !== 'timed-out' || performance.now() > end) throw e }
}
/** Sound code that names every letter: alternates, ligatures and context. */
const wordy = (p: Project): Project => {
  const n = defsOf(p).map((d) => d.name).filter((g) => !/^(\.notdef|space|nbspace)$/.test(g)), half = n.length >> 1
  return { ...p, features: { extra: `@all = [${n.join(' ')}];
feature salt { ${n.slice(0, half).map((g, i) => `sub ${g} by ${n[half + i]};`).join(' ')} } salt;
feature liga { ${n.slice(0, -2).map((g, i) => `sub ${g} ${n[i + 1]} by ${n[i + 2]};`).join(' ')} } liga;
feature calt { lookup one { sub ${n[0]} by ${n[1]}; } one; sub @all @all ${n[0]}' lookup one @all; } calt;` } }
}
const took = async <T>(run: Promise<T>) => { const t0 = performance.now(), out = await run; return { out, ms: performance.now() - t0 } }

describe('code that takes the compiler too much', () => {
  test('is refused, at once the next time, and never applied', async () => {
    const id = 'atasco'
    await lab.store.create('Atasco', id, oneWeight)
    const heavy = await unchecked(id, { features: { extra: hangs } })
    let { out, ms } = await took(accept(heavy))
    expect(ms).toBeLessThan(14_000)
    // on a computer with much to do it has no answer in time, and says so; it is there soon after
    for (const end = performance.now() + 60_000; out.status === 503 && performance.now() < end; out = await accept(heavy)) expect(out.body).toMatchObject({ code: 'busy', again: true })
    expect(out).toEqual({ status: 409, body: { error: 'Con esta propuesta la vista previa y el release se quedarían parados: sus funciones OpenType necesitan demasiada memoria para compilar. Suele deberse a sustituciones con clases muy grandes. Recházala y pide otra con menos combinaciones.' } })
    await between(() => async () => { throw new Error('nobody should ask') }, async () => expect(await accept(heavy)).toEqual(out))
    expect(await call('POST', `/api/projects/${id}/proposals`, use(hangs))).toMatchObject({ status: 400, body: { error: expect.stringMatching(/not proposed or applied\. .*too much memory.*classes/) } })
    expect([(await project(id)).features.extra, (await project(id)).rev, (await lab.store.proposalById(heavy)).status]).toEqual(['', 0, 'open'])
  }, 120_000)

  test('leaves the compiler able to check the next one, also one that names every letter of the largest alphabet', async () => {
    const said = spyOn(console, 'error').mockImplementation(() => {})
    try {
      // the second ends the memory while the rules are built and not while they are read
      for (const extra of [hangs.replaceAll('liga', 'dlig'), `@a = [a-z A-Z];\n${Array.from({ length: 20 }, (_, i) => `feature ss${`${i + 1}`.padStart(2, '0')} { sub @a @a @a by d; } ss${`${i + 1}`.padStart(2, '0')};`).join('\n')}`])
        expect(await decided({ ...(await project('fea')), features: { extra } })).toMatchObject({ over: true })
      expect(await decided(wordy(startOf('espina')!.make('grande', 'Grande')))).toBeNull()
    } finally { said.mockRestore() }
  }, 120_000)

  /** The compiler, with `change` made to it before it hears anything. */
  const changed = async <T>(change: string, run: (worker: ReturnType<typeof createWorker>) => Promise<T>, most: { memory: number } | null = { memory: 2 ** 30 }) => {
    const script = join(root, `changed-${Bun.randomUUIDv7()}.py`), said = spyOn(console, 'error').mockImplementation(() => {})
    await writeFile(script, `import sys
sys.path.insert(0, ${JSON.stringify(PIPELINE_DIR)})
import os, time
from fontlab import worker
def take(mb):
    held = []
    try:
        while len(held) < mb:
            held.append(b"x" * 2**20)
    except MemoryError:
        pass
    return held
def look(held, until):  # memory that nobody looks at is not counted for long on a Mac
    while time.monotonic() < until:
        for block in held:
            block.count(0)
${change}
worker.main()`)
    const worker = createWorker('changed', { cmd: ['uv', 'run', '--quiet', 'python', '-u', script], ...(most && { most }) })
    try { return await run(worker) } finally { said.mockRestore(); await worker.stop() }
  }
  /** What fontTools does with the rule for a letter, in the place where it words any failure as one of the code, with no reason. */
  const building = (letter: string, does: string) => `from fontTools.otlLib.builder import SingleSubstBuilder
real = SingleSubstBuilder.build
def build(self):
    if "${letter}" in self.mapping:
        ${does}
    return real(self)
SingleSubstBuilder.build = build`
  const rule = (letter: string) => `feature ss02 { sub ${letter} by b; } ss02;`

  test('is over its limit too when Python goes on with the little it still gets, and says nothing', () => changed(building('Y', 'look(take(1100), float("inf"))'), async (worker) => {
    const { problemOf } = createFeatures(worker, async () => false), p = await project('fea')
    expect(await problemOf({ ...p, features: { extra: rule('Y') } })).toMatchObject({ over: true })
    expect(await problemOf({ ...p, features: { extra: good } })).toBeNull()
  }), 120_000)

  test('is said before the memory ends, and whoever looks at it goes on after a failure of its own', () => changed(`times = []
def near():
    times.append(1)
    if len(times) < 3:
        raise MemoryError()
worker.near_limit = near
worker.handle = lambda req: {} if req["cmd"] == "ping" else time.sleep(1000)`, async (worker) => {
    await worker.request('ping')
    await expect(worker.request('work', {}, 20_000)).rejects.toBeInstanceOf(OverLimit)
  }), 60_000)

  test('is not told from what another job left: each has a process that has done nothing else', () => changed(`left = []
def handle(req):
    if req["cmd"] == "ping":
        return {"pid": os.getpid()}
    held = take(req["payload"]["takes"])
    if req["payload"]["leaves"]:
        left.append(held)
    look([block for some in [*left, held] for block in some], time.monotonic() + 1)
    return {"pid": os.getpid()}
worker.handle = handle`, async (worker) => {
    const pids: number[] = [], work = async (takes: number) => { await worker.request('ping'); return worker.request<{ pid: number }>('work', { takes, leaves: true }) }
    for (const takes of [220, 150]) pids.push((await work(takes)).pid)
    pids.push((await worker.request<{ pid: number }>('ping')).pid)
    await expect(work(600)).rejects.toBeInstanceOf(OverLimit)
    for (const takes of [220, 150]) pids.push((await work(takes)).pid)
    expect(new Set(pids).size).toBe(5)
  }, { memory: 400 * 2 ** 20 }), 120_000)

  // one piece larger than the limit is refused with little held, so only the message of the job object tells whose limit it was
  test.skipIf(process.platform !== 'win32')('is told by the system when one piece alone is over the limit', () => changed('worker.handle = lambda req: {} if req["cmd"] == "ping" else {"never": len(bytearray(2**30))}', async (worker) => {
    const told: string[] = []
    for (let i = 0; i < 25; i++) { await worker.request('ping'); told.push(await worker.request('work').then(() => 'made', (e) => e.constructor.name)) }
    expect(told).toEqual(Array(25).fill('OverLimit'))
  }), 120_000)

  test('is no verdict when the computer has no memory left: it says so, and is asked again', async () => {
    let fails = true, asked = 0
    await changed(building('Z', 'raise MemoryError()'), async (worker) => {
      const request = ((cmd: string, payload: any) => { const checks = cmd !== 'ping'; if (checks) asked++; return worker.request(cmd, fails || !checks ? payload : { ir: { ...payload.ir, features: good } }) }) as typeof worker.request
      const { problemOf, vet } = createFeatures({ request }, async () => false), p = await project('fea'), to = { ...p, features: { extra: rule('Z') } }
      await expect(problemOf(to)).rejects.toThrow(/^check_features: MemoryError/)
      const told = await vet.check(p, to, true).then(() => null, (e: HttpError) => e)
      expect([told?.status, told?.what, told?.message]).toEqual([503, { code: 'work-failed', again: true }, 'No se pudo comprobar si las funciones OpenType de la propuesta compilan. El compilador falló. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.'])
      expect(await vet.check(p, to, false).catch((e) => e.message)).toBe('The lab could not check whether the OpenType features compile, so this change was not proposed or applied. Call it again in a moment.')
      fails = false
      expect([await problemOf(to), asked]).toEqual([null, 4])
    })
  }, 60_000)

  test('a process without a limit keeps what it knows of a lack of memory, and blames no code for it', () => changed(`${building('Z', 'raise MemoryError()')}
from fontlab.disk import disk
compile = worker.handle
def full():
    try:
        raise MemoryError()
    except MemoryError:
        with disk("writing", "x.ttf"):
            raise OSError(28, "No space left on device")
def hidden():
    try:
        raise MemoryError()
    except MemoryError:
        raise worker.FeatureError("OpenType features do not compile: ", "")
worker.handle = lambda req: full() if req["cmd"] == "disk" else hidden() if req["cmd"] == "hidden" else compile(req)`, async (worker) => {
    const said = async (run: Promise<unknown>) => run.then(() => null, (e) => e), ir = (letter: string) => ({ ir: { ...hollowIR(newProject('z', 'Z'), false), features: rule(letter) } })
    const spent = await said(worker.request('check_features', ir('Z')))
    expect(spent).toBeInstanceOf(WorkerError)
    expect(spent.trace).toContain('MemoryError')
    expect((await said(worker.request('hidden'))).message).toMatch(/^hidden: MemoryError: /)
    expect(await said(worker.request('disk'))).toMatchObject({ code: 'ENOSPC', writing: 'x.ttf', trace: expect.stringContaining('MemoryError') })
    expect(await said(worker.request('check_features', ir('a')))).toBeNull()
  }, null), 60_000)

  test('nobody waits for it but whoever asked: not another accept, nor the preview, nor a save', async () => {
    const id = 'espera', gate = Promise.withResolvers<void>(), asked = Promise.withResolvers<void>()
    await lab.store.create('Espera', id, oneWeight)
    const [heavy, light] = [await unchecked(id, { features: { extra: good.replaceAll('ss02', 'ss18') } }), (await call('POST', `/api/projects/${id}/proposals`, kern(-6))).body.id]
    await between((get) => async (q) => { asked.resolve(); await gate.promise; return get(q) }, async () => {
      const first = accept(heavy)
      await asked.promise
      const others = [await accept(light), await call('POST', `/api/projects/${id}/preview`, { location: 401 }), await edit(id, () => ({ glyphEdits: { o: { lsb: 7 } } })), await call('POST', `/api/proposals/${(await call('POST', `/api/projects/${id}/proposals`, kern(-8))).body.id}/reject`, {})]
      expect([...others.map((o) => o.status), (await project(id)).features.extra]).toEqual([200, 200, 200, 200, ''])
      gate.resolve()
      expect((await first).status).toBe(200)
    })
  }, 120_000)
})

test('what only breaks the variable font is refused too', async () => {
  const caret = 'table GDEF { LigatureCaretByIndex a 9999; } GDEF;'
  await lab.store.create('Variable', 'variable')
  expect(await call('POST', '/api/projects/variable/proposals', use(caret))).toMatchObject({ status: 400, body: { error: expect.stringContaining('variable font') } })
  // with one weight there is no variable font to break
  expect((await call('POST', '/api/projects/fea/proposals', use(caret))).status).toBe(201)
}, 60_000)

test('what the compiler says of its own insides is not for the designer', async () => {
  const { body } = await accept(await unchecked('fea', { features: { extra: 'feature kern { pos a 999999; } kern;' } }))
  expect(body.error).toBe('Con esta propuesta la tipografía se quedaría sin vista previa ni release. Sus funciones OpenType no compilarían: el compilador entiende su código, pero no puede hacer la tipografía con él. Suele ser un número demasiado grande o algo que una fuente variable no admite. Recházala y pide otra que lo corrija.')
}, 60_000)

test('the preview and the release of one that is broken say it to the designer', async () => {
  await lab.store.create('Rota', 'rota', oneWeight)
  await edit('rota', () => ({ features: { extra: bad } }))
  const why = 'las funciones OpenType no compilan: en la línea 3 de su código, nombran glifos que la tipografía no tiene: noexiste.', data = { line: 3, glyphs: ['noexiste'] }
  expect(await call('POST', '/api/projects/rota/preview', { location: 400 })).toEqual({ status: 400, body: { error: `No hay vista previa: ${why} Corrige su código.`, code: 'features-broken', data: expect.objectContaining(data) } })
  expect(await call('POST', '/api/projects/rota/release', {})).toEqual({ status: 409, body: { error: `Release bloqueado: ${why} Corrige su código.`, code: 'features-broken', data: expect.objectContaining(data) } })
}, 60_000)

test('nor is one proposed whose page has given up while it was checked', async () => {
  const gate = Promise.withResolvers<void>(), asked = Promise.withResolvers<void>(), gone = new AbortController(), all = async () => (await call('GET', '/api/projects/muda/proposals')).body.length, before = await all()
  await between((get) => async (q) => { asked.resolve(); await gate.promise; return get(q) }, async () => {
    const sent = Promise.resolve(app.request('/api/projects/muda/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(use(good.replaceAll('ss02', 'ss17'))), signal: gone.signal })).catch(() => null)
    await asked.promise
    gone.abort()
    gate.resolve()
    await sent
  })
  expect(await all()).toBe(before)
}, 60_000)

test('an accept whose page has given up is not applied later', async () => {
  const id = 'abandonada', gone = new AbortController()
  await lab.store.create('Abandonada', id, oneWeight)
  const pid = await unchecked(id, kern(-7).patch), held = Promise.withResolvers<void>()
  const before = lab.store.using(id, () => lab.store.update(id, async (p) => { await held.promise; return p }, { author: 'designer', message: 'lenta' }))
  const accepted = Promise.resolve(app.request(`/api/proposals/${pid}/accept`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: gone.signal })).catch(() => null)
  await Bun.sleep(100)
  gone.abort()
  held.resolve()
  await Promise.all([before, accepted])
  await Bun.sleep(200)
  expect([(await project(id)).kerning.manual, (await lab.store.proposalById(pid)).status]).toEqual([{}, 'open'])
}, 60_000)

test('a skin with one font per weight has no variable font to break, until it is taken off', async () => {
  const caret = 'table GDEF { LigatureCaretByIndex a 9998; } GDEF;', id = 'vestida', propose = (patch: object) => call('POST', `/api/projects/${id}/proposals`, { title: 'x', patch })
  await lab.store.create('Vestida', id)
  await edit(id, () => ({ skin: { id: 'eco', seed: 1, knobs: {} } }))
  expect(isStatic(await project(id))).toBe(true)
  expect((await accept((await propose(use(caret).patch)).body.id)).status).toBe(200)
  expect(await propose({ skin: null })).toMatchObject({ status: 400, body: { error: expect.stringMatching(/^This change would leave the OpenType features .*variable font/) } })
  expect((await propose({ skin: { id: 'eco', seed: 2 } })).status).toBe(201)
}, 60_000)

test('a check that is late is no verdict: it says so in time, and its answer serves the next one', async () => {
  const p = await project('muda'), to = { ...p, features: { extra: good.replaceAll('ss02', 'ss20') } }, gate = Promise.withResolvers<void>(), { vet } = lab.features
  await between((get) => async (q) => { await gate.promise; return get(q) }, async () => {
    const { out, ms } = await took(vet.check(p, to, true, performance.now() + 100).catch((e) => e))
    expect([out.status, out.what, out.message, ms < 1000]).toEqual([503, 'busy', 'No se pudo comprobar si las funciones OpenType de la propuesta compilan. No hubo tiempo de comprobarlo: el ordenador puede estar ocupado o el código ser muy pesado. Vuelve a intentarlo; si se repite, pide uno con menos combinaciones.', true])
    gate.resolve()
    await vet.check(p, to, true)
  })
  await between(() => async () => { throw new Error('nobody should ask') }, () => vet.check(p, to, true, performance.now()))
}, 60_000)

test('the drawing that tells whether there is kerning goes on after an accept has given up', async () => {
  const p = await project('muda'), to = { ...p, features: { extra: 'feature ss21 { sub a by b; } ss21; # @KL_o' } }, drawn = Promise.withResolvers<boolean>()
  let drawings = 0
  const { vet } = createFeatures(lab.checker, () => (drawings++, drawn.promise))
  await expect(vet.check(p, to, true, performance.now() + 50)).rejects.toMatchObject({ status: 503, what: 'busy' })
  drawn.resolve(true)
  await vet.check(p, to, true)
  expect([drawings, DRAW_LIMITS.kerned]).toEqual([1, DRAW_LIMITS.preview])
}, 60_000)

test('time is no verdict on the code: it is asked again the next time, and may be sound', async () => {
  const id = 'despacio', extra = good.replaceAll('ss02', 'ss16')
  await lab.store.create('Despacio', id, oneWeight)
  const pid = await unchecked(id, { features: { extra } })
  await between(() => async () => { throw new HttpError(503, 'Tardó más de 30 s', 'timed-out') }, async () => {
    expect(await accept(pid)).toEqual({ status: 503, body: { error: 'No se pudo comprobar si las funciones OpenType de la propuesta compilan. No hubo tiempo de comprobarlo: el ordenador puede estar ocupado o el código ser muy pesado. Vuelve a intentarlo; si se repite, pide uno con menos combinaciones.', code: 'busy', again: true } })
    expect(await call('POST', `/api/projects/${id}/proposals`, use(extra))).toMatchObject({ status: 503, body: { error: expect.stringMatching(/There was no time.*busy or the code very heavy.*Call it again.*smaller classes/), code: 'busy' } })
  })
  expect((await accept(pid)).status).toBe(200)
}, 60_000)

const takes = async (most: { memory: number }) => {
  const script = join(root, 'takes.ts')
  await writeFile(script, `console.log('{"pid": ' + process.pid + ', "job": null}')
for await (const line of console) { const { id, cmd } = JSON.parse(line); if (cmd === 'work') for (;;); if (cmd === 'wait') await Bun.sleep(1e6); console.log(JSON.stringify({ id, ok: true })) }`)
  return createWorker('takes', { cmd: [process.execPath, script], most })
}

test('however long a job works or waits, it is late and not over its limit', async () => {
  const worker = await takes({ memory: 2 ** 32 }), said = spyOn(console, 'error').mockImplementation(() => {})
  try {
    for (const cmd of ['work', 'wait']) {
      await worker.request('ping')
      await expect(worker.request(cmd, {}, 3_000)).rejects.toMatchObject({ what: 'timed-out' })
    }
  } finally { said.mockRestore(); await worker.stop() }
}, 60_000)

// Windows looks at no process: the memory is a limit of its job there
test.skipIf(process.platform === 'win32')('a job is ended for the memory it takes', async () => {
  const worker = await takes({ memory: 2 ** 20 }), said = spyOn(console, 'error').mockImplementation(() => {})
  try {
    await worker.request('ping')
    await expect(worker.request('wait', {}, 40_000)).rejects.toBeInstanceOf(OverLimit)
  } finally { said.mockRestore(); await worker.stop() }
}, 60_000)

describe('code that the compiler reads and breaks the font', () => {
  const why = 'las funciones OpenType no compilan: el compilador entiende su código, pero no puede hacer la tipografía con él. Suele ser un número demasiado grande o algo que una fuente variable no admite. Corrige su código.'
  const inside = { code: 'features-broken', data: expect.objectContaining({ inside: true }) }

  test('blocks the release and the preview with its reason', async () => {
    await lab.store.create('Dentro', 'dentro', oneWeight)
    await edit('dentro', () => ({ features: { extra: 'feature kern { pos a 99999; } kern;' } }))
    expect(await call('POST', '/api/projects/dentro/release', {})).toEqual({ status: 409, body: { error: `Release bloqueado: ${why}`, ...inside } })
    expect(await call('POST', '/api/projects/dentro/qa', {})).toMatchObject({ status: 409, body: { error: `Release bloqueado: ${why}`, ...inside } })
    expect(await call('POST', '/api/projects/dentro/preview', { location: 400 })).toEqual({ status: 400, body: { error: `No hay vista previa: ${why}`, ...inside } })
  }, 120_000)

  test('also when only the variable font is broken', async () => {
    await lab.store.create('Cursor', 'cursor')
    await edit('cursor', () => ({ features: { extra: 'table GDEF { LigatureCaretByIndex a 9999; } GDEF;' } }))
    expect(await call('POST', '/api/projects/cursor/release', {})).toEqual({ status: 409, body: { error: `Release bloqueado: ${why}`, ...inside } })
  }, 180_000)

  test('is not blamed, nor asked about, for a compiler that was lost', async () => {
    const said = spyOn(console, 'error').mockImplementation(() => {}), real = lab.batch.request
    lab.batch.request = (async () => { throw new WorkerLost('build_release: gone') }) as never
    try {
      expect(await call('POST', '/api/projects/dentro/release', {})).toMatchObject({ status: 500, body: { error: expect.stringContaining('no se terminó') } })
    } finally { lab.batch.request = real; said.mockRestore() }
  }, 60_000)

  test('is not blamed for a compiler that fails by itself', async () => {
    const said = spyOn(console, 'error').mockImplementation(() => {}), real = lab.batch.request
    lab.batch.request = (async () => { throw new WorkerError('build_release: KeyError: x') }) as never
    try {
      await edit('fea', () => ({ features: { extra: good } }))
      expect(await call('POST', '/api/projects/fea/release', {})).toMatchObject({ status: 500, body: { error: expect.stringContaining('no se terminó') } })
    } finally { lab.batch.request = real; said.mockRestore() }
  }, 60_000)
})
