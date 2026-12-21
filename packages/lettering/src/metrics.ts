/**
 * Quality metrics against analysis §8, measured on a composed scene (canvas px, converted back to em units):
 * the longest stroke-edge run that stays within 1 u of its chord, per ribbon kind, as a fraction of the cap height
 * (the Espina organicity rule: a ribbon never wider than 10 u is a hair, taut by nature and exempt; the hairline
 * tails of thicker ribbons count), and the thick-to-hair ratio.
 */
import { type Pt, add, perp, scale, tangents } from './geom'
import { CAP } from './organic/skeletons'
import type { Scene } from './types'

/** Longest run of a polyline that stays within `tol` of its chord. */
export const longestStraight = (p: Pt[], tol: number) => {
  let best = 0
  for (let i = 0; i < p.length - 1; ) {
    let j = i + 1
    for (; j < p.length; j++) {
      const a = p[i], b = p[j], L = Math.hypot(b.x - a.x, b.y - a.y)
      if (L < 1e-9) continue
      let ok = true
      for (let k = i + 1; k < j && ok; k++) ok = Math.abs((p[k].x - a.x) * (b.y - a.y) - (p[k].y - a.y) * (b.x - a.x)) / L <= tol
      if (!ok) break
    }
    best = Math.max(best, Math.hypot(p[j - 1].x - p[i].x, p[j - 1].y - p[i].y))
    i = Math.max(i + 1, j - 1)
  }
  return best
}

/** Longest straight run along either edge of a stroke, scanned both ways (the greedy scan depends on direction). */
export const edgeStraight = (pts: Pt[], hw: number[], tol: number) => {
  const t = tangents(pts)
  return Math.max(...[1, -1].flatMap((side) => {
    const edge = pts.map((p, i) => add(p, scale(perp(t[i]), side * hw[i])))
    return [longestStraight(edge, tol), longestStraight(edge.slice().reverse(), tol)]
  }))
}

export const straightness = (scene: Scene, kinds = ['bone', 'whip', 'branch', 'thorn', 'connector', 'drip']) => {
  const u = scene.unit
  const out: Record<string, number> = {}
  for (const r of scene.ribbons) {
    if (!kinds.includes(r.kind) || Math.max(...r.hw) < 5 * u) continue
    const t = tangents(r.pts)
    for (const side of [1, -1]) {
      const edge = r.pts.map((p, i) => add(p, scale(perp(t[i]), side * r.hw[i])))
      out[r.kind] = Math.max(out[r.kind] ?? 0, longestStraight(edge, u) / (CAP * u))
    }
  }
  return { ...out, max: Math.max(0, ...Object.values(out)) }
}

export const thickToHair = (scene: Scene) => {
  const thick = Math.max(0, ...scene.ribbons.filter((r) => r.level === 0).flatMap((r) => r.hw))
  const hairs = scene.ribbons.filter((r) => r.level === 3).flatMap((r) => r.hw).sort((a, b) => a - b)
  return hairs.length ? thick / hairs[Math.floor(hairs.length / 2)] : Infinity
}

/**
 * How each grown web (letter × species) holds in the finished scene: `anchors`, the distinct points where the threads
 * of its main piece (the one with most threads) end on ink, inside a stroke that is not silk; `held`, every thread end
 * on ink (strays and hanging strands too); `loose`, thread ends
 * left in the air (a thread hanging whole from ink by its other end is allowed); `floating`, threads in pieces that
 * reach no ink; `extent`, the smallest arc (radians) holding every anchor, seen from the main piece's centre.
 */
export const webSupport = (scene: Scene) => {
  const C = 24, cells = new Map<string, [Pt, Pt, number, number][]>()
  for (const r of scene.ribbons) {
    if (r.web) continue
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], h = Math.max(r.hw[i - 1], r.hw[i])
      for (let gx = Math.floor((Math.min(a.x, b.x) - h) / C); gx <= Math.floor((Math.max(a.x, b.x) + h) / C); gx++)
        for (let gy = Math.floor((Math.min(a.y, b.y) - h) / C); gy <= Math.floor((Math.max(a.y, b.y) + h) / C); gy++) {
          const k = `${gx},${gy}`
          cells.get(k)?.push([a, b, r.hw[i - 1], r.hw[i]]) ?? cells.set(k, [[a, b, r.hw[i - 1], r.hw[i]]])
        }
    }
  }
  const onInk = (p: Pt) =>
    (cells.get(`${Math.floor(p.x / C)},${Math.floor(p.y / C)}`) ?? []).some(([a, b, h0, h1]) => {
      const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy
      const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) < h0 + (h1 - h0) * t
    })
  const webs = new Map<string, Scene['ribbons']>()
  for (const r of scene.ribbons) if (r.silk) webs.get(`${r.letter}:${r.silk}`)?.push(r) ?? webs.set(`${r.letter}:${r.silk}`, [r])
  return [...webs].map(([key, th]) => {
    const keyOf = (p: Pt) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`
    const at = new Map<string, Set<number>>()
    th.forEach((t, j) => t.pts.forEach((p) => at.get(keyOf(p))?.add(j) ?? at.set(keyOf(p), new Set([j]))))
    const touches = (p: Pt, j: number) => [...(at.get(keyOf(p)) ?? [])].some((o) => o !== j)
    const ends = th.map((t, j) => [t.pts[0], t.pts[t.pts.length - 1]].map((p) => ({ p, ink: onInk(p), held: touches(p, j) })))
    const loose = ends.flatMap(([a, b]) => [a, b].filter((e, i) => !e.ink && !e.held && !(i ? a : b).ink).map((e) => e.p))
    // pieces: threads joined where they share a point
    const root = th.map((_, j) => j)
    const find = (x: number): number => (root[x] === x ? x : (root[x] = find(root[x])))
    for (const js of at.values()) [...js].forEach((j, _, all) => (root[find(j)] = find(all[0])))
    const fastened = new Set(th.map((_, j) => j).filter((j) => ends[j].some((e) => e.ink)).map(find))
    const size = new Map<number, number>()
    th.forEach((_, j) => size.set(find(j), (size.get(find(j)) ?? 0) + 1))
    const main = [...size].sort((a, b) => b[1] - a[1])[0][0]
    const mine = th.map((_, j) => j).filter((j) => find(j) === main)
    const anchors = mine.flatMap((j) => ends[j].filter((e) => e.ink).map((e) => e.p)).filter((p, i, all) => all.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < 2) === i)
    const pts = mine.flatMap((j) => th[j].pts)
    const c = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length }
    const ang = anchors.map((p) => Math.atan2(p.y - c.y, p.x - c.x)).sort((a, b) => a - b)
    const extent = ang.length < 2 ? 0 : 2 * Math.PI - Math.max(...ang.map((v, i) => (i ? v - ang[i - 1] : v + 2 * Math.PI - ang[ang.length - 1])))
    const [letter, kind] = key.split(':')
    const held = ends.flat().filter((e) => e.ink).map((e) => e.p).filter((p, i, all) => all.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < 2) === i)
    return { letter: +letter, kind, threads: th.length, anchors, held, loose, floating: th.filter((_, j) => !fastened.has(find(j))).length, extent }
  })
}
