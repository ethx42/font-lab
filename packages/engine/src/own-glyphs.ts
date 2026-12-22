import type { GlyphCategory, GlyphDef } from './glyphs/types'

/** A glyph the designer adds to the library's: an alternate (`a.ss01`), a ligature (`f_i`), a small cap (`a.sc`) or a new character. */
export type OwnGlyph = { name: string; unicode?: number; category: Exclude<GlyphCategory, 'space' | 'accented'> }

export const OWN_NAME = /^[A-Za-z][A-Za-z0-9]*(_[A-Za-z][A-Za-z0-9]*)*(\.(ss(0[1-9]|1\d|20)|salt|swsh|sc|init|fina|alt\d?))?$/

export const ownDef = (o: OwnGlyph): GlyphDef => ({ name: o.name, unicode: o.unicode ?? null, category: o.category, draw: () => ({ strokes: [], left: 'none', right: 'none' }) })

const FEATURE: Record<string, string> = { sc: 'smcp', alt: 'salt' }
/** A glyph name in feature code: some are words of its language (by, mark, include), and the backslash says they are names. */
const ref = (name: string) => `\\${name}`
/** OpenType code the names ask for: `a.ss01` is a stylistic set, `f_i` a ligature, `a.sc` a small cap. */
export const ownFea = (names: string[]): string => {
  const has = new Set(names), rules = new Map<string, string[]>()
  const add = (tag: string, rule: string) => void rules.set(tag, [...(rules.get(tag) ?? []), `  ${rule}`])
  // names reach the feature compiler as code: only well-formed ones do
  for (const n of names.filter((x) => OWN_NAME.test(x))) {
    const [stem, suffix] = n.split('.')
    if (suffix && has.has(stem)) {
      const kind = suffix.replace(/^alt\d$/, 'alt')
      add(FEATURE[kind] ?? kind, `sub ${ref(stem)} by ${ref(n)};`)
    }
    const parts = stem.split('_')
    if (!suffix && parts.length > 1 && parts.every((x) => has.has(x))) add('liga', `sub ${parts.map(ref).join(' ')} by ${ref(n)};`)
  }
  // salt offers one alternate per letter: a second rule for the same glyph would not compile
  const once = (tag: string, list: string[]) => (tag === 'liga' ? [...list].sort((a, b) => b.split(' ').length - a.split(' ').length) : list.filter((r, i) => list.findIndex((x) => x.split(' by ')[0] === r.split(' by ')[0]) === i))
  // small caps must act before ligatures join their letters
  return [...rules].sort(([a], [b]) => +(a === 'liga') - +(b === 'liga')).map(([tag, list]) => `feature ${tag} {\n${once(tag, list).join('\n')}\n} ${tag};`).join('\n')
}
