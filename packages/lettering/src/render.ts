/**
 * Scene → self-contained SVG. Finishes:
 * - mono: the union in the ink colour.
 * - engrave (Grabado): ink with cuts in the background colour: tapered cuts along thick ribbons (analysis §6
 *   "estrías caladas"), contour-parallel inlines inside font outlines (clipped ring strokes).
 * - silver (Plata) and chrome (Cromo): ribbons stacked as inset layers (dark rim → bright axis) form a height field;
 *   a filter blurs it, maps it through a tone curve, adds light and airbrush grain, and clips to the ink. Plata is
 *   airbrushed graphite (a hard silhouette, a soft ridge falling off to a darker rim inside the stroke, dense hatching
 *   along the strokes, no glow); Cromo is polished tubes (banded horizon, sharp specular, halo). Hairs stay flat on top.
 * - liquid (Cromo líquido): the silhouette in ink, the fused fillets and two or three flat light tones traced from a
 *   field (liquid-finish.ts) as even-odd paths, print grain as a filter. Vector all the way down.
 * Filters work in user space with the canvas as region, so a small preview and a 4000 px export look alike.
 */
import { type Blob, type Ribbon, insetRibbon, offsetLine, ribbonOutline } from './brush'
import { type Outline, type Pt, TAU, clamp, lerp, simplify, smoothstep } from './geom'
import { LIQUID_CELLS, LIQUID_FAST_CELLS, type LiquidOpts, liquidLayers, liquidPaint } from './liquid-finish'
import { rdStriae } from './rd'
import type { Finish } from './schema'
import type { Scene } from './types'

export type RenderOpts = { finish: Finish; /** browser fast path: Plata without filters */ fast?: boolean; title?: string }

const f1 = (n: number) => {
  const v = Math.round(n * 10) / 10
  return Object.is(v, -0) ? '0' : String(v)
}

const f2 = (n: number) => {
  const v = Math.round(n * 100) / 100
  return Object.is(v, -0) ? '0' : String(v)
}

// shortest decimal form: 0.5 → .5, -0.5 → -.5
const num = (v: number) => (v === 0 ? '0' : String(v).replace(/^(-?)0\./, '$1.'))

/** Compact path data: relative moves on a grid of 1/q px (rounded absolute positions, so nothing drifts). */
const polyD = (poly: Pt[], tol: number, q = 10) => {
  const pts = simplify(poly, tol)
  if (pts.length < 3) return ''
  let x = Math.round(pts[0].x * q), y = Math.round(pts[0].y * q)
  let d = `M${num(x / q)} ${num(y / q)}l`
  let first = true, moves = 0
  for (let i = 1; i < pts.length; i++) {
    const nx = Math.round(pts[i].x * q), ny = Math.round(pts[i].y * q)
    if (nx === x && ny === y) continue
    for (const v of [num((nx - x) / q), num((ny - y) / q)]) {
      d += first || v[0] === '-' ? v : ` ${v}`
      first = false
    }
    x = nx
    y = ny
    moves++
  }
  // everything rounded onto one or two grid points: no area, and a bare `l` would void the rest of the path
  return moves < 2 ? '' : d + 'z'
}

const outlineD = (o: Outline) => {
  let d = `M${f1(o.start.x)} ${f1(o.start.y)}`
  for (const s of o.segs) d += s.kind === 'L' ? `L${f1(s.p1.x)} ${f1(s.p1.y)}` : `C${f1(s.c1.x)} ${f1(s.c1.y)} ${f1(s.c2.x)} ${f1(s.c2.y)} ${f1(s.p1.x)} ${f1(s.p1.y)}`
  return d + 'Z'
}

const ribbonsD = (rs: Ribbon[], tol: number) => rs.map((r) => polyD(ribbonOutline(r), tol)).join('')
const blobsD = (bs: Blob[], tol: number, k = 1) =>
  bs
    .map((b) => {
      if (k === 1) return polyD(b.poly, tol)
      const c = b.poly.reduce((s, p) => ({ x: s.x + p.x / b.poly.length, y: s.y + p.y / b.poly.length }), { x: 0, y: 0 })
      return polyD(b.poly.map((p) => ({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k })), tol)
    })
    .join('')

export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const toHex = (rgb: number[]) => '#' + rgb.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('')
const shade = (h: string, k: number) => toHex(hex(h).map((v) => v * k))
const mixHex = (a: string, b: string, t: number) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], t)))

/** Cromo líquido options from the finish: the field is coarser on the browser fast path. */
export const liquidOpts = (finish: Finish, fast: boolean): LiquidOpts => ({
  fusion: finish.fusion,
  inflate: finish.inflate,
  env: finish.env,
  tones: finish.tones,
  intensity: finish.intensity,
  blacks: finish.blacks,
  dryness: finish.dryness,
  variation: finish.variation,
  cells: fast ? LIQUID_FAST_CELLS : LIQUID_CELLS,
})

/** Thin tapered ribbons following a thick ribbon at fractions of its half-width (cuts, striations). */
export const cutsFor = (rs: Ribbon[], minHw: number, width: (hw: number) => number, fracs: (hw: number) => number[]) =>
  rs.flatMap((r) => {
    const maxHw = Math.max(...r.hw)
    if (maxHw < minHw) return []
    return fracs(maxHw).map((f) => {
      const pts = offsetLine(r, f)
      return { pts, hw: r.hw.map((w) => width(w) * smoothstep(minHw, minHw * 1.9, w) * Math.sqrt(Math.max(0, 1 - f * f))) }
    })
  })

/** Typical primary half-width in px: drives blur radii, cut widths and hatch rhythm. */
export const primaryHw = (scene: Scene) => {
  const prim = scene.ribbons.filter((r) => r.level === 0 && r.kind !== 'connector')
  return prim.length ? prim.reduce((s, r) => s + Math.max(...r.hw), 0) / prim.length : 40 * scene.unit
}

/** Grabado cuts along thick ribbons. */
export const engraveCuts = (scene: Scene, hwPx: number, I: number) => {
  const cutW = (hw: number) => clamp(hw * 0.045, 0.45, 3.2) * lerp(0.6, 1.35, I)
  return cutsFor(scene.ribbons.filter((r) => r.level <= 1), hwPx * 0.32, cutW, (hw) => (hw > hwPx * 0.9 ? [-0.62, -0.22, 0.2, 0.6] : hw > hwPx * 0.5 ? [-0.42, 0.38] : [0]))
}

/**
 * Plata/Cromo layer stack: inset fractions of a tube (dark rim → bright axis) with height √(1 − r²)-ish, and the
 * tone curve (height → value): chrome mixes satin with a banded horizon; graphite falls off softly to dark edges.
 */
/** `bands`: graphite layer count; the SVG filter blurs 10 into a smooth ridge, the vector PDF has no blur and wants 20. */
export const litPlan = (finish: Finish, fast: boolean, bands = 10) => {
  const chrome = finish.kind === 'chrome', I = finish.intensity
  const layers = fast ? [1, 0.75, 0.5, 0.25] : chrome ? [1, 0.88, 0.76, 0.64, 0.52, 0.4, 0.28, 0.16] : Array.from({ length: bands }, (_, i) => 1 - (i * 0.92) / bands)
  const heights = layers.map((k) => lerp(0.08, 1, (1 - k * 0.94) ** 0.85))
  const satin = [0.03, 0.12, 0.26, 0.44, 0.62, 0.78, 0.9, 1]
  const band = [0.02, 0.16, 0.5, 0.82, 0.38, 0.58, 0.9, 1]
  // graphite: a narrow soft ridge along the spine falling off to a dark rim that still reads against the ground
  // (a crisp silhouette, not a stroke dissolving into black)
  const graphite = [0.2, 0.46, 0.57, 0.65, 0.73, 0.82, 0.91, 0.99].map((v, i) => v * lerp(0.9, 1.05, I) + (i === 7 ? 0.03 * I : 0))
  const curve = chrome ? satin.map((v, i) => lerp(v, band[i], I * 0.85)) : graphite
  const at = (x: number) => {
    const t = clamp(x, 0, 1) * (curve.length - 1), i = Math.min(curve.length - 2, Math.floor(t))
    return lerp(curve[i], curve[i + 1], t - i)
  }
  const tint = hex(finish.ink)
  // flat tone of a layer without the filter (browser fast path, vector PDF)
  const flat = (li: number) => tint.map((v) => v * (chrome ? lerp(0.1, 1, heights[li] ** 1.15) : lerp(0.08, 1, at(heights[li]))))
  return { chrome, layers, heights, curve, tint, flat }
}

const scaleBlob = (poly: Pt[], k: number) => {
  if (k === 1) return poly
  const c = poly.reduce((s, p) => ({ x: s.x + p.x / poly.length, y: s.y + p.y / poly.length }), { x: 0, y: 0 })
  return poly.map((p) => ({ x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k }))
}

/** Polygons of every layer of the stack: inset body ribbons, membranes near the rim only, solids shrinking. */
export const litLayers = (scene: Scene, layers: number[]) => {
  const body = scene.ribbons.filter((r) => r.level < 3)
  const membranes = scene.blobs.filter((b) => b.kind === 'membrane')
  const solids = scene.blobs.filter((b) => b.kind !== 'membrane')
  return layers.map((k) => [
    ...(k === 1 ? body : body.map((r) => insetRibbon(r, k))).map(ribbonOutline),
    ...(k > 0.7 ? membranes.map((b) => scaleBlob(b.poly, k === 1 ? 1 : 0.6)) : []),
    ...solids.map((b) => scaleBlob(b.poly, k)),
  ])
}

/** Font outlines in the stack: ring strokes (clipped to the outline) from wide/bright to narrow/dark. */
export const fillRings = (n: number, em: number) => {
  const depth = em * 0.034
  return Array.from({ length: n - 1 }, (_, li) => ({ li: n - 2 - li, width: 2 * depth * (n - 1 - li) * (4 / n) }))
}

/** Cromo: brushed-metal striae, a few per primary stroke. */
export const striae = (body: Ribbon[], hwPx: number) =>
  cutsFor(body.filter((r) => r.level === 0), hwPx * 0.38, (hw) => clamp(hw * 0.014, 0.25, 1.1), (hw) => {
    const j = ((hw * 7919) % 1) * 0.2
    return hw > hwPx * 0.85 ? [-0.7 + j, -0.28 + j, 0.46 - j] : [-0.35 + j]
  })
export const striaeOpacity = (I: number) => 0.08 + 0.12 * I

/**
 * Plata: dense directional hatching along every stroke wide enough to carry it (pencil/airbrush striations), dark
 * hairlines with one in three light, offsets jittered per stroke and per line, in three broken-stroke rhythms.
 */
export const hatchLines = (body: Ribbon[]) => {
  const minHw = 1.6
  const out: { pts: Pt[]; light: boolean; rhythm: number }[] = []
  body.forEach((r, ri) => {
    const maxHw = Math.max(...r.hw)
    if (maxHw < minHw) return
    const n = clamp(Math.round(maxHw / 3), 2, 12)
    // a stroke's own phase (CPPN) sets its lateral offset and per-line jitter continuously, and its light/rhythm pattern
    // in three coarse bins (a small change of phase moves the lines a little, never re-rolls them); otherwise its index does
    const ph = r.phase
    const id = ph === undefined ? ri : Math.min(2, Math.floor(ph * 3))
    const j = ph === undefined ? (((ri + 1) * 0.618034) % 1) - 0.5 : ph - 0.5
    for (let q = 0; q < n; q++) {
      const h = ph === undefined ? (((id + 1) * 7.31 + q * 3.77) * 0.618034) % 1 : 0.5 + 0.5 * Math.sin(TAU * (ph + q * 0.618034))
      const f = clamp(-0.72 + (1.44 * (q + 0.5 + j * 0.6 + (h - 0.5) * 0.7)) / n, -0.74, 0.74)
      // keep only where the stroke is wide enough to carry a line at this offset
      const keep = offsetLine(r, f).filter((_, i) => r.hw[i] * Math.sqrt(1 - f * f) > minHw)
      if (keep.length >= 3) out.push({ pts: simplify(keep, 0.35), light: (q + id) % 3 === 0, rhythm: (q * 7 + id) % 3 })
    }
  })
  return out
}
/** Hatch stroke width, dash rhythms (px) and opacities. */
export const hatchStyle = (hwPx: number, I: number) => {
  const unit = clamp(hwPx * 0.9, 4, 40)
  return {
    width: clamp(hwPx * 0.022, 0.45, 1.1),
    dashes: [[2.2, 0.5, 0.9, 0.35, 3.1, 0.6], [1.4, 0.4, 2.6, 0.7, 0.7, 0.3], [3.4, 0.8, 1.1, 0.4]].map((d) => d.map((v) => v * unit)),
    dark: 0.22 + 0.12 * I,
    light: 0.2 + 0.18 * I,
  }
}
export const hairShade = (chrome: boolean) => (chrome ? 0.74 : 0.68)

/**
 * Reaction-diffusion striae (finish.texture 'rd'): Grabado cuts 4–5 thin cores per thick stroke in the background
 * colour (analysis §6: 2–4 fine cuts plus the forks); Plata lays ~7 fine dark striae per stroke at a graphite opacity.
 * Both swell toward the rim and thin on the spine. Polygons in canvas px, even-odd.
 */
export const rdCuts = (scene: Scene, hwPx: number, I: number) => rdStriae(scene, hwPx, { across: 4.5, level: lerp(0.31, 0.28, I), tone: 0.04 })
export const rdHatch = (scene: Scene, hwPx: number, I: number) => ({ polys: rdStriae(scene, hwPx, { across: 8, level: 0.29, tone: 0.05 }), opacity: 0.3 + 0.25 * I })

const svgOpen = (s: Scene, title?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${s.width}" height="${s.height}" viewBox="0 0 ${s.width} ${s.height}">${title ? `<title>${title.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</title>` : ''}`

/** What every finish starts from. */
const canvasOf = (scene: Scene, opts: RenderOpts) => {
  const { finish } = opts
  const tol = 0.22
  const bg = finish.background
  const ink = finish.ink
  const body = scene.ribbons.filter((r) => r.level < 3)
  const hairs = scene.ribbons.filter((r) => r.level === 3)
  const shapeD = ribbonsD(scene.ribbons, tol) + blobsD(scene.blobs, tol)
  const fillDefs = scene.fills.map((f, i) => `<path id="f${i}" d="${f.outlines.map(outlineD).join('')}"/><clipPath id="c${i}"><use href="#f${i}"/></clipPath>`).join('')
  const fillUses = (attrs: string) => scene.fills.map((_, i) => `<use href="#f${i}"${attrs}/>`).join('')
  // typical primary half-width in px drives blur radii and cut widths
  const hwPx = primaryHw(scene)
  const em = 1000 * scene.unit
  const I = finish.intensity

  const region = `filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${scene.width}" height="${scene.height}" color-interpolation-filters="sRGB"`
  return { scene, opts, finish, tol, bg, ink, body, hairs, shapeD, fillDefs, fillUses, hwPx, em, I, region }
}
type Painter = (p: ReturnType<typeof canvasOf>) => string

const mono: Painter = ({ scene, opts, bg, ink, shapeD, fillDefs, fillUses }) => {
  return `${svgOpen(scene, opts.title)}<defs>${fillDefs}</defs><rect width="${scene.width}" height="${scene.height}" fill="${bg}"/><g fill="${ink}"><path d="${shapeD}"/>${fillUses('')}</g></svg>`
}

const engrave: Painter = ({ scene, opts, finish, tol, bg, ink, shapeD, fillDefs, fillUses, hwPx, em, I, region }) => {
  // the browser fast path keeps the classic cuts in place of the (seconds-long) reaction-diffusion
  const rd = finish.texture === 'rd' && !opts.fast
  const cuts = rd ? [] : engraveCuts(scene, hwPx, I)
  // classic engraved inline parallel to the contour of the union (font outlines overlap, so erode the alpha instead of stroking contours)
  const gap = Math.max(1.2, em * 0.015 * lerp(0.8, 1.2, I))
  const lw = Math.max(0.8, gap * 0.36)
  // chained small erosions (erode a ∘ erode b = erode a+b): resvg's morphology cost grows with the radius squared
  const erode = (src: string, r: number, out: string) => {
    const n = Math.max(1, Math.ceil(r / 3))
    return Array.from({ length: n }, (_, i) => `<feMorphology in="${i ? `${out}${i - 1}` : src}" operator="erode" radius="${f1(r / n)}" result="${i === n - 1 ? out : `${out}${i}`}"/>`).join('')
  }
  const ring = (r0: number, k: number) => `${erode('SourceAlpha', r0, `a${k}`)}${erode(`a${k}`, lw, `b${k}`)}<feComposite in="a${k}" in2="b${k}" operator="out" result="r${k}"/>`
  const rings = I > 0.85 ? ring(gap, 0) + ring(gap * 2.4, 1) + '<feMerge result="r"><feMergeNode in="r0"/><feMergeNode in="r1"/></feMerge>' : ring(gap, 0).replace('result="r0"', 'result="r"')
  const filter = `<filter id="inline" ${region}>${rings}<feFlood flood-color="${bg}"/><feComposite in2="r" operator="in"/></filter>`
  const inlines = scene.fills.length ? `<g filter="url(#inline)">${fillUses('')}</g>` : ''
  return `${svgOpen(scene, opts.title)}<defs>${fillDefs}${filter}</defs><rect width="${scene.width}" height="${scene.height}" fill="${bg}"/><g fill="${ink}"><path d="${shapeD}"/>${fillUses('')}</g>${inlines}${rd ? `<path fill="${bg}" fill-rule="evenodd" d="${rdCuts(scene, hwPx, I).map((q) => polyD(q, tol)).join('')}"/>` : `<path fill="${bg}" d="${cuts.map((c) => polyD(ribbonOutline(c), tol)).join('')}"/>`}</svg>`
}

const liquid: Painter = ({ scene, opts, finish, tol, bg, ink, shapeD, fillDefs, fillUses, region }) => {
  const lq = liquidLayers(scene, liquidOpts(finish, !!opts.fast))
  const evenOdd = (fill: string, polys: Pt[][]) => (polys.length ? `<path fill="${fill}" fill-rule="evenodd" d="${polys.map((q) => polyD(q, tol)).join('')}"/>` : '')
  const flat = scene.ribbons.filter((r) => r.level === 3 || r.web), dew = scene.blobs.filter((b) => b.level === 3 || b.web)
  // print grain: ink specks on the paper and paper specks in the ink (raster filter, PNG only in effect)
  const G = opts.fast ? 0 : finish.grain
  const speck = (id: string, color: string, seed: number) => {
    const [r, gg, b] = hex(color).map(f2)
    return `<filter id="${id}" ${region}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 ${r} 0 0 0 0 ${gg} 0 0 0 0 ${b} ${f2(6 * G)} 0 0 0 ${f2(-6 * G * 0.74)}"/></filter>`
  }
  return (
    `${svgOpen(scene, opts.title)}<defs>${fillDefs}${G > 0 ? speck('pi', ink, 3) + speck('pp', bg, 9) : ''}</defs><rect width="${scene.width}" height="${scene.height}" fill="${bg}"/>` +
    `<g fill="${ink}"><path d="${shapeD}"/>${fillUses('')}</g>` +
    evenOdd(ink, lq.fused) +
    lq.tones.map((polys, i) => evenOdd(mixHex(ink, bg, liquidPaint(finish.tones)[i]), polys)).join('') +
    (flat.length || dew.length ? `<path fill="${ink}" d="${ribbonsD(flat, tol)}${blobsD(dew, tol)}"/>` : '') +
    (G > 0 ? `<rect width="${scene.width}" height="${scene.height}" filter="url(#pi)"/><rect width="${scene.width}" height="${scene.height}" filter="url(#pp)"/>` : '') +
    `</svg>`
  )
}

/** silver (Plata: airbrushed graphite) / chrome (Cromo: polished tubes) */
const lit: Painter = ({ scene, opts, finish, tol, bg, ink, body, hairs, shapeD, fillDefs, hwPx, em, I, region }) => {
  const plan = litPlan(finish, !!opts.fast)
  const chromeLook = plan.chrome
  const g = (v: number) => toHex([v, v, v])
  // fast path: no filter, the layers are tinted directly; otherwise they are heights for the filter
  const tone = (li: number) => (opts.fast ? toHex(plan.flat(li)) : g(plan.heights[li]))
  const blur = chromeLook ? clamp(hwPx * 0.085, 0.6, 8) : clamp(hwPx * 0.12, 0.8, 8)
  // the silhouette layer keeps 0.1 px; the blur hides finer detail in the inner layers, so their grid follows it: whole
  // pixels from 2 px of blur, half pixels from 1.2 px (the fast path has no blur and keeps full precision)
  const [gq, gtol] = opts.fast || blur < 1.2 ? [10, tol] : blur < 2 ? [2, 0.4] : [1, 0.6]
  const inner = (q: Pt[]) => polyD(q, gtol, gq)
  const layerPaths = litLayers(scene, plan.layers)
    .map((polys, li) => `<path fill="${tone(li)}" d="${polys.map((q) => (li ? inner(q) : polyD(q, tol))).join('')}"/>`)
    .join('')
  // font outlines: distance-to-edge layers from clipped ring strokes (dark rim → bright core)
  const fillHeight = scene.fills
    .map((_, i) => {
      const rings = fillRings(plan.layers.length, em).map(({ li, width }) => `<use href="#f${i}" stroke="${tone(li)}" stroke-width="${f1(width)}"/>`).join('')
      return `<g clip-path="url(#c${i})"><use href="#f${i}" fill="${tone(plan.layers.length - 1)}"/><g fill="none" stroke-linejoin="round">${rings}</g></g>`
    })
    .join('')
  const table = (ch: number) => plan.curve.map((v) => f2(v * plan.tint[ch])).join(' ')
  const W = scene.width, H = scene.height
  const look = chromeLook
    ? { blur, spec: [0.8 + I * 0.9, 14 + I * 16, 0.5 + I * 0.5], diffuse: [0.55 + 0.2 * I, 0.45 - 0.2 * I], grain: 0.04 + finish.grain * 0.1, freq: Math.max(0.35, 0.9 - finish.grain * 0.4) }
    : { blur, spec: [0.22 + I * 0.3, 5 + I * 4, 0.35], diffuse: [0.85, 0.22], grain: 0.06 + finish.grain * 0.12, freq: Math.max(0.6, 1.3 - finish.grain * 0.5) }
  const filters = opts.fast
    ? ''
    : `<filter id="plata" ${region}>` +
      `<feGaussianBlur in="SourceGraphic" stdDeviation="${f1(look.blur)}" result="hb"/>` +
      // opaque again after the blur: the rim keeps the average of the stroke's own layers instead of fading to the
      // transparent ground, so the silhouette stays hard and the gradation lives inside the stroke only
      `<feComponentTransfer in="hb" result="h"><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>` +
      `<feComponentTransfer in="h" result="c"><feFuncR type="table" tableValues="${table(0)}"/><feFuncG type="table" tableValues="${table(1)}"/><feFuncB type="table" tableValues="${table(2)}"/></feComponentTransfer>` +
      `<feColorMatrix in="h" type="luminanceToAlpha" result="ha"/>` +
      `<feSpecularLighting in="ha" surfaceScale="${f1(hwPx * 0.18 + 2)}" specularConstant="${f1(look.spec[0])}" specularExponent="${f1(look.spec[1])}" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="225" elevation="52"/></feSpecularLighting>` +
      `<feDiffuseLighting in="ha" surfaceScale="${f1(hwPx * 0.12 + 1)}" diffuseConstant="1" lighting-color="#ffffff" result="df"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting>` +
      `<feComposite in="c" in2="df" operator="arithmetic" k1="${f2(look.diffuse[0])}" k2="${f2(look.diffuse[1])}" k3="0" k4="0" result="lit"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="${f2(look.freq)}" numOctaves="2" seed="7" result="n"/>` +
      `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0.33 0.33 0.33 0 0" result="nm"/>` +
      `<feComposite in="lit" in2="n" operator="arithmetic" k1="0" k2="1" k3="${f2(look.grain)}" k4="${f2(-look.grain / 2)}" result="gr"/>` +
      `<feComposite in="sp" in2="SourceAlpha" operator="in" result="spi"/>` +
      `<feComposite in="gr" in2="spi" operator="arithmetic" k1="0" k2="1" k3="${f2(look.spec[2])}" k4="0" result="all"/>` +
      `<feComposite in="all" in2="SourceAlpha" operator="in"/>` +
      `</filter>` +
      (chromeLook ? `<filter id="halo" ${region}><feGaussianBlur stdDeviation="${f1(clamp(hwPx * 0.45, 3, 40))}"/></filter>` : '')
  const hatch = (() => {
    if (chromeLook) return `<path fill="#000000" opacity="${f2(striaeOpacity(I))}" d="${striae(body, hwPx).map((c) => polyD(ribbonOutline(c), tol)).join('')}"/>`
    if (opts.fast) return ''
    if (finish.texture === 'rd') {
      const rd = rdHatch(scene, hwPx, I)
      return `<path fill="#000000" fill-opacity="${f2(rd.opacity)}" fill-rule="evenodd" d="${rd.polys.map((q) => polyD(q, tol)).join('')}"/>`
    }
    const hs = hatchStyle(hwPx, I)
    const groups = new Map<string, string[]>()
    for (const l of hatchLines(body)) {
      const key = `${+l.light}${l.rhythm}`
      groups.set(key, [...(groups.get(key) ?? []), `M${l.pts.map((p) => `${f1(p.x)} ${f1(p.y)}`).join(' ')}`])
    }
    return (
      `<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${f2(hs.width)}">` +
      [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, ds]) => {
        const light = key[0] === '1', dash = hs.dashes[(+key.slice(1) + +light) % 3].map(f1).join(' ')
        return `<path stroke="${light ? ink : '#000000'}" stroke-opacity="${f2(light ? hs.light : hs.dark)}" stroke-dasharray="${dash}" d="${ds.join('')}"/>`
      }).join('') +
      `</g>`
    )
  })()
  return (
    `${svgOpen(scene, opts.title)}<defs>${filters}${fillDefs}${chromeLook && !opts.fast ? `<path id="shape" d="${shapeD}"/>` : ''}</defs>` +
    `<rect width="${W}" height="${H}" fill="${bg}"/>` +
    (opts.fast || !chromeLook ? '' : `<use href="#shape" fill="${shade(ink, 0.5)}" opacity="${f2(0.1 + 0.14 * I)}" filter="url(#halo)"/>`) +
    `<g${opts.fast ? '' : ' filter="url(#plata)"'}>${layerPaths}${fillHeight}</g>` +
    hatch +
    `<path fill="${shade(ink, hairShade(chromeLook))}" d="${ribbonsD(hairs, tol)}"/>` +
    `</svg>`
  )
}

const PAINTERS: Record<Finish['kind'], Painter> = { mono, engrave, silver: lit, chrome: lit, liquid }
export const renderSvg = (scene: Scene, opts: RenderOpts): string => PAINTERS[opts.finish.kind](canvasOf(scene, opts))
