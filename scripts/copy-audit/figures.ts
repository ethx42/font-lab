/**
 * What the audit holds, from the code and the decisions of this folder.
 *
 *   bun scripts/copy-audit/figures.ts                       its figures, as the tables of docs/copy-audit/README.md
 *   bun scripts/copy-audit/figures.ts --against <commit>    the rows this folder adds, removes, moves or rewords, with their texts
 *
 * The other side is read from git, with no second checkout and no install. In CI, a checkout of two commits is enough: --against HEAD^1.
 */
import { NAMES, extractAll, type Extraction, type Row } from './lib/inventory'
import { movedDecisions, sameRows } from './lib/places'
import { atRevision, commandRoot, onDisk } from './lib/tree'

const n = (x: number) => x.toLocaleString('en-US')
const cell = (s: string, max = 200) => (s.length > max ? `${s.slice(0, max)}…` : s).replace(/\s+/g, ' ').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/</g, '&lt;')
const table = (head: string[], body: string[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---|').join('')}`, ...body.map((r) => `| ${r.map((c) => cell(c)).join(' | ')} |`), '']

export const figures = ({ rows, summary: { totals }, scanned }: Pick<Extraction, 'rows' | 'summary' | 'scanned'>) => {
  const has = (of: (r: Row) => unknown) => n(rows.filter(of).length), ids = (list: Row[]) => new Set(list.flatMap((r) => r.id ?? [])).size
  const DECIDED = ['keep', 'change', 'move', 'remove'] as const, live = rows.filter((r) => r.decision !== 'remove')
  const line = (name: string, list: Row[]) => [name, ...DECIDED.map((d) => n(list.filter((r) => r.decision === d).length)), n(list.length)]
  return [
    `${n(totals.literals)} literals in ${scanned} files; ${n(totals.text)} are text and make ${n(rows.length)} rows. ${has((r) => r.audience === 'person')} rows are read by a person, ${has((r) => r.audience === 'both')} by a person and an agent, ${has((r) => r.audience === 'agent')} only by an agent. ${has((r) => r.persisted)} are saved in data, ${has((r) => r.logicReads)} are read by code, ${has((r) => r.plural)} are plurals and ${has((r) => r.variables.length)} carry variables.`, '',
    ...table(['Package', ...DECIDED, 'rows'], [...NAMES.map((name) => line(name, rows.filter((r) => r.package === name))), line('All', rows)]),
    `${n(ids(rows))} distinct ids; ${n(ids(live))} of them belong to rows that are not removed. ${n(live.length)} rows keep a wording; ${n(live.filter((r) => r.en !== undefined && r.en === r.es).length)} of them read the same in both languages.`,
  ].join('\n')
}

const FACTS = ['kind', 'surface', 'audience', 'persisted', 'fragment', 'context'] as const, WORDS = ['id', 'decision', 'en', 'es', 'note', 'gender'] as const
const place = (r: Row) => `${r.file}:${r.line}`
/** The change between two trees, row by row. Only positions changed: nothing to say. */
export const changes = (before: Extraction, after: Extraction) => {
  const { was, gone } = sameRows(before, after), { moved, unsure } = movedDecisions(before, after), told = new Set(moved.map((m) => m.to.key))
  const added = after.rows.filter((r) => !was.has(r.key))
  // a text rewritten or carried to another file keeps its message: the plan has its entry renamed, never written again
  const reworded: [Row, Row][] = [], left = new Set(gone)
  const twin = (r: Row, same: (g: Row) => boolean) => { const found = [...left].filter(same); if (found.length !== 1) return false; left.delete(found[0]); reworded.push([found[0], r]); return true }
  const news = added.filter((r) => !twin(r, (g) => g.text === r.text && g.id === r.id)).filter((r) => !twin(r, (g) => !!r.id && g.id === r.id && g.file === r.file)).filter((r) => !twin(r, (g) => !!r.id && g.id === r.id))
  const edited = after.rows.flatMap((r) => { const o = was.get(r.key); if (!o || told.has(r.key)) return []; const what = [...WORDS, ...FACTS].filter((k) => JSON.stringify(o[k]) !== JSON.stringify(r[k])); return what.length ? [{ from: o, to: r, what }] : [] })
  return { added: news, removed: [...left], reworded, edited, moved, unsure }
}

export const report = (c: ReturnType<typeof changes>, against: string) => {
  const part = (title: string, head: string[], body: string[][]) => (body.length ? [`### ${title} (${body.length})`, '', ...table(head, body)] : [])
  const row = (r: Row) => [place(r), r.text, r.decision ?? 'none', r.id ?? '', r.en ?? '', r.es ?? '']
  const HEAD = ['Where', 'Text today', 'Decision', 'Id', 'English', 'Spanish'], out = [
    ...part('Decisions on another row', ['Where', 'Text', 'It had', 'It has', 'Key'], c.moved.map((m) => [place(m.to), m.to.text, `${m.from.id}: ${m.from.en ?? ''}`, `${m.to.id}: ${m.to.en ?? ''}`, m.to.key])),
    ...part('Repeated texts to look at: not every row could be told apart', ['Text', 'Where'], c.unsure.map((u) => [u.rows[0]?.text ?? u.text, u.rows.map(place).join(', ')])),
    ...part('Rows added', HEAD, c.added.map(row)),
    ...part('Rows removed', HEAD, c.removed.map(row)),
    ...part('Texts reworded or moved to another file', ['Where', 'Before', 'Text today', 'Id', 'English'], c.reworded.map(([a, b]) => [`${place(b)}${a.file === b.file ? '' : ` (was ${a.file})`}`, a.text, b.text, b.id ?? '', b.en ?? ''])),
    ...part('Decisions and facts changed', ['Where', 'Text today', 'What', 'Before', 'Now'], c.edited.flatMap(({ from, to, what }) => what.map((k) => [place(to), to.text, k, String(from[k] ?? ''), String(to[k] ?? '')]))),
  ]
  return [`## Texts, against ${against}`, '', ...(out.length ? out : ['No row changes: at most, positions.'])].join('\n')
}

if (import.meta.main) {
  const i = process.argv.indexOf('--against'), base = process.argv[i + 1]
  if (i > 0 && !base) { console.error('usage: bun scripts/copy-audit/figures.ts [--against <commit>]'); process.exit(2) }
  const root = commandRoot({ installed: true }), now = await extractAll(onDisk(root))
  console.log(i > 0 ? report(changes(await extractAll(atRevision(base, root)), now), base) : figures(now))
}
