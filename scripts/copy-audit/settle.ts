/**
 * Finishes the audit's part of a merge that git left in conflict: `git merge origin/main`, then this.
 *
 *   bun scripts/copy-audit/settle.ts                               merge the decisions and the reasons by key
 *   bun scripts/copy-audit/settle.ts --take ours|theirs <key>…     the same, and answer the clashes of those keys
 *
 * A key is answered in every file where it clashes: `unseen.json` and the decisions share keys.
 *
 * It touches only files git left in conflict, and only the ones it understands: an entry one side changed is that side's, whatever is
 * next to it in the file. An entry both sides changed in different ways is a clash: it is printed, its file stays as git left it, and
 * the others are settled. Everything else is listed for you. It never commits, and running it again is harmless.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mergeMaps, readMap, writeMap } from './lib/decisions'
import { commandRoot, git } from './lib/tree'

const MAPS = /^docs\/copy-audit\/(decisions\/[^/]+|browser-walk\/unseen)\.json$/
const GENERATED = /^docs\/copy-audit\/(inventory|extraction-summary|browser-walk\/reconciliation)\.(json|md)$/
const args = process.argv.slice(2), side = args[1]
if (args.length && (args[0] !== '--take' || (side !== 'ours' && side !== 'theirs') || args.length < 3)) {
  console.error('usage: bun scripts/copy-audit/settle.ts [--take ours|theirs <key>…]   (a key is answered in every file where it clashes)')
  process.exit(2)
}
const root = commandRoot()
const rebasing = () => { try { return !!git(root, ['rev-parse', '--verify', '-q', 'REBASE_HEAD']) } catch { return false } }
if (rebasing()) {
  console.error('a rebase is in course, where "ours" is the other branch: branches here merge main, so run git rebase --abort and git merge')
  process.exit(2)
}

/** Paths in conflict with the versions git has of each: 1 base, 2 ours, 3 theirs. A side that has no version deleted it, or never had it. */
const conflicts = () => git(root, ['ls-files', '-u', '-z']).toString().split('\0').filter(Boolean).reduce((m, line) => {
  const [meta, file] = line.split('\t'), stage = Number(meta.split(' ')[2])
  return m.set(file, [...(m.get(file) ?? []), stage])
}, new Map<string, number[]>())
const take = Object.fromEntries(args.slice(2).map((key) => [key, side as 'ours' | 'theirs']))
const show = (v: unknown) => (v === undefined ? '(no entry)' : JSON.stringify(v))

for (const [file, stages] of conflicts()) {
  if (!MAPS.test(file)) continue
  if (!stages.includes(2) || !stages.includes(3)) { console.error(`${file}: one side deleted it and the other changed it. Decide which stands: git add or git rm`); continue }
  const [base, ours, theirs] = [1, 2, 3].map((n) => (stages.includes(n) ? git(root, ['show', `:${n}:${file}`]).toString() : '{}\n'))
  const maps = [base, ours, theirs].map(readMap), repeated = [...new Set([...maps[1].repeated, ...maps[2].repeated])]
  if (repeated.length) { console.error(`${file}: a side has a key twice, so its value is not known: ${repeated.join(', ')}`); continue }
  const { merged, clashes } = mergeMaps(maps[0].map, maps[1].map, maps[2].map, take)
  if (clashes.length) {
    for (const c of clashes) console.error(`${file}: both sides changed ${c.key}\n  before  ${show(c.base)}\n  ours    ${show(c.ours)}\n  theirs  ${show(c.theirs)}`)
    console.error(`  answer with: bun scripts/copy-audit/settle.ts --take ours|theirs <key>`)
    continue
  }
  writeFileSync(join(root, file), writeMap(merged, ours))
  git(root, ['add', '--', file])
  console.log(`settled ${file}`)
}
const left = [...conflicts().keys()]
const made = left.filter((f) => GENERATED.test(f)), rest = left.filter((f) => !GENERATED.test(f))
if (rest.length) console.error(`still in conflict, for you:\n${rest.map((f) => `  ${f}`).join('\n')}`)
if (made.length) console.error(`generated, never merged by hand; when nothing else is in conflict:\n  bun scripts/copy-audit/extract.ts && bun scripts/copy-audit/reconcile.ts && git add ${made.join(' ')}`)
if (left.length) console.error('then: bun scripts/copy-audit/check.ts')
else console.log('nothing of the merge is in conflict. Now: bun scripts/copy-audit/check.ts, and git commit')
process.exit(left.length ? 1 : 0)
