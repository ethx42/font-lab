import { openAddGlyph } from './AddGlyph'
import { openComplete } from './Complete'
import { goToPair, usePair } from './Italic'
import { loadBroken, openType, SHUT, useTypes, wayOf } from '../lib/damaged'
import { titleOf } from '../lib/pair'
import { askDelete, openTrash } from './Trash'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, MODES } from '../lib/store'
import { useFont, MOD } from '../lib/hooks'
import { endVisit, step, useNextStep } from '../lib/history'
import { glyphDef } from '../lib/engine'
import { saveNow, shareUrl } from '../lib/persistence'
import { compileNow } from '../lib/preview'
import { saveByHand } from '../lib/lettering'
import { runQa, runRelease, runAgent, copyText } from '../lib/actions'
import { pinReference } from '../lib/judge'
import { canReroll, openSkins, reroll, takeOff } from '../lib/skin'
import { GlyphIcon } from './EngineText'
import { skinList } from '@lab/engine'
import { composes } from './DraftField'

const READ_ONLY_HIDDEN = new Set(['save', 'qa', 'release', 'new', 'delete-project', 'trash', 'pair'])

type Cmd = { id: string; group: string; label: string; sub?: string; keys?: string; glyph?: string; agent?: boolean; run: () => void }

const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Prefix > word start > substring > subsequence. */
const score = (q: string, text: string) => {
  if (!q) return 1
  const t = norm(text), n = norm(q)
  if (t.startsWith(n)) return 100 - t.length * 0.01
  if (t.includes(` ${n}`)) return 80
  if (t.includes(n)) return 60
  let i = 0
  for (const c of t) if (c === n[i]) i++
  return i === n.length ? 30 - t.length * 0.01 : 0
}

export const CommandPalette = () => {
  const open = useStore((s) => s.paletteOpen)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const font = useFont('pal')
  const s = useStore(), types = useTypes(), pair = usePair(), undoes = useNextStep('undo'), redoes = useNextStep('redo')
  useEffect(() => {
    if (open) {
      setQ('')
      setSel(0)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])
  useEffect(() => void (open && s.server === 'online' && loadBroken()), [open, s.server, s.projects])

  const cmds = useMemo<Cmd[]>(() => {
    if (!open) return []
    const set = useStore.setState
    const st = useStore.getState
    // like ⌘Z and ⌘S, these act on the space in view
    const lettering = s.mode === 'lettering'
    const out: Cmd[] = [
      ...MODES.map((m) => ({ id: `mode:${m.id}`, group: 'Modos', label: `Ir a ${m.label}`, keys: m.key, run: () => s.setMode(m.id) })),
      { id: 'undo', group: 'Edición', label: 'Deshacer', sub: undoes, keys: `${MOD}Z`, run: () => step('undo') },
      { id: 'redo', group: 'Edición', label: 'Rehacer', sub: redoes, keys: `⇧${MOD}Z`, run: () => step('redo') },
      { id: 'save', group: 'Edición', label: 'Guardar ahora', keys: `${MOD}S`, run: () => void (lettering ? saveByHand() : saveNow()) },
      { id: 'snap', group: 'Edición', label: 'Tomar instantánea para comparar A/B', run: () => { const sn = st().takeSnapshot(); st().setTester({ compare: sn.id }); s.setMode('tester') } },
      { id: 'pin', group: 'Edición', label: 'Fijar ahora: comparar los avisos desde aquí', sub: 'qué empeora y qué mejora a partir de este momento', run: () => void pinReference() },
      { id: 'theme', group: 'Vista', label: s.theme === 'dark' ? 'Tema claro' : 'Tema oscuro', run: () => set({ theme: s.theme === 'dark' ? 'light' : 'dark' }) },
      { id: 'left', group: 'Vista', label: s.leftOpen ? 'Ocultar panel de glifos' : 'Mostrar panel de glifos', keys: `${MOD}B`, run: () => set({ leftOpen: !s.leftOpen }) },
      { id: 'agent', group: 'Vista', label: s.agentOpen ? 'Ocultar agentes' : 'Mostrar agentes y propuestas', keys: `${MOD}J`, run: () => set({ agentOpen: !s.agentOpen }) },
      { id: 'help', group: 'Vista', label: 'Atajos de teclado', keys: '?', run: () => set({ helpOpen: true }) },
      { id: 'share', group: 'Compartir', label: 'Copiar enlace del estado del tester', run: () => void copyText(shareUrl(), 'Enlace') },
      { id: 'compile', group: 'Producción', label: 'Compilar fuente real ahora', run: compileNow },
      { id: 'qa', group: 'Producción', label: 'Ejecutar QA (OTS + Font Bakery)', run: () => (s.setMode('release'), void runQa()) },
      { id: 'release', group: 'Producción', label: 'Generar release (TTF, WOFF2, CSS)', run: () => (s.setMode('release'), void runRelease()) },
      { id: 'target:all', group: 'ADN', label: 'Editar todos los masters a la vez', run: () => st().setMaster('all') },
      ...s.project.masters.map((m) => ({ id: `target:${m.id}`, group: 'ADN', label: `Editar master ${m.name}`, sub: `${Object.entries(m.location).map(([k, v]) => `${k} ${v}`).join(' ')}`, run: () => st().setMaster(m.id) })),
      ...s.project.instances.map((i) => ({ id: `inst:${i.name}`, group: 'Instancias', label: `Ver instancia ${i.name}`, sub: Object.entries(i.location).map(([k, v]) => `${k} ${v}`).join(' '), run: () => st().setPlace(i.location) })),
      ...skinList().map((k) => ({ id: `skin:${k.id}`, group: 'Piel', label: s.project.skin?.id === k.id ? `Ajustar la piel ${k.label}` : `Vestir con ${k.label}…`, sub: k.static ? 'una fuente por peso' : 'con eje variable', run: () => openSkins(k.id) })),
      ...(s.project.skin ? [{ id: 'skin:off', group: 'Piel', label: 'Quitar la piel', sub: 'las letras quedan como las dibujaste', run: takeOff }] : []),
      ...(canReroll(s.project.skin) ? [{ id: 'skin:again', group: 'Piel', label: 'Otra versión de la piel', sub: 'otra tirada de lo que deja al azar', run: reroll }] : []),
      { id: 'complete', group: 'Edición', label: 'Completar alfabeto…', sub: 'a partir de las letras que dibujaste', run: openComplete },
      { id: 'add-glyph', group: 'Edición', label: 'Añadir glifo…', run: openAddGlyph },
      { id: 'new', group: 'Proyectos', label: 'Nueva tipografía…', sub: 'elige de qué parte', run: () => set({ startsOpen: true }) },
      ...(pair ? [{ id: pair.kind === 'mate' ? 'pair-open' : 'pair', group: 'Proyectos', label: pair.label, sub: pair.kind === 'mate' ? pair.mate.id : pair.kind === 'create' ? 'una tipografía nueva, unida a esta' : 'para publicarlas juntas', run: () => goToPair(pair) }] : []),
      { id: 'delete-project', group: 'Proyectos', label: 'Eliminar tipografía…', sub: s.project.meta.family, run: () => askDelete({ id: s.project.id, family: s.project.meta.family }) },
      { id: 'trash', group: 'Proyectos', label: 'Papelera…', sub: 'recuperar una tipografía eliminada', run: openTrash },
      ...types.filter((p) => p.trouble || p.id !== s.project.id).map((p) => ({ id: `proj:${p.id}`, group: 'Proyectos', label: p.trouble ? `${titleOf(p)} ${SHUT}` : `Abrir ${titleOf(p)}`, sub: p.trouble ? wayOf(p.trouble) : p.id, run: () => openType(p) })),
      ...font.names.filter((n) => n !== '.notdef').map((n) => {
        const d = glyphDef(n, s.project)
        const ch = d?.unicode != null ? String.fromCodePoint(d.unicode) : ''
        return { id: `glyph:${n}`, group: 'Glifos', label: `${n}${ch && ch !== n ? `  ${ch}` : ''}`, sub: d?.unicode != null ? `U+${d.unicode.toString(16).toUpperCase().padStart(4, '0')}` : d?.category, glyph: n, run: () => set({ glyph: n, mode: st().mode === 'tester' || st().mode === 'release' || st().mode === 'variations' ? 'glyph' : st().mode }) }
      }),
    ]
    return s.readOnly ? out.filter((c) => !READ_ONLY_HIDDEN.has(c.id)) : out
  }, [open, s.mode, s.readOnly, undoes, redoes, s.theme, s.leftOpen, s.agentOpen, s.project.masters, s.project.instances, s.project.skin, types, s.project.id, font.names, pair]) // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(() => {
    const scored = cmds.map((c) => ({ c, sc: Math.max(score(q, c.label), score(q, c.sub ?? '') * 0.6, c.glyph && q.length === 1 && glyphDef(c.glyph, s.project)?.unicode === q.codePointAt(0) ? 200 : 0) })).filter((x) => x.sc > 0)
    const limitGlyphs = !q
    const sorted = q ? scored.sort((a, b) => b.sc - a.sc) : scored
    const list = sorted.map((x) => x.c).filter((c, i, arr) => !(limitGlyphs && c.group === 'Glifos' && arr.slice(0, i).filter((y) => y.group === 'Glifos').length >= 12))
    if (q.trim().length > 3 && !s.readOnly) list.push({ id: 'agent:run', group: 'Agente', label: `Pedir a un agente: «${q.trim()}»`, sub: 'Crea propuestas revisables', agent: true, run: () => void runAgent(q.trim(), 'propose') })
    return list.slice(0, 80)
  }, [cmds, q])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  if (!open) return null
  const close = () => useStore.setState({ paletteOpen: false })
  const exec = (c?: Cmd) => {
    if (!c) return
    close()
    // each command is a step of its own: not every browser says that this box went
    endVisit()
    c.run()
  }
  let lastGroup = ''
  return (
    <div className="overlay" onMouseDown={close}>
      <div className="palette" role="dialog" aria-label="Paleta de comandos" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          autoFocus
          value={q}
          placeholder="Escribe un comando, un glifo o una petición para un agente…"
          onChange={(e) => setQ(e.target.value)}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[sel] ? `cmd-${sel}` : undefined}
          onKeyDown={(e) => {
            if (composes(e)) return
            if (e.key === 'ArrowDown') (setSel(Math.min(results.length - 1, sel + 1)), e.preventDefault())
            if (e.key === 'ArrowUp') (setSel(Math.max(0, sel - 1)), e.preventDefault())
            if (e.key === 'Enter') (exec(results[sel]), e.preventDefault())
            if (e.key === 'Escape') close()
          }}
        />
        <div className="list" id="palette-list" role="listbox" ref={listRef}>
          {results.map((c, i) => {
            const head = c.group !== lastGroup ? <div className="gh">{c.group}</div> : null
            lastGroup = c.group
            return (
              <div key={c.id}>
                {head}
                <div id={`cmd-${i}`} role="option" aria-selected={i === sel} className={`item${c.agent ? ' agent' : ''}`} onMouseMove={() => sel !== i && setSel(i)} onClick={() => exec(c)}>
                  {c.glyph ? <GlyphIcon font={font} name={c.glyph} className="glyph-prev" pad={40} /> : null}
                  <span className="grow">{c.label}</span>
                  {c.sub && <span className="sub">{c.sub}</span>}
                  {c.keys && <span className="kbd">{c.keys}</span>}
                </div>
              </div>
            )
          })}
          {!results.length && <div className="empty-state">Nada coincide. Escribe más de tres letras para pedírselo a un agente.</div>}
        </div>
        <div className="foot">
          <span><span className="kbd">↑</span><span className="kbd">↓</span> navegar</span>
          <span><span className="kbd">↵</span> ejecutar</span>
          <span><span className="kbd">esc</span> cerrar</span>
        </div>
      </div>
    </div>
  )
}
