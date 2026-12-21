import { resolve, sep } from 'node:path'
import { Hono, type Context } from 'hono'
import { cors } from 'hono/cors'
import { streamSSE } from 'hono/streaming'
import { z } from 'zod'
import type { Project } from '@lab/engine'
import type { Agents } from './agent'
import { CORS_ORIGINS, READONLY } from './config'
import { HttpError, badRequest, notFound, readOnly as readOnlyError } from './errors'
import type { Lab } from './lab'
import { parseLocation } from './preview'
import { ProposalPatchSchema } from './specs'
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
const READ_ONLY_POST = /^\/api\/projects\/[^/]+\/preview$/
const READ_ONLY_TOOLS = new Set(['get_project', 'render_specimen', 'generate_variations', 'run_checks', 'list_history', 'list_proposals'])
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: boolean } = {}) => {
  const { store } = lab
  const readOnly = opts.readOnly ?? READONLY
  const app = new Hono()

  app.use('*', cors({ origin: CORS_ORIGINS, exposeHeaders: ['X-Preview-Key', 'X-Preview-Ms', 'X-Preview-Cache'], maxAge: 600 }))

  app.use('*', async (c, next) => {
    if (!readOnly || SAFE_METHODS.has(c.req.method) || READ_ONLY_POST.test(c.req.path)) return next()
    const tool = c.req.path.match(/^\/api\/tools\/([^/]+)$/)?.[1]
    if (tool && READ_ONLY_TOOLS.has(tool)) return next()
    throw readOnlyError()
  })

  app.onError((err, c) => {
    if (err instanceof HttpError) return c.json({ error: err.message, ...err.extra }, err.status)
    console.error(err)
    return c.json({ error: err instanceof Error ? err.message : String(err) }, 500)
  })

  app.get('/api/health', (c) => c.json({ ok: true, readOnly, preview: lab.fast.busy ? 'busy' : 'idle', batch: lab.batch.busy ? 'busy' : 'idle' }))

  // ---- projects ---------------------------------------------------------------------------
  app.get('/api/projects', async (c) => c.json(await store.list()))

  app.post('/api/projects', async (c) => {
    const { family, id } = await body<{ family?: string; id?: string }>(c)
    if (!family?.trim()) throw badRequest('family is required')
    return c.json(await store.create(family.trim(), id), 201)
  })

  app.get('/api/projects/:id', async (c) => c.json(await store.get(c.req.param('id'))))

  app.put('/api/projects/:id', async (c) => {
    const { project, author = 'designer', message = 'Edit' } = await body<{ project?: Project; author?: string; message?: string }>(c)
    if (!project || typeof project.rev !== 'number') throw badRequest('body must be {project, author, message} with project.rev')
    if (project.id !== c.req.param('id')) throw badRequest('project.id does not match the URL')
    return c.json(await store.save(project, { author, message }))
  })

  app.get('/api/projects/:id/history', async (c) => c.json(await store.history(c.req.param('id'))))
  app.get('/api/projects/:id/history/:rev', async (c) => c.json(await store.snapshot(c.req.param('id'), Number(c.req.param('rev')))))

  app.post('/api/projects/:id/restore', async (c) => {
    const { rev, author } = await body<{ rev?: number; author?: string }>(c)
    if (!Number.isInteger(rev)) throw badRequest('rev (integer) is required')
    return c.json(await store.restore(c.req.param('id'), rev!, author))
  })

  // ---- fonts ------------------------------------------------------------------------------
  /** Real TTF of any design location for FontFace. Body: {location, project?} (project = unsaved state to preview). */
  app.post('/api/projects/:id/preview', async (c) => {
    const t0 = performance.now()
    const b = await body<{ location?: unknown; project?: Project }>(c)
    const p = b.project && b.project.id === c.req.param('id') ? b.project : await store.get(c.req.param('id'))
    const { ttf, key, cached } = await lab.preview.get(p, parseLocation(p, b.location))
    return c.body(ttf, 200, {
      'Content-Type': 'font/ttf',
      'Cache-Control': 'no-store',
      'X-Preview-Key': key,
      'X-Preview-Cache': cached ? 'hit' : 'miss',
      'X-Preview-Ms': String(Math.round(performance.now() - t0)),
    })
  })

  app.post('/api/projects/:id/release', async (c) => c.json(await lab.releaser.release(await store.get(c.req.param('id')))))
  app.post('/api/projects/:id/qa', async (c) => c.json(await lab.releaser.qa(await store.get(c.req.param('id')))))

  /** PNG via the engine (no compile). Query: text, size, location | locations (a;b;c or JSON array), params (JSON), master, proposal, width. */
  app.get('/api/projects/:id/render.png', async (c) => {
    const q = c.req.query()
    const locations = q.locations
      ? q.locations.trim().startsWith('[') ? parseJsonParam(q.locations, 'locations') : q.locations.split(';')
      : q.location !== undefined ? [q.location] : undefined
    const png = await specimen(lab, c.req.param('id'), {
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
    return c.json(await store.propose(c.req.param('id'), parsed.data as Parameters<typeof store.propose>[1]), 201)
  })

  app.post('/api/proposals/:pid/accept', async (c) => c.json(await store.resolve(c.req.param('pid'), 'accepted')))
  app.post('/api/proposals/:pid/reject', async (c) => c.json(await store.resolve(c.req.param('pid'), 'rejected')))

  // ---- tools (shared registry: MCP server + in-app agent) ---------------------------------
  app.get('/api/tools', (c) => c.json(toolList()))

  /** Body: {projectId, input, mode?, author?}. mode/author are set by the caller's config, not by the model. */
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
      await stream.writeSSE({ event: 'hello', data: JSON.stringify({ at: new Date().toISOString() }) })
      while (!stream.aborted) {
        await stream.sleep(15_000)
        if (!stream.aborted) await stream.writeSSE({ event: 'ping', data: '{}' }).catch(() => {})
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
    const file = Bun.file(full)
    if (!full.startsWith(base + sep) || !(await file.exists())) throw notFound('file')
    return new Response(file, { headers: { 'Content-Type': file.type, 'Cache-Control': 'no-cache' } })
  })

  return app
}
