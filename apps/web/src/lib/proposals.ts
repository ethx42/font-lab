import { PARAM_SPECS, fullSkin, isSkin, masterParams, patchLetters, skinDef, type GlyphEdit, type LettersPatch, type Params, type Project, type Skin } from '@lab/engine'
import type { RawProposal } from './api'
import type { Conflict } from './store'
import { editKey } from './engine'

export type Change =
  | { kind: 'param'; master: string; masterName: string; key: keyof Params; label: string; from: unknown; to: unknown }
  | { kind: 'glyph'; glyph: string; summary: string; /** its own drawing or retouch changes, not only its knobs */ drawn: boolean }
  | { kind: 'kern'; pair: string; from: number; to: number }
  | { kind: 'meta'; key: string; from: unknown; to: unknown }
  | { kind: 'skin'; label: string; from: string | number; to: string | number }

export type Proposal = {
  id: string
  role: string
  title: string
  rationale: string
  status: 'pending' | 'accepted' | 'rejected' | string
  createdAt?: string
  raw: RawProposal
}

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v))

export const normalizeProposal = (r: RawProposal): Proposal => ({
  id: String(r.id),
  role: str(r.role ?? r.author ?? r.agent ?? 'agente').replace(/^agent:/, ''),
  title: str(r.title ?? r.summary ?? r.goal ?? r.message ?? 'Propuesta'),
  rationale: str(r.rationale ?? r.explanation ?? r.reason ?? r.description ?? ''),
  status: str(r.status ?? 'pending').replace(/^open$/, 'pending'),
  createdAt: str(r.createdAt ?? r.at ?? r.created ?? '') || undefined,
  raw: r,
})

type Patch = LettersPatch & {
  params?: Record<string, Partial<Params>>
  masters?: { id: string; params?: Partial<Params> }[]
  kerning?: { manual?: Record<string, number | null>; auto?: boolean; strength?: number }
  meta?: Partial<Project['meta']>
  brief?: Partial<Project['brief']>
  features?: Partial<Project['features']>
}

const isParamsLike = (o: unknown) => !!o && typeof o === 'object' && Object.keys(o as object).some((k) => PARAM_SPECS.some((s) => s.key === k))

const applyParams = (p: Project, target: string, params: Partial<Params>): Project => ({
  ...p,
  masters: p.masters.map((m) => (target === 'all' || target === '*' || m.id === target ? { ...m, params: { ...m.params, ...params } } : m)),
})

export const applyPatch = (p: Project, patch: Patch): Project => {
  let out = p
  if (patch.params) {
    out = isParamsLike(patch.params)
      ? applyParams(out, 'all', patch.params as Partial<Params>)
      : Object.entries(patch.params).reduce((acc, [mid, ps]) => applyParams(acc, mid, ps), out)
  }
  for (const m of patch.masters ?? []) if (m.params) out = applyParams(out, m.id, m.params)
  const shared = Object.fromEntries((patch.masters ?? []).flatMap((m) => Object.entries(m.params ?? {}).filter(([k]) => PARAM_SPECS.find((x) => x.key === k)?.options)))
  if (Object.keys(shared).length) out = applyParams(out, 'all', shared as Partial<Params>)
  out = patchLetters(p, patch, out.masters)
  if (patch.kerning) {
    const manual = { ...out.kerning.manual }
    for (const [pair, v] of Object.entries(patch.kerning.manual ?? {})) v ? (manual[pair] = Math.round(v)) : delete manual[pair]
    out = { ...out, kerning: { ...out.kerning, ...patch.kerning, manual } }
  }
  if (patch.meta) out = { ...out, meta: { ...out.meta, ...patch.meta } }
  if (patch.brief) out = { ...out, brief: { ...out.brief, ...patch.brief } }
  if (patch.features) out = { ...out, features: { ...out.features, ...patch.features } }
  return out
}

type Op = { op?: string; tool?: string; type?: string; name?: string; input?: Record<string, unknown>; args?: Record<string, unknown> } & Record<string, unknown>

const applyOp = (p: Project, op: Op): Project => {
  const kind = str(op.op ?? op.tool ?? op.type ?? op.name)
  const a = (op.input ?? op.args ?? op) as Record<string, unknown>
  if (/param/.test(kind)) return applyParams(p, str(a.master ?? a.masterId ?? 'all') || 'all', (a.params ?? a.values ?? {}) as Partial<Params>)
  if (/glyph/.test(kind) && a.glyph) return applyPatch(p, { glyphEdits: { [str(a.glyph)]: (a.edit ?? a.glyphEdit ?? null) as GlyphEdit | null } })
  if (/kern/.test(kind)) {
    const manual = (a.manual ?? (a.pair ? { [str(a.pair)]: Number(a.value) } : a.pairs)) as Record<string, number> | undefined
    return applyPatch(p, { kerning: { manual } })
  }
  if (/meta/.test(kind)) return applyPatch(p, { meta: (a.meta ?? a) as Partial<Project['meta']> })
  if (/brief/.test(kind)) return applyPatch(p, { brief: (a.brief ?? a) as Partial<Project['brief']> })
  return p
}

/** Best-effort: build the project as it would look after accepting. */
export const proposedProject = (current: Project, pr: Proposal): Project | null => {
  const r = pr.raw as Record<string, unknown>
  const full = (r.project ?? r.after ?? r.proposed) as Project | undefined
  if (full && Array.isArray(full.masters)) return { ...full, id: current.id, rev: current.rev }
  const patch = (r.patch ?? r.changes ?? r.diff ?? r.delta) as Patch | Op[] | undefined
  const ops = (r.ops ?? r.operations ?? r.edits ?? r.toolCalls) as Op[] | undefined
  let out = current
  let touched = false
  if (Array.isArray(patch)) (out = patch.reduce(applyOp, out)), (touched = true)
  else if (patch && typeof patch === 'object') (out = applyPatch(out, patch)), (touched = true)
  if (Array.isArray(ops)) (out = ops.reduce(applyOp, out)), (touched = true)
  if (!touched && (r.params || r.glyphEdits || r.kerning)) (out = applyPatch(out, r as Patch)), (touched = true)
  return touched ? out : null
}

const fmt = (v: unknown) => (typeof v === 'number' ? (Math.abs(v) < 10 && !Number.isInteger(v) ? v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') : String(Math.round(v * 100) / 100)) : String(v))
export const fmtVal = fmt

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
/** What the drawing of a letter is now, in the words the editor uses. */
const drawingSummary = (a?: GlyphEdit, b?: GlyphEdit) => {
  const x = a?.drawing, y = b?.drawing
  if (editKey({ drawing: x }) === editKey({ drawing: y })) return []
  if (!y) return [`sin ${x!.kind === 'outline' ? 'contorno propio' : 'trazo propio'}: vuelve a las perillas`]
  const again = x?.kind === y.kind ? ' (cambia)' : ''
  return [y.kind === 'outline' ? `contorno propio${again}` : `trazo propio${again}, ${plural(y.strokes.length, 'trazo')}`]
}
const retouchSummary = (a?: GlyphEdit, b?: GlyphEdit) => {
  if (editKey({ retouch: a?.retouch }) === editKey({ retouch: b?.retouch })) return []
  return [b?.retouch ? `retoque de ${plural(b.retouch.moves.length, 'punto')}` : 'sin retoque']
}

const editSummary = (a?: GlyphEdit, b?: GlyphEdit) => {
  const parts: string[] = [...drawingSummary(a, b), ...retouchSummary(a, b)]
  if ((a?.lsb ?? 0) !== (b?.lsb ?? 0)) parts.push(`lsb ${fmt(a?.lsb ?? 0)} → ${fmt(b?.lsb ?? 0)}`)
  if ((a?.rsb ?? 0) !== (b?.rsb ?? 0)) parts.push(`rsb ${fmt(a?.rsb ?? 0)} → ${fmt(b?.rsb ?? 0)}`)
  const na = a?.nudges?.length ?? 0, nb = b?.nudges?.length ?? 0
  if (JSON.stringify(a?.nudges ?? []) !== JSON.stringify(b?.nudges ?? [])) parts.push(`nodos ${na} → ${nb}`)
  const keys = new Set([...Object.keys(a?.paramDeltas ?? {}), ...Object.keys(b?.paramDeltas ?? {})])
  for (const k of keys) {
    const x = (a?.paramDeltas as Record<string, number>)?.[k] ?? 0, y = (b?.paramDeltas as Record<string, number>)?.[k] ?? 0
    if (x !== y) parts.push(`${PARAM_SPECS.find((s) => s.key === k)?.label ?? k} Δ ${fmt(x)} → ${fmt(y)}`)
  }
  if ((a?.note ?? '') !== (b?.note ?? '')) parts.push('nota')
  return parts.join(' · ') || 'sin cambios'
}

const skinName = (s?: Skin) => (!s ? 'sin piel' : isSkin(s.id) ? skinDef(s.id).label : s.id)
/** Another skin is one change; the same one says which knobs move. */
const skinChanges = (a?: Skin, b?: Skin): Change[] => {
  if (a?.id !== b?.id || !a || !b || !isSkin(a.id)) return a?.id === b?.id ? [] : [{ kind: 'skin', label: 'Piel', from: skinName(a), to: skinName(b) }]
  const x = fullSkin(a), y = fullSkin(b), name = skinName(a)
  const knobs = Object.entries(skinDef(a.id).knobs).filter(([k]) => x.knobs[k] !== y.knobs[k]).map(([k, s]): Change => ({ kind: 'skin', label: `${name}: ${s.label}`, from: x.knobs[k], to: y.knobs[k] }))
  return x.seed === y.seed ? knobs : [...knobs, { kind: 'skin', label: `${name}: versión`, from: x.seed, to: y.seed }]
}

/** What the notice of a conflict says. The count is left out when it is 0: what it counts is not everything that makes two typefaces differ. */
export const conflictText = ({ reason, author, remote }: Conflict, here: number, n: number) =>
  remote.rev <= here
    ? `El laboratorio tiene ahora otra versión de esta tipografía (revisión ${remote.rev}), que no viene de la que tenías aquí${n ? `: ${n} diferencia${n === 1 ? '' : 's'}.` : '.'}`
    : `${reason === '409'
      ? `El servidor tiene una versión más nueva (rev ${remote.rev}) que no incluye tus últimos cambios.`
      : `${author || 'Un agente'} guardó la rev ${remote.rev} mientras editabas.`}${n ? ` ${n} diferencia${n === 1 ? '' : 's'} con tu copia.` : ''}`

export const diffProjects = (a: Project, b: Project): Change[] => {
  const out: Change[] = []
  for (const mb of b.masters) {
    const ma = a.masters.find((m) => m.id === mb.id)
    if (!ma) continue
    const pa = masterParams(ma), pb = masterParams(mb)
    for (const s of PARAM_SPECS) {
      const x = pa[s.key], y = pb[s.key]
      if (typeof x === 'number' && typeof y === 'number' ? Math.abs(x - y) > 1e-9 : x !== y)
        out.push({ kind: 'param', master: mb.id, masterName: mb.name, key: s.key, label: s.label, from: x, to: y })
    }
  }
  const glyphs = new Set([...Object.keys(a.glyphEdits), ...Object.keys(b.glyphEdits)])
  for (const g of glyphs) {
    const x = a.glyphEdits[g], y = b.glyphEdits[g]
    if (x !== y && ((x?.note ?? '') !== (y?.note ?? '') || (x ? editKey(x) : '') !== (y ? editKey(y) : ''))) out.push({ kind: 'glyph', glyph: g, summary: editSummary(x, y), drawn: !!(drawingSummary(x, y).length + retouchSummary(x, y).length) })
  }
  const pairs = new Set([...Object.keys(a.kerning.manual), ...Object.keys(b.kerning.manual)])
  for (const k of pairs) {
    const x = a.kerning.manual[k] ?? 0, y = b.kerning.manual[k] ?? 0
    if (x !== y) out.push({ kind: 'kern', pair: k, from: x, to: y })
  }
  if (a.kerning.auto !== b.kerning.auto) out.push({ kind: 'meta', key: 'kerning automático', from: a.kerning.auto, to: b.kerning.auto })
  if (a.kerning.strength !== b.kerning.strength) out.push({ kind: 'meta', key: 'fuerza de kerning', from: a.kerning.strength, to: b.kerning.strength })
  for (const k of Object.keys(b.meta) as (keyof Project['meta'])[]) if (a.meta[k] !== b.meta[k]) out.push({ kind: 'meta', key: k, from: a.meta[k], to: b.meta[k] })
  for (const k of Object.keys(b.brief) as (keyof Project['brief'])[])
    if (JSON.stringify(a.brief[k]) !== JSON.stringify(b.brief[k])) out.push({ kind: 'meta', key: `brief.${k}`, from: a.brief[k], to: b.brief[k] })
  out.push(...skinChanges(a.skin, b.skin))
  const own = (p: Project) => (p.extra ?? []).map((o) => o.name).join(', ')
  if (own(a) !== own(b)) out.push({ kind: 'meta', key: 'glifos añadidos', from: own(a) || 'ninguno', to: own(b) || 'ninguno' })
  const kept = (p: Project) => (p.blank ? plural(p.blank.kept.length, 'letra conservada', 'letras conservadas') : 'alfabeto completo')
  if (JSON.stringify(a.blank) !== JSON.stringify(b.blank)) out.push({ kind: 'meta', key: 'lienzo', from: kept(a), to: kept(b) })
  if (a.features.extra !== b.features.extra) out.push({ kind: 'meta', key: 'features', from: '…', to: '…' })
  return out
}
