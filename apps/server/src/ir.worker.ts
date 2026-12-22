/// <reference lib="webworker" />
// Draws a family into its production IR, or completes its alphabet, off the server's thread: seconds for Espina or a family born from a piece.
import '@lab/lettering/src/libraries'
import { completeFrom, previewIR, projectToIR, type Project } from '@lab/engine'

export type IrJob = { id: number; project: Project; location?: Record<string, number>; complete?: true }

self.onmessage = ({ data: { id, project, location, complete } }: MessageEvent<IrJob>) => {
  try {
    self.postMessage({ id, result: complete ? completeFrom(project) : location ? previewIR(project, location) : projectToIR(project) })
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
  }
}
