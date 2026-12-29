const HIDDEN = /[\p{Cc}\p{Cf}]/gu
/** Without control and invisible characters (a tab, a zero-width space): no text of a piece can hold them. */
export const visible = (s: string) => s.replace(HIDDEN, '')

/** A character as a person reads it can be several code points: a flag, a letter and its accent. Where nothing can tell, each code point. */
const characters = (s: string) => (typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter().segment(s), (at) => at.segment) : [...s])

/** What of a typed text fits in `limit`, counted as its schema counts it, in code points or in UTF-16 units: whole characters, up to the first that does not fit; `cut`: something was left out.
 * Hidden characters go after the characters are told apart, so what one of them joins is kept or left out together. */
export const whatFits = (typed: string, limit: number, unit: 'points' | 'units') => {
  let text = '', size = 0
  for (const whole of characters(typed)) {
    const c = visible(whole)
    size += unit === 'units' ? c.length : [...c].length
    if (size > limit) return { text, cut: true }
    text += c
  }
  return { text, cut: false }
}
