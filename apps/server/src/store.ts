import { appendFile, mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { newProject, type Project } from '@lab/engine'
import type { Bus } from './events'
import { HttpError, notFound } from './errors'
import { applyPatch, draws, type Proposal, type ProposalPatch } from './patch'

export type HistoryEntry = { rev: number; author: string; message: string; at: string }
export type Snapshot = HistoryEntry & { project: Project }
export type SaveMeta = { author: string; message: string }

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
export const validId = (id: string) => ID.test(id)
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'font'
const json = (path: string, data: unknown) => Bun.write(path, JSON.stringify(data, null, 2))

export const createStore = (root: string, bus?: Bus) => {
  const locks = new Map<string, Promise<unknown>>()
  const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const run = (locks.get(key) ?? Promise.resolve()).then(fn)
    locks.set(key, run.catch(() => {}))
    return run
  }
  const dir = (id: string) => join(root, id)
  const projectFile = (id: string) => join(dir(id), 'project.json')

  const get = async (id: string): Promise<Project> => {
    const file = Bun.file(projectFile(id))
    if (!validId(id) || !(await file.exists())) throw notFound(`project "${id}"`)
    return file.json()
  }

  const list = async () => {
    const ids = await readdir(root).catch(() => [] as string[])
    const projects = await Promise.all(ids.filter(validId).map((id) => get(id).catch(() => null)))
    return projects.filter((p): p is Project => !!p).map((p) => ({ id: p.id, family: p.meta.family, rev: p.rev, updatedAt: p.updatedAt }))
  }

  const write = async (p: Project, meta: SaveMeta) => {
    const at = new Date().toISOString()
    const entry: HistoryEntry = { rev: p.rev, author: meta.author, message: meta.message, at }
    await json(join(dir(p.id), 'history', `${p.rev}.json`), { ...entry, project: p })
    await appendFile(join(dir(p.id), 'history', 'index.jsonl'), JSON.stringify(entry) + '\n')
    await json(projectFile(p.id), p)
    bus?.emit('project:updated', { id: p.id, rev: p.rev, author: meta.author, message: meta.message })
    return p
  }

  // one at a time: two families of the same name must not take the same free id
  const create = (family: string, id?: string, make: (id: string, family: string) => Project = newProject, message = 'Created', author = 'designer') => withLock(' create', async () => {
    const base = id ?? slug(family)
    if (!validId(base)) throw new HttpError(400, `invalid project id "${base}"`)
    const taken = new Set((await readdir(root).catch(() => [] as string[])))
    const free = taken.has(base) ? Array.from({ length: 999 }, (_, i) => `${base}-${i + 2}`).find((x) => !taken.has(x))! : base
    await mkdir(join(dir(free), 'history'), { recursive: true })
    return write(make(free, family), { author, message })
  })

  /** Apply `fn` to the latest project and store it as a new rev (no conflict check: used by accept/restore/auto). */
  const update = (id: string, fn: (p: Project) => Project | Promise<Project>, meta: SaveMeta) =>
    withLock(id, async () => {
      const cur = await get(id)
      const next = await fn(cur)
      return write({ ...next, id, rev: cur.rev + 1, updatedAt: new Date().toISOString() }, meta)
    })

  /** Optimistic save: `project.rev` must equal the stored rev, else 409. */
  const save = (project: Project, meta: SaveMeta) =>
    withLock(project.id, async () => {
      const cur = await get(project.id)
      if (project.rev !== cur.rev) throw new HttpError(409, `rev conflict: you sent rev ${project.rev}, current is ${cur.rev}`, { rev: cur.rev })
      return write({ ...project, rev: cur.rev + 1, updatedAt: new Date().toISOString() }, meta)
    })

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
    withLock(`${id}:proposals`, async () => {
      const all = await proposals(id)
      const out = fn(all)
      await json(proposalsFile(id), all)
      return out
    })

  const propose = async (id: string, input: { author: string; title: string; rationale: string; patch: ProposalPatch }) => {
    const p = await get(id)
    // a drawing that could not be accepted is refused now, with its reason
    if (draws(input.patch)) applyPatch(p, input.patch)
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
  const applyProposalPatch = (id: string, patch: ProposalPatch, meta: SaveMeta) =>
    patch.restore !== undefined
      ? snapshot(id, patch.restore).then((s) => update(id, () => s.project, meta))
      : update(id, (p) => applyPatch(p, patch), meta)

  const resolve = (pid: string, status: 'accepted' | 'rejected') => withLock(`${pid.split('~')[0]}:resolve`, async () => {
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
  })

  return { root, get, list, create, save, update, history, snapshot, restore, proposals, propose, proposalById, applyProposalPatch, resolve, dir }
}

export type Store = ReturnType<typeof createStore>
