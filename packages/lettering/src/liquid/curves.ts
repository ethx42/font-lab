import type { Contour, Pt, Seg } from '@lab/engine'

const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y })
const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
const mul = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k })
const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y
const len = (a: Pt) => Math.hypot(a.x, a.y)
const unit = (a: Pt): Pt => ((l) => (l > 1e-9 ? mul(a, 1 / l) : { x: 1, y: 0 }))(len(a))

type Cubic = [Pt, Pt, Pt, Pt]
const at = ([p, a, b, q]: Cubic, t: number): Pt => {
  const m = 1 - t
  return add(add(mul(p, m * m * m), mul(a, 3 * m * m * t)), add(mul(b, 3 * m * t * t), mul(q, t * t * t)))
}

/** The cubic between two samples with its end tangents given, handles by least squares (Schneider). */
const solve = (S: Pt[], u: number[], t1: Pt, t2: Pt): Cubic => {
  const p = S[0], q = S[S.length - 1], chord = len(sub(q, p))
  let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0
  u.forEach((t, i) => {
    const m = 1 - t, b0 = m * m * m, b1 = 3 * t * m * m, b2 = 3 * t * t * m, b3 = t * t * t
    const a = mul(t1, b1), b = mul(t2, b2), r = sub(S[i], add(mul(p, b0 + b1), mul(q, b2 + b3)))
    c00 += dot(a, a), (c01 += dot(a, b)), (c11 += dot(b, b)), (x0 += dot(a, r)), (x1 += dot(b, r))
  })
  const det = c00 * c11 - c01 * c01, h1 = (x0 * c11 - x1 * c01) / det, h2 = (c00 * x1 - c01 * x0) / det
  const ok = Math.abs(det) > 1e-9 && h1 > chord * 0.02 && h2 > chord * 0.02 && h1 < chord * 1.5 && h2 < chord * 1.5
  return [p, add(p, mul(t1, ok ? h1 : chord / 3)), add(q, mul(t2, ok ? h2 : chord / 3)), q]
}

const fitRun = (S: Pt[], t1: Pt, t2: Pt, tol: number): Seg[] => {
  if (S.length === 2) return [{ kind: 'L', p0: S[0], p1: S[1] }]
  const along = S.reduce<number[]>((a, p, i) => (a.push(i ? a[i - 1] + len(sub(p, S[i - 1])) : 0), a), []), total = along[along.length - 1] || 1
  let u = along.map((v) => v / total), worst = 0, split = S.length >> 1
  for (let round = 0; round < 5; round++) {
    const c = solve(S, u, t1, t2)
    worst = 0
    for (let i = 1; i < S.length - 1; i++) {
      const e = len(sub(at(c, u[i]), S[i]))
      if (e > worst) (worst = e), (split = i)
    }
    if (worst <= tol) return [{ kind: 'C', p0: c[0], c1: c[1], c2: c[2], p1: c[3] }]
    if (worst > tol * 6) break
    // slide each sample to its nearest point of the curve (one Newton step)
    u = u.map((t, i) => {
      if (!i || i === S.length - 1) return t
      const d = 1e-3, p = at(c, t), v = mul(sub(at(c, Math.min(1, t + d)), at(c, Math.max(0, t - d))), 1 / (Math.min(1, t + d) - Math.max(0, t - d))), n = dot(v, v)
      return n > 1e-9 ? Math.min(1, Math.max(0, t - dot(sub(p, S[i]), v) / n)) : t
    })
  }
  const k = Math.min(3, split, S.length - 1 - split), t = unit(sub(S[split + k], S[split - k]))
  return [...fitRun(S.slice(0, split + 1), t1, mul(t, -1), tol), ...fitRun(S.slice(split), t, t2, tol)]
}

/** Distance along the outline over which a turn is read: shorter than any real tip, longer than the trace's step. */
const REACH = 7
const CORNER = Math.cos((50 * Math.PI) / 180)

/** A closed traced outline as few curves: within `tol` units of every sample, smooth except where the drawing has a tip. */
export const fitContour = (poly: Pt[], tol = 1.2): Contour => {
  // samples closer than this say nothing a font unit can hold
  const S: Pt[] = []
  for (const p of poly) if (!S.length || !(len(sub(p, S[S.length - 1])) < 1.5)) S.push(p)
  while (S.length > 1 && len(sub(S[0], S[S.length - 1])) < 1.5) S.pop()
  const n = S.length
  if (n < 3) return []
  const reach = (i: number, dir: 1 | -1) => {
    let j = i, run = 0
    for (let k = 0; k < n >> 2 && run < REACH; k++) {
      const next = (j + dir + n) % n
      run += len(sub(S[next], S[j]))
      j = next
    }
    return S[j]
  }
  const turn = S.map((p, i) => dot(unit(sub(p, reach(i, -1))), unit(sub(reach(i, 1), p))))
  const corner = turn.map((t, i) => t < CORNER && turn[(i + n - 1) % n] >= t && turn[(i + 1) % n] > t)
  // cut at the tips and at the extremes, where a type designer puts points
  const cuts = new Set(corner.flatMap((c, i) => (c ? [i] : [])))
  const far = (i: number) => { for (const c of cuts) if (!(len(sub(S[c], S[i])) > REACH * 2)) return false; return true }
  for (let i = 0; i < n; i++) {
    const a = S[(i + n - 1) % n], b = S[(i + 1) % n], p = S[i]
    if (((p.x - a.x) * (b.x - p.x) <= 0 && Math.abs(b.y - a.y) > Math.abs(b.x - a.x)) || ((p.y - a.y) * (b.y - p.y) <= 0 && Math.abs(b.x - a.x) > Math.abs(b.y - a.y))) if (far(i)) cuts.add(i)
  }
  if (!cuts.size) cuts.add(0)
  const order = [...cuts].sort((a, b) => a - b)
  const smooth = (i: number) => unit(sub(S[(i + 2) % n], S[(i + n - 2) % n]))
  return order.flatMap((from, k) => {
    const to = order[(k + 1) % order.length], count = ((to - from + n) % n) || n
    const run = Array.from({ length: count + 1 }, (_, i) => S[(from + i) % n])
    const t1 = corner[from] ? unit(sub(run[Math.min(2, count)], run[0])) : smooth(from)
    const t2 = corner[to] ? unit(sub(run[Math.max(0, count - 2)], run[count])) : mul(smooth(to), -1)
    return fitRun(run, t1, t2, tol)
  })
}
