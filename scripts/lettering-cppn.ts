/**
 * CPPN genotype on the hero (experiment 2, propuestas/naturaleza-para-todas-las-familias.md §9).
 *
 *   bun scripts/lettering-cppn.ts sheet [out.png]          parent + 8 children at small σ + 4 at large σ (+ seed+1)
 *   bun scripts/lettering-cppn.ts breed <dir> [i …]        selection loop: no indices = a fresh litter of 8; with the
 *                                                          indices chosen from the last litter, breed the next one
 *                                                          (the dashboard's Criadero breeds with the same offspring())
 *   bun scripts/lettering-cppn.ts simulate [gens] [σ]      proxy for convergence: a synthetic chooser picks the children
 *                                                          closest to a hidden target render
 *   bun scripts/lettering-cppn.ts locality                 Δink and ornament changes by σ, against seed+1
 */
import { join, resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { compose, newComposition, offspring, organicSource, renderSvg, type CompositionInput, type Scene } from '@lab/lettering'
import { genomeFrom, mutate, type Genome } from '../packages/lettering/src/cppn'
import { hatchLines } from '../packages/lettering/src/render'
import { PIECES } from './lettering'

const REPO = resolve(import.meta.dir, '..')
const HERO = PIECES[0]
/** influence of the CPPN fields for the experiment */
export const AMOUNT = 0.8
export const SIGMA = { small: 0.1, large: 0.6 }
const TILE = 600, ASPECT = 2

const patch = (genome: Genome, seed = HERO.patch.seed!): Partial<CompositionInput> => ({ ...HERO.patch, seed, style: { ...HERO.patch.style, cppn: AMOUNT, genome } })
export const sceneOf = (genome: Genome, seed?: number) => compose(newComposition(HERO.name, HERO.text, patch(genome, seed)), organicSource())

/**
 * The scene re-fitted onto a reference's letter frame (first and last letter centres). The fit-to-canvas rescales the
 * whole piece when an ornament moves the bounding box; unaligned, that global shift swamps the ornament's own change.
 */
export const align = (s: Scene, ref: Scene): Scene => {
  const a0 = s.letters[0].center, a1 = s.letters[s.letters.length - 1].center, b0 = ref.letters[0].center, b1 = ref.letters[ref.letters.length - 1].center
  const k = Math.hypot(b1.x - b0.x, b1.y - b0.y) / Math.hypot(a1.x - a0.x, a1.y - a0.y)
  const m = (p: { x: number; y: number }) => ({ x: b0.x + (p.x - a0.x) * k, y: b0.y + (p.y - a0.y) * k })
  return { ...s, ribbons: s.ribbons.map((r) => ({ ...r, pts: r.pts.map(m), hw: r.hw.map((w) => w * k) })), blobs: s.blobs.map((b) => ({ ...b, poly: b.poly.map(m) })) }
}

/** Binary ink mask of the mono render (the change the eye sees, hairs included). */
export const inkMask = (scene: Scene, width = TILE) => {
  const comp = newComposition(HERO.name, HERO.text, HERO.patch)
  const svg = renderSvg(scene, { finish: { ...comp.finish, kind: 'mono', ink: '#ffffff', background: '#000000' } })
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render()
  // `pixels` copies the buffer on every read: take it once
  const px = img.pixels, m = new Uint8Array(img.width * img.height)
  for (let i = 0; i < m.length; i++) m[i] = px[i * 4] > 96 ? 1 : 0
  return m
}
/** Mask of the Plata hatch lines alone (the striation phase channel, which the mono ink cannot see). */
export const hatchMask = (scene: Scene, width = 2 * TILE) => {
  const d = hatchLines(scene.ribbons.filter((r) => r.level < 3)).map((l) => `M${l.pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}"><rect width="100%" height="100%"/><path fill="none" stroke="#fff" stroke-width="2" d="${d}"/></svg>`
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render()
  const px = img.pixels, m = new Uint8Array(img.width * img.height)
  for (let i = 0; i < m.length; i++) m[i] = px[i * 4] > 96 ? 1 : 0
  return m
}

/** 1 − IoU of two ink masks */
export const inkDistance = (a: Uint8Array, b: Uint8Array) => {
  let inter = 0, uni = 0
  for (let i = 0; i < a.length; i++) (inter += a[i] & b[i]), (uni += a[i] | b[i])
  return uni ? 1 - inter / uni : 0
}
/** Ornament counts the CPPN steers: branches, whips' reach, webs by species. */
export const census = (scene: Scene) => {
  const branches = scene.ribbons.filter((r) => r.kind === 'branch' || r.kind === 'thorn').length
  const species = [...new Set(scene.ribbons.filter((r) => r.silk).map((r) => `${r.letter}:${r.silk}`))].sort()
  return { branches, threads: scene.ribbons.filter((r) => r.kind === 'thread').length, species }
}

/** Plata render cropped to the word (2:1 around the letters), where the ornament the genome steers lives. */
const tilePng = (scene: Scene) => {
  const comp = newComposition(HERO.name, HERO.text, HERO.patch)
  const x0 = Math.min(...scene.letters.map((l) => l.box.x0)), x1 = Math.max(...scene.letters.map((l) => l.box.x1))
  const cy = scene.letters.reduce((s, l) => s + (l.box.y0 + l.box.y1) / 2, 0) / scene.letters.length
  const w = (x1 - x0) * 1.3, h = w / ASPECT
  // render the whole canvas so the crop is TILE wide, then crop the bitmap (resvg's lighting can panic on a cropped viewBox)
  const k = TILE / w
  const full = new Resvg(renderSvg(scene, { finish: comp.finish }), { fitTo: { mode: 'width', value: Math.round(scene.width * k) } }).render().asPng()
  const crop = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE / ASPECT}" viewBox="${((x0 + x1) / 2 - w / 2) * k} ${(cy - h / 2) * k} ${TILE} ${TILE / ASPECT}"><rect x="-99999" y="-99999" width="199999" height="199999"/><image width="${Math.round(scene.width * k)}" height="${Math.round(scene.height * k)}" href="data:image/png;base64,${Buffer.from(full).toString('base64')}"/></svg>`
  return new Resvg(crop, { fitTo: { mode: 'width', value: TILE } }).render().asPng()
}

/** Contact sheet: tiles in rows of 4 with a caption under each. */
const sheet = async (out: string, title: string, tiles: { png: Uint8Array; caption: string }[]) => {
  const cols = 4, th = TILE / ASPECT, cap = 34, gap = 10, head = 56
  const rows = Math.ceil(tiles.length / cols)
  const W = cols * TILE + (cols + 1) * gap, H = head + rows * (th + cap + gap) + gap
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
  const body = tiles.map((t, i) => {
    const x = gap + (i % cols) * (TILE + gap), y = head + Math.floor(i / cols) * (th + cap + gap)
    return `<image x="${x}" y="${y}" width="${TILE}" height="${th}" href="data:image/png;base64,${Buffer.from(t.png).toString('base64')}"/><text x="${x + 6}" y="${y + th + 22}" fill="#cfd3d6" font-family="Helvetica" font-size="15">${esc(t.caption)}</text>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#111"/><text x="${gap + 6}" y="36" fill="#fff" font-family="Helvetica" font-size="22">${esc(title)}</text>${body}</svg>`
  await Bun.write(out, new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng())
}

const runSheet = async (out: string) => {
  const parent = genomeFrom(7)
  const t0 = performance.now()
  const p = sceneOf(parent)
  const ms = performance.now() - t0
  const pm = inkMask(p), pc = census(p)
  const tile = (g: Genome, label: string, seed?: number) => {
    const s = sceneOf(g, seed), c = census(s)
    const flips = c.species.filter((x) => !pc.species.includes(x)).length
    return { png: tilePng(s), caption: `${label} · Δink ${(inkDistance(pm, inkMask(align(s, p))) * 100).toFixed(1)}% · fit ×${(p.unit / s.unit).toFixed(2)} · branches ${c.branches - pc.branches >= 0 ? '+' : ''}${c.branches - pc.branches} · webs ${flips}` }
  }
  const tiles = [
    { png: tilePng(p), caption: `parent (genome 7, cppn ${AMOUNT}) · ${pc.branches} branches` },
    tile(parent, `same genome, seed ${HERO.patch.seed! + 1}`, HERO.patch.seed! + 1),
    { png: tilePng(compose(newComposition(HERO.name, HERO.text, HERO.patch), organicSource())), caption: 'hero, CPPN off (for reference)' },
    tile(genomeFrom(8), 'another genome (8)'),
    ...Array.from({ length: 8 }, (_, i) => tile(mutate(parent, SIGMA.small, i + 1), `σ ${SIGMA.small} child ${i + 1}`)),
    ...Array.from({ length: 4 }, (_, i) => tile(mutate(parent, SIGMA.large, 100 + i), `σ ${SIGMA.large} child ${i + 1}`)),
  ]
  await sheet(out, `CPPN genotype on the hero: parent, litter at σ ${SIGMA.small} (rows 2–3), σ ${SIGMA.large} (row 4). Δink = 1 − IoU of the ink vs the parent (aligned on the letters); fit = rescale of the piece; webs = counters whose species changed.`, tiles)
  console.log(`compose with CPPN ${Math.round(ms)} ms; sheet → ${out}`)
}

type State = { generation: number; population: Genome[]; history: { generation: number; chosen: number[] }[] }

const runBreed = async (dir: string, chosen: number[]) => {
  await mkdir(dir, { recursive: true })
  const file = join(dir, 'state.json')
  const prev: State | null = (await Bun.file(file).exists()) ? await Bun.file(file).json() : null
  const gen = prev ? prev.generation + 1 : 0
  let population: Genome[]
  if (!prev || !chosen.length) population = Array.from({ length: 8 }, (_, i) => genomeFrom(1000 + i))
  else {
    const parents = chosen.map((i) => {
      if (!prev.population[i]) throw new Error(`no child ${i} in generation ${prev.generation}`)
      return prev.population[i]
    })
    // the first pick survives as child 0; the rest are its mutants, or crosses of the picks then mutated
    population = [parents[0], ...Array.from({ length: 7 }, (_, i) =>
      offspring(parents.length > 1 ? [parents[i % parents.length], parents[(i + 1) % parents.length]] : parents, i < 4 ? SIGMA.small : SIGMA.small * 2.5, gen * 100 + i))]
  }
  const state: State = { generation: gen, population, history: [...(prev?.history ?? []), ...(prev && chosen.length ? [{ generation: prev.generation, chosen }] : [])] }
  await Bun.write(file, JSON.stringify(state))
  const tiles = population.map((g, i) => ({ png: tilePng(sceneOf(g)), caption: `${i}${prev && chosen.length && i === 0 ? ' (kept)' : ''}` }))
  const out = join(dir, `gen-${gen}.png`)
  await sheet(out, `Generation ${gen}${prev && chosen.length ? ` from ${chosen.join(', ')} of generation ${prev.generation}` : ''}: pick by index`, tiles)
  console.log(`generation ${gen} → ${out}\nnext: bun scripts/lettering-cppn.ts breed ${dir} <indices>\nkeep one: {"style": {"cppn": ${AMOUNT}, "genome": <population[i] in ${file}>}}`)
}

/** Where the growth lives: each letter's share of branch length (what a designer steers when choosing a litter). */
export const growthShare = (scene: Scene) => {
  const len = scene.letters.map(() => 0)
  for (const r of scene.ribbons)
    if ((r.kind === 'branch' || r.kind === 'thorn') && r.letter >= 0)
      for (let i = 1; i < r.pts.length; i++) len[r.letter] += Math.hypot(r.pts[i].x - r.pts[i - 1].x, r.pts[i].y - r.pts[i - 1].y)
  const total = len.reduce((a, b) => a + b, 0) || 1
  return len.map((v) => v / total)
}

/**
 * Proxies of 5 generations of selection (the real chooser is the designer): a hidden target genome; each generation
 * the chooser keeps the 2 of 8 children nearest to it, then crosses and mutates them. Two choosers: by the whole ink
 * (1 − IoU, aligned) and by where the growth lives (L1 of the per-letter share). Against: the best of as many fresh
 * genomes, and of as many integer seeds of the hero carrying the target genome.
 */
const runSimulate = async (generations: number, sigma = SIGMA.small) => {
  const choosers = {
    ink: (target: Scene) => {
      const tm = inkMask(target)
      return (s: Scene) => inkDistance(tm, inkMask(align(s, target)))
    },
    growth: (target: Scene) => {
      const t = growthShare(target)
      return (s: Scene) => growthShare(s).reduce((a, v, i) => a + Math.abs(v - t[i]), 0)
    },
  }
  const n = 8 * (generations + 1)
  for (const [name, make] of Object.entries(choosers))
    for (const t of [4242, 4343, 4444]) {
      const target = genomeFrom(t)
      const dist = make(sceneOf(target))
      let scored = Array.from({ length: 8 }, (_, i) => genomeFrom(1000 + i)).map((g) => ({ g, d: dist(sceneOf(g)) })).sort((a, b) => a.d - b.d)
      const trace = [scored[0].d]
      for (let gen = 1; gen <= generations; gen++) {
        const parents = scored.slice(0, 2).map((s) => s.g)
        const population = [parents[0], ...Array.from({ length: 7 }, (_, i) => offspring([parents[i % 2], parents[(i + 1) % 2]], i < 4 ? sigma : sigma * 2.5, gen * 100 + i))]
        scored = population.map((g) => ({ g, d: dist(sceneOf(g)) })).sort((a, b) => a.d - b.d)
        trace.push(scored[0].d)
      }
      const fresh = Math.min(...Array.from({ length: n }, (_, i) => dist(sceneOf(genomeFrom(5000 + i)))))
      const seeds = Math.min(...Array.from({ length: n }, (_, i) => dist(sceneOf(target, HERO.patch.seed! + 1 + i))))
      const f = (d: number) => d.toFixed(3)
      console.log(`${name} target ${t}: by generation ${trace.map(f).join(' → ')} · same budget (${n}): best fresh genome ${f(fresh)}, best seed ${f(seeds)}`)
    }
}

/** Locality: Δink (aligned) and ornament changes of mutants by σ, over several parents, against re-rolling the seed. */
const runLocality = () => {
  const parents = [7, 8, 9, 10].map(genomeFrom)
  const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[xs.length >> 1]
  const row = (label: string, kids: (g: Genome, i: number) => { g: Genome; seed?: number }) => {
    const d: number[] = [], br: number[] = [], webs: number[] = [], fit: number[] = []
    for (const parent of parents) {
      const p = sceneOf(parent), pm = inkMask(p), pc = census(p)
      for (let i = 0; i < 6; i++) {
        const k = kids(parent, i), s = sceneOf(k.g, k.seed), c = census(s)
        d.push(inkDistance(pm, inkMask(align(s, p))))
        br.push(Math.abs(c.branches - pc.branches))
        webs.push(c.species.filter((x) => !pc.species.includes(x)).length)
        fit.push(Math.abs(p.unit / s.unit - 1))
      }
    }
    console.log(`${label.padEnd(10)} Δink median ${(median(d) * 100).toFixed(1).padStart(5)}%  max ${(Math.max(...d) * 100).toFixed(1).padStart(5)}%  |Δbranches| median ${median(br)}  webs changed ${(webs.reduce((a, b) => a + b, 0) / webs.length).toFixed(2)}/piece  |fit−1| median ${(median(fit) * 100).toFixed(1)}%`)
  }
  for (const sigma of [0.02, 0.05, 0.1, 0.2, 0.4, 0.8]) row(`σ ${sigma}`, (g, i) => ({ g: mutate(g, sigma, i + 1) }))
  row('seed+k', (g, i) => ({ g, seed: HERO.patch.seed! + 1 + i }))
  row('new genome', (_, i) => ({ g: genomeFrom(500 + i) }))
}

if (import.meta.main) {
  const [mode = 'sheet', ...args] = process.argv.slice(2)
  if (mode === 'sheet') await runSheet(resolve(args[0] ?? join(REPO, 'propuestas', 'lettering-cppn.png')))
  else if (mode === 'breed') await runBreed(resolve(args[0] ?? join(REPO, 'out', 'criadero')), args.slice(1).map(Number))
  else if (mode === 'simulate') await runSimulate(Number(args[0] ?? 5), args[1] ? Number(args[1]) : undefined)
  else if (mode === 'locality') runLocality()
  else throw new Error(`unknown mode ${mode}`)
}
