import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { useFont } from '../lib/hooks'
import type { GlyphEdit } from '@lab/engine'
import { glyphDef, hasInk, type RGlyph } from '../lib/engine'
import { GlyphShape } from '../components/EngineText'
import { groupGlyphs, CATEGORY_LABEL, CellSkel, Mark, describe, useReveal } from '../components/GlyphRail'
import { undoable } from '../lib/drawing'
import { openAddGlyph } from '../components/AddGlyph'
import { Notice } from '../components/Judge'
import { useMarked } from '../lib/judge'
import { FirstLetters, openComplete } from '../components/Complete'

type CellProps = { g: RGlyph | null; name: string; title: string; asc: number; desc: number; ghost: boolean; current: boolean; edit?: GlyphEdit; notice?: string }
const Cell = memo(function Cell({ g, name, title, asc, desc, ghost, current, edit, notice }: CellProps) {
  return (
    <button aria-current={current} data-ghost={ghost} title={notice ? `${title}\n${notice}` : title} onClick={() => useStore.setState({ glyph: name })} onDoubleClick={() => useStore.setState({ glyph: name, mode: 'glyph' })} onKeyDown={(e) => e.key === 'Enter' && useStore.setState({ glyph: name, mode: 'glyph' })}>
      <Mark edit={edit} />
      <Notice says={notice} />
      {hasInk(g) ? <GlyphShape g={g} asc={asc} desc={desc} pad={60} /> : <svg className="empty" viewBox="0 0 10 10"><rect x="2" y="2" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="0.3" strokeDasharray="0.6 0.6" /></svg>}
      <div className="meta">
        <span>{name}</span>
        <span className="tnum">{g && !ghost ? Math.round(g.advance) : '—'}</span>
      </div>
    </button>
  )
})

/** Letters of an empty canvas that stay as the knobs draw them. */
const keep = (names: string[]) => useStore.getState().edit(names.length === 1 ? `${names[0]}: conservar` : `Conservar ${names.length} letras`, (p) => ({ ...p, blank: { kept: [...new Set([...p.blank!.kept, ...names])] } }))
const drop = (name: string) => useStore.getState().edit(`${name}: dejar sin dibujar`, (p) => ({ ...p, blank: { kept: p.blank!.kept.filter((n) => n !== name) } }))
const remove = (name: string) => {
  useStore.getState().edit(`Quitar el glifo ${name}`, (p) => { const { [name]: _, ...glyphEdits } = p.glyphEdits, extra = p.extra?.filter((o) => o.name !== name); return { ...p, glyphEdits, extra: extra?.length ? extra : undefined } })
  useStore.setState({ glyph: name.split(/[._]/)[0] })
  undoable(`«${name}» ya no está en la fuente.`)
}

export const GlyphsGrid = () => {
  const live = useFont('grid')
  const font = useDeferredValue(live)
  const glyph = useStore((s) => s.glyph)
  const [size, setSize] = useState(104)
  const [showMetrics, setShowMetrics] = useState(false)
  const groups = useMemo(() => groupGlyphs(font, ''), [font.names]) // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo(() => groups.flatMap((g) => g.names), [groups])
  const inkable = names.filter((n) => glyphDef(n, font.project)?.category !== 'space'), total = inkable.length, { blank, extra } = font.project, own = extra?.some((o) => o.name === glyph), kept = blank?.kept.includes(glyph)
  const missing = (list: string[]) => list.filter((n) => !font.has(n) && !extra?.some((o) => o.name === n)), left = blank ? missing(inkable) : [], done = inkable.filter(font.has).length
  const real = useReveal(font, names), marked = useMarked()
  let i = 0
  const sel = font.glyph(glyph)
  return (
    <>
      <div className="subbar">
        {blank ? (
          <span className="progress" role="status" title="Las letras tenues son la guía: no salen en la fuente"><b>{done} de {total}</b> <span className="meter"><i style={{ width: `${(done / total) * 100}%` }} /></span> <span className="muted">las tenues son guía</span></span>
        ) : <span className="muted">{names.length} glifos en el juego de caracteres</span>}
        {blank && <FirstLetters project={font.project} />}
        <button className="btn sm" onClick={openComplete} title="Las letras que faltan, a partir de las que dibujaste">Completar alfabeto…</button>
        <button className="btn sm" onClick={openAddGlyph}>Añadir glifo…</button>
        {left.includes(glyph) && <button className="btn sm" onClick={() => keep([glyph])} title="Se queda como en la guía y entra en la fuente">Conservar «{glyph}»</button>}
        {kept && !font.project.glyphEdits[glyph]?.drawing && <button className="btn sm ghost" onClick={() => drop(glyph)} title="Vuelve a ser solo guía">Dejar «{glyph}» sin dibujar</button>}
        {own && <button className="btn sm ghost" onClick={() => remove(glyph)}>Quitar «{glyph}»</button>}
        <div style={{ flex: 1 }} />
        {sel && (
          <span className="muted tnum">
            <b style={{ color: 'var(--text)' }}>{glyph}</b> avance {Math.round(sel.advance)} · izq {Math.round(sel.lsb)} · der {Math.round(sel.rsb)}
          </span>
        )}
        <label className="ctl">
          <input type="checkbox" checked={showMetrics} onChange={(e) => setShowMetrics(e.target.checked)} /> Márgenes
        </label>
        <label className="ctl">
          Tamaño
          <input type="range" min={72} max={220} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Tamaño de celda" />
        </label>
      </div>
      <div className="scroll stage-pad" style={{ background: 'var(--app)' }}>
        {groups.map((g) => (
          <section key={g.cat} style={{ marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>
              {CATEGORY_LABEL[g.cat] ?? g.cat} <span className="muted" style={{ fontWeight: 400 }}>{blank ? `${g.names.length - missing(g.names).length} de ${g.names.length}` : g.names.length}</span>
              {blank && missing(g.names).length > 0 && <button className="btn sm ghost" onClick={() => keep(missing(g.names))} title="Las que faltan de este grupo se quedan como en la guía">Conservar las que faltan</button>}
            </h3>
            <div className="ggrid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))` }}>
              {g.names.map((n) => (real(i++, n) ? <Cell key={n} g={font.glyph(n) ?? font.guide(n)} name={n} title={describe(n, font.project, font.has(n))} asc={font.metrics.asc} desc={font.metrics.desc} ghost={!font.has(n)} current={n === glyph} edit={font.project.glyphEdits[n]} notice={marked.get(n)} /> : <CellSkel key={n} />))}
            </div>
            {showMetrics && (
              <div className="muted tnum" style={{ marginTop: 6, fontSize: 11, display: 'flex', flexWrap: 'wrap', gap: '2px 12px' }}>
                {g.names.map((n) => {
                  const x = font.glyph(n)
                  return x ? <span key={n}>{n} {Math.round(x.lsb)}|{Math.round(x.rsb)}</span> : null
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
