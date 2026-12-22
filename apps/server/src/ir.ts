import type { Completion, FontIR, Project } from '@lab/engine'
import type { IrJob } from './ir.worker'

type Reply = { id: number; result: unknown } | { id: number; error: string }
type Waiting = { resolve: (result: never) => void; reject: (e: Error) => void }
/** Bun's worker: it can stop keeping the process alive. */
type Thread = Worker & { ref: () => void; unref: () => void }

/** One worker, started by its first job; its jobs run in order. */
const thread = () => {
  const waiting = new Map<number, Waiting>()
  let worker: Thread | null = null, next = 0
  const start = () => {
    const w = new Worker(new URL('./ir.worker.ts', import.meta.url).href) as Thread
    w.onmessage = ({ data }: MessageEvent<Reply>) => {
      const job = waiting.get(data.id)
      waiting.delete(data.id)
      if ('result' in data) job?.resolve(data.result as never)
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
  return <T>(job: Omit<IrJob, 'id'>) =>
    new Promise<T>((resolve, reject) => {
      worker ??= start()
      worker.ref()
      const id = next++
      waiting.set(id, { resolve, reject })
      worker.postMessage({ id, ...job } satisfies IrJob)
    })
}

const drawing = thread(), completing = thread()

/** The IR of a project, or of one design location, drawn in a worker (it keeps drawn glyphs between jobs). */
export const drawIR = (project: Project, location?: Record<string, number>) => drawing<FontIR>({ project, location })
/** The letters nobody has drawn, in the hand of the ones there are; on its own worker, so previews do not wait for it. */
export const complete = (project: Project) => completing<Completion>({ project, complete: true })
