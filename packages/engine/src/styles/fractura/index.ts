import { registerLibrary } from '../../libraries'
import { ORGANIC_ONLY, ROMAN_ONLY, type Ctx } from '../../params'
import { type Drawn, type GlyphCategory, type GlyphDef, type Has, all } from '../../glyphs/types'
import { type Contour, pt } from '../../geometry'
import { type Fx, fx, path, top, bot, out } from './kit'
import * as L from './letters'
import * as Y from './symbols'

type Draw = (f: Fx) => Drawn
const cp = (ch: string | null) => (ch === null ? null : ch.codePointAt(0)!)

/** .notdef: an open box drawn with the same nib. */
const notdef: Draw = (f) => {
  const w = f.C + f.S, yt = top(f, f.ch), yb = bot(f, 0)
  return out(f, path(f, [pt(0, yb), pt(0, yt), pt(w, yt), pt(w, yb), pt(0, yb)]), 'stem', 'stem')
}
const space: Draw = (f) => ({ strokes: [], left: 'none', right: 'none', advance: Math.round((f.C * 1.1 + f.S * 0.6) * f.c.p.spacing) })

type Entry = [name: string, ch: string | null, cat: GlyphCategory, draw: Draw, kl?: string, kr?: string]

const LOWER: Entry[] = [
  ['a', 'a', 'lower', L.a_, 'o', 'n'], ['b', 'b', 'lower', L.b_, 'n', 'o'], ['c', 'c', 'lower', L.c_, 'o', 'c'], ['d', 'd', 'lower', L.d_, 'o', 'n'],
  ['e', 'e', 'lower', L.e_, 'o', 'c'], ['f', 'f', 'lower', L.f_, 'n', 'f'], ['g', 'g', 'lower', L.g_, 'o', 'n'], ['h', 'h', 'lower', L.h_, 'n', 'n'],
  ['i', 'i', 'lower', L.i_, 'n', 'n'], ['j', 'j', 'lower', L.j_, 'j', 'n'], ['k', 'k', 'lower', L.k_, 'n', 'k'], ['l', 'l', 'lower', L.l_, 'n', 'n'],
  ['m', 'm', 'lower', L.m_, 'n', 'n'], ['n', 'n', 'lower', L.n_, 'n', 'n'], ['o', 'o', 'lower', L.o_, 'o', 'o'], ['p', 'p', 'lower', L.p_, 'n', 'o'],
  ['q', 'q', 'lower', L.q_, 'o', 'n'], ['r', 'r', 'lower', L.r_, 'n', 'r'], ['s', 's', 'lower', L.s_, 's', 's'], ['t', 't', 'lower', L.t_, 't', 't'],
  ['u', 'u', 'lower', L.u_, 'n', 'n'], ['v', 'v', 'lower', L.v_, 'n', 'v'], ['w', 'w', 'lower', L.w_, 'n', 'v'], ['x', 'x', 'lower', L.x_, 'x', 'x'],
  ['y', 'y', 'lower', L.y_, 'n', 'n'], ['z', 'z', 'lower', L.z_, 'z', 'z'],
  ['dotlessi', '\u0131', 'lower', L.dotlessi_, 'n', 'n'], ['dotlessj', '\u0237', 'lower', L.dotlessj_, 'j', 'n'],
]
const UPPER: Entry[] = [
  ['A', 'A', 'upper', L.A_, 'A', 'H'], ['B', 'B', 'upper', L.B_, 'H', 'O'], ['C', 'C', 'upper', L.C_, 'O', 'C'], ['D', 'D', 'upper', L.D_, 'H', 'O'],
  ['E', 'E', 'upper', L.E_, 'O', 'C'], ['F', 'F', 'upper', L.F_, 'H', 'F'], ['G', 'G', 'upper', L.G_, 'O', 'H'], ['H', 'H', 'upper', L.H_, 'H', 'H'],
  ['I', 'I', 'upper', L.I_, 'H', 'H'], ['J', 'J', 'upper', L.J_, 'J', 'H'], ['K', 'K', 'upper', L.K_, 'H', 'K'], ['L', 'L', 'upper', L.L_, 'H', 'L'],
  ['M', 'M', 'upper', L.M_, 'H', 'H'], ['N', 'N', 'upper', L.N_, 'H', 'H'], ['O', 'O', 'upper', L.O_, 'O', 'O'], ['P', 'P', 'upper', L.P_, 'H', 'P'],
  ['Q', 'Q', 'upper', L.Q_, 'O', 'O'], ['R', 'R', 'upper', L.R_, 'H', 'K'], ['S', 'S', 'upper', L.S_, 'S', 'S'], ['T', 'T', 'upper', L.T_, 'T', 'T'],
  ['U', 'U', 'upper', L.U_, 'H', 'H'], ['V', 'V', 'upper', L.V_, 'H', 'V'], ['W', 'W', 'upper', L.W_, 'H', 'V'], ['X', 'X', 'upper', L.X_, 'X', 'X'],
  ['Y', 'Y', 'upper', L.Y_, 'H', 'H'], ['Z', 'Z', 'upper', L.Z_, 'Z', 'Z'],
]
const FIGS: Entry[] = (['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] as const).map((n, i) => [n, String(i), 'figure', Y[n], 'fig', 'fig'])
const PUNCT: Entry[] = [
  ['period', '.', 'punct', Y.period, 'period', 'period'], ['comma', ',', 'punct', Y.comma, 'period', 'period'], ['colon', ':', 'punct', Y.colon], ['semicolon', ';', 'punct', Y.semicolon],
  ['ellipsis', '\u2026', 'punct', Y.ellipsis, 'period', 'period'], ['periodcentered', '\u00b7', 'punct', Y.periodcentered],
  ['exclam', '!', 'punct', Y.exclam], ['exclamdown', '\u00a1', 'punct', Y.exclamdown], ['question', '?', 'punct', Y.question], ['questiondown', '\u00bf', 'punct', Y.questiondown],
  ['quotesingle', "'", 'punct', Y.quotesingle, 'quote', 'quote'], ['quotedbl', '"', 'punct', Y.quotedbl, 'quote', 'quote'],
  ['quoteleft', '\u2018', 'punct', Y.quoteleft, 'quote', 'quote'], ['quoteright', '\u2019', 'punct', Y.quoteright, 'quote', 'quote'],
  ['quotedblleft', '\u201c', 'punct', Y.quotedblleft, 'quote', 'quote'], ['quotedblright', '\u201d', 'punct', Y.quotedblright, 'quote', 'quote'],
  ['guilsinglleft', '\u2039', 'punct', Y.guilsinglleft, 'guil', 'guil'], ['guilsinglright', '\u203a', 'punct', Y.guilsinglright, 'guil', 'guil'],
  ['guillemetleft', '\u00ab', 'punct', Y.guillemetleft, 'guil', 'guil'], ['guillemetright', '\u00bb', 'punct', Y.guillemetright, 'guil', 'guil'],
  ['hyphen', '-', 'punct', Y.hyphen, 'hyphen', 'hyphen'], ['endash', '\u2013', 'punct', Y.endash, 'hyphen', 'hyphen'], ['emdash', '\u2014', 'punct', Y.emdash, 'hyphen', 'hyphen'],
  ['parenleft', '(', 'punct', Y.parenleft], ['parenright', ')', 'punct', Y.parenright], ['slash', '/', 'punct', Y.slash],
  ['ampersand', '&', 'symbol', Y.ampersand], ['at', '@', 'symbol', Y.at], ['numbersign', '#', 'symbol', Y.numbersign], ['percent', '%', 'symbol', Y.percent],
  ['Euro', '\u20ac', 'symbol', Y.Euro], ['dollar', '$', 'symbol', Y.dollar], ['ordfeminine', '\u00aa', 'symbol', Y.ordfeminine], ['ordmasculine', '\u00ba', 'symbol', Y.ordmasculine],
]

const ACCENTED: [name: string, ch: string, base: string, mark: Y.Mark][] = [
  ['Aacute', 'Á', 'A', 'acute'], ['Eacute', 'É', 'E', 'acute'], ['Iacute', 'Í', 'I', 'acute'], ['Oacute', 'Ó', 'O', 'acute'], ['Uacute', 'Ú', 'U', 'acute'],
  ['Udieresis', 'Ü', 'U', 'dieresis'], ['Ntilde', 'Ñ', 'N', 'tilde'],
  ['Agrave', 'À', 'A', 'grave'], ['Egrave', 'È', 'E', 'grave'], ['Igrave', 'Ì', 'I', 'grave'], ['Ograve', 'Ò', 'O', 'grave'], ['Ugrave', 'Ù', 'U', 'grave'],
  ['Ccedilla', 'Ç', 'C', 'cedilla'],
  ['aacute', 'á', 'a', 'acute'], ['eacute', 'é', 'e', 'acute'], ['iacute', 'í', 'dotlessi', 'acute'], ['oacute', 'ó', 'o', 'acute'], ['uacute', 'ú', 'u', 'acute'],
  ['udieresis', 'ü', 'u', 'dieresis'], ['ntilde', 'ñ', 'n', 'tilde'],
  ['agrave', 'à', 'a', 'grave'], ['egrave', 'è', 'e', 'grave'], ['igrave', 'ì', 'dotlessi', 'grave'], ['ograve', 'ò', 'o', 'grave'], ['ugrave', 'ù', 'u', 'grave'],
  ['ccedilla', 'ç', 'c', 'cedilla'],
]

const BASES = new Map([...LOWER, ...UPPER].map((e) => [e[0], e]))
const accentedEntries: Entry[] = ACCENTED.map(([name, ch, base, mark]) => {
  const b = BASES.get(base)!
  const upper = b[2] === 'upper'
  const draw: Draw = (f) => {
    const d = b[3](f)
    const cx = d.anchorX ?? 0
    const marks: Contour[] = Y.markAt({ ...f, relief: false }, mark, cx + (mark === 'cedilla' ? 0 : f.S * 0.12), upper)
    return { ...d, contours: [...(d.contours ?? []), ...marks] }
  }
  return [name, ch, 'accented', draw, b[4], b[5]]
})

const ENTRIES: Entry[] = [...UPPER, ...LOWER, ...accentedEntries, ...FIGS, ...PUNCT]

/** Relieve (ss01) applies to every drawn glyph. */
export const RELIEVE = ENTRIES.map((e) => e[0])
export const ss01Name = (n: string) => `${n}.ss01`

const def = ([name, ch, category, draw, kl, kr]: Entry, relief = false): GlyphDef => ({
  name: relief ? ss01Name(name) : name,
  unicode: relief ? null : cp(ch),
  category,
  draw: (c: Ctx) => draw(fx(c, relief)),
  kl, kr,
  ...(relief ? { base: name } : {}),
})

/** The fractura library (Quebrada): broken broad-nib display, Spanish first, with the Relieve set. */
export const FRACTURA_GLYPHS: GlyphDef[] = [
  { name: '.notdef', unicode: null, category: 'symbol', draw: (c) => notdef(fx(c)) },
  { name: 'space', unicode: 0x20, category: 'space', draw: (c) => space(fx(c)) },
  { name: 'nbspace', unicode: 0xa0, category: 'space', draw: (c) => space(fx(c)) },
  ...ENTRIES.map((e) => def(e)),
  ...ENTRIES.map((e) => def(e, true)),
]

/** ss01 "Relieve": swap every glyph for its bevelled twin. */
export const fracturaFea = (has: Has = all) => {
  const pairs = RELIEVE.filter((n) => has(n) && has(ss01Name(n)))
  return pairs.length ? ['feature ss01 {', '  featureNames { name "Relieve"; };', ...pairs.map((n) => `  sub ${n} by ${ss01Name(n)};`), '} ss01;'].join('\n') : ''
}

registerLibrary('fractura', {
  glyphs: () => FRACTURA_GLYPHS,
  ignores: ['edge', 'squareness', 'aperture', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  features: (_, has) => fracturaFea(has),
  upright: true,
  partial: true,
})
