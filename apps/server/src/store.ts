import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isItalic, isStatic, italicOf, italicProblem, newProject, type Project } from '@lab/engine'
import type { Bus } from './events'
import { HttpError, notFound, refusing } from './errors'
import { answerFor, readJson, writeJson } from './disk'
import { checkProject } from './gate'
import { appliedIn, readHistory, readSave, saveWithHistory, type HistoryEntry } from './history'
import { applyPatch, redraws, type Proposal, type ProposalPatch } from './patch'
import { namesIn } from './names'
import { damagedProject, glance, lastGood, projectAt, projectPast, recover as recoverFrom } from './repair'
import { pairAt, trashOf, type Half, type Pair } from './trash'

export type { HistoryEntry }
export type Snapshot = HistoryEntry & { project: Project }
/** `proposal`: the id of the one this save applies. */
export type SaveMeta = { author: string; message: string; proposal?: string }

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
export const validId = (id: string) => ID.test(id)
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'font'

/** A lab that cannot list its typefaces is not an empty one: nothing is listed and no id is given out. */
const UNLISTED = 'The projects folder cannot be read, so no typeface can be listed or created without risking one that is in it. Check that the server may read that folder, then try again.'

/**
 * Whether a change would leave the font unable to compile. `check` refuses it by throwing, and may take seconds: never with a lock held. `accepting`: it was asked when it was proposed.
 * `basis` is all that its answer depends on, '' when the change cannot matter, and takes no time.
 */
export type Vet = { basis: (from: Project, to: Project) => string; check: (from: Project, to: Project, accepting?: boolean) => Promise<void> }
const NO_VET: Vet = { basis: () => '', check: async () => {} }

/** `readOnly`: the public demo, which has no way of writing, and where reading a history writes nothing. `reader` is the same store for an app that is read-only over a lab that is not. */
export const createStore = (root: string, bus?: Bus, readOnly = false, vet: Vet = NO_VET) => {
  answerFor(root)
  const locks = new Map<string, Promise<unknown>>()
  const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const run = (locks.get(key) ?? Promise.resolve()).then(fn)
    locks.set(key, run.catch(() => {}))
    return run
  }
  const trash = trashOf(root)
  const dir = (id: string) => join(root, id)
  const projectFile = (id: string) => join(dir(id), 'project.json')

  /** Being created: its history is there before its file is. */
  const coming = new Set<string>()
  const stateOf = async (id: string) => (validId(id) && !coming.has(id) ? projectAt(dir(id)) : null)
  /** It is in the lab, whether its file can be read or not. */
  const exists = async (id: string) => { if (!(await stateOf(id))) throw notFound(`project "${id}"`) }
  const get = async (id: string): Promise<Project> => {
    const p = await stateOf(id)
    if (!p) throw notFound(`project "${id}"`)
    if (p === 'damaged') throw damagedProject(id, await lastGood(projectPast(dir(id))))
    return p
  }

  // ---- who is writing in a project's folder ----------------------------------------------
  const busy = new Map<string, Set<{ done: Promise<unknown>; long: boolean }>>(), leaving = new Set<string>()
  /** Every write into a project's folder goes through here, so that deleting it waits (or, for a build, refuses) and nothing brings the folder back. */
  const using = async <T>(id: string, fn: () => Promise<T>, long = false): Promise<T> => {
    if (leaving.has(id)) throw notFound(`project "${id}"`)
    const { promise, resolve } = Promise.withResolvers<void>(), job = { done: promise, long }, jobs = busy.get(id) ?? new Set()
    busy.set(id, jobs.add(job))
    try {
      await exists(id)
      return await fn()
    } finally {
      jobs.delete(job)
      if (!jobs.size && busy.get(id) === jobs) busy.delete(id)
      resolve()
    }
  }

  const list = async () => {
    const ids = await namesIn(root, UNLISTED)
    const rows = await Promise.all(ids.filter(validId).map(async (id) => {
      const seen = await glance(() => stateOf(id), projectPast(dir(id)))
      if (!seen) return []
      const p = seen.content, pair = await pairOf(id).catch(() => null)
      return [{
        id, family: p?.meta.family ?? id, rev: p?.rev ?? 0, updatedAt: p?.updatedAt, ...(pair && { pair }), ...(p && isItalic(p) && { italic: true }), ...(p && isStatic(p) && { fixed: true }), ...seen.flags,
      }]
    }))
    return rows.flat()
  }

  const write = async (p: Project, meta: SaveMeta) => {
    const at = new Date().toISOString()
    const entry: HistoryEntry = { rev: p.rev, author: meta.author, message: meta.message, at, ...(meta.proposal && { proposal: meta.proposal }) }
    await saveWithHistory(join(dir(p.id), 'history'), entry, { project: p }, { path: projectFile(p.id), data: p })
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
  /** The other half of the family, when it is in the lab. One that cannot be read is not an absent one: it throws. */
  const companion = async (id: string): Promise<{ project: Project; half: Half } | null> => {
    const own = await pairOf(id)
    if (!own) return null
    const others = (await readdir(root)).filter((x) => validId(x) && x !== id), pairs = await Promise.all(others.map(pairOf))
    for (const [i, other] of others.entries()) {
      const its = pairs[i], project = its?.id === own.id && its.half !== own.half && (await get(other).catch((e) => { if (e instanceof HttpError && e.extra.damaged) throw e; return null }))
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
    await writeJson(pairFile(upright), { id, half: 'upright' } satisfies Pair)
    await writeJson(pairFile(italic), { id, half: 'italic' } satisfies Pair)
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
    coming.add(free)
    try {
      await before?.(free)
      return await write(made, meta)
    } finally {
      coming.delete(free)
    }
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
    await exists(id)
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
    // one that cannot be read is back all the same, to be recovered in the list
    return back.damaged ? { id: back.id, damaged: true } as const : get(back.id)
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

  /** For the designer: a project whose file cannot be read goes on from its latest readable revision, or from the one chosen, as a new one. No tool reaches it. */
  const repair = (id: string, rev?: number) => using(id, () => withLock(id, async () => {
    if ((await stateOf(id)) !== 'damaged') throw new HttpError(409, `«${(await get(id)).meta.family}» se puede abrir: no hace falta recuperarla.`)
    const past = projectPast(dir(id)), last = await lastGood(past)
    if (!last) throw damagedProject(id, null)
    const { doc: project, entry, from, kept } = await recoverFrom(past, last, rev, (p, rev, updatedAt) => ({ ...p, id, rev, updatedAt }), (project) => ({ project }))
    bus?.emit('project:updated', { id, rev: project.rev, fixed: isStatic(project), author: entry.author, message: entry.message })
    bus?.emit('project:restored', { id, family: project.meta.family, rev: project.rev })
    return { project, from, kept }
  }))

  const historyOf = (readOnly: boolean) => async (id: string): Promise<HistoryEntry[]> => {
    const { rev } = await get(id)
    return readHistory(join(dir(id), 'history'), rev, (fn) => using(id, () => withLock(id, fn)), readOnly)
  }

  const snapshot = async (id: string, rev: number): Promise<Snapshot> => {
    const snap = validId(id) ? await readSave(join(dir(id), 'history'), rev) : undefined
    if (snap === undefined) throw notFound(`rev ${rev} of "${id}"`)
    return snap
  }

  const restore = async (id: string, rev: number, author = 'designer') => {
    const snap = await snapshot(id, rev)
    return update(id, () => snap.project, { author, message: `Restore rev ${rev}` })
  }

  // proposals: projects/<id>/proposals.json
  const proposalsFile = (id: string) => join(dir(id), 'proposals.json')
  const proposals = async (id: string): Promise<Proposal[]> => {
    await exists(id)
    return (await readJson(proposalsFile(id))) ?? []
  }
  const mutateProposals = <T>(id: string, fn: (all: Proposal[]) => T) =>
    using(id, () => withLock(`${id}:proposals`, async () => {
      const all = await proposals(id)
      const out = fn(all)
      await writeJson(proposalsFile(id), all)
      return out
    }))

  /** What the project would be with the patch. The notices the designer wants as they are belong to no revision: a restore leaves them. */
  const outcome = async (p: Project, patch: ProposalPatch): Promise<Project> =>
    patch.restore === undefined ? applyPatch(p, patch) : { ...(await snapshot(p.id, patch.restore)).project, accepted: p.accepted }

  const propose = async (id: string, input: { author: string; title: string; rationale: string; patch: ProposalPatch }) => {
    const p = await get(id)
    // what could not be accepted is refused now, with its reason
    const next = await outcome(p, input.patch)
    if (vet.basis(p, next)) await vet.check(p, next)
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

  /** The project is no longer the one the vet looked at. */
  const moved = new Error('changed while it was checked')
  /** Asks the vet about a patch on the project as it is now, with no lock held. What it gives is for `applyProposalPatch`. */
  const vetted = async (id: string, patch: ProposalPatch, accepting = false): Promise<string> => {
    const p = await get(id), next = await outcome(p, patch), basis = vet.basis(p, next)
    if (basis) await vet.check(p, next, accepting)
    return basis
  }
  /** Apply a proposal patch onto the latest project as a new rev authored by the proposing agent. `basis`: what the vet looked at; when the answer could be another by now, nothing is written and it throws `moved`. */
  const applyProposalPatch = (id: string, patch: ProposalPatch, meta: SaveMeta, basis: string, check?: (from: Project, to: Project) => void) =>
    update(id, async (p) => {
      const next = await outcome(p, patch), now = vet.basis(p, next)
      check?.(p, next)
      if (now && now !== basis) throw moved
      return next
    }, meta)
  /** Until nothing it was asked about changes meanwhile. Someone else has saved each time it starts again. */
  const steady = async <T>(fn: () => Promise<T>): Promise<T> => {
    for (let tries = 1; ; tries++) {
      try {
        return await fn()
      } catch (e) {
        if (e !== moved) throw e
        if (tries === 5) throw new HttpError(409, 'La tipografía no deja de cambiar mientras se comprueban sus funciones OpenType. No se aplicó nada: vuelve a intentarlo en un momento.')
      }
    }
  }
  /** The same without the designer (auto mode): null, and nothing written, when it would change what is drawn. Told on the very project it applies to. */
  const applyUndrawn = (id: string, patch: ProposalPatch, meta: SaveMeta): Promise<Project | null> => {
    const drawn = new Error('changes what is drawn')
    const undrawn = (from: Project, to: Project) => { if (redraws(from, to)) throw drawn }
    return steady(async () => {
      const p = await get(id)
      undrawn(p, await outcome(p, patch))
      return applyProposalPatch(id, patch, meta, await vetted(id, patch), undrawn)
    }).catch((e) => { if (e === drawn) return null; throw e })
  }

  const misfit = (e: unknown) => {
    if (e instanceof HttpError && e.status === 400) throw new HttpError(409, `La propuesta ya no encaja en el proyecto, que cambió desde entonces: ${e.message}`)
    throw e
  }
  const resolve = (pid: string, status: 'accepted' | 'rejected') => steady(async () => {
    const { projectId, patch, status: now } = await proposalById(pid)
    // one already applied, or resolved, is not asked about again: that is told below
    const asks = status === 'accepted' && now === 'open' && appliedIn(await history(projectId), pid) === undefined
    return noted(pid, status, asks ? await vetted(projectId, patch, true).catch(misfit) : '')
  })
  const noted = (pid: string, status: 'accepted' | 'rejected', basis: string) => using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:resolve`, async () => {
    const prop = await proposalById(pid)
    if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
    // accepted before, and the lab stopped before noting it: it is noted now, and never applied over what came after
    // one that cannot be read shows no save, which does not keep its proposal from being rejected
    const done = await history(prop.projectId).then((saves) => appliedIn(saves, pid), (e) => { if (status === 'accepted') throw e; return undefined })
    const project = done !== undefined ? await get(prop.projectId) : status === 'accepted'
      ? await applyProposalPatch(prop.projectId, prop.patch, { author: prop.author, message: prop.title, proposal: pid }, basis).catch(misfit)
      : undefined
    const resolved = await mutateProposals(prop.projectId, (all) => {
      const x = all.find((y) => y.id === pid)!
      Object.assign(x, { status: done === undefined ? status : 'accepted', resolvedAt: new Date().toISOString(), appliedRev: done ?? project?.rev })
      return { ...x }
    })
    bus?.emit(`proposal:${resolved.status}`, { ...resolved, rev: project?.rev })
    if (resolved.status !== status) throw new HttpError(409, `proposal already ${resolved.status}`)
    return { proposal: resolved, project }
  }))

  const history = historyOf(readOnly)
  // `using` is a lock, and writes nothing itself
  const reads = { root, get, exists, list, snapshot, proposals, proposalById, dir, using, companion, trashed: trash.list }
  const writes = { create, save, update, repair, restore, propose, applyUndrawn, resolve, remove, recover, erase, createItalic, link }
  return { ...reads, ...(readOnly ? refusing(writes) : writes), readOnly, history, reader: { ...reads, ...refusing(writes), readOnly: true, history: historyOf(true) } }
}

export type Store = ReturnType<typeof createStore>['reader']
