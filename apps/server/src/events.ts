export type LabEvent = { event: string; data: unknown }

export const createBus = () => {
  const subs = new Set<(e: LabEvent) => void>(), closed = new AbortController()
  return {
    emit: (event: string, data: unknown) => subs.forEach((f) => f({ event, data })),
    subscribe: (f: (e: LabEvent) => void) => {
      subs.add(f)
      return () => void subs.delete(f)
    },
    /** There is no more news: whoever keeps somebody listening lets them go. */
    close: () => closed.abort(),
    closed: closed.signal,
  }
}

export type Bus = ReturnType<typeof createBus>
