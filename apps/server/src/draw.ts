import {
  allDefs, bare, buildMaster, completionPatches, contourArea, drawnNames, contourPoints, contourToSvgPath, contoursToSvgPath, defaultMaster, frameOf, glyphCodepoints, isEmptyDrawing, isSmooth, letterProblem, lintGlyph, mapContour, mapPoints, norm, outlineOf, paramsOf,
  parsePath, pathContours, penThickness, timesOf, pointRole, projectDef, resolve, retouchBase, sideBearing, signature, skewX, sub, tidyOutline,
  type Completion, type CompletionGroup, type Contour, type Drawing, type DrawnStroke, type GlyphCategory, type GlyphDef, type Master, type Outline, type OwnGlyph, type Pt, type Project, type Retouch, type Stroke,
} from '@lab/engine'
import { badRequest } from './errors'
import { applyPatch, type ProposalPatch } from './patch'
import { renderPng } from './ir'
import { guides, svgPng } from './render'
import type { ToolInput } from './specs'
import { applyDeltas, type Params } from '@lab/engine'

export const defOf = (p: Project, name: string): GlyphDef => {
  const def = allDefs(p).find((d) => d.name === name)
  if (!def) throw badRequest(`glyph "${name}" is not in this typeface (get_project lists its glyphs; add_glyph adds one)`)
  return def
}
export const masterOf = (p: Project, id?: string): Master => {
  const m = id ? p.masters.find((x) => x.id === id) : defaultMaster(p)
  if (!m) throw badRequest(`unknown master "${id}" (have: ${p.masters.map((x) => x.id).join(', ')})`)
  return m
}
const isLow = (c: GlyphCategory) => c === 'lower'
const round = (v: number) => Math.round(v * 10) / 10
const problem = (e: unknown) => (e instanceof Error ? e.message : String(e))
const contoursIn = (d: string, where: string): Contour[] => {
  try {
    return pathContours(d)
  } catch (e) {
    throw badRequest(`${where}: ${problem(e)}`)
  }
}

// ---- reading -----------------------------------------------------------------------------

/** An engine stroke as one the designer could have drawn: its centre line and the pen multiplier of each node. */
const asDrawn = (s: Stroke, q: Params): DrawnStroke => {
  const pen = resolve(q).pen, lean = skewX(q.slant), n = s.nodes.length
  const at = (v: Pt) => { const k = lean(v); return `${round(k.x)} ${round(k.y)}` }
  const d = s.segs.map((g, i) => (g.kind === 'L' ? `L${at(s.nodes[(i + 1) % n].p)}` : `C${at(g.c1)} ${at(g.c2)} ${at(s.nodes[(i + 1) % n].p)}`)).join('')
  const ws = s.nodes.map((node, i) => {
    const g = s.segs[Math.min(i, s.segs.length - 1)], from = i < s.segs.length ? node.p : s.nodes[i - 1].p, to = g.kind === 'C' && i < s.segs.length ? g.c1 : s.nodes[(i + 1) % n]?.p ?? node.p
    return Math.round((node.w ? node.w / penThickness(pen, norm(sub(i < s.segs.length ? to : node.p, from))) * (node.ws ?? 1) : timesOf(s, i, pen)) * 100) / 100
  })
  return { d: `M${at(s.nodes[0].p)}${d}${s.closed ? 'Z' : ''}`, ...(ws.some((w) => w !== 1) && { ws }) }
}

const refsFor = (c: GlyphCategory) => (isLow(c) ? ['n', 'o'] : ['H', 'O'])

/** The letter large, with its points and the lines it stands on, between its two control letters. */
const outlineSvg = (p: Project, m: Master, def: GlyphDef, cs: Contour[], adv: number) => {
  const q = paramsOf(p, m), [left, right] = refsFor(def.category).map((n) => buildMaster(guides(p), m, new Set([n]))[0])
  const lines: [string, number][] = [['ascender', q.ascender], ['cap height', q.capHeight], ['x-height', q.xHeight], ['baseline', 0], ['descender', q.descender]]
  const pts = cs.map(contourPoints), ys = pts.flat().map((v) => v.y), hi = Math.max(q.ascender, q.capHeight, ...ys) + 60, lo = Math.min(q.descender, ...ys) - 40
  const x0 = 130 + (left?.advance ?? 0), width = Math.ceil(x0 + adv + (right?.advance ?? 0) + 60), k = Math.min(1.1, 1500 / width), labelled = pts.flat().length <= 90
  const X = (v: number) => (v * k).toFixed(1), Y = (v: number) => ((hi - v) * k).toFixed(1)
  const shape = (c: Contour[], x: number, fill: string) => `<path fill="${fill}" transform="matrix(${k} 0 0 ${-k} ${X(x)} ${Y(0)})" d="${contoursToSvgPath(c)}"/>`
  const marks = cs.flatMap((c, ci) => pts[ci].map((v, i) => {
    const { seg, role } = pointRole(c, i), g = c[seg], x = X(x0 + v.x), y = Y(v.y)
    if (role && g.kind === 'C') { const on = role === 1 ? g.p0 : g.p1; return `<path d="M${X(x0 + on.x)} ${Y(on.y)}L${x} ${y}" stroke="#2f6fed" stroke-width="1"/><circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#2f6fed"/>` }
    const label = labelled ? `<text x="${Number(x) + 7}" y="${Number(y) - 5}" font-size="12" fill="#c0261c">${ci}:${i}</text>` : ''
    return `${isSmooth(c, seg) ? `<circle cx="${x}" cy="${y}" r="4.5" fill="#c0261c"/>` : `<rect x="${Number(x) - 4}" y="${Number(y) - 4}" width="8" height="8" fill="#c0261c"/>`}${label}`
  })).join('')
  const rules = lines.map(([name, y]) => `<path d="M0 ${Y(y)}H${X(width)}" stroke="#bbb" stroke-dasharray="5 4"/><text x="4" y="${Number(Y(y)) - 4}" font-size="12" fill="#777">${name} ${Math.round(y)}</text>`).join('')
  const sides = [0, adv].map((x) => `<path d="M${X(x0 + x)} 0V${X(hi - lo)}" stroke="#ddd"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(width * k)}" height="${Math.ceil((hi - lo) * k)}" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${rules}${sides}${left ? shape(left.contours, 130, '#d5d5d5') : ''}${right ? shape(right.contours, x0 + adv, '#d5d5d5') : ''}${shape(cs, x0, '#9aa7bd')}${marks}</svg>`
}

/** Path data that rides along for the other masters; past this the caller asks for them one by one. */
const ROOM = 9000
export const readOutline = async (p: Project, { glyph, master }: ToolInput<'get_outline'>) => {
  const def = defOf(p, glyph), m = masterOf(p, master), edit = p.glyphEdits[glyph], dr = isEmptyDrawing(p, glyph) ? undefined : edit?.drawing
  const inFont = !!buildMaster(bare(p), m, new Set([glyph]))[0], o = outlineOf(guides(p), glyph), layer = o.masters[m.id], cs = contoursIn(layer.d, glyph), q = paramsOf(p, m)
  const kind = dr ? (dr.kind === 'outline' ? 'outline' : 'skeleton') : edit?.retouch?.moves.length ? 'retouch' : 'knobs'
  const drawnBase = def.base && p.glyphEdits[def.base]?.drawing ? def.base : undefined
  // as the font builds it: an edit of its own, whatever it holds, takes the place of its base's
  const own = applyDeltas(q, (edit ?? p.glyphEdits[def.base ?? ''])?.paramDeltas)
  const strokes = dr ? (dr.kind === 'strokes' ? dr.strokes : []) : projectDef(guides(p), def, q.mix).draw(resolve(own)).strokes.map((s) => asDrawn(s, own))
  const points = cs.map((c, ci) => contourPoints(c).map((v, i) => { const { seg, role } = pointRole(c, i); return { id: `${ci}:${i}`, x: round(v.x), y: round(v.y), role: role ? 'handle' : isSmooth(c, seg) ? 'smooth' : 'corner' } }))
  const others = p.masters.filter((x) => x.id !== m.id), fits = !master && others.reduce((n, x) => n + o.masters[x.id].d.length, 0) + layer.d.length < ROOM
  const metrics = { xHeight: Math.round(q.xHeight), capHeight: Math.round(q.capHeight), ascender: Math.round(q.ascender), descender: Math.round(q.descender), stem: Math.round(q.weight), slant: q.slant }
  const data = {
    glyph, master: m.id, kind, inFont, metrics, category: def.category, structure: signature(cs),
    masters: Object.fromEntries([m, ...(fits ? others : [])].map((x) => [x.id, { d: o.masters[x.id].d, adv: Math.round(o.masters[x.id].adv) }])),
    points, ...(strokes.length && { strokes }), ...(dr?.kind === 'strokes' && { lsb: dr.lsb, rsb: dr.rsb }), deltas: { lsb: edit?.lsb ?? 0, rsb: edit?.rsb ?? 0 },
  }
  const total = points.flat().length, how = {
    knobs: drawnBase ? `follows the drawing of its base "${drawnBase}"; its marks come from the knobs` : 'made by the knobs',
    retouch: 'made by the knobs, with some points moved by the designer (included here)', skeleton: 'a skeleton of its own: the knobs dress it', outline: 'an outline of its own per master',
  }[kind]
  const text = [
    `${glyph} on ${m.id}: ${how}.${inFont ? '' : ' NOT in the font yet: this is the guide the knobs give.'}`,
    `Lines (font units, y up): ${JSON.stringify(metrics)}. Coordinates are the ones to give back to draw_glyph.${data.deltas.lsb || data.deltas.rsb ? ` The designer's sidebearing deltas (lsb ${data.deltas.lsb}, rsb ${data.deltas.rsb}) are added on top and are not in these numbers.` : ''}`,
    total ? '' : 'Nothing is drawn yet.',
    ...Object.entries(data.masters).map(([id, l]) => (l.d.length > ROOM + 3000 ? `${id}: advance ${l.adv}; its path has ${l.d.length} characters, too many to redraw by hand. Move points with set_glyph_edit retouch, or draw it anew.` : `${id}: ${JSON.stringify(l)}`)),
    others.length && !fits ? `Other masters (ask with "master"): ${others.map((x) => x.id).join(', ')}.` : '',
    strokes.length ? `Skeleton${dr ? '' : ' of the knobs, approximate (terminals and serifs left out)'}: ${JSON.stringify(strokes)}` : '',
    total && total <= 220 ? `Points on ${m.id} (contour:point role x,y; "smooth" and "corner" are on the curve): ${points.flat().map((v) => `${v.id} ${v.role} ${v.x},${v.y}`).join(' · ')}` : total ? `${total} points in ${cs.length} contours: too many to list.` : '',
  ].filter(Boolean).join('\n')
  return { text, data, image: await svgPng(outlineSvg(p, m, def, cs, layer.adv)) }
}

// ---- drawing -----------------------------------------------------------------------------

type DrawInput = Pick<ToolInput<'draw_glyph'>, 'masters' | 'strokes' | 'master' | 'lsb' | 'rsb' | 'like'>
type Shape = { drawing: Drawing; notes: string[] }

const short = (sig: string) => (sig.length > 60 ? `${sig.slice(0, 60)}… (${sig.length})` : sig || 'nothing')

/** The normalised path is longer than what was sent and adds relative steps up: it is measured before anything reads it again. */
const sound = (p: Project, name: string, drawing: Drawing) => {
  const why = letterProblem({ ...p, glyphEdits: { [name]: { drawing } } }, name)
  if (why) throw badRequest(`"${name}": ${why}`)
}

const strokesFrom = (p: Project, name: string, def: Pick<GlyphDef, 'category'>, input: DrawInput): Shape => {
  // the letter keeps its own deltas under the skeleton: it is drawn with them, so it does not move to follow them
  const m = masterOf(p, input.master), q = applyDeltas(paramsOf(p, m), p.glyphEdits[name]?.paramDeltas), side = sideBearing(resolve(q), 'stem', def.category)
  const limp: string[] = []
  const strokes = input.strokes!.map((s, i): DrawnStroke => {
    const [sub, ...more] = (() => { try { return parsePath(s.d) } catch (e) { throw badRequest(`stroke ${i}: ${problem(e)}`) } })()
    if (!sub || more.length) throw badRequest(`stroke ${i} must be exactly one subpath`)
    // a handle on top of its own point leaves the pen without a direction there
    for (const g of sub.segs) if (g.kind === 'C') for (const [on, off] of [[g.p0, g.c1], [g.p1, g.c2]]) if (Math.hypot(on.x - off.x, on.y - off.y) < 1) limp.push(`stroke ${i} at ${round(on.x)},${round(on.y)}`)
    const d = contourToSvgPath(sub.segs)
    return { ...s, d: sub.closed ? d : d.slice(0, -1) }
  })
  return { drawing: { kind: 'strokes', strokes, ref: frameOf(q), lsb: input.lsb ?? side, rsb: input.rsb ?? side }, notes: [`Skeleton drawn on ${m.id}; the other masters take their thickness from the knobs.`, ...(limp.length ? [`WARNING: a handle of no length twists the stroke (${limp.slice(0, 6).join('; ')}): pull it along the direction of the stroke.`] : [])] }
}

/**
 * An outline on every master. A missing one is the letter's own (or `like`'s) weight change carried over: each point moves as far from the
 * drawn master as the same point of that reference does. That only means something when both have the same structure; otherwise it is refused.
 */
const outlineFrom = (p: Project, name: string, input: DrawInput): Shape => {
  const given = input.masters!, unknown = Object.keys(given).filter((id) => !p.masters.some((m) => m.id === id)), have = p.masters.filter((m) => given[m.id]), missing = p.masters.filter((m) => !given[m.id])
  if (unknown.length || !have.length) throw badRequest(`unknown master ${unknown.join(', ')} (have: ${p.masters.map((m) => m.id).join(', ')})`)
  const cs = new Map(have.map((m) => [m.id, contoursIn(given[m.id].d, `master "${m.id}"`)])), sig = signature(cs.get(have[0].id)!)
  const odd = have.find((m) => signature(cs.get(m.id)!) !== sig)
  if (odd) throw badRequest(`"${have[0].id}" and "${odd.id}" differ in structure, so weights cannot interpolate: ${short(sig)} vs ${short(signature(cs.get(odd.id)!))}. Use the same commands in the same order on every master.`)
  if (!sig) throw badRequest('the path draws nothing')
  const source = input.like ?? name, ref = outlineOf(guides(p), defOf(p, source).name), refOf = (m: Master) => contoursIn(ref.masters[m.id].d, source), same = signature(refOf(have[0])) === sig, notes: string[] = []
  const far = (a: Master, b: Master) => p.axes.reduce((d, x) => d + Math.abs(a.location[x.tag] - b.location[x.tag]) / Math.max(1, x.max - x.min), 0)
  const layers = new Map(have.map((m) => [m.id, { cs: cs.get(m.id)!, adv: given[m.id].adv }]))
  if (missing.length && !same)
    throw badRequest(`"${name}" is drawn on ${have.map((m) => m.id).join(', ')} and there is no sound way to work out ${missing.map((m) => m.id).join(', ')}: its structure (${short(sig)}) is not that of "${source}" (${short(signature(refOf(have[0])))}), so nothing tells how each point gains weight. Send a path for every master with the same commands in the same order; or start from a letter with get_outline, keep its structure and pass "like"; or draw it as "strokes", where the weights come by themselves.`)
  for (const m of missing) {
    const from = [...have].sort((a, b) => far(a, m) - far(b, m))[0], A = refOf(from).map(contourPoints), B = refOf(m).map(contourPoints), base = cs.get(from.id)!
    const moved = mapPoints(base, (c, i, v) => ({ x: v.x + B[c][i].x - A[c][i].x, y: v.y + B[c][i].y - A[c][i].y }))
    const folded = moved.findIndex((c, i) => contourArea(c) * contourArea(base[i]) <= 0)
    if (folded >= 0) throw badRequest(`working out "${m.id}" from "${from.id}" folds contour ${folded} over itself: the letter is too far from "${source}". Send a path for every master.`)
    layers.set(m.id, { cs: moved, adv: Math.max(0, given[from.id].adv + ref.masters[m.id].adv - ref.masters[from.id].adv) })
    notes.push(`${m.id} worked out from ${from.id}: every point gains what the same point of "${source}" gains. Look at it closely.`)
  }
  const outline: Outline = { kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => { const l = layers.get(m.id)!, q = paramsOf(p, m); return [m.id, { d: contoursToSvgPath(l.cs), adv: Math.round(l.adv), ...(q.slant && { slant: q.slant }), spacing: q.spacing }] })) }
  sound(p, name, outline)
  // the letter's own contours already turn the right way: overlapping parts are not holes
  const kept = same && refOf(have[0]).every((c, i) => contourArea(c) * contourArea(cs.get(have[0].id)![i]) > 0)
  return { drawing: kept ? outline : tidyOutline(outline), notes }
}

export const shapeFrom = (p: Project, name: string, def: Pick<GlyphDef, 'category'>, input: DrawInput): Shape => {
  if (!input.masters === !input.strokes) throw badRequest('send either "masters" (an outline) or "strokes" (a skeleton)')
  if (def.category === 'space' || name === '.notdef') throw badRequest(`"${name}" is not a letter to draw`)
  if (!input.strokes) return outlineFrom(p, name, input)
  const shape = strokesFrom(p, name, def, input)
  sound(p, name, shape.drawing)
  return shape
}

/** Glyphs side by side as one outline: where an alternate or a ligature starts. */
const joined = (p: Project, names: string[]): Outline => {
  const parts = names.map((n) => outlineOf(guides(p), defOf(p, n).name))
  return {
    kind: 'outline',
    masters: Object.fromEntries(p.masters.map((m) => {
      let x = 0
      const cs = parts.flatMap((o) => { const l = o.masters[m.id], at = x; x += l.adv; return pathContours(l.d).map((c) => mapContour(c, (v) => ({ x: v.x + at, y: v.y }))) })
      return [m.id, { ...parts[0].masters[m.id], d: contoursToSvgPath(cs), adv: x }]
    })),
  }
}

export const ownGlyph = (p: Project, input: ToolInput<'add_glyph'>): Shape & { own: OwnGlyph } => {
  const { name, unicode, from } = input, defs = allDefs(p), base = name.split('.')[0], parts = from ?? (defs.some((d) => d.name === base) ? [base] : base.split('_'))
  if (defs.some((d) => d.name === name)) throw badRequest(`"${name}" already exists: change it with draw_glyph`)
  const taken = unicode === undefined ? undefined : defs.find((d) => glyphCodepoints(d).includes(unicode))
  if (taken) throw badRequest(`${String.fromCodePoint(unicode!)} is already "${taken.name}": draw that one with draw_glyph`)
  const kin = defs.find((d) => d.name === parts[0]), like = kin?.category === 'accented' ? defs.find((d) => d.name === kin.base)?.category : kin?.category
  const own: OwnGlyph = { name, ...(unicode !== undefined && { unicode }), category: input.category ?? (like && like !== 'space' && like !== 'accented' ? like : 'symbol') }
  const next: Project = { ...p, extra: [...(p.extra ?? []), own] }
  if (input.masters || input.strokes) return { own, ...shapeFrom(next, name, own, { ...input, like: input.like ?? (parts.length === 1 && kin ? kin.name : undefined) }) }
  const lost = parts.filter((n) => !defs.some((d) => d.name === n))
  if (lost.length) throw badRequest(`"${name}" has nothing to start from (no glyph ${lost.join(', ')}): send a drawing, or "from" with the glyphs to copy`)
  return { own, drawing: joined(p, parts), notes: [`A copy of ${parts.join(' + ')} to start from: read it with get_outline once accepted, or propose it again with its own drawing.`] }
}

/** Points moved from where they are now, on top of the retouch there is. */
export const retouchFrom = (p: Project, name: string, moves: Retouch['moves']): Retouch => {
  if (p.glyphEdits[name]?.drawing?.kind === 'outline') throw badRequest(`"${name}" has an outline of its own: move its points with draw_glyph`)
  const g = buildMaster(guides(p), defaultMaster(p), new Set([name]))[0], { sig, points } = retouchBase(g?.contours ?? []), had = p.glyphEdits[name]?.retouch
  const stray = moves.find(([c, i]) => !points[c]?.[i])
  if (stray) throw badRequest(`"${name}" has no point ${stray[0]}:${stray[1]} (get_outline lists them)`)
  const sum = new Map<string, Retouch['moves'][number]>()
  for (const [c, i, dx, dy] of [...(had?.sig === sig ? had.moves : []), ...moves]) {
    const was = sum.get(`${c}:${i}`)
    sum.set(`${c}:${i}`, [c, i, (was?.[2] ?? 0) + dx, (was?.[3] ?? 0) + dy])
  }
  return { sig, moves: [...sum.values()].filter(([, , dx, dy]) => dx || dy) }
}

// ---- looking -----------------------------------------------------------------------------

const MARKED = 14
/** The project with the patch on: the letter in context on every master, and what a proof would mark. */
export const proof = async (p: Project, patch: ProposalPatch, name: string) => {
  const next = applyPatch(p, patch), def = defOf(next, name), [u] = glyphCodepoints(def), x = u === undefined ? `/${name} ` : String.fromCodePoint(u)
  const around = isLow(def.category) || def.category === 'accented' ? `nn${x}nnoo${x}oo` : def.category === 'upper' ? `HH${x}HHOO${x}OO` : def.category === 'figure' ? `00${x}00HH${x}HH` : `nn${x}nnHH${x}HH`
  const image = await renderPng(next, { text: around, size: 150, maxWidth: 1500, rows: next.masters.map((m) => ({ label: m.name, params: paramsOf(next, m) })) })
  const lint = lintGlyph(next, name), all = (ms?: string[]) => (!ms || ms.length === next.masters.length ? '' : ` [${ms.join(', ')}]`)
  const lines = lint.length
    ? [`Marked on the proof (${lint.length}):`, ...lint.slice(0, MARKED).map((l) => `- ${l.severity === 'error' ? 'ERROR ' : ''}${l.id}${l.contour === undefined ? '' : ` ${l.contour}/${l.seg}`}${all(l.masters)}: ${l.detail}`), ...(lint.length > MARKED ? [`… and ${lint.length - MARKED} more`] : [])]
    : [next.glyphEdits[name]?.drawing?.kind === 'strokes' ? 'Nothing marked on stems, overshoot or height. The points of a skeleton are not checked: judge its joins and curves on the image.' : 'Nothing marked on the proof: no kinks, missing extremes, crossings, stray stems or overshoot.']
  return { image, lint, text: lines.join('\n') }
}

// ---- completing the alphabet -------------------------------------------------------------

const KEYS = ['n', 'o', 'H', 'O'], SHOWN: GlyphCategory[] = ['lower', 'upper', 'figure']
const INKS = { dibujada: '#1452cc', partes: '#111', perillas: '#9a9a9a' }

/** Every letter and figure on every master, painted by where it comes from. */
const completionSheet = (p: Project, next: Project, c: Completion) => {
  const from = new Map(c.letters.map((l) => [l.name, l.how])), drawn = new Set(drawnNames(p)), S = 0.085, W = 1560, LINE = 112
  const sets = SHOWN.map((k) => allDefs(next).filter((d) => d.category === k && !d.base).map((d) => d.name)), out: string[] = []
  let y = 34, x = 16
  const label = (s: string, at: number, fill: string) => `<text x="${at}" y="24" font-size="14" fill="${fill}">${s}</text>`
  const legend = [label('azul: dibujada', 16, INKS.dibujada), label('negro: hecha con partes', 130, INKS.partes), label('gris: de las perillas', 310, '#777')]
  for (const m of next.masters) {
    y += 22
    out.push(`<text x="16" y="${y}" font-size="13" fill="#888">${m.name.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`)}</text>`)
    y -= 18
    for (const names of sets) {
      const glyphs = new Map(buildMaster(bare(next), m, new Set(names)).map((g) => [g.name, g]))
      x = 16
      y += LINE
      for (const n of names) {
        const g = glyphs.get(n)
        if (!g?.contours.length) continue
        if (x + g.advance * S > W - 16) (x = 16), (y += LINE)
        out.push(`<path transform="matrix(${S} 0 0 ${-S} ${x.toFixed(1)} ${y})" fill="${drawn.has(n) ? INKS.dibujada : INKS[from.get(n) ?? 'perillas']}" d="${contoursToSvgPath(g.contours)}"/>`)
        x += g.advance * S + 6
      }
    }
    y += 30
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.min(4000, y + 10)}" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${legend.join('')}${out.join('')}</svg>`
}

/** Reads what is asked for: glyph names, or characters. */
const lettersAsked = (p: Project, c: Completion, asked?: string[]): string[] => {
  if (!asked) return c.letters.map((l) => l.name)
  const defs = allDefs(p), names = asked.map((a) => defs.find((d) => d.name === a)?.name ?? defs.find((d) => glyphCodepoints(d).some((u) => String.fromCodePoint(u) === a))?.name ?? null), lost = asked.filter((_, i) => !names[i])
  if (lost.length) throw badRequest(`not in this typeface: ${lost.join(' ')}`)
  return [...new Set(names as string[])]
}

export const completeAlphabet = async (p: Project, asked: string[] | undefined, run: (p: Project) => Promise<Completion>): Promise<{ groups: CompletionGroup[]; letters: Omit<Completion['letters'][number], 'drawing'>[]; text: string; image: Uint8Array }> => {
  const drawn = drawnNames(p), lacking = KEYS.filter((k) => !drawn.includes(k))
  if (!drawn.length) throw badRequest('Todavía no hay letras dibujadas de las que partir. Dibuja primero n, o, H y O (con la n y la o ya salen muchas minúsculas).')
  const c = await run(p), names = lettersAsked(p, c, asked), groups = completionPatches(p, c, names), wanted = new Set(names), letters = c.letters.filter((l) => wanted.has(l.name)).map(({ drawing: _, ...l }) => l)
  const next = groups.reduce((q, g) => applyPatch(q, g.patch), p), made = letters.filter((l) => l.how === 'partes'), rest = letters.filter((l) => l.how === 'perillas'), reasons = [...new Set(rest.map((l) => l.why))], left = names.filter((n) => drawn.includes(n))
  const text = [
    lacking.length ? `Faltan letras clave: ${lacking.join(' ')}. Lo que sale de ellas queda en las perillas; dibújalas y repite para que siga su trazo.` : '',
    left.length && asked ? `Already drawn, left alone: ${left.join(' ')}.` : '',
    made.length ? `From parts (${made.length}): ${made.map((l) => `${l.name} (${l.from.join('+')}: ${l.why})`).join('; ')}.` : 'From parts: none.',
    ...reasons.map((why) => { const ls = rest.filter((l) => l.why === why); return `From the knobs (${ls.length}), ${why}: ${ls.map((l) => l.name).join(' ')}.` }),
    `How far the fitted knobs are from each drawn letter, in units: ${Object.entries(c.fit.error).map(([n, e]) => `${n} ${e}`).join(', ')}.`,
  ].filter(Boolean).join('\n')
  return { groups, letters, text, image: await svgPng(completionSheet(p, next, c)) }
}
