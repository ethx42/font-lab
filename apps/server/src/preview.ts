import { defaultMaster, paramsAt, type Project } from '@lab/engine'
import { drawIR } from './ir'
import { badRequest } from './errors'
import type { Worker } from './worker'

export type Location = Record<string, number>

/** Accepts `{wght: 550}`, `550` (first axis), `"wght:550,wdth:100"` or a JSON string. */
export const parseLocation = (p: Project, raw: unknown): Location => {
  const base = { ...defaultMaster(p).location }
  if (raw === undefined || raw === null || raw === '') return base
  if (typeof raw === 'number') return { ...base, [p.axes[0]?.tag ?? 'wght']: raw }
  if (typeof raw === 'string') {
    const s = raw.trim()
    if (s.startsWith('{')) return parseLocation(p, JSON.parse(s))
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseLocation(p, Number(s))
    const pairs = s.split(',').map((kv) => kv.split(/[:=]/).map((x) => x.trim()))
    return { ...base, ...Object.fromEntries(pairs.map(([k, v]) => [k, Number(v)])) }
  }
  if (typeof raw === 'object') {
    const loc = Object.fromEntries(Object.entries(raw as Record<string, unknown>).map(([k, v]) => [k, Number(v)]))
    if (Object.values(loc).some((v) => !Number.isFinite(v))) throw badRequest(`invalid location ${JSON.stringify(raw)}`)
    return { ...base, ...loc }
  }
  throw badRequest(`invalid location ${JSON.stringify(raw)}`)
}

const LRU_SIZE = 64

/** Real-font previews (TTF) of any design location, cached by a hash of everything that shapes the outlines. */
export const createPreview = (worker: Worker) => {
  const cache = new Map<string, Uint8Array<ArrayBuffer>>()
  const inflight = new Map<string, Promise<Uint8Array<ArrayBuffer>>>()

  const keyOf = (p: Project, location: Location) =>
    Bun.hash(JSON.stringify([paramsAt(p, location), location, p.glyphEdits, p.kerning, p.features, p.charset, p.library, p.meta])).toString(36)

  const remember = (key: string, ttf: Uint8Array<ArrayBuffer>) => {
    cache.delete(key)
    cache.set(key, ttf)
    if (cache.size > LRU_SIZE) cache.delete(cache.keys().next().value!)
  }

  const compile = async (p: Project, location: Location, key: string) => {
    const { ttf: b64 } = await worker.request<{ ttf: string }>('compile_preview', { ir: await drawIR(p, location) })
    const ttf = Buffer.from(b64, 'base64')
    remember(key, ttf)
    return ttf
  }

  const get = async (p: Project, location: Location) => {
    const key = keyOf(p, location)
    const hit = cache.get(key)
    if (hit) {
      remember(key, hit)
      return { ttf: hit, key, cached: true }
    }
    let job = inflight.get(key)
    if (!job) {
      job = compile(p, location, key).finally(() => inflight.delete(key))
      inflight.set(key, job)
    }
    return { ttf: await job, key, cached: false }
  }

  return { get, keyOf }
}

export type Preview = ReturnType<typeof createPreview>
