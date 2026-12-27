import { type Contour, type Pt, type Seg, add, cross, cubicAt, deg, dot, len, mul, rad, sub } from './geometry'

/** What a curve does that nobody drew: it bends back for a moment, folds to a point, or turns at a join meant to be smooth. */
export type Unfair = { id: 'dent' | 'cusp' | 'kink' | 'point'; at: Pt; contour: number; seg: number; /** degrees it turns there */ size: number }

/** A join that turns less than this is smooth; past `corner` somebody meant it. */
export const FAIR = { kink: 1, corner: 14, dent: 1.5, wave: 25, cusp: 45, tip: 2 } as const
const STEPS = 48

const velocity = (s: Extract<Seg, { kind: 'C' }>, t: number): Pt => {
  const u = 1 - t, a = 3 * u * u, b = 6 * u * t, c = 3 * t * t
  return { x: a * (s.c1.x - s.p0.x) + b * (s.c2.x - s.c1.x) + c * (s.p1.x - s.c2.x), y: a * (s.c1.y - s.p0.y) + b * (s.c2.y - s.c1.y) + c * (s.p1.y - s.c2.y) }
}
const turnOf = (a: Pt, b: Pt) => deg(Math.atan2(cross(a, b), dot(a, b)))

type Step = { turn: number; run: number; at: Pt; seg: number; join?: boolean }
/** The turning of a contour, piece by piece, joins included. */
const steps = (c: Contour): Step[] => {
  const live = c.map((s, seg) => ({ s, seg })).filter(({ s }) => len(sub(s.p1, s.p0)) > 0.01 || (s.kind === 'C' && len(sub(s.c1, s.p0)) > 0.01))
  const runs = live.map(({ s, seg }) => {
    if (s.kind === 'L') return { seg, dirs: [sub(s.p1, s.p0)], at: [s.p0], run: [len(sub(s.p1, s.p0))] }
    const ts = Array.from({ length: STEPS + 1 }, (_, i) => Math.min(1 - 1e-4, Math.max(1e-4, i / STEPS))), dirs = ts.map((t) => velocity(s, t))
    return { seg, dirs, at: dirs.map((_, i) => (i < STEPS / 2 ? s.p0 : s.p1)), run: dirs.map((d) => len(d) / STEPS) }
  })
  return runs.flatMap((r, i) => {
    const before = runs[(i - 1 + runs.length) % runs.length], join: Step = { turn: turnOf(before.dirs[before.dirs.length - 1], r.dirs[0]), run: 0, at: r.at[0], seg: r.seg, join: true }
    return [join, ...r.dirs.slice(1).map((d, k): Step => ({ turn: turnOf(r.dirs[k], d), run: (r.run[k] + r.run[k + 1]) / 2, at: r.at[k + 1], seg: r.seg }))]
  })
}

/** The outline as a line of points, to see what is ink. */
const lineOf = (c: Contour): Pt[] => c.flatMap((s) => (s.kind === 'L' ? [s.p0] : Array.from({ length: 16 }, (_, i) => cubicAt(s.p0, s.c1, s.c2, s.p1, i / 16))))
const inked = (lines: Pt[][], p: Pt) => lines.reduce((w, l) => l.reduce((v, a, i) => { const b = l[(i + 1) % l.length]; return a.y <= p.y === b.y <= p.y ? v : v + (cross(sub(b, a), sub(p, a)) > 0 === b.y > a.y ? Math.sign(b.y - a.y) : 0) }, w), 0) !== 0
/** Is any paper beside this point? What two strokes cover, or the loop a wide pen leaves inside its own ink, nobody sees. */
const RING = Array.from({ length: 12 }, (_, i) => ({ x: 2 * Math.cos((i * Math.PI) / 6 + 0.1), y: 2 * Math.sin((i * Math.PI) / 6 + 0.1) }))
const seen = (lines: Pt[][], p: Pt) => RING.some((r) => !inked(lines, add(p, r)))

/** Where a contour crosses itself in sight: the pen is wider than the curve, and the counter ends in a point. `size` is the angle it lacks to be flat. */
const points = (cs: Contour[], lines: Pt[][]): Unfair[] => cs.flatMap((c, contour) => {
  const l = c.flatMap((s, seg) => lineOf([s]).map((p) => ({ p, seg }))), out: Unfair[] = [], n = l.length
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue
    const a = l[i].p, b = l[i + 1].p, d = l[j].p, e = l[(j + 1) % n].p
    if (Math.max(a.x, b.x) < Math.min(d.x, e.x) || Math.max(d.x, e.x) < Math.min(a.x, b.x) || Math.max(a.y, b.y) < Math.min(d.y, e.y) || Math.max(d.y, e.y) < Math.min(a.y, b.y)) continue
    const u = sub(b, a), v = sub(e, d), den = cross(u, v), t = cross(sub(d, a), v) / den, w = cross(sub(d, a), u) / den
    if (!den || t < 0 || t > 1 || w < 0 || w > 1) continue
    const at = add(a, mul(u, t))
    // a letter that crosses itself on purpose, as &, leaves paper inside the loop; the loop of a pen too wide is all ink
    const loop = l.slice(i + 1, j + 1), rest = [...l.slice(j + 1), ...l.slice(0, i + 1)], short = loop.length < rest.length ? loop : rest
    // beside the crossing itself there is always paper, farther along the sharper it is
    const near = 1 + 2 / Math.max(0.05, Math.abs(Math.sin(rad(turnOf(u, v)) / 2)))
    if (short.some((q) => len(sub(q.p, at)) > near && seen(lines, q.p)) || out.some((o) => len(sub(o.at, at)) < 5)) continue
    if (seen(lines, at)) out.push({ id: 'point', at, contour, seg: l[i].seg, size: Math.abs(turnOf(u, v)) })
  }
  return out
})

/** Dents, folds, points and near-smooth joins that can be seen in an outline. It reads the curves themselves, so no kind of join is left out. */
export const unfairness = (cs: Contour[]): Unfair[] => { const lines = cs.map(lineOf); return [...bends(cs).filter((u) => seen(lines, u.at)), ...points(cs, lines)] }

const bends = (cs: Contour[]): Unfair[] => cs.flatMap((c, contour) => {
  const all = steps(c), out: Unfair[] = [], isCorner = (s: Step) => !!s.join && Math.abs(s.turn) >= FAIR.corner
  for (const s of all) if (s.join && Math.abs(s.turn) > FAIR.kink && !isCorner(s)) out.push({ id: 'kink', at: s.at, contour, seg: s.seg, size: Math.abs(s.turn) })
  // a fold: a lot of turning inside one curve in almost no length
  all.forEach((s, i) => {
    if (s.join || s.run > FAIR.tip) return
    let turn = 0, run = 0
    for (let k = i; k < all.length && !all[k].join && run + all[k].run <= FAIR.tip; k++) (turn += all[k].turn), (run += all[k].run)
    const last = out[out.length - 1]
    if (Math.abs(turn) > FAIR.cusp && !(last?.id === 'cusp' && last.seg === s.seg)) out.push({ id: 'cusp', at: s.at, contour, seg: s.seg, size: Math.abs(turn) })
  })
  // lobes of one sign between corners; a small one between two of the other sign is a dent
  const first = all.findIndex(isCorner), ring = first < 0, turned = ring ? all : [...all.slice(first), ...all.slice(0, first)]
  const smooth: Step[][] = [[]]
  for (const s of turned) isCorner(s) ? smooth.push([]) : smooth[smooth.length - 1].push(s)
  for (const run of smooth) {
    const lobes: { turn: number; at: Pt; seg: number; peak: number }[] = []
    for (const s of run) {
      if (Math.abs(s.turn) < 1e-3) continue
      const last = lobes[lobes.length - 1]
      if (last && Math.sign(last.turn) === Math.sign(s.turn)) { last.turn += s.turn; if (Math.abs(s.turn) > last.peak) (last.peak = Math.abs(s.turn)), (last.at = s.at), (last.seg = s.seg) }
      else lobes.push({ turn: s.turn, at: s.at, seg: s.seg, peak: Math.abs(s.turn) })
    }
    if (ring && lobes.length > 1 && Math.sign(lobes[0].turn) === Math.sign(lobes[lobes.length - 1].turn)) lobes[0].turn += lobes.pop()!.turn
    lobes.forEach((l, i) => {
      const a = lobes[ring ? (i - 1 + lobes.length) % lobes.length : i - 1], b = lobes[ring ? (i + 1) % lobes.length : i + 1], t = Math.abs(l.turn)
      if (a && b && t > FAIR.dent && t < FAIR.wave && t <= Math.max(Math.abs(a.turn), Math.abs(b.turn))) out.push({ id: 'dent', at: l.at, contour, seg: l.seg, size: t })
    })
  }
  return out
})
