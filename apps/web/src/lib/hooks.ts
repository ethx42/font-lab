import { useMemo } from 'react'
import type { Project } from '@lab/engine'
import { useStore } from './store'
import { fontAt } from './engine'
import { proposedProject } from './proposals'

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
  return useMemo(() => fontAt(id, p, loc), [p, loc, id])
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? '⌘' : 'Ctrl'
