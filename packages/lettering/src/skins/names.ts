const MARK = /(?<=.)(acute|grave|circumflex|caron|tilde|dieresis|dotaccent|ring|macron|breve|hungarumlaut|cedilla|ogonek|commaaccent|commabelow)$/
/** The letter under an accent: á wears what a wears. */
export const letterOf = (glyph: string) => (/^(dotless)/.test(glyph) ? glyph.slice(-1) : glyph.replace(MARK, '') || glyph)
