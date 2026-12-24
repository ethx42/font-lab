/** What the server and the MCP server would do: English from the same catalog, no build step. bun server.ts */
import { check, FONT } from '../shared/engine'
import { formatter } from './src/format'
import { messages } from './src/locales/locale-en'
import type { T } from './src/runtime'
import { say } from './src/say'
const english = formatter('en', messages) as T
for (const note of check(FONT)) console.log(say(english, note))
