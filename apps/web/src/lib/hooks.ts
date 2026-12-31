import { useEffect, useMemo, useRef, useState } from 'react'
import type { Project } from '@lab/engine'
import { useStore } from './store'
import { useDressed } from './dress'
import { bareOf, fontAt } from './engine'
import { proposedProject } from './proposals'

/** Whether the component is still there, for an answer that comes later. */
export const useHere = () => {
  const here = useRef(true)
  useEffect(() => { here.current = true; return () => { here.current = false } }, [])
  return here
}

/** The gesture is over, whoever ended it (another letter, the window left behind): a hand still down must not go on from its old start. */
export const useGestureEnd = (drop: () => void) => {
  const live = useRef(drop)
  live.current = drop
  useEffect(() => useStore.subscribe((s, was) => { if (was.gestureStart && !s.gestureStart) live.current() }), [])
}

/** The project the canvas should show: the working copy, or a proposal being previewed. */
export const useViewProject = (): Project => {
  const project = useStore((s) => s.project)
  const pid = useStore((s) => s.previewProposal)
  const proposals = useStore((s) => s.proposals)
  return useMemo(() => {
    const pr = pid ? proposals.find((p) => p.id === pid) : null
    return (pr && proposedProject(project, pr)) || project
  }, [project, pid, proposals])
}

export const useFont = (id = 'cur') => {
  const p = useViewProject()
  const loc = useStore((s) => s.location)
  // a gesture draws with the last kerning table (see dragState): letting go asks for the real one
  const dragging = useStore((s) => !!s.gestureStart), dressed = useDressed()
  return useMemo(() => fontAt(id, p, loc), [p, loc, id, dragging, dressed])
}
/** A font of its own for a view: another project or weight than the one in hand. */
export const useFontAt = (id: string, p: Project, loc: Record<string, number>) => {
  const dressed = useDressed()
  return useMemo(() => fontAt(id, p, loc), [id, p, loc, dressed])
}
/** The font under the skin: the one the editor draws and measures. */
export const useBareFont = (id = 'cur') => {
  const p = bareOf(useViewProject()), loc = useStore((s) => s.location), dragging = useStore((s) => !!s.gestureStart)
  return useMemo(() => fontAt(id, p, loc), [p, loc, id, dragging])
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? '⌘' : 'Ctrl'

/** Object URL for an SVG string or a blob, revoked when it changes or unmounts. */
export const useBlobUrl = (data: string | Blob | null, type = 'image/svg+xml') => {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!data) return setUrl(null)
    const u = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [data, type])
  return url
}
