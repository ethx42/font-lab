/** Every variant, both languages: bun bytes.ts <root> → JSON on stdout */
import { build, compiledDir, weigh } from './build'
const root = `${process.cwd()}/${process.argv[2]}`, out: Record<string, any> = {}
await compiledDir(root)
const add = (name: string, l: string, chunks: Record<string, Uint8Array>, take: (f: string) => boolean, ms: number) => {
  const got = Object.entries(chunks).filter(([f]) => take(f)), sum = (xs: Uint8Array[]) => xs.map(weigh).reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }), { raw: 0, gzip: 0, brotli: 0 })
  const text = got.map(([, b]) => Buffer.from(b).toString()).join('')
  out[`${name} | ${l}`] = { entry: sum(got.filter(([f]) => f === 'index').map(([, b]) => b)), first: sum(got.map(([, b]) => b)), files: got.map(([f]) => f), holds: [text.includes('ZZ-sentinel') && 'en', text.includes('ZZ-centinela') && 'es'].filter(Boolean).join('+'), buildMs: ms }
}
const lang = (l: string) => (f: string) => !/^locale-/.test(f) || f === `locale-${l}`
for (const [l, d] of [['es', 'hardcoded'], ['en', 'hardcoded-en']]) { const b = await build(root, d, 'dist'); add('control', l, b.chunks, () => true, b.ms) }
{ const b = await build(root, 'typed-catalog', 'dist'); for (const l of ['es', 'en']) add('study: typed catalog', l, b.chunks, lang(l), b.ms) }
const steps = { 'ablate: as the study': {}, 'ablate: no `many`': { many: false }, 'ablate: + index keys': { many: false, index: true }, 'ablate: + positional variables': { many: false, index: true, positional: true } }
for (const [n, s] of Object.entries(steps)) { const b = await build(root, 'typed-compiled', 'dist-ablate', { MODE: JSON.stringify({ ablate: s }) }); for (const l of ['es', 'en']) add(n, l, b.chunks, lang(l), b.ms) }
{ const b = await build(root, 'typed-compiled', 'dist-index', { MODE: '{"index":true}' }); for (const l of ['es', 'en']) add('b: index', l, b.chunks, lang(l), b.ms); out.concat = Object.fromEntries(['es', 'en'].map((l) => [l, weigh(Buffer.concat([b.chunks.index, b.chunks[`locale-${l}`]]))])) }
for (const l of ['es', 'en']) { const b = await build(root, 'typed-compiled', `dist-inline-${l}`, { MODE: JSON.stringify({ inline: l }) }); add('d: inline per language', l, b.chunks, () => true, b.ms) }
await Bun.write(`${root}/results/review-bytes.json`, JSON.stringify(out, null, 1))
for (const l of ['es', 'en']) { const c = out[`control | ${l}`].first; for (const [k, v] of Object.entries(out)) if (k.endsWith(`| ${l}`)) console.log(k.padEnd(44), 'entry', v.entry.gzip, 'first', v.first.raw, v.first.gzip, v.first.brotli, ' Δ', v.first.raw - c.raw, v.first.gzip - c.gzip, v.first.brotli - c.brotli, v.holds, v.buildMs) }
console.log(out.concat)
