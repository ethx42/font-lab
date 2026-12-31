/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { act, createElement } from 'react'
import { Fake, onScreen } from '../lib/dom.fixture'
import { api, ApiError } from '../lib/api'
import { useStore } from '../lib/store'
import { offers } from '../lib/messages'
import { forget } from '../lib/persistence'
import { restore, Trash, useTrash } from './Trash'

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

test('the offer to take a typeface back out of the bin goes when it has come back by another way', async () => {
  const gone = { entry: 'c--20260101T000000000Z', id: 'c', family: 'Cala', deletedAt: '2026-01-01T00:00:00.000Z' }, said = () => useStore.getState().toasts.map((t) => t.text)
  useStore.setState({ toasts: [] })
  Object.assign(api, { listProjects: async () => [{ id: useStore.getState().project.id, family: 'x' }], trash: async () => [], untrash: async () => newProject('c', 'Cala') })
  useStore.getState().toast({ about: `trash:${gone.entry}`, text: '«Cala» está en la papelera.' })
  await restore(gone, false)
  expect(said()).toEqual(['«Cala» está de vuelta.'])
})

const cala = { entry: 'd--20260101T000000000Z', id: 'd', family: 'Cala', deletedAt: '2026-01-01T00:00:00.000Z' }
test('a restore that fails leaves the offer: the typeface is still in the bin', async () => {
  useStore.setState({ toasts: [] })
  Object.assign(api, { trash: async () => [cala], untrash: async () => { throw new ApiError(500, {}, 'disco lleno') } })
  useStore.getState().toast({ about: `trash:${cala.entry}`, text: '«Cala» está en la papelera.' })
  await restore(cala, false)
  expect(useStore.getState().toasts.map((t) => t.tone)).toEqual([undefined, 'error'])
})

test('«Abrir» is there though the list could not be read, until the typeface is deleted again', async () => {
  useStore.setState({ toasts: [] })
  Object.assign(api, { trash: async () => [], untrash: async () => newProject('d', 'Cala'), listProjects: async () => { throw new ApiError(404, {}, 'x') } })
  await restore(cala, false)
  const back = useStore.getState().toasts.at(-1)!
  expect([back.action?.label, offers(back)]).toEqual(['Abrir', true])
  forget('d')
  expect(offers(back)).toBe(false)
})

/** Presses the button that says this, or is named so. */
const press = (screen: Fake, says: string) => {
  const button = screen.all('BUTTON').find((b) => b.textContent === says || b.attributes['aria-label'] === says)!
  return act(async () => (button as unknown as Record<string, { onClick: () => void }>)[Object.keys(button).find((k) => k.startsWith('__reactProps$'))!]!.onClick())
}

test('the button of the offer goes when the typeface leaves the bin by another way, and is there though the bin could not be read after the delete', async () => {
  const gone = { entry: 'e--20260101T000000000Z', id: 'e', family: 'Ebano', deletedAt: '2026-01-01T00:00:00.000Z' }
  useStore.setState({ toasts: [] })
  useTrash.setState({ asking: { id: 'e', family: 'Ebano' }, entries: [] })
  Object.assign(api, { projectUses: async () => [], deleteProject: async () => gone, listProjects: async () => [{ id: useStore.getState().project.id, family: 'x' }], trash: async () => { throw new ApiError(500, {}, 'x') } })
  try {
    await onScreen(createElement(Trash), (screen) => press(screen, 'Eliminar «Ebano»'))
    const offer = useStore.getState().toasts.at(-1)!
    expect([offer.text, offers(offer)]).toEqual(['«Ebano» está en la papelera.', true])
    useTrash.setState({ entries: [] })
    expect(offers(offer)).toBe(false)
  } finally { useTrash.setState({ asking: null, entries: [] }) }
})

test('the list read after a delete is kept as read: an entry that has left the bin is not put back', async () => {
  const gone = { entry: 'g--20260101T000000000Z', id: 'g', family: 'Gala', deletedAt: '2026-01-01T00:00:00.000Z' }
  useStore.setState({ toasts: [] })
  useTrash.setState({ asking: { id: 'g', family: 'Gala' }, entries: [] })
  // another window brought it back, or erased it, before the list was read
  Object.assign(api, { projectUses: async () => [], deleteProject: async () => gone, listProjects: async () => [{ id: useStore.getState().project.id, family: 'x' }], trash: async () => [] })
  try {
    await onScreen(createElement(Trash), (screen) => press(screen, 'Eliminar «Gala»'))
    const offer = useStore.getState().toasts.at(-1)!
    expect([useTrash.getState().entries, offers(offer)]).toEqual([[], false])
  } finally { useTrash.setState({ asking: null, entries: [] }) }
})

test('a typeface deleted for good takes away the offer to bring it back', async () => {
  const gone = { entry: 'f--20260101T000000000Z', id: 'f', family: 'Fresno', deletedAt: '2026-01-01T00:00:00.000Z' }
  useStore.setState({ toasts: [] })
  useTrash.setState({ open: true, entries: [gone] })
  Object.assign(api, { trashUses: async () => [], erase: async () => ({}), trash: async () => [] })
  useStore.getState().toast({ about: `trash:${gone.entry}`, text: '«Fresno» está en la papelera.' })
  try {
    await onScreen(createElement(Trash), async (screen) => {
      await press(screen, 'Eliminar «Fresno» para siempre…')
      await press(screen, 'Eliminar «Fresno» para siempre')
    })
    expect([useTrash.getState().entries, useStore.getState().toasts]).toEqual([[], []])
  } finally { useTrash.setState({ open: false, entries: [] }) }
})
