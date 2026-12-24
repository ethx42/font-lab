import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { S } from '../../shared/values'
export { calls } from './calls'
export { now, start } from './runtime'
export const useT = (): TFunction => useTranslation().t
export const benches: Record<string, (t: TFunction, i: number) => string> = {
  title: (t) => t('common.chosen', { name: S('name') }),
  plain: (t) => t('common.close'),
  twoVars: (t, i) => t('trash.restoreFailed', { family: `${i}`, why: S('why') }),
  plural: (t, i) => t('trash.usesLetters', { count: i % 5 }),
  numbers: (t, i) => t('engine.coverageTarget', { charset: 'latin-core', have: i, want: 1404 }),
  select: (t) => t('trash.erased', { context: 'piece' }),
}
