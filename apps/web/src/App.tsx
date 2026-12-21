import { useEffect, lazy, Suspense } from 'react'
import { useStore, MODES } from './lib/store'
import { boot, startPersistence, applyUrlToStore, saveNow } from './lib/persistence'
import { startPreview } from './lib/preview'
import { TopBar } from './components/TopBar'
import { GlyphRail } from './components/GlyphRail'
import { inField, orderedGlyphs } from './lib/nav'
import { Inspector } from './components/Inspector'
import { AgentPanel } from './components/AgentPanel'
import { CommandPalette } from './components/CommandPalette'
import { Banner, StatusBar, Toasts, ModeBar, HelpSheet } from './components/Chrome'
import { Tester } from './modes/Tester'
import { GlyphsGrid } from './modes/GlyphsGrid'
import { GlyphEditor } from './modes/GlyphEditor'
import { Rhythm } from './modes/Rhythm'
import { Variations } from './modes/Variations'
import { Lettering } from './modes/Lettering'
import { LetteringInspector } from './components/LetteringInspector'
import { saveLettering, startLetteringAutosave, useLettering } from './lib/lettering'

import { acceptProposal } from './lib/actions'

const Release = lazy(() => import('./modes/Release'))

const useGlobalKeys = () =>
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState()
      const mod = e.metaKey || e.ctrlKey
      const k = e.key.toLowerCase()
      if (mod && k === 'k') return e.preventDefault(), s.set({ paletteOpen: !s.paletteOpen })
      if (s.paletteOpen) return
      const field = inField(document.activeElement)
      // undo, redo and save follow the mode: lettering keeps its own history
      const target = s.mode === 'lettering' ? useLettering.getState() : s
      if (mod && k === 'z' && !field) return e.preventDefault(), e.shiftKey ? target.redo() : target.undo()
      if (mod && k === 'y' && !field) return e.preventDefault(), target.redo()
      if (mod && k === 's') return e.preventDefault(), void (s.mode === 'lettering' ? saveLettering() : saveNow())
      if (mod && k === 'b') return e.preventDefault(), s.set({ leftOpen: !s.leftOpen })
      if (mod && k === 'j') return e.preventDefault(), s.set({ agentOpen: !s.agentOpen })
      if (field || mod || e.altKey) return
      if (e.key === 'Escape') return s.set({ helpOpen: false, ...(s.previewProposal ? { previewProposal: null } : {}) }), useLettering.setState({ previewProposal: null })
      const m = MODES.find((x) => x.key === e.key)
      if (m) return s.setMode(m.id)
      if (e.key === '/') {
        e.preventDefault()
        s.set({ leftOpen: true })
        return setTimeout(() => document.getElementById('glyph-search')?.focus(), 0)
      }
      if ((e.key === '[' || e.key === ']') && s.mode !== 'lettering') return s.stepGlyph(e.key === ']' ? 1 : -1, orderedGlyphs())
      if (e.key === '?') return s.set({ helpOpen: !s.helpOpen })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

const Canvas = () => {
  const mode = useStore((s) => s.mode)
  const pid = useStore((s) => s.previewProposal)
  const prop = useStore((s) => s.proposals.find((p) => p.id === s.previewProposal))
  const readOnly = useStore((s) => s.readOnly)
  return (
    <main className="canvas" aria-label="Lienzo">
      <ModeBar />
      {pid && (
        <div className="proposal-flag" role="status">
          <span className="grow">Vista previa de la propuesta: {prop?.title ?? 'sin título'}</span>
          <button className="btn sm" onClick={() => useStore.setState({ previewProposal: null })}>Salir (esc)</button>
          <button className="btn sm ai" disabled={readOnly} title={readOnly ? 'Solo lectura — demo pública' : undefined} onClick={() => void acceptProposal(pid)}>Aceptar</button>
        </div>
      )}
      {mode === 'tester' && <Tester />}
      {mode === 'glyphs' && <GlyphsGrid />}
      {mode === 'glyph' && <GlyphEditor />}
      {mode === 'rhythm' && <Rhythm />}
      {mode === 'variations' && <Variations />}
      {mode === 'lettering' && <Lettering />}
      {mode === 'release' && (
        <Suspense fallback={<div className="stage-pad"><div className="skel" style={{ height: 120 }} /></div>}>
          <Release />
        </Suspense>
      )}
    </main>
  )
}

export const App = () => {
  const theme = useStore((s) => s.theme)
  const leftOpen = useStore((s) => s.leftOpen)
  const agentOpen = useStore((s) => s.agentOpen)
  const mode = useStore((s) => s.mode)
  const booted = useStore((s) => s.booted)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    applyUrlToStore()
    const stops = [startPersistence(), startPreview(), startLetteringAutosave()]
    void boot()
    return () => stops.forEach((f) => f())
  }, [])
  useGlobalKeys()
  // while (re)connecting, the store still holds the default project: never flash it as if it were the designer's
  if (!booted)
    return (
      <div className="boot" role="status" aria-label="Conectando con el laboratorio">
        <div className="skel" style={{ height: 32 }} />
        <div className="skel" />
        <span className="muted">Conectando con el laboratorio…</span>
      </div>
    )
  return (
    <div className="shell" data-left={leftOpen} data-agent={agentOpen}>
      <TopBar />
      <div className="banner-slot"><Banner /></div>
      {leftOpen ? <GlyphRail /> : <div className="rail" />}
      <Canvas />
      {mode === 'lettering' ? <LetteringInspector /> : <Inspector />}
      <AgentPanel />
      <StatusBar />
      <CommandPalette />
      <HelpSheet />
      <Toasts />
    </div>
  )
}
