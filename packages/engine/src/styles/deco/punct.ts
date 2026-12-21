import { type Contour, pt, mapContour } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn } from '../../glyphs/types'
import { type Curve, type Dk, dk, P, X, hl, vl, ln, pol, poly, rect, rot, flipX } from './kit'
import { hc, out, ringPart, pdot, dotD, thru, toward, drawA, drawO } from './solid'
import { drawS } from './letters'

/** Fixed depth below the baseline for commas (kept out of the params so win metrics stay put). */
export const DESC = -165
const sideP = (k: Dk, cs: Contour[], f = 0.7, o: Partial<Drawn> = {}) => out(k, cs, 'none', 'none', { lsb: Math.round(k.sb * f), rsb: Math.round(k.sb * f), ...o })
const dd = (k: Dk) => dotD(k) * 1.12
/** Comma wedge: a triangle hanging from a dot-wide top edge. */
const commaW = (k: Dk, x0: number, top: number, bot: number) => {
  const d = dd(k)
  return poly([pt(x0, top), pt(x0 + d, top), pt(x0 + d * 0.62, bot)], k.rr * 0.4)
}
const cutRing = (k: Dk, cx: number, cy: number, r: number, wall: number): Contour[] => {
  const t = Math.min(wall, r * 0.5), c = pt(cx, cy), cv = k.cut(c, 45), fa = k.face(cv, 1), fb = k.face(cv, -1), rm = r - t / 2
  return [ringPart(c, r, r - t, fa, pol(c, rm, 45), fa, pol(c, rm, 225), 2), ringPart(c, r, r - t, fb, pol(c, rm, 225), fb, pol(c, rm, 45), 2)]
}

export const drawComma = (c: Ctx): Drawn => {
  const k = dk(c)
  return sideP(k, [commaW(k, 0, dd(k), DESC)])
}
export const drawColon = (c: Ctx): Drawn => {
  const k = dk(c), d = dd(k)
  return sideP(k, [pdot(k, d / 2, d / 2, d), pdot(k, d / 2, k.H * 0.56 - d / 2, d)])
}
export const drawSemicolon = (c: Ctx): Drawn => {
  const k = dk(c), d = dd(k)
  return sideP(k, [commaW(k, 0, d, DESC), pdot(k, d / 2, k.H * 0.56 - d / 2, d)])
}
export const drawEllipsis = (c: Ctx): Drawn => {
  const k = dk(c), d = dd(k)
  return sideP(k, [0, 1, 2].map((i) => pdot(k, d / 2 + i * d * 1.75, d / 2, d)))
}
export const drawPeriodCentered = (c: Ctx): Drawn => {
  const k = dk(c), d = dd(k)
  return sideP(k, [pdot(k, d / 2, k.H * 0.45, d)])
}

/** ! : an inverted triangle over the dot. */
const exclamParts = (k: Dk): Contour[] => {
  const d = dd(k), w = k.S * 1.1
  return [poly([pt(0, k.H), pt(w, k.H), pt(w / 2, d + k.S * 0.45)], [k.rr, k.rr, k.rr * 0.4]), pdot(k, w / 2, d / 2, d)]
}
export const drawExclam = (c: Ctx): Drawn => sideP(dk(c), exclamParts(dk(c)), 0.8)
export const drawExclamDown = (c: Ctx): Drawn => {
  const k = dk(c)
  return sideP(k, rot(exclamParts(k), pt(k.S * 0.55, k.H / 2), 180), 0.8)
}

/** ? : three quarters of a ring over a stub and the dot; the vertical budget is split so nothing collapses at Black + stencil. */
const qGeo = (k: Dk) => {
  const d = k.S * 0.95, gd = Math.max(k.S * 0.3, 36), avail = k.H - d - gd - k.g, r = avail * 0.36, wall = Math.min(k.Sr * 0.92, r * 0.62)
  return { d, gd, avail, r, wall, ctr: pt(r, k.H - r) }
}
const questionParts = (k: Dk): Contour[] => {
  const { d, gd, avail, r, wall, ctr } = qGeo(k), rm = r - wall / 2, y0 = d + gd
  const arc = ringPart(ctr, r, r - wall, ln(ctr, -90), pol(ctr, rm, -90), hl(ctr.y), pol(ctr, rm, 180), 3)
  return [arc, rect(r, y0, r + wall, y0 + avail * 0.28, k.rr * 0.4), pdot(k, r + wall / 2, d / 2, d)]
}
export const drawQuestion = (c: Ctx): Drawn => sideP(dk(c), questionParts(dk(c)), 0.75)
export const drawQuestionDown = (c: Ctx): Drawn => {
  const k = dk(c)
  return sideP(k, rot(questionParts(k), pt(qGeo(k).r, k.H / 2), 180), 0.75)
}

/** Straight quote: a tapered wedge from the cap line. */
const tick = (k: Dk, x: number): Contour => {
  const w = k.S * 0.85, h = k.H * 0.36
  return poly([pt(x, k.H), pt(x + w, k.H), pt(x + w * 0.62, k.H - h), pt(x + w * 0.38, k.H - h)], k.rr * 0.4)
}
export const drawQuoteSingle = (c: Ctx): Drawn => sideP(dk(c), [tick(dk(c), 0)])
export const drawQuoteDbl = (c: Ctx): Drawn => {
  const k = dk(c)
  return sideP(k, [tick(k, 0), tick(k, k.S * 0.85 + Math.max(k.S * 0.45, 50))])
}

/** Curly quotes: comma wedges hung from the cap line; the opening ones are turned. */
const quotes = (k: Dk, n: 1 | 2, turned: boolean) => {
  const d = dd(k), gap = Math.max(k.S * 0.4, 46), h = k.H * 0.4
  const cs = Array.from({ length: n }, (_, i) => commaW(k, i * (d + gap), k.H, k.H - h))
  return sideP(k, turned ? rot(cs, pt(((n - 1) * (d + gap) + d) / 2, k.H - h / 2), 180) : cs)
}
export const drawQuoteLeft = (c: Ctx) => quotes(dk(c), 1, true)
export const drawQuoteRight = (c: Ctx) => quotes(dk(c), 1, false)
export const drawQuoteDblLeft = (c: Ctx) => quotes(dk(c), 2, true)
export const drawQuoteDblRight = (c: Ctx) => quotes(dk(c), 2, false)

/** Chevron pointing right: two 45° arms split by a horizontal cut through the apex. */
const chevron = (k: Dk, x: number): Contour[] => {
  const hh = k.H * 0.24, yc = k.H * 0.44, t = k.S * 0.72, apex = pt(x + hh, yc)
  const up = ln(apex, 135), lo = ln(apex, -135), far = pt(x - 500, yc)
  const upi = toward(up, t, far), loi = toward(lo, t, far), h = hc(k, x + hh / 2, yc, 1)
  return [
    P(X(up, h.u, apex)).L(X(up, hl(yc + hh)), k.rr * 0.5).L(X(upi, hl(yc + hh)), k.rr * 0.5).L(X(upi, h.u, apex)).onZ(h.u),
    P(X(lo, h.d, apex)).on(h.d, X(loi, h.d, apex)).L(X(loi, hl(yc - hh)), k.rr * 0.5).L(X(lo, hl(yc - hh)), k.rr * 0.5).Z(),
  ]
}
const guill = (k: Dk, n: 1 | 2, right: boolean) => {
  const step = k.S * 1.02 + k.H * 0.1
  const cs = Array.from({ length: n }, (_, i) => chevron(k, i * step)).flat()
  return sideP(k, right ? cs : flipX(cs, 0), 0.5)
}
export const drawGuilsingleRight = (c: Ctx) => guill(dk(c), 1, true)
export const drawGuilsingleLeft = (c: Ctx) => guill(dk(c), 1, false)
export const drawGuillemetRight = (c: Ctx) => guill(dk(c), 2, true)
export const drawGuillemetLeft = (c: Ctx) => guill(dk(c), 2, false)

const dash = (k: Dk, w: number) => {
  const t = k.T * 0.9, y = k.H * 0.44
  return rect(0, y - t / 2, w, y + t / 2, k.rr * 0.4)
}
export const drawHyphen = (c: Ctx) => sideP(dk(c), [dash(dk(c), dk(c).H * 0.36)], 0.55)
export const drawEndash = (c: Ctx) => sideP(dk(c), [dash(dk(c), dk(c).H * 0.62)], 0.35)
export const drawEmdash = (c: Ctx) => sideP(dk(c), [dash(dk(c), 1000 - dk(c).sb * 0.4)], 0.2)

/** Parentheses: 60° arcs of a large circle with horizontal ends, split by an equator cut. */
const parenL = (k: Dk): Contour[] => {
  const top = k.H + 95, bot = -95, ym = (top + bot) / 2, half = 36, rp = (top - bot) / 2 / Math.sin((half * Math.PI) / 180), t = k.T * 0.95
  const ctr = pt(rp, ym), rm = rp - t / 2, h = hc(k, t / 2, ym, 1)
  return [ringPart(ctr, rp, rp - t, hl(top), pol(ctr, rm, 180 - half), h.u, pol(ctr, rm, 180), 1), ringPart(ctr, rp, rp - t, h.d, pol(ctr, rm, 180), hl(bot), pol(ctr, rm, 180 + half), 1)]
}
export const drawParenLeft = (c: Ctx) => sideP(dk(c), parenL(dk(c)), 0.6)
export const drawParenRight = (c: Ctx) => sideP(dk(c), flipX(parenL(dk(c)), 0), 0.6)

export const drawSlash = (c: Ctx): Drawn => {
  const k = dk(c), top = k.H + 60, bot = -60, run = (top - bot) * 0.42, mid = pt(run / 2, (top + bot) / 2)
  const e1 = thru(pt(0, bot), pt(run, top)), e2 = toward(e1, k.D * 0.62, pt(1000, 0)), h = hc(k, mid.x, mid.y, 1)
  return sideP(k, [
    P(X(e1, hl(bot))).L(X(e1, h.d, mid)).on(h.d, X(e2, h.d, mid)).L(X(e2, hl(bot))).Z(),
    P(X(e1, h.u, mid)).L(X(e1, hl(top))).L(X(e2, hl(top))).L(X(e2, h.u, mid)).onZ(h.u),
  ], 0.25)
}

/** &: a small cut ring sitting on a larger ring that the diagonal leg splits open. */
export const drawAmpersand = (c: Ctx): Drawn => {
  const k = dk(c), H = k.H, rL = H * 0.3, cl = pt(rL, rL), ril = rL - Math.min(k.T * 0.7, rL * 0.42), rml = (rL + ril) / 2
  const ru = (H - 2 * rL - k.g) / 2 + 2, lw = Math.min(k.S * 0.62, ril * 0.6), gap = Math.min(lw / 2 + k.g, ril - 12), dir = -45
  const axis = ln(cl, dir), ne = pt(cl.x + 300, cl.y + 300), sw = pt(cl.x - 300, cl.y - 300)
  const pa = toward(axis, gap, ne), pb = toward(axis, gap, sw), la = toward(axis, Math.min(lw / 2, gap - 1), ne), lb = toward(axis, Math.min(lw / 2, gap - 1), sw)
  const yTop = H * 0.62
  return out(k, [
    ringPart(cl, rL, ril, pa, pol(cl, rml, dir), pa, pol(cl, rml, dir + 180), 2),
    ringPart(cl, rL, ril, pb, pol(cl, rml, dir + 180), pb, pol(cl, rml, dir), 2),
    poly([X(la, hl(yTop)), X(la, hl(0)), X(lb, hl(0)), X(lb, hl(yTop))], [k.rr * 0.5, k.rr, k.rr, k.rr * 0.5]),
    ...cutRing(k, rL * 0.86, H - ru, ru, k.T * 0.62),
  ], 'round', 'diag')
}

/** @: open outer ring around a small cut ring with its stem. */
export const drawAt = (c: Ctx): Drawn => {
  const k = dk(c), H = k.H, R = H * 0.5 + 40, ctr = pt(R, H * 0.42), t = k.T * 0.55, rm = R - t / 2, r = R * 0.42, xs = ctr.x + r + k.g
  return out(k, [
    ringPart(ctr, R, R - t, ln(ctr, -18), pol(ctr, rm, -18), ln(ctr, -62), pol(ctr, rm, -62), 4),
    ...cutRing(k, ctr.x, ctr.y, r, k.T * 0.78),
    rect(xs, ctr.y - r, xs + k.T * 0.8, ctr.y + r, k.rr * 0.4),
  ], 'round', 'round')
}

/** #: two whole bars; the slanted bands are cut horizontally around them (cuts stay at 0°). */
export const drawNumbersign = (c: Ctx): Drawn => {
  const k = dk(c), H = k.H, W = k.w(H * 0.62 + k.S * 0.5), t = k.T * 0.72, bt = k.T * 0.68, sl = H * 0.18, r = k.rr * 0.4, ys = [H * 0.28, H * 0.7]
  const stops = [0, ys[0] - bt / 2 - k.g, ys[0] + bt / 2 + k.g, ys[1] - bt / 2 - k.g, ys[1] + bt / 2 + k.g, H]
  const rs = [[r, 0, 0, r], [0, 0, 0, 0], [0, r, r, 0]]
  const bands = [W * 0.3, W * 0.7].flatMap((x) => {
    const e1 = thru(pt(x - sl / 2 - t / 2, 0), pt(x + sl / 2 - t / 2, H)), e2 = toward(e1, t * 0.95, pt(2000, 0))
    return [0, 1, 2].map((i) => poly([X(e1, hl(stops[2 * i])), X(e1, hl(stops[2 * i + 1])), X(e2, hl(stops[2 * i + 1])), X(e2, hl(stops[2 * i]))], rs[i]))
  })
  return out(k, [...bands, ...ys.map((yb) => rect(0, yb - bt / 2, W, yb + bt / 2, r))], 'open', 'open')
}

/** %: two small cut rings and a slash. */
export const drawPercent = (c: Ctx): Drawn => {
  const k = dk(c), H = k.H, r = H * 0.2, t = k.T * 0.72, W = k.w(H * 0.78 + k.S * 0.3), st = k.D * 0.55
  const e1 = thru(pt(W * 0.18, 0), pt(W * 0.82 - st, H)), e2 = toward(e1, st, pt(2000, 0))
  return out(k, [...cutRing(k, r, H - r, r, t), poly([X(e1, hl(0)), X(e1, hl(H)), X(e2, hl(H)), X(e2, hl(0))], k.rr * 0.4), ...cutRing(k, W - r, r, r, t)], 'round', 'round')
}

/** €: the C ring is opened on the left by one cut band holding both bars, which run out to the left. */
export const drawEuro = (c: Ctx): Drawn => {
  const k = dk(c), ext = k.S * 0.55, ctr = pt(k.R + ext, k.H / 2), ro = k.R, ri = ro - Math.min(k.Sr, ro * 0.45), rm = (ro + ri) / 2, a = 30 + 28 * k.p.aperture
  // the band (bars + slot + gaps) must stay inside the counter so its faces always cross the inner circle
  const d = Math.max(k.H * 0.03, 16), bt = Math.min(k.T * 0.72, ri * 0.45, ri * 0.95 - d - k.g - 2), y1 = ctr.y + d, y2 = ctr.y - d - bt
  const xh = ctr.x - ro * 0.6, xr = ctr.x - ri * 0.1, top = hc(k, xh, y1 + bt + k.g / 2, 1), bot = hc(k, xh, y2 - k.g / 2, -1)
  const bar = (u: Curve, dn: Curve, y: number) => P(X(vl(0), u, pt(0, y)), k.rr * 0.4).on(u, X(vl(xr), u, pt(xr, y))).L(X(vl(xr), dn, pt(xr, y))).on(dn, X(vl(0), dn, pt(0, y))).Z()
  return out(k, [
    ringPart(ctr, ro, ri, ln(ctr, a), pol(ctr, rm, a), top.u, pol(ctr, rm, 165), 2),
    ringPart(ctr, ro, ri, bot.d, pol(ctr, rm, 195), ln(ctr, -a), pol(ctr, rm, -a), 2),
    bar(top.d, hl(y1), y1),
    bar(hl(y2 + bt), bot.u, y2),
  ], 'open', 'open')
}

/** $: the S with short stubs above and below. */
export const drawDollar = (c: Ctx): Drawn => {
  const k = dk(c), s = drawS(c), cs = s.contours ?? [], xs = cs.flatMap((ct) => ct.flatMap((sg) => [sg.p0.x, sg.p1.x]))
  const x = (Math.min(...xs) + Math.max(...xs)) / 2 - k.S * 0.21
  return { ...s, contours: [...cs, rect(x, k.H + k.g + 8, x + k.S * 0.42, k.H + 110, k.rr * 0.3), rect(x, -110, x + k.S * 0.42, -k.g - 8, k.rr * 0.3)] }
}

/** Spanish ordinals: half-size A / O raised over a bar. */
const ordinal = (k: Dk, base: Drawn): Drawn => {
  const y0 = k.H * 0.46, bt = k.T * 0.55, gap = Math.max(k.g, 24)
  const cs = (base.contours ?? []).map((ct) => mapContour(ct, (q) => pt(q.x * 0.5, y0 + q.y * 0.5)))
  const xs = cs.flatMap((ct) => ct.flatMap((sg) => [sg.p0.x, sg.p1.x]))
  return sideP(k, [...cs, rect(Math.min(...xs), y0 - bt - gap, Math.max(...xs), y0 - gap, k.rr * 0.3)], 0.55)
}
export const drawOrdFeminine = (c: Ctx) => ordinal(dk(c), drawA(c))
export const drawOrdMasculine = (c: Ctx) => ordinal(dk(c), drawO(c))
