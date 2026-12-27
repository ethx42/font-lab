/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useJobs } from '../lib/actions'
import { useStore } from '../lib/store'
import Release from './Release'

const stores = [useStore, useJobs] as unknown as { getState: () => object; getInitialState: () => object; setState: (s: object, replace: true) => void }[]
const untouched = stores.map((s) => ({ state: s.getState(), initial: { ...s.getInitialState() } }))
afterEach(() => stores.forEach((s, i) => (Object.assign(s.getInitialState(), untouched[i].initial), s.setState(untouched[i].state, true))))

const [A, B] = ['a'.repeat(32), 'b'.repeat(32)]
/** How many of the two cards, QA and release, say that they are out of date: both were made of `made`, and the lab has revision 3 with `now`. */
const outOfDate = (made: string | undefined, now: string | null | undefined, dirty = false) => {
  const done = { status: 'done', project: 'demo', rev: 3, at: Date.now(), ms: 1000 }
  useStore.setState({ server: 'online', project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }], serverRev: 3, serverMark: now, dirty })
  useJobs.setState({ qa: { ...done, result: { rev: 3, mark: made, ots: [], fontbakery: [] } }, release: { ...done, result: { rev: 3, mark: made, files: [], css: '' } } } as never)
  // a render without a document reads what a store started with: it starts with this
  for (const s of stores) Object.assign(s.getInitialState(), s.getState())
  const had = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.assign(globalThis, { window: {} })
  try {
    return renderToStaticMarkup(createElement(Release)).split('Desactualizado').length - 1
  } finally {
    had ? Object.defineProperty(globalThis, 'window', had) : Reflect.deleteProperty(globalThis, 'window')
  }
}

test('a release and a QA are of the document they were made from, not of its number', () => {
  expect([outOfDate(A, A), outOfDate(A, A, true), outOfDate(A, B)]).toEqual([0, 2, 2])
})

test('one that says no mark is never taken for the current one, whatever the page knows of its own', () => {
  expect([undefined, null, A].map((now) => outOfDate(undefined, now))).toEqual([2, 2, 2])
})
