import { afterEach, expect, spyOn, test } from 'bun:test'
import { api } from './api'

const real = globalThis.fetch, limits = spyOn(AbortSignal, 'timeout')
afterEach(() => { globalThis.fetch = real; limits.mockReset() })

test('a release and its checks are waited for until the lab answers: only the lab stops them, at its own limits', async () => {
  // any limit of the page is up at once
  limits.mockImplementation(() => AbortSignal.abort(new DOMException('up', 'TimeoutError')))
  globalThis.fetch = (async (_: string, init: RequestInit) => { await Bun.sleep(5); init.signal?.throwIfAborted(); return Response.json({ rev: 7, files: [], ots: [], fontbakery: [] }) }) as never
  expect([await api.release('x'), await api.qa('x')]).toEqual([{ rev: 7 }, { rev: 7 }].map(expect.objectContaining))
  // the rest keep theirs
  await expect(api.listProjects()).rejects.toThrow('El servidor no respondió en 15 s')
})
