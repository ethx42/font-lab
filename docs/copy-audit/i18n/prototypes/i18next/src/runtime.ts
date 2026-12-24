import i18next, { type TFunction } from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { Locale } from '../../shared/locale'

// what the documentation offers for bundlers is a backend around import(); one call less does the same
const load = { en: () => import('./locales/locale-en'), es: () => import('./locales/locale-es') }
export const start = async (locale: Locale) => {
  const { messages } = await load[locale]()
  if (!i18next.isInitialized)
    await i18next.use(initReactI18next).init({ lng: locale, fallbackLng: false, resources: { [locale]: { translation: messages } }, interpolation: { escapeValue: false } })
  else {
    i18next.addResourceBundle(locale, 'translation', messages)
    await i18next.changeLanguage(locale)
  }
}
export const now = (): TFunction => i18next.t
