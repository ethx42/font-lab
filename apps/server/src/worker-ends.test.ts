import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PIPELINE_DIR } from './config'
import { erase } from './disk'
import { createWorker } from './worker'

// The Python worker never outlives whoever started it, and neither does what it started. The worker here is the real one, with two jobs
// that do not end by themselves: `slow`, and `qa` with a stand-in for Font Bakery that starts another process, as the real one does. `qa` can also be given
// a stand-in for the sanitizer that stays.
const WINDOWS = process.platform === 'win32', measured = (what: string) => console.log(`[measured] ${process.platform}: ${what}`)
const VENV = join(PIPELINE_DIR, '.venv', WINDOWS ? 'Scripts/python.exe' : 'bin/python')
let dir: string
/** As on Windows, where a job of the system ends what Font Bakery started, with one that does this. */
const job32 = (does: string) => `from fontlab import job, qa\nsys.platform = 'win32'\n${does}`
const NO_JOB = job32(`def none():\n    raise OSError('no job')\njob._kernel = none`)
/** Python text of each way in which ending Font Bakery can go wrong. */
const FAULTS = {
  'nothing goes wrong': '',
  'the system gives no job': NO_JOB,
  'one in the job does not end': job32(`real_others = qa.end_others\nqa.end_others = lambda: (real_others(), time.sleep(5))`),
  'it had ended already': `def gone(*a):\n    raise ProcessLookupError()\nos.killpg = gone\nsubprocess.Popen.kill = gone`,
  'it is not allowed': `def denied(*a):\n    raise PermissionError()\nos.killpg = denied\nsubprocess.Popen.kill = denied`,
  'all of it fails': `def broken():\n    raise RuntimeError()\nworker.stop_children = broken`,
  'something nobody thought of': `def odd(*a, **k):\n    raise ValueError()\nos.killpg = odd\nsubprocess.Popen.kill = odd`,
}
/** The limit of Font Bakery, which is 10 minutes, in 1 s. */
const SHORT = `real = subprocess.Popen.communicate\nsubprocess.Popen.communicate = lambda self, input=None, timeout=None: real(self, input, 1 if timeout == 600 else timeout)`

/** In the place of the sanitizer, Python: what it is given for a font is then what it runs, and `stays.ttf` never ends. */
const SANITIZER = `import ots\nots.OTS_SANITIZE = sys.executable`
/** The limit of the sanitizer, which is 1 minute, in 1 s. */
const SHORT_SANITIZER = `real = subprocess.Popen.communicate\nsubprocess.Popen.communicate = lambda self, input=None, timeout=None: real(self, input, 1 if timeout == 60 else timeout)`
/** It hears neither the end of its input nor a signal, and it does not end what it started. */
const DEAF = `import signal\nos._exit = lambda code: time.sleep(100)\nworker.stop_children = lambda: None`
/** The worker as a file to run, changed by `patch`. Each process writes its number in the folder. */
const script = async (patch = '') => {
  const file = join(dir, 'tied.py'), at = (name: string) => JSON.stringify(join(dir, `${name}.pid`)), note = (name: string) => `open(${at(name)} + '.part', 'w').write(str(os.getpid())); os.replace(${at(name)} + '.part', ${at(name)})`
  await mkdir(join(dir, 'fontbakery'), { recursive: true })
  await Bun.write(join(dir, 'fontbakery/__init__.py'), '')
  await Bun.write(join(dir, 'fontbakery/started.py'), `import os, time\n${note('started')}\ntime.sleep(100)\n`)
  await Bun.write(join(dir, 'fontbakery/__main__.py'), `import os, subprocess, sys, time\n${note('fontbakery')}\nsubprocess.Popen([sys.executable, '-m', 'fontbakery.started'], stdout=sys.stdout, stderr=sys.stderr)\ntime.sleep(100)\n`)
  await Bun.write(join(dir, 'stays.ttf'), `import os, time\n${note('sanitizer')}\ntime.sleep(100)\n`)
  await Bun.write(file, `import os, subprocess, sys, time
sys.path.insert(0, ${JSON.stringify(PIPELINE_DIR)})
os.environ['PYTHONPATH'] = ${JSON.stringify(dir)}
from fontlab import worker
real_handle = worker.handle
def handle(req):
    if req['cmd'] == 'slow':
        ${note('slow')}
        time.sleep(100)
    return real_handle(req)
worker.handle = handle
${note('worker')}
${patch}
worker.main()
`)
  return file
}
const numberOf = async (name: string) => {
  const file = join(dir, `${name}.pid`)
  // a file just made is empty, and `Number('')` is 0: a signal to 0 goes to everybody who runs these tests
  for (let i = 0; i < 1500; i++) {
    const pid = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0
    if (pid > 1) return pid
    await Bun.sleep(20)
  }
  throw new Error(`no number in ${name}.pid after 30 s`)
}
/** A process that has ended and waits to be collected is over too. */
const over = (pid: number) => {
  try {
    if (process.platform === 'linux') return /\) [ZX] /.test(readFileSync(`/proc/${pid}/stat`, 'utf8'))
    process.kill(pid, 0)
    return false
  } catch {
    return true
  }
}
/** ms until each of them is over; one that is still there after `limit` is null: more than the 5 s that the worker gives to what it started. */
const ends = async (names: string[], limit = 9_000) => {
  const pids = await Promise.all(names.map(numberOf)), at: Record<string, number | null> = {}
  return () => Promise.all(pids.map(async (pid, i) => {
    const since = performance.now()
    while (!over(pid) && performance.now() - since < limit) await Bun.sleep(2)
    at[names[i]] = over(pid) ? Math.round(performance.now() - since) : null
  })).then(() => at)
}
const CHECKS = ['worker', 'fontbakery', 'started'], job = (id: number, cmd: string, otsPaths: string[] = []) => `${JSON.stringify({ id, cmd, payload: { paths: ['x/a.ttf'], otsPaths } })}\n`
const start = (cmd: string[]) => Bun.spawn(cmd, { cwd: PIPELINE_DIR, stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' })
const byUv = (file: string) => ['uv', 'run', '--quiet', 'python', '-u', file]

beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'fontlab-ends-')) })
afterEach(async () => {
  // what a test that failed, or one that is about failing to end them, leaves behind
  for (const f of await readdir(dir)) {
    const pid = f.endsWith('.pid') && Number(readFileSync(join(dir, f), 'utf8'))
    if (pid && !over(pid)) try { process.kill(pid, 9) } catch {}
  }
  await erase(dir).catch(() => {})
})

describe('its input closes, which is what it sees of a lab that is gone', () => {
  test.each([['while it waits', '', ['worker']], ['in the middle of a job', 'slow', ['worker', 'slow']], ['in the middle of the checks', 'qa', CHECKS]])('%s', async (when, cmd, names) => {
    const p = start(byUv(await script()))
    if (cmd) p.stdin.write(job(1, cmd)), p.stdin.flush()
    const left = await ends(names)
    p.stdin.end()
    const at = await left()
    measured(`input closed ${when}: ${JSON.stringify(at)}`)
    expect(Object.entries(at).filter(([, ms]) => ms === null)).toEqual([])
  }, 60_000)

  test('while a font is being sanitized', async () => {
    const p = start(byUv(await script(SANITIZER)))
    p.stdin.write(job(1, 'qa', [join(dir, 'stays.ttf')])), p.stdin.flush()
    const left = await ends(['worker', 'sanitizer'])
    p.stdin.end()
    const at = await left()
    measured(`input closed while a font is being sanitized: ${JSON.stringify(at)}`)
    expect(Object.entries(at).filter(([, ms]) => ms === null)).toEqual([])
  }, 60_000)
})

test('a sanitizer past its limit is ended, the font is a check that failed and says why, and the worker goes on', async () => {
  const w = createWorker('limite', { cmd: byUv(await script(`${SANITIZER}\n${SHORT_SANITIZER}`)) })
  await w.request('ping')
  // no TTF for Font Bakery: the sanitizer alone
  const said = await w.request<{ ots: { file: string; pass: boolean; message: string }[] }>('qa', { paths: [], otsPaths: [join(dir, 'stays.ttf')] }, 20_000).catch((e: Error) => e.message)
  const at = await (await ends(['sanitizer']))()
  measured(`a sanitizer past a limit of 1 s: ${JSON.stringify(at)}`)
  expect(said).toMatchObject({ ots: [{ file: 'stays.ttf', pass: false, message: expect.stringContaining('timed out after 1 seconds') }] })
  expect(at.sanitizer).not.toBeNull()
  expect(await w.request<object>('ping')).toEqual({ pong: true })
  w.stop()
}, 60_000)

test.each(Object.entries(FAULTS))('it ends even if Font Bakery cannot be ended: %s', async (fault, patch) => {
  const p = start(byUv(await script(patch)))
  p.stdin.write(job(1, 'qa')), p.stdin.flush()
  await numberOf('started')
  const left = await ends(['worker'])
  p.stdin.end()
  const { worker } = await left()
  measured(`input closed, ${fault}: the worker after ${worker} ms`)
  expect(worker).not.toBeNull()
}, 60_000)

// signals are of macOS and Linux; on Windows closing the console ends all that is on it
describe.skipIf(WINDOWS)('it is told to end, as by Ctrl-C, a terminal that closes or the lab', () => {
  test.each(['SIGINT', 'SIGHUP', 'SIGTERM'] as const)('%s', async (signal) => {
    const p = start([VENV, '-u', await script()])
    p.stdin.write(job(1, 'qa')), p.stdin.flush()
    const left = await ends(CHECKS)
    p.kill(signal)
    const at = await left()
    measured(`${signal} in the middle of the checks: ${JSON.stringify(at)}`)
    expect(Object.entries(at).filter(([, ms]) => ms === null)).toEqual([])
  }, 60_000)
})

test.each([['is ended with what it started', '', ['fontbakery', 'started']], ['does not keep the worker waiting for what it could not end', `\ndef gone(*a):\n    raise ProcessLookupError()\nos.killpg = gone`, ['fontbakery']]])('Font Bakery past its limit %s, and the worker says so and goes on', async (what, patch, names) => {
  const w = createWorker('limite', { cmd: byUv(await script(SHORT + patch)) })
  await w.request('ping')
  const t = performance.now(), said = await w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, 20_000).catch((e: Error) => e.message), told = Math.round(performance.now() - t)
  const at = await (await ends(names))()
  measured(`Font Bakery past a limit of 1 s ${what}: told after ${told} ms, ${JSON.stringify(at)}`)
  expect(said).toContain('TimeoutExpired')
  expect(Object.values(at)).not.toContain(null)
  expect(await w.request<object>('ping')).toEqual({ pong: true })
  w.stop()
}, 60_000)

describe('the lab goes on and its worker does not: no two of them write at once', () => {
  /** What stands between the lab and Python, and does not pass on that it is ended: `uv` on Windows, and on every system this one. `detached`: on Windows Bun would end Python with it, and `uv` does not. `deaf`: it does not even end. */
  const between = async (file: string, deaf: boolean) => {
    const relay = join(dir, 'relay.ts')
    await Bun.write(relay, `import { writeFileSync } from 'node:fs'\n${deaf ? "process.on('SIGTERM', () => {})\n" : ''}writeFileSync(${JSON.stringify(join(dir, 'relay.pid'))}, String(process.pid))\nconst p = Bun.spawn([${JSON.stringify(VENV)}, '-u', ${JSON.stringify(file)}], { cwd: ${JSON.stringify(PIPELINE_DIR)}, stdio: ['inherit', 'inherit', 'inherit'], detached: true })\nawait p.exited\n`)
    return [process.execPath, relay]
  }
  const make = async (how: string, patch = '') => {
    const file = await script(patch)
    return createWorker('sustituido', { cmd: how === 'uv' ? byUv(file) : await between(file, how === 'one that does not listen') })
  }
  test.each([['a job over its limit', 'uv'], ['a job over its limit', 'another process'], ['a job over its limit', 'one that does not listen'], ['the lab lets it rest', 'uv'], ['the lab lets it rest', 'another process'], ['what is in between ends by itself', 'another process']])('%s, through %s', async (why, how) => {
    const w = await make(how), limit = why === 'a job over its limit' ? 6_000 : 90_000
    // awake first, so that the limit is of the job alone
    await w.request('ping')
    const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, limit).catch((e: Error) => e.message)
    const left = await ends(CHECKS)
    if (why === 'the lab lets it rest') w.rest()
    if (why === 'what is in between ends by itself') process.kill(await numberOf('relay'), 9)
    expect(await lost).toBeString()
    const at = await left()
    measured(`${why}, through ${how}: ${JSON.stringify(at)}`)
    w.stop()
    expect(Object.entries(at).filter(([, ms]) => ms === null)).toEqual([])
  }, 60_000)

  test.each([['whoever asked stops it', 'uv'], ['whoever asked stops it', 'another process'], ['whoever asked stops it', 'one that does not listen'], ['a job over its limit', 'uv'], ['the lab lets it rest', 'uv'], ['the lab lets it rest', 'another process']])('Python that does not listen is ended by force, with what it started: %s, through %s', async (why, how) => {
    const w = await make(how, DEAF), order = new AbortController(), limit = why === 'a job over its limit' ? 6_000 : 90_000
    // of another lab: nothing is done to it
    const other = start(byUv(join(dir, 'tied.py')))
    await rm(join(dir, 'worker.pid'), { force: true })
    const others = await numberOf('worker')
    await rm(join(dir, 'worker.pid'))
    let pids: number[] = []
    try {
      await w.request('ping')
      const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, limit, order.signal, true).catch((e: Error) => e)
      pids = await Promise.all(CHECKS.map(numberOf))
      const t = performance.now()
      if (why === 'whoever asked stops it') order.abort()
      if (why === 'the lab lets it rest') await Promise.all([w.rest(), lost])
      const said = (await lost) as Error
      if (why === 'whoever asked stops it') expect(said).toBe(order.signal.reason)
      if (why === 'a job over its limit') expect(said.message).toContain('Tardó más de 6 s')
      measured(`deaf, ${why}, through ${how}: told after ${Math.round(performance.now() - t)} ms`)
      expect([pids.map(over), over(others)]).toEqual([CHECKS.map(() => true), false])
      expect(await w.request<object>('ping')).toEqual({ pong: true })
    } finally {
      other.kill(9)
      for (const pid of [others, ...pids]) if (!over(pid)) process.kill(pid, 9)
      await w.stop()
    }
  }, 60_000)
})

describe('ended as on Windows, where one is ended by the number it said and the system ends the rest', () => {
  // of a Python ended by force only Windows ends what it started: elsewhere the lab looks for them itself, and here it does as on Windows
  const HERE = WINDOWS ? CHECKS : ['worker']
  const ended = async (does: string, patch = DEAF) => {
    const file = await script(patch), p = Bun.spawn([process.execPath, '--no-env-file', join(import.meta.dir, 'ending.fixture.ts'), does, file, join(dir, 'started.pid')], { stdin: 'ignore', stdout: 'pipe', stderr: 'inherit' })
    let out = ''
    for await (const chunk of p.stdout.pipeThrough(new TextDecoderStream())) if ((out += chunk).includes('}\n')) break
    const pids = await Promise.all(CHECKS.map(numberOf)), gone = (patch ? HERE : CHECKS).map((name) => over(pids[CHECKS.indexOf(name)]))
    p.kill(9)
    await p.exited
    for (const pid of pids) if (!over(pid)) process.kill(pid, 9)
    measured(`as on Windows, one that ${does}: ${out.trim()}`)
    return { ...(JSON.parse(out) as { stopped: boolean; ms: number; still: number; told: (string | number)[] }), gone, worker: pids[0] }
  }
  test('one that listens ends by itself, with what it started, and nobody is ended by force', async () => {
    const { stopped, still, gone, told } = await ended('listens', '')
    expect([stopped, gone, told]).toEqual([true, CHECKS.map(() => true), []])
    expect(still).toBeLessThan(1_000)
  }, 60_000)

  test('one that is deaf is ended by its number, once the one in between is gone, and the lab does not stop', async () => {
    const { stopped, still, gone, told, worker } = await ended('is deaf')
    expect([stopped, gone, told]).toEqual([true, HERE.map(() => true), ['itself', worker]])
    expect(still).toBeLessThan(1_000)
  }, 60_000)

  test('with nothing that can end it, it does not say that it did', async () => {
    const { stopped, still, gone, told, worker } = await ended('is not ended by its number')
    expect([stopped, gone, told]).toEqual([false, HERE.map(() => false), ['itself', worker]])
    expect(still).toBeLessThan(1_000)
  }, 60_000)

  test('one that is not seen running is told all the same, once, and a number that is not its own any more is left alone', async () => {
    const p = Bun.spawn([process.execPath, '--no-env-file', join(import.meta.dir, 'ending.fixture.ts'), 'is not seen'], { stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' })
    expect(JSON.parse(await new Response(p.stdout).text())).toEqual({ stopped: true, told: ['itself'] })
  }, 60_000)

  test.each([['is deaf', DEAF, true], ['listens', '', false]])('without a job nobody knows what became of what it started, and it is not said to be over: one that %s', async (does, patch, forced) => {
    const { stopped, gone, told, worker } = await ended(does, `${NO_JOB}\n${patch}`)
    expect([stopped, gone[0], told]).toEqual([false, true, forced ? ['itself', worker] : []])
  }, 60_000)

  test('a number that cannot be its own, as 0, which is a whole group, is not signalled', async () => {
    const p = Bun.spawn([process.execPath, '--no-env-file', join(import.meta.dir, 'ending.fixture.ts'), 'says a wrong number'], { stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' })
    expect(JSON.parse(await new Response(p.stdout).text())).toEqual({ stopped: [true, true, true, true], told: Array(4).fill('itself') })
  }, 60_000)
})

test('it says who it is before what takes long to import', async () => {
  await mkdir(join(dir, 'slow/fontTools'), { recursive: true })
  await Bun.write(join(dir, 'slow/fontTools/__init__.py'), `import os, time\nwith open(${JSON.stringify(join(dir, 'worker.part'))}, 'w') as f:\n    f.write(str(os.getpid()))\nos.replace(${JSON.stringify(join(dir, 'worker.part'))}, ${JSON.stringify(join(dir, 'worker.pid'))})\ntime.sleep(100)\n`)
  const p = start(['uv', 'run', '--quiet', 'python', '-u', '-c', `import runpy, sys\nsys.path.insert(0, ${JSON.stringify(join(dir, 'slow'))})\nrunpy.run_module('fontlab.worker', run_name='__main__', alter_sys=True)`])
  const pid = await numberOf('worker'), first = p.stdout.getReader().read().then(({ value }) => new TextDecoder().decode(value))
  const said = await Promise.race([first, Bun.sleep(3_000).then(() => 'nothing')])
  process.kill(pid, 9)
  expect(said).toStartWith(`{"pid": ${pid}, `)
}, 60_000)

test.skipIf(!WINDOWS)('a worker that another program ends takes with it all that it started: the system does it', async () => {
  const p = start(byUv(await script(DEAF)))
  p.stdin.write(job(1, 'qa')), p.stdin.flush()
  const left = await ends(CHECKS)
  process.kill(await numberOf('worker'), 9)
  const at = await left()
  measured(`ended by another program in the middle of the checks: ${JSON.stringify(at)}`)
  expect(Object.values(at)).not.toContain(null)
}, 60_000)

test('one that is ended before it has said its number ends as soon as it looks at its input', async () => {
  // `worker.pid` is written before the wait, and the number is said after it
  const w = createWorker('temprano', { cmd: byUv(await script('time.sleep(1.5)')) }), order = new AbortController()
  const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, 90_000, order.signal, true).catch((e) => e)
  const pid = await numberOf('worker'), t = performance.now()
  order.abort()
  expect(await lost).toBe(order.signal.reason)
  measured(`ended before it said its number: told after ${Math.round(performance.now() - t)} ms`)
  for (let i = 0; i < 50 && !over(pid); i++) await Bun.sleep(10)
  expect([over(pid), existsSync(join(dir, 'fontbakery.pid'))]).toEqual([true, false])
  await w.stop()
}, 60_000)

test('one that says no number, as the process that draws, is ended with what it started', async () => {
  const file = join(dir, 'draws.ts'), note = (name: string) => `writeFileSync(${JSON.stringify(join(dir, `${name}.part`))}, String(process.pid)); renameSync(${JSON.stringify(join(dir, `${name}.part`))}, ${JSON.stringify(join(dir, `${name}.pid`))})`
  await Bun.write(join(dir, 'paints.ts'), `import { renameSync, writeFileSync } from 'node:fs'\n${note('paints')}\nsetTimeout(() => {}, 100_000)\n`)
  await Bun.write(file, `import { renameSync, writeFileSync } from 'node:fs'\nprocess.on('SIGTERM', () => {})\n${note('draws')}\nBun.spawn([process.execPath, ${JSON.stringify(join(dir, 'paints.ts'))}], { stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' })\nfor (;;) await Bun.sleep(1000)\n`)
  const w = createWorker('dibuja', { cmd: [process.execPath, file] }), order = new AbortController()
  const lost = w.request('a', {}, 90_000, order.signal, true).catch((e) => e)
  const pids = await Promise.all(['draws', 'paints'].map(numberOf)), t = performance.now()
  order.abort()
  expect(await lost).toBe(order.signal.reason)
  measured(`one that says no number: told after ${Math.round(performance.now() - t)} ms`)
  for (let i = 0; i < 50 && !pids.every(over); i++) await Bun.sleep(10)
  expect(pids.map(over)).toEqual([true, true])
  await w.stop()
}, 60_000)

describe('a job that whoever asked for it ends', () => {
  test.each([['the checks', '', CHECKS], ['a font being sanitized', SANITIZER, ['worker', 'sanitizer']]])('%s: when it says so all of it is gone, and the next one is done', async (what, patch, names) => {
    const w = createWorker('detenido', { cmd: byUv(await script(patch)) }), order = new AbortController()
    await w.request('ping')
    const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: patch ? [join(dir, 'stays.ttf')] : [] }, 90_000, order.signal, true).then(() => 'done', (e) => e)
    const pids = await Promise.all(names.map(numberOf)), next = w.request<object>('ping'), t = performance.now()
    order.abort()
    expect(await lost).toBe(order.signal.reason)
    const told = Math.round(performance.now() - t)
    // Windows takes a moment to let go of the number of a process that has closed its output
    for (let i = 0; i < 50 && !pids.every(over); i++) await Bun.sleep(10)
    measured(`${what} ended: told after ${told} ms`)
    expect(pids.map(over)).toEqual(names.map(() => true))
    expect(told).toBeLessThan(7_000)
    expect(await next).toEqual({ pong: true })
    w.stop()
  }, 60_000)

  test('stopping the worker meanwhile waits for that ending too', async () => {
    const w = createWorker('detenido', { cmd: byUv(await script(DEAF)) }), order = new AbortController()
    await w.request('ping')
    const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, 90_000, order.signal, true).catch((e) => e)
    const pids = await Promise.all(CHECKS.map(numberOf))
    order.abort()
    expect(await w.stop()).toBe(true)
    const gone = pids.map(over)
    await lost
    expect(gone).toEqual(CHECKS.map(() => true))
  }, 60_000)

  test('without that, one that had started goes on', async () => {
    const w = createWorker('seguido', { cmd: byUv(await script()) }), gone = new AbortController()
    const run = w.request<object>('ping', {}, 30_000, gone.signal)
    gone.abort()
    expect(await run).toEqual({ pong: true })
    w.stop()
  }, 60_000)
})

test('all that was asked is answered, in its order, while the input stays open', async () => {
  const p = start(byUv(await script()))
  for (const [i, cmd] of ['ping', 'nothing', 'ping'].entries()) p.stdin.write(job(i, cmd))
  p.stdin.flush()
  let out = ''
  for await (const chunk of p.stdout.pipeThrough(new TextDecoderStream())) if ((out += chunk).split('\n').length > 4) break
  p.stdin.end()
  const [first, ...answers] = out.trim().split('\n').map((l) => JSON.parse(l))
  // before anything else, who it is
  expect(first).toEqual({ pid: await numberOf('worker'), job: WINDOWS ? true : null })
  expect(answers.map(({ id, ok }) => [id, ok])).toEqual([[0, true], [1, false], [2, true]])
  expect(await p.exited).toBe(0)
}, 60_000)
