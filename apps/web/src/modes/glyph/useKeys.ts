import { useEffect, useRef } from 'react'
import { closeGesture, useStore } from '../../lib/store'
import { inField } from '../../lib/nav'
import { TOOLS, copyPaths, current, dropNode, endDraft, erase, moveBone, nudge, pastePaths, select, selectAll, setTool, step, useDraw } from '../../lib/drawing'
import { everyNode } from '../../lib/draw'
import { addSketch, pictureIn } from '../../lib/sketch'
import type { Viewport } from './useViewport'

type Opts = { vp: Viewport; editable: boolean; setSpace: (on: boolean) => void; onGesture: (on: boolean) => void; metrics: { asc: number; desc: number }; centre: number }

/** The canvas' keys. It listens first (capture): while the pen is down, ⌘Z and ⌫ take back its last point, not the last edit. */
export const useKeys = (opts: Opts) => {
  const live = useRef(opts)
  live.current = opts
  useEffect(() => {
    const { vp, setSpace } = live.current
    let going: { x: number; y: number } | null = null
    const busy = () => inField(document.activeElement) || useStore.getState().paletteOpen || !!document.querySelector('dialog[open]')
    const take = (e: Event) => (e.preventDefault(), e.stopPropagation())
    const settle = () => { if (going) closeGesture() }
    const stop = useStore.subscribe((s, was) => { if (going && was.gestureStart && !s.gestureStart) going = null, live.current.onGesture(false) })
    const down = (e: KeyboardEvent) => {
      if (busy()) return
      const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), { draft, sel, bone, tool } = useDraw.getState(), focused = vp.box.current === document.activeElement
      if (mod && (k === '=' || k === '+')) return take(e), vp.zoom(1.25)
      if (mod && k === '-') return take(e), vp.zoom(0.8)
      if (mod && k === '0') return take(e), vp.fit()
      if (e.code === 'Space' && !mod && !(document.activeElement instanceof HTMLButtonElement)) return take(e), void (!e.repeat && setSpace(true))
      if (!live.current.editable) return
      if (draft) {
        if ((mod && k === 'z' && !e.shiftKey) || k === 'backspace' || k === 'delete') return take(e), dropNode()
        if (k === 'escape' || k === 'enter') return take(e), endDraft()
      }
      if (mod && k === 'z') return settle()
      if (mod && k === 'a') return take(e), selectAll()
      if (mod || e.altKey) return
      if (e.key.startsWith('Arrow') && (sel.size || bone)) {
        take(e)
        const by = e.shiftKey ? 10 : 1
        if (!going) live.current.onGesture(true)
        going = { x: (going?.x ?? 0) + (k === 'arrowleft' ? -by : k === 'arrowright' ? by : 0), y: (going?.y ?? 0) + (k === 'arrowup' ? by : k === 'arrowdown' ? -by : 0) }
        return bone ? moveBone(bone, going, true) : nudge(going, true)
      }
      if ((k === 'backspace' || k === 'delete') && sel.size) return take(e), erase()
      if (k === 'escape' && (sel.size || bone || tool !== 'mover')) return take(e), sel.size || bone ? select([]) : setTool('mover')
      if (k === 'tab' && focused && sel.size) return take(e), step(e.shiftKey ? -1 : 1)
      if (k === 'enter' && focused && !sel.size) return take(e), select(everyNode(current()).slice(0, 1))
      const t = !e.shiftKey && TOOLS.find((x) => x.key.toLowerCase() === k)
      if (t) take(e), setTool(t.id)
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpace(false)
      if (e.key.startsWith('Arrow')) settle()
    }
    const blur = () => (setSpace(false), settle())
    const copy = (e: ClipboardEvent) => {
      if (busy() || !live.current.editable || !e.clipboardData || document.getSelection()?.toString()) return
      if (!copyPaths(e.clipboardData)) return
      e.preventDefault()
      if (e.type === 'cut' && useDraw.getState().sel.size) erase()
    }
    const paste = (e: ClipboardEvent) => {
      if (busy() || !live.current.editable || !e.clipboardData) return
      const picture = pictureIn(e.clipboardData)
      if (picture) return e.preventDefault(), void addSketch(picture, live.current.metrics, live.current.centre).then(() => setTool('boceto'))
      if (pastePaths(e.clipboardData)) e.preventDefault(), setTool('mover')
    }
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('copy', copy)
    document.addEventListener('cut', copy)
    document.addEventListener('paste', paste)
    return () => {
      settle()
      stop()
      window.removeEventListener('keydown', down, true)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('copy', copy)
      document.removeEventListener('cut', copy)
      document.removeEventListener('paste', paste)
    }
  }, [])
}
