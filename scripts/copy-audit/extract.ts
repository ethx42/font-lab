/**
 * Inventory of every text a person or an agent can see, for the copy audit.
 *
 *   bun scripts/copy-audit/extract.ts                  regenerate docs/copy-audit/{inventory,extraction-summary}.json
 *   bun scripts/copy-audit/extract.ts --check          fail if they are out of date, or a literal has no rule
 *   bun scripts/copy-audit/extract.ts --strict         the same, and every row must be decided and translated
 *   bun scripts/copy-audit/extract.ts --explain <file> every literal of one file with what was decided about it
 *
 * The work is in lib/inventory.ts. Parser: `typescript/async`, the API the installed TypeScript 7 offers that Bun can run (see lib/parse.ts for why).
 */
import { byText, extractAll, lacking } from './lib/inventory'
import { tellRepeated } from './lib/places'
import { commandRoot, onDisk, outOfDate, verdict, writeAll, type Tree, type Write } from './lib/tree'

export const run = async (args: string[], tree: Tree, write: Write): Promise<number> => {
  const flag = (name: string) => args.includes(name), found = await extractAll(tree), { rows, summary, decisions, orphans, undecided } = found
  if (flag('--explain')) {
    console.log(found.explain(args[args.indexOf('--explain') + 1] ?? '').join('\n'))
    return 0
  }

  const inv = summary.inventory, table = (o: Record<string, number>) => Object.entries(o).sort(([a, x], [b, y]) => y - x || byText(a, b)).map(([k, n]) => `${k} ${n}`).join(', ')
  console.log(`${summary.totals.literals} literals in ${found.scanned} files: ${summary.totals.text} text, ${summary.totals.literals - summary.totals.text} skipped by a rule`)
  console.log(`${rows.length} rows\n  package: ${table(inv.byPackage)}\n  kind: ${table(inv.byKind)}\n  audience: ${table(inv.byAudience)}\n  language: ${table(inv.byLanguage)}`)
  console.log(`  persisted ${inv.persisted}, logic-read ${inv.logicReads}, plural ${inv.plural}, fragment ${inv.fragment}, with variables ${inv.withVariables}`)
  console.log(`decisions: ${Object.keys(decisions).length}, rows without one: ${undecided.length}, orphans: ${orphans.length}`)
  orphans.slice(0, 20).forEach((k) => console.log(`  orphan ${k}`))

  const strict = flag('--strict'), check = flag('--check') || strict, problems = [...found.problems]
  if (check) {
    problems.unshift(...outOfDate(tree, found.outputs, 'extract.ts'))
    problems.push(...orphans.map((k) => `orphan decision ${k}`))
  }
  if (strict) problems.push(...lacking(rows), ...tellRepeated(found, [...orphans, ...undecided.map((r) => r.key)]))
  if (!check && !problems.length) write(found.outputs, tree.root)
  if (problems.length) {
    console.error(`\n${problems.length} problems\n${problems.slice(0, 60).map((p) => `  ${p}`).join('\n')}${problems.length > 60 ? `\n  … and ${problems.length - 60} more` : ''}`)
  }
  // without --check or --strict it writes the files: the line is for the checks
  return check ? verdict('extract.ts', problems) : problems.length ? 1 : 0
}

if (import.meta.main) process.exit(await run(process.argv.slice(2), onDisk(commandRoot({ installed: true })), writeAll))
