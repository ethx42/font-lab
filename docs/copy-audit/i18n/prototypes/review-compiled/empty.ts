import { build, weigh } from './build'
import { cp, rm } from 'node:fs/promises'
for (const r of ['study', 'real']) { const root = `${process.cwd()}/${r}`
  const d = `${root}/control-empty`; await rm(d, { recursive: true, force: true }); await cp(`${root}/control-one-es`, d, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  const s = await Bun.file(`${root}/typed-catalog/src/calls.ts`).text()
  // calls keep their arguments, and nothing says which message
  await Bun.write(`${d}/src/calls.ts`, s.replace("import { t } from './runtime'", 'const e = (..._: unknown[]) => ""').replace(/\bt\("[^"]+"(?:, )?(?:\{ (.*?) \})?\)/g, (_, a) => (a ? `e(${a.replace(/(^|, )\w+: /g, '$1')})` : '""')))
  const none = weigh((await build(root, 'control-empty', 'dist')).chunks.index), one = weigh(await Bun.file(`${root}/control-one-es/dist/assets/${[...new Bun.Glob('index-*.js').scanSync(`${root}/control-one-es/dist/assets`)][0]}`).bytes())
  const at = `${root}/typed-compiled/dist-index/assets`, get = async (g: string) => weigh(await Bun.file(`${at}/${[...new Bun.Glob(g).scanSync(at)][0]}`).bytes())
  console.log(r, { none, textsInEntry: one.gzip - none.gzip, textsInEntryBr: one.brotli - none.brotli, entryIndex: (await get('index-*.js')), chunk: await get('locale-es-*.js') })
}
