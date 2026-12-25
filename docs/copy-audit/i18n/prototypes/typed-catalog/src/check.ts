/** Type tests: `tsc` names the messages whose variables differ between languages. */
import type { messages as en } from './locales/locale-en'
import type { messages as es } from './locales/locale-es'
import type { Mismatched } from './types'
export const spanish: [Mismatched<typeof en, typeof es>] extends [never] ? true : Mismatched<typeof en, typeof es> = true
