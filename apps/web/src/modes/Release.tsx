import { useEffect, useMemo, useState } from 'react'
import { allDefs, defsOf, isEmptyDrawing, CHARSETS, outerLibrary, owedChars } from '@lab/engine'
import { useStore } from '../lib/store'
import { api, type QaGroup, type QaIssue } from '../lib/api'
import { useJob, runQa, runRelease, runAgent, copyText, checkAgent } from '../lib/actions'
import { leftOut } from '../lib/leftout'
import { useUndressed } from '../lib/dress'
import { filesOf, skinLabel } from '../lib/skin'
import * as Ic from '../components/Icons'
import { goToPair, usePair } from '../components/Italic'
import { loadTrash } from '../components/Trash'
import { titleOf } from '../lib/pair'

const SEV_ORDER = ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO', 'SKIP', 'PASS']
const SEV_LABEL: Record<string, string> = { FATAL: 'Fatal', ERROR: 'Error', FAIL: 'Falla', WARN: 'Aviso', INFO: 'Info', SKIP: 'Omitido', PASS: 'Pasa' }

/** Designer-facing hints for common Font Bakery checks, matched on the check id. */
const FIXES: [RegExp, string][] = [
  [/ital_axis/i, 'A esta cursiva le falta su redonda. Publícalas juntas y el fallo desaparece.'],
  [/license/i, 'Completa Licencia y URL de licencia en «Familia y metadatos» del inspector (p. ej. SIL OFL 1.1).'],
  [/vendor|achvendid/i, 'Define un Vendor ID de 4 letras en «Familia y metadatos».'],
  [/version/i, 'Usa una versión con formato 1.000 en «Familia y metadatos».'],
  [/vertical_metrics|ascent|descent|linegap|winascent|typo/i, 'Revisa Ascendentes y Descendentes en Proporciones: los glifos más altos o profundos deben caber.'],
  [/kern/i, 'Revisa los pares en el modo Ritmo o pide al Espaciador una pasada de kerning.'],
  [/spac|whitespace|space/i, 'Comprueba space y nbspace (mismo avance) y los márgenes en Ritmo.'],
  [/cmap|charset|coverage|glyph_coverage|missing/i, 'Faltan caracteres del juego elegido: el Dibujante puede proponer los glifos pendientes.'],
  [/contour|outline|overlap|direction|point/i, 'Contornos: abre el glifo en el modo Glifo; nodos muy juntos o solapes suelen venir de ajustes extremos.'],
  [/name|family|style/i, 'Revisa el nombre de familia en «Familia y metadatos» (sin caracteres especiales).'],
]
const fixFor = (i: QaIssue) => FIXES.find(([re]) => re.test(i.id))?.[1]

const kb = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`)
const ago = (t?: number) => (t ? new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : '')

const Skeleton = ({ rows = 4 }: { rows?: number }) => (
  <div style={{ display: 'grid', gap: 8 }} aria-busy="true">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skel" style={{ height: 14, width: `${90 - i * 12}%` }} />)}
  </div>
)

const Counts = ({ counts }: { counts: Record<string, number> }) => (
  <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
    {SEV_ORDER.filter((k) => counts[k]).map((k) => (
      <span key={k} className={`sev ${k.toLowerCase()}`}>{counts[k]} {SEV_LABEL[k]}</span>
    ))}
  </span>
)

const FbGroup = ({ g, qaRole }: { g: QaGroup; qaRole?: string }) => {
  const bySev = SEV_ORDER.map((sev) => [sev, g.issues.filter((i) => i.status === sev)] as const).filter(([, l]) => l.length)
  return (
    <div style={{ marginTop: 12 }}>
      <div className="row" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
        <strong>Font Bakery · {g.group}</strong>
        <span className="muted">{g.profile}</span>
        <div style={{ flex: 1 }} />
        <Counts counts={g.counts ?? {}} />
      </div>
      {g.error && <p style={{ color: 'var(--red)' }}>{g.error}</p>}
      {bySev.map(([sev, list]) => (
        <div key={sev}>
          {list.map((i, k) => {
            const fix = fixFor(i)
            return (
              <details className="issue" key={`${i.id}${k}`} open={sev === 'FAIL' || sev === 'FATAL' || sev === 'ERROR' ? k < 3 : false}>
                <summary>
                  <span className={`sev ${sev.toLowerCase()}`}>{SEV_LABEL[sev] ?? sev}</span>
                  <span style={{ flex: 1 }}>{i.title || i.id}</span>
                  <span className="muted code" style={{ fontSize: 10 }}>{i.id}</span>
                </summary>
                {i.messages?.map((m, j) => <p key={j} className="muted" style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{m}</p>)}
                <div className="fix">
                  {fix ?? 'Sin arreglo conocido en el lab.'}{' '}
                  {qaRole && <button className="btn sm ai" onClick={() => void runAgent(`Arregla el problema de Font Bakery "${i.id}" (${i.title}). Mensajes: ${i.messages?.join(' | ').slice(0, 400)}`, 'propose', qaRole)}>Pedir arreglo al agente</button>}
                </div>
              </details>
            )
          })}
        </div>
      ))}
      {!g.issues.length && !g.error && <p className="muted">Sin fallos ni avisos.</p>}
    </div>
  )
}

/** What the font does not have yet, said without alarm: a canvas is released as it stands. */
const LeftOut = ({ chars }: { chars: string[] }) => {
  const { twins, none } = leftOut(chars)
  return (
    <div className="left-out">
      {!!twins.length && <p><b>Una sola caja.</b> {twins.length === 1 ? 'Esta letra no está dibujada, pero su pareja sí' : 'Estas letras no están dibujadas, pero su pareja sí'}: al escribir {twins.slice(0, 3).map(([ch, twin]) => `«${ch}» sale «${twin}»`).join(', ')}{twins.length > 3 ? '…' : ''}</p>}
      {!!none.length && <details><summary>{none.length === 1 ? 'Falta 1 carácter' : `Faltan ${none.length} caracteres`} por dibujar. No están en los archivos.</summary><p className="chars">{none.join(' ')}</p></details>}
    </div>
  )
}

const Readiness = () => {
  const p = useStore((s) => s.project), undressed = useUndressed(p)
  const checks = useMemo(() => {
    const inked = (ds: ReturnType<typeof defsOf>) => ds.filter((d) => d.name !== '.notdef' && d.category !== 'space' && !isEmptyDrawing(p, d.name)).length
    const defs = defsOf(p)
    const wanted = CHARSETS[p.charset as keyof typeof CHARSETS]
    const total = outerLibrary(p.library) ? defs.length + owedChars(p).length : Array.isArray(wanted) ? Math.max(wanted.length, defs.length) : defs.length
    return [
      p.blank ? { ok: inked(defs) > 0, label: `Letras: ${inked(defs)} de ${allDefs(p).filter((d) => d.name !== '.notdef' && d.category !== 'space').length}. Sale lo que hay dibujado o conservado` } : { ok: defs.length >= total, label: `Glifos: ${defs.length} de ${total} del juego «${p.charset}»` },
      { ok: !!p.meta.family.trim(), label: `Familia: ${p.meta.family || 'sin nombre'}` },
      { ok: p.meta.license !== 'All rights reserved' && !!p.meta.licenseUrl, label: `Licencia: ${p.meta.license}${p.meta.licenseUrl ? '' : ' (falta URL)'}` },
      { ok: /^[A-Z0-9]{4}$/.test(p.meta.vendor) && p.meta.vendor !== 'NONE', label: `Vendor ID: ${p.meta.vendor}` },
      { ok: /^\d+\.\d{3}$/.test(p.meta.version), label: `Versión: ${p.meta.version}` },
      { ok: !!p.meta.designer, label: `Diseño: ${p.meta.designer || 'sin autor'}` },
    ]
  }, [p.charset, p.library, p.meta, p.blank, p.extra, p.glyphEdits])
  return (
    <div>
      {checks.map((c) => (
        <div className="check" key={c.label}>
          <span className={`dot ${c.ok ? 'cyan' : 'yellow'}`} />
          <span>{c.label}</span>
        </div>
      ))}
      {p.skin && (typeof undressed === 'string' ? (
        <div className="check"><span className="dot yellow" /><span>{undressed === 'unknown skin' ? `La piel «${p.skin.id}» no está en este laboratorio y no se dibuja. Quítala o elige otra.` : 'No se pudo revisar la piel letra por letra. Sal de Release y vuelve a entrar para intentarlo otra vez.'}</span></div>
      ) : undressed ? (
        <div className="check">
          <span className={`dot ${undressed.length ? 'yellow' : 'cyan'}`} />
          {undressed.length ? <span>Letras sin piel: {undressed.map((u) => u.name).join(', ')}. Salen como están dibujadas ({[...new Set(undressed.map((u) => u.why))].join('; ')}). Simplifica su dibujo o baja las perillas de la piel.</span> : <span>Piel {skinLabel(p.skin.id)}: viste todas las letras</span>}
        </div>
      ) : <div className="check" aria-busy="true" aria-label="Revisando la piel letra por letra"><span className="skel" style={{ height: 12, width: '70%' }} /></div>)}
    </div>
  )
}

/** What goes out with this family: its other half, or the way to get one. */
const Pair = () => {
  const pair = usePair(), editable = useStore((s) => s.server === 'online' && !s.readOnly)
  useEffect(() => void (editable && loadTrash()), [editable])
  if (!pair) return null
  return (
    <section className="card">
      <div className="card-h"><span className="grow">Redonda y cursiva</span><button className="btn" disabled={pair.kind !== 'mate' && !editable} onClick={() => goToPair(pair)}><Ic.Slant /> {pair.label}</button></div>
      <div className="card-b"><p className="muted" style={{ margin: 0 }}>{
        pair.kind === 'mate' ? `Sale junto a «${titleOf(pair.mate)}» en un solo paquete: un fonts.css y las mismas métricas verticales. El nombre, la versión y la licencia son los de la redonda.`
        : pair.kind === 'create' ? 'Sale sola la redonda. Si creas su cursiva, irán juntas en el mismo paquete.'
        : 'Sale sola la cursiva. Font Bakery le pondrá un fallo, «ital_axis»: los programas esperan encontrar también la redonda para enlazar el botón de cursiva. No está lista para publicar hasta que salga con ella.'
      }</p></div>
    </section>
  )
}

export default function Release() {
  const qa = useJob('qa')
  const rel = useJob('release')
  const server = useStore((s) => s.server)
  const rev = useStore((s) => s.serverRev)
  const dirty = useStore((s) => s.dirty)
  const id = useStore((s) => s.project.id)
  const readOnly = useStore((s) => s.readOnly)
  const online = server === 'online' && !readOnly
  const [qaRole, setQaRole] = useState<string>()
  useEffect(() => {
    if (online) void checkAgent().then((st) => st?.available && setQaRole(st.roles.find((r) => r.id === 'qa')?.id ?? st.roles[0]?.id))
  }, [online])
  const otsFail = qa.result?.ots.filter((o) => !o.pass) ?? []
  const fails = (qa.result?.fontbakery ?? []).reduce((n, g) => n + (g.counts?.FAIL ?? 0) + (g.counts?.FATAL ?? 0) + (g.counts?.ERROR ?? 0), 0)
  const pair = usePair(), mate = pair?.kind === 'mate' ? pair.mate : undefined, project = useStore((s) => s.project), fixed = filesOf(project, mate)
  const stale = (job: { rev?: number; status: string; result?: { companion?: { id: string; rev: number } } }) =>
    job.status === 'done' && (job.rev !== rev || dirty || job.result?.companion?.id !== mate?.id || job.result?.companion?.rev !== mate?.rev)
  return (
    <div className="scroll stage-pad" style={{ background: 'var(--app)' }}>
      {readOnly && <p className="muted" style={{ marginTop: 0 }}>Solo lectura — demo pública: QA y release están desactivados en este servidor.</p>}
      {server !== 'online' && (
        <p className="muted" style={{ marginTop: 0 }}>QA y release compilan en el servidor. Arráncalo con <span className="code">bun run dev</span>; mientras tanto puedes revisar la lista de preparación.</p>
      )}
      <div className="rel-grid">
        <section className="card">
          <div className="card-h">
            <span className="grow">Control de calidad</span>
            {qa.status === 'done' && <span className="muted" style={{ fontWeight: 400 }}>{stale(qa) ? 'Desactualizado · ' : ''}{ago(qa.at)} · {Math.round((qa.ms ?? 0) / 1000)} s</span>}
            <button className="btn primary" disabled={!online || qa.status === 'running'} onClick={() => void runQa()}><Ic.Play /> {qa.status === 'done' ? 'Repetir QA' : 'Ejecutar QA'}</button>
          </div>
          <div className="card-b">
            {qa.status === 'idle' && <p className="muted" style={{ margin: 0 }}>OTS (el sanitizador que usan Chrome y Firefox) y Font Bakery (perfil universal) sobre los TTF del release. Si no hay release, se genera antes.</p>}
            {qa.status === 'running' && <><p className="muted" style={{ marginTop: 0 }}>Compilando y revisando. Font Bakery tarda unos segundos…</p><Skeleton rows={6} /></>}
            {qa.status === 'error' && <p style={{ color: 'var(--red)', margin: 0 }}>{qa.error}</p>}
            {qa.result && qa.status !== 'running' && (
              <>
                <div className="check">
                  <span className={`sev ${otsFail.length ? 'fail' : 'pass'}`}>{otsFail.length ? `${otsFail.length} Falla` : 'Pasa'}</span>
                  <strong>OTS</strong>
                  <span className="muted">{qa.result.ots.length} archivos · {fails ? `${fails} fallos de Font Bakery` : 'sin fallos de Font Bakery'}</span>
                </div>
                {(fails > 0 || otsFail.length > 0) && <p style={{ margin: '4px 0 0' }}><b>No está listo para publicar.</b> {qa.result.note ?? 'Resuelve los fallos y repite el QA.'}</p>}
                {qa.result.note && pair && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => goToPair(pair)}><Ic.Slant /> {pair.label}</button>}
                {otsFail.map((o) => <pre className="css" key={o.file} style={{ marginTop: 6 }}>{o.file}: {o.message}</pre>)}
                {qa.result.fontbakery.map((g, i) => <FbGroup key={`${g.group}${i}`} g={g} qaRole={qaRole} />)}
              </>
            )}
          </div>
        </section>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 20, alignContent: 'start' }}>
          <section className="card">
            <div className="card-h">
              <span className="grow">Release web</span>
              {rel.status === 'done' && <span className="muted" style={{ fontWeight: 400 }}>{stale(rel) ? 'Desactualizado · ' : ''}rev {rel.result?.rev ?? rel.rev}</span>}
              <button className="btn primary" disabled={!online || rel.status === 'running'} onClick={() => void runRelease()}><Ic.Download /> {rel.status === 'done' ? 'Regenerar' : 'Generar release'}</button>
            </div>
            <div className="card-b">
              {fixed && <p className="muted" style={{ margin: rel.result ? '0 0 8px' : 0 }}>{fixed}</p>}
              {rel.status === 'idle' && !fixed && <p className="muted" style={{ margin: 0 }}>Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen.</p>}
              {rel.status === 'running' && <Skeleton rows={5} />}
              {rel.status === 'error' && <p style={{ color: 'var(--red)', margin: 0 }}>{rel.error}</p>}
              {rel.result && rel.status !== 'running' && (
                <>
                  <table className="files">
                    <tbody>
                      {rel.result.files.map((f) => (
                        <tr key={f.name}>
                          <td><a href={api.fileUrl(f.url)} download style={{ color: 'var(--text)' }}>{f.name}</a></td>
                          <td className="muted" style={{ paddingLeft: 8 }}>{f.kind}</td>
                          <td className="n tnum">{kb(f.bytes)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!!rel.result.missing?.length && <LeftOut chars={rel.result.missing} />}
                  <div style={{ display: 'flex', gap: 8, margin: '12px 0 8px' }}>
                    <button className="btn" onClick={() => void copyText(rel.result!.css, 'CSS')}><Ic.Copy /> Copiar CSS @font-face</button>
                    {rel.result.specimenUrl && <a className="btn" href={api.fileUrl(rel.result.specimenUrl)} target="_blank" rel="noreferrer"><Ic.Link /> Abrir specimen</a>}
                  </div>
                  <pre className="css">{rel.result.css}</pre>
                </>
              )}
            </div>
          </section>
          <Pair />
          <section className="card">
            <div className="card-h"><span className="grow">Preparación</span><span className="muted" style={{ fontWeight: 400 }}>{id}</span></div>
            <div className="card-b"><Readiness /></div>
          </section>
        </div>
      </div>
    </div>
  )
}
