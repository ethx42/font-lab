/// <reference types="bun" />
import { afterAll, afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { ACCEPT_OUTDATED, newComposition, type Composition } from '@lab/lettering'
import { acceptProposal } from './actions'
import { api, ApiError, isReplaced } from './api'
import { disk, windowId } from './copies'
import { ACCEPT_HOLD, SAVE_RETRY, acceptLetteringProposal, backUpPiece, onLetteringEvent, openComposition, resolveLetteringConflict, saveLettering, useLettering } from './lettering'
import { backUp, catchUp, goOffline, openProject, reconnect, recover, resolveConflict, saveNow, startEvents } from './persistence'
import { useStore, withGlyphEdit } from './store'

/**
 * Another document with the id of the one that is open: another folder, a branch, a backup put back. Its number says nothing.
 * The lab here is one answer for each path, with the header of the real one, so what is under test is all that the dashboard sends and does with it.
 */
type Saved = Project | Composition
const S = useStore, st = () => S.getState(), lt = () => useLettering.getState()
const markOf = (d: unknown) => new Bun.CryptoHasher('sha256').update(JSON.stringify(d)).digest('hex').slice(0, 32)
const real = { fetch: globalThis.fetch, disk: { ...disk } }, had = { location: 'location' in globalThis, history: 'history' in globalThis, EventSource: 'EventSource' in globalThis }
const answer = (body: unknown, document?: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...(document && marks ? { 'x-document-mark': markOf(document) } : {}) } })

let there: Project, piece: Composition | null, past: Map<number, Project>, marks: boolean, asked: { path: string; body: any }[], held: Map<string, unknown>, before: (path: string, method: string) => void | Response | Promise<void | Response>
const saves = () => asked.filter((x) => x.path.startsWith('PUT'))
const CHANGED = 'Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada.'
const UNREADABLE = 'No se pudo aceptar: el laboratorio tiene otra versión de esta tipografía y no se pudo traer aquí. Vuelve a intentarlo.'
const CHANGED_AGAIN = 'No se pudo aceptar: el laboratorio tenía otra versión de esta tipografía. Ya está en pantalla: mírala y vuelve a aceptar.'
const PIECE_UNREADABLE = 'No se pudo aceptar: el laboratorio tiene otra versión de esta pieza y no se pudo traer aquí. Vuelve a intentarlo.'
const PIECE_CHANGED = 'No se pudo aceptar: el laboratorio tenía otra versión de esta pieza. Ya está en pantalla: mírala y vuelve a aceptar.'
const toasts = () => st().toasts.map((t) => t.text)
/** The lab's own rule: by number, and by mark when it is said. */
const checked = (cur: Saved | null, rev: number | undefined, basedOn: unknown) => {
  if (rev !== undefined && rev !== (cur?.rev ?? 0)) return answer({ error: 'rev conflict', rev: cur?.rev ?? 0 }, undefined, 409)
  if (marks && basedOn !== undefined && basedOn !== (cur && markOf(cur))) return answer({ error: CHANGED, rev: cur?.rev ?? 0, mark: cur && markOf(cur) }, undefined, 409)
}
const store = (p: Project) => { there = p; past.set(p.rev, p) }
/** An agent saves on what the lab has. */
const agent = (designer: string) => store({ ...there, rev: there.rev + 1, updatedAt: designer, meta: { ...there.meta, designer } })
/** Another document in its place, and what came with it. */
const swap = (p: Project) => { past.clear(); store(p) }
const other = (rev: number, family = 'Otra'): Project => ({ ...newProject('a', family), rev })

const serve = async (url: string, init?: RequestInit) => {
  const path = decodeURIComponent(String(url).replace(/^https?:\/\/[^/]+/, '')).split('?')[0]!, method = init?.method ?? 'GET', body = init?.body ? JSON.parse(String(init.body)) : undefined
  asked.push({ path: `${method} ${path}`, body })
  const first = await before(path, method)
  if (first) return first
  const rev = path.match(/^\/api\/projects\/a\/history\/(\d+)$/)?.[1]
  if (path === '/api/projects') return answer([{ id: 'a', family: there.meta.family }, { id: 'b', family: 'Beta' }])
  if (path === '/api/projects/b') return answer(newProject('b', 'Beta'), newProject('b', 'Beta'))
  if (rev) return past.has(+rev) ? answer({ rev: +rev, project: past.get(+rev) }, past.get(+rev)) : answer({ error: 'no' }, undefined, 404)
  if (path === '/api/projects/a') {
    if (method === 'GET') return answer(there, there)
    const no = checked(there, body.project.rev, body.basedOn)
    return no ?? (store({ ...body.project, rev: there.rev + 1, updatedAt: `saved ${there.rev + 1}` }), answer(there, there))
  }
  if (path === '/api/proposals/a~P/accept') {
    const no = checked(there, undefined, body.basedOn)
    return no ?? (agent('aceptada'), answer({ status: 'accepted', project: there }, there))
  }
  if (path === '/api/projects/a/lettering') return answer(piece ? [{ name: 'rotulo', text: piece.text, rev: piece.rev ?? 0 }] : [])
  if (path === '/api/projects/a/lettering/rotulo') {
    if (method === 'GET') return piece ? answer(piece, piece) : answer({ error: 'no' }, undefined, 404)
    const no = checked(piece, body.composition.rev ?? 0, body.basedOn)
    return no ?? (piece = { ...body.composition, rev: (piece?.rev ?? 0) + 1 }, answer(piece, piece))
  }
  if (path === '/api/lettering-proposals/a~L/accept') {
    if (body.rev !== (piece?.rev ?? 0)) return answer({ error: ACCEPT_OUTDATED, rev: piece?.rev ?? 0 }, undefined, 409)
    const no = checked(piece, undefined, body.basedOn)
    return no ?? (piece = { ...piece!, text: 'propuesta', rev: (piece?.rev ?? 0) + 1 }, answer({ status: 'accepted', composition: piece }, piece))
  }
  return answer(path === '/api/health' ? { ok: true, readOnly: false } : [])
}

let source: { emit: (type: string, data: unknown) => void } | null = null
class Events {
  on = new Map<string, (e: { data: string }) => void>()
  onopen?: () => void; onmessage?: (e: { data: string }) => void; onerror?: () => void
  constructor() { source = this }
  addEventListener(type: string, fn: (e: { data: string }) => void) { this.on.set(type, fn) }
  emit(type: string, data: unknown) { const e = { data: JSON.stringify(data), type }; (this.on.get(type) ?? this.onmessage)?.(e) }
  close() {}
}
const settled = () => Bun.sleep(30)
const said = () => st().toasts.map((t) => t.text).join(' | ')
const REPLACED = 'El laboratorio tiene ahora otra versión de «Alfa». La que tenías aquí está entre las instantáneas de este navegador, que solo guarda las 20 últimas.'
const kept = () => [...held].filter(([k]) => k.startsWith('snap/a/')).map(([, v]) => (v as { project: Project }).project)
const local = () => held.get('local/a') as Project
const edit = (lsb: number) => S.setState({ project: withGlyphEdit(st().project, 'n', { lsb }), dirty: true, lastLabel: 'n' })
const lsb = (p: Project) => p.glyphEdits.n?.lsb

beforeEach(async () => {
  ACCEPT_HOLD.at = 0
  marks = true; piece = null; asked = []; held = new Map(); past = new Map(); before = () => {}
  store({ ...newProject('a', 'Alfa'), rev: 5 })
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), alive: async () => new Set([windowId]),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? disk.drop(k) : disk.put(k, v)) }, read: async (keys: string[]) => Promise.all(keys.map((k) => disk.get(k))),
  })
  if (!had.location) Object.assign(globalThis, { location: { hash: '' } })
  if (!had.history) Object.assign(globalThis, { history: { replaceState: () => {} } })
  Object.assign(globalThis, { fetch: serve, EventSource: Events })
  const none = newProject('local', 'Lab Sans')
  S.setState({ server: 'online', readOnly: false, conflict: null, dirty: false, saving: false, booted: true, toasts: [], snapshots: [], unsaved: null, saveError: null, gestureStart: null, proposals: [], project: none, saved: none })
  useLettering.setState({ projectId: null, comp: null, dirty: false, saving: false, error: null, conflict: null, proposals: [] })
  await openProject('a')
  await backUp()
  await settled()
  asked = []
})
afterEach(() => {
  Object.assign(globalThis, { fetch: real.fetch })
  Object.assign(disk, real.disk)
  for (const k of ['location', 'history', 'EventSource'] as const) if (!had[k]) delete (globalThis as Record<string, unknown>)[k]
})
afterAll(() => void saveLettering())

for (const [name, rev] of [['lower', 4], ['equal', 5], ['higher', 6]] as const) {
  test(`${name} number, unsaved work: a reconnection asks, and writes over nothing`, async () => {
    edit(33)
    await goOffline()
    swap(other(rev))
    await reconnect()
    await settled()
    expect([there.meta.family, st().conflict?.remote.meta.family, lsb(st().project), st().dirty, saves().length]).toEqual(['Otra', 'Otra', 33, true, 0])
  })

  test(`${name} number, nothing unsaved: what was here is a snapshot, and then the other is on screen and in this browser`, async () => {
    await goOffline()
    swap(other(rev))
    await reconnect()
    await backUp()
    expect([st().project.meta.family, st().serverRev, local().meta.family, st().conflict]).toEqual(['Otra', rev, 'Otra', null])
    expect([kept().map((p) => p.meta.family), st().snapshots[0]?.label.startsWith('Lo que tenías aquí, ')]).toEqual([['Alfa'], true])
    expect(said()).toContain(REPLACED)
  })

  test(`${name} number: a save made meanwhile on the other one is met, whatever it says`, async () => {
    const stop = startEvents()
    try {
      const swapped = other(rev - 1)
      swap({ ...swapped, rev, meta: { ...swapped.meta, designer: 'agente' } })
      source!.emit('project:updated', { id: 'a', rev, author: 'agente', mark: markOf(there), from: markOf(swapped) })
      await settled()
      expect([st().project.meta.designer, st().serverRev, kept().length]).toEqual(['agente', rev, 1])
    } finally { stop() }
  })
}

test('the same work under another date is nothing to ask about: it is sent once, on what the lab has', async () => {
  edit(33)
  await goOffline()
  there = { ...there, updatedAt: 'otra fecha' }
  const mark = markOf(there)
  await reconnect()
  await settled()
  expect([st().conflict, st().dirty, lsb(there), saves().map((x) => x.body.basedOn)]).toEqual([null, false, 33, [mark]])
})

test('the lab has already what was not saved: there is nothing left to save, nor to ask', async () => {
  edit(33)
  await goOffline()
  store({ ...there, rev: 7, glyphEdits: st().project.glyphEdits })
  await reconnect()
  await settled()
  expect([st().conflict, st().dirty, st().serverRev, lsb(st().project), saves().length, kept().length]).toEqual([null, false, 7, 33, 0, 0])
})

test('a save over a file that changed underneath, with its number: refused, and asked', async () => {
  edit(33)
  swap(other(5))
  await saveNow()
  expect([there.meta.family, st().conflict?.remote.meta.family, st().dirty, saves().length]).toEqual(['Otra', 'Otra', true, 1])
  await resolveConflict('mine')
  await settled()
  // sent once more, and said to be on what was shown
  expect([lsb(there), there.meta.family, there.rev, st().conflict, st().dirty, saves().length]).toEqual([33, 'Alfa', 6, null, false, 2])
})

test('«mine» goes over what was shown: if that changed meanwhile, it is asked again', async () => {
  edit(33)
  swap(other(5))
  await saveNow()
  swap(other(5, 'Tercera'))
  await resolveConflict('mine')
  await settled()
  expect([there.meta.family, st().conflict?.remote.meta.family]).toEqual(['Tercera', 'Tercera'])
})

test('an agent that saved twice meanwhile is an ordinary step: nothing kept, nothing said', async () => {
  agent('uno'); agent('dos')
  await catchUp()
  expect([st().project.meta.designer, st().serverRev, kept().length, said().includes('otra versión')]).toEqual(['dos', 7, 0, false])
})

test('an event that follows from what is here is taken without asking for its history, with its undo', async () => {
  const stop = startEvents()
  try {
    const from = markOf(there)
    agent('uno')
    source!.emit('project:updated', { id: 'a', rev: 6, author: 'agente', mark: markOf(there), from })
    await settled()
    expect([st().project.meta.designer, kept().length, asked.some((x) => x.path.includes('/history/')), st().toasts.at(-1)?.action?.label]).toEqual(['uno', 0, false, 'Deshacer'])
    asked = []
    source!.emit('project:updated', { id: 'a', rev: 6, author: 'agente', mark: markOf(there), from })
    await settled()
    expect(asked.filter((x) => x.path === 'GET /api/projects/a')).toEqual([])
  } finally { stop() }
})

test('a lab that went back is another version, though it still has the file of the later one', async () => {
  // here 5; the lab is at 3 and has history/5 from before
  there = other(3, 'Vuelta')
  await catchUp()
  expect([st().project.meta.family, kept().length]).toEqual(['Vuelta', 1])
})
test('and so it is when it reached the number again', async () => {
  // from 3 it saved twice more, and its own 5 took the place of the one here
  store(other(4, 'Vuelta')); store(other(5, 'Vuelta'))
  await catchUp()
  expect([st().project.meta.family, kept().length]).toEqual(['Vuelta', 1])
})

test('the file alone changed, with its number, and the history still has the save of what was here: another version', async () => {
  there = other(5)
  await catchUp()
  expect([st().project.meta.family, kept().length]).toEqual(['Otra', 1])
})

test('a history that cannot be read is not taken for a yes', async () => {
  agent('uno'); agent('dos')
  before = (path) => (path.includes('/history/') ? answer({ error: 'EIO' }, undefined, 500) : undefined)
  await catchUp()
  expect([st().project.meta.designer, kept().length]).toEqual(['dos', 1])
})

test('what was here could not be kept: it stays on screen, and is offered', async () => {
  swap(other(6))
  disk.put = async (k: string) => { if (k.startsWith('snap/')) throw new Error('QuotaExceededError') }
  await catchUp()
  expect([st().project.meta.family, st().serverRev, st().toasts.at(-1)?.action?.label, st().toasts.at(-1)?.text]).toEqual(['Alfa', 5, 'Descargar copia', 'No se puede dejar «Alfa»: lo último no está guardado ni en el laboratorio ni en este navegador.'])
})

test('an edit made while the history is asked is not lost: it is asked instead', async () => {
  swap(other(6))
  before = async (path) => { if (path.includes('/history/')) { edit(44); await Bun.sleep(5) } }
  await catchUp()
  expect([lsb(st().project), st().project.meta.family, st().conflict?.remote.meta.family]).toEqual([44, 'Alfa', 'Otra'])
})

test('opening a typeface whose copy in this browser is another: the copy is kept first', async () => {
  await openProject('b')
  swap(other(5))
  await openProject('a')
  await backUp()
  expect([st().project.meta.family, local().meta.family, kept().map((p) => p.meta.family), said().includes(REPLACED)]).toEqual(['Otra', 'Otra', ['Alfa'], true])
})

test('saved, closed without the last write, and an agent saves: opening it says nothing', async () => {
  edit(33)
  await saveNow()
  // the copy says the number and the mark of the save, though nothing else was written since
  expect([local().rev, (held.get('mark/a') as { mark: string }).mark, 'mark' in local()]).toEqual([6, markOf(there), false])
  await openProject('b')
  agent('uno')
  await openProject('a')
  expect([st().project.meta.designer, lsb(st().project), kept().length]).toEqual(['uno', 33, 0])
})

test('work of a window that died has its own offer, and is not kept twice', async () => {
  edit(33)
  await backUp()
  held.set('open/a/muerta', held.get(`open/a/${windowId}`))
  held.delete(`open/a/${windowId}`)
  S.setState({ dirty: false })
  await openProject('b')
  swap(other(6))
  await openProject('a')
  await recover('a')
  await settled()
  expect([kept().length, said().includes(REPLACED)]).toEqual([1, false])
})

test('an offline start with unsaved work remembers what it was made on', async () => {
  edit(33)
  await backUp()
  held.set('open/a/muerta', held.get(`open/a/${windowId}`))
  held.delete(`open/a/${windowId}`)
  swap(other(5))
  S.setState({ booted: false, dirty: false })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  await goOffline()
  Object.assign(globalThis.location, { hash: '' })
  await reconnect()
  await settled()
  expect([there.meta.family, st().conflict?.remote.meta.family, lsb(st().project)]).toEqual(['Otra', 'Otra', 33])
})

test('accepting while another window has just saved: taken and accepted, one click', async () => {
  agent('otra ventana')
  await acceptProposal('a~P')
  expect([st().project.meta.designer, there.rev, st().serverRev, kept().length]).toEqual(['aceptada', 7, 7, 0])
  expect(asked.filter((x) => x.path.includes('/accept')).length).toBe(2)
})

test('accepting over another document: nothing is accepted, and what the lab has is in view', async () => {
  swap(other(5))
  await acceptProposal('a~P')
  expect([there.meta.designer === 'aceptada', st().project.meta.family, kept().length, asked.filter((x) => x.path.includes('/accept')).length]).toEqual([false, 'Otra', 1, 1])
  await acceptProposal('a~P')
  expect(st().project.meta.designer).toBe('aceptada')
})

test('accepting when the lab cannot say what it has: nothing is accepted, and the dashboard says so', async () => {
  swap(other(5))
  before = (path, method) => (path === '/api/projects/a' && method === 'GET' ? answer({ error: 'no' }, undefined, 404) : undefined)
  await acceptProposal('a~P')
  expect([st().toasts.map((t) => t.text), there.meta.designer === 'aceptada']).toEqual([[UNREADABLE], false])
})

test('accepting when the typeface changes before each of the two tries: the last one is in view, and the next click accepts', async () => {
  let n = 0
  before = (path) => void (path === '/api/proposals/a~P/accept' && agent(`otra ventana ${++n}`))
  await acceptProposal('a~P')
  expect([toasts(), st().project.meta.designer, st().serverRev, asked.filter((x) => x.path.includes('/accept')).length]).toEqual([[CHANGED_AGAIN], 'otra ventana 2', 7, 2])
  before = () => {}
  await acceptProposal('a~P')
  expect(st().project.meta.designer).toBe('aceptada')
})

test('no refusal of another document reaches the dashboard in the words meant for programs', async () => {
  before = (_, method) => (method === 'GET' ? undefined : answer({ error: CHANGED, rev: 9, mark: 'x' }, undefined, 409))
  const writes = [
    () => api.putProject(st().project, 'x', 'y'),
    () => api.accept('a~P', 'y'),
    () => api.restore('a', 1, 'y'),
    () => api.lettering.put('a', { ...newComposition('rotulo', 'x', {}), rev: 1 }, 'x', 1, 'y'),
    () => api.lettering.accept('a~L', 1, 'y'),
  ]
  for (const write of writes) {
    const e = await write().then(() => null, (x: unknown) => x as ApiError)
    expect([isReplaced(e), e?.message]).toEqual([true, 'El laboratorio tiene ahora otra versión.'])
  }
})

test('a lab that sends no marks goes by the number, and by the work', async () => {
  marks = false
  await openProject('b'); await openProject('a')
  asked = []
  edit(33)
  await saveNow()
  expect([st().dirty, there.rev, 'basedOn' in saves()[0]!.body]).toEqual([false, 6, false])
  edit(44)
  await goOffline()
  swap(other(6))
  await reconnect()
  await settled()
  expect([there.meta.family, st().conflict?.remote.meta.family]).toEqual(['Otra', 'Otra'])
})

test('«Usar la del servidor»: what comes after is made on that one, and says so', async () => {
  edit(33)
  swap(other(5))
  await saveNow()
  await resolveConflict('theirs')
  const mark = markOf(there)
  edit(44)
  await saveNow()
  expect([saves().at(-1)!.body.basedOn, there.meta.family, lsb(there)]).toEqual([mark, 'Otra', 44])
})

test('a lab whose document is written again before every save is asked about, and not sent for ever', async () => {
  edit(33)
  let n = 0
  before = (path, method) => { if (method === 'PUT' && path === '/api/projects/a' && ++n < 6) there = { ...there, updatedAt: `otra fecha ${n}` } }
  await saveNow()
  await settled()
  expect([saves().length, !!st().conflict, st().dirty, lsb(st().project)]).toEqual([2, true, true, 33])
})

test('a document read before our own save was answered says nothing after it', async () => {
  let release!: () => void, reads = 0
  before = async (path, method) => {
    if (method !== 'GET' || path !== '/api/projects/a' || reads++) return
    const old = answer(there, there)
    await new Promise<void>((done) => { release = done })
    return old
  }
  const back = catchUp()
  await settled()
  edit(44)
  await saveNow()
  release()
  await back
  expect([lsb(st().project), st().serverRev, kept().length, st().conflict, said().includes('otra versión')]).toEqual([44, 6, 0, null, false])
})

test('a save missing from the history does not end the search: what was here is in the next one', async () => {
  const mine = there
  store({ ...mine, rev: 6, updatedAt: 'otra' })
  agent('uno')
  past.delete(5)
  await catchUp()
  expect([st().project.meta.designer, kept().length]).toEqual(['uno', 0])
})

// ---- pieces ----
const text = (value: string) => lt().edit('Texto', (c) => ({ ...c, text: value }))
const openPiece = async (rev = 5) => {
  piece = { ...newComposition('rotulo', 'mina', {}), rev }
  useLettering.setState({ projectId: 'a' })
  await openComposition('rotulo')
  asked = []
}
for (const [name, rev] of [['lower', 4], ['equal', 5], ['higher', 6]] as const) {
  test(`a piece, ${name} number: unsaved work is not saved over another`, async () => {
    await openPiece()
    text('mía')
    piece = { ...piece!, text: 'otra', rev }
    await saveLettering()
    expect([piece.text, lt().conflict?.text, lt().comp?.text]).toEqual(['otra', 'otra', 'mía'])
    // hers goes over what she was shown
    resolveLetteringConflict('mine')
    await saveLettering()
    await settled()
    expect([piece.text, lt().conflict, saves().length]).toEqual(['mía', null, 2])
  })
  test(`a piece, ${name} number, nothing unsaved: the other one opens, and an undo brings back what was here`, async () => {
    await openPiece()
    const from = markOf(piece)
    piece = { ...piece!, text: 'otra', rev }
    onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev, author: 'agente', mark: markOf(piece), from })
    await settled()
    expect([lt().comp?.text, lt().serverRev, lt().past.at(-1)?.comp.text]).toEqual(['otra', rev, 'mina'])
  })
}
test('a piece believed new does not go over one with no number', async () => {
  await openPiece()
  const { rev: _, ...bare } = piece!
  useLettering.setState({ comp: { ...bare, text: 'nueva' }, saved: null, serverRev: 0, serverMark: null, dirty: true } as never)
  await saveLettering()
  expect(saves()[0]!.body.basedOn).toBeNull()
})
test('a proposal for a piece is not accepted over another with the number in view', async () => {
  await openPiece()
  const offered = () => useLettering.setState({ proposals: [{ id: 'a~L', name: 'rotulo', title: 'T', baseRev: 5, status: 'open', composition: { ...piece!, text: 'propuesta' } }] as never })
  offered()
  piece = { ...piece!, text: 'otra' }
  await acceptLetteringProposal('a~L')
  await settled()
  expect([piece.text, lt().comp?.text]).toEqual(['otra', 'otra'])
  offered()
  ACCEPT_HOLD.at = 0
  await acceptLetteringProposal('a~L')
  expect([piece.text, lt().comp?.text]).toEqual(['propuesta', 'propuesta'])
})
test('unsaved work of a piece, put back after another took its place with its number, still says what it was made on', async () => {
  await openPiece()
  text('mía')
  await backUpPiece()
  piece = { ...piece!, text: 'otra' }
  await openComposition('rotulo')
  await saveLettering()
  await settled()
  expect([piece.text, lt().comp?.text, lt().conflict?.text]).toEqual(['otra', 'mía', 'otra'])
})

const inConflict = async () => {
  edit(33)
  await goOffline()
  swap(other(6))
  await reconnect()
  await settled()
  expect(st().conflict?.remote.meta.family).toBe('Otra')
}

test('«Usar la del servidor» keeps what there was here as a snapshot, which a reload still has', async () => {
  await inConflict()
  await resolveConflict('theirs')
  await settled()
  expect([st().project.meta.family, st().conflict, st().snapshots.map((s) => [s.kind, lsb(s.project)])]).toEqual(['Otra', null, [['was', 33]]])
  S.setState({ snapshots: [] })
  await openProject('a')
  await settled()
  expect(st().snapshots.map((s) => [s.kind, s.project.meta.family, lsb(s.project)])).toEqual([['was', 'Alfa', 33]])
})

test('«Usar la del servidor» in a browser that cannot keep the snapshot: nothing is dropped, and it is said', async () => {
  await inConflict()
  Object.assign(disk, { put: async () => { throw new Error('QuotaExceededError') } })
  await resolveConflict('theirs')
  expect([st().project.meta.family, lsb(st().project), st().dirty, st().conflict?.remote.meta.family]).toEqual(['Alfa', 33, true, 'Otra'])
  expect(st().toasts.at(-1)).toMatchObject({ text: 'No se puede dejar «Alfa»: lo último no está guardado ni en el laboratorio ni en este navegador.', action: { label: 'Descargar copia' } })
})

test('one accept refused: one message, and no agent is named, also when the event of that save arrives while it is met', async () => {
  const stop = startEvents()
  try {
    let n = 0, told = false
    before = (path, method) => {
      if (path === '/api/proposals/a~P/accept') agent(`otra ventana ${++n}`)
      if (n && !told && method === 'GET' && path === '/api/projects/a') {
        told = true
        source!.emit('project:updated', { id: 'a', rev: there.rev, author: 'designer', mark: markOf(there), from: markOf(past.get(there.rev - 1)) })
      }
    }
    await acceptProposal('a~P')
    await settled()
    expect(toasts()).toEqual([CHANGED_AGAIN])
  } finally { stop() }
})

test('an accept refused once, and taken at the second try, says nothing of its own', async () => {
  agent('otra ventana')
  await acceptProposal('a~P')
  expect(toasts()).toEqual([])
})

test('accepting while another typeface is opened: nothing is said of the one that was left', async () => {
  swap(other(5))
  let left = false
  before = async (path, method) => {
    if (left || method !== 'GET' || path !== '/api/projects/a') return
    left = true
    await openProject('b')
  }
  await acceptProposal('a~P')
  expect([st().project.id, toasts()]).toEqual(['b', []])
})

test('accepting when the typeface keeps changing while it is read: it was not read, and nothing is claimed of the screen', async () => {
  swap(other(5))
  let n = 0
  before = (path, method) => void (method === 'GET' && path === '/api/projects/a' && S.setState({ serverMark: `otra-${++n}` }))
  await acceptProposal('a~P')
  expect([toasts(), n, there.meta.designer === 'aceptada']).toEqual([[UNREADABLE], 3, false])
})

const offer = (rev = 5) => useLettering.setState({ proposals: [{ id: 'a~L', name: 'rotulo', title: 'T', baseRev: rev, status: 'open', composition: { ...piece!, text: 'propuesta' } }] as never })
const atAccept = (act: () => void) => void (before = (path) => {
  if (path !== '/api/lettering-proposals/a~L/accept') return
  before = () => {}
  act()
})
const acceptPiece = async () => { ACCEPT_HOLD.at = 0; await acceptLetteringProposal('a~L'); await settled() }

for (const [how, rev] of [['its number', 6], ['its mark', 5]] as const) {
  test(`a piece refused by ${how}: the lab's one is in view, one message, and the next click accepts`, async () => {
    await openPiece()
    offer()
    atAccept(() => {
      piece = { ...piece!, text: 'otra', rev }
      onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev, author: 'designer', mark: markOf(piece) })
    })
    await acceptPiece()
    expect([toasts(), lt().comp?.text, piece!.text]).toEqual([[PIECE_CHANGED], 'otra', 'otra'])
    offer(rev)
    await acceptPiece()
    expect([piece!.text, lt().comp?.text]).toEqual(['propuesta', 'propuesta'])
  })

  test(`a piece refused by ${how} that cannot be read: nothing is said of the screen`, async () => {
    await openPiece()
    offer()
    atAccept(() => {
      piece = { ...piece!, text: 'otra', rev }
      before = (path, method) => (method === 'GET' && path === '/api/projects/a/lettering/rotulo' ? answer({ error: 'no' }, undefined, 500) : undefined)
    })
    await acceptPiece()
    expect([toasts(), lt().comp?.text]).toEqual([[PIECE_UNREADABLE], 'mina'])
  })
}

test('a piece refused when another one is on the table: nothing is said', async () => {
  await openPiece()
  offer()
  atAccept(() => {
    piece = { ...piece!, text: 'otra', rev: 6 }
    useLettering.setState({ comp: newComposition('aparte', 'x', {}), saved: null })
  })
  await acceptPiece()
  expect([toasts(), lt().comp?.name]).toEqual([[], 'aparte'])
})

test('a piece edited while its accept was refused: the edit stays, and the designer is asked which one', async () => {
  await openPiece()
  offer()
  atAccept(() => {
    piece = { ...piece!, text: 'otra', rev: 6 }
    text('mía')
  })
  await acceptPiece()
  expect([toasts(), lt().comp?.text, lt().conflict?.text]).toEqual([[], 'mía', 'otra'])
})

test('a proposal for a piece the list did not have yet, and the lab does: it is opened, and then said', async () => {
  piece = null
  useLettering.setState({ projectId: 'a', comp: null, list: [] })
  asked = []
  piece = { ...newComposition('rotulo', 'ya estaba', {}), rev: 2 }
  offer(0)
  await acceptPiece()
  expect([toasts(), lt().comp?.text]).toEqual([[PIECE_CHANGED], 'ya estaba'])
})

// ---- the choice between two versions ----
test('«Usar la del servidor» clicked twice keeps one snapshot', async () => {
  await inConflict()
  await Promise.all([resolveConflict('theirs'), resolveConflict('theirs')])
  await settled()
  expect([kept().map(lsb), st().snapshots.map((s) => lsb(s.project)), st().project.meta.family, saves().length]).toEqual([[33], [33], 'Otra', 0])
})

test('an edit made while the snapshot is written is in the snapshot', async () => {
  await inConflict()
  const put = disk.put
  let edited = false
  disk.put = async (k, v) => {
    await put(k, v)
    if (k.startsWith('snap/') && !edited) (edited = true), edit(44)
  }
  await resolveConflict('theirs')
  expect([kept().map(lsb), st().snapshots.map((s) => lsb(s.project)), st().project.meta.family]).toEqual([[44], [44], 'Otra'])
})

test('another typeface opened while the snapshot is written: nothing is replaced', async () => {
  await inConflict()
  const put = disk.put
  disk.put = async (k, v) => {
    await put(k, v)
    if (k.startsWith('snap/')) S.setState({ project: newProject('b', 'Beta'), conflict: null })
  }
  await resolveConflict('theirs')
  expect(st().project.meta.family).toBe('Beta')
})

// ---- an answer that arrives late ----
test('two reads that arrive the other way round: the screen never goes back, and nothing is announced as replaced', async () => {
  const stop = startEvents()
  try {
    await settled()
    const first = Promise.withResolvers<void>(), compared = Promise.withResolvers<void>(), at = there
    let reads = 0
    before = async (path, method) => {
      if (method !== 'GET') return
      // the first read is answered once the second is being compared, and that comparison waits for the history
      if (path === '/api/projects/a' && ++reads === 1) { const old = there; await first.promise; return answer(old, old) }
      if (path === '/api/projects/a/history/5') { first.resolve(); await compared.promise }
    }
    const event = (from: Project) => source!.emit('project:updated', { id: 'a', rev: there.rev, author: 'agente', mark: markOf(there), from: markOf(from) })
    agent('seis')
    event(at)
    const six = there
    agent('siete')
    event(six)
    await settled()
    compared.resolve()
    await settled()
    expect([st().serverRev, st().project.meta.designer, kept().length, said().includes('otra versión')]).toEqual([7, 'siete', 0, false])
  } finally { stop() }
})

for (const [how, open] of [
  ['picked from the list', () => openComposition('rotulo')],
  ['shown by a refused accept', () => acceptPiece()],
] as const)
  test(`an edit of the piece on the table while another, ${how}, is read: it is saved before that one takes its place`, async () => {
    const aparte = { ...newComposition('aparte', 'x', {}), rev: 3 }
    piece = { ...newComposition('rotulo', 'ya estaba', {}), rev: 2 }
    useLettering.setState({ projectId: 'a', comp: aparte, saved: aparte, serverRev: 3, serverMark: null, dirty: false, past: [], future: [], list: [{ name: 'aparte' }] as never })
    offer(0)
    let sent: string | undefined
    const reads = how === 'picked from the list' ? 1 : 2
    let n = 0
    before = async (path, method) => {
      if (method === 'PUT' && path.endsWith('/aparte')) return (sent = asked.at(-1)!.body.composition.text), answer({ ...aparte, text: sent, rev: 4 })
      if (method === 'GET' && path.endsWith('/rotulo') && ++n === reads) text('mía')
    }
    await open()
    expect([sent, lt().comp?.name, lt().comp?.text, lt().dirty]).toEqual(['mía', 'rotulo', 'ya estaba', false])
  })

test('an edit made while another piece is read, and that cannot be saved: the piece stays', async () => {
  const aparte = { ...newComposition('aparte', 'x', {}), rev: 3 }
  piece = { ...newComposition('rotulo', 'ya estaba', {}), rev: 2 }
  useLettering.setState({ projectId: 'a', comp: aparte, saved: aparte, serverRev: 3, serverMark: null, dirty: false, past: [], future: [] })
  before = (path, method) => {
    if (method === 'PUT') return answer({ error: 'no' }, undefined, 400)
    if (path.endsWith('/rotulo')) text('mía')
  }
  expect([await openComposition('rotulo'), lt().comp?.name, lt().comp?.text, lt().dirty]).toEqual([false, 'aparte', 'mía', true])
})

test('a proposal for a piece the list did not have, saved again while it is opened: no choice is asked for', async () => {
  useLettering.setState({ projectId: 'a', comp: null, list: [], conflict: null })
  piece = { ...newComposition('rotulo', 'ya estaba', {}), rev: 2 }
  offer(0)
  let n = 0
  before = (path, method) => { if (method === 'GET' && path.endsWith('/rotulo') && ++n === 2) piece = { ...piece!, text: 'y otra vez', rev: 3 } }
  await acceptPiece()
  expect([lt().conflict, lt().comp?.text, toasts()]).toEqual([null, 'y otra vez', [PIECE_CHANGED]])
})

test('the words of the lab for programs end a save message with one full stop', async () => {
  await openPiece()
  const { rev: _, ...bare } = piece!
  useLettering.setState({ comp: { ...bare, text: 'nueva' }, saved: null, serverRev: 0, serverMark: null, dirty: true } as never)
  before = (path, method) => (method === 'PUT' ? answer({ error: CHANGED, rev: 5, mark: 'x' }, undefined, 409) : undefined)
  await saveLettering(SAVE_RETRY.max + 1)
  expect(lt().error).toContain('(409): El laboratorio tiene ahora otra versión. Los cambios')
})

/** A browser whose storage takes a write and never answers. `answer` lets every one so far end. */
const silent = (only = '') => {
  const put = disk.put, waiting: (() => void)[] = []
  let asked = 0
  disk.put = (k, v) => (k.startsWith(only) ? new Promise<void>((done) => (asked++, waiting.push(() => void put(k, v).then(done)))) : put(k, v))
  return { asked: () => asked, answer: async () => { disk.put = put; waiting.splice(0).forEach((f) => f()); await settled() } }
}

test('«Mantener la mía» does not wait for a browser that never answers about «Usar la del servidor»', async () => {
  await inConflict()
  const storage = silent('snap/')
  void resolveConflict('theirs')
  await Promise.race([resolveConflict('mine'), Bun.sleep(500)])
  expect([st().conflict, saves().length, lsb(there), lsb(st().project)]).toEqual([null, 1, 33, 33])
  await storage.answer()
})

test('«Mantener la mía» sends the work when the browser answers nothing at all', async () => {
  await inConflict()
  const storage = silent()
  void resolveConflict('theirs')
  void resolveConflict('mine')
  await settled()
  expect([st().conflict, saves().length, lsb(there)]).toEqual([null, 1, 33])
  await storage.answer()
})

test('«Usar la del servidor» stays one at a time while the browser does not answer', async () => {
  await inConflict()
  const storage = silent('snap/')
  void resolveConflict('theirs')
  void resolveConflict('theirs')
  await settled()
  expect(storage.asked()).toBe(1)
  await storage.answer()
  expect([kept().map(lsb), st().project.meta.family]).toEqual([[33], 'Otra'])
})

test('a «Usar la del servidor» left behind by «Mantener la mía» takes nothing later, and does not hold the next one', async () => {
  await inConflict()
  const storage = silent('snap/')
  void resolveConflict('theirs')
  await resolveConflict('mine')
  // another document takes its place again
  edit(55)
  swap(other(20, 'Tercera'))
  await saveNow()
  expect(st().conflict?.remote.meta.family).toBe('Tercera')
  await storage.answer()
  expect([st().conflict?.remote.meta.family, lsb(st().project), st().project.meta.family]).toEqual(['Tercera', 55, 'Alfa'])
  await resolveConflict('theirs')
  expect([st().conflict, st().project.meta.family]).toEqual([null, 'Tercera'])
})
