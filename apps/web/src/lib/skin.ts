import { create } from 'zustand'
import { fullSkin, isEmptyDrawing, isSkin, isStatic, skinDef, type Project, type Skin, type SkinKnob } from '@lab/engine'
import { glyphDef, glyphSet } from './engine'
import { undoable } from './drawing'
import { useStore } from './store'

export const skinLabel = (id: string) => (isSkin(id) ? skinDef(id).label : id)
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join(''))

/** Three letters to try a skin on: the ones the designer drew first. */
export const sampleOf = (p: Project) => {
  const { has } = glyphSet(p), shows = (n: string) => has.has(n) && !isEmptyDrawing(p, n) && glyphDef(n, p)?.category !== 'space'
  const mine = Object.entries(p.glyphEdits).filter(([, e]) => e.drawing || e.retouch?.moves.length).map(([n]) => n)
  return [...new Set([...mine, 'n', 'a', 'o', 'H'])].filter(shows).slice(0, 3)
}

/** Letters whose point retouches stop showing: the skin grows from their skeleton. */
export const hiddenRetouches = (p: Project, id: string) =>
  skinDef(id).on === 'strokes' ? Object.entries(p.glyphEdits).filter(([, e]) => e.retouch?.moves.length && e.drawing?.kind !== 'outline').map(([n]) => n) : []

/** What wearing it costs, said before it is put on. */
export const costs = (p: Project, id: string): string[] => {
  const names = hiddenRetouches(p, id), weights = p.masters.map((m) => m.name)
  return [
    skinDef(id).static && weights.length > 1 ? `Sin fuente variable: sale una fuente por peso (${list(weights)}).` : '',
    skinDef(id).on === 'strokes' ? `Crece del esqueleto, así que los puntos que muevas a mano no se ven con ella${names.length ? `. Ahora mismo: ${list(names)}` : ''}.` : '',
  ].filter(Boolean)
}

/** What the release makes when the skin leaves no variable font. */
export const filesOf = (p: Project) => p.skin && isSkin(p.skin.id) && isStatic(p) && p.masters.length > 1 && p.axes.length
  ? `Con la piel ${skinLabel(p.skin.id)} sale un TTF y un WOFF2 por peso (${list(p.masters.map((m) => m.name))}), cada uno con su subconjunto latino, y ninguna fuente variable. Los pesos intermedios se ven aquí, pero no salen en los archivos.`
  : null

/** Whether another seed would draw something else. */
export const canReroll = (s?: Skin) => {
  if (!s || !isSkin(s.id)) return false
  const { seeded, knobs } = skinDef(s.id)
  return seeded === true || (!!seeded && fullSkin(s).knobs[seeded] > knobs[seeded].min)
}

const S = useStore
export const putOn = (id: string) => {
  S.getState().edit(`Piel: ${skinLabel(id)}`, (p) => ({ ...p, skin: { id, seed: 1, knobs: {} } }))
  undoable(`Piel ${skinLabel(id)} puesta. Tus letras siguen igual por debajo.`)
}
export const takeOff = () => {
  S.getState().edit('Quitar la piel', ({ skin: _, ...p }) => p)
  undoable('Piel quitada. Las letras quedan como las dibujaste.')
}
export const reroll = () => S.getState().edit('Piel: otra versión', (p) => (p.skin ? { ...p, skin: { ...p.skin, seed: (p.skin.seed + 1) % 2 ** 32 } } : p))
/** `v` undefined: back to the skin's own value. */
export const turnKnob = (k: string, spec: SkinKnob, v?: number, transient?: boolean) => S.getState().edit(`Piel: ${spec.label}`, (p) => {
  if (!p.skin) return p
  const { [k]: _, ...knobs } = p.skin.knobs
  return { ...p, skin: { ...p.skin, knobs: v === undefined ? knobs : { ...knobs, [k]: Math.min(spec.max, Math.max(spec.min, v)) } } }
}, { transient })

/** The card in view; '' = no skin, null = the one worn. `asked` counts the times it was opened from elsewhere. */
export const useSkinPick = create<{ chosen: string | null; asked: number }>()(() => ({ chosen: null, asked: 0 }))
S.subscribe((s, was) => { if (s.project.skin?.id !== was.project.skin?.id || s.project.id !== was.project.id) useSkinPick.setState({ chosen: null }) })
export const openSkins = (id: string) => {
  if (S.getState().mode === 'lettering') S.getState().setMode('glyphs')
  useSkinPick.setState((s) => ({ chosen: id, asked: s.asked + 1 }))
}
