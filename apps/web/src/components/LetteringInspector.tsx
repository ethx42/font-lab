import { CanvasSchema, FinishSchema, LayoutSchema, LIMITS, LIQUID_PRESETS, LIQUID_PRINT, LiquidCaptionSchema, StyleSchema, liquidDefaults, liquidStyle, shownChars, speciesOf, type BaselinePath, type Composition, type LetterOverride, type LiquidCaption, type LiquidStyle, type Style } from '@lab/lettering'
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
const LIQUID: Knob<Exclude<keyof LiquidStyle, 'caption' | 'edition'>>[] = [
  { key: 'tension', label: 'Tensión', hint: 'Contraste: bajo, trazo parejo; alto, vientres hinchados y cuellos de hilo.', min: 0, max: 1, step: 0.01 },
  { key: 'tips', label: 'Puntas', hint: 'Largo y filo de puntas, púas y llamas.', min: 0, max: 1, step: 0.01 },
  { key: 'lean', label: 'Inclinación', hint: 'Cuánto se tumban las letras a la derecha.', min: -0.2, max: 0.5, step: 0.01 },
  { key: 'extend', label: 'Extensión', hint: 'Estira las letras a lo ancho; el trazo conserva su peso.', min: 0.6, max: 1.8, step: 0.01 },
  { key: 'entries', label: 'Entradas', hint: 'Rúbrica de entrada de la primera letra y salida de la última.', min: 0, max: 1, step: 0.01 },
  { key: 'fusion', label: 'Fusión', hint: 'Cuánto se derriten las letras vecinas. Por encima de 1 también salva los huecos pequeños entre ellas.', min: 0, max: 2, step: 0.01 },
  { key: 'overlap', label: 'Solape', hint: 'Cuánto se montan unas letras en otras; muy alto resta lectura.', min: 0, max: 1, step: 0.01 },
  { key: 'rhythm', label: 'Ritmo', hint: 'Cuánto difieren las letras: ancho, peso, inclinación, altura y ojo, con contraste entre vecinas. 1 iguala la variación de referencia; hasta 2 la exagera y resta lectura.', min: 0, max: 2, step: 0.01 },
]
const PATHS: { kind: BaselinePath['kind']; label: string; make: () => BaselinePath }[] = [
  { kind: 'line', label: 'Recta', make: () => ({ kind: 'line' }) },
  { kind: 'arc', label: 'Arco', make: () => ({ kind: 'arc', bend: 0.3 }) },
  { kind: 'diagonal', label: 'Diagonal', make: () => ({ kind: 'diagonal', angle: 24 }) },
]
// absent in pieces older than these knobs: 0
const PRINT: Knob<keyof typeof LIQUID_PRINT>[] = [
  { key: 'blacks', label: 'Negros', hint: 'Negro macizo en vientres, uniones y el lado en sombra, con reflejos finos por dentro. 0: contorno limpio.', min: 0, max: 1, step: 0.01 },
  { key: 'dryness', label: 'Sequedad', hint: 'Fotocopia gastada: los cortes de tono se deshilachan y se rayan a lo largo del trazo. 0: bordes limpios.', min: 0, max: 1, step: 0.01 },
  { key: 'variation', label: 'Variación', hint: 'La luz gira y cambia poco a poco a lo largo de la palabra. 0: el mismo reflejo en todas las letras.', min: 0, max: 1, step: 0.01 },
]
const ENVS: { id: Composition['finish']['env']; label: string; hint: string }[] = [
  { id: 'horizon', label: 'Horizonte', hint: 'Cielo blanco y suelo negro: charcos negros bajo cada curva.' },
  { id: 'studio', label: 'Estudio', hint: 'Fondo blanco con paredes oscuras: cantos negros parejos.' },
  { id: 'strips', label: 'Ventanas', hint: 'Estudio a oscuras con tres luces altas: cuerpo negro con franjas.' },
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
  const criadero = useCriadero((s) => s.open === 'lettering') && !preview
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
  const species = speciesOf(comp)
  const liquid = comp.source.kind === 'liquid' ? liquidStyle(comp.liquid) : null
  return (
    <>
      {selected !== null && selected < shownChars(comp).length && <LetterGroup comp={comp} i={selected} />}
      {liquid && (
        <Group title="Líquida">
          <div className="prow" style={{ gridTemplateColumns: '1fr' }}>
            <span className="plabel">Partir de</span>
            <div className="lt-presets" role="group" aria-label="Puntos de partida">
              {LIQUID_PRESETS.map((p) => (
                <button key={p.id} className="btn sm" aria-pressed={LIQUID.every((k) => liquid[k.key] === p.style[k.key]) && liquid.edition === p.style.edition} title={p.hint} onClick={() => edit(`Líquida: ${p.label}`, (c) => withLiquid(c, p.style))}>{p.label}</button>
              ))}
            </div>
          </div>
          {liquid.edition !== 2 && (
            <div className="prow" style={{ gridTemplateColumns: '1fr auto' }} title="Esta pieza conserva las letras con las que se hizo. En ella Ritmo solo cambia las alturas.">
              <span className="plabel">Primera edición</span>
              <button className="btn sm" onClick={() => edit('Líquida: edición nueva', (c) => withLiquid(c, { edition: 2 }))} title="Mismos ajustes con las letras nuevas y el ritmo completo. Se puede deshacer.">Pasar a la nueva</button>
            </div>
          )}
          {LIQUID.map((k) => row(k, liquid[k.key], liquidDefaults(liquid)[k.key], (c, v) => withLiquid(c, { [k.key]: v }), 'liquid'))}
          <Pie caption={liquid.caption} />
        </Group>
      )}
      {species.shared && <Group title="Trazado">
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
      </Group>}
      {species.shared && <Group title="Estilo">
        {STYLE.map((k) => row(k, comp.style[k.key], STYLE_DEFAULTS[k.key], (c, v) => ({ ...c, style: { ...c.style, [k.key]: k.step === 1 ? Math.round(v) : v } }), 'style'))}
      </Group>}
      <Group title="Acabado">
        {row({ key: 'intensity', label: 'Intensidad', hint: 'Mono: nada. Grabado: más líneas. Plata: contraste y rayado de grafito. Cromo: brillo y bandas. Cromo líquido: más reflejo negro.', min: 0, max: 1, step: 0.01 }, comp.finish.intensity, FINISH_DEFAULTS.intensity, (c, v) => ({ ...c, finish: { ...c.finish, intensity: v } }), 'finish')}
        {row({ key: 'grain', label: 'Grano', hint: 'Aerógrafo (Plata, Cromo) o papel impreso (Cromo líquido).', min: 0, max: 1, step: 0.01 }, comp.finish.grain, FINISH_DEFAULTS.grain, (c, v) => ({ ...c, finish: { ...c.finish, grain: v } }), 'finish')}
        {comp.finish.kind === 'liquid' && (
          <>
            {/* the liquid species arrives already fused: its own Fusión rules */}
            {!species.fused && row({ key: 'fusion', label: 'Fusión', hint: 'Cuánto se funden las letras entre sí: 0 solo se solapan; 1 se derriten en una masa.', min: 0, max: 1, step: 0.01 }, comp.finish.fusion, FINISH_DEFAULTS.fusion, (c, v) => ({ ...c, finish: { ...c.finish, fusion: v } }), 'finish')}
            {row({ key: 'inflate', label: 'Inflado', hint: 'Volumen: de placa con canto fino a globo.', min: 0, max: 1, step: 0.01 }, comp.finish.inflate, FINISH_DEFAULTS.inflate, (c, v) => ({ ...c, finish: { ...c.finish, inflate: v } }), 'finish')}
            {PRINT.map((k) => row(k, comp.finish[k.key] ?? 0, LIQUID_PRINT[k.key], (c, v) => ({ ...c, finish: { ...c.finish, [k.key]: v } }), 'finish'))}
            <div className="prow discrete" title="Lo que refleja el cromo.">
              <span className="plabel">Entorno</span>
              <div className="seg" role="group" aria-label="Entorno" style={{ gridColumn: '2 / 4' }}>
                {ENVS.map((e) => (
                  <button key={e.id} aria-pressed={comp.finish.env === e.id} title={e.hint} onClick={() => edit(`Entorno: ${e.label}`, (c) => ({ ...c, finish: { ...c.finish, env: e.id } }))}>{e.label}</button>
                ))}
              </div>
            </div>
            <div className="prow discrete" title="Tonos planos de la impresión: tinta y fondo, o con un gris intermedio.">
              <span className="plabel">Tonos</span>
              <div className="seg" role="group" aria-label="Tonos" style={{ gridColumn: '2 / 4' }}>
                {[2, 3].map((n) => (
                  <button key={n} aria-pressed={comp.finish.tones === n} onClick={() => edit('Tonos', (c) => ({ ...c, finish: { ...c.finish, tones: n } }))}>{n}</button>
                ))}
              </div>
            </div>
          </>
        )}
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

const withLiquid = (c: Composition, patch: Partial<LiquidStyle>): Composition => ({ ...c, liquid: { ...liquidStyle(c.liquid), ...patch } })

const Pie = ({ caption }: { caption: LiquidCaption | null }) => {
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const set = (patch: Partial<LiquidCaption>) => edit('Pie', (c) => withLiquid(c, { caption: { ...(liquidStyle(c.liquid).caption ?? LiquidCaptionSchema.parse({})), ...patch } }), { transient: true })
  const field = (id: string, label: string, value: string, max: number, apply: (v: string) => Partial<LiquidCaption>) => (
    <div className="prow" style={{ gridTemplateColumns: '1fr 1.6fr' }}>
      <label className="plabel" htmlFor={`lt-pie-${id}`}>{label}</label>
      <input id={`lt-pie-${id}`} className="field" value={value} maxLength={max} onChange={(e) => set(apply(e.target.value))} onBlur={() => endGesture('Pie')} />
    </div>
  )
  return (
    <>
      <div className="prow discrete" title="Línea técnica pequeña bajo la palabra, compuesta en Lab Sans.">
        <span className="plabel">Pie</span>
        <div className="seg" role="group" aria-label="Pie" style={{ gridColumn: '2 / 4' }}>
          {[false, true].map((on) => (
            <button key={String(on)} aria-pressed={!!caption === on} onClick={() => edit('Pie', (c) => withLiquid(c, { caption: on ? LiquidCaptionSchema.parse({}) : null }))}>{on ? 'Con pie' : 'Sin pie'}</button>
          ))}
        </div>
      </div>
      {caption && (
        <>
          {field('lead', 'Entrada', caption.lead, 48, (lead) => ({ lead }))}
          {field('1', 'Línea 1', caption.lines[0], 48, (v) => ({ lines: [v, caption.lines[1]] }))}
          {field('2', 'Línea 2', caption.lines[1], 48, (v) => ({ lines: [caption.lines[0], v] }))}
        </>
      )}
    </>
  )
}

const LetterGroup = ({ comp, i }: { comp: Composition; i: number }) => {
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const o: LetterOverride = comp.letters[i] ?? {}
  const ch = shownChars(comp)[i], species = speciesOf(comp), forms = species.forms(comp, ch)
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
      {forms > 1 && <div className="prow discrete">
        <span className="plabel">Variante</span>
        <div className="seg" role="group" aria-label="Variante" style={{ gridColumn: '2 / 4' }}>
          {Array.from({ length: forms }, (_, v) => v).map((v) => (
            <button key={v} aria-pressed={((o.variant === undefined ? species.plainForm : o.variant % forms) === v)} onClick={() => edit(`Variante ${v + 1}: letra ${i + 1}`, (c) => setLetter(c, i, { variant: v }))}>{v + 1}</button>
          ))}
        </div>
      </div>}
      {knob('scale', 'Escala', 0.25, 4, 0.01, 1)}
      {species.letter.includes('rotate') && knob('rotate', 'Giro', -180, 180, 1, 0)}
      {knob('dx', 'Desplazar X', -3, 3, 0.005, 0)}
      {knob('dy', 'Desplazar Y', -3, 3, 0.005, 0)}
      {species.letter.includes('grow') && knob('grow', 'Crecimiento', 0, 1, 0.01, comp.style.grow)}
      {species.letter.includes('web') && knob('web', 'Telaraña', 0, 1, 0.01, comp.style.web)}
    </Group>
  )
}
