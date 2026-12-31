import { createAgents, type Agents } from './agent'
import { createCalls, type Calls } from './calls'
import { ALLOW_AUTO, PORT, PROJECTS_DIR, READONLY } from './config'
import { createBus, type Bus } from './events'
import { createFeatures, type Features } from './features'
import { drawKerned, restDrawing } from './ir'
import { createPreview, type Preview } from './preview'
import { createReleaser, type Releaser } from './release'
import { createStore, type Store } from './store'
import { createWorker, type Worker } from './worker'

/** `reader` is the store as a read-only app sees it: the same one, and looking writes nothing. `allowAuto`: agents may change a document without the designer. */
export type Lab = { bus: Bus; store: Store; reader: Store; fast: Worker; batch: Worker; checker: Worker; preview: Preview; features: Features; releaser: Releaser; calls: Calls; allowAuto: boolean; baseUrl: string; /** answers once what it started is gone and its locks are free */ stop: () => Promise<unknown> }

/** The most that a lab which stops waits for the work under way, once it has told it to end (ms). */
export const LEAVING = { ms: 5_000 }

/**
 * Everything the HTTP app, tools and agent share. Three persistent Python workers: `fast` serves interactive
 * previews; `batch` takes releases, metrics and QA so a Font Bakery run never blocks the type tester; `checker` tries feature code, which may take
 * all that it is allowed to, and nobody else waits for it.
 */
export const createLab = (opts: { root?: string; baseUrl?: string; readOnly?: boolean; allowAuto?: boolean } = {}): Lab & { agents: Agents } => {
  const bus = createBus()
  const fast = createWorker('preview')
  // Espina takes 80 MB
  const checker = createWorker('funciones', { most: { memory: 2 ** 30 } })
  const features = createFeatures(checker, drawKerned), preview = createPreview(fast, features.problemOf)
  const store = createStore(opts.root ?? PROJECTS_DIR, bus, opts.readOnly ?? READONLY, features.vet)
  const batch = createWorker('batch')
  const processes = () => Promise.all([fast.stop(), batch.stop(), checker.stop(), restDrawing()])
  /** An agent and a release are told, and end by themselves; a save that began is finished, and so is a release that is taking its place. */
  const stop = async () => {
    for (const run of agents.list()) if (run.status === 'running') agents.stop(run.id)
    lab.releaser.stopAll()
    const [left] = await Promise.all([store.settled(LEAVING.ms), processes()])
    if (!left.length) return
    console.warn(`[font-lab] stopped without waiting any longer for the work under way: ${left.join(', ')}`)
    // it may have asked for a drawing since
    await restDrawing()
  }
  const lab: Lab = {
    bus,
    store,
    reader: store.reader,
    fast,
    batch,
    checker,
    preview,
    features,
    releaser: createReleaser(store, batch, bus, features.problemOf),
    calls: createCalls(),
    allowAuto: opts.allowAuto ?? ALLOW_AUTO,
    baseUrl: opts.baseUrl ?? `http://localhost:${PORT}`,
    stop,
  }
  const agents = createAgents(lab)
  return { ...lab, agents }
}
