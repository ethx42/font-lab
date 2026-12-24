/** Breaks the typed catalog's source and asks tsc, then the compiled builds, who notices: bun break.ts */
import { cp, rm } from 'node:fs/promises'
import { build, compiledDir } from './build'
const root = `${process.cwd()}/study`
await compiledDir(root)
const at = `${root}/typed-compiled`, es = `${at}/src/locales/es/trash.ts`, whole = await Bun.file(es).text(), t = await Bun.file(`${at}/src/types.ts`).text()
const tsc = (dir: string) => { const p = Bun.spawnSync(['bunx', 'tsc', '-p', dir], { cwd: root, stdout: 'pipe', stderr: 'pipe' }); return p.exitCode ? String(p.stdout).split('\n').filter((l) => /error/.test(l)).map((l) => l.replace(/^.*?src\//, 'src/').slice(0, 170)).slice(0, 2).join(' // ') : 'passes' }
const builds = async () => Object.fromEntries(await Promise.all((['{"index":true}', '{"inline":"es"}'] as const).map(async (MODE) => [MODE, await build(root, 'typed-compiled', `dist-broken-${MODE.length}`, { MODE }).then(() => 'builds', (e) => `fails: ${String(e).match(/t\([^\n]*|TypeError[^\n]*/)?.[0].slice(0, 140) ?? 'other'}`)])))
// plural forms per language, as plurals-per-language.ts proposes, wired into the real catalog type
const perLanguage = (s: string) => s.replace(/^export type Plural = .*$/m, "export type Plural = { readonly one: string; readonly other: string; readonly many?: string }\nexport type SpanishPlural = Plural & { readonly many: string }").replace(/: Plural \}$/m, ': SpanishPlural }')
const cases: [string, () => Promise<unknown>][] = [
  ['nothing broken', async () => {}],
  ['key missing in Spanish', () => Bun.write(es, whole.replace(/ .*"trash\.isBack".*\n/, ''))],
  ['key only in Spanish', () => Bun.write(es, whole.replace(/( .*)"trash\.isBack"(.*\n)/, '$1"trash.isBack"$2$1"trash.isBackk"$2'))],
  ['variable renamed in Spanish', () => Bun.write(es, whole.replace(/("trash\.isBack".*)\{family\}/, '$1{familia}'))],
  ['variable left out in Spanish', () => Bun.write(es, whole.replace(/("trash\.isBack": ")[^"]*/, '$1La fuente'))],
  ['plural `other` missing in Spanish', () => Bun.write(es, whole.replace(/("trash\.usesLetters".*?),"other":"[^"]*"/, '$1'))],
  ['plural `many` missing in Spanish', () => Bun.write(es, whole.replace(/("trash\.usesLetters".*?),"many":"[^"]*"/, '$1'))],
  ['plural `many` missing, forms per language', async () => { await Bun.write(`${at}/src/types.ts`, perLanguage(t)); await Bun.write(es, whole.replace(/("trash\.usesLetters".*?),"many":"[^"]*"/, '$1')) }],
  ['forms per language, trash.ts whole', async () => Bun.write(`${at}/src/types.ts`, perLanguage(t))],
  ['call: wrong variable name', () => Bun.write(`${at}/src/calls.ts`, calls.replace('export const calls = [', "export const calls = [\n  c(() => t('trash.isBack', { famly: 'x' })),"))],
  ['call: wrong type', () => Bun.write(`${at}/src/calls.ts`, calls.replace('export const calls = [', "export const calls = [\n  c(() => t('trash.isBack', { family: 5 })),"))],
  ['call: unknown key', () => Bun.write(`${at}/src/calls.ts`, calls.replace('export const calls = [', "export const calls = [\n  c(() => t('trash.nope')),"))],
  ['call: key in a variable (typed)', () => Bun.write(`${at}/src/calls.ts`, calls.replace('export const calls = [', "const k = S('x') as 'common.close' | 'common.open'\nexport const calls = [\n  c(() => t(k)),"))],
]
const calls = await Bun.file(`${at}/src/calls.ts`).text(), out: any[] = []
for (const [what, edit] of cases) {
  await Bun.write(es, whole); await Bun.write(`${at}/src/types.ts`, t); await Bun.write(`${at}/src/calls.ts`, calls)
  await edit()
  const r = { what, applied: (await Bun.file(es).text()) !== whole || (await Bun.file(`${at}/src/calls.ts`).text()) !== calls || (await Bun.file(`${at}/src/types.ts`).text()) !== t, tsc: tsc('typed-compiled'), ...(await builds()) }
  out.push(r); console.log(JSON.stringify(r))
}
await Bun.write(es, whole); await Bun.write(`${at}/src/types.ts`, t); await Bun.write(`${at}/src/calls.ts`, calls)
// the same mistakes in messages written as exports
const x = `${root}/exports/src/locales/es/trash.ts`, own = await Bun.file(x).text(), c2 = `${root}/exports/src/calls.ts`, calls2 = await Bun.file(c2).text(), add = (s: string) => Bun.write(c2, calls2.replace('export const calls = [', `export const calls = [\n  c(() => ${s}),`))
for (const [what, edit] of [
  ['nothing broken', async () => {}], ['key missing in Spanish', () => Bun.write(x, own.replace(/^.*trash_isBack =.*\n/m, ''))], ['key only in Spanish', () => Bun.write(x, own + "export const trash_isBackk = 'x'\n")],
  ['variable renamed in Spanish', () => Bun.write(x, own.replace(/(trash_isBack =.*)v\.family/, '$1v.familia'))], ['variable left out in Spanish', () => Bun.write(x, own.replace(/(trash_isBack =.*=> ).*/, "$1'La fuente'"))],
  ['plural `other` missing in Spanish', () => Bun.write(x, own.replace(/(trash_usesLetters =.*?), other: `[^`]*(`[^`]*)?`/, '$1'))], ['plural `many` missing in Spanish', () => Bun.write(x, own.replace(/(trash_usesLetters =.*?), many: `[^`]*`/, '$1'))],
  ['call: wrong variable name', () => add("m.trash_isBack({ famly: 'x' })")], ['call: wrong type', () => add('m.trash_isBack({ family: 5 })')], ['call: unknown key', () => add('m.trash_nope')],
] as [string, () => Promise<unknown>][]) { await Bun.write(x, own); await Bun.write(c2, calls2); await edit(); const r = { exports: what, applied: (await Bun.file(x).text()) !== own || (await Bun.file(c2).text()) !== calls2, tsc: tsc('exports') }; out.push(r); console.log(JSON.stringify(r)) }
await Bun.write(x, own); await Bun.write(c2, calls2)
await Bun.write(`${root}/results/review-break.json`, JSON.stringify(out, null, 1))
