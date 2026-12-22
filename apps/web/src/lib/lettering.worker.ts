/// <reference lib="webworker" />
// Draws the Lettering stage's fast render off the main thread (a quarter of a second for the organic "nasqa").
import { compose, fontSource, isMaterial, renderPixels, renderSvg, shownChars, speciesOf, type LetterSource, type Scene } from '@lab/lettering'
import type { FontData, FormJob, StageJob } from './lettering'

const fonts = new Map<string, LetterSource>()
const font = ({ key, project, location }: FontData) => {
  if (!fonts.has(key)) {
    if (fonts.size > 3) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(project, location))
  }
  return fonts.get(key)!
}

/** The finishes shaded per pixel, at the canvas's own size: the same picture the export gives. */
const shade = (scene: Scene, comp: StageJob['comp']) => {
  const { width, height, data } = renderPixels(scene, comp.finish, Math.min(2000, scene.width)), canvas = new OffscreenCanvas(width, height)
  canvas.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0)
  return canvas.convertToBlob()
}

self.onmessage = async ({ data }: MessageEvent<StageJob | FormJob>) => {
  const { comp, fonts } = data
  const t0 = performance.now()
  try {
    const scene = compose(comp, speciesOf(comp).source(comp, fonts.map(font)), { fast: 'letter' in data || !isMaterial(comp.finish) })
    const svg = renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text })
    const pixels = isMaterial(comp.finish) ? await shade(scene, comp) : undefined
    if ('letter' in data) {
      const box = scene.letters.find((l) => l.index === data.letter)?.box
      return self.postMessage(box ? { svg, pixels, box } : { error: 'Sin dibujo' })
    }
    self.postMessage({ svg, pixels, letters: scene.letters, unit: scene.unit, ms: Math.round(performance.now() - t0), chars: shownChars(comp) })
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) })
  }
}
