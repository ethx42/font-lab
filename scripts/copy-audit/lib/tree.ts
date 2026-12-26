/**
 * The files of the repository, read from the disk or from a commit. A commit needs no second checkout and no `bun install`:
 * its files come from git, and the dependencies are the ones of the working folder.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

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

export const git = (root: string, args: string[], input?: string) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1 << 29, stdio: ['pipe', 'pipe', 'pipe'] })

/**
 * The repository the audit's commands work on: the one they are started in, and outside any, the one they sit in.
 * In one spelling, since the compiler's names are compared with it: `/`, and on Windows the long names and the drive letter of the system.
 */
const rootOf = (from: string) => {
  let top: string
  try { top = git(from, ['rev-parse', '--show-toplevel']).toString().trim() } catch { top = resolve(import.meta.dir, '../../..') }
  return slash(realpathSync.native(top))
}
export const ROOT = rootOf(process.cwd())

export const onDisk = (root = ROOT): Tree => {
  // a file deleted and not yet staged is still in the list
  const files = names(git(root, ['ls-files', '-z']).toString()).filter((f) => existsSync(join(root, f)))
  return { root, files, has: (f) => existsSync(join(root, f)), read: (f) => plain(readFileSync(join(root, f), 'utf8')) }
}

/** A tree that is not on the disk: its files, and the text of those the tools may open. */
export const treeOf = (files: string[], texts: Map<string, string>, root = ROOT): Tree => {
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
export const atRevision = (revision: string, root = ROOT): Tree => {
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
export const writeAll = (outputs: Record<string, string>, root = ROOT) => { for (const [file, text] of Object.entries(outputs)) writeFileSync(join(root, file), text) }
export type Write = typeof writeAll
