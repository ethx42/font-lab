import { resolve, sep } from 'node:path'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import type { Project } from '@lab/engine'
import type { Agents } from './agent'
import { readBuilt } from './builds'
import { CORS_ORIGINS, READONLY } from './config'
import { changed, hasChanged, watch } from './disk'
import { HttpError, Unopenable, badRequest, notFound, readOnly as readOnlyError, unsaved } from './errors'
import { MARK, markIn, withBasis, withMark } from './mark'
import type { Lab } from './lab'
import { STARTS, failure, fitness, fromPiece, startOf } from '@lab/lettering'
import { RepairBody, mountLettering, parse } from './lettering/routes'
import { LETTERING_TOOL_SPECS } from './lettering/specs'
import { checkComposition, letteringOf } from './lettering/store'
import { checkProject } from './gate'
import { parseLocation } from './preview'
import { renderPng } from './ir'
import { BriefPatch, Family, ProposalPatchSchema, TOOL_SPECS, effectOf, type ToolSpec } from './specs'
import { validId } from './store'
import { runTool, specimen, toolList, type Mode } from './tools'

const body = async <T = Record<string, unknown>>(c: Context): Promise<T> => (await c.req.json().catch(() => ({}))) as T

const ProposalBody = z.object({ author: z.string().default('agent:claude'), title: z.string().min(1), rationale: z.string().default(''), patch: ProposalPatchSchema })

const parseJsonParam = (raw: string | undefined, what: string) => {
  if (!raw) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    throw badRequest(`${what} must be JSON`)
  }
}

/** Read-only mode allow-list (deny by default): POSTs that only compute, and tools that neither write the project nor the build dir. */
const READ_ONLY_POST = /^\/api\/projects\/[^/]+\/(preview|lettering\/render)$/
const READ_ONLY_TOOLS = new Set(Object.entries<ToolSpec>({ ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }).filter(([, spec]) => effectOf(spec) === 'reads').map(([name]) => name))
const onlyReads = (c: Context) => SAFE_METHODS.has(c.req.method) || READ_ONLY_POST.test(c.req.path) || READ_ONLY_TOOLS.has(c.req.path.match(/^\/api\/tools\/([^/]+)$/)?.[1] ?? '')
/** Release files (specimen.html embeds the family name) are served same-origin with the dashboard: no script at all. */
const FILES_CSP = "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'none'; base-uri 'none'"
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
/** The most that a request with a key may carry: all of it is read before its route sees it. The drawings of a whole alphabet fit. */
const KEYED_BODY = 16 * 1024 * 1024
/** API requests slower than this are logged. */
const SLOW_MS = 2000
/** Request text in a log line: control characters escaped and the length capped, so a request cannot forge lines or send terminal escapes. */
const logSafe = (s: string) => s.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, encodeURIComponent).slice(0, 200)
/** Cloudflare quick tunnel to the Vite dev server: the public read-only demo. */
const TUNNEL = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/

/** Before the id of a typeface that cannot be opened, in the list of a page that does not ask for them. No id begins with it. */
const SHUT = '~'
const idOf = (c: Context) => { const id = c.req.param('id')!; return id.startsWith(SHUT) ? id.slice(1) : id }

export const createApp = (given: Lab & { agents: Agents }, opts: { readOnly?: boolean } = {}) => {
  // read-only when either says so; what is asked through here then reaches a store that writes nothing, in the routes and in the tools
  const readOnly = (opts.readOnly ?? READONLY) || given.store.readOnly
  const lab = readOnly ? { ...given, store: given.reader } : given
  const { store } = lab
  const app = new Hono()

  // one line per failed (5xx) or slow API request, never bodies; the event stream stays open by design
  app.use('/api/*', async (c, next) => {
    const t0 = performance.now()
    await next()
    const ms = Math.round(performance.now() - t0), { status } = c.res
    c.header('X-Lab-Run', lab.calls.run)
    if (c.req.path === '/api/events' || (status < 500 && ms <= SLOW_MS)) return
    console[status >= 500 ? 'error' : 'warn'](`[font-lab] ${logSafe(c.req.method)} ${logSafe(new URL(c.req.url).pathname)} ${status} ${ms} ms`)
  })

  app.use('*', cors({ origin: CORS_ORIGINS, exposeHeaders: ['X-Preview-Key', 'X-Preview-Ms', 'X-Preview-Cache', MARK], maxAge: 600 }))

  // CSRF: no auth, so non-GET requests must be JSON (forces a CORS preflight) and come from no browser or an allowed origin
  app.use('*', async (c, next) => {
    if (SAFE_METHODS.has(c.req.method)) return next()
    const origin = c.req.header('origin')
    if (origin !== undefined && !CORS_ORIGINS.includes(origin) && !(readOnly && TUNNEL.test(origin))) throw new HttpError(403, 'Origin not allowed')
    if (c.req.header('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new HttpError(415, 'Content-Type must be application/json')
    return next()
  })

  app.use('*', async (c, next) => {
    if (!readOnly || onlyReads(c)) return next()
    throw readOnlyError()
  })

  // a request with a key is done once, however many times it is sent (calls.ts). In the read-only demo there is nothing to do twice
  /** Whoever gave up is not told what happened later. One with a key may ask for its answer again, so its work goes on. */
  const askerOf = (c: Context) => (keyOf(c) ? undefined : c.req.raw.signal)
  const keyOf = (c: Context) => (readOnly || SAFE_METHODS.has(c.req.method) ? undefined : c.req.header('idempotency-key'))
  const small = bodyLimit({ maxSize: KEYED_BODY, onError: () => { throw badRequest('Request body too large') } })
  app.use('/api/*', (c, next) => (keyOf(c) ? small(c, next) : next()))
  app.use('/api/*', async (c, next) => {
    const key = keyOf(c)
    if (!key) return void (await watch(next))
    if (key.length > 200) throw badRequest('Idempotency-Key: up to 200 characters')
    // read once, for here and for the route: a copy of a request is slow. So a route reads `c.req`, never `c.req.raw`.
    // Only a request that did not say its size is copied, because a route with a limit of its own counts it again
    const sized = c.req.header('content-length') !== undefined && c.req.header('transfer-encoding') === undefined
    const sent = await (sized ? c.req : c.req.raw.clone()).arrayBuffer()
    // hashed: what is remembered of a key is small, however long its route
    const { pathname, search } = new URL(c.req.url), print = `${Bun.hash(`${c.req.method} ${pathname}${search}`)} ${Bun.hash(sent)}`
    let first = false
    const { status, headers, bytes, before } = await lab.calls.once(key, print, c.req.header('x-lab-run'), async () => {
      first = true
      await next()
      // what was said about the answer goes with it; who may read it is said anew to each that asks
      return { status: c.res.status, headers: [...c.res.headers].filter(([k]) => !/^(access-control-|vary$)/.test(k)), bytes: new Uint8Array(await c.res.clone().arrayBuffer()) }
    })
    if (!first) return new Response(bytes, { status, headers: [...headers, ...(before ? [['Idempotent-Replayed', '1'] as [string, string]] : [])] })
  })

  app.onError((err, c) => {
    // some of its work may still be going on, so it is not one that left nothing
    if (err instanceof HttpError && err.extra.unended) changed()
    const told = (e: HttpError) => c.json({ ...(e.what ? failure(e.message, e.what, hasChanged()) : { error: e.message }), ...e.extra }, e.status)
    if (err instanceof HttpError) return told(err)
    console.error(err)
    const why = unsaved(err, store.root, hasChanged(), onlyReads(c))
    if (why) return told(why)
    // raw exception text can carry server paths: details stay in the server log
    return c.json({ error: 'Internal server error (see the server log)' }, 500)
  })

  app.get('/api/health', (c) => c.json({ ok: true, readOnly, preview: lab.fast.busy ? 'busy' : 'idle', batch: lab.batch.busy ? 'busy' : 'idle' }))

  // ---- projects ---------------------------------------------------------------------------
  /**
   * With `?all=1`, every typeface as it is, those that cannot be opened with their `trouble`.
   * A page that does not ask for them would open the first one, or the last it had, and take the refusal for a lab that is not there. For that page they come last and under another id,
   * which it has never opened: its menu shows them, and choosing one says why it does not open. With none that opens there is no list it could start from.
   */
  app.get('/api/projects', async (c) => {
    const all = await store.list(), [good, bad] = [all.filter((p) => !p.trouble), all.filter((p) => p.trouble)]
    if (c.req.query('all') === '1') return c.json(all)
    return c.json(good.length ? [...good, ...bad.map((p) => ({ ...p, id: `${SHUT}${p.id}`, family: `${p.family} (no se puede abrir)` }))] : [])
  })

  /** The letters of a piece as a new typeface: it must pass the fitness report, and the piece is only read. */
  app.post('/api/projects/from-piece', async (c) => {
    const { family, composition } = await body<{ family?: string; composition?: unknown }>(c)
    const name = Family.safeParse(family?.trim()), piece = checkComposition(composition)
    if (!name.success) throw badRequest(`family: ${z.prettifyError(name.error)}`)
    const report = fitness(piece)
    if (typeof report === 'string') throw new HttpError(422, report)
    if (report.verdict === 'no') throw new HttpError(422, `Todavía no: ${report.checks.filter((k) => k.status === 'falla').map((k) => k.detail).join(' ')}`)
    return c.json(await store.create(name.data, undefined, (id, fam) => fromPiece(piece, id, fam) as Project, `Nacida de la pieza «${piece.name}»`), 201)
  })

  app.get('/api/starts', (c) => c.json(STARTS.map(({ make, ...start }) => { const p = make(start.id, start.label); return { ...start, library: p.library ?? 'sans', axes: p.axes, masters: p.masters.map((m) => m.id) } })))

  /** A starting point as it would be born, with nothing created. */
  app.get('/api/starts/:id/render.png', async (c) => {
    const start = startOf(c.req.param('id'))
    if (!start) throw notFound(`starting point "${c.req.param('id')}"`)
    const p = start.make(start.id, start.label)
    const png = await renderPng(p, { text: (c.req.query('text') || 'Hamburgo 27').slice(0, 60), size: 90, maxWidth: 1200, rows: [{ label: start.label, location: Object.fromEntries(p.axes.map((a) => [a.tag, a.default])) }] })
    return c.body(png, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' })
  })

  app.post('/api/projects', async (c) => {
    const { family, id, start: from = 'neutra', brief, author = 'designer' } = await body<{ family?: string; id?: string; start?: string; brief?: unknown; author?: string }>(c)
    const start = startOf(from), parsed = Family.safeParse(family?.trim()), wants = BriefPatch.optional().safeParse(brief)
    if (!start) throw badRequest(`start: "${from}" is not one of ${STARTS.map((s) => s.id).join(', ')}`)
    if (!parsed.success) throw badRequest(`family: ${z.prettifyError(parsed.error)}`)
    if (typeof author !== 'string' || !author || author.length > 80) throw badRequest('author: a short name')
    if (!wants.success) throw badRequest(`brief: ${z.prettifyError(wants.error)}`)
    const make = (pid: string, name: string) => { const p = start.make(pid, name); return { ...p, brief: { ...p.brief, ...((start.use === 'titular' || start.use === 'experimental') && { intent: start.use }), ...wants.data } } }
    return c.json(await store.create(parsed.data, id, make, `Empieza en ${start.label}`, author), 201)
  })

  app.get('/api/projects/:id', async (c) => { const p = await store.get(idOf(c)); return withMark(c, p, p) })

  app.put('/api/projects/:id', async (c) => {
    const { project, author = 'designer', message = 'Edit', basedOn } = await body<{ project?: Project; author?: string; message?: string; basedOn?: unknown }>(c)
    if (!project || typeof project.rev !== 'number') throw badRequest('body must be {project, author, message} with project.rev')
    if (project.id !== c.req.param('id')) throw badRequest('project.id does not match the URL')
    const saved = await withBasis(markIn(basedOn), (mark) => store.save(project, { author, message }, mark))
    return withMark(c, saved, saved)
  })

  /** A typeface whose file is damaged or lost goes on from a good revision. For the designer: no agent tool reaches it. */
  app.post('/api/projects/:id/repair', async (c) => { const done = await store.repair(c.req.param('id'), await parse(c, RepairBody)); return withMark(c, done, done.project) })

  /** The italic of an upright family, as a new project tied to it. For the designer: no agent tool reaches it. */
  app.post('/api/projects/:id/italic', async (c) => c.json(await store.createItalic(c.req.param('id')), 201))
  /** Ties two families that already exist as upright and italic. */
  app.post('/api/projects/:id/pair', async (c) => {
    const { with: other } = await body<{ with?: string }>(c)
    if (typeof other !== 'string' || !validId(other)) throw badRequest('with: a project id')
    return c.json(await store.link(c.req.param('id'), other))
  })

  /** To the bin (projects/_papelera), whole. For the designer: no agent tool reaches it. */
  app.delete('/api/projects/:id', async (c) => {
    const gone = await store.remove(idOf(c))
    for (const run of lab.agents.list()) if (run.projectId === gone.id && run.status === 'running') lab.agents.stop(run.id)
    return c.json(gone)
  })
  /** Pieces of other projects that use its letters: they stay without them if it goes. */
  app.get('/api/projects/:id/uses', async (c) => { const id = idOf(c); await store.exists(id); return c.json({ usedBy: await letteringOf(lab).usersOf(id) }) })
  app.get('/api/trash', async (c) => {
    if (readOnly) throw readOnlyError()
    return c.json(await store.trashed())
  })
  /** Pieces that would never get its letters back. None when another project has its id now: they draw with that one. */
  app.get('/api/trash/:entry/uses', async (c) => {
    if (readOnly) throw readOnlyError()
    const entry = c.req.param('entry'), gone = (await store.trashed()).find((e) => e.entry === entry)
    if (!gone) throw notFound(`trash entry "${entry}"`)
    return c.json({ usedBy: (await store.list()).some((p) => p.id === gone.id) ? [] : await letteringOf(lab).usersOf(gone.id) })
  })
  /** Erases one deleted project from the disk. For the designer, like the bin itself. */
  app.delete('/api/trash/:entry', async (c) => c.json(await store.erase(c.req.param('entry'))))
  /** One that cannot be opened is back all the same, as it was. */
  app.post('/api/trash/:entry/restore', async (c) => {
    const id = await store.bringBack(c.req.param('entry'))
    return c.json(await store.get(id).catch((e) => { if (e instanceof Unopenable) return { id, trouble: e.trouble }; throw e }))
  })

  app.get('/api/projects/:id/history', async (c) => c.json(await store.history(c.req.param('id'))))
  app.get('/api/projects/:id/history/:rev', async (c) => { const save = await store.snapshot(c.req.param('id'), Number(c.req.param('rev'))); return withMark(c, save, save?.project) })

  app.post('/api/projects/:id/restore', async (c) => {
    const { rev, author, basedOn } = await body<{ rev?: number; author?: string; basedOn?: unknown }>(c)
    if (!Number.isInteger(rev)) throw badRequest('rev (integer) is required')
    const restored = await withBasis(markIn(basedOn), (mark) => store.restore(c.req.param('id'), rev!, author, mark))
    return withMark(c, restored, restored)
  })

  // ---- fonts ------------------------------------------------------------------------------
  /** Real TTF of any design location for FontFace. Body: {location, project?} (project = unsaved state to preview). */
  app.post('/api/projects/:id/preview', async (c) => {
    const t0 = performance.now()
    const id = c.req.param('id')
    const b = await body<{ location?: unknown; project?: Project }>(c)
    const draft = b.project?.id === id ? checkProject(b.project) : undefined
    // read-only demo: unsaved shapes may be previewed, client feature code is never compiled
    const p = !draft ? await store.get(id) : readOnly ? { ...draft, features: (await store.get(id)).features } : draft
    const { ttf, key, cached } = await lab.preview.get(p, parseLocation(p, b.location), c.req.raw.signal)
    return c.body(ttf, 200, {
      'Content-Type': 'font/ttf',
      'Cache-Control': 'no-store',
      'X-Preview-Key': key,
      'X-Preview-Cache': cached ? 'hit' : 'miss',
      'X-Preview-Ms': String(Math.round(performance.now() - t0)),
    })
  })

  // the `Idempotency-Key` of the request is its name for a stop. One that was stopped is an answer, `{stopped: true, message, release?, kept?}`, and not a failure: whoever waits asked for it
  for (const work of ['release', 'qa'] as const) {
    /** Body: {wait?}. With `wait: false` it answers once the work has begun, 202, and `/work` tells how it goes: a browser has few lines with the lab, and this takes minutes. */
    app.post(`/api/projects/:id/${work}`, async (c) => {
      const wait = (await body<{ wait?: unknown } | null>(c))?.wait, { id } = await store.get(c.req.param('id')), key = c.req.header('idempotency-key')
      const done = lab.releaser[work](id, key)
      if (wait !== false) return c.json(await done.catch((e) => { if (e instanceof HttpError && e.extra.stopped) return { message: e.message, ...e.extra }; throw e }))
      done.catch((e) => { if (!(e instanceof HttpError)) console.error(e) })
      return c.json({ begun: true }, 202)
    })
    /** Body: {key, wait?}. It ends that work alone, and answers `{stopped, message, release?}` once it is over; with `wait: false`, `{asked}` at once: false when the lab does not have it, or not yet. For the designer: no agent tool reaches it. */
    app.post(`/api/projects/:id/${work}/stop`, async (c) => {
      const { key, wait } = await body<{ key?: unknown; wait?: unknown }>(c), id = c.req.param('id')
      if (typeof key !== 'string' || !key) throw badRequest(`key: the Idempotency-Key that the ${work} was asked with`)
      return c.json(wait === false ? { asked: await lab.releaser.order(work, id, key) } : await lab.releaser.stop(work, id, key))
    })
  }

  /** The releases and QA of a typeface as they are now, whoever asked for them: `{release, qa}`, each with what is `running` (its `key` stops it), how the `last` ended and the `result` there is. `work:changed` says when to ask again. */
  app.get('/api/projects/:id/work', async (c) => {
    const { id } = await store.get(c.req.param('id'))
    return c.json(await lab.releaser.tell(id))
  })

  /** PNG via the engine (no compile). Query: text, size, location | locations (a;b;c or JSON array), params (JSON), master, proposal, width. */
  app.get('/api/projects/:id/render.png', async (c) => {
    const q = c.req.query()
    const locations = q.locations
      ? q.locations.trim().startsWith('[') ? parseJsonParam(q.locations, 'locations') : q.locations.split(';')
      : q.location !== undefined ? [q.location] : undefined
    const { png } = await specimen(lab, c.req.param('id'), {
      text: q.text,
      size: q.size ? Number(q.size) : undefined,
      locations,
      params: parseJsonParam(q.params, 'params'),
      master: q.master,
      proposalId: q.proposal,
      maxWidth: q.width ? Math.min(4000, Number(q.width)) : undefined,
    })
    return c.body(png, 200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' })
  })

  // ---- proposals --------------------------------------------------------------------------
  app.get('/api/projects/:id/proposals', async (c) => {
    const status = c.req.query('status')
    return c.json((await store.proposals(c.req.param('id'))).filter((x) => !status || x.status === status).reverse())
  })

  app.post('/api/projects/:id/proposals', async (c) => {
    const parsed = ProposalBody.safeParse(await body(c))
    if (!parsed.success) throw badRequest(z.prettifyError(parsed.error))
    const id = c.req.param('id'), rev = parsed.data.patch?.restore
    // nobody could accept one of a save that cannot be used
    if (rev !== undefined) await store.snapshot(id, rev, { use: true })
    return c.json(await store.propose(id, parsed.data as Parameters<typeof store.propose>[1], askerOf(c)), 201)
  })

  app.post('/api/proposals/:pid/accept', async (c) => {
    const done = await withBasis(markIn((await body(c)).basedOn), (mark) => store.resolve(c.req.param('pid'), 'accepted', mark, askerOf(c)))
    return withMark(c, done, done.project)
  })
  app.post('/api/proposals/:pid/reject', async (c) => c.json(await store.resolve(c.req.param('pid'), 'rejected', undefined, askerOf(c))))

  // ---- lettering (one-off compositions: projects/<id>/lettering/) ---------------------------
  mountLettering(app, lab)

  // ---- tools (shared registry: MCP server + in-app agent) ---------------------------------
  app.get('/api/tools', (c) => c.json(toolList()))

  /** Body: {projectId, input, mode?, author?}. mode/author are set by the caller's config, not by the model; `auto` needs the opt-in of the server (runTool). */
  app.post('/api/tools/:name', async (c) => {
    const b = await body<{ projectId?: string; input?: unknown; mode?: Mode; author?: string }>(c)
    if (!b.projectId) throw badRequest('projectId is required')
    return c.json(await runTool({ lab, projectId: b.projectId, mode: b.mode === 'auto' ? 'auto' : 'propose', author: b.author ?? 'agent:claude-code' }, c.req.param('name'), b.input))
  })

  // ---- in-app agent -----------------------------------------------------------------------
  app.get('/api/agent/status', async (c) => c.json(await lab.agents.status()))
  app.post('/api/agent/run', async (c) => c.json(await lab.agents.start(await body(c)), 202))
  app.get('/api/agent/runs', (c) => c.json(lab.agents.list()))
  app.get('/api/agent/runs/:runId', (c) => c.json(lab.agents.get(c.req.param('runId'))))
  app.post('/api/agent/runs/:runId/stop', (c) => c.json(lab.agents.stop(c.req.param('runId'))))

  // ---- events -----------------------------------------------------------------------------
  app.get('/api/events', (c) =>
    streamSSE(c, async (stream) => {
      let seq = 0
      const unsubscribe = lab.bus.subscribe((e) => void stream.writeSSE({ event: e.event, data: JSON.stringify(e.data), id: String(++seq) }).catch(() => {}))
      stream.onAbort(unsubscribe)
      lab.bus.closed.addEventListener('abort', () => void stream.close(), { once: true })
      await stream.writeSSE({ event: 'hello', data: JSON.stringify({ at: new Date().toISOString() }) })
      while (!stream.aborted && !stream.closed) {
        await stream.sleep(15_000)
        if (!stream.aborted && !stream.closed) await stream.writeSSE({ event: 'ping', data: '{}' }).catch(() => {})
      }
      unsubscribe()
    }),
  )

  // ---- release files ----------------------------------------------------------------------
  app.get('/files/:id/build/*', async (c) => {
    const id = c.req.param('id')
    if (!validId(id)) throw notFound('file')
    const base = resolve(store.dir(id), 'build')
    const rel = decodeURIComponent(new URL(c.req.url).pathname.split('/build/').slice(1).join('/build/'))
    const full = resolve(base, rel)
    // whole and not as a stream: with one, Bun 1.3.10 stops listening to the processes that draw, and the next release never answers
    const bytes = full.startsWith(base + sep) ? await readBuilt(store.dir(id), full.slice(base.length + 1)) : undefined
    if (!bytes) throw notFound('file')
    return new Response(bytes, { headers: { 'Content-Type': Bun.file(full).type, 'Cache-Control': 'no-cache', 'Content-Security-Policy': FILES_CSP, 'X-Content-Type-Options': 'nosniff' } })
  })

  return app
}
