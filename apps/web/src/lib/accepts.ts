import { ApiError, TimeoutError, newKey } from './api'
import { useStore } from './store'

/** How many times it is sent, each with its own time to be answered. */
const TRIES = 4
/** Nobody knows whether it was accepted. */
export class Unanswered extends Error {}

/**
 * Accepts a proposal, which the lab does once however many times it is asked by the same name. One not answered in time may have been done:
 * it is asked again, and at last how the proposal `stands`. Null: it is accepted, and the answer that says with what is lost.
 * It does not say which start of the lab got it first: one that started again accepts no proposal twice either.
 */
export const acceptOnce = async <T>(pid: string, send: (key: string) => Promise<T>, stands: () => Promise<unknown>): Promise<T | null> => {
  const key = newKey(), about = `proposal:${pid}` as const, { toast, settle } = useStore.getState()
  for (let n = 1; ; n++) {
    try {
      return await send(key)
    } catch (e) {
      const late = e instanceof TimeoutError
      if (n === 1 && !late) throw e
      if (n === 1) toast({ about, text: 'El laboratorio tarda en aceptar la propuesta. Se le vuelve a preguntar cómo quedó.' })
      if (late && n < TRIES) continue
      settle(about)
      if ((await stands().catch(() => undefined)) === 'accepted') return null
      if (e instanceof ApiError && typeof (e.body as { error?: unknown } | null)?.error === 'string') throw e
      throw new Unanswered('No se sabe si la propuesta se aceptó: el laboratorio no contestó a tiempo. Cuando conteste, la lista de propuestas dirá cómo quedó.')
    }
  }
}
