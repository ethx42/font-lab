import { afterEach, expect, jest, test } from 'bun:test'
import { SILENCE, connectEvents } from './api'

const real = { locks: Object.getOwnPropertyDescriptor(navigator, 'locks'), EventSource: globalThis.EventSource }
const tick = () => new Promise((r) => setTimeout(r, 20))
class Source {
  static all: Source[] = []
  onopen?: () => void
  onmessage?: (m: { data: string }) => void
  closed = false
  constructor() {
    Source.all.push(this)
    queueMicrotask(() => this.onopen?.())
  }
  on = new Map<string, () => void>()
  addEventListener(name: string, fn: () => void) {
    this.on.set(name, fn)
  }
  close() {
    this.closed = true
  }
}
/** The one rule of Web Locks this needs: a single holder, the rest in line, an abort leaves the line. */
const fakeLocks = () => {
  let last: Promise<unknown> = Promise.resolve()
  return { request: (_: string, { signal }: { signal: AbortSignal }, hold: () => Promise<void>) => (last = last.then(() => (signal.aborted ? undefined : hold()))) }
}

afterEach(() => {
  jest.useRealTimers()
  real.locks ? Object.defineProperty(navigator, 'locks', real.locks) : Reflect.deleteProperty(navigator, 'locks')
  globalThis.EventSource = real.EventSource
  Source.all = []
})

test('tabs share one connection, all hear every event, and the next takes over when it closes', async () => {
  Object.defineProperty(navigator, 'locks', { value: fakeLocks(), configurable: true })
  globalThis.EventSource = Source as never
  const heard: string[] = [], states: string[] = []
  const tab = (id: string) => connectEvents((e) => heard.push(`${id}:${e.type}`), (open) => states.push(`${id}:${open}`))
  const closeA = tab('a')
  await tick()
  const closeB = tab('b')
  await tick()
  expect(Source.all.length).toBe(1)
  expect(states).toEqual(['a:true', 'b:true'])
  Source.all[0].onmessage!({ data: '{"type":"x"}' })
  await tick()
  expect(heard.sort()).toEqual(['a:x', 'b:x'])
  closeA()
  await tick()
  // a second `true` for b: it may have missed events
  expect([Source.all[0].closed, Source.all.length, states]).toEqual([true, 2, ['a:true', 'b:true', 'b:true']])
  const closeC = tab('c')
  await tick()
  // the newcomer is told; b is not told again
  expect(states).toEqual(['a:true', 'b:true', 'b:true', 'c:true'])
  closeC()
  closeB()
  await tick()
  expect(Source.all[1].closed).toBe(true)
})

test('a line with no pings is dead, whatever it says: it is opened again', async () => {
  Reflect.deleteProperty(navigator, 'locks')
  globalThis.EventSource = Source as never
  const states: boolean[] = []
  // a clock moved by hand: on a loaded machine real pauses run past the silence
  jest.useFakeTimers()
  const pass = async (ms: number) => (jest.advanceTimersByTime(ms), await Promise.resolve())
  const close = connectEvents(() => {}, (open) => states.push(open))
  for (let i = 0; i < 6; i++) {
    await pass(SILENCE.ms * 0.6)
    Source.all[0].on.get('ping')!()
  }
  expect([Source.all.length, states]).toEqual([1, [true]])
  await pass(SILENCE.ms - 1)
  expect([Source.all.length, states]).toEqual([1, [true]])
  await pass(1)
  await pass(1)
  expect([Source.all[0].closed, Source.all.length, states]).toEqual([true, 2, [true, false, true]])
  close()
})

test('without locks each tab keeps its own connection', async () => {
  Reflect.deleteProperty(navigator, 'locks')
  globalThis.EventSource = Source as never
  const close = connectEvents(() => {}, () => {})
  expect(Source.all.length).toBe('locks' in navigator ? 0 : 1)
  close()
})
