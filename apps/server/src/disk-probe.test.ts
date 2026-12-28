import { afterAll, beforeAll, expect, test } from 'bun:test'
import { access, appendFile, mkdir, mkdtemp, open, readdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { defsOf } from '@lab/engine'
import { createApp } from './app'
import { disk, move, readJson, readText, turns, writeJson } from './disk'
import { createLab } from './lab'
import { going, watchDisk, within } from './watch.fixture'

/**
 * What `disk.ts` takes for granted of the system it runs on, asked of the real disk, one thing in each test.
 * What the system does is printed as `[measured]`, which the run of all the tests lets through; what is asserted is that the lab's own work was done.
 */
let root: string
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-probe-')) })
afterAll(() => rm(root, { recursive: true, force: true }))

const N = 100, BODY = JSON.stringify({ x: 'x'.repeat(200_000) })
/** Over the 256 kB that Bun reads in one go: past that, `readFile` asks for the size and reads again. A drawn typeface is this long. */
const LONG = JSON.stringify({ x: 'x'.repeat(475_000) })
const say = (what: string, facts: string) => console.log(`[measured] ${process.platform}, ${what}: ${facts}`)

/** Puts a new file over another, waiting for nothing: how many were refused at the first try, by what code, and the longest time until it was let. */
const replacing = async (what: string, before: (path: string) => Promise<unknown>, body = BODY) => {
  const path = join(root, `${what.replace(/\W+/g, '-')}.json`), codes: Record<string, number> = {}
  let refused = 0, longest = 0
  await writeFile(path, body)
  for (let i = 0; i < N; i++) {
    const next = `${path}.${i}.tmp`, f = await open(next, 'wx')
    await f.writeFile(body)
    await f.close()
    await before(path)
    const t0 = performance.now()
    for (let tries = 0; ; tries++) {
      try {
        await rename(next, path)
        break
      } catch (e: any) {
        if (!tries) refused++
        codes[e.code] = (codes[e.code] ?? 0) + 1
        // `disk.ts` waits 2.5 s; what the lab does not do is only told
        if (performance.now() - t0 > 2500) {
          say(`a rename over a file ${what}`, `still refused (${e.code}) after 2.5 s, at file ${i}`)
          if (what.includes('Bun.file')) return
          throw new Error(`${what}: still refused (${e.code}) after 2.5 s, at file ${i}`)
        }
        await Bun.sleep(1)
      }
    }
    if (performance.now() - t0 > longest) longest = performance.now() - t0
  }
  say(`a rename over a file ${what}`, `${refused} of ${N} refused at the first try ${JSON.stringify(codes)}, the longest ${longest.toFixed(1)} ms`)
}

const BEFORE: Record<string, (path: string) => Promise<unknown>> = {
  'that nobody has read': async () => {},
  'after readFile': (p) => readFile(p),
  // the lab does not read this way: on Windows it answers before it closes the file
  'after Bun.file().json()': (p) => Bun.file(p).json(),
  'after stat': (p) => stat(p),
  'after access': (p) => access(p),
  'after readdir of its folder': () => readdir(root),
  'after appendFile': (p) => appendFile(p, ' '),
}
for (const [what, before] of Object.entries(BEFORE)) test(`measured: a rename over a file ${what}`, () => replacing(what, before), 60_000)

test('measured: a rename over a long file after readFile', () => replacing('of 475 kB after readFile', (p) => readFile(p), LONG), 60_000)

test('measured: a rename over a file while others ask for its size or its folder, which take no turn', async () => {
  const readers = going()
  const path = join(root, 'asked.json')
  await writeFile(path, BODY)
  const asking = [() => stat(path), () => access(path), () => readdir(root)].map(async (ask) => { while (readers.on) { await ask().catch(() => {}); await new Promise<void>((r) => setImmediate(r)) } })
  let refused = 0, renames = 0
  const real = disk.rename
  disk.rename = (async (from: string, to: string) => { renames++; await real(from, to).catch((e) => { refused++; throw e }) }) as typeof real
  try {
    for (let n = 0; n < N; n++) await writeJson(path, { n })
  } finally {
    disk.rename = real
    readers.off()
    await Promise.all(asking)
  }
  say('saves while stat, access and readdir are asked', `${refused} of ${renames} tries refused`)
  expect(await readJson(path)).toEqual({ n: N - 1 })
}, 60_000)

/**
 * Where the time of a save goes while three readers never pause, by the way they read and by whether the file saved is theirs.
 * More than one try on another file: handles stay open long after their answer. One try and slow calls there: the calls wait in line, for the loop (the immediate is as late) or for the disk (it is not).
 * More tries only on their own file: what they read is held for a moment. `readJson` is how the lab reads, and gives the loop its turn.
 */
const READERS: Record<string, (path: string) => Promise<unknown>> = {
  nobody: () => Bun.sleep(5),
  'Bun.file': (p) => Bun.file(p).json(),
  readFile: async (p) => new Blob([await readFile(p)]).json(),
  'the lab': (p) => readJson(p),
}
for (const [who, read] of Object.entries(READERS)) for (const theirs of [false, true]) test(`measured: saving ${theirs ? 'the file' : 'another file than the one'} that is read all the time by ${who}`, async () => {
  const dir = await mkdtemp(join(root, 'busy-')), big = join(dir, 'big.json'), target = theirs ? big : join(dir, 'small.json'), t0 = performance.now(), past = () => performance.now() - t0 > 20_000
  await writeFile(big, BODY)
  await writeFile(target, BODY)
  const asked = going()
  let reads = 0, saves = 0
  const codes: Record<string, number> = {}, spent: Record<string, number> = {}, tries: number[] = []
  const count = (what: string) => { codes[what] = (codes[what] ?? 0) + 1 }
  const timed = async <T>(what: string, fn: () => Promise<T>) => { const t = performance.now(); try { return await fn() } finally { spent[what] = (spent[what] ?? 0) + performance.now() - t } }
  const readers = Array.from({ length: 3 }, async () => { while (asked.on && !past()) { await read(big).catch((e) => count(`read ${e.code ?? e.name}`)); reads++ } })
  try {
    for (; saves < 10 && !past(); saves++) {
      const next = `${target}.${saves}.tmp`, f = await timed('open', () => open(next, 'wx'))
      await timed('write', () => f.writeFile(BODY))
      await timed('sync', () => f.sync())
      await timed('close', () => f.close())
      for (let n = 1; ; n++) {
        try {
          await timed('rename', () => rename(next, target))
          tries.push(n)
          break
        } catch (e: any) {
          count(`rename ${e.code}`)
          if (n === 9) {
            tries.push(-1)
            await rm(next, { force: true })
            break
          }
          await timed('wait', () => Bun.sleep(10 * 2 ** (n - 1)))
        }
      }
      await timed('stat', () => stat(target))
      await timed('immediate', () => new Promise<void>((r) => setImmediate(r)))
    }
  } finally {
    asked.off()
    await Promise.all(readers)
  }
  say(`${who} reads, ${theirs ? 'their file' : 'another file'} saved`, `${saves} saves of 10, ${reads} reads; ms a save: ${Object.entries(spent).map(([k, v]) => `${k} ${(v / Math.max(1, saves)).toFixed(1)}`).join(', ')}; tries ${tries.join(' ')}; ${JSON.stringify(codes)}`)
}, 60_000)

test('a read asked for while a document is being replaced gives the new one', async () => {
  const path = join(root, 'under-way.json'), real = disk.rename
  await writeJson(path, { n: -1 })
  try {
    for (let n = 0; n < N; n++) {
      let read: Promise<unknown> | undefined
      disk.rename = ((from: string, to: string) => { const done = real(from, to); read ??= readJson(path); return done }) as typeof real
      await writeJson(path, { n })
      expect(await read).toEqual({ n })
    }
  } finally {
    disk.rename = real
  }
}, 60_000)

test('a folder is moved right after its files were read', async () => {
  const at = join(root, 'folder'), away = join(root, 'away')
  await mkdir(at)
  await writeFile(join(at, 'a.json'), BODY)
  let refused = 0, longest = 0
  for (let i = 0; i < N; i++) {
    const [from, to] = i % 2 ? [away, at] : [at, away], t0 = performance.now()
    await Promise.all([readJson(join(from, 'a.json')), readText(join(from, 'a.json'))])
    for (let tries = 0; ; tries++) {
      try {
        await move(from, to, tries > 0)
        break
      } catch (e: any) {
        if (!tries) refused++
        if (tries === 50) throw new Error(`still refused after 50 tries: ${e.code}`)
      }
    }
    longest = Math.max(longest, performance.now() - t0)
  }
  say('a folder moved after its files were read', `${refused} of ${N} refused at the first try, the longest ${longest.toFixed(1)} ms`)
}, 60_000)

test('timers are kept while the lab reads without a pause', async () => {
  const path = join(root, 'steady.json'), late: number[] = []
  await writeFile(path, BODY)
  const asked = going()
  let reads = 0
  const t0 = performance.now(), stop = () => performance.now() - t0 > 10_000
  const readers = Array.from({ length: 8 }, async () => { while (asked.on && !stop()) { await readJson(path); reads++ } })
  while (late.length < 50 && !stop()) {
    const t = performance.now()
    await Bun.sleep(1)
    late.push(performance.now() - t)
  }
  asked.off()
  await Promise.all(readers)
  say('a wait of 1 ms with eight readers', `${late.length} waits, the longest ${Math.max(...late).toFixed(0)} ms, ${reads} reads`)
  expect(late.length).toBe(50)
}, 60_000)

test('measured: the ways of writing the folder of the lab', async () => {
  const [asked, native] = [resolve(root), await realpath(root)]
  // the lab writes all its paths from one root, so one spelling of it is what the turns need
  say('the temporary folder', `the system's own spelling is ${asked === native ? 'the same' : asked.toLowerCase() === native.toLowerCase() ? 'the same but for its case' : 'another one'}`)
  expect(resolve(`${root}/x/../a.json`)).toBe(join(root, 'a.json'))
})

/** Asks without a pause until `fn` is done, and says how many answers came and what failed, by its code. */
const asking = async (ask: () => Promise<unknown>, fn: () => Promise<unknown>) => {
  const asked = going()
  let reads = 0
  const failed: Record<string, number> = {}, reader = (async () => { while (asked.on) { await ask().catch((e) => { failed[e.code ?? e.name] = (failed[e.code ?? e.name] ?? 0) + 1 }); reads++ } })()
  try {
    await within(40_000, 'the writes', fn())
  } finally {
    asked.off()
    await within(10_000, 'the reads', reader)
  }
  return `${reads} reads, failed ${JSON.stringify(failed)}`
}

test('lines are added to a list while it is read', async () => {
  const path = join(root, 'index.jsonl'), refused: Record<string, number> = {}
  let longest = 0
  await writeFile(path, '')
  const reads = await asking(() => readText(path), async () => {
    for (let n = 0; n < N; n++) {
      const t = performance.now()
      await disk.append(path, `{"n":${n}}\n`).catch((e) => { refused[e.code] = (refused[e.code] ?? 0) + 1 })
      longest = Math.max(longest, performance.now() - t)
    }
  })
  say('lines added to a list while it is read', `${N} lines, refused ${JSON.stringify(refused)}, the longest ${longest.toFixed(1)} ms; ${reads}`)
  // a line that is refused is made good from its save; one that is taken is there
  expect((await readText(path))!.split('\n').filter(Boolean).length).toBe(N - Object.values(refused).reduce((a, b) => a + b, 0))
}, 60_000)

test('a typeface saved through the lab while its list, itself and its history are asked for', async () => {
  const lab = createLab({ root: join(root, 'lab') }), app = createApp(lab), watch = watchDisk()
  const ask = async (path: string) => { const r = await app.request(path); await r.text(); if (!r.ok) throw Object.assign(new Error(path), { code: r.status }) }
  try {
    const made = await lab.store.create('Grande', 'grande'), d = Array.from({ length: 12 }, (_, i) => `M${i} 0C${i} 100 200 300 ${i} 400L300 ${i}Z`).join('')
    let project = { ...made, glyphEdits: Object.fromEntries(defsOf(made).filter((x) => x.category !== 'space').map((x) => [x.name, { drawing: { kind: 'outline' as const, masters: Object.fromEntries(made.masters.map((m) => [m.id, { d, adv: 500 }])) } }])) }
    const codes: number[] = []
    let slowest = { from: 0, to: 0 }, reads = ''
    const save = async () => {
      for (let n = 0; n < 10; n++) {
        const from = watch.past(), r = await app.request('/api/projects/grande', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project, message: `${n}` }) })
        codes.push(r.status)
        project = await r.json()
        if (watch.past() - from > slowest.to - slowest.from) slowest = { from, to: watch.past() }
      }
    }
    try {
      reads = await asking(() => Promise.all(['/api/projects', '/api/projects/grande', '/api/projects/grande/history'].map(ask)), save)
    } finally {
      say('a typeface saved while the lab is asked for it', `answers ${codes.join(' ')}, the slowest ${(slowest.to - slowest.from).toFixed(0)} ms (${watch.steps(slowest.from, slowest.to)}); three at a time, ${reads || 'not ended'}; ${watch.tries.renames} tries of a rename, refused ${JSON.stringify(watch.tries.refused)}; without an answer: ${watch.waiting().join(', ') || 'nothing'}`)
    }
    expect(codes).toEqual(Array(10).fill(200))
  } finally {
    watch.restore()
    await lab.stop()
  }
}, 60_000)

test('measured: a document read by one spelling of its folder and saved by the other', async () => {
  const native = join(await realpath(root), 'spelled.json'), path = join(root, 'spelled.json'), watch = watchDisk()
  await writeJson(path, { n: -1 })
  try {
    // where they are two, neither waits for the other in the lab: the retry is all there is. The lab itself writes every path from one root
    let turn = 0
    const reads = await asking(() => { const read = readJson(native); turn ||= [...turns.reads].some((t) => t.paths.includes(resolve(path).toLowerCase())) ? 1 : 0; return read }, async () => { for (let n = 0; n < 20; n++) await writeJson(path, { n }) })
    say('a document read by one spelling and saved by the other', `${turn ? 'one turn for both' : 'a turn for each'}; ${reads}; ${watch.tries.renames} tries of a rename for 21 saves, refused ${JSON.stringify(watch.tries.refused)}`)
  } finally {
    watch.restore()
  }
  expect(await readJson(path)).toEqual({ n: 19 })
}, 60_000)

test('a rename refused once is made at the next try, in and out of its turn', async () => {
  const path = join(root, 'refused.json'), real = disk.rename
  let longest = 0
  try {
    const reads = await asking(() => readJson(path), async () => {
      for (let n = 0; n < N; n++) {
        let first = true
        disk.rename = (async (from: string, to: string) => { if (first) { first = false; throw Object.assign(new Error('EPERM'), { code: 'EPERM' }) } await real(from, to) }) as typeof real
        const t = performance.now()
        await writeJson(path, { n })
        longest = Math.max(longest, performance.now() - t)
      }
    })
    say('saves refused once each', `${N} saves, the longest ${longest.toFixed(1)} ms; ${reads}`)
  } finally {
    disk.rename = real
  }
  expect(await readJson(path)).toEqual({ n: N - 1 })
}, 60_000)
