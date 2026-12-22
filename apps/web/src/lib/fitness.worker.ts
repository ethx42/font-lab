import { fitness, type Composition, type Fitness } from '@lab/lettering'

/** The report as data, or the reason there is none. */
export type FitnessReply = { report: Fitness | string } | { error: string }

self.onmessage = ({ data }: MessageEvent<Composition>) => {
  try {
    self.postMessage({ report: fitness(data) } satisfies FitnessReply)
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) } satisfies FitnessReply)
  }
}
