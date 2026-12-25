import { S } from '../../shared/values'
export { calls } from './calls'
export const start = async (_: string) => {}
type T = undefined
export const useT = (): T => undefined
export const now = useT
let n = 0
export const benches: Record<string, (t: T, i: number) => string> = {
  title: () => `Chosen: ${S('name')}`,
  plain: () => 'Close',
  twoVars: (_, i) => `Could not restore “${i}”: ${S('why')}`,
  plural: (_, i) => ((n = i % 5) === 1 ? 'A piece in another project uses its letters and will lose them' : `${n} pieces in other projects use its letters and will lose them`),
  numbers: (_, i) => `latin-core coverage: ${i}/${1404}`,
  select: () => 'The piece has been erased',
}
