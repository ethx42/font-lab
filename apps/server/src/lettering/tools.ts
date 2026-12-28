import { join } from 'node:path'
import { z } from 'zod'
import { hash, mergeComposition, type Composition } from '@lab/lettering'
import { inBuild } from '../builds'
import { makeFolder } from '../disk'
import { HttpError, badRequest } from '../errors'
import { Replaced } from '../history'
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

/**
 * Like project tools: proposal for the designer unless auto mode. The preview travels with the result.
 * `next` is `change` made on the piece as it was read. Drawing it takes a while, so auto mode makes the change again inside the
 * piece's lock, on the piece as it is by then: what was saved meanwhile stays. `titled` names the piece it is given.
 */
const commit = async (ctx: Ctx, next: Composition, change: (cur: Composition) => Composition, titled: (c: Composition) => string, rationale: string): Promise<ToolResult> => {
  const L = letteringOf(ctx.lab)
  let images = [await preview(ctx.lab, next)]
  let title = ''
  // over another piece that took the place of the one saved here last, nothing is applied: the designer sees it first
  const saved = ctx.mode !== 'auto' ? null
    : await L.update(ctx.projectId, next.name, (cur) => (cur ? change(cur) : next), (c) => ({ author: ctx.author, message: (title = titled(c)) })).catch((e) => { if (e instanceof Replaced) return null; throw e })
  if (saved) {
    let text = `Saved "${next.name}" as rev ${saved.rev} (auto mode): ${title}`
    // the piece moved between the read and the write: what was drawn is not what is saved
    if (saved.rev !== (next.rev ?? 0) + 1) {
      try {
        images = [await preview(ctx.lab, saved)]
        text += `\nThe piece had been saved meanwhile: your change is on top of rev ${saved.rev! - 1}, and the preview shows the piece as saved.`
      } catch (e) {
        images = []
        text += `\nThe piece had been saved meanwhile: your change is on top of rev ${saved.rev! - 1}.`
        text += `\nThe piece is saved, but its preview could not be drawn: ${e instanceof Error ? e.message : e}`
      }
    }
    return { text, data: { rev: saved.rev }, images }
  }
  title = titled(next)
  const p = await L.propose(ctx.projectId, { author: ctx.author, title, rationale, composition: next })
  const rivals = (await L.standing(ctx.projectId, 'open')).filter((x) => x.name === p.name && x.id !== p.id).map((x) => x.id)
  const note = rivals.length ? ` Also open for this piece: ${rivals.slice(-3).join(', ')}${rivals.length > 3 ? ` and ${rivals.length - 3} more` : ''}. This one does not include their changes, and accepting one puts the others out of date: tell the designer which one to accept.` : ''
  return { text: `Lettering proposal ${p.id} created ("${title}"); it is saved only when the designer accepts it. Preview attached.${note}`, data: { proposalId: p.id }, images }
}

const impl: { [N in keyof typeof LETTERING_TOOL_SPECS]: (ctx: Ctx, input: Input<N>) => Promise<ToolResult> } = {
  list_lettering: async ({ lab, projectId }) => {
    const all = await letteringOf(lab).list(projectId)
    return { text: all.map((c) => c.trouble ? `${c.name} · cannot be opened (${c.trouble.kind}): ${c.trouble.why}` : `${c.name} · "${c.text}" · ${c.source.kind === 'font' ? `font ${c.source.project}` : c.source.kind} · ${c.finish} · rev ${c.rev}`).join('\n') || 'No lettering compositions yet.', data: all }
  },

  list_commissions: async ({ lab }, { letters }) => {
    const all = await letteringOf(lab).encargos.list(letters)
    return { text: all.map((e) => `${e.char} · ${e.status} · ${e.pieces.join(', ')}`).join('\n') || `Nothing commissioned for ${letters}.`, data: all }
  },

  compose_lettering: async (ctx, { name, patch, title, rationale }) => {
    const change = (cur: Composition) => merge(cur, patch)
    const next = change(await baseOf(ctx, name, patch))
    return commit(ctx, next, change, (c) => title ?? `Compose "${c.text}"`, rationale)
  },

  reroll_letter: async (ctx, { name, index, seed, override, title, rationale }) => {
    const cur = await letteringOf(ctx.lab).get(ctx.projectId, name)
    const change = (piece: Composition) => {
      if (index >= [...piece.text].length) throw badRequest(`index ${index} is past the end of "${piece.text}"`)
      // the caller chose a letter it saw, not whatever stands at that index by now
      const now = [...piece.text][index], read = [...cur.text][index]
      if (now !== read) throw new HttpError(409, `the text changed while this was drawn: letter ${index} is now "${now}", not "${read}". Read the piece again and call again.`, { rev: piece.rev })
      const letters = Array.from({ length: Math.max(piece.letters.length, index + 1) }, (_, i) => piece.letters[i] ?? null)
      const prev = letters[index] ?? {}
      letters[index] = { ...prev, ...override, seed: seed ?? hash(piece.seed, index, prev.seed ?? 0, 'reroll') % 2 ** 31 }
      return merge(piece, { letters })
    }
    const next = change(cur)
    return commit(ctx, next, change, (c) => title ?? `Reroll letter ${index} ("${[...c.text][index]}")`, rationale)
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
    const files = []
    for (const format of formats as Format[]) {
      const { bytes } = await renderComposition(lab.store, c, { format, width })
      await inBuild(lab.store.dir(projectId), async (build) => {
        await makeFolder(join(build, 'lettering'))
        await Bun.write(join(build, 'lettering', `${name}.${format}`), bytes)
      })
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
