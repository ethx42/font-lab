export const PARAGRAPHS = {
  es: 'El diseño de una letra empieza por su ritmo: el blanco entre las astas importa tanto como el negro que las dibuja. Una buena fuente para pantalla se lee sin esfuerzo a doce píxeles y conserva su carácter a ciento veinte. ¿Cuánto contraste admite antes de perder nitidez? ¡Sólo lo sabremos probándola en textos reales, con acentos, eñes y cifras como 1984 o 3,75 €!',
  en: 'Typefaces are judged in running text, not in isolated letters. Spacing sets the texture of a paragraph long before anyone notices the shape of a single glyph. A good interface face stays calm at small sizes, keeps its counters open, and holds an even colour across a page of quick brown foxes and lazy dogs.',
  multi:
    'Français : « Où est passé le cœur de l’œuvre ? » — Deutsch: Größere Übung für Bärenstärke. — Português: Ação, coração e informação são três. — Català: L·lusió de la paral·lela. — Polski: Zażółć gęślą jaźń. — Čeština: Příliš žluťoučký kůň úpěl ďábelské ódy. — Türkçe: Pijamalı hasta yağız şoföre çabucak güvendi. — Română: Înșir-te mărgărite.',
}

export const SAMPLE_LINE = 'Hamburgefonstiv Handgloves 0123456789'
export const WATERFALL_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80, 96, 120]

const WORDS = `
el la los las un una que de en con por para como cuando donde mano nene ano noche hola sueño papel letra forma texto tinta negro blanco ritmo
espacio fuente diseño lento lunes manzana corazón canción mapa camino nube tiempo hombre mujer agua fuego tierra aire luz sombra trazo
the and of to in on for with from when where moon noon onion none nine mane man men hand gloves house home open nature motion option
honest hammer burger font type glyph sign spacing kerning paper ink light bold regular italic grid morning mountain river stone window
anon neon nena nano oasis hoeing anemone emotion monotone omen ozone nominee mean name moan hone hen one eon ane noon nonane
`.trim().split(/\s+/)

/** Deterministic PRNG (mulberry32). */
export const rng = (seed: number) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Adhesion text: real words made only of drawn characters; syllables when the set is tiny. Seeded so it doesn't jump between edits. */
export const adhesion = (chars: string[], count = 24, seed = 7) => {
  const set = new Set(chars)
  const lower = chars.filter((c) => /\p{Ll}/u.test(c))
  const ok = WORDS.filter((w) => [...w].every((c) => set.has(c)))
  const r = rng(seed)
  if (ok.length >= 6) return Array.from({ length: count }, () => ok[Math.floor(r() * ok.length)]).join(' ')
  if (!lower.length) return chars.join(' ')
  const vowels = lower.filter((c) => /[aeiouáéíóú]/.test(c))
  const cons = lower.filter((c) => !vowels.includes(c))
  const syl = () => (cons.length ? cons[Math.floor(r() * cons.length)] : '') + (vowels.length ? vowels[Math.floor(r() * vowels.length)] : lower[Math.floor(r() * lower.length)])
  return Array.from({ length: count }, () => Array.from({ length: 2 + Math.floor(r() * 2) }, syl).join('')).join(' ')
}

export const spacingStrings = (chars: string[]) => {
  const has = (c: string) => chars.includes(c)
  const lower = chars.filter((c) => /\p{Ll}/u.test(c))
  const upper = chars.filter((c) => /\p{Lu}/u.test(c))
  const figs = chars.filter((c) => /\p{Nd}/u.test(c))
  const lines: { label: string; text: string }[] = []
  if (has('H') && has('O')) lines.push({ label: 'HOHOH', text: 'HHOHOHOOHH HOHOHOH' })
  if (has('n') && has('o')) lines.push({ label: 'nonon', text: 'nnonononoonn nonononon' })
  const ctl = (a: string, b: string, set: string[]) => (has(a) && has(b) ? set.map((c) => `${a}${a}${c}${a}${b}${c}${b}${b}`).join(' ') : '')
  if (lower.length) lines.push({ label: 'nn?nn oo?oo', text: ctl('n', 'o', lower) || lower.join(' ') })
  if (upper.length) lines.push({ label: 'HH?HH OO?OO', text: ctl('H', 'O', upper) || upper.join(' ') })
  if (figs.length) lines.push({ label: '00?00 11?11', text: ctl('0', '1', figs) || figs.join(' ') })
  return lines
}

export const TESTER_PRESETS: { id: string; label: string; text: string }[] = [
  { id: 'hand', label: 'Handgloves', text: 'Handgloves Hamburgefonstiv' },
  { id: 'ohno', label: 'Control', text: 'nonoHOHOH oneo nene Hoen' },
  { id: 'pangram-es', label: 'Pangrama ES', text: 'Jovencillo emponzoñado de whisky: ¡qué figurota exhibe!' },
  { id: 'pangram-en', label: 'Pangram EN', text: 'Sphinx of black quartz, judge my vow.' },
  { id: 'figures', label: 'Cifras', text: '0123456789 $1.250,00 — 3/4 · 12:45 · 98%' },
]
