import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import * as engine from '@lab/engine'
import { PARAM_SPECS, GENES, allDefs, contourPoints, defaultMaster, defsOf, isEmptyDrawing, masterParams, paramApplies, paramInapplicable, paramsOf, pathContours, sameAt, type Drawing, type Params, type Project } from '@lab/engine'
import { completeAlphabet, defOf, masterOf, ownGlyph, proof, readOutline, retouchFrom, shapeFrom } from './draw'
import { badRequest } from './errors'
import { checksOf, comparisonOf, complete, renderPng, spacingOf } from './ir'
import type { Lab } from './lab'
import { applyPatch, clampParams, draws, type GlyphEditPatch, type ProposalPatch } from './patch'
import { parseLocation, type Location } from './preview'
import { defaultText, missingIn, type RenderRow } from './render'
import { letteringToolList, runLetteringTool } from './lettering/tools'
import { isLetteringTool, LETTERING_TOOL_SPECS } from './lettering/specs'
import { letteringOf, type LetteringStore } from './lettering/store'
import { TOOL_SPECS, type ToolInput, type ToolName, type ToolResult } from './specs'

export type Mode = 'propose' | 'auto'
/** Who is calling and how changes land. Comes from the caller (run body / MCP env), never from the model. */
export type ToolCtx = { lab: Lab; projectId: string; mode: Mode; author: string }

const png = (bytes: Uint8Array) => ({ mimeType: 'image/png' as const, data: Buffer.from(bytes).toString('base64') })
const compact = (v: unknown) => JSON.stringify(v)

const locLabel = (p: Project, loc: Location) =>
  p.instances.find((i) => sameAt(p.axes, i.location, loc))?.name ?? p.axes.map((a) => `${a.tag} ${loc[a.tag]}`).join(' ')

export type SpecimenOpts = { text?: string; size?: number; locations?: unknown[]; proposalId?: string; params?: Partial<Params>; master?: string; maxWidth?: number }

/** render_specimen's caps for every caller (MCP, agent, render.png); HTTP extras: string locations ("wght:550") and an output width. */
const SpecimenInput = TOOL_SPECS.render_specimen.input.extend({
  locations: z.array(z.union([z.number(), z.string().max(200), z.record(z.string(), z.number())])).max(8).optional(),
  maxWidth: z.number().min(200).max(4000).optional(),
})

/** A hypothetical param set standing on master `id`: drawn letters take that master's outline. */
const paramsOn = (p: Project, id: string | undefined, params: Partial<Params>): Params => { const m = masterOf(p, id); return paramsOf(p, { ...m, params: { ...m.params, ...params } }) }

/** The project as a proposal would leave it. */
const withProposal = async (lab: Lab, p: Project, id: string) => {
  const projectId = p.id, prop = await lab.store.proposalById(id).catch(async (e) => {
    const piece = await letteringOf(lab).proposalById(id).catch(() => null)
    throw piece ? badRequest(`proposal ${id} is for the lettering piece "${piece.name}": look at it with render_lettering {"proposalId": "${id}"}`) : e
  })
  if (prop.projectId !== projectId) throw badRequest(`proposal ${id} belongs to ${prop.projectId}`)
  return prop.patch.restore !== undefined ? (await lab.store.snapshot(projectId, prop.patch.restore, { use: true, proposal: true })).project : applyPatch(p, prop.patch)
}

/** Engine render of the project (optionally with a proposal applied or a hypothetical param set), and the characters it does not have. */
export const specimen = async (lab: Lab, projectId: string, opts: SpecimenOpts) => {
  const parsed = SpecimenInput.safeParse(opts)
  if (!parsed.success) throw badRequest(`invalid specimen options: ${z.prettifyError(parsed.error)}`)
  const o = parsed.data as SpecimenOpts
  let p = await lab.store.get(projectId)
  if (o.proposalId) p = await withProposal(lab, p, o.proposalId)
  const axis = p.axes[0]
  const rows: RenderRow[] = o.params
    ? [{ label: `${o.master ?? defaultMaster(p).id} + ${Object.keys(o.params).join(', ')}`, params: paramsOn(p, o.master, clampParams(o.params)) }]
    : (o.locations?.length ? o.locations : axis ? [axis.min, axis.default, axis.max] : [undefined])
        .map((l) => parseLocation(p, l))
        .map((location) => ({ label: locLabel(p, location), location }))
  const text = o.text || defaultText(p)
  return { png: await renderPng(p, { text, size: o.size ?? (rows.length > 1 ? 80 : 96), rows, maxWidth: o.maxWidth }), missing: missingIn(p, text) }
}

/** Whether there is anything for the judge to compare. */
const changesShapes = (patch: ProposalPatch) => patch.restore !== undefined || !!(patch.masters?.length || patch.glyphEdits || patch.kerning?.manual)

/** Mutations become proposals (designer gate) unless the call runs in auto mode (see runTool); what draws, adds or takes away letters always does. */
const commit = async (ctx: ToolCtx, title: string, rationale: string, patch: ProposalPatch): Promise<ToolResult> => {
  const p = ctx.mode === 'auto' && !draws(patch) ? await ctx.lab.store.applyUndrawn(ctx.projectId, patch, { author: ctx.author, message: title }) : 'drawn'
  if (typeof p === 'object') {
    return { text: `Applied as rev ${p.rev} (auto mode): ${title}`, data: { rev: p.rev } }
  }
  const prop = await ctx.lab.store.propose(ctx.projectId, { author: ctx.author, title, rationale, patch })
  return {
    text: `Proposal ${prop.id} created ("${title}")${ctx.mode === 'auto' && p === 'drawn' ? ': what changes drawn letters is always a proposal, also in auto mode' : ''}; it applies only when the designer accepts it. Look at it with render_specimen {"proposalId": "${prop.id}"}${changesShapes(patch) ? `, and see what it makes worse and better with run_checks {"proposalId": "${prop.id}"}` : ''}.`,
    data: { proposalId: prop.id },
  }
}

// ---- variations ---------------------------------------------------------------------------

const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

type Bias = Partial<Record<keyof Params, number | string>>
/** Brief keywords (es/en) → shift of the sampling center, as a fraction of each param range (or a preferred option). */
const BRIEF_BIAS: [RegExp, Bias][] = [
  [/\bui\b|interfa|screen|pantalla|small|pequeñ|legib|app/i, { xHeight: 0.15, aperture: 0.15, contrast: -0.1, spacing: 0.05 }],
  [/editorial|book|libro|lectura|reading|long.?form/i, { contrast: 0.12, stress: -0.08, aperture: 0.05 }],
  [/display|titular|headline|poster|cartel|brand|marca/i, { contrast: 0.1, spacing: -0.1, weight: 0.05 }],
  [/friendly|amable|cálid|calid|warm|soft|suave|playful|lúdic|ludic|redond|rounded/i, { squareness: -0.15, terminalCut: -0.1, terminal: 'round' }],
  [/geometr|técnic|tecnic|technical|precis|industrial|square|cuadrad/i, { squareness: 0.2, contrast: -0.08, terminalCut: 0.15 }],
  [/humanist|calligraph|caligr|organic|orgánic/i, { stress: -0.15, contrast: 0.1, terminalCut: -0.15, aperture: 0.1 }],
  [/grotesk|grotesc|neutral|swiss|suiz/i, { terminalCut: 0.2, aperture: -0.1, squareness: 0.05 }],
  [/condens|compact|narrow|estrech/i, { width: -0.2 }],
  [/\bwide\b|extend|expanded|ancha/i, { width: 0.2 }],
  [/slab|egipci|mecan/i, { serif: 'slab' }],
  [/elegan|refin|luxury|lujo/i, { contrast: 0.15, xHeight: -0.08 }],
  [/robust|sturdy|fuerte|sólid|solid/i, { weight: 0.08, joinThin: -0.05 }],
]
/** How freely each param moves relative to `spread` (vertical metrics and optical corrections move less). */
const FREEDOM: Partial<Record<keyof Params, number>> = { ascender: 0.3, descender: 0.3, capHeight: 0.4, overshoot: 0.3, roundComp: 0.4, slant: 0 }

const briefBias = (p: Project): Bias => {
  const text = [p.brief.purpose, ...p.brief.useCases, ...p.brief.personality, p.brief.references, p.brief.constraints, p.brief.intent].join(' ')
  const out: Record<string, number | string> = {}
  for (const [re, bias] of BRIEF_BIAS) if (re.test(text)) for (const [k, v] of Object.entries(bias)) out[k] = typeof v === 'number' ? ((out[k] as number) ?? 0) + v : v
  return out
}

const roundStep = (v: number, step = 0.01) => Math.round(v / step) * step

export const variations = (p: Project, o: ToolInput<'generate_variations'>) => {
  const master = masterOf(p, o.master), base = master.params, full = masterParams(master)
  const bias = briefBias(p)
  const seed = o.seed ?? Math.floor(Math.random() * 1e9)
  const lock = new Set(o.lock ?? [])
  const sets = Array.from({ length: o.n }, (_, i) => {
    const rnd = mulberry32(seed + i * 7919)
    const params = { ...base } as unknown as Record<string, number | string>
    for (const s of GENES) {
      if (lock.has(s.key) || !paramApplies(p.library, params as unknown as Params, s.key)) continue
      const b = bias[s.key]
      if (s.options) {
        const flip = typeof b === 'string' ? (b !== base[s.key] ? 0.6 : 0) : o.spread * 0.3
        if (rnd() < flip) params[s.key] = typeof b === 'string' ? b : s.options.find((x) => x !== base[s.key])!
        continue
      }
      const range = s.max! - s.min!
      const center = (full[s.key] as number) + (typeof b === 'number' ? b * range : 0)
      const v = center + (rnd() + rnd() - 1) * o.spread * range * (FREEDOM[s.key] ?? 1)
      params[s.key] = Number(roundStep(Math.min(s.max!, Math.max(s.min!, v)), s.step).toFixed(4))
    }
    // most significant first: option flips, then the largest moves relative to each range
    const weight = (s: (typeof PARAM_SPECS)[number]) => (s.options ? 2 : Math.abs((params[s.key] as number) - (full[s.key] as number)) / (s.max! - s.min!))
    const changed = Object.fromEntries(PARAM_SPECS.filter((s) => params[s.key] !== base[s.key]).sort((a, b) => weight(b) - weight(a)).map((s) => [s.key, params[s.key]]))
    return { id: `v${i + 1}`, params: params as unknown as Params, changed }
  })
  return { seed, master: masterOf(p, o.master).id, bias, sets }
}

// ---- registry -----------------------------------------------------------------------------

type Impl = { [N in ToolName]: (ctx: ToolCtx, input: ToolInput<N>) => Promise<ToolResult> }

/** Spacing edits carry the whole edit of the letter; its drawing stays where it is, at its latest. */
const spacingOnly = (edits: Record<string, engine.GlyphEdit>) => Object.fromEntries(Object.entries(edits).map(([n, { drawing: _d, retouch: _r, ...e }]) => [n, e]))

const describeChange = (params: Record<string, unknown>) => Object.keys(params).slice(0, 4).join(', ') + (Object.keys(params).length > 4 ? '…' : '')

/** A letter's drawing without its paths. */
const summary = (dr: Drawing) =>
  dr.kind === 'strokes'
    ? { kind: 'skeleton', strokes: dr.strokes.length }
    : { kind: 'outline', masters: Object.fromEntries(Object.entries(dr.masters).map(([id, l]) => { const cs = pathContours(l.d); return [id, { contours: cs.length, points: cs.reduce((n, c) => n + contourPoints(c).length, 0), adv: Math.round(l.adv) }] })) }

/** Glyph edits with every drawing and retouch summarised. */
const withoutPaths = (edits: Record<string, engine.GlyphEdit | GlyphEditPatch | null>) =>
  Object.fromEntries(Object.entries(edits).map(([n, edit]) => {
    if (!edit) return [n, edit]
    const { drawing, retouch, ...e } = edit
    return [n, { ...e, ...(retouch !== undefined && { retouch: retouch && { points: retouch.moves.length } }), ...(drawing !== undefined && { drawing: drawing && summary(drawing) }) }]
  }))

/** Propose a drawn letter and show it: the image and the remarks are of the proposal, not of the project. */
const proposeDrawn = async (ctx: ToolCtx, p: Project, name: string, patch: ProposalPatch, title: string, rationale: string, notes: string[] = []): Promise<ToolResult> => {
  const seen = await proof(p, patch, name), res = await commit(ctx, title, rationale, patch)
  return { text: [res.text, ...notes, seen.text, 'The image shows it in context on every master.'].join('\n'), data: { ...(res.data as object), lint: seen.lint }, images: [png(seen.image)] }
}

type PieceProposal = Awaited<ReturnType<LetteringStore['standing']>>[number]
/** Made on a piece that somebody has taken away by hand since. */
const pieceGone = (x: PieceProposal) => x.rev === 0 && x.baseRev > 0
const pieceLine = (x: PieceProposal) =>
  `${x.id} [${x.status}] ${x.author}: ${x.title} · lettering piece "${x.name}", ${x.baseRev ? `made on rev ${x.baseRev}` : 'made as a new piece'}${x.rev === undefined ? '' : pieceGone(x) ? ', the piece is not there now' : `, ${x.rev ? `now at rev ${x.rev}` : 'not saved yet'}${x.outdated ? ': out of date' : ''}`}`
/** What follows from a proposal holding the whole piece, said once and before the list: the text of an agent of the lab may be cut at the end. */
const pieceNotes = (pieces: PieceProposal[]) => {
  const current = pieces.filter((x) => x.status === 'open' && !x.outdated), shared = [...new Set(current.map((x) => x.name))].filter((n) => current.filter((x) => x.name === n).length > 1)
  return [
    ...(pieces.some((x) => x.outdated && !pieceGone(x)) ? ['Out of date: the piece has been saved since the revision that proposal was made on. A proposal holds the whole piece, so accepting it would undo what was saved since. If it is yours, propose the change again and say which one it replaces; if not, tell the designer.'] : []),
    ...(shared.length ? [`Several open for the same piece (${shared.join(', ')}): each holds the whole piece, so accepting one puts the others out of date.`] : []),
  ]
}

const impl: Impl = {
  get_project: async ({ lab, projectId }) => {
    const p = await lab.store.get(projectId)
    const open = (await lab.store.proposals(projectId)).filter((x) => x.status === 'open').length, pieces = (await letteringOf(lab).standing(projectId, 'open')).length
    const glyphs = defsOf(p).filter((d) => !isEmptyDrawing(p, d.name)).map((d) => d.name), have = new Set(glyphs), toDraw = allDefs(p).map((d) => d.name).filter((n) => !have.has(n))
    const data = { ...p, glyphEdits: withoutPaths(p.glyphEdits), glyphs, ...(toDraw.length && { toDraw }), openProposals: open, ...(pieces && { openLetteringProposals: pieces }) }
    return { text: compact(data), data }
  },

  set_brief: (ctx, { brief, title, rationale }) => commit(ctx, title ?? `Brief: ${describeChange(brief)}`, rationale, { brief }),

  propose_params: async (ctx, { master, params, title, rationale }) => {
    const p = await ctx.lab.store.get(ctx.projectId), m = masterOf(p, master), merged = { ...m.params, ...params } as Params
    const ignored = PARAM_SPECS.filter((s) => s.key in params && params[s.key] !== m.params[s.key] && !paramApplies(p.library, merged, s.key))
    const res = await commit(ctx, title ?? `DNA ${master}: ${describeChange(params)}`, rationale, { masters: [{ id: master, params: params as Partial<Params> }] })
    if (!ignored.length) return res
    const why = ignored.map((s) => `${s.key} (${paramInapplicable(p.library, merged, s.key)})`).join(', ')
    return { ...res, text: `${res.text}\nWarning: no visible effect on this project (library ${p.library ?? 'sans'}): ${why}.`, data: { ...(res.data as object), ignored: ignored.map((s) => s.key) } }
  },

  generate_variations: async ({ lab, projectId }, input) => {
    const p = await lab.store.get(projectId)
    const v = variations(p, input)
    const firstLine = (input.text ?? defaultText(p)).split('\n')[0]
    const rows: RenderRow[] = [
      { label: `current (${v.master})`, params: paramsOn(p, v.master, {}) },
      ...v.sets.map((s) => ({ label: `${s.id}: ${Object.entries(s.changed).slice(0, 5).map(([k, x]) => `${k} ${x}`).join(' · ')}`, params: paramsOn(p, v.master, s.params) })),
    ]
    const image = await renderPng(p, { text: firstLine, size: 64, rows, maxWidth: 1400 })
    const renderUrl = (changed: object) => `${lab.baseUrl}/api/projects/${projectId}/render.png?master=${v.master}&params=${encodeURIComponent(JSON.stringify(changed))}`
    const data = { ...v, sets: v.sets.map((s) => ({ ...s, renderUrl: renderUrl(s.changed) })) }
    return {
      text: `${v.sets.length} variations of master "${v.master}" (seed ${v.seed}; brief bias ${compact(v.bias)}). Contact sheet attached (first row = current). Changed params per variant:\n${v.sets.map((s) => `${s.id} ${compact(s.changed)}`).join('\n')}`,
      data,
      images: [png(image)],
    }
  },

  get_outline: async ({ lab, projectId }, input) => {
    const { text, data, image } = await readOutline(await lab.store.get(projectId), input)
    return { text, data, images: [png(image)] }
  },

  draw_glyph: async (ctx, { glyph, title, rationale, ...input }) => {
    const p = await ctx.lab.store.get(ctx.projectId), { drawing, notes } = shapeFrom(p, glyph, defOf(p, glyph), input)
    return proposeDrawn(ctx, p, glyph, { glyphEdits: { [glyph]: { drawing } } }, title ?? `Dibujo de ${glyph}`, rationale, notes)
  },

  add_glyph: async (ctx, input) => {
    const p = await ctx.lab.store.get(ctx.projectId), { own, drawing, notes } = ownGlyph(p, input)
    return proposeDrawn(ctx, p, own.name, { extra: [own], glyphEdits: { [own.name]: { drawing } } }, input.title ?? `Glifo propio ${own.name}`, input.rationale, notes)
  },

  complete_alphabet: async (ctx, { letters, dryRun, title = 'Completar el alfabeto', rationale }) => {
    const { groups, letters: list, text, image } = await completeAlphabet(await ctx.lab.store.get(ctx.projectId), letters, complete)
    const proposals: { id: string; group: string; letters: string[] }[] = []
    if (!dryRun) for (const g of groups) proposals.push({ id: ((await commit(ctx, `${title}: ${g.label}`, rationale, g.patch)).data as { proposalId: string }).proposalId, group: g.id, letters: g.letters })
    const head = !groups.length ? 'Nothing to complete: every letter asked for is drawn or already in the font.' : dryRun ? `Dry run, nothing proposed. It would be ${groups.length} proposals: ${groups.map((g) => `${g.label} (${g.letters.length})`).join('; ')}.` : `${proposals.length} proposals, to accept or reject one by one in any order: ${proposals.map((x, i) => `${x.id} ${groups[i].label} (${x.letters.length})`).join('; ')}.`
    return { text: `${head}\n${text}\nThe sheet shows the family with all of them accepted: blue drawn, black from parts, grey from the knobs.`, data: { proposals, letters: list }, images: [png(image)] }
  },

  set_glyph_edit: async (ctx, { glyph, edit, title, rationale }) => {
    const p = await ctx.lab.store.get(ctx.projectId), def = defOf(p, glyph), own = p.glyphEdits[glyph], label = title ?? `Glyph ${glyph}: ${edit ? describeChange(edit) : 'clear edit'}`
    if (edit?.retouch !== undefined) {
      const { retouch, ...rest } = edit, patch: GlyphEditPatch = { ...(rest as engine.GlyphEdit), retouch: retouch && retouchFrom(p, glyph, retouch.moves) }
      return proposeDrawn(ctx, p, glyph, { glyphEdits: { [glyph]: patch } }, label, rationale)
    }
    const shaped = own?.drawing || own?.retouch, res = await commit(ctx, label, rationale, { glyphEdits: { [glyph]: edit as engine.GlyphEdit | null } })
    const params = defaultMaster(p).params as Params
    const idle = [
      ...Object.keys(edit?.paramDeltas ?? {}).filter((k) => own?.drawing?.kind === 'outline' || !paramApplies(p.library, params, k as keyof Params)).map((k) => `paramDeltas.${k}`),
      // some glyphs are drawn whole, with no skeleton to nudge
      ...(edit?.nudges?.length && (own?.drawing || !def.draw(engine.resolve(params)).strokes?.length) ? ['nudges'] : []),
    ]
    const notes = [!edit && shaped ? 'Its drawing stays: only the deltas are cleared.' : '', idle.length ? `Warning: no visible effect on this project (${own?.drawing ? 'the letter is drawn' : `library ${p.library ?? 'sans'}`}): ${idle.join(', ')}.` : ''].filter(Boolean)
    return notes.length ? { ...res, text: [res.text, ...notes].join('\n') } : res
  },

  set_kerning: (ctx, { manual, auto, strength, title, rationale }) =>
    commit(ctx, title ?? `Kerning: ${manual ? `${Object.keys(manual).length} pairs` : ''}${auto !== undefined ? ` auto ${auto}` : ''}${strength !== undefined ? ` strength ${strength}` : ''}`.trim(), rationale, {
      kerning: { manual, auto, strength },
    }),

  solve_spacing: async (ctx, { groups, masters, all, calibrated, figures, dryRun }) => {
    const p = await ctx.lab.store.get(ctx.projectId)
    const sol = await spacingOf(p, { masters, all, figures, ...(calibrated !== undefined && { calibration: calibrated ? (engine.SPACING_CALIBRATION[p.library ?? 'sans'] ?? engine.PRO_SANS) : null }) })
    const unknown = (groups ?? []).filter((id) => !sol.groups.some((g) => g.id === id))
    if (unknown.length) throw badRequest(`no spacing group ${unknown.join(', ')} (have: ${sol.groups.map((g) => g.id).join(', ') || 'none'})`)
    const chosen = sol.groups.filter((g) => !groups?.length || groups.includes(g.id))
    const proposals: { group: string; result: ToolResult }[] = []
    if (!dryRun) for (const g of chosen) proposals.push({ group: g.id, result: await commit(ctx, g.title, g.rationale, { glyphEdits: spacingOnly(g.edits) }) })
    const side = (s: engine.SideSolution) => `${s.side === 'left' ? '|' : ''}${s.char}${s.side === 'right' ? '|' : ''}`
    const lines = [
      `Targets: ${sol.masters[0]?.calibration ? `calibrated on professional spacing (${sol.masters[0].calibration})` : 'pure white equalisation (no calibration)'}.`,
      `Masters: ${sol.masters.map((m) => `${m.id} (white x ${m.target.x} ±${m.spread.x} u, caps ${m.target.cap} ±${m.spread.cap} u${m.votes ? '' : `; not voting, control noise ${m.noise === null ? 'blind' : `${Math.round(m.noise * 100)} %`}`})`).join(', ')}.`,
      `${sol.sides.length} sides measured: ${sol.sides.filter((s) => s.status === 'proposed').length} proposed, ${sol.blocked.length} blocked, ${sol.sides.filter((s) => s.status === 'within-deadband').length} within the control spread, ${sol.sides.filter((s) => s.status === 'not-outlier').length} not outliers.`,
      ...chosen.map((g) => `\n[${g.id}] ${g.title}${dryRun ? '' : ` → ${proposals.find((x) => x.group === g.id)?.result.text}`}\n${g.rationale}`),
      sol.blocked.length ? `\nBlocked (the full-height clearance leaves less than the control spread to move): ${sol.blocked.map((s) => `${side(s)} needs ${s.solved} u, stopped by ${s.limitPair}`).join('; ')}.` : '',
      sol.centring.length ? `\nTabular figures keep their cell: a centring proposal moves only the ink (lsb +o, rsb −o, the advance stays). Optical centring offsets measured (units to move the ink right): ${sol.centring.map((c) => `${c.char} ${c.perMaster.map((m) => m.offset).join('/')}`).join(', ')}.` : '',
    ]
    return {
      text: lines.filter(Boolean).join('\n'),
      data: { masters: sol.masters, groups: sol.groups.map(({ id, title, glyphs, edits }) => ({ id, title, glyphs, edits: spacingOnly(edits) })), blocked: sol.blocked, centring: sol.centring, proposals: proposals.map((x) => ({ group: x.group, ...(x.result.data as object) })) },
    }
  },

  set_meta: (ctx, { meta, title, rationale }) => commit(ctx, title ?? `Meta: ${describeChange(meta)}`, rationale, { meta }),

  list_skins: async ({ lab, projectId }) => {
    const p = await lab.store.get(projectId), data = { worn: p.skin ?? null, skins: engine.skinList().map((s) => ({ ...s, caution: engine.skinDef(s.id).caution?.(p) })) }
    return { text: compact(data), data }
  },

  set_skin: async (ctx, { id, seed, knobs = {}, title, rationale }) => {
    const p = await ctx.lab.store.get(ctx.projectId), def = engine.skinList().find((s) => s.id === id)
    if (id === null && !p.skin) throw badRequest('the project wears no skin: there is nothing to take off')
    if (id === null) return commit(ctx, title ?? 'Quitar la piel', rationale, { skin: null })
    if (!def) throw badRequest(`unknown skin "${id}" (have: ${engine.skinList().map((s) => s.id).join(', ')})`)
    const strange = Object.keys(knobs).filter((k) => !Object.hasOwn(def.knobs, k))
    if (strange.length) throw badRequest(`"${id}" has no knob ${strange.join(', ')} (have: ${Object.keys(def.knobs).join(', ')})`)
    const retune = p.skin?.id === id, asked = Object.keys(knobs), full = engine.fullSkin({ id, seed: 0, knobs }).knobs
    if (retune && seed === undefined && !asked.length) throw badRequest(`the project already wears "${id}": pass a seed or knobs to retune it`)
    const skin = { id, ...(seed !== undefined && { seed }), knobs: Object.fromEntries(asked.map((k) => [k, full[k]])), ...(retune && { retune }) }
    const res = await commit(ctx, title ?? `Piel: ${def.label}${retune ? ` (${describeChange({ ...(seed !== undefined && { seed }), ...knobs })})` : ''}`, rationale, { skin })
    const hidden = engine.hiddenRetouches(p, id)
    const notes = [
      ...asked.filter((k) => knobs[k] !== full[k]).map((k) => `${k} was ${knobs[k]}: it stays at ${full[k]} (${def.knobs[k].min} to ${def.knobs[k].max}, step ${def.knobs[k].step}).`),
      engine.skinDef(id).caution?.(p) ?? '',
      engine.splitsWeights(p, id) ? `"${id}" is static: the release makes one font per master (${p.masters.map((m) => m.name).join(', ')}) and no variable font.` : '',
      hidden.length ? `"${id}" grows from the skeleton: the point retouches of ${hidden.join(', ')} do not show under it.` : '',
    ].filter(Boolean)
    return notes.length ? { ...res, text: [res.text, ...notes].join('\n') } : res
  },

  set_features: (ctx, { extra, title, rationale }) => commit(ctx, title ?? 'OpenType features', rationale, { features: { extra } }),

  render_specimen: async ({ lab, projectId }, input) => {
    const seen = await specimen(lab, projectId, { ...input, params: input.params as Partial<Params> | undefined })
    const lacking = seen.missing.length ? ` Not in the font yet: ${seen.missing.join(' ')} (faint grey = guide from the knobs, box = unknown character).` : ''
    return { text: `Specimen${input.proposalId ? ` with proposal ${input.proposalId}` : ''} attached.${lacking}`, data: { missing: seen.missing }, images: [png(seen.png)] }
  },

  run_checks: async ({ lab, projectId }, { proposalId }) => {
    const p = await lab.store.get(projectId), after = proposalId ? await withProposal(lab, p, proposalId) : null
    const [broken, before] = await Promise.all([lab.features.checkOf(after ?? p), after && lab.features.checkOf(p)]), had = isDeepStrictEqual(broken, before)
    const say = (c: engine.Check) => `[${c.severity}] ${c.title}: ${c.glyphs?.length ? c.glyphs.join(' ') : c.detail}`
    try {
      if (!after) {
        const found = await checksOf(p), result = [...(broken ? [broken] : []), ...found.map((c) => (c.severity !== 'info' && engine.openLetters(p, c) === null ? { ...c, accepted: true } : c))]
        return { text: compact(result), data: result }
      }
      const { findings, checks: { added, settled: mended } } = await comparisonOf(p, after), wanted = added.filter((c) => engine.openLetters(p, c) === null)
      const checks = { added: [...(broken && !had ? [broken] : []), ...added.filter((c) => !wanted.includes(c)).map((c) => (c.glyphs ? { ...c, glyphs: engine.openLetters(p, c)! } : c))], settled: [...(before && !broken ? [before] : []), ...mended] }, kept = findings.filter((f) => engine.isAccepted(p, f))
      const worse = findings.filter((f) => f.change === 'worse' && !kept.includes(f)), better = findings.filter((f) => f.change === 'better')
      const list = (title: string, xs: string[]) => (xs.length ? [`${title}:`, ...xs.map((x) => `- ${x}`)] : [])
      const skinned = JSON.stringify(p.skin) !== JSON.stringify(after.skin) ? ['The skin is not judged: letters are compared without it. Look at it with render_specimen.'] : []
      const lines = [...list('Worse', worse.map((f) => f.text)), ...list('Better', better.map((f) => f.text)), ...list('Accepted by the designer (leave as they are)', [...kept.map((f) => f.text), ...wanted.map(say)]), ...list('Checks it adds', checks.added.map(say)), ...list('Checks it settles', checks.settled.map(say)), ...list('Already so without it', broken && had ? [say(broken)] : [])]
      return { text: [`Proposal ${proposalId} against the font as it is now (rev ${p.rev}).`, ...(lines.length ? lines : ['Nothing to report: no pair, counter, colour or weight changed enough to notice, and the checks are the same.']), ...skinned].join('\n'), data: { proposalId, rev: p.rev, worse, better, accepted: kept, acceptedChecks: wanted, checks } }
    } catch (e) {
      return { text: [`Lab checks could not run, so nothing is known about this ${after ? 'proposal' : 'font'}: ${e instanceof Error ? e.message : e}`, ...(broken ? [say(broken)] : [])].join('\n'), data: { skipped: true, ...(broken && { features: broken }) } }
    }
  },

  build_release: async ({ lab, projectId }) => {
    const r = await lab.releaser.release(await lab.store.get(projectId))
    return {
      text: `Release built from rev ${r.rev}${r.companion ? ` together with its ${r.companion.half} "${r.companion.id}" (rev ${r.companion.rev}), as one family` : ''}: ${r.files.map((f) => `${f.name} (${(f.bytes / 1024).toFixed(1)} KB)`).join(', ')}. Fallback: size-adjust ${r.fallback.sizeAdjust}%. Specimen: ${lab.baseUrl}${r.specimenUrl}${r.missing.length ? `\n\nNot drawn, so left out of the files (${r.missing.length}): ${r.missing.slice(0, 120).join(' ')}${r.missing.length > 120 ? ' …' : ''}. If only one case of a letter is drawn, the other types it.` : ''}\n\nfonts.css:\n${r.css}`,
      data: r,
    }
  },

  run_qa: async ({ lab, projectId }) => {
    const r = (await lab.releaser.qa(await lab.store.get(projectId))) as {
      rev: number
      mark: string
      at: string
      companion?: { id: string; rev: number; mark: string; half: string }
      note?: string
      unable?: string[]
      ots: { file: string; pass: boolean; unable?: boolean; message: string }[]
      fontbakery: { group: string; counts: Record<string, number>; issues: { id: string; status: string; title: string; file: string; messages: string[] }[]; error?: string }[]
    }
    const lines = [
      `QA of release rev ${r.rev}${r.companion ? ` and its ${r.companion.half} "${r.companion.id}" (rev ${r.companion.rev})` : ''}`,
      ...(r.note ? [r.note] : []),
      ...(r.unable ? [`Not checked, so not passed either (${r.unable.length}), among them ${r.unable.slice(0, 12).join(', ')}. The failures below stand; repeat run_qa once they are solved.`] : []),
      `OTS: ${r.ots.filter((o) => o.pass).length}/${r.ots.length} pass${r.ots.filter((o) => !o.pass).map((o) => `\n  ${o.unable ? 'NOT CHECKED' : 'FAIL'} ${o.file}: ${o.message}`).join('')}`,
      ...r.fontbakery.map((g) => { const cut = g.issues.slice(25).reduce<Record<string, number>>((n, i) => ({ ...n, [i.status]: (n[i.status] ?? 0) + 1 }), {}); return `Font Bakery [${g.group}] ${g.error ? `error: ${g.error}` : compact(g.counts)}\n${g.issues.slice(0, 25).map((i) => `  ${i.status} ${i.id} (${i.file}): ${(i.messages[0] ?? i.title).slice(0, 300)}`).join('\n')}${g.issues.length > 25 ? `\n  … ${compact(cut)}` : ''}` }),
    ]
    return { text: lines.join('\n'), data: r }
  },

  list_history: async ({ lab, projectId }, { limit }) => {
    const h = (await lab.store.history(projectId)).slice(0, limit)
    return { text: h.map((e) => `rev ${e.rev} · ${e.author} · ${e.at} · ${e.message}`).join('\n'), data: h }
  },

  list_proposals: async ({ lab, projectId }, { status }) => {
    const all = (await lab.store.proposals(projectId)).filter((x) => !status || x.status === status), pieces = await letteringOf(lab).standing(projectId, status)
    const lines = [...pieceNotes(pieces), ...all.map((x) => `${x.id} [${x.status}] ${x.author}: ${x.title}`), ...pieces.map(pieceLine)]
    return {
      text: lines.join('\n') || 'No proposals.',
      // one for a piece changes nothing of the typeface: its patch is empty
      data: [...all.map((x) => (x.patch.glyphEdits ? { ...x, patch: { ...x.patch, glyphEdits: withoutPaths(x.patch.glyphEdits) } } : x)), ...pieces.map(({ composition: _, ...x }) => ({ ...x, kind: 'lettering', patch: {} }))],
    }
  },

  restore: async (ctx, { rev, title, rationale }) => {
    await ctx.lab.store.snapshot(ctx.projectId, rev, { use: true })
    return commit(ctx, title ?? `Restore rev ${rev}`, rationale, { restore: rev })
  },
}

export const isTool = (name: string): name is ToolName => name in TOOL_SPECS

/** Validate input against the shared spec and run the tool. Throws HttpError(400) on invalid input. */
const run = async (ctx: ToolCtx, name: string, input: unknown): Promise<ToolResult> => {
  if (isLetteringTool(name)) return runLetteringTool(ctx, name, input)
  if (!isTool(name)) throw badRequest(`unknown tool "${name}"`)
  const parsed = TOOL_SPECS[name].input.safeParse(input ?? {})
  if (!parsed.success) throw badRequest(`invalid input for ${name}: ${z.prettifyError(parsed.error)}`)
  return (impl[name] as (c: ToolCtx, i: unknown) => Promise<ToolResult>)(ctx, parsed.data)
}

/** Said before the answer of a call that asked for auto mode and left proposals instead. */
const AUTO_OFF = 'Nothing was applied: auto mode is off in this lab, so each change is a proposal that waits for the designer. Only the designer turns it on, by setting FONTLAB_ALLOW_AUTO=1 for the server of the lab, the one that `bun run dev` starts; in the MCP config of an agent it does nothing. Drawings are proposals even then.'
const leftProposals = (name: string, { data }: ToolResult) => {
  const { proposalId, proposals } = (data ?? {}) as { proposalId?: string; proposals?: unknown[] }
  return (isLetteringTool(name) ? LETTERING_TOOL_SPECS[name] : TOOL_SPECS[name as ToolName]).mutating && !!(proposalId || proposals?.length)
}

/** The one door to every tool, over HTTP, MCP and the agent of the app: without the opt-in of the server, auto mode proposes. */
export const runTool = async (ctx: ToolCtx, name: string, input: unknown): Promise<ToolResult> => {
  if (ctx.mode !== 'auto' || ctx.lab.allowAuto) return run(ctx, name, input)
  const r = await run({ ...ctx, mode: 'propose' }, name, input)
  return leftProposals(name, r) ? { ...r, text: `${AUTO_OFF}\n${r.text}` } : r
}

export const toolList = () => [
  ...Object.entries(TOOL_SPECS).map(([name, s]) => ({ name, description: s.description, mutating: s.mutating, inputSchema: z.toJSONSchema(s.input) })),
  ...letteringToolList(),
]
