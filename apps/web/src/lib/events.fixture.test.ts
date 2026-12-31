/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { listenWith } from './events.fixture'

/** A stand-in that counts the lines it is asked to close. */
const counted = () => {
  const seen = { closed: 0 }
  return { seen, Source: class { addEventListener() {} close() { seen.closed++ } } }
}
const there = () => Object.getOwnPropertyDescriptor(globalThis, 'EventSource')?.value
const open = () => new (there() as new () => { close(): void })()

/** `run` where `before` is what was there for `EventSource`; `undefined`: nothing was. */
const over = (before: unknown, run: () => void) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'EventSource')
  if (before === undefined) Reflect.deleteProperty(globalThis, 'EventSource')
  else Object.defineProperty(globalThis, 'EventSource', { value: before, configurable: true, writable: true })
  try { run() } finally {
    if (had) Object.defineProperty(globalThis, 'EventSource', had)
    else Reflect.deleteProperty(globalThis, 'EventSource')
  }
}

for (const [called, before] of [['nothing', undefined], ['what was there', class Real {}]] as const) {
  test(`a test that closes its lines goes on in silence, and leaves ${called} behind`, () => over(before, () => {
    const { seen, Source } = counted(), back = listenWith(Source)
    open().close()
    back()
    expect([seen.closed, there(), 'EventSource' in globalThis]).toEqual([1, before, before !== undefined])
  }))

  test(`a line left open refuses the test, is closed, and leaves ${called} behind`, () => over(before, () => {
    const { seen, Source } = counted(), back = listenWith(Source)
    open(), open().close()
    expect(back).toThrow('1 line(s) to the lab left open by the test: whoever calls startEvents() closes it')
    expect([seen.closed, there(), 'EventSource' in globalThis]).toEqual([2, before, before !== undefined])
  }))
}
