/// <reference types="bun" />
import { afterAll, afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { ACCEPT_OUTDATED, newComposition, type Composition } from '@lab/lettering'
import { acceptProposal } from './actions'
import { api, ApiError, isReplaced } from './api'
import { disk, windowId } from './copies'
import { ACCEPT_HOLD, SAVE_RETRY, acceptLetteringProposal, backUpPiece, onLetteringEvent, openComposition, recoverLeft, rejectLetteringProposal, resolveLetteringConflict, saveLettering, switchProject, useLettering, loadLettering } from './lettering'
import { AGAIN, backToSaved, backUp, boot, catchUp, goOffline, openProject, reconnect, recover, recoverSnapshot, resolveConflict, saveNow, settle, startEvents } from './persistence'
import { listenWith } from './events.fixture'
import { begin, flat, noRefusal, reset, seed } from './state.fixture'
import { marked } from './mark'
import { useStore, withGlyphEdit } from './store'

/**
 * Another document with the id of the one that is open: another folder, a branch, a backup put back. Its number says nothing.
 * The lab here is one answer for each path, with the header of the real one, so what is under test is all that the dashboard sends and does with it.
 */
type Saved = Project | Composition
const S = useStore, st = () => flat(S.getState()), lt = () => flat(useLettering.getState())
const markOf = (d: unknown) => new Bun.CryptoHasher('sha256').update(JSON.stringify(d)).digest('hex').slice(0, 32)
const real = { fetch: globalThis.fetch, disk: { ...disk } }, had = { location: 'location' in globalThis, history: 'history' in globalThis }
const answer = (body: unknown, document?: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...(document && marks ? { 'x-document-mark': markOf(document) } : {}) } })

let there: Project, piece: Composition | null, past: Map<number, Project>, pieces: Map<number, Composition>, marks: boolean, asked: { path: string; body: any }[], held: Map<string, unknown>, before: (path: string, method: string) => void | Response | Promise<void | Response>
const saves = () => asked.filter((x) => x.path.startsWith('PUT'))
const CHANGED = 'Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada.'
const UNREADABLE = 'No se pudo aceptar: el laboratorio tiene otra versión de esta tipografía y no se pudo traer aquí. Vuelve a intentarlo.'
const CHANGED_AGAIN = 'No se pudo aceptar: el laboratorio tenía otra versión de esta tipografía. Ya está en pantalla: mírala y vuelve a aceptar.'
const PIECE_UNREADABLE = 'No se pudo aceptar: el laboratorio tiene otra versión de esta pieza y no se pudo traer aquí. Vuelve a intentarlo.'
const PIECE_CHANGED = 'No se pudo aceptar: el laboratorio tenía otra versión de esta pieza. Ya está en pantalla: mírala y vuelve a aceptar.'
const toasts = () => st().toasts.map((t) => t.text)
const work = ({ rev: _, updatedAt: __, ...rest }: Saved & { updatedAt?: string }) => JSON.stringify(rest)
/** The lab's own rule: by number, by mark when it is said, and when it is not, by what its history has under that number. */
const checked = (cur: Saved | null, rev: number | undefined, basedOn: unknown, was?: Saved) => {
  if (rev !== undefined && rev !== (cur?.rev ?? 0)) return answer({ error: 'rev conflict', rev: cur?.rev ?? 0 }, undefined, 409)
  if (marks && (basedOn !== undefined ? basedOn !== (cur && markOf(cur)) : cur && was && work(was) !== work(cur))) return answer({ error: CHANGED, rev: cur?.rev ?? 0, mark: cur && markOf(cur) }, undefined, 409)
}
const store = (p: Project) => { there = p; past.set(p.rev, p) }
/** As the real one does, it keeps every piece it saves. */
const keepPieceThere = (c: Composition) => { piece = c; pieces.set(c.rev ?? 0, c) }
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
    const no = checked(there, body.project.rev, body.basedOn, past.get(there.rev))
    return no ?? (store({ ...body.project, rev: there.rev + 1, updatedAt: `saved ${there.rev + 1}` }), answer(there, there))
  }
  if (path === '/api/proposals/a~P/accept') {
    const no = checked(there, undefined, body.basedOn, past.get(there.rev))
    return no ?? (agent('aceptada'), answer({ status: 'accepted', project: there }, there))
  }
  if (path === '/api/projects/a/lettering') return answer(piece ? [{ name: 'rotulo', text: piece.text, rev: piece.rev ?? 0 }] : [])
  const save = path.match(/^\/api\/projects\/a\/lettering\/rotulo\/history(?:\/(\d+))?$/)
  if (save) return !save[1] ? answer([...pieces.keys()].map((rev) => ({ rev }))) : pieces.has(+save[1]) ? answer({ rev: +save[1], composition: pieces.get(+save[1]) }, pieces.get(+save[1])) : answer({ error: 'no' }, undefined, 404)
  if (path === '/api/projects/a/lettering/rotulo') {
    if (method === 'GET') return piece ? answer(piece, piece) : answer({ error: 'no' }, undefined, 404)
    const no = checked(piece, body.composition.rev ?? 0, body.basedOn, pieces.get(piece?.rev ?? 0))
    return no ?? (keepPieceThere({ ...body.composition, rev: (piece?.rev ?? 0) + 1 }), answer(piece, piece))
  }
  if (path === '/api/lettering-proposals/a~L/accept') {
    if (body.rev !== (piece?.rev ?? 0)) return answer({ error: ACCEPT_OUTDATED, rev: piece?.rev ?? 0 }, undefined, 409)
    const no = checked(piece, undefined, body.basedOn, pieces.get(piece?.rev ?? 0))
    return no ?? (keepPieceThere({ ...piece!, text: 'propuesta', rev: (piece?.rev ?? 0) + 1 }), answer({ status: 'accepted', composition: piece }, piece))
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
let hangUp = () => {}
const settled = () => Bun.sleep(30)
const said = () => st().toasts.map((t) => t.text).join(' | ')
const REPLACED = 'El laboratorio tiene ahora otra versión de «Alfa». La que tenías aquí está entre las instantáneas de este navegador, que solo guarda las 20 últimas.'
const kept = () => [...held].filter(([k]) => k.startsWith('snap/a/')).map(([, v]) => (v as { project: Project }).project)
const local = () => held.get('local/a') as Project
const edit = (lsb: number) => seed(S, { project: withGlyphEdit(st().project, 'n', { lsb }), dirty: true, lastLabel: 'n' })
const lsb = (p: Project) => p.glyphEdits.n?.lsb

beforeEach(async () => {
  ACCEPT_HOLD.at = 0
  marks = true; piece = null; asked = []; held = new Map(); past = new Map(); pieces = new Map(); before = () => {}
  store({ ...newProject('a', 'Alfa'), rev: 5 })
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), alive: async () => new Set([windowId]),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? disk.drop(k) : disk.put(k, v)) }, read: async (keys: string[]) => Promise.all(keys.map((k) => disk.get(k))),
  })
  if (!had.location) Object.assign(globalThis, { location: { hash: '' } })
  if (!had.history) Object.assign(globalThis, { history: { replaceState: () => {} } })
  Object.assign(globalThis, { fetch: serve })
  hangUp = listenWith(Events)
  const none = newProject('local', 'Lab Sans')
  seed(S, { server: 'online', readOnly: false, conflict: null, dirty: false, saving: false, booted: true, toasts: [], snapshots: [], unsaved: null, saveError: null, gestureStart: null, proposals: [], ...begin(none) })
  seed(useLettering, { projectId: null, comp: null, dirty: false, saving: false, error: null, conflict: null, proposals: [] })
  await openProject('a')
  await backUp()
  await settled()
  asked = []
})
afterEach(() => {
  Object.assign(globalThis, { fetch: real.fetch })
  Object.assign(disk, real.disk)
  for (const k of ['location', 'history'] as const) if (!had[k]) delete (globalThis as Record<string, unknown>)[k]
  // last: it may refuse
  hangUp()
})
// a retry still owed finds nothing to send. A save here would go to no lab, fail, and owe another
afterAll(() => reset(useLettering, { failure: null }))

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
  seed(S, (s) => ({ project: s.saved, dirty: false }))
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
  seed(S, (s) => ({ project: s.saved, booted: false, dirty: false }))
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
    () => api.accept('a~P', 'y', 'k'),
    () => api.restore('a', 1, 'y'),
    () => api.lettering.put('a', { ...newComposition('rotulo', 'x', {}), rev: 1 }, 'x', 1, 'y'),
    () => api.lettering.accept('a~L', 1, 'y', 'k'),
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
  keepPieceThere({ ...newComposition('rotulo', 'mina', {}), rev })
  seed(useLettering, { projectId: 'a' })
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
  seed(useLettering, { comp: { ...bare, text: 'nueva' }, saved: null, serverRev: 0, serverMark: null, dirty: true } as never)
  await saveLettering()
  expect(saves()[0]!.body.basedOn).toBeNull()
})
test('a proposal for a piece is not accepted over another with the number in view: the designer chooses first', async () => {
  await openPiece()
  const offered = () => seed(useLettering, { proposals: [{ id: 'a~L', name: 'rotulo', title: 'T', baseRev: 5, status: 'open', composition: { ...piece!, text: 'propuesta' } }] as never })
  offered()
  piece = { ...piece!, text: 'otra' }
  await acceptLetteringProposal('a~L')
  await settled()
  expect([piece.text, lt().comp?.text, lt().conflict?.text]).toEqual(['otra', 'mina', 'otra'])
  // with the choice up, nothing is accepted
  offered()
  ACCEPT_HOLD.at = 0
  await acceptLetteringProposal('a~L')
  expect([piece.text, lt().comp?.text]).toEqual(['otra', 'mina'])
  resolveLetteringConflict('theirs')
  await settled()
  expect([lt().comp?.text, lt().conflict, lt().past.at(-1)?.comp.text]).toEqual(['otra', null, 'mina'])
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
  seed(S, { snapshots: [] })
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
  before = (path, method) => void (method === 'GET' && path === '/api/projects/a' && seed(S, { serverMark: `otra-${++n}` }))
  await acceptProposal('a~P')
  expect([toasts(), n, there.meta.designer === 'aceptada']).toEqual([[UNREADABLE], 3, false])
})

const offer = (rev = 5) => seed(useLettering, { proposals: [{ id: 'a~L', name: 'rotulo', title: 'T', baseRev: rev, status: 'open', composition: { ...piece!, text: 'propuesta' } }] as never })
const atAccept = (act: () => void) => void (before = (path) => {
  if (path !== '/api/lettering-proposals/a~L/accept') return
  before = () => {}
  act()
})
const acceptPiece = async () => { ACCEPT_HOLD.at = 0; await acceptLetteringProposal('a~L'); await settled() }

for (const [how, rev] of [['its number', 6], ['its mark', 5]] as const) {
  // saved on the one here, it is in view; put in its place under the same number, the two are a choice
  test(`a piece refused by ${how}: the lab's one is in view${rev === 5 ? ' once it is chosen, and until then nothing is said of the screen' : ', one message'}, and the next click accepts`, async () => {
    await openPiece()
    offer()
    atAccept(() => {
      piece = { ...piece!, text: 'otra', rev }
      if (rev === 6) keepPieceThere(piece)
      onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev, author: 'designer', mark: markOf(piece) })
    })
    await acceptPiece()
    if (rev === 5) {
      expect([toasts(), lt().comp?.text, lt().conflict?.text]).toEqual([[], 'mina', 'otra'])
      resolveLetteringConflict('theirs')
      await settled()
    } else expect(toasts()).toEqual([PIECE_CHANGED])
    expect([lt().comp?.text, piece!.text]).toEqual(['otra', 'otra'])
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

test('a piece refused and then accepted leaves nothing said of the refusal', async () => {
  await openPiece()
  offer()
  atAccept(() => {
    piece = { ...piece!, text: 'otra', rev: 6 }
    onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev: 6, author: 'designer', mark: markOf(piece) })
  })
  await acceptPiece()
  expect(toasts()).toEqual([PIECE_CHANGED])
  offer(6)
  await acceptPiece()
  expect(st().toasts.filter((t) => t.tone === 'error').map((t) => t.text)).toEqual([])
})

test('a piece refused when another one is on the table: nothing is said', async () => {
  await openPiece()
  offer()
  atAccept(() => {
    piece = { ...piece!, text: 'otra', rev: 6 }
    const aparte = newComposition('aparte', 'x', {})
    seed(useLettering, { comp: aparte, saved: aparte, serverRev: 0, serverMark: null })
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
  seed(useLettering, { projectId: 'a', comp: null, list: [] })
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
    if (k.startsWith('snap/')) seed(S, { project: newProject('b', 'Beta'), conflict: null })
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
    seed(useLettering, { projectId: 'a', comp: aparte, saved: aparte, serverRev: 3, serverMark: null, dirty: false, past: [], future: [], list: [{ name: 'aparte' }] as never })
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
  seed(useLettering, { projectId: 'a', comp: aparte, saved: aparte, serverRev: 3, serverMark: null, dirty: false, past: [], future: [] })
  before = (path, method) => {
    if (method === 'PUT') return answer({ error: 'no' }, undefined, 400)
    if (path.endsWith('/rotulo')) text('mía')
  }
  expect([await openComposition('rotulo'), lt().comp?.name, lt().comp?.text, lt().dirty]).toEqual([false, 'aparte', 'mía', true])
})

test('a proposal for a piece the list did not have, saved again while it is opened: no choice is asked for', async () => {
  seed(useLettering, { projectId: 'a', comp: null, list: [], conflict: null })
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
  seed(useLettering, { comp: { ...bare, text: 'nueva' }, saved: null, serverRev: 0, serverMark: null, dirty: true } as never)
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

// ---- unsaved work that does not say what it was made on ----

/** This browser as a window of an older page left it: work not saved, on revision 5, and no mark. The lab is away when this window opens. */
const leftUnsaid = async (mark?: string) => {
  const project = withGlyphEdit({ ...newProject('a', 'Alfa'), rev: 5 }, 'n', { lsb: 33 })
  held.clear()
  held.set('open/a/vieja', { at: Date.now(), project, ...(mark && { mark }) })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  seed(S, { booted: false })
  await goOffline()
  expect([lsb(st().project), st().dirty, st().serverRev]).toEqual([33, true, 5])
  asked = []
}
/** Another document in the place of the open one, and the history still says what was saved under its number. */
const replacedUnder = (p: Project) => { there = p }
const back = async () => { await reconnect(); await settled() }
const basedOn = () => saves().map((x) => ('basedOn' in x.body ? x.body.basedOn : 'nothing'))

test('unsaid work, and the lab has what it saved: it is saved, saying nothing, and nobody is asked', async () => {
  await leftUnsaid()
  await back()
  expect([basedOn(), lsb(there), there.rev, st().dirty, st().conflict, st().serverMark]).toEqual([['nothing'], 33, 6, false, null, markOf(there)])
  edit(44)
  const mark = markOf(there)
  await saveNow()
  expect([basedOn().at(-1), lsb(there)]).toEqual([mark, 44])
})

test('unsaid work, and another document under its number: it is asked, once, and nothing is written over', async () => {
  await leftUnsaid()
  replacedUnder(other(5))
  await back()
  expect([basedOn(), there.meta.family, st().conflict?.remote.meta.family, lsb(st().project), st().dirty]).toEqual([['nothing'], 'Otra', 'Otra', 33, true])
  // an event, a reconnection or an edit is no answer
  asked = []
  await catchUp(); await settled(); edit(34); await saveNow()
  expect([saves().length, st().conflict?.remote.meta.family, there.meta.family]).toEqual([0, 'Otra', 'Otra'])
  await resolveConflict('theirs')
  expect([kept().map(lsb), st().project.meta.family]).toEqual([[34], 'Otra'])
})

test('unsaid work, and «Mantener la mía»: from there it is made on what was shown', async () => {
  await leftUnsaid()
  replacedUnder(other(5))
  await back()
  const mark = markOf(there)
  asked = []
  await resolveConflict('mine')
  expect([basedOn(), lsb(there), st().dirty]).toEqual([[mark], 33, false])
})

test('unsaid work stays unsaid until a save goes in: a save that did not arrive gives it no mark, here nor in this browser', async () => {
  await leftUnsaid()
  replacedUnder(other(5))
  before = (_, method) => { if (method === 'PUT') { before = () => {}; return answer({ error: 'no' }, undefined, 422) } }
  await back()
  await backUp()
  expect([(held.get(`open/a/${windowId}`) as { mark?: string }).mark, held.has('mark/a')]).toEqual([undefined, false])
  asked = []
  await catchUp(); await settled(); await saveNow()
  expect([basedOn().every((x) => x === 'nothing'), there.meta.family, st().conflict?.remote.meta.family]).toEqual([true, 'Otra', 'Otra'])
})

test('unsaid work the lab refuses for what it is: going back is to what the lab has', async () => {
  await leftUnsaid()
  before = (_, method) => (method === 'PUT' ? answer({ error: 'no' }, undefined, 422) : undefined)
  await back()
  expect(st().unsaved).not.toBeNull()
  backToSaved()
  expect([lsb(st().project), st().dirty]).toEqual([undefined, false])
})

test('unsaid work, and a lab that sends no marks: by the number, as always', async () => {
  marks = false
  await leftUnsaid()
  await back()
  expect([lsb(there), there.rev, st().dirty, st().conflict]).toEqual([33, 6, false, null])
})

test('work that says its mark, and that document is still there: it is saved, and nobody is asked', async () => {
  const mark = markOf(there)
  await leftUnsaid(mark)
  await back()
  expect([basedOn(), lsb(there), st().dirty, st().conflict]).toEqual([[mark], 33, false, null])
})

test('work that says its mark, and another is there under its number: it is asked', async () => {
  await leftUnsaid(markOf(there))
  swap(other(5))
  await back()
  expect([saves().length, st().conflict?.remote.meta.family]).toEqual([0, 'Otra'])
})

test('a save refused for what it says leaves the mark in the copy of this browser', async () => {
  const mark = markOf(there)
  edit(33)
  before = (_, method) => (method === 'PUT' ? answer({ error: 'no' }, undefined, 422) : undefined)
  await saveNow()
  expect((held.get(`open/a/${windowId}`) as { mark?: string }).mark).toBe(mark)
})

test('refused twice, and what was read is no longer what to ask about: the one there now is read, and that one is offered', async () => {
  edit(33)
  let reads = 0
  before = (path, method) => {
    // the same work written again before each save: nothing to choose, so it is sent once more
    if (method === 'PUT') there = { ...there, updatedAt: `escrito ${asked.length}` }
    if (path === '/api/projects/a' && method === 'GET' && ++reads === 2) {
      const old = there
      // what is here changes place while that answer is on its way
      replacedUnder(other(5, 'Tercera'))
      seed(S, { serverMark: '0'.repeat(32) })
      return answer(old, old)
    }
  }
  await saveNow()
  await settled()
  expect([st().conflict?.remote.meta.family, there.meta.family, lsb(st().project), st().dirty]).toEqual(['Tercera', 'Tercera', 33, true])
})

/** A piece this browser has a copy of, with no mark, on revision `rev`. */
const pieceUnsaid = async (rev = 5) => {
  await openPiece()
  pieces.set(5, piece!)
  held.set(`pieza/a/rotulo/${windowId}`, { at: Date.now(), comp: { ...piece!, text: 'mía', rev } })
  seed(useLettering, { comp: null, dirty: false })
}
const openAndSave = async () => { await openComposition('rotulo'); await saveLettering(); await settled() }

test('a piece, unsaid work, and the lab has what it saved: it is saved, saying nothing', async () => {
  await pieceUnsaid()
  await openAndSave()
  expect([basedOn(), piece!.text, lt().dirty, lt().conflict, lt().serverMark]).toEqual([['nothing'], 'mía', false, null, markOf(piece)])
})

test('a piece, unsaid work, and another under its number: it is asked, and nothing is written over', async () => {
  await pieceUnsaid()
  piece = { ...piece!, text: 'otra' }
  const before = markOf(piece)
  await openComposition('rotulo')
  await backUpPiece()
  expect((held.get(`pieza/a/rotulo/${windowId}`) as { mark?: string }).mark).toBeUndefined()
  await saveLettering(); await settled()
  expect([basedOn(), markOf(piece), lt().conflict?.text, lt().comp?.text, lt().dirty]).toEqual([['nothing'], before, 'otra', 'mía', true])
  asked = []
  resolveLetteringConflict('mine'); await settled()
  expect([basedOn(), piece!.text]).toEqual([[before], 'mía'])
})

for (const [name, rev] of [['lower', 4], ['higher', 6]] as const) {
  test(`a piece, unsaid work, and the lab at a ${name} number: it is asked before anything is sent`, async () => {
    await pieceUnsaid()
    piece = { ...piece!, text: 'otra', rev }
    await openAndSave()
    expect([saves().length, lt().conflict?.text, lt().comp?.text]).toEqual([0, 'otra', 'mía'])
  })
}

test('a piece, unsaid work, and a lab that sends no marks: by the number, as always', async () => {
  marks = false
  await pieceUnsaid()
  await openAndSave()
  expect([piece!.text, piece!.rev, lt().dirty, lt().conflict]).toEqual(['mía', 6, false, null])
})

// ---- an answer is about the place it was asked for ----

/** The first answer to `ask` waits; `arrive` lets it come, as it was when it was asked for. */
const late = (ask: string, of: () => Response) => {
  let arrive!: () => void, asks = 0
  const wait = new Promise<void>((ok) => { arrive = ok }), was = before
  before = async (path, method) => {
    if (`${method} ${path}` !== ask || asks++) return was(path, method)
    const first = of()
    await wait
    return first
  }
  return { arrive: async () => { arrive(); await settled() }, asked: () => asks }
}
const pieceSavedByAgent = (text: string, rev: number) => {
  keepPieceThere({ ...piece!, text, rev })
  onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev, author: 'agente', mark: markOf(piece) })
}
const PIECE = '/api/projects/a/lettering/rotulo'

test('a refused accept reads the piece, and an agent saves meanwhile: what was read does not take the place of what came after', async () => {
  await openPiece()
  offer()
  piece = { ...piece!, text: 'seis', rev: 6 }
  const read = late(`GET ${PIECE}`, () => answer(piece, piece)), seen: string[] = [], stop = useLettering.subscribe((s) => { if (s.comp && s.comp.text !== seen.at(-1)) seen.push(s.comp.text) })
  try {
    const done = acceptPiece()
    while (!read.asked()) await Bun.sleep(1)
    pieceSavedByAgent('siete', 7)
    await settled()
    expect(lt().comp?.text).toBe('siete')
    await read.arrive(); await done
    expect([seen, lt().serverRev, lt().serverMark, toasts().at(-1)]).toEqual([['mina', 'siete'], 7, markOf(piece), PIECE_CHANGED])
  } finally { stop() }
})

test('a copy recovered over the open piece, and an agent saves meanwhile: it is put over what the lab has now', async () => {
  await openPiece()
  pieces.set(5, piece!)
  seed(useLettering, { list: [{ name: 'rotulo', text: 'mina', source: piece!.source, finish: 'mono', rev: 5 }] })
  const read = late(`GET ${PIECE}`, () => answer(piece, piece)), made = markOf(piece)
  const done = recoverLeft({ at: 1, window: 'vieja', project: 'a', comp: { ...piece!, text: 'mía' }, mark: made })
  while (!read.asked()) await Bun.sleep(1)
  pieceSavedByAgent('seis', 6)
  await settled()
  await read.arrive(); await done; await settled()
  expect([lt().conflict?.text, lt().comp?.text, piece!.text]).toEqual(['seis', 'mía', 'seis'])
})

test('a piece saved while another typeface opened: the answer says nothing of what is on the table now', async () => {
  await openPiece()
  text('mía')
  const put = late(`PUT ${PIECE}`, () => { piece = { ...piece!, text: 'mía', rev: 6 }; return answer(piece, piece) }), done = saveLettering()
  while (!put.asked()) await Bun.sleep(1)
  const another = marked({ ...newComposition('rotulo', 'de beta', {}), rev: 2 }, 'b'.repeat(32))
  seed(useLettering, { projectId: 'b', comp: another, saved: another, serverRev: 2, serverMark: 'b'.repeat(32), dirty: false, list: [] })
  await put.arrive(); await done
  expect([lt().comp?.text, lt().saved?.text, lt().serverRev, lt().serverMark, lt().dirty, lt().saving, lt().list]).toEqual(['de beta', 'de beta', 2, 'b'.repeat(32), false, false, []])
})

for (const [how, status] of [['goes in', 200], ['is refused', 500]] as const)
  test(`an edit of the piece now on the table, made while a save of another ${how}: it is sent when that answer comes`, async () => {
    await openPiece()
    text('mía')
    const put = late(`PUT ${PIECE}`, () => (status === 200 ? ((piece = { ...piece!, text: 'mía', rev: 6 }), answer(piece, piece)) : answer({ error: 'no' }, undefined, status))), done = saveLettering()
    while (!put.asked()) await Bun.sleep(1)
    const another = marked({ ...newComposition('otra', 'de beta', {}), rev: 2 }, 'b'.repeat(32))
    seed(useLettering, { projectId: 'b', comp: another, saved: another, serverRev: 2, serverMark: 'b'.repeat(32), dirty: false, list: [] })
    text('editada en beta')
    // its own autosave comes while the other is still on its way, and does nothing
    await saveLettering()
    await put.arrive(); await done; await settled()
    expect(saves().filter((x) => x.path.endsWith('/b/lettering/otra')).map((x) => x.body.composition.text)).toEqual(['editada en beta'])
  })

test('a rejected proposal reads the list again: it is not shown under another typeface', async () => {
  await openPiece()
  const list = late('GET /api/projects/a/lettering/proposals', () => answer([{ id: 'a~L', name: 'rotulo' }])), done = rejectLetteringProposal('a~L')
  while (!list.asked()) await Bun.sleep(1)
  seed(useLettering, { projectId: 'b', proposals: [] })
  await list.arrive(); await done
  expect(lt().proposals).toEqual([])
})

test('two typefaces asked for in a row: the last one opens, whichever answer comes last', async () => {
  const beta = late('GET /api/projects/b', () => answer(newProject('b', 'Beta'), newProject('b', 'Beta'))), first = openProject('b')
  while (!beta.asked()) await Bun.sleep(1)
  expect(await openProject('a')).toBe(true)
  await beta.arrive()
  expect([await first, st().project.id]).toEqual([false, 'a'])
})

test('a typeface read again, and an edit is saved meanwhile: what was read does not take its place', async () => {
  const read = late('GET /api/projects/a', () => answer(there, there)), done = openProject('a')
  while (!read.asked()) await Bun.sleep(1)
  edit(33)
  await saveNow()
  await read.arrive(); await done
  expect([lsb(st().project), st().serverRev, st().serverMark]).toEqual([33, 6, markOf(there)])
})

test('another typeface opened while a proposal was being accepted: the accepted one does not take its place', async () => {
  const yes = late('POST /api/proposals/a~P/accept', () => { agent('aceptada'); return answer({ status: 'accepted', project: there }, there) }), done = acceptProposal('a~P')
  while (!yes.asked()) await Bun.sleep(1)
  await openProject('b')
  await yes.arrive(); await done
  expect([st().project.id, st().saved.id, st().dirty]).toEqual(['b', 'b', false])
})

test('two saves of a piece told in a row, and the first answer comes while the second is on its way: the last one is on the table', async () => {
  await openPiece()
  before = async (path, method) => {
    if (`${method} ${path}` !== `GET ${PIECE}`) return
    const now = piece!, first = answer(now, now)
    await Bun.sleep(now.rev === 6 ? 10 : 20)
    return first
  }
  pieceSavedByAgent('seis', 6)
  pieceSavedByAgent('siete', 7)
  await Bun.sleep(100)
  expect([lt().comp?.text, lt().serverMark, lt().past.length]).toEqual(['siete', markOf(piece), 2])
})

test('nothing else puts a document of the lab, or its number and mark, in the place of the one here', async () => {
  const found = new Set<string>(), conflicts = new Set<string>(), savings = new Set<string>(), root = `${import.meta.dir}/..`
  for (const f of new Bun.Glob('**/*.{ts,tsx}').scanSync(root)) {
    if (/\.(test|fixture)\./.test(f)) continue
    let where = ''
    for (const line of (await Bun.file(`${root}/${f}`).text()).split('\n')) {
      where = /^(?:export )?(?:const|function|async function) (\w+)/.exec(line)?.[1] ?? where
      if (/\bserverMark(: (?!Basis)|,? *\}\))|\.\.\.held\(|\breplace(Project|Piece)\(/.test(line) && /setState|replace|serverMark: /.test(line) || /\.\.\.back\?\.on\b/.test(line)) found.add(`${f.replaceAll('\\', '/')}: ${where}`)
      if (!/setState|\bset\(/.test(line)) continue
      if (/(?<!: )\bconflict(: (?!null\b)|,| \})/.test(line)) conflicts.add(`${f.replaceAll('\\', '/')}: ${where}`)
      // the two stores that save a document: `S` and `L`
      if (/\b[SL]\.setState\(.*\bsaving: /.test(line)) savings.add(`${f.replaceAll('\\', '/')}: ${where}`)
    }
  }
  // one that writes what it waited for takes here() before it asks, and does not write if that is no longer the place.
  // Being listed proves nothing about that: the list only makes a new writer be looked at
  expect([...found].sort()).toEqual([
    'lib/actions.ts: acceptProposal', 'lib/lettering.ts: BARE', 'lib/lettering.ts: acceptLetteringProposal', 'lib/lettering.ts: adoptSaved', 'lib/lettering.ts: createComposition',
    'lib/lettering.ts: openComposition', 'lib/lettering.ts: openLeft', 'lib/lettering.ts: putBack', 'lib/lettering.ts: recoverLeft',
    'lib/lettering.ts: replacePiece', 'lib/lettering.ts: resolveLetteringConflict', 'lib/lettering.ts: saveLettering', 'lib/lettering.ts: turnTo', 'lib/lettering.ts: useLettering',
    'lib/persistence.ts: adopt', 'lib/persistence.ts: compare', 'lib/persistence.ts: goOffline', 'lib/persistence.ts: held',
    'lib/persistence.ts: recoverSnapshot', 'lib/persistence.ts: resolveConflict', 'lib/persistence.ts: saveNow', 'lib/persistence.ts: takeTheirs', 'lib/store.ts: useStore',
  ])
  // a conflict carries a document, and says what may take the place of the one here
  expect([...conflicts].sort()).toEqual([
    'lib/lettering.ts: acceptLetteringProposal', 'lib/lettering.ts: keepOnTable', 'lib/lettering.ts: meetRefused', 'lib/lettering.ts: putBack', 'lib/lettering.ts: saveLettering', 'lib/persistence.ts: compare',
    'lib/persistence.ts: recoverSnapshot', 'lib/persistence.ts: saveNow', 'lib/repair.ts: bring',
  ])
  // one that ends a save also sends what waited behind it
  expect([...savings].sort()).toEqual(['lib/lettering.ts: saveLettering', 'lib/lettering.ts: saveRenamed', 'lib/persistence.ts: saveNow'])
})

// ---- one boot at a time, and it opens only what was asked for ----

const BETA = newProject('b', 'Beta')
/** A window that opens now on `#/p=b`, with nothing of the lab yet. The list begins with «a». */
const starting = (booted = false) => {
  const none = newProject('local', 'Lab Sans')
  Object.assign(globalThis.location, { hash: '#/p=b' })
  seed(S, { booted, server: 'offline', project: none, saved: none, serverRev: 0, serverMark: null, dirty: false })
}
const nothingLocal = (path: string) => (path === '/api/projects/local' ? answer({ error: 'no' }, undefined, 404) : undefined)

test('two boots at once, as in development: the typeface asked for opens, and no other', async () => {
  starting()
  let reads = 0
  before = async (path) => { if (path === '/api/projects/b') await Bun.sleep(++reads === 2 ? 80 : 5); return nothingLocal(path) }
  try {
    void boot()
    const second = boot()
    await Bun.sleep(40)
    // how many times the typeface was asked for to open it; an event reads it again later
    const asks = reads
    // what the events do when they open, which they do once a boot says it is over
    if (st().booted) await catchUp()
    await second
    await Bun.sleep(100)
    expect([st().project.id, asks]).toEqual(['b', 1])
  } finally { Object.assign(globalThis.location, { hash: '' }) }
})

test('another typeface asked for while the lab comes back: the first of the list does not take its place', async () => {
  starting(true)
  Object.assign(globalThis.location, { hash: '' })
  before = async (path) => {
    if (path === '/api/projects/a') await Bun.sleep(20)
    if (path === '/api/projects/b') await Bun.sleep(80)
    return nothingLocal(path)
  }
  const back = reconnect()
  await Bun.sleep(5)
  const asked = openProject('b')
  await back
  await catchUp()
  expect([await asked, st().project.id]).toEqual([true, 'b'])
})

test('a boot whose typeface is gone, with the next one failing to open, comes to an end', async () => {
  edit(33)
  let fails = 1
  before = (path) => {
    if (path === '/api/projects') return answer([{ id: 'b', family: 'Beta' }])
    if (path === '/api/projects/a') return answer({ error: 'no' }, undefined, 404)
    if (path === '/api/projects/b' && fails-- > 0) return answer({ error: 'no' }, undefined, 500)
  }
  expect(await Promise.race([boot().then(() => 'over'), Bun.sleep(1500).then(() => 'hung')])).toBe('over')
  await Bun.sleep(100)
  expect(st().project.id).toBe('b')
})

// ---- «Recuperar» of a typeface says what the work was made on ----

/** Work a window that died left unsaved, made on the lab's document; then `after` happens to the lab, and the typeface opens. */
const leftAndOpened = async (after: () => void, mark = true) => {
  held.clear()
  held.set('open/a/vieja', { at: Date.now(), project: withGlyphEdit(there, 'n', { lsb: 33 }), ...(mark && { mark: markOf(there) }) })
  after()
  const none = newProject('local', 'Lab Sans')
  seed(S, { project: none, saved: none, serverRev: 0, serverMark: null, toasts: [], snapshots: [] })
  await openProject('a')
  await settled()
  asked = []
}
const recoverIt = async () => {
  st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!.run()
  await saveNow()
  await settled()
}

for (const [how, mark, after] of [
  ['with its mark, another under its number', true, () => replacedUnder(other(5))],
  ['with its mark, the lab further on', true, () => { agent('seis'); agent('siete') }],
  ['unsaid, the lab further on', false, () => { agent('seis'); agent('siete') }],
  ['unsaid, another under its number', false, () => replacedUnder(other(5))],
] as const)
  test(`«Recuperar» of work ${how}: the band is in view, and nothing is written over`, async () => {
    await leftAndOpened(after, mark)
    const lab = JSON.stringify(there)
    await recoverIt()
    expect([JSON.stringify(there), lsb(st().project), st().dirty, st().conflict?.remote.meta.family]).toEqual([lab, 33, true, there.meta.family])
    await resolveConflict('mine')
    await settled()
    expect([lsb(there), st().conflict]).toEqual([33, null])
  })

test('«Recuperar» of work made on the document the lab still has: it is saved, and nobody is asked', async () => {
  await leftAndOpened(() => {})
  await recoverIt()
  expect([lsb(there), there.rev, st().conflict, st().dirty]).toEqual([33, 6, null, false])
})

test('work that could not be saved, kept on leaving the typeface, says from disk what it was made on', async () => {
  edit(33)
  before = (path, method) => (method === 'PUT' && path === '/api/projects/a' ? answer({ error: 'no' }, undefined, 400) : undefined)
  expect(await settle()).toBe('kept')
  await openProject('b')
  before = () => {}
  swap(other(5))
  await openProject('a')
  await settled()
  recoverSnapshot(st().snapshots.find((x) => x.kind === 'unsaved')!)
  await saveNow()
  await settled()
  expect([there.meta.family, lsb(there), lsb(st().project), st().conflict?.remote.meta.family]).toEqual(['Otra', undefined, 33, 'Otra'])
})

test('«Recuperar» with the band in view leaves what the band offers', async () => {
  await leftAndOpened(() => {})
  const offered = st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!
  edit(44)
  agent('seis')
  await saveNow()
  expect(st().conflict?.remote.meta.designer).toBe('seis')
  offered.run()
  await saveNow()
  await settled()
  expect([there.meta.designer, lsb(there), lsb(st().project), st().conflict?.remote.meta.designer]).toEqual(['seis', undefined, 33, 'seis'])
})

// ---- with the band in view, nothing is accepted ----

for (const [how, mark] of [['unsaid', false], ['with its mark', true]] as const)
  test(`«Aceptar» with the band in view, over work ${how}: nothing is accepted, and the work stays on screen`, async () => {
    const project = withGlyphEdit(there, 'n', { lsb: 33 })
    held.clear()
    held.set('open/a/vieja', { at: Date.now(), project, ...(mark && { mark: markOf(there) }) })
    Object.assign(globalThis.location, { hash: '#/p=a' })
    seed(S, { booted: false })
    await goOffline()
    Object.assign(globalThis.location, { hash: '' })
    agent('seis')
    agent('siete')
    await reconnect()
    await settled()
    expect(st().conflict).not.toBeNull()
    asked = []
    await acceptProposal('a~P')
    await settled()
    expect([asked.filter((x) => x.path.startsWith('POST')).length, there.meta.designer, lsb(st().project), st().dirty, !!st().conflict]).toEqual([0, 'siete', 33, true, true])
    expect(toasts()).toContain('La propuesta no se aceptó porque hay dos versiones de esta tipografía. Elige primero cuál conservar y acepta otra vez.')
  })

test('«Aceptar» of a piece with the band in view: nothing is accepted, and the work stays on the table', async () => {
  await openPiece()
  offer()
  text('mía')
  piece = { ...piece!, text: 'seis', rev: 6 }
  await saveLettering()
  expect(lt().conflict?.text).toBe('seis')
  asked = []
  await acceptPiece()
  expect([asked.filter((x) => x.path.startsWith('POST')).length, piece!.text, lt().comp?.text, lt().conflict?.text]).toEqual([0, 'seis', 'mía', 'seis'])
  expect(toasts().filter((t) => t.startsWith('La propuesta'))).toEqual(['La propuesta no se aceptó porque hay dos versiones de esta pieza. Elige primero cuál conservar y acepta otra vez.'])
})

// ---- a refused save of a piece that is not on the table any more ----

const cartel = { ...newComposition('cartel', 'de beta', {}), rev: 5 } as Composition
/** The typeface «b» and its piece «cartel», for a lettering that moves there; `extra` comes first. */
const beta = (extra: (path: string, method: string) => void | Response | Promise<void | Response>) => async (path: string, method: string) => {
  const first = await extra(path, method)
  if (first) return first
  if (path === '/api/projects/b/lettering') return answer([{ name: 'cartel', text: 'de beta', rev: 5 }])
  if (path === '/api/projects/b/lettering/cartel') return method === 'GET' ? answer(cartel, cartel) : answer({ ...asked.at(-1)!.body.composition, rev: 6 })
}
const table = () => [lt().projectId, lt().comp?.name, lt().comp?.text, lt().serverRev, lt().serverMark === markOf(cartel), lt().conflict, lt().error, lt().saving, lt().dirty]
const sentToBeta = () => saves().filter((x) => x.path.endsWith('/b/lettering/cartel')).map((x) => x.body.composition.text)
/** A save of «rotulo» is refused, and while the lab's piece is read the other typeface opens. `meanwhile` is done there. */
const refusedAndLeft = async (there: (mine: Composition) => Composition, meanwhile?: () => unknown) => {
  await openPiece()
  seed(useLettering, { list: [] })
  text('mía')
  piece = there(piece!)
  let go!: () => void, reading = false
  const gate = new Promise<void>((r) => (go = r))
  before = beta(async (path, method) => {
    if (path !== PIECE || method !== 'GET') return
    const first = answer(piece, piece)
    reading = true
    await gate
    return first
  })
  const done = saveLettering()
  while (!reading) await Bun.sleep(1)
  await loadLettering('b')
  await meanwhile?.()
  go()
  await done
  await settled()
}

for (const [how, there] of [
  ['with another document there', (c: Composition) => ({ ...c, text: 'OTRA' })],
  ['with the same work under another number', (c: Composition) => ({ ...c, rev: 8 })],
] as const)
  test(`a save refused ${how}, of a piece that was left while it was read: it says nothing to the table`, async () => {
    await refusedAndLeft(there)
    expect(table()).toEqual(['b', 'cartel', 'de beta', 5, true, null, null, false, false])
  })

test('a save refused of a piece that was left: an edit of the one on the table that waited behind it is sent', async () => {
  await refusedAndLeft((c) => ({ ...c, text: 'OTRA' }), async () => { text('editada en beta'); await saveLettering() })
  expect([sentToBeta(), lt().conflict, lt().dirty]).toEqual([['editada en beta'], null, false])
})

test('a piece never saved, its name taken, left while the names are read: an edit of the one on the table is sent', async () => {
  seed(useLettering, { projectId: 'a', list: [], comp: newComposition('rotulo', 'nueva', {}), saved: null, serverRev: 0, serverMark: null, dirty: true, saving: false, conflict: null })
  piece = { ...newComposition('rotulo', 'YA', {}), rev: 3 }
  let go!: () => void, reading = false
  const gate = new Promise<void>((r) => (go = r))
  before = beta(async (path) => {
    if (path !== '/api/projects/a/lettering') return
    reading = true
    await gate
  })
  const done = saveLettering()
  while (!reading) await Bun.sleep(1)
  await loadLettering('b')
  text('editada en beta')
  await saveLettering()
  go()
  await done
  await settled()
  expect([sentToBeta(), lt().dirty]).toEqual([['editada en beta'], false])
})

// ---- a copy of before that could not be kept is not written over ----

for (const [how, fails] of [
  ['the snapshot fails once', 'once'],
  ['no snapshot can be written', 'snapshots'],
  ['nothing can be written', 'all'],
] as const)
  test(`the typeface was replaced and ${how}: the copy of before stays until it is kept`, async () => {
    await openProject('b')
    swap(other(6))
    const put = disk.put, write = disk.write
    let n = 0
    disk.put = async (k, v) => { if (k.startsWith('snap/') && (fails !== 'once' || !n++)) throw new Error('Quota'); return put(k, v) }
    if (fails === 'all') disk.write = async (all) => { if (Object.values(all).some((v) => v !== undefined)) throw new Error('Quota'); return write(all) }
    try {
      expect(await openProject('a')).toBe(true)
      await backUp()
      await backUp()
      const families = () => kept().map((p) => p.meta.family)
      if (fails === 'once') return void expect([st().project.meta.family, local().meta.family, families()]).toEqual(['Otra', 'Otra', ['Alfa']])
      expect([st().project.meta.family, local().meta.family, families()]).toEqual(['Otra', 'Alfa', []])
      // read again while it is open, the window still has it in its list
      await openProject('a')
      await settled()
      expect(st().snapshots.map((x) => x.project.meta.family)).toEqual(['Alfa'])
      if (fails === 'all') return
      // unsaved work goes on being kept, and once the browser can, both are
      edit(33)
      await backUp()
      expect([...held.keys()].some((k) => k.startsWith('open/a/'))).toBe(true)
      Object.assign(disk, { put, write })
      await backUp()
      expect([families(), local().meta.family]).toEqual([['Alfa'], 'Otra'])
    } finally {
      Object.assign(disk, { put, write })
    }
  })

// ---- guards that only a late answer needs ----

test('the same document again, saved while the history of an older answer is asked: the older answer is not put back', async () => {
  const mine = there
  agent('seis')
  const history = late('GET /api/projects/a/history/5', () => answer({ rev: 5, project: mine }, mine)), met = catchUp()
  while (!history.asked()) await Bun.sleep(1)
  // the lab goes back to what is here (a file restored), and an edit, undone, is saved on it: the work is the same object as before
  replacedUnder(mine)
  st().setGlyphEdit('n', (e) => ({ ...e, lsb: 33 }), 'n')
  st().undo()
  await saveNow()
  await history.arrive(); await met; await settled()
  expect([st().project.meta.designer, st().serverRev, st().serverMark]).toEqual([mine.meta.designer, 6, markOf(there)])
})

test('a piece opened again, and an edit is saved while it is read: what was read does not take its place', async () => {
  await openPiece()
  const read = late(`GET ${PIECE}`, () => answer(piece, piece)), done = openComposition('rotulo')
  while (!read.asked()) await Bun.sleep(1)
  text('mía')
  await saveLettering()
  await read.arrive(); await done
  expect([lt().comp?.text, lt().serverRev, lt().serverMark]).toEqual(['mía', 6, markOf(piece)])
})

// ---- the band of «Recuperar» stays until the designer chooses ----

/** An event of the lab about what it has now, as a late one would arrive. */
const lateEvent = async () => {
  const stop = startEvents()
  try {
    source!.emit('project:updated', { id: 'a', rev: there.rev, author: 'agente', mark: markOf(there), from: 'x' })
    await settled()
  } finally { stop() }
}
const bandHolds = async (lab: string) => {
  await saveNow()
  await settled()
  expect([JSON.stringify(there), lsb(st().project), st().dirty, !!st().conflict, saves().filter((x) => lsb(x.body.project) === 33).length]).toEqual([lab, 33, true, true, 0])
}
for (const [how, after] of [['another under its number', () => replacedUnder(other(5))], ['the lab further on', () => { agent('seis'); agent('siete') }]] as const)
  for (const [when, come] of [
    ['the events open again', () => catchUp()],
    ['the lab drops and comes back', async () => { await goOffline('x'); await reconnect() }],
    ['a late event about what is here', lateEvent],
  ] as const)
    test(`after «Recuperar», ${how}: the band stays when ${when}`, async () => {
      await leftAndOpened(after)
      const lab = JSON.stringify(there)
      await recoverIt()
      await come()
      await settled()
      await bandHolds(lab)
    })

test('after «Recuperar», an agent saves and the lab goes back: the band still stands', async () => {
  await leftAndOpened(() => { agent('seis'); agent('siete') })
  const seven = there
  await recoverIt()
  agent('ocho')
  await catchUp()
  await settled()
  expect(st().conflict?.remote.meta.designer).toBe('ocho')
  replacedUnder(seven)
  await catchUp()
  await settled()
  await bandHolds(JSON.stringify(seven))
  expect(st().conflict?.remote.meta.designer).toBe('siete')
})

/** «Recuperar» is clicked while a save of another edit is on its way. */
const recoverWhileSaving = async (answerIt: (path: string, method: string) => Promise<Response | void>) => {
  await leftAndOpened(() => { agent('seis'); agent('siete') })
  const offered = st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!
  let go!: () => void, sent = false
  const gate = new Promise<void>((r) => (go = r))
  before = async (path, method) => {
    if (method === 'PUT' && !sent) { sent = true; await gate }
    return answerIt(path, method)
  }
  edit(44)
  const done = saveNow()
  while (!sent) await Bun.sleep(1)
  offered.run()
  go()
  await done
  await settled()
}

test('«Recuperar» during a save that is refused while the lab cannot be read: the band stays up', async () => {
  let puts = 0
  await recoverWhileSaving(async (path, method) => {
    if (method === 'PUT' && !puts++) return answer({ error: CHANGED, rev: 7 }, undefined, 409)
    if (method === 'GET' && path === '/api/projects/a') return answer({ error: 'no' }, undefined, 500)
  })
  const lab = JSON.stringify(there)
  expect([!!st().conflict, st().saveError]).toEqual([true, 'Conflicto de revisión'])
  before = () => {}
  await catchUp()
  await settled()
  await bandHolds(lab)
})

test('«Recuperar» during a save that goes in: the band offers what was saved, and nothing goes over it', async () => {
  await recoverWhileSaving(async () => {})
  const lab = JSON.stringify(there)
  expect([there.rev, lsb(there), lsb(st().conflict!.remote), st().conflict!.remote.rev]).toEqual([8, 44, 44, 8])
  await catchUp()
  await settled()
  await bandHolds(lab)
  await resolveConflict('mine')
  await settled()
  expect([lsb(there), st().conflict]).toEqual([33, null])
})

for (const unsaved of [false, true])
  test(`what a save left in the lab, written again with another date, asks nothing${unsaved ? ', and what came after is sent' : ''}`, async () => {
    edit(33)
    await saveNow()
    if (unsaved) edit(44)
    replacedUnder({ ...there, updatedAt: 'otra' })
    await catchUp()
    await settled()
    expect([st().conflict, st().dirty, lsb(there)]).toEqual([null, false, unsaved ? 44 : 33])
  })

test('«Recuperar» of work the lab already has shows no band', async () => {
  await leftAndOpened(() => {})
  const offered = st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!
  offered.run()
  await saveNow()
  await settled()
  offered.run()
  expect(st().conflict).toBeNull()
  await saveNow()
  await settled()
  expect([lsb(there), st().conflict, st().dirty]).toEqual([33, null, false])
})

// ---- a mark is of one document, whoever wrote the copy ----

test('offline, the copy an older page wrote over is not taken for the document of the mark that was there: what is made on it says nothing', async () => {
  // the older page writes the copy and no mark
  held.set('local/a', other(5))
  // and the file of the lab was changed under it, so its history has another document under this number: what says nothing is asked
  replacedUnder({ ...there, meta: { ...there.meta, designer: 'a mano' } })
  const none = newProject('local', 'Lab Sans')
  seed(S, { project: none, saved: none, serverRev: 0, serverMark: null, booted: false })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  await goOffline()
  Object.assign(globalThis.location, { hash: '' })
  expect([st().project.meta.family, st().serverMark]).toEqual(['Otra', undefined])
  const lab = JSON.stringify(there)
  edit(33)
  await reconnect()
  await settled()
  expect([saves().map((x) => 'basedOn' in x.body), JSON.stringify(there), lsb(st().project), st().conflict?.remote.meta.designer]).toEqual([[false], lab, 33, 'a mano'])
})

// ---- nothing is accepted over work a save did not take ----

for (const [how, fail, says] of [
  ['refuses it', () => answer({ error: 'no' }, undefined, 400), 'el laboratorio no aceptó el cambio'],
  ['fails', () => answer({ error: 'no' }, undefined, 500), 'el laboratorio falló'],
  ['is not there', () => { throw new TypeError('net') }, 'Sin conexión con el servidor'],
  ['has another document, and cannot be read', () => answer({ error: CHANGED, rev: 5 }, undefined, 409), 'Conflicto de revisión'],
] as const)
  test(`«Aceptar» when the lab ${how}: nothing is accepted, and the edit stays on screen and in this browser`, async () => {
    edit(33)
    before = (path, method) => {
      if (method === 'PUT') return fail()
      if (says === 'Conflicto de revisión' && method === 'GET' && path === '/api/projects/a') return answer({ error: 'no' }, undefined, 500)
    }
    await acceptProposal('a~P')
    await backUp()
    expect([asked.filter((x) => x.path.startsWith('POST')).length, st().saveError, lsb(st().project), st().dirty, [...held.keys()].some((k) => k.startsWith('open/a/'))]).toEqual([0, says, 33, true, true])
    // a lost connection is looked for again on a timer: let it find the lab before the next test
    if (says === 'Sin conexión con el servidor') { before = () => {}; await Bun.sleep(2700) }
  }, 30000)

// ---- a band offers only a document that came from the lab ----

/** A lab that is not there when the window opens: the typeface on screen is this browser's own. */
const startWithNoLab = async () => {
  const none = newProject('local', 'Lab Sans')
  seed(S, { project: none, saved: none, serverRev: 0, serverMark: null, dirty: false, booted: false, toasts: [], snapshots: [], past: [], future: [] })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  await goOffline()
  Object.assign(globalThis.location, { hash: '' })
  await settled()
}
/** «22», made on revision 5, is in the snapshots; an agent saved after it. */
const olderWork = () => {
  const five = there
  agent('seis')
  held.clear()
  held.set('snap/a/s1', { id: 's1', label: 'x', kind: 'unsaved', at: Date.now() - 9e4, project: withGlyphEdit(five, 'n', { lsb: 22 }), basis: { rev: 5, mark: markOf(five) } })
  return five
}
const recoverOlder = () => recoverSnapshot(st().snapshots.find((x) => x.id === 's1')!)
/** ...and «33», made on what the agent saved, is not saved. */
const unsavedAtStart = async () => {
  olderWork()
  held.set('open/a/vieja', { at: Date.now() - 2e4, project: withGlyphEdit(there, 'n', { lsb: 33 }), mark: markOf(there) })
  await startWithNoLab()
  expect([lsb(st().project), st().dirty, st().server]).toEqual([33, true, 'offline'])
}

test('with no lab, «Recuperar» offers nothing as the lab\'s: what is not saved stays, and the real band comes with the lab', async () => {
  await unsavedAtStart()
  const lab = JSON.stringify(there), six = markOf(there)
  recoverOlder()
  await settled()
  expect([st().conflict, lsb(st().project), st().serverRev, st().past.map((e) => lsb(e.project))]).toEqual([null, 22, 5, [33]])
  await reconnect()
  await settled()
  expect([markOf(st().conflict!.remote), JSON.stringify(there), lsb(st().project), st().dirty]).toEqual([six, lab, 22, true])
  st().undo()
  expect(lsb(st().project)).toBe(33)
})

test('the server state goes online before the lab is read: what this browser had is still not offered as the lab\'s', async () => {
  await unsavedAtStart()
  seed(S, { server: 'online' })
  recoverOlder()
  expect([st().conflict, lsb(st().project)]).toEqual([null, 22])
})

test('«Recuperar» while the lab that came back is being read: no band offers the copy of this browser', async () => {
  olderWork()
  held.set('local/a', withGlyphEdit(there, 'n', { lsb: 44 }))
  await startWithNoLab()
  expect([lsb(st().project), st().dirty]).toEqual([44, false])
  const lab = JSON.stringify(there), six = markOf(there)
  let go!: () => void, reading = false
  const gate = new Promise<void>((r) => (go = r))
  before = async (path, method) => { if (method === 'GET' && path === '/api/projects/a' && !reading) { reading = true; await gate } }
  const back = reconnect()
  while (!reading) await Bun.sleep(1)
  expect(st().server).toBe('online')
  recoverOlder()
  expect(st().conflict).toBeNull()
  go()
  await back
  await settled()
  // the typeface being opened takes the screen: work made on another document than the lab's goes to the snapshots, and not to the lab
  expect([JSON.stringify(there), st().dirty, kept().map(lsb).includes(22), st().serverMark]).toEqual([lab, false, true, six])
})

test('with no lab, work equal to the copy of this browser still says what it was made on', async () => {
  const five = olderWork()
  held.set('local/a', withGlyphEdit(five, 'n', { lsb: 22 }))
  await startWithNoLab()
  recoverOlder()
  expect([st().serverRev, st().serverMark, st().conflict]).toEqual([5, markOf(five), null])
})

test('a lab lost in mid-session is still known: the band offers the document it had', async () => {
  olderWork()
  await openProject('a')
  await backUp()
  await settled()
  const six = markOf(there)
  await goOffline('x')
  recoverOlder()
  expect([markOf(st().conflict?.remote), lsb(st().project)]).toEqual([six, 22])
  await reconnect()
})

// ---- nothing is accepted while something is not saved ----

const proposed = () => seed(S, { proposals: [{ id: 'a~P', title: 'T' } as any] })
const accepts = () => asked.filter((x) => x.path.startsWith('POST')).length

test('«Aceptar» before the page has seen the lab again, with work and no failed save: nothing is accepted', async () => {
  proposed()
  await goOffline('x')
  edit(33)
  await acceptProposal('a~P')
  expect([accepts(), st().saveError, lsb(st().project), st().dirty, lsb(there)]).toEqual([0, null, 33, true, undefined])
  await reconnect()
})

test('«Aceptar» with an edit made during the save it waits for: that one is saved too, and then accepted', async () => {
  proposed()
  let puts = 0
  before = async (_, method) => { if (method === 'PUT' && !puts++) edit(44) }
  edit(33)
  await acceptProposal('a~P')
  expect([saves().length, accepts(), lsb(there), lsb(st().project), there.meta.designer]).toEqual([2, 1, 44, 44, 'aceptada'])
})

test('«Aceptar» while the designer goes on editing: three saves, and nothing is accepted over the last one', async () => {
  proposed()
  let n = 33
  before = async (_, method) => { if (method === 'PUT') edit(++n) }
  edit(33)
  await acceptProposal('a~P')
  expect([saves().length, accepts(), lsb(st().project), st().dirty]).toEqual([3, 0, 36, true])
  before = () => {}
})

test('«Aceptar» does not repeat at once a save the lab has just refused', async () => {
  proposed()
  before = (_, method) => (method === 'PUT' ? answer({ error: 'no' }, undefined, 400) : undefined)
  edit(33)
  await acceptProposal('a~P')
  expect([saves().length, accepts()]).toEqual([1, 0])
})

// ---- what a save did not carry is sent ----

test('a save that leaves nothing to send leaves nothing armed', async () => {
  // a save an earlier test armed comes while there is nothing to send
  await Bun.sleep(1000)
  edit(33)
  await saveNow()
  edit(44)
  await Bun.sleep(1100)
  expect([saves().length, lsb(there)]).toEqual([1, 33])
})

/** The timer of the dashboard comes while a save is under way: it joins it, and sends nothing. */
const editUnderWay = async (when: 'answer' | 'backup') => {
  const write = disk.write
  let joined: Promise<void> | undefined, puts = 0, sent = false
  before = async (_, method) => {
    if (method !== 'PUT' || puts++) return
    // asked for by now: a timer never comes within the call that sends
    await Bun.sleep(1)
    edit(44)
    if (when === 'answer') joined = saveNow()
    sent = true
  }
  if (when === 'backup') disk.write = async (all) => {
    if (sent && !joined) { joined = saveNow(); await Bun.sleep(40) }
    return write(all)
  }
  edit(33)
  await saveNow()
  await joined
  disk.write = write
}
const pending = () => [...held].filter(([k]) => k.startsWith('open/a/')).map(([, v]) => lsb((v as { project: Project }).project))
for (const when of ['answer', 'backup'] as const)
  test(`an edit made while a save is out, and the timer comes before the ${when === 'answer' ? 'answer' : 'browser has its copy'}: it reaches the lab with no further edit`, async () => {
    await editUnderWay(when)
    await backUp()
    expect([lsb(there), st().dirty, pending()]).toEqual([33, true, [44]])
    await Bun.sleep(1100)
    await settled()
    expect([lsb(there), st().dirty, pending(), saves().length]).toEqual([44, false, [], 2])
  })

test('after a save that ends refused, nothing is sent again by itself', async () => {
  before = async (_, method) => {
    if (method !== 'PUT') return
    await Bun.sleep(1)
    edit(44)
    void saveNow()
    return answer({ error: 'no' }, undefined, 400)
  }
  edit(33)
  await saveNow()
  await Bun.sleep(2100)
  expect([saves().length, lsb(st().project), st().dirty]).toEqual([1, 44, true])
})

// ---- «Deshacer» in the message of an agent's save ----

const message = () => st().toasts.find((t) => t.text.includes('actualizó'))
/** Whether the message has its button, as the dashboard asks when it draws it. */
const offers = () => !!message()?.action && (message()!.action!.can?.() ?? true)

test('a lab with no history: an agent’s save is another version, with a notice and no «Deshacer», and what was here is a snapshot', async () => {
  agent('uno')
  past.clear()
  await catchUp()
  expect([st().project.meta.designer, message(), st().toasts.filter((t) => t.action?.label === 'Deshacer'), said().includes(REPLACED)]).toEqual(['uno', undefined, [], true])
  expect([kept().map((p) => p.meta.designer), st().snapshots[0]?.label.startsWith('Lo que tenías aquí, ')]).toEqual([[newProject('a', 'Alfa').meta.designer], true])
})

for (const [what, path, code] of [['empty', PIECE + '/history', 200], ['missing', PIECE + '/history', 404], ['without that save', PIECE + '/history/5', 404]] as const) test(`a piece whose history in the lab is ${what}: an agent’s save does not take its place, and the designer chooses`, async () => {
  await openPiece()
  before = (asked) => (asked === path ? answer(code === 200 ? [] : { error: 'no' }, undefined, code) : undefined)
  pieceSavedByAgent('suya', 6)
  await settled()
  expect([lt().comp?.text, lt().conflict?.text, lt().dirty, offers()]).toEqual(['mina', 'suya', true, false])
  // what was here is kept by this browser too, as any work not saved
  await backUpPiece()
  expect([...held.keys()].filter((k) => k.startsWith('pieza/')).length).toBe(1)
  resolveLetteringConflict('mine')
  await settled()
  expect([lt().comp?.text, piece!.text, lt().dirty]).toEqual(['mina', 'mina', false])
})

test('a piece in a lab with its history: the message of an agent’s save keeps its «Deshacer», which brings back what was here', async () => {
  await openPiece()
  pieceSavedByAgent('suya', 6)
  await settled()
  expect([lt().comp?.text, offers()]).toEqual(['suya', true])
  message()!.action!.run()
  await saveLettering()
  expect([lt().comp?.text, piece!.text]).toEqual(['mina', 'mina'])
})

for (const [what, status, asks] of [['a failure of the lab', 500, 2], ['a refusal', 400, 1]] as const) test(`the history of a piece is asked ${asks === 2 ? 'once more' : 'once'} after ${what}, and ${asks === 2 ? 'an ordinary save is taken, with no choice' : 'then it is a choice'}`, async () => {
  await openPiece()
  let times = 0
  before = (asked) => (asked === PIECE + '/history' && ++times === 1 ? answer({ error: 'EIO' }, undefined, status) : undefined)
  pieceSavedByAgent('suya', 6)
  await Bun.sleep(AGAIN.ms + 100)
  expect([times, lt().comp?.text, lt().conflict?.text]).toEqual(asks === 2 ? [2, 'suya', undefined] : [1, 'mina', 'suya'])
})

test('a history that fails twice is not asked a third time: it is a choice', async () => {
  await openPiece()
  let times = 0
  before = (asked) => (asked === PIECE + '/history' ? (times++, answer({ error: 'EIO' }, undefined, 500)) : undefined)
  pieceSavedByAgent('suya', 6)
  await Bun.sleep(AGAIN.ms * 2 + 100)
  expect([times, lt().comp?.text, lt().conflict?.text]).toEqual([2, 'mina', 'suya'])
})

for (const choice of ['mine', 'theirs'] as const) {
  test(`an edit after an agent’s save takes its button, taking the edit back returns it, and under a band it undoes that save only: «${choice}»`, async () => {
    const stop = startEvents()
    const save = async (who: string) => {
      const from = markOf(there)
      agent(who)
      source!.emit('project:updated', { id: 'a', rev: there.rev, author: 'agente', mark: markOf(there), from })
      await settled()
    }
    try {
      const before = st().project.meta.designer
      await save('A')
      expect(offers()).toBe(true)
      st().edit('n', (p) => withGlyphEdit(p, 'n', { lsb: 33 }))
      expect(offers()).toBe(false)
      st().undo()
      expect(offers()).toBe(true)
      // the second save arrives before the undo has been sent
      await save('B')
      const b = there, sent = saves().length
      expect([st().conflict?.remote.meta.designer, st().project.meta.designer, st().dirty, offers()]).toEqual(['B', 'A', true, true])
      message()!.action!.run()
      await saveNow()
      expect([st().project.meta.designer, lsb(st().project), st().conflict?.remote.meta.designer, st().dirty, saves().length, offers()]).toEqual([before, undefined, 'B', true, sent, false])
      await resolveConflict(choice)
      await settled()
      if (choice === 'mine') expect([saves().at(-1)!.body.basedOn, there.meta.designer, st().conflict, st().dirty]).toEqual([markOf(b), before, null, false])
      else expect([saves().length, st().project.meta.designer, there.meta.designer, kept().at(-1)?.meta.designer, st().conflict]).toEqual([sent, 'B', 'B', before, null])
      expect(offers()).toBe(false)
    } finally { stop() }
  })

  test(`a piece, the same under a band: «${choice}»`, async () => {
    await openPiece()
    const save = (who: string) => keepPieceThere({ ...piece!, text: who, rev: piece!.rev! + 1 })
    const from = markOf(piece)
    save('A')
    onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev: piece!.rev, author: 'agente', mark: markOf(piece), from })
    await settled()
    expect([lt().comp?.text, offers()]).toEqual(['A', true])
    text('mía')
    expect(offers()).toBe(false)
    // the edit is saved, so that taking it back is work to save: a piece back at what is saved has nothing to
    await saveLettering()
    lt().undo()
    expect(offers()).toBe(true)
    save('B')
    const b = piece!
    // the save of the undo is refused, and that raises the band
    await saveLettering()
    const sent = saves().length
    expect([lt().conflict?.text, lt().comp?.text, lt().dirty, offers()]).toEqual(['B', 'A', true, true])
    message()!.action!.run()
    await saveLettering()
    expect([lt().comp?.text, lt().conflict?.text, lt().dirty, saves().length, offers()]).toEqual(['mina', 'B', true, sent, false])
    resolveLetteringConflict(choice)
    if (choice === 'mine') await saveLettering()
    await settled()
    if (choice === 'mine') expect([saves().at(-1)!.body.basedOn, piece!.text, lt().conflict]).toEqual([markOf(b), 'mina', null])
    else expect([saves().length, lt().comp?.text, piece!.text, lt().past.at(-1)?.comp.text]).toEqual([sent, 'B', 'B', 'mina'])
    expect(offers()).toBe(false)
  })
}

test('an edit that is still there when a second save raises a band: the first message stays without its button', async () => {
  const stop = startEvents()
  const save = async (who: string) => {
    const from = markOf(there)
    agent(who)
    source!.emit('project:updated', { id: 'a', rev: there.rev, author: 'agente', mark: markOf(there), from })
    await settled()
  }
  try {
    // made and not sent yet
    await save('A')
    st().edit('n', (p) => withGlyphEdit(p, 'n', { lsb: 33 }))
    await save('B')
    expect([st().conflict?.remote.meta.designer, !!message(), offers()]).toEqual(['B', true, false])
    await resolveConflict('theirs')
    // in hand: not a step yet, so the button is there, and pressing it takes nothing back
    st().toasts.splice(0)
    await save('C')
    st().edit('n', (p) => withGlyphEdit(p, 'n', { lsb: 44 }), { transient: true })
    await save('D')
    expect([st().conflict?.remote.meta.designer, offers()]).toEqual(['D', true])
    message()!.action!.run()
    expect([st().project.meta.designer, lsb(st().project), st().gestureStart, offers()]).toEqual(['C', 44, null, false])
  } finally { stop() }
})

test('«Recuperar» pressed with another typeface open does nothing, and its message closes as it did', async () => {
  await leftAndOpened(() => {})
  const offered = st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!
  await openProject('b')
  // `false` is what keeps a message on screen
  expect(offered.run()).not.toBe(false)
  expect(st().project.id).toBe('b')
})

test('a piece’s message, with another typeface opened while the lab is being reached: no «Deshacer», and a press takes nothing back, ends no drag and sends nothing', async () => {
  await openPiece()
  const from = markOf(piece)
  keepPieceThere({ ...piece!, text: 'del agente', rev: 6 })
  onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev: 6, author: 'agente', mark: markOf(piece), from })
  await settled()
  expect(offers()).toBe(true)
  // the connection drops and comes back, and the list of typefaces is not answered yet
  let answer!: () => void, first = true
  const unanswered = new Promise<void>((done) => (answer = done))
  before = async (path) => { if (path === '/api/projects' && first) { first = false; await unanswered } }
  await goOffline()
  const back = reconnect()
  try {
    expect([await switchProject('b'), st().server]).toEqual([true, 'connecting'])
    // what the view of the piece does with another typeface open: the piece of the first is not on screen under the second
    await loadLettering('b')
    expect([lt().projectId, lt().comp, offers()]).toEqual(['b', null, false])
    expect(message()!.action!.run()).toBe(false)
    expect([lt().comp, lt().dirty, lt().past.length, !!message()]).toEqual([null, false, 0, true])
    // one of its own, of the same name and with a step: neither that nor what is being dragged is touched
    const own = { ...piece!, text: 'de b' }
    seed(useLettering, { comp: own, saved: own, serverRev: own.rev, serverMark: markOf(own) })
    lt().edit('Texto', (c) => ({ ...c, text: 'otra de b' }))
    expect(message()!.action!.run()).toBe(false)
    expect([lt().comp?.text, lt().past.length, !!message()]).toEqual(['otra de b', 1, true])
    lt().edit('Texto', (c) => ({ ...c, text: 'arrastrada' }), { transient: true })
    const gesture = lt().gestureStart
    expect([message()!.action!.run(), lt().gestureStart === gesture, lt().comp?.text]).toEqual([false, true, 'arrastrada'])
  } finally {
    reset(useLettering, { comp: null, dirty: false, gestureStart: null })
    location.hash = '#/p=b'
    answer()
    await back
  }
  expect(saves()).toEqual([])
})

// ---- undoing an agent's save of a piece when there was something to redo ----

/** What a piece is here: its text and its finish. */
const worn = (c: Composition | null | undefined) => `${c?.text} ${c?.finish.kind}`
const dress = (kind: 'engrave' | 'mono') => lt().edit('Acabado', (c) => ({ ...c, finish: { ...c.finish, kind } }))
/** Ctrl+Z and Ctrl+Shift+Z, and what each leaves on screen. */
const walk = (keys: ('undo' | 'redo')[]) => keys.map((k) => (lt()[k](), worn(lt().comp)))
const agentSaysOf = async (text: string) => {
  const from = markOf(piece)
  keepPieceThere({ ...piece!, text, rev: piece!.rev! + 1 })
  onLetteringEvent('lettering:updated', { projectId: 'a', name: 'rotulo', rev: piece!.rev, author: 'agente', mark: markOf(piece), from })
  await settled()
}
const press = async () => {
  message()!.action!.run()
  await saveLettering()
  await settled()
}

test('a piece with an edit undone: «Deshacer» of an agent’s save puts back what was on screen, and the undone edit is still reached', async () => {
  await openPiece()
  const was = worn(lt().comp)
  dress('engrave')
  await saveLettering()
  lt().undo()
  await saveLettering()
  await settled()
  expect([worn(lt().comp), worn(piece), lt().dirty]).toEqual([was, was, false])
  await agentSaysOf('agente')
  expect([lt().comp?.text, offers()]).toEqual(['agente', true])
  const sent = saves().length
  await press()
  expect([worn(lt().comp), worn(piece), lt().dirty, worn(lt().saved), offers()]).toEqual([was, was, false, was, false])
  expect(saves().slice(sent).map((x) => worn(x.body.composition))).toEqual([was])
  // the step back from what had been undone, by the name a person reads
  expect(lt().past.map((e) => e.label)).toEqual(['Acabado', 'Volver atrás'])
  // the edit that had been undone, then what there was before it: the same piece both ways, and back
  expect(walk(['undo', 'undo', 'redo', 'redo'])).toEqual(['mina engrave', was, 'mina engrave', was])
  // and the agent's save is still there to do again
  expect(walk(['redo'])).toEqual([`agente ${was.split(' ')[1]}`])
})

test('a piece with two steps undone: the same, and both are still reached', async () => {
  await openPiece()
  const was = worn(lt().comp)
  dress('engrave')
  text('dos')
  lt().undo()
  lt().undo()
  await saveLettering()
  await settled()
  await agentSaysOf('agente')
  await press()
  expect([worn(lt().comp), worn(piece)]).toEqual([was, was])
  expect(walk(['undo', 'undo', 'undo'])).toEqual(['dos engrave', 'mina engrave', was])
})

test('a piece with nothing to redo: the agent’s save is one step, as before', async () => {
  await openPiece()
  text('mía')
  await saveLettering()
  await settled()
  const was = worn(lt().comp)
  await agentSaysOf('agente')
  expect(lt().past.map((e) => e.label)).toEqual(['Texto', 'Cambio remoto (agente)'])
  await press()
  expect([worn(lt().comp), worn(piece), lt().past.length]).toEqual([was, was, 1])
})

test('with a full history and something to redo, the steps stay at 200, the last ones, and «Deshacer» still puts back the screen', async () => {
  await openPiece()
  for (let i = 1; i <= 200; i++) text(`t${i}`)
  lt().undo()
  lt().undo()
  await saveLettering()
  await settled()
  await agentSaysOf('agente')
  expect(lt().past.length).toBe(200)
  await press()
  expect(lt().comp?.text).toBe('t198')
  expect(walk(['undo', 'undo', 'undo', 'undo']).map((w) => w.split(' ')[0])).toEqual(['t200', 't199', 't198', 't197'])
})

test('with all 200 steps undone when someone else saves, the most advanced state is still reached, and the steps stay at 200', async () => {
  await openPiece()
  for (let i = 1; i <= 200; i++) text(`t${i}`)
  for (let i = 0; i < 200; i++) lt().undo()
  await saveLettering()
  await settled()
  expect([lt().comp?.text, lt().past.length, lt().future.length]).toEqual(['mina', 0, 200])
  await agentSaysOf('agente')
  expect(lt().past.length).toBe(200)
  await press()
  expect([lt().comp?.text, worn(piece).split(' ')[0]]).toEqual(['mina', 'mina'])
  expect(walk(['undo', 'undo', 'undo']).map((w) => w.split(' ')[0])).toEqual(['t200', 't199', 't198'])
  // to the end: the two oldest made room, for the step back and for theirs
  while (lt().past.length) lt().undo()
  expect(lt().comp?.text).toBe('t2')
})

afterEach(noRefusal)
