export type LabEvent = { event: string; data: unknown }

export const createBus = () => {
  const subs = new Set<(e: LabEvent) => void>()
  return {
    emit: (event: string, data: unknown) => subs.forEach((f) => f({ event, data })),
    subscribe: (f: (e: LabEvent) => void) => {
      subs.add(f)
      return () => void subs.delete(f)
    },
  }
}

export type Bus = ReturnType<typeof createBus>
