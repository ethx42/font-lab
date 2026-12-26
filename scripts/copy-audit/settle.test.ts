import { afterAll, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const WEB = 'docs/copy-audit/decisions/web.json', UNSEEN = 'docs/copy-audit/browser-walk/unseen.json', CODE = 'apps/web/src/a.ts'
const made: string[] = []
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true, maxRetries: 5 })))
type Files = Record<string, string | null>
const text = (o: object, indent = 2) => `${JSON.stringify(o, null, indent)}\n`

/** A repository where `ours` and `theirs` change `base`, stopped in the merge of the second into the first. */
const merging = (base: Files, ours: Files, theirs: Files, how = 'merge') => {
  const dir = mkdtempSync(join(tmpdir(), 'settle-')), env = { ...process.env, GIT_CONFIG_GLOBAL: join(dir, 'none'), GIT_CONFIG_NOSYSTEM: '1', GIT_EDITOR: 'true' }
  made.push(dir)
  const git = (...args: string[]) => { const r = Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: dir, env }); return { code: r.exitCode, out: r.stdout.toString() } }
  const put = (files: Files) => {
    for (const [f, body] of Object.entries(files)) { const at = join(dir, f); if (body === null) rmSync(at); else { mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, body) } }
    git('add', '-A'); git('commit', '-qm', 'x', '--allow-empty')
  }
  git('init', '-q', '-b', 'main'); put({ 'readme.txt': 'x\n', ...base })
  git('checkout', '-q', '-b', 'theirs'); put(theirs)
  git('checkout', '-q', '-b', 'ours', 'main'); put(ours)
  const stopped = git(how, 'theirs').code !== 0
  return {
    stopped, git, read: (f: string) => readFileSync(join(dir, f), 'utf8'), json: (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')),
    open: () => [...new Set(git('ls-files', '-u').out.split('\n').filter(Boolean).map((l) => l.split('\t')[1]))],
    settle: (...args: string[]) => { const r = Bun.spawnSync([process.execPath, join(import.meta.dir, 'settle.ts'), ...args], { cwd: dir, env }); return { code: r.exitCode, said: r.stdout.toString() + r.stderr.toString() } },
  }
}
const d = (id: string) => ({ id, decision: 'keep' })

test('neighbouring entries of both sides stay, each after the one it followed, and a second run changes nothing', () => {
  const m = merging({ [WEB]: text({ a: d('a'), z: d('z') }) }, { [WEB]: text({ a: d('a'), m: d('m'), z: d('z') }) }, { [WEB]: text({ a: d('a'), n: d('n'), z: d('z2') }) })
  expect(m.stopped).toBe(true)
  expect(m.settle().code).toBe(0)
  const settled = m.read(WEB)
  expect(JSON.parse(settled)).toEqual({ a: d('a'), m: d('m'), n: d('n'), z: d('z2') })
  expect(settled).toBe(text({ a: d('a'), n: d('n'), m: d('m'), z: d('z2') }))
  expect(m.settle().code).toBe(0)
  expect([m.read(WEB), m.open()]).toEqual([settled, []])
})

test('an entry both sides changed is printed and its file stays as git left it; the others are settled; the answer is taken', () => {
  const m = merging({ [WEB]: text({ a: d('a') }), [UNSEEN]: text({ k: 'x' }, 1) }, { [WEB]: text({ a: d('ours') }), [UNSEEN]: text({ k: 'x', l: 'ours' }, 1).trimEnd() }, { [WEB]: text({ a: d('theirs') }), [UNSEEN]: text({ k: 'x', m: 'theirs' }, 1).trimEnd() })
  const left = m.read(WEB), first = m.settle()
  expect(first.code).toBe(1)
  expect(first.said).toContain(`${WEB}: both sides changed a`)
  expect(first.said).toContain('"theirs"')
  expect([m.read(WEB), m.open()]).toEqual([left, [WEB]])
  expect(m.json(UNSEEN)).toEqual({ k: 'x', l: 'ours', m: 'theirs' })
  expect(m.read(UNSEEN)).toBe(text(m.json(UNSEEN), 1).trimEnd())   // its layout: one space, no last line break
  expect(m.settle().code).toBe(1)
  expect(m.settle('--take', 'theirs', 'a').code).toBe(0)
  expect(m.json(WEB)).toEqual({ a: d('theirs') })
})

test('an entry one side removed and the other changed is a clash', () => {
  const m = merging({ [WEB]: text({ a: d('a'), b: d('b') }) }, { [WEB]: text({ b: d('b') }) }, { [WEB]: text({ a: d('new'), b: d('b') }) })
  const { code, said } = m.settle()
  expect([code, m.open()]).toEqual([1, [WEB]])
  expect(said).toContain('ours    (no entry)')
})

test('a file new on both sides is merged by key', () => {
  const m = merging({}, { [WEB]: text({ a: d('a') }) }, { [WEB]: text({ b: d('b') }) })
  expect(m.settle().code).toBe(0)
  expect(m.json(WEB)).toEqual({ a: d('a'), b: d('b') })
})

test('a file one side deleted is left to a person', () => {
  for (const [ours, theirs] of [[null, text({ a: d('new') })], [text({ a: d('new') }), null]]) {
    const m = merging({ [WEB]: text({ a: d('a') }) }, { [WEB]: ours }, { [WEB]: theirs }), { code, said } = m.settle()
    expect([code, m.open()]).toEqual([1, [WEB]])
    expect(said).toContain('one side deleted it')
  }
})

test('a side with a key twice is not guessed', () => {
  const m = merging({ [WEB]: '{\n  "a": 1\n}\n' }, { [WEB]: '{\n  "a": 2,\n  "a": 3\n}\n' }, { [WEB]: '{\n  "a": 1,\n  "b": 4\n}\n' })
  expect(m.settle().said).toContain('a key twice')
  expect(m.open()).toEqual([WEB])
})

test('an answer without a key, or for neither side, is refused and settles nothing', () => {
  const m = merging({ [WEB]: text({ a: d('a'), z: d('z') }) }, { [WEB]: text({ a: d('a'), m: d('m'), z: d('z') }) }, { [WEB]: text({ a: d('a'), n: d('n'), z: d('z') }) })
  for (const args of [['--take', 'ours'], ['--take', 'both', 'a'], ['--take'], ['ours', 'a']]) {
    const { code, said } = m.settle(...args)
    expect([args, code, said]).toEqual([args, 2, expect.stringContaining('usage: bun scripts/copy-audit/settle.ts')])
  }
  expect(m.open()).toEqual([WEB])
})

test('code in conflict is listed and not touched', () => {
  const m = merging({ [CODE]: 'x\n' }, { [CODE]: 'ours\n' }, { [CODE]: 'theirs\n' }), left = m.read(CODE), { code, said } = m.settle()
  expect([code, m.read(CODE)]).toEqual([1, left])
  expect(said).toContain(`  ${CODE}`)
})

test('a generated file in conflict is made again, not merged', () => {
  const MADE = 'docs/copy-audit/inventory.json', m = merging({ [MADE]: '[1]\n' }, { [MADE]: '[2]\n' }, { [MADE]: '[3]\n' }), { code, said } = m.settle()
  expect([code, m.open()]).toEqual([1, [MADE]])
  expect(said).toContain(`bun scripts/copy-audit/extract.ts && bun scripts/copy-audit/reconcile.ts && git add ${MADE}`)
})

test('with nothing in conflict it does nothing, and in a rebase it refuses', () => {
  const clean = merging({ [WEB]: text({ a: d('a') }) }, {}, {})
  expect([clean.stopped, clean.settle().code]).toEqual([false, 0])
  const m = merging({ [WEB]: text({ a: d('a') }) }, { [WEB]: text({ a: d('ours') }) }, { [WEB]: text({ a: d('theirs') }) }, 'rebase')
  expect(m.stopped).toBe(true)
  const { code, said } = m.settle('--take', 'ours', 'a')
  expect(code).toBe(2)
  expect(said).toContain('git rebase --abort')
})

test('a settled file keeps the layout of our side', () => {
  const layout = (o: object, indent: number) => JSON.stringify(o, null, indent)
  const m = merging({ [UNSEEN]: text({ a: 'a', z: 'z' }) }, { [UNSEEN]: layout({ a: 'a', m: 'm', z: 'z' }, 1) }, { [UNSEEN]: text({ a: 'a', n: 'n', z: 'z' }, 4) })
  expect(m.settle().code).toBe(0)
  expect(m.read(UNSEEN)).toBe(layout({ a: 'a', n: 'n', m: 'm', z: 'z' }, 1))
})
