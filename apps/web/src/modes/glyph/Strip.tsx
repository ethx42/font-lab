import { memo, useDeferredValue } from 'react'
import { useStore } from '../../lib/store'
import { useFont } from '../../lib/hooks'
import { useDressed } from '../../lib/dress'
import { fontAt, type RGlyph } from '../../lib/engine'
import { sameAt } from '../../lib/letter'
import { FontDefs, GlyphShape, TextLine } from '../../components/EngineText'
import { LetterNote } from '../../components/Judge'
import { useWarmFirst } from '../../lib/warm'
import type { Project } from '@lab/engine'

const Weight = memo(function Weight({ g, label, asc, desc, here, location }: { g: RGlyph | null; label: string; asc: number; desc: number; here: boolean; location: Record<string, number> }) {
  return (
    <button className="m" aria-pressed={here} onClick={() => useStore.getState().setPlace(location)} title={`Ver en ${label}`}>
      <GlyphShape g={g} asc={asc} desc={desc} pad={40} className="mini" />
      <span>{label}</span>
    </button>
  )
})

/** The letter in every master, and among its neighbours. It follows the drag one step behind the canvas. */
export const Strip = () => {
  const name = useStore((s) => s.glyph), loc = useStore((s) => s.location), live = useFont('cur'), font = useDeferredValue(live), p: Project = font.project
  const tok = name.length === 1 ? name : `/${name} `, ctx = `nn${tok}nn HH${tok}HH oo${tok}oo`
  // the first render waits for a worker to build the context line (part of espina's load in this mode); then it follows edits live
  const ready = useWarmFirst(font, ctx)
  useDressed()
  return (
    <div className="masters-strip">
      {p.masters.map((m) => {
        const f = fontAt(`ms-${m.id}`, p, m.location)
        return <Weight key={m.id} g={f.glyph(name)} label={m.name} asc={f.metrics.asc} desc={f.metrics.desc} here={sameAt(p.axes, m.location, loc)} location={m.location} />
      })}
      <div className="context-line">
        {ready ? (
          <>
            <FontDefs font={font} text={ctx} />
            <TextLine font={font} text={ctx} size={40} missing="hide" />
          </>
        ) : <span className="skel" aria-busy="true" style={{ display: 'inline-block', width: '50%', height: 28 }} />}
      </div>
      <LetterNote />
    </div>
  )
}
