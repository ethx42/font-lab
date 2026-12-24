import { useEffect, useReducer, useRef } from 'react'
import { adoptWarm, isWarm, warmKey, type FontView, type Warm } from './engine'
import type { WarmJob } from './font.worker'

type Job = WarmJob & { key: string; subs: Set<() => void>; started: boolean }

const MAX = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2))
const queue: Job[] = []
const jobs = new Map<string, Job>()
const idle: Worker[] = []
let spawned = 0
/** Jobs that finished: if their glyphs are gone again (evicted) or the worker failed, the view builds them itself. */
const settled = new Set<string>()

const finish = (w: Worker, job: Job) => {
  jobs.delete(job.key)
  settled.add(job.key)
  if (settled.size > 500) settled.delete(settled.values().next().value!)
  idle.push(w)
  job.subs.forEach((f) => f())
  pump()
}

const pump = () => {
  while (queue.length) {
    const w = idle.pop() ?? (spawned < MAX ? (spawned++, new Worker(new URL('./font.worker.ts', import.meta.url), { type: 'module' })) : null)
    if (!w) return
    const job = queue.shift()!
    job.started = true
    w.onmessage = ({ data }: MessageEvent<Warm | { error: string }>) => {
      if ('error' in data) console.warn('[font-lab] font worker:', data.error)
      else adoptWarm(job.project, job.params, data)
      finish(w, job)
    }
    w.onerror = (e) => (console.warn('[font-lab] font worker failed', e.message), e.preventDefault(), finish(w, job))
    w.postMessage({ project: job.project, params: job.params, text: job.text } satisfies WarmJob)
  }
}

/** Queues the build of `text` in `font`; the returned function drops the request (a job not yet started is discarded). `late`: one
 * already started still tells when it is done. */
export const request = (font: FontView, text: string, key: string, done: () => void, late = false) => {
  let job = jobs.get(key)
  if (!job) {
    job = { key, project: font.project, params: font.params, text, subs: new Set(), started: false }
    jobs.set(key, job)
    queue.push(job)
  }
  const j = job
  j.subs.add(done)
  pump()
  return () => {
    if (late && j.started) return
    j.subs.delete(done)
    if (j.started || j.subs.size) return
    jobs.delete(key)
    queue.splice(queue.indexOf(j), 1)
  }
}

/** True once `text` can be drawn with `font` from the caches alone; until then a worker builds it. Off (`on` false): always true. */
export const useWarm = (font: FontView, text: string, on: boolean) => {
  const [, bump] = useReducer((x: number) => x + 1, 0)
  const key = on ? warmKey(font, text) : ''
  const ready = !on || settled.has(key) || isWarm(font, text)
  useEffect(() => (ready ? undefined : request(font, text, key, bump)), [ready, font, text, key])
  return ready
}

/** For views that stay live while editing: only their first engine render waits for a worker (`on` false: no engine render now);
 * once they have drawn, later renders build in place as before. */
export const useWarmFirst = (font: FontView, text: string, on = true) => {
  const drawn = useRef(false)
  const ready = useWarm(font, text, on && !drawn.current)
  useEffect(() => {
    if (ready && on) drawn.current = true
  })
  return ready
}
