import { messages } from '../plugin'
import { messages as en } from '../src/locales/locale-en'
import { messages as es } from '../src/locales/locale-es'
process.env.RUNTIME = import.meta.dirname + '/../src/runtime.ts'
const p = () => messages({ mode: JSON.parse(process.env.MODE!), en, all: { en, es } })
export default { root: import.meta.dirname, plugins: [p()], worker: { format: 'es', plugins: () => (process.env.WORKER_PLUGIN === '0' ? [] : [p()]) }, build: { outDir: process.env.OUT, emptyOutDir: true } }
