/**
 * Verdicts against predictions, and causes by the protocol's rule. bun scripts/limites/puntuar.ts <study folder> <tag> <predictions.json>
 * `lector1`/`lector2`: { font: { letter: [verdict, mechanism, note] } }
 */
import fuentes from '../../docs/limites/fuentes.json'
import { HIDDEN, type Row } from './medir'

const [root, tag, file] = process.argv.slice(2), load = (k: string) => Bun.file(`${root}/datos/${k}.json`).json()
type Verdicts = Record<string, Record<string, [string, string, string]>>
const mine: Verdicts = await load('lector1'), other: Verdicts = await load('lector2'), said: { id: string; letras: Record<string, { p: number; causa: string }> }[] = await Bun.file(file).json()
/** Letters whose original stands on another skeleton than the lab's, as seen on the sheets. */
const SKELETON: Record<string, string> = { sourcesans3: 'glQ', ebgaramond: 'gJPQW', bodonimoda: 'gRW', oi: 'g', newrocker: 'kzAJLNW', monoton: 'bdefghiklrtmuwq' }
const auc = (xs: { p: number; y: boolean }[]) => { const up = xs.filter((x) => x.y), down = xs.filter((x) => !x.y); return up.length && down.length ? up.reduce((s, a) => s + down.reduce((t, b) => t + (a.p > b.p ? 1 : a.p === b.p ? 0.5 : 0), 0), 0) / up.length / down.length : NaN }
const report = (name: string, xs: { p: number; y: boolean }[]) => {
  const base = xs.filter((x) => x.y).length / xs.length, brier = xs.reduce((s, x) => s + (x.p - +x.y) ** 2, 0) / xs.length
  console.log(name.padEnd(12), `fallan ${xs.filter((x) => x.y).length}/${xs.length}`, `aciertos ${(100 * xs.filter((x) => x.p >= 0.5 === x.y).length / xs.length).toFixed(0)}% (siempre lo mismo ${(100 * Math.max(base, 1 - base)).toFixed(0)}%)`, `Brier ${brier.toFixed(3)} (constante ${(base * (1 - base)).toFixed(3)})`, `AUC ${auc(xs).toFixed(2)}`)
}
const all: { id: string; n: string; p: number; y: boolean; y2: boolean; guess: string; cause: string; how: string }[] = []
for (const { id, letras } of said) {
  const rows: Row[] = (await load(`${id}.${tag}`)).rows, { within, beyond } = await load(`${id}.causas`)
  for (const n of HIDDEN) all.push({ id, n, p: letras[n].p, guess: letras[n].causa, y: mine[id][n][0] === 'falla', y2: other[id][n][0] === 'falla', how: mine[id][n][1], cause: SKELETON[id]?.includes(n) ? 'estructura' : within[n] <= 12 ? 'dato' : beyond[n] <= 12 ? 'rango' : 'perilla' })
  const e = rows.reduce((s, r) => s + r.edge, 0) / rows.length
  console.log(id.padEnd(12), 'edge', e.toFixed(1))
}
for (const { id } of said) report(id, all.filter((x) => x.id === id))
report('TODAS', all)
report('formales', all.filter((x) => fuentes.fuentes.find((f) => f.id === x.id)!.promesa === 'formal'))
report('T. lector 2', all.map((x) => ({ p: x.p, y: x.y2 })))
const same = all.filter((x) => x.y === x.y2).length / all.length, pa = all.filter((x) => x.y).length / all.length, pb = all.filter((x) => x.y2).length / all.length, luck = pa * pb + (1 - pa) * (1 - pb)
console.log(`lectores coinciden ${(same * 100).toFixed(0)}%, kappa ${((same - luck) / (1 - luck)).toFixed(2)}`)
const grouped = <T,>(xs: T[], f: (x: T) => string) => xs.reduce<Record<string, T[]>>((o, x) => ({ ...o, [f(x)]: [...(o[f(x)] ?? []), x] }), {})
const failed = all.filter((x) => x.y), group = (f: (x: (typeof all)[number]) => string) => Object.entries(grouped(failed, f)).map(([k, v]) => `${k} ${v.length} [${[...new Set(v.map((x) => x.id))].join(' ')}]`).join('\n  ')
console.log('causa\n  ' + group((x) => x.cause), '\nmecanismo\n  ' + group((x) => x.how), '\ncausa+mecanismo\n  ' + group((x) => `${x.cause}/${x.how}`))
console.log('causa acertada', failed.filter((x) => x.guess === x.cause).length, 'de', failed.length)
const by = Object.entries(grouped(failed, (x) => x.n)).map(([n, v]) => ({ n, k: v.length })).sort((a, b) => b.k - a.k)
console.log('fallan en más fuentes:', [6, 5, 4, 3, 2, 1].map((k) => `${k}: ${by.filter((x) => x.k === k).map((x) => x.n).join('')}`).join('  '))
