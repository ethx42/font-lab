/** Contact sheet of the font Criadero: bun scripts/criadero-fuentes.ts [--only=<section>] [--out=<png>] */
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import {
  FONT_ROOT, buildWithParams, candidate, choose, contoursToSvgPath, defaultMaster, fontBreed, fontLock, fontProject, glyphDefs, kernFor, kernPairLookup, lookOf, masterParams, paramsAt, poolSize, runChecks,
  type FontGenome, type Level, type Litter, type LitterSpec, type Params, type Project,
} from '@lab/engine'
import { variations } from '../apps/server/src/tools'

const ROOT = join(import.meta.dir, '..')
const load = (id: string): Promise<Project> => Bun.file(join(ROOT, 'projects', id, 'project.json')).json()
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)

type Tile = { p: Project; label: string; note?: string; picked?: boolean; ink?: string }
type Section = { id: string; title: string; text: string; word: string; controls: string; tiles: Tile[]; cols?: number }

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0
const gap = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.sqrt(Array.from(a).reduce((s, v, i) => s + (v - b[i]) ** 2, 0))
/** Distances to the parent, and from each tile to its nearest sister, in visible differences. */
const spread = (looks: ArrayLike<number>[]) => ({
  parent: median(looks.slice(1).map((l) => gap(l, looks[0]))),
  sister: median(looks.map((l, i) => Math.min(...looks.filter((_, j) => j !== i).map((m) => gap(l, m))))),
})
const says = (s: { parent: number; sister: number }) => `distancia mediana al padre ${s.parent.toFixed(1)}, a la hermana más cercana ${s.sister.toFixed(1)} (1 = empieza a notarse)`

const NAMES: Partial<Record<keyof Params, string>> = { xHeight: 'x', capHeight: 'mayúsc.', ascender: 'asc.', descender: 'desc.', width: 'ancho', weight: 'peso', contrast: 'contraste', stress: 'eje', squareness: 'cuadratura', aperture: 'apertura', joinThin: 'uniones', terminalCut: 'corte', spacing: 'espaciado', serifLength: 'serifa', serifWeight: 'grosor serifa', terminal: 'terminal', serif: 'serif', fracture: 'fractura', cutWidth: 'corte fino', overshoot: 'overshoot', roundComp: 'comp. curvas' }

const FLIPS: Record<string, Record<string, string>> = { terminal: { flat: 'terminal plano', round: 'terminal redondo' }, serif: { none: 'sin serifas', slab: 'serifas slab' }, construction: { solid: 'sólida', line: 'monolínea' } }

const litter = (p: Project, spec: LitterSpec<FontGenome>) => {
  const breed = fontBreed(p), t0 = performance.now()
  const got = choose(Array.from({ length: poolSize(breed, spec) }, (_, id) => candidate(breed, spec, id)), spec.size), ms = performance.now() - t0
  return { breed, got, ms, text: summary(got, ms, spread(got.children.map((c) => breed.describe!(c.genome)))) }
}
const summary = (l: Litter<FontGenome>, ms: number, s: { parent: number; sister: number }) =>
  `${says(s)} · descartadas ${l.rejected.reduce((n, r) => n + r.count, 0)}/32${l.rejected.length ? ` (${l.rejected.map((r) => `${r.reason} ${r.count}`).join(', ')})` : ''}, parecidas ${l.near} · ${Math.round(ms)} ms`

/** The moves a tile shows, largest first against the parent, in the font's own steps. */
const moves = (p: Project, g: FontGenome, from: FontGenome) => {
  const breed = fontBreed(p), base = breed.describe!(from)
  const one = Object.keys({ ...g.shift, ...from.shift }).map((k) => {
    const key = k as keyof FontGenome['shift'], d = (g.shift[key] ?? 0) - (from.shift[key] ?? 0)
    return { k, d, seen: d ? gap(breed.describe!({ ...from, shift: { ...from.shift, [key]: g.shift[key] ?? 0 } }), base) : 0 }
  })
  const flips = Object.entries(g.options).filter(([k, v]) => from.options[k as keyof Params] !== v).map(([k, v]) => FLIPS[k]?.[String(v)] ?? `${k} ${v}`)
  return [...flips, ...one.filter((m) => m.seen > 0.7).sort((a, b) => b.seen - a.seen).slice(0, 4).map((m) => `${NAMES[m.k as keyof Params] ?? m.k} ${m.d > 0 ? '+' : '−'}${Math.abs(m.d) < 2 ? Math.abs(m.d).toFixed(2) : Math.abs(m.d)}`)].join(' · ')
}
const tilesOf = (p: Project, l: Litter<FontGenome>, from: FontGenome, picks: number[] = [], first = 'padre'): Tile[] =>
  l.children.map((c, i) => ({ p: fontProject(p, c.genome), label: i ? `#${i + 1}` : `#1 ${first}`, note: i ? moves(p, c.genome, from) : '', picked: picks.includes(i) }))

// ---- drawing ------------------------------------------------------------------------------

const W = 470, PAD = 14, esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const line = (p: Project, params: Params, text: string, mark?: string) => {
  const glyphs = buildWithParams(p, params), kern = kernPairLookup(kernFor(p, glyphs, params), glyphDefs(p.charset, p.library)), by = new Map(glyphs.flatMap((g) => [g.unicode, ...(g.alts ?? [])].map((u) => [u, g] as const)))
  let x = 0, prev = ''
  const d = [...text].map((ch) => {
    const g = by.get(ch.codePointAt(0)!)
    if (!g) return ''
    x += prev ? kern(prev, g.name) : 0
    const s = `<path transform="translate(${x} 0)"${ch === mark ? ' fill="#c2410c"' : ''} d="${contoursToSvgPath(g.contours)}"/>`
    x += g.advance
    prev = g.name
    return s
  }).join('')
  return { d, width: x }
}
const LINE = 56, HEAD = 34, TILE = HEAD + LINE * 4 + 8
const tile = (t: Tile, s: Section, x: number, y: number, mark?: string) => {
  const params = masterParams(defaultMaster(t.p)), end = (side: 'min' | 'max') => paramsAt(t.p, Object.fromEntries(t.p.axes.map((a) => [a.tag, a.tag === 'wght' ? a[side] : a.default])))
  const rows = [line(t.p, params, s.word, mark), line(t.p, params, s.controls, mark), line(t.p, end('min'), s.word, mark), line(t.p, end('max'), s.word, mark)]
  const body = rows.map((r, i) => { const k = Math.min(0.05, (W - PAD * 2 - 12) / r.width); return `<g transform="translate(${x + PAD} ${y + HEAD + LINE * i + 42}) scale(${k} ${-k})">${r.d}</g>` })
  const frame = `<rect x="${x + 4}" y="${y + 2}" width="${W - 8}" height="${TILE - 6}" fill="#fff" stroke="${t.picked ? '#c2410c' : '#e4e2dd'}" stroke-width="${t.picked ? 3 : 1}" rx="6"/>`
  const head = `${t.label}${t.picked ? ' · elegida' : ''}${t.note ? ` · ${t.note}` : ''}`
  return `${frame}<text x="${x + PAD}" y="${y + 20}" font-size="12" fill="${t.picked ? '#c2410c' : '#777'}">${esc(head.length > 74 ? `${head.slice(0, 73)}…` : head)}</text>${body.join('')}`
}
const draw = async (sections: Section[], out: string, marks: Record<string, string> = {}) => {
  let y = 44
  const title = `<text x="14" y="30" font-size="22" font-weight="bold" fill="#111">Criadero de fuentes</text><text x="250" y="30" font-size="13" fill="#666">Cada ficha: Regular (palabra y letras de control), Light y Bold. Moves: lo que más se nota frente al padre.</text>`
  const body = title + sections.map((s) => {
    const cols = s.cols ?? 3, top = y
    y += 58 + Math.ceil(s.tiles.length / cols) * TILE + 12
    return `<text x="14" y="${top + 26}" font-size="19" font-weight="bold" fill="#111">${esc(s.title)}</text><text x="14" y="${top + 46}" font-size="12.5" fill="#666">${esc(s.text)}</text>${s.tiles.map((t, i) => tile(t, s, 10 + (i % cols) * W, top + 56 + Math.floor(i / cols) * TILE, marks[s.id])).join('')}`
  }).join('')
  const width = 20 + 3 * W
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${y}"><rect width="100%" height="100%" fill="#faf9f6"/><g font-family="Arial" >${body}</g></svg>`
  await Bun.write(out, new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: ['Arial.ttf', 'Arial Bold.ttf'].map((f) => `/System/Library/Fonts/Supplemental/${f}`), defaultFontFamily: 'Arial' } }).render().asPng())
  console.log(out, `${width}x${y}`)
}

// ---- sections -----------------------------------------------------------------------------

const only = arg('only')?.split(','), WORD = 'Hamburgesa', CONTROLS = 'nHoOae cgsR 180'
const demo = await load('demo')
const root = (level: Level, seed: number, more: Partial<LitterSpec<FontGenome>> = {}): LitterSpec<FontGenome> => ({ parents: [FONT_ROOT], generation: 0, seed, level, ...more })
const want = (id: string) => !only || only.includes(id)
const sections: Section[] = []

if (want('gen')) {
  // three generations: pick one, then two (a cross), then look at what they gave
  const picks = (arg('picks') ?? '4;3,7').split(';').map((s) => s.split(',').map((n) => +n - 1)), levels: Level[] = ['mas', 'media', 'media']
  let parents: FontGenome[] = [FONT_ROOT]
  for (const [generation, level] of levels.entries()) {
    const l = litter(demo, { parents, generation, seed: 1, level }), chosen = (picks[generation] ?? []).filter((i) => i < l.got.children.length)
    sections.push({ id: 'gen', title: `Generación ${generation} · ${{ menos: 'Menos', media: 'Media', mas: 'Más' }[level]}${parents.length > 1 ? ' · cruce de las dos elegidas' : ''}`, text: l.text, word: WORD, controls: CONTROLS, tiles: tilesOf(demo, l.got, parents[0], chosen, generation ? 'elegida antes' : 'Lab Sans') })
    parents = chosen.map((i) => l.got.children[i].genome)
    if (!parents.length) break
  }
}
if (want('levels')) for (const level of ['menos', 'media', 'mas'] as const) {
  const l = litter(demo, root(level, 2))
  sections.push({ id: 'levels', title: `Mismo padre, mismo azar · ${{ menos: 'Menos', media: 'Media', mas: 'Más' }[level]}`, text: l.text, word: WORD, controls: CONTROLS, tiles: tilesOf(demo, l.got, FONT_ROOT, [], 'Lab Sans') })
}
if (want('lock')) {
  const l = litter(demo, root('mas', 3, { locks: new Set([fontLock.glyph('a')]) }))
  sections.push({ id: 'lock', title: 'La «a» bloqueada · Más', text: `La «a» (en color) es la misma en todas, en los tres pesos. ${l.text}`, word: WORD, controls: CONTROLS, tiles: tilesOf(demo, l.got, FONT_ROOT, [], 'Lab Sans') })
}
if (want('today')) {
  const v = variations(demo, { n: 8, seed: 1, spread: 0.35 }), breed = fontBreed(demo)
  // the generator moves one master: the Light and Bold lines keep the parent's
  const kids = v.sets.map((s) => ({ s, p: { ...demo, masters: demo.masters.map((m) => (m.id === v.master ? { ...m, params: s.params } : m)) } }))
  const looks = [breed.describe!(FONT_ROOT), ...kids.map(({ p }) => lookOf(buildWithParams(p, masterParams(defaultMaster(p)))))]
  sections.push({ id: 'today', title: 'Hoy: generate_variations, 8 al azar (spread 0,35)', text: `Solo mueve el master Regular (por eso las líneas Light y Bold no cambian). ${says(spread(looks))}`, word: WORD, controls: CONTROLS, tiles: [{ p: demo, label: '#1 actual' }, ...kids.map(({ s, p }) => ({ p, label: s.id, note: Object.entries(s.changed).slice(0, 4).map(([k, x]) => `${NAMES[k as keyof Params] ?? k} ${x}`).join(' · ') }))] })
}
if (want('others')) {
  const slab: Project = { ...demo, masters: demo.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'slab' as const } })) }
  for (const [p, name, word, controls] of [[slab, 'Lab Sans con serifas slab', WORD, CONTROLS], [await load('quebrada'), 'Quebrada (fractura)', WORD, CONTROLS], [await load('orbita-display'), 'Órbita (deco)', 'HAMBURGESA', 'NHOAE CGSR 180']] as const) {
    const l = litter(p, root('mas', 1))
    sections.push({ id: 'others', title: `${name} · Más`, text: l.text, word, controls, tiles: tilesOf(p, l.got, FONT_ROOT, [], 'actual') })
  }
}
if (want('checks')) {
  // what `accept` lets through against the full lab checks, on the kept children
  for (const level of ['menos', 'media', 'mas'] as const) {
    const base = new Set(runChecks(demo).filter((c) => c.severity !== 'info').map((c) => c.id)), l = litter(demo, root(level, 2))
    const fresh = l.got.children.slice(1).map((c) => runChecks(fontProject(demo, c.genome)).filter((x) => x.severity !== 'info' && !base.has(x.id)).map((x) => `${x.severity}:${x.id}`))
    console.log(level, fresh.map((f) => f.join('+') || '—').join(' | '))
  }
}
if (sections.length) await draw(sections, arg('out') ?? join(ROOT, 'propuestas', 'criadero-fuentes.png'), { lock: 'a' })
