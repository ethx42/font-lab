/**
 * Grown webs (style.silk > 0): each counter reads its real contour and gets the web a spider would spin in that shape,
 * so no two are the same recipe. Big closed counters: an orb (hub above centre, so the lower sector is larger; 5–11
 * spokes at irregular angles; a capture spiral that leaves a free zone round the hub and widens toward the rim). Open
 * apertures: a sector web fanning from an apex in the mouth, its capture thread running back and forth. Tight spots: a
 * sagging sheet under scaffold lines, or a tangle with gumfoot lines. Anywhere: a lone strand, bridging or dew-weighted.
 *
 * Every web is a graph of silk (nodes, and tension-only springs between them) relaxed under one gravity, down in the
 * letter frame, over a fixed number of iterations; then aged per web: torn spiral segments, a broken spoke, stray anchor
 * threads. Threads are emitted from the shared nodes, so junctions never come apart. No dependencies, seeded throughout.
 */
import { type Blob, type Ribbon, HAIR, circle } from '../brush'
import { type Field, repel } from '../field'
import { type Pt, TAU, add, angleOf, clamp, dir, dist, lerp, mix, perp, scale, sub, tangents } from '../geom'
import type { Rng } from '../rng'
import type { Counter } from './skeletons'

const BINS = 72
/** thread half-widths: the classic web's, so thick:hair keeps its meaning */
const SPOKE = HAIR * 0.5, CAPTURE = HAIR * 0.38, STRAY = HAIR * 0.42

export type CounterRead = { c: Pt; rim: (Pt | null)[]; ink: (Pt | null)[]; closed: number; radius: number; narrow: number; gap: number; mouth: number | null }
export type Species = 'orb' | 'sector' | 'sheet' | 'tangle' | 'strand' | 'none'

const binOf = (a: number) => clamp(Math.floor(((a + Math.PI) / TAU) * BINS), 0, BINS - 1)
const angleOfBin = (i: number) => ((i + 0.5) / BINS) * TAU - Math.PI

/**
 * The real contour of a counter: its centre `c`, and in each of 72 directions from it the nearest stroke edge facing it (null: the
 * counter is open that way, or the nearest edge is far past the typical one). `closed`: the share of directions that
 * meet a stroke; `radius`, `narrow`: median and 20th-percentile distance to the rim; `gap`, `mouth`: the widest open run
 * of directions (radians) and its centre.
 */
export const readCounter = (k: Counter, bones: Ribbon[]): CounterRead => {
  const edges = bones.flatMap((b) => {
    const t = tangents(b.pts)
    return b.pts.map((p, i) => ({ p, n: perp(t[i]), hw: b.hw[i] }))
  })
  const cast = (c: Pt) => {
    const rim: (Pt | null)[] = Array(BINS).fill(null), ink: (Pt | null)[] = Array(BINS).fill(null), rd = Array(BINS).fill(Infinity)
    for (const { p, n, hw } of edges) {
      const side = n.x * (c.x - p.x) + n.y * (c.y - p.y) > 0 ? 1 : -1, e = add(p, scale(n, side * hw))
      if (((e.x - c.x) / k.rx) ** 2 + ((e.y - c.y) / k.ry) ** 2 > 3.2 ** 2) continue
      const bi = binOf(angleOf(sub(e, c))), d = dist(e, c)
      // silk is fastened a little way into the stroke, so it ends on ink, not on the edge's last antialiased pixel
      if (d < rd[bi]) (rd[bi] = d), (rim[bi] = e), (ink[bi] = add(p, scale(n, side * (hw - Math.min(hw * 0.5, Math.max(1.5, hw * 0.3))))))
    }
    // the skeleton's ellipse only locates the counter (shaped bowls run well past it): a direction whose nearest edge is
    // much farther than the typical one sees out of the counter, past a stem end or into a neighbour, so it counts as open
    const fin = rd.filter(Number.isFinite).sort((a, b) => a - b), med = fin[fin.length >> 1] ?? 0
    rd.forEach((d, i) => d > 1.9 * med && ((rim[i] = null), (ink[i] = null), (rd[i] = Infinity)))
    return { rim, ink, ds: rd.filter(Number.isFinite).sort((a, b) => a - b) }
  }
  // read from the ellipse's centre, then again from the centre of what was found (warp and shaping move the bowls)
  const first = cast(k.c).rim.filter((p): p is Pt => !!p)
  const c = first.length > 8 ? scale(first.reduce((s, p) => add(s, p), { x: 0, y: 0 }), 1 / first.length) : k.c
  const { rim, ink, ds } = cast(c)
  // widest run of open directions (circular)
  let best = 0, at = -1
  for (let s = 0; s < BINS; s++) {
    if (rim[s] || !rim[(s + BINS - 1) % BINS]) continue
    let n = 0
    while (n < BINS && !rim[(s + n) % BINS]) n++
    if (n > best) (best = n), (at = s)
  }
  return { c, rim, ink, closed: ds.length / BINS, radius: ds[ds.length >> 1] ?? 0, narrow: ds[Math.floor(ds.length * 0.2)] ?? 0, gap: (best * TAU) / BINS, mouth: best ? angleOfBin((at + best / 2) % BINS) : null }
}

/**
 * The shape chooses the species; the seed picks among the ones that shape allows: narrow (a's eye) → sheet or tangle;
 * open (the n's arch, an s bowl) → sector; big and closed (q, o) → orb. A lone strand or nothing can happen anywhere.
 * `avoid`: the species of the letter's previous counter.
 */
/** CPPN species preference: +1 leans to the dense species (tangle, sheet, orb), −1 to the sparse ones (strand, none). */
const DENSITY: Record<Species, number> = { none: -1.2, strand: -0.6, sector: 0.2, orb: 0.6, sheet: 0.9, tangle: 1.2 }

export const speciesFor = (rd: CounterRead, r: Rng, avoid?: Species, pref?: number): Species => {
  const base: [Species, number][] =
    rd.radius < 30 || rd.closed < 0.3 ? [['strand', 0.6], ['none', 0.4]]
    : rd.radius < 95 && rd.narrow < 80 ? [['sheet', 0.36], ['tangle', 0.32], ['strand', 0.16], ['none', 0.16]]
    : rd.gap >= 0.7 ? [['sector', 0.56], ['strand', 0.24], ['none', 0.2]]
    : [['orb', 0.64], ['tangle', 0.12], ['strand', 0.12], ['none', 0.12]]
  // reweighting keeps the single draw, so a small change of preference flips a species only near a boundary
  const table = pref ? base.map(([k, w]): [Species, number] => [k, w * Math.exp(1.6 * pref * DENSITY[k])]) : base
  const pick = (t: [Species, number][]) => {
    let u = r() * t.reduce((s, [, w]) => s + w, 0)
    for (const [k, w] of t) if ((u -= w) < 0) return k
    return t[0][0]
  }
  // a letter's second counter does not repeat its first one's web (an empty counter may repeat)
  const k = pick(table)
  return k === avoid && k !== 'none' ? pick(table.filter(([s]) => s !== avoid)) : k
}

// --- silk graph ---

type Silk = { p: Pt[]; pin: boolean[]; mass: number[]; links: [number, number, number][]; threads: { ids: number[]; hw: number }[]; dew: { at: number; r: number }[] }
const graph = (): Silk => ({ p: [], pin: [], mass: [], links: [], threads: [], dew: [] })
const node = (g: Silk, p: Pt, pin = false) => (g.p.push({ ...p }), g.pin.push(pin), g.mass.push(1), g.p.length - 1)
const link = (g: Silk, a: number, b: number, slack: number) => g.links.push([a, b, dist(g.p[a], g.p[b]) * (1 + slack)])
/** A thread from node a to b through `n` new nodes; returns the node ids (a … b). */
const strand = (g: Silk, a: number, b: number, n: number, slack: number): number[] => {
  const ids = [a, ...Array.from({ length: n }, (_, i) => node(g, mix(g.p[a], g.p[b], (i + 1) / (n + 1)))), b]
  for (let i = 1; i < ids.length; i++) link(g, ids[i - 1], ids[i], slack)
  return ids
}
/** A thread hanging free from node a toward `to` (n new nodes, the last one loose). */
const dangle = (g: Silk, a: number, to: Pt, n: number): number[] => {
  const ids = [a, ...Array.from({ length: n }, (_, i) => node(g, mix(g.p[a], to, (i + 1) / n)))]
  for (let i = 1; i < ids.length; i++) link(g, ids[i - 1], ids[i], 0)
  return ids
}

/**
 * Position-based relaxation: gravity on every free node, then the springs pull stretched links back (silk does not push),
 * then the counter's walls: in every closed direction a free node stays inside the rim (loose silk rests on the floor);
 * only an open mouth lets it hang out.
 */
const relax = (g: Silk, rd: CounterRead, gravity: number, iters = 90) => {
  const wall = rd.rim.map((p) => (p ? dist(p, rd.c) * 0.98 : Infinity))
  for (let it = 0; it < iters; it++) {
    g.p.forEach((p, i) => !g.pin[i] && (p.y += gravity * g.mass[i]))
    for (let pass = 0; pass < 3; pass++)
      for (const [a, b, rest] of g.links) {
        const pa = g.p[a], pb = g.p[b], dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.sqrt(dx * dx + dy * dy)
        if (d <= rest || d === 0) continue
        const wa = g.pin[a] ? 0 : 1 / g.mass[a], wb = g.pin[b] ? 0 : 1 / g.mass[b]
        if (wa + wb === 0) continue
        const k = (d - rest) / d / (wa + wb)
        pa.x += dx * k * wa, pa.y += dy * k * wa
        pb.x -= dx * k * wb, pb.y -= dy * k * wb
      }
    g.p.forEach((p, i) => {
      if (g.pin[i]) return
      const d = dist(p, rd.c), w = wall[binOf(angleOf(sub(p, rd.c)))]
      if (d > w) (p.x = rd.c.x + ((p.x - rd.c.x) * w) / d), (p.y = rd.c.y + ((p.y - rd.c.y) * w) / d)
    })
  }
}

/** Where silk can be fastened: points inside the strokes round the counter, one per direction. */
const rimPoints = (rd: CounterRead) => rd.ink.filter((p): p is Pt => !!p)
/** Poisson-disc subset of the rim: dart throwing in seeded order, no two anchors closer than `d`. */
const poisson = (pts: Pt[], d: number, r: Rng) => {
  const out: Pt[] = []
  for (const { p } of pts.map((p) => ({ p, k: r() })).sort((a, b) => a.k - b.k)) if (out.every((q) => dist(p, q) >= d)) out.push(p)
  return out
}
const perimeter = (rd: CounterRead) => {
  let s = 0
  rd.rim.forEach((p, i) => {
    const q = rd.rim[(i + 1) % BINS]
    if (p && q) s += dist(p, q)
  })
  return s
}
/** Fastening point nearest a direction from the centre, if that side is closed. */
const rimAt = (rd: CounterRead, a: number) => {
  for (let k = 0; k < 6; k++) for (const s of [1, -1]) {
    const p = rd.ink[(((binOf(a) + s * k) % BINS) + BINS) % BINS]
    if (p) return p
  }
  return null
}

/** Stray anchor threads: 1–3 lines between rim points, slack with age; an old one may hang broken from one end. */
const strays = (g: Silk, rd: CounterRead, age: number, r: Rng) => {
  const rim = rimPoints(rd)
  const n = 1 + Math.round(age * 2 * r())
  for (let k = 0; k < n && rim.length > 4; k++) {
    const a = rim[Math.floor(r() * rim.length)]
    const far = rim.filter((p) => dist(p, a) > rd.radius * 0.9)
    if (!far.length) continue
    const b = far[Math.floor(r() * far.length)]
    const A = node(g, a, true)
    if (r.chance(0.25 + 0.45 * age)) g.threads.push({ ids: dangle(g, A, mix(a, b, r.range(0.3, 0.6)), 5), hw: STRAY })
    else g.threads.push({ ids: strand(g, A, node(g, b, true), 6, 0.03 + 0.12 * age), hw: STRAY })
  }
}

/** Threads along `ids`, linked with `slack`, split wherever `cut(i)` drops the segment ending at i (torn, or a jump). */
const runs = (g: Silk, ids: number[], cut: (i: number) => boolean, hw: number, slack: number) => {
  let run: number[] = [ids[0]]
  for (let i = 1; i < ids.length; i++) {
    if (cut(i)) {
      if (run.length > 1) g.threads.push({ ids: run, hw })
      run = []
    } else link(g, ids[i - 1], ids[i], slack)
    run.push(ids[i])
  }
  if (run.length > 1) g.threads.push({ ids: run, hw })
}

const orb = (g: Silk, k: Counter, rd: CounterRead, age: number, web: number, r: Rng) => {
  const hub0 = { x: rd.c.x + r.tri() * rd.radius * 0.1, y: rd.c.y - rd.radius * r.range(0.12, 0.26) }
  const want = Math.round(clamp(lerp(5, 11, r.range(0.25, 1) * (0.5 + 0.5 * web)), 5, 11))
  const anchors = poisson(rimPoints(rd), (perimeter(rd) / want) * 0.8, r).slice(0, 11).sort((a, b) => angleOf(sub(a, hub0)) - angleOf(sub(b, hub0)))
  if (anchors.length < 5) return false
  const K = anchors.length, H = node(g, hub0)
  const A = anchors.map((a) => node(g, a, true))
  const ang = anchors.map((a) => angleOf(sub(a, hub0)))
  const gapAfter = (j: number) => (j === K - 1 ? ang[0] + TAU - ang[K - 1] : ang[j + 1] - ang[j])
  const len = anchors.map((a) => dist(a, hub0))
  const f0 = r.range(0.2, 0.3), f1 = r.range(0.84, 0.93), widen = r.range(1.25, 1.6)
  const mean = len.reduce((s, v) => s + v, 0) / K
  const turns = clamp(Math.round(((f1 - f0) * mean) / r.range(7, 11)), 3, 10)
  const at = (j: number, f: number) => add(hub0, scale(sub(anchors[j], hub0), f))
  // hub: a small closed loop of silk on the spokes, then the free zone, then the capture spiral
  const fh = r.range(0.07, 0.12)
  const hubRing = anchors.map((_, j) => node(g, add(at(j, fh), { x: r.tri() * 1.2, y: r.tri() * 1.2 })))
  const X = Array.from({ length: turns }, (_, n) => anchors.map((_, j) => node(g, add(at(j, f0 + (f1 - f0) * ((n + j / K) / turns) ** widen), { x: r.tri() * 1.4, y: r.tri() * 1.4 }))))
  // spokes; an old web has one broken near its anchor, its stub hanging from the rim
  const broken = r.chance(0.2 + 0.75 * age) ? Math.floor(r() * K) : -1
  anchors.forEach((_, j) => {
    const ids = [H, hubRing[j], ...X.map((row) => row[j])]
    for (let i = 1; i < ids.length; i++) link(g, ids[i - 1], ids[i], -0.015)
    if (j === broken) {
      g.threads.push({ ids, hw: SPOKE })
      g.threads.push({ ids: dangle(g, A[j], mix(anchors[j], g.p[ids[ids.length - 1]], r.range(0.3, 0.6)), 4), hw: SPOKE })
    } else {
      link(g, ids[ids.length - 1], A[j], -0.015)
      g.threads.push({ ids: [...ids, A[j]], hw: SPOKE })
    }
  })
  runs(g, [...hubRing, hubRing[0]], () => false, CAPTURE, 0.01)
  // the capture spiral, sagging a little between spokes (two nodes in each segment); no thread across an open side;
  // with age some segments tear mid-span and their ends hang
  const slack = r.range(0.015, 0.04) + 0.06 * age, pTear = 0.03 + 0.2 * age
  const seq: number[] = [], cut = new Set<number>()
  for (let n = 0; n < turns; n++)
    for (let j = 0; j < K; j++) {
      const a = X[n][j], b = j < K - 1 ? X[n][j + 1] : n < turns - 1 ? X[n + 1][0] : -1
      if (b < 0 || gapAfter(j) > 1.9) continue
      if (seq[seq.length - 1] !== a) {
        if (seq.length) cut.add(seq.length)
        seq.push(a)
      }
      if (r.chance(pTear)) cut.add(seq.length + r.int(0, 2))
      seq.push(node(g, mix(g.p[a], g.p[b], 1 / 3)), node(g, mix(g.p[a], g.p[b], 2 / 3)), b)
    }
  if (seq.length > 1) runs(g, seq, (i) => cut.has(i), CAPTURE, slack)
  strays(g, rd, age, r)
  return true
}

const sector = (g: Silk, k: Counter, rd: CounterRead, age: number, web: number, r: Rng) => {
  if (rd.mouth === null) return false
  const R = rd.radius
  const apex0 = add(rd.c, scale(dir(rd.mouth), R * r.range(0.3, 0.55)))
  // spokes fan into the closed back, within 150° of the axis pointing away from the mouth
  const back = rd.mouth + Math.PI
  const cand = rimPoints(rd).filter((p) => Math.abs(Math.atan2(Math.sin(angleOf(sub(p, apex0)) - back), Math.cos(angleOf(sub(p, apex0)) - back))) < 1.3)
  const want = Math.round(clamp(lerp(3, 7, r.range(0.3, 1) * (0.5 + 0.5 * web)), 3, 7))
  const anchors = poisson(cand, Math.max(14, (cand.length * (TAU / BINS) * R) / want) * 0.8, r).slice(0, 7)
  const rel = (p: Pt) => Math.atan2(Math.sin(angleOf(sub(p, apex0)) - back), Math.cos(angleOf(sub(p, apex0)) - back))
  anchors.sort((a, b) => rel(a) - rel(b))
  if (anchors.length < 3) return false
  const K = anchors.length, P = node(g, apex0)
  const A = anchors.map((a) => node(g, a, true))
  const f0 = r.range(0.22, 0.32), f1 = r.range(0.82, 0.92), widen = r.range(1.2, 1.5)
  const turns = clamp(Math.round(((f1 - f0) * R) / r.range(7, 10)), 3, 9)
  const X = Array.from({ length: turns }, (_, n) => anchors.map((a) => node(g, add(mix(apex0, a, f0 + (f1 - f0) * (n / Math.max(1, turns - 1)) ** widen), { x: r.tri() * 1.3, y: r.tri() * 1.3 }))))
  const broken = r.chance(0.15 + 0.6 * age) ? Math.floor(r() * K) : -1
  anchors.forEach((_, j) => {
    const ids = [P, ...X.map((row) => row[j])]
    for (let i = 1; i < ids.length; i++) link(g, ids[i - 1], ids[i], -0.01)
    if (j === broken) g.threads.push({ ids, hw: SPOKE })
    else {
      link(g, ids[ids.length - 1], A[j], -0.01)
      g.threads.push({ ids: [...ids, A[j]], hw: SPOKE })
    }
  })
  // the capture thread runs across the sector and back, turning on the edge spokes
  const slack = r.range(0.02, 0.05) + 0.06 * age, pTear = 0.03 + 0.2 * age
  const path: number[] = []
  X.forEach((row, n) => path.push(...(n % 2 ? row.slice().reverse() : row)))
  const ids: number[] = [path[0]]
  for (let i = 1; i < path.length; i++) ids.push(node(g, mix(g.p[path[i - 1]], g.p[path[i]], 0.5)), path[i])
  runs(g, ids, () => r.chance(pTear), CAPTURE, slack)
  // the signal line: from the apex to the spider's retreat on one lip of the mouth
  const lip = rimAt(rd, rd.mouth + r.sign() * (rd.gap / 2 + 0.05))
  if (lip) g.threads.push({ ids: strand(g, P, node(g, lip, true), 5, r.range(0.04, 0.1)), hw: SPOKE })
  strays(g, rd, age, r)
  return true
}

/** A hammock: 3–4 slack rows slung between the side walls, sagging into a bowl, knitted by short cross threads. */
const sheet = (g: Silk, k: Counter, rd: CounterRead, age: number, r: Rng) => {
  const rows = r.int(3, 4), sheetRows: number[][] = []
  for (let i = 0; i < rows; i++) {
    const dip = -0.15 + 0.5 * (i / (rows - 1)) + r.tri() * 0.05
    const a = rimAt(rd, Math.PI - dip), b = rimAt(rd, dip)
    if (!a || !b || dist(a, b) < rd.radius * 0.9) continue
    const ids = strand(g, node(g, a, true), node(g, b, true), 9, r.range(0.12, 0.22) + 0.1 * age)
    g.threads.push({ ids, hw: CAPTURE })
    sheetRows.push(ids)
  }
  if (sheetRows.length < 2) return false
  // the mesh: each node tied to the row above, straight or slanting; some ties torn
  for (let i = 1; i < sheetRows.length; i++)
    sheetRows[i].slice(1, -1).forEach((id, j) => {
      for (const off of r.chance(0.35) ? [0, r.sign()] : [r.int(-1, 1)]) {
        if (r.chance(0.12 + 0.3 * age)) continue
        const other = sheetRows[i - 1][clamp(j + 1 + off, 1, sheetRows[i - 1].length - 2)]
        g.threads.push({ ids: strand(g, id, other, 1, 0.08), hw: CAPTURE })
      }
    })
  // scaffold lines from the upper rim down to the sheet
  const top = sheetRows[0].slice(1, -1)
  for (let s = r.int(3, 6); s > 0; s--) {
    const up = rimAt(rd, -Math.PI / 2 + r.tri() * 1.1)
    if (up) g.threads.push({ ids: strand(g, node(g, up, true), top[Math.floor(r() * top.length)], 3, 0.01), hw: STRAY })
  }
  strays(g, rd, age, r)
  return true
}

const tangle = (g: Silk, k: Counter, rd: CounterRead, age: number, r: Rng) => {
  const n = r.int(5, 9), knots: number[] = []
  for (let t = 0; t < 40 && knots.length < n; t++) {
    const a = r.range(0, TAU), s = Math.sqrt(r()) * 0.75
    const p = { x: rd.c.x + Math.cos(a) * rd.radius * s, y: rd.c.y - rd.radius * 0.15 + Math.sin(a) * rd.radius * s * 0.8 }
    if (knots.every((q) => dist(g.p[q], p) > rd.radius * 0.22)) knots.push(node(g, p))
  }
  const rim = poisson(rimPoints(rd), rd.radius * 0.35, r)
  // each knot is tied to one or two nearby knots and out to one or two points of the wall (sometimes a far one), so the
  // mesh hangs from the counter instead of balling up in its middle
  const byDist = <T extends { p: Pt }>(q: Pt, xs: T[]) => [...xs].sort((a, b) => dist(a.p, q) - dist(b.p, q))
  const tied = new Set<string>()
  for (const q of knots) {
    const kin = byDist(g.p[q], knots.filter((o) => o !== q).map((o) => ({ p: g.p[o], id: o }))).slice(0, 1 + r.int(0, 1))
    const wall = byDist(g.p[q], rim.map((p) => ({ p, id: -1 }))).slice(0, 3)
    const walls = r.chance(0.4) && rim.length ? [wall[0], { p: rim[Math.floor(r() * rim.length)], id: -1 }] : wall.slice(0, 1 + r.int(0, 1))
    for (const o of [...kin, ...walls]) {
      const key = o.id < 0 ? '' : [q, o.id].sort().join()
      if (key && tied.has(key)) continue
      tied.add(key)
      g.threads.push({ ids: strand(g, q, o.id < 0 ? node(g, o.p, true) : o.id, 2, 0.02 + 0.06 * age), hw: STRAY })
    }
  }
  // gumfoot lines: taut to the floor of the counter, a sticky droplet near the bottom; old ones snapped
  for (let s = r.int(2, 4); s > 0; s--) {
    const q = knots[Math.floor(r() * knots.length)], foot = rimAt(rd, Math.PI / 2 + r.tri() * 0.7)
    if (!foot || foot.y < g.p[q].y) continue
    const snapped = r.chance(0.15 + 0.5 * age)
    const ids = snapped ? dangle(g, q, mix(g.p[q], foot, r.range(0.4, 0.7)), 4) : strand(g, q, node(g, foot, true), 4, 0)
    g.threads.push({ ids, hw: STRAY })
    g.dew.push({ at: ids[ids.length - 2], r: r.range(1.4, 2.2) })
  }
  strays(g, rd, age, r)
  return knots.length >= 3
}

const lone = (g: Silk, rd: CounterRead, age: number, r: Rng) => {
  const rim = rimPoints(rd)
  if (rim.length < 4) return false
  // the pair that bridges the counter most nearly level, above its floor (a chord along the floor would just lie on it)
  const pairs = rim
    .flatMap((a, i) => rim.slice(i + 1).map((b) => ({ a, b, s: Math.abs(b.x - a.x) - 0.6 * Math.abs(b.y - a.y) })))
    .filter((p) => (p.a.y + p.b.y) / 2 < rd.c.y + 0.1 * rd.radius && p.s > 0.6 * rd.radius)
    .sort((p, q) => q.s - p.s)
  if (!pairs.length) {
    // nothing to bridge: a dragline hangs from the highest anchor with a drop at its end
    const top = rim.reduce((p, q) => (q.y < p.y ? q : p))
    const ids = dangle(g, node(g, top, true), add(top, { x: r.tri() * 0.15 * rd.radius, y: rd.radius * r.range(0.5, 0.9) }), 8)
    g.threads.push({ ids, hw: STRAY })
    const rr = r.range(1.8, 3)
    g.mass[ids[ids.length - 1]] = 1 + rr * 1.5
    g.dew.push({ at: ids[ids.length - 1], r: rr })
    return true
  }
  const { a, b } = pairs[Math.floor(r() * Math.min(4, pairs.length))]
  const A = node(g, a, true)
  const ids = r.chance(0.3 * age) ? dangle(g, A, mix(a, b, r.range(0.35, 0.6)), 8) : strand(g, A, node(g, b, true), 12, r.range(0.01, 0.05) + 0.06 * age)
  g.threads.push({ ids, hw: STRAY })
  if (r.chance(0.65))
    ids.slice(1, -1).forEach((id) => {
      if (!r.chance(0.4)) return
      const rr = r.range(1.2, 2.8)
      g.mass[id] = 1 + rr * 1.5
      g.dew.push({ at: id, r: rr })
    })
  return true
}

/**
 * Nothing is spun in mid-air: a thread end must be fastened on ink (a pinned node), or lie on another thread of the web,
 * or the thread hangs whole from ink by its other end. Loose ends are trimmed back to their last junction (a torn span
 * goes whole), then every piece not reaching ink is dropped, and the dew on what went with it.
 */
const prune = (g: Silk) => {
  let threads = g.threads
  for (let changed = true; changed; ) {
    changed = false
    const uses = new Map<number, number>()
    for (const t of threads) for (const id of new Set(t.ids)) uses.set(id, (uses.get(id) ?? 0) + 1)
    const held = (id: number) => g.pin[id] || (uses.get(id) ?? 0) > 1
    threads = threads.flatMap((t) => {
      let { ids } = t
      const a = held(ids[0]), b = held(ids[ids.length - 1])
      if ((a && b) || (g.pin[ids[0]] && !b) || (g.pin[ids[ids.length - 1]] && !a)) return [t]
      if (!a) ids = ids.slice(ids.findIndex(held))
      if (!b) ids = ids.slice(0, ids.length - ids.slice().reverse().findIndex(held))
      changed = true
      return ids.length > 1 && ids.findIndex(held) >= 0 ? [{ ...t, ids }] : []
    })
  }
  // whole pieces (threads joined at shared nodes) that touch no ink fall
  const root = new Map<number, number>()
  const find = (x: number): number => (root.get(x) ?? x) === x ? x : find(root.get(x)!)
  for (const t of threads) for (const id of t.ids) root.set(find(id), find(t.ids[0]))
  const fastened = new Set(threads.flatMap((t) => t.ids.filter((id) => g.pin[id]).map(find)))
  g.threads = threads.filter((t) => fastened.has(find(t.ids[0])))
  const kept = new Set(g.threads.flatMap((t) => t.ids))
  g.dew = g.dew.filter((d) => kept.has(d.at))
  return { find }
}

/** The smallest arc (radians) that holds every direction from `c` to `pts`. */
const extent = (c: Pt, pts: Pt[]) => {
  const a = pts.map((p) => angleOf(sub(p, c))).sort((x, y) => x - y)
  return a.length < 2 ? 0 : TAU - Math.max(...a.map((v, i) => (i ? v - a[i - 1] : v + TAU - a[a.length - 1])))
}

/**
 * The web holds: its main piece (the one with the most threads) is fastened on ink at enough distinct points, spread
 * wide enough: an orb on ≥ 3 over ≥ 180° (seen from its hub), a sector on ≥ 2 on both walls, a sheet or tangle on ≥ 3,
 * a strand on 1.
 */
const holds = (g: Silk, kind: Species, find: (x: number) => number) => {
  if (!g.threads.length) return false
  const size = new Map<number, number>()
  for (const t of g.threads) size.set(find(t.ids[0]), (size.get(find(t.ids[0])) ?? 0) + 1)
  const main = [...size].sort((a, b) => b[1] - a[1])[0][0]
  const ids = [...new Set(g.threads.filter((t) => find(t.ids[0]) === main).flatMap((t) => t.ids))]
  const anchors = ids.filter((id) => g.pin[id]).map((id) => g.p[id]).filter((p, i, all) => all.findIndex((q) => dist(p, q) < 2) === i)
  const free = ids.filter((id) => !g.pin[id]).map((id) => g.p[id])
  const c = free.length ? scale(free.reduce((s, p) => add(s, p), { x: 0, y: 0 }), 1 / free.length) : anchors[0]
  return kind === 'orb' ? anchors.length >= 3 && extent(c, anchors) >= Math.PI + 0.1
    : kind === 'sector' ? anchors.length >= 2 && extent(c, anchors) >= 0.9
    : kind === 'sheet' || kind === 'tangle' ? anchors.length >= 3
    : anchors.length >= 1
}

/** What a web becomes when its counter cannot hold it. */
const FALLBACK: Record<Species, Species[]> = { orb: ['orb', 'sector', 'strand'], sector: ['sector', 'strand'], sheet: ['sheet', 'strand'], tangle: ['tangle', 'strand'], strand: ['strand'], none: [] }

/**
 * Spin the web of counter `k` into `out` and return its species (after any downgrade). `age` (0 fresh … 1 old) sets
 * slack, sag and decay; `fld`/`skip`: the counter field keeps the silk out of the letter's other counters (anchors stay put).
 */
export const spin = (out: { ribbons: Ribbon[]; blobs: Blob[] }, k: Counter, rd: CounterRead, r: Rng, letter: number, web: number, age: number, fld?: Field, skip = -1, avoid?: Species, pref?: number): Species => {
  for (const kind of FALLBACK[speciesFor(rd, r.fork('species'), avoid, pref)]) {
    const g = graph(), gr = r.fork(kind)
    const ok = kind === 'orb' ? orb(g, k, rd, age, web, gr) : kind === 'sector' ? sector(g, k, rd, age, web, gr) : kind === 'sheet' ? sheet(g, k, rd, age, gr) : kind === 'tangle' ? tangle(g, k, rd, age, gr) : lone(g, rd, age, gr)
    if (!ok) continue
    const { find } = prune(g)
    if (!holds(g, kind, find)) continue
    relax(g, rd, rd.radius * lerp(0.0012, 0.0035, age))
    const p = fld ? repel(g.p, fld, { skip, weight: (_, i) => (g.pin[i] ? 0 : 1) }) : g.p
    for (const t of g.threads) out.ribbons.push({ pts: t.ids.map((i) => p[i]), hw: t.ids.map(() => t.hw), level: 3, kind: 'thread', letter, web: true, silk: kind })
    for (const d of g.dew) out.blobs.push({ poly: circle(add(p[d.at], { x: 0, y: d.r * 0.55 }), d.r, 12), level: 3, kind: 'bulb', letter, web: true })
    return kind
  }
  return 'none'
}
