/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { api } from '../lib/api'
import { useStore } from '../lib/store'
import { restore } from './Trash'

const real = { ...api }
afterEach(() => void Object.assign(api, real))

test('one that comes back under another id says which, and who has its own', async () => {
  const gone = { entry: 'b--20260101T000000000Z', id: 'b', family: 'Brea', deletedAt: '2026-01-01T00:00:00.000Z' }, says = () => useStore.getState().toasts.at(-1)?.text
  Object.assign(api, { listProjects: async () => [{ id: useStore.getState().project.id, family: 'x' }], trash: async () => [], untrash: async () => newProject('b-2', 'Brea') })
  await restore(gone, false)
  expect(says()).toBe('«Brea» está de vuelta como b-2, porque otra tipografía usa b.')
  api.untrash = async () => newProject('b', 'Brea')
  await restore(gone, false)
  expect(says()).toBe('«Brea» está de vuelta.')
})
