/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject, type Finding, type Project } from '@lab/engine'
import { disk } from './copies'
import { pinReference, retry, sort, startJudge, unpinReference, useJudge, wantIt, watchIt } from './judge'
import type { JudgeJob, JudgeReply } from './judge.worker'
import { offers } from './messages'
import { normalizeProposal } from './proposals'
import { useStore, withGlyphEdit } from './store'

const S = useStore, st = () => S.getState(), J = () => useJudge.getState()
const tick = () => new Promise((r) => setTimeout(r, 5))
const real = { Worker: globalThis.Worker, warn: console.warn, disk: { ...disk } }

/** Records what is posted; the test answers, in order. */
class Fake {
  static all: Fake[] = []
  static jobs: { job: Extract<JudgeJob, { job: 'compare' }>; worker: Fake }[] = []
  static answered = 0
  onmessage?: (m: { data: JudgeReply }) => void
  onerror?: (e: { message: string; preventDefault: () => void }) => void
  terminated = false
  constructor() { Fake.all.push(this) }
  postMessage(job: never) { Fake.jobs.push({ job, worker: this }) }
  terminate() { this.terminated = true }
}
const asked = () => Fake.jobs.length
const last = () => Fake.jobs[asked() - 1].job
const answer = (data: JudgeReply) => Fake.jobs[Fake.answered++].worker.onmessage!({ data })
const crash = () => Fake.jobs[Fake.answered++].worker.onerror!({ message: 'boom', preventDefault: () => {} })

const found = (id: string, over: Partial<Finding> = {}): Finding => ({ id, kind: 'alike', change: 'worse', text: id, letters: ['I', 'T'], glyphs: ['I'], from: 0.8, to: 0.9, ...over })
const ids = () => J().findings.map((f) => f.id)
const moved = (p: Project, lsb: number) => withGlyphEdit(p, 'n', { lsb })
const to = (project: Project) => S.setState({ project })

let held = new Map<string, unknown>(), stop: (() => void) | undefined, n = 0
/** A project of its own for each test: answers are remembered across them. */
const fresh = () => newProject(`judge-${++n}`, 'Juez')
const open = (p = fresh()) => {
  S.setState({ project: p, booted: true })
  stop = startJudge()
  return p
}

beforeEach(() => {
  held = new Map()
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)),
    get: async (k: string) => held.get(k),
    drop: async (k: string) => void held.delete(k),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? disk.drop(k) : disk.put(k, v)) }, read: async (keys: string[]) => Promise.all(keys.map((k) => disk.get(k))),
  })
  Fake.all = []
  Fake.jobs = []
  Fake.answered = 0
  globalThis.Worker = Fake as never
  console.warn = () => {}
  S.setState({ booted: false, gestureStart: null, previewProposal: null, proposals: [], past: [], future: [], toasts: [] })
})
afterEach(() => {
  stop?.()
  // nothing stays running: the next test would wait behind it
  while (Fake.answered < asked()) answer({ findings: [] })
  // the desk keeps its worker: failing it makes the next test start its own
  Fake.all.filter((w) => !w.terminated).forEach((w) => w.onerror?.({ message: 'end of test', preventDefault: () => {} }))
  globalThis.Worker = real.Worker
  console.warn = real.warn
  Object.assign(disk, real.disk)
})

test('opening asks nothing, a drag asks nothing, letting go asks once', async () => {
  const p = open()
  await tick()
  to(fresh())
  to(p)
  await tick()
  expect([asked(), J().status, ids()]).toEqual([0, 'idle', []])
  for (let i = 1; i <= 20; i++) S.setState({ gestureStart: p, project: moved(p, i) })
  expect(asked()).toBe(0)
  S.setState({ gestureStart: null })
  expect([asked(), J().status]).toEqual([1, 'busy'])
  expect([last().before.project, last().after.project]).toEqual([p, st().project])
})

test('undone work leaves no findings; a state already judged is answered from memory', () => {
  const p = open()
  st().edit('b', (x) => moved(x, 10))
  answer({ findings: [found('b')] })
  expect([ids(), J().status]).toEqual([['b'], 'idle'])
  st().undo()
  expect([st().project, ids(), J().status, asked()]).toEqual([p, [], 'idle', 1])
  st().redo()
  expect([ids(), asked()]).toEqual([['b'], 1])
  st().edit('c', (x) => moved(x, 20))
  answer({ findings: [found('c')] })
  st().undo()
  expect([ids(), J().status, asked()]).toEqual([['b'], 'idle', 2])
})

test('an answer overtaken by later changes never shows', () => {
  const p = open(), seen: string[] = []
  const off = useJudge.subscribe((s) => void seen.push(...s.findings.map((f) => f.id)))
  to(moved(p, 10))
  to(moved(p, 20))
  to(moved(p, 30))
  expect(asked()).toBe(1)
  answer({ findings: [found('first')] })
  // the middle state was dropped before it started
  expect([asked(), J().status, ids(), last().after.project]).toEqual([2, 'busy', [], st().project])
  answer({ findings: [found('last')] })
  off()
  expect([ids(), J().status, asked(), [...new Set(seen)]]).toEqual([['last'], 'idle', 2, ['last']])
})

test('«Fijado» and then «Suelto» are one message, and its way back is the last one’s', async () => {
  const p = open()
  to(moved(p, 10))
  await pinReference()
  await unpinReference()
  expect(st().toasts.map((t) => t.text)).toEqual(['Suelto: los avisos comparan desde que la abriste.'])
  st().toasts[0]!.action!.run()
  expect([J().reference?.pinned, J().reference?.project]).toEqual([true, st().project])
})

test('the way back to the pin before is there after a visit to another typeface, though the point of comparison was read again', async () => {
  const p = open()
  await tick()
  to(moved(p, 10))
  await pinReference()
  const first = J().reference!
  await tick()
  to(moved(p, 20))
  await pinReference()
  const offer = st().toasts.at(-1)!, second = J().reference!, mine = st().project
  to(fresh())
  await tick()
  to(mine)
  await tick()
  // the second pin, as this browser kept it: equal, and not the same object
  expect([J().reference === second, J().reference?.at, J().reference?.project]).toEqual([false, second.at, second.project])
  expect([offer.action?.label, offers(offer)]).toEqual(['Deshacer', true])
  offer.action!.run()
  expect([J().reference?.at, J().reference?.project]).toEqual([first.at, first.project])
  // the point has moved: that way back is over
  expect(offers(offer)).toBe(false)
})

for (const [how, fail] of [['an error answer', () => answer({ error: 'no' })], ['a worker that dies', crash]] as const)
  test(`${how}: status error, no findings, and retry recovers`, () => {
    const p = open()
    to(moved(p, 10))
    answer({ findings: [found('old')] })
    to(moved(p, 20))
    fail()
    expect([J().status, ids(), asked()]).toEqual(['error', [], 2])
    const dead = Fake.jobs[1].worker
    retry()
    expect([J().status, asked(), last().after.project]).toEqual(['busy', 3, st().project])
    // a dead worker is replaced
    if (fail === crash) expect([dead.terminated, Fake.jobs[2].worker === dead]).toEqual([true, false])
    answer({ findings: [found('again')] })
    expect([J().status, ids()]).toEqual(['idle', ['again']])
  })

test('the answer for the project left behind never reaches the new one', () => {
  const p = open()
  to(moved(p, 10))
  const q = fresh()
  to(q)
  expect([J().status, ids()]).toEqual(['idle', []])
  answer({ findings: [found('theirs')] })
  expect([J().status, ids(), asked()]).toEqual(['idle', [], 1])
  // and with a question of its own waiting behind the old one
  to(p)
  to(moved(p, 11))
  const r = fresh()
  to(r)
  to(moved(r, 12))
  answer({ findings: [found('theirs')] })
  expect([J().status, ids(), last().after.project.id]).toEqual(['busy', [], r.id])
  answer({ findings: [found('mine')] })
  expect(ids()).toEqual(['mine'])
})

test('pinning makes the present the reference and stores it; unpinning goes back to the opening state', async () => {
  const p = open()
  await tick()
  const b = moved(p, 10)
  to(b)
  answer({ findings: [found('b')] })
  await pinReference()
  expect([ids(), J().status, J().reference?.pinned, J().reference?.project, asked()]).toEqual([[], 'idle', true, b, 1])
  expect((held.get(`ref/${p.id}`) as { project: Project }).project).toEqual(b)
  to(moved(p, 20))
  expect([asked(), last().before.project]).toEqual([2, b])
  answer({ findings: [found('since-pin')] })
  unpinReference()
  expect([J().reference?.pinned, J().reference?.project, held.has(`ref/${p.id}`)]).toEqual([false, p, false])
  expect([asked(), last().before.project, last().after.project]).toEqual([3, p, st().project])
  answer({ findings: [found('since-open')] })
  expect(ids()).toEqual(['since-open'])
})

test('a reload goes on with the state this window opened, whatever another window opened since', async () => {
  const p = fresh(), q = moved(p, 10), at = Date.now() - 1000, seen = new Map([[`fontlab:abierta:${p.id}`, String(at)]]), had = globalThis.sessionStorage
  globalThis.sessionStorage = { getItem: (k: string) => seen.get(k) ?? null, setItem: (k: string, v: string) => void seen.set(k, v) } as never
  held.set(`abierta/${p.id}/${at}`, { project: p, at })
  held.set(`abierta/${p.id}/${at + 500}`, { project: q, at: at + 500 })
  open(q)
  await tick()
  expect([J().reference?.project, J().reference?.pinned, asked()]).toEqual([p, false, 1])
  globalThis.sessionStorage = had
})

test('a stored reference is used when the judge starts', async () => {
  const p = fresh(), kept = moved(p, 5)
  held.set(`ref/${p.id}`, { project: kept, at: 123 })
  open(p)
  await tick()
  expect([J().reference?.pinned, J().reference?.at, asked()]).toEqual([true, 123, 1])
  expect([last().before.project, last().after.project]).toEqual([kept, p])
})

test('a previewed proposal is compared with the project; leaving it returns to the work', () => {
  const p = open(), b = moved(p, 10)
  to(b)
  answer({ findings: [found('work')] })
  const proposal = (id: string, value: number) => normalizeProposal({ id, kerning: { manual: { 'A V': value } } })
  S.setState({ proposals: [proposal('one', -40), proposal('two', -60)] })
  S.setState({ previewProposal: 'one' })
  expect([J().about, J().status, ids(), asked()]).toEqual(['proposal', 'busy', [], 2])
  expect([last().before.project, last().after.project.kerning.manual]).toEqual([b, { 'A V': -40 }])
  answer({ findings: [found('proposed')] })
  expect([J().about, J().status, ids()]).toEqual(['proposal', 'idle', ['proposed']])
  S.setState({ previewProposal: null })
  expect([J().about, J().status, ids(), asked()]).toEqual(['work', 'idle', ['work'], 2])
  // left before its answer: it does not come in late
  S.setState({ previewProposal: 'two' })
  S.setState({ previewProposal: null })
  answer({ findings: [found('late')] })
  expect([J().about, J().status, ids()]).toEqual(['work', 'idle', ['work']])
})

test('wanted findings are kept by id and level, as edits that undo reverts', () => {
  const p = open()
  to(moved(p, 10))
  const a = found('alike:I/T'), c = found('alike:O/Q'), good = found('alike:a/e', { change: 'better' })
  answer({ findings: [a, c, good] })
  const sorted = (fs = J().findings) => {
    const s = sort(fs, st().project)
    return [s.worse, s.kept, s.better].map((l) => l.map((f) => f.id))
  }
  const untouched = [[a.id, c.id], [], [good.id]], kept = [[c.id], [a.id], [good.id]]
  expect(sorted()).toEqual(untouched)
  wantIt(a)
  expect([st().project.accepted, sorted()]).toEqual([{ [a.id]: 0.9 }, kept])
  // clearly worse than what was accepted: news again
  expect(sorted([{ ...a, to: 2 }])).toEqual([[a.id], [], []])
  st().undo()
  expect([st().project.accepted, sorted()]).toEqual([undefined, untouched])
  wantIt(a)
  watchIt(a)
  expect(sorted()).toEqual(untouched)
  st().undo()
  expect(sorted()).toEqual(kept)
  // none of it draws a letter again
  expect([asked(), J().status]).toEqual([1, 'idle'])
})

test('a new name or new metadata asks nothing', () => {
  const p = open()
  const renamed = (x: Project): Project => ({ ...x, meta: { ...x.meta, family: 'Otro nombre', designer: 'Alguien', license: 'x' } })
  to(renamed(p))
  expect([asked(), J().status, ids()]).toEqual([0, 'idle', []])
  const b = moved(p, 10)
  to(b)
  // while its question runs, and after
  to(renamed(b))
  answer({ findings: [found('b')] })
  expect([asked(), J().status, ids()]).toEqual([1, 'idle', ['b']])
  to({ ...b, meta: { ...b.meta, family: 'Tercero' } })
  expect([asked(), J().status, ids()]).toEqual([1, 'idle', ['b']])
})
