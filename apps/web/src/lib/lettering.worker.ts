/// <reference lib="webworker" />
// Draws the Lettering stage's fast render off the main thread (a quarter of a second for the organic "nasqa").
import { compose, fontSource, liquidSource, organicSource, renderSvg, shownChars, type LetterSource } from '@lab/lettering'
import type { Project } from '@lab/engine'
import type { StageJob } from './lettering'

const fonts = new Map<string, LetterSource>()
const font = (key: string, p: Project, location?: Record<string, number>) => {
  if (!fonts.has(key)) {
    if (fonts.size > 3) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(p, location))
  }
  return fonts.get(key)!
}

self.onmessage = ({ data: { comp, spec, source } }: MessageEvent<StageJob>) => {
  const t0 = performance.now()
  try {
    const src = spec.kind === 'organic' ? organicSource() : spec.kind === 'font' ? font(source, spec.project, spec.location) : liquidSource(spec.caption ? font(source, spec.caption) : undefined)
    const scene = compose(comp, src, { fast: true })
    const svg = renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text })
    self.postMessage({ svg, letters: scene.letters, unit: scene.unit, ms: Math.round(performance.now() - t0), chars: shownChars(comp) })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
