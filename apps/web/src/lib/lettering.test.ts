/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newComposition, type Composition } from '@lab/lettering'
import { api, ApiError, TimeoutError } from './api'
import { SAVE_RETRY, loadLettering, openComposition, saveLettering, useLettering } from './lettering'
import { useStore } from './store'

const real = { ...api.lettering, fetch: globalThis.fetch, timeout: AbortSignal.timeout, retry: SAVE_RETRY.ms }
const piece = newComposition('naswa', 'araña', { seed: 7 })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
// what fetch does with its signal: rejects with the abort reason, at once if it is already aborted
const aborted = (signal?: AbortSignal) => new Promise<never>((_, reject) => (signal?.aborted ? reject(signal.reason) : signal?.addEventListener('abort', () => reject(signal.reason))))

beforeEach(() => {
  useStore.setState({ server: 'online', readOnly: false })
  useLettering.setState({ projectId: 'espina', list: [], proposals: [], comp: piece, serverRev: 3, dirty: false, saving: false, error: null, conflict: null, gestureStart: null, lastLabel: '' })
  SAVE_RETRY.ms = 5
})
afterEach(async () => {
  Object.assign(api.lettering, real)
  globalThis.fetch = real.fetch
  AbortSignal.timeout = real.timeout
  SAVE_RETRY.ms = real.retry
  await sleep(10)
})

test('a request the server never answers fails with a readable timeout, not a bare abort', async () => {
  AbortSignal.timeout = () => AbortSignal.abort(new DOMException('signal timed out', 'TimeoutError'))
  globalThis.fetch = (async (_: unknown, init?: RequestInit) => aborted(init?.signal ?? undefined)) as unknown as typeof fetch
  const e = await api.lettering.list('espina').catch((x: unknown) => x)
  expect(e).toBeInstanceOf(TimeoutError)
  expect((e as Error).message).toBe('El servidor no respondió en 15 s')
})

test('a request its caller cancels rejects as an abort, so callers can drop it silently', async () => {
  const ctrl = new AbortController()
  globalThis.fetch = (async (_: unknown, init?: RequestInit) => aborted(init?.signal ?? undefined)) as unknown as typeof fetch
  const pending = api.lettering.list('espina', ctrl.signal).catch((x: unknown) => x)
  ctrl.abort()
  const e = await pending
  expect((e as Error).name).toBe('AbortError')
  expect(e).not.toBeInstanceOf(TimeoutError)
})

test('a load superseded by a newer one leaves no error and none of its data', async () => {
  const mine: Composition = { ...piece, name: 'otra', rev: 1 }
  api.lettering.list = (id, signal) => (id === 'demo' ? aborted(signal) : Promise.resolve([{ name: 'otra', text: 'x', source: mine.source, finish: 'mono', rev: 1 }]))
  api.lettering.proposals = async () => []
  api.lettering.get = async () => mine
  const first = loadLettering('demo')
  await loadLettering('espina2')
  await first
  const s = useLettering.getState()
  expect(s.error).toBeNull()
  expect(s.projectId).toBe('espina2')
  expect(s.comp?.name).toBe('otra')
  expect(s.loading).toBe(false)
})

test('a load the server never answers shows the timeout, and the next successful load clears it', async () => {
  let calls = 0
  api.lettering.list = async () => (++calls === 1 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : [])
  api.lettering.proposals = async () => []
  await loadLettering('espina')
  expect(useLettering.getState()).toMatchObject({ error: 'El servidor no respondió en 15 s', loading: false })
  await loadLettering('espina')
  expect(useLettering.getState().error).toBeNull()
})

test('an unanswered save shows the timeout, stays unsaved, and goes through on its own once the server answers', async () => {
  let calls = 0
  api.lettering.put = async (_, comp) => (++calls === 1 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : { ...comp, rev: 4 })
  useLettering.setState({ comp: { ...piece, seed: 8 }, dirty: true })
  await saveLettering()
  expect(useLettering.getState()).toMatchObject({ error: 'El servidor no respondió en 15 s', dirty: true, saving: false })
  await sleep(30)
  expect(calls).toBe(2)
  expect(useLettering.getState()).toMatchObject({ error: null, dirty: false, serverRev: 4 })
})

test('a save the server refuses still shows and is not retried', async () => {
  let calls = 0
  api.lettering.put = async () => (calls++, Promise.reject(new ApiError(500, { error: 'disk full' }, 'disk full')))
  useLettering.setState({ dirty: true })
  await saveLettering()
  await sleep(30)
  expect(calls).toBe(1)
  expect(useLettering.getState()).toMatchObject({ error: 'disk full', dirty: true })
})

test('a 409 for a save that landed after the client gave up adopts the server rev instead of a conflict', async () => {
  const sent = { ...piece, seed: 9 }
  api.lettering.put = async () => Promise.reject(new ApiError(409, { rev: 5 }, 'rev conflict'))
  api.lettering.get = async () => ({ ...sent, rev: 5, updatedAt: '2026-12-22T01:19:00.579Z' })
  useLettering.setState({ comp: sent, dirty: true, error: 'El servidor no respondió en 15 s' })
  await saveLettering()
  expect(useLettering.getState()).toMatchObject({ conflict: null, error: null, dirty: false, serverRev: 5 })
})

test('a 409 with someone else\'s changes is still a conflict', async () => {
  api.lettering.put = async () => Promise.reject(new ApiError(409, { rev: 5 }, 'rev conflict'))
  api.lettering.get = async () => ({ ...piece, seed: 10, rev: 5 })
  useLettering.setState({ comp: { ...piece, seed: 9 }, dirty: true })
  await saveLettering()
  expect(useLettering.getState().conflict?.rev).toBe(5)
})

test('opening a piece reports a real failure and ignores a superseded open', async () => {
  api.lettering.get = async (_, name, signal) => (name === 'lenta' ? aborted(signal) : Promise.reject(new ApiError(404, null, 'composition not found')))
  const slow = openComposition('lenta')
  await openComposition('falta')
  await slow
  expect(useLettering.getState().error).toBe('composition not found')
})

test('edits made while a save is in flight go out right after it, but never mid-gesture', async () => {
  const sent: Composition[] = []
  let release = () => {}
  api.lettering.put = async (_, comp) => {
    sent.push(comp)
    if (sent.length === 1) await new Promise<void>((r) => (release = r))
    return { ...comp, rev: (comp.rev ?? 0) + 1 }
  }
  useLettering.setState({ comp: { ...piece, seed: 11 }, dirty: true })
  const first = saveLettering()
  useLettering.setState({ comp: { ...piece, seed: 12 } })
  release()
  await first
  await sleep(5)
  expect(sent.map((c) => c.seed)).toEqual([11, 12])
  expect(useLettering.getState()).toMatchObject({ dirty: false, serverRev: 5 })

  const gesture = { ...piece, seed: 13 }
  api.lettering.put = async (_, comp) => (sent.push(comp), sent.length === 3 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : { ...comp, rev: 9 })
  useLettering.setState({ comp: gesture, dirty: true })
  await saveLettering()
  useLettering.setState({ gestureStart: gesture, comp: { ...piece, seed: 14 } })
  await sleep(30)
  expect(sent).toHaveLength(3)
  useLettering.setState({ gestureStart: null })
})
