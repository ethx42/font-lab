import type { Drawing, Frame, OutlineLayer } from '../drawing'
import { isEmptyDrawing } from '../checks'
import { outlineOf } from '../outline-ops'
import type { Params } from '../params'
import { type GlyphEdit, type Master, type Project, defaultMaster, glyphDefs, masterParams } from '../project'
import type { Completion, Deltas } from './complete'

type Fills = Record<string, { drawing?: Drawing; paramDeltas?: Deltas }>
/** What a completion proposes. `fill`: it only reaches letters nobody has drawn, and the drawn ones stay as they look (see `fillEdits`). */
export type FillPatch = { fill: true; masters?: { id: string; params: Partial<Params> }[]; glyphEdits?: Fills; blank?: { kept: string[] } }
export type CompletionGroup = { id: 'perillas' | 'minusculas' | 'mayusculas' | 'cifras' | 'signos'; label: string; letters: string[]; patch: FillPatch }

const kin = (was: number, now: number, v: number) => (was ? (v * now) / was : v + now - was)

/**
 * The glyph edits of `p` once its masters are `masters` and `fills` have landed. Read when the patch is accepted, not when it was proposed:
 * - a letter that is drawn by then keeps its drawing, whatever the fill says;
 * - outlines, drawn or new, stay exactly as they are seen under the new slant and spacing;
 * - a skeleton takes the new knobs as the ones it was drawn with, so it does not stretch to follow them.
 * That is what makes the groups of a completion give the same family in any order.
 */
export const fillEdits = (p: Project, masters: Master[], fills: Fills = {}): Project['glyphEdits'] => {
  const next = { ...p, masters }, before = masterParams(defaultMaster(p)), after = masterParams(defaultMaster(next)), to = new Map(masters.map((m) => [m.id, masterParams(m)]))
  const still = p.masters.every((m) => { const a = masterParams(m), b = to.get(m.id)!; return a.slant === b.slant && a.spacing === b.spacing })
  const stamp = (id: string, l: OutlineLayer): OutlineLayer => ({ ...l, slant: to.get(id)!.slant, spacing: to.get(id)!.spacing })
  const hold = (name: string, e: GlyphEdit): GlyphEdit => {
    const dr = e.drawing
    if (!dr) return e
    if (dr.kind === 'strokes') {
      const ref = Object.fromEntries(Object.entries(dr.ref).map(([k, v]) => [k, before[k as keyof Frame] === after[k as keyof Frame] ? v : kin(before[k as keyof Frame], after[k as keyof Frame], v)])) as Frame
      return { ...e, drawing: { ...dr, ref } }
    }
    if (still) return e
    const seen = outlineOf({ ...p, glyphEdits: { ...p.glyphEdits, [name]: { ...e, retouch: undefined } } }, name).masters
    return { ...e, drawing: { ...dr, masters: Object.fromEntries(Object.entries(seen).map(([id, l]) => [id, stamp(id, l)])) } }
  }
  const out = Object.fromEntries(Object.entries(p.glyphEdits).map(([n, e]) => [n, hold(n, e)]))
  for (const [name, { drawing, paramDeltas }] of Object.entries(fills)) {
    const cur = p.glyphEdits[name], had = Object.entries(cur?.paramDeltas ?? {})
    // a correction made since the completion was worked out wins
    const deltas = paramDeltas && had.every(([k, v]) => paramDeltas[k as keyof Deltas] === v) ? paramDeltas : undefined
    if (cur?.drawing && !isEmptyDrawing(p, name)) continue
    const { drawing: _d, retouch: _r, nudges: _n, paramDeltas: _p, ...mine } = cur ?? {}
    if (drawing) out[name] = { ...mine, drawing: drawing.kind === 'outline' ? { ...drawing, masters: Object.fromEntries(Object.entries(drawing.masters).map(([id, l]) => [id, stamp(id, l)])) } : drawing }
    else if (cur?.drawing || deltas) {
      const { drawing: _empty, ...rest } = cur ?? {}
      out[name] = { ...rest, ...(deltas && { paramDeltas: deltas }) }
    }
  }
  return out
}

/** A completion as patches to accept or reject one by one, in any order: the knobs with the letters they draw, then the letters made of parts, by kind. `names` keeps only those letters; the knobs come along only when one of them needs them. */
export const completionPatches = (p: Project, c: Completion, names = c.letters.map((l) => l.name)): CompletionGroup[] => {
  const some = new Set(names), chosen = c.letters.filter((l) => some.has(l.name)), knobs = chosen.filter((l) => l.how === 'perillas'), kind = new Map(glyphDefs(p.charset, p.library).map((d) => [d.name, d.category]))
  const deltas = knobs.filter((l) => l.deltas || p.glyphEdits[l.name]?.drawing), masters = p.masters.map((m) => ({ id: m.id, params: Object.fromEntries(Object.entries(c.params[m.id] ?? {}).filter(([k, v]) => m.params[k as keyof Params] !== v)) as Partial<Params> })).filter((m) => Object.keys(m.params).length)
  const useful = knobs.length > 0 && (knobs.some((l) => p.blank && !p.blank.kept.includes(l.name)) || masters.length > 0 || deltas.length > 0)
  const parts = (id: CompletionGroup['id'], label: string, is: (category?: string) => boolean): CompletionGroup[] => {
    const ls = chosen.filter((l) => l.drawing && is(kind.get(l.name)))
    return ls.length ? [{ id, label, letters: ls.map((l) => l.name), patch: { fill: true, glyphEdits: Object.fromEntries(ls.map((l) => [l.name, { drawing: l.drawing }])) } }] : []
  }
  return [
    ...(useful ? [{ id: 'perillas' as const, label: 'perillas y letras que salen de ellas', letters: knobs.map((l) => l.name), patch: { fill: true as const, ...(masters.length && { masters }), ...(deltas.length && { glyphEdits: Object.fromEntries(deltas.map((l) => [l.name, { ...(l.deltas && { paramDeltas: l.deltas }) }])) }), ...(p.blank && { blank: { kept: knobs.map((l) => l.name) } }) } }] : []),
    ...parts('minusculas', 'minúsculas hechas con partes', (k) => k === 'lower'),
    ...parts('mayusculas', 'mayúsculas hechas con partes', (k) => k === 'upper'),
    ...parts('cifras', 'cifras hechas con partes', (k) => k === 'figure'),
    ...parts('signos', 'signos hechos con partes', (k) => k !== 'lower' && k !== 'upper' && k !== 'figure'),
  ]
}
