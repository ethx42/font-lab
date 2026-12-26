import { memo, startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { GlyphCategory, GlyphEdit, Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { useFont } from '../lib/hooks'
import { glyphDef, hasInk, type FontView, type RGlyph } from '../lib/engine'
import { gradeOf } from '../lib/letter'
import { GlyphShape } from './EngineText'
import { openAddGlyph } from './AddGlyph'
import { Notice, NoticeCount } from './Judge'
import { useMarked } from '../lib/judge'
import { composes } from './DraftField'
import * as Ic from './Icons'

export const CATEGORY_LABEL: Record<GlyphCategory, string> = {
  upper: 'Mayúsculas', lower: 'Minúsculas', figure: 'Cifras', punct: 'Puntuación', symbol: 'Símbolos', accented: 'Acentuadas', space: 'Espacios',
}
export const CATEGORY_ORDER: GlyphCategory[] = ['upper', 'lower', 'figure', 'punct', 'symbol', 'accented', 'space']

export const matchesGlyph = (name: string, q: string, p: Project) => {
  if (!q) return true
  const d = glyphDef(name, p)
  const ch = d?.unicode != null ? String.fromCodePoint(d.unicode) : ''
  const hex = d?.unicode != null ? d.unicode.toString(16).padStart(4, '0') : ''
  const ql = q.toLowerCase().replace(/^u\+/, '')
  return ch === q || name.toLowerCase().includes(ql) || (ql.length >= 2 && hex.includes(ql))
}

export const groupGlyphs = (font: FontView, q = '') => {
  const groups = new Map<GlyphCategory, string[]>()
  for (const n of font.names) {
    if (n === '.notdef' || !matchesGlyph(n, q, font.project)) continue
    const c = glyphDef(n, font.project)?.category ?? 'symbol'
    groups.set(c, [...(groups.get(c) ?? []), n])
  }
  return CATEGORY_ORDER.filter((c) => groups.has(c)).map((c) => ({ cat: c, names: groups.get(c)! }))
}

const MARK = { perillas: 'con ajustes', retoque: 'retocada a mano', trazo: 'trazo propio', contorno: 'contorno propio' }
/** What the designer did to a letter: its shape says how free it is (dot, ring, stroke, square). */
export const Mark = ({ edit }: { edit?: GlyphEdit }) => { const g = edit && gradeOf(edit); return g ? <span className="mark" data-grade={g} role="img" aria-label={MARK[g]} /> : null }
export const describe = (name: string, p: Project, here: boolean) => {
  const u = glyphDef(name, p)?.unicode, e = p.glyphEdits[name]
  return [name, u != null && `U+${u.toString(16).toUpperCase().padStart(4, '0')}`, here ? e && MARK[gradeOf(e)] : 'sin dibujar'].filter(Boolean).join(' · ')
}

type CellProps = { g: RGlyph | null; name: string; title: string; asc: number; desc: number; ghost: boolean; current: boolean; edit?: GlyphEdit; notice?: string }
const Cell = memo(function Cell({ g, name, title, asc, desc, ghost, current, edit, notice }: CellProps) {
  const cell = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (current) cell.current?.scrollIntoView({ block: 'nearest' }) }, [current])
  return (
    <button ref={cell} className="gcell" aria-current={current} data-ghost={ghost} title={notice ? `${title}\n${notice}` : title} onClick={() => useStore.setState({ glyph: name })} onDoubleClick={() => useStore.setState({ glyph: name, mode: 'glyph' })}>
      <Mark edit={edit} />
      <Notice says={notice} />
      <GlyphShape g={g} asc={asc} desc={desc} />
      <span className="gname">{name}</span>
    </button>
  )
})

/** After mounting, cells whose glyph is not built yet turn real 24 at a time, each step a background render that yields between
 * cells: rendering every thumbnail at once was one 1.2 s task when espina's page loaded. */
export const useReveal = (font: FontView, names: string[]) => {
  const [n, setN] = useState(() => (names.every(font.built) ? Infinity : 0))
  useEffect(() => {
    if (n < names.length) startTransition(() => setN(n + 24))
  }, [n, names.length])
  return (i: number, name: string) => i < n || font.built(name)
}
export const CellSkel = () => <span className="cell-skel" aria-hidden="true"><span className="skel" /></span>

/** Glyphs with ink, counted in 4 ms slices once the cells have built them; counting in the render forced every build into one
 * task (1.25 s per weight or parameter step for espina). Null until the first count. */
const useDrawn = (font: FontView, names: string[]) => {
  const [drawn, setDrawn] = useState<number | null>(null)
  useEffect(() => {
    let i = 0, n = 0
    let t: ReturnType<typeof setTimeout>
    const step = () => {
      const t0 = performance.now()
      while (i < names.length && performance.now() - t0 < 4) n += hasInk(font.glyph(names[i++])) ? 1 : 0
      if (i < names.length) t = setTimeout(step)
      else setDrawn(n)
    }
    t = setTimeout(step)
    return () => clearTimeout(t)
  }, [font, names])
  return drawn
}

export const GlyphRail = () => {
  const live = useFont('rail'), held = useRef(live)
  // dragging points changes one letter: the list takes it when the hand lets go. Knobs change them all, live.
  const drawing = useStore((s) => !!s.gestureStart && s.gestureStart.masters === s.project.masters)
  if (!drawing) held.current = live
  return <Rail font={useDeferredValue(held.current)} />
}
const Rail = memo(function Rail({ font }: { font: FontView }) {
  const glyph = useStore((s) => s.glyph)
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  // which glyphs there are does not depend on how they are drawn: a drag keeps the list
  const every = useMemo(() => groupGlyphs(font, q), [font.names, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const marked = useMarked(), [only, setOnly] = useState(false)
  const groups = useMemo(() => (only && marked.size ? every.map((g) => ({ ...g, names: g.names.filter((n) => marked.has(n)) })).filter((g) => g.names.length) : every), [every, only, marked])
  const glyphNames = useMemo(() => font.names.filter((n) => n !== '.notdef' && glyphDef(n, font.project)?.category !== 'space'), [font.names]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = glyphNames.length
  const blank = !!font.project.blank, counted = useDrawn(font, glyphNames), drawn = blank ? glyphNames.filter(font.has).length : counted
  const shown = useMemo(() => groups.flatMap((g) => g.names), [groups])
  const real = useReveal(font, shown)
  let i = 0
  return (
    <aside className="rail" aria-label="Glifos">
      <div className="rail-head">
        <input
          id="glyph-search"
          className="field"
          placeholder="Buscar glifo  /"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (composes(e)) return
            if (e.key === 'Escape') (setQ(''), (e.target as HTMLInputElement).blur())
            if (e.key === 'Enter') {
              const first = groups[0]?.names[0]
              if (first) useStore.setState({ glyph: first, mode: e.metaKey || e.ctrlKey ? 'glyph' : useStore.getState().mode })
            }
          }}
          aria-label="Buscar glifo"
        />
        <button className="btn icon" onClick={openAddGlyph} title="Añadir glifo…: una alternativa, una ligadura o un signo tuyo" aria-label="Añadir glifo"><Ic.Plus /></button>
      </div>
      <div className="cov" title={blank ? 'Letras que ya están en la fuente: dibujadas o conservadas' : 'Glifos con contorno sobre el total del juego de caracteres'}>
        {drawn === null ? <span className="skel" style={{ width: 96, height: 10 }} /> : <span>{blank ? `${drawn} de ${total}` : `${drawn}/${total} dibujados`}</span>}
        <span className="meter"><i style={{ width: `${total && drawn ? (drawn / total) * 100 : 0}%` }} /></span>
        <NoticeCount only={only} onOnly={setOnly} />
      </div>
      <div className="scroll">
        {groups.map(({ cat, names }) => (
          <section key={cat}>
            <button className="group-h" onClick={() => setClosed({ ...closed, [cat]: !closed[cat] })} aria-expanded={!closed[cat]}>
              {CATEGORY_LABEL[cat]}
              <span className="muted">{names.length}</span>
            </button>
            {!closed[cat] && (
              <div className="glyph-list">
                {names.map((n) => (real(i++, n) ? <Cell key={n} g={font.glyph(n) ?? font.guide(n)} name={n} title={describe(n, font.project, font.has(n))} asc={font.metrics.asc} desc={font.metrics.desc} ghost={!font.has(n)} current={n === glyph} edit={font.project.glyphEdits[n]} notice={marked.get(n)} /> : <CellSkel key={n} />))}
              </div>
            )}
          </section>
        ))}
        {!groups.length && <div className="empty-state"><b>Sin resultados</b>Prueba con un carácter, un nombre como «aacute» o un código como «00E1».</div>}
      </div>
    </aside>
  )
})
