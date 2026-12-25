/** English for agents, from the same catalog, no build step. bun server.ts */
import { createInstance } from 'i18next'
import { check, FONT } from '../shared/engine'
import { messages } from './src/locales/locale-en'
import { say } from './src/say'
const english = createInstance()
await english.init({ lng: 'en', fallbackLng: false, resources: { en: { translation: messages } }, interpolation: { escapeValue: false } })
for (const note of check(FONT)) console.log(say(english.t, note))
