import { create } from 'zustand'
import { DRAWING_LIMITS as L, paramsAt, paramsOf, type DrawingLint, type GlyphEdit, type Project, type Pt, type StrokeEnd } from '@lab/engine'
import {
  type Guide, type Path, type PenNode, everyNode, flip, insertNode, isSmoothAt, keyOf, move, nodesIn, parseKey, pathsIn, penNodes, penPath, read, removeSelected, reversed, segsIn, setSeg, smooth, wholePath,
} from './draw'
import { applyDeltas, glyphDef, glyphSet } from './engine'
import { type Grade, type Op, type Where, edited, gradeOf, isPaused, masterAt, nearestMaster, pathsOf, toKnobs, toOutline, marginRoom, toStrokes, withMargin, withPaths } from './letter'
import { inHand, ls, useStore, withGlyphEdit } from './store'
import { readSvg, writeSvg } from './svg'
import { tooMany } from './limits'

export type Tool = 'mover' | 'pluma' | 'trazo' | 'rect' | 'elipse' | 'boceto'
export const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
  { id: 'mover', label: 'Mover', key: 'V', hint: 'Elige y arrastra puntos, tiradores y tramos' },
  { id: 'pluma', label: 'Pluma', key: 'P', hint: 'Clic: esquina · arrastrar: curva · clic en el primer punto cierra · clic en un tramo añade un punto' },
  { id: 'trazo', label: 'Trazo', key: 'B', hint: 'Dibuja el esqueleto; el grosor lo ponen las perillas · Esc o ↵ termina' },
  { id: 'rect', label: 'Rectángulo', key: 'R', hint: 'Arrastra · ⇧ cuadrado · ⌥ desde el centro' },
  { id: 'elipse', label: 'Elipse', key: 'O', hint: 'Arrastra · ⇧ círculo · ⌥ desde el centro' },
]
/** The path under the pen: it joins the project when it ends. `from`: the stroke it goes on from. */
export type Draft = { kind: 'trazo' | 'contorno'; nodes: PenNode[]; from?: number; ws?: number[]; ends?: [StrokeEnd, StrokeEnd] }

type DrawState = {
  tool: Tool
  sel: ReadonlySet<string>
  /** nodes made corners by hand whose handles still line up */
  loose: ReadonlySet<string>
  draft: Draft | null
  guides: (Guide & { to: Pt })[]
  /** a letter being started from nothing in this grade; the project keeps it as it was until something is drawn */
  fresh: 'trazo' | 'contorno' | null
  /** outline points in front on a letter without retouches yet */
  touching: boolean
  /** node of the library's skeleton in hand, "stroke:node" */
  bone: string | null
  knobs: boolean
  weights: boolean
  /** the letter as it goes out, behind the one being drawn */
  skin: boolean
  note: string | null
}
const NONE: ReadonlySet<string> = new Set()
export const useDraw = create<DrawState>()(() => ({
  tool: 'mover', sel: NONE, loose: NONE, draft: null, guides: [], fresh: null, touching: false, bone: null, note: null,
  knobs: ls.get('fontlab:guide:knobs', true), weights: ls.get('fontlab:guide:weights', false), skin: ls.get('fontlab:guide:skin', true),
}))
const D = useDraw, S = useStore
D.subscribe((s, was) => {
  if (s.knobs !== was.knobs) ls.set('fontlab:guide:knobs', s.knobs)
  if (s.weights !== was.weights) ls.set('fontlab:guide:weights', s.weights)
  if (s.skin !== was.skin) ls.set('fontlab:guide:skin', s.skin)
})
// another letter, mode or project starts clean; what was under the pen is kept in the letter it belongs to
inHand.add(() => endDraft())
S.subscribe((s, was) => {
  if (s.mode !== was.mode && was.mode === 'glyph') endDraft(false, was.glyph)
  if (s.glyph === was.glyph && s.project.id === was.project.id) return
  if (D.getState().draft && s.project === was.project) endDraft(false, was.glyph)
  D.setState({ sel: NONE, loose: NONE, draft: null, guides: [], fresh: null, touching: false, bone: null, note: null })
})

let noteTimer: ReturnType<typeof setTimeout> | undefined
const say = (note: string) => {
  clearTimeout(noteTimer)
  if (D.getState().note !== note) D.setState({ note })
  noteTimer = setTimeout(() => D.setState({ note: null }), 5000)
}
/** Says what an edit did, with a way back while it is still the last one. */
export const undoable = (text: string) => {
  const { project } = S.getState()
  S.getState().toast({ text, action: { label: 'Deshacer', can: () => S.getState().project === project, run: () => S.getState().undo() } })
  const { toasts } = S.getState(), { id } = toasts[toasts.length - 1]
  const stop = S.subscribe((s) => { if (s.project !== project || !s.toasts.some((t) => t.id === id)) stop(), s.dismissToast(id) })
}

const letters = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
/** The letter in hand. */
export const letter = (name = S.getState().glyph) => {
  const { project: p, location, target } = S.getState(), e = p.glyphEdits[name]
  const at = masterAt(p, location), where: Where = { master: target === 'all' ? 'all' : (at ?? nearestMaster(p, location)).id, params: paramsAt(p, location) }
  return { p, name, e, grade: gradeOf(e), where, inFont: glyphSet(p).has.has(name) }
}
/** An outline is drawn on a master: go to the nearest one, and say it, unless the change is for all of them. */
export const stand = (): Where => {
  const { p, where } = letter()
  if (where.master === 'all') return where
  const { location, target } = S.getState(), m = p.masters.find((x) => x.id === where.master)!
  const away = !masterAt(p, location)
  if (away || target !== m.id) S.setState({ target: m.id, ...(away ? { location: { ...location, ...m.location } } : {}) })
  if (away) say(`Dibujas en ${m.name}, el peso maestro más cercano. Los intermedios salen solos.`)
  return { master: m.id, params: paramsOf(p, m) }
}
/** Whether an edit on this letter writes a master (then the view has to stand on it). */
export const onMaster = (structural = false) => { const { grade } = letter(); return grade === 'contorno' || (structural && grade !== 'trazo') }

type Change = { structural?: boolean; transient?: boolean; where?: Where; sel?: Iterable<string> }
/** Run `op` on the letter's paths and store the result; the first structural change of a knob letter makes it an outline and says so. */
export const change = (label: string, op: Op, { structural = false, transient, where, sel }: Change = {}) => {
  const { name, grade, inFont } = letter(), w = where ?? (onMaster(structural) ? stand() : letter().where), before = S.getState().project
  const over = !S.getState().gestureStart && (grade === 'retoque') && isPaused(before, w.params, name)
  if (!S.getState().edit(`${name}: ${label}`, (base) => withGlyphEdit(base, name, edited(base, name, w, op, structural)), { transient })) return
  // a retouch asleep belongs to other points: starting a new one takes its place, and that is said
  if (over && !structural) say('El retoque que estaba en pausa se reemplaza por este. Deshacer lo recupera.')
  if (structural) D.setState({ sel: new Set(sel ?? []), loose: NONE })
  if (structural && !transient) announce(name, grade, inFont, before)
}
const announce = (name: string, was: Grade, inFont: boolean, before: Project) => {
  const now = letter(name)
  if (now.p === before) return
  if (now.grade === 'contorno' && was !== 'contorno' && inFont) undoable(`«${name}» tiene ahora contorno propio: las perillas de forma ya no la cambian.`)
  if (was === 'trazo' && now.grade === 'perillas') undoable(now.inFont ? `Sin trazos propios, «${name}» vuelve a las perillas.` : `«${name}» queda sin dibujar.`)
  if (was === 'contorno' && now.grade === 'perillas') undoable(`«${name}» queda sin dibujar.`)
}

/** Why the letter cannot take that many more contours, counted before any is worked on. */
const crowded = (more: Path[]) => {
  const { name } = letter(), all = [...current(), ...more], why = tooMany(all.length, L.contours, 'contornos') ?? tooMany(all.reduce((n, q) => n + read(q).pts.length, 0), L.points, 'puntos')
  return why && `«${name}» ${why}.`
}
const refused = (what: string, why: string) => S.getState().toast({ text: `${what}: ${why}`, tone: 'error' })
/** Add lines to the letter; they end up selected. False when they do not fit. */
export const addPaths = (label: string, kind: 'trazo' | 'contorno', more: Path[] | ((master: string) => Path[])) => {
  const { name, grade, inFont } = letter(), { fresh } = D.getState(), before = S.getState().project, what = label === 'pegar' ? 'No se pegó' : 'No se dibujó'
  const full = kind === 'contorno' && Array.isArray(more) && crowded(more)
  if (full) return refused(what, full), false
  const skeleton = kind === 'trazo' && (grade === 'trazo' || !inFont || !!fresh), where = skeleton ? letter().where : stand()
  if (!S.getState().edit(`${name}: ${label}`, (base) => withGlyphEdit(base, name, withPaths(base, name, where, kind, more, !!fresh)), { refused: what })) return false
  const paths = current(), n = kind === 'trazo' && skeleton && Array.isArray(more) ? more.length : Math.max(1, paths.length - (grade === 'perillas' && !inFont ? 0 : pathsOf(before, where.params, name).length))
  D.setState({ fresh: null, loose: NONE, sel: new Set(paths.slice(-n).flatMap((_, i) => wholePath(paths, paths.length - n + i))) })
  announce(name, grade, inFont && !fresh, before)
  return true
}

/** The paths on screen now. */
export const current = () => { const { p, where, name } = letter(), { location } = S.getState(); return D.getState().fresh ? [] : pathsOf(p, where.master === 'all' ? where.params : paramsAt(p, location), name) }

// ---- grades ------------------------------------------------------------------------------

export const GRADES: { id: Grade; label: string; hint: string }[] = [
  { id: 'perillas', label: 'Perillas', hint: 'La letra sale de las perillas y las sigue en todo. Arrastra un punto para retocarla.' },
  { id: 'retoque', label: 'Retoque', hint: 'Mueves puntos sobre la letra; sigue a las perillas en todos los pesos.' },
  { id: 'trazo', label: 'Trazo', hint: 'Tu esqueleto; el grosor y los remates los ponen las perillas en cada peso.' },
  { id: 'contorno', label: 'Contorno', hint: 'Tu dibujo exacto, uno por peso maestro. Solo le llegan la inclinación y el espaciado.' },
]
const lost = (e: GlyphEdit | undefined, masters: number) =>
  e?.drawing?.kind === 'outline' ? `se quita su contorno (${letters(masters, 'dibujo', 'dibujos')}, uno por peso)`
  : e?.drawing ? `se ${e.drawing.strokes.length === 1 ? 'quita su trazo' : `quitan sus ${e.drawing.strokes.length} trazos`}`
  : e?.retouch ? `se ${e.retouch.moves.length === 1 ? 'quita 1 punto retocado' : `quitan ${e.retouch.moves.length} puntos retocados`}` : ''

export const setGrade = (to: Grade) => {
  const { p, name, e, grade, where, inFont } = letter()
  if (!glyphDef(name, p)) return
  endDraft()
  const store = (label: string, next: GlyphEdit) => S.getState().edit(`${name}: ${label}`, (base) => withGlyphEdit(base, name, next))
  D.setState({ sel: NONE, loose: NONE, fresh: null, touching: to === 'retoque' })
  if (to === grade && inFont) return
  const gone = lost(e, p.masters.length)
  if (to === 'perillas' || to === 'retoque') {
    if (p.blank && !p.blank.kept.includes(name)) S.getState().edit(`${name}: conservar`, (base) => ({ ...withGlyphEdit(base, name, toKnobs(e)), blank: { kept: [...base.blank!.kept, name] } }))
    else if (gone) store('volver a las perillas', toKnobs(e))
    if (gone && !(grade === 'retoque' && to === 'retoque')) undoable(`«${name}» vuelve a las perillas: ${gone}.`)
    return
  }
  if (!inFont) return D.setState({ fresh: to, tool: to === 'trazo' ? 'trazo' : 'pluma' })
  if (to === 'contorno') {
    stand()
    store('convertir en contorno', toOutline(p, name))
    return undoable(`«${name}» tiene contorno propio, igual a como se veía${grade === 'trazo' ? ' con sus trazos' : ''}.`)
  }
  const strokes = toStrokes(p, where.params, name)
  if (!strokes) return D.setState({ fresh: 'trazo', tool: 'trazo' }), say('Esta letra no nace de un esqueleto: dibuja el tuyo sobre la guía.')
  store('convertir en trazo', strokes)
  undoable(gone ? `«${name}» tiene trazos propios, sacados de las perillas: ${gone}.` : `«${name}» tiene trazos propios. Otros pesos pueden cambiar un poco.`)
}

/** Takes a remark to its point (or to the two ends of its segment), on a weight where it happens. */
export const showLint = (l: DrawingLint) => {
  const { p, where } = letter(), id = l.masters?.includes(where.master) ? where.master : l.masters?.[0], m = p.masters.find((x) => x.id === id)
  if (m) S.setState({ target: m.id, location: { ...S.getState().location, ...m.location } })
  S.setState({ mode: 'glyph' })
  setTool('mover')
  const pi = l.contour ?? -1, path = current()[pi], n = l.seg ?? 0
  if (!path?.segs[n]) return
  const { nodes } = read(path)
  select((l.id === 'kink' ? [n] : [n, (n + 1) % nodes.length]).map((k) => keyOf(pi, nodes[k].i)))
}

// ---- pen ---------------------------------------------------------------------------------

export const setTool = (tool: Tool) => {
  if (D.getState().tool !== tool) endDraft()
  D.setState({ tool, guides: [], ...(tool === 'mover' ? {} : { sel: NONE }) })
}
/** What the pen draws in this letter. */
export const penKind = (tool: Tool): 'trazo' | 'contorno' => { const { grade } = letter(), { fresh } = D.getState(); return tool === 'trazo' || (grade === 'trazo' && !fresh) || fresh === 'trazo' ? 'trazo' : 'contorno' }

/** Said before the pen goes down, not after a stroke is drawn. */
export const strokesFull = (kind: Draft['kind']) => {
  const { name, grade, e } = letter(), full = kind === 'trazo' && grade === 'trazo' && e?.drawing?.kind === 'strokes' && e.drawing.strokes.length >= L.strokes
  if (full) refused('No se dibuja', `«${name}» ya tiene ${L.strokes} trazos, el máximo.`)
  return full
}
/** Go on drawing a stroke from one of its ends. */
export const takeUp = (pi: number, n: number) => {
  const q = current()[pi], path = n === 0 ? reversed(q) : q
  D.setState({ draft: { kind: 'trazo', nodes: penNodes(path), from: pi, ws: path.ws, ends: path.ends }, sel: NONE })
}
/** End the path under the pen. A contour closes by itself; what is not a path yet is dropped. */
export function endDraft(closed = false, name?: string) {
  const { draft } = D.getState()
  if (!draft) return
  D.setState({ draft: null, guides: [] })
  const loop = closed || draft.kind === 'contorno', { nodes, from } = draft
  if (loop && nodes.length < 3 && !nodes.some((q) => q.in || q.out)) return
  const path = penPath(nodes, loop)
  if (!path) return
  const ws = draft.ws && nodes.map((_, i) => draft.ws![i] ?? 1), q: Path = { ...path, ...(ws && { ws }), ...(draft.ends && !loop && { ends: draft.ends }) }
  const back = S.getState().glyph
  // leaving a letter with the pen down: its path still belongs to it
  const goOn: Op = (ps) => ps.map((x, i) => (i === from ? q : x))
  if (name && name !== back) {
    const { where } = letter(name), fresh = !!D.getState().fresh
    return void S.getState().edit(`${name}: ${from !== undefined ? 'seguir un trazo' : 'dibujar'}`, (base) => withGlyphEdit(base, name, from !== undefined ? edited(base, name, where, goOn, true) : withPaths(base, name, where, draft.kind, [q], fresh)))
  }
  if (from !== undefined) return change('seguir un trazo', goOn, { structural: true, sel: [] })
  addPaths(draft.kind === 'trazo' ? 'dibujar un trazo' : 'dibujar un contorno', draft.kind, [q])
}
export const dropNode = () => {
  const { draft } = D.getState()
  if (draft) D.setState({ draft: draft.nodes.length > 1 ? { ...draft, nodes: draft.nodes.slice(0, -1) } : null })
}

// ---- the selection -----------------------------------------------------------------------

export const select = (keys: Iterable<string>) => D.setState({ sel: new Set(keys), bone: null })
export const selectAll = () => select(everyNode(current()))
/** Next (or previous) node, contour after contour. */
export const step = (dir: 1 | -1) => {
  const all = everyNode(current()), { sel } = D.getState(), i = all.findIndex((k) => sel.has(k))
  if (all.length) select([all[(i < 0 ? (dir > 0 ? 0 : -1) : i + dir + all.length) % all.length] ?? all[all.length - 1]])
}

export const nudge = (d: Pt, transient: boolean) => {
  const { sel, loose } = D.getState()
  if (sel.size) change('mover puntos', (ps) => move(ps, sel, d, { loose }), { transient })
}
/** Move a node of the library's skeleton (it stays with the knobs, on every weight). */
export const moveBone = (key: string, d: Pt, transient: boolean) => {
  const { name, where, e } = letter(), [stroke, node] = parseKey(key), tan = Math.tan((applyDeltas(where.params, e?.paramDeltas).slant * Math.PI) / 180)
  S.getState().setGlyphEdit(name, (x) => {
    const was = x.nudges?.find((n) => n.stroke === stroke && n.node === node)
    return { ...x, nudges: [...(x.nudges ?? []).filter((n) => n !== was), { stroke, node, dx: Math.round((was?.dx ?? 0) + d.x - d.y * tan), dy: Math.round((was?.dy ?? 0) + d.y) }] }
  }, `${name}: mover nodo`, transient)
}
export const erase = () => {
  const { sel } = D.getState(), ps = current()
  if (nodesIn(ps, sel).length) change(removeSelected(ps, sel).length < ps.length ? 'borrar' : 'borrar puntos', (q) => removeSelected(q, sel), { structural: true })
}
export const addNode = (pi: number, si: number, t: number) => {
  const q = insertNode(current()[pi], si, t)
  change('añadir un punto', (ps) => ps.map((x, i) => (i === pi ? insertNode(x, si, t) : x)), { structural: true, sel: [keyOf(pi, read(q).nodes[si + 1].i)] })
}
/** Corner or smooth. A corner whose handles line up only comes loose: it breaks when one of them moves. */
export const setSmooth = (on: boolean) => {
  const { sel, loose } = D.getState(), ps = current(), nodes = nodesIn(ps, sel), keys = nodes.map(([pi, n]) => keyOf(pi, read(ps[pi]).nodes[n].i))
  if (!on) return D.setState({ loose: new Set([...loose, ...keys]) })
  D.setState({ loose: new Set([...loose].filter((k) => !keys.includes(k))) })
  const rough = nodes.filter(([pi, n]) => !isSmoothAt(ps[pi], n, 0.5))
  if (!rough.length) return
  const run: Op = (q) => q.map((x, pi) => rough.filter(([i]) => i === pi).reduce((y, [, n]) => smooth(y, n), x)), after = run(ps, '')
  const structural = after.some((x, i) => x.segs.some((s, k) => s.kind !== ps[i].segs[k].kind))
  change('suavizar', run, { structural, sel: nodes.map(([pi, n]) => keyOf(pi, read(after[pi]).nodes[n].i)) })
}
export const isSmoothSel = (ps: Path[], nodes = nodesIn(ps, D.getState().sel)) => { const { loose } = D.getState(); return nodes.every(([pi, n]) => isSmoothAt(ps[pi], n) && !loose.has(keyOf(pi, read(ps[pi]).nodes[n].i))) }
export const setKind = (kind: 'L' | 'C') => {
  const { sel } = D.getState(), ps = current(), segs = segsIn(ps, sel).filter(([pi, si]) => ps[pi].segs[si].kind !== kind), nodes = nodesIn(ps, sel)
  if (!segs.length) return
  const run: Op = (q) => q.map((x, pi) => segs.filter(([i]) => i === pi).reduce((y, [, si]) => setSeg(y, si, kind), x)), after = run(ps, '')
  change(kind === 'L' ? 'enderezar' : 'curvar', run, { structural: true, sel: nodes.map(([pi, n]) => keyOf(pi, read(after[pi]).nodes[n].i)) })
}
/** The paths a whole-path action takes: the selected ones, or all. */
const chosen = (ps: Path[]) => { const { sel } = D.getState(); return sel.size ? pathsIn(sel) : new Set(ps.map((_, i) => i)) }
export const mirror = (way: 'h' | 'v') => {
  const which = chosen(current())
  change(way === 'h' ? 'voltear en horizontal' : 'voltear en vertical', (ps) => flip(ps, which, way, !!ps[0]?.closed && letter().grade !== 'trazo'), { structural: true })
  select([...which].flatMap((pi) => wholePath(current(), pi)))
}
export const turn = () => {
  const which = chosen(current())
  change('invertir la dirección', (ps) => ps.map((q, i) => (which.has(i) ? reversed(q) : q)), { structural: true })
  select([...which].flatMap((pi) => wholePath(current(), pi)))
}

/** The pen's multiplier at the selected nodes of a skeleton. */
export const setThickness = (w: number, transient?: boolean, sel = D.getState().sel) => {
  const v = Math.round(Math.min(4, Math.max(0.1, w)) * 100) / 100
  change(`grosor ×${v}`, (ps) => ps.map((q, pi) => {
    const { nodes } = read(q)
    return nodes.some((n) => sel.has(keyOf(pi, n.i))) ? { ...q, ws: nodes.map((n, k) => (sel.has(keyOf(pi, n.i)) ? v : q.ws?.[k] ?? 1)) } : q
  }), { transient })
}
export const setEnd = (pi: number, which: 0 | 1, end: StrokeEnd) =>
  change('extremo del trazo', (ps) => ps.map((q, i) => { const e = q.ends ?? ['auto', 'auto']; return i === pi ? { ...q, ends: which ? [e[0], end] : [end, e[1]] } : q }))

export const setMargin = (side: 'left' | 'right' | 'advance', by: number, transient?: boolean, where?: Where) => {
  const { name, grade } = letter(), w = where ?? (onMaster() ? stand() : letter().where), [lo, hi] = marginRoom(S.getState().gestureStart ?? S.getState().project, name, w, side)
  if (by < lo) say(grade === 'contorno' ? 'El avance no baja de 0.' : 'La letra no puede quedar más estrecha.')
  if (by > hi) say(grade === 'contorno' ? `El avance llega hasta ${L.advance[1]}.` : `Los márgenes llegan hasta ${L.side[1]}.`)
  S.getState().edit(`${name}: ${side === 'left' ? 'margen izquierdo' : side === 'right' ? 'margen derecho' : 'avance'}`, (base) => withGlyphEdit(base, name, withMargin(base, name, w, side, by)), { transient })
}

// ---- clipboard ---------------------------------------------------------------------------

const MIME = 'application/x-font-lab-paths'
type Clip = { kind: 'trazo' | 'contorno'; paths: Path[]; masters?: Record<string, Path[]> }
/** The selected paths (or all): for this lab with every master's drawing, and as SVG for any other program. */
export const copyPaths = (data: DataTransfer) => {
  const ps = current(), which = chosen(ps), { p, name, grade } = letter(), take = (q: Path[]) => q.filter((_, i) => which.has(i)), paths = take(ps)
  if (!paths.length) return false
  const clip: Clip = { kind: grade === 'trazo' ? 'trazo' : 'contorno', paths, ...(grade !== 'trazo' && { masters: Object.fromEntries(p.masters.map((m) => [m.id, take(pathsOf(p, paramsOf(p, m), name))])) }) }
  data.setData(MIME, JSON.stringify(clip))
  data.setData('text/plain', writeSvg(paths))
  return true
}
export const pastePaths = (data: DataTransfer) => {
  const own = data.getData(MIME)
  if (own) {
    const { kind, paths, masters } = JSON.parse(own) as Clip
    // a weight the other project does not have takes the drawing that was in view
    return addPaths('pegar', kind, kind === 'trazo' ? paths : (id) => (masters?.[id]?.length === paths.length ? masters[id] : paths)), true
  }
  const text = data.getData('image/svg+xml') || data.getData('text/plain')
  if (!text) return false
  const long = text.length > L.path && /<svg[\s>]|<path[\s>]|^\s*m[\s\d.+-]/i.test(text.slice(0, 5000)) && (text.length > 4_000_000 || /\sd\s*=\s*["'][^"']{120000}/i.test(text) || !text.includes('<'))
  if (long) return refused('No se pegó', 'el dibujo tiene demasiado detalle. Simplifícalo antes de copiarlo.'), true
  try {
    const { p, where } = letter(), cap = (p.masters.find((m) => m.id === where.master)?.params ?? where.params).capHeight, got = readSvg(text, cap, 60)
    if (!got) return false
    if (addPaths('pegar', 'contorno', got.paths) && got.fitted) say('Pegado de pie sobre la línea base y a la altura de las mayúsculas.')
  } catch (e) {
    console.warn('[font-lab] paste', e)
    refused('No se pegó', 'el laboratorio no sabe leer ese dibujo. Prueba a copiarlo como trazados, sin textos ni efectos.')
  }
  return true
}

export { parseKey }
