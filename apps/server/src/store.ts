import { readdir, rm, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isItalic, isStatic, italicOf, italicProblem, newProject, wholePlaces, type Project } from '@lab/engine'
import type { Bus } from './events'
import { mending, putAway } from './builds'
import { HttpError, Unopenable, abandoned, notFound, refusing, unnoted, unsaved, unlisted } from './errors'
import { answerFor, aside, changed, listed, readBytes, readJson, setAside, writeJson, writeWhole } from './disk'
import { checkProject } from './gate'
import { Replaced, appliedIn, readHistory, replace, type Basis, type HistoryEntry } from './history'
import { applyPatch, redraws, type Proposal, type ProposalPatch } from './patch'
import { namesIn } from './names'
import { glance, isThere, mend, open, openSave, typefaceIn, type Purpose, type Told } from './repair'
import { insist, pairAt, trashOf, type Half, type Move, type Pair, type TrashEntry } from './trash'

export type { HistoryEntry }
export type Snapshot = HistoryEntry & { project: Project }
/** `proposal`: the id of the one this save applies. `recovers`: the revision it brings back, `at` that very moment. */
export type SaveMeta = { author: string; message: string; proposal?: string; at?: string; recovers?: number }

const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
export const validId = (id: string) => ID.test(id)
const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'font'

/** What a client says of the document it changes, when it may say nothing. */
export const madeOn = (mark?: string | null): Exclude<Basis, { damaged: string }> => (mark === undefined ? { unsaid: true } : { mark })

/**
 * What a change that somebody proposes has to pass, asked with no document held: whoever draws goes on saving meanwhile. The designer's own saves and restores are not asked about.
 * `basis`: all that the answer depends on, '' when the change cannot alter it; worked out inside a save, so cheap. `check` throws when it does not pass. `accepting`: the designer reads why.
 */
export type Vet = { basis: (from: Project, to: Project) => string; check: (from: Project, to: Project, accepting: boolean, until?: number) => Promise<void> }
/** Whoever changes a document asks first about `to`, with no lock held: nobody waits for the answer but them. */
class Unasked extends Error { constructor(readonly basis: string, readonly from: Project, readonly to: Project) { super('to be checked first') } }
/** The longest that the page waits for the checks (ms): it gives up at 15 s, whatever it asked for. */
const CHECKING = 11_000

const releasing = () => new HttpError(409, 'Hay un release o una revisión de QA en marcha en este proyecto. Espera a que termine y bórralo después.')

/** A lab that cannot list its typefaces is not an empty one: nothing is listed and no id is given out. */
const UNLISTED = 'The projects folder cannot be read, so no typeface can be listed or created without risking one that is in it. Check that the server may read that folder, then try again.'

/** `readOnly`: the public demo, which has no way of writing, and where reading a history writes nothing. `reader` is the same store for an app that is read-only over a lab that is not. */
export const createStore = (root: string, bus?: Bus, readOnly = false, vet?: Vet) => {
  answerFor(root)
  // ---- what is under way, for whoever closes the lab -------------------------------------
  const work = new Map<Promise<unknown>, string>()
  /** Every change goes through here, with the locks it takes: a release, a save, a deletion. `what` it is of. */
  const under = <T>(what: string, run: Promise<T>): Promise<T> => {
    const over = run.catch(() => {}).then(() => { work.delete(over) })
    work.set(over, what)
    return run
  }
  /** Once nothing is under way, or `ms` later: what is left by then. */
  const settled = async (ms: number): Promise<string[]> => {
    const late = AbortSignal.timeout(ms), { promise, resolve } = Promise.withResolvers<void>()
    late.addEventListener('abort', () => resolve())
    while (work.size && !late.aborted) await Promise.race([Promise.all(work.keys()), promise])
    return [...new Set(work.values())]
  }

  const locks = new Map<string, Promise<unknown>>()
  const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
    const run = (locks.get(key) ?? Promise.resolve()).then(fn)
    locks.set(key, run.catch(() => {}))
    return under(key.trim(), run)
  }
  /** Deletes of a typeface, and restores and erases of an entry, each in the order it was asked for: one that waits for a held folder has no other lock, and nobody who came later goes before it. */
  const inOrder = <T>(what: string, fn: () => Promise<T>) => withLock(`${what} `, fn)
  const trash = trashOf(root, under)
  const dir = (id: string) => join(root, id)
  const projectFile = (id: string) => join(dir(id), 'project.json')

  const look = async (id: string) => (validId(id) ? open(typefaceIn(dir(id))) : null)
  /** One whose file cannot be opened says why: it is never taken for one that is not there. */
  const get = async (id: string): Promise<Project> => (await look(id)) ?? Promise.reject(notFound(`project "${id}"`))
  const exists = async (id: string) => { if (!(await isThere(look(id)))) throw notFound(`project "${id}"`) }

  // ---- who is writing in a project's folder ----------------------------------------------
  const busy = new Map<string, Set<{ done: Promise<unknown>; long: boolean }>>(), leaving = new Set<string>()
  /** Every write into a project's folder goes through here, so that deleting it waits (or, for a build, refuses) and nothing brings the folder back. */
  const using = <T>(id: string, fn: () => Promise<T>, long = false): Promise<T> => under(id, use(id, fn, long))
  const use = async <T>(id: string, fn: () => Promise<T>, long: boolean): Promise<T> => {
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

  /** Every typeface there is. One with `trouble` cannot be opened, and what is said of it is the last that can be read. */
  const list = async () => {
    const ids = await namesIn(root, UNLISTED)
    const rows = await Promise.all(ids.filter(validId).map(async (id) => {
      const seen = await glance(look(id))
      if (!seen) return []
      const { content: p, trouble } = seen, pair = await pairOf(id)
      return [{ id: trouble ? id : p!.id, family: p?.meta.family ?? seen.title ?? id, rev: p?.rev ?? 0, updatedAt: p?.updatedAt, ...(pair && { pair }), ...(p && isItalic(p) && { italic: true }), ...(p && isStatic(p) && { fixed: true }), ...(trouble && { trouble }) }]
    }))
    return rows.flat()
  }

  /** Read as the file is, places whole too: the two are compared to know whether they say the same. */
  const kept = { of: (save: Partial<Snapshot> | null) => save?.project && wholePlaces(save.project), as: (project: Project) => ({ project }) }
  /** Every save of a typeface, the first one too. */
  const write = (id: string, basedOn: Basis, next: (cur: Project | null) => Project | Promise<Project>, meta: SaveMeta, written?: () => void) => replace<Project>({
    folder: join(dir(id), 'history'),
    path: projectFile(id),
    basedOn,
    read: () => look(id),
    kept,
    next,
    entry: (p) => ({ rev: p.rev, author: meta.author, message: meta.message, at: meta.at ?? new Date().toISOString(), ...(meta.proposal && { proposal: meta.proposal }), ...(meta.recovers !== undefined && { recovers: meta.recovers }) }),
    emit: (p, marks) => {
      written?.()
      bus?.emit('project:updated', { id: p.id, rev: p.rev, fixed: isStatic(p), author: meta.author, message: meta.message, ...marks })
    },
  })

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
  /** The other half of the family, when it is in the lab. One that cannot be opened is not an absent one: it throws, and says why. */
  const companion = async (id: string): Promise<{ project: Project; half: Half } | null> => {
    const own = await pairOf(id)
    if (!own) return null
    const others = (await listed(root)).map((f) => f.name).filter((x) => validId(x) && x !== id), pairs = await Promise.all(others.map(pairOf))
    for (const [i, other] of others.entries()) {
      const its = pairs[i], project = its?.id === own.id && its.half !== own.half && (await get(other).catch((e) => { if (e instanceof Unopenable) throw e; return null }))
      if (project) return { project, half: its!.half }
    }
    return null
  }
  const single = async (id: string) => {
    const mate = await companion(id)
    if (mate) throw new HttpError(409, `«${mate.project.meta.family}» ya tiene ${mate.half === 'italic' ? 'cursiva' : 'redonda'}.`, { companion: mate.project.id })
  }
  /**
   * Both or neither. It answers with the way back, for whoever fails after it, and with `done`, for whoever does not.
   * The link that each had is kept beside it before anything changes, so that the way back is a change of name: a disk that has no room for a file has it for that.
   */
  const tie = async (upright: string, italic: string) => {
    const pair = crypto.randomUUID(), tag = pair.slice(0, 8), halves = await Promise.all(([[upright, 'upright'], [italic, 'italic']] as const).map(async ([id, half]) => ({ id, half, path: pairFile(id), kept: `pair.json.${tag}.antes`, was: await readBytes(pairFile(id)) })))
    const done = async () => { for (const h of halves) await rm(join(dir(h.id), h.kept), { force: true }).catch(() => {}) }
    const undo = async (why: unknown) => {
      const lost: string[] = []
      await aside(async () => {
        for (const h of halves) {
          const { was } = h, kept = join(dir(h.id), h.kept)
          if (!was) await rm(h.path, { force: true }).catch(() => {})
          // it may not have come to change
          else if (await readBytes(h.path).then((now) => !!now && Bun.deepEquals([...now], [...was]), () => false)) await rm(kept, { force: true }).catch(() => {})
          else await setAside(kept, h.path).catch(() => lost.push(`${h.id}/${h.kept}`))
        }
      })
      if (!lost.length) return why
      changed()
      return new HttpError(500, `${unsaved(why, root)?.message ?? 'No se guardó.'} Tampoco se pudo reponer el enlace que había antes entre una redonda y su cursiva. Está en ${lost.map((f) => `«${f}»`).join(' y ')}, dentro de la carpeta de proyectos: para recuperarlo, cambia el nombre de ese archivo a «pair.json».`, 'saved-in-part')
    }
    try {
      await aside(async () => { for (const h of halves) if (h.was) await writeWhole(join(dir(h.id), h.kept), h.was) })
    } catch (e) {
      await done()
      throw e
    }
    try {
      await aside(async () => { for (const h of halves) await writeJson(h.path, { id: pair, half: h.half } satisfies Pair) })
    } catch (e) {
      throw await undo(e)
    }
    return { undo, done }
  }

  // one at a time: two families of the same name must not take the same free id
  const create = (family: string, id?: string, make: (id: string, family: string) => Project = newProject, message = 'Created', author = 'designer') => withLock(' create', () => born(family, id, make, { author, message }))
  const born = async (family: string, id: string | undefined, make: (id: string, family: string) => Project, meta: SaveMeta, before?: (id: string) => ReturnType<typeof tie>) => {
    const base = id ?? slug(family)
    if (!validId(base)) throw new HttpError(400, `invalid project id "${base}"`)
    const free = await freeId(base)
    const made = checkProject(make(free, family))
    // one the lab could not open would be written and never seen again
    if (!validId(made.id)) throw new HttpError(400, `invalid project id "${made.id}"`)
    let written = false, tied: Awaited<ReturnType<typeof tie>> | undefined
    try {
      tied = await before?.(free)
      const born = await write(made.id, { mark: null }, () => made, meta, () => { written = true })
      await tied?.done()
      return born
    } catch (e) {
      if (written) {
        await tied?.done()
        throw e
      }
      const why = tied ? await tied.undo(e) : e
      await unborn(made)
      throw why
    }
  }
  /** What a typeface that could not be made leaves would keep its id from the next one. Only what making it writes goes, and a folder with anything else in it stays. */
  const unborn = async ({ id, rev }: Project) => {
    if ((await readdir(dir(id)).catch(() => ['project.json'])).includes('project.json')) return
    const history = join(dir(id), 'history')
    await rm(join(history, `${rev}.json`), { force: true }).then(() => rmdir(history)).catch(() => {})
    await rmdir(dir(id)).catch(() => {})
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
    await (await tie(upright.id, italic.id)).done()
    changed()
    bus?.emit('project:paired', { upright: upright.id, italic: italic.id })
    return { upright: upright.id, italic: italic.id }
  })))

  /** Move a project to the bin, whole. Never erases. Whoever writes in it is waited for with no lock: one that never ends keeps nobody else from creating or bringing back another. */
  const remove = (id: string) => inOrder(id, () => insist(async (move) => {
    for (;;) {
      const left = await putIn(id, move)
      if ('gone' in left) return left.gone
      await Promise.all(left.jobs)
    }
  }))
  /** In the bin, or who is writing in it still. */
  const putIn = (id: string, move: Move) => withLock(' create', async (): Promise<{ gone: TrashEntry } | { jobs: Promise<unknown>[] }> => {
    await exists(id)
    const jobs = [...(busy.get(id) ?? [])]
    if (jobs.some((j) => j.long)) throw releasing()
    if (jobs.length) return { jobs: jobs.map((j) => j.done) }
    // nothing awaits between the last check and this: no write can slip in
    leaving.add(id)
    try {
      // another lab on this folder has no turn here
      const gone = await putAway(dir(id), () => trash.put(id, move))
      if (gone === 'busy') throw releasing()
      bus?.emit('project:deleted', gone)
      return { gone }
    } finally {
      leaving.delete(id)
    }
  })
  /** One at a time with the restores: an entry either comes back or goes. Once it is out of the list nobody waits for its files but whoever asked. */
  const erase = (entry: string) => under(entry, inOrder(entry, () => insist((move) => withLock(' create', () => trash.erase(entry, move)))).then(({ rest }) => rest()))
  /** Bring a project back under its own id; under a free one when a project has it, which happened before the bin held them. */
  const bringBack = (entry: string) => inOrder(entry, () => {
    const take = trash.take(entry, (id) => freeId(id, true))
    return insist((move) => withLock(' create', async () => {
      const back = await take(move)
      bus?.emit('project:restored', { entry, id: back.id, family: back.family, rev: back.rev })
      return back.id
    }))
  })
  const recover = async (entry: string) => get(await bringBack(entry))

  /** For the designer, and no tool reaches it: a typeface whose file is damaged or lost goes on from its last good revision, or from the one chosen, as a new one. */
  const repair = (id: string, told: Told) => using(id, () => withLock(id, () => mending(dir(id), async () => {
    const { document: project, from, kept } = await mend(typefaceIn(dir(id)), told, ({ content, rev, basedOn, meta, written }) =>
      write(id, basedOn, () => ({ ...content, id, rev, updatedAt: meta.at }), meta, written))
    // whoever did not have it in its list asks for the list again
    bus?.emit('project:restored', { id, family: project.meta.family, rev: project.rev })
    return { project, from, kept }
  })))

  const there = (cur: Project | null, id: string) => { if (!cur) throw notFound(`project "${id}"`); return cur }
  /** Apply `fn` to the project as it is by then and store it as a new rev: whoever accepts, restores, or changes it in auto mode. */
  const update = (id: string, fn: (p: Project) => Project | Promise<Project>, meta: SaveMeta, basedOn: Basis = { unsaid: true }) =>
    using(id, () => withLock(id, () => write(id, basedOn, async (cur) => {
      const p = there(cur, id)
      return checkProject({ ...(await fn(p)), id, rev: p.rev + 1, updatedAt: new Date().toISOString() })
    }, meta)))

  /** Optimistic save: `project.rev` must equal the stored rev and `mark` be that of the stored document, else 409. Without a mark, the history is asked (see `Basis`). */
  const save = (project: Project, meta: SaveMeta, mark?: string | null) =>
    using(project.id, () => withLock(project.id, () =>
      write(project.id, { ...madeOn(mark), number: project.rev }, (cur) => ({ ...checkProject(project), rev: there(cur, project.id).rev + 1, updatedAt: new Date().toISOString() }), meta)))

  const historyOf = (readOnly: boolean) => async (id: string): Promise<HistoryEntry[]> => {
    const { rev } = await get(id)
    return readHistory(join(dir(id), 'history'), rev, (fn) => using(id, () => withLock(id, fn)), readOnly)
  }

  const snapshot = async (id: string, rev: number, purpose?: Purpose): Promise<Snapshot> => {
    const found = validId(id) ? await openSave(typefaceIn(dir(id)), rev, purpose) : undefined
    if (!found) throw notFound(`rev ${rev} of "${id}"`)
    return { ...found.save, project: found.content }
  }

  const restore = async (id: string, rev: number, author = 'designer', mark?: string) => {
    const snap = await snapshot(id, rev, { use: true, changing: true })
    return update(id, () => snap.project, { author, message: `Restore rev ${rev}` }, madeOn(mark))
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

  /** What a patch makes of a project. The notices the designer wants as they are belong to no revision: an agent's restore leaves them. */
  const outcomeOf = async (id: string, patch: ProposalPatch, purpose: Purpose) => {
    const back = patch.restore === undefined ? null : (await snapshot(id, patch.restore, purpose)).project
    return (p: Project): Project => (back ? { ...back, accepted: p.accepted } : applyPatch(p, patch))
  }

  /** `asker`: the page that waits for it, as in `resolve`. */
  const propose = async (id: string, input: { author: string; title: string; rationale: string; patch: ProposalPatch }, asker?: AbortSignal) => {
    const p = await get(id)
    // what could not be accepted is refused now, with its reason
    const next = (await outcomeOf(id, input.patch, { use: true }))(p)
    if (vet?.basis(p, next)) await vet.check(p, next, false, asker && performance.now() + CHECKING)
    if (asker?.aborted) throw abandoned()
    const proposal: Proposal = { ...input, id: `${id}~${crypto.randomUUID().slice(0, 8)}`, projectId: id, status: 'open', baseRev: p.rev, createdAt: new Date().toISOString() }
    await mutateProposals(id, (all) => all.push(proposal))
    bus?.emit('proposal:created', proposal)
    return proposal
  }

  const proposalById = async (pid: string) => {
    const projectId = pid.split('~')[0]
    const found = validId(projectId) ? (await proposals(projectId).catch(unlisted(`${projectId}/proposals.json`))).find((x) => x.id === pid) : undefined
    if (!found) throw notFound(`proposal "${pid}"`)
    return found
  }

  /** Does it with what was checked, and checks what it says that was not, until both are the same. */
  const asking = async <T>(accepting: boolean, run: (passed: string) => Promise<T>): Promise<T> => {
    const until = performance.now() + CHECKING
    let passed = ''
    // somebody else has saved something the answer depends on each time it starts again
    for (let tries = 0; tries < 7; tries++) {
      try {
        return await run(passed)
      } catch (e) {
        if (!(e instanceof Unasked)) throw e
        if (tries === 6) break
        await vet!.check(e.from, e.to, accepting, until)
        passed = e.basis
      }
    }
    throw new HttpError(503, 'La tipografía no deja de cambiar mientras se comprueban sus funciones OpenType. No se cambió nada: vuelve a intentarlo en un momento.', 'busy')
  }
  /** Apply a proposal patch onto the latest project as a new rev authored by the proposing agent. `passed`: what the check was made on. */
  const applyProposalPatch = async (id: string, patch: ProposalPatch, meta: SaveMeta, passed: string, basedOn?: Basis, check?: (from: Project, to: Project) => void) => {
    const outcome = await outcomeOf(id, patch, { use: true, changing: true, ...(meta.proposal && { proposal: true }) })
    return update(id, (p) => {
      const next = outcome(p)
      check?.(p, next)
      const basis = vet?.basis(p, next) ?? ''
      if (basis && basis !== passed) throw new Unasked(basis, p, next)
      return next
    }, meta, basedOn)
  }
  /**
   * The same without the designer (auto mode). It says why, and writes nothing, when it would change what is `drawn`, told on the very project it applies to,
   * or when that project is not the one that was saved here last (`replaced`): both are for the designer to see.
   */
  const applyUndrawn = (id: string, patch: ProposalPatch, meta: SaveMeta): Promise<Project | 'drawn' | 'replaced'> => {
    const drawn = new Error('changes what is drawn')
    return asking(false, (passed) => applyProposalPatch(id, patch, meta, passed, undefined, (from, to) => { if (redraws(from, to)) throw drawn })).catch((e) => {
      if (e === drawn) return 'drawn'
      if (e instanceof Replaced) return 'replaced'
      throw e
    })
  }

  /** `mark`: of the typeface as the designer has it in view. `asker`: whoever asked is gone, and was told that it was not done; so it is not, unless it was being written. */
  const resolve = async (pid: string, status: 'accepted' | 'rejected', mark?: string, asker?: AbortSignal) => (await proposalById(pid)) && asking(true, (passed) => using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:resolve`, async () => {
    const stay = () => { if (asker?.aborted) throw abandoned() }
    stay()
    const prop = await proposalById(pid)
    if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
    // accepted before, and the lab stopped before noting it: it is noted now, and never applied over what came after
    // one that cannot be read shows no save, which does not keep its proposal from being rejected
    const done = await history(prop.projectId).then((saves) => appliedIn(saves, pid), (e) => { if (status === 'accepted') throw e; return undefined })
    const project = done !== undefined ? await get(prop.projectId) : status === 'accepted'
      ? await applyProposalPatch(prop.projectId, prop.patch, { author: prop.author, message: prop.title, proposal: pid }, passed, madeOn(mark), stay).catch((e) => {
          if (e instanceof HttpError && e.status === 400) throw new HttpError(409, `La propuesta ya no encaja en el proyecto, que cambió desde entonces: ${e.message}`)
          throw e
        })
      : undefined
    const resolved = await mutateProposals(prop.projectId, (all) => {
      const x = all.find((y) => y.id === pid)!
      Object.assign(x, { status: done === undefined ? status : 'accepted', resolvedAt: new Date().toISOString(), appliedRev: done ?? project?.rev })
      return { ...x }
    }).catch(unnoted(root, prop.projectId, project?.rev))
    bus?.emit(`proposal:${resolved.status}`, { ...resolved, rev: project?.rev })
    if (resolved.status !== status) throw new HttpError(409, `proposal already ${resolved.status}`)
    return { proposal: resolved, project }
  })))

  const history = historyOf(readOnly)
  // `using` is a lock, and writes nothing itself
  const reads = { root, get, exists, list, snapshot, proposals, proposalById, dir, using, under, settled, companion, trashed: trash.list }
  const writes = { create, save, update, restore, propose, applyUndrawn, resolve, remove, bringBack, recover, repair, erase, createItalic, link }
  return { ...reads, ...(readOnly ? refusing(writes) : writes), readOnly, history, reader: { ...reads, ...refusing(writes), readOnly: true, history: historyOf(true) } }
}

export type Store = ReturnType<typeof createStore>['reader']
