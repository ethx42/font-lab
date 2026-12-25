/**
 * More sources from <root>/shared/catalog.json: bun emit-more.ts <root>
 *   control-one-<l>  texts in the code, but all the calls in one file, as every catalog variant has them (the study's control has one file per area)
 *   exports          each message is a named export of its area's module: `m.trash_isBack({ family })`
 */
import { cp, rm } from 'node:fs/promises'
const root = `${process.cwd()}/${process.argv[2]}`, all: any[] = await Bun.file(`${root}/shared/catalog.json`).json()
const areas = [...new Set(all.map((m) => m.area))], q = (s: string) => JSON.stringify(s)
all.sort((a, b) => areas.indexOf(a.area) - areas.indexOf(b.area))
const texts = (x: any): string[] => (typeof x === 'string' ? [x] : Object.values(x))
const slots = (m: any) => { const f = new Map<string, boolean>(); for (const s of texts(m.en)) for (const [, n, num] of s.matchAll(/\{(\w+)(:number)?\}/g)) f.set(n, f.get(n) || !!num); if (m.kind === 'plural') f.delete('count'); return [...f].map(([name, number]) => ({ name, number })) }
const fill = (s: string, v: (n: string) => string) => (/\{\w+(:number)?\}/.test(s) ? '`' + s.split(/\{(\w+)(?::number)?\}/).map((p, i) => (i % 2 ? '${' + v(p) + '}' : p.replace(/[`\\]/g, '\\$&'))).join('') + '`' : q(s))
const head = (imports: string) => `${imports}\ntype Call = (_?: unknown) => string\nconst c = (call: Call) => call\nexport const calls = [\n`
for (const l of ['en', 'es']) {
  const d = `${root}/control-one-${l}`
  await rm(d, { recursive: true, force: true }); await cp(`${root}/baseline`, d, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  if (l === 'es') await cp(`${root}/hardcoded/src/i18n.ts`, `${d}/src/i18n.ts`)
  const line = (m: any) => {
    const v = new Map(slots(m).map((s) => [s.name, s.number ? 'N()' : `S(${q(s.name)})`]))
    if (m.kind === 'plural') return `((n = N()) === 1 ? ${fill(m[l].one, (x) => (x === 'count' ? 'n' : v.get(x)!))} : ${fill(m[l].other, (x) => (x === 'count' ? 'n' : v.get(x)!))})`
    if (m.kind === 'select') return `(${q(m[l] as any)} as Record<string, string>)[S('piece')]`
    return fill(m[l], (x) => v.get(x)!)
  }
  await Bun.write(`${d}/src/calls.ts`, `${head("import { N, S } from '../../shared/values'\nlet n = 0")}${all.map((m) => `  c(() => ${line(m)}),`).join('\n')}\n]\n`)
}
const d = `${root}/exports`
await rm(d, { recursive: true, force: true }); await cp(`${root}/typed-catalog`, d, { recursive: true, filter: (f) => !/\/dist|\/src\/(locales|check|say|types|format|plurals|runtime)|server\.ts|check-/.test(f) })
const type = (m: any) => `{ ${[...(m.kind === 'plural' ? ['count: number'] : m.kind === 'select' ? [`kind: ${Object.keys(m.en).map(q).join(' | ')}`] : []), ...slots(m).map((s) => `${s.name}: ${s.number ? 'number' : 'string'}`)].join('; ')} }`
for (const l of ['en', 'es']) {
  for (const a of areas) {
    const own = all.filter((m) => m.area === a), body = own.map((m) => {
      const name = `${a}_${m.id}`, num = new Set([...slots(m).filter((s) => s.number).map((s) => s.name), ...(m.kind === 'plural' ? ['count'] : [])])
      const f = (s: string) => fill(s, (x) => (num.has(x) ? `n(v.${x})` : `v.${x}`))
      if (m.kind === 'plain') return `export const ${name} = ${q(m[l])}`
      const made = m.kind === 'plural' ? `plural(v.count, { ${Object.entries(m[l]).map(([k, s]) => `${k}: ${f(s as string)}`).join(', ')} })` : m.kind === 'select' ? `(${q(m[l])} as const)[v.kind]` : f(m[l])
      return `export const ${name} = (v: ${l === 'en' ? type(m) : `Parameters<typeof en.${name}>[0]`}) => ${made}`
    }).join('\n')
    const used = ['n', 'plural'].filter((x) => new RegExp(`\\b${x}\\(`).test(body))
    await Bun.write(`${d}/src/locales/${l}/${a}.ts`, `${used.length ? `import { ${used.join(', ')} } from '../../format-${l}'\n` : ''}${l === 'es' ? `import type * as en from '../en/${a}'\n` : ''}${body}\n`)
  }
  await Bun.write(`${d}/src/locales/locale-${l}.ts`, areas.map((a) => `export * from './${l}/${a}'`).join('\n') + '\n')
  await Bun.write(`${d}/src/format-${l}.ts`, `const rules = new Intl.PluralRules('${l}')\nlet numbers: Intl.NumberFormat\nexport const n = (v: number) => (numbers ??= new Intl.NumberFormat('${l}')).format(v)\ntype Forms = { ${l === 'es' ? 'one: string; many?: string; other: string' : 'one: string; other: string'} }\nexport const plural = (count: number, forms: Forms) => (forms as Partial<Record<Intl.LDMLPluralRule, string>>)[rules.select(count)] ?? forms.other\n`)
}
await Bun.write(`${d}/src/check.ts`, `/** Every message of one language is in the other, with the same arguments. */\nimport * as en from './locales/locale-en'\nimport * as es from './locales/locale-es'\ntype Shape<M> = { [K in keyof M]: M[K] extends (...a: infer A) => string ? (...a: A) => string : string }\nexport const spanish: Shape<typeof en> = es\nexport const noExtra: Record<Exclude<keyof typeof es, keyof typeof en>, never> = {}\n`)
const args = (m: any) => { const x = [...(m.kind === 'plural' ? ['count: N()'] : m.kind === 'select' ? ["kind: 'piece'"] : []), ...slots(m).map((s) => `${s.name}: ${s.number ? 'N()' : `S(${q(s.name)})`}`)]; return x.length ? `({ ${x.join(', ')} })` : '' }
const benches = `export const useT = () => undefined\nexport const now = useT\nexport const benches: Record<string, (t: undefined, i: number) => string> = {
  title: () => m.common_chosen({ name: S('name') }), plain: () => m.common_close, twoVars: (_, i) => m.trash_restoreFailed({ family: \`\${i}\`, why: S('why') }),
  plural: (_, i) => m.trash_usesLetters({ count: i % 5 }), numbers: (_, i) => m.engine_coverageTarget({ charset: 'latin-core', have: i, want: 1404 }), select: () => m.trash_erased({ kind: 'piece' }),\n}\n`
// at load: `m` is the namespace of the module imported on demand. At build: '#messages' is the file of one language
await Bun.write(`${d}/src/calls.ts`, `${head("import { N, S } from '../../shared/values'\nimport { m } from './messages'")}${all.map((m) => `  c(() => m.${m.area}_${m.id}${args(m)}),`).join('\n')}\n]\n`)
await Bun.write(`${d}/src/i18n.ts`, `import { S } from '../../shared/values'\nimport { m } from './messages'\nexport { calls } from './calls'\nexport { start } from './messages'\n${benches}`)
await Bun.write(`${d}/src/messages.ts`, `import type * as en from './locales/locale-en'\nimport type { Locale } from '../../shared/locale'\nconst load: Record<Locale, () => Promise<typeof en>> = { en: () => import('./locales/locale-en'), es: () => import('./locales/locale-es') as unknown as Promise<typeof en> }\nexport let m: typeof en\nexport const start = async (l: Locale) => void (m = await load[l]())\n`)
await Bun.write(`${d}/src/messages.build.ts`, `import * as m from '#messages'\nexport { m }\nexport const start = async (_: string) => {}\n`)
await Bun.write(`${d}/vite.config.ts`, `import { config } from '../shared/vite'
const l = process.env.LANGUAGE, base = config(import.meta.dirname), at = import.meta.dirname + '/src/'
export default l ? { ...base, resolve: { alias: [{ find: '#i18n', replacement: at + 'i18n.ts' }, { find: './messages', replacement: at + 'messages.build.ts' }, { find: '#messages', replacement: at + 'locales/locale-' + l + '.ts' }] }, build: { ...base.build, rolldownOptions: { optimization: { inlineConst: process.env.INLINE === '0' ? false : { mode: 'all', pass: 3 } } } } } : base
`)
await Bun.write(`${d}/tsconfig.json`, `{ "extends": "../tsconfig.base.json", "compilerOptions": { "paths": { "#i18n": ["./src/i18n.ts"], "#messages": ["./src/locales/locale-en.ts"] } }, "include": ["src", "../shared/main.tsx", "../shared/locale.ts", "../shared/values.ts"] }\n`)
