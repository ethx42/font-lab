/** The MCP server, with each request it makes to the lab written in the file `ASKED`: a line when it is sent and one when it is over. */
import { appendFileSync } from 'node:fs'

const real = globalThis.fetch, note = (line: string) => appendFileSync(process.env.ASKED!, `${line}\n`)
globalThis.fetch = Object.assign(async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const what = `${init?.method ?? 'GET'} ${new URL(String(url)).pathname}`, t = performance.now(), over = (how: unknown) => note(`over ${what}: ${how} after ${Math.round(performance.now() - t)} ms`)
  note(`sent ${what}`)
  try {
    const r = await real(url, init)
    over(r.status)
    return r
  } catch (e) {
    over((e as { code?: string }).code ?? (e as Error).name)
    throw e
  }
}, { preconnect: real.preconnect })
await import('./index')
