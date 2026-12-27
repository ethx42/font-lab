import { registerLibrary } from '../../libraries'
import { ROMAN_ONLY, type Ctx } from '../../params'
import { type GlyphCategory, type GlyphDef, type Has, all as every } from '../../glyphs/types'
import { type F, type Spec, type Variant, og, draw, pt } from './organism'
import { accent, dress, halfSpec, ligate, reflect } from './dress'
import { CHARS, SKELETONS } from './skeletons'
import { SEEDS } from './seeds'
import * as L from './letters'

type D = (f: F) => Spec
/** `alt`: gets the calt rotation (.v1/.v2); `sym`: gets the ss01 mirror form; `swsh`: gets a word-end swash. */
export type Entry = { name: string; ch: string | null; cat: GlyphCategory; d: D; kl?: string; kr?: string; alt?: boolean; sym?: boolean; swsh?: boolean }

const notdef: D = (f) => {
  const x1 = f.w(420), h = f.ch
  return { body: [0, x1], prims: [{ pts: [pt(f.W / 2, 0), pt(f.W / 2 + 6, h / 2), pt(f.W / 2, h)] }, { pts: [pt(x1 - f.W / 2, 0), pt(x1 - f.W / 2 - 6, h / 2), pt(x1 - f.W / 2, h)] }] }
}

const auto = (n: string): D => (f) => dress(f, n, SKELETONS[n])
const HAND: Record<string, D> = { A: L.A_, E: L.E_, I: L.I_, N: L.N_, P: L.P_, S: L.S_ }
const SYM = new Set(['A', 'H', 'I', 'M', 'O', 'T', 'U', 'V', 'W', 'X', 'Y'])
/** Frequent Spanish word endings get a swash (swsh): their rightward whips run longer by this factor. */
const SWSH: Record<string, number> = { A: 1.45, E: 1.45, L: 1.45, O: 1.45, S: 1.3, Y: 1.45, Z: 1.45 }
/** ss02 branching ligatures for frequent Spanish pairs: [first, second, vine heights (start, crest, end)]. */
const LIGS: [string, string, [number, number, number]][] = [['L', 'A', [0.06, -0.1, 0.08]], ['E', 'N', [0.93, 1.06, 0.9]], ['E', 'S', [0.93, 1.06, 0.86]], ['A', 'R', [0.08, 0.32, 0.4]], ['O', 'S', [0.5, 0.74, 0.66]]]
/** Kerning groups by side shape (left / right). */
const KL: Record<string, string> = { A: 'A', C: 'O', G: 'O', O: 'O', Q: 'O', J: 'J', S: 'S', T: 'T', U: 'U', V: 'V', W: 'V', Y: 'V', X: 'X', Z: 'Z' }
const KR: Record<string, string> = { A: 'A', B: 'O', D: 'O', O: 'O', Q: 'O', C: 'C', E: 'E', F: 'F', G: 'G', K: 'X', X: 'X', L: 'L', P: 'P', R: 'R', S: 'S', T: 'T', V: 'V', W: 'V', Y: 'V', Z: 'Z' }
const letters: Entry[] = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((n) => ({ name: n, ch: n, cat: 'upper', d: HAND[n] ?? auto(n), kl: KL[n] ?? 'H', kr: KR[n] ?? 'H', alt: true, sym: SYM.has(n), swsh: n in SWSH }))
const acc = (name: string, ch: string, d: D, kind: 'acute' | 'dieresis'): Entry => ({ name, ch, cat: 'accented', d: (f) => accent(f, d(f), kind) })
const accented: Entry[] = [
  acc('Aacute', '\u00c1', L.A_, 'acute'), acc('Eacute', '\u00c9', L.E_, 'acute'), acc('Iacute', '\u00cd', L.I_, 'acute'),
  acc('Oacute', '\u00d3', auto('O'), 'acute'), acc('Uacute', '\u00da', auto('U'), 'acute'), acc('Udieresis', '\u00dc', auto('U'), 'dieresis'),
  { name: 'Ntilde', ch: '\u00d1', cat: 'accented', d: L.Ntilde_ },
]
const DIGIT = /^(zero|one|two|three|four|five|six|seven|eight|nine)$/
const marks: Entry[] = Object.entries(CHARS).map(([n, ch]) => ({ name: n, ch, cat: DIGIT.test(n) ? 'figure' : 'punct', d: auto(n), alt: DIGIT.test(n) }))
const draws = (n: string) => HAND[n] ?? auto(n)
const ligatures: Entry[] = LIGS.map(([a, b, ys]) => ({ name: `${a}_${b}`, ch: null, cat: 'upper', d: (f) => ligate(f, draws(a)(f), draws(b)(f), ys), kl: KL[a] ?? 'H', kr: KR[b] ?? 'H' }))

export const ORGANIC_ENTRIES: Entry[] = [...letters, ...accented, ...marks, ...ligatures]

/** Every drawn form: base, the calt rotation (seeded variants whose upper/lower whips swap reach) and ss01. */
export type Form = { e: Entry; suffix: '' | '.v1' | '.v2' | '.ss01' | '.swsh'; v: Variant }
const variant = (name: string, seed: number, extra: Partial<Variant> = {}): Variant => ({ seed: SEEDS[name] ?? seed, sym: false, ...extra })
export const ORGANIC_FORMS: Form[] = ORGANIC_ENTRIES.flatMap((e): Form[] => [
  { e, suffix: '', v: variant(e.name, 0) },
  ...(e.alt ? [{ e, suffix: '.v1', v: variant(`${e.name}.v1`, 1, { reach: [1.15, 0.85] }) }, { e, suffix: '.v2', v: variant(`${e.name}.v2`, 2, { reach: [0.85, 1.15] }) }] as Form[] : []),
  ...(e.sym ? [{ e, suffix: '.ss01', v: variant(`${e.name}.ss01`, 0, { sym: true }) }] as Form[] : []),
  // the swash keeps the base letter's dress (same seed) and only lengthens its rightward whips
  ...(e.swsh ? [{ e, suffix: '.swsh', v: variant(`${e.name}.swsh`, SEEDS[e.name] ?? 0, { swash: SWSH[e.name] }) }] as Form[] : []),
])

/** The spec a form grows from (ss01 grows half and reflects it). */
export const formSpec = (f: F, fm: Form) => (fm.suffix === '.ss01' ? halfSpec(fm.e.d(f)) : fm.e.d(f))

/** Unicase: each cap also answers for its lowercase code point. */
const lower = (ch: string) => {
  const l = ch.toLowerCase()
  return l !== ch && [...l].length === 1 ? [l.codePointAt(0)!] : []
}

const def = ({ e, suffix, v }: Form): GlyphDef => ({
  name: e.name + suffix,
  unicode: suffix || e.ch === null ? null : e.ch.codePointAt(0)!,
  category: e.cat, kl: e.kl, kr: e.kr,
  ...(!suffix && e.ch && lower(e.ch).length ? { alts: lower(e.ch) } : {}),
  ...(suffix ? { base: e.name } : {}),
  draw: (c: Ctx) => {
    const f = og(c, v), s = formSpec(f, { e, suffix, v })
    return suffix === '.ss01' ? draw(f, e.name, s, (cs) => [...cs, ...reflect(cs, (s.body[0] + s.body[1]) / 2)]) : draw(f, e.name, s)
  },
})

const space = (name: string, u: number): GlyphDef => ({ name, unicode: u, category: 'space', draw: (c) => ({ strokes: [], left: 'none', right: 'none', advance: Math.round((c.p.weight * 1.2 + 170) * c.p.spacing) }) })

/** The organic library (Espina): living-tissue unicase display, Spanish first. */
export const ORGANIC_GLYPHS: GlyphDef[] = [
  { name: '.notdef', unicode: null, category: 'symbol', draw: (c) => draw(og(c), '.notdef', notdef(og(c))) },
  space('space', 0x20),
  space('nbspace', 0xa0),
  ...ORGANIC_FORMS.map(def),
]

/**
 * calt: a repeated letter (or digit) never repeats its form within a word. The nearest earlier occurrence of
 * the same glyph (up to GAP glyphs back, never across a space or punctuation) decides: base → .v1 → .v2 → base,
 * so two or three occurrences always differ (ESTE gives two E's, 2026 two 2's). Letters met for the first time
 * follow the positional rotation, so neighbouring whips still interlock. ss01 «Simetría» comes first and keeps
 * its mirror forms out of both. ss02 joins frequent pairs into branching ligatures; swsh lengthens the
 * rightward whips of a word's last letter. Lookups run in this order, so ss02 and swsh see calt's forms.
 */
const GAP = 8
export const organicFea = (has: Has = every) => {
  const turns = (e: Entry) => !!e.alt && [e.name, `${e.name}.v1`, `${e.name}.v2`].every(has), pair = (n: string, suffix: string) => has(n) && has(`${n}${suffix}`)
  const alt = [...letters, ...marks].filter(turns).map((e) => e.name), sym = letters.filter((e) => e.sym && pair(e.name, '.ss01')).map((e) => e.name)
  const letterAlt = letters.filter(turns).map((e) => e.name), swsh = letters.filter((e) => e.swsh && pair(e.name, '.swsh')).map((e) => e.name)
  const base = [...letters, ...accented].map((e) => e.name).filter(has)
  const forms = (n: string) => [n, ...(alt.includes(n) ? [`${n}.v1`, `${n}.v2`] : []), ...(sym.includes(n) ? [`${n}.ss01`] : [])]
  const all = [...base, ...marks.filter(turns).map((e) => e.name)].flatMap(forms)
  const next: Record<string, string> = { '': '.v1', '.v1': '.v2', '.v2': '' }
  const repeat = alt.flatMap((n) => {
    const others = `@ESP_NOT_${n}`
    return Array.from({ length: all.length > forms(n).length ? GAP : 1 }, (_, k) => k).flatMap((k) =>
      ['', '.v1', '.v2'].map((sf) => `  sub ${n}${sf} ${Array(k).fill(others).join(' ')}${k ? ' ' : ''}@ESP_${n}' by ${n}${next[sf]};`))
  })
  const swIn = swsh.flatMap(forms), ligs = LIGS.filter(([a, b]) => [a, b, `${a}_${b}`].every(has))
  // a rule whose classes came out empty goes, and with it the feature it leaves with nothing
  const code = [
    `@ESP_SYM = [${sym.join(' ')}];`, `@ESP_SYM1 = [${sym.map((n) => `${n}.ss01`).join(' ')}];`,
    `@ESP_BASE = [${base.join(' ')}];`,
    `@ESP_V0 = [${letterAlt.join(' ')}];`, `@ESP_V1 = [${letterAlt.map((n) => `${n}.v1`).join(' ')}];`, `@ESP_V2 = [${letterAlt.map((n) => `${n}.v2`).join(' ')}];`,
    ...alt.map((n) => `@ESP_${n} = [${n}];`),
    ...alt.map((n) => `@ESP_NOT_${n} = [${all.filter((g) => !forms(n).includes(g)).join(' ')}];`),
    `@ESP_LETTER = [${[...all, ...ligatures.map((e) => e.name).filter(has)].join(' ')}];`,
    `@ESP_SWSH_IN = [${swIn.join(' ')}];`, `@ESP_SWSH = [${swIn.map((g) => `${g.split('.')[0]}.swsh`).join(' ')}];`,
    'feature ss01 {', '  featureNames { name "Simetr\\00eda"; };', '  sub @ESP_SYM by @ESP_SYM1;', '} ss01;',
    'feature calt {', ...repeat, '  sub @ESP_V1 @ESP_V0\' by @ESP_V2;', '  sub @ESP_BASE @ESP_V0\' by @ESP_V1;', '} calt;',
    'feature ss02 {', '  featureNames { name "Ligaduras ramificadas"; };',
    ...ligs.map(([a, b]) => `  sub [${forms(a).join(' ')}] [${forms(b).join(' ')}] by ${a}_${b};`), '} ss02;',
    'feature swsh {', "  ignore sub @ESP_SWSH_IN' @ESP_LETTER;", "  sub @ESP_SWSH_IN' by @ESP_SWSH;", '} swsh;',
  ]
  const empty = new Set(code.flatMap((l) => l.match(/^(@\w+) = \[\];$/)?.[1] ?? []))
  const kept = code.filter((l) => !(l.match(/@\w+/g) ?? []).some((c) => empty.has(c)))
  const bare = new Set(['ss01', 'calt', 'ss02', 'swsh'].filter((tag) => !kept.slice(kept.indexOf(`feature ${tag} {`), kept.indexOf(`} ${tag};`)).some((l) => l.startsWith('  sub '))))
  let tag = ''
  return kept.filter((l) => {
    tag = l.match(/^feature (\w+) \{$/)?.[1] ?? tag
    return !bare.has(tag)
  }).join('\n')
}

registerLibrary('organic', {
  glyphs: () => ORGANIC_GLYPHS,
  ignores: ['edge', 'contrast', 'stress', 'overshoot', 'squareness', 'aperture', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', 'fracture', ...ROMAN_ONLY],
  features: (_, has) => organicFea(has),
  ornate: true,
  partial: true,
  noBreed: 'El Criadero de fuentes aún no cría la biblioteca orgánica: cada cría tarda segundos en construirse.',
})
