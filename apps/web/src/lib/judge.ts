import { useEffect, useMemo, useReducer } from 'react'
import { create } from 'zustand'
import { accept, isAccepted, unaccept, type Check, type Finding, type Project } from '@lab/engine'
import { disk } from './copies'
import { lettersKey, shapeKey } from './engine'
import type { JudgeJob, JudgeReply } from './judge.worker'
import { proposedProject } from './proposals'
import { useStore } from './store'

// ---------- the worker's desk ----------

export type Answer<T> = { status: 'busy' } | { status: 'ready'; value: T } | { status: 'error' }
type Task = { key: string; job: JudgeJob; subs: Set<() => void>; started: boolean }

const answers = new Map<string, Answer<never>>()
const BUSY = { status: 'busy' } as const

/** One worker and its queue. A question nobody waits for any more is dropped before it starts. */
const desk = () => {
  const tasks: Task[] = []
  let worker: Worker | null = null
  const finish = (task: Task, answer: Answer<unknown>) => {
    tasks.splice(tasks.indexOf(task), 1)
    if (answers.size > 60) answers.delete(answers.keys().next().value!)
    answers.set(task.key, answer as Answer<never>)
    task.subs.forEach((f) => f())
    pump()
  }
  const pump = () => {
    const task = tasks[0]
    if (!task || task.started) return
    task.started = true
    const failed = (why: unknown) => (console.warn('[font-lab] judge:', why), finish(task, { status: 'error' }))
    try {
      worker ??= new Worker(new URL('./judge.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<JudgeReply>) => ('error' in data ? failed(data.error) : finish(task, { status: 'ready', value: 'findings' in data ? data.findings : data.checks }))
      worker.onerror = (e) => (e.preventDefault(), worker?.terminate(), (worker = null), failed(e.message ?? 'the worker did not start'))
      worker.postMessage(task.job)
    } catch (e) {
      failed(e)
    }
  }
  return (key: string, job: JudgeJob, done: () => void) => {
    let task = tasks.find((t) => t.key === key)
    if (!task) tasks.push((task = { key, job, subs: new Set(), started: false }))
    const t = task
    t.subs.add(done)
    pump()
    return () => {
      t.subs.delete(done)
      if (!t.started && !t.subs.size && tasks.includes(t)) tasks.splice(tasks.indexOf(t), 1)
    }
  }
}
/** What is in hand does not wait behind a panel of proposals. */
const inHand = desk(), rest = desk()

/** Everything the judge looks at, and nothing else: a new name or note asks nothing again. */
const stateOf = (project: Project) => ({ key: `${project.id}|${lettersKey(project)}|${project.brief.intent === 'experimental'}`, project })

const useAnswer = <T,>(ask: typeof rest, key: string | null, job: () => JudgeJob): Answer<T> | null => {
  const [, bump] = useReducer((x: number) => x + 1, 0)
  useJudge((s) => s.tries)
  const got = key === null ? null : (answers.get(key) as Answer<T> | undefined)
  useEffect(() => (key === null || got ? undefined : ask(key, job(), bump)), [key, got]) // eslint-disable-line react-hooks/exhaustive-deps
  return key === null ? null : got ?? BUSY
}
/** What going from one state to the other does; null when both draw the same letters. */
export const useComparison = (before: Project | null, after: Project | null) => {
  const [a, b] = useMemo(() => [before && stateOf(before), after && stateOf(after)], [before, after])
  return useAnswer<Finding[]>(rest, a && b && a.key !== b.key ? `${a.key}>${b.key}` : null, () => ({ job: 'compare', before: a!, after: b! }))
}
export const useChecks = (project: Project) => {
  const key = useMemo(() => `checks|${project.id}|${shapeKey(project)}|${JSON.stringify(project.brief)}`, [project])
  return useAnswer<Check[]>(rest, key, () => ({ job: 'checks', project }))
}

// ---------- the open project against the state it is compared with ----------

export type Reference = { project: Project; at: number; pinned: boolean }
type Judge = {
  reference: Reference | null
  findings: Finding[]
  /** `busy`: what is shown belongs to the state before the last change */
  status: 'idle' | 'busy' | 'error'
  /** what the findings are about: the work since the reference, or a proposal seen on the canvas */
  about: 'work' | 'proposal'
  /** how many times a failed question was asked again */
  tries: number
}
export const useJudge = create<Judge>()(() => ({ reference: null, findings: [], status: 'idle', about: 'work', tries: 0 }))
const J = useJudge

let drop: (() => void) | undefined
/** Compares again. Never during a drag: the question is asked when the hand lets go. */
const compare = () => {
  const s = useStore.getState(), { reference } = J.getState()
  if (s.gestureStart || !s.booted || !reference) return
  const pr = s.previewProposal ? s.proposals.find((p) => p.id === s.previewProposal) : undefined, next = pr && proposedProject(s.project, pr)
  const [a, b] = (next ? [s.project, next] : [reference.project, s.project]).map(stateOf), about = next ? 'proposal' : 'work', key = `${a.key}>${b.key}`
  const show = () => {
    const got = answers.get(key) as Answer<Finding[]> | undefined
    if (got?.status === 'ready') J.setState({ findings: got.value, status: 'idle', about })
    else if (got?.status === 'error') J.setState({ findings: [], status: 'error', about })
    return !!got
  }
  drop?.()
  drop = undefined
  if (a.key === b.key) return J.setState({ findings: [], status: 'idle', about })
  if (show()) return
  J.setState({ status: 'busy', ...(J.getState().about !== about && { findings: [], about }) })
  drop = inHand(key, { job: 'compare', before: a, after: b }, show)
}
/** After a failure: the same question again. */
export const retry = () => {
  for (const [k, a] of answers) if (a.status === 'error') answers.delete(k)
  J.setState((s) => ({ tries: s.tries + 1 }))
  compare()
}

const refer = (project: Project, pinned: boolean, at = Date.now()) => (J.setState({ reference: { project, pinned, at } }), compare())
const opened = new Map<string, Reference>()
/** Compare from here on with the font as it is now. It outlives the window. */
export const pinReference = async () => {
  const { project, toast } = useStore.getState(), at = Date.now()
  refer(project, true, at)
  await disk.put(`ref/${project.id}`, { project, at }).catch(() => toast({ text: 'Este navegador no pudo guardar el punto de comparación: dura lo que esta ventana.', tone: 'error' }))
}
/** Back to how the font was when it was opened. */
export const unpinReference = () => {
  const { id } = useStore.getState().project, was = opened.get(id)
  if (!was) return
  void disk.drop(`ref/${id}`).catch(() => {})
  J.setState({ reference: was })
  compare()
}

export const startJudge = () => {
  let id = ''
  const follow = () => {
    const s = useStore.getState()
    if (!s.booted) return
    if (s.project.id !== id) {
      id = s.project.id
      J.setState({ findings: [], status: 'idle', about: 'work' })
      opened.set(id, { project: s.project, at: Date.now(), pinned: false })
      J.setState({ reference: opened.get(id)! })
      const mine = id
      void disk.get(`ref/${id}`).then((r) => { const kept = r as { project: Project; at: number } | undefined; if (kept?.project && mine === id && !J.getState().reference?.pinned) refer(kept.project, true, kept.at) }, () => {})
    }
    compare()
  }
  follow()
  return useStore.subscribe((s, was) => {
    if (s.project !== was.project || s.gestureStart !== was.gestureStart || s.booted !== was.booted || s.previewProposal !== was.previewProposal) follow()
  })
}

// ---------- what each surface reads ----------

/** The notices still to be looked at, the ones the designer wants as they are, and what got better. */
export const sort = (findings: Finding[], project: Project) => {
  const worse = findings.filter((f) => f.change === 'worse')
  return { worse: worse.filter((f) => !isAccepted(project, f)), kept: worse.filter((f) => isAccepted(project, f)), better: findings.filter((f) => f.change === 'better') }
}
export const useFindings = () => {
  const findings = useJudge((s) => s.findings), accepted = useStore((s) => s.project.accepted)
  return useMemo(() => sort(findings, { accepted } as Project), [findings, accepted])
}
/** The font the findings are about, as it stood when the hand last let go: a drag redraws none of it. */
export const useJudged = () => {
  const rest = useStore((s) => s.gestureStart ?? s.project), pid = useStore((s) => s.previewProposal), proposals = useStore((s) => s.proposals)
  return useMemo(() => { const pr = pid ? proposals.find((p) => p.id === pid) : undefined; return (pr && proposedProject(rest, pr)) || rest }, [rest, pid, proposals])
}
/** Whether a finding speaks of this letter. The other one of a pair hears of it too. */
export const speaksOf = (f: Finding, name: string, ch: string | null) => f.glyphs.includes(name) || (!!ch && f.letters.some((t) => t === ch))
/** Glyph → its worst notice, for the letters the change drew again. */
export const useMarked = () => {
  const { worse } = useFindings()
  return useMemo(() => new Map([...worse].reverse().flatMap((f) => f.glyphs.map((g) => [g, f.text] as const))), [worse])
}

const short = (x: Finding | Check) => ('kind' in x ? x.letters.join('/') || 'la familia' : x.title)
export const wantIt = (x: Finding | Check) => void useStore.getState().edit(`Lo quiero así: ${short(x)}`, (p) => accept(p, x))
export const watchIt = (x: Finding | Check) => void useStore.getState().edit(`Volver a avisar: ${short(x)}`, (p) => unaccept(p, x))

const hour = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', ...(new Date(at).toDateString() !== new Date().toDateString() && { day: 'numeric', month: 'short' }) })
/** What the changes are compared with, in the designer's words. */
export const sayReference = (r: Reference) => (r.pinned ? `Desde lo fijado (${hour(r.at)})` : `Desde que la abriste (${hour(r.at)})`)
