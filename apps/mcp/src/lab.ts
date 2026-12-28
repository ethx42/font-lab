/**
 * The way to the lab, and what can be said of a call that did not come back. An agent does something different after each outcome:
 * the lab answered (well or with an error), it was not there and nothing was sent, or it was there and its answer was lost.
 * A lost answer is asked for again. A change carries a key the lab knows it by (apps/server/src/calls.ts), so the lab that was asked does not do it twice.
 * Another start of the lab does not know the key: before a change is sent again, the lab is asked which start it is.
 */
export type Reply =
  /** `since`: minutes since the same call was first made, when its answer had not arrived then. `before`: its work had ended when it was made again. */
  | { state: 'answered'; status: number; type: string; bytes: Uint8Array; since?: number; before: boolean }
  /** `known`: the lab knows the call by its key, so making it again is safe. `gone`: the lab was not there any more the last time. */
  | { state: 'lost'; known: boolean; gone: boolean }
  | { state: 'offline' }
export type Waiting = { signal?: AbortSignal; onBeat?: () => void }
/**
 * Whether a request failed before there was a connection to send it on. Bun's fetch says it by the call that failed, whatever the reason (refused, no such name, no way there);
 * before 1.4 it had two codes for all of them, and no call. EPROTO is not one: https to a lab that speaks http ends in it, but so does a connection spoiled once the request is there.
 */
export const neverMet = ({ code, syscall }: { code?: string; syscall?: string }) =>
  syscall === 'connect' || syscall === 'getaddrinfo' || code === 'ECONNREFUSED' || code === 'ConnectionRefused' || code === 'FailedToOpenSocket'

/**
 * Every `beat` while a request is at work, the lab is asked whether it is there; it is given up only after `silence` without a word from it.
 * One check at a time, and each has `check`: one that hangs is left, so that another can be made.
 * `pauses`: before each time a lost answer is asked for again.
 */
export const createLabClient = (base: string, { beat = 5_000, silence = 180_000, check = 30_000, pauses = [500, 1_000, 2_000, 4_000] } = {}) => {
  // keepalive off: on a connection used before, Bun's fetch sends a request again by itself when the lab closes it, a POST too
  // timeout off: its own is 5 minutes of silence, and a release or its checks can take longer
  const plain = { keepalive: false, timeout: false } as const
  /** The start of the lab last heard from: with it, a lab that started again does not take an old call for a new one. A lab from before the keys gives none. */
  let run: string | undefined
  /** Changes whose answer never arrived, by what they asked: the same call made again is one of them, once. Equal ones are all remembered, the oldest first. */
  type Sent = { key: string; run?: string; at: number }
  const unanswered = new Map<string, Set<Sent>>()
  const remember = (print: string, call: Sent) => void unanswered.set(print, (unanswered.get(print) ?? new Set()).add(call))
  const drop = (print: string, call: Sent) => {
    const equal = unanswered.get(print)
    if (equal?.delete(call) && !equal.size) unanswered.delete(print)
  }

  const hear = async (path: string, init: RequestInit) => {
    const res = await fetch(`${base}${path}`, { ...init, ...plain }), bytes = new Uint8Array(await res.arrayBuffer())
    const type = res.headers.get('content-type') ?? ''
    // a 5xx that is not the lab's own JSON comes from something in between, which knows as little as we do
    if (res.status >= 500 && !type.includes('json')) return undefined
    run = res.headers.get('x-lab-run') ?? undefined
    return { status: res.status, type, bytes, before: res.headers.has('idempotent-replayed'), run }
  }

  /** One request to the lab. `changes`: it leaves something behind, so it must not be done twice. */
  return async (path: string, init: RequestInit = {}, { signal, onBeat }: Waiting = {}, changes = false): Promise<Reply> => {
    const silent = new AbortController(), until = AbortSignal.any([silent.signal, ...(signal ? [signal] : [])])
    const whichLab = () => hear('/api/health', { signal: AbortSignal.any([until, AbortSignal.timeout(Math.min(check, silence))]) })
    // one that takes long is an answer too; the error page of something in between is not
    const health = () => whichLab().then((r) => !!r, () => false)
    // beats and not the clock: a computer that slept has not been waiting
    let unheard = 0, asking = false
    const timer = setInterval(() => {
      if (++unheard * beat > silence) return silent.abort()
      onBeat?.()
      if (asking) return
      asking = true
      void health().then((there) => {
        asking = false
        if (there) unheard = 0
      })
    }, beat)
    const print = changes ? `${path} ${Bun.hash(String(init.body))}` : '', earlier: Sent | undefined = changes ? unanswered.get(print)?.values().next().value : undefined
    try {
      if (changes && !run) await health()
      const call = earlier ?? { key: crypto.randomUUID(), run, at: performance.now() }
      const settle = () => drop(print, call)
      // nobody can say whether a lab without keys did it: said once, and not sent
      if (earlier && !earlier.run) return settle(), { state: 'lost', known: false, gone: false }
      let sent = !!earlier, gone = false
      // at once: the agent may make the call again before the request here has ended
      if (changes) signal?.addEventListener('abort', () => remember(print, call), { once: true })
      for (const pause of [0, ...pauses]) {
        if (pause) await Bun.sleep(pause)
        try {
          if (changes && sent) {
            // another lab may have taken the place, and one from before the keys would do the change again
            const there = await whichLab()
            if (!there) {
              gone = false
              continue
            }
            // nor can one that never said which start it is: asked only to know whether it is still there
            if (!call.run || there.run !== call.run) return settle(), { state: 'lost', known: false, gone: false }
          }
          const headers = { ...(init.headers as Record<string, string>), ...(changes && { 'Idempotency-Key': call.key }), ...(changes && sent && call.run && { 'X-Lab-Run': call.run }) }
          const r = await hear(path, { ...init, headers, signal: until })
          if (r) {
            settle()
            const { run: _, ...got } = r
            return { state: 'answered', ...got, ...(earlier && { since: (performance.now() - earlier.at) / 60_000 }) }
          }
          gone = false
        } catch (e) {
          gone = neverMet(e as { code?: string })
          if (gone && !sent) return settle(), { state: 'offline' }
        }
        sent = true
        if (until.aborted) break
      }
      // a lab that is no longer there took what it knew with it
      const known = changes && !!call.run && !gone
      if (!signal?.aborted) {
        if (known) remember(print, call)
        else settle()
      }
      return { state: 'lost', known, gone }
    } finally {
      clearInterval(timer)
    }
  }
}
