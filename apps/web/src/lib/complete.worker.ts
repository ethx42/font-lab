import type { Project } from '@lab/engine'
import { completeFrom, type Completion } from './complete'

export type CompleteReply = { completion: Completion } | { error: string }

self.onmessage = ({ data }: MessageEvent<Project>) => {
  try {
    self.postMessage({ completion: completeFrom(data) } satisfies CompleteReply)
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) } satisfies CompleteReply)
  }
}
