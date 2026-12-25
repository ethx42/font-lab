import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import type { Bundle, Role } from './bundle'
import { RULE, type Metric } from './stats'

export type Baseline = {
  complete: boolean
  takenAt: string
  minutes: number
  commit: string
  environment: { machine: string; cores: number; chrome: string; bun: string; loadAverages: number[]; busy: boolean; frameMs: number[]; handicapMs: number }
  settings: { sessions: number; runs: Record<string, number>; modes: string[]; only: string | null }
  rule: string
  notes: { lcpElements: string[]; unsettledRuns: number; retried: string[]; worstScheduleDelayMs: number }
  bundle?: Bundle
  metrics: Record<string, Metric>
}

const num = (n: number, unit: string) => (unit === 'bytes' || unit === 'requests' ? n.toLocaleString('en-US') : `${+n.toFixed(Math.abs(n) >= 100 ? 0 : 1)}`)
const table = (head: string[], rows: string[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- ').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')

const ROLES: Role[] = ['entry', 'first-visit', 'lazy']
const START = '<!-- results:start (written by measure.ts) -->', END = '<!-- results:end -->'
const results = (b: Baseline) => {
  const e = b.environment
  const status = [
    !b.complete && '**Incomplete: sessions are missing.**',
    e.busy && '**Taken on a busy machine: provisional, do not use it to decide a merge. Take it again on a quiet one.**',
    b.settings.sessions < 3 && `**${b.settings.sessions} session${b.settings.sessions > 1 ? 's' : ''} instead of 3: provisional, the spread and X mean little, and nothing can be decided with them.**`,
    e.handicapMs > 0 && `**Taken with an artificial handicap of ${e.handicapMs} ms.**`,
  ].filter(Boolean)
  const bundle = b.bundle && [
    '### Bundle (exact bytes)',
    `First visit: the entry files plus every built file asked for before the first letters, in ${b.bundle.visits.loads} cold production loads.${b.bundle.visits.sometimes.length ? ` Asked for in fewer than half of them, and not counted: ${b.bundle.visits.sometimes.join(', ')}.` : ''}`,
    table(['Total', 'Raw', 'Gzip', 'Brotli'], Object.entries(b.bundle.totals).map(([k, s]) => [k, ...[s.raw, s.gzip, s.brotli].map((n) => num(n, 'bytes'))])),
    table(['File', 'Role', 'Raw', 'Gzip', 'Brotli'], [...b.bundle.files].sort((x, y) => ROLES.indexOf(x.role) - ROLES.indexOf(y.role) || y.raw - x.raw).map((f) => [`\`${f.name}\``, f.role, ...[f.raw, f.gzip, f.brotli].map((n) => num(n, 'bytes'))])),
  ]
  const group = (id: string) => id.split('/').slice(0, 2).join(', ')
  const measured = [...new Set(Object.keys(b.metrics).map(group))].flatMap((title) => [
    `### ${title}`,
    table(['Metric', 'Unit', 'Median', 'p10', 'p90', 'CV', 'Session medians', 'Spread', 'X'], Object.entries(b.metrics).filter(([id]) => group(id) === title).map(([id, m]) => [
      `${m.gate ? '**' : ''}${id.split('/')[2]}${m.gate ? '**' : ''}${m.gate && !m.decisive ? ' (wide)' : ''}`, m.unit, ...[m.median, m.p10, m.p90].map((n) => num(n, m.unit)), `${(100 * m.cv).toFixed(1)} %`, m.sessionMedians.map((n) => num(n, m.unit)).join(' / '), num(m.spread, m.unit), num(m.threshold, m.unit)])),
  ])
  return [
    START, ...status,
    `${b.takenAt.slice(0, 10)}, commit ${b.commit}. ${e.machine}, ${e.cores} cores, Chrome ${e.chrome}, Bun ${e.bun}. Load average at the start of each session: ${e.loadAverages.join(', ')}. Sessions: ${b.settings.sessions}; runs per session: ${Object.entries(b.settings.runs).map(([k, n]) => `${k} ${n}`).join(', ')}. It took ${b.minutes} minutes.`,
    `Idle frame: ${e.frameMs.join(', ')} ms. LCP element: ${b.notes.lcpElements.join('; ') || 'none'}. Runs that never went quiet: ${b.notes.unsettledRuns}. Runs repeated after an error: ${b.notes.retried.length}. Latest input event: ${b.notes.worstScheduleDelayMs} ms after its time.`,
    ...(bundle || []), ...measured, END,
  ].join('\n\n')
}

/** Only the results, between the marks or at the end: the method around them is written by hand and stays. */
export const writeReport = (file: string, b: Baseline) => {
  const now = existsSync(file) ? readFileSync(file, 'utf8') : '', from = now.indexOf(START), to = now.indexOf(END)
  writeFileSync(file, from >= 0 && to > from ? now.slice(0, from) + results(b) + now.slice(to + END.length) : `${now.trimEnd() || '# Performance measurements'}\n\n${results(b)}\n`)
}

/** Prints before, after and verdict per metric; true when nothing that decides got worse. */
export const compare = (before: Baseline, after: Baseline, everything: boolean) => {
  const warnings = [
    ...(['machine', 'cores', 'chrome', 'bun'] as const).filter((k) => before.environment[k] !== after.environment[k]).map((k) => `different ${k}: ${before.environment[k]} and ${after.environment[k]}. Take the baseline again with this one.`),
    ...Object.entries({ before, after }).flatMap(([name, b]) => [!b.complete && `${name} is incomplete`, b.environment.busy && `${name} was taken on a busy machine`, b.settings.sessions < 3 && `${name} has fewer than 3 sessions: its thresholds mean little`]).filter((w) => !!w),
    ...(JSON.stringify(before.settings.runs) !== JSON.stringify(after.settings.runs) ? ['different numbers of runs'] : []),
  ]
  const exact = (b: Baseline) => Object.entries(b.bundle?.totals ?? {}).flatMap(([k, s]) => (['raw', 'gzip', 'brotli'] as const).map((z) => [`bundle/${k}/${z}`, s[z], k !== 'allJs'] as const))
  const old = new Map(exact(before).map(([id, n]) => [id, n]))
  const rows = [
    ...exact(after).filter(([id]) => old.has(id)).map(([id, n, gate]) => ({ id, unit: 'bytes', gate, decisive: true, was: old.get(id)!, now: n, x: 0 })),
    ...Object.entries(after.metrics).filter(([id]) => before.metrics[id]).map(([id, m]) => ({ id, unit: m.unit, gate: m.gate, decisive: m.decisive && before.metrics[id].decisive, was: before.metrics[id].median, now: m.median, x: Math.max(m.threshold, before.metrics[id].threshold) })),
  ].map((r) => ({ ...r, verdict: r.now - r.was > r.x ? 'WORSE' : r.was - r.now > r.x ? 'better' : r.decisive ? 'same' : 'same (wide threshold)' }))
  const missing = [...new Set(Object.keys(before.metrics).filter((id) => !after.metrics[id]).map((id) => id.split('/').slice(0, 2).join('/'))), ...(before.bundle && !after.bundle ? ['bundle'] : [])]
  if (after.bundle && !(before.bundle?.totals.firstVisitAll && after.bundle.totals.firstVisitAll)) warnings.push('the first visit was not measured on both sides, so its weight is NOT judged')
  const shown = rows.filter((r) => everything || r.gate || r.verdict === 'WORSE')
  console.log(table(['Metric', 'Before', 'After', 'Difference', 'X', 'Verdict'], shown.map((r) => [r.id, num(r.was, r.unit), num(r.now, r.unit), `${r.now > r.was ? '+' : ''}${num(r.now - r.was, r.unit)}`, `${num(r.x, r.unit)} ${r.unit}`, `${r.verdict}${r.gate ? '' : ' (informative)'}`])))
  if (before.bundle && after.bundle) {
    const list = (b: Bundle, role: Role) => b.files.filter((f) => f.role === role)
    for (const role of ROLES) {
      const was = list(before.bundle, role), now = list(after.bundle, role), only = (a: typeof was, b: typeof was) => a.filter((f) => !b.some((g) => g.name === f.name)).map((f) => `${f.name} (${num(f.gzip, 'bytes')} gzip)`)
      const appeared = only(now, was), gone = only(was, now)
      console.log(`${role === 'entry' ? '\n' : ''}Files, ${role}: ${was.length} before, ${now.length} after.${appeared.length ? ` Appeared: ${appeared.join(', ')}.` : ''}${gone.length ? ` Disappeared: ${gone.join(', ')}.` : ''}`)
    }
    const { sometimes } = after.bundle.visits
    if (sometimes.length) warnings.push(`asked for before the marker in some loads only, so not in the first-visit weight: ${sometimes.join(', ')}`)
  }
  if (missing.length) console.log(`\nNot measured after: ${missing.join(', ')}`)
  for (const w of warnings) console.log(`\nWARNING: ${w}`)
  const worse = rows.filter((r) => r.gate && r.verdict === 'WORSE')
  console.log(`\n${RULE}\n\n${worse.length ? `Worse beyond noise: ${worse.map((r) => r.id).join(', ')}` : 'Nothing that decides got worse beyond noise.'}`)
  return !worse.length
}
