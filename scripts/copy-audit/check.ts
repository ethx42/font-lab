/**
 * Every check of the audit, in one command that writes nothing.
 *
 *   bun scripts/copy-audit/check.ts [--decisions] [--against <commit>]
 *
 * It fails when a text has no rule or no decision, a decision has no row or its key is written twice, a decision went to another row of the
 * same text, a generated file is out of date, or the walk's reasons are not as they should be (openPoints in reconcile.ts). The rest are
 * warnings, because no edit can clear them: the walk is a recording, and a text that was recorded and then reworded has no explanation until
 * somebody walks again (an hour, with Chrome).
 * --decisions checks only the texts and their decisions, in a fifth of the time: neither the generated files nor the warnings of the walk. CI runs it.
 * <commit> is what the rows are compared with; without it, where this branch left origin/main.
 */
import { join } from 'node:path'
import { extractAll, lacking } from './lib/inventory'
import { MEANT, movedDecisions, tellMove, tellRepeated, type Meant } from './lib/places'
import { atRevision, commandRoot, git, onDisk, outOfDate, type Tree } from './lib/tree'
import { openPoints, reconcile } from './reconcile'

/** Where this branch left main; null when that commit is not here, as in a clone of one commit. */
export const mergeBase = (root: string) => {
  try { return git(root, ['merge-base', 'HEAD', 'origin/main']).toString().trim() } catch { return null }
}
/** What the tools that read no text of the rows say; they only warn. */
const otherTools = (root: string) => ['findability.ts', 'spanish.ts'].flatMap((tool) => {
  const ran = Bun.spawnSync([process.execPath, join(import.meta.dir, tool), '--check'], { cwd: root, stdout: 'ignore', stderr: 'pipe' })
  return ran.exitCode ? ran.stderr.toString().trim().split('\n').map((line) => `${tool}: ${line}`) : []
})
type World = { base: (root: string) => string | null; at: (commit: string, root: string) => Tree; others: (root: string) => string[]; meant: Meant[]; actions?: boolean }
const HERE: World = { base: mergeBase, at: atRevision, others: otherTools, meant: MEANT, actions: process.env.GITHUB_ACTIONS === 'true' }

export const run = async (args: string[], tree: Tree, { base: found, at, others, meant, actions }: World = HERE): Promise<number> => {
  const i = args.indexOf('--against'), asked = i >= 0 ? args[i + 1] : null, all = !args.includes('--decisions')
  if ((i >= 0 && (!asked || asked.startsWith('--'))) || args.some((a, j) => a !== '--decisions' && a !== '--against' && (i < 0 || j !== i + 1))) {
    console.error('usage: bun scripts/copy-audit/check.ts [--decisions] [--against <commit>]')
    return 2
  }
  const base = asked ?? found(tree.root), now = await extractAll(tree), errors: string[] = [], warnings: string[] = []

  errors.push(...now.problems, ...now.orphans.map((k) => `orphan decision ${k}`), ...lacking(now.rows), ...tellRepeated(now, [...now.orphans, ...now.undecided.map((r) => r.key)]))
  if (base) {
    const was = await extractAll(at(base, tree.root)), { moved, unsure } = movedDecisions(was, now), said = (m: (typeof moved)[number]) => meant.find((x) => x.key === m.to.key && x.id === m.to.id)
    errors.push(...moved.filter((m) => !said(m)).map(tellMove))
    const n = was.problems.length
    if (n) warnings.push(`the base ${base.slice(0, 9)} was read with ${n} problem${n > 1 ? 's' : ''}, so a moved decision may be missed: ${was.problems[0]}`)
    warnings.push(...meant.filter((x) => !moved.some((m) => said(m) === x)).map((x) => `${x.key} did not change its decision since ${base.slice(0, 9)}: delete its line of MEANT in lib/places.ts`))
    warnings.push(...unsure.map((u) => `${u.text}: the rows of this text changed and not every one could be told apart from ${base.slice(0, 9)}; check their decisions: ${u.rows.map((r) => `line ${r.line} ${r.id}`).join(', ')}`))
  } else errors.push('no commit to compare the rows with: fetch origin/main, or give one with --against')

  if (all) {
    const walk = await reconcile(tree, now.rows)
    errors.push(...outOfDate(tree, now.outputs, 'extract.ts'), ...outOfDate(tree, walk.outputs, 'reconcile.ts'))
    const points = openPoints(walk)
    errors.push(...points.errors)
    warnings.push(...points.warnings, ...others(tree.root))
  }

  const tell = (title: string, list: string[]) => list.length && console.error(`\n${title} (${list.length})\n${list.slice(0, 60).map((p) => `  ${p.replaceAll('\n', '\n  ')}`).join('\n')}${list.length > 60 ? `\n  … and ${list.length - 60} more` : ''}`)
  // a step that passes hides its log: GitHub shows these beside the run
  if (actions) for (const w of warnings) console.log(`::warning::${w.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')}`)
  else tell('Warnings', warnings)
  tell('Errors', errors)
  console.log(`${now.rows.length} rows, compared with ${base?.slice(0, 9) ?? 'nothing'}: ${errors.length} errors, ${warnings.length} warnings`)
  return errors.length ? 1 : 0
}

if (import.meta.main) process.exit(await run(process.argv.slice(2), onDisk(commandRoot({ installed: true }))))
