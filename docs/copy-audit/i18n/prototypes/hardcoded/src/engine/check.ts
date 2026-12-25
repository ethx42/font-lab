/** The engine stand-in as the product's engine is today: it returns the sentence itself. Compare with shared/engine.ts. */
export const check = (font: { charset: string; have: number; want: number; missing: number; ascender: number; capHeight: number; master: string }): string[] => [
  ...(font.missing ? [font.missing === 1 ? 'Queda 1 letra o cifra básica por dibujar' : `Quedan ${font.missing} letras o cifras básicas por dibujar`, 'Dibuja los glifos base antes de cualquier release.'] : []),
  `Cobertura ${font.charset}: ${font.have}/${font.want}`,
  ...(font.ascender < font.capHeight ? [`Ascendente por debajo de la altura de mayúsculas (${font.master})`] : []),
]
