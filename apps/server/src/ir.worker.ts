/// <reference lib="webworker" />
// Draws a family into its production IR off the server's thread: seconds for Espina or a family born from a piece.
import '@lab/lettering/src/liquid/library'
import { previewIR, projectToIR, type Project } from '@lab/engine'

export type IrJob = { id: number; project: Project; location?: Record<string, number> }

self.onmessage = ({ data: { id, project, location } }: MessageEvent<IrJob>) => {
  try {
    self.postMessage({ id, ir: location ? previewIR(project, location) : projectToIR(project) })
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
  }
}
