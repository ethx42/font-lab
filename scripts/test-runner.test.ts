/** `bun run test` on a folder with files that fail in the ways a file can: what it says last, and what it keeps. */
import { afterAll, expect, test } from 'bun:test'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'runner-')), temp = join(dir, 'temp')
afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const put = (file: string, ...lines: string[]) => writeFileSync(join(dir, 'scripts', file), `import { describe, expect, test } from 'bun:test'\n${lines.join('\n')}\n`)

/** The runner on the folder. A runner that does not end says what did not come and what it had printed, which names the files that did finish. */
const run = async (args: string[] = [], patience = 40_000) => {
  // its logs go to the temporary folder of the system, which each system names its way
  // as an agent runs it: to Bun that is another reporter, with no line for a test that passes
  const env = { ...process.env, TMPDIR: temp, TEMP: temp, TMP: temp, CLAUDECODE: '1', AGENT: '1' }
  const ran = Bun.spawn([process.execPath, join(dir, 'scripts/test.ts'), '--jobs=1', ...args], { env, stdout: 'pipe', stderr: 'pipe' })
  let out = '', err = '', code: number | undefined, timer: Timer | undefined
  const read = async (from: ReadableStream<Uint8Array>, add: (text: string) => void) => { const text = new TextDecoder(); for await (const part of from) add(text.decode(part, { stream: true })) }
  const ended = Promise.all([read(ran.stdout, (t) => { out += t }), read(ran.stderr, (t) => { err += t }), ran.exited.then((c) => { code = c })])
  const late = await Promise.race([ended.then(() => false), new Promise<boolean>((tell) => { timer = setTimeout(() => tell(true), patience) })])
  clearTimeout(timer)
  if (late) {
    ran.kill()
    throw new Error(`after ${patience / 1000} s the runner ${code === undefined ? 'had not exited' : `had exited ${code} and its output had not ended`}. It had said:\n${out}${err}`)
  }
  return { code: code!, out }
}

/** What the last lines say failed: name, first error and log of each. */
const ending = (out: string) => {
  const end = out.slice(out.lastIndexOf('\nFailed:')).trim().split('\n').map((l) => l.trimEnd())
  const told = [] as { name: string; error: string; log: string }[]
  for (let i = 1; i < end.length; i += 3) told.push({ name: end[i].trim(), error: end[i + 1].trim(), log: end[i + 2].trim().replace(/^log: /, '') })
  return told
}

test('a run that fails ends with each failed test, its first error and its log, which stays', async () => {
  mkdirSync(join(dir, 'scripts')); mkdirSync(temp)
  for (const file of ['test.ts', 'test-preload.ts', 'test-limits.ts']) copyFileSync(join(import.meta.dir, file), join(dir, 'scripts', file))
  // the sleep gives it a time that no system's clock rounds to nothing. Bun 1.3.10 writes `[N ms]` only for a test that measured over 10 µs,
  // and on Windows it reads GetTickCount64, which moves in steps of 10 to 16 ms: a quick test measures 0 there and has no time to be listed by
  put('a.test.ts', "test('takes a while', () => Bun.sleep(50))")
  const good = await run()
  expect([good.code, readdirSync(temp)]).toEqual([0, []])
  put('b.test.ts', "describe('a group', () => {", "  test('says noise', () => { console.error('error: noise') })", "  test('throws nothing', () => { throw null })", "  test('adds wrong', () => expect(1 + 1).toBe(3))", "  test('throws', () => { console.error(new Error('said on the way')); throw new TypeError('no such thing\\nError: the second line of its message') })", "  test('is too slow', () => new Promise(() => {}), 50)", '})')
  put('c.test.ts', "test('says what it expects', () => { console.error('error: expected noise') })", "test('ends the process', () => { process.exit(3) })")
  put('d.test.ts', "import './nothing'", "test('x', () => {})")
  const { code, out } = await run()
  expect(code).toBe(1)
  const told = ending(out)
  // though an agent is said to be reading, a test that passes has its line, and its time reaches the list
  expect(out).toContain('(pass) a group > says noise')
  expect(out).toMatch(/\nSlowest tests:\n(?: .*\n)*? +[\d.]+ s {2}scripts\/a\.test\.ts > takes a while\n/)
  expect(told.map((t) => [t.name, t.error])).toEqual([
    ['scripts/b.test.ts > a group > throws nothing', 'error: null'],
    ['scripts/b.test.ts > a group > adds wrong', 'error: expect(received).toBe(expected)'],
    ['scripts/b.test.ts > a group > throws', 'TypeError: no such thing'],
    ['scripts/b.test.ts > a group > is too slow', '^ this test timed out after 50ms.'],
    ['scripts/c.test.ts', expect.stringContaining('the process died')],
    ['scripts/d.test.ts', expect.stringContaining("Cannot find module './nothing'")],
  ])
  for (const t of told) expect(existsSync(t.log)).toBe(true)
  expect(readFileSync(told[0].log, 'utf8')).toContain('Expected: 3')
  // the log of the file that passed is gone
  expect(readdirSync(dirname(told[0].log))).toHaveLength(3)
}, 60_000)

test('a file whose process does not end is stopped, and said so, with its log', async () => {
  // it blocks while it loads, where no limit of a test can reach it. 5 s: on a loaded machine its process has to start and speak before then
  put('e.test.ts', "console.log('reached')", 'Bun.sleepSync(30_000)')
  const { code, out } = await run(['--file-limit=5', 'e.test'], 30_000)
  expect(code).toBe(1)
  const told = ending(out)
  expect(told.map((t) => [t.name, t.error])).toEqual([['scripts/e.test.ts', '(did not end within 5 s: stopped)']])
  expect(readFileSync(told[0].log, 'utf8')).toContain('reached')
  // and one that says its summary and then stays is not told as anything else: here the file prints the summary itself
  put('f.test.ts', "console.log('error: noise\\n 1 pass\\nRan 1 test across 1 file.')", 'Bun.sleepSync(30_000)')
  const stayed = await run(['--file-limit=5', 'f.test'], 30_000)
  expect([stayed.code, ending(stayed.out).map((t) => [t.name, t.error])]).toEqual([1, [['scripts/f.test.ts', '(did not end within 5 s: stopped)']]])
}, 60_000)
