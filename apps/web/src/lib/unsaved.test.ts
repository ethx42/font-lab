/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition, type Composition } from '@lab/lettering'
import { api, ApiError } from './api'
import * as copies from './copies'
import { ACCEPT_HOLD, choosePiece, createComposition, discardLeft, guardPiece, leavePiece, loadLettering, onLetteringEvent, openComposition, recoverLeft, resolveLetteringConflict, SAVE_RETRY, saveLettering, switchProject, useLettering as L } from './lettering'
import { marked, markOf } from './mark'
import { openProject, syncProjects } from './persistence'
import { begin } from './state.fixture'
import { useStore as S } from './store'

const { disk, windowId } = copies
const real = { api: { ...api }, lettering: { ...api.lettering }, disk: { ...disk }, S: S.getState(), L: L.getState(), retry: SAVE_RETRY.ms, had: Object.getOwnPropertyDescriptor(globalThis, 'location') }
const memory = () => copies.heldPieces?.() ?? []
/** What a window has in memory goes with it, and nothing else does. */
const forget = async () => {
  const { drop } = disk
  disk.drop = async () => {}
  await Promise.all(memory().map((c) => copies.dropPiece(c.project, c.comp.name, c.window)))
  disk.drop = drop
}
afterEach(async () => {
  await forget()
  Object.assign(api, real.api)
  Object.assign(api.lettering, real.lettering)
  Object.assign(disk, real.disk)
  SAVE_RETRY.ms = real.retry
  L.setState(real.L, true)
  S.setState(real.S, true)
  if (!real.had) delete (globalThis as { location?: unknown }).location
})

const numbers = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const breathe = async (turns = 40) => { for (let i = 0; i < turns; i++) await Promise.resolve() }
type Copy = { at: number; comp: Composition; mark?: string }

/**
 * Two typefaces, pieces of two names, a lab that comes and goes and a browser that takes copies, refuses them or is slow. Every text typed or created is its own.
 * `live`: what was done last of each work, and is neither saved, taken back nor discarded: it is on the table, in memory or in the browser, and the page never closes
 * with no warning on what is in memory only. `well`: the lab and the browser, quick or slow, do all they are asked and nobody else saves; then nothing is offered of the piece on the table
 * (one never saved whose name another has is another piece),
 * no older state of a work is kept beside the last, and an edit is never asked about. `after`: which texts one was made from: one never goes over another that it was not made from, unless that was chosen.
 */
const run = async (seed: number, well = false) => {
  const random = numbers(seed), to = (n: number) => Math.floor(random() * n), trail: string[] = []
  const lab: Record<string, Map<string, Composition>> = { a: new Map(), b: new Map() }, there = new Set(['a', 'b'])
  const history: { id: string; c: Composition }[] = [], saved = new Set<string>(), live = new Set<string>(), after = new Map<string, Set<string>>(), store = new Map<string, unknown>(), slow: (() => void)[] = []
  let takes: 'all' | 'none' | 'slow' = 'all', lists = true, puts = true, n = 0, when = 0
  const at = () => `${well ? 'well, ' : ''}seed ${seed}: ${trail.join(', ')}`
  const table = () => L.getState().comp?.text
  const from = (text: string, ...others: (string | undefined)[]) => { const all = after.get(text) ?? new Set(); for (const o of others) if (o && o !== text) for (const x of [o, ...(after.get(o) ?? [])]) all.add(x); after.set(text, all) }
  // a lab of before sends no marks
  const marks = well || seed % 2 === 0, given = (c: Composition) => marked(structuredClone(c), markOf(c))
  const land = (id: string, c: Composition) => { const kept = marked({ ...c, rev: (lab[id]!.get(c.name)?.rev ?? 0) + 1, updatedAt: `t${++when}` }, marks ? `m${when}` : null); history.push({ id, c: kept }); lab[id]!.set(c.name, kept); saved.add(c.text); live.delete(c.text); return given(kept) }
  const gone = () => { throw new ApiError(404, null, 'gone') }
  Object.assign(globalThis, { location: { hash: '' } })
  Object.assign(api, {
    getProject: async (id: string) => (there.has(id) ? { ...newProject(id, id), rev: 1 } : gone()), listProjects: async () => [...there].map((id) => ({ id, family: id })), proposals: async () => [], health: async () => ({ readOnly: false }), work: async () => null,
  })
  Object.assign(api.lettering, {
    list: async (id: string) => { if (!lists || !there.has(id)) throw new ApiError(400, null, 'no'); return [...lab[id]!.values()].map((c) => ({ name: c.name, text: c.text, source: c.source, finish: 'mono', rev: c.rev })) },
    get: async (id: string, name: string) => given((there.has(id) && lab[id]!.get(name)) || gone()),
    proposals: async () => [], history: async (id: string, name: string) => history.filter((h) => h.id === id && h.c.name === name).map(({ c }) => ({ rev: c.rev, updatedAt: c.updatedAt })),
    revision: async (id: string, name: string, rev: number) => given(history.find((h) => h.id === id && h.c.name === name && h.c.rev === rev)?.c ?? gone()),
    put: async (id: string, c: Composition, _label: string, _attempt: number, basis: string | null | undefined) => {
      if (!there.has(id)) gone()
      const now = lab[id]!.get(c.name)
      if (now && (basis === undefined ? c.rev !== now.rev : basis !== markOf(now))) throw new ApiError(409, null, 'rev')
      if (!puts) throw new ApiError(400, null, 'no')
      if (now && now.text !== c.text) expect([at(), `${c.text} over ${now.text}`, !!after.get(c.text)?.has(now.text)]).toEqual([at(), `${c.text} over ${now.text}`, true])
      return land(id, c)
    },
  })
  // as IndexedDB does: one after another, a slow one before those that came later, reads too
  const inTurn = (write: () => unknown) => (takes === 'slow' || slow.length ? new Promise<void>((done) => slow.push(() => { write(); done() })) : Promise.resolve(void write()))
  const before = async () => { if (slow.length) await new Promise<void>((done) => slow.push(done)) }
  Object.assign(disk, {
    put: async (k: string, v: unknown) => { const x = structuredClone(v); if (takes === 'none') throw new Error('QuotaExceededError'); await inTurn(() => store.set(k, x)) },
    get: async (k: string) => { await before(); return store.get(k) }, all: async (under: string) => { await before(); return [...store].filter(([k]) => k.startsWith(under)) }, drop: (k: string) => inTurn(() => store.delete(k)), alive: async () => new Set([windowId]),
    move: async (from: string, to: string) => { let was: unknown; const refused = takes === 'none'; await inTurn(() => { was = store.get(from); if (was !== undefined && !refused) store.set(to, was), store.delete(from) }); return [was, !refused] },
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) if (v === undefined) store.delete(k); else if (takes !== 'none') store.set(k, structuredClone(v)) }, read: async (keys: string[]) => keys.map((k) => store.get(k)),
  })
  const pieces = () => [...store].filter(([k]) => k.startsWith('pieza/')) as [string, Copy][]
  const load = () => loadLettering(S.getState().project.id)
  const open = async () => { const { id } = S.getState().project; if (L.getState().projectId !== id) await load() }
  land('a', { ...newComposition('logo', 'a0', { seed: 1 }) })
  land('b', { ...newComposition('logo', 'b0', { seed: 1 }) })
  const first = { ...newProject('a', 'a'), rev: 1 }
  S.setState({ ...begin(first), projects: [{ id: 'a', family: 'a' }, { id: 'b', family: 'b' }], server: 'online', readOnly: false, booted: true, dirty: false, toasts: [], mode: 'lettering' } as never)
  L.setState({ ...real.L, projectId: null, comp: null }, true)
  SAVE_RETRY.ms = 1e9
  await forget()
  await load()

  const steps: Record<string, () => Promise<unknown> | void> = {
    type: () => {
      const { comp, edit } = L.getState(), text = `t${++n}`
      if (!comp) return
      from(text, comp.text)
      edit('Texto', (c) => ({ ...c, text }))
      if (table() !== text) return
      live.delete(comp.text)
      live.add(text)
    },
    undo: () => {
      const was = table(), { comp } = (L.getState().undo(), L.getState())
      if (!was || !comp || comp.text === was) return
      from(comp.text, was)
      live.delete(was)
      if (L.getState().dirty && !saved.has(comp.text)) live.add(comp.text)
    },
    save: () => saveLettering(),
    copy: () => void guardPiece(),
    create: async () => {
      if (!(await leavePiece())) return
      const text = `t${++n}`
      await createComposition(['logo', 'otra'][to(2)]!, text)
      if (table() === text || saved.has(text)) saved.has(text) || live.add(text)
    },
    choose: async () => { const { list } = L.getState(), x = list[to(list.length)]; await choosePiece(x?.name ?? null) },
    switch: async () => { const id = S.getState().project.id === 'a' ? 'b' : 'a'; if (there.has(id) && (await switchProject(id))) await load() },
    // without asking the piece, as an edit made during the read, or a typeface that went
    jump: async () => { const id = S.getState().project.id === 'a' ? 'b' : 'a'; if (there.has(id)) await openProject(id), await load() },
    server: async () => { S.setState({ server: (['online', 'connecting', 'offline'] as const)[to(3)] }); await load() },
    lists: () => void (lists = !lists),
    puts: () => void (puts = !puts),
    browser: () => { takes = (['all', 'none', 'slow'] as const)[to(3)]! },
    landed: () => { for (const done of slow.splice(0)) done() },
    agent: async () => {
      const id = ['a', 'b'][to(2)]!, now = [...lab[id]!.values()][0], text = `g${++n}`
      if (!now || !there.has(id)) return
      const kept = land(id, { ...now, text })
      if (S.getState().server === 'online') onLetteringEvent('lettering:updated', { projectId: id, name: now.name, rev: kept.rev, author: 'agente', mark: markOf(kept), from: markOf(now) })
    },
    recover: async () => {
      const { left, comp } = L.getState(), x = left[0]
      if (!x) return
      ACCEPT_HOLD.at = 0
      const older = pieces().filter(([k, c]) => k.startsWith(`pieza/${x.project}/${x.comp.name}/`) && !k.includes(':') && c.at < x.at)
      await recoverLeft(x)
      if (table() !== x.comp.text) return
      // «Recuperar» of the copy a window had of the piece lets go of the older ones of its name: said and tested in `safety.test.ts`
      if (!x.window.includes(':')) for (const [k, c] of older) if (!store.has(k)) live.delete(c.comp.text)
      from(x.comp.text, comp?.text === x.comp.text ? undefined : L.getState().past.at(-1)?.comp.text)
    },
    discard: async () => { const x = L.getState().left[0]; if (!x) return; ACCEPT_HOLD.at = 0; const { comp, dirty } = L.getState(); await discardLeft(x); if (!(dirty && comp?.text === x.comp.text)) live.delete(x.comp.text) },
    choice: async () => {
      const { conflict, comp } = L.getState()
      if (!conflict || !comp) return
      const keep = (['mine', 'theirs'] as const)[to(2)]!
      from(keep === 'mine' ? comp.text : conflict.text, keep === 'mine' ? conflict.text : comp.text)
      if (keep === 'theirs') live.delete(comp.text)
      resolveLetteringConflict(keep)
    },
    trash: async () => { const { id } = S.getState().project; if (there.size < 2) return; there.delete(id); await syncProjects(); await load() },
    restore: () => { there.add('a').add('b') },
    // the page goes, by a person who was warned if anything is only in this window
    reload: async () => {
      const warned = guardPiece()
      await breathe()
      const kept = new Set(pieces().map(([, c]) => c.comp.text))
      for (const text of live) if (!kept.has(text)) { if (takes !== 'slow') expect([at(), text, warned]).toEqual([at(), text, true]); if (warned) live.delete(text) }
      slow.splice(0)
      await forget()
      for (const [k, v] of pieces()) if (k.includes(windowId)) store.delete(k), store.set(k.replace(windowId, `muerta${++n}`), v)
      // the tables of before go too: a load with a lab lets go of them
      const { server } = S.getState()
      for (const now of ['online', server] as const) {
        S.setState({ server: now })
        L.setState({ ...real.L, projectId: null, comp: null }, true)
        await load()
      }
    },
  }
  if (well && seed % 3 === 0) takes = 'slow'
  const kinds = well ? ['type', 'undo', 'save', 'copy', 'create', 'choose', 'switch', 'jump'] : Object.keys(steps), often = well ? ['type', 'type', 'jump', 'jump', 'create'] : ['type', 'type', 'type', 'jump', 'jump', 'create', 'switch', 'server', 'recover', 'browser']
  const held = () => new Set([table(), ...memory().map((c) => c.comp.text), ...pieces().map(([, c]) => c.comp.text), ...L.getState().past.map((e) => e.comp.text)])
  for (let i = 0; i < 40; i++) {
    const kind = random() < 0.5 ? often[to(often.length)]! : kinds[to(kinds.length)]!
    trail.push(kind)
    // a slow copy is taken steps later, or as soon as somebody waits for it
    let over = false
    const step = open().then(() => steps[kind]!()).finally(() => { over = true })
    for (let i = 0; !over; i++) { await breathe(); if (i > 20) await Bun.sleep(1); if (i > 3) await steps.landed!() }
    await step
    await breathe()
    for (const text of live) if (saved.has(text)) live.delete(text)
    if (well) {
      const { left, comp, conflict, projectId } = L.getState(), names = [...memory().map((c) => `${c.project}/${c.comp.name}`), ...pieces().map(([k]) => k.split('/').slice(1, 3).join('/'))]
      expect([at(), left.filter((x) => x.project === projectId && x.comp.name === comp?.name && !!x.comp.rev && !!comp.rev).map((x) => x.comp.text), conflict?.text, takes === 'slow' || names.length]).toEqual([at(), [], undefined, takes === 'slow' || new Set(names).size])
    }
    const here = held()
    for (const text of live) expect([at(), text, here.has(text)]).toEqual([at(), text, true])
  }
  // and all of it can be had: with everything back, each is on the table when its piece is opened, or is offered in its typeface
  takes = 'all'; lists = puts = true
  there.add('a').add('b')
  for (const done of slow.splice(0)) done()
  await breathe()
  guardPiece()
  await breathe()
  const had = new Set<string | undefined>()
  S.setState({ server: 'online' })
  for (const id of [S.getState().project.id === 'a' ? 'b' : 'a', S.getState().project.id === 'a' ? 'a' : 'b', 'a', 'b']) {
    had.add(table())
    await openProject(id)
    await load()
    for (const { name } of L.getState().list) await openComposition(name), had.add(table()), had.add(L.getState().conflict?.text)
    await breathe()
    for (let x; (x = L.getState().left[0]); ) { had.add(x.comp.text); ACCEPT_HOLD.at = 0; await discardLeft(x) }
    await breathe()
  }
  for (const text of live) if (!saved.has(text)) expect([at(), text, had.has(text)]).toEqual([at(), text, true])
}

test('in any order of edits, switches, saves of others, labs that go and browsers that refuse, no work is lost and none goes over another unasked', async () => {
  // a clock that never says the same twice: the same seed is the same run
  const { warn, log, info, error } = console, { now } = Date
  let clock = now()
  Date.now = () => ++clock
  Object.assign(console, { warn: () => {}, log: () => {}, info: () => {}, error: () => {} })
  try {
    for (let seed = 1; seed <= Number(process.env.SEEDS ?? 300); seed++) await run(seed), await run(seed, true)
  } finally { Date.now = now; Object.assign(console, { warn, log, info, error }) }
}, Number(process.env.SEEDS ?? 0) * 100 || 60_000)
