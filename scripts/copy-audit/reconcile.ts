/**
 * Sets what the walk rendered against the inventory, in both directions.
 *   bun scripts/copy-audit/reconcile.ts           write docs/copy-audit/browser-walk/reconciliation.{json,md}
 *   bun scripts/copy-audit/reconcile.ts --check   write nothing; fail if they are out of date, a row has no reason, or a reason is no
 *                                                 longer needed; warn of a rendered text without an explanation
 *
 * The walk is a recording: a text it recorded and that was reworded since has no explanation until the next walk.
 */
import { extractAll } from './lib/inventory'
import { commandRoot, onDisk, outOfDate, verdict, writeAll, type Tree, type Write } from './lib/tree'
import { carries, createExplainer, RULES, tidy, type Row } from './walk/explain'
import type { Data, Rendered } from './walk/outputs'
import { reasonFor } from './walk/unseen'

const OUT = 'docs/copy-audit/browser-walk'
const count = <T>(xs: T[], by: (x: T) => string) => Object.fromEntries([...xs.reduce((m, x) => m.set(by(x), (m.get(by(x)) ?? 0) + 1), new Map<string, number>())].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1)))

export const reconcile = async (tree: Tree, rows: Row[]) => {
  const json = <T>(name: string) => JSON.parse(tree.read(`${OUT}/${name}`)) as T
  const { data, rendered } = json<{ data: Data; rendered: Rendered[] }>('rendered.json')
  const agent = tree.has(`${OUT}/agent-surface.json`) ? json<{ text: string; channel: string; state: string }[]>('agent-surface.json') : []
  const byHand = json<Record<string, string>>('unseen.json')

  // the engine of each library names its own glyphs: the rail writes the name under each
  data['glyph-name'] = rendered.filter((r) => r.where.some((w) => /span\.gname$/.test(w))).map((r) => r.text)
  const { explain, sequence, isRow } = createExplainer(rows, data), byKey = new Map(rows.map((r) => [r.key, r]))
  const states = new Map<string, Set<string>>(), mark = (key: string, by: string[]) => { const at = states.get(key) ?? new Set(); by.forEach((s) => at.add(s)); states.set(key, at) }

  // ---- rendered, explained ----
  const told = rendered.map((r) => {
    const texts = r.parts?.map((p) => explain(p)) ?? []
    const t = explain(r.text) ?? (texts.length && texts.every(Boolean) ? { how: 'composition', rows: texts.flatMap((x) => x!.rows) } : null) ?? sequence(r.text) ?? external(r)
    t?.rows.forEach((k) => mark(k, r.states))
    return { ...r, how: t?.how ?? 'unexplained' }
  })
  /** Prose no source of ours holds. */
  function external(r: Rendered) {
    if (r.where.some((w) => /pre/.test(w)) && /@font-face/.test(r.text)) return { how: 'data:generated-css', rows: [] }
    return null
  }
  const unexplained = told.filter((r) => r.how === 'unexplained')

  // ---- inventory, seen ----
  const haystack = [...rendered.flatMap((r) => [r.text, ...(r.parts ?? [])].map((text) => ({ text, states: r.states }))), ...agent.map((a) => ({ text: tidy(a.text), states: [a.channel] }))]
  const people = rows.filter((r) => r.audience !== 'agent')
  const fromAgent = new Map<string, string[]>()
  for (const a of agent) fromAgent.set(tidy(a.text), [...(fromAgent.get(tidy(a.text)) ?? []), a.channel])
  for (const row of people) {
    if (states.has(row.key)) continue
    const own = fromAgent.get(tidy(row.text))
    if (own) { mark(row.key, own); continue }
    const same = isRow(row), c = carries(row)
    const hit = haystack.find((h) => same(h.text)) ?? (c && haystack.find((h) => c(h.text)))
    if (hit) mark(row.key, hit.states)
  }
  const verdicts = people.map((row) => {
    const seen = states.get(row.key)
    return { key: row.key, text: row.text, at: `${row.file}:${row.line}`, package: row.package, surface: row.surface, kind: row.kind, ...(seen ? { seen: [...seen].sort().slice(0, 5) } : { reason: byHand[row.key] ?? reasonFor(row) ?? 'none' }) }
  })
  const lacking = verdicts.filter((v) => 'reason' in v && v.reason === 'none'), unseen = verdicts.filter((v) => 'reason' in v)
  const stale = Object.keys(byHand).filter((k) => !byKey.has(k) || states.has(k))
  const reasonKind = (v: { reason?: string }) => (v.reason ?? '').split(':')[0]

  /** Where an unexplained text may be written, by its longest run of words. */
  const source = (() => {
    let texts: (readonly [string, string])[] | undefined
    return (text: string) => {
      texts ??= tree.files.filter((f) => /^(apps|packages)\/[^/]+\/src\/.+\.tsx?$/.test(f) && !/\.test\./.test(f)).map((f) => [f, tree.read(f)] as const)
      const words = text.split(/[^\p{L} ]+/u).map((w) => w.trim()).filter((w) => w.length > 5).sort((a, b) => b.length - a.length)
      for (const w of words) for (const [f, body] of texts) { const at = body.indexOf(w); if (at >= 0) return `${f}:${body.slice(0, at).split('\n').length}` }
    }
  })()
  const open = unexplained.map((r) => ({ text: r.text, channels: r.channels, states: r.states.slice(0, 5), where: r.where.slice(0, 3), source: source(r.text) }))

  const totals = {
    rendered: rendered.length, renderedBy: count(told, (r) => r.how), unexplained: unexplained.length,
    rows: people.length, seen: people.length - unseen.length, unseenBy: count(unseen, reasonKind), lacking: lacking.length,
  }
  const tally = (by: 'package' | 'surface') => Object.entries(count(verdicts, (v) => v[by])).map(([name, n]) => { const mine = verdicts.filter((v) => v[by] === name), seen = mine.filter((v) => 'seen' in v).length; return { name, rows: n, seen, unseen: n - seen, lacking: mine.filter((v) => 'reason' in v && v.reason === 'none').length } })
  const result = { totals, unexplained: open, fromFragments: told.filter((r) => r.how === 'fragments').map((r) => ({ text: r.text, state: r.states[0] })), unseen, seen: verdicts.filter((v) => 'seen' in v), staleReasons: stale }

  const cell = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n)}…` : s).replace(/\|/g, '\\|').replace(/\s+/g, ' ')
  const table = (head: string[], body: (string | number)[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- |').join('')}`, ...body.map((r) => `| ${r.map((c) => cell(String(c))).join(' | ')} |`), '']
  const reasons = [...new Set(unseen.map((v) => (v as { reason: string }).reason))].map((reason) => [reason, unseen.filter((v) => (v as { reason: string }).reason === reason)] as const).sort((a, b) => b[1].length - a[1].length)
  const report = [
    '# Walk against inventory', '', 'Generated by `bun scripts/copy-audit/reconcile.ts`. The full lists are in `reconciliation.json`.', '',
    '## Rendered texts', '', `${rendered.length} distinct texts, ${unexplained.length} without an explanation.`, '',
    ...table(['Explained by', 'Texts'], Object.entries(totals.renderedBy)),
    '`inventory`: one row, its holes filled with other rows or data. `composition`: rows and data joined by separators. `fragments`: rows and data one after the other, the weakest proof, since short rows can add up to a sentence by chance.', '', 'Data rules:', '', ...RULES.map(([name, why]) => `- \`${name}\`: ${why}`), '- the rest take their values from the `data` section of `rendered.json`, read from the lab when each state ended, from the engine\'s glyph list, or from the walk\'s fixtures', '',
    '### Without an explanation', '', ...(open.length ? table(['Text', 'Channels', 'State', 'Source'], open.map((r) => [r.text, r.channels.join(', '), r.states[0], r.source ?? 'not found'])) : ['None.', '']),
    '## Inventory rows a person can meet', '', `${people.length} rows: ${totals.seen} seen, ${unseen.length} not seen, ${lacking.length} of them without a reason.`, '',
    ...table(['Not seen because', 'Rows'], Object.entries(totals.unseenBy)),
    '### By package', '', ...table(['Package', 'Rows', 'Seen', 'Not seen', 'No reason'], tally('package').map((t) => [t.name, t.rows, t.seen, t.unseen, t.lacking])),
    '### By surface', '', ...table(['Surface', 'Rows', 'Seen', 'Not seen', 'No reason'], tally('surface').map((t) => [t.name, t.rows, t.seen, t.unseen, t.lacking])),
    '### Rows not seen, by reason', '', ...reasons.flatMap(([reason, list]) => [`#### ${reason} (${list.length})`, '', ...table(['Text', 'Source'], list.map((v) => [v.text, v.at]))]),
    ...(stale.length ? ['### Reasons no longer needed', '', ...stale.map((k) => `- \`${k}\``), ''] : []),
  ].join('\n')
  return { totals, unexplained: open, lacking, stale, outputs: { [`${OUT}/reconciliation.json`]: `${JSON.stringify(result, null, 1)}\n`, [`${OUT}/reconciliation.md`]: report } as Record<string, string> }
}

/**
 * What the walk's recording does not settle, by who can clear it, for this command and for check.ts: an edit of unseen.json clears an error;
 * only a new walk, an hour with Chrome, clears a warning.
 */
export const openPoints = ({ unexplained, lacking, stale }: Awaited<ReturnType<typeof reconcile>>) => ({
  errors: [
    ...lacking.map((r) => `row without a reason: ${r.key} (${r.at}) ${JSON.stringify(r.text.slice(0, 80))}`),
    ...stale.map((k) => `reason no longer needed in unseen.json: ${k}`),
  ],
  warnings: unexplained.map((r) => `rendered text without an explanation: ${JSON.stringify(r.text.slice(0, 100))}`),
})

export const run = async (args: string[], tree: Tree, write: Write): Promise<number> => {
  const found = await reconcile(tree, (await extractAll(tree)).rows)
  console.log(JSON.stringify(found.totals, null, 1))
  if (!args.includes('--check')) { write(found.outputs, tree.root); return 0 }
  const { errors, warnings } = openPoints(found), problems = [...errors, ...outOfDate(tree, found.outputs, 'reconcile.ts')]
  if (warnings.length) console.error(warnings.map((w) => `warning: ${w}`).join('\n'))
  if (problems.length) console.error(problems.join('\n'))
  return verdict('reconcile.ts', problems)
}

if (import.meta.main) process.exit(await run(process.argv.slice(2), onDisk(commandRoot({ installed: true })), writeAll))
