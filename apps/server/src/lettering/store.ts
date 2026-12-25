import { appendFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { ACCEPT_OUTDATED, CompositionError, parseComposition, speciesOf, type Composition } from '@lab/lettering'
import { HttpError, badRequest, notFound } from '../errors'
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

const json = (path: string, data: unknown) => Bun.write(path, JSON.stringify(data, null, 2))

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
    await store.get(id)
    if (name !== undefined && !validName(name)) throw badRequest(`invalid composition name "${name}"`)
  }

  const find = async (id: string, name: string): Promise<Composition | null> => {
    await check(id, name)
    const f = Bun.file(file(id, name))
    return (await f.exists()) ? checkComposition(await f.json()) : null
  }

  const get = async (id: string, name: string) => (await find(id, name)) ?? Promise.reject(notFound(`composition "${name}"`))

  const list = async (id: string) => {
    await check(id)
    const names = (await readdir(dir(id)).catch(() => [] as string[])).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter(validName)
    const all = await Promise.all(names.map((n) => find(id, n).catch(() => null)))
    return all.filter((c): c is Composition => !!c).map((c) => ({ name: c.name, text: c.text, source: c.source, finish: c.finish.kind, rev: c.rev ?? 0, updatedAt: c.updatedAt }))
  }

  const write = async (id: string, c: Composition, meta: SaveMeta) => {
    const entry: HistoryEntry = { rev: c.rev!, author: meta.author, message: meta.message, at: c.updatedAt! }
    await mkdir(histDir(id, c.name), { recursive: true })
    await json(join(histDir(id, c.name), `${c.rev}.json`), { ...entry, composition: c })
    await appendFile(join(histDir(id, c.name), 'index.jsonl'), JSON.stringify(entry) + '\n')
    await json(file(id, c.name), c)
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

  const history = async (id: string, name: string): Promise<HistoryEntry[]> => {
    await get(id, name)
    const text = await Bun.file(join(histDir(id, name), 'index.jsonl')).text().catch(() => '')
    return text.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as HistoryEntry).reverse()
  }

  const snapshot = async (id: string, name: string, rev: number): Promise<HistoryEntry & { composition: Composition }> => {
    await check(id, name)
    const f = Bun.file(join(histDir(id, name), `${rev}.json`))
    if (!Number.isInteger(rev) || !(await f.exists())) throw notFound(`rev ${rev} of "${name}"`)
    return f.json()
  }

  // ---- proposals: projects/<id>/lettering/proposals.json ---------------------------------------
  const proposalsFile = (id: string) => join(dir(id), 'proposals.json')
  const proposals = async (id: string): Promise<LetteringProposal[]> => {
    await check(id)
    const f = Bun.file(proposalsFile(id))
    return (await f.exists()) ? f.json() : []
  }
  /** The proposals, and for the open ones the revision their piece has now (0: it is not there). `outdated`: it is not the one the proposal was made on, so accepting would undo what was saved since. */
  const standing = async (id: string, status?: LetteringProposal['status']): Promise<(LetteringProposal & { rev?: number; outdated?: boolean })[]> => {
    const all = (await proposals(id)).filter((p) => !status || p.status === status), names = [...new Set(all.filter((p) => p.status === 'open').map((p) => p.name))]
    // a piece that cannot be read says nothing of its proposals, and hides none
    const now = new Map(await Promise.all(names.map(async (n) => [n, await find(id, n).then((c) => c?.rev ?? 0, () => undefined)] as const)))
    return all.map((p) => { const rev = p.status === 'open' ? now.get(p.name) : undefined; return rev === undefined ? p : { ...p, rev, outdated: rev !== p.baseRev } })
  }
  const mutate = <T>(id: string, fn: (all: LetteringProposal[]) => T) =>
    store.using(id, () => withLock(`${id}:lettering-proposals`, async () => {
      const all = await proposals(id)
      const out = fn(all)
      await mkdir(dir(id), { recursive: true })
      await json(proposalsFile(id), all)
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
      if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
      const saved = status === 'accepted' ? await update(prop.projectId, prop.name, (cur) => {
        const have = cur?.rev ?? 0
        if (have !== (seen ?? prop.baseRev)) throw new HttpError(409, ACCEPT_OUTDATED, { rev: have })
        return prop.composition
      }, { author: prop.author, message: prop.title }) : undefined
      const resolved = await mutate(prop.projectId, (all) => {
        const x = all.find((y) => y.id === pid)!
        Object.assign(x, { status, resolvedAt: new Date().toISOString(), appliedRev: saved?.rev })
        return { ...x }
      })
      bus?.emit(`lettering:proposal-${status}`, resolved)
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

  return { get, find, list, usersOf, save, update, history, snapshot, proposals, standing, propose, proposalById, resolve, dir, encargos }
}

export type LetteringStore = ReturnType<typeof createLetteringStore>

const stores = new WeakMap<Store, LetteringStore>()
/** One lettering store per project store (keeps the Lab type untouched). */
export const letteringOf = (lab: { store: Store; bus?: { emit: (event: string, data: unknown) => void } }) => {
  if (!stores.has(lab.store)) stores.set(lab.store, createLetteringStore(lab.store, lab.bus))
  return stores.get(lab.store)!
}
