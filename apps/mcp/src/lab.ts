/**
 * The way to the lab, and what can be said of a call that did not come back. An agent does something different after each outcome:
 * the lab answered (well or with an error), it was not there and nothing was sent, or it was there and its answer was lost.
 */
export type Reply = { state: 'answered'; status: number; type: string; bytes: Uint8Array } | { state: 'offline' | 'lost' }
export type Waiting = { signal?: AbortSignal; onBeat?: () => void }

/**
 * Every `beat` while a request is at work, the lab is asked whether it is there; it is given up only after `silence` without a word from it.
 * One check at a time, and each has `check`: one that hangs is left, so that another can be made.
 */
export const createLabClient = (base: string, { beat = 5_000, silence = 180_000, check = 30_000 } = {}) => {
  // keepalive off: on a connection used before, Bun's fetch sends a request again by itself when the lab closes it, a POST too
  // timeout off: its own is 5 minutes of silence, and a release or its checks can take longer
  const plain = { keepalive: false, timeout: false } as const

  return async (path: string, init: RequestInit = {}, { signal, onBeat }: Waiting = {}): Promise<Reply> => {
    const silent = new AbortController(), until = AbortSignal.any([silent.signal, ...(signal ? [signal] : [])])
    // beats and not the clock: a computer that slept has not been waiting
    let unheard = 0, asking = false
    const timer = setInterval(() => {
      if (++unheard * beat > silence) return silent.abort()
      onBeat?.()
      if (asking) return
      asking = true
      // one that takes long is an answer too; the error page of something in between is not
      fetch(`${base}/api/health`, { ...plain, signal: AbortSignal.any([until, AbortSignal.timeout(Math.min(check, silence))]) })
        .then(async (r) => (await r.arrayBuffer(), r.status < 500 && (unheard = 0)), () => {})
        .finally(() => (asking = false))
    }, beat)
    try {
      const res = await fetch(`${base}${path}`, { ...init, ...plain, signal: until })
      const type = res.headers.get('content-type') ?? '', bytes = new Uint8Array(await res.arrayBuffer())
      // a 5xx that is not the lab's own JSON comes from something in between, which knows as little as we do
      return res.status >= 500 && !type.includes('json') ? { state: 'lost' } : { state: 'answered', status: res.status, type, bytes }
    } catch (e) {
      return { state: (e as { code?: string }).code === 'ConnectionRefused' ? 'offline' : 'lost' }
    } finally {
      clearInterval(timer)
    }
  }
}
