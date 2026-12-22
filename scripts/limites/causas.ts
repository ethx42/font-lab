/**
 * Could the knobs have drawn each hidden letter, had they known it? Fits them to that letter alone, inside their range and with the range opened three times wider.
 * Writes the numbers and a sheet: the original over the best the knobs can do.
 * bun scripts/limites/causas.ts <study folder> <font id>
 */
import { PARAM_SPECS, fitKnobs, glyphDefs, masterParams, type Params } from '@lab/engine'
import { libraryLetter } from '../../packages/engine/src/complete/fit'
import { Resvg } from '@resvg/resvg-js'
import { ALL, HIDDEN, KEYS, apart, canvas, complete, original, pathOf, type Drawn, type Layer } from './medir'

const [root, id] = process.argv.slice(2), read = async (k: string) => ((await Bun.file(`${root}/datos/${id}.${k}.json`).json()) as Layer[])[0]
const shown = await read('control'), layer = { ...(await read('oculto')), ...shown }, truth = original(layer), defs = new Map(glyphDefs('latin-core', 'sans').map((d) => [d.name, d]))
const { done } = complete(shown), family = done.fit.masters[0].params, serifs: Params['serif'][] = family.serif === 'none' ? ['none'] : ['slab', 'bracket']
const as = (n: string, q: Params): Drawn => { const g = libraryLetter(defs.get(n)!, q); return { contours: g.contours, advance: g.advance } }

/** The best the knobs do for one letter, from the family's own fit. */
const best = (n: string) => serifs.map((serif) => {
  const p = canvas(layer, [n]), start = { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, ...family, serif, slant: 0 } })) }
  const fit = fitKnobs(start, { letters: [n], rounds: 10 }).masters[0]
  const letter = as(n, { ...masterParams(start.masters[0]), ...fit.params, slant: 0 })
  return { letter, edge: apart(letter, truth[n]).edge }
}).sort((a, b) => a.edge - b.edge)[0]
const found = HIDDEN.map((n) => ({ n, ...best(n) })), within = Object.fromEntries(found.map((f) => [f.n, f.edge]))
const S = Math.min(0.13, 80 / Math.max(...HIDDEN.map((n) => truth[n].advance)) * 1.5), cell = (l: Drawn, i: number, row: number, ink: string) => `<path transform="translate(${10 + (i % 12) * 124} ${115 + Math.floor(i / 12) * 260 + row * 120}) scale(${S} ${-S})" fill="${ink}" d="${pathOf(l)}"/>`
await Bun.write(`${root}/laminas/${id}-mejor.png`, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1060"><rect width="100%" height="100%" fill="#fff"/>${found.map((f, i) => cell(truth[f.n], i, 0, '#1f7a46') + cell(f.letter, i, 1, '#111')).join('')}</svg>`).render().asPng())

/** A book roman chosen from the four drawn letters alone, its extra knobs by a small search on them. */
const roman = () => {
  if (family.serif === 'none') return null
  const base = { ...masterParams(canvas(shown).masters[0]), ...family, slant: 0 } as Params, steps = [0, 0.5, 1], caps = done.fit.caps ?? {}
  const own = (n: string, q: Params): Params => (n === n.toLowerCase() ? q : Object.entries(caps).reduce((a, [k, v]) => ({ ...a, [k]: (a[k as 'weight'] as number) + v! }), q))
  const cost = (q: Params, names: string[]) => names.reduce((s, n) => s + apart(as(n, own(n, q)), truth[n]).edge, 0) / names.length
  const options = steps.flatMap((serifBracket) => steps.flatMap((serifTip) => [0.5, 0.8, 1].flatMap((serifLength) => [0.4, 0.8].map((serifWeight) => ({ ...base, serif: 'bracket' as const, serifBracket, serifTip, serifLength, serifWeight })))))
  const pick = options.map((q) => ({ q, c: cost(q, KEYS) })).sort((a, b) => a.c - b.c)[0]
  return { control: { slab: cost(base, KEYS), bracket: pick.c }, ocultas: { slab: cost(base, HIDDEN), bracket: cost(pick.q, HIDDEN) }, perillas: Object.fromEntries(['serifBracket', 'serifTip', 'serifLength', 'serifWeight'].map((k) => [k, pick.q[k as 'serifTip']])), letras: Object.fromEntries(ALL.map((n) => [n, apart(as(n, own(n, pick.q)), truth[n]).edge])) }
}
const book = roman()
for (const s of PARAM_SPECS) if (s.min !== undefined && s.max !== undefined && s.key !== 'slant') { const span = s.max - s.min; s.max = s.key === 'contrast' ? 0.95 : s.max + span; s.min = s.key === 'weight' ? 10 : ['xHeight', 'capHeight', 'ascender', 'descender', 'width'].includes(s.key) ? s.min - span / 2 : s.min }
const beyond = Object.fromEntries(HIDDEN.map((n) => [n, Math.min(within[n], best(n).edge)]))
await Bun.write(`${root}/datos/${id}.causas.json`, JSON.stringify({ id, within, beyond, book }))
const mid = (o: Record<string, number>) => (Object.values(o).reduce((s, v) => s + v, 0) / HIDDEN.length).toFixed(1)
console.log(id, 'mejor posible dentro', mid(within), 'ensanchando', mid(beyond), book ? JSON.stringify({ control: book.control, ocultas: book.ocultas, k: book.perillas }) : '')
