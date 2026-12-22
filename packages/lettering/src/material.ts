/**
 * Plata and Cromo shaded pixel by pixel: one height field in floating point for the whole drawing, one normal and one
 * reflection per pixel. An SVG filter lights an 8-bit height, so its polish breaks into steps; here nothing is quantized
 * before the final colour. Pure arrays: the same code runs in the browser's worker and in the server's.
 */
import { type Pt, clamp, flattenOutline, lerp } from './geom'
import { hex, primaryHw } from './render'
import type { Finish } from './schema'
import type { Scene } from './types'

export type Pixels = { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }
export const isMaterial = (f: Pick<Finish, 'kind'>) => f.kind === 'silver' || f.kind === 'chrome'

const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Exact-area coverage of filled polygons (signed trapezoids, summed along each row). */
const coverage = (polys: Pt[][], k: number, W: number, H: number) => {
  const acc = new Float32Array((W + 2) * H)
  for (const poly of polys)
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length]
      if (p.y === q.y) continue
      const dir = p.y < q.y ? 1 : -1, [a, b] = dir > 0 ? [p, q] : [q, p]
      const y0 = a.y * k, y1 = b.y * k, slope = (b.x - a.x) / (b.y - a.y)
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
        const t0 = Math.max(y, y0), t1 = Math.min(y + 1, y1), h = (t1 - t0) * dir
        const xa = clamp(a.x * k + (t0 - y0) * slope, 0, W), xb = clamp(a.x * k + (t1 - y0) * slope, 0, W)
        const l = Math.min(xa, xb), r = Math.max(xa, xb), i0 = Math.floor(l), i1 = Math.ceil(r), row = y * (W + 2)
        if (i1 <= i0 + 1) {
          const m = (l + r) / 2 - i0
          acc[row + i0] += h * (1 - m)
          acc[row + i0 + 1] += h * m
          continue
        }
        // area left of the edge in each column it crosses
        const s = 1 / (r - l)
        let before = 0
        for (let x = i0; x < i1; x++) {
          const u0 = Math.max(l, x), u1 = Math.min(r, x + 1)
          const area = (u1 - u0) * s * (x + 1 - (u0 + u1) / 2) + (u0 - l) * s
          acc[row + x] += h * (area - before)
          before = area
        }
        acc[row + i1] += h * (1 - before)
      }
    }
  const out = new Float32Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0, s = 0; x < W; x++) (s += acc[y * (W + 2) + x]), (out[y * W + x] = Math.abs(s) > 0.998 ? 1 : Math.abs(s))
  return out
}

/**
 * A filled shape blown up like a balloon: ∇²u = −4 inside, u = 0 at its edge, height √u. A bar of half-width r comes out as
 * a half-round of radius ~r and there is no ridge where the sides meet, which a distance to the edge always leaves.
 * Coarse to fine: each level starts from the one below, so a few sweeps settle it.
 */
const inflate = (cov: Float32Array, W: number, H: number): Float32Array => {
  const relax = (u: Float32Array, m: Float32Array, w: number, h: number, sweeps: number, f: number) => {
    for (let n = 0; n < sweeps * 2; n++)
      for (let y = 1; y < h - 1; y++)
        for (let x = 1 + ((y + n) & 1), b = y * w; x < w - 1; x += 2) {
          const q = b + x
          if (m[q] > 0) u[q] += ((u[q - 1] + u[q + 1] + u[q - w] + u[q + w] + f) * 0.25 * m[q] - u[q]) * 1.25
        }
    for (let q = 0; q < u.length; q++) if (u[q] < 0) u[q] = 0
  }
  const solve = (m: Float32Array, w: number, h: number, f: number): Float32Array => {
    if (Math.min(w, h) < 24) {
      const u = new Float32Array(m.length)
      relax(u, m, w, h, 60, f)
      return u
    }
    const cw = (w + 1) >> 1, ch = (h + 1) >> 1, cm = new Float32Array(cw * ch)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cm[(y >> 1) * cw + (x >> 1)] += m[y * w + x] / 4
    const c = solve(cm, cw, ch, f * 4), u = new Float32Array(w * h)
    for (let y = 0; y < h; y++) {
      const fy = Math.max(0, (y - 0.5) / 2), y0 = Math.min(ch - 1, fy | 0), y1 = Math.min(ch - 1, y0 + 1), ty = fy - y0
      for (let x = 0; x < w; x++) {
        const q = y * w + x
        if (!(m[q] > 0)) continue
        const fx = Math.max(0, (x - 0.5) / 2), x0 = Math.min(cw - 1, fx | 0), x1 = Math.min(cw - 1, x0 + 1), tx = fx - x0
        u[q] = (c[y0 * cw + x0] * (1 - tx) + c[y0 * cw + x1] * tx) * (1 - ty) + (c[y1 * cw + x0] * (1 - tx) + c[y1 * cw + x1] * tx) * ty
      }
    }
    relax(u, m, w, h, w > 1000 ? 4 : 8, f)
    return u
  }
  // a half-round z² = r² − x² has ∇² = −2 across a bar
  return solve(cov, W, H, 2).map(Math.sqrt)
}

/** Three box passes: a Gaussian to the eye, at a cost that does not depend on the radius. */
const soften = (src: Float32Array, r: number, W: number, H: number) => {
  if (r < 1) return src
  const n = 2 * r + 1
  let a = src
  for (let pass = 0; pass < 3; pass++) {
    const o = new Float32Array(a.length), p = new Float32Array(a.length), col = new Float32Array(W)
    for (let y = 0; y < H; y++)
      for (let x = -r, s = 0, b = y * W; x < W; x++) {
        if (x + r < W) s += a[b + x + r]
        if (x - r - 1 >= 0) s -= a[b + x - r - 1]
        if (x >= 0) o[b + x] = s / n
      }
    for (let y = -r; y < H; y++) {
      if (y + r < H) for (let x = 0, b = (y + r) * W; x < W; x++) col[x] += o[b + x]
      if (y - r - 1 >= 0) for (let x = 0, b = (y - r - 1) * W; x < W; x++) col[x] -= o[b + x]
      if (y >= 0) for (let x = 0, b = y * W; x < W; x++) p[b + x] = col[x] / n
    }
    a = p
  }
  return a
}

export const renderPixels = (scene: Scene, finish: Finish, width: number): Pixels => {
  const W = Math.round(width), k = W / scene.width, H = Math.max(1, Math.round(scene.height * k)), N = W * H
  const z = new Float32Array(N), cov = new Float32Array(N), flat = new Float32Array(N)
  // tubes: every stroke is a round bar, stamped as tapered capsules
  const stamp = (P: Pt[], hw: number[], tube: boolean) => {
    const c = tube ? cov : flat
    for (let i = 0; i + 1 < P.length; i++) {
      const ax = P[i].x * k, ay = P[i].y * k, dx = P[i + 1].x * k - ax, dy = P[i + 1].y * k - ay, l2 = dx * dx + dy * dy || 1e-9
      const w0 = hw[i] * k, w1 = hw[i + 1] * k
      // thinner than a pixel: keep the width, lower the ink
      const thin = Math.min(1, Math.max(w0, w1) / 0.5), r0 = Math.max(0.5, w0), r1 = Math.max(0.5, w1), R = Math.max(r0, r1) + 1
      const x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, ax + dx) + R))
      const y0 = Math.max(0, Math.floor(Math.min(ay, ay + dy) - R)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, ay + dy) + R))
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5 - ax, py = y + 0.5 - ay, t = clamp((px * dx + py * dy) / l2, 0, 1)
          const ex = px - dx * t, ey = py - dy * t, d2 = ex * ex + ey * ey, r = r0 + (r1 - r0) * t
          if (d2 > (r + 0.5) * (r + 0.5)) continue
          const q = y * W + x, a = Math.min(1, r + 0.5 - Math.sqrt(d2)) * thin
          if (a > c[q]) c[q] = a
          if (tube && d2 < r * r) z[q] = Math.max(z[q], Math.sqrt(r * r - d2))
        }
    }
  }
  for (const r of scene.ribbons) stamp(r.pts, r.hw, r.level < 3)
  // solids and font outlines are inflated; `limit` keeps wide plates and membranes from towering over the strokes
  const swell = (polys: Pt[][], limit: number) => {
    if (!polys.length) return
    const c = coverage(polys, k, W, H), u = inflate(c, W, H), R = limit * k
    for (let q = 0; q < N; q++) {
      if (!(c[q] > 0)) continue
      if (c[q] > cov[q]) cov[q] = c[q]
      const v = (u[q] * R) / Math.sqrt(R * R + u[q] * u[q])
      if (v > z[q]) z[q] = v
    }
  }
  const hw = primaryHw(scene), em = 1000 * scene.unit, turn = (poly: Pt[]) => (poly.reduce((s, p, i) => ((n) => s + p.x * n.y - n.x * p.y)(poly[(i + 1) % poly.length]), 0) < 0 ? [...poly].reverse() : poly)
  const blobs = (membrane: boolean) => scene.blobs.filter((b) => (b.kind === 'membrane') === membrane).map((b) => turn(b.poly))
  swell(scene.fills.flatMap((f) => f.outlines.map((o) => flattenOutline(o, 10))), em * 0.12)
  swell(blobs(false), hw * 2)
  swell(blobs(true), hw * 0.35)

  const chrome = finish.kind === 'chrome', I = finish.intensity
  const h = soften(z, Math.round(clamp(hw * k * (chrome ? 0.05 : 0.08), 1, 12)), W, H)
  const halo = chrome ? soften(cov, Math.round(clamp(hw * 0.45, 3, 40) * k), W, H) : null
  const ink = hex(finish.ink).map((v) => v * 255), bg = hex(finish.background).map((v) => v * 255)
  const top = Math.max(...ink, 1), dark = top < 110
  // the metal takes the ink's hue; a dark ink darkens Plata, while Cromo stays metal
  const light = ink.map((v) => (chrome || !dark ? lerp(255, (v / top) * 255, 0.85) * (chrome ? 1 : top / 255) : lerp(v, 255, 0.72))), shadow = ink.map((v) => (dark ? v * 0.6 : v * 0.05))
  const haloA = 0.1 + 0.14 * I, grain = finish.grain * (chrome ? 0.03 : 0.07)
  const data = new Uint8ClampedArray(N * 4)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const q = y * W + x, o = q * 4, a = cov[q], f = flat[q], ha = halo ? halo[q] * haloA : 0
      let r = bg[0], g = bg[1], b = bg[2]
      if (ha > 0.002) (r += (ink[0] * 0.5 - r) * ha), (g += (ink[1] * 0.5 - g) * ha), (b += (ink[2] * 0.5 - b) * ha)
      if (a > 0) {
        const gx = (h[q + (x < W - 1 ? 1 : 0)] - h[q - (x ? 1 : 0)]) / 2, gy = (h[q + (y < H - 1 ? W : 0)] - h[q - (y ? W : 0)]) / 2
        const nz = 1 / Math.sqrt(gx * gx + gy * gy + 1), nx = -gx * nz, ny = -gy * nz
        const facing = Math.max(0, nx * -0.42 + ny * -0.5 + nz * 0.757)
        let m: number
        if (chrome) {
          // a studio: bright sky fading to the zenith, a dark horizon, light bounced from the floor
          const up = -2 * nz * (ny * 0.88 + nx * 0.42)
          const sky = 0.3 + 0.7 * step(0, 0.65, up), floor = 0.01 + 0.46 * step(0.12, 0.95, -up)
          m = lerp(0.22 + 0.6 * facing, lerp(floor, sky, step(-0.09, 0.09, up)), 0.6 + 0.4 * I) * (0.4 + 0.6 * step(0, 0.5, nz)) + (0.35 + 0.45 * I) * facing ** 48
        } else m = lerp(0.95, 1.05, I) * (0.16 + 0.62 * facing ** 1.4 + 0.12 * nz) * (0.45 + 0.55 * step(0, 0.6, nz)) + (0.1 + 0.18 * I) * facing ** 14
        if (grain) {
          const s = Math.imul(x * 374761393 + y * 668265263, 1274126177)
          m += ((((s ^ (s >>> 15)) >>> 0) % 1024) / 1023 - 0.5) * grain
        }
        m = clamp(m, 0, 1)
        r += (lerp(shadow[0], light[0], m) - r) * a
        g += (lerp(shadow[1], light[1], m) - g) * a
        b += (lerp(shadow[2], light[2], m) - b) * a
      }
      if (f > 0) (r += (ink[0] * 0.72 - r) * f), (g += (ink[1] * 0.72 - g) * f), (b += (ink[2] * 0.72 - b) * f)
      data[o] = r
      data[o + 1] = g
      data[o + 2] = b
      data[o + 3] = 255
    }
  return { width: W, height: H, data }
}
