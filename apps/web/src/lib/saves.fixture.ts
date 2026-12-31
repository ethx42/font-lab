import type { Composition } from '@lab/lettering'
import { api, ApiError } from './api'
import { useLettering } from './lettering'

/**
 * The history of a lab where every save of a piece is made on the one before, for tests that only say which piece it has now:
 * each one this page had with nothing to save is in it, under its number. The way back leaves the requests as they were.
 */
export const keepsItsSaves = () => {
  const { history, revision } = api.lettering, kept = new Map<string, Map<number, Composition>>()
  const note = ({ projectId, comp, dirty, gestureStart, saving, serverRev }: ReturnType<typeof useLettering.getState>) => {
    if (!projectId || !comp || dirty || saving || (gestureStart && gestureStart !== comp)) return
    const of = `${projectId}/${comp.name}`, saves = kept.get(of) ?? kept.set(of, new Map()).get(of)!
    saves.set(serverRev, comp)
  }
  note(useLettering.getState())
  const stop = useLettering.subscribe(note)
  Object.assign(api.lettering, {
    history: async (id: string, name: string) => [...(kept.get(`${id}/${name}`)?.keys() ?? [])].map((rev) => ({ rev })),
    revision: async (id: string, name: string, rev: number) => { const save = kept.get(`${id}/${name}`)?.get(rev); if (!save) throw new ApiError(404, null, 'no such revision'); return save },
  })
  return () => { stop(); Object.assign(api.lettering, { history, revision }) }
}
