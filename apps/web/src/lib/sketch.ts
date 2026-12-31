import { create } from 'zustand'
import { useStore } from './store'

/** A picture to draw over: it lives in this browser only, one per letter, never in the project. x, y: its top left corner in font units. */
export type Sketch = { blob: Blob; w: number; h: number; x: number; y: number; scale: number; opacity: number }

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const q = indexedDB.open('fontlab', 1)
  q.onupgradeneeded = () => q.result.createObjectStore('bocetos')
  q.onsuccess = () => ok(q.result)
  q.onerror = () => no(q.error)
})
let db: Promise<IDBDatabase> | undefined
const ask = async <T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => {
  const s = (await (db ??= open())).transaction('bocetos', mode).objectStore('bocetos')
  return new Promise<T>((ok, no) => { const q = f(s); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) })
}

export const useSketch = create<{ key: string; sketch: Sketch | null }>()(() => ({ key: '', sketch: null }))
const failed = (key: string) => (e: unknown) => useStore.getState().toast({ about: `sketch:${key}`, text: `No se pudo guardar el boceto en este navegador: ${e instanceof Error ? e.message : e}`, tone: 'error' })

export const openSketch = async (project: string, glyph: string) => {
  const key = `${project}/${glyph}`
  if (useSketch.getState().key === key) return
  useSketch.setState({ key, sketch: null })
  const sketch = await ask<Sketch | undefined>('readonly', (s) => s.get(key)).catch(() => undefined)
  if (sketch && useSketch.getState().key === key) useSketch.setState({ sketch })
}
export const keepSketch = () => {
  const { key, sketch } = useSketch.getState()
  void ask<unknown>('readwrite', (s) => (sketch ? s.put(sketch, key) : s.delete(key)) as IDBRequest<unknown>).then(() => useStore.getState().settle(`sketch:${key}`), failed(key))
}
export const setSketch = (patch: Partial<Sketch> | null, keep = true) => {
  const { sketch } = useSketch.getState()
  useSketch.setState({ sketch: patch && sketch ? { ...sketch, ...patch } : null })
  if (keep) keepSketch()
}
/** A new picture, as tall as the letters and centred on this one. */
export const addSketch = async (blob: Blob, { asc, desc }: { asc: number; desc: number }, centre: number) => {
  const { key } = useSketch.getState()
  try {
    const img = await createImageBitmap(blob), { width: w, height: h } = img, scale = (asc - desc) / h
    img.close()
    if (useSketch.getState().key !== key) return
    useSketch.setState({ sketch: { blob, w, h, scale, x: centre - (w * scale) / 2, y: asc, opacity: 0.4 } })
    keepSketch()
  } catch {
    useStore.getState().toast({ text: 'Ese archivo no es una imagen que el navegador sepa abrir.', tone: 'error' })
  }
}
export const pictureIn = (data: DataTransfer) => [...data.files].find((f) => f.type.startsWith('image/') && f.type !== 'image/svg+xml')
