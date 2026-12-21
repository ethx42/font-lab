import { useStore, type State } from './store'
import { api } from './api'

const S = useStore
let n = 0
let ctrl: AbortController | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let current: FontFace | null = null

/** Identity of what the browser font should reflect. */
export const fontKey = (s: Pick<State, 'project' | 'location'>) =>
  JSON.stringify([s.project.masters.map((m) => m.params), s.project.glyphEdits, s.project.kerning, s.project.charset, s.location])

const compile = async () => {
  const s = S.getState()
  if (s.server !== 'online') return
  const key = fontKey(s)
  ctrl?.abort()
  ctrl = new AbortController()
  S.setState({ preview: { ...s.preview, status: 'compiling' } })
  try {
    const { buf, ms } = await api.preview(s.project, s.location, ctrl.signal)
    const family = `LabPreview${++n}`
    const face = new FontFace(family, buf)
    await face.load()
    document.fonts.add(face)
    const old = current
    current = face
    document.documentElement.style.setProperty('--lab-font', `"${family}"`)
    if (old) setTimeout(() => document.fonts.delete(old), 1000)
    S.setState({ preview: { status: 'ready', ms, bytes: buf.byteLength, family, key, at: Date.now() } })
  } catch (err) {
    if ((err as Error).name === 'AbortError') return
    S.setState({ preview: { ...S.getState().preview, status: 'error', error: (err as Error).message } })
  }
}

export const startPreview = () =>
  S.subscribe((s, prev) => {
    if (s.server !== 'online') return
    const changed = s.project !== prev.project || s.location !== prev.location || s.serverRev !== prev.serverRev || (s.server !== prev.server && s.server === 'online')
    if (!changed) return
    clearTimeout(timer)
    timer = setTimeout(compile, s.serverRev !== prev.serverRev ? 0 : 150)
  })

export const compileNow = () => void compile()
