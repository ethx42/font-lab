import { say } from '../src/say'
import { start, t } from '../src/runtime'
const w = new Worker(new URL('./w.ts', import.meta.url), { type: 'module' })
w.onmessage = async (e) => { await start(document.documentElement.lang as 'es'); (window as any).__notes = e.data.notes.map((n: any) => say(t, n)); (window as any).__worker = e.data.own }
w.postMessage(document.documentElement.lang)
