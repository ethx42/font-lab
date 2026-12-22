/// <reference lib="webworker" />
// Draws the Lettering stage's fast render off the main thread (a quarter of a second for the organic "nasqa").
import { compose, fontSource, renderSvg, shownChars, speciesOf, type LetterSource } from '@lab/lettering'
import type { FontData, FormJob, StageJob } from './lettering'

const fonts = new Map<string, LetterSource>()
const font = ({ key, project, location }: FontData) => {
  if (!fonts.has(key)) {
    if (fonts.size > 3) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(project, location))
  }
  return fonts.get(key)!
}

self.onmessage = ({ data }: MessageEvent<StageJob | FormJob>) => {
  const { comp, fonts } = data
  const t0 = performance.now()
  try {
    const scene = compose(comp, speciesOf(comp).source(comp, fonts.map(font)), { fast: true })
    const svg = renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text })
    if ('letter' in data) {
      const box = scene.letters.find((l) => l.index === data.letter)?.box
      return self.postMessage(box ? { svg, box } : { error: 'Sin dibujo' })
    }
    self.postMessage({ svg, letters: scene.letters, unit: scene.unit, ms: Math.round(performance.now() - t0), chars: shownChars(comp) })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
