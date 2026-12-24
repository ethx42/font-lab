/**
 * Inventory of every text a person or an agent can see, for the copy audit.
 *
 *   bun scripts/copy-audit/extract.ts                  regenerate docs/copy-audit/{inventory,extraction-summary}.json
 *   bun scripts/copy-audit/extract.ts --check          fail if they are out of date, or a literal has no rule
 *   bun scripts/copy-audit/extract.ts --strict         the same, and every row must be decided and translated
 *   bun scripts/copy-audit/extract.ts --explain <file> every literal of one file with what was decided about it
 *
 * Parser: `typescript/async`, the API the installed TypeScript 7 offers that Bun can run (see lib/parse.ts for why).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { languageOf } from './lib/lang'
import { openPrograms, parseCss, parseHtml, parsePy, parseTs, type Lit, type Parsed } from './lib/parse'
import { LOGIC_READERS, SKIPS, audienceOf, bare, classify, hiddenSpanish, persistedOf, spanish, type Kind, type Skip, type Verdict } from './lib/rules'
import { SURFACE_FILES, surfaceOf } from './lib/surfaces'

const PACKAGES = { web: 'apps/web/', server: 'apps/server/', mcp: 'apps/mcp/', engine: 'packages/engine/', lettering: 'packages/lettering/', pipeline: 'pipeline/' } as const
type Package = keyof typeof PACKAGES
const NAMES = Object.keys(PACKAGES) as Package[]
const SCANNED = /^(apps\/web\/src\/.+\.(ts|tsx|css)|apps\/web\/index\.html|(apps\/(server|mcp)|packages\/(engine|lettering))\/src\/.+\.ts|pipeline\/.+\.py)$/
const NEAR = /^(apps\/(web|server|mcp)\/src\/|packages\/(engine|lettering)\/src\/|pipeline\/)/
const TEST = /\.test\.tsx?$|\.fixture\.ts$|\/(test-fixtures|judge-cases|judge-fixtures)\.ts$/
const OVERRIDES = ['surface', 'kind', 'audience', 'persisted', 'logicReads'] as const
const DECISION = ['id', 'decision', 'en', 'es', 'note', 'gender', ...OVERRIDES]
type LogicRead = { file: string; line: number; how: string }
type Decision = { id?: string; decision?: 'keep' | 'change' | 'move' | 'remove'; en?: string; es?: string; note?: string; gender?: string; surface?: string; kind?: Kind; audience?: 'person' | 'agent' | 'both'; persisted?: boolean; logicReads?: LogicRead | null }
type Row = {
  key: string; text: string; raw: string; file: string; line: number; col: number; package: Package; surface: string; component: string | null; kind: Kind; context: string
  variables: Lit['variables']; plural: { how: 'manual'; expr: string } | null; fragment: boolean; within: string | null; audience: 'person' | 'agent' | 'both'; persisted: boolean; logicReads: LogicRead | null; lang: string
} & Pick<Decision, 'id' | 'decision' | 'en' | 'es' | 'note' | 'gender'>

const root = resolve(import.meta.dir, '../..').replace(/\\/g, '/'), out = join(root, 'docs/copy-audit')
const read = (file: string) => readFileSync(join(root, file), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n')
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()
const packageOf = (file: string) => NAMES.find((n) => file.startsWith(PACKAGES[n]))!
const count = <T extends string>(xs: T[]) => Object.fromEntries([...new Set(xs)].sort(byText).map((x) => [x, xs.filter((y) => y === x).length])) as Record<T, number>

const position = (source: string) => {
  const starts = [0, ...[...source.matchAll(/\n/g)].map((m) => m.index + 1)]
  return (pos: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1 } return { line: lo + 1, col: pos - starts[lo] + 1 } }
}
/** The sink, in the words the inventory uses. */
const contextOf = (l: Lit) => {
  const [first, ...rest] = l.sinks, toast = rest.find((s) => /^call:toast/.test(s))
  if (l.form === 'jsx') return 'jsx-text'
  if (l.form === 'markup') return first === 'markup' ? 'html-text' : first
  if (first === 'jsx') return l.form === 'template' ? 'template-in-jsx' : 'string-in-jsx'
  const named = first.replace(/^attr:/, 'jsx-attr:').replace(/#\d+$/, '').replace(/^returned$/, 'return')
  if (first === 'returned' && rest[0]) return `return:${rest[0].replace(/^var:/, '').replace(/#\d+$/, '')}`
  return toast && first !== toast ? `${named} > call:toast` : named
}

const collect = async () => {
  const tracked = execFileSync('git', ['ls-files', '-z', 'apps', 'packages', 'pipeline'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(Boolean).sort(byText)
  const files = tracked.filter((f) => SCANNED.test(f)), program = await openPrograms(root, read), parsed: Parsed[] = []
  try {
    for (const f of files) parsed.push(f.endsWith('.py') ? parsePy(f, read(f)) : f.endsWith('.css') ? parseCss(f, read(f)) : f.endsWith('.html') ? parseHtml(f, read(f)) : await parseTs(f, read(f), program))
  } finally {
    await program.close()
  }
  return { parsed, notScanned: tracked.filter((f) => NEAR.test(f) && !SCANNED.test(f)) }
}

const { parsed, notScanned } = await collect()
const live = parsed.filter((p) => !TEST.test(p.file))
const isKey = (l: Lit) => /^(type|key|compare|case)$/.test(l.sinks[0]) || /^on:(includes|has)$|^call:has#0$/.test(l.sinks[0])
const vocab = new Set(live.flatMap((p) => p.lits.filter((l) => isKey(l) && !spanish(l.text)).map((l) => l.text)))
const verdicts = new Map<Lit, Verdict | null>()
const verdict = (l: Lit): Verdict | null => {
  const known = verdicts.get(l)
  if (known !== undefined) return known
  const v = l.mergedInto ? verdict(l.mergedInto) : classify(l, l.within ? verdict(l.within) : null, vocab)
  verdicts.set(l, v)
  return v
}
const places = new Map(parsed.map((p) => [p.file, position(p.source)])), at = (l: { file: string; pos: number }) => places.get(l.file)!(l.pos)
const kindOf = (l: Lit) => { const v = verdict(l); return v && 'kind' in v ? v.kind : null }

const flag = (name: string) => process.argv.includes(name)
if (flag('--explain')) {
  const wanted = (process.argv[process.argv.indexOf('--explain') + 1] ?? '').replace(/\\/g, '/'), file = parsed.find((p) => p.file === wanted) ?? parsed.find((p) => wanted && p.file.endsWith(wanted))
  if (!file) throw new Error(`not a scanned file: ${wanted || '(none given)'}`)
  for (const l of [...file.lits].sort((a, b) => a.pos - b.pos)) {
    const v = TEST.test(file.file) ? null : verdict(l), { line, col } = at(l)
    console.log(`${`${line}:${col}`.padEnd(9)}${(TEST.test(file.file) ? 'skip:test-file' : !v ? 'UNCLASSIFIED' : 'skip' in v ? `skip:${v.skip}` : l.mergedInto ? 'text (part of the run)' : `text:${v.kind}`).padEnd(30)}${l.sinks.slice(0, 2).join(' < ').padEnd(44)} ${JSON.stringify(oneLine(l.text).slice(0, 120))}`)
  }
  process.exit(0)
}

// ---- rows
const problems: string[] = []
const lines = new Map(LOGIC_READERS.map((r) => {
  const p = parsed.find((x) => x.file === r.file), pos = p?.source.indexOf(r.needle) ?? -1
  if (pos < 0) problems.push(`logic reader not found: ${r.file} has no «${r.needle}» (LOGIC_READERS in lib/rules.ts)`)
  return [r, pos < 0 ? 0 : places.get(r.file)!(pos).line] as const
}))
const isRow = (l: Lit) => !l.mergedInto && kindOf(l) !== null
const shown = live.flatMap((p) => p.lits.filter(isRow))
const home = (l: Lit): 'es' | 'en' => (/^apps\/(server|mcp)|^pipeline|engine\/src\/(problems|project)\.ts/.test(l.file) ? 'en' : 'es')
const language = languageOf(shown.map((l) => ({ words: bare(l), home: home(l) })))
/** A comparison with the very words of a text of the same file. */
const KEYBOARD = /^(Escape|Enter|Backspace|Delete|Home|End|Space|Tab|Arrow\w*)$/
const HUMAN = /\s|[^\x00-\x7f]|^\p{Lu}\p{Ll}{3,}$/u
const compared = live.flatMap((p) => p.readers.filter((r) => ['compare', 'case', 'startsWith', 'endsWith', 'includes', 'replace', 'split'].includes(r.how) && /\p{L}{2}/u.test(r.operand) && HUMAN.test(r.operand.trim()) && !KEYBOARD.test(r.operand)))

const rowsOf = (p: Parsed): [Lit, Row][] => {
  const pkg = packageOf(p.file), rel = p.file.startsWith(`${PACKAGES[pkg]}src/`) ? p.file.slice(PACKAGES[pkg].length + 4) : p.file, times = new Map<string, number>(), keys = new Map<Lit, string>()
  const mine = p.lits.filter(isRow).sort((a, b) => a.pos - b.pos || b.end - a.end)
  for (const l of mine) {
    const hash = createHash('sha1').update(oneLine(l.text)).digest('hex').slice(0, 8), n = times.get(hash) ?? 0
    times.set(hash, n + 1)
    keys.set(l, `${pkg}:${rel}:${hash}${n ? `~${n}` : ''}`)
  }
  return mine.map((l) => {
    const kind = kindOf(l)!, context = contextOf(l), { line, col } = at(l), text = l.text.trim() ? l.text : oneLine(l.text), holder = /^var:(.+)$/.exec(l.sinks[0] === 'returned' ? l.sinks[1] ?? '' : l.sinks[0])?.[1]
    const reader = LOGIC_READERS.find((r) => r.reads({ file: l.file, text, kind, context }))
    const same = reader ? null : compared.find((r) => r.file === l.file && r.pos !== l.pos && oneLine(r.operand) === oneLine(text))
    const plural = l.plural ? { how: 'manual' as const, expr: oneLine(l.plural).slice(0, 200) } : null
    return [l, {
      key: keys.get(l)!, text, raw: l.raw.slice(0, 400), file: l.file, line, col, package: pkg, surface: surfaceOf(l.file) ?? '?', component: l.symbol, kind, context, variables: l.variables, plural,
      fragment: !!l.within || l.glued || /^\s|\s$/.test(l.text) || (!!holder && p.spliced.has(holder)), within: l.within && keys.get(l.within) || null,
      audience: audienceOf(l, kind), persisted: persistedOf(l, kind), logicReads: reader ? { file: reader.file, line: lines.get(reader)!, how: reader.how } : same ? { file: same.file, line: at(same).line, how: `compared with the same words (${same.how})` } : null,
      lang: kind === 'sample-text' && !spanish(l.text) ? 'neutral' : language(bare(l), home(l)),
    }]
  })
}
const made = live.flatMap(rowsOf).sort(([, a], [, b]) => NAMES.indexOf(a.package) - NAMES.indexOf(b.package) || byText(a.file, b.file) || a.line - b.line || a.col - b.col)

// ---- decisions written by hand
const decisions = Object.assign({}, ...NAMES.map((n) => { const f = `docs/copy-audit/decisions/${n}.json`; return existsSync(join(root, f)) ? JSON.parse(read(f)) : (problems.push(`missing ${f}`), {}) })) as Record<string, Decision>
const rows = made.map(([, r]): Row => {
  const d = decisions[r.key]
  if (!d) return r
  for (const k of Object.keys(d)) if (!DECISION.includes(k)) problems.push(`unknown field «${k}» in the decision of ${r.key}`)
  if (d.decision && !['keep', 'change', 'move', 'remove'].includes(d.decision)) problems.push(`unknown decision «${d.decision}» for ${r.key}`)
  return { ...r, ...Object.fromEntries(DECISION.filter((k) => k in d).map((k) => [k, d[k as keyof Decision]])) }
})
const known = new Set(rows.map((r) => r.key)), orphans = Object.keys(decisions).filter((k) => !known.has(k)).sort(byText), undecided = rows.filter((r) => !decisions[r.key])

// ---- every literal accounted for
const all = parsed.flatMap((p) => p.lits.map((l) => ({ l, test: TEST.test(p.file) })))
const literals = all.filter(({ l }) => l.form !== 'markup'), dispositionOf = ({ l, test }: (typeof all)[number]): Skip | 'test-file' | 'text' | null => { const v = test ? null : verdict(l); return test ? 'test-file' : !v ? null : 'skip' in v ? v.skip : 'text' }
const labelled = literals.map((x) => ({ ...x, as: dispositionOf(x) }))
const where = (l: Lit) => `${l.file}:${at(l).line}:${at(l).col}`
for (const { l, as } of labelled) {
  if (as === null) problems.push(`no rule for ${where(l)} [${l.sinks.slice(0, 3).join(' < ')}] ${JSON.stringify(oneLine(l.text).slice(0, 80))}`)
  else if (as !== 'text' && as !== 'test-file' && hiddenSpanish(as, bare(l))) problems.push(`Spanish text skipped as ${as}: ${where(l)} ${JSON.stringify(oneLine(l.text).slice(0, 80))}`)
}
for (const f of new Set(rows.filter((r) => r.surface === '?').map((r) => r.file))) problems.push(`no surface for ${f} (lib/surfaces.ts)`)
for (const f of SURFACE_FILES) if (!parsed.some((p) => p.file === f)) problems.push(`lib/surfaces.ts names a file that is not scanned: ${f}`)

const accounting = (xs: typeof labelled, files: string[]) => {
  const skipped = xs.flatMap(({ as }) => (as && as !== 'text' ? [as] : []))
  return { literals: xs.length, text: xs.filter(({ as }) => as === 'text').length, rows: rows.filter((r) => files.includes(r.file)).length, skipped: count(skipped) }
}
const RULES: Record<Skip | 'test-file', string> = { ...SKIPS, 'test-file': 'test, fixture or sample data for tests; nothing in it ships' }
const summary = {
  note: '`text` counts literals; several pieces of one JSX sentence share a row, and one literal of markup can hold several texts, so `rows` differs.',
  totals: accounting(labelled, parsed.map((p) => p.file)),
  inventory: { rows: rows.length, byPackage: count(rows.map((r) => r.package)), byKind: count(rows.map((r) => r.kind)), byAudience: count(rows.map((r) => r.audience)), byLanguage: count(rows.map((r) => r.lang)), persisted: rows.filter((r) => r.persisted).length, logicReads: rows.filter((r) => r.logicReads).length, plural: rows.filter((r) => r.plural).length, fragment: rows.filter((r) => r.fragment).length, withVariables: rows.filter((r) => r.variables.length).length },
  packages: Object.fromEntries(NAMES.map((n) => {
    const files = parsed.filter((p) => packageOf(p.file) === n).map((p) => p.file), mine = labelled.filter(({ l }) => files.includes(l.file))
    return [n, { ...accounting(mine, files), files: Object.fromEntries(files.map((f) => [f, accounting(mine.filter(({ l }) => l.file === f), [f])])) }]
  })),
  skipRules: (Object.keys(RULES) as (keyof typeof RULES)[]).map((rule) => {
    const mine = labelled.filter(({ as }) => as === rule)
    return { rule, reason: RULES[rule], count: mine.length, samples: [...new Set(mine.map(({ l }) => oneLine(l.text).slice(0, 80)))].slice(0, 3) }
  }),
  localeFixes: live.flatMap((p) => [
    ...p.locales.map((x) => ({ file: x.file, ...at(x), code: x.code })),
    ...p.lits.filter((l) => l.text === 'es' && /^prop:(lang|languages)\b/.test(l.sinks[0])).map((l) => ({ file: l.file, ...at(l), code: `default language of the sample or the brief: ${l.sinks[0].slice(5)} ${l.raw}` })),
  ]).sort((a, b) => byText(a.file, b.file) || a.line - b.line || a.col - b.col),
  logicReaders: [...LOGIC_READERS.map((r) => ({ file: r.file, line: lines.get(r)!, how: r.how, rows: rows.filter(r.reads).length })),
    ...compared.map((r) => ({ file: r.file, line: at(r).line, how: `${r.how} ${JSON.stringify(oneLine(r.operand).slice(0, 80))}`, rows: rows.filter((x) => x.logicReads?.file === r.file && x.logicReads.line === at(r).line && oneLine(x.text) === oneLine(r.operand)).length }))].sort((a, b) => byText(a.file, b.file) || a.line - b.line || byText(a.how, b.how)).filter((r, i, xs) => !i || r.how !== xs[i - 1].how || r.line !== xs[i - 1].line || r.file !== xs[i - 1].file),
  notScanned,
}
const json = { 'inventory.json': `[\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n]\n`, 'extraction-summary.json': `${JSON.stringify(summary, null, 2)}\n` }

const inv = summary.inventory, table = (o: Record<string, number>) => Object.entries(o).sort(([a, x], [b, y]) => y - x || byText(a, b)).map(([k, n]) => `${k} ${n}`).join(', ')
console.log(`${summary.totals.literals} literals in ${parsed.length} files: ${summary.totals.text} text, ${summary.totals.literals - summary.totals.text} skipped by a rule`)
console.log(`${rows.length} rows\n  package: ${table(inv.byPackage)}\n  kind: ${table(inv.byKind)}\n  audience: ${table(inv.byAudience)}\n  language: ${table(inv.byLanguage)}`)
console.log(`  persisted ${inv.persisted}, logic-read ${inv.logicReads}, plural ${inv.plural}, fragment ${inv.fragment}, with variables ${inv.withVariables}`)
console.log(`decisions: ${Object.keys(decisions).length}, rows without one: ${undecided.length}, orphans: ${orphans.length}`)
orphans.slice(0, 20).forEach((k) => console.log(`  orphan ${k}`))

const strict = flag('--strict'), check = flag('--check') || strict
if (check) {
  problems.push(...orphans.map((k) => `orphan decision ${k}`))
  for (const [name, text] of Object.entries(json)) if (!existsSync(join(out, name)) || read(`docs/copy-audit/${name}`) !== text) problems.push(`docs/copy-audit/${name} is out of date: run bun scripts/copy-audit/extract.ts`)
}
if (strict) for (const r of rows) {
  const lacks = [!r.id && 'id', !r.decision && 'decision', r.decision !== 'remove' && r.en === undefined && 'en', r.decision !== 'remove' && r.es === undefined && 'es'].filter(Boolean)
  if (lacks.length) problems.push(`${r.key} (${r.file}:${r.line}) lacks ${lacks.join(', ')}`)
}
if (!check && !problems.length) for (const [name, text] of Object.entries(json)) writeFileSync(join(out, name), text)
if (problems.length) {
  console.error(`\n${problems.length} problems\n${problems.slice(0, 60).map((p) => `  ${p}`).join('\n')}${problems.length > 60 ? `\n  … and ${problems.length - 60} more` : ''}`)
  process.exit(1)
}
