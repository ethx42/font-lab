import { createAgents, type Agents } from './agent'
import { createCalls, type Calls } from './calls'
import { ALLOW_AUTO, PORT, PROJECTS_DIR, READONLY } from './config'
import { createBus, type Bus } from './events'
import { restDrawing } from './ir'
import { createPreview, type Preview } from './preview'
import { createReleaser, type Releaser } from './release'
import { createStore, type Store } from './store'
import { createWorker, type Worker } from './worker'

/** `reader` is the store as a read-only app sees it: the same one, and looking writes nothing. `allowAuto`: agents may change a document without the designer. */
export type Lab = { bus: Bus; store: Store; reader: Store; fast: Worker; batch: Worker; preview: Preview; releaser: Releaser; calls: Calls; allowAuto: boolean; baseUrl: string; /** answers once its processes are gone */ stop: () => Promise<unknown> }

/**
 * Everything the HTTP app, tools and agent share. Two persistent Python workers: `fast` serves interactive
 * previews; `batch` takes releases, metrics and QA so a Font Bakery run never blocks the type tester.
 */
export const createLab = (opts: { root?: string; baseUrl?: string; readOnly?: boolean; allowAuto?: boolean } = {}): Lab & { agents: Agents } => {
  const bus = createBus()
  const store = createStore(opts.root ?? PROJECTS_DIR, bus, opts.readOnly ?? READONLY)
  const fast = createWorker('preview')
  const batch = createWorker('batch')
  const lab: Lab = {
    bus,
    store,
    reader: store.reader,
    fast,
    batch,
    preview: createPreview(fast),
    releaser: createReleaser(store, batch),
    calls: createCalls(),
    allowAuto: opts.allowAuto ?? ALLOW_AUTO,
    baseUrl: opts.baseUrl ?? `http://localhost:${PORT}`,
    stop: () => Promise.all([fast.stop(), batch.stop(), restDrawing()]),
  }
  return { ...lab, agents: createAgents(lab) }
}
