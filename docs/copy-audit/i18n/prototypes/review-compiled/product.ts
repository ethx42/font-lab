/**
 * The real dashboard, with the inventory's texts taken out of the code: bun product.ts <product copy> <inventory.json> <real catalog.json>
 * BYTES ONLY. The build is not run: a text in a module constant would be read before its chunk is there, which the real work must solve.
 * A text is any string literal, template or JSX text of a file that the inventory lists there (same file, same text). A template's
 * expressions become its arguments. Modes: none (as it is), keys (the study's layout: id at the call and in the catalog), index (compiled).
 */
import { build, type Plugin } from '../product/apps/web/node_modules/vite/dist/node/index.js'
import react from '../product/apps/web/node_modules/@vitejs/plugin-react/dist/index.js'
import { brotliCompressSync, gzipSync } from 'node:zlib'
const root = `${process.cwd()}/product`, rows: any[] = await Bun.file(process.argv[2]).json()
const weigh = (b: Uint8Array) => ({ raw: b.length, gzip: gzipSync(b, { level: 9 }).length, brotli: brotliCompressSync(b).length })
const norm = (s: string) => s.replace(/\$?\{[^{}]*\}/g, '{}').replace(/\s+/g, ' ').trim(), q = (s: string) => JSON.stringify(s)
const tick = (s: string) => s.replace(/[`\\]/g, '\\$&').replaceAll('${', '\\${')
const run = async (mode: 'none' | 'keys' | 'index' | 'index-data' | 'inline', packages: string[]) => {
  const wanted = new Map<string, Set<string>>()
  for (const r of rows) if (packages.includes(r.package)) (wanted.get(r.file) ?? wanted.set(r.file, new Set()).get(r.file)!).add(norm(r.text)).add(norm(r.raw.replace(/^[`'"]|[`'"]$/g, '')))
  const catalog: { id: string; parts: string[]; names: string[] }[] = [], ids = new Set<string>()
  const ID = 'virtual:catalog', plugin: Plugin = {
    name: 'take-out', enforce: 'pre',
    resolveId: (id) => (id === ID || id === `${ID}-es` ? `\0${id}` : null),
    load: (id) => (id === `\0${ID}` ? `export let $m;export const $t=(k,v)=>{const m=$m[k];return v?m.replace(/\\{(\\w+)\\}/g,(_,n)=>v[n]):m};export const start=async()=>{$m=(await import('${ID}-es')).messages}` : id === `\0${ID}-es` ? 'export const messages="@@CATALOG@@"' : null),
    transform(code, id) {
      const file = id.split('?')[0].replace(`${root}/`, ''), want = wanted.get(file)
      if (mode === 'none' || !want || !/\.tsx?$/.test(file)) return
      const take = (parts: string[], values: string[]) => {
        const stem = parts.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]{3,}/g)?.slice(0, 3).map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('') ?? 'text'
        const area = file.split('/').at(-1)!.replace(/\.\w+$/, ''), base = `${area[0].toLowerCase()}${area.slice(1)}.${stem}`
        let key = base, n = 1; while (ids.has(key)) key = `${base}${++n}`
        ids.add(key)
        const names = values.map((v, i) => { const w = v.match(/([a-zA-Z]+)\W*$/)?.[1] ?? `v${i}`; return w })
        names.forEach((w, i) => { if (names.indexOf(w) !== i) names[i] = `${w}${i}` })
        const i = catalog.push({ id: key, parts, names }) - 1
        // one build per language: the text goes back where it was, so only what the plugin adds is weighed
        if (mode === 'inline') return values.length ? `\`${parts.map((p, k) => tick(p) + (k < values.length ? `\${${values[k]}}` : '')).join('')}\`` : q(parts[0])
        if (mode === 'index-data') return values.length ? `$t(${i},[${values.join(',')}])` : `$m[${i}]`
        return mode === 'index' ? (values.length ? `$m[${i}](${values.join(',')})` : `$m[${i}]`) : values.length ? `$t(${q(key)},{${names.map((w, k) => `${w}:${values[k]}`)}})` : `$t(${q(key)})`
      }
      const render = (n: any, up?: any): string => {
        const here = code.slice(n.start, n.end)
        if (n.type === 'JSXText' && want.has(norm(n.value)) && n.value.trim()) return `{${take([n.value.replace(/\s+/g, ' ').trim()], [])}}`
        if (n.type === 'Literal' && typeof n.value === 'string' && want.has(norm(n.value)) && !/Import|Export|TSLiteral|Property/.test(up?.type === 'Property' && up.key !== n ? '' : up?.type ?? '')) { const x = take([n.value], []); return up?.type === 'JSXAttribute' ? `{${x}}` : x }
        if (n.type === 'TemplateLiteral' && want.has(norm(n.quasis.map((x: any) => x.value.cooked).join('{}')))) return take(n.quasis.map((x: any) => x.value.cooked), n.expressions.map((x: any) => render(x, n)))
        if (/^TS(Type|Literal|Union|Interface)/.test(n.type)) return here
        let out = '', at = n.start
        const kids: any[] = Object.entries(n).flatMap(([k, v]) => (k === 'type' || k === 'range' || !v || typeof v !== 'object' ? [] : Array.isArray(v) ? v : [v])).filter((x: any) => typeof x?.start === 'number' && x.type).sort((a: any, b: any) => a.start - b.start)
        for (const c of kids) { if (c.start < at) continue; out += code.slice(at, c.start) + render(c, n); at = c.end }
        return out + code.slice(at, n.end)
      }
      const before = catalog.length, body = render(this.parse(code, { lang: file.endsWith('x') ? 'tsx' : 'ts' } as any))
      if (catalog.length === before && !/src\/main\.tsx$/.test(file)) return
      if (mode === 'inline') return { code: body, map: null }
      return { code: `import {$m,$t,start as $start} from '${ID}';\n${body}${/src\/main\.tsx$/.test(file) ? '\nvoid $start()' : ''}`, map: null }
    },
    renderChunk(code) {
      if (!code.includes('@@CATALOG@@')) return
      const text = mode === 'index'
        ? `[${catalog.map((m) => (m.names.length ? `(${m.names.map((_, i) => 'abcdefghijklmnop'[i])})=>\`${m.parts.map((p, i) => tick(p) + (i < m.names.length ? `\${${'abcdefghijklmnop'[i]}}` : '')).join('')}\`` : q(m.parts[0]))).join(',')}]`
        : mode === 'index-data' ? `[${catalog.map((m) => q(m.parts.map((p, i) => p + (i < m.names.length ? `{${i}}` : '')).join(''))).join(',')}]`
        : `{${catalog.map((m) => `${q(m.id)}:${q(m.parts.map((p, i) => p + (i < m.names.length ? `{${m.names[i]}}` : '')).join(''))}`).join(',')}}`
      return { code: code.replace(/["'`]@@CATALOG@@["'`]/, () => text), map: null }
    },
  }
  const plugins = () => [plugin], t = performance.now()
  // main.tsx has no text of its own, and it is where the catalog starts
  if (mode !== 'none' && mode !== 'inline') wanted.set('apps/web/src/main.tsx', wanted.get('apps/web/src/main.tsx') ?? new Set())
  const o: any = await build({ root: `${root}/apps/web`, configFile: false, logLevel: 'error', plugins: [...plugins(), react()], worker: { format: 'es' }, build: { write: false, reportCompressedSize: false } })
  const js = o.output.filter((c: any) => c.type === 'chunk'), entry = js.find((c: any) => c.isEntry), bytes = (c: any) => Buffer.from(c.code)
  const eager = [entry, ...js.filter((c: any) => entry.imports.includes(c.fileName))], chunk = js.find((c: any) => /catalog-es/.test(c.name))
  const sum = (xs: any[]) => xs.map((c) => weigh(bytes(c))).reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }), { raw: 0, gzip: 0, brotli: 0 })
  return { mode, packages, messages: catalog.length, entry: sum(eager), language: sum(chunk ? [chunk] : []), first: sum(chunk ? [...eager, chunk] : eager), ms: Math.round(performance.now() - t) }
}
const out = [await run('none', [])]
for (const p of [['web'], ['web', 'engine', 'lettering']]) for (const m of ['keys', 'index', 'index-data', 'inline'] as const) out.push(await run(m, p))
await Bun.write('product-bytes.json', JSON.stringify(out, null, 1))
const c = out[0].first
for (const r of out) console.log(r.mode, r.packages.join('+'), r.messages, 'entry', r.entry.gzip, 'lang', r.language.gzip, 'first', r.first.raw, r.first.gzip, r.first.brotli, 'Δ', r.first.gzip - c.gzip, `${(100 * (r.first.gzip - c.gzip) / c.gzip).toFixed(2)}%`, 'br', r.first.brotli - c.brotli, 'entryΔ', r.entry.gzip - c.gzip, r.ms)
