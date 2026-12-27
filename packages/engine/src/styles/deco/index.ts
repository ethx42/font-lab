import { registerLibrary } from '../../libraries'
import { ORGANIC_ONLY, ROMAN_ONLY, type Params, type Ctx } from '../../params'
import type { Contour } from '../../geometry'
import type { Drawn, GlyphCategory, GlyphDef } from '../../glyphs/types'
import { dk } from './kit'
import * as S from './solid'
import * as Lt from './letters'
import * as F from './figures'
import * as Pu from './punct'
import * as Ln from './line'

type Draw = (c: Ctx) => Drawn
type Pair = [solid: Draw, line?: Draw]
/** Solid construction (Prisma/Esténcil/Órbita) or monoline (Sigilo), chosen by the family-wide `construction` param. */
const pick = ([solid, line]: Pair): Draw => (c) => (c.p.construction === 'line' && line ? line(c) : solid(c))

const cp = (ch: string | null) => (ch === null ? null : ch.codePointAt(0)!)
const def = (name: string, ch: string | null, category: GlyphCategory, draw: Draw, kl?: string, kr?: string, base?: string): GlyphDef => ({ name, unicode: cp(ch), category, draw, kl, kr, base })

/** Unicase: A–Z, with the lowercase code points drawing the same shapes (own defs, so case mapping holds). */
const LETTERS: [string, Pair, string, string][] = [
  ['A', [S.drawA, Ln.lineA], 'A', 'A'],
  ['B', [Lt.drawB, Ln.lineB], 'H', 'O'],
  ['C', [Lt.drawC, Ln.lineC], 'O', 'C'],
  ['D', [Lt.drawDsolid, Ln.lineD], 'H', 'O'],
  ['E', [Lt.drawE, Ln.lineE], 'H', 'E'],
  ['F', [Lt.drawF, Ln.lineF], 'H', 'F'],
  ['G', [Lt.drawG, Ln.lineG], 'O', 'G'],
  ['H', [Lt.drawH, Ln.lineH], 'H', 'H'],
  ['I', [Lt.drawI, Ln.lineI], 'H', 'H'],
  ['J', [Lt.drawJ, Ln.lineJ], 'J', 'H'],
  ['K', [Lt.drawK, Ln.lineK], 'H', 'K'],
  ['L', [Lt.drawL, Ln.lineL], 'H', 'L'],
  ['M', [Lt.drawM, Ln.lineM], 'H', 'H'],
  ['N', [S.drawN, Ln.lineN], 'H', 'H'],
  ['O', [S.drawO, Ln.lineO], 'O', 'O'],
  ['P', [Lt.drawP, Ln.lineP], 'H', 'P'],
  ['Q', [Lt.drawQ, Ln.lineQ], 'O', 'O'],
  ['R', [Lt.drawR, Ln.lineR], 'H', 'R'],
  ['S', [Lt.drawS, Ln.lineS], 'S', 'S'],
  ['T', [Lt.drawT, Ln.lineT], 'T', 'T'],
  ['U', [Lt.drawU, Ln.lineU], 'H', 'H'],
  ['V', [S.drawV, Ln.lineV], 'V', 'V'],
  ['W', [Lt.drawW, Ln.lineW], 'V', 'V'],
  ['X', [Lt.drawX, Ln.lineX], 'X', 'X'],
  ['Y', [Lt.drawY, Ln.lineY], 'Y', 'Y'],
  ['Z', [Lt.drawZ, Ln.lineZ], 'Z', 'Z'],
]

type Mark = 'acute' | 'grave' | 'dieresis' | 'tilde' | 'cedilla'
type MarkDraw = (c: Ctx, cx: number) => Contour[]
const mk = (solid: MarkDraw, line: MarkDraw): MarkDraw => (c, cx) => (c.p.construction === 'line' ? line(c, cx) : solid(c, cx))
const MARKS: Record<Mark, MarkDraw> = {
  acute: mk((c, cx) => S.wedge(dk(c), cx, 1), (c, cx) => Ln.lAcute(c, cx, 1)),
  grave: mk((c, cx) => S.wedge(dk(c), cx, -1), (c, cx) => Ln.lAcute(c, cx, -1)),
  dieresis: mk((c, cx) => S.dier(dk(c), cx), Ln.lDieresis),
  tilde: mk((c, cx) => S.tildeZ(dk(c), cx), Ln.lTilde),
  cedilla: mk((c, cx) => S.cedilla(dk(c), cx), Ln.lCedilla),
}
const ACCENTED: [string, string, string, Mark][] = [
  ['Aacute', 'Á', 'A', 'acute'],
  ['Eacute', 'É', 'E', 'acute'],
  ['Iacute', 'Í', 'I', 'acute'],
  ['Oacute', 'Ó', 'O', 'acute'],
  ['Uacute', 'Ú', 'U', 'acute'],
  ['Udieresis', 'Ü', 'U', 'dieresis'],
  ['Ntilde', 'Ñ', 'N', 'tilde'],
  ['Agrave', 'À', 'A', 'grave'],
  ['Egrave', 'È', 'E', 'grave'],
  ['Igrave', 'Ì', 'I', 'grave'],
  ['Ograve', 'Ò', 'O', 'grave'],
  ['Ugrave', 'Ù', 'U', 'grave'],
  ['Ccedilla', 'Ç', 'C', 'cedilla'],
]

const letters = LETTERS.flatMap(([n, pair, kl, kr]) => {
  const draw = pick(pair)
  return [def(n, n, 'upper', draw, kl, kr), def(n.toLowerCase(), n.toLowerCase(), 'upper', draw, kl, kr)]
})
const byName = new Map(letters.map((d) => [d.name, d]))
const accented = ACCENTED.flatMap(([n, ch, base, mark]) => {
  const b = byName.get(base)!
  const draw: Draw = (c) => {
    const d = b.draw(c)
    return S.withMarks(d, MARKS[mark](c, d.anchorX ?? S.inkCenter(d)))
  }
  const lc = n[0].toLowerCase() + n.slice(1)
  return [def(n, ch, 'accented', draw, b.kl, b.kr, base), def(lc, ch.toLowerCase(), 'accented', draw, b.kl, b.kr, base.toLowerCase())]
})

const FIGURES: [string, string, Pair][] = [
  ['zero', '0', [F.drawZero, Ln.line0]],
  ['one', '1', [F.drawOne, Ln.line1]],
  ['two', '2', [F.drawTwo, Ln.line2]],
  ['three', '3', [F.drawThree, Ln.line3]],
  ['four', '4', [F.drawFour, Ln.line4]],
  ['five', '5', [F.drawFive, Ln.line5]],
  ['six', '6', [F.drawSix, Ln.line6]],
  ['seven', '7', [F.drawSeven, Ln.line7]],
  ['eight', '8', [F.drawEight, Ln.line8]],
  ['nine', '9', [F.drawNine, Ln.line9]],
]
const figures = FIGURES.map(([n, ch, pair]) => def(n, ch, 'figure', pick(pair), 'fig', 'fig'))

const PUNCTS: [string, string, Pair, GlyphCategory?, string?, string?][] = [
  ['period', '.', [S.drawPeriod, Ln.lPeriod], 'punct', 'period', 'period'],
  ['comma', ',', [Pu.drawComma, Ln.lComma], 'punct', 'period', 'period'],
  ['colon', ':', [Pu.drawColon, Ln.lColon]],
  ['semicolon', ';', [Pu.drawSemicolon, Ln.lSemicolon]],
  ['ellipsis', '\u2026', [Pu.drawEllipsis, Ln.lEllipsis], 'punct', 'period', 'period'],
  ['exclam', '!', [Pu.drawExclam, Ln.lExclam]],
  ['exclamdown', '\u00a1', [Pu.drawExclamDown, Ln.lExclamDown]],
  ['question', '?', [Pu.drawQuestion, Ln.lQuestion]],
  ['questiondown', '\u00bf', [Pu.drawQuestionDown, Ln.lQuestionDown]],
  ['quotesingle', "'", [Pu.drawQuoteSingle, Ln.lQuoteSingle], 'punct', 'quote', 'quote'],
  ['quotedbl', '"', [Pu.drawQuoteDbl, Ln.lQuoteDbl], 'punct', 'quote', 'quote'],
  ['quoteleft', '\u2018', [Pu.drawQuoteLeft, Ln.lQuoteLeft], 'punct', 'quote', 'quote'],
  ['quoteright', '\u2019', [Pu.drawQuoteRight, Ln.lQuoteRight], 'punct', 'quote', 'quote'],
  ['quotedblleft', '\u201c', [Pu.drawQuoteDblLeft, Ln.lQuoteDblLeft], 'punct', 'quote', 'quote'],
  ['quotedblright', '\u201d', [Pu.drawQuoteDblRight, Ln.lQuoteDblRight], 'punct', 'quote', 'quote'],
  ['guillemetleft', '\u00ab', [Pu.drawGuillemetLeft, Ln.lGuillemetLeft]],
  ['guillemetright', '\u00bb', [Pu.drawGuillemetRight, Ln.lGuillemetRight]],
  ['guilsinglleft', '\u2039', [Pu.drawGuilsingleLeft, Ln.lGuilsingleLeft]],
  ['guilsinglright', '\u203a', [Pu.drawGuilsingleRight, Ln.lGuilsingleRight]],
  ['hyphen', '-', [Pu.drawHyphen, Ln.lHyphen], 'punct', 'hyphen', 'hyphen'],
  ['endash', '\u2013', [Pu.drawEndash, Ln.lEndash], 'punct', 'hyphen', 'hyphen'],
  ['emdash', '\u2014', [Pu.drawEmdash, Ln.lEmdash], 'punct', 'hyphen', 'hyphen'],
  ['parenleft', '(', [Pu.drawParenLeft, Ln.lParenLeft]],
  ['parenright', ')', [Pu.drawParenRight, Ln.lParenRight]],
  ['slash', '/', [Pu.drawSlash, Ln.lSlash]],
  ['ampersand', '&', [Pu.drawAmpersand, Ln.lAmpersand], 'symbol'],
  ['at', '@', [Pu.drawAt, Ln.lAt], 'symbol'],
  ['numbersign', '#', [Pu.drawNumbersign, Ln.lNumbersign], 'symbol'],
  ['percent', '%', [Pu.drawPercent, Ln.lPercent], 'symbol'],
  ['Euro', '\u20ac', [Pu.drawEuro, Ln.lEuro], 'symbol'],
  ['dollar', '$', [Pu.drawDollar, Ln.lDollar], 'symbol'],
  ['ordfeminine', '\u00aa', [Pu.drawOrdFeminine, Ln.lOrdFeminine], 'symbol'],
  ['ordmasculine', '\u00ba', [Pu.drawOrdMasculine, Ln.lOrdMasculine], 'symbol'],
  ['periodcentered', '\u00b7', [Pu.drawPeriodCentered, Ln.lPeriodCentered]],
]
const PUNCT = PUNCTS.map(([n, ch, pair, cat = 'punct', kl, kr]) => def(n, ch, cat, pick(pair), kl, kr))

/** The deco library: one glyph list for every charset (display coverage, Spanish first). */
export const DECO_GLYPHS: GlyphDef[] = [
  def('.notdef', null, 'symbol', pick([S.drawNotdef])),
  def('space', ' ', 'space', pick([S.drawSpace])),
  def('nbspace', '\u00a0', 'space', pick([S.drawSpace])),
  ...letters,
  ...accented,
  ...figures,
  ...PUNCT,
]

/** Knobs of the solid construction. */
const SOLID_ONLY: (keyof Params)[] = ['contrast', 'squareness', 'aperture', 'roundComp', 'cutWidth', 'stencil']
registerLibrary('deco', {
  glyphs: () => DECO_GLYPHS,
  ignores: ['stress', 'joinThin', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'fracture', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  idle: (p, key) =>
    p.construction === 'line' && SOLID_ONLY.includes(key) ? 'No aplica a la construcción monolínea (Sigilo)'
    : key === 'edge' && p.construction !== 'line' ? 'Sólo en la construcción monolínea (Sigilo)'
    : key === 'squareness' && p.terminal !== 'round' ? 'En deco sólo actúa con terminal redondo (Órbita)'
    : undefined,
  partial: true,
})
