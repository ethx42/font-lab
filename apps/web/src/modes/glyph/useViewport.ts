import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Pt } from '@lab/engine'

export type View = { s: number; tx: number; ty: number }
const MAX = 12, MIN = 0.02

/** Where the letter lies on screen. No view of its own = fitted to the canvas; it refits with the glyph and the size, never while editing. */
export const useViewport = (name: string, adv: number, asc: number, desc: number) => {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [own, setOwn] = useState<{ for: string; v: View } | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const id = `${name}|${size.w}|${size.h}`
  const s = Math.max(MIN, Math.min(size.w / (Math.max(adv, 400) + 260), (size.h - 60) / (asc - desc + 120)))
  const view = own?.for === id ? own.v : { s, tx: size.w / 2 - (adv / 2) * s, ty: size.h / 2 + ((asc + desc) / 2) * s }
  const now = useRef({ view, id, size })
  now.current = { view, id, size }
  const setView = useCallback((f: (v: View) => View) => {
    const n = now.current, v = f(n.view)
    now.current = { ...n, view: v }
    setOwn({ for: n.id, v })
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
