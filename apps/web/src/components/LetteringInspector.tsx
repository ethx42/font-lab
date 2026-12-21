import { CanvasSchema, FinishSchema, LayoutSchema, LIMITS, StyleSchema, type BaselinePath, type Composition, type LetterOverride, type Style } from '@lab/lettering'
import { useStore } from '../lib/store'
import { useLettering } from '../lib/lettering'
import { setLetter, useViewComposition } from '../modes/Lettering'
import { acceptLetteringProposal, rejectLetteringProposal } from '../lib/lettering'
import { useCriadero } from '../lib/criadero'
import { Group } from './Inspector'
import { ParamRow } from './ParamRow'
import * as Ic from './Icons'

const STYLE_DEFAULTS = StyleSchema.parse({})
const FINISH_DEFAULTS = FinishSchema.parse({})
const LAYOUT_DEFAULTS = LayoutSchema.parse({})
const CANVAS_DEFAULTS = CanvasSchema.parse({})

type Knob<K extends string> = { key: K; label: string; hint: string; min: number; max: number; step: number }
// the genome is a weight vector, not a slider (the Criadero will breed it)
const STYLE: Knob<Exclude<keyof Style, 'genome'>>[] = [
  { key: 'grow', label: 'Crecimiento', hint: 'Cuánto brota cada letra: ramas, espinas, membranas.', min: 0, max: 1, step: 0.01 },
  { key: 'interlock', label: 'Enlace', hint: 'Bajo: puentes con cintura. Alto: garras que se cruzan y enganchan.', min: 0, max: 1, step: 0.01 },
  { key: 'symmetry', label: 'Simetría', hint: 'Ramas espejadas; por encima de 0.66 los sigilos forman emblema.', min: 0, max: 1, step: 0.01 },
  { key: 'chaos', label: 'Caos', hint: 'Deriva de ángulos, longitudes y curvatura.', min: 0, max: 1, step: 0.01 },
  { key: 'weight', label: 'Peso', hint: 'Grosor del trazo principal (fracción del em).', min: 0.03, max: 0.3, step: 0.005 },
  { key: 'whip', label: 'Látigos', hint: 'Longitud de los látigos en los extremos libres.', min: 0, max: 1, step: 0.01 },
  { key: 'swell', label: 'Nudos', hint: 'Engrosamiento en los nudos y uniones.', min: 0, max: 1, step: 0.01 },
  { key: 'web', label: 'Telaraña', hint: 'Nidos en los huecos y hilos entre puntas.', min: 0, max: 1, step: 0.01 },
  { key: 'drip', label: 'Goteo', hint: 'Gotas y estalactitas colgando de las curvas bajas.', min: 0, max: 1, step: 0.01 },
  { key: 'hook', label: 'Ganchos', hint: 'Curvatura final de látigos y garras.', min: 0, max: 1, step: 0.01 },
  { key: 'sigils', label: 'Sigilos', hint: 'Runas sueltas alrededor de la composición.', min: 0, max: 12, step: 1 },
  { key: 'silk', label: 'Seda', hint: '0: la telaraña de receta en cada hueco. Más: cada hueco teje la de su forma (orbe, sector, sábana, maraña, hilo suelto); cuanto más alto, más viejas y rotas.', min: 0, max: 1, step: 0.01 },
  { key: 'field', label: 'Campo', hint: 'Los huecos de las letras empujan ramas, pelos y telas hacia fuera. 0: apagado (giran o se cortan).', min: 0, max: 1, step: 0.01 },
  { key: 'reach', label: 'Alcance', hint: 'Hasta dónde llega el campo más allá del borde de cada hueco (fracción de su radio).', min: 0, max: 1, step: 0.01 },
  { key: 'noise', label: 'Ruido', hint: 'Temblor y curvatura: 0 ondas senoidales, 1 ruido coherente sin periodo visible.', min: 0, max: 1, step: 0.01 },
]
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
  const dirty = useLettering((s) => s.dirty)
  const saving = useLettering((s) => s.saving)
  const error = useLettering((s) => s.error)
  const preview = useLettering((s) => !!s.previewProposal)
  const criadero = useCriadero((s) => s.open) && !preview
  return (
    <aside className="inspector" aria-label="Inspector de lettering">
      <div className="insp-head">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <strong>Lettering</strong>
          <span className="muted">{working ? `${working.name} · ${saving ? 'guardando…' : dirty ? 'sin guardar' : `rev ${saved}`}` : ''}</span>
        </div>
        <div className="insp-note">{error ? <span style={{ color: 'var(--red)' }}>{error}</span> : preview ? <>Viendo una <b>propuesta</b>; los controles se activan al salir.</> : criadero ? <>En el <b>Criadero</b>: eliges crías en el lienzo; los controles vuelven al salir. Lo que guardes aparece aquí como propuesta.</> : <>Clic en una letra para elegirla, arrastra para moverla. <b>R</b> otra semilla, <b>C</b> Criadero.</>}</div>
      </div>
      <div className="scroll">
        <Proposals />
        {comp && !preview && !criadero && <Controls comp={comp} />}
      </div>
    </aside>
  )
}

const Proposals = () => {
  const proposals = useLettering((s) => s.proposals)
  const pid = useLettering((s) => s.previewProposal)
  const readOnly = useStore((s) => s.readOnly)
  if (!proposals.length) return null
  return (
    <Group title="Propuestas" count={proposals.length}>
      {proposals.map((p) => (
        <div className="prow" key={p.id} style={{ gridTemplateColumns: '1fr auto' }}>
          <span className="plabel" title={p.rationale}><span className="dot magenta" /> {p.title}</span>
          <span style={{ display: 'flex', gap: 4 }}>
            <button className="btn sm" aria-pressed={pid === p.id} onClick={() => useLettering.setState({ previewProposal: pid === p.id ? null : p.id })} title="Ver en el lienzo"><Ic.Eye /></button>
            <button className="btn sm ghost icon" disabled={readOnly} onClick={() => void rejectLetteringProposal(p.id)} aria-label="Rechazar"><Ic.X /></button>
            <button className="btn sm ai icon" disabled={readOnly} onClick={() => void acceptLetteringProposal(p.id)} aria-label="Aceptar"><Ic.Check /></button>
          </span>
          <div className="hint" style={{ display: 'block' }}>{p.author} · {p.name}</div>
        </div>
      ))}
    </Group>
  )
}

const Controls = ({ comp }: { comp: Composition }) => {
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const selected = useLettering((s) => s.selected)
  const row = <K extends string>(k: Knob<K>, value: number, base: number, apply: (c: Composition, v: number) => Composition, section: string) => (
    <ParamRow
      key={k.key}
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
      onReset={() => edit(`Restablecer ${k.label}`, (c) => apply(c, base))}
      resetTitle="Valor por defecto"
    />
  )
  const path = comp.layout.path
  return (
    <>
      {selected !== null && selected < [...comp.text].length && <LetterGroup comp={comp} i={selected} />}
      <Group title="Trazado">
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
      </Group>
      <Group title="Estilo">
        {STYLE.map((k) => row(k, comp.style[k.key], STYLE_DEFAULTS[k.key], (c, v) => ({ ...c, style: { ...c.style, [k.key]: k.step === 1 ? Math.round(v) : v } }), 'style'))}
      </Group>
      <Group title="Acabado">
        {row({ key: 'intensity', label: 'Intensidad', hint: 'Mono: nada. Grabado: más líneas. Plata: contraste y rayado de grafito. Cromo: brillo y bandas.', min: 0, max: 1, step: 0.01 }, comp.finish.intensity, FINISH_DEFAULTS.intensity, (c, v) => ({ ...c, finish: { ...c.finish, intensity: v } }), 'finish')}
        {row({ key: 'grain', label: 'Grano', hint: 'Aerógrafo (Plata, Cromo).', min: 0, max: 1, step: 0.01 }, comp.finish.grain, FINISH_DEFAULTS.grain, (c, v) => ({ ...c, finish: { ...c.finish, grain: v } }), 'finish')}
        {(['ink', 'background'] as const).map((k) => (
          <div className="prow" key={k} style={{ gridTemplateColumns: '1fr auto' }}>
            <label className="plabel" htmlFor={`lt-${k}`}>{k === 'ink' ? 'Tinta' : 'Fondo'}</label>
            <input id={`lt-${k}`} type="color" value={comp.finish[k]} onChange={(e) => edit(k === 'ink' ? 'Tinta' : 'Fondo', (c) => ({ ...c, finish: { ...c.finish, [k]: e.target.value } }), { transient: true })} onBlur={() => endGesture()} />
          </div>
        ))}
      </Group>
      <Group title="Lienzo" defaultOpen={false}>
        {row({ key: 'width', label: 'Ancho', hint: 'px', min: LIMITS.minCanvas, max: LIMITS.canvas, step: 10 }, comp.canvas.width, CANVAS_DEFAULTS.width, (c, v) => ({ ...c, canvas: { ...c.canvas, width: Math.round(v) } }), 'canvas')}
        {row({ key: 'height', label: 'Alto', hint: 'px', min: LIMITS.minCanvas, max: LIMITS.canvas, step: 10 }, comp.canvas.height, CANVAS_DEFAULTS.height, (c, v) => ({ ...c, canvas: { ...c.canvas, height: Math.round(v) } }), 'canvas')}
        {row({ key: 'padding', label: 'Margen', hint: 'Fracción del lado corto.', min: 0, max: 0.4, step: 0.005 }, comp.canvas.padding, CANVAS_DEFAULTS.padding, (c, v) => ({ ...c, canvas: { ...c.canvas, padding: v } }), 'canvas')}
      </Group>
    </>
  )
}

const LetterGroup = ({ comp, i }: { comp: Composition; i: number }) => {
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const o: LetterOverride = comp.letters[i] ?? {}
  const ch = [...comp.text][i]
  const knob = (key: 'scale' | 'rotate' | 'dx' | 'dy' | 'grow' | 'web', label: string, min: number, max: number, step: number, def: number) => (
    <ParamRow
      key={key}
      id={`lt-letter-${key}`}
      label={label}
      value={o[key] ?? def}
      min={min}
      max={max}
      step={step}
      base={def}
      modified={o[key] !== undefined && o[key] !== def}
      onChange={(v, transient) => edit(`${label}: letra ${i + 1}`, (c) => setLetter(c, i, { [key]: clamp(v, min, max) }), { transient })}
      onCommit={() => endGesture()}
      onReset={() => edit(`Restablecer ${label}`, (c) => setLetter(c, i, { [key]: undefined }))}
    />
  )
  return (
    <Group title={`Letra ${i + 1} · “${ch}”`}>
      <div className="prow" style={{ gridTemplateColumns: '1fr auto auto' }}>
        <span className="plabel">Semilla {o.seed ?? 'global'}</span>
        <button className="btn sm" onClick={() => edit(`Otra semilla: letra ${i + 1}`, (c) => setLetter(c, i, { seed: Math.floor(Math.random() * 2 ** 30) }))} title="Otra semilla para esta letra (R)"><Ic.Dice /> Otra</button>
        <button className="btn sm ghost" onClick={() => edit(`Restablecer letra ${i + 1}`, (c) => setLetter(c, i, null))} title="Quitar todos los ajustes de la letra (⌫)"><Ic.Reset /></button>
      </div>
      <div className="prow discrete">
        <span className="plabel">Variante</span>
        <div className="seg" role="group" aria-label="Variante" style={{ gridColumn: '2 / 4' }}>
          {[0, 1, 2, 3].map((v) => (
            <button key={v} aria-pressed={(o.variant ?? 0) === v} onClick={() => edit(`Variante ${v + 1}: letra ${i + 1}`, (c) => setLetter(c, i, { variant: v }))}>{v + 1}</button>
          ))}
        </div>
      </div>
      {knob('scale', 'Escala', 0.25, 4, 0.01, 1)}
      {knob('rotate', 'Giro', -180, 180, 1, 0)}
      {knob('dx', 'Desplazar X', -3, 3, 0.005, 0)}
      {knob('dy', 'Desplazar Y', -3, 3, 0.005, 0)}
      {comp.source.kind === 'organic' && knob('grow', 'Crecimiento', 0, 1, 0.01, comp.style.grow)}
      {comp.source.kind === 'organic' && knob('web', 'Telaraña', 0, 1, 0.01, comp.style.web)}
    </Group>
  )
}
