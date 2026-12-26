import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { ACCEPT_OUTDATED, CompositionError, parseComposition, speciesOf, type Composition } from '@lab/lettering'
import { HttpError, badRequest, notFound, refusing } from '../errors'
import { readJson, writeJson } from '../disk'
import { damagedPiece, documentAt, glance, lastGood, recover } from '../repair'
import { appliedIn, readHistory, readSave, saveWithHistory } from '../history'
import type { HistoryEntry, SaveMeta, Store } from '../store'
import { validId } from '../store'
import { encargosOf } from './encargos'

/** Names that collide with sub-routes of /lettering. */
const RESERVED = new Set(['render', 'proposals'])
export const validName = (n: string) => validId(n) && !RESERVED.has(n)

export type LetteringProposal = {
  id: string
  projectId: string
  name: string
  author: string
  title: string
  rationale: string
  composition: Composition
  /** rev of the composition it was made from (0 = new) */
  baseRev: number
  status: 'open' | 'accepted' | 'rejected'
  createdAt: string
  resolvedAt?: string
  appliedRev?: number
}

export const checkComposition = (raw: unknown) => {
  try {
    return parseComposition(raw)
  } catch (e) {
    if (e instanceof CompositionError) throw badRequest(`invalid composition: ${e.message}`)
    throw e
  }
}
/** What is stored, when it is a composition. */
const readable = (raw: unknown): Composition | null => {
  try {
    return parseComposition(raw)
  } catch (e) {
    if (e instanceof CompositionError) return null
    throw e
  }
}

/**
 * Compositions live beside the font they may use: projects/<id>/lettering/<name>.json, with the same
 * history layout as projects (history/<name>/<rev>.json + index.jsonl) and their own proposals file.
 */
export const createLetteringStore = (store: Store, bus?: { emit: (event: string, data: unknown) => void }) => {
  const encargos = encargosOf(store)
  const locks = new Map<string, Promise<unknown>>()
  const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const run = (locks.get(key) ?? Promise.resolve()).then(fn)
    locks.set(key, run.catch(() => {}))
    return run
  }
  const dir = (id: string) => join(store.dir(id), 'lettering')
  const file = (id: string, name: string) => join(dir(id), `${name}.json`)
  const histDir = (id: string, name: string) => join(dir(id), 'history', name)

  const check = async (id: string, name?: string) => {
    await store.exists(id)
    if (name !== undefined && !validName(name)) throw badRequest(`invalid composition name "${name}"`)
  }

  const past = (id: string, name: string) => ({ path: file(id, name), folder: histDir(id, name), proposals: proposalsFile(id), read: (save: { composition?: unknown }) => readable(save.composition) })
  /** Being created: its history is there before its file is. */
  const coming = new Set<string>()
  const stored = async (id: string, name: string) => (coming.has(`${id}/${name}`) ? null : documentAt(past(id, name), readable))

  const find = async (id: string, name: string): Promise<Composition | null> => {
    await check(id, name)
    const c = await stored(id, name)
    if (c === 'damaged') throw damagedPiece(name, await lastGood(past(id, name)))
    return c
  }

  const get = async (id: string, name: string) => (await find(id, name)) ?? Promise.reject(notFound(`composition "${name}"`))

  const list = async (id: string) => {
    await check(id)
    // one whose file is lost is known by its history
    const [files, pasts] = await Promise.all([dir(id), join(dir(id), 'history')].map((d) => readdir(d).catch(() => [] as string[])))
    const names = [...new Set([...files.filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)), ...pasts])].filter(validName)
    const rows = await Promise.all(names.map(async (name) => {
      const seen = await glance(() => stored(id, name), past(id, name))
      if (!seen) return []
      const c = seen.content
      return [{
        name, text: c?.text ?? '', source: c?.source ?? { kind: 'organic' as const }, finish: c?.finish.kind ?? 'mono', rev: c?.rev ?? 0, updatedAt: c?.updatedAt, ...seen.flags,
      }]
    }))
    return rows.flat()
  }

  const write = async (id: string, c: Composition, meta: SaveMeta) => {
    const entry: HistoryEntry = { rev: c.rev!, author: meta.author, message: meta.message, at: c.updatedAt!, ...(meta.proposal && { proposal: meta.proposal }) }
    const key = `${id}/${c.name}`, first = c.rev === 1
    if (first) coming.add(key)
    try {
      await saveWithHistory(histDir(id, c.name), entry, { composition: c }, { path: file(id, c.name), data: c })
    } catch (e) {
      // one that was never made leaves no past, or trying again would find a damaged piece
      if (first && !(await readdir(dir(id)).catch(() => [`${c.name}.json`])).includes(`${c.name}.json`)) await rm(join(histDir(id, c.name), '1.json'), { force: true }).catch(() => {})
      throw e
    } finally {
      coming.delete(key)
    }
    // the piece is saved either way: a note that fails is only a missing line in the list
    await encargos.note(id, c).catch((e) => console.warn(`encargos: ${e instanceof Error ? e.message : e}`))
    bus?.emit('lettering:updated', { projectId: id, name: c.name, rev: c.rev, author: meta.author, message: meta.message })
    return c
  }

  const next = (c: Composition, rev: number): Composition => ({ ...c, rev, updatedAt: new Date().toISOString() })

  /** Optimistic save: `rev` must match the stored one (absent or 0 creates). 409 carries the current rev. */
  const save = (id: string, raw: unknown, meta: SaveMeta) => {
    const c = checkComposition(raw)
    return store.using(id, () => withLock(`${id}/${c.name}`, async () => {
      const cur = await find(id, c.name)
      const have = cur?.rev ?? 0
      if ((c.rev ?? 0) !== have) throw new HttpError(409, `rev conflict: you sent rev ${c.rev ?? 0}, current is ${have}`, { rev: have })
      return write(id, next(c, have + 1), meta)
    }))
  }

  /** Last-writer-wins update of the latest composition (accept / auto mode). */
  const update = (id: string, name: string, fn: (cur: Composition | null) => Composition, meta: SaveMeta | ((c: Composition) => SaveMeta)) =>
    store.using(id, () => withLock(`${id}/${name}`, async () => {
      const cur = await find(id, name)
      const c = checkComposition({ ...fn(cur), name })
      return write(id, next(c, (cur?.rev ?? 0) + 1), typeof meta === 'function' ? meta(c) : meta)
    }))

  /** As a damaged project is: from its latest readable revision, or the one chosen. For the designer: no tool reaches it. */
  const repair = (id: string, name: string, rev?: number) => store.using(id, () => withLock(`${id}/${name}`, async () => {
    await check(id, name)
    const state = await stored(id, name)
    if (!state) throw notFound(`composition "${name}"`)
    if (state !== 'damaged') throw new HttpError(409, `La pieza «${name}» se puede abrir: no hace falta recuperarla.`)
    const last = await lastGood(past(id, name))
    if (!last) throw damagedPiece(name, null)
    const { doc: composition, entry, from, kept } = await recover(past(id, name), last, rev, (c, rev, updatedAt) => ({ ...c, name, rev, updatedAt }), (composition) => ({ composition }))
    bus?.emit('lettering:updated', { projectId: id, name, rev: composition.rev, author: entry.author, message: entry.message })
    return { composition, from, kept }
  }))

  /** The same, by a save that says which proposal it applies. */
  const updateFor = (proposal: string) => (id: string, name: string, fn: (cur: Composition | null) => Composition, meta: SaveMeta) => update(id, name, fn, { ...meta, proposal })

  const history = async (id: string, name: string): Promise<HistoryEntry[]> => {
    const { rev = 0 } = await get(id, name)
    return readHistory(histDir(id, name), rev, (fn) => store.using(id, () => withLock(`${id}/${name}`, fn)), store.readOnly)
  }

  const snapshot = async (id: string, name: string, rev: number): Promise<HistoryEntry & { composition: Composition }> => {
    await check(id, name)
    const snap = await readSave(histDir(id, name), rev)
    if (snap === undefined) throw notFound(`rev ${rev} of "${name}"`)
    return snap
  }

  // ---- proposals: projects/<id>/lettering/proposals.json ---------------------------------------
  const proposalsFile = (id: string) => join(dir(id), 'proposals.json')
  const proposals = async (id: string): Promise<LetteringProposal[]> => {
    await check(id)
    return (await readJson(proposalsFile(id))) ?? []
  }
  /**
   * The proposals, and for the open ones the revision their piece has now (0: it is not there). `outdated`: it is not the one the proposal was made on, so accepting would undo what was saved since.
   * One that a save of its piece says it applied is answered as accepted, noted or not yet (see `resolve`): it is not open, and not out of date by its own save.
   */
  const standing = async (id: string, status?: LetteringProposal['status']): Promise<(LetteringProposal & { rev?: number; outdated?: boolean })[]> => {
    const all = await proposals(id), names = [...new Set(all.filter((p) => p.status === 'open').map((p) => p.name))]
    // a piece that cannot be read says nothing of its proposals, and hides none
    const now = new Map(await Promise.all(names.map(async (n) => {
      const rev = await find(id, n).then((c) => c?.rev ?? 0, () => undefined)
      return [n, { rev, saves: rev ? await history(id, n).catch(() => []) : [] }] as const
    })))
    return all.map((p) => {
      if (p.status !== 'open') return p
      const { rev, saves } = now.get(p.name)!, applied = appliedIn(saves, p.id)
      if (applied !== undefined) return { ...p, status: 'accepted' as const, appliedRev: applied }
      return rev === undefined ? p : { ...p, rev, outdated: rev !== p.baseRev }
    }).filter((p) => !status || p.status === status)
  }
  const mutate = <T>(id: string, fn: (all: LetteringProposal[]) => T) =>
    store.using(id, () => withLock(`${id}:lettering-proposals`, async () => {
      const all = await proposals(id)
      const out = fn(all)
      await writeJson(proposalsFile(id), all)
      return out
    }))

  const propose = async (id: string, input: { author: string; title: string; rationale: string; composition: Composition }) => {
    await check(id, input.composition.name)
    // the revision it was made from, never the one saved by now: accepting compares against it
    const p: LetteringProposal = { ...input, id: `${id}~L${crypto.randomUUID().slice(0, 8)}`, projectId: id, name: input.composition.name, baseRev: input.composition.rev ?? 0, status: 'open', createdAt: new Date().toISOString() }
    await mutate(id, (all) => all.push(p))
    bus?.emit('lettering:proposal', p)
    return p
  }

  const proposalById = async (pid: string) => {
    const projectId = pid.split('~')[0]
    const found = validId(projectId) ? (await proposals(projectId).catch(() => [])).find((x) => x.id === pid) : undefined
    if (!found) throw notFound(`lettering proposal "${pid}"`)
    return found
  }

  /** Accepting replaces the whole piece, so `seen` is the revision the designer has in view; without it, only the one it was proposed on will do. */
  const resolve = async (pid: string, status: 'accepted' | 'rejected', seen?: number) =>
    (await proposalById(pid)) && store.using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:lettering-resolve`, async () => {
      const prop = await proposalById(pid)
      // accepted before, and the lab stopped before noting it: it is noted now, and never applied over what came after
      const look = async () => ((await find(prop.projectId, prop.name)) ? appliedIn(await history(prop.projectId, prop.name), pid) : undefined)
      // one that cannot be read shows no save, which does not keep its proposal from being rejected
      const done = await look().catch((e) => { if (status === 'accepted') throw e; return undefined })
      const update = done === undefined ? updateFor(pid) : () => get(prop.projectId, prop.name)
      if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
      const saved = status === 'accepted' ? await update(prop.projectId, prop.name, (cur) => {
        const have = cur?.rev ?? 0
        if (have !== (seen ?? prop.baseRev)) throw new HttpError(409, ACCEPT_OUTDATED, { rev: have })
        return prop.composition
      }, { author: prop.author, message: prop.title }) : undefined
      const resolved = await mutate(prop.projectId, (all) => {
        const x = all.find((y) => y.id === pid)!
        Object.assign(x, { status: done === undefined ? status : 'accepted', resolvedAt: new Date().toISOString(), appliedRev: done ?? saved?.rev })
        return { ...x }
      })
      bus?.emit(`lettering:proposal-${resolved.status}`, resolved)
      if (resolved.status !== status) throw new HttpError(409, `proposal already ${resolved.status}`)
      return { proposal: resolved, composition: saved }
    }))

  /** Pieces of other projects set with letters of `id`. */
  const usersOf = async (id: string) => {
    const others = (await store.list()).filter((p) => p.id !== id)
    return (await Promise.all(others.map(async (p) => {
      const names = (await list(p.id).catch(() => [])).map((c) => c.name), pieces = await Promise.all(names.map((n) => find(p.id, n).catch(() => null)))
      return pieces.filter((c): c is Composition => !!c && speciesOf(c).needs(c).some((f) => f.project === id)).map((c) => ({ project: p.id, family: p.family, name: c.name, text: c.text }))
    }))).flat()
  }

  const writes = { save, update, repair, propose, resolve }
  return { get, find, list, usersOf, history, snapshot, proposals, standing, proposalById, dir, encargos, ...(store.readOnly ? refusing(writes) : writes) }
}

export type LetteringStore = ReturnType<typeof createLetteringStore>

const stores = new WeakMap<Store, LetteringStore>()
/** One lettering store per project store (keeps the Lab type untouched). */
export const letteringOf = (lab: { store: Store; bus?: { emit: (event: string, data: unknown) => void } }) => {
  if (!stores.has(lab.store)) stores.set(lab.store, createLetteringStore(lab.store, lab.bus))
  return stores.get(lab.store)!
}
