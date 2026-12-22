import { CLOSED, TARGET_CODEPOINTS, type Glyph, type Library, type OwnLibrary, type Pt, confusionMatrix, counters, perceptFont } from '@lab/engine'
import { shownChars } from '../compose'
import type { SpeciesGlyph } from '../liquid/glyph'
import type { Composition } from '../schema'
import { speciesOf } from './index'

/** How a species leaves its pieces and becomes a typeface. */
export type Typeface = { library: Exclude<Library, OwnLibrary>; species: (c: Composition) => { style: unknown; seed: number }; chars: (c: Composition) => string[]; glyphs: (c: Composition, chars: string[], cell?: number) => SpeciesGlyph[] }

export type Shape = { d: string; box: [x: number, y: number, w: number, h: number] }
export type FitnessCheck = { id: 'contorno' | 'cobertura' | 'legibilidad' | 'maestros' | 'qa'; label: string; status: 'ok' | 'aviso' | 'falla' | 'pendiente'; detail: string; fix?: string; shapes?: { label: string; paths: Shape[] }[] }
export type Fitness = { verdict: 'apta' | 'encargos' | 'no'; checks: FitnessCheck[]; missing: string[]; word: Shape | null }

/**
 * Likeness of two silhouettes at 48 px from which a reader takes one letter for the other. Measured on the lab's families
 * (2026-12-21): the closest pair of a sound one reaches 0.97 (I/l in Lab Sans); Quebrada's 1/I, the same drawing twice, 0.99.
 */
export const SAME_LETTER = 0.975
const LOOK_AT = 0.94
/** Without these there is no typeface to speak of; the rest of Latin Core can be commissioned. */
const BASIC = [...'abcdefghijklmnopqrstuvwxyzáéíóúüñ0123456789.,:;¿?¡!']
const EYES = [...'abdeopq0689']
const TEXT_PX = 16

const isSpace = (ch: string) => /\s/u.test(ch)
const isLetter = (ch: string) => /[\p{L}\p{N}]/u.test(ch)
const d = (contours: Pt[][], dx = 0) => contours.map((p) => `M${p.map((q) => `${Math.round(q.x + dx)} ${Math.round(-q.y)}`).join('L')}Z`).join('')
const boxOf = (ps: Pt[]): Shape['box'] => {
  const xs = ps.map((p) => p.x), ys = ps.map((p) => -p.y), x = Math.min(...xs), y = Math.min(...ys)
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y].map(Math.round) as Shape['box']
}
const shape = (g: SpeciesGlyph): Shape => ({ d: d(g.contours), box: boxOf(g.contours.flat()) })

/** Area of a contour that turns against the ink; ink contours come out negative. */
const holeArea = (c: Pt[]) => -c.reduce((s, p, i) => ((q) => s + p.x * q.y - q.x * p.y)(c[(i + 1) % c.length]), 0) / 2

/** A species glyph as the engine's reader takes it. One drawing serves both cases when the species has only one. */
export const asGlyph = (g: SpeciesGlyph): Glyph => {
  const [x, y, w, h] = g.contours.length ? boxOf(g.contours.flat()) : [0, 0, 0, 0], unicode = g.char.codePointAt(0)!, upper = g.char.toUpperCase()
  return {
    name: `u${unicode.toString(16)}`, unicode, alts: upper !== g.char && [...upper].length === 1 ? [upper.codePointAt(0)!] : [], category: 'lower',
    advance: g.advance, lsb: x, rsb: g.advance - x - w, anchorX: x + w / 2,
    contours: g.contours.map((c) => c.map((p, i) => ({ kind: 'L' as const, p0: p, p1: c[(i + 1) % c.length] }))),
    xMin: x, xMax: x + w, yMin: -y - h, yMax: -y,
  } as Glyph
}

const setWord = (chars: string[], glyphs: Map<string, SpeciesGlyph>): Shape | null => {
  let x = 0
  const at = chars.flatMap((ch) => {
    const g = glyphs.get(ch.toLowerCase()), dx = x
    x += g?.advance ?? (isSpace(ch) ? 260 : 0)
    return g ? [{ g, dx }] : []
  })
  return at.length ? { d: at.map(({ g, dx }) => d(g.contours, dx)).join(''), box: boxOf(at.flatMap(({ g, dx }) => g.contours.flat().map((p) => ({ x: p.x + dx, y: p.y })))) } : null
}

/** Whether the letters of a piece can live as a typeface: a report with what fails drawn, or why its species cannot. */
export const fitness = (c: Composition): Fitness | string => {
  const { typeface } = speciesOf(c)
  if (typeof typeface === 'string') return typeface
  const drawn = new Set(typeface.chars(c)), has = (ch: string) => drawn.has(ch.toLowerCase())
  const target = TARGET_CODEPOINTS['latin-core'].map((u) => String.fromCodePoint(u)).filter((ch) => !isSpace(ch))
  const missing = [...new Set(target.filter((ch) => !has(ch)).map((ch) => ch.toLowerCase()))], basic = BASIC.filter((ch) => !has(ch))
  const looked = [...new Set([...BASIC.filter(has), ...shownChars(c).map((ch) => ch.toLowerCase()).filter(has)])]
  const list = typeface.glyphs(c, looked, 7), glyphs = new Map(list.map((g) => [g.char, g]))
  const show = (chars: string[]) => chars.slice(0, 8).map((ch) => ({ label: ch, paths: glyphs.get(ch)?.contours.length ? [shape(glyphs.get(ch)!)] : [] }))

  const empty = list.filter((g) => !g.contours.length).map((g) => g.char)
  // 'fino': the eye is drawn, but a wall too thin for the reading grid lets the white out
  const eyeOf = (ch: string): 'abierto' | 'cerrado' | 'fino' => {
    const g = glyphs.get(ch)
    if (!g?.contours.length) return 'abierto'
    const eyes = counters(asGlyph(g), TEXT_PX)
    if (eyes.length) return Math.max(...eyes.map((e) => e.lightest)) < CLOSED ? 'cerrado' : 'abierto'
    return g.contours.some((c) => holeArea(c) > (1000 / TEXT_PX) ** 2) ? 'fino' : 'cerrado'
  }
  const eyes = new Map(EYES.map((ch) => [ch, eyeOf(ch)])), blind = EYES.filter((ch) => eyes.get(ch) === 'cerrado'), thin = EYES.filter((ch) => eyes.get(ch) === 'fino')
  const contour: FitnessCheck = {
    id: 'contorno', label: 'Contorno en un solo color',
    ...(empty.length ? { status: 'falla', detail: `Sin tinta al aislarlas: ${empty.join(' ')}`, fix: 'Sube Tensión.' }
      : blind.length ? { status: 'falla', detail: `El ojo se cierra a ${TEXT_PX} px: ${blind.join(' ')}`, fix: 'Baja Tensión o Fusión, o sube Extensión.', shapes: show(blind) }
      : thin.length ? { status: 'aviso', detail: `Un trazo tan fino que a ${TEXT_PX} px se pierde: ${thin.join(' ')}. Bien para titulares.`, fix: 'Sube Tensión para texto.', shapes: show(thin) }
      : { status: 'ok', detail: `Cada letra se sostiene sola y sus ojos siguen abiertos a ${TEXT_PX} px.` }),
  }

  const total = target.length, covered = target.filter(has).length
  const coverage: FitnessCheck = {
    id: 'cobertura', label: 'Cobertura',
    ...(basic.length ? { status: 'falla', detail: `Faltan caracteres básicos: ${basic.join(' ')}`, fix: 'Pasa la pieza a la edición actual de sus letras.' }
      : missing.length ? { status: 'aviso', detail: `${covered} de ${total} de Latin Core. Por dibujar: ${missing.slice(0, 40).join(' ')}${missing.length > 40 ? '…' : ''}`, fix: 'Quedan encargados; Release espera hasta completarlos.' }
      : { status: 'ok', detail: `Latin Core completo: ${total} caracteres.` }),
  }

  const letters = list.filter((g) => isLetter(g.char) && g.contours.length)
  const pairs = letters.length < 2 ? [] : confusionMatrix(perceptFont(letters.map(asGlyph), { xHeight: 500, capHeight: 500 }), { sizes: [48], top: 400 }).sizes[0].top
  const close = pairs.filter((p) => p.score >= LOOK_AT).sort((a, b) => b.score - a.score), same = close.filter((p) => p.score >= SAME_LETTER)
  const name = (p: { a: string; b: string }) => `${p.a.toLowerCase()}/${p.b.toLowerCase()}`
  const overlaid = (ps: typeof close) => ps.slice(0, 6).map((p) => ({ label: name(p), paths: [p.a, p.b].map((ch) => shape(glyphs.get(ch.toLowerCase())!)) }))
  const legibility: FitnessCheck = {
    id: 'legibilidad', label: 'Legibilidad',
    ...(same.length ? { status: 'falla', detail: `El lector las toma por la misma letra: ${same.map(name).join(', ')}`, fix: 'Baja Tensión o sube Puntas para separarlas.', shapes: overlaid(same) }
      : close.length ? { status: 'aviso', detail: `Se distinguen, pero se parecen: ${close.map(name).join(', ')}`, shapes: overlaid(close) }
      : { status: 'ok', detail: 'Ningún par de letras se confunde.' }),
  }

  const checks: FitnessCheck[] = [
    contour, coverage, legibility,
    { id: 'maestros', label: 'Maestros compatibles', status: 'ok', detail: 'Un solo maestro: será una fuente estática, sin ejes.' },
    { id: 'qa', label: 'OTS y Font Bakery', status: 'pendiente', detail: 'Se comprueban sobre la fuente compilada, en Release.' },
  ]
  return { verdict: checks.some((k) => k.status === 'falla') ? 'no' : missing.length ? 'encargos' : 'apta', checks, missing, word: setWord(shownChars(c), glyphs) }
}
