import type { Locale } from '../../shared/locale'
import { S } from '../../shared/values'
import { m } from './paraglide/messages.js'
import { getLocale, overwriteGetLocale } from './paraglide/runtime.js'
import { calls as all } from './calls'
export const calls = all
export const start = async (locale: Locale) => {
  if (getLocale() !== locale) overwriteGetLocale(() => locale)
}
type T = undefined
export const useT = (): T => undefined
export const now = useT
export const benches: Record<string, (t: T, i: number) => string> = {
  title: () => m.common_chosen({ name: S('name') }),
  plain: () => m.common_close(),
  twoVars: (_, i) => m.trash_restoreFailed({ family: `${i}`, why: S('why') }),
  plural: (_, i) => m.trash_usesLetters({ count: i % 5 }),
  numbers: (_, i) => m.engine_coverageTarget({ charset: 'latin-core', have: i, want: 1404 }),
  select: () => m.trash_erased({ kind: 'piece' }),
}
