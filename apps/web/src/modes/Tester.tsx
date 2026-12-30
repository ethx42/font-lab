import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useDressed } from '../lib/dress'
import { recoverSnapshot } from '../lib/persistence'
import { snapshotName, useStore, type TesterSection, type Renderer } from '../lib/store'
import { useFont, useViewProject, useFontAt } from '../lib/hooks'
import { fontAt, drawnChars, type FontView } from '../lib/engine'
import { fontKey } from '../lib/preview'
import { useWarmFirst } from '../lib/warm'
import { PARAGRAPHS, WATERFALL_SIZES, adhesion, spacingStrings, TESTER_PRESETS } from '../lib/texts'
import { FontDefs, TextLine, Paragraph } from '../components/EngineText'
import { NumberField, type Of } from '../components/DraftField'
import * as Ic from '../components/Icons'

const SECTIONS: { id: TesterSection; label: string }[] = [
  { id: 'text', label: 'Texto' },
  { id: 'waterfall', label: 'Cascada' },
  { id: 'paragraphs', label: 'Párrafos' },
  { id: 'ui', label: 'Interfaz' },
  { id: 'spacing', label: 'Espaciado' },
]

/** Engine SVG while anything is moving; the compiled browser font once it matches the current state. */
const useEffectiveRenderer = (): 'engine' | 'font' => {
  const r = useStore((s) => s.tester.renderer)
  const fresh = useStore((s) => s.preview.status === 'ready' && s.preview.key === fontKey(s) && !s.gestureStart && !s.previewProposal)
  const ready = useStore((s) => s.preview.status === 'ready' || (s.preview.status === 'compiling' && !!s.preview.family))
  if (r === 'engine') return 'engine'
  if (r === 'font') return ready ? 'font' : 'engine'
  return fresh ? 'font' : 'engine'
}

type TextProps = { font: FontView; text: string; size: number; lh?: number; tracking?: number; para?: boolean; css?: boolean; maxWidth?: number }

const LabText = ({ font, text, size, lh = 1.3, tracking = 0, para, css, maxWidth }: TextProps) => {
  const missing = useStore((s) => s.tester.missing)
  if (css)
    return (
      <div style={{ fontFamily: 'var(--lab-font), var(--ui)', fontSynthesis: 'none', fontSize: size, lineHeight: lh, letterSpacing: `${tracking / 1000}em`, whiteSpace: para ? 'pre-wrap' : 'pre', color: 'var(--ink)', maxWidth, fontKerning: 'normal' }}>
        {text}
      </div>
    )
  return para ? <Paragraph font={font} text={text} size={size} lineHeight={lh} tracking={tracking} missing={missing} maxWidth={maxWidth} /> : <TextLine font={font} text={text} size={size} tracking={tracking} missing={missing} />
}

const Caption = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div className="spec-cap" style={style}>{children}</div>

const TextSection = ({ font, css }: { font: FontView; css: boolean }) => {
  const t = useStore((s) => s.tester)
  return (
    <>
      <div className="spec-block">
        <LabText font={font} text={t.text || ' '} size={t.size} lh={t.lineHeight} tracking={t.tracking} para css={css} />
      </div>
      {[48, 24, 14].map((px) => (
        <div className="spec-row" key={px}>
          <Caption>{px} px</Caption>
          <div className="spec-line"><LabText font={font} text={t.text} size={px} tracking={t.tracking} css={css} /></div>
        </div>
      ))}
    </>
  )
}

const WaterfallSection = ({ font, css }: { font: FontView; css: boolean }) => {
  const t = useStore((s) => s.tester)
  return (
    <>
      {WATERFALL_SIZES.map((px) => (
        <div className="spec-row" key={px}>
          <Caption>{px} px</Caption>
          <div className="spec-line"><LabText font={font} text={t.text || 'Handgloves'} size={px} tracking={t.tracking} css={css} /></div>
        </div>
      ))}
    </>
  )
}

const ParagraphSection = ({ font, css }: { font: FontView; css: boolean }) => {
  const t = useStore((s) => s.tester)
  const setTester = useStore((s) => s.setTester)
  const text = PARAGRAPHS[t.lang]
  return (
    <>
      <div className="seg" style={{ marginBottom: 20 }} role="group" aria-label="Idioma">
        {(['es', 'en', 'multi'] as const).map((l) => (
          <button key={l} aria-pressed={t.lang === l} onClick={() => setTester({ lang: l })}>{l === 'es' ? 'Español' : l === 'en' ? 'English' : 'Multilingüe'}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr 0.8fr', gap: 32, alignItems: 'start' }}>
        {[22, 15, 11].map((px) => (
          <div key={px}>
            <Caption style={{ textAlign: 'left', marginBottom: 8 }}>{px} px · {t.lineHeight.toFixed(2)}</Caption>
            <LabText font={font} text={text} size={px} lh={Math.max(t.lineHeight, 1.3)} tracking={t.tracking} para css={css} />
          </div>
        ))}
      </div>
    </>
  )
}

const UI_BODY = ['Producto', 'Precios', 'Docs', 'Entrar', 'Diseña con datos, no con suposiciones.', 'Prueba la tipografía en botones, tablas y formularios reales antes de publicarla.', 'Empezar gratis', 'Ver demo', 'Ritmo vertical', 'Mide el interlineado en contexto, no en el vacío.', 'Contraste', 'Comprueba la legibilidad en claro y en oscuro.', 'Correo electrónico', 'nombre@estudio.com', 'Introduce una dirección válida.', 'Plan', 'Usuarios', 'Total', 'Estudio', 'Equipo', 'Empresa', '3', '12', '48', '120,00 €', '480,00 €', '1.920,00 €', 'Guardar']
const UI_STRONG = ['Lumen', 'Diseña con datos, no con suposiciones.', 'Empezar gratis', 'Ritmo vertical', 'Contraste', 'Guardar']

const UIContext = ({ theme, body, strong, css }: { theme: 'light' | 'dark'; body: FontView; strong: FontView; css: boolean }) => {
  const tx = (text: string, size: number, o: { bold?: boolean; para?: boolean; max?: number; lh?: number } = {}) =>
    css ? (
      <span style={{ fontWeight: o.bold ? 700 : 400 }}>{text}</span>
    ) : o.para ? (
      <Paragraph font={o.bold ? strong : body} text={text} size={size} lineHeight={o.lh ?? 1.45} maxWidth={o.max} missing="hide" />
    ) : (
      <TextLine font={o.bold ? strong : body} text={text} size={size} missing="hide" />
    )
  return (
    <div className={`ctx ${theme}`}>
      <nav className="ctx-nav">
        <span className="logo">{tx('Lumen', 16, { bold: true })}</span>
        <a href="#">{tx('Producto', 14)}</a>
        <a href="#">{tx('Precios', 14)}</a>
        <a href="#">{tx('Docs', 14)}</a>
        <button className="ctx-btn sm sec">{tx('Entrar', 13)}</button>
      </nav>
      <div className="ctx-hero">
        <h1>{tx('Diseña con datos, no con suposiciones.', 36, { bold: true, para: true, max: 420, lh: 1.1 })}</h1>
        <div className="p">{tx('Prueba la tipografía en botones, tablas y formularios reales antes de publicarla.', 16, { para: true, max: 380 })}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="ctx-btn">{tx('Empezar gratis', 14, { bold: true })}</button>
          <button className="ctx-btn sec">{tx('Ver demo', 14)}</button>
        </div>
      </div>
      <div className="ctx-cards">
        <div className="ctx-card"><h4>{tx('Ritmo vertical', 15, { bold: true })}</h4><div className="p">{tx('Mide el interlineado en contexto, no en el vacío.', 13, { para: true })}</div></div>
        <div className="ctx-card"><h4>{tx('Contraste', 15, { bold: true })}</h4><div className="p">{tx('Comprueba la legibilidad en claro y en oscuro.', 13, { para: true })}</div></div>
      </div>
      <div className="ctx-form">
        <label>{tx('Correo electrónico', 13)}</label>
        <div className="ctx-input">{css ? <input defaultValue="nombre@estudio.com" aria-label="Correo" /> : tx('nombre@estudio.com', 14)}</div>
        <span className="err">{tx('Introduce una dirección válida.', 12)}</span>
      </div>
      <table className="ctx-table">
        <thead><tr><th>{tx('Plan', 13)}</th><th className="n">{tx('Usuarios', 13)}</th><th className="n">{tx('Total', 13)}</th></tr></thead>
        <tbody>
          {[['Estudio', '3', '120,00 €'], ['Equipo', '12', '480,00 €'], ['Empresa', '48', '1.920,00 €']].map((r) => (
            <tr key={r[0]}><td>{tx(r[0], 13)}</td><td className="n">{tx(r[1], 13)}</td><td className="n">{tx(r[2], 13)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const UISection = ({ font, css }: { font: FontView; css: boolean }) => {
  const p = useViewProject()
  const axis = p.axes[0]
  const loc = useStore((s) => s.location)
  const strongLoc = useMemo(() => (axis ? { ...loc, [axis.tag]: Math.min(axis.max, Math.max(loc[axis.tag] ?? axis.default, 700)) } : loc), [axis, loc])
  const strongLive = useFontAt('uib', p, strongLoc)
  const strong = useDeferredValue(strongLive)
  return (
    <>
      {!css && <FontDefs font={font} text={UI_BODY.join(' ')} />}
      {!css && <FontDefs font={strong} text={UI_STRONG.join(' ')} />}
      <div className="ctx-grid">
        <UIContext theme="light" body={font} strong={strong} css={css} />
        <UIContext theme="dark" body={font} strong={strong} css={css} />
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        {css ? 'Fuente real compilada (una instancia): el texto usa CSS, kerning y rasterizado del navegador.' : `Motor: titulares y botones a ${axis?.tag} ${strongLoc[axis?.tag ?? 'wght']}, texto a ${loc[axis?.tag ?? 'wght']}. Los caracteres sin dibujar se omiten.`}
      </p>
    </>
  )
}

const SpacingSection = ({ font, css }: { font: FontView; css: boolean }) => {
  const t = useStore((s) => s.tester)
  const [seed, setSeed] = useState(7)
  const chars = useMemo(() => drawnChars(font), [font.names, font.project.charset]) // eslint-disable-line react-hooks/exhaustive-deps
  const lines = spacingStrings(chars)
  const adh = adhesion(chars, 28, seed)
  const px = Math.min(t.size, 64)
  return (
    <>
      {lines.map((l) => (
        <div className="spec-block" key={l.label} style={{ marginBottom: 24 }}>
          <h3>{l.label}</h3>
          <LabText font={font} text={l.text} size={px} lh={1.35} tracking={t.tracking} para css={css} />
        </div>
      ))}
      <div className="spec-block">
        <h3>
          Texto de adhesión <span className="muted" style={{ fontWeight: 400 }}>sólo con los {chars.length} caracteres dibujados</span>
          <button className="btn sm ghost" onClick={() => setSeed(seed + 1)} title="Nueva tirada (semilla estable entre ediciones)"><Ic.Dice /> Nueva tirada</button>
        </h3>
        <LabText font={font} text={adh} size={Math.max(18, px * 0.6)} lh={1.45} tracking={t.tracking} para css={css} />
      </div>
    </>
  )
}

const allTextFor = (section: TesterSection, t: { text: string; lang: keyof typeof PARAGRAPHS }, font: FontView) => {
  if (section === 'paragraphs') return PARAGRAPHS[t.lang]
  if (section === 'spacing') {
    const chars = drawnChars(font)
    return spacingStrings(chars).map((l) => l.text).join(' ') + adhesion(chars, 400, 1) + chars.join('')
  }
  if (section === 'waterfall') return t.text || 'Handgloves'
  return t.text
}

const Body = ({ font, css }: { font: FontView; css: boolean }) => {
  const section = useStore((s) => s.tester.section)
  if (section === 'waterfall') return <WaterfallSection font={font} css={css} />
  if (section === 'paragraphs') return <ParagraphSection font={font} css={css} />
  if (section === 'ui') return <UISection font={font} css={css} />
  if (section === 'spacing') return <SpacingSection font={font} css={css} />
  return <TextSection font={font} css={css} />
}

/** The Tester's own values are one set for the lab, whatever typeface is on the page. The weight is not one of them: it is the typeface's view */
const LOOK: Of = ['tester']
const Num = ({ of, label, value, min, max, top, step, onChange, suffix }: { of: Of; label: string; value: number; min: number; max: number; /** where a typed number ends, if it does */ top?: number; step: number; onChange: (v: number) => void; suffix?: string }) => (
  <label className="ctl">
    {label}
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} aria-label={label} />
    <NumberField of={of} style={{ width: 48, height: 20 }} value={value} min={min} max={top} step={step} live onSet={onChange} aria-label={`${label} valor`} />
    {suffix && <span className="muted">{suffix}</span>}
  </label>
)

export const Tester = () => {
  const t = useStore((s) => s.tester)
  const setTester = useStore((s) => s.setTester), setLocation = useStore((s) => s.setLocation)
  const snapshots = useStore((s) => s.snapshots)
  const takeSnapshot = useStore((s) => s.takeSnapshot)
  const server = useStore((s) => s.server)
  const loc = useStore((s) => s.location)
  const live = useFont('cur')
  // not from the deferred font, which is the one before for a moment
  const typeface = useStore((s) => s.project.id)
  const font = useDeferredValue(live)
  const eff = useEffectiveRenderer()
  const dressed = useDressed(), snap = snapshots.find((s) => s.id === t.compare)
  const snapFont = useMemo(() => (snap ? fontAt('snap', snap.project, loc) : null), [snap, loc, dressed])
  const comparing = !!snapFont
  const allText = allTextFor(t.section, t, font)
  // Auto only switches to the compiled font when it can show the section faithfully: one weight, no undrawn characters
  const faithful = t.section !== 'ui' && [...allText].every((ch) => /\s/.test(ch) || font.cmap.has(ch))
  const css = eff === 'font' && !comparing && (t.renderer === 'font' || faithful)
  const axis = font.project.axes[0]
  // The first engine render waits for a worker to build the text's glyphs (espina: 130-180 ms, at page load or when the compiled
  // font is replaced) and keeps the compiled font, or a skeleton, meanwhile. Once the engine has drawn, edits stay live.
  const ready = useWarmFirst(font, allText, !css)
  const shownCss = useRef(false)
  const showCss = css || (!ready && shownCss.current)
  useEffect(() => {
    shownCss.current = showCss
  })
  return (
    <>
      <div className="subbar">
        <div className="seg" role="group" aria-label="Sección del tester">
          {SECTIONS.map((s) => (
            <button key={s.id} aria-pressed={t.section === s.id} onClick={() => setTester({ section: s.id })}>{s.label}</button>
          ))}
        </div>
        <div className="seg" role="group" aria-label="Render" title="Motor: SVG instantáneo del motor paramétrico. Fuente: TTF compilado por el servidor y cargado con FontFace.">
          {(['auto', 'engine', 'font'] as Renderer[]).map((r) => (
            <button key={r} aria-pressed={t.renderer === r} disabled={r === 'font' && server !== 'online'} onClick={() => setTester({ renderer: r })}>
              {r === 'auto' ? 'Auto' : r === 'engine' ? 'Motor' : 'Fuente real'}
            </button>
          ))}
        </div>
        <span className="muted" aria-live="polite" title={css && !faithful ? 'Los caracteres sin dibujar y las negritas usan la fuente del sistema' : undefined}>
          {comparing ? 'A/B con motor' : css ? (faithful ? 'Mostrando fuente real' : 'Fuente real (con sustituciones)') : t.renderer === 'auto' && eff === 'font' ? 'Motor (la fuente real no cubre esta sección)' : 'Mostrando motor'}
        </span>
        <div style={{ flex: 1 }} />
        <label className="ctl">
          A/B
          <select className="field" style={{ minWidth: 150, maxWidth: 320 }} value={t.compare ?? ''} onChange={(e) => setTester({ compare: e.target.value || null })} aria-label="Comparar con instantánea">
            <option value="">Sin comparar</option>
            {snapshots.map((s) => (
              <option key={s.id} value={s.id}>{snapshotName(s)}</option>
            ))}
          </select>
        </label>
        {snap && <button className="btn" onClick={() => (recoverSnapshot(snap), setTester({ compare: null }))} title="Vuelve a esa instantánea. Se puede deshacer">Recuperar</button>}
        <button className="btn" onClick={() => setTester({ compare: takeSnapshot().id })} title="Guarda el estado actual como A para comparar"><Ic.Camera /> Instantánea</button>
      </div>
      <div className="subbar">
        {(t.section === 'text' || t.section === 'waterfall') && (
          <>
            <input className="field" style={{ flex: 1, minWidth: 200, fontSize: 13 }} value={t.text} onChange={(e) => setTester({ text: e.target.value })} placeholder="Escribe para probar… (/nombre inserta un glifo)" aria-label="Texto de prueba" />
            <select className="field" value="" onChange={(e) => e.target.value && setTester({ text: TESTER_PRESETS.find((p) => p.id === e.target.value)!.text })} aria-label="Texto predefinido">
              <option value="">Textos…</option>
              {TESTER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </>
        )}
        {t.section !== 'ui' && <Num of={LOOK} label="Tamaño" value={t.size} min={8} max={300} step={1} onChange={(v) => setTester({ size: v })} suffix="px" />}
        {t.section !== 'ui' && t.section !== 'waterfall' && <Num of={LOOK} label="Interlínea" value={t.lineHeight} min={0.8} max={2.4} step={0.05} onChange={(v) => setTester({ lineHeight: v })} />}
        {axis && <Num of={[typeface, axis.tag]} label="Peso" value={Math.round(loc[axis.tag] ?? axis.default)} min={axis.min} max={axis.max} top={axis.max} step={1} onChange={(v) => setLocation({ [axis.tag]: v })} />}
        {t.section !== 'ui' && <Num of={LOOK} label="Tracking" value={t.tracking} min={-100} max={200} step={1} onChange={(v) => setTester({ tracking: v })} suffix="‰" />}
        <label className="ctl" title="Caracteres sin dibujar: caja punteada u omitidos (nunca con fuente de reserva)">
          <input type="checkbox" checked={t.missing === 'box'} onChange={(e) => setTester({ missing: e.target.checked ? 'box' : 'hide' })} /> Faltantes
        </label>
      </div>
      <div className="scroll" style={{ background: 'var(--stage)' }}>
        {!ready && !showCss ? (
          <div className="stage-pad" aria-busy="true"><span className="skel" style={{ display: 'block', width: '70%', height: Math.min(t.size, 160) }} /></div>
        ) : (
          <>
            {!showCss && <FontDefs font={font} text={allText} />}
            {comparing && snapFont && <FontDefs font={snapFont} text={allText} />}
            {comparing && snapFont ? (
              <div className="ab">
                <div>
                  <div className="ab-label"><span className="dot dim" />A · {snapshotName(snap!)}</div>
                  <Body font={snapFont} css={false} />
                </div>
                <div>
                  <div className="ab-label"><span className="dot cyan" />B · actual</div>
                  <Body font={font} css={false} />
                </div>
              </div>
            ) : (
              <div className="stage-pad">
                <Body font={font} css={showCss} />
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
