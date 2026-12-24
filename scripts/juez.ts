/** Calibrates the judge: hundreds of small, reasonable changes at random (fixed seed) on every starting point, how many of them raise a
 * notice, and sheets of a sample to look at. `bun scripts/juez.ts [changes per start] [out dir] [size of the change, 1 = small] [start ids…]` (one process per id list) */
import '@lab/lettering/src/libraries'
import { buildMaster, contoursToSvgPath, defaultMaster, glyphDefs, judge, readFont, type Finding, type Project } from '@lab/engine'
import { dice, nudge } from '@lab/engine/src/judge-fixtures'
import { STARTS } from '@lab/lettering/src/starts'
import { Resvg } from '@resvg/resvg-js'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const [n = '30', out = '', size = '1', ...ids] = process.argv.slice(2)
/** The letters of a finding before and after, large and at the size it names. */
const row = (p: Project, q: Project, f: Finding, what: string, y: number) => {
  const names = new Set([...f.letters.join('') || 'nao'].flatMap((c) => glyphDefs(p.charset, p.library).filter((d) => d.unicode === c.codePointAt(0)).map((d) => d.name)))
  const line = (x: Project, at: number, size: number) => {
    const m = x.masters.find((z) => z.id === (f.master ?? defaultMaster(x).id))!, by = new Map(buildMaster(x, m, names).map((g) => [String.fromCodePoint(g.unicode!), g]))
    let pen = 0
    const d = (f.letters.length ? f.letters : ['nao']).map((t) => { const run = [...t].map((c) => { const g = by.get(c)!, s = `<path transform="translate(${pen} 0)" d="${contoursToSvgPath(g.contours)}"/>`; pen += g.advance; return s }).join(''); pen += 250; return run }).join('')
    return `<g transform="translate(${at} ${y + 62}) scale(${size / 1000} ${-size / 1000})">${d}</g>`
  }
  return `<text x="8" y="${y + 14}" font-size="11">${f.change === 'worse' ? 'PEOR' : 'mejor'} · ${what} · ${f.text} ${f.from.toFixed(2)}→${f.to.toFixed(2)}</text>${line(p, 10, 56)}${line(q, 260, 56)}${line(p, 520, f.size ?? 16)}${line(q, 620, f.size ?? 16)}`
}

const sheet: string[] = []
let total = 0, noisy = 0, notices = 0
const kinds: Record<string, [number, number]> = {}
for (const s of STARTS.filter((s) => s.id !== 'lienzo' && (!ids.length || ids.includes(s.id)))) {
  const p = s.make('x', 'X'), base = readFont(p), t0 = performance.now(), first = judge(base, readFont(structuredClone(p)))
  if (first.length) console.log(`${s.id}: SIN CAMBIOS Y AVISA`, first.map((f) => f.text))
  let worse = 0, better = 0
  for (let i = 0; i < +n; i++) {
    const c = nudge(p, dice(i * 7919 + s.id.length * 104729 + s.id.charCodeAt(1) * 1299709), +size), found = judge(base, readFont(c.project, base)), bad = found.filter((f) => f.change === 'worse'), k = (kinds[c.kind] ??= [0, 0])
    total++, k[0]++
    if (bad.length) worse++, noisy++, k[1]++, (notices += bad.length)
    else if (found.length) better++
    for (const f of found.slice(0, 3)) {
      console.log(`${s.id} #${i} ${c.what} | ${f.change === 'worse' ? 'PEOR ' : 'mejor'} ${f.text} ${f.from.toFixed(3)}→${f.to.toFixed(3)}`)
      if (f.change === 'worse') sheet.push(row(p, c.project, f, `${s.id} · ${c.what}`, sheet.length * 78))
    }
  }
  console.log(`== ${s.id}: ${worse} de ${n} avisan, ${better} solo mejoran (${Math.round((performance.now() - t0) / +n)} ms por cambio)`)
}
console.log(`TOTAL ${noisy} de ${total} avisan (${((100 * noisy) / total).toFixed(1)} %), ${notices} avisos; por tipo ${JSON.stringify(kinds)}`)
if (out && sheet.length) {
  await mkdir(out, { recursive: true })
  for (let i = 0; i * 14 < sheet.length; i++) {
    const h = 14 * 78, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${h}" viewBox="0 ${i * h} 760 ${h}"><rect y="${i * h}" width="760" height="${h}" fill="#fff"/><g font-family="sans-serif">${sheet.slice(i * 14, i * 14 + 14).join('')}</g></svg>`
    await Bun.write(join(out, `${ids[0] ?? 'todos'}-${size}-${i + 1}.png`), new Resvg(svg).render().asPng())
  }
}
