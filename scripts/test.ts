/**
 * Parallel test run: one `bun test` process per file, as many at a time as there are cores.
 *   bun run test [path filter…] [--jobs=N] [--file-limit=SECONDS]
 * Fails on a failing test, a process that dies before its summary or does not end, counts that do not add up, or a run without tests.
 * A failed run keeps the logs of the files that failed, and ends with each failed test, its first error line and that log.
 * A file that has not ended after `--file-limit` (10 minutes) is stopped and fails. A limit of that bound: it stops the file's own process
 * only. What that process started is left running and keeps the log open; the run does not wait for it (seen on Linux, not tried on Windows).
 */
import { availableParallelism, tmpdir } from 'node:os'
import { closeSync, openSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { FILE_LIMIT_S, TEST_LIMIT_MS } from './test-limits'

const REPO = resolve(import.meta.dir, '..')
const PRELOAD = join(import.meta.dir, 'test-preload.ts')
const ROOTS = ['packages', 'apps/server', 'apps/mcp', 'apps/web', 'scripts']
// the long ones start first so none is left running alone; a stale entry only costs time
const SLOW = [
  // not long, but it draws a whole family against a limit of 30 s: 11 to 35 s on the Windows runner, by who ran beside it. Here its
  // neighbours are single processes; further on, server tests bring drawing processes of their own
  'apps/server/src/off-thread.test.ts',
  'packages/engine/src/params.test.ts',
  // it waits more than it works: limits of 6 s and one of 5 s
  'apps/server/src/worker-ends.test.ts',
  'packages/engine/src/styles/organic/organic.test.ts',
  'packages/lettering/src/liquid/liquid.test.ts',
  'packages/lettering/src/lettering.test.ts',
  'apps/server/src/lettering/lettering.test.ts',
  'packages/lettering/src/liquid-finish.test.ts',
  'apps/server/src/server.test.ts',
  'packages/lettering/src/breed-organic.test.ts',
]

const args = Bun.argv.slice(2)
const flags = args.filter((a) => a.startsWith('--'))
const filters = args.filter((a) => !a.startsWith('--')).map((a) => a.replaceAll('\\', '/').replace(/^\.\//, ''))
const asked = Number(flags.find((f) => f.startsWith('--jobs='))?.slice(7) ?? availableParallelism())
// A bound of our own on each file: the limit of a test does not reach a process that blocks, or one that Bun fails to end. The slowest file,
// apps/server/src/italic.test.ts, took 236 s on the Windows runner; with one file held this long a run there still ends within the job's 30 minutes
const limit = Number(flags.find((f) => f.startsWith('--file-limit='))?.slice(13) ?? FILE_LIMIT_S)
if (flags.some((f) => !/^--(jobs|file-limit)=/.test(f)) || !Number.isInteger(asked) || asked < 1 || !(limit > 0)) {
  console.error('usage: bun run test [path filter…] [--jobs=N] [--file-limit=SECONDS]')
  process.exit(2)
}

// the names `bun test` looks for (checked on 1.3.10); like it, skip node_modules and dot directories
const found = [...new Bun.Glob('{packages,apps,scripts}/**/*{.,_}{test,spec}.{js,jsx,ts,tsx,mjs,cjs,mts,cts}').scanSync(REPO)].map((f) => f.replaceAll('\\', '/'))
const rank = (f: string) => (SLOW.includes(f) ? SLOW.indexOf(f) : SLOW.length)
const files = found
  .filter((f) => !f.includes('node_modules/') && ROOTS.some((r) => f.startsWith(`${r}/`)) && (!filters.length || filters.some((x) => f.includes(x))))
  .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))

const logs = await mkdtemp(join(tmpdir(), 'fontlab-tests-'))
const seconds = (since: number) => `${((performance.now() - since) / 1000).toFixed(1)} s`
const started = performance.now()

/** Each failed test of a log with its first error line; the file alone when no test is named: it died, or failed outside its tests. */
const failures = (file: string, text: string, why: string, died: boolean) => {
  const lines = text.split('\n').map((l) => l.trimEnd()), ERROR = /^(error|\w*(Error|Exception))\b/, found: { name: string; error: string }[] = []
  // an error that is thrown is shown last, under the lines of its source: what a test printed before it is not its failure
  let error = ''
  for (const [i, line] of lines.entries()) {
    const result = line.match(/^\((pass|fail|skip|todo)\) (.*?)(?: \[[\d.]+m?s\])?$/)
    if (!result) { error = /^\d+ \| /.test(line) ? '' : error || (ERROR.test(line) ? line : ''); continue }
    // the note of a time limit comes after its line
    if (result[1] === 'fail') found.push({ name: `${file} > ${result[2]}`, error: lines[i + 1]?.startsWith('  ^ ') ? lines[i + 1].trim() : error })
    error = ''
  }
  // with no summary, that is the failure: an error printed before is not its cause
  if (died) return [{ name: file, error: why.trim() }, ...found]
  return found.length ? found : [{ name: file, error: lines.find((l) => ERROR.test(l)) ?? why.trim() }]
}

// Bun 1.3.10 takes these for an agent reading, and then prints no line for a test that passes (src/output.zig, isAIAgent): the slowest tests
// and whose error is whose are read from those lines
const ENV = { ...process.env, FORCE_COLOR: '0' } as Record<string, string | undefined>
for (const name of ['AGENT', 'CLAUDECODE', 'REPL_ID']) delete ENV[name]

const run = async (file: string, i: number) => {
  const t = performance.now(), log = join(logs, `${i}.log`), fd = openSync(log, 'w')
  // 60 s: tests that share the CPU take 2 to 3 times as long as alone (12 s became 29 s on the Windows runner)
  // `./`: an exact path, not a substring filter. One descriptor for both streams keeps their order
  // the preload makes the time limit work on Windows
  const proc = Bun.spawn([process.execPath, 'test', '--timeout', String(TEST_LIMIT_MS), '--preload', PRELOAD, `./${file}`], { cwd: REPO, stdio: ['ignore', fd, fd], env: ENV })
  let stopped = false
  // this one process, by its pid; what it started itself is left
  const late = setTimeout(() => { stopped = true; proc.kill('SIGKILL') }, limit * 1000)
  const code = await proc.exited
  clearTimeout(late)
  closeSync(fd)
  const over = stopped && code !== 0
  const text = await Bun.file(log).text()
  // one literal pattern: with `new RegExp` built per call, Bun 1.3.10 on Windows gave the count of another file from the 27th on
  const counts = Object.fromEntries([...text.matchAll(/^ *(\d+) (pass|fail|skip|todo)\r?$/gm)].map(([, n, what]) => [what, Number(n)]))
  const { pass = 0, fail = 0, skip = 0, todo = 0 } = counts
  const ran = text.match(/^Ran (\d+) tests? across (\d+) files?\./m)
  const slow = [...text.matchAll(/^\(pass\) (.*) \[([\d.]+)ms\]\r?$/gm)].map((m) => ({ ms: Number(m[2]), name: `${file} > ${m[1]}` }))
  const tests = Number(ran?.[1] ?? 0), adds = pass + fail + skip + todo === tests
  const result = { file, log, failed: [] as ReturnType<typeof failures>, slow, tests, pass, fail, skip: skip + todo, ok: !over && code === 0 && ran?.[2] === '1' && adds }
  if (!result.ok) console.log(`\n${text.trimEnd()}`)
  // what a test measured of this system is worth reading when it passes too
  else for (const [line] of text.matchAll(/^\[measured\] .*$/gm)) console.log(line.trimEnd())
  const why = result.ok ? '' : over ? ` (did not end within ${limit} s: stopped)` : !ran ? ` (exit ${proc.signalCode ?? code}, no summary: the process died)` : adds ? ` (exit ${code})` : ' (its counts do not add up)'
  console.log(`${result.ok ? 'ok  ' : 'FAIL'} ${file}: ${result.tests} tests in ${seconds(t)}${why}`)
  if (result.ok) await rm(log)
  else result.failed = failures(file, text, why, over || !ran)
  return result
}

const jobs = Math.min(asked, files.length)
console.log(`${files.length} test files, ${jobs} at a time`)
const queue = files.entries()
const results = (await Promise.all(Array.from({ length: jobs }, async () => {
  const mine = []
  for (const [i, file] of queue) mine.push(await run(file, i))
  return mine
}))).flat()

const slowest = results.flatMap((r) => r.slow).sort((a, b) => b.ms - a.ms).slice(0, 10)
if (slowest.length) console.log(`\nSlowest tests:\n${slowest.map((t) => `  ${(t.ms / 1000).toFixed(1).padStart(5)} s  ${t.name}`).join('\n')}`)
const sum = (k: 'tests' | 'pass' | 'fail' | 'skip') => results.reduce((n, r) => n + r[k], 0)
const failed = results.filter((r) => !r.ok)
if (!failed.length) await rm(logs, { recursive: true, force: true })
console.log(`\n ${sum('pass')} pass\n ${sum('skip')} skip\n ${sum('fail')} fail\nRan ${sum('tests')} tests across ${results.length} files. [${seconds(started)}]`)
if (!sum('tests')) console.log('No tests ran')
// last, so that the end of a long output names what failed
if (failed.length) console.log(`Failed: ${failed.map((r) => r.file).join(', ')}\n${failed.flatMap((r) => r.failed.map((f) => `  ${f.name}\n    ${f.error}\n    log: ${r.log}`)).join('\n')}`)
process.exit(failed.length || !sum('tests') ? 1 : 0)
