/**
 * Release files of a completed study font, two masters (the second one wider), through OTS and Font Bakery. Nothing touches projects/.
 * bun scripts/limites/archivo.ts <out folder> <letters.json…>
 */
import { applyCompletion, buildMaster, completeFrom, contoursToSvgPath, DEFAULT_PARAMS, type Drawing, mapPoints, newProject, pathContours, type Project, projectToIR, pt, tidyOutline } from '@lab/engine'
import { basename, join, resolve } from 'node:path'
import { foldCase, releasable } from '../../apps/server/src/release'
import { createWorker } from '../../apps/server/src/worker'
import { KEYS, type Layer } from './medir'

export const twoMasters = (layer: Layer, name: string): Project => {
  const base = newProject('limites'), ms = base.masters.slice(0, 2)
  const wide = (d: string, i: number) => (i ? contoursToSvgPath(mapPoints(pathContours(d), (_c, _i, p) => pt(p.x * 1.06, p.y))) : d)
  const drawing = (n: string): Drawing => tidyOutline({ kind: 'outline', masters: Object.fromEntries(ms.map((m, i) => [m.id, { d: wide(layer[n].d, i), adv: layer[n].adv * (1 + i * 0.06), spacing: 1 }])) })
  return { ...base, meta: { ...base.meta, family: `Limites ${name}` }, masters: ms.map((m) => ({ ...m, params: { ...DEFAULT_PARAMS } })), blank: { kept: [] }, glyphEdits: Object.fromEntries([...KEYS].map((n) => [n, { drawing: drawing(n) }])) }
}

if (import.meta.main) {
  const [out, ...paths] = process.argv.slice(2)
  await Promise.all(paths.map(async (path) => {
    const id = basename(path).split('.')[0], worker = createWorker(id)
    try {
      const p = twoMasters((await Bun.file(path).json())[0], id), done = completeFrom(p), full = applyCompletion(p, done)
      buildMaster(full, full.masters[0])
      const ir = foldCase(full, projectToIR(releasable(full)))
      const { files } = await worker.request<{ files: { path: string; kind: string }[] }>('build_release', { ir, outDir: resolve(join(out, id)), subsets: false }, 300_000)
      const of = (k: RegExp) => files.filter((f) => k.test(f.path)).map((f) => f.path)
      const qa = await worker.request<unknown>('qa', { paths: of(/\.ttf$/), otsPaths: of(/\.(ttf|woff2)$/), profiles: ['universal'] }, 600_000)
      await Bun.write(join(out, `${id}.qa.json`), JSON.stringify(qa, null, 1))
      const text = JSON.stringify(qa)
      console.log(id, `vestidas ${done.letters.filter((l) => l.why.includes('vestido')).length}`, `archivos ${files.length}`, text.slice(0, 420))
    } catch (e) { console.log(id, 'ERROR', String(e).slice(0, 400)) } finally { worker.stop?.() }
  }))
  process.exit(0)
}
