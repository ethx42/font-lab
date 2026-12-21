import type { Contour, Seg } from '../../geometry'
import { type F, type Spec, type Prim, type Site, type Whip, type Web, type Nest, type Silk, type Sigil, type Drip, type Counter, pt, mix } from './organism'
import { rnd } from './brush'
import { sideBearing } from '../../build'
import type { N2, Skel, Stroke } from './skeletons'

/**
 * Auto-dresser: turns a normalized skeleton into a full organism spec. Every decision comes from the glyph
 * name, the variant seed and the normalized geometry (never from params), so topology stays fixed across
 * masters: exits whip outward, limbs grow away from the centre, joints get knuckles and corner webs,
 * horizontals drip, counters hold spider webs, and a few glyphs carry a sigil.
 */
const L = 1 as const, R = -1 as const
type V = { x: number; y: number }
const v = ([x, y]: N2, a: number): V => ({ x: x * a, y })
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y })
const nrm = (a: V): V => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l } }
const cross = (a: V, b: V) => a.x * b.y - a.y * b.x
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y

/** Arc-length table of a normalized polyline (aspect-corrected), for u ↔ point lookups. */
const table = (ps: V[]) => {
  const cum = [0]
  for (let i = 1; i < ps.length; i++) cum.push(cum[i - 1] + Math.hypot(ps[i].x - ps[i - 1].x, ps[i].y - ps[i - 1].y))
  const Lt = cum[cum.length - 1] || 1
  const at = (u: number) => {
    const s = Math.min(1, Math.max(0, u)) * Lt
    let i = 0
    while (i < ps.length - 2 && cum[i + 1] < s) i++
    const t = (s - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i])
    return { p: { x: ps[i].x + (ps[i + 1].x - ps[i].x) * t, y: ps[i].y + (ps[i + 1].y - ps[i].y) * t }, t: nrm(sub(ps[i + 1], ps[i])) }
  }
  const near = (q: V) => {
    let best = { d: Infinity, u: 0 }
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[i], b = ps[i + 1], ab = sub(b, a), l2 = dot(ab, ab) || 1
      const t = Math.max(0, Math.min(1, dot(sub(q, a), ab) / l2))
      const d = Math.hypot(a.x + ab.x * t - q.x, a.y + ab.y * t - q.y)
      if (d < best.d) best = { d, u: (cum[i] + t * (cum[i + 1] - cum[i])) / Lt }
    }
    return best
  }
  return { L: Lt, at, near }
}

export const dress = (f: F, name: string, sk: Skel): Spec => {
  const h = f.ch, x1 = f.w(sk.w), sx = f.W * 0.55, inner = x1 - 2 * sx
  const seed = f.v.seed, r = (k: string) => rnd(`${name}|${seed}|${k}`)
  const A = (sk.w - 90) / 700
  const X = (nx: number) => sx + nx * inner
  const all = sk.s.flatMap((s) => s.p.map((p) => v(p, A)))
  const C = { x: all.reduce((s, p) => s + p.x, 0) / all.length, y: all.reduce((s, p) => s + p.y, 0) / all.length }
  const tabs = sk.s.map((s) => table(s.p.map((p) => v(p, A))))
  const outward = (p: V, t: V, key: string) => Math.sign(cross(t, sub(p, C))) || (r(key) < 0.5 ? 1 : -1)

  // junctions: an end that lands on (or near) another stroke
  type J = { i: number; e: 0 | 1; j: number; uj: number }
  const joins: J[] = []
  sk.s.forEach((s, i) => ([0, 1] as const).forEach((e) => {
    const q = v(s.p[e ? s.p.length - 1 : 0], A)
    let best: J & { d: number } | null = null
    tabs.forEach((tb, j) => {
      if (j === i) return
      const { d, u } = tb.near(q)
      if (d < 0.07 && (!best || d < best.d)) best = { i, e, j, uj: u, d }
    })
    if (best) joins.push(best)
  }))

  const prims: Prim[] = sk.s.map((s, i) => {
    const tb = tabs[i], key = `s${i}`, Ls = tb.L
    // sinuous skeleton: interior points sway alternately across the stroke
    const sway = r(key + 'sw') < 0.5 ? 1 : -1
    const ps = s.p.length === 2 ? [s.p[0], [mix(s.p[0][0], s.p[1][0], 1 / 3), mix(s.p[0][1], s.p[1][1], 1 / 3)] as N2, [mix(s.p[0][0], s.p[1][0], 2 / 3), mix(s.p[0][1], s.p[1][1], 2 / 3)] as N2, s.p[1]] : s.p
    const pts = ps.map((p, k) => {
      if (k === 0 || k === ps.length - 1) return pt(X(p[0]), p[1] * h)
      const a = v(ps[k - 1], A), b = v(ps[k + 1], A), t = nrm(sub(b, a)), o = (k % 2 ? 1 : -1) * sway * 0.032 * Math.min(1, Ls)
      return pt(X(p[0] - (t.y * o) / A), (p[1] + t.x * o) * h)
    })
    const ends = ([0, 1] as const).map((e): Whip | null => {
      const c = s.x?.[e] ?? 0
      if (!c) return null
      const q = v(s.p[e ? s.p.length - 1 : 0], A), q2 = v(s.p[e ? s.p.length - 2 : 1], A), t = nrm(sub(q, q2))
      const sg = outward(q, t, `${key}e${e}`), upper = q.y > C.y, k = `${key}w${e}`
      const len = c === 2 ? (upper ? mix(0.7, 0.8, r(k + 'l')) : mix(0.55, 0.62, r(k + 'l'))) : mix(0.3, 0.38, r(k + 'l'))
      const recurve = c === 2 && upper && r(k + 'rc') < 0.25
      const tip = c === 2 ? (upper ? (r(k + 't') < 0.5 ? 'fork' : undefined) : r(k + 't') < 0.7 ? 'claw' : undefined) : r(k + 't') < 0.3 ? 'claw' : undefined
      return {
        len, turns: [0.6, 0.9, 1.0].map((x, n) => sg * x * mix(0.85, 1.15, r(`${k}${n}`))), hook: recurve ? -sg : sg,
        ...(tip ? { tip } : {}), ...(c === 2 && r(k + 's') < 0.35 ? { s: 0.6 } : {}),
      }
    }) as [Whip | null, Whip | null]
    // knuckles where other strokes join this one, else one in the middle of a long stroke
    const jn = joins.filter((jj) => jj.j === i).map((jj) => jj.uj).filter((u) => u > 0.1 && u < 0.9)
    const nodes = [...jn, ...(jn.length ? [] : Ls > 0.45 ? [mix(0.4, 0.6, r(key + 'n'))] : [])].sort((a, b) => a - b)
      .filter((u, k, a) => k === 0 || u - a[k - 1] > 0.15).slice(0, 3)
    const sites: Site[] = []
    const side = (u: number) => (outward(tb.at(u).p, tb.at(u).t, `${key}sd${u}`) > 0 ? L : R)
    if (Ls > 0.45) {
      const u = nodes.length ? nodes[Math.floor(r(key + 'tu') * nodes.length)] : 0.5, a = mix(60, 72, r(key + 'ta')), l = mix(0.12, 0.16, r(key + 'tl'))
      sites.push({ u, side: L, ang: a, len: l, lv: 1 }, { u, side: R, ang: a, len: l, lv: 1 })
    }
    const nb = Ls > 0.9 ? 2 : Ls > 0.3 ? 1 : 0
    const us = nb === 2 ? [mix(0.2, 0.4, r(key + 'u0')), mix(0.6, 0.8, r(key + 'u1'))] : nb === 1 ? [mix(0.3, 0.7, r(key + 'u0'))] : []
    us.forEach((u, n) => sites.push({
      u, side: side(u), ang: mix(38, 52, r(`${key}a${n}`)), len: Math.min(0.5, 0.22 + 0.26 * Ls) * mix(0.85, 1.1, r(`${key}l${n}`)), lv: 3,
      ...(r(`${key}f${n}`) < 0.25 ? { tip: 'fork' as const } : {}),
    }))
    if (!nb) sites.push({ u: 0.5, side: side(0.5), ang: 50, len: 0.18, lv: 3 })
    ;([0, 1] as const).forEach((e) => {
      const w = ends[e]
      if ((s.x?.[e] ?? 0) === 2 && w && r(`${key}ws${e}`) < 0.4) sites.push({ u: e ? 1.2 : -0.2, side: w.turns[0] > 0 ? R : L, ang: 35, len: 0.28, lv: 3 })
    })
    // horizontals drip; others may let a hair fall from their lowest point
    const ch = sub(v(s.p[s.p.length - 1], A), v(s.p[0], A))
    const drips: Drip[] = []
    if (Math.abs(ch.y) < 0.4 * Math.abs(ch.x) && Ls > 0.3) {
      drips.push({ u: mix(0.3, 0.45, r(key + 'd0')), len: mix(0.3, 0.42, r(key + 'dl')), ...(r(key + 'db') < 0.5 ? { bulb: mix(1.2, 1.6, r(key + 'dB')) } : {}) })
      drips.push({ u: mix(0.6, 0.75, r(key + 'd1')), len: mix(0.24, 0.32, r(key + 'dm')), hair: true })
    } else if (Ls > 0.5 && r(key + 'dh') < 0.3) {
      let lo = 0.5
      for (let u = 0.15; u <= 0.85; u += 0.05) if (tb.at(u).p.y < tb.at(lo).p.y) lo = u
      drips.push({ u: lo, len: 0.26, hair: true })
    }
    const root = ([0, 1] as const).map((e) => !(s.x?.[e]) && joins.some((jj) => jj.i === i && jj.e === e)) as [boolean, boolean]
    return {
      pts, ...(s.w ? { w: s.w } : {}), nodes, ends, root, sites, drips,
      cuts: Ls > 0.5 ? (r(key + 'c') < 0.5 ? 3 : 4) : Ls > 0.25 ? 2 : 0,
      ...(Ls > 1.6 ? { n: 221 } : {}),
    }
  })

  // corner webs at junctions, opening toward the acute side
  // one web per corner (an end-to-end corner is found from both sides), never at an end that whips away
  const corners = joins.filter((jn, k) => !(sk.s[jn.i].x?.[jn.e]) && !joins.slice(0, k).some((o) => o.i === jn.j && o.j === jn.i && Math.abs(o.uj - jn.e) < 0.2 && Math.abs(jn.uj - o.e) < 0.2))
  // the arm on the host runs toward the acute side, unless the host curls away there (a wrapping arm would
  // fold the membrane); corners with no clean side keep only their fillet
  const ang = (a: V, b: V) => Math.acos(Math.max(-1, Math.min(1, dot(nrm(a), nrm(b))))) * 57.3
  const webs: Web[] = corners.flatMap(({ i, e, j, uj }): Web[] => {
    const pi = sk.s[i].p, di = nrm(sub(v(pi[e ? pi.length - 2 : 1], A), v(pi[e ? pi.length - 1 : 0], A)))
    const tj = tabs[j].at(uj).t
    const side = (dir: 1 | -1) => {
      const ub = Math.min(1, Math.max(0, uj + dir * 0.24)), far = tabs[j].at(Math.min(1, Math.max(0, uj + dir * 0.5))).t
      const arm = { x: tj.x * dir, y: tj.y * dir }
      return { ub, ok: Math.abs(ub - uj) > 0.1 && ang(tj, far) < 50 && ang(di, arm) < 110, a: ang(di, arm) }
    }
    const best = [side(1), side(-1)].filter((c) => c.ok).sort((p, q) => p.a - q.a)[0]
    return best ? [{ a: [i, e, e ? 0.76 : 0.24], b: [j, uj, best.ub], sag: 0.5 }] : []
  }).slice(0, 3)

  const nests: Nest[] = (sk.holes ?? []).map(([cx, cy, rx, ry]) => {
    const q = v([cx, cy], A)
    let at: [number, number] = [0, 0.5], bd = Infinity
    tabs.forEach((tb, j) => { const { d, u } = tb.near(q); if (d < bd) [bd, at] = [d, [j, u]] })
    return { at, c: pt(X(cx), cy * h), r: [(rx * h) / 1.7, (ry * h) / 1.7], rot: mix(-10, 10, r(`n${cx}`)) }
  })

  // silk from a long whip root to the nearest other stroke
  const silk: Silk[] = []
  sk.s.forEach((s, i) => ([0, 1] as const).forEach((e) => {
    if ((s.x?.[e] ?? 0) !== 2 || silk.length >= 2 || r(`k${i}${e}`) < 0.45) return
    const q = v(s.p[e ? s.p.length - 1 : 0], A)
    let tgt: [number, number] = [i, 0.6], bd = Infinity
    tabs.forEach((tb, j) => { if (j === i) return; const { d, u } = tb.near(q); if (d < bd) [bd, tgt] = [d, [j, Math.min(0.75, Math.max(0.25, u))]] })
    silk.push([[i, e ? 1.25 : -0.25], tgt, mix(0.1, 0.16, r(`k${i}${e}s`))])
  }))

  // a sigil floats in the emptiest spot of roughly a third of the glyphs
  const sigils: Sigil[] = []
  if (r('sig') < 0.32) {
    const cands: V[] = [{ x: 0.5 * A, y: 1.2 }, { x: 1.12 * A, y: 0.55 }, { x: -0.12 * A, y: 0.3 }, { x: 0.5 * A, y: -0.2 }]
    const clear = (q: V) => Math.min(...tabs.map((tb) => tb.near(q).d))
    const best = cands.reduce((a, b) => (clear(b) > clear(a) ? b : a))
    if (clear(best) > 0.12) sigils.push({ c: pt(X(best.x / A), best.y * h), s: mix(40, 48, r('sigs')), k: Math.floor(r('sigk') * 3) as 0 | 1 | 2 })
  }

  // the counter field keeps the holes and the open apertures clear (it only acts when the field param is on)
  const counters: Counter[] = [
    ...(sk.holes ?? []).map(([cx, cy, rx, ry]): Counter => ({ c: pt(X(cx), cy * h), r: [rx * h, ry * h] })),
    ...(sk.open ?? []).map(([cx, cy, rx, ry, open]): Counter => ({ c: pt(X(cx), cy * h), r: [rx * h, ry * h], open })),
  ]

  return { body: [0, x1], prims, webs, nests, silk, sigils, counters }
}

/** Top whips reined in (shorter, no tips) so an accent above the cap reads on its own. */
export const rein = (f: F, ps: Prim[]): Prim[] =>
  ps.map((P) => ({
    ...P,
    ends: P.ends?.map((w, e) => (w && P.pts[e ? P.pts.length - 1 : 0].y > f.ch * 0.6 ? { ...w, len: w.len * 0.3, tip: undefined, s: undefined } : w)) as Prim['ends'],
  }))

/** Accents float well above the cap: a fleshy thorned bough (acute) or two seeds (dieresis). */
export const accent = (f: F, s: Spec, kind: 'acute' | 'dieresis'): Spec => {
  const h = f.ch, x1 = s.body[1]
  const seedAt = (x: number): Prim => ({
    pts: [pt(x, h * 1.2), pt(x + 8, h * 1.27), pt(x, h * 1.34)], w: 1.8, n: 41,
    sites: [{ u: 0.6, side: x < x1 / 2 ? L : R, ang: 55, len: 0.12, lv: 3 }],
  })
  const marks: Prim[] = kind === 'acute'
    ? [{
        pts: [pt(x1 / 2 - 30, h * 1.26), pt(x1 / 2 + 40, h * 1.39), pt(x1 / 2 + 110, h * 1.53)], w: 0.55, n: 61,
        ends: [{ len: 0.12, turns: [0.8, 1.0], hook: 1 }, { len: 0.2, turns: [-0.8, -1.0], hook: -1, tip: 'fork' }],
        sites: [{ u: 0.5, side: L, ang: 70, len: 0.1, lv: 1 }, { u: 0.5, side: R, ang: 70, len: 0.1, lv: 1 }, { u: 0.35, side: L, ang: 50, len: 0.14, lv: 3 }],
      }]
    : [seedAt(x1 * 0.3), seedAt(x1 * 0.7)]
  return { ...s, prims: [...rein(f, s.prims), ...marks] }
}

/**
 * Mirror half (ss01 «Simetría»): drop every primary that mirrors an earlier one and re-index the references;
 * the glyph is then the union of what grows and its reflection, so it is exactly symmetric.
 */
export const halfSpec = (s: Spec): Spec => {
  const cx = (s.body[0] + s.body[1]) / 2
  const same = (a: Prim, b: Prim) => {
    const m = b.pts.map((p) => ({ x: 2 * cx - p.x, y: p.y }))
    const fit = (q: typeof m) => q.length === a.pts.length && q.every((p, k) => Math.hypot(p.x - a.pts[k].x, p.y - a.pts[k].y) < 2)
    return fit(m) || fit(m.slice().reverse())
  }
  const drop = s.prims.map((P, i) => s.prims.slice(0, i).some((Q) => same(Q, P)))
  let k = 0
  const idx = drop.map((d) => (d ? -1 : k++))
  const ok = (i: number) => !drop[i]
  return {
    ...s,
    prims: s.prims.filter((_, i) => ok(i)),
    webs: (s.webs ?? []).filter((w) => ok(w.a[0]) && ok(w.b[0])).map((w) => ({ ...w, a: [idx[w.a[0]], w.a[1], w.a[2]], b: [idx[w.b[0]], w.b[1], w.b[2]] })),
    nests: (s.nests ?? []).filter((n) => ok(n.at[0]) && Math.abs(n.c.x - cx) < 0.3 * (s.body[1] - s.body[0])).map((n) => ({ ...n, at: [idx[n.at[0]], n.at[1]] })),
    // the left half and the axis (the reflection brings the rest): a test that never flips between masters
    counters: (s.counters ?? []).filter((k) => k.c.x - cx < 1),
    silk: (s.silk ?? []).filter(([a, b]) => ok(a[0]) && ok(b[0])).map(([a, b, g]) => [[idx[a[0]], a[1]], [idx[b[0]], b[1]], g] as Silk),
    sigils: (s.sigils ?? []).filter((g) => Math.abs(g.c.x - cx) < 4),
  }
}

/** Reflect contours about x = cx, reversing each so the winding (ink CW, cuts CCW) is kept. */
export const reflect = (cs: Contour[], cx: number): Contour[] =>
  cs.map((c) => c.slice().reverse().map((sg): Seg => {
    const m = (p: { x: number; y: number }) => ({ x: 2 * cx - p.x, y: p.y })
    return sg.kind === 'L' ? { kind: 'L', p0: m(sg.p1), p1: m(sg.p0) } : { kind: 'C', p0: m(sg.p1), c1: m(sg.c2), c2: m(sg.c1), p1: m(sg.p0) }
  }))

export type { Stroke }

/**
 * ss02 ligature: two letters grown as one organism, set at their usual distance and joined by a vine that
 * roots in both (heights [start, crest, end] × cap height), with a hanging tendril and a forked twig.
 */
export const ligate = (f: F, a: Spec, b: Spec, [y0, ym, y1]: [number, number, number]): Spec => {
  const gap = sideBearing(f.c, a.right ?? 'stem', 'upper') + sideBearing(f.c, b.left ?? 'stem', 'upper')
  const dx = a.body[1] + gap - b.body[0], n = a.prims.length, h = f.ch
  const mv = (p: { x: number; y: number }) => pt(p.x + dx, p.y)
  const x0 = a.body[1] - f.W * 0.5, x1 = b.body[0] + dx + f.W * 0.5
  const vine: Prim = {
    pts: [pt(x0, h * y0), pt(mix(x0, x1, 0.28), h * mix(y0, ym, 0.85)), pt((x0 + x1) / 2, h * ym), pt(mix(x0, x1, 0.72), h * mix(y1, ym, 0.85)), pt(x1, h * y1)],
    w: 0.5, root: [true, true], nodes: [0.5],
    sites: [{ u: 0.35, side: R, ang: 50, len: 0.3, lv: 3 }, { u: 0.66, side: L, ang: 45, len: 0.26, lv: 3, tip: 'fork' }],
    drips: [{ u: 0.5, len: 0.22, hair: true }],
  }
  const re = ([i, u0, u1]: [number, number, number]): [number, number, number] => [i + n, u0, u1]
  return {
    ...a,
    body: [a.body[0], b.body[1] + dx], right: b.right, anchorX: undefined,
    prims: [...a.prims, ...b.prims.map((P) => ({ ...P, pts: P.pts.map(mv) })), vine],
    nests: [...(a.nests ?? []), ...(b.nests ?? []).map((ns) => ({ ...ns, at: [ns.at[0] + n, ns.at[1]] as [number, number], c: mv(ns.c) }))],
    webs: [...(a.webs ?? []), ...(b.webs ?? []).map((w) => ({ ...w, a: re(w.a), b: re(w.b) }))],
    silk: [...(a.silk ?? []), ...(b.silk ?? []).map(([p, q, sg]): Silk => [[p[0] + n, p[1]], [q[0] + n, q[1]], sg])],
    sigils: [...(a.sigils ?? []), ...(b.sigils ?? []).map((sg) => ({ ...sg, c: mv(sg.c) }))],
    counters: [...(a.counters ?? []), ...(b.counters ?? []).map((k) => ({ ...k, c: mv(k.c) }))],
  }
}
