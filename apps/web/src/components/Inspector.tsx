import { memo, useCallback, useMemo, useState } from 'react'
import { INTENTS, PARAM_SPECS, NUMERIC_PARAMS, defaultMaster, paramApplies, libraryReads, paramInapplicable, type Intent, type ParamSpec, type Params, type Project, type NumericParam } from '@lab/engine'
import { useStore, masterValue } from '../lib/store'
import { useViewProject } from '../lib/hooks'
import { glyphDef } from '../lib/engine'
import { gradeOf } from '../lib/letter'
import { DrawingNotes } from './DrawingNotes'
import { DrawnMargins, SelectionFields } from './LetterFields'
import { DraftArea, DraftField } from './DraftField'
import { ParamRow, fmtNum } from './ParamRow'
import { SkinSection } from './SkinSection'
import * as Ic from './Icons'

const GROUPS: ParamSpec['group'][] = ['Proporciones', 'Color', 'Forma', 'Remates', 'Ritmo']

/** Hard floors so the experimental zone can't produce degenerate geometry from the slider alone (typing can still go further). */
const FLOOR: Partial<Record<keyof Params, number>> = { weight: 8, width: 0.3, serifLength: 0, serifWeight: 0.1, overshoot: 0, spacing: 0.2, joinThin: 0.05, roundComp: 0.8, terminalCut: 0 }
const CEIL: Partial<Record<keyof Params, number>> = { terminalCut: 1, contrast: 0.95 }
export const extent = (s: ParamSpec) => {
  const span = (s.max! - s.min!) * 0.25
  return { lo: Math.max(s.min! - span, FLOOR[s.key] ?? -Infinity), hi: Math.min(s.max! + span, CEIL[s.key] ?? Infinity) }
}

const DISCRETE_LABEL: Record<string, string> = { flat: 'Plano', round: 'Redondo', none: 'Sin serifa', slab: 'Slab', bracket: 'Romana', classic: 'Clásico', exact: 'Exacto' }

export const Group = ({ title, children, defaultOpen = true, count }: { title: string; children: React.ReactNode; defaultOpen?: boolean; count?: React.ReactNode }) => {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="pgroup">
      <button className="group-h" onClick={() => setOpen(!open)} aria-expanded={open}>
        {title}
        {count && <span className="muted">{count}</span>}
      </button>
      {open && <div style={{ paddingBottom: 6 }}>{children}</div>}
    </section>
  )
}

/** The knobs that still reach a letter with an outline of its own. */
const REACHES = new Set<keyof Params>(['slant', 'spacing'])

type Knobs = Pick<Project, 'masters' | 'axes' | 'library'>
/** Dragging points changes the project on every frame, never its masters: the knobs stay as they are. */
const MasterParams = () => {
  const masters = useStore((s) => s.project.masters), axes = useStore((s) => s.project.axes), library = useStore((s) => s.project.library), view = useViewProject()
  const project = useMemo((): Knobs => ({ masters, axes, library }), [masters, axes, library])
  const drawn = useStore((s) => (s.mode === 'glyph' && s.project.glyphEdits[s.glyph]?.drawing?.kind === 'outline' ? s.glyph : null))
  return <KnobRows project={project as Project} viewMasters={view.masters} drawn={drawn} />
}
const KnobRows = memo(function KnobRows({ project, viewMasters, drawn }: { project: Project; viewMasters: Project['masters']; drawn: string | null }) {
  const baseline = useStore((s) => s.baseline)
  const target = useStore((s) => s.target)
  const family = useStore((s) => s.project.id)
  const previewing = viewMasters !== project.masters, viewP = previewing ? { ...project, masters: viewMasters } : project
  const setParam = useStore((s) => s.setParam)
  const endGesture = useStore((s) => s.endGesture)
  const resetParam = useStore((s) => s.resetParam)
  const commit = useCallback(() => endGesture(useStore.getState().lastLabel || 'Editar parámetro'), [endGesture])
  // applicability only depends on family-wide params (library, construction, terminal, serif)
  const na = (k: keyof Params) => paramInapplicable(project.library, defaultMaster(project).params, k)
  return (
    <>
      {drawn && <div className="insp-note idle-note">A «{drawn}» solo le llegan <b>Inclinación</b> y <b>Espaciado</b>: tiene contorno propio. Las demás perillas cambian el resto de la fuente.</div>}
      {GROUPS.map((g) => {
        const specs = PARAM_SPECS.filter((s) => s.group === g && libraryReads(project.library, s.key))
        if (!specs.length) return null
        const changed = specs.filter((s) => masterValue(project, target, s.key) !== masterValue(baseline, target, s.key)).length
        return (
          <Group key={g} title={g} count={changed ? `${changed} modificado${changed > 1 ? 's' : ''}` : undefined}>
            {specs.map((s) => <div key={s.key} className={drawn && !REACHES.has(s.key) ? 'idle' : undefined}>{((s: ParamSpec) => {
              const v = masterValue(project, target, s.key)
              const b = masterValue(baseline, target, s.key)
              if (s.options) {
                const off = na(s.key)
                return (
                  <div className={`prow discrete${off ? ' na' : ''}`} key={s.key} title={off ?? s.hint}>
                    <span className="plabel">
                      {v !== b && <span className="dot cyan" />}
                      {s.label}
                    </span>
                    <div className="seg" role="group" aria-label={s.label} style={{ gridColumn: '2 / 4' }}>
                      {s.options.map((o) => (
                        <button key={o} aria-pressed={v === o} disabled={!!off} onClick={() => setParam(s.key, o)}>{DISCRETE_LABEL[o] ?? o}</button>
                      ))}
                    </div>
                    <div className="hint" style={{ display: 'block' }}>{off ?? `${s.hint} Afecta a toda la familia.`}</div>
                  </div>
                )
              }
              const { lo, hi } = extent(s)
              return (
                <ParamRow
                  key={s.key}
                  // a knob is one master's; one that is not interpolated is the family's
                  of={[family, s.interpolable ? target : '']}
                  id={`p-${s.key}`}
                  label={s.label}
                  hint={s.hint}
                  value={v as number}
                  min={s.min!}
                  max={s.max!}
                  step={s.step ?? 0.01}
                  lo={lo}
                  hi={hi}
                  base={b as number}
                  agent={previewing ? (masterValue(viewP, target, s.key) as number) : undefined}
                  modified={v !== b}
                  onChange={(x, t) => setParam(s.key, x, t)}
                  onCommit={commit}
                  onReset={() => resetParam(s.key)}
                  resetTitle={`Volver a ${fmtNum(b as number, s.step)} (guardado)`}
                  inactive={na(s.key)}
                />
              )
            })(s)}</div>)}
          </Group>
        )
      })}
    </>
  )
})

const GlyphSection = () => {
  const glyph = useStore((s) => s.glyph)
  const edit = useStore((s) => s.project.glyphEdits[glyph])
  const library = useStore((s) => s.project.library)
  const def = useStore((s) => glyphDef(glyph, s.project)), grade = gradeOf(edit), drawn = grade === 'contorno' || grade === 'trazo'
  const baseEdit = useStore((s) => (def?.base ? s.project.glyphEdits[def.base] : undefined))
  const setGlyphEdit = useStore((s) => s.setGlyphEdit)
  const endGesture = useStore((s) => s.endGesture)
  const [adding, setAdding] = useState('')
  const commit = () => endGesture(useStore.getState().lastLabel || `Editar ${glyph}`)
  const deltas = (edit?.paramDeltas ?? {}) as Record<string, number>
  const family = useStore((s) => defaultMaster(s.project).params)
  const project = useStore((s) => s.project.id)
  const available = NUMERIC_PARAMS.filter((k) => !(k in deltas) && paramApplies(library, family, k) && (grade !== 'contorno' || REACHES.has(k)))
  const count = (!drawn && edit?.lsb ? 1 : 0) + (!drawn && edit?.rsb ? 1 : 0) + Object.keys(deltas).length + (drawn ? 0 : edit?.nudges?.length ?? 0)
  return (
    <Group title={`Glifo ${glyph}`} count={[grade !== 'perillas' && { retoque: 'retoque', trazo: 'trazo propio', contorno: 'contorno propio' }[grade], count ? `${count} ajuste${count > 1 ? 's' : ''}` : grade === 'perillas' && 'sin ajustes'].filter(Boolean).join(' · ')}>
      <SelectionFields />
      {drawn && <DrawnMargins name={glyph} />}
      {grade !== 'perillas' && <DrawingNotes name={glyph} />}
      {def?.base && !edit?.drawing && <div className="insp-note" style={{ padding: '0 12px 6px' }}>Compuesto de <b>{def.base}</b>: hereda su contorno{baseEdit ? ' y sus ajustes' : ''}. Los márgenes son propios.</div>}
      {!drawn && (['lsb', 'rsb'] as const).map((k) => (
        <ParamRow
          key={k}
          of={[project, glyph]}
          id={`g-${k}`}
          label={k === 'lsb' ? 'Margen izquierdo Δ' : 'Margen derecho Δ'}
          hint="Delta sobre el margen calculado por el espaciado paramétrico. Se aplica a todos los masters."
          value={edit?.[k] ?? 0}
          min={-80}
          max={80}
          step={1}
          lo={-160}
          hi={160}
          base={0}
          modified={!!edit?.[k]}
          onChange={(v, t) => setGlyphEdit(glyph, (e) => ({ ...e, [k]: Math.round(v) }), `${glyph}: ${k} ${v > 0 ? '+' : ''}${Math.round(v)}`, t)}
          onCommit={commit}
          onReset={() => setGlyphEdit(glyph, (e) => ({ ...e, [k]: 0 }), `${glyph}: restablecer ${k}`)}
        />
      ))}
      {Object.entries(deltas).map(([k, v]) => {
        const s = PARAM_SPECS.find((x) => x.key === k)!
        const span = (s.max! - s.min!) * 0.3
        return (
          <ParamRow
            key={k}
            of={[project, glyph]}
            id={`gd-${k}`}
            label={`${s.label} Δ`}
            hint={`Delta sólo para «${glyph}» sobre el ADN del master. ${s.hint}`}
            value={v}
            min={-span}
            max={span}
            step={s.step ?? 0.01}
            base={0}
            modified={!!v}
            onChange={(x, t) => setGlyphEdit(glyph, (e) => ({ ...e, paramDeltas: { ...e.paramDeltas, [k]: x } }), `${glyph}: ${s.label} Δ ${fmtNum(x, s.step)}`, t)}
            onCommit={commit}
            onReset={() => setGlyphEdit(glyph, (e) => {
              const pd = { ...e.paramDeltas } as Record<string, number>
              delete pd[k]
              return { ...e, paramDeltas: pd as Partial<Record<NumericParam, number>> }
            }, `${glyph}: quitar Δ ${s.label}`)}
            resetTitle="Quitar este ajuste"
            inactive={grade === 'contorno' && !REACHES.has(k as keyof Params) ? 'No llega a un contorno propio.' : undefined}
          />
        )
      })}
      <div className="prow" style={{ gridTemplateColumns: '1fr' }}>
        <select className="field" value={adding} aria-label="Añadir ajuste de parámetro a este glifo" onChange={(e) => {
          const k = e.target.value
          setAdding('')
          if (k) setGlyphEdit(glyph, (ed) => ({ ...ed, paramDeltas: { ...ed.paramDeltas, [k]: (PARAM_SPECS.find((s) => s.key === k)!.step ?? 0.01) * 2 } }), `${glyph}: añadir Δ ${k}`)
        }}>
          <option value="">Añadir ajuste de parámetro…</option>
          {available.map((k) => (
            <option key={k} value={k}>{PARAM_SPECS.find((s) => s.key === k)?.label}</option>
          ))}
        </select>
      </div>
      {!drawn && !!edit?.nudges?.length && (
        <div className="prow" style={{ gridTemplateColumns: '1fr auto' }}>
          <span className="plabel"><span className="dot cyan" />{edit.nudges.length} nodo{edit.nudges.length > 1 ? 's' : ''} movido{edit.nudges.length > 1 ? 's' : ''}</span>
          <button className="btn sm" onClick={() => setGlyphEdit(glyph, (e) => ({ ...e, nudges: [] }), `${glyph}: restablecer nodos`)}>Restablecer nodos</button>
        </div>
      )}
      <div className="prow" style={{ gridTemplateColumns: '1fr' }}>
        <DraftArea
          key={glyph}
          of={[project, glyph]}
          className="field"
          rows={2}
          placeholder="Nota para este glifo (la leen también los agentes)"
          value={edit?.note ?? ''}
          live={false}
          gesture={{ send: (note) => setGlyphEdit(glyph, (x) => ({ ...x, note }), `${glyph}: nota`) }}
          aria-label="Nota del glifo"
        />
      </div>
      {count > 0 && (
        <div style={{ padding: '2px 12px 6px' }}>
          <button className="btn sm ghost" onClick={() => setGlyphEdit(glyph, ({ drawing, retouch, note, ...e }) => ({ drawing, retouch, note, ...(drawn && { lsb: e.lsb, rsb: e.rsb, nudges: e.nudges }) }), `${glyph}: quitar todos los ajustes`)}>Quitar todos los ajustes de {glyph}</button>
        </div>
      )}
    </Group>
  )
}

const KerningSection = memo(function KerningSection() {
  const k = useStore((s) => s.project.kerning)
  const project = useStore((s) => s.project.id)
  const edit = useStore((s) => s.edit)
  const endGesture = useStore((s) => s.endGesture)
  const manual = Object.keys(k.manual).length
  const setK = (patch: Partial<Project['kerning']>, label: string, transient?: boolean) => edit(label, (p) => ({ ...p, kerning: { ...p.kerning, ...patch } }), { transient })
  return (
    <Group title="Kerning" defaultOpen={false} count={`${manual} manual${manual === 1 ? '' : 'es'}`}>
      <div className="prow discrete">
        <span className="plabel">Automático por clases</span>
        <div className="seg" style={{ gridColumn: '2 / 4' }}>
          <button aria-pressed={k.auto} onClick={() => setK({ auto: true }, 'Kerning automático activado')}>Sí</button>
          <button aria-pressed={!k.auto} onClick={() => setK({ auto: false }, 'Kerning automático desactivado')}>No</button>
        </div>
      </div>
      <ParamRow of={[project]} id="k-strength" label="Fuerza" hint="Multiplicador del kerning automático." value={k.strength} min={0} max={2} step={0.05} onChange={(v, t) => setK({ strength: v }, `Fuerza de kerning ${v.toFixed(2)}`, t)} onCommit={() => endGesture('Fuerza de kerning')} />
      {manual > 0 && (
        <div style={{ padding: '2px 12px 6px' }}>
          <button className="btn sm ghost" onClick={() => setK({ manual: {} }, 'Borrar kerning manual')}>Borrar {manual} pares manuales</button>
        </div>
      )}
    </Group>
  )
})

const META: { key: keyof Project['meta']; label: string }[] = [
  { key: 'family', label: 'Familia' }, { key: 'designer', label: 'Diseño' }, { key: 'vendor', label: 'Vendor ID' }, { key: 'version', label: 'Versión' },
  { key: 'license', label: 'Licencia' }, { key: 'licenseUrl', label: 'URL de licencia' }, { key: 'description', label: 'Descripción' },
]

const INTENT: Record<Intent, [string, string]> = {
  texto: ['Texto', 'Para leer seguido: se revisa que las letras se distingan y que no falten caracteres.'],
  titular: ['Titulares', 'Para verse grande, en pocas palabras.'],
  experimental: ['Experimental', 'Sin exigirle que se lea: hay menos avisos sobre cómo se parecen las letras entre sí.'],
}
/** What the typeface is for: it decides how strict the lab's remarks are. */
const IntentRow = () => {
  const intent = useStore((s) => s.project.brief.intent), edit = useStore((s) => s.edit)
  return (
    <div className="prow" style={{ gridTemplateColumns: 'minmax(0, 1fr)', rowGap: 4 }}>
      <span className="plabel" id="intent">Para qué es</span>
      <div className="seg" role="group" aria-labelledby="intent">
        {INTENTS.map((k) => <button key={k} style={{ flex: 1 }} aria-pressed={intent === k} title={INTENT[k][1]} onClick={() => intent !== k && edit(`Para qué es: ${INTENT[k][0]}`, (p) => ({ ...p, brief: { ...p.brief, intent: k } }))}>{INTENT[k][0]}</button>)}
      </div>
      <div className="insp-note">{intent ? INTENT[intent][1] : 'Elige para qué la dibujas y el laboratorio ajusta sus avisos.'}</div>
    </div>
  )
}

const MetaSection = memo(function MetaSection() {
  const meta = useStore((s) => s.project.meta)
  const project = useStore((s) => s.project.id)
  const edit = useStore((s) => s.edit)
  return (
    <Group title="Familia y metadatos" defaultOpen={false}>
      <IntentRow />
      {META.map((m) => (
        <div className="prow" key={m.key} style={{ gridTemplateColumns: '96px 1fr' }}>
          <label className="plabel" htmlFor={`meta-${m.key}`}>{m.label}</label>
          <DraftField
            of={[project]}
            id={`meta-${m.key}`}
            className="field"
            value={meta[m.key]}
            live={false}
            gesture={{ send: (v) => edit(`${m.label}: ${v}`, (p) => ({ ...p, meta: { ...p.meta, [m.key]: v } })) }}
          />
        </div>
      ))}
    </Group>
  )
})

export const Inspector = () => {
  const masters = useStore((s) => s.project.masters)
  const project = useStore((s) => s.project)
  const target = useStore((s) => s.target)
  const loc = useStore((s) => s.location)
  const mode = useStore((s) => s.mode)
  const tm = masters.find((m) => m.id === target)
  const atMaster = masters.find((m) => project.axes.every((a) => (m.location[a.tag] ?? a.default) === (loc[a.tag] ?? a.default)))
  const where = project.axes.map((a) => `${a.tag} ${Math.round(loc[a.tag] ?? a.default)}`).join(' · ')
  const pickTarget = (id: string) => {
    const m = masters.find((x) => x.id === id)
    useStore.setState({ target: id, ...(m ? { location: { ...m.location } } : {}) })
  }
  const note = useMemo(() => {
    if (target === 'all') return <>Los cambios se aplican como <b>el mismo delta</b> en todos los masters (valores mostrados: {defaultMaster(project).name}).</>
    if (atMaster?.id === target) return <>Editando el master <b>{tm?.name}</b>{where ? <> en {where}</> : null}.</>
    return <>Ves {where}{atMaster ? ` (${atMaster.name})` : ' interpolado'}; editas el master <b>{tm?.name}</b>.</>
  }, [target, atMaster, tm, where, project])
  return (
    <aside className="inspector" aria-label="Inspector de ADN">
      <div className="insp-head">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <strong>ADN</strong>
          <span className="muted">{masters.length} masters</span>
        </div>
        <div className="seg" role="group" aria-label="Master a editar" style={{ alignSelf: 'stretch' }}>
          {masters.map((m) => (
            <button key={m.id} style={{ flex: 1 }} aria-pressed={target === m.id} onClick={() => pickTarget(m.id)}>{m.name}</button>
          ))}
          <button style={{ flex: 1 }} aria-pressed={target === 'all'} onClick={() => pickTarget('all')} title="Aplicar el mismo delta a todos los masters">Todos</button>
        </div>
        <div className="insp-note">{note}</div>
      </div>
      <div className="scroll">
        {(mode === 'glyph' || mode === 'rhythm' || mode === 'glyphs') && <GlyphSection />}
        <MasterParams />
        <SkinSection />
        <KerningSection />
        <MetaSection />
        <div style={{ padding: 12, display: 'flex', gap: 6, alignItems: 'center' }} className="muted">
          <Ic.Reset /> Restablecer vuelve al valor guardado. La franja rayada es zona experimental.
        </div>
      </div>
    </aside>
  )
}
