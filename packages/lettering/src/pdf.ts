/**
 * Scene → single-page PDF, vector except for a given `picture`, no dependencies. The page is the canvas at 96 dpi (1 px = 0.75 pt).
 * - mono: exact.
 * - engrave (Grabado): exact, except the contour inlines inside font outlines (an SVG erosion filter), left out.
 * - silver / chrome (Plata / Cromo): with `picture`, the shaded image itself fills the page, since flat vector tones
 *   cannot hold a continuous metal. Without it, the inset layer stack in flat tones plus the graphite hatching.
 * Streams are Flate-compressed when `deflate` (zlib format, e.g. node:zlib deflateSync) is given.
 */
import { ribbonOutline } from './brush'
import { type Outline, type Pt, clamp, simplify } from './geom'
import { liquidLayers, liquidPaint } from './liquid-finish'
import { engraveCuts, fillRings, hairShade, hatchLines, hatchStyle, hex, liquidOpts, litLayers, litPlan, primaryHw, rdCuts, rdHatch } from './render'
import type { Finish } from './schema'
import type { Scene } from './types'

/** `rows`: RGB rows, each led by its PNG filter byte, zlib-compressed (a PNG's own IDAT). */
export type Picture = { width: number; height: number; rows: Uint8Array }
export type PdfOpts = { finish: Finish; title?: string; picture?: Picture; deflate?: (bytes: Uint8Array) => Uint8Array }

const n = (v: number) => {
  const r = Math.round(v * 100) / 100
  return Object.is(r, -0) ? '0' : String(r)
}
const rgb = (c: number[]) => c.map((v) => n(clamp(v, 0, 1))).join(' ')

const polyOps = (poly: Pt[], tol: number) => {
  const pts = simplify(poly, tol)
  if (pts.length < 3) return ''
  return `${n(pts[0].x)} ${n(pts[0].y)} m\n${pts.slice(1).map((p) => `${n(p.x)} ${n(p.y)} l\n`).join('')}h\n`
}
const lineOps = (pts: Pt[]) => `${n(pts[0].x)} ${n(pts[0].y)} m\n${pts.slice(1).map((p) => `${n(p.x)} ${n(p.y)} l\n`).join('')}`
const outlineOps = (o: Outline) =>
  `${n(o.start.x)} ${n(o.start.y)} m\n` +
  o.segs.map((s) => (s.kind === 'L' ? `${n(s.p1.x)} ${n(s.p1.y)} l\n` : `${n(s.c1.x)} ${n(s.c1.y)} ${n(s.c2.x)} ${n(s.c2.y)} ${n(s.p1.x)} ${n(s.p1.y)} c\n`)).join('') +
  'h\n'

/** PDF text string: UTF-16BE with BOM, as hex. */
const pdfText = (s: string) => `<FEFF${[...s].flatMap((ch) => { const c = ch.codePointAt(0)!; return c > 0xffff ? [0xd800 + ((c - 0x10000) >> 10), 0xdc00 + ((c - 0x10000) & 0x3ff)] : [c] }).map((u) => u.toString(16).padStart(4, '0')).join('')}>`

export const renderPdf = (scene: Scene, opts: PdfOpts): Uint8Array<ArrayBuffer> => {
  const { finish } = opts
  const tol = 0.3
  const W = scene.width, H = scene.height
  const ink = hex(finish.ink), bg = hex(finish.background)
  const I = finish.intensity
  const hwPx = primaryHw(scene)
  const em = 1000 * scene.unit
  const alphas = new Map<string, string>()
  const gs = (a: number) => {
    const k = n(a)
    if (!alphas.has(k)) alphas.set(k, `G${alphas.size}`)
    return `/${alphas.get(k)} gs\n`
  }
  const out: string[] = [`0.75 0 0 -0.75 0 ${n(H * 0.75)} cm\n`, `${rgb(bg)} rg 0 0 ${W} ${H} re f\n`]
  const fill = (color: number[], ops: string) => ops && out.push(`${rgb(color)} rg\n${ops}f\n`)
  const evenOdd = (color: number[], ops: string) => ops && out.push(`${rgb(color)} rg\n${ops}f*\n`)
  const fontFills = (color: number[]) => scene.fills.forEach((f) => fill(color, f.outlines.map(outlineOps).join('')))

  const liquid = () => {
    // Cromo líquido is flat tones already: exact in vector, only the print grain (a raster filter) is left out
    const lq = liquidLayers(scene, liquidOpts(finish, false))
    fill(ink, scene.ribbons.map((r) => polyOps(ribbonOutline(r), tol)).join('') + scene.blobs.map((b) => polyOps(b.poly, tol)).join(''))
    fontFills(ink)
    evenOdd(ink, lq.fused.map((q) => polyOps(q, tol)).join(''))
    lq.tones.forEach((polys, i) => evenOdd(ink.map((v, c) => v + (bg[c] - v) * liquidPaint(finish.tones)[i]), polys.map((q) => polyOps(q, tol)).join('')))
    fill(ink, scene.ribbons.filter((r) => r.level === 3 || r.web).map((r) => polyOps(ribbonOutline(r), tol)).join('') + scene.blobs.filter((b) => b.level === 3 || b.web).map((b) => polyOps(b.poly, tol)).join(''))
  }
  const flat = () => {
    fill(ink, scene.ribbons.map((r) => polyOps(ribbonOutline(r), tol)).join('') + scene.blobs.map((b) => polyOps(b.poly, tol)).join(''))
    fontFills(ink)
    if (finish.kind === 'engrave')
      if (finish.texture === 'rd') evenOdd(bg, rdCuts(scene, hwPx, I).map((q) => polyOps(q, tol)).join(''))
      else fill(bg, engraveCuts(scene, hwPx, I).map((c) => polyOps(ribbonOutline(c), tol)).join(''))
  }
  const lit = () => {
    const plan = litPlan(finish, false, 40)
    litLayers(scene, plan.layers).forEach((polys, li) => fill(plan.flat(li), polys.map((q) => polyOps(q, tol)).join('')))
    for (const f of scene.fills) {
      const path = f.outlines.map(outlineOps).join('')
      out.push(`q\n${path}W n\n${rgb(plan.flat(plan.layers.length - 1))} rg\n${path}f\n1 j\n`)
      for (const r of fillRings(plan.layers.length, em)) out.push(`${rgb(plan.flat(r.li))} RG ${n(r.width)} w\n${path}S\n`)
      out.push('Q\n')
    }
    const body = scene.ribbons.filter((r) => r.level < 3)
    if (plan.chrome) {
      // polished: nothing engraved over the metal
    } else if (finish.texture === 'rd') {
      const rd = rdHatch(scene, hwPx, I)
      out.push(`q\n${gs(rd.opacity)}`)
      evenOdd([0, 0, 0], rd.polys.map((q) => polyOps(q, tol)).join(''))
      out.push('Q\n')
    } else {
      const hs = hatchStyle(hwPx, I)
      const all = hatchLines(body)
      out.push(`q\n1 J 1 j ${n(hs.width)} w\n`)
      for (const light of [false, true])
        for (let k = 0; k < 3; k++) {
          const lines = all.filter((l) => l.light === light && l.rhythm === k)
          if (!lines.length) continue
          out.push(gs(light ? hs.light : hs.dark), `${rgb(light ? ink : [0, 0, 0])} RG [${hs.dashes[(k + +light) % 3].map(n).join(' ')}] 0 d\n`, lines.map((l) => lineOps(l.pts)).join(''), 'S\n')
        }
      out.push('Q\n')
    }
    fill(ink.map((v) => v * hairShade(plan.chrome)), scene.ribbons.filter((r) => r.level === 3).map((r) => polyOps(ribbonOutline(r), tol)).join(''))
  }
  const painters: Record<Finish['kind'], () => void> = { mono: flat, engrave: flat, silver: lit, chrome: lit, liquid }
  const pic = opts.picture
  if (pic) out.push(`q ${W} 0 0 -${H} 0 ${H} cm /P Do Q\n`)
  else painters[finish.kind]()

  const enc = new TextEncoder()
  const raw = enc.encode(out.join(''))
  const content = opts.deflate ? opts.deflate(raw) : raw
  const pageW = n(W * 0.75), pageH = n(H * 0.75)
  const states = [...alphas].map(([a, name]) => `/${name}<</Type/ExtGState/ca ${a}/CA ${a}>>`).join('')
  const objects: (string | [string, Uint8Array])[] = [
    '<</Type/Catalog/Pages 2 0 R>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pageW} ${pageH}]/Resources<</ExtGState<<${states}>>${pic ? '/XObject<</P 6 0 R>>' : ''}>>/Contents 4 0 R>>`,
    [`<</Length ${content.length}${opts.deflate ? '/Filter/FlateDecode' : ''}>>`, content],
    `<</Producer ${pdfText('Font Lab lettering')}${opts.title ? `/Title ${pdfText(opts.title)}` : ''}>>`,
    ...(pic ? [[`<</Type/XObject/Subtype/Image/Width ${pic.width}/Height ${pic.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode/DecodeParms<</Predictor 15/Colors 3/Columns ${pic.width}>>/Length ${pic.rows.length}>>`, pic.rows] as [string, Uint8Array]] : []),
  ]
  const chunks: Uint8Array[] = [enc.encode('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')]
  let size = chunks[0].length
  const push = (b: Uint8Array) => (chunks.push(b), (size += b.length))
  const offsets = objects.map((o, i) => {
    const at = size
    if (typeof o === 'string') push(enc.encode(`${i + 1} 0 obj\n${o}\nendobj\n`))
    else {
      push(enc.encode(`${i + 1} 0 obj\n${o[0]}\nstream\n`))
      push(o[1])
      push(enc.encode('\nendstream\nendobj\n'))
    }
    return at
  })
  const xref = size
  push(enc.encode(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objects.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xref}\n%%EOF\n`))
  const bytes = new Uint8Array(size)
  chunks.reduce((at, c) => (bytes.set(c, at), at + c.length), 0)
  return bytes
}
