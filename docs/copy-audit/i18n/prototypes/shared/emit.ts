/** Writes the catalogs, the 1,600 calls and index.html of every prototype from shared/catalog.json: bun shared/emit.ts */
import { rm } from 'node:fs/promises'
import type { Message } from './seeds'

const root = `${import.meta.dir}/..`
const messages: Message[] = await Bun.file(`${import.meta.dir}/catalog.json`).json()
const areas = [...new Set(messages.map((m) => m.area))]
// by area, so that a prototype that keeps its texts in one file per area shows the same 200 controls as the others
messages.sort((a, b) => areas.indexOf(a.area) - areas.indexOf(b.area))
const q = (s: string) => JSON.stringify(s)
const HEAD = '// written by shared/emit.ts from shared/catalog.json\n'
type Lang = 'en' | 'es'
const slots = (m: Message) => {
  const texts = typeof m.en === 'string' ? [m.en] : Object.values(m.en) as string[]
  return [...new Set(texts.flatMap((s) => [...s.matchAll(/\{(\w+)(:number)?\}/g)].map((x) => `${x[1]}${x[2] ?? ''}`)))].map((s) => ({ name: s.split(':')[0], number: s.endsWith(':number') })).filter((s) => !(m.kind === 'plural' && s.name === 'count'))
}
/** The arguments of a call as source. */
const args = (m: Message) => {
  const all = [...(m.kind === 'plural' ? ['count: N()'] : m.kind === 'select' ? ["kind: 'piece'"] : []), ...slots(m).map((s) => `${s.name}: ${s.number ? 'N()' : `S(${q(s.name)})`}`)]
  return all.length ? `{ ${all.join(', ')} }` : ''
}
const write = (path: string, text: string) => Bun.write(`${root}/${path}`, text)
const page = await Bun.file(`${import.meta.dir}/index.html`).text()
const calls = (dir: string, head: string, type: string, call: (m: Message) => string) =>
  write(`${dir}/src/calls.ts`, `${HEAD}${head}\ntype Call = ${type}\n// one type for all of them: an array of 1,600 functions with their own return types is a union TypeScript cannot hold\nconst c = (call: Call) => call\nexport const calls = [\n${messages.map((m) => `  c(${call(m)}),`).join('\n')}\n]\n`)

// ---- baseline: English written in the code, as the product does today with Spanish
await write('baseline/index.html', page)
{
  const tpl = (s: string, value: (n: string, num: boolean) => string) => '`' + s.replace(/[`\\]/g, '\\$&').replace(/\{(\w+)(:number)?\}/g, (_, n, num) => '${' + value(n, !!num) + '}') + '`'
  await calls('baseline', "import { N, S } from '../../shared/values'\nlet n = 0", '((_?: unknown) => string)', (m) => {
    const value = (n: string, num: boolean) => (num ? 'N()' : `S(${q(n)})`)
    if (m.kind === 'plural') { const p = m.en as { one: string; other: string }; return `() => ((n = N()) === 1 ? ${tpl(p.one, () => 'n')} : ${tpl(p.other, () => 'n')})` }
    if (m.kind === 'select') return `() => (${JSON.stringify(m.en)} as Record<string, string>)[S('piece')]`
    return `() => ${m.kind === 'vars' ? tpl(m.en as string, value) : q(m.en as string)}`
  })
}

// ---- hardcoded: what the product is today. The same calls in Spanish, written in the code of each area and in the engine, one language only
await write('hardcoded/index.html', page)
{
  const tpl = (s: string, value: (n: string, num: boolean) => string) => '`' + s.replace(/[`\\]/g, '\\$&').replace(/\{(\w+)(:number)?\}/g, (_, n, num) => '${' + value(n, !!num) + '}') + '`'
  const value = (n: string, num: boolean) => (num ? 'N()' : `S(${q(n)})`)
  const line = (m: Message) => {
    if (m.kind === 'plural') { const p = m.es as { one: string; other: string }; return `() => ((n = N()) === 1 ? ${tpl(p.one, () => 'n')} : ${tpl(p.other, () => 'n')})` }
    if (m.kind === 'select') return `() => (${JSON.stringify(m.es)} as Record<string, string>)[S('piece')]`
    return `() => ${m.kind === 'vars' ? tpl(m.es as string, value) : q(m.es as string)}`
  }
  for (const a of areas) {
    const body = messages.filter((m) => m.area === a).map((m) => `  c(${line(m)}),`).join('\n')
    const used = ['N', 'S'].filter((x) => body.includes(`${x}(`)).join(', ')
    await write(`hardcoded/src/${a === 'engine' ? 'engine/texts' : `areas/${a}`}.ts`, `${HEAD}${used ? `import { ${used} } from '../../../shared/values'\n` : ''}${body.includes('(n = ') ? 'let n = 0\n' : ''}const c = (call: () => string) => call\nexport const ${a} = [\n${body}\n]\n`)
  }
  await write('hardcoded/src/calls.ts', `${HEAD}${areas.map((a) => `import { ${a} } from './${a === 'engine' ? 'engine/texts' : `areas/${a}`}'`).join('\n')}\nexport const calls: ((_?: unknown) => string)[] = [${areas.map((a) => `...${a}`).join(', ')}]\n`)
}

// ---- typed-catalog, messages as data
const data = (m: Message, l: Lang) => (m.kind === 'plural' ? JSON.stringify(m[l]) : m.kind === 'select' ? `{ by: 'kind', of: ${JSON.stringify(m[l])} }` : q(m[l] as string))
// ---- typed-catalog-fn, messages as functions
const fn = (m: Message, l: Lang) => {
  const list = [...(m.kind === 'plural' ? [{ name: 'count', type: 'number' }] : m.kind === 'select' ? [{ name: 'kind', type: "'font' | 'piece' | 'project'" }] : []), ...slots(m).map((s) => ({ name: s.name, type: s.number ? 'number' : 'string' }))]
  const params = l === 'en' ? `(v: { ${list.map((s) => `${s.name}: ${s.type}`).join('; ')} })` : '(v)'
  const numbers = new Set(list.filter((s) => s.type === 'number').map((s) => s.name))
  const tpl = (s: string) => (/\{/.test(s) ? '`' + s.replace(/[`\\]/g, '\\$&').replace(/\{(\w+)(:number)?\}/g, (_, n) => (numbers.has(n) ? '${num(v.' + n + ')}' : '${v.' + n + '}')) + '`' : q(s))
  if (m.kind === 'plain') return q(m[l] as string)
  if (m.kind === 'plural') return `${params} => plural(v.count, { ${Object.entries(m[l]).map(([k, s]) => `${k}: ${tpl(s)}`).join(', ')} })`
  if (m.kind === 'select') return `${params} => pick(v.kind, ${JSON.stringify(m[l])})`
  return `${params} => ${tpl(m[l] as string)}`
}
for (const [dir, render, note] of [['typed-catalog', data, ''], ['typed-catalog-fn', fn, 'fn']] as const) {
  for (const l of ['en', 'es']) await rm(`${root}/${dir}/src/locales/${l}`, { recursive: true, force: true })
  await write(`${dir}/index.html`, page)
  for (const l of ['en', 'es'] as const) {
    for (const a of areas) {
      const body = messages.filter((m) => m.area === a).map((m) => `  ${q(`${a}.${m.id}`)}: ${render(m, l)},`).join('\n')
      const used = note ? (['num', 'plural', 'pick'] as const).filter((x) => body.includes(`${x}(`)) : []
      const head = `${HEAD}${note && used.length ? `import { ${used.map((x) => (x === 'pick' ? x : `${x}${l === 'en' ? 'En' : 'Es'} as ${x}`)).join(', ')} } from '../../format'\n` : ''}${l === 'es' ? `import type { Translation } from '../../types'\nimport type { ${a} as source } from '../en/${a}'\n` : ''}`
      await write(`${dir}/src/locales/${l}/${a}.ts`, `${head}\nexport const ${a} = {\n${body}\n} ${note ? '' : 'as const '}${l === 'es' ? 'satisfies Translation<typeof source>' : note ? '' : ''}\n`.replace(/ +\n$/, '\n'))
    }
    await write(`${dir}/src/locales/locale-${l}.ts`, `${areas.map((a) => `import { ${a} } from './${l}/${a}'`).join('\n')}\n\nexport const messages = { ${areas.map((a) => `...${a}`).join(', ')} }\n`)
  }
  await calls(dir, "import { N, S } from '../../shared/values'\nimport { t } from './runtime'", '((_?: unknown) => string)', (m) => `() => t(${[q(`${m.area}.${m.id}`), args(m)].filter(Boolean).join(', ')})`)
}

// ---- i18next
{
  await rm(`${root}/i18next/src/locales`, { recursive: true, force: true })
  await write('i18next/index.html', page)
  const text = (s: string) => q(s.replace(/\{(\w+)(:number)?\}/g, (_, n, num) => `{{${n}${num || n === 'count' ? ', number' : ''}}}`))
  const entry = (m: Message, l: Lang) => (typeof m[l] === 'string' ? [`  ${m.id}: ${text(m[l] as string)},`] : Object.entries(m[l]).map(([k, s]) => `  ${m.id}_${k}: ${text(s)},`))
  for (const l of ['en', 'es'] as const) {
    for (const a of areas) await write(`i18next/src/locales/${l}/${a}.ts`, `${HEAD}export const ${a} = {\n${messages.filter((m) => m.area === a).flatMap((m) => entry(m, l)).join('\n')}\n} as const\n`)
    await write(`i18next/src/locales/locale-${l}.ts`, `${areas.map((a) => `import { ${a} } from './${l}/${a}'`).join('\n')}\n\nexport const messages = { ${areas.join(', ')} } as const\n`)
  }
  const opts = (m: Message) => args(m).replace('kind:', 'context:')
  const head = "import type { TFunction } from 'i18next'\nimport { N, S } from '../../shared/values'"
  await calls('i18next', head, '((t: TFunction) => string)', (m) => `(t) => t(${[q(`${m.area}.${m.id}`), opts(m)].filter(Boolean).join(', ')})`)
}

// ---- paraglide
{
  await rm(`${root}/paraglide/messages`, { recursive: true, force: true })
  await write('paraglide/index.html', page)
  const text = (s: string) => s.replace(/\{(\w+):number\}/g, '{$1Text}')
  const entry = (m: Message, l: Lang) => {
    const list = slots(m), nums = list.filter((s) => s.number)
    const declarations = [...list.map((s) => `input ${s.name}`), ...nums.map((s) => `local ${s.name}Text = ${s.name}: number`)]
    if (m.kind === 'plural') return [{ declarations: ['input count', 'local countPlural = count: plural', 'local countText = count: number', ...declarations], selectors: ['countPlural'], match: Object.fromEntries(Object.entries(m[l]).map(([k, s]) => [`countPlural=${k}`, s.replaceAll('{count}', '{countText}')])) }]
    if (m.kind === 'select') return [{ declarations: ['input kind'], selectors: ['kind'], match: Object.fromEntries(Object.entries(m[l]).map(([k, s], i, all) => [`kind=${i === all.length - 1 ? '*' : k}`, s])) }]
    return nums.length ? [{ declarations, match: { [`${nums[0].name}=*`]: text(m[l] as string) } }] : m[l]
  }
  for (const l of ['en', 'es'] as const) for (const a of areas)
    await write(`paraglide/messages/${l}/${a}.json`, `${JSON.stringify({ $schema: 'https://inlang.com/schema/inlang-message-format', ...Object.fromEntries(messages.filter((m) => m.area === a).map((m) => [`${a}_${m.id}`, entry(m, l)])) }, null, 2)}\n`)
  await write('paraglide/project.inlang/settings.json', `${JSON.stringify({ $schema: 'https://inlang.com/schema/project-settings', baseLocale: 'en', locales: ['en', 'es'], modules: ['../node_modules/@inlang/plugin-message-format/dist/index.js', '../node_modules/@inlang/plugin-m-function-matcher/dist/index.js'], 'plugin.inlang.messageFormat': { pathPattern: areas.map((a) => `./messages/{locale}/${a}.json`) } }, null, 2)}\n`)
  await calls('paraglide', "import { N, S } from '../../shared/values'\nimport { m } from './paraglide/messages.js'", '((_?: unknown) => string)', (m) => `() => m.${m.area}_${m.id}(${args(m)})`)
}

