import type { BuiltMaster } from '../checks'
import { libraryOf } from '../libraries'
import { type Master, type Project, defaultMaster, glyphDefs } from '../project'
import { type ColourOpts, typographicColour } from './colour'
import { type ConfusionOpts, confusionMatrix } from './confusion'
import { type PerceptFont, outlineHash, perceptFont } from './font'
import { VIEWINGS, eyeSigma } from './raster'
import { type WhiteOpts, perceivedWhite } from './white'

export { type Grid, gridFor, rasterize, rasterizeInto, gaussianKernel, gaussianBlur, distanceSq, opening, type ViewingId, VIEWINGS, eyeSigma, psfSigma } from './raster'
export { type PerceptFont, perceptFont, kernPairLookup, layoutText, renderPlaced, runExtent, robustZ, OUTLIER_Z, outlineHash } from './font'
export { CONFUSION_SIZES, DOCUMENTED_PAIRS, SHAPE_BANDS, SHAPE_MIN_SIZE, type Silhouette, type Shape, type ConfusionPair, type DocumentedPair, type ConfusionAtSize, letterKey, letterWindow, silhouette, ncc, shapeOf, shapeDistance, confusionCandidates, confusionMatrix } from './confusion'
export { WHITE_DEPTH, UNRELIABLE_NOISE, BODY_WIDTH, CONTROL_PAIRS, type Band, type WhiteMeter, bandOfChar, whiteMeter, perceivedWhite } from './white'
export { COLOUR_SAMPLE, CLOSED, type RunMap, runMap, counters, typographicColour } from './colour'
export { MARK_SCALE, MIN_FILL, markOf, markIoU, markStability } from './marks'

/** The simulated reader's view of one built master of a project. */
export const fontForMaster = (p: Project, b: BuiltMaster): PerceptFont =>
  perceptFont(b.glyphs, { kern: b.kern, defs: glyphDefs(p.charset, p.library), xHeight: b.master.params.xHeight, capHeight: b.master.params.capHeight })

/** Heaviest master by `weight` (as checkLegibility picks it); ties go to the one sharing most axis values with the default. */
export const heaviestMaster = (p: Project): Master => {
  const dm = defaultMaster(p)
  const shared = (m: Master) => p.axes.filter((a) => m.location[a.tag] === dm.location[a.tag]).length
  return p.masters.reduce((a, b) => (b.params.weight > a.params.weight || (b.params.weight === a.params.weight && shared(b) > shared(a)) ? b : a))
}

/** Whether the family draws ornament around the letter, and its white is measured on the body. */
export const measureBody = (p: Project) => !!libraryOf(p.library)?.ornate

export type PerceiveOpts = { colour?: ColourOpts; confusion?: ConfusionOpts; white?: WhiteOpts }

/** Colour, confusion and perceived white of one master. Deterministic: same outlines in, same numbers out. */
export const perceive = (font: PerceptFont, opts: PerceiveOpts = {}) => {
  const white = perceivedWhite(font, opts.white)
  return {
    outlines: outlineHash(font.glyphs),
    bands: { x: font.xBand, cap: font.capBand, ink: font.inkY },
    viewing: Object.fromEntries(Object.entries(VIEWINGS).map(([k, v]) => [k, { ...v, sigmaCssPx: Math.round(eyeSigma(k as keyof typeof VIEWINGS) * 1000) / 1000 }])),
    colour: typographicColour(font, opts.colour),
    confusion: confusionMatrix(font, opts.confusion),
    white,
  }
}

export type Perception = ReturnType<typeof perceive>
