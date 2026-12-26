/**
 * The files of the repository, read from the disk or from a commit. A commit needs no second checkout and no `bun install`:
 * its files come from git, and the dependencies are the ones of the working folder.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

type Folder = { files: Set<string>; entries: Map<string, { files: string[]; directories: string[] }> }
export type Tree = {
  root: string
  /** tracked files, relative to the root, always with `/` */
  files: string[]
  has: (file: string) => boolean
  read: (file: string) => string
  /** listing of a tree that is not on the disk */
  folder?: Folder
}

/** One spelling of a path on every system: keys, positions and lists hold `/`. */
export const slash = (path: string) => path.replaceAll('\\', '/')
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const plain = (text: string) => text.replace(/^\ufeff/, '').replace(/\r\n/g, '\n')
// a file in conflict is listed once per version
const names = (out: string) => [...new Set(out.split('\0').filter(Boolean).map(slash))].sort(byText)

// the repository and its index are found from the folder. A git hook sets GIT_DIR, GIT_INDEX_FILE and more, which say others: git names them
// itself. Those of the configuration stay, since they point at nothing
let local: string[] | undefined
const inFolder = () => {
  local ??= execFileSync('git', ['rev-parse', '--local-env-vars']).toString().split('\n').map((n) => n.trim()).filter((n) => n && !n.startsWith('GIT_CONFIG'))
  return { ...process.env, ...Object.fromEntries(local.map((n) => [n, undefined])) }
}
export const git = (root: string, args: string[], input?: string) => execFileSync('git', args, { cwd: root, input, env: inFolder(), maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'pipe'] })

/** A path as it is on this system, with `/`: the compiler's names are compared with the root, and two roots with each other. */
const real = (path: string) => slash(realpathSync.native(path))
const same = (a: string, b: string) => a.replace(/^[a-z]:/i, (d) => d.toUpperCase()) === b.replace(/^[a-z]:/i, (d) => d.toUpperCase())
const TOOLS = real(resolve(import.meta.dir, '..'))
/** The checkout these tools are in. */
export const OWN = real(resolve(import.meta.dir, '../../..'))

/**
 * The repository a command works on: the one it is started in. One rule, so that the tools and rules of one checkout never write another: a command
 * runs on its own checkout, or on a repository that has no audit tools (the scratch one of a test).
 * `own`: it runs the lab of its own checkout, so no other will do. `installed`: it compiles, and needs what `bun install` puts there.
 */
export const repositoryOf = (from: string, { own = false, installed = false, tool = 'check.ts' } = {}) => {
  let root: string
  try { root = real(git(from, ['rev-parse', '--show-toplevel']).toString().trim()) }
  catch (e) { throw new Error(`not in a git repository: start this in the checkout to work on\n${String((e as { stderr?: unknown }).stderr ?? e).trim()}`) }
  const theirs = `${root}/scripts/copy-audit`
  if (existsSync(theirs) && !same(real(theirs), TOOLS)) throw new Error(`this is the copy audit of ${OWN}, and ${root} has its own: run bun ${theirs}/${tool}`)
  if (own && !same(root, OWN)) throw new Error(`${tool} runs the lab of its own checkout, and records it there: start it in ${OWN}`)
  if (installed && !existsSync(`${root}/node_modules`) && existsSync(`${root}/package.json`)) {
    const { workspaces, dependencies, devDependencies } = JSON.parse(readFileSync(`${root}/package.json`, 'utf8'))
    if (workspaces || dependencies || devDependencies) throw new Error(`no node_modules in ${root}: run bun install in it first, or the compiler cannot tell a key from a text`)
  }
  return root
}
/** For the start of a command: its repository, or the reason there is none, and exit 2. */
export const commandRoot = (need: { own?: boolean; installed?: boolean } = {}) => {
  try { return repositoryOf(process.cwd(), { ...need, tool: basename(process.argv[1]) }) }
  catch (e) { console.error((e as Error).message); process.exit(2) }
}

export const onDisk = (root: string): Tree => {
  // a file deleted and not yet staged is still in the list
  const files = names(git(root, ['ls-files', '-z']).toString()).filter((f) => existsSync(join(root, f)))
  return { root, files, has: (f) => existsSync(join(root, f)), read: (f) => plain(readFileSync(join(root, f), 'utf8')) }
}

/** A tree that is not on the disk: its files, and the text of those the tools may open. */
export const treeOf = (files: string[], texts: Map<string, string>, root = OWN): Tree => {
  const has = new Set(files), entries: Folder['entries'] = new Map([['', { files: [], directories: [] }]])
  for (const f of files) {
    const parts = f.split('/')
    parts.forEach((name, i) => {
      const parent = entries.get(parts.slice(0, i).join('/'))!, path = parts.slice(0, i + 1).join('/')
      if (i === parts.length - 1) parent.files.push(name)
      else if (!entries.has(path)) { entries.set(path, { files: [], directories: [] }); parent.directories.push(name) }
    })
  }
  return {
    root, files: [...files].sort(byText), has: (f) => has.has(f), folder: { files: has, entries },
    read: (f) => { const text = texts.get(f); if (text === undefined) throw new Error(`${f} is not in this tree`); return text },
  }
}

/** What the extractor and its compiler open; the rest of a commit is only listed. */
const TEXT = /^(tsconfig\.json|package\.json|docs\/copy-audit\/.+\.json|(apps|packages|pipeline|scripts)\/.+\.(tsx?|css|html|py|json))$/
export const atRevision = (revision: string, root: string): Tree => {
  const commit = git(root, ['rev-parse', '--verify', `${revision}^{commit}`]).toString().trim()
  const files = names(git(root, ['ls-tree', '-r', '-z', '--name-only', commit]).toString()), wanted = files.filter((f) => TEXT.test(f))
  const texts = new Map<string, string>(), out = git(root, ['cat-file', '--batch'], wanted.map((f) => `${commit}:${f}\n`).join(''))
  let at = 0
  for (const f of wanted) {
    const end = out.indexOf(10, at), size = Number(out.subarray(at, end).toString().split(' ')[2])
    texts.set(f, plain(out.subarray(end + 1, end + 1 + size).toString()))
    at = end + 1 + size + 1
  }
  return treeOf(files, texts, root)
}

/** The generated files that are not what the tool would write now. */
export const outOfDate = (tree: Tree, outputs: Record<string, string>, tool: string) =>
  Object.entries(outputs).flatMap(([file, text]) => (tree.has(file) && tree.read(file) === text ? [] : [`${file} is out of date: run bun scripts/copy-audit/${tool}`]))
export const writeAll = (outputs: Record<string, string>, root: string) => { for (const [file, text] of Object.entries(outputs)) writeFileSync(join(root, file), text) }
export type Write = typeof writeAll

/** The last line of a command, and its exit code, from one list: the totals a command prints do not count all that fails it. */
export const verdict = (tool: string, problems: string[]) => {
  console.log(`${tool}: ${problems.length ? `failed, ${problems.length} problem${problems.length === 1 ? '' : 's'}` : 'passed'}`)
  return problems.length ? 1 : 0
}
