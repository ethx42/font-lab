/** Completes the invented strokes, which have no original to compare with: `bun scripts/limites/inventadas.ts <study folder> <tag>` */
import { Resvg } from '@resvg/resvg-js'
import { complete, pathOf, type Layer } from './medir'

const [root, tag] = process.argv.slice(2), LINES = ['hamburgo jovial', 'quedar pack my box', 'with five zeros', 'ABCDEFGHIJKLM', 'NOPQRSTUVWXYZ']
for (const id of ['peine', 'hilo', 'cola']) {
  const [layer] = await Bun.file(`${import.meta.dir}/../../docs/limites/reglas/${id}.json`).json() as Layer[], { done, letters } = complete(layer), s = 0.13
  const body = LINES.map((t, i) => { let x = 100; return [...t].map((c) => { if (c === ' ') { x += 300; return '' } const l = letters[c], d = `<path transform="translate(${x * s} ${(i + 1) * 135}) scale(${s} ${-s})" fill="${layer[c] ? '#1452cc' : '#111'}" d="${pathOf(l)}"/>`; x += l.advance; return d }).join('') }).join('')
  await Bun.write(`${root}/laminas/regla-${id}.${tag}.png`, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="730"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`).render().asPng())
  console.log(id, 'partes', done.letters.filter((l) => l.how === 'partes' && l.name.length === 1).map((l) => l.name).join(''))
}
