/** The one hole of messages as functions: a translation may ignore a variable and still compile. bun check-variables.ts */
import { messages as en } from './src/locales/locale-en'
import { messages as es } from './src/locales/locale-es'
/** Every text the message can give is asked for, and what it reads is written down. */
const reads = (m: unknown) => {
  const seen = new Set<string>()
  if (typeof m !== 'function') return ''
  for (const count of [1, 2]) for (const kind of ['font', 'piece', 'project']) m(new Proxy({}, { get: (_, k) => (seen.add(String(k)), k === 'count' ? count : k === 'kind' ? kind : `<${String(k)}>`) }))
  return [...seen].sort().join(' ')
}
const bad = Object.keys(en).filter((k) => reads(en[k as keyof typeof en]) !== reads(es[k as keyof typeof es]))
console.log(bad.length ? `Variables differ: ${bad.join(', ')}` : 'Same variables in both languages')
process.exit(bad.length ? 1 : 0)
