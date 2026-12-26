import { HttpError } from './errors'

/** What a request got back. */
export type Answer = { status: number; headers: [string, string][]; bytes: Uint8Array<ArrayBuffer> }
type Call = { print: string; answer: Promise<Answer>; done?: boolean }

/**
 * A request that carries a key is done once: sent again, it gets the same answer, or waits for it while the first is still at work.
 * In memory, for as long as this lab runs. Answers are kept up to `room` bytes, the first to finish dropped first (the newest one stays, whatever its size);
 * a key whose answer was dropped is still known, and its work is not done again. Keys are kept up to `most`, the oldest forgotten first, never one still at work.
 * `run` names this start of the lab. Whoever sends a request again says which start got it first. Another start cannot know the key, and this one may have
 * forgotten it: both refuse instead of doing it.
 */
export const createCalls = ({ room = 64 * 1024 * 1024, most = 10_000 } = {}) => {
  const run = crypto.randomUUID(), calls = new Map<string, Call>(), kept = new Map<string, number>()
  let used = 0, forgot = false
  const forget = () => {
    for (const [key, call] of calls) {
      if (calls.size <= most) return
      if (!call.done) continue
      calls.delete(key)
      used -= kept.get(key) ?? 0
      kept.delete(key)
      forgot = true
    }
  }
  const dropped = () => {
    throw new HttpError(409, 'This was already done, and its answer is no longer kept. Look at the project before you send it again.', { done: true })
  }
  const keep = (key: string, size: number) => {
    kept.set(key, size)
    used += size
    for (const [old, its] of kept) {
      if (used <= room || old === key) return
      kept.delete(old)
      used -= its
      const call = calls.get(old)!
      call.answer = Promise.resolve().then(dropped)
      call.answer.catch(() => {})
    }
  }
  /**
   * `print` tells two requests apart: a key belongs to one. `sentTo` is the `run` that got it first, only when it is sent again.
   * `before`: the work had ended when this was asked, so what it was done on may have changed since.
   */
  const once = async (key: string, print: string, sentTo: string | undefined, work: () => Promise<Answer>): Promise<Answer & { before: boolean }> => {
    let call = calls.get(key)
    const before = !!call?.done
    if (call && call.print !== print) throw new HttpError(422, 'This Idempotency-Key belongs to another request')
    if (!call) {
      if (sentTo && sentTo !== run) throw new HttpError(409, 'The lab has started again since this was first sent, so it may have been done before. Look at the project before you send it again.', { restarted: true })
      // it may be one of those forgotten, or one that never arrived: they cannot be told apart
      if (sentTo && forgot) throw new HttpError(409, 'This is sent again, and the lab no longer keeps keys as old as it may be, so it may have been done before. Look at the project before you send it again.', { forgotten: true })
      const mine: Call = (call = { print, answer: work() })
      calls.set(key, mine)
      mine.answer.then((a) => (mine.done = true, keep(key, a.bytes.length), forget()), () => (mine.done = true, forget()))
    }
    return { ...(await call.answer), before }
  }
  return { run, once }
}
export type Calls = ReturnType<typeof createCalls>
