/**
 * Trial: Urdimbre Ciega, a cloth you can read. `bun scripts/pruebas/experimental.ts [folder]`
 * No ink against paper: every glyph is a full piece of weave, and the letter is only where the warp floats over the weft.
 * Every four picks the two trade places, so grey and rhythm never give the letter away; the cloth runs on from letter to letter.
 */
import { type Contour, allDefs, inkAt, pathContours } from '@lab/engine'
import { openTrial } from './lab'

/** Six stripes of four picks: descender, three of x-height, capitals, accents. */
const PITCH = 50, STRIPE = 4, PICKS = 24, FOOT = -200
/** Thickness of the thread on each master: the only thing the weight changes. */
const THREAD = { light: 15, regular: 28, bold: 42 }

/** The cartoon, as a weaver calls the drawing under the loom: [ends of warp, skeleton in cells]. */
const CARTOON: Record<string, [number, string]> = {
  a: [12, 'M2 11H6Q9.5 11 9.5 8V0M9.5 7H5.5Q2.5 7 2.5 4Q2.5 1 5.5 1H9.5'],
  b: [12, 'M2.5 16V0M2.5 11H6Q9.5 11 9.5 8V4Q9.5 1 6 1H2.5'],
  c: [12, 'M10 11H6Q2.5 11 2.5 8V4Q2.5 1 6 1H10'],
  d: [12, 'M9.5 16V0M9.5 11H6Q2.5 11 2.5 8V4Q2.5 1 6 1H9.5'],
  e: [12, 'M2.5 5H9.5V8Q9.5 11 6 11Q2.5 11 2.5 8V4Q2.5 1 6 1H10'],
  f: [8, 'M7 15H6Q3.5 15 3.5 12V0M1 11H7'],
  g: [12, 'M9.5 12V0Q9.5 -3 6 -3H2M9.5 11H6Q2.5 11 2.5 8V4Q2.5 1 6 1H9.5'],
  h: [12, 'M2.5 16V0M2.5 11H6Q9.5 11 9.5 8V0'],
  i: [8, 'M3.5 14V16M1 11H3.5M3.5 12V0M1 1H7'],
  j: [8, 'M4.5 14V16M1 11H4.5M4.5 12V0Q4.5 -3 1 -3'],
  k: [12, 'M2.5 16V0M2.5 6H5L9.5 12M5 6L9.5 0'],
  l: [8, 'M1 15H3.5M3.5 16V0M1 1H7'],
  m: [20, 'M2.5 12V0M2.5 11H7Q10.5 11 10.5 8V0M10.5 11H14Q17.5 11 17.5 8V0'],
  n: [12, 'M2.5 12V0M2.5 11H6Q9.5 11 9.5 8V0'],
  o: [12, 'M6 11Q2.5 11 2.5 8V4Q2.5 1 6 1Q9.5 1 9.5 4V8Q9.5 11 6 11Z'],
  p: [12, 'M2.5 12V-4M2.5 11H6Q9.5 11 9.5 8V4Q9.5 1 6 1H2.5'],
  q: [12, 'M9.5 12V-4M9.5 11H6Q2.5 11 2.5 8V4Q2.5 1 6 1H9.5'],
  r: [8, 'M2.5 12V0M2.5 8Q2.5 11 5 11H7'],
  s: [12, 'M10 11H5.5Q2.5 11 2.5 9Q2.5 7 5.5 7H6.5Q9.5 7 9.5 4Q9.5 1 6.5 1H2'],
  t: [8, 'M3.5 16V4Q3.5 1 6 1H7M1 11H7'],
  u: [12, 'M2.5 12V4Q2.5 1 6 1H9.5M9.5 12V0'],
  v: [12, 'M2.5 12L6 0L9.5 12'],
  w: [20, 'M2.5 12L6.5 0L10 12L13.5 0L17.5 12'],
  x: [12, 'M2.5 12L9.5 0M9.5 12L2.5 0'],
  y: [12, 'M2.5 12V8Q2.5 5 6 5H9.5M9.5 12V0Q9.5 -3 6 -3H2'],
  z: [12, 'M2 11H10M8.5 11L3.5 1M2 1H10'],
  A: [16, 'M2.5 0V10Q2.5 15 8 15Q13.5 15 13.5 10V0M2.5 7H13.5'],
  B: [16, 'M2.5 16V0M2.5 15H9Q12.5 15 12.5 12Q12.5 9 9 9H2.5M9 9H10Q13.5 9 13.5 5Q13.5 1 10 1H2.5'],
  C: [16, 'M14 15H8Q2.5 15 2.5 10V6Q2.5 1 8 1H14'],
  D: [16, 'M2.5 16V0M2.5 15H8Q13.5 15 13.5 10V6Q13.5 1 8 1H2.5'],
  E: [12, 'M2.5 16V0M2.5 15H11M2.5 9H9M2.5 1H11'],
  F: [12, 'M2.5 16V0M2.5 15H11M2.5 9H9'],
  G: [16, 'M14 15H8Q2.5 15 2.5 10V6Q2.5 1 8 1H13.5M13.5 0V8M8 7H13.5'],
  H: [16, 'M2.5 16V0M13.5 16V0M2.5 9H13.5'],
  I: [8, 'M3.5 16V0M1 15H7M1 1H7'],
  J: [12, 'M9.5 16V5Q9.5 1 6 1H2M5 15H9.5'],
  K: [16, 'M2.5 16V0M2.5 8H6L13.5 16M6 8L13.5 0'],
  L: [12, 'M2.5 16V0M2.5 1H11'],
  M: [20, 'M2.5 0V16M17.5 0V16M2.5 16L10 5L17.5 16'],
  N: [16, 'M2.5 0V16M13.5 0V16M2.5 16L13.5 0'],
  O: [16, 'M8 15Q2.5 15 2.5 10V6Q2.5 1 8 1Q13.5 1 13.5 6V10Q13.5 15 8 15Z'],
  P: [12, 'M2.5 16V0M2.5 15H6Q9.5 15 9.5 11Q9.5 7 6 7H2.5'],
  Q: [16, 'M8 15Q2.5 15 2.5 10V6Q2.5 1 8 1Q13.5 1 13.5 6V10Q13.5 15 8 15ZM9 5V-4'],
  R: [16, 'M2.5 16V0M2.5 15H9Q13.5 15 13.5 11Q13.5 7 9 7H2.5M7 7L13.5 0'],
  S: [12, 'M10 15H5.5Q2.5 15 2.5 12Q2.5 9 5.5 9H6.5Q9.5 9 9.5 5Q9.5 1 6.5 1H2'],
  T: [12, 'M1 15H11M5.5 16V0'],
  U: [16, 'M2.5 16V6Q2.5 1 8 1Q13.5 1 13.5 6V16'],
  V: [16, 'M2.5 16L8 0L13.5 16'],
  W: [20, 'M2.5 16L6 0L10 12L14 0L17.5 16'],
  X: [16, 'M2.5 16L13.5 0M13.5 16L2.5 0'],
  Y: [16, 'M2.5 16V12Q2.5 7 8 7Q13.5 7 13.5 12V16M7.5 7V0'],
  Z: [12, 'M1 15H11M9.5 15L2.5 1M1 1H11'],
  zero: [12, 'M6 15Q2.5 15 2.5 11V5Q2.5 1 6 1Q9.5 1 9.5 5V11Q9.5 15 6 15ZM6 6V10'],
  one: [12, 'M2 13H5.5M5.5 16V0M1 1H11'],
  two: [12, 'M2 15H6Q9.5 15 9.5 12Q9.5 9 6 7L2.5 1H11'],
  three: [12, 'M1 15H6Q9.5 15 9.5 12Q9.5 9 6 9H4M6 9Q9.5 9 9.5 5Q9.5 1 6 1H2'],
  four: [12, 'M2.5 16V5H11M8.5 12V0'],
  five: [12, 'M10 15H2.5V9H6Q9.5 9 9.5 5Q9.5 1 6 1H2'],
  six: [12, 'M10 15H7Q2.5 15 2.5 10V5Q2.5 1 6 1Q9.5 1 9.5 5Q9.5 9 6 9H2.5'],
  seven: [12, 'M1 15H9.5V12L5.5 0M4 7H10'],
  eight: [12, 'M6 9Q2.5 9 2.5 12Q2.5 15 6 15Q9.5 15 9.5 12Q9.5 9 6 9Q2.5 9 2.5 5Q2.5 1 6 1Q9.5 1 9.5 5Q9.5 9 6 9'],
  nine: [12, 'M2 1H5Q9.5 1 9.5 6V11Q9.5 15 6 15Q2.5 15 2.5 11Q2.5 7 6 7H9.5'],
}
/** Punctuation is loose thread: a stitch in the slit between two cloths. Each one goes through its middle point, where it swells. */
const STITCH: Record<string, string> = {
  period: 'M1 0V2V4', comma: 'M1 -4V0V4', colon: 'M1 0V2V4M1 8V10V12', semicolon: 'M1 -4V0V4M1 8V10V12', hyphen: 'M0 6H2H4', endash: 'M0 6H4H8', emdash: 'M0 6H6H12',
  quotesingle: 'M1 12V14V16', quotedbl: 'M1 12V14V16M2 12V14V16', exclam: 'M1 4V10V16M1 0V1V2', exclamdown: 'M1 -4V2V8M1 10V11V12', bar: 'M1 -4V6V16',
}
/** What has a reverse: the same cloth from behind, mirrored, the threads trading places. Each reverse also has a private code point, to write it without OpenType. */
const TWO_FACED = /[a-z\dáéíóúüñ¿?]/i, behind = (u: number) => 0xe000 + u
/** Every other word shows the reverse: the first letter looks at the word before, the rest follow it. */
const turn = (faced: string[], loose: string[]) => `@haz = [${faced.join(' ')}]; @enves = [${faced.map((g) => `${g}.ss01`).join(' ')}]; @hilo = [${loose.join(' ')}];
feature calt { sub @enves @haz' by @enves; sub @enves @hilo @haz' by @enves; sub @haz space @haz' by @enves; sub @haz @hilo space @haz' by @enves; sub @haz @hilo @hilo space @haz' by @enves; sub @haz space @hilo space @haz' by @enves; sub @haz space @hilo @haz' by @enves; } calt;`
/** The same for the sheets, which do not run OpenType features. */
const reversed = (text: string) => [...text].map((c) => (TWO_FACED.test(c) ? String.fromCodePoint(behind(c.codePointAt(0)!)) : c)).join('')
const turned = (text: string) => { let word = 0; return text.replace(/\S+/g, (w) => (word++ % 2 ? reversed(w) : w)) }
type Layer = { d: string; adv: number }
/** One stroke per M, from cells to units. */
const strokes = (d: string) => d.split(/(?=M)/).map((s) => ({ d: s.replace(/-?[\d.]+/g, (n) => `${+n * PITCH}`), ends: ['flat', 'flat'] }))

type Thread = { warp: boolean; at: number; from: number; to: number; cut: boolean[] }
/** A drawing, woven: which thread floats in each cell, and each float bound every four cells, one step aside per line. `back` is the other face of the cloth. */
const weave = (drawing: Contour[], adv: number, back = false) => {
  const ends = Math.max(2, Math.round(adv / PITCH / STRIPE)) * STRIPE, dx = (ends * PITCH - adv) / 2, spots = [1 / 6, 1 / 2, 5 / 6]
  const rows = Array.from({ length: PICKS }, (_, r) => spots.map((k) => inkAt(drawing, FOOT + (r + k) * PITCH)))
  // the outer warp ends are ground, so any two neighbours join
  const inked = (c: number, r: number) => c > 0 && c < ends - 1 && rows[r].flatMap((row) => spots.filter((k) => { const x = (c + k) * PITCH - dx; return row.some(([a, b]) => x > a && x < b) })).length > 4
  const pattern = Array.from({ length: ends }, (_, c) => Array.from({ length: PICKS }, (_, r) => inked(back ? ends - 1 - c : c, r) !== (Math.floor(r / STRIPE) % 2 === +!back)))
  // a float of one cell is a crumb, not a thread: it takes the side of its neighbours
  for (const col of pattern) for (let r = 0; r < PICKS; r++) if (col[r] && !col[r - 1] && !col[r + 1]) col[r] = false
  for (let c = 1; c < ends - 1; c++) for (let r = 0; r < PICKS; r++) if (!pattern[c][r] && pattern[c - 1][r] && pattern[c + 1][r]) pattern[c][r] = true
  const threads: Thread[] = []
  const line = (warp: boolean, at: number, n: number, on: (i: number) => boolean) => {
    // never on the edge of a glyph: the weft goes on into the next letter
    const bound = (i: number) => (i + at * 2 + 1) % STRIPE === 0
    for (let i = 0; i < n; i++) {
      if (!on(i)) continue
      let e = i + 1
      while (e < n && on(e)) e++
      const cut = [!warp && i === 0, !warp && e === n]
      const stops = [i, ...Array.from({ length: e - i - 1 }, (_, k) => i + k + 1).filter((k) => bound(k) && (k - i > 1 || cut[0]) && (e - k > 1 || cut[1])), e]
      stops.slice(1).forEach((to, k) => threads.push({ warp, at, from: stops[k], to, cut: [!k && cut[0], k === stops.length - 2 && cut[1]] }))
      i = e
    }
  }
  for (let c = 0; c < ends; c++) line(true, c, PICKS, (r) => pattern[c][r])
  for (let r = 0; r < PICKS; r++) line(false, r, ends, (c) => !pattern[c][r])
  const path = (t: number) => threads.map(({ warp, at, from, to, cut }) => {
    const base = warp ? FOOT : 0, mid = (at + 0.5) * PITCH + (warp ? 0 : FOOT), a = from * PITCH + base + (cut[0] ? -20 : 5), b = to * PITCH + base - (cut[1] ? -20 : 5), k = Math.min(62, (b - a) * (cut[0] || cut[1] ? 0.62 : 0.45))
    const p = (along: number, side: number) => (warp ? `${mid - (side * t) / 2} ${Math.round(along)}` : `${Math.round(along)} ${mid + (side * t) / 2}`)
    return `M${[...(cut[0] ? [p(a, 1), p(a, -1)] : [p(a + k, 1), p(a, 0), p(a + k, -1)]), ...(cut[1] ? [p(b, -1), p(b, 1)] : [p(b - k, -1), p(b, 0), p(b - k, 1)])].join('L')}Z`
  }).join('')
  return { masters: Object.fromEntries(Object.entries(THREAD).map(([m, t]) => [m, { d: path(t), adv: ends * PITCH }])) }
}

const t = await openTrial('experimental')
try {
  const p = await t.create('Urdimbre Ciega', 'lienzo', { intent: 'experimental', purpose: 'Textos que se miran como tela', personality: ['tejida', 'secreta'] }), { id } = p
  // the knobs only dress the cartoon: a stem of three warp ends, a bar of two picks
  for (const { id: master } of p.masters) await t.apply(id, 'propose_params', { master, params: { xHeight: 600, capHeight: 780, ascender: 800, descender: -200, weight: 150, contrast: 0.33, width: 1.2, joinThin: 1, overshoot: 0 } })
  await t.apply(id, 'set_kerning', { auto: false })
  const defs = allDefs(await t.project(id)).filter((d) => d.name !== '.notdef' && d.category !== 'space' && !STITCH[d.name]), names = defs.map((d) => d.name), drawings = new Map<string, Layer>()
  for (const [glyph, [, d]] of Object.entries(CARTOON)) await t.apply(id, 'draw_glyph', { glyph, strokes: strokes(d), lsb: PITCH, rsb: PITCH })
  for (const glyph of names) drawings.set(glyph, ((await t.tool(id, 'get_outline', { glyph })) as { data?: { masters: Record<string, Layer> } }).data!.masters.regular)
  // from here on the knobs are the loose thread's: as thick as the woven one
  for (const [master, weight] of Object.entries(THREAD)) await t.apply(id, 'propose_params', { master, params: { weight: weight * 2, contrast: 0 } })
  for (const [glyph, d] of Object.entries(STITCH)) await t.apply(id, 'draw_glyph', { glyph, strokes: strokes(d).map((s) => ({ ...s, ws: [0.08, 0.5, 0.08] })), lsb: 60, rsb: 60 })
  const woven = (g: string, back = false) => weave(pathContours(drawings.get(g)!.d), CARTOON[g] ? CARTOON[g][0] * PITCH : drawings.get(g)!.adv, back)
  for (const glyph of names) await t.apply(id, 'draw_glyph', { glyph, ...woven(glyph) })
  const faced = defs.filter((d) => d.unicode && TWO_FACED.test(String.fromCodePoint(d.unicode)))
  for (const { name, unicode } of faced) await t.apply(id, 'add_glyph', { name: `${name}.ss01`, unicode: behind(unicode!), ...woven(name, true) })
  await t.apply(id, 'set_features', { extra: turn(faced.map((d) => d.name), [...Object.keys(STITCH), ...defs.filter((d) => d.category === 'punct' && !faced.includes(d)).map((d) => d.name)]) })
  await t.apply(id, 'set_skin', { id: 'facetas', knobs: { bisel: 0.2, pulso: 1 } })

  const at = [400], alphabet = 'abcdefghijklm\nnopqrstuvwxyz\nABCDEFGHIJKLM\nNOPQRSTUVWXYZ\n0123456789'
  await t.sheet(id, 'parrafo', { text: turned('El telar no escribe: levanta un\nhilo y baja el siguiente. Lo que\nlees es el momento en que la\nurdimbre pasa delante de la\ntrama; más abajo se cambian el\npuesto, y en 1804 o en 2026 el\nresto es paciencia.'), size: 72, locations: at })
  await t.sheet(id, 'palabras', { text: `Telar\n${reversed('Telar')}`, size: 300, locations: at })
  await t.sheet(id, 'alfabeto', { text: alphabet, size: 110, locations: at })
  await t.sheet(id, 'reves', { text: reversed(alphabet), size: 110, locations: at })
  await t.sheet(id, 'pesos', { text: turned('Urdimbre ciega'), size: 150, locations: [300, 400, 600, 800] })
  await t.finish(id)
} finally { t.close() }
