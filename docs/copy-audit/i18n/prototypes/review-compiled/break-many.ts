/** Plural forms per language wired into the study's whole catalog, not beside it: bun break-many.ts */
const root = `${process.cwd()}/study`, at = `${root}/typed-compiled/src`, read = (f: string) => Bun.file(`${at}/${f}`).text()
const F = ['types.ts', 'format.ts', 'locales/es/trash.ts', 'locales/es/engine.ts', 'locales/es/criadero.ts'], was = Object.fromEntries(await Promise.all(F.map(async (f) => [f, await read(f)])))
const tsc = () => { const p = Bun.spawnSync(['bunx', 'tsc', '-p', 'typed-compiled'], { cwd: root, stdout: 'pipe' }); return p.exitCode ? String(p.stdout).split('\n').filter((l) => /error/.test(l)).map((l) => l.replace(/^.*?src\//, 'src/').slice(0, 150)) : 'passes' }
const sub = (f: string, a: string | RegExp, b: string) => { const s = was[f].replace(a, b); if (s === was[f]) throw Error(`${f} unchanged`); return Bun.write(`${at}/${f}`, (was[f] = s)) }
const original = { ...was }, out: Record<string, unknown> = {}
// the source language allows `many` (Intl never asks English for it), the translation is asked for it
await sub('types.ts', ": Plural }\ntype Same", ": Plural & { readonly many: string } }\ntype Same")
out['forms per language, catalog as written'] = tsc()
for (const [f, k] of [['locales/es/trash.ts', 'trash.usesLetters'], ['locales/es/engine.ts', 'engine.coverageToDraw']]) await sub(f, new RegExp(`("${k.replace('.', '\\.')}": \\{)(.*?"other":)("[^"]*")`), '$1"many":$3,$2$3')
out['after adding the two missing `many`'] = tsc()
const f = 'locales/es/criadero.ts'; await sub(f, /,?"many":"[^"]*"/, '')
out['one `many` deleted'] = tsc()
for (const [k, v] of Object.entries(original)) await Bun.write(`${at}/${k}`, v)
// the same for messages written as exports: `other` and `many` removed
const x = `${root}/exports/src/locales/es/criadero.ts`, own = await Bun.file(x).text(), first = own.split('\n').find((l) => l.includes('plural('))!, tscx = () => { const p = Bun.spawnSync(['bunx', 'tsc', '-p', 'exports'], { cwd: root, stdout: 'pipe' }); return p.exitCode ? String(p.stdout).split('\n').filter((l) => /error/.test(l)).map((l) => l.replace(/^.*?src\//, 'src/').slice(0, 150)) : 'passes' }
const forms = (l: string, drop: string) => { const [a, b] = l.split('plural(v.count, { '); return `${a}plural(v.count, { ${b.replace(/ \}\)$/, '').split(/, (?=(?:one|many|other): )/).filter((p) => !p.startsWith(`${drop}:`)).join(', ')} })` }
for (const drop of ['other', 'many']) { await Bun.write(x, own.replace(first, () => forms(first, drop))); out[`exports: \`${drop}\` deleted`] = tscx() }
await Bun.write(x, own)
const fmt = `${root}/exports/src/format-es.ts`, fo = await Bun.file(fmt).text(); await Bun.write(fmt, fo.replace('many?:', 'many:')); await Bun.write(x, own.replace(first, () => forms(first, 'many'))); out['exports: `many` deleted, required by format-es.ts'] = tscx(); await Bun.write(fmt, fo); await Bun.write(x, own)
await Bun.write(`${root}/results/review-many.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1))
