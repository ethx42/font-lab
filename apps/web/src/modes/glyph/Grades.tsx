import { isSkin } from '@lab/engine'
import { useStore } from '../../lib/store'
import { hiddenRetouches, skinLabel } from '../../lib/skin'
import { useBareFont, useFont, useViewProject } from '../../lib/hooks'
import { glyphDef } from '../../lib/engine'
import { gradeOf, isPaused } from '../../lib/letter'
import { GRADES, setGrade, useDraw } from '../../lib/drawing'
import { orderedGlyphs } from '../../lib/nav'

const code = (u: number) => `U+${u.toString(16).toUpperCase().padStart(4, '0')}`

/** When what the hand does is not what comes out under the skin, it says so. */
const WornNote = ({ name }: { name: string }) => {
  const font = useFont('puesta'), p = font.project, why = font.glyph(name)?.undressed
  if (why) return <> <b>Sale sin piel:</b> {why}.</>
  return hiddenRetouches(p, p.skin!.id).includes(name) ? <> <b>Con la piel {skinLabel(p.skin!.id)} este retoque no se ve:</b> crece del esqueleto.</> : null
}

/** What the letter is, how free it is, and what that means. */
export const Grades = () => {
  const name = useStore((s) => s.glyph), project = useStore((s) => s.project), viewP = useViewProject(), font = useBareFont('cur')
  const fresh = useDraw((s) => s.fresh), touching = useDraw((s) => s.touching), note = useDraw((s) => s.note)
  const def = glyphDef(name, viewP), edit = viewP.glyphEdits[name], stored = gradeOf(edit), g = font.glyph(name), here = font.has(name)
  const grade = fresh ?? (stored === 'perillas' && !here ? null : stored === 'perillas' && touching ? 'retoque' : stored)
  const paused = !fresh && isPaused(viewP, font.params, name), space = !def || def.category === 'space' || name === '.notdef'
  const says = fresh ? `Empieza de cero: ${fresh === 'trazo' ? 'dibuja el esqueleto' : 'dibuja el contorno'} sobre la guía.` : grade ? GRADES.find((x) => x.id === grade)!.hint : `«${name}» está sin dibujar. La silueta es la guía que dan las perillas.`
  return (
    <div className="subbar glyph-bar">
      <strong className="glyph-name">{name}</strong>
      {def?.unicode != null && <span className="muted code">{code(def.unicode)}</span>}
      {!space && (
        <div className="seg" role="group" aria-label="Cuánto decides tú de esta letra">
          {GRADES.map((x) => <button key={x.id} aria-pressed={grade === x.id} disabled={viewP !== project} title={x.hint} onClick={() => setGrade(x.id)}>{x.label}</button>)}
        </div>
      )}
      <div className="grow" />
      {g && here && <span className="muted tnum nowrap" title="Ancho de la letra y sus márgenes">avance {Math.round(g.advance)} · {Math.round(g.lsb)} | {Math.round(g.rsb)}</span>}
      <button className="btn sm" onClick={() => useStore.getState().stepGlyph(-1, orderedGlyphs())} title="Glifo anterior ([)" aria-label="Glifo anterior">[</button>
      <button className="btn sm" onClick={() => useStore.getState().stepGlyph(1, orderedGlyphs())} title="Glifo siguiente (])" aria-label="Glifo siguiente">]</button>
      <span className="grade-says" role="status">
        {note ? <b>{note}</b>
          : paused ? <><span className="dot yellow" /> <b>Retoque en pausa.</b> El remate o la serifa cambió los puntos de esta letra; vuelve solo si vuelves a la forma anterior.</>
          : space ? 'Los espacios no se dibujan: solo tienen ancho.' : says}
        {!note && g && here && viewP.skin && isSkin(viewP.skin.id) && <WornNote name={name} />}
        {!note && def?.base && !edit?.drawing && <> Toma su cuerpo de <button className="btn sm ghost" onClick={() => useStore.setState({ glyph: def.base! })}>{def.base}</button></>}
      </span>
    </div>
  )
}
