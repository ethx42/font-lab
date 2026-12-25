import 'i18next'
import type { messages } from './locales/locale-en'
declare module 'i18next' {
  interface CustomTypeOptions { resources: { translation: typeof messages } }
}
