import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { defsOf, isSkin, paramsAt, type Params, type Project } from '@lab/engine'
import { type FontView, type RGlyph, dresser, keptGlyph, makeFont, only, shapeKey, warmKey } from './engine'
import { useStore } from './store'
import { request } from './warm'

// Letters are dressed by the font workers. A view asks for the ones it shows; each batch that lands redraws it.

/** Letters per job: small enough for a grid to fill in as it goes, and for a job nobody needs any more to be cheap. */
const BATCH = 16
type Look = { at: number; key: string; g: RGlyph }
type Round = { project: Project; pkey: string; params: Params; at: number; asked: Map<string, string>; todo: string[]; drops: (() => void)[] }
/** What each view is waiting for. Two states at a time: a deferred render still shows the one before. */
const rounds = new Map<string, Round[]>()
/** The last look of a letter in a view, under the same skin. */
const last = new Map<string, Look>()
/** Characters of path data `last` may hold: a family in bone takes 2.3 M. */
const KEEP = 8e6
let held = 0
/** Times a worker came back without a letter: after two it stays bare. */
const lost = new Map<string, number>()
let count = 0, due = false, told = false

const useCount = create<{ n: number }>()(() => ({ n: 0 }))
/** Changes when dressed letters arrive. A component that builds fonts itself needs it to be drawn again (see `useFontAt`). */
export const useDressed = () => useCount((s) => s.n)
const tell = () => {
  if (told) return
  told = true
  requestAnimationFrame(() => { told = false; useCount.setState((s) => ({ n: s.n + 1 })) })
}

const forget = (look: string) => { held -= last.get(look)?.g.d.length ?? 0; last.delete(look) }
const keep = (look: string, at: number, key: string, g: RGlyph) => {
  if ((last.get(look)?.at ?? 0) > at) return
  forget(look)
  last.set(look, { at, key, g })
  held += g.d.length
  for (const k of last.keys()) { if (held <= KEEP) break; forget(k) }
}
const lookKey = (id: string, p: Project, name: string) => `${p.id}/${id}/${p.skin!.id}/${name}`

/** Has a worker dress these letters; `done` gets each one that came. The returned function drops the job if it has not started. */
const dress = (project: Project, params: Params, names: string[], done: () => void) => {
  const font = makeFont('vestir', only(project, names), params), text = names.map((n) => `/${n} `).join('')
  return request(font, text, warmKey(font, text), done, true)
}
const batches = (names: string[]) => Array.from({ length: Math.ceil(names.length / BATCH) }, (_, i) => names.slice(i * BATCH, (i + 1) * BATCH))

const flush = () => {
  due = false
  for (const [id, list] of rounds) for (const r of list) for (const names of batches(r.todo.splice(0)))
    r.drops.push(dress(r.project, r.params, names, () => {
      for (const n of names) {
        const key = r.asked.get(n)!, g = keptGlyph(key)
        if (g) keep(lookKey(id, r.project, n), r.at, key, g)
        else lost.set(key, (lost.get(key) ?? 0) + 1)
        // asked again if the caches drop it later
        r.asked.delete(n)
      }
      tell()
    }))
}

/** Drawing in the glyph editor: the bare letter follows the hand, and the skin comes back when it rests. */
const drawing = () => { const { mode, gestureStart, project } = useStore.getState(); return mode === 'glyph' && !!gestureStart && gestureStart.glyphEdits !== project.glyphEdits }

dresser.ask = ({ id, project, params, pkey }: FontView, name, key) => {
  if ((lost.get(key) ?? 0) > 1) return { done: true }
  const was = last.get(lookKey(id, project, name))
  if (was?.key === key) return { done: true, g: was.g }
  if (!drawing()) {
    const list = rounds.get(id) ?? []
    let r = list.find((x) => x.project === project && x.pkey === pkey)
    if (!r) {
      r = { project, params, pkey, at: ++count, asked: new Map(), todo: [], drops: [] }
      list.push(r)
      if (list.length > 2) list.shift()!.drops.forEach((drop) => drop())
      rounds.set(id, list)
    }
    if (!r.asked.has(name)) {
      r.asked.set(name, key)
      r.todo.push(name)
      if (!due) due = true, queueMicrotask(flush)
    }
  }
  return { done: false, g: was?.g }
}

// a letter another view had dressed is this one's last look too
dresser.saw = ({ id, project }, name, g) => keep(lookKey(id, project, name), ++count, '', g)

export type Undressed = { name: string; why: string }[]
const NONE: Undressed = []
const reviews = new Map<string, Undressed>()
/** Letters the skin gives up on at some master, which come out as drawn. `null` while the workers go through the font; a reason when that cannot be told. */
export const useUndressed = (p: Project): Undressed | 'unknown skin' | 'not reviewed' | null => {
  const key = p.skin && isSkin(p.skin.id) ? shapeKey(p) : '', [, bump] = useState(0), [failed, fail] = useState('')
  useEffect(() => {
    if (!key || reviews.has(key)) return
    const settle = (list: Undressed) => { if (reviews.size > 8) reviews.clear(); reviews.set(key, list); bump((n) => n + 1) }
    const found = new Map<string, string>(), names = defsOf(p).filter((d) => d.category !== 'space' && d.name !== '.notdef').map((d) => d.name)
    const jobs = p.masters.flatMap((m) => batches(names).map((list) => ({ params: paramsAt(p, m.location), list })))
    let left = jobs.length, missing = false, over = false
    if (!left) return settle([])
    const drops = jobs.map(({ params, list }) => dress(p, params, list, () => {
      const f = makeFont('repaso', p, params)
      for (const n of list) { const g = f.dressed(n); if (!g) missing = true; else if (g.undressed) found.set(n, g.undressed) }
      if (--left) return
      // a job already started still answers after its review is gone: it says nothing about the current one
      if (missing) return over ? undefined : fail(key)
      settle(names.flatMap((name) => (found.has(name) ? [{ name, why: found.get(name)! }] : [])))
    }))
    return () => { over = true; drops.forEach((drop) => drop()) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!key) return p.skin ? 'unknown skin' : NONE
  return reviews.get(key) ?? (failed === key ? 'not reviewed' : null)
}
