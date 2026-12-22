/// <reference lib="webworker" />
// Builds the glyphs (and auto-kerning table) a text view needs, off the main thread: an organic glyph takes about 8 ms.
import type { Params, Project } from '@lab/engine'
import { glyphBudget, warmData } from './engine'

// the main thread keeps what this worker builds: a small cache here is enough for repeats (one espina variant is ~0.65 M)
glyphBudget.chars = 2e6

export type WarmJob = { project: Project; params: Params; text: string }

self.onmessage = ({ data: { project, params, text } }: MessageEvent<WarmJob>) => {
  try {
    self.postMessage(warmData(project, params, text))
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
