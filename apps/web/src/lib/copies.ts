import type { Project } from '@lab/engine'
import type { Composition } from '@lab/lettering'
import { type Snapshot, ls } from './store'
import { type Basis, marked } from './mark'
import { digest } from './digest'

/** This browser's own copies of the work: `snap/<project>/<id>` a snapshot, `open/<project>/<window>` what a window has not saved yet, `local/<project>` the last state seen, `mark/<project>` which document of the lab that state is made on, with the digest of the copy it was kept with, `ref/<project>` the state its changes are compared with, `abierta/<project>/<time>` how it was when a window opened it, `pieza/<project>/<piece>/<window>` a piece a window has not saved yet. */
/** `mark`: of the lab's document that the work is made on. */
export type Pending = { at: number; project: Project; mark?: string | null }
export const windowId = Math.random().toString(36).slice(2, 10)
const LOCK = 'fontlab:ventana:', SNAPSHOTS = 20

let db: Promise<IDBDatabase> | undefined
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const q = indexedDB.open('fontlab-copias', 1)
  q.onupgradeneeded = () => q.result.createObjectStore('copias')
  q.onsuccess = () => { q.result.onclose = () => { db = undefined }; ok(q.result) }
  q.onerror = () => no(q.error)
})
const opened = () => (db ??= open().catch((e) => { db = undefined; throw e }))
/** All that `f` asks for, in one transaction: other windows see all of it or nothing, and nothing of theirs comes in between. */
const ask = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest[]) => {
  const t = (await opened()).transaction('copias', mode)
  // written only when the transaction ends: a full disk may show up as late as that
  // a write is committed at once: the copy made on leaving has no later moment to end its transaction
  return new Promise<T[]>((ok, no) => { const qs = f(t.objectStore('copias')); if (mode === 'readwrite') t.commit?.(); t.oncomplete = () => ok(qs.map((q) => q.result)); t.onabort = t.onerror = () => no(t.error ?? qs.find((q) => q.error)?.error) })
}
const under = (from: string) => IDBKeyRange.bound(from, `${from}\uffff`)

export const disk = {
  /** Records that say something of each other go together: each key with its value, or undefined to drop it. */
  write: async (all: Record<string, unknown>): Promise<void> => void (await ask('readwrite', (s) => Object.entries(all).map(([k, v]) => (v === undefined ? s.delete(k) : s.put(v, k))))),
  /** And are read together. */
  read: (keys: string[]): Promise<unknown[]> => ask<unknown>('readonly', (s) => keys.map((k) => s.get(k))),
  put: (key: string, v: unknown): Promise<void> => disk.write({ [key]: v }),
  get: async (key: string): Promise<unknown> => (await disk.read([key]))[0],
  all: async (from: string): Promise<[string, unknown][]> => {
    const [keys, values] = await ask<unknown[]>('readonly', (s) => [s.getAllKeys(under(from)), s.getAll(under(from))])
    return keys!.map((k, i) => [String(k), values![i]])
  },
  drop: (key: string): Promise<void> => disk.write({ [key]: undefined }),
  /** One record under another key, with nothing in between: what is asked for later finds it moved. What it was, and whether it did move: when the browser refuses, it stays. */
  move: async (from: string, to: string): Promise<[unknown, boolean]> => {
    const t = (await opened()).transaction('copias', 'readwrite'), s = t.objectStore('copias'), q = s.get(from)
    return new Promise((ok, no) => {
      q.onsuccess = () => { if (q.result !== undefined) s.put(q.result, to), s.delete(from) }
      t.oncomplete = () => ok([q.result, true])
      t.onabort = () => (q.readyState === 'done' && !q.error ? ok([q.result, false]) : no(t.error))
    })
  },
  /** The windows open now; null when the browser cannot tell. */
  alive: async (): Promise<Set<string> | null> => {
    const held = await globalThis.navigator?.locks?.query().catch(() => null)
    return held ? new Set([windowId, ...(held.held ?? []).flatMap((l) => (l.name?.startsWith(LOCK) ? [l.name.slice(LOCK.length)] : []))]) : null
  },
}
/** Lets the other windows know that this one lives. */
export const signIn = () => void globalThis.navigator?.locks?.request(LOCK + windowId, () => new Promise(() => {}))

const did = (work: Promise<unknown>) => work.then(() => true, (e) => (console.warn('[font-lab] no copy kept:', e), false))
export const quiet = (work: Promise<unknown>) => void work.catch(() => {})

export const keepSnapshot = async (project: string, snap: Snapshot): Promise<boolean> => {
  const ok = await did(disk.put(`snap/${project}/${snap.id}`, snap))
  if (ok) quiet(disk.all(`snap/${project}/`).then((all) => Promise.all(all.sort((a, b) => (b[1] as Snapshot).at - (a[1] as Snapshot).at).slice(SNAPSHOTS).map(([k]) => disk.drop(k)))))
  return ok
}
/** Newest first. The ones an older version left in localStorage move over, and leave it only once they are safe. */
export const snapshotsOf = async (project: string): Promise<Snapshot[]> => {
  const key = `fontlab:snapshots:${project}`, old = ls.get<Snapshot[]>(key, [])
  if (old.length && (await Promise.all(old.map((s) => did(disk.put(`snap/${project}/${s.id}`, s))))).every(Boolean)) ls.drop(key)
  const all = await disk.all(`snap/${project}/`).then((xs) => xs.map(([, s]) => s as Snapshot), () => [])
  return [...new Map([...old, ...all].map((s) => [s.id, s])).values()].sort((a, b) => b.at - a.at).slice(0, SNAPSHOTS)
}

/** Which copy a mark was kept with: an older page writes the copy alone, and another document may have the number. */
const copyKey = (p: Project) => digest(JSON.stringify(p))
export const keepLocal = async (project: Project, mark: Basis) => {
  // the mark is apart, because what is inside a typeface gets saved with it, and goes with the document it is of: another window may be keeping a different one
  const ok = await did(disk.write({ [`local/${project.id}`]: project, [`mark/${project.id}`]: mark ? { of: copyKey(project), mark } : undefined }))
  if (ok) ls.drop(`fontlab:project:${project.id}`)
  return ok
}
export const localOf = async (id: string) => {
  const [kept, made] = await disk.read([`local/${id}`, `mark/${id}`]).catch(() => []) as [Project | null | undefined, { of: string; mark: string } | null | undefined] | []
  const p = kept ?? ls.get<Project | null>(`fontlab:project:${id}`, null)
  return p && marked(p, made && made.of === copyKey(p) ? made.mark : null)
}
export const dropLocal = (id: string) => (ls.drop(`fontlab:project:${id}`), quiet(disk.write({ [`local/${id}`]: undefined, [`mark/${id}`]: undefined })))
/** The states a typeface was compared with: they go only once it is really deleted. */
export const dropReferences = (id: string) => quiet(Promise.all([disk.drop(`ref/${id}`), disk.all(`abierta/${id}/`).then((all) => Promise.all(all.map(([k]) => disk.drop(k))))]))

export const keepPending = (project: Project, mark: Basis) => did(disk.put(`open/${project.id}/${windowId}`, { at: Date.now(), project, ...(mark && { mark }) } satisfies Pending))
/** What any window, open or gone, has not saved yet. */
export const pendingOf = (id: string) => disk.all(`open/${id}/`).then((all) => all.map(([, v]) => (v as Pending).project), () => [])
export const dropPending = (id: string, of = windowId) => disk.drop(`open/${id}/${of}`).catch(() => {})
const whoseWindow = (c: { window: string }) => c.window.split(':')[0]!
/** Unsaved work under `from`, newest first, without what other windows still have open. */
const unsavedUnder = async <T extends { at: number }>(from: string): Promise<(T & { window: string })[]> => {
  const [all, alive] = await Promise.all([disk.all(from).catch(() => []), disk.alive().catch(() => null)])
  return all.map(([k, v]) => ({ ...(v as T), window: k.split('/').at(-1)! }))
    .filter((c) => whoseWindow(c) === windowId || (alive ? !alive.has(whoseWindow(c)) : Date.now() - c.at > 10_000)).sort((a, b) => b.at - a.at)
}
/** What windows that are gone left unsaved, newest first. */
export const orphans = async (id: string) => (await unsavedUnder<Pending>(`open/${id}/`)).filter((c) => c.window !== windowId)

export type PendingPiece = { at: number; comp: Composition; mark?: string | null }
export type LeftPiece = PendingPiece & { project: string; window: string }
const pieceKey = (project: string, name: string, window = windowId) => `pieza/${project}/${name}/${window}`
/** Copies of this window that a later state of the same work took the place of, up to when: they are not there any more, though the browser may take a while to drop them. */
const outdone = new Map<string, number>()
/** When each copy was last asked to be written: one that is on its way is not dropped for the one before it. */
const written = new Map<string, number>()
export const outdo = (c: { project: string; comp: Composition; at: number }, window = windowId) => {
  const key = pieceKey(c.project, c.comp.name, window)
  outdone.set(key, Math.max(c.at, (outdone.get(key) ?? 0) + 1, written.get(key) ?? 0))
}
const stands = (key: string, at: number) => at > (outdone.get(key) ?? -Infinity)
export const isOutdone = (c: LeftPiece) => !stands(pieceKey(c.project, c.comp.name, c.window), c.at)
/** They are dropped. `slot`: the one under the window's name too, which is only for who knows that no piece on the table is using it. */
export const dropOutdone = (project: string, name: string, slot: boolean) => {
  for (const [key, at] of outdone) if (key.startsWith(pieceKey(project, name, '')) && (slot || key.includes(':')) && at >= (written.get(key) ?? 0))
    quiet(disk.drop(key).then(() => { if (outdone.get(key) === at && !held.some((c) => key.endsWith(`/${c.window}`))) outdone.delete(key) }))
}
export const keepPiece = (project: string, comp: Composition, mark: Basis) => {
  const key = pieceKey(project, comp.name), at = Math.max(Date.now(), (outdone.get(key) ?? 0) + 1)
  written.set(key, at)
  return did(disk.put(key, { at, comp, ...(mark && { mark }) } satisfies PendingPiece))
}
export const dropPiece = (project: string, name: string, of = windowId) => {
  hold(held.filter((c) => c.project !== project || c.comp.name !== name || c.window !== of))
  return disk.drop(pieceKey(project, name, of)).catch(() => {})
}

/** Copies whose place is this window's memory, until the browser takes them: work that left the table with none. Each is its own (`<window>:<n>`): another piece of its name never takes its place. */
let held: LeftPiece[] = [], asides = 0
export const heldPieces = () => held
const hearing = new Set<() => void>()
const hold = (next: LeftPiece[]) => { held = next; hearing.forEach((f) => f()) }
export const onHeld = (f: () => void) => { hearing.add(f); return () => void hearing.delete(f) }
/** One that is its own, here or taken by the browser since. */
export const isAside = (c: LeftPiece) => c.window.includes(':')
export const holdPiece = (project: string, { at, comp, mark }: PendingPiece): LeftPiece => {
  const c = { at, comp, ...(mark && { mark }), project, window: `${windowId}:${++asides}` }
  hold([...held, c])
  return c
}
const taking = new Map<LeftPiece, Promise<unknown>>()
/** The browser is asked to take it, once at a time. */
export const takeHeld = (c: LeftPiece) => taking.get(c) ?? (taking.set(c, take(c).finally(() => taking.delete(c))), taking.get(c)!)
const take = async (c: LeftPiece) => {
  const { project, window, ...copy } = c, name = c.comp.name
  if (!(await did(disk.put(pieceKey(project, name, window), copy)))) return
  // let go meanwhile: its copy goes too
  if (!held.includes(c)) return dropPiece(project, name, window)
  hold(held.filter((x) => x !== c))
}
/** The work this window's copy of a piece holds goes to a place of its own, before anything asked for later: whoever takes its name waits for nothing. True once there is any. */
export const moveOwn = async (project: string, name: string) => {
  const window = `${windowId}:${++asides}`, from = pieceKey(project, name)
  // as things are now: what is outdone later is the work that takes the name
  const before = outdone.get(from) ?? -Infinity
  const [was, moved] = (await disk.move(from, pieceKey(project, name, window)).catch(() => [undefined, false])) as [PendingPiece | undefined, boolean]
  if (!was) return false
  if (was.at <= before) return void dropPiece(project, name, window), false
  if (!moved) hold([...held, { ...was, project, window }])
  return true
}
/** Work set aside turns out to be made on what a save of before it left. */
const rebased = new Map<string, { rev: number; mark: string | null }>()
export const rebase = ({ project, comp, window }: LeftPiece, rev: number, mark: string | null) => void rebased.set(pieceKey(project, comp.name, window), { rev, mark })
const onItsBase = (c: LeftPiece): LeftPiece => {
  const now = rebased.get(pieceKey(c.project, c.comp.name, c.window))
  return now ? { ...c, comp: { ...c.comp, rev: now.rev }, mark: now.mark } : c
}
/** What this window left unsaved of a piece: under its own name, and set aside, newest first. */
export const ownPiece = async (project: string, name: string) => {
  const own = ((await disk.get(pieceKey(project, name)).catch(() => null)) ?? null) as PendingPiece | null
  return own && stands(pieceKey(project, name), own.at) ? own : null
}
export const ownAsides = async (project: string, name: string) => (await leftPieces(project, name)).filter((c) => isAside(c) && whoseWindow(c) === windowId)
/** Pieces of a project left unsaved, newest first, or the copies of one of them. This window's own too: read-only, a piece is left with its copy. */
export const leftPieces = async (project: string, name?: string): Promise<LeftPiece[]> => {
  const kept = (await unsavedUnder<PendingPiece>(`pieza/${project}/${name ? `${name}/` : ''}`)).map((c) => ({ ...c, project }))
  const mine = held.filter((c) => c.project === project && (!name || c.comp.name === name))
  return [...mine, ...kept.filter((c) => !mine.some((m) => m.window === c.window))]
    // one that cannot be read has no name: whoever reads it says so
    .flatMap((c) => (!c.comp?.name ? [c] : stands(pieceKey(project, c.comp.name, c.window), c.at) ? [onItsBase(c)] : [])).sort((a, b) => b.at - a.at)
}
/** Whether this browser keeps anything at all, asked with nothing at stake. */
export const canKeep = async () => { const ok = await did(disk.put(windowId, 1)); quiet(disk.drop(windowId)); return ok }

export const download = (p: Project) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })), download: `${p.meta.family} ${new Date().toLocaleString('sv').slice(0, 16).replace(':', '.')}.json` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
