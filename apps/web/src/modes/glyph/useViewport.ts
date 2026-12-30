import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Pt } from '@lab/engine'
import { watchPlace, type Place } from '../../lib/room'

export type View = { s: number; tx: number; ty: number }
const MAX = 12, MIN = 0.02
const START = { w: 800, h: 600, top: 0 }

/** Where the letter lies on screen. No view of its own = fitted to the room of the canvas; it refits with the glyph and the room, never while editing. */
export const useViewport = (name: string, adv: number, asc: number, desc: number) => {
  const box = useRef<HTMLDivElement>(null)
  const [{ size, room }, setPlace] = useState<Place>({ size: START, room: START })
  // `v` is in the room, not in the canvas: it stays where it is on the screen when a row comes
  const [own, setOwn] = useState<{ for: string; w: number; h: number; v: View } | null>(null)
  useLayoutEffect(() => (box.current ? watchPlace(box.current, setPlace) : undefined), [])
  // with the zoom of the browser the sum of the rows is not exact
  const kept = own?.for === name && Math.abs(own.w - room.w) < 1 && Math.abs(own.h - room.h) < 1, aside = room.top - size.top
  const s = Math.max(MIN, Math.min(room.w / (Math.max(adv, 400) + 260), (room.h - 60) / (asc - desc + 120)))
  const view = kept ? { ...own.v, ty: own.v.ty + aside } : { s, tx: room.w / 2 - (adv / 2) * s, ty: room.h / 2 + ((asc + desc) / 2) * s + aside }
  const now = useRef({ view, name, size, room, aside })
  now.current = { view, name, size, room, aside }
  const setView = useCallback((f: (v: View) => View) => {
    const n = now.current, v = f(n.view)
    now.current = { ...n, view: v }
    setOwn({ for: n.name, w: n.room.w, h: n.room.h, v: { ...v, ty: v.ty - n.aside } })
  }, [])
  const fit = useCallback(() => setOwn(null), [])
  const zoom = useCallback((factor: number, cx = now.current.size.w / 2, cy = now.current.size.h / 2) => setView((v) => {
    const z = Math.min(MAX, Math.max(MIN, v.s * factor)), k = z / v.s
    return { s: z, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }
  }), [setView])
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
      setView((v) => ({ ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY }))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [local, zoom, setView])
  return { box, size, view, setView, fit, zoom, local, toFont }
}
export type Viewport = ReturnType<typeof useViewport>
