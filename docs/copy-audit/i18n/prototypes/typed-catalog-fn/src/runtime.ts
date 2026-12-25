import type { Locale } from '../../shared/locale'
import type { messages as source } from './locales/locale-en'

export type Catalog = typeof source
export type Key = keyof Catalog
export type Args<K extends Key> = Catalog[K] extends (v: infer V) => string ? [vars: V] : []
export type T = <K extends Key>(key: K, ...args: Args<K>) => string

const load = { en: () => import('./locales/locale-en'), es: () => import('./locales/locale-es') } as Record<Locale, () => Promise<{ messages: Record<string, unknown> }>>
let messages: Record<string, unknown>
export const from = (all: Record<string, unknown>) => ((key: string, vars?: unknown) => {
  const m = all[key]
  return typeof m === 'function' ? m(vars) : m
}) as T
export const t = ((key: string, vars?: unknown) => {
  const m = messages[key]
  return typeof m === 'function' ? m(vars) : m
}) as T
export const start = async (locale: Locale) => void (messages = (await load[locale]()).messages)
