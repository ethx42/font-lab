import type { PlaceNote } from './engine-adapter'

/** The release that was there before, of the typeface that was asked for: nothing touched it, whichever half stops this one. */
export type Earlier = { rev: number }
/** `half`: the other half of the family is what stops it, and which it is. Absent when it is the typeface that was asked for. */
type Also = { half?: 'upright' | 'italic'; earlier?: Earlier }
type OfPlace<N> = N extends PlaceNote ? { code: N['code']; data: N['data'] & Also } : never
/**
 * What is wrong with the feature code of a typeface, as the compiler tells it. `line`: of that code, from 1. `glyphs`: those it names and the font does not have.
 * `inside`: the compiler reads the code and then breaks, and `detail` is of its own insides. `over`: it takes more memory than it may.
 */
export type Broken = { detail: string; line?: number; glyphs?: string[]; inside?: true; over?: true }
/**
 * What stops a release before it begins, as the answer says it: `{ error, code, data }`, with 409. `data` is all that the sentence is made from.
 * `letters`: characters. `glyphs`: names of glyphs. All of them, however many the sentence names.
 * A place that is not known goes with the code and the data of the engine: they say the same wherever a place is refused.
 */
export type Block =
  | { code: 'letters-missing'; data: Also & { letters: string[] } }
  | { code: 'drawings-empty'; data: Also & { glyphs: string[] } }
  | { code: 'canvas-empty'; data: Also }
  | { code: 'italic-upright' | 'upright-slanted'; data: Pick<Also, 'earlier'> }
  | { code: 'features-broken'; data: Also & Broken }
  | OfPlace<PlaceNote>

export const intact = (earlier?: Earlier) => (earlier ? ` El release anterior (rev ${earlier.rev}) sigue intacto.` : '')
/** A sentence, ended when it was not, and that one after it. */
export const withEarlier = (said: string, earlier?: Earlier) => (earlier ? said.replace(/[^.!?]$/, '$&.') + intact(earlier) : said)

const NAMED = 30, named = (all: string[]) => all.slice(0, NAMED).join(' ')
const reason = (block: Block, place: (note: PlaceNote) => string): string => {
  switch (block.code) {
    case 'letters-missing': return `faltan ${block.data.letters.length} letras por dibujar (${named(block.data.letters)}${block.data.letters.length > NAMED ? '…' : ''})`
    case 'drawings-empty': return `${block.data.glyphs.length === 1 ? 'esta letra tiene' : 'estas letras tienen'} el dibujo vacío: ${named(block.data.glyphs)}. Dibújalas o quita su dibujo.`
    case 'canvas-empty': return 'el lienzo está vacío. Dibuja al menos una letra.'
    case 'italic-upright': return 'la cursiva tiene algún master sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus masters.'
    case 'upright-slanted': return 'la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos.'
    case 'features-broken': return sayFeatures(block.data)
    default: return place(block)
  }
}
/** What is wrong with the code, to go after a colon; one that is `over` follows the name of the features. */
export const sayBroken = ({ detail, line, glyphs, inside, over }: Broken) =>
  over ? 'necesitan demasiada memoria para compilar. Suele deberse a sustituciones con clases muy grandes.'
  : inside ? 'el compilador entiende su código, pero no puede hacer la tipografía con él. Suele ser un número demasiado grande o algo que una fuente variable no admite.'
  : `${line ? `en la línea ${line} de su código, ` : ''}${glyphs ? `nombran glifos que la tipografía no tiene: ${named(glyphs)}${glyphs.length > NAMED ? '…' : ''}` : `el compilador dice «${detail}»`}.`
/** Of a typeface that is so already. */
export const sayFeatures = (broken: Broken) => broken.over ? `las funciones OpenType ${sayBroken(broken)} Corrige su código.` : `las funciones OpenType no compilan: ${sayBroken(broken)} Corrige su código.`
/** Why it is stopped, in Spanish. `place` words a place that is not known for whoever reads it. */
export const sayBlock = (block: Block, place: (note: PlaceNote) => string): string => {
  const { half, earlier }: Also = block.data
  return withEarlier(`${half ? `Release bloqueado por la ${half === 'italic' ? 'cursiva' : 'redonda'}:` : 'Release bloqueado:'} ${reason(block, place)}`, earlier)
}
