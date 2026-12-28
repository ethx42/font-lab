import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { ACCEPT_OUTDATED, CompositionError, parseComposition, speciesOf, type Composition } from '@lab/lettering'
import { HttpError, badRequest, notFound, refusing, unnoted, unlisted } from '../errors'
import { mending } from '../builds'
import { readJson, writeJson } from '../disk'
import { appliedIn, readHistory, readSave, replace, type Basis } from '../history'
import { glance, mend, open, pieceIn, type Told } from '../repair'
import type { HistoryEntry, SaveMeta, Store } from '../store'
import { madeOn, validId } from '../store'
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

  const look = (id: string, name: string) => open(pieceIn(dir(id), name))
  /** Null only when there is none and there never was: one that cannot be opened says why. */
  const find = async (id: string, name: string): Promise<Composition | null> => {
    await check(id, name)
    return look(id, name)
  }

  const get = async (id: string, name: string) => (await find(id, name)) ?? Promise.reject(notFound(`composition "${name}"`))

  const list = async (id: string) => {
    await check(id)
    // one whose file is lost is known by its history
    const [files, pasts] = await Promise.all([dir(id), join(dir(id), 'history')].map((d) => readdir(d).catch(() => [] as string[])))
    const names = [...new Set([...files!.filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)), ...pasts!])].filter(validName)
    const rows = (await Promise.all(names.map(async (name) => {
      const seen = await glance(look(id, name)), c = seen?.content
      // with nothing of it to read, what a new piece has
      return seen ? [{ name: seen.trouble ? name : c!.name, text: c?.text ?? '', source: c?.source ?? { kind: 'organic' as const }, finish: c?.finish.kind ?? 'silver' as const, rev: c?.rev ?? 0, updatedAt: c?.updatedAt, ...(seen.trouble && { trouble: seen.trouble }) }] : []
    }))).flat()
    // whoever opens the first one finds one that opens
    return [...rows.filter((r) => !r.trouble), ...rows.filter((r) => r.trouble)]
  }

  const kept = {
    // as it is read from its own place; one of letters this lab does not have says nothing
    of: (save: { composition?: unknown }) => { try { return parseComposition(save.composition) } catch { return undefined } },
    as: (composition: Composition) => ({ composition }),
  }
  /** Every save of a piece, the first one too. */
  const write = async (id: string, name: string, basedOn: Basis, next: (cur: Composition | null) => Composition, meta: SaveMeta | ((c: Composition) => SaveMeta), written?: () => void) => {
    let told = {}, by!: SaveMeta
    const c = await replace<Composition>({
      folder: histDir(id, name),
      path: file(id, name),
      basedOn,
      read: () => find(id, name),
      kept,
      next: (cur) => ({ ...next(cur), ...(basedOn.damaged === undefined && { rev: (cur?.rev ?? 0) + 1, updatedAt: new Date().toISOString() }) }),
      entry: (c) => {
        by = typeof meta === 'function' ? meta(c) : meta
        return { rev: c.rev!, author: by.author, message: by.message, at: c.updatedAt!, ...(by.proposal && { proposal: by.proposal }), ...(by.recovers !== undefined && { recovers: by.recovers }) }
      },
      emit: (_, marks) => {
        written?.()
        told = marks
      },
    })
    // the piece is saved either way: a note that fails is only a missing line in the list
    await encargos.note(id, c).catch((e) => console.warn(`encargos: ${e instanceof Error ? e.message : e}`))
    bus?.emit('lettering:updated', { projectId: id, name: c.name, rev: c.rev, author: by.author, message: by.message, ...told })
    return c
  }

  /** Optimistic save: `rev` must match the stored one (absent or 0 creates) and `mark` that of the stored piece (null creates); without a mark, the history is asked (see `Basis`). 409 carries the current rev. */
  const save = (id: string, raw: unknown, meta: SaveMeta, mark?: string | null) => {
    const c = checkComposition(raw)
    return store.using(id, () => withLock(`${id}/${c.name}`, () => write(id, c.name, { ...madeOn(mark), number: c.rev ?? 0 }, () => c, meta)))
  }

  /** Update of the piece as it is by then (accept / auto mode). */
  const update = (id: string, name: string, fn: (cur: Composition | null) => Composition, meta: SaveMeta | ((c: Composition) => SaveMeta), basedOn: Basis = { unsaid: true }) =>
    store.using(id, () => withLock(`${id}/${name}`, () => write(id, name, basedOn, (cur) => checkComposition({ ...fn(cur), name }), meta)))

  /** As a damaged typeface is (see its store): for the designer, and no tool reaches it. */
  const repair = (id: string, name: string, told: Told) => store.using(id, () => withLock(`${id}/${name}`, async () => {
    await check(id, name)
    return mending(store.dir(id), async () => {
      const { document: composition, from, kept } = await mend(pieceIn(dir(id), name), told, ({ content, rev, basedOn, meta, written }) =>
        write(id, name, basedOn, () => ({ ...content, name, rev, updatedAt: meta.at }), meta, written))
      return { composition, from, kept }
    })
  }))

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
    const found = validId(projectId) ? (await proposals(projectId).catch(unlisted(`${projectId}/lettering/proposals.json`))).find((x) => x.id === pid) : undefined
    if (!found) throw notFound(`lettering proposal "${pid}"`)
    return found
  }

  /** Accepting replaces the whole piece, so `seen` is the revision the designer has in view and `mark` the mark of it (null: there is none); without `seen`, only the one it was proposed on will do. */
  const resolve = async (pid: string, status: 'accepted' | 'rejected', seen?: number, mark?: string | null) =>
    (await proposalById(pid)) && store.using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:lettering-resolve`, async () => {
      const prop = await proposalById(pid)
      // accepted before, and the lab stopped before noting it: it is noted now, and never applied over what came after
      const look = async () => ((await find(prop.projectId, prop.name)) ? appliedIn(await history(prop.projectId, prop.name), pid) : undefined)
      // one that cannot be read shows no save, which does not keep its proposal from being rejected
      const done = await look().catch((e) => { if (status === 'accepted') throw e; return undefined })
      if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
      const saved = status !== 'accepted' ? undefined : done !== undefined ? await get(prop.projectId, prop.name)
        : await update(prop.projectId, prop.name, () => prop.composition, { author: prop.author, message: prop.title, proposal: pid }, { ...madeOn(mark), number: seen ?? prop.baseRev, outdated: ACCEPT_OUTDATED })
      const resolved = await mutate(prop.projectId, (all) => {
        const x = all.find((y) => y.id === pid)!
        Object.assign(x, { status: done === undefined ? status : 'accepted', resolvedAt: new Date().toISOString(), appliedRev: done ?? saved?.rev })
        return { ...x }
      }).catch(unnoted(store.root, prop.projectId, saved?.rev))
      bus?.emit(`lettering:proposal-${resolved.status}`, resolved)
      if (resolved.status !== status) throw new HttpError(409, `proposal already ${resolved.status}`)
      return { proposal: resolved, composition: saved }
    }))

  /** Pieces of other projects set with letters of `id`. */
  const usersOf = async (id: string) => {
    const others = (await store.list()).filter((p) => p.id !== id)
    return (await Promise.all(others.map(async (p) => {
      const names = (await list(p.id)).map((c) => c.name), pieces = await Promise.all(names.map((n) => find(p.id, n).catch(() => null)))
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
