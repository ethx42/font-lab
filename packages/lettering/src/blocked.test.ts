import { expect, test } from 'bun:test'
import { FAILURES, sayBlock, withEarlier, type Block } from './index'

const place = () => 'EL MOTIVO', many = Array.from({ length: 31 }, (_, i) => `u${i}`), thirty = many.slice(0, 30).join(' ')
const SAID: [Block, string][] = [
  [{ code: 'place-missing', data: { kind: 'master', id: 'a', name: 'A', axis: { tag: 'wght', name: 'Weight' } } }, 'EL MOTIVO'],
  [{ code: 'letters-missing', data: { letters: ['ñ'] } }, 'faltan 1 letras por dibujar (ñ)'],
  [{ code: 'letters-missing', data: { letters: many } }, `faltan 31 letras por dibujar (${thirty}…)`],
  [{ code: 'drawings-empty', data: { glyphs: ['ntilde'] } }, 'esta letra tiene el dibujo vacío: ntilde. Dibújalas o quita su dibujo.'],
  [{ code: 'drawings-empty', data: { glyphs: many } }, `estas letras tienen el dibujo vacío: ${thirty}. Dibújalas o quita su dibujo.`],
  [{ code: 'canvas-empty', data: {} }, 'el lienzo está vacío. Dibuja al menos una letra.'],
  [{ code: 'features-broken', data: { detail: 'missing', line: 3, glyphs: ['nope'] } }, 'las funciones OpenType no compilan: en la línea 3 de su código, nombran glifos que la tipografía no tiene: nope. Corrige su código.'],
  [{ code: 'features-broken', data: { detail: 'AssertionError: 99999', inside: true } }, 'las funciones OpenType no compilan: el compilador entiende su código, pero no puede hacer la tipografía con él. Suele ser un número demasiado grande o algo que una fuente variable no admite. Corrige su código.'],
  [{ code: 'features-broken', data: { detail: 'check_features: over its limit', over: true } }, 'las funciones OpenType necesitan demasiada memoria para compilar. Suele deberse a sustituciones con clases muy grandes. Corrige su código.'],
  [{ code: 'features-broken', data: { detail: 'Expected ;' } }, 'las funciones OpenType no compilan: el compilador dice «Expected ;». Corrige su código.'],
]
const PAIR: [Block, string][] = [
  [{ code: 'italic-upright', data: {} }, 'la cursiva tiene algún master sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus masters.'],
  [{ code: 'upright-slanted', data: {} }, 'la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos.'],
]
test('each reason is said whole, of the typeface asked for and of each half', () => {
  for (const [block, said] of SAID) {
    const of = (half?: 'upright' | 'italic') => sayBlock({ ...block, data: { ...block.data, ...(half && { half }) } } as Block, place)
    expect([of(), of('italic'), of('upright')]).toEqual([`Release bloqueado: ${said}`, `Release bloqueado por la cursiva: ${said}`, `Release bloqueado por la redonda: ${said}`])
  }
  for (const [block, said] of PAIR) expect(sayBlock(block, place)).toBe(`Release bloqueado: ${said}`)
})
test('no reason takes the code of a failure of the lab', () => {
  expect([...SAID, ...PAIR].map(([b]) => b.code).filter((c) => c in FAILURES)).toEqual([])
})
test('the release there was is said once, after a sentence that has ended', () => {
  expect([withEarlier('Uno (ñ)', { rev: 3 }), withEarlier('Uno.', { rev: 0 }), withEarlier('Uno')]).toEqual(['Uno (ñ). El release anterior (rev 3) sigue intacto.', 'Uno. El release anterior (rev 0) sigue intacto.', 'Uno'])
  expect(sayBlock({ code: 'letters-missing', data: { letters: ['ñ'], earlier: { rev: 3 } } }, place)).toBe('Release bloqueado: faltan 1 letras por dibujar (ñ). El release anterior (rev 3) sigue intacto.')
})
