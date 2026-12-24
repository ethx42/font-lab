/** Whether mass alone explains a very heavy face: each hidden letter at any weight and width, past every limit of the knobs. bun scripts/limites/tope.ts <study folder> <font id> */
import { glyphDefs, masterParams, type Params } from '@lab/engine'
import { libraryLetter } from '../../packages/engine/src/complete/fit'
import { HIDDEN, apart, canvas, complete, original, type Layer } from './medir'

const [root, id] = process.argv.slice(2), read = async (k: string) => ((await Bun.file(`${root}/datos/${id}.${k}.json`).json()) as Layer[])[0]
const shown = await read('control'), truth = original({ ...(await read('oculto')), ...shown }), { done } = complete(shown), defs = new Map(glyphDefs('latin-core', 'sans').map((d) => [d.name, d]))
const base = { ...masterParams(canvas(shown).masters[0]), ...done.fit.masters[0].params, xHeight: done.fit.masters[0].read.xHeight!, slant: 0 } as Params
const best = Object.fromEntries(HIDDEN.map((n) => [n, [190, 260, 340, 420, 500].flatMap((weight) => [1, 1.35, 1.7, 2.1].flatMap((width) => [0, 0.35].map((contrast) => {
  try { const g = libraryLetter(defs.get(n)!, { ...base, weight, width, contrast }); return { weight, width, edge: apart({ contours: g.contours, advance: g.advance }, truth[n]).edge } } catch { return { weight, width, edge: Infinity } }
}))).sort((a, b) => a.edge - b.edge)[0]]))
const v = Object.values(best), low = Object.entries(best).filter(([, b]) => b.edge <= 12)
console.log(id, 'media', (v.reduce((s, b) => s + b.edge, 0) / v.length).toFixed(1), '| 12 o menos:', low.map(([n, b]) => `${n}:${b.edge.toFixed(0)}@${b.weight}`).join(' ') || '—', '| 12 a 25:', Object.entries(best).filter(([, b]) => b.edge > 12 && b.edge <= 25).map(([n]) => n).join(''))
