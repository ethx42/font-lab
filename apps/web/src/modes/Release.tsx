import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { api, type QaGroup, type QaIssue, type QaResult } from '../lib/api'
import { runQa, runRelease, stopWork, runAgent, copyText, checkAgent } from '../lib/actions'
import { askWork, useJob, type Job, type Work } from '../lib/work'
import { leftOut } from '../lib/leftout'
import { filesOf } from '../lib/skin'
import * as Ic from '../components/Icons'
import { goToPair, usePair } from '../components/Italic'
import { Review } from '../components/Review'
import { loadTrash } from '../components/Trash'
import { useHere } from '../lib/hooks'
import { titleOf } from '../lib/pair'

const SEV_ORDER = ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO', 'SKIP', 'PASS']
const SEV_LABEL: Record<string, string> = { FATAL: 'Fatal', ERROR: 'Sin comprobar', FAIL: 'Falla', WARN: 'Aviso', INFO: 'Info', SKIP: 'Omitido', PASS: 'Pasa' }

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
/** The time, and the day when it is not today. */
const isToday = (at: string) => new Date(at).toDateString() === new Date().toDateString()
const when = (at: string) => new Date(at).toLocaleString('es', { ...(!isToday(at) && { day: 'numeric', month: 'short' }), hour: '2-digit', minute: '2-digit' })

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
  // of a group that broke, none of it counts
  const bySev = g.error ? [] : SEV_ORDER.map((sev) => [sev, g.issues.filter((i) => i.status === sev)] as const).filter(([, l]) => l.length)
  return (
    <div style={{ marginTop: 12 }}>
      <div className="row" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
        <strong>Font Bakery · {g.group}</strong>
        <span className="muted">{g.profile}</span>
        <div style={{ flex: 1 }} />
        <Counts counts={(!g.error && g.counts) || {}} />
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
                  {sev === 'ERROR' ? 'Esta comprobación no se pudo hacer, así que no dice nada de la fuente. Repite el QA.' : fix ?? 'Sin arreglo conocido en el lab.'}{' '}
                  {qaRole && sev !== 'ERROR' && <button className="btn sm ai" onClick={() => void runAgent(`Arregla el problema de Font Bakery "${i.id}" (${i.title}). Mensajes: ${i.messages?.join(' | ').slice(0, 400)}`, 'propose', qaRole)}>Pedir arreglo al agente</button>}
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

/** The button that asks for a release or a QA and, while it runs, the one that stops it. They are two, so that a click at the last moment never asks for another. */
const Ask = ({ work, icon, label, run }: { work: Work; icon: React.ReactNode; label: string; run: () => Promise<void> }) => {
  const running = useJob(work).status === 'running', online = useStore((s) => s.server === 'online' && !s.readOnly), asks = useRef<HTMLButtonElement>(null)
  return (
    <>
      <button ref={asks} className="btn primary" disabled={!online} aria-disabled={running} onClick={() => void run()}>{icon} {label}</button>
      {running && <Stop work={work} back={() => asks.current?.focus()} />}
    </>
  )
}
const Stop = ({ work, back }: { work: Work; back: () => void }) => {
  const { stopping } = useJob(work), button = useRef<HTMLButtonElement>(null)
  // it goes away with the keyboard on it: the one beside it takes it
  useLayoutEffect(() => { const mine = button.current; return () => { if (mine && document.activeElement === mine) back() } }, [])
  return <button ref={button} className="btn" aria-disabled={!!stopping} onClick={() => void stopWork(work)}><Ic.Pause /> {stopping ? 'Deteniendo…' : work === 'qa' ? 'Detener el QA' : 'Detener el release'}</button>
}
/** What the last one asked for came to, in words. */
const Says = ({ job: { status, says } }: { job: Job<unknown> }) => !!says && <p role={status === 'error' ? 'alert' : 'status'} style={{ margin: '0 0 8px', ...(status === 'error' && { color: 'var(--red)' }) }}>{says}</p>

/** Only a QA with every check made and none failed is a pass. */
const Verdict = ({ result, qaRole }: { result: QaResult; qaRole?: string }) => {
  const pair = usePair(), { ots, fontbakery, unable = [], note } = result
  const failed = ots.filter((o) => !o.pass && !o.unable), unread = ots.some((o) => o.unable)
  const fails = fontbakery.reduce((n, g) => (g.error ? n : n + (g.counts?.FAIL ?? 0) + (g.counts?.FATAL ?? 0)), 0)
  const font = fails ? `${fails} ${fails === 1 ? 'fallo' : 'fallos'} de Font Bakery` : unable.length ? '' : 'sin fallos de Font Bakery', undone = unable.length ? `${unable.length} sin comprobar` : ''
  return (
    <>
      <div className="check">
        <span className={`sev ${failed.length ? 'fail' : unread ? 'error' : 'pass'}`}>{failed.length ? `${failed.length} ${failed.length === 1 ? 'Falla' : 'Fallan'}` : unread ? 'Sin comprobar' : 'Pasa'}</span>
        <strong>OTS</strong>
        <span className="muted">{[`${ots.length} ${ots.length === 1 ? 'archivo' : 'archivos'}`, font, undone].filter(Boolean).join(' · ')}</span>
      </div>
      {(fails > 0 || failed.length > 0 || unable.length > 0) && <p style={{ margin: '4px 0 0' }}><b>No está listo para publicar.</b> {note ?? (fails || failed.length ? 'Resuelve los fallos y repite el QA.' : 'Repite el QA.')}</p>}
      {unable.length > 0 && <p style={{ margin: '4px 0 0' }}><b>No se pudieron hacer todas las comprobaciones.</b> De estas no se sabe si la fuente pasa: {unable.join(' · ')}</p>}
      {note && pair && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => goToPair(pair)}><Ic.Slant /> {pair.label}</button>}
      {failed.map((o) => <pre className="css" key={o.file} style={{ marginTop: 6 }}>{o.file}: {o.message}</pre>)}
      {fontbakery.map((g, i) => <FbGroup key={`${g.group}${i}`} g={g} qaRole={qaRole} />)}
    </>
  )
}
/** With no QA of the files there are, or after one that did not finish: the one before it, told as what it is, and whether these files have none. */
const EarlierQa = ({ result, qaRole }: { result?: QaResult; qaRole?: string }) =>
  <>
    {(!result || result.earlier) && <p className="muted" style={{ margin: result ? '0 0 8px' : 0 }}>No hay ningún resultado de QA de estos archivos.</p>}
    {result && <details><summary>Resultado del QA anterior: rev {result.rev}{result.at && `, ${when(result.at)}`}</summary><Verdict result={result} qaRole={qaRole} /></details>}
  </>
/** One that runs, from when the lab has it: this page may have been opened later. */
const Since = ({ at }: { at?: string }) => !!at && <p className="muted" style={{ margin: '0 0 8px' }}>{!isToday(at) ? `En marcha desde el ${when(at)}.` : new Date(at).getHours() === 1 ? `En marcha desde la ${when(at)}.` : `En marcha desde las ${when(at)}.`}</p>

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
  const mark = useStore((s) => s.serverMark)
  const dirty = useStore((s) => s.dirty)
  const readOnly = useStore((s) => s.readOnly)
  const online = server === 'online' && !readOnly
  const id = useStore((s) => s.project.id), events = useStore((s) => s.events)
  // `events`: some may have been missed until the line opened
  useEffect(() => { if (server === 'online') void askWork(id) }, [server, id, events])
  const [qaRole, setQaRole] = useState<string>(), here = useHere()
  useEffect(() => {
    if (online) void checkAgent().then((st) => here.current && st?.available && setQaRole(st.roles.find((r) => r.id === 'qa')?.id ?? st.roles[0]?.id))
  }, [online])
  const pair = usePair(), mate = pair?.kind === 'mate' ? pair.mate : undefined, project = useStore((s) => s.project), fixed = filesOf(project, mate)
  const stale = (job: { status: string; result?: { mark?: string; companion?: { id: string; rev: number } } }) =>
    // a number does not name a document, and an answer that says no mark does not say which one it is of
    job.status === 'done' && (!job.result?.mark || job.result.mark !== mark || dirty || job.result?.companion?.id !== mate?.id || job.result?.companion?.rev !== mate?.rev)
  return (
    <div className="scroll stage-pad" style={{ background: 'var(--app)' }}>
      {readOnly && <p className="muted" style={{ marginTop: 0 }}>Solo lectura — demo pública: QA y release están desactivados en este servidor.</p>}
      {server !== 'online' && (
        <p className="muted" style={{ marginTop: 0 }}>QA y release compilan en el servidor. Arráncalo con <span className="code">bun run dev</span>; mientras tanto la revisión sí funciona.</p>
      )}
      <div className="rel-grid">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 20, alignContent: 'start' }}>
        <Review />
        <section className="card">
          <div className="card-h">
            <span className="grow">Control de calidad</span>
            {qa.status === 'done' && <span className="muted" style={{ fontWeight: 400 }}>{[stale(qa) && 'Desactualizado', qa.result?.at && when(qa.result.at), qa.ms !== undefined && `${Math.round(qa.ms / 1000)} s`].filter(Boolean).join(' · ')}</span>}
            <Ask work="qa" icon={<Ic.Play />} label={qa.status === 'done' ? 'Repetir QA' : 'Ejecutar QA'} run={runQa} />
          </div>
          <div className="card-b">
            <Says job={qa} />
            {qa.status === 'idle' && !qa.result && <p className="muted" style={{ margin: 0 }}>OTS (el sanitizador que usan Chrome y Firefox) y Font Bakery (perfil universal) sobre los TTF del release. Si no hay release, se genera antes.</p>}
            {qa.status === 'running' && <><p className="muted" style={{ marginTop: 0 }}>Preparando y comprobando los archivos. Puede tardar unos minutos…</p><Since at={qa.since} /><Skeleton rows={6} /></>}
            {qa.status === 'done' && qa.result && <Verdict result={qa.result} qaRole={qaRole} />}
            {(qa.status === 'error' || qa.status === 'stopped' || (qa.status === 'idle' && qa.result)) && <EarlierQa result={qa.result} qaRole={qaRole} />}
          </div>
        </section>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 20, alignContent: 'start' }}>
          <section className="card">
            <div className="card-h">
              <span className="grow">Release web</span>
              {rel.status === 'done' && <span className="muted" style={{ fontWeight: 400 }}>{stale(rel) ? 'Desactualizado · ' : ''}rev {rel.result?.rev}</span>}
              <Ask work="release" icon={<Ic.Download />} label={rel.status === 'done' ? 'Regenerar' : 'Generar release'} run={runRelease} />
            </div>
            <div className="card-b">
              <Says job={rel} />
              {fixed && <p className="muted" style={{ margin: rel.result ? '0 0 8px' : 0 }}>{fixed}</p>}
              {rel.status === 'idle' && !fixed && <p className="muted" style={{ margin: 0 }}>Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen.</p>}
              {rel.status === 'running' && <><Since at={rel.since} /><Skeleton rows={5} /></>}
              {rel.result && rel.status !== 'running' && (
                <>
                  {rel.status !== 'done' && <p className="muted" style={{ margin: '0 0 8px' }}>Archivos del release anterior (rev {rel.result.rev}):</p>}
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
        </div>
      </div>
    </div>
  )
}
