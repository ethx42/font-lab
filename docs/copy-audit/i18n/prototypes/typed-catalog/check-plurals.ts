/** The forms each language must write are the ones the engine will ask for: bun check-plurals.ts */
import { FORMS } from './src/plurals-per-language'
const bad = Object.entries(FORMS).filter(([l, forms]) => [...forms].sort().join() !== [...new Intl.PluralRules(l).resolvedOptions().pluralCategories].sort().join())
console.log(bad.length ? `Forms differ from Intl: ${bad.map(([l]) => l).join(', ')}` : 'Same forms as Intl')
process.exit(bad.length ? 1 : 0)
