import { HttpError } from './errors'

/** What a request got back. */
export type Answer = { status: number; type: string; bytes: Uint8Array<ArrayBuffer> }
type Call = { print: string; answer: Promise<Answer>; done?: boolean }

/**
 * A request that carries a key is done once: sent again, it gets the same answer, or waits for it while the first is still at work.
 * In memory, for as long as this lab runs: a key is never forgotten, so its work is never done again; the answers are kept up to `room` bytes, the first to finish dropped first.
 * `run` names this start of the lab. Whoever sends a request again says which start got it first: another one cannot know the key, and refuses instead of doing it.
 */
export const createCalls = ({ room = 64 * 1024 * 1024 } = {}) => {
  const run = crypto.randomUUID(), calls = new Map<string, Call>(), kept = new Map<string, number>()
  let used = 0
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
      const mine: Call = (call = { print, answer: work() })
      calls.set(key, mine)
      mine.answer.then((a) => (mine.done = true, keep(key, a.bytes.length)), () => (mine.done = true))
    }
    return { ...(await call.answer), before }
  }
  return { run, once }
}
export type Calls = ReturnType<typeof createCalls>
