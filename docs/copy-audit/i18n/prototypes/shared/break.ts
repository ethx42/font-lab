/**
 * Breaks each prototype on purpose, one thing at a time, and records which check notices: bun shared/break.ts
 * Works on copies in .break/, next to the prototypes so that node_modules resolves.
 */
import { cp, rm, symlink } from 'node:fs/promises'
const root = `${import.meta.dir}/..`
const sh = async (cwd: string, ...cmd: string[]) => {
  const p = Bun.spawn(cmd, { cwd, stdout: 'pipe', stderr: 'pipe', env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } })
  const [out, err] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()])
  return { code: await p.exited, text: `${out}${err}`.trim() }
}
type Edit = [file: string, from: string, to: string]
type Case = { what: string; key: string; edits: Record<string, Edit | null> }
const cat = (edit: Edit) => ({ 'typed-catalog': edit })
const line = (dir: string, lang: string, area: string) => (dir === 'paraglide' ? `messages/${lang}/${area}.json` : `src/locales/${lang}/${area}.ts`)
const PROTOS = ['typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide'] as const
const call = (dir: string, key: string, vars = '') => (dir === 'paraglide' ? `m.${key.replace('.', '_')}(${vars})` : `t('${key}'${vars && `, ${vars}`})`)
const probe = (dir: string, body: string) => `${dir === 'paraglide' ? "import { m } from './paraglide/messages.js'" : dir === 'i18next' ? "import type { TFunction } from 'i18next'\ndeclare const t: TFunction" : "import { t } from './runtime'"}\nexport const probe = () => ${body}\n`

const cases: { what: string; code?: (dir: string) => string; catalog?: (dir: string, es: string) => string; area?: string; run: { key: string; vars?: Record<string, unknown> } }[] = [
  { what: 'key deleted in Spanish', area: 'trash', catalog: (d, es) => (d === 'paraglide' ? es.replace(/ {2}"trash_isBack": .*\n/, '') : es.replace(/ .*\bisBack.*\n/, '')), run: { key: 'trash.isBack', vars: { family: 'Lab Sans' } } },
  { what: 'key in Spanish that English does not have', area: 'trash', catalog: (d, es) => es.replace(/^( *"?)(trash[._])?isBack(.*)$/m, '$1$2isBack$3\n$1$2isBackk$3').replace(/^( *")(trash[._])isBack(".*)$/m, (l) => (es.includes('isBackk') ? l : `${l}\n${l.replace('isBack', 'isBackk')}`)), run: { key: 'trash.isBack', vars: { family: 'Lab Sans' } } },
  { what: 'variable renamed in the Spanish message', area: 'trash', catalog: (_, es) => es.replace(/^(.*isBack.*?)«([^»]*)family([^»]*)»/m, '$1«$2familia$3»'), run: { key: 'trash.isBack', vars: { family: 'Lab Sans' } } },
  { what: 'variable left out of the Spanish message', area: 'trash', catalog: (_, es) => es.replace(/^(.*isBack.*?)«[^»]*»/m, '$1La fuente'), run: { key: 'trash.isBack', vars: { family: 'Lab Sans' } } },
  { what: 'plural form `other` forgotten in Spanish', area: 'trash', catalog: (d, es) => (d === 'paraglide' ? es.replace(/("trash_usesLetters": \[[\s\S]*?),\n\s*"countPlural=other": "[^"]*"/, '$1') : d === 'i18next' ? es.replace(/ .*usesLetters_other.*\n/, '') : d === 'typed-catalog' ? es.replace(/(usesLetters".*?),"other":"[^"]*"/, '$1') : es.replace(/(usesLetters".*?), other: `(?:[^`])*`/, '$1')), run: { key: 'trash.usesLetters', vars: { count: 3 } } },
  { what: 'plural form `many` (exact millions) absent in Spanish', run: { key: 'trash.usesLetters', vars: { count: 1_000_000 } } },
  { what: 'select case forgotten in Spanish', area: 'trash', catalog: (d, es) => (d === 'paraglide' ? es.replace(/("trash_erased": \[[\s\S]*?)"kind=piece": "[^"]*",\n\s*/, '$1') : d === 'i18next' ? es.replace(/ .*erased_piece.*\n/, '') : es.replace(/(erased".*?)"piece":"[^"]*",/, '$1')), run: { key: 'trash.erased', vars: { kind: 'piece' } } },
  { what: 'call: wrong variable name', code: (d) => call(d, 'trash.isBack', "{ famly: 'x' }"), run: { key: 'trash.isBack', vars: { famly: 'x' } } },
  { what: 'call: extra variable', code: (d) => call(d, 'trash.isBack', "{ family: 'x', extra: 'y' }"), run: { key: 'trash.isBack', vars: { family: 'x', extra: 'y' } } },
  { what: 'call: no variables given', code: (d) => call(d, 'trash.isBack'), run: { key: 'trash.isBack' } },
  { what: 'call: number where text is expected', code: (d) => call(d, 'trash.isBack', '{ family: 5 }'), run: { key: 'trash.isBack', vars: { family: 5 } } },
  { what: 'call: text where a number is expected', code: (d) => call(d, 'engine.coverageTarget', "{ charset: 'x', have: 'many', want: 3 }"), run: { key: 'engine.coverageTarget', vars: { charset: 'x', have: 'many', want: 3 } } },
  { what: 'call: object where text is expected', code: (d) => call(d, 'trash.isBack', '{ family: { a: 1 } }'), run: { key: 'trash.isBack', vars: { family: { a: 1 } } } },
  { what: 'call: plural without count', code: (d) => call(d, 'trash.usesLetters', '{}'), run: { key: 'trash.usesLetters', vars: {} } },
  { what: 'call: key that does not exist', code: (d) => call(d, 'trash.nope'), run: { key: 'trash.nope' } },
]
const runner = (dir: string, key: string, vars: unknown) => {
  const v = JSON.stringify(vars)
  if (dir === 'paraglide') return `import * as all from './src/paraglide/messages.js'\nconst m = (all as any).${key.replace('.', '_')}\nconsole.log(m(${v ?? ''}${v ? ', ' : 'undefined, '}{ locale: 'es' }))`
  if (dir === 'i18next') return `import { createInstance } from 'i18next'\nimport { messages } from './src/locales/locale-es'\nconst i = createInstance(); await i.init({ lng: 'es', fallbackLng: false, resources: { es: { translation: messages } }, interpolation: { escapeValue: false } })\nconsole.log((i.t as any)('${key}', ${(v ?? '{}').replace('"kind"', '"context"')}))`
  if (dir === 'typed-catalog') return `import { formatter } from './src/format'\nimport { messages } from './src/locales/locale-es'\nconsole.log((formatter('es', messages as any) as any)('${key}', ${v}))`
  return `import { from } from './src/runtime'\nimport { messages } from './src/locales/locale-es'\nconsole.log((from(messages) as any)('${key}', ${v}))`
}
const short = (s: string) => s.replaceAll(/\/[^\s:]*\/(\.break|proto)\//g, '').split('\n').slice(0, 6).join('\n').slice(0, 900)
const out: Record<string, unknown>[] = []
for (const dir of PROTOS.filter((d) => !process.argv[2] || d === process.argv[2])) for (const c of cases) {
  const at = `${root}/.break`
  await rm(at, { recursive: true, force: true })
  await cp(`${root}/${dir}`, `${at}/${dir}`, { recursive: true, filter: (f) => !/\/dist|\/selector/.test(f) })
  await cp(`${root}/shared`, `${at}/shared`, { recursive: true })
  await cp(`${root}/tsconfig.base.json`, `${at}/tsconfig.base.json`)
  await symlink(`${root}/node_modules`, `${at}/node_modules`)
  const here = `${at}/${dir}`
  let changed = true
  if (c.catalog) {
    const f = `${here}/${line(dir, 'es', c.area!)}`, was = await Bun.file(f).text(), now = c.catalog(dir, was)
    changed = was !== now
    await Bun.write(f, now)
  }
  if (c.code) await Bun.write(`${here}/src/probe.ts`, probe(dir, c.code(dir)))
  let compile = null
  if (dir === 'paraglide') compile = await sh(here, 'bunx', 'paraglide-js', 'compile', '--project', './project.inlang', '--outdir', './src/paraglide', '--emit-ts-declarations')
  const tsc = await sh(here, 'bunx', 'tsc', '-p', '.')
  let own = null
  if (dir === 'paraglide') own = await sh(here, 'bunx', 'inlang', 'check', '--project', './project.inlang', '--source', './src')
  if (dir === 'i18next') {
    await sh(here, 'bun', 'json.ts')
    const a = await sh(here, 'bunx', 'i18next-cli', 'status'), b = await sh(here, 'bunx', 'i18next-cli', 'lint')
    own = { code: a.code || b.code, text: `status (${a.code}): ${a.text.split('\n').filter((l) => /[1-9]\d* (absent|empty)|missing|Error/i.test(l)).join(' / ')}\nlint (${b.code}): ${b.text.split('\n').filter((l) => !/⠋|⠙|⠹|^\s*$/.test(l)).slice(0, 6).join(' / ')}` }
  }
  await Bun.write(`${here}/run.ts`, runner(dir, c.run.key, c.run.vars))
  const user = await sh(here, 'bun', 'run.ts')
  out.push({ prototype: dir, case: c.what, applied: changed, tsc: tsc.code ? short(tsc.text) : 'passes', ...(compile && { compile: compile.code ? short(compile.text) : 'passes' }), ...(own && { ownCheck: `${own.code ? 'fails' : 'passes'}: ${short(own.text)}` }), user: user.code ? `throws ${user.text.match(/^\w*Error:.*$/m)?.[0]}` : short(user.text) })
  console.log(`${dir} | ${c.what}${changed ? '' : ' (NOT APPLIED)'} | tsc ${tsc.code ? short(tsc.text).slice(0, 110) : 'passes'} | own ${own ? short(own.text).slice(0, 420).replaceAll('\n', ' ') : '-'} | user: ${out.at(-1)!.user}`)
}
await rm(`${root}/.break`, { recursive: true, force: true })
await Bun.write(`${root}/results/type-safety.json`, JSON.stringify(out, null, 2))
