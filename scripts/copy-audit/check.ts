/**
 * Every check of the audit, in one command that writes nothing.
 *
 *   bun scripts/copy-audit/check.ts [--against <commit>]
 *
 * It fails when a text has no rule or no decision, a decision has no row or its key is written twice, a decision went to another row of the
 * same text, or a generated file is out of date. The rest are warnings, because no change of code can clear them: the walk is a recording, and a
 * text that was recorded and then reworded has no explanation until somebody walks again (an hour, with Chrome).
 * <commit> is what the rows are compared with; without it, where this branch left origin/main.
 */
import { extractAll, lacking } from './lib/inventory'
import { movedDecisions, tellMove, tellRepeated } from './lib/places'
import { atRevision, git, onDisk, outOfDate, ROOT } from './lib/tree'
import { openPoints, reconcile } from './reconcile'

const i = process.argv.indexOf('--against'), asked = i > 0 ? process.argv[i + 1] : null
if (i > 0 && !asked) { console.error('usage: bun scripts/copy-audit/check.ts [--against <commit>]'); process.exit(2) }
const mergeBase = () => {
  try { return git(ROOT, ['merge-base', 'HEAD', 'origin/main']).toString().trim() } catch { return null }
}
const base = asked ?? mergeBase(), tree = onDisk(), now = await extractAll(tree), errors: string[] = [], warnings: string[] = []

errors.push(...now.problems, ...now.orphans.map((k) => `orphan decision ${k}`), ...lacking(now.rows), ...tellRepeated(now, [...now.orphans, ...now.undecided.map((r) => r.key)]))
errors.push(...outOfDate(tree, now.outputs, 'extract.ts'))

if (base) {
  const { moved, unsure } = movedDecisions(await extractAll(atRevision(base)), now)
  errors.push(...moved.map(tellMove))
  warnings.push(...unsure.map((u) => `${u.text}: the rows of this text changed and not every one could be told apart from ${base.slice(0, 9)}; check their decisions: ${u.rows.map((r) => `line ${r.line} ${r.id}`).join(', ')}`))
} else errors.push('no commit to compare the rows with: fetch origin/main, or give one with --against')

const walk = await reconcile(tree, now.rows)
errors.push(...outOfDate(tree, walk.outputs, 'reconcile.ts'))
warnings.push(...openPoints(walk))
for (const tool of ['findability.ts', 'spanish.ts']) {
  const run = Bun.spawnSync([process.execPath, `scripts/copy-audit/${tool}`, '--check'], { cwd: ROOT, stdout: 'ignore', stderr: 'pipe' })
  if (run.exitCode) warnings.push(...run.stderr.toString().trim().split('\n').map((line) => `${tool}: ${line}`))
}

const tell = (title: string, list: string[]) => list.length && console.error(`\n${title} (${list.length})\n${list.slice(0, 60).map((p) => `  ${p.replaceAll('\n', '\n  ')}`).join('\n')}${list.length > 60 ? `\n  … and ${list.length - 60} more` : ''}`)
tell('Warnings', warnings)
tell('Errors', errors)
console.log(`${now.rows.length} rows, compared with ${base?.slice(0, 9) ?? 'nothing'}: ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
