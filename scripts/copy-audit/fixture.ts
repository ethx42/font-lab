/** A small repository for the tests of the audit's tools: sources and decisions in memory, with this folder's rules and compiler. */
import { extractAll, type Decision, NAMES } from './lib/inventory'
import { LOGIC_READERS } from './lib/rules'
import { SURFACE_FILES } from './lib/surfaces'
import { treeOf } from './lib/tree'

export const CONFIG = JSON.stringify({ compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'preserve', strict: true, noEmit: true, types: [] }, include: ['src', 'packages/*/src', 'apps/server/src'] })
export const FILE = 'apps/web/src/lib/sample.ts'
// the tables of the rules name real files and a line of each: here they hold only that line, in a comment, so a sample has no problem of its own
const NAMED = Object.fromEntries([...SURFACE_FILES, ...LOGIC_READERS.map((r) => r.file)].map((file) => {
  const needles = LOGIC_READERS.filter((r) => r.file === file).map((r) => r.needle), [open, close] = file.endsWith('.py') ? ['# ', ''] : file.endsWith('.html') ? ['<!-- ', ' -->'] : file.endsWith('.css') ? ['/* ', ' */'] : ['// ', '']
  return [file, needles.map((n) => `${open}${n}${close}\n`).join('')]
}))
export const decided = (id: string, en: string): Decision => ({ id, decision: 'change', en, es: `es: ${en}` })
export const sample = (body: string, web: Record<string, unknown> | string, more: Record<string, string> = {}) => {
  const files: Record<string, string> = {
    'tsconfig.json': CONFIG, 'apps/web/tsconfig.json': CONFIG, ...NAMED, [FILE]: body,
    ...Object.fromEntries(NAMES.map((n) => [`docs/copy-audit/decisions/${n}.json`, '{}\n'])),
    'docs/copy-audit/decisions/web.json': typeof web === 'string' ? web : `${JSON.stringify(web, null, 2)}\n`,
    ...more,
  }
  return treeOf(Object.keys(files), new Map(Object.entries(files)))
}
export const extracted = (...of: Parameters<typeof sample>) => extractAll(sample(...of))
