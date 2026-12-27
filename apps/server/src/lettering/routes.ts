import type { Context, Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import type { Composition } from '@lab/lettering'
import { HttpError, badRequest } from '../errors'
import type { Lab } from '../lab'
import { Mark, withBasis, withMark } from '../mark'
import { renderComposition } from './render'
import { checkComposition, letteringOf } from './store'
import { runLetteringTool } from './tools'

const RenderBody = z.object({
  composition: z.unknown().optional().describe('Unsaved composition (the dashboard draft)'),
  name: z.string().max(64).optional(),
  proposalId: z.string().max(80).optional(),
  format: z.enum(['svg', 'png', 'pdf']).default('png'),
  width: z.int().min(16).max(4000).optional(),
  fast: z.boolean().default(false),
})
const MarkBody = z.object({ char: z.string().min(1).max(8), status: z.enum(['pedido', 'descartado']) })
const SaveBody = z.object({ composition: z.unknown(), author: z.string().max(80).default('designer'), message: z.string().max(200).default('Edit'), basedOn: Mark.nullable().optional() })
/** `rev`: the piece as the designer has it in view, and `basedOn` its mark (null: there is none). */
const AcceptBody = z.object({ rev: z.int().min(0).optional(), basedOn: Mark.nullable().optional() })
/** What the designer was told of the damaged file (`trouble.digest`), and the revision they chose, when its files do not tell which one is good. */
export const RepairBody = z.object({ digest: z.union([Mark, z.literal('lost')]), rev: z.int().min(0).optional() })
const ExportBody = z.object({ formats: z.array(z.enum(['svg', 'png', 'pdf'])).min(1).max(3).default(['svg', 'png', 'pdf']), width: z.int().min(16).max(4000).optional() })

export const parse = async <S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> => {
  const r = schema.safeParse(await c.req.json().catch(() => ({})))
  if (!r.success) throw badRequest(z.prettifyError(r.error))
  return r.data
}

/** Lettering compositions per project. Mounted after the CSRF / read-only middleware, so those apply unchanged. */
export const mountLettering = (app: Hono, lab: Lab) => {
  const L = letteringOf(lab)
  const base = '/api/projects/:id/lettering'
  // compositions are a few KB; nothing here needs a large body
  app.use(`${base}/*`, bodyLimit({ maxSize: 256 * 1024, onError: () => { throw new HttpError(400, 'Request body too large') } }))

  /** Characters asked for and not drawn yet, per species (`liquid`, `organic`, `font-<project>`). */
  app.get('/api/encargos/:species', async (c) => c.json(await L.encargos.list(c.req.param('species'))))
  app.post('/api/encargos/:species', bodyLimit({ maxSize: 1024 }), async (c) => {
    const b = await parse(c, MarkBody)
    return c.json(await L.encargos.mark(c.req.param('species'), b.char, b.status))
  })

  app.get(base, async (c) => c.json(await L.list(c.req.param('id')!)))

  /** Render a draft, a saved composition or a proposal. Compute only: allowed in read-only mode. */
  app.post(`${base}/render`, async (c) => {
    const t0 = performance.now()
    const id = c.req.param('id')!
    const b = await parse(c, RenderBody)
    let comp: Composition
    if (b.composition !== undefined) {
      await lab.store.get(id)
      comp = checkComposition(b.composition)
    } else if (b.proposalId) {
      const p = await L.proposalById(b.proposalId)
      if (p.projectId !== id) throw badRequest(`proposal ${b.proposalId} belongs to ${p.projectId}`)
      comp = p.composition
    } else if (b.name) comp = await L.get(id, b.name)
    else throw badRequest('composition, name or proposalId is required')
    const r = await renderComposition(lab.store, comp, { ...b, signal: c.req.raw.signal })
    return c.body(r.bytes, 200, {
      'Content-Type': r.type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
      'X-Render-Ms': String(Math.round(performance.now() - t0)),
      'X-Render-Points': String(r.scene.stats.points),
    })
  })

  app.get(`${base}/proposals`, async (c) => {
    const status = c.req.query('status')
    return c.json((await L.proposals(c.req.param('id')!)).filter((x) => !status || x.status === status).reverse())
  })

  app.get(`${base}/:name`, async (c) => { const piece = await L.get(c.req.param('id')!, c.req.param('name')!); return withMark(c, piece, piece) })

  app.put(`${base}/:name`, async (c) => {
    const b = await parse(c, SaveBody)
    const name = c.req.param('name')!
    if ((b.composition as { name?: unknown } | null)?.name !== name) throw badRequest('composition.name does not match the URL')
    const saved = await withBasis(b.basedOn, (mark) => L.save(c.req.param('id')!, b.composition, { author: b.author, message: b.message }, mark))
    return withMark(c, saved, saved)
  })

  app.get(`${base}/:name/history`, async (c) => c.json(await L.history(c.req.param('id')!, c.req.param('name')!)))
  app.get(`${base}/:name/history/:rev`, async (c) => c.json(await L.snapshot(c.req.param('id')!, c.req.param('name')!, Number(c.req.param('rev')))))

  /** A piece whose file is damaged or lost goes on from a good revision. For the designer: no agent tool reaches it. */
  app.post(`${base}/:name/repair`, async (c) => { const done = await L.repair(c.req.param('id')!, c.req.param('name')!, await parse(c, RepairBody)); return withMark(c, done, done.composition) })

  /** Write SVG/PNG/PDF to build/lettering/ (served by /files/:id/build/*). */
  app.post(`${base}/:name/export`, async (c) => {
    const id = c.req.param('id')!
    const name = c.req.param('name')!
    const b = await parse(c, ExportBody)
    const r = await runLetteringTool({ lab, projectId: id, mode: 'propose', author: 'designer' }, 'export_lettering', { name, ...b })
    return c.json(r.data)
  })

  app.post('/api/lettering-proposals/:pid/accept', async (c) => {
    const { rev, basedOn } = await parse(c, AcceptBody), done = await withBasis(basedOn, (mark) => L.resolve(c.req.param('pid')!, 'accepted', rev, mark))
    return withMark(c, done, done.composition)
  })
  app.post('/api/lettering-proposals/:pid/reject', async (c) => c.json(await L.resolve(c.req.param('pid')!, 'rejected')))
}
