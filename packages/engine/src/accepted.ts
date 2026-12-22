/** «Lo quiero así»: notices the designer has seen and wants. They go quiet, stay listed so they can be taken back, and speak again only
 * when the thing gets clearly worse. Kept in the project (`accepted`), so agents leave them alone too; only the designer writes it. */
import type { Check } from './checks'
import { type Finding, type FindingKind, NOTICE } from './judge'
import type { Project } from './project'

/** How much worse than when it was accepted a finding has to be to come back: one more step of what is noticed at all. */
const AGAIN: Record<FindingKind, number> = { alike: NOTICE.rise, counter: NOTICE.light, colour: NOTICE.tone / 2, uneven: NOTICE.uneven, step: NOTICE.step, broken: 0 }

/** What breaks the file is no matter of taste. */
export const canAccept = (x: Finding | Check) => ('kind' in x ? x.kind !== 'broken' && x.change === 'worse' : x.severity !== 'error')
export const isAccepted = (p: Pick<Project, 'accepted'>, f: Finding) => {
  const at = p.accepted?.[f.id]
  return canAccept(f) && at !== undefined && f.to <= (f.id.endsWith(':familia') ? 1.25 * at : at + AGAIN[f.kind])
}

/** A check is accepted letter by letter: a new letter with the same trouble is news. */
const keysOf = (c: Check) => (c.glyphs?.length ? c.glyphs.map((g) => `check:${c.id}/${g}`) : [`check:${c.id}`])
/** The letters of a check still to be looked at; null when the designer wants it all as it is. */
export const openLetters = (p: Pick<Project, 'accepted'>, c: Check): string[] | null => {
  if (!canAccept(c) || !p.accepted) return c.glyphs ?? []
  const open = keysOf(c).filter((k) => !(k in p.accepted!))
  return open.length ? (c.glyphs ?? []).filter((g) => open.includes(`check:${c.id}/${g}`)) : null
}

const withKeys = (p: Project, keys: [string, number | null][]): Project => {
  const next = Object.fromEntries([...Object.entries(p.accepted ?? {}).filter(([k]) => !keys.some(([x]) => x === k)), ...keys.filter((k): k is [string, number] => k[1] !== null)])
  const { accepted: _, ...rest } = p
  return Object.keys(next).length ? { ...rest, accepted: next } : rest
}
export const accept = (p: Project, x: Finding | Check): Project => (canAccept(x) ? withKeys(p, 'kind' in x ? [[x.id, x.to]] : keysOf(x).map((k) => [k, 1])) : p)
export const unaccept = (p: Project, x: Finding | Check): Project => withKeys(p, ('kind' in x ? [x.id] : keysOf(x)).map((k) => [k, null]))
