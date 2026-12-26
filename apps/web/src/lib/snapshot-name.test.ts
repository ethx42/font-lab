/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { recover, recoverSnapshot } from './persistence'
import { disk } from './copies'
import { begin, noRefusal, seed } from './state.fixture'
import { newSnapshot, snapshotName, useStore, type Snapshot } from './store'

const project = newProject('a', 'Alfa'), DAYS = 86_400_000
const time = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit' })
const dated = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })

test('a snapshot kept before snapshots had a kind keeps the name it was saved with, exactly', () => {
  for (const label of ['Lo que tenías aquí, 08:42', 'Sin guardar, 3 dic, 08:42', 'Instantánea 08:42', 'Trabajo sin conexión', 'Antes de eliminarse']) {
    for (const at of [Date.now(), Date.now() - 5 * DAYS]) expect(snapshotName({ label, at })).toBe(label)
  }
})

test('a snapshot is named when it is shown: the time alone while recent, the date too after', () => {
  const real = Date.now
  for (const [kind, lead] of [['was', 'Lo que tenías aquí, '], ['unsaved', 'Sin guardar, '], ['taken', 'Instantánea ']] as const) {
    const s = newSnapshot(project, { kind })
    expect([s.kind, snapshotName(s), s.label]).toEqual([kind, lead + time(s.at), lead + time(s.at)])
    Date.now = () => s.at + 5 * DAYS
    try {
      expect(snapshotName(structuredClone(s))).toBe(lead + dated(s.at))
    } finally {
      Date.now = real
    }
  }
})

test('one with a name of its own has no kind, and keeps that name', () => {
  const s = newSnapshot(project, { label: 'Antes de eliminarse' }, Date.now() - 5 * DAYS)
  expect([s.kind, snapshotName(s)]).toEqual([undefined, 'Antes de eliminarse'])
})

test('what is made of a snapshot is named as the snapshot is named now', () => {
  const at = Date.now() - 5 * DAYS, s: Snapshot = { id: 's', kind: 'taken', label: `Instantánea ${time(at)}`, project, at }
  seed(useStore, { ...begin(project), past: [] })
  recoverSnapshot(s)
  expect(useStore.getState().past.at(-1)?.label).toBe(`Recuperar «Instantánea ${dated(at)}»`)
})

test('the three places that keep a snapshot with a time say what kind it is', async () => {
  const real = { ...disk }, held = new Map<string, unknown>(), at = Date.now() - 5 * DAYS
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, v), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), alive: async () => new Set<string>(),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? disk.drop(k) : disk.put(k, v)) }, read: async (keys: string[]) => Promise.all(keys.map((k) => disk.get(k))),
  })
  try {
    seed(useStore, { ...begin(project), snapshots: [], toasts: [] })
    held.set('open/a/w', { at, project: { ...project, meta: { ...project.meta, designer: 'sin guardar' } } })
    await recover('a')
    useStore.getState().takeSnapshot()
    expect(useStore.getState().snapshots.map((s) => s.kind)).toEqual(['taken', 'unsaved'])
    expect(snapshotName(useStore.getState().snapshots[1]!)).toBe(`Sin guardar, ${dated(at)}`)
  } finally {
    Object.assign(disk, real)
  }
})

afterEach(noRefusal)
