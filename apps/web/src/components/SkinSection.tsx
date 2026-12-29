import { memo, useEffect, useMemo, useRef } from 'react'
import { defaultMaster, fullSkin, isSkin, skinDef, skinList, type Project } from '@lab/engine'
import { bareOf } from '../lib/engine'
import { useFontAt } from '../lib/hooks'
import { canReroll, costs, putOn, reroll, sampleOf, skinLabel, takeOff, turnKnob, useSkinPick } from '../lib/skin'
import { useStore } from '../lib/store'
import { TextLine } from './EngineText'
import { Group } from './Inspector'
import { ParamRow } from './ParamRow'

/** The designer's own letters in one skin. A skeleton until a worker has dressed them; after that the last look stays until the next one is ready. */
const Thumb = memo(function Thumb({ id, p, names }: { id: string; p: Project; names: string[] }) {
  const font = useFontAt(`piel-${id}`, p, defaultMaster(p).location), seen = useRef(false)
  if (names.map(font.ready).every(Boolean)) seen.current = true
  return seen.current ? <TextLine font={font} text={names.map((n) => (n.length === 1 ? n : `/${n} `)).join('')} size={34} kerning={false} missing="hide" inlineDefs /> : <span className="skel" aria-busy="true" />
})

const Knobs = memo(function Knobs({ project }: { project: Project }) {
  const skin = project.skin!, { knobs } = skinDef(skin.id), full = fullSkin(skin).knobs
  return (
    <>
      {Object.entries(knobs).map(([k, s]) => (
        <ParamRow
          key={k} of={[project.id, skin.id]} id={`skin-${k}`} label={s.label} hint={s.hint} value={full[k]} min={s.min} max={s.max} step={s.step} base={s.default} modified={full[k] !== s.default}
          onChange={(v, t) => turnKnob(k, s, v, t)} onCommit={() => useStore.getState().endGesture(`Piel: ${s.label}`)}
          onReset={() => turnKnob(k, s)} resetTitle={`Volver a ${s.default}, el valor de la piel`}
        />
      ))}
    </>
  )
})

const Picker = () => {
  // the design at rest: a drag does not redo the samples on every frame
  const rest = useStore((s) => s.gestureStart ?? s.project), live = useStore((s) => (s.project.skin ? s.project : null)), chosen = useSkinPick((s) => s.chosen)
  const names = useMemo(() => sampleOf(rest), [rest]), worn = live?.skin && isSkin(live.skin.id) ? live.skin.id : '', pick = chosen ?? worn
  const cards = useMemo(() => [{ id: '', label: 'Sin piel', p: bareOf(rest) }, ...skinList().map(({ id, label }) => ({ id, label, p: rest.skin?.id === id ? rest : { ...bareOf(rest), skin: { id, seed: 1, knobs: {} } } }))], [rest])
  const price = pick ? costs(rest, pick) : []
  return (
    <div className="skins">
      <div className="skin-cards" role="group" aria-label="Pieles">
        {cards.map(({ id, label, p }) => (
          <button key={id} aria-pressed={pick === id} data-worn={worn === id} onClick={() => useSkinPick.setState({ chosen: id })}>
            <Thumb id={id || 'sin'} p={p} names={names} />
            <span>{label}{worn === id && !!id && <em> puesta</em>}</span>
          </button>
        ))}
      </div>
      {pick ? (
        <div className="insp-note skin-note">
          <p>{skinDef(pick).note}</p>
          {price.length > 0 && <ul>{price.map((x) => <li key={x}>{x}</li>)}</ul>}
          {pick !== worn && <button className="btn sm primary" onClick={() => putOn(pick)}>Poner {skinLabel(pick)}</button>}
        </div>
      ) : <div className="insp-note skin-note"><p>{worn ? 'Las letras vuelven a verse como las dibujaste.' : 'Una piel viste todas las letras, también las que dibujas. Por debajo tu dibujo no cambia. Elige una para ver qué hace.'}</p></div>}
      {live && pick === worn && worn && <Knobs project={live} />}
      {worn && (
        <div className="skin-foot">
          {pick === worn && canReroll(live?.skin) && <button className="btn sm" onClick={reroll} title="Otra tirada de lo que la piel deja al azar">Otra versión</button>}
          <button className="btn sm ghost" onClick={takeOff}>Quitar la piel</button>
        </div>
      )}
    </div>
  )
}

export const SkinSection = () => {
  const worn = useStore((s) => s.project.skin?.id), asked = useSkinPick((s) => s.asked), at = useRef<HTMLDivElement>(null)
  useEffect(() => { if (asked) at.current?.scrollIntoView({ block: 'start' }) }, [asked])
  return <div ref={at}><Group key={asked} title="Piel" defaultOpen={!!worn || asked > 0} count={worn ? skinLabel(worn) : 'sin piel'}><Picker /></Group></div>
}
