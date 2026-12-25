import { build, weigh } from './build'
const root = `${process.cwd()}/${process.argv[2]}`, out: Record<string, any> = await Bun.file(`${root}/results/review-bytes.json`).json()
const add = (name: string, l: string, chunks: Record<string, Uint8Array>, take: (f: string) => boolean, ms: number) => {
  const got = Object.entries(chunks).filter(([f]) => take(f)), sum = (xs: Uint8Array[]) => xs.map(weigh).reduce((a, b) => ({ raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli }), { raw: 0, gzip: 0, brotli: 0 }), text = got.map(([, b]) => Buffer.from(b).toString()).join('')
  out[`${name} | ${l}`] = { entry: sum(got.filter(([f]) => f === 'index').map(([, b]) => b)), first: sum(got.map(([, b]) => b)), files: got.map(([f]) => f), holds: [text.includes('ZZ-sentinel') && 'en', text.includes('ZZ-centinela') && 'es'].filter(Boolean).join('+'), buildMs: ms }
}
for (const l of ['es', 'en']) { const b = await build(root, `control-one-${l}`, 'dist'); add('control, one file', l, b.chunks, () => true, b.ms) }
{ const b = await build(root, 'exports', 'dist'); for (const l of ['es', 'en']) add('c: exports, chosen at load', l, b.chunks, (f) => (l === 'es' ? !/^(locale|format)-en/.test(f) : !/^(locale|format)-es/.test(f)), b.ms); console.log(Object.keys(b.chunks)) }
for (const l of ['es', 'en']) { const b = await build(root, 'exports', `dist-${l}`, { LANGUAGE: l }); add('c: exports, chosen at build, inlined', l, b.chunks, () => true, b.ms) }
for (const l of ['es', 'en']) { const b = await build(root, 'exports', `dist-noinline-${l}`, { LANGUAGE: l, INLINE: '0' }); add('c: exports, chosen at build, not inlined', l, b.chunks, () => true, b.ms) }
{ const b = await build(root, 'typed-compiled', 'dist-area', { MODE: '{"index":"area"}' }); for (const l of ['es', 'en']) add('b: index by area', l, b.chunks, (f) => !/^locale-/.test(f) || f === `locale-${l}`, b.ms) }
if (process.argv[3]) {
  const b = await build(root, 'typed-catalog-fn', 'dist'); for (const l of ['es', 'en']) add('study: functions', l, b.chunks, (f) => !/^locale-/.test(f) || f === `locale-${l}`, b.ms)
  Bun.spawnSync(['bunx', 'paraglide-js', 'compile', '--project', './project.inlang', '--outdir', './src/paraglide', '--emit-ts-declarations'], { cwd: `${root}/paraglide` })
  const x = await build(root, 'i18next', 'dist'); for (const l of ['es', 'en']) add('study: i18next', l, x.chunks, (f) => !/^locale-/.test(f) || f === `locale-${l}`, x.ms)
  const p = await build(root, 'paraglide', 'dist'); for (const l of ['es', 'en']) add('study: paraglide', l, p.chunks, () => true, p.ms)
}
await Bun.write(`${root}/results/review-bytes.json`, JSON.stringify(out, null, 1))
for (const l of ['es', 'en']) { const c = out[`control | ${l}`].first, o = out[`control, one file | ${l}`].first; for (const [k, v] of Object.entries(out)) if (k.endsWith(`| ${l}`)) console.log(k.padEnd(50), 'entry', v.entry.gzip, 'first', v.first.raw, v.first.gzip, v.first.brotli, ' Δcontrol', v.first.gzip - c.gzip, v.first.brotli - c.brotli, ' Δone-file', v.first.raw - o.raw, v.first.gzip - o.gzip, v.first.brotli - o.brotli, v.holds, v.buildMs) }
