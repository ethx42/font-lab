/** Stands in for the engine: pure TypeScript, no DOM, no language. It returns codes and data; the sentence is made at the edge. */
export type Note =
  | { code: 'coverageToDraw'; data: { count: number } }
  | { code: 'coverageTarget'; data: { charset: string; have: number; want: number } }
  | { code: 'ascenderLow'; data: { master: string } }
  | { code: 'coverageMissingFix'; data: Record<never, never> }

export const check = (font: { charset: string; have: number; want: number; missing: number; ascender: number; capHeight: number; master: string }): Note[] => [
  ...(font.missing ? [{ code: 'coverageToDraw', data: { count: font.missing } } as const, { code: 'coverageMissingFix', data: {} } as const] : []),
  { code: 'coverageTarget', data: { charset: font.charset, have: font.have, want: font.want } },
  ...(font.ascender < font.capHeight ? [{ code: 'ascenderLow', data: { master: font.master } } as const] : []),
]
export const FONT = { charset: 'latin-core', have: 1210, want: 1404, missing: 1, ascender: 690, capHeight: 700, master: 'Black' }
