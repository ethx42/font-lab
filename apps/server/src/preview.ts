import { defaultMaster, type Project } from '@lab/engine'
import { sayFeatures, type Broken } from '@lab/lettering'
import { drawIR } from './ir'
import { HttpError, badRequest } from './errors'
import { brokenBy, type Worker } from './worker'

export type Location = Record<string, number>

/** Accepts `{wght: 550}`, `550` (first axis), `"wght:550,wdth:100"` or a JSON string. */
export const parseLocation = (p: Project, raw: unknown): Location => {
  const base = { ...defaultMaster(p).location }
  const sound = (loc: Location) => {
    if (Object.values(loc).some((v) => !Number.isFinite(v))) throw badRequest(`invalid location ${JSON.stringify(raw)}`)
    return { ...base, ...loc }
  }
  if (raw === undefined || raw === null || raw === '') return base
  if (typeof raw === 'number') return sound({ [p.axes[0]?.tag ?? 'wght']: raw })
  if (typeof raw === 'string') {
    const s = raw.trim()
    if (s.startsWith('{')) return parseLocation(p, ((): unknown => { try { return JSON.parse(s) } catch { throw badRequest(`invalid location ${s.slice(0, 200)}`) } })())
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseLocation(p, Number(s))
    const pairs = s.split(',').map((kv) => kv.split(/[:=]/).map((x) => x.trim()))
    return sound(Object.fromEntries(pairs.map(([k, v]) => [k, Number(v)])))
  }
  if (typeof raw === 'object') return sound(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Number(v)])))
  throw badRequest(`invalid location ${JSON.stringify(raw)}`)
}

const LRU_SIZE = 64

/** The whole project but what never reaches a font: a field added tomorrow counts by default. The hash resists collisions because clients send drafts. */
export const previewKey = ({ rev: _rev, updatedAt: _at, brief: _brief, ...shape }: Project, location: Location) =>
  new Bun.CryptoHasher('sha256').update(JSON.stringify([location, shape])).digest('hex')

/** Real-font previews (TTF) of any design location, cached by content. `problemOf`: what is wrong with the features of a project. */
export const createPreview = (worker: Worker, problemOf?: (p: Project) => Promise<Broken | null>) => {
  const cache = new Map<string, Uint8Array<ArrayBuffer>>()
  /** `live`: how many requests still wait for it; at none, it leaves the queues. */
  const inflight = new Map<string, { job: Promise<Uint8Array<ArrayBuffer>>; live: number; quit: AbortController }>()

  const remember = (key: string, ttf: Uint8Array<ArrayBuffer>) => {
    cache.delete(key)
    cache.set(key, ttf)
    if (cache.size > LRU_SIZE) cache.delete(cache.keys().next().value!)
  }

  const compile = async (p: Project, location: Location, key: string, signal: AbortSignal) => {
    const { ttf: b64 } = await worker.request<{ ttf: string }>('compile_preview', { ir: await drawIR(p, location, undefined, signal) }, undefined, signal).catch(async (e) => {
      const data = await brokenBy(e, 'compile_preview', p, problemOf)
      if (!data) throw e
      throw new HttpError(400, `No hay vista previa: ${sayFeatures(data)}`, { code: 'features-broken', data })
    })
    const ttf = Buffer.from(b64, 'base64')
    remember(key, ttf)
    return ttf
  }

  const get = async (p: Project, location: Location, signal?: AbortSignal) => {
    const key = previewKey(p, location)
    const hit = cache.get(key)
    if (hit) {
      remember(key, hit)
      return { ttf: hit, key, cached: true }
    }
    let run = inflight.get(key)
    if (!run) {
      const quit = new AbortController(), fresh = { quit, live: 0, job: compile(p, location, key, quit.signal).finally(() => inflight.get(key) === fresh && inflight.delete(key)) }
      inflight.set(key, (run = fresh))
    }
    const { job, quit } = run, mine = run
    mine.live++
    signal?.addEventListener('abort', () => { if (!--mine.live) quit.abort(), inflight.get(key) === mine && inflight.delete(key) }, { once: true })
    return { ttf: await job, key, cached: false }
  }

  return { get }
}

export type Preview = ReturnType<typeof createPreview>
