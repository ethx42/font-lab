import { LETTER } from './parse'

const ES = /[áéíóúüñ¿¡«»]|(?<![\p{L}\d])(de|la|el|los|las|que|para|con|una?|del|al|se|por|más|tus?|sus?|ya|esta|este|desde|hasta|cada|entre|pero|está|hay|como|y)(?![\p{L}\d])/giu
const EN = /(?<![\p{L}\d])(the|of|and|to|is|are|not|for|with|an|or|by|must|be|from|this|its?|at|than|has|have|on|in|unknown|only|was|each|when|what|every|which)(?![\p{L}\d])/giu
const wordsOf = (s: string) => (s.toLowerCase().match(/\p{L}{3,}/gu) ?? [])
const strong = (s: string): 'es' | 'en' | 'mixed' | null => {
  const es = (s.match(ES) ?? []).length, en = (s.match(EN) ?? []).length
  if (!es && !en) return null
  if (es && en) return Math.min(es, en) / Math.max(es, en) > 0.15 ? 'mixed' : es > en ? 'es' : 'en'
  return es ? 'es' : 'en'
}

/** Language of a text by its small words; one without any is decided by the texts that use its words, then by its package. */
export const languageOf = (texts: { words: string; home: 'es' | 'en' }[]) => {
  const seen = { es: new Map<string, number>(), en: new Map<string, number>() }
  for (const { words } of texts) {
    const l = strong(words)
    if (l === 'es' || l === 'en') for (const w of wordsOf(words)) seen[l].set(w, (seen[l].get(w) ?? 0) + 1)
  }
  return (words: string, home: 'es' | 'en') => {
    if (!LETTER.test(words)) return 'neutral' as const
    const own = strong(words)
    if (own) return own
    const vote = wordsOf(words).reduce((s, w) => s + Math.sign((seen.es.get(w) ?? 0) - (seen.en.get(w) ?? 0)), 0)
    return vote > 0 ? 'es' as const : vote < 0 ? 'en' as const : wordsOf(words).length ? home : 'neutral' as const
  }
}
