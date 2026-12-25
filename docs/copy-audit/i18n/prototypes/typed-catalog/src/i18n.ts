import { S } from '../../shared/values'
import { t, type T } from './runtime'
export { calls } from './calls'
export { start } from './runtime'
export const useT = (): T => t
export const now = useT
export const benches: Record<string, (t: T, i: number) => string> = {
  title: (t) => t('common.chosen', { name: S('name') }),
  plain: (t) => t('common.close'),
  twoVars: (t, i) => t('trash.restoreFailed', { family: `${i}`, why: S('why') }),
  plural: (t, i) => t('trash.usesLetters', { count: i % 5 }),
  numbers: (t, i) => t('engine.coverageTarget', { charset: 'latin-core', have: i, want: 1404 }),
  select: (t) => t('trash.erased', { kind: 'piece' }),
}
