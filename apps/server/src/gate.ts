import { OWN_NAME, allDefs, contourPoints, drawingProblem, glyphCodepoints, glyphDefs, parsePath, pathContours, type Drawing, type Project } from '@lab/engine'

/** Most a project may hold: room for the busiest library (Espina: 100 contours and 6,000 points in a letter), bounded for anyone else. */
export const CAPS = { points: 8000, contours: 400, strokes: 64, chars: 8_000_000 }

const pathsOf = (dr: Drawing) => (dr.kind === 'strokes' ? dr.strokes.map((s) => s.d) : Object.values(dr.masters).map((l) => l.d))

const tooBig = (dr: Drawing): string | null => {
  if (dr.kind === 'strokes') return dr.strokes.length > CAPS.strokes ? `more than ${CAPS.strokes} strokes` : dr.strokes.some((s) => parsePath(s.d).reduce((n, x) => n + x.segs.length, 0) > CAPS.points / 3) ? 'a stroke with too many points' : null
  for (const d of pathsOf(dr)) {
    const cs = pathContours(d)
    if (cs.length > CAPS.contours) return `more than ${CAPS.contours} contours`
    if (cs.reduce((n, c) => n + contourPoints(c).length, 0) > CAPS.points) return `more than ${CAPS.points} points on one master`
  }
  return null
}

/** Why this project cannot be stored or drawn, before anything is built from it; null when it can. Its shape has already passed the schema. */
export const projectProblem = (p: Project): string | null => {
  const drawings = Object.entries(p.glyphEdits ?? {}).flatMap(([name, e]) => (e?.drawing ? [[name, e.drawing] as const] : []))
  if (drawings.reduce((n, [, dr]) => n + pathsOf(dr).reduce((k, d) => k + d.length, 0), 0) > CAPS.chars) return `the drawings add up to more than ${CAPS.chars} characters of path data`
  const ids = p.masters.map((m) => m.id)
  for (const [name, dr] of drawings) {
    const why = drawingProblem(dr, ids) ?? tooBig(dr)
    if (why) return `glyph "${name}": ${why}`
  }
  if (!p.extra?.length) return null
  // an own glyph on a character of the set would take it over in the font
  const library = glyphDefs(p.charset, p.library), names = new Set(library.map((d) => d.name)), taken = new Map(library.flatMap((d) => glyphCodepoints(d).map((u) => [u, d.name] as const)))
  for (const o of p.extra) {
    if (!OWN_NAME.test(o.name)) return `own glyph "${o.name.slice(0, 40)}": use a name like a.ss01, f_i or a.sc`
    if (o.unicode === undefined || names.has(o.name)) continue
    if (taken.has(o.unicode)) return `own glyph "${o.name}": "${String.fromCodePoint(o.unicode)}" already belongs to "${taken.get(o.unicode)}"`
    taken.set(o.unicode, o.name)
  }
  return null
}

export const hasGlyph = (p: Project, name: string) => allDefs(p).some((d) => d.name === name)
