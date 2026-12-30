/**
 * How far the compiled variable font strays from what the engine draws, starting point by starting point.
 *   bun scripts/fidelity.ts [start or project …] [--before] [--between] [--out=dir]
 * Reads the binary (pipeline/fontlab/measure.py), never the IR. `--before` compiles without supports;
 * `--between` reads halfway between the places the supports were chosen on.
 */
import '@lab/lettering/src/libraries'
import { type Contour, FAITHFUL, buildMaster, buildWithParams, defsOf, flatten, isStatic, kernFor, kernGroups, kernPairLookup, paramsAt, probesOf, projectToIR, segmentsOf, releaseIR, wholePlaces, type Glyph, type Project, type Pt } from '@lab/engine'
import { STARTS } from '@lab/lettering/src/starts'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { PIPELINE_DIR, PROJECTS_DIR, REPO } from '../apps/server/src/config'
import { createWorker } from '../apps/server/src/worker'

type Loc = Record<string, number>
type FileContour = [[number, number], ...(['L', number, number] | ['Q', number, number, number, number])[]]
type FilePlace = { glyphs: Record<string, { advance: number; contours: FileContour[] }>; kern: number[] }
export type Stray = { at: Loc; name: string; advance: number; box: number; curve: number }
export type Fidelity = { places: Loc[]; glyphs: Stray[]; kern: { at: Loc; name: string; by: number }[] }

const fromFile = (c: FileContour): Contour => {
  let from: Pt = { x: c[0][0], y: c[0][1] }
  const first = from, out: Contour = []
  for (const s of c.slice(1) as (['L', number, number] | ['Q', number, number, number, number])[]) {
    const p0 = from
    if (s[0] === 'L') out.push({ kind: 'L', p0, p1: (from = { x: s[1], y: s[2] }) })
    else {
      const p1 = { x: s[3], y: s[4] }, q = { x: s[1], y: s[2] }, third = (a: Pt): Pt => ({ x: a.x + ((q.x - a.x) * 2) / 3, y: a.y + ((q.y - a.y) * 2) / 3 })
      out.push({ kind: 'C', p0, c1: third(p0), c2: third(p1), p1: (from = p1) })
    }
  }
  if (from.x !== first.x || from.y !== first.y) out.push({ kind: 'L', p0: from, p1: first })
  return out
}

/** A closed line with how far along it each point is, 0 to 1. */
const lineOf = (c: Contour) => {
  const pts = flatten(c, 16), along = [0]
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; along.push(along[i] + Math.hypot(q.x - p.x, q.y - p.y)) })
  const total = along[along.length - 1] || 1
  return { pts, along: along.map((v) => v / total) }
}
const toEdge = (p: Pt, a: Pt, b: Pt) => {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y)
}
/** Farthest a point of `a` lies from the line `b`. Its own neighbourhood answers first; the whole line, when that is not near enough. */
const farthest = (a: ReturnType<typeof lineOf>, b: ReturnType<typeof lineOf>) => {
  let worst = 0, j = 0
  const n = b.pts.length, edge = (p: Pt, k: number) => toEdge(p, b.pts[((k % n) + n) % n], b.pts[(((k + 1) % n) + n) % n])
  a.pts.forEach((p, i) => {
    while (j < n - 1 && b.along[j + 1] < a.along[i]) j++
    let best = Infinity
    for (let k = 0; k <= 20 && best > worst; k++) best = Math.min(best, edge(p, j + k), edge(p, j - k))
    for (let k = 0; k < n && best > worst; k++) best = Math.min(best, edge(p, k))
    worst = Math.max(worst, best)
  })
  return worst
}
const boxOf = (cs: ReturnType<typeof lineOf>[]) => {
  const b = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { pts } of cs) for (const { x, y } of pts) (b[0] = Math.min(b[0], x)), (b[1] = Math.min(b[1], y)), (b[2] = Math.max(b[2], x)), (b[3] = Math.max(b[3], y))
  return b
}
const compare = (g: Glyph, file: FilePlace['glyphs'][string]) => {
  // the file drops a contour with nothing in it
  const a = g.contours.map(lineOf), b = file.contours.map((c) => lineOf(fromFile(c)))
  const advance = Math.abs(Math.round(g.advance) - file.advance)
  if (!a.length && !b.length) return { advance, box: 0, curve: 0 }
  if (a.length !== b.length) return { advance, box: Infinity, curve: Infinity }
  const x = boxOf(a), y = boxOf(b)
  return { advance, box: Math.max(...x.map((v, i) => Math.abs(v - y[i]))), curve: Math.max(...a.map((l, i) => Math.max(farthest(l, b[i]), farthest(b[i], l)))) }
}

/** Every place the supports are chosen on, or the ones `between` them, that nobody chose. */
export const placesOf = (p: Project, between = false): Loc[] => {
  const axes = probesOf(p, segmentsOf(p.masters.map((m) => buildMaster(p, m)))).map((a) => ({ tag: a.tag, at: between ? a.at.slice(1).map((v, i) => (v + a.at[i]) / 2) : a.at }))
  return axes.reduce<Loc[]>((acc, a) => acc.flatMap((l) => a.at.map((v) => ({ ...l, [a.tag]: v }))), [{}])
}

/** The font file against the engine, place by place. */
export const fidelityOf = async (p: Project, path: string, places = placesOf(p)): Promise<Fidelity> => {
  const drawn = places.map((at) => { const params = paramsAt(p, at), glyphs = buildWithParams(p, params); return { at, glyphs, kern: kernFor(p, glyphs, params) } })
  const defs = defsOf(p), groups = kernGroups(defs)
  const keys = new Set(drawn.flatMap((d) => d.kern.map((k) => `${k.left} ${k.right}`))), members = (n: string) => (n.startsWith('@') ? groups[n.slice(1)] : [n])
  // two classes speak through two of their letters that no exception covers
  const pairs = [...keys].flatMap((k) => { const [l, r] = k.split(' '); for (const a of members(l)) for (const b of members(r)) if (k === `${a} ${b}` || !keys.has(`${a} ${b}`)) return [[a, b]]; return [] })
  const proc = Bun.spawn(['uv', 'run', '--quiet', 'python', '-m', 'fontlab.measure'], { cwd: PIPELINE_DIR, stdin: new Blob([JSON.stringify({ path, at: places, text: pairs })]), stdout: 'pipe', stderr: 'inherit' })
  const lines = (await new Response(proc.stdout).text()).trim().split('\n')
  if ((await proc.exited) || lines.length !== places.length) throw new Error(`could not measure ${path}`)
  const out: Fidelity = { places, glyphs: [], kern: [] }
  drawn.forEach(({ at, glyphs, kern }, i) => {
    const file: FilePlace = JSON.parse(lines[i]), pair = kernPairLookup(kern, defs)
    for (const g of glyphs) out.glyphs.push({ at, name: g.name, ...compare(g, file.glyphs[g.name]) })
    pairs.forEach(([l, r], k) => out.kern.push({ at, name: `${l} ${r}`, by: Math.abs(pair(l, r) - file.kern[k]) }))
  })
  return out
}

/** What of it goes past the limits. */
export const beyond = (f: Fidelity) => ({
  advance: f.glyphs.filter((g) => g.advance >= FAITHFUL.advance), box: f.glyphs.filter((g) => g.box >= FAITHFUL.outline),
  curve: f.glyphs.filter((g) => g.curve >= FAITHFUL.outline), kern: f.kern.filter((k) => k.by >= FAITHFUL.kern),
})

if (import.meta.main) {
  const args = Bun.argv.slice(2), ids = args.filter((a) => !a.startsWith('--')), before = args.includes('--before')
  const dir = args.find((a) => a.startsWith('--out='))?.slice(6) ?? join(REPO, 'out', 'fidelity', before ? 'before' : 'after')
  const worker = createWorker('fidelity')
  for (const id of ids.length ? ids : STARTS.map((s) => s.id)) {
    const file = join(PROJECTS_DIR, id, 'project.json')
    const p = STARTS.find((s) => s.id === id)?.make('x', id) ?? (existsSync(file) ? wholePlaces(await Bun.file(file).json()) : null)
    if (!p) throw new Error(`no starting point or project "${id}"`)
    if (!p.axes.length || p.masters.length < 2 || isStatic(p)) { console.log(`${id}: no axis, no variable font`); continue }
    const t0 = performance.now(), ir = before ? projectToIR(p) : releaseIR(p), t1 = performance.now()
    const { files } = await worker.request<{ files: { path: string; kind: string; bytes: number }[] }>('build_release', { ir, outDir: join(dir, id) })
    const t2 = performance.now(), woff2 = files.find((f) => f.kind === 'variable-woff2')!, ttf = files.find((f) => f.kind === 'variable-ttf')!
    const f = await fidelityOf(p, ttf.path, placesOf(p, args.includes('--between'))), b = beyond(f), letters = new Set([...b.advance, ...b.box, ...b.curve].map((g) => g.name))
    const top = (k: 'advance' | 'box' | 'curve') => { const w = f.glyphs.reduce((a, g) => (g[k] > a[k] ? g : a)); return `${w[k].toFixed(1)} (${w.name} ${Object.values(w.at)})` }
    console.log(`${id}: ${(woff2.bytes / 1024).toFixed(1)} KB, draw ${((t1 - t0) / 1000).toFixed(1)} s, compile ${((t2 - t1) / 1000).toFixed(1)} s, ${f.places.length} places | beyond the limit: ${letters.size} letters (${[...letters].slice(0, 12).join(' ')}; advance ${b.advance.length}, box ${b.box.length}, curve ${b.curve.length}), ${new Set(b.kern.map((k) => k.name)).size} pairs | worst advance ${top('advance')}, box ${top('box')}, curve ${top('curve')}, kern ${Math.max(0, ...f.kern.map((k) => k.by)).toFixed(0)}`)
  }
  worker.stop()
}
