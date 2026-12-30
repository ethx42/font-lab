import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { type Pt, add, flatten, len, mul, sub } from '@lab/engine'
import { closeGesture, useStore } from '../../lib/store'
import { useBareFont, useGestureEnd, useViewProject } from '../../lib/hooks'
import { applyDeltas, bareOf, fontAt, glyphDef, hasInk, knobsProject, skeletonOf, stageOf } from '../../lib/engine'
import { type Path, type Stops, corners, ellipse, keyOf, move, nearestOn, onAxis, pathsToSvg, penNodes, pull, read, rectangle, snap, stopsOf, wholePath } from '../../lib/draw'
import { gradeOf, pathsOf, penAt, type Where } from '../../lib/letter'
import { addNode, addPaths, change, current, endDraft, isSmoothSel, moveBone, onMaster, penKind, select, setMargin, setSmooth, setThickness, stand, strokesFull, takeUp, letter, useDraw, setTool } from '../../lib/drawing'
import { addSketch, keepSketch, pictureIn, setSketch, useSketch } from '../../lib/sketch'
import { Bones, DraftLine, Lines, Points, Widths } from './Points'
import { SketchFrame, SketchImage } from './SketchLayer'
import { Worn } from './Worn'
import { useKeys } from './useKeys'
import type { Viewport } from './useViewport'

type Drag = { moved?: boolean; from: Pt; sx: number; sy: number } & (
  | { k: 'pan'; x: number; y: number }
  | { k: 'points'; key: string; at?: Pt; stops?: Stops; where?: Where; handle?: boolean; sel?: ReadonlySet<string>; click?: () => void }
  | { k: 'segment'; pi: number; si: number; t: number; where?: Where }
  | { k: 'bone'; key: string }
  | { k: 'marquee'; base: ReadonlySet<string> }
  | { k: 'pen'; node: number; close?: boolean }
  | { k: 'shape'; a: Pt }
  | { k: 'width'; node: Pt; side: Pt; thick: number; sel: ReadonlySet<string> }
  | { k: 'margin'; side: 'left' | 'right'; where?: Where }
  | { k: 'sketch'; x: number; y: number; scale: number; size?: boolean }
)
/** What is under the pointer, in pixels from it. */
const NEAR = 8, SNAP = 6, SLIP = 3

const contains = (path: Path, q: Pt) => path.closed && flatten(path.segs, 12).reduce((odd, a, i, l) => {
  const b = l[(i + 1) % l.length]
  return a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x ? !odd : odd
}, false)
const round = (p: Pt): Pt => ({ x: Math.round(p.x), y: Math.round(p.y) })

export const Canvas = ({ vp, space, setSpace, filled, bones }: { vp: Viewport; space: boolean; setSpace: (on: boolean) => void; filled: boolean; bones: boolean }) => {
  const name = useStore((s) => s.glyph), project = useStore((s) => s.project), loc = useStore((s) => s.location)
  const viewP = useViewProject(), previewing = viewP !== project, font = useBareFont('cur')
  const { tool, sel, loose, draft, guides, fresh, touching, bone, knobs, weights, skin } = useDraw()
  const sketch = useSketch((s) => s.sketch)
  const def = glyphDef(name, viewP), edit = viewP.glyphEdits[name], grade = gradeOf(edit)
  const editable = !previewing && !!def && def.category !== 'space' && name !== '.notdef'
  const g = fresh ? null : font.glyph(name), inked = hasInk(g), isFilled = filled || space
  const paths = useMemo(() => (editable && !fresh ? pathsOf(viewP, font.params, name) : []), [editable, fresh, viewP, font.params, name])
  const guide = useMemo(() => (def && (!inked || (knobs && grade !== 'perillas')) ? font.guide(name) : null), [def, inked, knobs, grade, font, name])
  // a point pulled past the edge moved the margins: the guide stays under the points that did not move
  const guideAt = useMemo(() => (guide && grade === 'retoque' ? (stageOf(viewP, font.params, name)?.dx ?? 0) - (stageOf(knobsProject(viewP, name), font.params, name)?.dx ?? 0) : 0), [guide, grade, viewP, font.params, name])
  const worn = !!viewP.skin && skin && inked
  const showBones = bones && grade === 'perillas' && !touching && !def?.base && !fresh && inked
  const skeleton = useMemo(() => (showBones ? skeletonOf(viewP, font.params, name) : []), [showBones, viewP, font.params, name])
  const others = useMemo(() => (weights && inked ? viewP.masters.filter((m) => !Object.entries(m.location).every(([k, v]) => loc[k] === v)).map((m) => fontAt(`gh-${m.id}`, bareOf(viewP), m.location).glyph(name)?.d) : []), [weights, inked, viewP, loc, name])
  const params = useMemo(() => applyDeltas(font.params, edit?.paramDeltas), [font.params, edit])
  const real = useMemo(() => (previewing ? fontAt('real', bareOf(project), loc).glyph(name) : null), [previewing, project, loc, name])
  const { asc, desc, xh, cap } = font.metrics, over = Math.round((params.overshoot ?? 0.012) * xh)
  const adv = g && (inked || grade === 'contorno') ? g.advance : guide?.advance ?? g?.advance ?? 600

  const drag = useRef<Drag | null>(null)
  const [busy, setBusy] = useState<Drag['k'] | null>(null)
  const [hover, setHover] = useState<Pt | null>(null)
  const [box, setBox] = useState<[Pt, Pt] | null>(null)
  const [shape, setShape] = useState<Path | null>(null)

  // Knobs set the margins from the ink's edge, so a point pulled past it would push the whole letter aside. The paper gives way
  // instead: what the hand does not touch stays still, and the view takes the difference when the gesture ends.
  const start = useRef<{ shift: () => number } | null>(null)
  const { view, setView, toFont, box: frame } = vp
  const onGesture = useCallback((on: boolean) => {
    if (on) {
      const { p, where, grade: was } = letter(), n = useStore.getState().glyph, at = (q: typeof p) => { const st = stageOf(q, where.params, n); return drag.current?.k === 'margin' ? st?.left ?? 0 : st?.dx ?? 0 }
      const follows = was === 'perillas' || was === 'retoque', from = at(p)
      start.current = { shift: () => (drag.current?.k === 'margin' ? drag.current.side === 'left' : follows) ? from - at(useStore.getState().project) : 0 }
      return setView((v) => v)
    }
    const by = start.current?.shift() ?? 0
    start.current = null
    // the view is this letter's: another one on screen has its own
    if (by && useStore.getState().glyph === name) setView((v) => ({ ...v, tx: v.tx + by * v.s }))
  }, [setView, name])
  const hold = start.current?.shift() ?? 0

  useKeys({ vp, editable, setSpace, onGesture, metrics: { asc, desc }, centre: adv / 2 })
  // the pen, a drag and the view all point at one letter: a new one starts with none of them
  const drop = () => {
    const d = drag.current
    if (d?.moved && start.current) onGesture(false)
    if (d?.k === 'sketch' && d.moved) keepSketch()
    drag.current = null
    vp.hold(false)
    setBusy(null)
    setBox(null)
    setShape(null)
    useDraw.setState({ guides: [] })
  }
  const letGoOf = useRef(drop)
  letGoOf.current = drop
  useGestureEnd(() => { if (drag.current?.moved && start.current) drop() })
  useLayoutEffect(() => {
    const leave = () => (letGoOf.current(), closeGesture())
    window.addEventListener('blur', leave)
    return () => (window.removeEventListener('blur', leave), leave())
  }, [name])
  useEffect(() => { if (tool === 'mover') setHover(null) }, [tool])

  const s = view.s, px = (n: number) => n / s
  const lines = useMemo(() => ({ xs: [0, adv], ys: [0, xh, cap, asc, desc, -over, xh + over, cap + over] }), [adv, xh, cap, asc, desc, over])
  const snapped = (q: Pt, stops: Stops, e: { metaKey: boolean; ctrlKey: boolean }) => {
    const r = e.metaKey || e.ctrlKey ? { p: round(q), guides: [] } : snap(q, stops, px(SNAP))
    const held = (axis: 'x' | 'y') => r.guides.some((x) => x.axis === axis), p = { x: held('x') ? r.p.x : Math.round(r.p.x), y: held('y') ? r.p.y : Math.round(r.p.y) }
    useDraw.setState({ guides: r.guides.map((x) => ({ ...x, to: p })) })
    return p
  }

  /** Points within reach: handles only of the nodes in hand. */
  const hitPoint = (q: Pt, ps: Path[]) => {
    let best: { key: string; at: Pt; handle: boolean; d: number } | null = null
    ps.forEach((path, pi) => {
      const { pts, nodes } = read(path)
      for (const n of nodes) {
        const near = (i: number, handle: boolean) => { const d = len(sub(pts[i], q)) + (handle ? 0 : px(1)); if (d < px(NEAR) && (!best || d < best.d)) best = { key: keyOf(pi, i), at: pts[i], handle, d } }
        near(n.i, false)
        if ([n.i, n.in, n.out].some((i) => i !== undefined && sel.has(keyOf(pi, i)))) for (const i of [n.in, n.out]) if (i !== undefined) near(i, true)
      }
    })
    return best as { key: string; at: Pt; handle: boolean } | null
  }
  const hitLine = (q: Pt, ps: Path[]) => { const n = nearestOn(ps, q); return n.dist < px(NEAR - 1) ? n : null }
  const hitBone = (q: Pt) => {
    for (const [si, st] of skeleton.entries()) for (const [ni, n] of st.nodes.entries()) if (len(sub(n, q)) < px(NEAR)) return keyOf(si, ni)
    return null
  }

  const penDown = (e: PointerEvent, q: Pt): Drag | null => {
    const base = { from: q, sx: e.clientX, sy: e.clientY }, kind = penKind(tool)
    if (draft) {
      const first = draft.nodes[0]
      if (draft.from === undefined && draft.nodes.length > 1 && len(sub(first.p, q)) < px(NEAR)) return { ...base, k: 'pen', node: 0, close: true }
      const last = draft.nodes[draft.nodes.length - 1].p, stops = stopsOf(paths, new Set(), lines.xs, lines.ys)
      const to = e.shiftKey ? add(last, onAxis(sub(q, last))) : q, p = snapped(to, { x: [...stops.x, ...draft.nodes.map((n) => ({ v: n.p.x, from: n.p }))], y: [...stops.y, ...draft.nodes.map((n) => ({ v: n.p.y, from: n.p }))] }, e)
      useDraw.setState({ draft: { ...draft, nodes: [...draft.nodes, { p }] } })
      return { ...base, k: 'pen', node: draft.nodes.length }
    }
    const own = kind === 'trazo' ? grade === 'trazo' : grade !== 'trazo'
    if (own && editable) {
      if (grade === 'trazo') for (const [pi, path] of paths.entries()) if (!path.closed) for (const n of [0, path.segs.length]) if (len(sub(read(path).nodes[n].p, q)) < px(NEAR)) return takeUp(pi, n), null
      const on = hitLine(q, paths)
      if (on) return addNode(on.path, on.seg, on.t), null
    }
    if (strokesFull(kind)) return null
    select([])
    useDraw.setState({ draft: { kind, nodes: [{ p: snapped(q, stopsOf(paths, new Set(), lines.xs, lines.ys), e) }] } })
    return { ...base, k: 'pen', node: 0 }
  }

  const moveDown = (e: PointerEvent, q: Pt): Drag => {
    const base = { from: q, sx: e.clientX, sy: e.clientY }, hit = hitPoint(q, paths)
    const joint = !hit && hitBone(q)
    if (joint) return useDraw.setState({ sel: new Set(), bone: joint }), { ...base, k: 'bone', key: joint }
    if (hit) {
      const had = sel.has(hit.key)
      if (e.shiftKey && !hit.handle) {
        const next = new Set(sel)
        had ? next.delete(hit.key) : next.add(hit.key)
        select(next)
      } else if (!had) select([hit.key])
      // pressing one of several keeps them all, to drag them; letting go without moving picks that one
      return { ...base, k: 'points', key: hit.key, handle: hit.handle, click: had && !e.shiftKey ? () => select([hit.key]) : undefined }
    }
    const on = hitLine(q, paths)
    if (on) {
      const { nodes } = read(paths[on.path]), ends = [nodes[on.seg], nodes[(on.seg + 1) % nodes.length]].map((n) => keyOf(on.path, n.i))
      if (ends.every((k) => sel.has(k)) && !e.shiftKey) return { ...base, k: 'points', key: ends[0], click: () => select(ends) }
      select(e.shiftKey ? [...sel, ...ends] : ends)
      return { ...base, k: 'segment', pi: on.path, si: on.seg, t: on.t }
    }
    if (!e.shiftKey) select([])
    return { ...base, k: 'marquee', base: e.shiftKey ? sel : new Set() }
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest('.float')) return
    if (e.button > 1) return
    e.currentTarget.focus({ preventScroll: true })
    const q = toFont(e), part = (e.target as Element).closest<SVGElement>('[data-part]')?.dataset, base = { from: q, sx: e.clientX, sy: e.clientY }
    const d = ((): Drag | null => {
      if (space || e.button === 1 || !editable) return { ...base, k: 'pan', x: e.clientX, y: e.clientY }
      if (tool === 'boceto') return sketch ? { ...base, k: 'sketch', x: sketch.x, y: sketch.y, scale: sketch.scale, size: part?.part === 'size' } : { ...base, k: 'pan', x: e.clientX, y: e.clientY }
      if (tool === 'pluma' || tool === 'trazo') return penDown(e, q)
      if (tool !== 'mover') return { ...base, k: 'shape', a: snapped(q, stopsOf(paths, new Set(), lines.xs, lines.ys), e) }
      if (part?.part === 'width') {
        const [pi, n] = part.at!.split(':').map(Number), { thick, side } = penAt(params, paths[pi], n), node = read(paths[pi]).nodes[n]
        return { ...base, k: 'width', node: node.p, thick, side, sel: sel.has(keyOf(pi, node.i)) ? sel : new Set([keyOf(pi, node.i)]) }
      }
      const d = moveDown(e, q)
      return d.k === 'marquee' && part?.part === 'margin' ? { ...base, k: 'margin', side: part.at as 'left' | 'right' } : d
    })()
    if (!d) return
    drag.current = d
    vp.hold(true)
    setBusy(d.k)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  /** First move of an edit: an outline goes to its master, and the gesture is measured from the letter as it is then. */
  const begin = (d: Drag) => {
    d.moved = true
    if (d.k === 'points' || d.k === 'segment' || d.k === 'margin') d.where = onMaster() ? stand() : letter().where
    if (d.k === 'points') {
      const ps = current(), { pts, nodes, owner } = read(ps[+d.key.split(':')[0]]), i = +d.key.split(':')[1], pi = +d.key.split(':')[0]
      d.sel = useDraw.getState().sel
      d.at = pts[i]
      const mine = d.handle ? nodes[owner.get(i)!].p : null
      d.stops = mine ? { x: [{ v: mine.x, from: mine }], y: [{ v: mine.y, from: mine }] } : stopsOf(ps, new Set([...d.sel, keyOf(pi, i)]), lines.xs, lines.ys)
    }
    if (d.k !== 'pan' && d.k !== 'marquee' && d.k !== 'pen' && d.k !== 'shape' && d.k !== 'sketch') onGesture(true)
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current, q = toFont(e)
    if (!d) return void ((tool === 'pluma' || tool === 'trazo') && setHover((e.target as Element).closest('.float') ? null : q))
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < SLIP) return
      begin(d)
    }
    const by = sub(q, d.from)
    // from the last move and not from the press: a row that comes meanwhile moves the view too
    if (d.k === 'pan') {
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      d.x = e.clientX
      d.y = e.clientY
      return setView((v) => ({ ...v, tx: v.tx + dx, ty: v.ty + dy }), true)
    }
    if (d.k === 'points') {
      const to = snapped(add(d.at!, e.shiftKey && !d.handle ? onAxis(by) : by), d.stops!, e), v = sub(to, d.at!), step = e.shiftKey && !d.handle ? onAxis(v) : v
      return change('mover puntos', (ps) => move(ps, d.sel!, step, { alt: e.altKey, loose, axis: e.shiftKey }), { transient: true, where: d.where })
    }
    if (d.k === 'segment') { const v = round(e.shiftKey ? onAxis(by) : by); return change('mover un tramo', (ps) => pull(ps, d.pi, d.si, d.t, v, loose), { transient: true, where: d.where }) }
    if (d.k === 'bone') return moveBone(d.key, e.shiftKey ? onAxis(by) : by, true)
    if (d.k === 'marquee') {
      const x0 = Math.min(d.from.x, q.x), x1 = Math.max(d.from.x, q.x), y0 = Math.min(d.from.y, q.y), y1 = Math.max(d.from.y, q.y)
      setBox([d.from, q])
      return select([...d.base, ...paths.flatMap((p, pi) => read(p).nodes.filter((n) => n.p.x >= x0 && n.p.x <= x1 && n.p.y >= y0 && n.p.y <= y1).map((n) => keyOf(pi, n.i)))])
    }
    if (d.k === 'pen') {
      const now = useDraw.getState().draft
      if (!now) return
      const n = now.nodes[d.node], out = round(e.shiftKey ? add(n.p, onAxis(sub(q, n.p))) : q), back = sub(mul(n.p, 2), out)
      return useDraw.setState({ draft: { ...now, nodes: now.nodes.map((x, i) => (i !== d.node ? x : d.close ? { ...x, in: back } : e.altKey ? { ...x, out } : { ...x, out, in: back })) } })
    }
    if (d.k === 'shape') {
      const [a, b] = corners(d.a, snapped(q, stopsOf(paths, new Set(), lines.xs, lines.ys), e), e.shiftKey, e.altKey)
      return setShape(a.x === b.x || a.y === b.y ? null : (tool === 'rect' ? rectangle : ellipse)({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }, { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) }))
    }
    if (d.k === 'width') { const n2 = d.side.x ** 2 + d.side.y ** 2, r = sub(q, d.node); return setThickness((2 * Math.abs(r.x * d.side.x + r.y * d.side.y)) / n2 / d.thick, true, d.sel) }
    // the line follows the hand and the ink stays: less room on the left as it moves right
    if (d.k === 'margin') return setMargin(d.side, Math.round(d.side === 'left' ? -by.x : by.x), true, d.where)
    if (d.k === 'sketch' && sketch) return setSketch(d.size ? { scale: Math.max(0.01, d.scale * Math.max(0.05, (q.x - d.x) / (d.from.x - d.x || 1))) } : { x: d.x + by.x, y: d.y + by.y }, false)
  }

  const onPointerUp = () => {
    const d = drag.current
    if (!d) return
    drop()
    closeGesture()
    if (d.k === 'pen' && d.close) return endDraft(true)
    if (d.k === 'points' && !d.moved) return d.click?.()
    if (d.k !== 'shape' || !shape) return
    addPaths(tool === 'rect' ? 'dibujar un rectángulo' : 'dibujar una elipse', penKind(tool), [shape])
    useDraw.setState({ tool: 'mover' })
  }

  const onDoubleClick = (e: React.MouseEvent) => {
    if (!editable || tool !== 'mover' || (e.target as Element).closest('.float')) return
    const q = toFont(e), hit = hitPoint(q, paths)
    if (hit && !hit.handle) return select([hit.key]), setSmooth(!isSmoothSel(paths))
    const on = hitLine(q, paths), inside = on ? on.path : paths.map((p, i) => ({ i, p })).filter(({ p }) => contains(p, q)).sort((a, b) => size(a.p) - size(b.p))[0]?.i
    if (inside !== undefined) select(wholePath(paths, inside))
  }
  const onDrop = (e: DragEvent) => {
    const picture = pictureIn(e.dataTransfer)
    e.preventDefault()
    if (picture && editable) void addSketch(picture, { asc, desc }, adv / 2).then(() => setTool('boceto'))
  }

  const L = -4000, R = adv + 4000, penning = tool === 'pluma' || tool === 'trazo'
  const closing = !!draft && draft.from === undefined && draft.nodes.length > 1 && !!hover && len(sub(draft.nodes[0].p, hover)) < px(NEAR)
  const onLine = penning && !draft && hover && editable && (penKind(tool) === 'trazo') === (grade === 'trazo') ? hitLine(hover, paths) : null
  return (
    <div
      className="editor" ref={frame} tabIndex={0} role="application"
      aria-label={`Lienzo de ${name}. ↵ elige un punto, Tab pasa al siguiente, las flechas lo mueven.`}
      data-pan={space || !editable} data-grabbing={busy === 'pan'} data-tool={tool}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={() => setHover(null)}
      onDoubleClick={onDoubleClick} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}
    >
      <svg className="ed" viewBox={`0 0 ${vp.size.w} ${vp.size.h}`} role="img" aria-label={`Glifo ${name}`}>
        <g transform={`translate(${view.tx} ${view.ty}) scale(${s} ${-s})`}>
          {sketch && <SketchImage sketch={sketch} />}
          {[-over, xh, cap].map((y) => <rect key={y} className="zone" x={L} width={R - L} y={y} height={over} />)}
          {[asc, cap, xh, desc].map((y, i) => <line key={i} className="metric" x1={L} x2={R} y1={y} y2={y} />)}
          <line className="metric base" x1={L} x2={R} y1={0} y2={0} />
          <g transform={`translate(${hold} 0)`}>
            {(['left', 'right'] as const).map((side) => { const x = side === 'left' ? 0 : adv; return (
              <g key={side} data-part="margin" data-at={side} className={editable && inked && tool === 'mover' ? 'margin' : undefined}>
                <line className="sb" x1={x} x2={x} y1={desc - 60} y2={asc + 60} />
                <line className="grab" x1={x} x2={x} y1={desc - 60} y2={asc + 60} />
              </g>
            ) })}
            {others.map((d, i) => d && <path key={i} className="other" d={d} />)}
            {guide && <path className={`guide${inked ? ' behind' : ''}`} d={guide.d} transform={`translate(${guideAt} 0)`} />}
            {real && <path className="ghost" d={real.d} />}
            {g && worn && <Worn name={name} bare={g} filled={isFilled} />}
            {g && !(worn && isFilled) && <path className={`outline${isFilled ? ' filled' : ''}${worn ? ' under' : ''}`} d={g.d} />}
            {!isFilled && editable && (
              <>
                {showBones && <Bones skeleton={skeleton} nudges={edit?.nudges} bone={bone} s={s} />}
                {paths.length > 0 && <Lines paths={paths} skeleton={grade === 'trazo'} sel={sel} />}
                {grade === 'trazo' && tool === 'mover' && <Widths paths={paths} params={params} sel={sel} s={s} />}
                <Points paths={paths} sel={sel} loose={loose} s={s} faint={grade === 'perillas' && !touching} moved={grade === 'retoque' ? edit?.retouch?.moves : undefined} />
              </>
            )}
          </g>
          {guides.map(({ axis, v, from, to }, i) => <line key={i} className="snap" {...(axis === 'x' ? { x1: v, x2: v, y1: from?.y ?? L, y2: from ? to.y : R } : { y1: v, y2: v, x1: from?.x ?? L, x2: from ? to.x : R })} />)}
          {shape && <path className="draft" d={pathsToSvg([shape])} />}
          {draft && <DraftLine draft={draft} hover={busy === 'pen' ? null : closing ? draft.nodes[0].p : hover} closing={closing} weight={params.weight} s={s} />}
          {onLine && <circle className="node add" cx={onLine.p.x} cy={onLine.p.y} r={px(4)} />}
          {box && <rect className="marquee" x={Math.min(box[0].x, box[1].x)} y={Math.min(box[0].y, box[1].y)} width={Math.abs(box[1].x - box[0].x)} height={Math.abs(box[1].y - box[0].y)} />}
          {sketch && tool === 'boceto' && <SketchFrame sketch={sketch} s={s} />}
        </g>
        {[['Ascendente', asc], ['Mayúsculas', cap], ['Altura x', xh], ['Línea base', 0], ['Descendente', desc]].filter(([, y], i, all) => !all.slice(0, i).some(([, o]) => Math.abs((o as number) - (y as number)) * s < 12)).map(([label, y]) => (
          <text key={label} x={vp.size.w - 8} textAnchor="end" y={view.ty - (y as number) * s - 4}>{label} {y}</text>
        ))}
      </svg>
    </div>
  )
}
const size = (p: Path) => { const b = p.segs.map((g) => g.p0), xs = b.map((q) => q.x), ys = b.map((q) => q.y); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) }
