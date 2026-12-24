/** Trial: a book family with its italic. `bun scripts/pruebas/libro.ts [folder]` */
import { join } from 'node:path'
import { allDefs } from '@lab/engine'
import { Resvg } from '@resvg/resvg-js'
import { openTrial } from './lab'

type Edit = { paramDeltas?: Record<string, number>; nudges?: { stroke: number; node: number; dx: number; dy: number }[]; lsb?: number; rsb?: number }
type Fixes = [glyphs: string, edit: Edit, why: string][]

const BRIEF = {
  intent: 'texto', purpose: 'Lectura larga en libro, de 9 a 12 puntos', useCases: ['text', 'editorial'], personality: ['sobria', 'firme', 'pareja'], languages: ['es', 'en'],
  constraints: 'Gris de página continuo; ninguna letra llama la atención. La cursiva acompaña a la redonda con el mismo color.',
}
/** What a small size asks of Romana: taller x, less contrast, thicker joins and serifs, more air. */
const TEXT = { xHeight: 474, capHeight: 648, ascender: 712, descender: -232, stress: -14, squareness: 0.08, overshoot: 0.016, aperture: 0.7, serifWeight: 0.8, serifTip: 0.65, serifBracket: 0.6, serifLength: 0.5, ball: 0 }
const ROMAN = {
  light: { ...TEXT, weight: 65, contrast: 0.4, joinThin: 0.95, spacing: 1.08 },
  regular: { ...TEXT, weight: 84, contrast: 0.47, joinThin: 0.92, spacing: 1.08 },
  bold: { ...TEXT, weight: 126, contrast: 0.6, joinThin: 0.8, spacing: 1.04, width: 1.05, serifLength: 0.3, ball: 0.45 },
}
const ITALIC = {
  light: { width: 1, spacing: 1.04 },
  regular: { width: 1, spacing: 1.04 },
  bold: { width: 1.04, spacing: 1 },
}
const ROMAN_FIXES: Fixes = [
  ['C D G O Q', { paramDeltas: { width: -0.07 } }, 'redondas anchas frente a la minúscula'],
  ['B D E F H I K L M N P R', { lsb: 10, rsb: 8 }, 'serifas de las mayúsculas pegadas'],
  ['J', { lsb: -14, rsb: 8 }, 'hueco delante de la J'],
  ['zero one two three four five six seven eight nine', { paramDeltas: { capHeight: -44 } }, 'cifras a tres cuartos: 1847 no asoma en la línea'],
  ['f', { paramDeltas: { width: -0.22 }, rsb: 8 }, 'el gancho choca con i, l y f'],
  ['c', { rsb: -14 }, 'blanco detrás de la c'],
  ['v w y', { lsb: -8, rsb: -6 }, 'diagonales sueltas entre astas'],
  ['x', { lsb: -8 }, 'diagonales sueltas entre astas'],
  ['s', { paramDeltas: { width: 0.13 }, lsb: -16, rsb: -8 }, 'estrecha y con más blanco a los lados que la o'],
  ['a', { nudges: [{ stroke: 1, node: 2, dx: 9, dy: 8 }] }, 'el pie acaba en un bulto'],
  ['three', { nudges: [{ stroke: 1, node: 0, dx: 12, dy: 10 }] }, 'muesca donde se juntan los dos arcos'],
  ['ampersand', { nudges: [{ stroke: 0, node: 0, dx: -4, dy: 4 }] }, 'el brazo asoma bajo su serifa'],
]
const F_KERN = { 'f space': 50, 'f i': 16, 'f j': 16, 'f l': 24, 'f h': 24, 'f k': 24, 'f b': 24, 'f f': 10, 'f iacute': 40, 'f parenright': 60, 'f bracketright': 50, 'f quotedblright': 60, 'f quoteright': 60, 'f question': 40, 'f exclam': 40 }
const ITALIC_FIXES: Fixes = [
  ['A B E F H K L M N P R T U V W X Y Z', { paramDeltas: { width: -0.08 } }, 'mayúsculas anchas frente a la cursiva'],
  ['B D E F H I K L M N P R', { lsb: 24, rsb: 20 }, 'serifas de las mayúsculas pegadas'],
  ['H', { lsb: 34 }, 'HH se tocan por arriba al inclinarse'],
  ['n m u i dotlessi', { paramDeltas: { width: 0.1 }, lsb: -24, rsb: -24 }, 'más bloque y menos aire: entre letras había más blanco que dentro'],
  ['h l', { paramDeltas: { width: 0.1 }, lsb: -20, rsb: -24 }, 'más bloque y menos aire; ascendentes sueltas'],
  ['k', { paramDeltas: { width: 0.1 }, lsb: -20, rsb: -18 }, 'más bloque y menos aire; blanco detrás de la pierna'],
  ['r', { paramDeltas: { width: 0.1 }, lsb: -24, rsb: -6 }, 'más bloque y menos aire'],
  ['y', { paramDeltas: { width: 0.1 }, lsb: -24, rsb: -8 }, 'más bloque y menos aire'],
  ['b', { paramDeltas: { width: 0.1 }, lsb: -20, rsb: 8 }, 'más bloque; la panza, pegada a la letra siguiente'],
  ['p thorn', { paramDeltas: { width: 0.1 }, lsb: -24, rsb: 8 }, 'más bloque; la panza, pegada a la letra siguiente'],
  ['d', { paramDeltas: { width: 0.1 }, lsb: 6, rsb: -24 }, 'más bloque; la panza, pegada a la letra de delante'],
  ['q', { paramDeltas: { width: 0.1 }, lsb: 6, rsb: -12 }, 'más bloque; la panza, pegada a la letra de delante'],
  ['a', { paramDeltas: { width: 0 }, lsb: 6, rsb: -24 }, 'más ancha que las demás redondas'],
  ['o oslash', { paramDeltas: { width: 0.13 }, lsb: 8, rsb: 8 }, 'redonda estrecha y pegada a las astas'],
  ['e', { paramDeltas: { width: 0.3 }, lsb: 8, rsb: 8 }, 'mucho más estrecha que la a; en eg se tocaban'],
  ['c', { paramDeltas: { width: 0.25 }, lsb: 8, rsb: -4 }, 'más estrecha que las demás redondas'],
  ['s', { paramDeltas: { width: 0.25 }, lsb: 0, rsb: 4 }, 'la más estrecha de todas'],
  ['g', { paramDeltas: { width: 0.14 }, lsb: 12, rsb: -8 }, 'estrecha y pegada a la letra de delante'],
  ['x z', { paramDeltas: { width: 0.17 }, lsb: 0, rsb: 2 }, 'estrechas y apelotonadas entre sí'],
  ['t', { paramDeltas: { width: 0.07 }, lsb: 10, rsb: -24 }, 'pegada a la letra de delante'],
  ['v w', { paramDeltas: { width: 0.1 }, lsb: -12, rsb: 6 }, 'pegadas a la letra siguiente'],
  ['ae oe', { paramDeltas: { width: 0.1 }, lsb: 6, rsb: 0 }, 'siguen a la a, la o y la e'],
  ['j', { lsb: -28 }, 'hueco en aj'],
]
/** The cursive k with its leg stepping out: the library's drops beside the stem and clots there. */
const K_LEG = [{ d: 'M41.3 189.6C124.6 251.2 224.6 421.9 297.6 407.6' }, { d: 'M99.5 237C170.1 256 196.9 199.1 198.5 104.3C199.9 42.7 211.7 11.7 242.9 11.7C269.6 11.7 296.1 33.2 318.6 80.6' }]
const PARAGRAPH = [
  'El viejo archivero abrió la caja y encontró, entre papeles', 'que nadie había leído, una carta sin fecha. «¿Quién la dejó', 'aquí?», preguntó. Afuera llovía; la ñ, la ü y el año 1847', 'seguían en su sitio.',
  'The keeper of the lighthouse wrote every evening, a few', 'lines at most: the weather, the ships, the quality of light.', '“Fog again,” he noted; “nothing passes but the hours.”',
].join('\n')
const WORDS = 'página gente agregue\nsegunda legítimo eges\nstrategy kerry skirt\nof the · of light · if a\nnanenonc ngnsnrntny'
const ALPHABET = 'abcdefghijklmnñ\nopqrstuvwxyz ßæœ\náéíóúüç àêõ\nABCDEFGHIJKLM\nNÑOPQRSTUVW\nXYZ&ÆŒ ÁÉÍÓÚÜ\n0123456789 €$%\n¿?¡! “a” «b» (c) [d] —–-*§@'

const t = await openTrial('libro')
const tune = async (id: string, dna: Record<string, object>, fixes: Fixes) => {
  for (const [master, params] of Object.entries(dna)) await t.apply(id, 'propose_params', { master, params })
  for (const [glyphs, edit, rationale] of fixes) for (const glyph of glyphs.split(' ')) {
    // an edit replaces the last one: later rows add to it
    const { drawing, retouch, ...had } = (await t.project(id)).glyphEdits[glyph] ?? {}
    await t.apply(id, 'set_glyph_edit', { glyph, edit: { ...had, ...edit, paramDeltas: { ...had.paramDeltas, ...edit.paramDeltas } }, rationale })
  }
  // an accented letter takes the knobs of its base but not its sides, and the italic arrives with those of the roman
  const p = await t.project(id)
  for (const { name, base } of allDefs(p)) {
    const { drawing, retouch, ...edit } = p.glyphEdits[base ?? ''] ?? {}
    if (base && (edit.lsb || edit.rsb || p.glyphEdits[name]) && !p.glyphEdits[name]?.drawing) await t.apply(id, 'set_glyph_edit', { glyph: name, edit: Object.keys(edit).length ? edit : null, rationale: `los mismos lados que ${base}` })
  }
}
/** The same words in several projects, side by side: the tool renders one project at a time. */
const beside = async (file: string, ids: string[], input: object) => {
  let x = 0, h = 0
  const parts: string[] = []
  for (const id of ids) {
    const { data } = (await t.tool(id, 'render_specimen', input)).images![0], png = Buffer.from(data, 'base64'), w = png.readUInt32BE(16), high = png.readUInt32BE(20)
    parts.push(`<image x="${x}" width="${w}" height="${high}" href="data:image/png;base64,${data}"/>`)
    x += w
    h = Math.max(h, high)
  }
  await Bun.write(join(t.dir, 'laminas', `${file}.png`), new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${h}">${parts.join('')}</svg>`, { background: '#fff' }).render().asPng())
}
/** The cursive hooks end in a drop heavier than their stem; the roman ends in a pen cut. */
const soften = async (id: string) => {
  for (const [glyph, { drawing }] of Object.entries((await t.project(id)).glyphEdits)) if (drawing?.kind === 'strokes') {
    const strokes = drawing.strokes.map((s, n) => ({ ...s, ...(glyph === 'k' && n && K_LEG[n - 1]), ws: s.ws?.map((w, k, all) => (all.length > 2 && w > 0.9 && s.ends?.[k ? 1 : 0] === 'round' && (!k || k === all.length - 1) ? w * 0.72 : w)) }))
    if (JSON.stringify(strokes) !== JSON.stringify(drawing.strokes)) await t.apply(id, 'draw_glyph', { glyph, strokes, lsb: drawing.lsb, rsb: drawing.rsb, rationale: 'gotas del grosor de la pluma, como en la redonda' })
  }
}
try {
  const p = await t.create('Alcuza Libro', 'romana', BRIEF)
  await tune(p.id, ROMAN, ROMAN_FIXES)
  await t.apply(p.id, 'set_kerning', { manual: { ...F_KERN, 'r t': 12, 's t': 10 }, rationale: 'sin ligaduras, la f necesita sitio antes de astas altas, puntos y el espacio; rt y st casi se tocan' })
  await t.apply(p.id, 'set_meta', { meta: { version: '1.000', description: 'Romana de texto con cursiva, para lectura larga de 9 a 12 puntos.' } })
  const i = await t.italic(p.id)
  await soften(i.id)
  await tune(i.id, ITALIC, ITALIC_FIXES)
  await t.apply(i.id, 'set_kerning', { manual: { ...F_KERN, 'f space': 40, 'r t': 24, 'x y': 16, 'iacute t': 14, 'i j': -30, 'a j': -16, 'u j': -20, 'n j': -20 }, rationale: 'el gancho de la j cuelga y su asta puede acercarse; el de la f necesita sitio; la gota de la r tocaba la t' })
  for (const [id, half] of [[p.id, 'redonda'], [i.id, 'cursiva']]) {
    await t.sheet(id, `parrafo-${half}`, { text: PARAGRAPH, size: 24, locations: [400] })
    await t.sheet(id, `parrafo-pesos-${half}`, { text: PARAGRAPH, size: 16, locations: [300, 400, 700] })
    await t.sheet(id, `pesos-${half}`, { text: 'Hamburgefonstiv\naegikrsty RQS& 1847', size: 88, locations: [300, 400, 700] })
    await t.sheet(id, `palabras-${half}`, { text: WORDS, size: 72, locations: [400] })
    await t.sheet(id, `alfabeto-${half}`, { text: ALPHABET, size: 88, locations: [400] })
  }
  await beside('redonda-y-cursiva', [p.id, i.id], { text: 'página lectura\nQuijote & Sancho\nRough January\n¿Quién?, ¡nadie!', size: 72, locations: [400, 700] })
  await t.finish(p.id)
} finally { t.close() }
