import { join } from 'node:path'
import { HttpError } from '../errors'

const CLI = join(import.meta.dir, 'raster-cli.ts')
/** One render may allocate at most 4000 × 4000 px and run 25 s; two run at once, eight may wait. */
export const RASTER = { maxSide: 4000, maxPixels: 4000 * 4000, timeoutMs: 25_000, concurrency: 2, queue: 8 } as const

let running = 0
const waiting: (() => void)[] = []
/** Nobody waits for this render any more (the tab moved on or closed). */
export const abandoned = () => new HttpError(503, 'Render abandoned', null)

const slot = async (signal?: AbortSignal) => {
  if (signal?.aborted) throw abandoned()
  if (running < RASTER.concurrency) return void running++
  if (waiting.length >= RASTER.queue) throw new HttpError(503, 'Renderer busy, retry shortly', 'busy')
  await new Promise<void>((resolve, reject) => {
    const leave = () => {
      const i = waiting.indexOf(enter)
      if (i >= 0) waiting.splice(i, 1), reject(abandoned())
    }
    const enter = () => (signal?.removeEventListener('abort', leave), resolve())
    signal?.addEventListener('abort', leave, { once: true })
    waiting.push(enter)
  })
}
const release = () => {
  const next = waiting.shift()
  next ? next() : running--
}

/** Width the canvas is rasterized at: requested (default the canvas width) and capped by side and pixel budget. */
export const rasterWidth = (canvas: { width: number; height: number }, requested?: number) => {
  const w = Math.round(requested ?? canvas.width)
  const byPixels = Math.floor(Math.sqrt((RASTER.maxPixels * canvas.width) / canvas.height))
  const byHeight = Math.floor((RASTER.maxSide * canvas.width) / canvas.height)
  return Math.max(16, Math.min(w, RASTER.maxSide, byPixels, byHeight))
}

/** Rasterize a sanitized lettering SVG (or a scene to shade, as JSON) in a subprocess (no event-loop blocking, killable, crash-isolated). */
export const rasterize = async (input: string, width: number, signal?: AbortSignal): Promise<Uint8Array<ArrayBuffer>> => {
  await slot(signal)
  try {
    const proc = Bun.spawn([process.execPath, CLI, String(width)], { stdin: new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe', timeout: RASTER.timeoutMs, signal })
    const [buf, err, code] = await Promise.all([new Response(proc.stdout).arrayBuffer(), new Response(proc.stderr).text(), proc.exited])
    const out = new Uint8Array(buf)
    if (signal?.aborted) throw abandoned()
    if (proc.signalCode) throw new HttpError(422, `Render exceeded the ${RASTER.timeoutMs / 1000} s budget: lower the canvas, width or growth`)
    if (code !== 0 || !out.length) {
      console.error(`[lettering] rasterizer exited ${code}: ${err.slice(0, 500)}`)
      throw new HttpError(500, 'Rasterizer failed (see the server log)', null)
    }
    return out
  } finally {
    release()
  }
}
