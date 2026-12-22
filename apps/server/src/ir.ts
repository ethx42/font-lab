import type { FontIR, Project } from '@lab/engine'
import type { IrJob } from './ir.worker'

type Reply = { id: number; ir: FontIR } | { id: number; error: string }
type Waiting = { resolve: (ir: FontIR) => void; reject: (e: Error) => void }

const waiting = new Map<number, Waiting>()
/** Bun's worker: it can stop keeping the process alive. */
type Thread = Worker & { ref: () => void; unref: () => void }
let worker: Thread | null = null
let next = 0

const start = () => {
  const w = new Worker(new URL('./ir.worker.ts', import.meta.url).href) as Thread
  w.onmessage = ({ data }: MessageEvent<Reply>) => {
    const job = waiting.get(data.id)
    waiting.delete(data.id)
    if ('ir' in data) job?.resolve(data.ir)
    else job?.reject(new Error(data.error))
    if (!waiting.size) w.unref()
  }
  w.onerror = (e) => {
    worker = null
    for (const job of waiting.values()) job.reject(new Error(e.message || 'the glyph worker stopped'))
    waiting.clear()
    w.terminate()
  }
  return w
}

/** The IR of a project, or of one design location, drawn in a worker (it keeps drawn glyphs between jobs). */
export const drawIR = (project: Project, location?: Record<string, number>) =>
  new Promise<FontIR>((resolve, reject) => {
    worker ??= start()
    worker.ref()
    const id = next++
    waiting.set(id, { resolve, reject })
    worker.postMessage({ id, project, location } satisfies IrJob)
  })
