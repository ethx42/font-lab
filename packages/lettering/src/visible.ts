const HIDDEN = /[\p{Cc}\p{Cf}]/gu
/** Without control and invisible characters (a tab, a zero-width space): no text of a piece can hold them. */
export const visible = (s: string) => s.replace(HIDDEN, '')
