/** What the server and the MCP server would do: English from the same catalog, no build step. bun server.ts */
import { check, FONT } from '../shared/engine'
import { messages } from './src/locales/locale-en'
import { from } from './src/runtime'
import { say } from './src/say'
const english = from(messages)
for (const note of check(FONT)) console.log(say(english, note))
