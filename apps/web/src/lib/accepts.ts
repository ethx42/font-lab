import { ApiError, TimeoutError, newKey } from './api'
import { useStore } from './store'

/** How many times it is sent, each with its own time to be answered. */
const TRIES = 4
/** What is waited after the first that nobody answered, longer each time: a lab that starts again takes a moment. */
export const PAUSE = { ms: 1000 }
/** Nothing came from the lab itself: no answer at all, or the one of a proxy that got none, which has no code of the lab's. */
const unheard = (e: unknown) => !(e instanceof ApiError) || ([502, 503, 504].includes(e.status) && !(e.body as { code?: unknown } | null)?.code)
/** Nobody knows whether it was accepted. */
export class Unanswered extends Error {}

/**
 * Accepts a proposal, which the lab does once however many times it is asked by the same name. One that the lab did not answer may have been done:
 * it is asked again, and at last how the proposal `stands`. Null: it is accepted, and the answer that says with what is lost.
 * It does not say which start of the lab got it first: one that started again accepts no proposal twice either.
 */
export const acceptOnce = async <T>(pid: string, send: (key: string) => Promise<T>, stands: () => Promise<unknown>): Promise<T | null> => {
  const key = newKey(), about = `proposal:${pid}` as const, { toast, settle } = useStore.getState()
  for (let n = 1; ; n++) {
    try {
      return await send(key)
    } catch (e) {
      const lost = unheard(e)
      if (n === 1 && !lost) throw e
      if (n === 1) toast({ about, text: 'El laboratorio tarda en aceptar la propuesta. Se le vuelve a preguntar cómo quedó.' })
      if (lost && n < TRIES) {
        if (!(e instanceof TimeoutError)) await new Promise((on) => setTimeout(on, n * PAUSE.ms))
        continue
      }
      settle(about)
      if ((await stands().catch(() => undefined)) === 'accepted') return null
      if (!lost) throw e
      throw new Unanswered('No se sabe si la propuesta se aceptó: el laboratorio no contestó a tiempo. Cuando conteste, la lista de propuestas dirá cómo quedó.')
    }
  }
}

/** Says that the accept of a typeface's or a piece's proposal came to nothing, or that it is not known. */
export const sayNotAccepted = (pid: string, title: string | undefined, e: unknown) =>
  useStore.getState().toast({ about: `proposal:${pid}`, text: e instanceof Unanswered ? e.message : `No se pudo aceptar «${title ?? 'propuesta'}»: ${e instanceof Error ? e.message : e}`, tone: 'error' })
