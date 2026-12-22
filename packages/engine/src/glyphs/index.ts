import type { Ctx } from '../params'
import type { Drawn, GlyphCategory, GlyphDef, Side } from './types'
import { sideBearing } from '../build'
import * as C from './control'
import * as L from './lower'
import * as U from './upper'
import * as F from './figures'
import * as P from './punct'
import { type MarkId, type Place, composite, spacingMark } from './marks'
import { ROMAN } from './roman-more'
import { serifOf } from './serif'
import { serifE } from './shapes'

const cp = (ch: string | null) => (ch === null ? null : ch.codePointAt(0)!)

/** Slab serifs protrude past stems: measure stem-side bearings from the serif tips, minus most of the serif. */
const slabSpacing = (draw: (c: Ctx) => Drawn, cat: GlyphCategory) => (c: Ctx): Drawn => {
  const d = draw(c)
  if (c.p.serif !== 'slab') return d
  const adj = (side: Side, sb: number | undefined) => {
    if (sb !== undefined || side !== 'stem') return sb
    const base = sideBearing(c, side, cat)
    return Math.round(Math.max(base * 0.3, base - serifE(c) * 0.7))
  }
  return { ...d, lsb: adj(d.left, d.lsb), rsb: adj(d.right, d.rsb) }
}
/** With book serifs the letter has a drawing of its own. */
const roman = (name: string, draw: (c: Ctx) => Drawn) => (c: Ctx): Drawn => (c.p.serif === 'bracket' && ROMAN[name] ? ROMAN[name](c) : draw(c))
const g = (name: string, ch: string | null, category: GlyphCategory, draw: (c: Ctx) => Drawn, kl?: string, kr?: string): GlyphDef => ({
  name, unicode: cp(ch), category, draw: roman(name, slabSpacing(draw, category)), kl, kr,
})

const lower: GlyphDef[] = [
  g('a', 'a', 'lower', C.drawA, 'a', 'n'),
  g('b', 'b', 'lower', L.drawB, 'l', 'o'),
  g('c', 'c', 'lower', L.drawC, 'o', 'c'),
  g('d', 'd', 'lower', L.drawD, 'o', 'l'),
  g('e', 'e', 'lower', C.drawE, 'o', 'e'),
  g('f', 'f', 'lower', L.drawF, 'f', 'f'),
  g('g', 'g', 'lower', L.drawG, 'o', 'g'),
  g('h', 'h', 'lower', L.drawH, 'l', 'n'),
  g('i', 'i', 'lower', L.drawI, 'i', 'i'),
  g('j', 'j', 'lower', L.drawJ, 'j', 'i'),
  g('k', 'k', 'lower', L.drawK, 'l', 'k'),
  g('l', 'l', 'lower', L.drawL, 'l', 'l'),
  g('m', 'm', 'lower', L.drawM, 'n', 'n'),
  g('n', 'n', 'lower', C.drawN, 'n', 'n'),
  g('o', 'o', 'lower', C.drawO, 'o', 'o'),
  g('p', 'p', 'lower', L.drawP, 'n', 'o'),
  g('q', 'q', 'lower', L.drawQ, 'o', 'q'),
  g('r', 'r', 'lower', L.drawR, 'n', 'r'),
  g('s', 's', 'lower', L.drawS, 's', 's'),
  g('t', 't', 'lower', L.drawT, 't', 't'),
  g('u', 'u', 'lower', L.drawU, 'u', 'u'),
  g('v', 'v', 'lower', L.drawV, 'v', 'v'),
  g('w', 'w', 'lower', L.drawW, 'v', 'v'),
  g('x', 'x', 'lower', L.drawX, 'x', 'x'),
  g('y', 'y', 'lower', L.drawY, 'v', 'y'),
  g('z', 'z', 'lower', L.drawZ, 'z', 'z'),
  g('dotlessi', 'ı', 'lower', L.drawDotlessI, 'i', 'i'),
  g('dotlessj', 'ȷ', 'lower', L.drawDotlessJ, 'j', 'i'),
  g('germandbls', 'ß', 'lower', L.drawGermandbls, 'l', 's'),
  g('ae', 'æ', 'lower', L.drawAe, 'a', 'e'),
  g('oe', 'œ', 'lower', L.drawOe, 'o', 'e'),
  g('oslash', 'ø', 'lower', L.drawOslash, 'o', 'o'),
  g('eth', 'ð', 'lower', L.drawEth, 'o', 'o'),
  g('thorn', 'þ', 'lower', L.drawThorn, 'l', 'o'),
  g('lslash', 'ł', 'lower', L.drawLslash),
  g('dcroat', 'đ', 'lower', L.drawDcroat, 'o'),
]

const upper: GlyphDef[] = [
  g('A', 'A', 'upper', U.drawUpperA, 'A', 'A'),
  g('B', 'B', 'upper', U.drawUpperB, 'H', 'B'),
  g('C', 'C', 'upper', U.drawUpperC, 'O', 'C'),
  g('D', 'D', 'upper', U.drawUpperD, 'H', 'O'),
  g('E', 'E', 'upper', U.drawUpperE, 'H', 'E'),
  g('F', 'F', 'upper', U.drawUpperF, 'H', 'F'),
  g('G', 'G', 'upper', U.drawUpperG, 'O', 'G'),
  g('H', 'H', 'upper', C.drawH, 'H', 'H'),
  g('I', 'I', 'upper', U.drawUpperI, 'H', 'H'),
  g('J', 'J', 'upper', U.drawUpperJ, 'J', 'H'),
  g('K', 'K', 'upper', U.drawUpperK, 'H', 'K'),
  g('L', 'L', 'upper', U.drawUpperL, 'H', 'L'),
  g('M', 'M', 'upper', U.drawUpperM, 'H', 'H'),
  g('N', 'N', 'upper', U.drawUpperN, 'H', 'H'),
  g('O', 'O', 'upper', C.drawUpperO, 'O', 'O'),
  g('P', 'P', 'upper', U.drawUpperP, 'H', 'P'),
  g('Q', 'Q', 'upper', U.drawUpperQ, 'O', 'O'),
  g('R', 'R', 'upper', U.drawUpperR, 'H', 'R'),
  g('S', 'S', 'upper', U.drawUpperS, 'S', 'S'),
  g('T', 'T', 'upper', U.drawUpperT, 'T', 'T'),
  g('U', 'U', 'upper', U.drawUpperU, 'U', 'U'),
  g('V', 'V', 'upper', U.drawUpperV, 'V', 'V'),
  g('W', 'W', 'upper', U.drawUpperW, 'V', 'V'),
  g('X', 'X', 'upper', U.drawUpperX, 'X', 'X'),
  g('Y', 'Y', 'upper', U.drawUpperY, 'Y', 'Y'),
  g('Z', 'Z', 'upper', U.drawUpperZ, 'Z', 'Z'),
  g('AE', 'Æ', 'upper', U.drawUpperAE, 'A', 'E'),
  g('OE', 'Œ', 'upper', U.drawUpperOE, 'O', 'E'),
  g('Oslash', 'Ø', 'upper', U.drawUpperOslash, 'O', 'O'),
  g('Eth', 'Ð', 'upper', U.drawUpperEth, 'Eth', 'O'),
  g('Thorn', 'Þ', 'upper', U.drawUpperThorn, 'H', 'P'),
  g('Lslash', 'Ł', 'upper', U.drawUpperLslash, 'Lslash', 'L'),
  g('Dcroat', 'Đ', 'upper', U.drawUpperDcroat, 'Eth', 'O'),
  g('uni0394', 'Δ', 'upper', U.drawUpperDelta, 'A', 'A'),
]

const figures: GlyphDef[] = [
  g('zero', '0', 'figure', F.drawZero),
  g('one', '1', 'figure', F.drawOne),
  g('two', '2', 'figure', F.drawTwo),
  g('three', '3', 'figure', F.drawThree),
  g('four', '4', 'figure', F.drawFour),
  g('five', '5', 'figure', F.drawFive),
  g('six', '6', 'figure', F.drawSix),
  g('seven', '7', 'figure', F.drawSeven),
  g('eight', '8', 'figure', F.drawEight),
  g('nine', '9', 'figure', F.drawNine),
]

const punct: GlyphDef[] = [
  g('exclam', '!', 'punct', P.drawExclam),
  g('quotedbl', '"', 'punct', P.drawQuotedbl, 'quote', 'quote'),
  g('numbersign', '#', 'symbol', P.drawNumbersign),
  g('dollar', '$', 'symbol', P.drawDollar),
  g('percent', '%', 'symbol', P.drawPercent),
  g('ampersand', '&', 'symbol', P.drawAmpersand),
  g('quotesingle', "'", 'punct', P.drawQuotesingle, 'quote', 'quote'),
  g('parenleft', '(', 'punct', P.drawParenleft, undefined, 'parenL'),
  g('parenright', ')', 'punct', P.drawParenright, 'parenR'),
  g('asterisk', '*', 'symbol', P.drawAsterisk, 'quote', 'quote'),
  g('plus', '+', 'symbol', P.drawPlus),
  g('comma', ',', 'punct', P.drawComma, 'period', 'period'),
  g('hyphen', '-', 'punct', P.drawHyphen, 'hyphen', 'hyphen'),
  g('period', '.', 'punct', P.drawPeriod, 'period', 'period'),
  g('slash', '/', 'punct', P.drawSlash, 'slash', 'slash'),
  g('colon', ':', 'punct', P.drawColon),
  g('semicolon', ';', 'punct', P.drawSemicolon),
  g('less', '<', 'symbol', P.drawLess),
  g('equal', '=', 'symbol', P.drawEqual),
  g('greater', '>', 'symbol', P.drawGreater),
  g('question', '?', 'punct', P.drawQuestion),
  g('at', '@', 'symbol', P.drawAt),
  g('bracketleft', '[', 'punct', P.drawBracketleft, undefined, 'parenL'),
  g('backslash', '\\', 'punct', P.drawBackslash),
  g('bracketright', ']', 'punct', P.drawBracketright, 'parenR'),
  g('asciicircum', '^', 'symbol', P.drawAsciicircum),
  g('underscore', '_', 'punct', P.drawUnderscore),
  g('grave', '`', 'punct', spacingMark('grave')),
  g('braceleft', '{', 'punct', P.drawBraceleft, undefined, 'parenL'),
  g('bar', '|', 'punct', P.drawBar),
  g('braceright', '}', 'punct', P.drawBraceright, 'parenR'),
  g('asciitilde', '~', 'symbol', P.drawAsciitilde),
  g('exclamdown', '¡', 'punct', P.drawExclamdown),
  g('cent', '¢', 'symbol', P.drawCent),
  g('sterling', '£', 'symbol', P.drawSterling),
  g('yen', '¥', 'symbol', P.drawYen),
  g('brokenbar', '¦', 'punct', P.drawBrokenbar),
  g('section', '§', 'symbol', P.drawSection),
  g('dieresis', '¨', 'punct', spacingMark('dieresis')),
  g('copyright', '©', 'symbol', P.drawCopyright),
  g('ordfeminine', 'ª', 'symbol', P.drawOrdfeminine, 'quote', 'quote'),
  g('guillemetleft', '«', 'punct', P.drawGuillemetleft, 'guil', 'guil'),
  g('registered', '®', 'symbol', P.drawRegistered, 'quote', 'quote'),
  g('macron', '¯', 'punct', spacingMark('macron')),
  g('degree', '°', 'symbol', P.drawDegree, 'quote', 'quote'),
  g('plusminus', '±', 'symbol', P.drawPlusminus),
  g('acute', '´', 'punct', spacingMark('acute')),
  g('paragraph', '¶', 'symbol', P.drawParagraph),
  g('periodcentered', '·', 'punct', P.drawPeriodcentered),
  g('cedilla', '¸', 'punct', spacingMark('cedilla')),
  g('ordmasculine', 'º', 'symbol', P.drawOrdmasculine, 'quote', 'quote'),
  g('guillemetright', '»', 'punct', P.drawGuillemetright, 'guil', 'guil'),
  g('questiondown', '¿', 'punct', P.drawQuestiondown),
  g('multiply', '×', 'symbol', P.drawMultiply),
  g('divide', '÷', 'symbol', P.drawDivide),
  g('circumflex', 'ˆ', 'punct', spacingMark('circumflex')),
  g('caron', 'ˇ', 'punct', spacingMark('caron')),
  g('breve', '˘', 'punct', spacingMark('breve')),
  g('dotaccent', '˙', 'punct', spacingMark('dotaccent')),
  g('ring', '˚', 'punct', spacingMark('ring')),
  g('ogonek', '˛', 'punct', spacingMark('ogonek')),
  g('tilde', '˜', 'punct', spacingMark('tilde')),
  g('hungarumlaut', '˝', 'punct', spacingMark('hungarumlaut')),
  g('endash', '–', 'punct', P.drawEndash, 'hyphen', 'hyphen'),
  g('emdash', '—', 'punct', P.drawEmdash, 'hyphen', 'hyphen'),
  g('quoteleft', '‘', 'punct', P.drawQuoteleft, 'quote', 'quote'),
  g('quoteright', '’', 'punct', P.drawQuoteright, 'quote', 'quote'),
  g('quotesinglbase', '‚', 'punct', P.drawQuotesinglbase, 'period', 'period'),
  g('quotedblleft', '“', 'punct', P.drawQuotedblleft, 'quote', 'quote'),
  g('quotedblright', '”', 'punct', P.drawQuotedblright, 'quote', 'quote'),
  g('quotedblbase', '„', 'punct', P.drawQuotedblbase, 'period', 'period'),
  g('bullet', '•', 'punct', P.drawBullet),
  g('ellipsis', '…', 'punct', P.drawEllipsis, 'period', 'period'),
  g('guilsinglleft', '‹', 'punct', P.drawGuilsinglleft, 'guil', 'guil'),
  g('guilsinglright', '›', 'punct', P.drawGuilsinglright, 'guil', 'guil'),
  g('euro', '€', 'symbol', P.drawEuro),
  g('trademark', '™', 'symbol', P.drawTrademark, 'quote', 'quote'),
  g('minus', '−', 'symbol', P.drawMinus),
  g('arrowleft', '←', 'symbol', P.drawArrowleft),
  g('arrowup', '↑', 'symbol', P.drawArrowup),
  g('arrowright', '→', 'symbol', P.drawArrowright),
  g('arrowdown', '↓', 'symbol', P.drawArrowdown),
  g('arrowboth', '↔', 'symbol', P.drawArrowboth),
  g('increment', '∆', 'symbol', U.drawUpperDelta),
]

const bases = new Map([...upper, ...lower].map((d) => [d.name, d]))
const gap = (c: Ctx) => Math.max(c.V * 0.28, 18)
const stemR = (x: (c: Ctx, ax: number) => number) => (_: unknown, c: Ctx, ax: number) => x(c, ax) + gap(c)
const ogR: Place = { mark: 'ogonek', x: (b, c) => b.xMax - c.V * 0.55 }
const ogMid = (f: number): Place => ({ mark: 'ogonek', x: (b) => b.xMin + (b.xMax - b.xMin) * f })
const ascent = (mark: MarkId): Place => ({ mark, y: (c) => c.asc, cap: false })
/** `roman`: where the stem ends when the base is a book roman, from its anchor. */
const vert = (x: (c: Ctx, ax: number) => number, y: (c: Ctx) => number, roman = x): Place => ({ mark: 'caronvert', x: stemR((c, ax) => (c.p.serif === 'bracket' ? roman : x)(c, ax)), y })

type Spec = [name: string, ch: string, base: string, ...places: (MarkId | Place)[]]
const specs: Spec[] = [
  ...'A a'.split(' ').flatMap((b): Spec[] => [
    [`${b}grave`, '', b, 'grave'], [`${b}acute`, '', b, 'acute'], [`${b}circumflex`, '', b, 'circumflex'], [`${b}tilde`, '', b, 'tilde'],
    [`${b}dieresis`, '', b, 'dieresis'], [`${b}ring`, '', b, 'ring'], [`${b}macron`, '', b, 'macron'], [`${b}breve`, '', b, 'breve'],
  ]),
  ['Aogonek', 'Ą', 'A', ogR], ['aogonek', 'ą', 'a', ogR],
  ['Ccedilla', 'Ç', 'C', 'cedilla'], ['ccedilla', 'ç', 'c', 'cedilla'],
  ['Cacute', 'Ć', 'C', 'acute'], ['cacute', 'ć', 'c', 'acute'], ['Ccaron', 'Č', 'C', 'caron'], ['ccaron', 'č', 'c', 'caron'],
  ['Dcaron', 'Ď', 'D', 'caron'],
  ...'E e'.split(' ').flatMap((b): Spec[] => [
    [`${b}grave`, '', b, 'grave'], [`${b}acute`, '', b, 'acute'], [`${b}circumflex`, '', b, 'circumflex'], [`${b}dieresis`, '', b, 'dieresis'],
    [`${b}macron`, '', b, 'macron'], [`${b}dotaccent`, '', b, 'dotaccent'], [`${b}caron`, '', b, 'caron'],
  ]),
  ['Eogonek', 'Ę', 'E', { mark: 'ogonek', x: (b, c) => b.xMax - c.V * 0.9 }], ['eogonek', 'ę', 'e', ogMid(0.62)],
  ['Gbreve', 'Ğ', 'G', 'breve'], ['gbreve', 'ğ', 'g', 'breve'],
  ['Gcommaaccent', 'Ģ', 'G', 'commabelow'], ['gcommaaccent', 'ģ', 'g', 'commaturned'],
  ...['grave', 'acute', 'circumflex', 'dieresis', 'macron'].flatMap((m): Spec[] => [[`I${m}`, '', 'I', m as MarkId], [`i${m}`, '', 'dotlessi', m as MarkId]]),
  ['Iogonek', 'Į', 'I', { mark: 'ogonek', x: (_, c, ax) => ax + c.V * 0.05 }], ['iogonek', 'į', 'i', { mark: 'ogonek', x: (_, c, ax) => ax + c.V * 0.05 }],
  ['Idotaccent', 'İ', 'I', 'dotaccent'],
  ['Kcommaaccent', 'Ķ', 'K', 'commabelow'], ['kcommaaccent', 'ķ', 'k', 'commabelow'],
  ['Lacute', 'Ĺ', 'L', { mark: 'acute', x: (b, c) => b.xMin + c.V * 0.8 }], ['lacute', 'ĺ', 'l', ascent('acute')],
  ['Lcommaaccent', 'Ļ', 'L', 'commabelow'], ['lcommaaccent', 'ļ', 'l', 'commabelow'],
  ['Ntilde', 'Ñ', 'N', 'tilde'], ['ntilde', 'ñ', 'n', 'tilde'], ['Nacute', 'Ń', 'N', 'acute'], ['nacute', 'ń', 'n', 'acute'],
  ['Ncommaaccent', 'Ņ', 'N', 'commabelow'], ['ncommaaccent', 'ņ', 'n', 'commabelow'], ['Ncaron', 'Ň', 'N', 'caron'], ['ncaron', 'ň', 'n', 'caron'],
  ...'O o'.split(' ').flatMap((b): Spec[] => [
    [`${b}grave`, '', b, 'grave'], [`${b}acute`, '', b, 'acute'], [`${b}circumflex`, '', b, 'circumflex'], [`${b}tilde`, '', b, 'tilde'],
    [`${b}dieresis`, '', b, 'dieresis'], [`${b}hungarumlaut`, '', b, 'hungarumlaut'],
  ]),
  ['Racute', 'Ŕ', 'R', 'acute'], ['racute', 'ŕ', 'r', 'acute'], ['Rcaron', 'Ř', 'R', 'caron'], ['rcaron', 'ř', 'r', 'caron'],
  ['Sacute', 'Ś', 'S', 'acute'], ['sacute', 'ś', 's', 'acute'], ['Scedilla', 'Ş', 'S', 'cedilla'], ['scedilla', 'ş', 's', 'cedilla'],
  ['Scaron', 'Š', 'S', 'caron'], ['scaron', 'š', 's', 'caron'],
  ['Scommaaccent', 'Ș', 'S', 'commabelow'], ['scommaaccent', 'ș', 's', 'commabelow'],
  ['Tcedilla', 'Ţ', 'T', 'cedilla'], ['tcedilla', 'ţ', 't', { mark: 'cedilla', x: (b, c, ax) => lerpN(ax, b.xMax, 0.38) }],
  ['Tcaron', 'Ť', 'T', 'caron'],
  ['uni021A', 'Ț', 'T', 'commabelow'], ['uni021B', 'ț', 't', { mark: 'commabelow', x: (b, c, ax) => lerpN(ax, b.xMax, 0.3) }],
  ...'U u'.split(' ').flatMap((b): Spec[] => [
    [`${b}grave`, '', b, 'grave'], [`${b}acute`, '', b, 'acute'], [`${b}circumflex`, '', b, 'circumflex'], [`${b}dieresis`, '', b, 'dieresis'],
    [`${b}macron`, '', b, 'macron'], [`${b}ring`, '', b, 'ring'], [`${b}hungarumlaut`, '', b, 'hungarumlaut'],
  ]),
  ['Uogonek', 'Ų', 'U', ogMid(0.6)], ['uogonek', 'ų', 'u', ogR],
  ['Yacute', 'Ý', 'Y', 'acute'], ['yacute', 'ý', 'y', 'acute'], ['Ydieresis', 'Ÿ', 'Y', 'dieresis'], ['ydieresis', 'ÿ', 'y', 'dieresis'],
  ['Zacute', 'Ź', 'Z', 'acute'], ['zacute', 'ź', 'z', 'acute'], ['Zdotaccent', 'Ż', 'Z', 'dotaccent'], ['zdotaccent', 'ż', 'z', 'dotaccent'],
  ['Zcaron', 'Ž', 'Z', 'caron'], ['zcaron', 'ž', 'z', 'caron'],
]
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t

/** Unicode from the composed name when not given (e.g. 'Agrave' -> À). */
const MARK_CH: Record<string, string> = {
  grave: '\u0300', acute: '\u0301', circumflex: '\u0302', tilde: '\u0303', macron: '\u0304', breve: '\u0306', dotaccent: '\u0307',
  dieresis: '\u0308', ring: '\u030a', hungarumlaut: '\u030b', caron: '\u030c',
}
const compose = (name: string, base: string) => {
  const m = name.slice(base === 'dotlessi' ? 1 : base.length)
  return (base === 'dotlessi' ? 'i' : base) + MARK_CH[m]
}

const composites: GlyphDef[] = [
  ...specs.map(([name, ch, base, ...places]) =>
    composite(name, cp((ch || compose(name, base)).normalize('NFC'))!, bases.get(base)!, places.map((p) => (typeof p === 'string' ? { mark: p } : p))),
  ),
  composite('dcaron', cp('ď')!, bases.get('d')!, [vert((c) => L.bWidth(c), (c) => c.asc, (_, ax) => ax)], true),
  composite('lcaron', cp('ľ')!, bases.get('l')!, [vert((c) => c.V, (c) => c.asc)], true),
  composite('tcaron', cp('ť')!, bases.get('t')!, [vert((c, ax) => ax + c.V / 2, (c) => c.asc * (c.p.serif === 'bracket' ? 1.07 : 0.96))], true),
  composite('Lcaron', cp('Ľ')!, bases.get('L')!, [vert((c) => c.V + (c.p.serif === 'slab' ? serifE(c) * 0.7 : c.V * 0.1), (c) => c.ch, (c, ax) => ax + c.V * 0.6 + serifOf(c).e)], true),
]

/** Proportional figures (pnum): unencoded, the default (tabular) figure's drawing and edits, their own side kinds and kerning classes. */
const pnum: GlyphDef[] = figures.map((d) => {
  const name = `${d.name}.pnum`
  return { name, unicode: null, category: 'figure', draw: slabSpacing(F.proportional(d.draw, F.PNUM_SIDES[d.name]), 'figure'), base: d.name, feature: 'pnum', kl: name, kr: name }
})

/** Glyph registry. `kl`/`kr` = kerning groups of the left/right side; composites set `base`. New glyphs go last: glyph ids never move. */
export const GLYPHS: GlyphDef[] = [
  g('.notdef', null, 'symbol', C.drawNotdef),
  g('space', ' ', 'space', C.drawSpace),
  g('nbspace', '\u00a0', 'space', C.drawSpace),
  ...upper,
  ...lower,
  ...figures,
  ...punct,
  ...composites,
  ...pnum,
]

/** Figures are tabular by default; pnum swaps in the proportional ones and tnum swaps them back. Empty without pnum alternates. */
export const figureFea = (defs: GlyphDef[]) => {
  const names = new Set(defs.map((d) => d.name)), alts = defs.filter((d) => d.feature === 'pnum' && names.has(d.base!))
  return alts.length
    ? ['feature pnum {', ...alts.map((d) => `  sub ${d.base} by ${d.name};`), '} pnum;', 'feature tnum {', ...alts.map((d) => `  sub ${d.name} by ${d.base};`), '} tnum;'].join('\n')
    : ''
}

/** Built glyphs as text set with pnum on sees them: each figure's code point moves to its proportional alternate. */
export const withPnum = <G extends { name: string; unicode: number | null }>(glyphs: G[], defs: GlyphDef[]): G[] => {
  const names = new Set(glyphs.map((g) => g.name))
  const alt = new Map(defs.filter((d) => d.feature === 'pnum' && names.has(d.name)).map((d) => [d.base!, d.name]))
  const cp = new Map(glyphs.filter((g) => alt.has(g.name)).map((g) => [alt.get(g.name)!, g.unicode]))
  return glyphs.map((g) => (cp.has(g.name) ? { ...g, unicode: cp.get(g.name)! } : alt.has(g.name) ? { ...g, unicode: null } : g))
}

const WESTERN_EXTRA = new Set([...'‘’‚“”„•…‹›€™–—ˆ˜ŒœŠšŽžŸı←↑→↓↔∆Δ'].map((ch) => cp(ch)))
const isBasic = (u: number | null) => u === null || (u >= 0x20 && u <= 0x7e) || u === 0xa0
const isWestern = (u: number | null) => isBasic(u) || (u !== null && u >= 0xa0 && u <= 0xff) || WESTERN_EXTRA.has(u)
const pick = (f: (u: number | null) => boolean) => GLYPHS.filter((d) => f(d.unicode)).map((d) => d.name)

/** Character sets by target coverage. basic = ASCII; latin-es = Western European (Latin-1 + cp1252 + ı, base of í ì î ï; + arrows, ∆/Δ); latin-core = + Latin Extended-A (CE). */
export const CHARSETS = {
  basic: pick(isBasic),
  'latin-es': pick(isWestern),
  'latin-core': GLYPHS.map((d) => d.name),
} satisfies Record<string, string[]>

export type CharsetId = keyof typeof CHARSETS
