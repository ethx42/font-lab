/**
 * Completes each study font from its four letters, writes the numbers and the sheets to look at. Prints no number: the eye goes first.
 * bun scripts/limites/comparar.ts <study folder> <tag> <font ids…>
 */
import { Resvg } from '@resvg/resvg-js'
import { HIDDEN, KEYS, compare, complete, original, pathOf, type Drawn, type Layer } from './medir'

const [root, tag, ...ids] = process.argv.slice(2)
const png = (svg: string) => new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng()
const line = (ls: Record<string, Drawn>, text: string, x: number, y: number, s: number, ink: (c: string) => string) => {
  let at = 0
  return [...text].map((c) => { if (c === ' ') { at += 280; return '' } const l = ls[c], d = `<path transform="translate(${x + at * s} ${y}) scale(${s} ${-s})" fill="${ink(c)}" d="${pathOf(l)}"/>`; at += l.advance; return d }).join('')
}
const wide = (ls: Record<string, Drawn>, text: string) => [...text].reduce((s, c) => s + (ls[c]?.advance ?? 280), 0)
const label = (t: string, x: number, y: number, size = 13) => `<text x="${x}" y="${y}" font-size="${size}" font-family="Helvetica" fill="#888">${t}</text>`
const page = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`

/** Each letter between its drawn neighbours: the original over the completed one. */
const grid = (a: Record<string, Drawn>, b: Record<string, Drawn>, names: string[], [l, r]: [string, string]) => {
  const across = 5, cell = 300, s = Math.min(0.15, (cell - 24) / Math.max(...names.flatMap((n) => [wide(a, l + n + r), wide(b, l + n + r)]))), tall = 1150 * s
  return page(across * cell + 20, Math.ceil(names.length / across) * (tall * 2 + 26) + 20, names.map((n, i) => {
    const x = 14 + (i % across) * cell, y = 20 + Math.floor(i / across) * (tall * 2 + 26), ink = (c: string) => (c === n ? '#111' : '#9db4dc')
    return label(n, x, y + 6, 15) + line(a, l + n + r, x, y + tall * 0.82, s, (c) => (c === n ? '#1f7a46' : '#b9d3c4')) + line(b, l + n + r, x, y + tall * 1.82, s, ink)
  }).join(''))
}
const WORDS = ['hamburgo jovial quedar', 'pack my box with five', 'HOJA GRIS BLANDE', 'KVXWYZ QUEMAR FTP']
const text = (a: Record<string, Drawn>, b: Record<string, Drawn>) => {
  const s = Math.min(0.07, 1460 / Math.max(...WORDS.flatMap((w) => [wide(a, w), wide(b, w)]))), step = 1150 * s
  const big = WORDS.flatMap((w, i) => [line(a, w, 16, step * (i * 2 + 1), s, () => '#1f7a46'), line(b, w, 16, step * (i * 2 + 2), s, () => '#111')]).join(''), y = step * 8.6
  const small = WORDS.slice(0, 2).join(' '), at = (ls: Record<string, Drawn>, dy: number, fill: string) => line(ls, small, 16, y + dy, 0.016, () => fill)
  return page(1500, y + 90, big + at(a, 14, '#1f7a46') + at(b, 44, '#111') + label('16 px', 16, y + 70))
}
for (const id of ids) {
  const [shown] = await Bun.file(`${root}/datos/${id}.control.json`).json() as Layer[], [hidden] = await Bun.file(`${root}/datos/${id}.oculto.json`).json() as Layer[]
  const { done, letters, knobs } = complete(shown), truth = original({ ...hidden, ...Object.fromEntries(KEYS.map((n) => [n, shown[n]])) })
  await Bun.write(`${root}/datos/${id}.${tag}.json`, JSON.stringify({ id, fit: done.fit, rows: compare(letters, knobs, truth, new Map(done.letters.map((l) => [l.name, l.how]))) }))
  const low = HIDDEN.filter((n) => n === n.toLowerCase()), up = HIDDEN.filter((n) => n !== n.toLowerCase())
  await Promise.all([['min', grid(truth, letters, low, ['n', 'o'])], ['may', grid(truth, letters, up, ['H', 'O'])], ['texto', text(truth, letters)]].map(([k, svg]) => Bun.write(`${root}/laminas/${id}-${k}.${tag}.png`, png(svg))))
  console.log(id, 'listo')
}
