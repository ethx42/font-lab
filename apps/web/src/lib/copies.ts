import type { Project } from '@lab/engine'
import type { Composition } from '@lab/lettering'
import { type Snapshot, ls } from './store'
import { markOf, marked } from './mark'

/** This browser's own copies of the work: `snap/<project>/<id>` a snapshot, `open/<project>/<window>` what a window has not saved yet, `local/<project>` the last state seen, `mark/<project>` which document of the lab that state is made on, `ref/<project>` the state its changes are compared with, `abierta/<project>/<time>` how it was when a window opened it, `pieza/<project>/<piece>/<window>` a piece a window has not saved yet. */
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
const ask = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
  const t = (await (db ??= open().catch((e) => { db = undefined; throw e }))).transaction('copias', mode)
  // written only when the transaction ends: a full disk may show up as late as that
  // a write is committed at once: the copy made on leaving has no later moment to end its transaction
  return new Promise<T>((ok, no) => { const q = f(t.objectStore('copias')); if (mode === 'readwrite') t.commit?.(); t.oncomplete = () => ok(q.result); t.onabort = t.onerror = () => no(t.error ?? q.error) })
}
const under = (from: string) => IDBKeyRange.bound(from, `${from}\uffff`)

export const disk = {
  put: async (key: string, v: unknown): Promise<void> => void (await ask('readwrite', (s) => s.put(v, key))),
  get: (key: string): Promise<unknown> => ask('readonly', (s) => s.get(key)),
  all: async (from: string): Promise<[string, unknown][]> => {
    const [keys, values] = await Promise.all([ask('readonly', (s) => s.getAllKeys(under(from))), ask('readonly', (s) => s.getAll(under(from)))])
    return keys.map((k, i) => [String(k), values[i]])
  },
  drop: async (key: string): Promise<void> => void (await ask('readwrite', (s) => s.delete(key))),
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

export const keepLocal = async (project: Project, mark?: string | null) => {
  const ok = await did(disk.put(`local/${project.id}`, project))
  // apart, and true only of that number: what is inside a typeface gets saved with it
  if (ok && mark) await did(disk.put(`mark/${project.id}`, { rev: project.rev, mark }))
  if (ok) ls.drop(`fontlab:project:${project.id}`)
  return ok
}
export const localOf = async (id: string) => {
  const [kept, made] = await Promise.all([`local/${id}`, `mark/${id}`].map((k) => disk.get(k).catch(() => null))) as [Project | null | undefined, { rev: number; mark: string } | null | undefined]
  const p = kept ?? ls.get<Project | null>(`fontlab:project:${id}`, null)
  return p && marked(p, made?.rev === p.rev ? made?.mark : null)
}
export const dropLocal = (id: string) => (ls.drop(`fontlab:project:${id}`), quiet(disk.drop(`local/${id}`)), quiet(disk.drop(`mark/${id}`)))
/** The states a typeface was compared with: they go only once it is really deleted. */
export const dropReferences = (id: string) => quiet(Promise.all([disk.drop(`ref/${id}`), disk.all(`abierta/${id}/`).then((all) => Promise.all(all.map(([k]) => disk.drop(k))))]))

export const keepPending = (project: Project, mark: string | null | undefined = markOf(project)) => did(disk.put(`open/${project.id}/${windowId}`, { at: Date.now(), project, ...(mark && { mark }) } satisfies Pending))
/** What any window, open or gone, has not saved yet. */
export const pendingOf = (id: string) => disk.all(`open/${id}/`).then((all) => all.map(([, v]) => (v as Pending).project), () => [])
export const dropPending = (id: string, of = windowId) => disk.drop(`open/${id}/${of}`).catch(() => {})
/** Unsaved work under `from`, newest first, without what other windows still have open. */
const unsavedUnder = async <T extends { at: number }>(from: string): Promise<(T & { window: string })[]> => {
  const [all, alive] = await Promise.all([disk.all(from).catch(() => []), disk.alive().catch(() => null)])
  return all.map(([k, v]) => ({ ...(v as T), window: k.split('/').at(-1)! }))
    .filter((c) => c.window === windowId || (alive ? !alive.has(c.window) : Date.now() - c.at > 10_000)).sort((a, b) => b.at - a.at)
}
/** What windows that are gone left unsaved, newest first. */
export const orphans = async (id: string) => (await unsavedUnder<Pending>(`open/${id}/`)).filter((c) => c.window !== windowId)

export type PendingPiece = { at: number; comp: Composition; mark?: string | null }
export type LeftPiece = PendingPiece & { project: string; window: string }
export const keepPiece = (project: string, comp: Composition, mark?: string | null) => did(disk.put(`pieza/${project}/${comp.name}/${windowId}`, { at: Date.now(), comp, ...(mark && { mark }) } satisfies PendingPiece))
export const dropPiece = (project: string, name: string, of = windowId) => disk.drop(`pieza/${project}/${name}/${of}`).catch(() => {})
/** What this window left unsaved of a piece. */
export const ownPiece = async (project: string, name: string) => ((await disk.get(`pieza/${project}/${name}/${windowId}`).catch(() => null)) ?? null) as PendingPiece | null
/** Pieces of a project left unsaved, newest first, or the copies of one of them. This window's own too: read-only, a piece is left with its copy. */
export const leftPieces = async (project: string, name?: string): Promise<LeftPiece[]> => (await unsavedUnder<PendingPiece>(`pieza/${project}/${name ? `${name}/` : ''}`)).map((c) => ({ ...c, project }))
/** Whether this browser keeps anything at all, asked with nothing at stake. */
export const canKeep = async () => { const ok = await did(disk.put(windowId, 1)); quiet(disk.drop(windowId)); return ok }

export const download = (p: Project) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })), download: `${p.meta.family} ${new Date().toLocaleString('sv').slice(0, 16).replace(':', '.')}.json` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
