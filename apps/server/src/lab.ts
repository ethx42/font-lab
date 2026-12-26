import { createAgents, type Agents } from './agent'
import { createCalls, type Calls } from './calls'
import { PORT, PROJECTS_DIR, READONLY } from './config'
import { createBus, type Bus } from './events'
import { vetFeatures } from './features'
import { restDrawing } from './ir'
import { createPreview, type Preview } from './preview'
import { createReleaser, type Releaser } from './release'
import { createStore, type Store } from './store'
import { createWorker, type Worker } from './worker'

/** `reader` is the store as a read-only app sees it: the same one, and looking writes nothing. */
export type Lab = { bus: Bus; store: Store; reader: Store; fast: Worker; batch: Worker; preview: Preview; releaser: Releaser; calls: Calls; baseUrl: string; stop: () => void }

/**
 * Everything the HTTP app, tools and agent share. Two persistent Python workers: `fast` serves interactive
 * previews; `batch` takes releases, metrics and QA so a Font Bakery run never blocks the type tester.
 */
export const createLab = (opts: { root?: string; baseUrl?: string; readOnly?: boolean } = {}): Lab & { agents: Agents } => {
  const bus = createBus()
  const fast = createWorker('preview'), preview = createPreview(fast)
  const store = createStore(opts.root ?? PROJECTS_DIR, bus, opts.readOnly ?? READONLY, vetFeatures(preview))
  const batch = createWorker('batch')
  const lab: Lab = {
    bus,
    store,
    reader: store.reader,
    fast,
    batch,
    preview,
    releaser: createReleaser(store, batch),
    calls: createCalls(),
    baseUrl: opts.baseUrl ?? `http://localhost:${PORT}`,
    stop: () => {
      fast.stop()
      batch.stop()
      restDrawing()
    },
  }
  return { ...lab, agents: createAgents(lab) }
}
