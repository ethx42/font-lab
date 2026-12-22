import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { PARAM_SPECS, defaultMaster, masterParams, outerLibrary, paramApplies, type ParamSpec, type Project } from '@lab/engine'
import { useStore, applyParam } from '../lib/store'
import { fontAt } from '../lib/engine'
import { rng } from '../lib/texts'
import { fmtVal } from '../lib/proposals'
import { FontDefs, TextLine } from '../components/EngineText'
import { inField } from '../lib/nav'
import { closeCriadero, openCriadero, useCriadero } from '../lib/criadero'
import { SAMPLE as BROOD_SAMPLE, cannotBreed, fontKind } from '../lib/criadero-fuente'
import { Criadero } from './Criadero'
import * as Ic from '../components/Icons'

type Group = ParamSpec['group']
const GROUPS: Group[] = ['Proporciones', 'Color', 'Forma', 'Remates', 'Ritmo']
const numeric = PARAM_SPECS.filter((s) => !s.options && s.min !== undefined && s.max !== undefined)
/** The knobs this family's library draws with: the others would vary nothing. */
const knobsOf = (p: Project) => numeric.filter((s) => paramApplies(p.library, masterParams(defaultMaster(p)), s.key))
const SHAPE: Group[] = ['Color', 'Forma', 'Remates']
const clamp = (s: ParamSpec, v: number) => Math.min(s.max!, Math.max(s.min!, v))
const SAMPLE = 'Hamburgefonstiv'
const COUNT = 8

const dv = (p: Project) => masterParams(defaultMaster(p)) as unknown as Record<string, number>

/** Same delta on every master (relative to the default master) keeps the family interpolable. */
const withDefaults = (base: Project, values: Record<string, number>) =>
  Object.entries(values).reduce((acc, [k, v]) => applyParam(acc, 'all', k as ParamSpec['key'], v), base)

const mutate = (base: Project, seed: number, temp: number, groups: Set<Group>) => {
  const r = rng(seed)
  const d = dv(base)
  const vals: Record<string, number> = {}
  for (const s of knobsOf(base)) {
    if (!groups.has(s.group)) continue
    const span = (s.max! - s.min!) * 0.5 * temp
    const step = s.step ?? 0.001
    vals[s.key] = Math.round(clamp(s, d[s.key] + (r() * 2 - 1) * span) / step) * step
  }
  return withDefaults(base, vals)
}

const lerpProject = (a: Project, b: Project, t: number): Project => ({
  ...a,
  masters: a.masters.map((m, i) => {
    const mb = masterParams(b.masters[i]) as unknown as Record<string, number>
    const ma = masterParams(m) as unknown as Record<string, number>
    return { ...m, params: { ...m.params, ...Object.fromEntries(numeric.map((s) => [s.key, ma[s.key] + (mb[s.key] - ma[s.key]) * t])) } }
  }),
})

const breed = (a: Project, b: Project, seed: number, temp: number, groups: Set<Group>) =>
  Array.from({ length: COUNT }, (_, i) => {
    const r = rng(seed * 977 + i)
    const da = dv(a), db = dv(b)
    const vals = Object.fromEntries(knobsOf(a).map((s) => [s.key, r() < 0.5 ? da[s.key] : db[s.key]]))
    return mutate(withDefaults(a, vals), seed * 31 + i, temp * 0.25, groups)
  })

const changes = (from: Project, to: Project) => {
  const a = dv(from), b = dv(to)
  return knobsOf(from)
    .map((s) => ({ s, d: (b[s.key] - a[s.key]) / (s.max! - s.min!) }))
    .filter((x) => Math.abs(x.d) > 0.004)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
}

const Cell = memo(function Cell({ id, p, base, text, size, n, onClick, current, caption }: { id: string; p: Project; base: Project; text: string; size: number; n?: number; onClick: () => void; current?: boolean; caption?: string }) {
  const loc = useStore((s) => s.location)
  const font = useMemo(() => fontAt(id, p, loc), [id, p, loc])
  const top = current || caption ? [] : changes(base, p).slice(0, 4)
  return (
    <button className={`vcell${current ? ' current' : ''}`} aria-pressed={!!n} onClick={onClick}>
      {n ? <span className="sel-n">{n}</span> : null}
      <FontDefs font={font} text={text} offThread />
      <TextLine font={font} text={text} size={size} missing="hide" offThread />
      <div className="vmeta">
        {caption ? <b>{caption}</b> : current ? <b>Diseño actual</b> : top.map(({ s }) => (
          <span key={s.key}>{s.label} <b>{fmtVal(dv(p)[s.key])}</b></span>
        ))}
      </div>
    </button>
  )
})

const NONE: string[] = []

/** The grid (adopt, interpolate, cross) or the Criadero; the grid's keys are off while the Criadero is open, since it is unmounted. */
const SkeletonVariations = () => {
  const open = useCriadero((s) => s.open === 'fuente')
  // switching to a family it cannot breed closes it, so the grid comes back
  const blocked = useStore((s) => !!cannotBreed(s.project))
  useEffect(() => { if (open && blocked) closeCriadero() }, [open, blocked])
  const [sample, setSample] = useState(BROOD_SAMPLE)
  return open && !blocked ? <FontBrood sample={sample} setSample={setSample} /> : <Grid sample={sample} />
}

const FontBrood = ({ sample, setSample }: { sample: string; setSample: (t: string) => void }) => {
  const project = useStore((s) => s.project)
  const locked = useCriadero((s) => s.gens[s.at]?.locks ?? NONE)
  const theme = useStore((s) => s.theme)
  const kind = useMemo(() => fontKind(project, sample, locked, theme), [project, sample, locked, theme])
  if (typeof kind === 'string') return null
  const tools = <input className="field" style={{ width: 130 }} value={sample} onChange={(e) => setSample(e.target.value || BROOD_SAMPLE)} aria-label="Texto de muestra del Criadero" title="Texto de muestra: sus letras son las que puedes fijar" />
  return <Criadero kind={kind} tools={tools} />
}

const Grid = ({ sample }: { sample: string }) => {
  const live = useStore((s) => s.project)
  const project = useDeferredValue(live)
  const edit = useStore((s) => s.edit)
  const [seed, setSeed] = useState(1)
  const [temp, setTemp] = useState(0.3)
  const [groups, setGroups] = useState<Set<Group>>(new Set(['Color', 'Forma', 'Remates']))
  const [bred, setBred] = useState<Project[] | null>(null)
  const [sel, setSel] = useState<number[]>([])
  const [interp, setInterp] = useState(false)
  const [text, setText] = useState(SAMPLE)

  const seeded = useMemo(() => Array.from({ length: COUNT }, (_, i) => mutate(project, seed * 1000 + i, temp, groups)), [project, seed, temp, groups])
  const list = bred ?? seeded
  const offered = useMemo(() => { const has = new Set(knobsOf(project).map((s) => s.group)); return GROUPS.filter((g) => has.has(g)) }, [project])
  const reroll = () => (setSeed((x) => x + 1), setBred(null), setSel([]), setInterp(false))
  const toggle = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i].slice(-2)))
  const adopt = (p: Project, label: string) => {
    edit(label, (cur) => ({ ...cur, masters: cur.masters.map((m, i) => ({ ...m, params: p.masters[i]?.params ?? m.params })) }))
    useStore.getState().toast({ text: `${label}. ${'⌘'}Z para deshacer.` })
  }
  const [a, b] = sel.map((i) => list[i])
  const steps = useMemo(() => (a && b ? [0, 1, 2, 3, 4, 5, 6].map((k) => lerpProject(a, b, k / 6)) : []), [a, b])
  const doBreed = () => a && b && (setBred(breed(a, b, seed + 7, temp, groups)), setSel([]), setInterp(false), setSeed((x) => x + 1))

  const brood = cannotBreed(live)
  const enter = () => { const s = useStore.getState(), kind = fontKind(s.project, sample, NONE, s.theme); if (typeof kind !== 'string') openCriadero(kind) }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (inField(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey || useStore.getState().paletteOpen) return
      if (e.key.toLowerCase() === 'c') return enter()
      if (e.key === 'r') reroll()
      if (e.key === 'i' && a && b) setInterp((x) => !x)
      if (e.key === 'b') doBreed()
      if (e.key === 'Enter' && sel.length === 1 && !(document.activeElement instanceof HTMLButtonElement)) adopt(list[sel[0]], 'Aplicar variación')
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  return (
    <>
      <div className="subbar">
        <button className="btn" onClick={reroll} title="Nueva tirada (R)"><Ic.Dice /> Nueva tirada</button>
        <label className="ctl" title="Cuánto se alejan las variaciones del diseño actual">
          Variación
          <input type="range" min={0.05} max={1} step={0.05} value={temp} onChange={(e) => (setTemp(+e.target.value), setBred(null))} aria-label="Variación" />
          <span className="tnum" style={{ width: 28 }}>{temp.toFixed(2)}</span>
        </label>
        <div className="seg" role="group" aria-label="Grupos que varían">
          {offered.map((g) => (
            <button key={g} aria-pressed={groups.has(g)} onClick={() => setGroups((s) => { const n = new Set(s); n.has(g) ? n.delete(g) : n.add(g); return n.size ? n : s })}>{g}</button>
          ))}
        </div>
        <input className="field" style={{ width: 160 }} value={text} onChange={(e) => setText(e.target.value || SAMPLE)} aria-label="Texto de muestra" />
        <span className="muted">semilla {seed}{bred ? ' · cruce' : ''}</span>
        <div style={{ flex: 1 }} />
        <button className="btn" disabled={!!brood} onClick={enter} title={brood || 'Criadero: camadas de familias enteras, juzgadas antes de verlas; lo que guardes es una propuesta (C)'}><Ic.Brood /> Criadero</button>
      </div>
      <div className="subbar" style={{ minHeight: 36 }}>
        <span className="muted">{sel.length === 0 ? 'Elige una variación para aplicarla, o dos para interpolar o cruzar.' : sel.length === 1 ? '1 elegida.' : '2 elegidas.'}</span>
        <div style={{ flex: 1 }} />
        <button className="btn" disabled={sel.length !== 1} onClick={() => adopt(list[sel[0]], 'Aplicar variación')} title="Aplicar (↵)"><Ic.Check /> Aplicar</button>
        <button className="btn" disabled={sel.length !== 2} aria-pressed={interp} onClick={() => setInterp(!interp)} title="Interpolar (I)">Interpolar</button>
        <button className="btn" disabled={sel.length !== 2} onClick={doBreed} title="Cruzar: 8 hijos que mezclan los dos (B)">Cruzar</button>
      </div>
      <div className="scroll stage-pad" style={{ background: 'var(--app)' }}>
        {interp && a && b && (
          <section style={{ marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Interpolación 1 → 2 <span className="muted" style={{ fontWeight: 400 }}>clic para aplicar un paso</span></h3>
            <div className="interp">
              {steps.map((p, k) => (
                <Cell key={k} id={`vi${k}`} p={p} base={project} text={text.slice(0, 6)} size={36} caption={`${Math.round((k / 6) * 100)}%`} onClick={() => adopt(p, `Aplicar interpolación ${Math.round((k / 6) * 100)}%`)} />
              ))}
            </div>
          </section>
        )}
        <div className="vgrid">
          <Cell id="vcur" p={project} base={project} text={text} size={48} current onClick={() => setSel([])} />
          {list.map((p, i) => (
            <Cell key={i} id={`v${i}`} p={p} base={project} text={text} size={48} n={sel.includes(i) ? sel.indexOf(i) + 1 : undefined} onClick={() => toggle(i)} />
          ))}
        </div>
      </div>
    </>
  )
}

/** A family whose letters come from a piece has no knob of shape here: they live in the piece. */
export const Variations = () => {
  const born = useStore((s) => (knobsOf(s.project).some((k) => SHAPE.includes(k.group)) ? '' : outerLibrary(s.project.library)?.noBreed))
  return born ? <p className="muted" style={{ padding: 'var(--s5)', maxWidth: 520 }}>{born} Para probar otra versión, cambia la pieza y vuelve a convertirla.</p> : <SkeletonVariations />
}
