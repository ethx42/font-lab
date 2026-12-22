import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import { hash, mergeComposition, type Composition } from '@lab/lettering'
import { badRequest } from '../errors'
import type { Lab } from '../lab'
import type { ToolResult } from '../specs'
import { renderComposition, type Format } from './render'
import { LETTERING_TOOL_SPECS, isLetteringTool, type CompositionPatch } from './specs'
import { checkComposition, letteringOf } from './store'

type Ctx = { lab: Lab; projectId: string; mode: 'propose' | 'auto'; author: string }
type Input<N extends keyof typeof LETTERING_TOOL_SPECS> = z.output<(typeof LETTERING_TOOL_SPECS)[N]['input']>

const png = (bytes: Uint8Array) => ({ mimeType: 'image/png' as const, data: Buffer.from(bytes).toString('base64') })
const preview = async (lab: Lab, c: Composition, width = 1200) => png((await renderComposition(lab.store, c, { format: 'png', width })).bytes)

const merge = (base: Composition, patch: CompositionPatch) => {
  try {
    return mergeComposition(base, patch as Record<string, unknown>)
  } catch (e) {
    throw badRequest(`invalid composition: ${e instanceof Error ? e.message : e}`)
  }
}

/** The named composition, or a fresh one when it does not exist yet (then the patch must carry text). */
const baseOf = async (ctx: Ctx, name: string, patch: CompositionPatch) => {
  const cur = await letteringOf(ctx.lab).find(ctx.projectId, name)
  if (cur) return cur
  if (!patch.text) throw badRequest(`composition "${name}" does not exist yet: patch.text is required to create it`)
  return checkComposition({ schemaVersion: 1, name, text: patch.text })
}

/** Like project tools: proposal for the designer unless auto mode. The preview travels with the result. */
const commit = async (ctx: Ctx, next: Composition, title: string, rationale: string): Promise<ToolResult> => {
  const L = letteringOf(ctx.lab)
  const images = [await preview(ctx.lab, next)]
  if (ctx.mode === 'auto') {
    const saved = await L.update(ctx.projectId, next.name, () => next, { author: ctx.author, message: title })
    return { text: `Saved "${next.name}" as rev ${saved.rev} (auto mode): ${title}`, data: { rev: saved.rev }, images }
  }
  const p = await L.propose(ctx.projectId, { author: ctx.author, title, rationale, composition: next })
  return { text: `Lettering proposal ${p.id} created ("${title}"); it is saved only when the designer accepts it. Preview attached.`, data: { proposalId: p.id }, images }
}

const impl: { [N in keyof typeof LETTERING_TOOL_SPECS]: (ctx: Ctx, input: Input<N>) => Promise<ToolResult> } = {
  list_lettering: async ({ lab, projectId }) => {
    const all = await letteringOf(lab).list(projectId)
    return { text: all.map((c) => `${c.name} · "${c.text}" · ${c.source.kind === 'font' ? `font ${c.source.project}` : c.source.kind} · ${c.finish} · rev ${c.rev}`).join('\n') || 'No lettering compositions yet.', data: all }
  },

  list_commissions: async ({ lab }, { letters }) => {
    const all = await letteringOf(lab).encargos.list(letters)
    return { text: all.map((e) => `${e.char} · ${e.status} · ${e.pieces.join(', ')}`).join('\n') || `Nothing commissioned for ${letters}.`, data: all }
  },

  compose_lettering: async (ctx, { name, patch, title, rationale }) => {
    const next = merge(await baseOf(ctx, name, patch), patch)
    return commit(ctx, next, title ?? `Compose "${next.text}"`, rationale)
  },

  reroll_letter: async (ctx, { name, index, seed, override, title, rationale }) => {
    const cur = await letteringOf(ctx.lab).get(ctx.projectId, name)
    if (index >= [...cur.text].length) throw badRequest(`index ${index} is past the end of "${cur.text}"`)
    const letters = Array.from({ length: Math.max(cur.letters.length, index + 1) }, (_, i) => cur.letters[i] ?? null)
    const prev = letters[index] ?? {}
    letters[index] = { ...prev, ...override, seed: seed ?? hash(cur.seed, index, prev.seed ?? 0, 'reroll') % 2 ** 31 }
    return commit(ctx, merge(cur, { letters }), title ?? `Reroll letter ${index} ("${[...cur.text][index]}")`, rationale)
  },

  render_lettering: async ({ lab, projectId }, { name, proposalId, patch, width }) => {
    const L = letteringOf(lab)
    let c: Composition
    if (proposalId) {
      const p = await L.proposalById(proposalId)
      if (p.projectId !== projectId) throw badRequest(`proposal ${proposalId} belongs to ${p.projectId}`)
      c = p.composition
    } else if (name) c = await L.get(projectId, name)
    else throw badRequest('name or proposalId is required')
    if (patch) c = merge(c, patch)
    const r = await renderComposition(lab.store, c, { format: 'png', width })
    return { text: `"${c.text}" · ${c.finish.kind} · ${r.scene.stats.ribbons} strokes, ${r.scene.stats.points} points`, data: { stats: r.scene.stats }, images: [png(r.bytes)] }
  },

  export_lettering: ({ lab, projectId }, { name, formats, width }) => lab.store.using(projectId, async () => {
    const c = await letteringOf(lab).get(projectId, name)
    const dir = join(lab.store.dir(projectId), 'build', 'lettering')
    await mkdir(dir, { recursive: true })
    const files = []
    for (const format of formats as Format[]) {
      const { bytes } = await renderComposition(lab.store, c, { format, width })
      await Bun.write(join(dir, `${name}.${format}`), bytes)
      files.push({ format, bytes: bytes.length, url: `/files/${projectId}/build/lettering/${name}.${format}` })
    }
    return { text: `Exported "${name}" rev ${c.rev}: ${files.map((f) => `${lab.baseUrl}${f.url} (${(f.bytes / 1024).toFixed(0)} KB)`).join(', ')}`, data: { rev: c.rev, files } }
  }),
}

export const runLetteringTool = async (ctx: Ctx, name: string, input: unknown): Promise<ToolResult> => {
  if (!isLetteringTool(name)) throw badRequest(`unknown tool "${name}"`)
  const parsed = LETTERING_TOOL_SPECS[name].input.safeParse(input ?? {})
  if (!parsed.success) throw badRequest(`invalid input for ${name}: ${z.prettifyError(parsed.error)}`)
  return (impl[name] as (c: Ctx, i: unknown) => Promise<ToolResult>)(ctx, parsed.data)
}

export const letteringToolList = () =>
  Object.entries(LETTERING_TOOL_SPECS).map(([name, s]) => ({ name, description: s.description, mutating: s.mutating, inputSchema: z.toJSONSchema(s.input) }))
