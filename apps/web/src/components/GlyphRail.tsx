import { memo, startTransition, useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { GlyphCategory } from '@lab/engine'
import { useStore } from '../lib/store'
import { useFont } from '../lib/hooks'
import { glyphDef, hasInk, type FontView } from '../lib/engine'
import { GlyphIcon } from './EngineText'

export const CATEGORY_LABEL: Record<GlyphCategory, string> = {
  upper: 'Mayúsculas', lower: 'Minúsculas', figure: 'Cifras', punct: 'Puntuación', symbol: 'Símbolos', accented: 'Acentuadas', space: 'Espacios',
}
export const CATEGORY_ORDER: GlyphCategory[] = ['upper', 'lower', 'figure', 'punct', 'symbol', 'accented', 'space']

export const matchesGlyph = (name: string, q: string, library: FontView['project']['library']) => {
  if (!q) return true
  const d = glyphDef(name, library)
  const ch = d?.unicode != null ? String.fromCodePoint(d.unicode) : ''
  const hex = d?.unicode != null ? d.unicode.toString(16).padStart(4, '0') : ''
  const ql = q.toLowerCase().replace(/^u\+/, '')
  return ch === q || name.toLowerCase().includes(ql) || (ql.length >= 2 && hex.includes(ql))
}

export const groupGlyphs = (font: FontView, q = '') => {
  const groups = new Map<GlyphCategory, string[]>()
  for (const n of font.names) {
    if (n === '.notdef' || !matchesGlyph(n, q, font.project.library)) continue
    const c = glyphDef(n, font.project.library)?.category ?? 'symbol'
    groups.set(c, [...(groups.get(c) ?? []), n])
  }
  return CATEGORY_ORDER.filter((c) => groups.has(c)).map((c) => ({ cat: c, names: groups.get(c)! }))
}

const Cell = memo(function Cell({ font, name, current, edited }: { font: FontView; name: string; current: boolean; edited: boolean }) {
  const d = glyphDef(name, font.project.library)
  return (
    <button
      className="gcell"
      aria-current={current}
      title={`${name}${d?.unicode != null ? ` · U+${d.unicode.toString(16).toUpperCase().padStart(4, '0')}` : ''}${edited ? ' · editado' : ''}`}
      onClick={() => useStore.setState({ glyph: name })}
      onDoubleClick={() => useStore.setState({ glyph: name, mode: 'glyph' })}
    >
      {edited && <span className="dot cyan" />}
      <GlyphIcon font={font} name={name} />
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

/** Glyphs with ink, counted in 8 ms slices once the cells have built them; counting in the render forced every build into one
 * task (1.25 s per weight or parameter step for espina). Null until the first count. */
const useDrawn = (font: FontView, names: string[]) => {
  const [drawn, setDrawn] = useState<number | null>(null)
  useEffect(() => {
    let i = 0, n = 0
    let t: ReturnType<typeof setTimeout>
    const step = () => {
      const t0 = performance.now()
      while (i < names.length && performance.now() - t0 < 8) n += hasInk(font.glyph(names[i++])) ? 1 : 0
      if (i < names.length) t = setTimeout(step)
      else setDrawn(n)
    }
    t = setTimeout(step)
    return () => clearTimeout(t)
  }, [font, names])
  return drawn
}

export const GlyphRail = () => {
  const live = useFont('rail')
  const font = useDeferredValue(live)
  const glyph = useStore((s) => s.glyph)
  const edits = useStore((s) => s.project.glyphEdits)
  const [q, setQ] = useState('')
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const groups = useMemo(() => groupGlyphs(font, q), [font, q])
  const glyphNames = useMemo(() => font.names.filter((n) => n !== '.notdef' && glyphDef(n, font.project.library)?.category !== 'space'), [font])
  const total = glyphNames.length
  const drawn = useDrawn(font, glyphNames)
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
            if (e.key === 'Escape') (setQ(''), (e.target as HTMLInputElement).blur())
            if (e.key === 'Enter') {
              const first = groups[0]?.names[0]
              if (first) useStore.setState({ glyph: first, mode: e.metaKey || e.ctrlKey ? 'glyph' : useStore.getState().mode })
            }
          }}
          aria-label="Buscar glifo"
        />
      </div>
      <div className="cov" title="Glifos con contorno sobre el total del juego de caracteres">
        {drawn === null ? <span className="skel" style={{ width: 96, height: 10 }} /> : <span>{drawn}/{total} dibujados</span>}
        <span className="meter"><i style={{ width: `${total && drawn ? (drawn / total) * 100 : 0}%` }} /></span>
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
                {names.map((n) => (real(i++, n) ? <Cell key={n} font={font} name={n} current={n === glyph} edited={!!edits[n]} /> : <CellSkel key={n} />))}
              </div>
            )}
          </section>
        ))}
        {!groups.length && <div className="empty-state"><b>Sin resultados</b>Prueba con un carácter, un nombre como «aacute» o un código como «00E1».</div>}
      </div>
    </aside>
  )
}
