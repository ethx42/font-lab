/** The fonts and shorthands the judge's tests share. */
import '@lab/lettering/src/libraries'
import { STARTS } from '@lab/lettering/src/starts'
import { frameOf } from './drawing'
import { type Finding, judge, readFont } from './judge'
import { type GlyphEdit, type Project, defaultMaster, newProject } from './project'

export const SLOW = 120_000
export const make = (id: string) => STARTS.find((s) => s.id === id)!.make('x', 'X')
export const all = (p: Project, by: Record<string, number>, only?: string): Project => ({ ...p, masters: p.masters.map((m) => (only && m.id !== only ? m : { ...m, params: { ...m.params, ...Object.fromEntries(Object.entries(by).map(([k, v]) => [k, (m.params[k as 'weight'] ?? 0) + v])) } })) })
export const edit = (p: Project, glyphEdits: Record<string, GlyphEdit>): Project => ({ ...p, glyphEdits: { ...p.glyphEdits, ...glyphEdits } })
export const lab = newProject('demo', 'Lab Sans'), read = readFont(lab)
export const says = (p: Project, from = read) => judge(from, readFont(p))
export const ids = (fs: Finding[], change: Finding['change']) => fs.filter((f) => f.change === change).map((f) => f.id)

const q = defaultMaster(lab).params
const skeleton = (d: string[], side: number): GlyphEdit => ({ drawing: { kind: 'strokes', strokes: d.map((x) => ({ d: x })), ref: frameOf(q), lsb: side, rsb: side } })
const h = q.weight / 2
export const tail = skeleton([`M 0 ${q.ascender} L 0 150 C 0 70 40 ${h} 110 ${h} L 202 ${h}`], 70)
export const bars = skeleton([`M 130 0 L 130 ${q.capHeight}`, `M -52 ${q.capHeight - h} L 312 ${q.capHeight - h}`, `M -52 ${h} L 312 ${h}`], 50)
export const repaired = edit(lab, { l: tail, I: bars })
