import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { cp, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DEFAULT_PARAMS, newProject, type Project } from '@lab/engine'
import { LIQUID_START, STARTS, fromPiece, newComposition } from '@lab/lettering'
import { createApp } from './app'
import type { HttpError } from './errors'
import { PIPELINE_DIR } from './config'
import { checkProject } from './gate'
import { drawIR, renderPng } from './ir'
import { createLab } from './lab'
import { createWorker } from './worker'

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, json?: unknown) => {
  const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: typeof json === 'string' ? json : JSON.stringify(json) }) })
  return { status: r.status, body: (r.headers.get('content-type')?.includes('json') ? await r.json() : null) as any }
}
/** The project with one param of its `bold` changed. */
const bold = (p: Project, params: object): Project => ({ ...p, masters: p.masters.map((m) => (m.id === 'bold' ? { ...m, params: { ...m.params, ...params } } : m)) })
const on = (p: Project, edit: object) => ({ ...p, glyphEdits: { n: edit } }) as Project

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-limits-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Una', 'una')
})
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('everything the repo has saved, every start and a font born from a piece pass as they are', async () => {
  const projects = resolve(import.meta.dir, '../../../projects'), seen: string[] = []
  for (const f of ['*/project.json', '*/history/*.json'].flatMap((g) => [...new Bun.Glob(g).scanSync(projects)])) {
    const data = await Bun.file(join(projects, f)).json(), p: Project = data.project ?? data, was = JSON.stringify(p)
    expect([f, checkProject(p) === p, JSON.stringify(p) === was]).toEqual([f, true, true])
    seen.push(f)
  }
  expect(seen.length).toBeGreaterThan(50)
  for (const s of STARTS) checkProject(s.make(s.id, s.label))
  checkProject(fromPiece(newComposition('x', 'hola', { source: { kind: 'liquid' }, seed: 7, liquid: LIQUID_START } as never), 'l', 'L') as Project)
})

describe('a project is refused with the master, the param and its range', () => {
  const p = newProject('una', 'Una')
  const cases: [string, Project, RegExp][] = [
    ['zero', bold(p, { xHeight: 0 }), /master "bold": xHeight is 0, out of range \(180 to 840\)/],
    ['huge', bold(p, { weight: 1e9 }), /weight is 1000000000, out of range \(1 to 400\)/],
    ['NaN, as JSON writes it', bold(p, { width: null }), /width is null, out of range/],
    ['text', bold(p, { slant: '12' }), /slant is "12"/],
    ['option', bold(p, { serif: 'wedge' }), /serif is "wedge", not one of none, slab/],
    ['a key only the organic library reads', bold(p, { noise: 1e6 }), /noise is 1000000/],
    ['species', bold(p, { species: { style: {}, seed: 1e300 } }), /species\.seed/],
    ['delta', on(p, { paramDeltas: { weight: 300 } }), /master "bold": glyph "n" takes weight to 458 \(delta 300\), out of range \(1 to 400\)/],
    ['delta on what is not a number', on(p, { paramDeltas: { terminal: 1 } }), /terminal/],
    ['nudge', on(p, { nudges: [{ stroke: 0, node: 0, dx: 1e9, dy: 0 }] }), /dx/],
    ['side', on(p, { lsb: -1e9 }), /lsb/],
    ['kerning', { ...p, kerning: { ...p.kerning, manual: { 'n o': 1e9 } } }, /n o/],
    ['kerning strength', { ...p, kerning: { ...p.kerning, strength: -1 } }, /strength/],
    ['a skin nobody has', { ...p, skin: { id: 'nadie', seed: 1, knobs: {} } }, /skin/],
    ['the seed of a skin', { ...p, skin: { id: 'eco', seed: 1.5, knobs: {} } }, /seed/],
    ['a knob of a skin', { ...p, skin: { id: 'eco', seed: 1, knobs: { anillos: 4000 } } }, /knob anillos of the skin is 4000, out of range \(0 to 4\)/],
    ['axis', { ...p, axes: [{ ...p.axes[0], max: 1e300 }] }, /max/],
    ['a master with no place', { ...p, masters: p.masters.map((m, i) => (i ? m : { ...m, location: {} })) }, /master "light" has no place on the axis wght/],
  ]
  for (const [name, project, why] of cases) test(name, async () => {
    for (const [method, path] of [['PUT', '/api/projects/una'], ['POST', '/api/projects/una/preview']]) {
      const r = await call(method, path, { project })
      expect([path, r.status, r.body.error]).toEqual([path, 400, expect.stringMatching(why)])
    }
    expect((await lab.store.get('una')).rev).toBe(0)
  })
  test('Infinity, as a client can write it', async () => {
    const r = await call('PUT', '/api/projects/una', JSON.stringify({ project: bold(p, { weight: 777 }) }).replace('777', '1e999'))
    expect([r.status, r.body.error]).toEqual([400, expect.stringContaining('weight is Infinity')])
  })
})

test('what the designer types past a slider, and the keys a library keeps for itself, are stored untouched', async () => {
  const cur = await lab.store.get('una'), params = { xHeight: 690, ascender: 900, hook: 1.25, thorns: 0.7, propio: { a: 1 } }
  const r = await call('PUT', '/api/projects/una', { project: bold(cur, params) })
  expect([r.status, r.body.masters[2].params]).toEqual([200, { ...cur.masters[2].params, ...params }])
})

test('proposals, history and the bin go through the same door', async () => {
  const p = await lab.store.create('Dos', 'dos')
  const delta = await call('POST', '/api/projects/dos/proposals', { title: 't', patch: { glyphEdits: { n: { paramDeltas: { xHeight: -500 } } } } })
  expect([delta.status, delta.body.error]).toEqual([400, expect.stringContaining('takes xHeight to 20')])
  // a delta that fits the family, under params only tried on
  await call('PUT', '/api/projects/dos', { project: on(p, { paramDeltas: { xHeight: -300 } }) })
  expect((await call('GET', `/api/projects/dos/render.png?text=n&params=${encodeURIComponent('{"xHeight":400}')}`)).body.error).toContain('takes xHeight to 100')

  const file = join(root, 'dos', 'history', '0.json'), snap = await Bun.file(file).json()
  await Bun.write(file, JSON.stringify({ ...snap, project: bold(snap.project, { xHeight: 0 }) }))
  const back = await call('POST', '/api/projects/dos/restore', { rev: 0 })
  expect([back.status, back.body.data.field, back.body.data.reason, (await lab.store.get('dos')).rev]).toEqual([422, 'masters.bold', expect.stringContaining('xHeight is 0'), 1])

  const { entry } = (await call('DELETE', '/api/projects/dos')).body, binned = join(root, '_papelera', entry, 'project.json')
  await Bun.write(binned, JSON.stringify(bold(await Bun.file(binned).json(), { weight: 1e9 })))
  // back under its own id it is the file it was; under another it is written again, and that is the door
  await cp(join(root, 'una'), join(root, 'dos'), { recursive: true })
  const out = await call('POST', `/api/trash/${entry}/restore`, {})
  expect([out.status, out.body.reason, (await call('GET', '/api/trash')).body.length]).toEqual([409, expect.stringContaining('weight is 1000000000'), 1])
})

test('a skin goes with its project: history, the bin, and back through the door', async () => {
  const p = await lab.store.create('Vestida', 'vestida'), skin = { id: 'cortes', seed: 7, knobs: { hueco: 20 } }
  expect((await call('PUT', '/api/projects/vestida', { project: { ...p, skin } })).status).toBe(200)
  const { skin: _, ...off } = await lab.store.get('vestida')
  await call('PUT', '/api/projects/vestida', { project: off })
  expect('skin' in (await lab.store.get('vestida'))).toBe(false)
  await call('POST', '/api/projects/vestida/restore', { rev: 1 })
  expect((await lab.store.get('vestida')).skin).toEqual(skin)
  const again = await call('DELETE', '/api/projects/vestida')
  await call('POST', `/api/trash/${again.body.entry}/restore`, {})
  expect((await lab.store.get('vestida')).skin).toEqual(skin)

  const { entry } = (await call('DELETE', '/api/projects/vestida')).body, binned = join(root, '_papelera', entry, 'project.json')
  await Bun.write(binned, JSON.stringify({ ...(await Bun.file(binned).json()), skin: { ...skin, id: 'nadie' } }))
  const out = await call('POST', `/api/trash/${entry}/restore`, {})
  expect([out.status, out.body.error]).toEqual([422, expect.stringContaining('lleva la piel «nadie», que este laboratorio no tiene')])
})

test('a place on the axis that is not a number is refused', async () => {
  for (const q of ['location=wght:abc', 'location=%7Bmal', 'locations=wght:1e999']) expect([q, (await call('GET', `/api/projects/una/render.png?text=n&${q}`)).status]).toEqual([q, 400])
})

describe('a drawing that does not end', () => {
  const p = newProject('x', 'X')
  test('its process is ended, the caller is told, and the next job is served', async () => {
    const w = createWorker('bucle', { cmd: [process.execPath, '-e', 'await Bun.write(Bun.stdout, `pid ${process.pid}\\n`); while (true);'] }), t0 = performance.now()
    const said: string[] = [], { error } = console
    console.error = (s: string) => void said.push(s)
    const late = await w.request('x', {}, 700).catch((e) => e as HttpError) as HttpError
    console.error = error
    expect([late.status, late.message]).toEqual([503, expect.stringContaining('Tardó más de 0.7 s')])
    expect(performance.now() - t0).toBeLessThan(5000)
    const pid = Number(said.join(' ').match(/pid (\d+)/)![1])
    await Bun.sleep(200)
    expect(() => process.kill(pid, 0)).toThrow()
    w.stop()
  })
  test('what nobody waits for leaves the queue, unless somebody else asked for the same', async () => {
    const w = createWorker('cola', { cmd: [process.execPath, '-e', 'for await (const l of console) { await Bun.sleep(300); console.log(JSON.stringify({ id: JSON.parse(l).id, ok: true, result: JSON.parse(l).cmd })) }'] })
    const gone = new AbortController(), t0 = performance.now(), first = w.request('a')
    const left = Array.from({ length: 20 }, () => w.request('b', {}, 9000, gone.signal).catch((e) => e.status)), last = w.request('c')
    gone.abort()
    expect([await first, await last, ...new Set(await Promise.all(left))]).toEqual(['a', 'c', 503])
    expect(performance.now() - t0).toBeLessThan(3000)
    w.stop()
    const one = new AbortController(), q = { ...p, id: 'cola' }, asked = [lab.preview.get(q, { wght: 500 }, one.signal), lab.preview.get(q, { wght: 500 })]
    one.abort()
    expect((await asked[1]).ttf.length).toBeGreaterThan(1000)
    await asked[0]
  })
  /**
   * A process that answers until it is told to `mute` (it closes its output and goes on living, which is what the lab sees when it loses the pipe of a process)
   * or to `quit` (it closes its output and, a moment later, ends with code 9). In Python, because Bun 1.3.10 does not let a script close its own output (1.5.0 does on macOS; not tried on Windows);
   * and not the python of .venv, which on Windows is a launcher that keeps the output open.
   */
  const talker = () => {
    const venv = join(PIPELINE_DIR, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
    const python = Bun.spawnSync([venv, '-c', 'import sys; print(sys._base_executable)']).stdout.toString().trim()
    const talk = ['import json, os, sys, time', 'for line in sys.stdin:', '    job = json.loads(line)', "    if job['cmd'] == 'mute': os.close(1)", "    elif job['cmd'] == 'quit': os.close(1); time.sleep(0.05); os._exit(9)", "    else: os.write(1, (json.dumps({'id': job['id'], 'ok': True, 'result': job['cmd']}) + '\\n').encode())"].join('\n')
    return createWorker('mudo', { cmd: [python, '-u', '-c', talk] })
  }
  test('a process that stops talking without ending is replaced, and nobody waits for the limit', async () => {
    const w = talker(), t0 = performance.now()
    expect(await w.request('a')).toBe('a')
    const lost = await w.request('mute', {}, 20_000).catch((e: Error) => e.message)
    expect([lost, performance.now() - t0 < 10_000]).toEqual([expect.stringContaining('mudo'), true])
    expect(await w.request('b')).toBe('b')
    w.stop()
  }, 40_000)
  test('what was queued behind a lost job is served without another request', async () => {
    const w = talker()
    const lost = w.request('mute', {}, 20_000).catch((e: Error) => e.message)
    const next = w.request('b')
    expect(await lost).toContain('mudo')
    expect(await Promise.race([next, Bun.sleep(10_000).then(() => 'still in the queue')])).toBe('b')
    w.stop()
    await next.catch(() => {})
  }, 40_000)
  test('a process that closes its output as it ends still says its code', async () => {
    const w = talker()
    expect(await w.request('quit', {}, 20_000).catch((e: Error) => e.message)).toBe('mudo worker exited with code 9')
    w.stop()
  }, 40_000)
  test('an output that breaks counts as one that ends', async () => {
    const was = Bun.spawn, killed: string[] = []
    Bun.spawn = (() => ({ stdin: { write: () => {}, flush: () => {} }, stdout: new ReadableStream({ start: (c) => void setTimeout(() => c.error(new Error('broken pipe')), 20) }), exited: new Promise(() => {}), kill: () => killed.push('killed') })) as never
    try {
      const w = createWorker('roto', { cmd: ['x'] }), t0 = performance.now()
      const lost = await w.request('a', {}, 5000).catch((e: Error) => e.message)
      expect([lost, performance.now() - t0 < 2000, killed]).toEqual([expect.stringContaining('roto'), true, ['killed']])
      w.stop()
    } finally {
      Bun.spawn = was
    }
  })
  test('previews, specimens and releases recover', async () => {
    const rows = [{ params: DEFAULT_PARAMS }]
    expect([await drawIR(p, { wght: 400 }, 1).catch((e) => e.status), await renderPng(p, { text: 'n', rows }, 1).catch((e) => e.status), await drawIR(p, undefined, 1).catch((e) => e.status)]).toEqual([503, 503, 503])
    expect([(await drawIR(p, { wght: 400 })).masters.length, (await drawIR(p)).masters.length, (await renderPng(p, { text: 'n', rows })).length > 100]).toEqual([1, 3, true])
  })
})
