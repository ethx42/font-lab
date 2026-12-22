import { shownChars, type Composition } from '@lab/lettering'
import { useForms, type FormTile } from '../lib/forms'
import { useBlobUrl } from '../lib/hooks'
import { useLettering } from '../lib/lettering'
import { useStore } from '../lib/store'
import { setLetter } from '../modes/Lettering'

const Tile = ({ tile: { form, drawn }, onPick, disabled }: { tile: FormTile; onPick: () => void; disabled: boolean }) => {
  const ok = drawn && 'svg' in drawn ? drawn : null, url = useBlobUrl(ok?.pixels ?? ok?.svg ?? null)
  const b = ok?.box, pad = b ? (b.y1 - b.y0) * 0.28 : 0
  return (
    <button className="gcell" aria-pressed={form.on} aria-current={form.on} aria-label={form.label} title={drawn && 'error' in drawn ? drawn.error : form.label} disabled={disabled} onClick={onPick}>
      {b && url ? (
        <svg viewBox={`${b.x0 - pad} ${b.y0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.y1 - b.y0 + 2 * pad}`} aria-hidden="true"><image href={url} width={600} height={400} /></svg>
      ) : drawn ? <span className="none">!</span> : <span className="skel" style={{ flex: 1, width: '100%' }} />}
    </button>
  )
}

/** The forms of the selected letter, drawn: a click puts one in the piece. Nothing to choose, nothing shown. */
export const FormStrip = ({ comp, index }: { comp: Composition; index: number }) => {
  const live = useStore((s) => (comp.source.kind === 'font' && s.project.id === comp.source.project ? s.project : null))
  const edit = useLettering((s) => s.edit), preview = useLettering((s) => !!s.previewProposal)
  const tiles = useForms(comp, index, live), char = shownChars(comp)[index]
  if (tiles.length < 2) return null
  return (
    <section aria-label={`Formas de ${char}`}>
      <div className="cov"><span>Formas de «{char}» · letra {index + 1}</span></div>
      <div className="lt-letters">
        {tiles.map((tile) => (
          <Tile key={tile.form.id} tile={tile} disabled={preview} onPick={() => !tile.form.on && edit(`${tile.form.label}: letra ${index + 1}`, (c) => setLetter(c, index, tile.form.patch))} />
        ))}
      </div>
    </section>
  )
}
