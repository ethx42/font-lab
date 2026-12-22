/** Changes at random, for the judge's tests and its calibration (scripts/juez.ts). */
import { signature } from './drawing'
import { PARAM_SPECS, paramApplies } from './params'
import { type NumericParam, type Project, buildMaster, defaultMaster, glyphDefs, masterParams } from './project'

/** Repeatable draws in 0..1. */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export type Change = { what: string; kind: string; project: Project }
/** One of what a designer does in a few seconds: a knob a little, a knob on one master, a margin, a knob for one letter, a point. */
export const nudge = (p: Project, r: () => number, size = 1): Change => {
  const pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)], q = defaultMaster(p).params, both = () => (r() < 0.5 ? -1 : 1) * (0.25 + 0.75 * r()) * size
  const knobs = PARAM_SPECS.filter((s) => !s.options && s.key !== 'slant' && paramApplies(p.library, q, s.key)), letters = glyphDefs(p.charset, p.library).filter((d) => d.unicode !== null && /[A-Za-z0-9]/.test(String.fromCodePoint(d.unicode)))
  const s = pick(knobs), by = Number((both() * 0.08 * (s.max! - s.min!)).toFixed(4)), k = s.key as NumericParam, name = pick(letters).name, kind = pick(['perilla', 'maestro', 'margen', 'delta', 'punto'])
  const clamp = (v: number) => Math.min(s.max!, Math.max(s.min!, v)), edit = (e: object) => ({ ...p, glyphEdits: { ...p.glyphEdits, [name]: { ...p.glyphEdits[name], ...e } } })
  if (kind === 'perilla') return { kind, what: `${s.label} ${by > 0 ? '+' : ''}${by}`, project: { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, [k]: clamp(masterParams(m)[k] + by) } })) } }
  if (kind === 'maestro') { const id = pick(p.masters).id; return { kind, what: `${s.label} ${by > 0 ? '+' : ''}${by} en ${id}`, project: { ...p, masters: p.masters.map((m) => (m.id === id ? { ...m, params: { ...m.params, [k]: clamp(masterParams(m)[k] + by) } } : m)) } } }
  if (kind === 'margen') { const side = pick(['lsb', 'rsb']), v = Math.round(both() * 16); return { kind, what: `${name} ${side} ${v}`, project: edit({ [side]: v }) } }
  if (kind === 'delta') return { kind, what: `${name}: ${s.label} ${by}`, project: edit({ paramDeltas: { [k]: by } }) }
  const [g] = buildMaster(p, defaultMaster(p), new Set([name])), c = Math.floor(r() * g.contours.length), i = Math.floor(r() * (g.contours[c]?.length ?? 1)), dx = Math.round(both() * 12), dy = Math.round(both() * 12)
  return { kind, what: `${name}: un punto ${dx}, ${dy}`, project: edit({ retouch: { sig: signature(g.contours), moves: [[c, i, dx, dy]] } }) }
}
