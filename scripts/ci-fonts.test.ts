import { expect, test } from 'bun:test'
import { CI_FONTS, impostor, uncovered } from './ci-fonts'

const of = (id: string) => CI_FONTS.find((f) => f.id === id)!

test('every library has its font, and each font is drawn with the library it is listed for', () => {
  expect(uncovered()).toEqual([])
  expect(CI_FONTS.map((f) => impostor(f, f.make()))).toEqual(CI_FONTS.map(() => null))
  expect(new Set(CI_FONTS.map((f) => f.id)).size).toBe(CI_FONTS.length)
})

test('a font of another library, or of the other stroke, does not stand for it', () => {
  const neutra = of('neutra').make()
  expect(impostor(of('prisma'), neutra)).toBe('listed for "deco", but it is drawn with "sans", exact stroke')
  expect(impostor(of('neutra-clasica'), neutra)).toBe('listed for "sans" with the classic stroke, but it is drawn with "sans", exact stroke')
  expect(impostor(of('neutra'), of('neutra-clasica').make())).toContain('classic stroke')
  // one master is enough to spoil it
  expect(impostor(of('neutra'), { ...neutra, masters: neutra.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, edge: undefined } })) })).toContain('classic and exact')
})

test('a library or a stroke that nobody lists is said', () => {
  expect(uncovered(CI_FONTS.filter((f) => f.id !== 'prisma'))).toEqual(['the library "deco" has no typeface in ci-fonts.ts, so nothing checks what it releases'])
  expect(uncovered(CI_FONTS.filter((f) => f.id !== 'neutra'))).toEqual(['the library "sans" with the exact stroke has no typeface in ci-fonts.ts, so nothing checks what it releases'])
})
