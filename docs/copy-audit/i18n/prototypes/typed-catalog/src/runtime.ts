import type { Locale } from '../../shared/locale'
import { formatter } from './format'
import type { messages as source } from './locales/locale-en'
import type { Message, Vars } from './types'

export type Catalog = typeof source
export type Key = keyof Catalog
export type Args<K extends Key> = keyof Vars<Catalog[K]> extends never ? [] : [vars: Vars<Catalog[K]>]
export type T = <K extends Key>(key: K, ...args: Args<K>) => string

const load: Record<Locale, () => Promise<{ messages: Readonly<Record<string, Message>> }>> = {
  en: () => import('./locales/locale-en'),
  es: () => import('./locales/locale-es'),
}
let current: T
export const t: T = (key, ...args) => current(key, ...args)
export const start = async (locale: Locale) => void (current = formatter(locale, (await load[locale]()).messages) as T)
