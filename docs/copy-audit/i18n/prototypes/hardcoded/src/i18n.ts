/** No translation layer: the name of the file is the one the shared page imports. Spanish is written where it is shown, as in the product today. */
import { S } from '../../shared/values'
export { calls } from './calls'
export const start = async (_: string) => {}
type T = undefined
export const useT = (): T => undefined
export const now = useT
let n = 0
export const benches: Record<string, (t: T, i: number) => string> = {
  title: () => `Elegida: ${S('name')}`,
  plain: () => 'Cerrar',
  twoVars: (_, i) => `No se pudo recuperar «${i}»: ${S('why')}`,
  plural: (_, i) => ((n = i % 5) === 1 ? 'Una pieza de otro proyecto usa sus letras y se quedará sin ellas' : `${n} piezas de otros proyectos usan sus letras y se quedarán sin ellas`),
  numbers: (_, i) => `Cobertura latin-core: ${i}/${1404}`,
  select: () => 'La pieza se ha borrado y no se puede recuperar',
}
