import { memo } from 'react'
import { type Nudge, type Params, type Pt, add, mul } from '@lab/engine'
import { type Path, type PenNode, type Sel, isSmoothAt, keyOf, nodesIn, parseKey, pathToSvg, pathsToSvg, penPath, read } from '../../lib/draw'
import { penAt } from '../../lib/letter'
import type { Draft } from '../../lib/drawing'
import type { SkeletonView } from '../../lib/engine'

const Square = ({ p, r, ...rest }: { p: Pt; r: number; className: string; 'data-active'?: boolean }) => <rect x={p.x - r} y={p.y - r} width={r * 2} height={r * 2} {...rest} />

/** The points of the letter: squares are corners, circles are smooth. Handles show only around the ones in hand. */
export const Points = memo(function Points({ paths, sel, loose, s, faint, moved }: { paths: Path[]; sel: Sel; loose: Sel; s: number; faint: boolean; moved?: [number, number, number, number][] }) {
  const r = 3.6 / s, mark = new Set(moved?.map(([c, i]) => keyOf(c, i)))
  return (
    <g className={`points${faint ? ' faint' : ''}`}>
      {paths.map((path, pi) => {
        const { pts, nodes } = read(path)
        return nodes.map((n, k) => {
          const on = sel.has(keyOf(pi, n.i)), held = [n.in, n.out].filter((i): i is number => i !== undefined), near = on || held.some((i) => sel.has(keyOf(pi, i)))
          const cls = `node${mark.has(keyOf(pi, n.i)) ? ' moved' : ''}`
          return (
            <g key={n.i}>
              {near && held.map((i) => <line key={i} className="arm" x1={n.p.x} y1={n.p.y} x2={pts[i].x} y2={pts[i].y} />)}
              {near && held.map((i) => <circle key={i} className="handle" data-active={sel.has(keyOf(pi, i))} cx={pts[i].x} cy={pts[i].y} r={r * 0.85} />)}
              {isSmoothAt(path, k) && !loose.has(keyOf(pi, n.i)) ? <circle className={cls} data-active={on} cx={n.p.x} cy={n.p.y} r={r * 1.1} /> : <Square className={cls} data-active={on} p={n.p} r={r} />}
              {!k && path.closed && on && <title>Primer punto</title>}
            </g>
          )
        })
      })}
    </g>
  )
})

/** The lines the hand works on: the skeleton itself, and which segments are held. */
export const Lines = memo(function Lines({ paths, skeleton, sel }: { paths: Path[]; skeleton: boolean; sel: Sel }) {
  const held = paths.map((p, pi) => { const { nodes } = read(p); return p.segs.filter((_, si) => sel.has(keyOf(pi, nodes[si].i)) && sel.has(keyOf(pi, nodes[(si + 1) % nodes.length].i))) })
  return (
    <>
      {skeleton && <path className="bone" d={pathsToSvg(paths)} />}
      {held.some((x) => x.length) && <path className="held" d={held.flat().map((g) => pathToSvg({ segs: [g], closed: false })).join('')} />}
    </>
  )
})

/** How thick the pen presses at the points in hand: drag either end of the bar. */
export const Widths = memo(function Widths({ paths, params, sel, s }: { paths: Path[]; params: Params; sel: Sel; s: number }) {
  return nodesIn(paths, sel).map(([pi, n]) => {
    const { p } = read(paths[pi]).nodes[n], { thick, side } = penAt(params, paths[pi], n), v = mul(side, (thick * (paths[pi].ws?.[n] ?? 1)) / 2), a = add(p, v), b = add(p, mul(v, -1))
    return (
      <g key={keyOf(pi, n)} className="width" data-part="width" data-at={keyOf(pi, n)}>
        <title>Grosor: arrastra</title>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
        {[a, b].map((q, i) => <g key={i}><circle className="grab" cx={q.x} cy={q.y} r={9 / s} /><circle cx={q.x} cy={q.y} r={3.2 / s} /></g>)}
      </g>
    )
  })
})

/** The library's own skeleton under a letter of the knobs. */
export const Bones = memo(function Bones({ skeleton, nudges, bone, s }: { skeleton: SkeletonView; nudges?: Nudge[]; bone: string | null; s: number }) {
  const r = 4 / s, [bs, bn] = bone ? parseKey(bone) : [-1, -1]
  return (
    <g className="bones">
      {skeleton.map((st, si) => (
        <g key={si}>
          <path className="bone" d={st.path} />
          {st.nodes.map((p, ni) => {
            const cls = `node${nudges?.some((n) => n.stroke === si && n.node === ni) ? ' moved' : ''}`, on = bs === si && bn === ni
            return st.corner[ni] ? <Square key={ni} className={cls} data-active={on} p={p} r={r} /> : <circle key={ni} className={cls} data-active={on} cx={p.x} cy={p.y} r={r * 1.1} />
          })}
        </g>
      ))}
    </g>
  )
})

/** The line under the pen, with the piece the next click would add. */
export const DraftLine = ({ draft, hover, closing, weight, s }: { draft: Draft; hover: Pt | null; closing: boolean; weight: number; s: number }) => {
  const { nodes, kind } = draft, r = 3.6 / s, last = nodes[nodes.length - 1], next: PenNode | null = hover && (closing ? nodes[0] : { p: hover })
  const done = penPath(nodes, false), ahead = next && penPath([last, next], false)
  return (
    <g className="drafting">
      {kind === 'trazo' && done && <path className="ink" d={pathToSvg(done)} style={{ strokeWidth: weight }} />}
      {done && <path className="draft" d={pathToSvg(done)} data-closing={closing} />}
      {ahead && <path className="ahead" d={pathToSvg(ahead)} />}
      {nodes.map((n, i) => (
        <g key={i}>
          {i === nodes.length - 1 && [n.in, n.out].map((h, k) => h && <g key={k}><line className="arm" x1={n.p.x} y1={n.p.y} x2={h.x} y2={h.y} /><circle className="handle" cx={h.x} cy={h.y} r={r * 0.85} /></g>)}
          {n.out || n.in ? <circle className="node" data-active={i === nodes.length - 1} cx={n.p.x} cy={n.p.y} r={r * 1.1} /> : <Square className="node" data-active={i === nodes.length - 1} p={n.p} r={r} />}
        </g>
      ))}
      {closing && <circle className="close" cx={nodes[0].p.x} cy={nodes[0].p.y} r={8 / s} />}
    </g>
  )
}
