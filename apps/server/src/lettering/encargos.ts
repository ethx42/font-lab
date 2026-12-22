import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { SourceSchema, newComposition, speciesOf, undrawn, type Composition, type Source } from '@lab/lettering'
import { badRequest } from '../errors'
import type { Store } from '../store'

/** A character some piece asked for and its letters do not draw. `dibujado` is never stored: it is what the species says now. */
export type Encargo = { char: string; pieces: string[]; at: string; status: 'pedido' | 'dibujado' | 'descartado' }
type Stored = Record<string, { pieces: string[]; at: string; status: 'pedido' | 'descartado' }>

/** File and URL name of a source of letters; `font-` keeps a project called «liquid» apart from the species. */
export const encargoId = (s: Source) => (s.kind === 'font' ? `font-${s.project}` : s.kind)
const sourceOf = (id: string): Source => {
  const r = SourceSchema.safeParse(id.startsWith('font-') ? { kind: 'font', project: id.slice(5) } : { kind: id })
  if (!r.success || (r.data.kind === 'font' && !id.startsWith('font-'))) throw badRequest(`unknown letters "${id}"`)
  return r.data
}

const locks = new Map<string, Promise<unknown>>()
const withLock = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
  const run = (locks.get(key) ?? Promise.resolve()).then(fn)
  locks.set(key, run.catch(() => {}))
  return run
}

/** Characters to draw, per species: projects/_encargos/<species>.json (no project id starts with an underscore). */
export const encargosOf = (store: Store) => {
  const dir = store.dir('_encargos'), file = (id: string) => join(dir, `${id}.json`)
  const read = async (id: string): Promise<Stored> => ((f) => f.exists().then((ok) => (ok ? f.json() : {})))(Bun.file(file(id)))
  const change = (id: string, fn: (all: Stored) => boolean) =>
    withLock(file(id), async () => {
      const all = await read(id)
      if (!fn(all)) return
      await mkdir(dir, { recursive: true })
      await Bun.write(file(id), JSON.stringify(all, null, 2))
    })
  const missing = async (c: Composition) => undrawn(c, await Promise.all(speciesOf(c).needs(c).map((f) => store.get(f.project))))

  /** Note what a saved piece asks for and does not get. Asking again changes nothing, nor revives a discarded one. */
  const note = async (project: string, c: Composition) => {
    const chars = await missing(c), piece = `${project}/${c.name}`
    if (!chars.length) return
    await change(encargoId(c.source), (all) => {
      const fresh = chars.filter((ch) => !all[ch]?.pieces.includes(piece))
      for (const ch of fresh) all[ch] = all[ch] ? { ...all[ch], pieces: [...all[ch].pieces, piece] } : { pieces: [piece], at: new Date().toISOString(), status: 'pedido' }
      return fresh.length > 0
    })
  }

  const list = async (id: string): Promise<Encargo[]> => {
    const source = sourceOf(id), all = await read(id), chars = Object.keys(all)
    if (!chars.length) return []
    // against the current edition; a text holds 40 characters
    const left = new Set((await Promise.all(Array.from({ length: Math.ceil(chars.length / 40) }, (_, i) => missing(newComposition('x', chars.slice(i * 40, i * 40 + 40).join(''), { source }))))).flat())
    return chars.sort().map((char) => ({ char, ...all[char], status: left.has(char) ? all[char].status : 'dibujado' }))
  }

  const mark = async (id: string, char: string, status: 'pedido' | 'descartado') => {
    sourceOf(id)
    await change(id, (all) => (all[char] ? ((all[char].status = status), true) : false))
    return list(id)
  }
  return { note, list, mark }
}
