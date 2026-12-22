import { DOTLESS, DRAWING_LIMITS as L, NUMERIC_PARAMS, PARAM_LIMITS, PARAM_SPECS, contourPoints, letterProblem, masterParams, paramsProblem, pathContours, projectProblem, type Params, type Project, type Range } from '@lab/engine'

export const clampTo = ([lo, hi]: Range, v: number) => Math.min(hi, Math.max(lo, v))
export const KERN: Range = [-5000, 5000]
const FAMILY = /^(?=.*[\p{L}0-9])[\p{L}\p{M}0-9 ._-]{1,64}$/u, OWN_MAX = 256

const n = (v: number) => (+v.toFixed(2)).toLocaleString('es')
const far = (v: number | undefined, [lo, hi]: Range) => v !== undefined && !(v >= lo && v <= hi)
export const tooMany = (count: number, max: number, what: string) => (count > max ? `tendría ${n(count)} ${what} y el máximo es ${n(max)}` : null)
const attempt = <T,>(f: () => T, other: T) => { try { return f() } catch { return other } }

/** What is wrong with one letter, in the designer's words. The engine says whether; this only looks for the cause. */
export const letterReason = (p: Project, name: string): string => {
  const e = p.glyphEdits[name] ?? {}, dr = e.drawing, ds = dr ? (dr.kind === 'strokes' ? dr.strokes.map((s) => s.d) : Object.values(dr.masters).map((l) => l.d)) : []
  const adv = dr?.kind === 'outline' ? Object.values(dr.masters).find((l) => far(l.adv, L.advance))?.adv : undefined
  const side = [e.lsb, e.rsb, ...(dr?.kind === 'strokes' ? [dr.lsb, dr.rsb] : [])].find((v) => far(v, L.side))
  const why = (dr?.kind === 'strokes' && tooMany(dr.strokes.length, L.strokes, 'trazos'))
    || tooMany(Math.max(0, ...ds.map((d) => d.length)), L.path, 'caracteres de trazado')
    || (dr?.kind === 'outline' && attempt(() => tooMany(Math.max(...ds.map((d) => pathContours(d).length)), L.contours, 'contornos') || tooMany(Math.max(...ds.map((d) => pathContours(d).reduce((k, c) => k + contourPoints(c).length, 0))), L.points, 'puntos'), null))
    || (ds.some((d) => d.match(/-?\d*\.?\d+/g)?.some((v) => Math.abs(+v) > L.coord[1])) || e.retouch?.moves.some(([, , x, y]) => far(x, L.coord) || far(y, L.coord)) ? `tendría un punto a más de ${n(L.coord[1])} unidades` : null)
    || (adv !== undefined ? `tendría un avance de ${n(adv)}, y va de 0 a ${n(L.advance[1])}` : null)
    || (side !== undefined ? `tendría un margen de ${n(side)}, y llega hasta ±${n(L.side[1])}` : null)
    || (dr && Object.values(DOTLESS).includes(name) ? 'dejaría su forma sin punto (la de í, ì, î) distinta de un peso a otro: separa el punto del asta igual en todos' : null)
  return `«${name}» ${why ?? 'quedaría con un ajuste que el laboratorio no puede dibujar'}.`
}

const label = (k: string) => PARAM_SPECS.find((s) => s.key === k)?.label ?? k
const mastersReason = (p: Project): string => {
  for (const m of p.masters) {
    const params = masterParams(m), key = NUMERIC_PARAMS.find((k) => { const r = PARAM_LIMITS.get(k); return r && far(params[k], r) })
    if (key) { const [lo, hi] = PARAM_LIMITS.get(key)!; return `${label(key)} quedaría en ${n(params[key])} en ${m.name}, y va de ${n(lo)} a ${n(hi)}.` }
    for (const [name, e] of Object.entries(p.glyphEdits)) for (const [k, d] of Object.entries(e.paramDeltas ?? {})) { const r = PARAM_LIMITS.get(k); if (r && far((params[k as keyof Params] as number) + d, r)) return `Con su ajuste propio, «${name}» no se podría dibujar: ${label(k)} se saldría de su rango en ${m.name}.` }
  }
  return 'El laboratorio no puede dibujar con esas perillas.'
}

const drawn = (p: Project) => Object.values(p.glyphEdits).reduce((k, { drawing: d }) => k + (!d ? 0 : d.kind === 'strokes' ? d.strokes.reduce((s, x) => s + x.d.length, 0) : Object.values(d.masters).reduce((s, l) => s + l.d.length, 0)), 0)

/** Letters the server would not store. */
export const wrongLetters = (p: Project) => Object.keys(p.glyphEdits).filter((name) => letterProblem(p, name))

/** Why `p` cannot take the place of `was`: something the server would refuse, and with it every later save. Reads only what changed; what was already wrong may be mended. */
export const refusal = (was: Project, p: Project): string | null => {
  if (p.glyphEdits !== was.glyphEdits) {
    const changed = Object.keys(p.glyphEdits).filter((name) => p.glyphEdits[name] !== was.glyphEdits[name])
    const bad = changed.find((name) => letterProblem(p, name) && !letterProblem(was, name))
    if (bad) return letterReason(p, bad)
    if (changed.some((name) => p.glyphEdits[name].drawing) && drawn(p) > L.chars && drawn(was) <= L.chars) return 'Los dibujos de la fuente ocuparían más de lo que se puede guardar.'
  }
  const wrong = (q: Project) => q.masters.some((m) => paramsProblem(q, masterParams(m), m.id))
  if (p.masters !== was.masters && wrong(p) && !wrong(was)) return mastersReason(p)
  if (p.meta.family !== was.meta.family && !FAMILY.test(p.meta.family)) return 'El nombre de la familia lleva letras, cifras, espacios y - _ . (hasta 64).'
  if (p.kerning.manual !== was.kerning.manual && Object.values(p.kerning.manual).some((v) => far(v, KERN))) return `El kerning llega hasta ±${n(KERN[1])}.`
  if (p.extra !== was.extra && p.extra) {
    if (p.extra.length > OWN_MAX) return `Caben ${OWN_MAX} glifos añadidos.`
    if (projectProblem(p) && !projectProblem(was)) return 'Un glifo añadido choca con otro de la fuente: cambia su nombre o su carácter.'
  }
  return null
}

