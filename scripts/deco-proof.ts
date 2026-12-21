// Proposal sheets for the deco library (engine SVG → PNG).
// bun scripts/deco-proof.ts [prisma|estencil|orbita|sigilo|board|grid] …
import { Resvg } from '@resvg/resvg-js'
import { buildWithParams, contoursToSvgPath, decoProject, glyphDefs, kernFor, paramsAt, type Glyph, type KernPair, type Params, type Project } from '@lab/engine'

const OUT = `${import.meta.dir}/../out`
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

const prisma = decoProject('prisma', 'prisma')
const orbita = decoProject('orbita', 'orbita')
const sigilo = decoProject('sigilo', 'sigilo')

type Face = { p: Project; params: Params }
const face = (p: Project, loc: Record<string, number>): Face => ({ p, params: paramsAt(p, loc) })

const build = (f: Face) => {
  const glyphs = buildWithParams(f.p, f.params)
  const pairs = new Map(kernFor(f.p, glyphs, f.params).map((k: KernPair) => [`${k.left} ${k.right}`, k.value]))
  const defs = new Map(glyphDefs(f.p.charset, f.p.library).map((d) => [d.name, d]))
  const kern = (l: string, r: string) => {
    for (const a of [l, defs.get(l)?.kr && `@KR_${defs.get(l)!.kr}`]) for (const b of [r, defs.get(r)?.kl && `@KL_${defs.get(r)!.kl}`]) {
      const v = a && b ? pairs.get(`${a} ${b}`) : undefined
      if (v !== undefined) return v
    }
    return 0
  }
  return { glyphs, byChar: new Map(glyphs.filter((g) => g.unicode !== null).map((g) => [String.fromCodePoint(g.unicode!), g])), kern }
}
const cache = new Map<Face, ReturnType<typeof build>>()
const built = (f: Face) => cache.get(f) ?? (cache.set(f, build(f)), cache.get(f)!)

const line = (f: Face, text: string) => {
  const b = built(f)
  let x = 0
  let prev: Glyph | undefined
  const placed: { g: Glyph; x: number }[] = []
  for (const ch of text) {
    const g = b.byChar.get(ch) ?? b.glyphs.find((q) => q.name === '.notdef')!
    if (prev) x += b.kern(prev.name, g.name)
    placed.push({ g, x })
    x += g.advance
    prev = g
  }
  return { placed, width: x }
}

type Block = { h: number; svg: (y: number, W: number) => string }
const PAD = 48

const textBlock = (f: Face, text: string, size: number, color: string, maxW: number): Block => {
  const l = line(f, text), s = Math.min(size, (maxW - 2 * PAD) / l.width * 1000) / 1000
  return {
    h: s * 1250,
    svg: (y) => `<g fill="${color}" transform="translate(${PAD} ${(y + s * 1000).toFixed(1)}) scale(${s} ${-s})">${l.placed.map(({ g, x }) => `<path transform="translate(${x.toFixed(1)} 0)" d="${contoursToSvgPath(g.contours)}"/>`).join('')}</g>`,
  }
}
const label = (text: string, color: string): Block => ({ h: 34, svg: (y) => `<text x="${PAD}" y="${y + 22}" font-family="Helvetica, Arial" font-size="17" letter-spacing="1" fill="${color}">${esc(text)}</text>` })
const gap = (h: number): Block => ({ h, svg: () => '' })

/** Glyph grid: cells with baseline/letter-height guides. */
const grid = (f: Face, chars: string, cols: number, color: string, guide: string, W: number): Block => {
  const b = built(f), cw = (W - 2 * PAD) / cols, s = (cw * 0.62) / 1000, ch = 1250 * s
  const items = [...chars].map((c) => b.byChar.get(c)).filter((g): g is Glyph => !!g)
  const rows = Math.ceil(items.length / cols)
  return {
    h: rows * ch + 10,
    svg: (y) =>
      items.map((g, i) => {
        const cx = PAD + (i % cols) * cw, cy = y + Math.floor(i / cols) * ch
        const ox = (cw / s - g.advance) / 2
        const base = cy + 1010 * s
        return `<line x1="${cx + 4}" x2="${cx + cw - 4}" y1="${base}" y2="${base}" stroke="${guide}" stroke-width="1"/><line x1="${cx + 4}" x2="${cx + cw - 4}" y1="${base - f.params.capHeight * s}" y2="${base - f.params.capHeight * s}" stroke="${guide}" stroke-width="1"/><g fill="${color}" transform="translate(${cx + ox * s} ${base}) scale(${s} ${-s})"><path d="${contoursToSvgPath(g.contours)}"/></g>`
      }).join(''),
  }
}

const render = async (file: string, W: number, bg: string, blocks: Block[]) => {
  let y = PAD
  const body = blocks.map((b) => {
    const s = b.svg(y, W)
    y += b.h
    return s
  })
  const H = Math.ceil(y + PAD)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="${bg}"/>${body.join('')}</svg>`
  await Bun.write(`${OUT}/${file}`, new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng())
  console.log('wrote', `${OUT}/${file}`)
}

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const EXTRA = 'ÁÉÍÓÚÜÑÀÈÌÒÙÇ0123456789'
const PUNCT = '.,:;…!¡?¿\'"‘’“”«»‹›-–—()/&@#%€$ªº·'
const L1 = '¿QUÉ ÑANDÚ VELOZ JUGÓ AL FÚTBOL? ¡SÍ, AÑO 2026!'
const L2 = 'MAÑANA · CORAZÓN · PINGÜINO'

const sheet = async (file: string, title: string, faces: [string, Face][], ink: string, bg: string, guide: string) => {
  const W = 1800
  const [main] = faces
  await render(file, W, bg, [
    label(title, guide === '#ddd' ? '#666' : '#aaa'),
    gap(8),
    grid(main[1], AZ, 13, ink, guide, W),
    grid(main[1], EXTRA, 13, ink, guide, W),
    grid(main[1], PUNCT, 18, ink, guide, W),
    gap(20),
    ...faces.flatMap(([name, f]) => [label(name, guide === '#ddd' ? '#888' : '#999'), textBlock(f, L1, 150, ink, W), textBlock(f, L2, 150, ink, W), gap(14)]),
  ])
}

const which = process.argv.slice(2)
const want = (k: string) => !which.length || which.includes(k)

if (want('prisma'))
  await sheet('deco-prisma.png', 'PRISMA — unicase sólida · triángulos equiláteros + círculos · cortes 0°/45°', [['Black', face(prisma, { wght: 900, STEN: 0 })], ['Regular', face(prisma, { wght: 400, STEN: 0 })]], '#111', '#fff', '#ddd')
if (want('estencil'))
  await sheet('deco-estencil.png', 'ESTÉNCIL — mismo sistema, eje STEN 0 → 100 (hueco 0 → 60 u)', [['Black · STEN 100', face(prisma, { wght: 900, STEN: 100 })], ['Black · STEN 50', face(prisma, { wght: 900, STEN: 50 })], ['Regular · STEN 100', face(prisma, { wght: 400, STEN: 100 })]], '#111', '#fff', '#ddd')
if (want('orbita'))
  await sheet('deco-orbita.png', 'ÓRBITA — vértices suavizados · cortes en arco · unicase legible (e, d, h)', [['Black', face(orbita, { wght: 900 })], ['Regular', face(orbita, { wght: 400 })]], '#111', '#fff', '#ddd')
if (want('sigilo'))
  await sheet('deco-sigilo.png', 'SIGILO — monolínea de geometría sagrada · hairline → medium', [['Regular', face(sigilo, { wght: 400 })], ['Thin', face(sigilo, { wght: 100 })], ['Medium', face(sigilo, { wght: 500 })]], '#f2efe8', '#1f1f1f', '#3a3a3a')
if (want('board')) {
  const W = 2000
  await render('deco-board.png', W, '#14b8b8', [
    label('PRISMA · ESTÉNCIL · ÓRBITA · SIGILO — propuestas display con soporte español', '#0b4f4f'),
    textBlock(face(prisma, { wght: 900, STEN: 0 }), 'PRISMA ÑANDÚ', 330, '#0d0d0d', W),
    textBlock(face(prisma, { wght: 900, STEN: 100 }), 'ESTÉNCIL 2026', 330, '#ffffff', W),
    textBlock(face(orbita, { wght: 900 }), 'ÓRBITA · CORAZÓN', 260, '#0d0d0d', W),
    textBlock(face(sigilo, { wght: 400 }), 'SIGILO ¿AÑO? ¡SÍ!', 260, '#ffffff', W),
    gap(10),
    textBlock(face(prisma, { wght: 900, STEN: 0 }), L1, 120, '#0d0d0d', W),
    textBlock(face(prisma, { wght: 900, STEN: 100 }), L2, 120, '#ffffff', W),
  ])
}

/** Text set from the compiled static TTFs (resvg shaping), to check the shipped fonts rather than the engine preview. */
if (want('ttf')) {
  const W = 2000, rel = (dir: string, f: string) => `${OUT}/release-${dir}/static/${f}`
  const rows: [string, string, string, number, string][] = [
    ['Prisma Display Black — TTF', rel('prisma', 'PrismaDisplay-Black.ttf'), 'Prisma Display Black', 50, L1],
    ['Prisma Display Black Stencil — TTF', rel('prisma', 'PrismaDisplay-BlackStencil.ttf'), 'Prisma Display Black Stencil', 50, L2],
    ['Orbita Display Black — TTF', rel('orbita', 'OrbitaDisplay-Black.ttf'), 'Orbita Display Black', 50, L1],
    ['Sigilo Display Regular — TTF', rel('sigilo', 'SigiloDisplay-Regular.ttf'), 'Sigilo Display', 58, L1],
    ['Sigilo Display Thin — TTF', rel('sigilo', 'SigiloDisplay-Thin.ttf'), 'Sigilo Display Thin', 58, L2],
  ]
  const strip = (file: string, family: string, size: number, text: string) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(size * 1.5)}"><text x="${PAD}" y="${Math.round(size * 1.1)}" font-family="${family}" font-size="${size}" fill="#f2efe8">${esc(text)}</text></svg>`
    return Buffer.from(new Resvg(svg, { font: { fontFiles: [file], loadSystemFonts: false, defaultFontFamily: family } }).render().asPng()).toString('base64')
  }
  await render('deco-ttf.png', W, '#1f1f1f', rows.flatMap(([name, file, family, size, text]): Block[] => {
    const h = Math.round(size * 1.5), png = strip(file, family, size, text)
    return [label(name, '#999'), { h: h + 12, svg: (y) => `<image x="0" y="${y}" width="${W}" height="${h}" href="data:image/png;base64,${png}"/>` }]
  }))
}
