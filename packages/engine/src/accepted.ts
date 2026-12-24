/** «Lo quiero así»: notices the designer has seen and wants. They go quiet, stay listed so they can be taken back, and speak again only
 * when the thing gets clearly worse. Kept in the project (`accepted`), so agents leave them alone too; only the designer writes it. */
import type { Check } from './checks'
import { type Finding, type FindingKind, NOTICE, and, nameOf, sentence } from './judge'
import { type Project, defaultMaster } from './project'

/** How much worse than when it was accepted a finding has to be to come back: one more step of what is noticed at all. */
const AGAIN: Record<FindingKind, number> = { alike: NOTICE.rise, counter: NOTICE.light, colour: NOTICE.tone / 2, uneven: NOTICE.uneven, step: NOTICE.step, broken: 0 }

/** What breaks the file is no matter of taste. */
export const canAccept = (x: Finding | Check) => ('kind' in x ? x.kind !== 'broken' && x.change === 'worse' : x.severity !== 'error')
const quiet = (at: Record<string, number>, f: Pick<Finding, 'id' | 'kind' | 'to'>) => Object.hasOwn(at, f.id) && f.to <= at[f.id] + AGAIN[f.kind]
/** A notice about many is wanted one by one: it stays quiet while at most a quarter of them are news. */
export const isAccepted = (p: Pick<Project, 'accepted'>, f: Finding) => {
  const at = p.accepted
  return !!at && canAccept(f) && (f.each ? f.each.filter((x) => !quiet(at, x)).length <= f.each.length / 4 : quiet(at, f))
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
export const accept = (p: Project, x: Finding | Check): Project => (canAccept(x) ? withKeys(p, 'kind' in x ? (x.each ?? [x]).map((f) => [f.id, f.to]) : keysOf(x).map((k) => [k, 1])) : p)
export const unaccept = (p: Project, x: Finding | Check): Project => withKeys(p, ('kind' in x ? (x.each ?? [x]).map((f) => f.id) : keysOf(x)).map((k) => [k, null]))

type Wanted = Exclude<FindingKind, 'broken'>
const WANTED: Record<Wanted, [one: (of: string[]) => string, many: (n: number) => string]> = {
  alike: [([a, b]) => `${sentence(and(nameOf(a), nameOf(b)))} se parecen.`, (n) => `${n} pares de letras se parecen.`],
  counter: [([c]) => `El hueco ${`de ${nameOf(c)}`.replace('de el ', 'del ')}, cerrado.`, (n) => `${n} huecos, cerrados.`],
  colour: [([c]) => `${sentence(nameOf(c))}, con otro gris que las demás.`, (n) => `${n} minúsculas, con otro gris que las demás.`],
  uneven: [() => 'El gris del texto, desigual.', () => ''],
  step: [([a, b]) => `${and(a, b)}, casi con el mismo grosor.`, (n) => `${n} parejas de pesos, casi con el mismo grosor.`],
}
const SHOWN = 8
/** Everything the designer said they want, also what today's changes do not touch: it can be taken back months later. */
export const wanted = (p: Project): Finding[] => {
  const all = Object.entries(p.accepted ?? {}).flatMap(([id, to]) => {
    const [kind, of = ''] = id.split(':'), letters = of.split('/').filter(Boolean)
    return Object.hasOwn(WANTED, kind) && (kind === 'uneven' || letters.length === (kind === 'alike' || kind === 'step' ? 2 : 1)) ? [{ id, kind: kind as Wanted, letters, to }] : []
  })
  const rest = { change: 'worse' as const, glyphs: [], master: defaultMaster(p).id, from: 0 }
  return (Object.keys(WANTED) as Wanted[]).flatMap((kind): Finding[] => {
    const mine = all.filter((f) => f.kind === kind), [one, many] = WANTED[kind]
    if (mine.length > SHOWN) return [{ ...rest, id: `${kind}:todo`, kind, letters: [], each: mine, to: mine.length, text: many(mine.length) }]
    // the weights of a step are no letters to draw
    return mine.map((f) => (kind === 'step' ? { ...rest, ...f, letters: [], text: one(f.letters.map((id) => p.masters.find((m) => m.id === id)?.name ?? id)) } : { ...rest, ...f, text: one(f.letters) }))
  })
}

/** Accepted letters of checks that say nothing now: they would keep quiet if the trouble came back, so they are listed too. */
export const asleep = (p: Pick<Project, 'accepted'>, checks: Check[]) => { const live = new Set(checks.flatMap(keysOf)); return Object.keys(p.accepted ?? {}).filter((k) => k.startsWith('check:') && !live.has(k)) }
export const unacceptKeys = (p: Project, keys: string[]) => withKeys(p, keys.map((k) => [k, null]))

/** What a change adds to the checks and what it settles: a check that was not there, or its new letters. */
export const checksChange = (before: Check[], after: Check[]) => {
  const news = (from: Check[], to: Check[]) => to.filter((c) => c.severity !== 'info').flatMap((c) => {
    const old = from.filter((x) => x.id === c.id && x.severity !== 'info'), glyphs = c.glyphs?.filter((g) => !old.some((x) => x.glyphs?.includes(g)))
    return !old.length ? [c] : glyphs?.length ? [{ ...c, glyphs }] : []
  })
  return { added: news(before, after), settled: news(after, before) }
}
