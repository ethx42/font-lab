/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { api, ApiError, type ProjectSummary } from './api'
import { disk, windowId } from './copies'
import { useRepair } from './damaged'
import { newComposition } from '@lab/lettering'
import { openComposition, saveLettering, switchProject, useLettering } from './lettering'
import { boot, openAnother, openProject, resume, saveNow } from './persistence'
import { useStore, withGlyphEdit } from './store'

const S = useStore, st = () => S.getState(), real = { ...api }, realDisk = { ...disk }, hadLocation = 'location' in globalThis
Object.assign(globalThis, { EventSource: globalThis.EventSource ?? class { close() {} addEventListener() {} }, history: globalThis.history ?? { replaceState: () => {} } })
const broken = () => new ApiError(422, { damaged: true, error: 'dañado' }, 'El archivo está dañado.'), recover = { rev: 4, at: '2026-12-01T10:00:00Z' }
/** A lab where some files cannot be read. */
const lab = (ids: string[], bad: string[]) => {
  const all: Record<string, Project> = Object.fromEntries(ids.map((id) => [id, { ...newProject(id, id), rev: 1 }])), opened: string[] = []
  api.getProject = async (id) => { opened.push(id); if (bad.includes(id)) throw broken(); if (!all[id]) throw new ApiError(404, null, 'gone'); return structuredClone(all[id]) }
  api.listProjects = async () => ids.map((id): ProjectSummary => ({ id, family: id, ...(bad.includes(id) && { damaged: true, recover }) }))
  api.health = (async () => ({ readOnly: false })) as never
  api.putProject = (async (p: Project) => { if (bad.includes(p.id)) throw broken(); if (p.rev !== all[p.id].rev) throw new ApiError(409, all[p.id], 'conflict'); all[p.id] = { ...p, rev: p.rev + 1 }; return { rev: p.rev + 1 } }) as never
  return { all, bad, opened }
}
const at = (id: string) => Object.assign(globalThis, { location: { hash: `#p=${id}` } })

beforeEach(() => {
  const held = new Map<string, unknown>()
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)), get: async (k: string) => held.get(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), drop: async (k: string) => void held.delete(k), alive: async () => new Set([windowId]),
  })
  api.proposals = async () => []
  S.setState({ project: newProject('local', 'x'), projects: [], server: 'online', readOnly: false, conflict: null, dirty: false, saving: false, booted: false, toasts: [], unsaved: null, saveError: null, gestureStart: null, startsOpen: false })
  useRepair.setState({ asking: null })
})
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, realDisk)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
})

test('the one to open is damaged: another opens, and a notice offers to recover it', async () => {
  at('b')
  lab(['a', 'b', 'c'], ['a', 'b'])
  await boot()
  expect([st().server, st().project.id]).toEqual(['online', 'c'])
  const toast = st().toasts.find((t) => t.text.includes('«b»'))
  expect(toast?.text).toContain('dañado')
  toast!.action!.run()
  expect(useRepair.getState().asking).toEqual({ project: 'b', label: 'b', recover })
})

test('every one is damaged: the lab stays on line, and the gallery does not cover what can be recovered', async () => {
  at('a')
  lab(['a'], ['a'])
  await boot()
  expect([st().server, st().booted, st().startsOpen, st().projects[0].damaged]).toEqual(['online', true, false, true])
})

test('switching to a damaged one asks, and leaves the open one alone, also when the list did not know yet', async () => {
  at('a')
  const { bad, opened } = lab(['a', 'b'], ['b'])
  await boot()
  opened.length = 0
  expect([await switchProject('b'), st().project.id, useRepair.getState().asking?.project, opened]).toEqual([false, 'a', 'b', []])
  bad.length = 0
  await boot()
  useRepair.setState({ asking: null })
  bad.push('b')
  expect([await switchProject('b'), st().project.id, useRepair.getState().asking]).toEqual([false, 'a', { project: 'b', label: 'b', recover }])
})

test('the open one breaks: its changes stay and say why, without a fall into offline; once recovered they are saved or compared', async () => {
  at('a')
  const { all, bad } = lab(['a'], [])
  await boot()
  bad.push('a')
  S.setState({ project: withGlyphEdit(st().project, 'o', { lsb: 12 }), dirty: true })
  await saveNow()
  expect([st().server, st().dirty, st().unsaved?.why]).toEqual(['online', true, 'El archivo está dañado. Tus cambios siguen aquí.'])
  await resume('a')
  expect([st().server, st().dirty]).toEqual(['online', true])
  // from its own line in the menu
  await Bun.sleep(0)
  expect([await switchProject('a'), useRepair.getState().asking?.project, st().dirty]).toEqual([false, 'a', true])
  // back as it was: the change goes on top
  bad.length = 0
  all.a = { ...all.a, rev: 7 }
  await resume('a')
  expect([st().conflict, st().dirty, all.a.rev, all.a.glyphEdits.o?.lsb]).toEqual([null, false, 8, 12])
  // back as something older than what is on screen: the designer chooses
  all.a = { ...newProject('a', 'a'), rev: 9 }
  await resume('a')
  expect([st().conflict?.remote.rev, st().project.glyphEdits.o?.lsb]).toEqual([9, 12])
})

test('one the lab may not read: it says so, and nothing talks of recovering', async () => {
  at('b')
  lab(['a', 'b'], ['b'])
  const why = 'El laboratorio no tiene permiso para leer el archivo.', list = api.listProjects
  api.listProjects = async () => (await list()).map(({ recover: _, ...p }) => (p.damaged ? { ...p, unreadable: why } : p))
  await boot()
  const toast = st().toasts.find((t) => t.text.includes('«b»'))!
  expect([st().project.id, toast.text, toast.action!.label]).toEqual(['a', '«b» no se pudo abrir: el laboratorio no puede leer su archivo.', 'Por qué…'])
  toast.action!.run()
  expect(useRepair.getState().asking).toEqual({ project: 'b', label: 'b', recover: undefined, unreadable: why })
})

test('after a deletion the next one that can be read opens', async () => {
  at('a')
  lab(['a', 'b', 'c'], ['b'])
  await openProject('a')
  S.setState({ projects: await api.listProjects() })
  await openAnother('a')
  expect(st().project.id).toBe('c')
})

test('a piece that breaks while it is open, or since the list was read, shows its «Recuperar…»; the edits stay', async () => {
  const kept = { ...api.lettering }, comp = newComposition('logo', 'no', {}), row = { name: 'logo', text: 'no', source: comp.source, finish: 'mono', rev: 2 }
  try {
    Object.assign(api.lettering, { put: async () => { throw broken() }, get: async () => { throw broken() }, list: async () => [{ ...row, damaged: true, recover }] })
    for (const run of [() => saveLettering(), () => openComposition('logo')]) {
      useLettering.setState({ projectId: 'a', list: [row], comp, serverRev: 2, dirty: true, saving: false, error: null, conflict: null })
      await run()
      await Bun.sleep(0)
      const { list, dirty, comp: now, error } = useLettering.getState()
      expect([list[0].damaged, dirty, now, error]).toEqual([true, true, comp, expect.stringContaining('El archivo está dañado.')])
      expect(error).not.toMatch(/422|\.\./)
    }
  } finally {
    Object.assign(api.lettering, kept)
    useLettering.setState({ projectId: null, list: [], comp: null, dirty: false, error: null })
  }
})
