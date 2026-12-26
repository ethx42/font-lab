import { lacking, missingChars, useLettering } from '../lib/lettering'
import { Encargos } from './Encargos'
import { FormStrip } from './FormStrip'
import { useBlobUrl } from '../lib/hooks'
import { useViewComposition } from '../modes/Lettering'
import { useStore } from '../lib/store'

/** The left column in Lettering: the piece's own letters, cut from its render, and the characters nobody has drawn yet. */
export const LetterRail = () => {
  const comp = useViewComposition()
  const stage = useLettering((s) => s.stage)
  const selected = useLettering((s) => s.selected)
  const url = useBlobUrl(stage?.pixels ?? stage?.svg ?? null)
  // with a typeface that is not in the lab no drawing is on its way: the stage says why
  useStore((s) => s.projects)
  const coming = !!comp && !lacking(comp)
  if (!comp || !stage) return <aside className="rail" aria-label="Letras de la pieza">{coming && <div className="cov"><span className="skel" style={{ width: 96, height: 10 }} /></div>}</aside>
  const { width, height } = comp.canvas
  const cells = stage.chars.flatMap((ch, i) => (/\s/u.test(ch) ? [] : [{ ch, i, letter: stage.letters.find((l) => l.index === i) }]))
  const drawn = cells.filter((c) => c.letter).length, missing = missingChars(stage)
  return (
    <aside className="rail" aria-label="Letras de la pieza">
      <div className="cov" title="Letras de la pieza que tienen dibujo">
        <span>{drawn} de {cells.length} letras</span>
        <span className="meter"><i style={{ width: `${(drawn / Math.max(1, cells.length)) * 100}%` }} /></span>
      </div>
      <div className="scroll">
        <div className="lt-letters">
          {cells.map(({ ch, i, letter }) => {
            const b = letter?.box, pad = b ? (b.y1 - b.y0) * 0.12 : 0
            return (
              <button key={i} className="gcell" data-missing={!letter} disabled={!letter} aria-current={selected === i} title={letter ? `${ch} · letra ${i + 1}` : `${ch}: aún sin dibujo`} onClick={() => useLettering.setState({ selected: i })}>
                {b && url ? (
                  <svg viewBox={`${b.x0 - pad} ${b.y0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.y1 - b.y0 + 2 * pad}`} aria-hidden="true"><image href={url} width={width} height={height} /></svg>
                ) : <span className="none">{ch}</span>}
                <span className="gname">{letter ? ch : 'sin dibujo'}</span>
              </button>
            )
          })}
        </div>
        {selected !== null && cells.some((c) => c.i === selected && c.letter) && <FormStrip comp={comp} index={selected} />}
        <Encargos comp={comp} missing={missing} />
      </div>
    </aside>
  )
}
