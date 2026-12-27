import { outerLibrary } from './libraries'
import { skinDef } from './skin'
import { type Contour, contourArea, flatten } from './geometry'
import type { Glyph } from './build'
import { type GlyphDef, glyphCodepoints } from './glyphs/types'
import { kernGroups, type KernPair } from './kerning'
import { signature } from './drawing'
import { lintGlyph } from './drawing-lint'
import { unfairness } from './fairness'
import { PARAM_SPECS } from './params'
import { OWN_NAME } from './own-glyphs'
import { type Strayed, supportsOf } from './supports'
import { type Master, type Project, allDefs, bare, buildMaster, defaultMaster, defsOf, glyphDefs, isStatic, kernFor, paramsOf } from './project'

export type Severity = 'error' | 'warn' | 'info'
export type Check = { id: string; severity: Severity; title: string; detail: string; glyphs?: string[]; fix?: string }
export type BuiltMaster = { master: Master; glyphs: Glyph[]; kern: KernPair[] }

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const ASCII = range(0x20, 0x7e)
const CP1252 = [0x152, 0x153, 0x160, 0x161, 0x17d, 0x17e, 0x178, 0x192, 0x2c6, 0x2dc, 0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2039, 0x203a, 0x20ac, 0x2122]
const LATIN1 = range(0xa0, 0xff).filter((u) => u !== 0xad)
/** Target code points per charset, independent of what the registry implements (GF Latin Core-like for latin-core). */
export const TARGET_CODEPOINTS: Record<string, number[]> = {
  basic: ASCII,
  'latin-es': [...ASCII, ...LATIN1, ...CP1252],
  'latin-core': [
    ...new Set([
      ...ASCII, ...LATIN1, ...CP1252,
      ...range(0x100, 0x17f).filter((u) => u !== 0x149),
      0x218, 0x219, 0x21a, 0x21b, 0x237, 0x2c7, ...range(0x2d8, 0x2dd), 0x1e9e, 0x2044, 0x2212,
    ]),
  ],
}

const hex = (u: number) => `U+${u.toString(16).toUpperCase().padStart(4, '0')}`
const list = (xs: string[], n = 24) => (xs.length > n ? `${xs.slice(0, n).join(' ')} … (+${xs.length - n})` : xs.join(' '))
const isLatin = (u: number) => u < 0x250 || (u >= 0x1e00 && u <= 0x1eff)
const byName = (gs: Glyph[]) => new Map(gs.map((g) => [g.name, g]))

/** Letters without the other half of their upper/lowercase pair, as [present, missing] code points. */
export const casePartners = (cmap: ReadonlySet<number>): [number, number][] =>
  [...cmap].flatMap((u) => {
    const ch = String.fromCodePoint(u)
    return [ch.toUpperCase(), ch.toLowerCase()]
      .filter((o) => o !== ch && [...o].length === 1)
      .map((o) => o.codePointAt(0)!)
      .filter((o) => isLatin(o) && !cmap.has(o))
      .map((o): [number, number] => [u, o])
  })

const targetOf = (p: Project) => TARGET_CODEPOINTS[p.charset] ?? TARGET_CODEPOINTS['latin-core']
/** An outline with nothing in it: it takes the letter's place without drawing one. */
export const isEmptyDrawing = (p: Project, name: string) => {
  const dr = p.glyphEdits[name]?.drawing
  return dr?.kind === 'outline' && Object.values(dr.masters).every((l) => !l.d.trim())
}
/** Characters the family could have, as any other of its library, and does not have yet. */
export const missingChars = (p: Project): string[] => {
  const could = new Set(allDefs(p).flatMap(glyphCodepoints))
  const drawn = new Set(defsOf(p).filter((d) => !isEmptyDrawing(p, d.name)).flatMap(glyphCodepoints))
  return targetOf(p).filter((u) => could.has(u) && !drawn.has(u)).map((u) => String.fromCodePoint(u))
}

export const checkCoverage = (p: Project, built: BuiltMaster[]): Check[] => {
  const cmap = new Set(built[0].glyphs.flatMap(glyphCodepoints))
  const target = targetOf(p)
  const missing = target.filter((u) => !cmap.has(u))
  const out: Check[] = []
  const core = missing.filter((u) => /[A-Za-z0-9]/.test(String.fromCodePoint(u)))
  if (core.length && p.blank)
    out.push({ id: 'coverage.basic', severity: 'info', title: `Por dibujar: ${core.length} letras o cifras básicas`, detail: `${list(core.map((u) => String.fromCodePoint(u)), 62)}. La fuente sale solo con lo que hay dibujado.` })
  else if (core.length)
    out.push({ id: 'coverage.basic', severity: 'error', title: 'Faltan letras o cifras básicas', detail: `${core.length} alfanuméricos ASCII sin glifo: ${list(core.map((u) => String.fromCodePoint(u)), 62)}`, fix: 'Dibuja los glifos base antes de cualquier release.' })
  if (missing.length > core.length)
    out.push({ id: 'coverage.target', severity: p.blank ? 'info' : 'warn', title: `Cobertura ${p.charset}: ${target.length - missing.length}/${target.length}`, detail: `Sin glifo: ${list(missing.filter((u) => !core.includes(u)).map(hex))}`, fix: 'Completa el set o cambia el charset objetivo del proyecto.' })
  if (p.charset !== 'latin-core') out.push({ id: 'coverage.release', severity: 'info', title: 'El release exige Latin Core', detail: `Charset actual: ${p.charset}.` })
  const unpaired = casePartners(cmap).map(([u, o]) => `${String.fromCodePoint(u)}→${String.fromCodePoint(o)}`)
  if (unpaired.length)
    out.push({ id: 'coverage.case', severity: 'warn', title: 'Mapeo de caja incompleto', detail: `Letras sin su par mayúscula/minúscula (rompe text-transform): ${list(unpaired)}`, fix: 'Añade el par de caja que falta.' })
  return out
}

export const checkMetrics = (p: Project, built: BuiltMaster[]): Check[] => {
  const out: Check[] = []
  for (const { master: m } of built) {
    const q = paramsOf(p, m)
    if (q.ascender < q.capHeight) out.push({ id: 'metrics.ascender', severity: 'error', title: `Ascendente < altura de mayúsculas (${m.name})`, detail: `ascender ${Math.round(q.ascender)} < capHeight ${Math.round(q.capHeight)}.`, fix: 'Sube el ascendente al menos a la altura de mayúsculas.' })
    if (q.xHeight >= q.capHeight) out.push({ id: 'metrics.xheight', severity: 'error', title: `Altura de x ≥ mayúsculas (${m.name})`, detail: `xHeight ${Math.round(q.xHeight)} ≥ capHeight ${Math.round(q.capHeight)}.` })
    if (q.descender >= 0) out.push({ id: 'metrics.descender', severity: 'error', title: `Descendente no negativo (${m.name})`, detail: `descender ${q.descender}.` })
  }
  const dm = defaultMaster(p), line = paramsOf(p, dm)
  const def = built.find((b) => b.master.id === dm.id) ?? built[0]
  const inked = (gs: Glyph[]) => gs.filter((g) => g.contours.length)
  const yMax = (gs: Glyph[]) => Math.max(line.ascender, ...inked(gs).map((g) => g.yMax))
  const yMin = (gs: Glyph[]) => Math.min(line.descender, ...inked(gs).map((g) => g.yMin))
  const winAsc = Math.round(yMax(def.glyphs)), winDesc = Math.round(-yMin(def.glyphs))
  const clipped = [...new Set(built.flatMap((b) => inked(b.glyphs).filter((g) => g.yMax > winAsc + 0.5 || g.yMin < -winDesc - 0.5).map((g) => g.name)))]
  if (clipped.length && !isStatic(p))
    out.push({ id: 'metrics.clip', severity: 'warn', title: 'Riesgo de recorte en la variable', detail: `Glifos de otros masters exceden win/hhea del master por defecto (${winAsc}/${-winDesc}): ${list(clipped)}`, glyphs: clipped, fix: 'Baja acentos/ascendentes en el master extremo o sube el ascendente.' })
  const lh = (winAsc + winDesc) / 1000
  const tall = inked(def.glyphs).filter((g) => g.yMax > line.ascender + 0.5 || g.yMin < line.descender - 0.5).map((g) => g.name)
  if (Math.abs(lh - 1.2) > 0.1)
    out.push({ id: 'metrics.lineHeight', severity: 'warn', title: `Interlineado por defecto ${lh.toFixed(2)} em (objetivo ≈ 1.2)`, detail: `win/hhea = ${winAsc}/${-winDesc}.${tall.length ? ` Exceden asc/desc: ${list(tall)}` : ''}`, glyphs: tall, fix: lh > 1.3 ? 'Reduce ascendente/descendente o la altura de acentos.' : 'Aumenta ascendente/descendente.' })
  return out
}

const structure = (g: Glyph) => g.contours.map((c) => c.map((s) => s.kind).join('')).join('|')

export const checkCompatibility = (built: BuiltMaster[]): Check[] => {
  const out: Check[] = []
  const discrete = (['terminal', 'serif', 'construction', 'edge'] as const).filter((k) => new Set(built.map((b) => b.master.params[k])).size > 1)
  if (discrete.length)
    out.push({ id: 'compat.discrete', severity: 'error', title: 'Parámetros discretos distintos entre masters', detail: `${discrete.map((k) => PARAM_SPECS.find((s) => s.key === k)?.label ?? k).join(', ')} cambia(n) la topología; deben ser iguales en toda la familia.`, fix: 'Usa la misma opción en todos los masters.' })
  const maps = built.map((b) => byName(b.glyphs))
  const names = built[0].glyphs.map((g) => g.name)
  const bad = names.filter((n) => {
    const sigs = maps.map((m) => (m.get(n) ? structure(m.get(n)!) : null))
    return sigs.some((s) => s !== sigs[0])
  })
  if (bad.length)
    out.push({ id: 'compat.structure', severity: 'error', title: 'Masters incompatibles para interpolar', detail: `Distinto número de contornos/segmentos o tipos de segmento: ${list(bad)}`, glyphs: bad, fix: 'Revisa sus ajustes y nodos movidos o, si es dibujada, sus trazos y remates: debe tener los mismos contornos y segmentos en todos los masters.' })
  return out
}

/** Curves that turn where nobody drew it, in the letters the engine makes: a proof marks them on a drawn letter, and nobody else looked at these. */
export const checkFairness = (p: Project, built: BuiltMaster[]): Check[] => {
  if (p.brief.intent === 'experimental' || (p.library && p.library !== 'sans')) return []
  const rough = [...new Set(built.flatMap((b) => b.glyphs.filter((g) => !p.glyphEdits[g.name]?.drawing && unfairness(g.contours).some((u) => u.size > 5)).map((g) => g.name)))]
  if (!rough.length) return []
  const classic = p.masters[0].params.edge !== 'exact' && p.masters[0].params.serif !== 'bracket'
  return [{ id: 'drawing.fair', severity: 'info', title: `Curvas con quiebres, abolladuras o puntas: ${rough.length} glifos`, detail: list(rough), glyphs: rough, fix: classic ? 'Pasa «Trazo» a exacto: los bordes salen de la pluma. Redibuja la tipografía, así que mírala antes de aceptarlo.' : 'Míralas de cerca en su peso más grueso y retócalas si se nota.' }]
}

/** Whether the variable font gives back what the engine draws between masters, once it has its supports. */
export const checkPath = (p: Project, built: BuiltMaster[]): Check[] => {
  if (p.axes.length === 0 || p.masters.length < 2) return []
  // masters that do not blend have their own check
  if (checkCompatibility(built).length) return []
  // the drawings at hand serve when they are the whole font; of a part of it, only those letters are looked at
  const names = built[0].glyphs.map((g) => g.name).join(' '), whole = built.length === p.masters.length && defsOf(p).map((d) => d.name).join(' ') === names && built.every((b, i) => b.master === p.masters[i] && b.glyphs.length === built[0].glyphs.length)
  const { strayed, known } = whole ? supportsOf(p, undefined, built.map((b) => b.glyphs)) : supportsOf(p, new Set(names.split(' ')))
  if (!known) return [{ id: 'compat.path', severity: 'warn', title: 'La variable no se ha comparado con la pantalla', detail: `Con ${p.axes.length} ejes${p.axes.length > 2 ? '' : ' y sin un master en cada esquina'} no se comprueba si los pesos intermedios salen como aquí, y pueden apartarse mucho.`, fix: 'Compara a mano los pesos intermedios en el archivo exportado.' }]
  if (!strayed.length) return []
  const letters = [...new Set(strayed.filter((s) => s.kind === 'glyph').map((s) => s.name))], pairs = strayed.filter((s) => s.kind === 'kern').map((s) => s.name.replaceAll(/@K[LR]_/g, ''))
  const what = [letters.length ? `${letters.length} ${letters.length === 1 ? 'letra' : 'letras'}` : '', pairs.length ? `${pairs.length} ${pairs.length === 1 ? 'par' : 'pares'} de kerning` : ''].filter(Boolean).join(' y ')
  const worst = strayed.reduce((a, b) => (b.by > a.by ? b : a)), where = p.axes.map((a) => `${a.name} ${worst.at[a.tag]}`).join(', ')
  const why = (w: Strayed['why']) => strayed.some((s) => s.why === w)
  return [{
    id: 'compat.path', severity: 'warn', title: `Entre masters, ${what} no ${strayed.length === 1 ? 'sale' : 'salen'} en la variable como en pantalla`,
    detail: `${list([...letters, ...pairs])}. Lo que más se aparta: ${worst.name}, ${Number.isFinite(worst.by) ? `${Math.round(worst.by)} unidades` : 'cambia de estructura'} en ${where}.${why('room') ? ' Corregir todo haría el archivo demasiado grande.' : ''} Los estilos estáticos no cambian.`,
    ...(letters.length && { glyphs: letters }), fix: 'Míralo en los pesos intermedios del archivo exportado; un master más en esa zona lo fija.',
  }]
}

const finite = (c: Contour) => c.every((s) => [s.p0, s.p1, ...(s.kind === 'C' ? [s.c1, s.c2] : [])].every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)))
const segLen = (s: Contour[number]) =>
  s.kind === 'L' ? Math.hypot(s.p1.x - s.p0.x, s.p1.y - s.p0.y) : Math.hypot(s.c1.x - s.p0.x, s.c1.y - s.p0.y) + Math.hypot(s.c2.x - s.c1.x, s.c2.y - s.c1.y) + Math.hypot(s.p1.x - s.c2.x, s.p1.y - s.c2.y)

export const checkGeometry = (built: BuiltMaster[]): Check[] => {
  const collect = (f: (g: Glyph) => boolean) => [...new Set(built.flatMap((b) => b.glyphs.filter(f).map((g) => `${g.name}`)))]
  const nan = collect((g) => !g.contours.every(finite) || ![g.advance, g.lsb, g.rsb].every(Number.isFinite))
  const ok = (g: Glyph) => !nan.includes(g.name)
  const zero = collect((g) => ok(g) && g.contours.some((c) => Math.abs(contourArea(c)) < 1))
  const tiny = collect((g) => ok(g) && g.contours.some((c) => c.some((s) => segLen(s) < 1)))
  const out: Check[] = []
  if (nan.length) out.push({ id: 'geometry.nan', severity: 'error', title: 'Coordenadas no numéricas (NaN/∞)', detail: list(nan), glyphs: nan, fix: 'Un delta o nudge produce geometría inválida; revierte la última edición del glifo.' })
  if (zero.length) out.push({ id: 'geometry.zeroArea', severity: 'warn', title: 'Contornos de área cero', detail: list(zero), glyphs: zero, fix: 'Elimina el trazo degenerado o ajusta sus nodos.' })
  if (tiny.length) out.push({ id: 'geometry.tinySegment', severity: 'warn', title: 'Segmentos menores a 1 unidad', detail: `Pueden desaparecer al cuantizar a enteros y romper la compatibilidad: ${list(tiny)}`, glyphs: tiny, fix: 'Separa o fusiona los nodos casi coincidentes.' })
  return out
}

const DIGITS = range(0x30, 0x39)

export const checkSpacing = (built: BuiltMaster[]): Check[] => {
  const out: Check[] = []
  const neg = [...new Set(built.flatMap((b) => b.glyphs.filter((g) => g.contours.length && (g.lsb < 0 || g.rsb < 0)).map((g) => g.name)))]
  if (neg.length) out.push({ id: 'spacing.negative', severity: 'warn', title: 'Márgenes laterales negativos', detail: `Válido en f/j o diagonales, sospechoso en el resto: ${list(neg)}`, glyphs: neg, fix: 'Ajusta lsb/rsb del glifo en el modo Ritmo.' })
  const zeroAdv = [...new Set(built.flatMap((b) => b.glyphs.filter((g) => g.category !== 'space' && g.contours.length && g.advance <= 0).map((g) => g.name)))]
  if (zeroAdv.length) out.push({ id: 'spacing.advance', severity: 'error', title: 'Avance nulo o negativo', detail: list(zeroAdv), glyphs: zeroAdv })
  for (const { master, glyphs } of built) {
    const figs = glyphs.filter((g) => g.unicode !== null && DIGITS.includes(g.unicode))
    const advs = new Set(figs.map((g) => Math.round(g.advance)))
    if (advs.size > 1)
      out.push({ id: 'spacing.tabular', severity: 'warn', title: `Cifras no tabulares (${master.name})`, detail: `Avances: ${figs.map((g) => `${g.name}=${Math.round(g.advance)}`).join(' ')}`, glyphs: figs.map((g) => g.name), fix: 'Las cifras por defecto deben compartir un avance (tablas, precios, relojes).' })
  }
  return out
}

export const checkKerning = (p: Project, built: BuiltMaster[], defs: GlyphDef[]): Check[] => {
  const out: Check[] = []
  const groups = kernGroups(defs)
  const names = new Set(defs.map((d) => d.name))
  const unknown = Object.keys(p.kerning.manual).filter((k) => k.split(' ').some((n) => (n.startsWith('@') ? !(n.slice(1) in groups) : !names.has(n))))
  if (unknown.length) out.push({ id: 'kerning.unknown', severity: 'error', title: 'Kerning manual con glifos o clases inexistentes', detail: `Se ignoran al compilar: ${list(unknown)}`, fix: 'Borra o renombra esos pares.' })
  for (const { master, glyphs, kern } of built) {
    const g = byName(glyphs)
    const minAdv = (n: string) => Math.min(...(n.startsWith('@') ? groups[n.slice(1)] ?? [] : [n]).map((x) => g.get(x)?.advance ?? Infinity))
    const over = kern.filter((k) => Math.abs(k.value) > 0.4 * Math.min(minAdv(k.left), minAdv(k.right))).map((k) => `${k.left} ${k.right} ${k.value}`)
    if (over.length) out.push({ id: 'kerning.max', severity: 'warn', title: `Kerning > 40% del avance (${master.name})`, detail: list(over, 12), fix: 'Reduce el par o corrige el espaciado de esos glifos.' })
  }
  const dm = defaultMaster(p)
  const ref = (built.find((b) => b.master.id === dm.id) ?? built[0]).kern
  const stemOf = (key: string) => (/^[A-Z]|\.pnum$/.test(key) ? 'H' : 'n')
  const sides = ref.flatMap((k) => {
    const [l, r] = [k.left.slice(4), k.right.slice(4)]
    if (k.left.startsWith('@KR_') && k.right === `@KL_${stemOf(l)}` && l !== stemOf(l)) return [`${l} der. ${k.value}`]
    if (k.right.startsWith('@KL_') && k.left === `@KR_${stemOf(r)}` && r !== stemOf(r)) return [`${r} izq. ${k.value}`]
    return []
  })
  if (sides.length)
    out.push({ id: 'kerning.spacing', severity: 'info', title: 'El kerning compensa espaciado', detail: `Lados kerneados contra un asta de su caja (H/n): ${list(sides, 20)}`, fix: 'Corrige lsb/rsb de esos lados; el kerning automático dejará de repartir la corrección en todos sus pares.' })
  const counts = built.map((b) => b.kern.length)
  const max = Math.max(...counts)
  const exceptions = built[0].kern.filter((k) => !k.left.startsWith('@') || !k.right.startsWith('@')).length
  out.push({ id: 'kerning.count', severity: max > 3000 ? 'warn' : 'info', title: `${max} pares de kerning`, detail: `Por master: ${built.map((b, i) => `${b.master.name} ${counts[i]}`).join(', ')}; excepciones: ${exceptions}.${max > 3000 ? ' Riesgo de overflow en GPOS.' : ''}` })
  return out
}

/** Ink intervals of a glyph along the horizontal line y. */
const scan = (g: Glyph, y: number): [number, number][] => {
  const xs = g.contours.flatMap((c) => {
    const ps = flatten(c, 16)
    return ps.flatMap((a, i) => {
      const b = ps[(i + 1) % ps.length]
      return (a.y <= y) !== (b.y <= y) ? [a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)] : []
    })
  }).sort((a, b) => a - b)
  const iv: [number, number][] = []
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const last = iv[iv.length - 1]
    if (last && xs[i] <= last[1]) last[1] = Math.max(last[1], xs[i + 1])
    else iv.push([xs[i], xs[i + 1]])
  }
  return iv
}

export const checkLegibility = (p: Project, built: BuiltMaster[]): Check[] => {
  const out: Check[] = []
  const dm = defaultMaster(p)
  const g = byName((built.find((b) => b.master.id === dm.id) ?? built[0]).glyphs)
  const ui = p.brief.useCases.includes('ui')
  const alike = (a?: Glyph, b?: Glyph, tol = 0.12) => {
    if (!a?.contours.length || !b?.contours.length || a.contours.length !== b.contours.length) return false
    const wa = a.xMax - a.xMin, wb = b.xMax - b.xMin, ha = a.yMax - a.yMin, hb = b.yMax - b.yMin
    return Math.abs(wa - wb) <= tol * Math.max(wa, wb) && Math.abs(ha - hb) <= tol * Math.max(ha, hb)
  }
  const similar = ([['I', 'l'], ['l', 'one'], ['I', 'one']] as const).filter(([a, b]) => alike(g.get(a), g.get(b)))
  if (similar.length)
    out.push({ id: 'legibility.Il1', severity: ui ? 'warn' : 'info', title: 'I / l / 1 se confunden', detail: `Mismo número de contornos y caja casi igual: ${similar.map(([a, b]) => `${a}≈${b}`).join(', ')}.`, glyphs: [...new Set(similar.flat())], fix: 'Da cola a la l, serifas o barra a la I, o bandera clara al 1.' })
  const O = g.get('O'), zero = g.get('zero')
  if (O && zero && zero.contours.length === O.contours.length && zero.xMax - zero.xMin > 0.9 * (O.xMax - O.xMin))
    out.push({ id: 'legibility.O0', severity: ui ? 'warn' : 'info', title: 'O y 0 se confunden', detail: `El 0 mide ${Math.round(((zero.xMax - zero.xMin) / (O.xMax - O.xMin)) * 100)}% del ancho de la O y no tiene marca.`, glyphs: ['O', 'zero'], fix: 'Estrecha el 0 (≤ 85% de la O) o añade punto/barra en una variante.' })
  for (const { master: m } of built) {
    const r = m.params.xHeight / m.params.capHeight
    if (ui && (r < 0.66 || r > 0.78))
      out.push({ id: 'legibility.xRatio', severity: 'warn', title: `Relación x/H ${r.toFixed(2)} fuera de 0.66–0.78 (${m.name})`, detail: 'Para UI conviene una altura de x generosa pero sin aplastar las mayúsculas.', fix: r < 0.66 ? 'Sube la altura de x.' : 'Baja la altura de x o sube las mayúsculas.' })
    if (ui && m.params.aperture < 0.3)
      out.push({ id: 'legibility.aperture', severity: 'warn', title: `Apertura cerrada (${m.name})`, detail: `aperture ${m.params.aperture.toFixed(2)}: c, e, a, s se cierran en tamaños pequeños.`, fix: 'Sube la apertura a ≥ 0.35 para UI.' })
  }
  const heavy = built.reduce((a, b) => (b.master.params.weight > a.master.params.weight ? b : a))
  const hg = byName(heavy.glyphs)
  const ratios = ([['n', heavy.master.params.xHeight * 0.35], ['H', heavy.master.params.capHeight * 0.25]] as const).flatMap(([n, y]) => {
    const gl = hg.get(n)
    const iv = gl ? scan(gl, y) : []
    if (iv.length < 2) return []
    const stem = Math.max(iv[0][1] - iv[0][0], iv[1][1] - iv[1][0])
    return [{ n, r: (iv[1][0] - iv[0][1]) / stem }]
  })
  const tight = ratios.filter((x) => x.r < 1)
  if (tight.length)
    out.push({ id: 'legibility.counter', severity: 'warn', title: `Contraformas cerradas en ${heavy.master.name}`, detail: `Contraforma/asta: ${tight.map((x) => `${x.n} ${x.r.toFixed(2)}`).join(', ')} (< 1.0).`, glyphs: tight.map((x) => x.n), fix: 'Ensancha el master pesado o reduce su peso/contraste.' })
  return out
}

const DISCRETE = { terminal: 'remate', serif: 'serifa', construction: 'construcción' } as const
/** Drawn letters, retouches and own glyphs: what sleeps, what is empty and what a proof would mark. */
export const checkDrawings = (p: Project, built: BuiltMaster[]): Check[] => {
  const out: Check[] = [], edits = Object.entries(p.glyphEdits), maps = built.map((b) => byName(b.glyphs)), one = maps[0]
  const count = (sig: string) => `${sig.split('|').filter(Boolean).length} contornos y ${sig.replaceAll('|', '').length} tramos`
  const asleep = edits.flatMap(([name, e]) => {
    if (!e.retouch?.moves.length) return []
    const now = maps.flatMap((m) => m.get(name) ?? []).map((g) => signature(g.contours)).find((s) => s !== e.retouch!.sig)
    return now === undefined ? [] : [{ name, now, sig: e.retouch.sig, redrawn: !!e.drawing }]
  })
  if (asleep.length) {
    const q = defaultMaster(p).params, knobs = Object.entries(DISCRETE).flatMap(([k, label]) => (q[k as keyof typeof DISCRETE] ? [`${label} ${q[k as keyof typeof DISCRETE]}`] : [])).join(', ')
    out.push({
      id: 'retouch.asleep', severity: 'warn', title: `Retoques en pausa: ${list(asleep.map((a) => a.name))}`,
      detail: asleep.slice(0, 6).map((a) => `${a.name}: se retocó con ${count(a.sig)} y ahora tiene ${count(a.now)} (${a.redrawn ? 'la letra se redibujó' : `la estructura cambió con ${knobs || 'las perillas'}`})`).join('; ') + '.',
      glyphs: asleep.map((a) => a.name), fix: 'No se ha borrado nada: vuelven si vuelve la estructura. Si no, retoca de nuevo o quita el retoque.',
    })
  }
  const empty = edits.filter(([n]) => isEmptyDrawing(p, n)).map(([n]) => n)
  if (empty.length) out.push({ id: 'drawing.empty', severity: p.blank ? 'warn' : 'error', title: 'Dibujos vacíos', detail: `Sin ningún contorno: ${list(empty)}. No saldrán en la fuente.`, glyphs: empty, fix: 'Dibuja la letra o quita el dibujo para que vuelva la de las perillas.' })
  const marked = edits.filter(([n, e]) => e.drawing && one.has(n)).map(([name]) => ({ name, lint: lintGlyph(p, name, built) })).filter((x) => x.lint.length)
  const errors = marked.filter((x) => x.lint.some((l) => l.severity === 'error')), warns = marked.filter((x) => !errors.includes(x))
  const say = (xs: typeof marked) => xs.slice(0, 6).map((x) => `${x.name}: ${x.lint[0].detail}${x.lint.length > 1 ? ` (+${x.lint.length - 1})` : ''}`).join(' ') + (xs.length > 6 ? ` … (+${xs.length - 6} letras)` : '')
  if (errors.length) out.push({ id: 'drawing.lint', severity: 'warn', title: `Dibujos con errores: ${list(errors.map((x) => x.name))}`, detail: say(errors), glyphs: errors.map((x) => x.name), fix: 'Abre la letra y corrige los puntos señalados.' })
  if (warns.length) out.push({ id: 'drawing.remarks', severity: 'info', title: `Dibujos con observaciones: ${list(warns.map((x) => x.name))}`, detail: say(warns), glyphs: warns.map((x) => x.name) })

  const own = p.extra ?? [], library = new Set(glyphDefs(p.charset, p.library).map((d) => d.name))
  const bad = own.filter((o, i) => !OWN_NAME.test(o.name) || library.has(o.name) || own.findIndex((x) => x.name === o.name) !== i).map((o) => o.name.slice(0, 40))
  if (bad.length) out.push({ id: 'own.name', severity: 'error', title: 'Glifos propios con un nombre que no sirve', detail: `${list(bad)}: repetido, ya usado por el juego o mal formado. No entran en la fuente.`, fix: 'Usa nombres como a.ss01, f_i o a.sc.' })
  const idle = own.filter((o) => one.has(o.name) && !o.unicode && !(o.name.includes('.') ? one.has(o.name.split('.')[0]) : o.name.includes('_') && o.name.split('_').every((x) => one.has(x)))).map((o) => o.name)
  if (idle.length) out.push({ id: 'own.unreachable', severity: 'warn', title: 'Glifos propios que nadie puede escribir', detail: `${list(idle)}: falta la letra de la que salen, y no tienen carácter propio.`, glyphs: idle, fix: 'Dibuja su letra base o dales un carácter.' })
  const undrawn = own.filter((o) => !bad.includes(o.name) && !p.glyphEdits[o.name]?.drawing).map((o) => o.name)
  if (undrawn.length) out.push({ id: 'own.undrawn', severity: 'info', title: `Glifos propios sin dibujar: ${undrawn.length}`, detail: `${list(undrawn)}. No salen en la fuente hasta que tengan dibujo.` })
  return out
}

export const buildForChecks = (p: Project): BuiltMaster[] =>
  p.masters.map((m) => {
    const glyphs = buildMaster(p, m)
    return { master: m, glyphs, kern: kernFor(p, glyphs, m.params) }
  })

/** What a skin changes in the file, said once: its weights are not incompatible by mistake. */
const checkSkin = (p: Project, built: BuiltMaster[]): Check[] => {
  const left = new Map(built.flatMap((b) => b.glyphs.flatMap((g) => (g.undressed ? [[g.name, g.undressed] as const] : [])))), names = [...left.keys()]
  const bald: Check[] = names.length ? [{ id: 'skin.undressed', severity: 'warn', title: `Letras sin piel: ${names.length}`, detail: `${list(names)}: ${[...new Set(left.values())].join('; ')}. Salen como están dibujadas.`, glyphs: names, fix: 'Simplifica su dibujo o baja las perillas de la piel.' }] : []
  const fixed: Check[] = isStatic(p) && p.masters.length > 1
    ? [{ id: 'skin.static', severity: 'info', title: `Piel ${skinDef(p.skin!.id).label}: una fuente por peso`, detail: `Dibuja cada peso a su manera, así que la fuente sale en ${p.masters.map((m) => m.name).join(', ')}, sin eje variable. Los pesos intermedios se ven aquí pero no salen en los archivos.` }]
    : []
  return [...bald, ...fixed]
}

const ORDER: Record<Severity, number> = { error: 0, warn: 1, info: 2 }

/** Instant lab QA (no Python): coverage, metrics, compatibility, geometry, drawings, spacing, kerning, legibility. An experimental typeface owes nobody a full set nor easy reading; its file is checked the same. */
export const runChecks = (p: Project, built = buildForChecks(p), defs = defsOf(p)): Check[] => {
  // under a skin, reading and drawing are judged on the letter that wears it
  const body = p.skin ? buildForChecks(bare(p)) : built
  return [
    ...checkSkin(p, built),
    ...(p.brief.intent === 'experimental' ? [] : checkCoverage(p, built)),
    ...checkMetrics(p, built),
    ...(isStatic(p) ? [] : [...checkCompatibility(built), ...checkPath(p, built), ...checkFairness(p, built)]),
    ...checkGeometry(built),
    ...checkDrawings(p, body),
    ...checkSpacing(built),
    ...checkKerning(p, built, defs),
    ...(p.brief.intent === 'experimental' ? [] : checkLegibility(p, body)),
  ].sort((a, b) => ORDER[a.severity] - ORDER[b.severity])
}

/** Latin Core characters a family from an outer library still owes: it may live as a project, but not be released. */
export const owedChars = (p: Project): string[] => {
  if (!outerLibrary(p.library) || p.blank) return []
  const drawn = new Set(defsOf(p).flatMap(glyphCodepoints))
  return TARGET_CODEPOINTS['latin-core'].filter((u) => !drawn.has(u)).map((u) => String.fromCodePoint(u))
}
