import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Pt } from '@lab/engine'
import { useDraw } from '../../lib/drawing'
import { watchPlace, type Place } from '../../lib/room'

export type View = { s: number; tx: number; ty: number }
const MAX = 12, MIN = 0.02
const START = { w: 800, h: 600, top: 0 }
/** With the zoom of the browser the sum of the rows is not exact. */
const alike = (a: Place['size'], b: Place['size']) => Math.abs(a.w - b.w) < 1 && Math.abs(a.h - b.h) < 1

/** Where the letter lies on screen. No view of its own = fitted to what the standing rows leave of the canvas; it refits with the glyph and that, never while editing. */
export const useViewport = (name: string, adv: number, asc: number, desc: number) => {
  const box = useRef<HTMLDivElement>(null)
  const [{ size, free, room }, setPlace] = useState<Place>({ size: START, free: START, room: START })
  // `v` is in the room, not in the canvas: it stays where it is on the screen when a row comes. `mine`: by zoom or pan, and not only held by a gesture
  const [own, setOwn] = useState<{ for: string; in: Place; v: View; mine: boolean } | null>(null)
  useLayoutEffect(() => (box.current ? watchPlace(box.current, setPlace) : undefined), [])
  // a standing row that comes or goes waits for the hand on the canvas, and for the outline half drawn
  const [held, hold] = useState(false), drafting = useDraw((s) => !!s.draft), last = useRef({ free, room }), [, again] = useState(0)
  if (!((held || drafting) && alike(last.current.room, room))) last.current = { free, room }
  const to = last.current.free, aside = room.top - size.top, down = to.top - size.top
  const kept = own?.for === name && alike(own.in.room, room) && (own.mine || alike(own.in.free, to))
  const s = Math.max(MIN, Math.min(to.w / (Math.max(adv, 400) + 260), (to.h - 60) / (asc - desc + 120)))
  const view = kept ? { ...own.v, ty: own.v.ty + aside } : { s, tx: to.w / 2 - (adv / 2) * s, ty: to.h / 2 + ((asc + desc) / 2) * s + down }
  const now = useRef({ view, name, at: { size, free: to, room }, live: { free, room }, aside, mine: false })
  now.current = { view, name, at: { size, free: to, room }, live: { free, room }, aside, mine: kept && own.mine }
  const setView = useCallback((f: (v: View) => View, mine = false) => {
    const n = now.current, v = f(n.view)
    now.current = { ...n, view: v, mine: mine || n.mine }
    setOwn({ for: n.name, in: n.at, v: { ...v, ty: v.ty - n.aside }, mine: mine || n.mine })
  }, [])
  // asked for, so it does not wait for the hand or the outline. With no view of one's own to forget, only `again` draws it
  const fit = useCallback(() => {
    last.current = now.current.live
    setOwn(null)
    again((n) => n + 1)
  }, [])
  const zoom = useCallback((factor: number, cx = now.current.at.size.w / 2, cy = now.current.at.size.h / 2) => setView((v) => {
    const z = Math.min(MAX, Math.max(MIN, v.s * factor)), k = z / v.s
    return { s: z, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }
  }, true), [setView])
  const local = useCallback((e: { clientX: number; clientY: number }): Pt => { const r = box.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }, [])
  const toFont = useCallback((e: { clientX: number; clientY: number }): Pt => { const q = local(e), { view: v } = now.current; return { x: (q.x - v.tx) / v.s, y: (v.ty - q.y) / v.s } }, [local])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest('.float')) return
      e.preventDefault()
      const q = local(e)
      if (e.ctrlKey || e.metaKey) return zoom(Math.exp(-e.deltaY * 0.01), q.x, q.y)
      setView((v) => ({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY }), true)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [local, zoom, setView])
  return { box, size, view, setView, hold, fit, zoom, local, toFont }
}
export type Viewport = ReturnType<typeof useViewport>
