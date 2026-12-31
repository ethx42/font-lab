import { join } from 'node:path'
import { paramsProblem } from '@lab/engine'
import type { Check, Completion, Finding, FontIR, Project, SpacingOpts, SpacingSolution } from '@lab/engine'
import { badRequest } from './errors'
import type { DrawJobs } from './ir.cli'
import type { RenderOpts } from './render'
import { createWorker } from './worker'

/** Longest a drawing may take (ms) before its process is ended: Osario and Líquida need up to 20 s from cold on a busy laptop. A release draws every master, and nobody waits in front of it. */
export const DRAW_LIMITS = { preview: 90_000, png: 90_000, complete: 120_000, checks: 300_000, compare: 600_000, spacing: 300_000, kerned: 90_000, ir: 600_000, release: 600_000 } as const

/** Each started by its first job and with its jobs in order: neither a sheet, a release nor a check of the features holds the type tester. */
const cmd = [process.execPath, join(import.meta.dir, 'ir.cli.ts')]
const lanes = { preview: createWorker('dibujo', { cmd }), png: createWorker('muestra', { cmd }), batch: createWorker('familia', { cmd }), features: createWorker('kerning', { cmd }) }
const lane = { preview: lanes.preview, png: lanes.png, complete: lanes.batch, checks: lanes.batch, compare: lanes.batch, spacing: lanes.batch, kerned: lanes.features, ir: lanes.batch, release: lanes.batch }
const draw = <T, K extends keyof DrawJobs = keyof DrawJobs>(job: K, payload: DrawJobs[K], limit: number = DRAW_LIMITS[job], signal?: AbortSignal, ends?: boolean) => lane[job].request<T>(job, payload, limit, signal, ends)

/** The IR of a project, or of one design location (its process keeps drawn glyphs between jobs). */
export const drawIR = (project: Project, location?: Record<string, number>, limit?: number, signal?: AbortSignal) =>
  location ? draw<FontIR>('preview', { project, location }, limit, signal) : draw<FontIR>('ir', { project }, limit)
/** The IR a release compiles: the project's, and the supports that keep its variable font on what the screen shows. `signal` ends the drawing, started or not. */
export const drawRelease = (project: Project, signal?: AbortSignal) => draw<FontIR>('release', { project }, undefined, signal, true)
/** Whether the font has any kerning, and with it the classes that its feature code may name. */
export const drawKerned = (project: Project) => draw<boolean>('kerned', { project })
/** The letters nobody has drawn, in the hand of the ones there are. */
export const complete = (project: Project, limit?: number) => draw<Completion>('complete', { project }, limit)
/** The lab checks and the spacing solver kern whole families, so they are drawn away from the server too. */
export const checksOf = (project: Project) => draw<Check[]>('checks', { project })
/** What going from one state to the other makes better and worse, in the words the dashboard uses. */
export const comparisonOf = (before: Project, after: Project) => draw<{ findings: Finding[]; checks: { added: Check[]; settled: Check[] } }>('compare', { before, after })
export const spacingOf = (project: Project, opts: SpacingOpts) => draw<SpacingSolution>('spacing', { project, opts })
/** A specimen as PNG. The letters' own deltas also have to fit the params a row tries. */
export const renderPng = async (project: Project, opts: RenderOpts, limit?: number) => {
  const why = opts.rows.map((r) => r.params && paramsProblem(project, r.params, r.label ?? 'params')).find(Boolean)
  if (why) throw badRequest(why)
  return new Uint8Array(Buffer.from(await draw<string>('png', { project, opts }, limit), 'base64'))
}
/** Ends the processes; the next job starts its own again. */
export const restDrawing = () => Promise.all(Object.values(lanes).map((w) => w.rest()))
