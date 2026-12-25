/** English for agents. Needs `paraglide-js compile` to have run. bun server.ts */
import { check, FONT } from '../shared/engine'
import { say } from './src/say'
for (const note of check(FONT)) console.log(say(note, { locale: 'en' }))
