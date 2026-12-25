import { appendFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isItalic, isStatic, italicOf, italicProblem, newProject, type Project } from '@lab/engine'
import type { Bus } from './events'
import { HttpError, notFound } from './errors'
import { checkProject } from './gate'
import { applyPatch, redraws, type Proposal, type ProposalPatch } from './patch'
import { namesIn } from './names'
import { pairAt, trashOf, type Half, type Pair } from './trash'

export type HistoryEntry = { rev: number; author: string; message: string; at: string }
export type Snapshot = HistoryEntry & { project: Project }
export type SaveMeta = { author: string; message: string }

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
export const validId = (id: string) => ID.test(id)
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'font'
const json = (path: string, data: unknown) => Bun.write(path, JSON.stringify(data, null, 2))

/** A lab that cannot list its typefaces is not an empty one: nothing is listed and no id is given out. */
const UNLISTED = 'The projects folder cannot be read, so no typeface can be listed or created without risking one that is in it. Check that the server may read that folder, then try again.'

export const createStore = (root: string, bus?: Bus) => {
  const locks = new Map<string, Promise<unknown>>()
  const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const run = (locks.get(key) ?? Promise.resolve()).then(fn)
    locks.set(key, run.catch(() => {}))
    return run
  }
  const trash = trashOf(root)
  const dir = (id: string) => join(root, id)
  const projectFile = (id: string) => join(dir(id), 'project.json')

  const get = async (id: string): Promise<Project> => {
    const file = Bun.file(projectFile(id))
    if (!validId(id) || !(await file.exists())) throw notFound(`project "${id}"`)
    return file.json()
  }

  // ---- who is writing in a project's folder ----------------------------------------------
  const busy = new Map<string, Set<{ done: Promise<unknown>; long: boolean }>>(), leaving = new Set<string>()
  /** Every write into a project's folder goes through here, so that deleting it waits (or, for a build, refuses) and nothing brings the folder back. */
  const using = async <T>(id: string, fn: () => Promise<T>, long = false): Promise<T> => {
    if (leaving.has(id)) throw notFound(`project "${id}"`)
    const { promise, resolve } = Promise.withResolvers<void>(), job = { done: promise, long }, jobs = busy.get(id) ?? new Set()
    busy.set(id, jobs.add(job))
    try {
      await get(id)
      return await fn()
    } finally {
      jobs.delete(job)
      if (!jobs.size && busy.get(id) === jobs) busy.delete(id)
      resolve()
    }
  }

  const list = async () => {
    const ids = await namesIn(root, UNLISTED)
    const projects = await Promise.all(ids.filter(validId).map((id) => get(id).catch(() => null)))
    const found = projects.filter((p): p is Project => !!p)
    const pairs = await Promise.all(found.map((p) => pairOf(p.id)))
    return found.map((p, i) => ({ id: p.id, family: p.meta.family, rev: p.rev, updatedAt: p.updatedAt, ...(pairs[i] && { pair: pairs[i]! }), ...(isItalic(p) && { italic: true }), ...(isStatic(p) && { fixed: true }) }))
  }

  const write = async (p: Project, meta: SaveMeta) => {
    const at = new Date().toISOString()
    const entry: HistoryEntry = { rev: p.rev, author: meta.author, message: meta.message, at }
    await json(join(dir(p.id), 'history', `${p.rev}.json`), { ...entry, project: p })
    await appendFile(join(dir(p.id), 'history', 'index.jsonl'), JSON.stringify(entry) + '\n')
    await json(projectFile(p.id), p)
    bus?.emit('project:updated', { id: p.id, rev: p.rev, fixed: isStatic(p), author: meta.author, message: meta.message })
    return p
  }

  /** An id nobody has, in the lab or in the bin: a typeface comes back under its own, and the pieces set in its letters wait for it. */
  const freeId = async (base: string, back = false) => {
    const here = new Set(await namesIn(root, UNLISTED))
    // its own id is a restore's to take, whatever else the bin holds: nothing has to be known about it
    if (back && !here.has(base)) return base
    const held = await trash.ids()
    if (!here.has(base) && !held.has(base)) return base
    // the folders are finite, so one is free; the base gives up more room only for a number of four figures or more
    for (let n = 2; ; n++) {
      const tail = `-${n}`, x = `${base.slice(0, Math.min(60, 64 - tail.length))}${tail}`
      if (!here.has(x) && !held.has(x)) return x
    }
  }

  // ---- an upright and its italic: each folder holds the token they share, so the link outlives new names, ids and revisions ----
  const pairFile = (id: string) => join(dir(id), 'pair.json')
  const pairOf = (id: string) => pairAt(dir(id))
  /** The other half of the family, when it is in the lab. */
  const companion = async (id: string): Promise<{ project: Project; half: Half } | null> => {
    const own = await pairOf(id)
    if (!own) return null
    for (const other of (await readdir(root)).filter((x) => validId(x) && x !== id)) {
      const its = await pairOf(other), project = its?.id === own.id && its.half !== own.half && (await get(other).catch(() => null))
      if (project) return { project, half: its!.half }
    }
    return null
  }
  const single = async (id: string) => {
    const mate = await companion(id)
    if (mate) throw new HttpError(409, `«${mate.project.meta.family}» ya tiene ${mate.half === 'italic' ? 'cursiva' : 'redonda'}.`, { companion: mate.project.id })
  }
  const tie = async (upright: string, italic: string) => {
    const id = crypto.randomUUID()
    await json(pairFile(upright), { id, half: 'upright' } satisfies Pair)
    await json(pairFile(italic), { id, half: 'italic' } satisfies Pair)
  }

  // one at a time: two families of the same name must not take the same free id
  const create = (family: string, id?: string, make: (id: string, family: string) => Project = newProject, message = 'Created', author = 'designer') => withLock(' create', () => born(family, id, make, { author, message }))
  const born = async (family: string, id: string | undefined, make: (id: string, family: string) => Project, meta: SaveMeta, before?: (id: string) => Promise<void>) => {
    const base = id ?? slug(family)
    if (!validId(base)) throw new HttpError(400, `invalid project id "${base}"`)
    const free = await freeId(base)
    const made = checkProject(make(free, family))
    // one the lab could not open would be written and never seen again
    if (!validId(made.id)) throw new HttpError(400, `invalid project id "${made.id}"`)
    await mkdir(join(dir(free), 'history'), { recursive: true })
    await before?.(free)
    return write(made, meta)
  }
  /** The italic of an upright family, as a project of its own tied to it. The upright's project is only read. */
  const createItalic = (id: string) => withLock(' create', () => using(id, async () => {
    const p = await get(id), why = italicProblem(p)
    if (why) throw new HttpError(422, why)
    await single(id)
    return born(p.meta.family, `${id.slice(0, 48)}-italica`, (free) => italicOf(p, free), { author: 'designer', message: `Cursiva de «${p.meta.family}» (rev ${p.rev})` }, (free) => tie(id, free))
  }))
  /** Tie two families that already exist: one leans, the other does not. */
  const link = (a: string, b: string) => withLock(' create', () => using(a, () => using(b, async () => {
    if (a === b) throw new HttpError(422, 'Una familia no puede ser su propia pareja.')
    const [italic, upright] = [await get(a), await get(b)].sort((x, y) => +isItalic(y) - +isItalic(x))
    if (!isItalic(italic) || isItalic(upright)) throw new HttpError(422, 'Una pareja son una redonda y una cursiva: una de las dos tiene que estar inclinada, y la otra no.')
    await single(a)
    await single(b)
    await tie(upright.id, italic.id)
    bus?.emit('project:paired', { upright: upright.id, italic: italic.id })
    return { upright: upright.id, italic: italic.id }
  })))

  /** Move a project to the bin, whole. Never erases. */
  const remove = (id: string) => withLock(' create', async () => {
    await get(id)
    for (let jobs = busy.get(id); jobs; jobs = busy.get(id)) {
      if ([...jobs].some((j) => j.long)) throw new HttpError(409, 'Hay un release o una revisión de QA en marcha en este proyecto. Espera a que termine y bórralo después.')
      await Promise.all([...jobs].map((j) => j.done))
    }
    // nothing awaits between the last check and this: no write can slip in
    leaving.add(id)
    try {
      const gone = await trash.put(id)
      bus?.emit('project:deleted', gone)
      return gone
    } finally {
      leaving.delete(id)
    }
  })
  /** One at a time with the restores: an entry either comes back or goes. */
  const erase = (entry: string) => withLock(' create', () => trash.erase(entry))
  /** Bring a project back under its own id; under a free one when a project has it, which happened before the bin held them. */
  const recover = (entry: string) => withLock(' create', async () => {
    const back = await trash.take(entry, (id) => freeId(id, true))
    bus?.emit('project:restored', { entry, id: back.id, family: back.family, rev: back.rev })
    return get(back.id)
  })

  /** Apply `fn` to the latest project and store it as a new rev (no conflict check: used by accept/restore/auto). */
  const update = (id: string, fn: (p: Project) => Project | Promise<Project>, meta: SaveMeta) =>
    using(id, () => withLock(id, async () => {
      const cur = await get(id)
      const next = await fn(cur)
      return write(checkProject({ ...next, id, rev: cur.rev + 1, updatedAt: new Date().toISOString() }), meta)
    }))

  /** Optimistic save: `project.rev` must equal the stored rev, else 409. */
  const save = (project: Project, meta: SaveMeta) =>
    using(project.id, () => withLock(project.id, async () => {
      const cur = await get(project.id)
      if (project.rev !== cur.rev) throw new HttpError(409, `rev conflict: you sent rev ${project.rev}, current is ${cur.rev}`, { rev: cur.rev })
      return write({ ...checkProject(project), rev: cur.rev + 1, updatedAt: new Date().toISOString() }, meta)
    }))

  const history = async (id: string): Promise<HistoryEntry[]> => {
    await get(id)
    const text = await Bun.file(join(dir(id), 'history', 'index.jsonl')).text().catch(() => '')
    return text.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as HistoryEntry).reverse()
  }

  const snapshot = async (id: string, rev: number): Promise<Snapshot> => {
    const file = Bun.file(join(dir(id), 'history', `${rev}.json`))
    if (!validId(id) || !Number.isInteger(rev) || !(await file.exists())) throw notFound(`rev ${rev} of "${id}"`)
    return file.json()
  }

  const restore = async (id: string, rev: number, author = 'designer') => {
    const snap = await snapshot(id, rev)
    return update(id, () => snap.project, { author, message: `Restore rev ${rev}` })
  }

  // proposals: projects/<id>/proposals.json
  const proposalsFile = (id: string) => join(dir(id), 'proposals.json')
  const proposals = async (id: string): Promise<Proposal[]> => {
    await get(id)
    const file = Bun.file(proposalsFile(id))
    return (await file.exists()) ? file.json() : []
  }
  const mutateProposals = <T>(id: string, fn: (all: Proposal[]) => T) =>
    using(id, () => withLock(`${id}:proposals`, async () => {
      const all = await proposals(id)
      const out = fn(all)
      await json(proposalsFile(id), all)
      return out
    }))

  const propose = async (id: string, input: { author: string; title: string; rationale: string; patch: ProposalPatch }) => {
    const p = await get(id)
    // what could not be accepted is refused now, with its reason
    if (input.patch.restore === undefined) applyPatch(p, input.patch)
    const proposal: Proposal = { ...input, id: `${id}~${crypto.randomUUID().slice(0, 8)}`, projectId: id, status: 'open', baseRev: p.rev, createdAt: new Date().toISOString() }
    await mutateProposals(id, (all) => all.push(proposal))
    bus?.emit('proposal:created', proposal)
    return proposal
  }

  const proposalById = async (pid: string) => {
    const projectId = pid.split('~')[0]
    const found = validId(projectId) ? (await proposals(projectId).catch(() => [])).find((x) => x.id === pid) : undefined
    if (!found) throw notFound(`proposal "${pid}"`)
    return found
  }

  /** Apply a proposal patch onto the latest project as a new rev authored by the proposing agent. */
  const applyProposalPatch = async (id: string, patch: ProposalPatch, meta: SaveMeta, check?: (from: Project, to: Project) => void) => {
    const back = patch.restore === undefined ? null : (await snapshot(id, patch.restore)).project
    return update(id, (p) => {
      // the notices the designer wants as they are belong to no revision: an agent's restore leaves them
      const next = back ? { ...back, accepted: p.accepted } : applyPatch(p, patch)
      check?.(p, next)
      return next
    }, meta)
  }
  /** The same without the designer (auto mode): null, and nothing written, when it would change what is drawn. Told on the very project it applies to. */
  const applyUndrawn = (id: string, patch: ProposalPatch, meta: SaveMeta): Promise<Project | null> => {
    const drawn = new Error('changes what is drawn')
    return applyProposalPatch(id, patch, meta, (from, to) => { if (redraws(from, to)) throw drawn }).catch((e) => { if (e === drawn) return null; throw e })
  }

  const resolve = async (pid: string, status: 'accepted' | 'rejected') => (await proposalById(pid)) && using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:resolve`, async () => {
    const prop = await proposalById(pid)
    if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
    const project = status === 'accepted'
      ? await applyProposalPatch(prop.projectId, prop.patch, { author: prop.author, message: prop.title }).catch((e) => {
          if (e instanceof HttpError && e.status === 400) throw new HttpError(409, `La propuesta ya no encaja en el proyecto, que cambió desde entonces: ${e.message}`)
          throw e
        })
      : undefined
    const resolved = await mutateProposals(prop.projectId, (all) => {
      const x = all.find((y) => y.id === pid)!
      Object.assign(x, { status, resolvedAt: new Date().toISOString(), appliedRev: project?.rev })
      return { ...x }
    })
    bus?.emit(`proposal:${status}`, { ...resolved, rev: project?.rev })
    return { proposal: resolved, project }
  }))

  return { root, get, list, create, save, update, history, snapshot, restore, proposals, propose, proposalById, applyUndrawn, resolve, dir, using, remove, recover, erase, createItalic, link, companion, trashed: trash.list }
}

export type Store = ReturnType<typeof createStore>
