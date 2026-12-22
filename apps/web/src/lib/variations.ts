import { PARAM_SPECS, defaultMaster, masterParams, paramApplies, type ParamSpec, type Project } from '@lab/engine'
import { applyParam } from './store'
import { rng } from './texts'

export type Group = ParamSpec['group']
export const GROUPS: Group[] = ['Proporciones', 'Color', 'Forma', 'Remates', 'Ritmo']
const numeric = PARAM_SPECS.filter((s) => !s.options && s.min !== undefined && s.max !== undefined)
/** The knobs this family's library draws with: the others would vary nothing. */
export const knobsOf = (p: Project) => numeric.filter((s) => paramApplies(p.library, masterParams(defaultMaster(p)), s.key))
export const SHAPE: Group[] = ['Color', 'Forma', 'Remates']
const clamp = (s: ParamSpec, v: number) => Math.min(s.max!, Math.max(s.min!, v))
export const COUNT = 8

export const dv = (p: Project) => masterParams(defaultMaster(p)) as unknown as Record<string, number>

/** Same delta on every master (relative to the default master) keeps the family interpolable. */
const withDefaults = (base: Project, values: Record<string, number>) =>
  Object.entries(values).reduce((acc, [k, v]) => applyParam(acc, 'all', k as ParamSpec['key'], v), base)

export const mutate = (base: Project, seed: number, temp: number, groups: Set<Group>) => {
  const r = rng(seed)
  const d = dv(base)
  const vals: Record<string, number> = {}
  for (const s of knobsOf(base)) {
    if (!groups.has(s.group)) continue
    const span = (s.max! - s.min!) * 0.5 * temp
    const step = s.step ?? 0.001
    vals[s.key] = Math.round(clamp(s, d[s.key] + (r() * 2 - 1) * span) / step) * step
  }
  return withDefaults(base, vals)
}

export const lerpProject = (a: Project, b: Project, t: number): Project => ({
  ...a,
  masters: a.masters.map((m, i) => {
    const mb = masterParams(b.masters[i]) as unknown as Record<string, number>
    const ma = masterParams(m) as unknown as Record<string, number>
    return { ...m, params: { ...m.params, ...Object.fromEntries(numeric.map((s) => [s.key, ma[s.key] + (mb[s.key] - ma[s.key]) * t])) } }
  }),
})

export const breed = (a: Project, b: Project, seed: number, temp: number, groups: Set<Group>) =>
  Array.from({ length: COUNT }, (_, i) => {
    const r = rng(seed * 977 + i)
    const da = dv(a), db = dv(b)
    const vals = Object.fromEntries(knobsOf(a).map((s) => [s.key, r() < 0.5 ? da[s.key] : db[s.key]]))
    return mutate(withDefaults(a, vals), seed * 31 + i, temp * 0.25, groups)
  })

export const changes = (from: Project, to: Project) => {
  const a = dv(from), b = dv(to)
  return knobsOf(from)
    .map((s) => ({ s, d: (b[s.key] - a[s.key]) / (s.max! - s.min!) }))
    .filter((x) => Math.abs(x.d) > 0.004)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
}
