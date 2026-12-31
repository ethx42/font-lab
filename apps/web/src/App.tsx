import { useEffect, lazy, memo, Suspense, useDeferredValue } from 'react'
import { useStore, MODES, type Mode } from './lib/store'
import { boot, startPersistence, applyUrlToStore, saveNow } from './lib/persistence'
import { startPreview } from './lib/preview'
import { standing } from './lib/room'
import { TopBar } from './components/TopBar'
import { GlyphRail } from './components/GlyphRail'
import { LetterRail } from './components/LetterRail'
import { endVisits, step } from './lib/history'
import { inField, orderedGlyphs, undoesTyping } from './lib/nav'
import { Inspector } from './components/Inspector'
import { AgentPanel } from './components/AgentPanel'
import { CommandPalette } from './components/CommandPalette'
import { Starts } from './components/Starts'
import { AddGlyph } from './components/AddGlyph'
import { Complete } from './components/Complete'
import { Italic } from './components/Italic'
import { Repair } from './components/Repair'
import { EmptyLab, Trash } from './components/Trash'
import { Banner, Foot, ModeBar, HelpSheet } from './components/Chrome'
import { Tester } from './modes/Tester'
import { GlyphsGrid } from './modes/GlyphsGrid'
import { GlyphEditor } from './modes/GlyphEditor'
import { Rhythm } from './modes/Rhythm'
import { Variations } from './modes/Variations'
import { Lettering } from './modes/Lettering'
import { LetteringInspector } from './components/LetteringInspector'
import { startJudge } from './lib/judge'
import { startBroken } from './lib/repair'
import { saveByHand, startLetteringAutosave, useLettering } from './lib/lettering'

import { acceptProposal } from './lib/actions'

const Release = lazy(() => import('./modes/Release'))

export const useGlobalKeys = () =>
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState()
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'k') return e.preventDefault(), s.set({ paletteOpen: !s.paletteOpen })
      if (s.paletteOpen) return
      const field = inField(document.activeElement), typing = undoesTyping(document.activeElement)
      if (mod && k === 'z' && !typing) return e.preventDefault(), step(e.shiftKey ? 'redo' : 'undo')
      if (mod && k === 'y' && !typing) return e.preventDefault(), step('redo')
      if (mod && k === 's') return e.preventDefault(), void (s.mode === 'lettering' ? saveByHand() : saveNow())
      if (mod && k === 'b') return e.preventDefault(), s.set({ leftOpen: !s.leftOpen })
      if (mod && k === 'j') return e.preventDefault(), s.set({ agentOpen: !s.agentOpen })
      if (field || mod || e.altKey) return
      if (e.key === 'Escape') return s.set({ helpOpen: false, ...(s.previewProposal ? { previewProposal: null } : {}) }), useLettering.setState({ previewProposal: null })
      const m = MODES.find((x) => x.key === e.key)
      if (m) return s.setMode(m.id)
      if (e.key === '/' && s.mode !== 'lettering') {
        e.preventDefault()
        s.set({ leftOpen: true })
        return setTimeout(() => document.getElementById('glyph-search')?.focus(), 0)
      }
      if ((e.key === '[' || e.key === ']') && s.mode !== 'lettering') return s.stepGlyph(e.key === ']' ? 1 : -1, orderedGlyphs())
      if (e.key === '?') return s.set({ helpOpen: !s.helpOpen })
    }
    window.addEventListener('keydown', onKey)
    const stop = endVisits()
    return () => (window.removeEventListener('keydown', onKey), stop())
  }, [])

const ModeView = memo(function ModeView({ mode }: { mode: Mode }) {
  if (mode === 'tester') return <Tester />
  if (mode === 'glyphs') return <GlyphsGrid />
  if (mode === 'glyph') return <GlyphEditor />
  if (mode === 'rhythm') return <Rhythm />
  if (mode === 'variations') return <Variations />
  if (mode === 'lettering') return <Lettering />
  return (
    <Suspense fallback={<div className="stage-pad"><div className="skel" style={{ height: 120 }} /></div>}>
      <Release />
    </Suspense>
  )
})

const Canvas = () => {
  const live = useStore((s) => s.mode)
  // the mode bar answers at once; the new mode renders in the background (interruptible) while the old one stays up
  const mode = useDeferredValue(live)
  const pid = useStore((s) => s.previewProposal)
  const prop = useStore((s) => s.proposals.find((p) => p.id === s.previewProposal))
  const readOnly = useStore((s) => s.readOnly)
  return (
    <main className="canvas" aria-label="Lienzo" aria-busy={mode !== live}>
      <ModeBar />
      {pid && (
        // no mark: it says what is being looked at
        <div className="proposal-flag" role="status">
          <span className="grow">Vista previa de la propuesta: {prop?.title ?? 'sin título'}</span>
          <button className="btn sm" onClick={() => useStore.setState({ previewProposal: null })}>Salir (esc)</button>
          <button className="btn sm ai" disabled={readOnly} title={readOnly ? 'Solo lectura — demo pública' : undefined} onClick={() => void acceptProposal(pid)}>Aceptar</button>
        </div>
      )}
      <ModeView mode={mode} />
    </main>
  )
}

export const App = () => {
  const theme = useStore((s) => s.theme)
  const leftOpen = useStore((s) => s.leftOpen)
  const agentOpen = useStore((s) => s.agentOpen)
  const mode = useStore((s) => s.mode)
  const booted = useStore((s) => s.booted), empty = useStore((s) => s.server === 'online' && !s.projects.length && s.project.id === 'local')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    applyUrlToStore()
    const stops = [startPersistence(), startPreview(), startLetteringAutosave(), startJudge(), startBroken()]
    void boot()
    return () => stops.forEach((f) => f())
  }, [])
  useGlobalKeys()
  return (
    <>
      <div className="page">
        {/* while (re)connecting, the store still holds the default project: never flash it as if it were the designer's */}
        {!booted ? (
          <div className="boot" role="status" aria-label="Conectando con el laboratorio">
            <div className="skel" style={{ height: 32 }} />
            <div className="skel" />
            <span className="muted">Conectando con el laboratorio…</span>
          </div>
        ) : empty ? <EmptyLab /> : (
          <div className="shell" data-left={leftOpen} data-agent={agentOpen}>
            <TopBar />
            <div className="banner-slot" {...standing()}><Banner /></div>
            {leftOpen ? mode === 'lettering' ? <LetterRail /> : <GlyphRail /> : <div className="rail" />}
            <Canvas />
            {mode === 'lettering' ? <LetteringInspector /> : <Inspector />}
            <AgentPanel />
            <CommandPalette />
            <HelpSheet />
            <AddGlyph />
            <Complete />
          </div>
        )}
        <Foot status={booted && !empty} />
      </div>
      {/* outside the page's rows: they outlive the step from an empty lab to a full one, and back */}
      {booted && <><Starts /><Trash /><Italic /><Repair /></>}
    </>
  )
}
