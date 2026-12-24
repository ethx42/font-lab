import { useMemo, useRef, useState } from 'react'
import { isSkin, skinDef, type StrokeEnd } from '@lab/engine'
import { useStore } from '../../lib/store'
import { MOD, useBareFont, useViewProject } from '../../lib/hooks'
import { glyphDef, glyphSet } from '../../lib/engine'
import { isEnd, nodesIn, segsIn } from '../../lib/draw'
import { gradeOf, pathsOf } from '../../lib/letter'
import { TOOLS, erase, isSmoothSel, mirror, setEnd, setGrade, setKind, setSmooth, setThickness, setTool, turn, useDraw, type Tool } from '../../lib/drawing'
import { addSketch, setSketch, useSketch } from '../../lib/sketch'
import * as Ic from '../../components/Icons'

const ICON: Record<Tool, () => React.JSX.Element> = { mover: Ic.Cursor, pluma: Ic.Pen, trazo: Ic.Stroke, rect: Ic.Rect, elipse: Ic.Ellipse, boceto: Ic.Image }

export const Toolbar = () => {
  const tool = useDraw((s) => s.tool), sketch = useSketch((s) => s.sketch), font = useBareFont('cur'), name = useStore((s) => s.glyph), file = useRef<HTMLInputElement>(null)
  const adv = (font.glyph(name) ?? font.guide(name))?.advance ?? 600
  return (
    <div className="float tools" role="toolbar" aria-label="Herramientas" aria-orientation="vertical">
      {TOOLS.map((t) => { const Icon = ICON[t.id]; return <button key={t.id} className="btn ghost icon" aria-pressed={tool === t.id} aria-label={t.label} title={`${t.label} (${t.key}). ${t.hint}`} onClick={() => setTool(t.id)}><Icon /><span className="k">{t.key}</span></button> })}
      <hr />
      <button className="btn ghost icon" aria-pressed={tool === 'boceto'} aria-label="Boceto de fondo" title={sketch ? 'Boceto de fondo: mover, tamaño y opacidad' : 'Boceto de fondo: elige una imagen para calcar (también puedes pegarla o soltarla). Se queda en este navegador'} onClick={() => (sketch ? setTool(tool === 'boceto' ? 'mover' : 'boceto') : file.current?.click())}><Ic.Image /></button>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (f) void addSketch(f, font.metrics, adv / 2).then(() => setTool('boceto'))
      }} />
    </div>
  )
}

const ENDS: [StrokeEnd, string][] = [['auto', 'Automático'], ['flat', 'Plano'], ['round', 'Redondo'], ['serif', 'Serifa'], ['serif-l', 'Serifa izquierda'], ['serif-r', 'Serifa derecha']]
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const Thickness = ({ value }: { value: number }) => {
  const [text, setText] = useState<string | null>(null)
  const send = () => { const v = parseFloat((text ?? '').replace(',', '.')); setText(null); if (Number.isFinite(v) && v !== value) setThickness(v) }
  return (
    <label className="ctl" title="Cuánto aprieta la pluma aquí: 1 es el grosor de las perillas. También se arrastra en el lienzo">
      Grosor ×<input className="field num" aria-label="Grosor del trazo en los puntos elegidos" value={text ?? String(value)} onFocus={(e) => (setText(String(value)), e.target.select())} onChange={(e) => setText(e.target.value)} onBlur={send} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  )
}

/** One line over the canvas: what the tool does, or what can be done with the points in hand. */
export const ContextBar = () => {
  const { tool, sel, draft, fresh, loose } = useDraw(), sketch = useSketch((s) => s.sketch)
  const name = useStore((s) => s.glyph), project = useStore((s) => s.project), font = useBareFont('cur')
  const grade = gradeOf(project.glyphEdits[name]), here = font.has(name), def = glyphDef(name, project)
  const paths = useMemo(() => (fresh || !sel.size ? [] : pathsOf(font.project, font.params, name)), [fresh, sel, font, name])
  const nodes = nodesIn(paths, sel), segs = segsIn(paths, sel), smooth = nodes.length > 0 && isSmoothSel(paths), corner = nodes.every(([pi, n]) => !isSmoothSel(paths, [[pi, n]])), kinds = new Set(segs.map(([pi, si]) => paths[pi].segs[si].kind))
  const ends = grade === 'trazo' ? nodes.filter(([pi, n]) => isEnd(paths[pi], n)) : [], only = ends.length === 1 && nodes.length === 1 ? ends[0] : null, which = only && only[1] ? 1 : 0
  if (tool === 'boceto' && sketch) return (
    <div className="float bar" role="group" aria-label="Boceto">
      <label className="ctl">Opacidad <input type="range" min={0.05} max={1} step={0.05} value={sketch.opacity} onChange={(e) => setSketch({ opacity: +e.target.value })} /></label>
      <span className="muted">Arrastra para moverlo y la esquina para el tamaño</span>
      <button className="btn sm ghost" onClick={() => (setSketch(null), setTool('mover'))}>Quitar</button>
      <button className="btn sm" onClick={() => setTool('mover')}>Listo</button>
    </div>
  )
  if (tool !== 'mover' || draft) {
    const t = TOOLS.find((x) => x.id === tool)
    return t ? <div className="float bar" role="status"><b>{t.label}</b><span className="muted">{draft ? (draft.kind === 'trazo' ? 'Esc o ↵ termina el trazo · ⌫ quita el último punto · clic en el primero lo cierra' : 'Clic en el primer punto cierra · ⌫ quita el último · Esc cierra y termina') : t.hint}</span></div> : null
  }
  if (!nodes.length) {
    if (here || fresh || !def || def.category === 'space') return null
    return (
      <div className="float bar" role="group" aria-label={`Empezar ${name}`}>
        <button className="btn sm primary" onClick={() => setTool('pluma')}><Ic.Pen /> Dibujar</button>
        <button className="btn sm" onClick={() => setTool('trazo')} title="Dibuja solo el esqueleto: el grosor lo ponen las perillas"><Ic.Stroke /> Con trazos</button>
        {project.blank && !project.extra?.some((o) => o.name === name) && <button className="btn sm" onClick={() => setGrade('perillas')} title="Se queda la de las perillas, como en la guía">Conservar la guía</button>}
      </div>
    )
  }
  const slab = font.params.serif !== 'none', ws = [...new Set(nodes.map(([pi, n]) => paths[pi].ws?.[n] ?? 1))]
  return (
    <div className="float bar" role="group" aria-label="Puntos elegidos">
      <span className="muted nowrap">{count(nodes.length, 'punto', 'puntos')}</span>
      <div className="seg" role="group" aria-label="Tipo de punto">
        <button aria-pressed={corner} onClick={() => setSmooth(false)} title="Los tiradores van cada uno por su lado (doble clic en el punto)">Esquina</button>
        <button aria-pressed={smooth} onClick={() => setSmooth(true)} title="La línea pasa sin quebrarse (doble clic en el punto)">Suave</button>
      </div>
      {segs.length > 0 && (
        <div className="seg" role="group" aria-label="Tipo de tramo">
          <button aria-pressed={kinds.size === 1 && kinds.has('L')} onClick={() => setKind('L')}>Recta</button>
          <button aria-pressed={kinds.size === 1 && kinds.has('C')} onClick={() => setKind('C')}>Curva</button>
        </div>
      )}
      {grade === 'trazo' && <Thickness value={ws.length === 1 ? ws[0] : 1} />}
      {only && (
        <select className="field" aria-label="Cómo termina el trazo" title="Cómo termina el trazo aquí" value={paths[only[0]].ends?.[which] ?? 'auto'} onChange={(e) => setEnd(only[0], which, e.target.value as StrokeEnd)}>
          {ENDS.map(([id, label]) => <option key={id} value={id} disabled={id.startsWith('serif') && !slab}>{id === 'auto' ? 'Final automático' : label}{id === 'serif' && !slab ? ' (elige antes una serifa en Remates)' : ''}</option>)}
        </select>
      )}
      <span className="sep" />
      <button className="btn sm ghost icon" onClick={() => mirror('h')} aria-label="Voltear en horizontal" title="Voltear en horizontal"><Ic.FlipH /></button>
      <button className="btn sm ghost icon" onClick={() => mirror('v')} aria-label="Voltear en vertical" title="Voltear en vertical"><Ic.FlipV /></button>
      <button className="btn sm ghost" onClick={turn} title={grade === 'trazo' ? 'El trazo empieza por el otro lado' : 'Cambia tinta por hueco: invierte la dirección del contorno'}>Invertir</button>
      <button className="btn sm ghost" onClick={erase} title="Borrar (⌫)">Borrar</button>
    </div>
  )
}

export const Hud = ({ s, zoom, fit, filled, setFilled, bones, setBones }: { s: number; zoom: (f: number) => void; fit: () => void; filled: boolean; setFilled: (on: boolean) => void; bones: boolean; setBones: (on: boolean) => void }) => {
  const knobs = useDraw((x) => x.knobs), weights = useDraw((x) => x.weights), skin = useDraw((x) => x.skin), wears = useViewProject().skin, touching = useDraw((x) => x.touching)
  const name = useStore((x) => x.glyph), edit = useStore((x) => x.project.glyphEdits[x.glyph]), many = useStore((x) => x.project.masters.length > 1), solid = useStore((x) => !!glyphDef(x.glyph, x.project)?.base || !glyphSet(x.project).has.has(x.glyph)), grade = gradeOf(edit), moved = edit?.nudges?.length ?? 0
  return (
    <div className="float hud">
      <button className="btn sm ghost icon" onClick={() => zoom(0.8)} title={`Alejar (${MOD}−)`} aria-label="Alejar">−</button>
      <span className="val tnum">{Math.round(s * 1000) / 10}%</span>
      <button className="btn sm ghost icon" onClick={() => zoom(1.25)} title={`Acercar (${MOD}+)`} aria-label="Acercar">+</button>
      <button className="btn sm ghost" onClick={fit} title={`Encajar (${MOD}0)`}>Encajar</button>
      <span className="sep" />
      <button className="btn sm ghost" aria-pressed={filled} onClick={() => setFilled(!filled)} title="Vista rellena (mantén Espacio)"><Ic.Eye /> Relleno</button>
      {grade === 'perillas' && !touching
        ? <button className="btn sm ghost" aria-pressed={bones && !solid} disabled={solid} onClick={() => setBones(!bones)} title="El esqueleto de las perillas: sus nodos también se arrastran">Esqueleto</button>
        : <button className="btn sm ghost" aria-pressed={knobs} onClick={() => useDraw.setState({ knobs: !knobs })} title="Ver detrás la letra que darían las perillas">Guía</button>}
      {many && <button className="btn sm ghost" aria-pressed={weights} onClick={() => useDraw.setState({ weights: !weights })} title="Ver detrás los otros pesos maestros">Otros pesos</button>}
      {wears && isSkin(wears.id) && <button className="btn sm ghost" aria-pressed={skin} onClick={() => useDraw.setState({ skin: !skin })} title={`Ver la letra con la piel ${skinDef(wears.id).label}, como sale en la fuente. Lo que se edita es siempre la letra sin piel`}>Piel</button>}
      {!!moved && grade === 'perillas' && (
        <>
          <span className="sep" />
          <button className="btn sm ghost" onClick={() => useStore.getState().setGlyphEdit(name, (e) => ({ ...e, nudges: [] }), `${name}: restablecer nodos`)}><Ic.Reset /> {count(moved, 'nodo', 'nodos')}</button>
        </>
      )}
    </div>
  )
}
