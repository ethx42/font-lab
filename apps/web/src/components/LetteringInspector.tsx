import { CanvasSchema, FINISH_RESET, FINISHES, FinishSchema, LayoutSchema, LIMITS, shownChars, speciesOf, type BaselinePath, type Composition, type LetterOverride, type LiquidCaption, type Section, type Slider, CAPTION_LIMIT, typedCaption } from '@lab/lettering'
import type { ComponentProps } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '../lib/store'
import { typing, unsent, useLettering, useSeat } from '../lib/lettering'
import { AcceptNote, setLetter, useViewComposition } from '../modes/Lettering'
import { acceptLetteringProposal, acceptNoteId, rejectLetteringProposal } from '../lib/lettering'
import { useCriadero } from '../lib/criadero'
import { useKeeper } from '../lib/keeper'
import { DraftField, taking } from './DraftField'
import { Group } from './Inspector'
import { ParamRow } from './ParamRow'
import { Seat } from './Seat'
import * as Ic from './Icons'

const FINISH_DEFAULTS = FinishSchema.parse({})
const LAYOUT_DEFAULTS = LayoutSchema.parse({})
const CANVAS_DEFAULTS = CanvasSchema.parse({})

const PATHS: { kind: BaselinePath['kind']; label: string; make: () => BaselinePath }[] = [
  { kind: 'line', label: 'Recta', make: () => ({ kind: 'line' }) },
  { kind: 'arc', label: 'Arco', make: () => ({ kind: 'arc', bend: 0.3 }) },
  { kind: 'diagonal', label: 'Diagonal', make: () => ({ kind: 'diagonal', angle: 24 }) },
]
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const LetteringInspector = () => {
  const comp = useViewComposition()
  const working = useLettering((s) => s.comp)
  const saved = useLettering((s) => s.serverRev)
  const dirty = useLettering(unsent)
  const saving = useLettering((s) => s.saving)
  const error = useLettering((s) => s.error)
  const preview = useLettering((s) => !!s.previewProposal)
  const criadero = useCriadero((s) => s.open === 'lettering') && !preview
  return (
    <aside ref={useKeeper()} className="inspector" aria-label="Inspector de lettering">
      <div className="insp-head">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <strong>Lettering</strong>
          <span className="muted">{working ? `${working.name} · ${saving ? 'guardando…' : dirty ? 'sin guardar' : `rev ${saved}`}` : ''}</span>
        </div>
        <div className="insp-note">{error ? <span style={{ color: 'var(--red)' }}>{error}</span> : preview ? <>Viendo una <b>propuesta</b>; los controles se activan al salir.</> : criadero ? <>En el <b>Criadero</b>: eliges crías en el lienzo; los controles vuelven al salir. Lo que guardes aparece aquí como propuesta.</> : <>Clic en una letra para elegirla, arrastra para moverla. <b>R</b> otra semilla, <b>C</b> Criadero.</>}</div>
      </div>
      <div className="scroll">
        <Proposals />
        {comp && !preview && !criadero && <div data-piece style={{ display: 'contents' }}><Controls comp={comp} /></div>}
      </div>
    </aside>
  )
}

const Proposals = () => {
  const proposals = useLettering((s) => s.proposals)
  const pid = useLettering((s) => s.previewProposal)
  const readOnly = useStore((s) => s.readOnly)
  const noteIds = useLettering(useShallow((s) => s.proposals.map((p) => acceptNoteId(p, s))))
  if (!proposals.length) return null
  return (
    <Group title="Propuestas" count={proposals.length}>
      {proposals.map((p, i) => {
        const noteId = noteIds[i]
        return (
        <div className="prow" key={p.id} style={{ gridTemplateColumns: '1fr auto' }}>
          <span className="plabel" title={p.rationale}><span className="dot magenta" /> {p.title}</span>
          <span style={{ display: 'flex', gap: 4 }}>
            <button className="btn sm" aria-pressed={pid === p.id} onClick={() => useLettering.setState({ previewProposal: pid === p.id ? null : p.id })} title="Ver en el lienzo"><Ic.Eye /></button>
            <button className="btn sm ghost icon" disabled={readOnly} onClick={() => void rejectLetteringProposal(p.id)} aria-label="Rechazar"><Ic.X /></button>
            <button className="btn sm ai icon" disabled={readOnly} aria-describedby={noteId} onClick={() => void acceptLetteringProposal(p.id)} aria-label="Aceptar"><Ic.Check /></button>
          </span>
          <div className="hint" style={{ display: 'block' }}>{p.author} · {p.name}{noteId === `accept-note-${p.id}` && <><br /><AcceptNote id={noteId} /></>}</div>
        </div>
        )
      })}
    </Group>
  )
}

/** A group of what writes on the piece. It stays open or closed from one piece to another; what is inside does not. */
const Knobs = ({ children, ...group }: ComponentProps<typeof Group>) => <Group {...group}><Seat>{children}</Seat></Group>

const Controls = ({ comp }: { comp: Composition }) => {
  const hold = useLettering((s) => s.hold)
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const selected = useLettering((s) => s.selected)
  const seat = useSeat()
  // `wears`: what the slider is of besides its section, when the piece has another in its place under the same name: the knobs of a species, the finish it wears
  const row = (k: Slider, value: number, base: number, apply: (c: Composition, v: number) => Composition, section: string, wears = '') => (
    <ParamRow
      key={k.key}
      of={[seat, section, wears]}
      id={`lt-${section}-${k.key}`}
      label={k.label}
      hint={k.hint}
      value={value}
      min={k.min}
      max={k.max}
      step={k.step}
      base={base}
      modified={Math.abs(value - base) > 1e-9}
      onChange={(v, transient) => edit(k.label, (c) => apply(c, clamp(v, k.min, k.max)), { transient })}
      onCommit={() => endGesture(k.label)}
      onHold={hold}
      onReset={() => edit(`Restablecer ${k.label}`, (c) => apply(c, base))}
      resetTitle="Valor por defecto"
    />
  )
  const path = comp.layout.path
  const species = speciesOf(comp)
  const finish = FINISHES[comp.finish.kind]
  const { section } = species, values = section.values(comp), defaults = section.defaults(comp), upgrade = section.upgrade?.(comp)
  return (
    <>
      {selected !== null && selected < shownChars(comp).length && <LetterGroup comp={comp} i={selected} />}
      {species.layout && <Knobs title="Trazado">
        <div className="prow discrete">
          <span className="plabel">Línea base</span>
          <div className="seg" role="group" aria-label="Línea base" style={{ gridColumn: '2 / 4' }}>
            {PATHS.map((p) => (
              <button key={p.kind} aria-pressed={path.kind === p.kind} onClick={() => path.kind !== p.kind && edit(`Línea base: ${p.label}`, (c) => ({ ...c, layout: { ...c.layout, path: p.make() } }))}>{p.label}</button>
            ))}
          </div>
        </div>
        {path.kind === 'arc' && row({ key: 'bend', label: 'Curvatura', hint: 'Positivo: arco hacia arriba; negativo: sonrisa.', min: -1, max: 1, step: 0.01 }, path.bend, 0.3, (c, v) => ({ ...c, layout: { ...c.layout, path: { kind: 'arc', bend: v } } }), 'path')}
        {path.kind === 'diagonal' && row({ key: 'angle', label: 'Ángulo', hint: 'Grados; las letras siguen verticales y bajan en escalera.', min: -70, max: 70, step: 1 }, path.angle, 24, (c, v) => ({ ...c, layout: { ...c.layout, path: { kind: 'diagonal', angle: v } } }), 'path')}
        {row({ key: 'tracking', label: 'Tracking', hint: 'Espacio entre letras (em); negativo las solapa.', min: -0.5, max: 0.5, step: 0.005 }, comp.layout.tracking, LAYOUT_DEFAULTS.tracking, (c, v) => ({ ...c, layout: { ...c.layout, tracking: v } }), 'layout')}
        {row({ key: 'lead', label: 'Capitular', hint: 'Escala de la primera letra.', min: 0.5, max: 2.5, step: 0.01 }, comp.layout.lead, LAYOUT_DEFAULTS.lead, (c, v) => ({ ...c, layout: { ...c.layout, lead: v } }), 'layout')}
        <div className="prow discrete">
          <span className="plabel">Caja</span>
          <div className="seg" role="group" aria-label="Caja" style={{ gridColumn: '2 / 4' }}>
            {(['as-is', 'lower', 'upper'] as const).map((k) => (
              <button key={k} aria-pressed={comp.layout.case === k} onClick={() => edit('Caja', (c) => ({ ...c, layout: { ...c.layout, case: k } }))}>{k === 'as-is' ? 'Tal cual' : k === 'lower' ? 'abc' : 'ABC'}</button>
            ))}
          </div>
        </div>
        <div className="prow discrete" title="Emblema: el organismo crece en espejo respecto al eje de la palabra; las letras siguen legibles.">
          <span className="plabel">Espejo</span>
          <div className="seg" role="group" aria-label="Espejo" style={{ gridColumn: '2 / 4' }}>
            {([false, true] as const).map((m) => (
              <button key={String(m)} aria-pressed={comp.layout.mirror === m} onClick={() => edit('Espejo', (c) => ({ ...c, layout: { ...c.layout, mirror: m } }))}>{m ? 'Simétrico' : 'Libre'}</button>
            ))}
          </div>
        </div>
      </Knobs>}
      <Knobs title={section.title}>
        {section.presets && (
          <div className="prow" style={{ gridTemplateColumns: '1fr' }}>
            <span className="plabel">Partir de</span>
            <div className="lt-presets" role="group" aria-label="Puntos de partida">
              {section.presets.map((p) => (
                <button key={p.id} className="btn sm" aria-pressed={Object.entries(p.style).every(([k, v]) => values[k] === v)} title={p.hint} onClick={() => edit(`${section.title}: ${p.label}`, (c) => section.write(c, p.style))}>{p.label}</button>
              ))}
            </div>
          </div>
        )}
        {upgrade && (
          <div className="prow" style={{ gridTemplateColumns: '1fr auto' }} title={upgrade.hint}>
            <span className="plabel">{upgrade.label}</span>
            <button className="btn sm" onClick={() => edit(`${section.title}: edición nueva`, (c) => section.write(c, upgrade.patch))} title="Mismos ajustes con las letras nuevas y el ritmo completo. Se puede deshacer.">Pasar a la nueva</button>
          </div>
        )}
        {section.sliders.map((k) => row(k, values[k.key] as number, defaults[k.key] as number, (c, v) => section.write(c, { [k.key]: k.step === 1 ? Math.round(v) : v }), section.key))}
        {section.caption && <Pie section={section} caption={section.caption.read(comp)} />}
      </Knobs>
      <Knobs title="Acabado">
        {row({ key: 'intensity', label: 'Intensidad', hint: 'Mono: nada. Grabado: más líneas. Plata: contraste y rayado de grafito. Cromo: brillo y bandas. Cromo líquido: más reflejo negro.', min: 0, max: 1, step: 0.01 }, comp.finish.intensity, FINISH_DEFAULTS.intensity, (c, v) => ({ ...c, finish: { ...c.finish, intensity: v } }), 'finish', comp.finish.kind)}
        {row({ key: 'grain', label: 'Grano', hint: 'Aerógrafo (Plata, Cromo) o papel impreso (Cromo líquido).', min: 0, max: 1, step: 0.01 }, comp.finish.grain, FINISH_DEFAULTS.grain, (c, v) => ({ ...c, finish: { ...c.finish, grain: v } }), 'finish', comp.finish.kind)}
        {/* a species that arrives already fused has its own Fusión */}
        {finish.sliders?.filter((k) => k.key !== 'fusion' || !species.fused).map((k) => row(k, (comp.finish[k.key as 'blacks'] ?? 0), FINISH_RESET[k.key as 'blacks']!, (c, v) => ({ ...c, finish: { ...c.finish, [k.key]: v } }), 'finish', comp.finish.kind))}
        {finish.choices?.map(({ key, label, hint, options }) => (
          <div key={key} className="prow discrete" title={hint}>
            <span className="plabel">{label}</span>
            <div className="seg" role="group" aria-label={label} style={{ gridColumn: '2 / 4' }}>
              {options.map((o) => (
                <button key={o.value} aria-pressed={comp.finish[key] === o.value} title={o.hint} onClick={() => edit(`${label}: ${o.label}`, (c) => ({ ...c, finish: { ...c.finish, [key]: o.value } }))}>{o.label}</button>
              ))}
            </div>
          </div>
        ))}
        {(['ink', 'background'] as const).map((k) => (
          <div className="prow" key={k} style={{ gridTemplateColumns: '1fr auto' }}>
            <label className="plabel" htmlFor={`lt-${k}`}>{k === 'ink' ? 'Tinta' : 'Fondo'}</label>
            <input id={`lt-${k}`} type="color" value={comp.finish[k]} onChange={(e) => edit(k === 'ink' ? 'Tinta' : 'Fondo', (c) => ({ ...c, finish: { ...c.finish, [k]: e.target.value } }), { transient: true })} onBlur={() => endGesture()} />
          </div>
        ))}
      </Knobs>
      <Knobs title="Lienzo" defaultOpen={false}>
        {row({ key: 'width', label: 'Ancho', hint: 'px', min: LIMITS.minCanvas, max: LIMITS.canvas, step: 10 }, comp.canvas.width, CANVAS_DEFAULTS.width, (c, v) => ({ ...c, canvas: { ...c.canvas, width: Math.round(v) } }), 'canvas')}
        {row({ key: 'height', label: 'Alto', hint: 'px', min: LIMITS.minCanvas, max: LIMITS.canvas, step: 10 }, comp.canvas.height, CANVAS_DEFAULTS.height, (c, v) => ({ ...c, canvas: { ...c.canvas, height: Math.round(v) } }), 'canvas')}
        {row({ key: 'padding', label: 'Margen', hint: 'Fracción del lado corto.', min: 0, max: 0.4, step: 0.005 }, comp.canvas.padding, CANVAS_DEFAULTS.padding, (c, v) => ({ ...c, canvas: { ...c.canvas, padding: v } }), 'canvas')}
      </Knobs>
    </>
  )
}

const Pie = ({ section, caption }: { section: Section; caption: LiquidCaption | null }) => {
  const edit = useLettering((s) => s.edit)
  const seat = useSeat()
  const { read, fresh } = section.caption!
  const field = (id: string, label: string, value: string, of: (c: LiquidCaption) => string, put: (c: LiquidCaption, v: string) => Partial<LiquidCaption>) => (
    <div className="prow" style={{ gridTemplateColumns: '1fr 1.6fr' }}>
      <label className="plabel" htmlFor={`lt-pie-${id}`}>{label}</label>
      <DraftField
        of={[seat]}
        id={`lt-pie-${id}`}
        className="field"
        value={value}
        read={(typed) => {
          const { text, cut } = typedCaption(typed)
          return taking(text, cut, CAPTION_LIMIT)
        }}
        gesture={typing('Pie', (c, v) => {
          const now = read(c) ?? fresh()
          return of(now) === v ? c : section.write(c, { caption: { ...now, ...put(now, v) } })
        })}
      />
    </div>
  )
  return (
    <>
      <div className="prow discrete" title="Línea técnica pequeña bajo la palabra, compuesta en Lab Sans.">
        <span className="plabel">Pie</span>
        <div className="seg" role="group" aria-label="Pie" style={{ gridColumn: '2 / 4' }}>
          {[false, true].map((on) => (
            <button key={String(on)} aria-pressed={!!caption === on} onClick={() => edit('Pie', (c) => section.write(c, { caption: on ? fresh() : null }))}>{on ? 'Con pie' : 'Sin pie'}</button>
          ))}
        </div>
      </div>
      {caption && (
        <>
          {field('lead', 'Entrada', caption.lead, (c) => c.lead, (_, lead) => ({ lead }))}
          {field('1', 'Línea 1', caption.lines[0], (c) => c.lines[0], (c, v) => ({ lines: [v, c.lines[1]] }))}
          {field('2', 'Línea 2', caption.lines[1], (c) => c.lines[1], (c, v) => ({ lines: [c.lines[0], v] }))}
        </>
      )}
    </>
  )
}

const LetterGroup = ({ comp, i }: { comp: Composition; i: number }) => {
  const hold = useLettering((s) => s.hold)
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  // the letter is not part of it: a letter's number is sent to the letter it was typed for, whichever is chosen by then
  const seat = useSeat()
  const o: LetterOverride = comp.letters[i] ?? {}
  const ch = shownChars(comp)[i], species = speciesOf(comp)
  const knob = (key: 'scale' | 'rotate' | 'dx' | 'dy' | 'grow' | 'web', label: string, min: number, max: number, step: number, def: number) => {
    const said = `${label}: letra ${i + 1}`
    return (
      <ParamRow
        key={key}
        of={[seat]}
        id={`lt-letter-${key}`}
        label={label}
        value={o[key] ?? def}
        min={min}
        max={max}
        step={step}
        base={def}
        modified={o[key] !== undefined && o[key] !== def}
        // for this letter: another under its number, or none, takes nothing
        onChange={(v, transient) => edit(said, (c) => (shownChars(c)[i] === ch ? setLetter(c, i, { [key]: clamp(v, min, max) }) : c), { transient })}
        onCommit={() => endGesture()}
        onHold={hold}
        onReset={() => edit(`Restablecer ${label}`, (c) => setLetter(c, i, { [key]: undefined }))}
      />
    )
  }
  return (
    <Knobs title={`Letra ${i + 1} · “${ch}”`}>
      <div className="prow" style={{ gridTemplateColumns: '1fr auto auto' }}>
        <span className="plabel">Semilla {o.seed ?? 'global'}</span>
        <button className="btn sm" onClick={() => edit(`Otra semilla: letra ${i + 1}`, (c) => setLetter(c, i, { seed: Math.floor(Math.random() * 2 ** 30) }))} title="Otra semilla para esta letra (R)"><Ic.Dice /> Otra</button>
        <button className="btn sm ghost" onClick={() => edit(`Restablecer letra ${i + 1}`, (c) => setLetter(c, i, null))} title="Quitar todos los ajustes de la letra (⌫)"><Ic.Reset /></button>
      </div>
      {knob('scale', 'Escala', 0.25, 4, 0.01, 1)}
      {species.letter.includes('rotate') && knob('rotate', 'Giro', -180, 180, 1, 0)}
      {knob('dx', 'Desplazar X', -3, 3, 0.005, 0)}
      {knob('dy', 'Desplazar Y', -3, 3, 0.005, 0)}
      {species.letter.includes('grow') && knob('grow', 'Crecimiento', 0, 1, 0.01, comp.style.grow)}
      {species.letter.includes('web') && knob('web', 'Telaraña', 0, 1, 0.01, comp.style.web)}
    </Knobs>
  )
}
