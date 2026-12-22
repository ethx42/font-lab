import { memo } from 'react'
import type { Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { fontAt, glyphDef } from '../lib/engine'
import { GlyphShape } from './EngineText'

const SHOWN = 6
/** Before and after of every letter a proposal draws, at the weight in view. A letter that was not there shows its guide. */
export const DrawnLetters = memo(function DrawnLetters({ id, before, after, names }: { id: string; before: Project; after: Project; names: string[] }) {
  const location = useStore((s) => s.location)
  if (!names.length) return null
  const a = fontAt(`antes-${id}`, before, location), b = fontAt(`despues-${id}`, after, location), { asc, desc } = b.metrics
  return (
    <div className="prop-letters">
      {names.slice(0, SHOWN).map((n) => (
        <button key={n} onClick={() => useStore.setState({ glyph: n, mode: 'glyph', previewProposal: id })} title={`Ver «${n}» en el lienzo`}>
          <span className="was" data-ghost={!a.has(n)}><GlyphShape g={a.glyph(n) ?? a.guide(n)} asc={asc} desc={desc} /><small>{a.has(n) ? 'Antes' : glyphDef(n, before) ? 'Sin dibujar' : 'Aún no existe'}</small></span>
          <span className="now"><GlyphShape g={b.glyph(n)} asc={asc} desc={desc} /><small>Después</small></span>
          <span className="name">{n}</span>
        </button>
      ))}
      {names.length > SHOWN && <span className="muted">y {names.length - SHOWN} letras más</span>}
    </div>
  )
})
