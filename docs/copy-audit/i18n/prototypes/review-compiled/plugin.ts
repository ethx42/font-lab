import type { Plugin } from 'vite'
/**
 * The study's typed catalog, compiled. The source stays as it is (`t('area.id', { name })`, one TypeScript file per area and
 * language, checked by tsc); only what the browser downloads changes. Nothing here runs in dev, in the server, in the MCP server or in the tests.
 *   index   t('trash.isBack', { family: x })  →  $m[13](x), and each language is a chunk with one array
 *   inline  the same call                     →  `«${x}» está de vuelta.`, one build per language
 *   ablate  steps between the study's layout and `index`, to weigh each part (see ablation.ts)
 */
type Message = string | Record<string, any>
type Catalog = Record<string, Message>
export type Step = { many?: boolean; index?: boolean; positional?: boolean }
type Mode = { index: true | 'area' } | { inline: string } | { ablate: Step }
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const q = (s: string) => JSON.stringify(s)
const tick = (s: string) => s.replace(/[`\\]/g, '\\$&').replaceAll('${', '\\${')
const texts = (m: Message): string[] => (typeof m === 'string' ? [m] : 'by' in m ? Object.values(m.of) : Object.values(m)) as string[]
/** Variables in one order for every language: that of the source. */
const variables = (m: Message) => {
  const found = new Map<string, boolean>()
  if (typeof m !== 'string') found.set('by' in m ? m.by : 'count', !('by' in m))
  for (const s of texts(m)) for (const [, n, num] of s.matchAll(/\{(\w+)(:number)?\}/g)) found.set(n, found.get(n) || !!num)
  return [...found].map(([name, number]) => ({ name, number }))
}
const fill = (s: string, value: (name: string) => string) => (/\{\w+(:number)?\}/.test(s) ? '`' + s.split(/\{(\w+)(?::number)?\}/).map((p, i) => (i % 2 ? '${' + value(p) + '}' : tick(p))).join('') + '`' : q(s))
/** Two forms, and `many` only where the language has one and the catalog writes it. */
const forms = (m: Record<string, string>, value: (n: string) => string) => ['other', 'one', 'many', 'few', 'two', 'zero'].map((f) => (m[f] ? fill(m[f], value) : '0')).join(',').replace(/(,0)+$/, '')
const helpers = (l: string) => `const R=new Intl.PluralRules(${q(l)});let F;const $n=${process.env.NUMBERS === 'raw' ? 'v=>v' : `v=>typeof v=='number'?(F??=new Intl.NumberFormat(${q(l)})).format(v):v`},$p=(n,...f)=>f[['other','one','many','few','two','zero'].indexOf(R.select(n))]||f[0];`

const compiled = (l: string, source: Catalog, messages: Catalog, byArea: boolean) => `${helpers(l)}export const messages=[${(byArea ? Object.values(Object.groupBy(Object.keys(source), (k) => k.split('.')[0])) as string[][] : [Object.keys(source)]).map((ks) => `${byArea ? '[' : ''}${ks.map((k) => {
  const v = variables(source[k]), m = messages[k], at = (n: string) => LETTERS[v.findIndex((x) => x.name === n)], value = (n: string) => (v.find((x) => x.name === n)!.number ? `$n(${at(n)})` : at(n))
  if (!v.length) return q(m as string)
  const body = typeof m === 'string' ? fill(m, value) : 'by' in m ? `({${Object.entries(m.of as Record<string, string>).map(([c, s]) => `${q(c)}:${fill(s, value)}`)}})[${at(m.by)}]` : `$p(${at('count')},${forms(m, value)})`
  return `(${v.map((x) => at(x.name))})=>${body}`
}).join(',\n')}${byArea ? ']' : ''}`).join(',')}]`

export const messages = ({ mode, en, all }: { mode: Mode; en: Catalog; all: Record<string, Catalog> }): Plugin => {
  const keys = new Map(Object.keys(en).map((k, i) => [k, i])), step = 'ablate' in mode ? mode.ablate : null
  // where a message is: one number, or area and place in the area
  const groups = Object.values(Object.groupBy(Object.keys(en), (k) => k.split('.')[0])) as string[][]
  const place = new Map<string, string>('index' in mode && mode.index === 'area' ? groups.flatMap((ks, a) => ks.map((k, i) => [k, `[${a}][${i}]`] as const)) : [...keys].map(([k, i]) => [k, `[${i}]`] as const))
  return {
    name: 'messages', apply: 'build',
    load(id) {
      const l = id.match(/\/locales\/locale-(\w+)\.ts$/)?.[1]
      if (l && 'index' in mode) return compiled(l, en, all[l], mode.index === 'area')
      if (l && step) {
        const entry = (k: string) => {
          let m = structuredClone(all[l][k]) as any
          if (step.many === false && m.many) delete m.many
          if (step.positional) {
            const v = variables(en[k]).map((x) => x.name), re = (s: string) => s.replace(/\{(\w+)(:number)?\}/g, (_, n) => `{${v.indexOf(n)}}`)
            m = typeof m === 'string' ? re(m) : 'by' in m ? { of: Object.fromEntries(Object.entries(m.of).map(([c, s]) => [c, re(s as string)])) } : Object.fromEntries(Object.entries(m).map(([c, s]) => [c, re(s as string)]))
          }
          return JSON.stringify(m)
        }
        return step.index ? `export const messages=[${Object.keys(en).map(entry).join(',')}]` : `export const messages={${Object.keys(en).map((k) => `${q(k)}:${entry(k)}`).join(',')}}`
      }
      if (/\/src\/runtime\.ts$/.test(id)) {
        if ('index' in mode) return `const load={${Object.keys(all).map((l) => `${l}:()=>import('./locales/locale-${l}')`)}};export let $m;export const t=()=>{throw Error('t was not compiled')};export const start=async l=>{$m=(await(!$m&&globalThis.__early||load[l]())).messages}`
        if ('inline' in mode) return `${helpers(mode.inline)}export{$n,$p};export const t=0,start=async()=>{}`
      }
      if (step?.positional && /\/src\/format\.ts$/.test(id)) return `export const formatter=(l,m)=>{const r=new Intl.PluralRules(l),n=new Intl.NumberFormat(l),c=new Map,parts=s=>c.get(s)??(c.set(s,s.split(/\\{(\\w+)\\}/)),c.get(s)),fill=(s,v)=>{const p=parts(s);let o=p[0];for(let i=1;i<p.length;i+=2){const x=v[p[i]];o+=(typeof x==='number'?n.format(x):x)+p[i+1]}return o};return(k,v)=>{const x=m[k];if(typeof x==='string')return v?fill(x,v):x;if('of'in x)return fill(x.of[v[0]],v);return fill(x[r.select(v[0])]??x.other,v)}}`
    },
    transform(code, id) {
      if (!/\bt\(/.test(code) || /node_modules|\/src\/(runtime|format)\.ts/.test(id)) return
      let used = false
      const src = (n: any) => code.slice(n.start, n.end)
      /** The source of a node with every call of `t` inside it compiled. */
      const render = (n: any): string => {
        if (n?.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 't') return call(n)
        let out = '', at = n.start
        const kids: any[] = Object.entries(n).flatMap(([k, v]) => (k === 'type' || !v || typeof v !== 'object' ? [] : Array.isArray(v) ? v : [v])).filter((x: any) => typeof x?.start === 'number').sort((a, b) => a.start - b.start)
        for (const c of kids) { if (c.start < at) continue; out += code.slice(at, c.start) + render(c); at = c.end }
        return out + code.slice(at, n.end)
      }
      const call = (n: any): string => {
        const [k, given] = n.arguments, i = keys.get(k?.value)
        // a key the compiler cannot read stops the build: it would be an unknown index in the user's browser
        if (k?.type !== 'Literal' || i === undefined) return this.error(`t(${k ? src(k) : ''}): the key must be a literal of the catalog (${id})`)
        used = true
        const v = variables(en[k.value]), literal = given?.type === 'ObjectExpression' && given.properties.every((p: any) => p.type === 'Property' && !p.computed)
        const value = (name: string, from = '') => (from ? `${from}.${name}` : (() => { const p = given.properties.find((p: any) => (p.key.name ?? String(p.key.value)) === name); return p ? render(p.value) : this.error(`t(${src(k)}): ${name} is missing (${id})`) })())
        const wrap = (f: (from: string) => string) => (!given || literal ? f('') : `(d=>${f('d')})(${render(given)})`)
        if (step) return `t(${step.index ? i : src(k)}${!given ? '' : step.positional ? `,${wrap((d) => `[${v.map((x) => value(x.name, d))}]`)}` : `,${render(given)}`})`
        if ('index' in mode) return v.length ? wrap((d) => `$m${place.get(k.value)}(${v.map((x) => value(x.name, d))})`) : `$m${place.get(k.value)}`
        const m = all[(mode as { inline: string }).inline][k.value]
        if (typeof m === 'string' && texts(m).every((s) => { const u = [...s.matchAll(/\{(\w+)/g)].map((x) => x[1]); return new Set(u).size === u.length })) return wrap((d) => fill(m, (name) => (v.find((x) => x.name === name)!.number ? `$n(${value(name, d)})` : value(name, d))))
        const at = (name: string) => `$${LETTERS[v.findIndex((x) => x.name === name)]}`, inner = (name: string) => (v.find((x) => x.name === name)!.number ? `$n(${at(name)})` : at(name))
        return wrap((d) => `((${v.map((x) => at(x.name))})=>${typeof m === 'string' ? fill(m, inner) : 'by' in m ? `({${Object.entries(m.of as Record<string, string>).map(([c, s]) => `${q(c)}:${fill(s, inner)}`)}})[${at(m.by)}]` : `$p(${at('count')},${forms(m, inner)})`})(${v.map((x) => value(x.name, d))})`)
      }
      const ast = this.parse(code, { lang: /tsx?$/.test(id) ? (id.endsWith('x') ? 'tsx' : 'ts') : 'js' } as any), body = render(ast)
      if (!used) return
      const names = 'index' in mode ? '$m' : 'inline' in mode ? '$n,$p' : ''
      return { code: `${names ? `import{${names}}from${q(process.env.RUNTIME!)};` : ''}${body}`, map: null }
    },
  }
}
