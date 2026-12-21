/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { api } from './api'
import { openProject } from './persistence'
import { useStore } from './store'

const real = { getProject: api.getProject, proposals: api.proposals }
const hadLocation = 'location' in globalThis
afterEach(() => {
  Object.assign(api, real)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
})

test('opening another project drops the proposal preview of the previous one', async () => {
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  api.getProject = async (id) => newProject(id, 'Otra')
  api.proposals = async () => []
  useStore.setState({ previewProposal: 'p-anterior' })
  await openProject('otra')
  expect(useStore.getState().project.id).toBe('otra')
  expect(useStore.getState().previewProposal).toBeNull()
})
