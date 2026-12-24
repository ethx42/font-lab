/**
 * Which letters will fail, said before looking: reads only the four drawn letters.
 * bun scripts/limites/predecir.ts <study folder> <out.json> [font ids]
 */
import { PARAM_SPECS } from '@lab/engine'
import fuentes from '../../docs/limites/fuentes.json'
import { HIDDEN, complete, type Layer } from './medir'

const [root, out, ...ids] = process.argv.slice(2)
/** Letters typefaces build in more than one way: a guess from type history, not from the study's fonts. */
const SKELETONS: Record<string, number> = { g: 1.4, a: 0.8, J: 0.8, Q: 0.6, R: 0.6, G: 0.6, y: 0.6, t: 0.6, f: 0.6, k: 0.5, K: 0.5, M: 0.5, W: 0.5, w: 0.5, j: 0.5, s: 0.4, S: 0.4, N: 0.2, B: 0.2, P: 0.2 }
const TERMINALS = 'acfgjrsyCGJS', UNSEEN = 'bdfhkltgjpqy'
const range = (k: string) => PARAM_SPECS.find((s) => s.key === k)!

const predict = async (id: string) => {
  const { promesa } = fuentes.fuentes.find((f) => f.id === id)!, [layer] = await Bun.file(`${root}/datos/${id}.control.json`).json() as Layer[], { done } = complete(layer), { read, error } = done.fit.masters[0]
  const miss = Object.values(error).reduce((s, v) => s + v, 0) / Object.keys(error).length, parts = new Set(done.letters.filter((l) => l.how === 'partes').map((l) => l.name))
  const beyond = ([['xHeight', read.xHeight], ['capHeight', read.capHeight], ['weight', read.stem], ['contrast', read.contrast], ['overshoot', read.overshoot]] as const).filter(([k, v]) => v !== undefined && (v < range(k).min! || v > range(k).max!)).map(([k]) => k)
  const mute = !HIDDEN.some((n) => parts.has(n) && !'CQ'.includes(n))
  return {
    id, ajuste: Number(miss.toFixed(1)), fuera_de_rango: beyond,
    letras: Object.fromEntries(HIDDEN.map((n) => {
      const logit = -2.2 + 0.16 * Math.min(miss, 30) + (SKELETONS[n] ?? 0) + (read.serifs && TERMINALS.includes(n) ? 0.8 : 0) + (UNSEEN.includes(n) ? 0.3 : 0) - (parts.has(n) ? 1 : 0) + (promesa === 'experimental' ? 1 : 0) + (mute ? 1 : 0)
      const causa = beyond.includes('weight') || beyond.includes('xHeight') ? 'rango' : miss >= 12 ? 'perilla' : (SKELETONS[n] ?? 0) >= 0.5 ? 'estructura' : UNSEEN.includes(n) ? 'dato' : 'perilla'
      return [n, { p: Number((1 / (1 + Math.exp(-logit))).toFixed(2)), causa }]
    })),
  }
}
const all = await Promise.all((ids.length ? ids : fuentes.fuentes.filter((f) => f.grupo === 'trabajo').map((f) => f.id)).map(predict))
await Bun.write(out, `[\n${all.map((a) => ` ${JSON.stringify(a)}`).join(',\n')}\n]\n`)
for (const a of all) console.log(a.id, a.ajuste, a.fuera_de_rango.join(','), '| falla:', Object.entries(a.letras).filter(([, v]) => v.p >= 0.5).map(([n, v]) => `${n}${Math.round(v.p * 100)}`).join(' ') || '—', '| media', (Object.values(a.letras).reduce((s, v) => s + v.p, 0) / HIDDEN.length).toFixed(2))
