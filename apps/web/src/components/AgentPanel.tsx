import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { isSkin, type Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { proposedProject, diffProjects, fmtVal, type Proposal, type Change } from '../lib/proposals'
import { runAgent, stopAgent, checkAgent, acceptProposal, rejectProposal, copyText, type AgentMode } from '../lib/actions'
import type { AgentStatus } from '../lib/api'
import { MOD, useHere } from '../lib/hooks'
import { park } from '../lib/keeper'
import { useComparison } from '../lib/judge'
import { DrawnLetters } from './DrawnLetters'
import { Effects } from './Judge'
import { costs, sampleOf } from '../lib/skin'
import * as Ic from './Icons'

const ROLES = [
  { id: 'art-director', label: 'Director de arte' },
  { id: 'explorer', label: 'Explorador' },
  { id: 'drafter', label: 'Dibujante' },
  { id: 'spacer', label: 'Espaciador / Kerner' },
  { id: 'engineer', label: 'Ingeniero' },
  { id: 'qa', label: 'Auditor QA' },
]
const roleLabel = (r: string) => ROLES.find((x) => x.id === r || r.endsWith(x.id))?.label ?? r

const rel = (iso?: string) => {
  if (!iso) return ''
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (!Number.isFinite(s)) return ''
  return s < 60 ? 'ahora' : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : new Date(iso).toLocaleDateString('es')
}

const DiffRow = ({ c }: { c: Change }) => {
  if (c.kind === 'param')
    return <div className="diff-row"><span className="k">{c.label} <em>{c.masterName}</em></span><span className="v tnum"><s>{fmtVal(c.from)}</s> → <b>{fmtVal(c.to)}</b></span></div>
  if (c.kind === 'kern')
    return <div className="diff-row"><span className="k">Kerning {c.pair.replace(' ', ' · ')}</span><span className="v tnum"><s>{c.from}</s> → <b>{c.to}</b></span></div>
  if (c.kind === 'glyph') return <div className="diff-row"><span className="k">Glifo {c.glyph}</span><span className="v"><b>{c.summary}</b></span></div>
  if (c.kind === 'skin') return <div className="diff-row"><span className="k">{c.label}</span><span className="v tnum"><s>{fmtVal(c.from)}</s> → <b>{fmtVal(c.to)}</b></span></div>
  return <div className="diff-row"><span className="k">{c.key}</span><span className="v"><s>{fmtVal(c.from)}</s> → <b>{fmtVal(c.to)}</b></span></div>
}

/** Letters whose shape a proposal brings: drawn, let into an empty canvas from the knobs, or a few to see a skin on. */
const lettersOf = (changes: Change[], before: Project, after: Project) => {
  const had = new Set(before.blank?.kept)
  return [...new Set([...changes.flatMap((c) => (c.kind === 'glyph' && c.drawn ? [c.glyph] : [])), ...(after.blank?.kept.filter((n) => !had.has(n)) ?? []), ...(changes.some((c) => c.kind === 'skin') ? sampleOf(after) : [])])]
}

const Card = memo(function Card({ pr }: { pr: Proposal }) {
  // compared with the design at rest: a drag does not redo every card on every frame
  const project = useStore((s) => s.gestureStart ?? s.project)
  const previewing = useStore((s) => s.previewProposal === pr.id)
  const [busy, setBusy] = useState(false)
  const next = useMemo(() => (pr.status === 'pending' ? proposedProject(project, pr) : null), [project, pr])
  const changes = useMemo(() => next && diffProjects(project, next), [project, next])
  const pending = pr.status === 'pending', effects = useComparison(next && project, next)
  const readOnly = useStore((s) => s.readOnly)
  const act = (fn: () => Promise<void>) => async () => (setBusy(true), await fn(), setBusy(false))
  return (
    <article className="prop" data-previewing={previewing}>
      <div className="prop-h">
        <span className="role">{roleLabel(pr.role)}</span>
        {!pending && <span className={`sev ${pr.status === 'accepted' ? 'pass' : 'info'}`}>{pr.status === 'accepted' ? 'Aceptada' : 'Rechazada'}</span>}
        <span className="time">{rel(pr.createdAt)}</span>
      </div>
      <div className="prop-title">{pr.title}</div>
      {pr.rationale && <div className="prop-why">{pr.rationale}</div>}
      {next && changes && <DrawnLetters id={pr.id} before={project} after={next} names={lettersOf(changes, project, next)} />}
      {next?.skin && isSkin(next.skin.id) && next.skin.id !== project.skin?.id && costs(project, next.skin.id).map((x) => <div className="prop-why" key={x}>{x}</div>)}
      {pending && (
        <div className="diff">
          {changes === null && <span className="muted">Restaura una revisión anterior o cambia algo que el panel no sabe mostrar.</span>}
          {changes?.length === 0 && <span className="muted">Sin cambios respecto al estado actual.</span>}
          {changes?.slice(0, 8).map((c, i) => <DiffRow key={i} c={c} />)}
          {(changes?.length ?? 0) > 8 && <span className="muted">y {changes!.length - 8} cambios más</span>}
        </div>
      )}
      {next && <Effects answer={effects} project={next} proposal={pr.id} />}
      {pending && (
        <div className="prop-actions">
          <button className="btn sm" aria-pressed={previewing} disabled={changes === null} onClick={() => useStore.setState({ previewProposal: previewing ? null : pr.id })}><Ic.Eye /> {previewing ? 'Salir' : 'Ver en lienzo'}</button>
          <div style={{ flex: 1 }} />
          <button className="btn sm ghost" disabled={busy || readOnly} onClick={act(() => rejectProposal(pr.id))}>Rechazar</button>
          <button className="btn sm agent" disabled={busy || readOnly} onClick={act(() => acceptProposal(pr.id))}><Ic.Check /> Aceptar</button>
        </div>
      )}
    </article>
  )
})

const KEYS: [string, string][] = [
  ['ANTHROPIC_API_KEY', 'Claude'],
  ['DEEPSEEK_API_KEY', 'DeepSeek'],
  ['OPENAI_API_KEY', 'OpenAI'],
  ['OPENROUTER_API_KEY', 'OpenRouter'],
  ['GROQ_API_KEY', 'Groq'],
  ['MISTRAL_API_KEY', 'Mistral'],
]

const McpHelp = ({ reason, detail }: { reason: 'offline' | 'nokey'; detail?: string }) => {
  const id = useStore((s) => s.project.id)
  const cmd = 'bun run mcp:config codex'
  return (
    <div className="mcp">
      <strong style={{ color: 'var(--text)' }}>{reason === 'offline' ? 'Arranca el servidor para usar agentes' : 'Agente integrado sin configurar'}</strong>
      {reason === 'offline' ? (
        <pre>bun run dev</pre>
      ) : (
        <>
          {detail && <span>{detail}</span>}
          <span>Añade <b>una</b> clave al <span className="code">.env</span> del repo (no hace falta reiniciar):</span>
          <span>{KEYS.map(([k, label], i) => <span key={k}>{i > 0 && ' · '}<span className="code">{k}</span> {label}</span>)}</span>
          <span>Modelo local: <span className="code">FONTLAB_PROVIDER=ollama</span> y <span className="code">FONTLAB_MODEL</span>. Otro servidor compatible con OpenAI: <span className="code">FONTLAB_BASE_URL</span>. Detalles en <span className="code">.env.example</span>.</span>
        </>
      )}
      <span>{reason === 'offline' ? 'Después' : 'O sin clave'}: usa tu propio agente por MCP (Claude Code, Codex, Cursor, Copilot, opencode, DeepSeek Harness…). El repo ya incluye la configuración de proyecto de varios; para el resto, este comando imprime la tuya con rutas absolutas:</span>
      <pre>{cmd}</pre>
      <button className="btn sm" style={{ justifySelf: 'start' }} onClick={() => void copyText(cmd, 'Comando', null)}><Ic.Copy /> Copiar</button>
      <span>Sus propuestas llegan aquí. Pide, por ejemplo: «Usa el proyecto {id}, mira el specimen y propón más contraste en Bold».</span>
    </div>
  )
}

/** What «Autónomo» does in this lab. */
const autoHint = (allowed?: boolean) =>
  allowed ? 'Aplica los cambios directamente, cada uno como una revisión nueva. Los dibujos de letras siguen siendo propuestas.'
  : allowed === false ? 'En este laboratorio los agentes no aplican cambios: dejan propuestas para que las revises. Para permitirlo, arranca el laboratorio con FONTLAB_ALLOW_AUTO=1.'
  : 'Aplica los cambios directamente si este laboratorio lo permite. Si no, deja propuestas.'

export const AgentPanel = () => {
  const open = useStore((s) => s.agentOpen)
  const proposals = useStore((s) => s.proposals)
  const running = useStore((s) => s.agentRunning)
  const available = useStore((s) => s.agentAvailable)
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  const log = useStore((s) => s.agentLog)
  const [goal, setGoal] = useState('')
  const [role, setRole] = useState('art-director')
  const [mode, setMode] = useState<AgentMode>('propose')
  const [showDone, setShowDone] = useState(false)
  const [roles, setRoles] = useState(ROLES)
  const [info, setInfo] = useState<AgentStatus | null>(null)
  const logEnd = useRef<HTMLDivElement>(null), here = useHere()
  const pending = proposals.filter((p) => p.status === 'pending')
  const done = proposals.filter((p) => p.status !== 'pending')

  useEffect(() => {
    if (server === 'online' && !readOnly && open)
      void checkAgent().then((st) => {
        if (!here.current) return
        setInfo(st)
        if (st?.roles?.length) setRoles(st.roles)
      })
    // chosen again, asked again: the lab may have started another way since
  }, [server, open, mode])
  // in braces: scrolling in recent Chrome returns a promise, which React would call as a cleanup
  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'nearest' }) }, [log.length])

  const cantRun = server !== 'online' || readOnly || available === false, box = useRef<HTMLTextAreaElement>(null), pane = useRef<HTMLElement>(null)
  // a box that can no longer be typed in loses the keyboard without a word, and what is typed next would be shortcuts of the lab
  useLayoutEffect(() => {
    if (available && !cantRun && pane.current?.hasAttribute('data-typing')) box.current?.focus()
    else if (cantRun && box.current && box.current.ownerDocument?.activeElement === box.current) park(true)
  }, [cantRun, available])
  useLayoutEffect(() => { if (!open) pane.current?.removeAttribute('data-typing') }, [open])

  if (!open)
    return (
      <aside ref={pane} className="agent-pane agent-strip" aria-label="Agentes">
        <button onClick={() => useStore.setState({ agentOpen: true })} title={`Agentes y propuestas (${MOD}J)`}>
          <Ic.Agent /> Agentes
          {pending.length > 0 && <span className="badge sev" style={{ background: 'var(--magenta)', color: 'var(--app)' }}>{pending.length}</span>}
        </button>
      </aside>
    )

  const submit = () => {
    if (!goal.trim()) return
    void runAgent(goal, mode, role)
    setGoal('')
  }
  return (
    <aside ref={pane} className="agent-pane" aria-label="Agentes">
      <div className="panel-h">
        <Ic.Agent />
        <span className="grow">Agentes</span>
        <span className="muted" style={{ fontWeight: 400, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className={`dot ${running ? 'magenta' : available ? 'cyan' : 'dim'}`} />
          {running ? 'Trabajando' : server !== 'online' ? 'Sin servidor' : readOnly ? 'Solo lectura' : available === false ? 'Sin configurar' : available ? 'Listo' : '…'}
        </span>
        <button className="btn sm ghost icon" onClick={() => useStore.setState({ agentOpen: false })} aria-label="Cerrar panel de agentes" title={`Cerrar (${MOD}J)`}><Ic.X /></button>
      </div>
      <div className="scroll" style={{ flex: 1 }}>
        <div className="run-box">
          <textarea
            ref={box}
            className="field"
            rows={2}
            value={goal}
            disabled={cantRun}
            placeholder={cantRun ? 'El agente integrado no está disponible (ver abajo).' : 'Objetivo, p. ej. «más legible a 12 px sin perder carácter»'}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && submit()}
            aria-label="Objetivo para el agente"
          />
          <div className="row">
            <select className="field" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Rol del agente" disabled={cantRun} style={{ flex: 1, minWidth: 0 }}>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
            <div className="seg" role="group" aria-label="Modo del agente">
              <button aria-pressed={mode === 'propose'} onClick={() => setMode('propose')} title="Crea propuestas que revisas aquí">Proponer</button>
              <button aria-pressed={mode === 'auto'} onClick={() => setMode('auto')} title={autoHint(info?.auto)}>Autónomo</button>
            </div>
          </div>
          {mode === 'auto' && <p className="muted" role="status" style={{ margin: 0 }}>{autoHint(info?.auto)}</p>}
          <div className="row">
            <span className="muted" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={info?.model ? `${info.provider} · ${info.model}` : undefined}>
              {MOD}↵ para lanzar{info?.available && info.model ? ` · ${info.provider} · ${info.model}` : ''}
            </span>
            {running ? (
              <button className="btn sm" onClick={() => void stopAgent()}><Ic.Pause /> Detener</button>
            ) : (
              <button className="btn sm agent" disabled={cantRun || !goal.trim()} onClick={submit}><Ic.Play /> Lanzar</button>
            )}
          </div>
        </div>
        {readOnly ? (
          <div className="mcp"><strong style={{ color: 'var(--text)' }}>Solo lectura — demo pública</strong><span>Los agentes y las propuestas no se pueden lanzar ni resolver en este servidor. Puedes ver las propuestas en el lienzo.</span></div>
        ) : cantRun && <McpHelp reason={server !== 'online' ? 'offline' : 'nokey'} detail={info?.provider && info.provider !== 'none' ? info.reason : undefined} />}
        {pending.length === 0 && (
          <div className="empty-state">
            <b>Sin propuestas pendientes</b>
            Las propuestas de los agentes (integrado o tu harness por MCP) llegan aquí con su diff. Puedes verlas en el lienzo antes de aceptar.
          </div>
        )}
        {pending.map((p) => <Card key={p.id} pr={p} />)}
        {done.length > 0 && (
          <div style={{ padding: '8px 12px' }}>
            <button className="btn sm ghost" onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>{showDone ? 'Ocultar' : 'Ver'} resueltas ({done.length})</button>
          </div>
        )}
        {showDone && done.slice(0, 20).map((p) => <Card key={p.id} pr={p} />)}
        {log.length > 0 && (
          <>
            <div className="panel-h" style={{ borderTop: '1px solid var(--line)', fontWeight: 500 }}><span className="grow">Actividad</span><button className="btn sm ghost" onClick={() => useStore.setState({ agentLog: [] })}>Limpiar</button></div>
            <div className="log" style={{ paddingTop: 8 }}>
              {log.slice(-30).map((l, i) => <div key={i} className={l.tone === 'error' ? 'e' : undefined} style={{ whiteSpace: 'pre-wrap' }}>{l.text}</div>)}
              <div ref={logEnd} />
            </div>
          </>
        )}
      </div>
    </aside>
  )
}
