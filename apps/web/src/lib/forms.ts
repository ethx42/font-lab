import { useEffect, useMemo, useReducer } from 'react'
import { formPiece, shownChars, speciesOf, type Composition, type Form, type PlacedLetter } from '@lab/lettering'
import { fontsFor, type FontData, type FormJob } from './lettering'
import { useStore } from './store'

export type FormDrawing = { svg: string; pixels?: Blob; box: PlacedLetter['box'] } | { error: string }
export type FormTile = { form: Form; drawn?: FormDrawing }

const cache = new Map<string, FormDrawing>()
let worker: Worker | null = null
/** One drawing at a time, so a letter picked meanwhile does not wait for the strip of the last one. */
let line: Promise<unknown> = Promise.resolve()
const draw = (comp: Composition, index: number, fonts: FontData[]) =>
  new Promise<FormDrawing>((resolve) => {
    worker ??= new Worker(new URL('./lettering.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<FormDrawing>) => resolve(data)
    worker.onerror = (e) => (e.preventDefault(), worker?.terminate(), (worker = null), resolve({ error: e.message || 'worker' }))
    worker.postMessage({ comp, fonts, letter: index } satisfies FormJob)
  })

/** The forms of one letter, drawn as they arrive; those that come out like an earlier one are left out. */
export const useForms = (comp: Composition, index: number, live: unknown): FormTile[] => {
  const [tick, bump] = useReducer((x: number) => x + 1, 0), projects = useStore((s) => s.projects)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fonts = useMemo(() => fontsFor(comp, bump), [comp, live, tick, projects])
  const species = speciesOf(comp), char = shownChars(comp)[index]
  const forms = fonts && char ? species.forms(comp, char, index, fonts.map((f) => f.project)) : []
  const jobs = forms.map((form) => {
    const piece = formPiece(comp, index, form.patch, species.fused)
    return { form, piece, key: `${fonts?.map((f) => f.key).join()}#${JSON.stringify({ ...piece, rev: 0, updatedAt: '', name: '' })}` }
  })
  const all = jobs.map((j) => j.key).join('\n')
  useEffect(() => {
    if (jobs.length < 2) return
    let stale = false
    // a slider drag asks for nothing until it rests
    const t = setTimeout(() => {
      for (const { piece, key } of jobs)
        line = line.then(async () => {
          if (stale || cache.has(key)) return
          const got = await draw(piece, index, fonts!)
          if (cache.size > 90) cache.delete(cache.keys().next().value!)
          cache.set(key, got)
          if (!stale) bump()
        })
    }, 120)
    return () => ((stale = true), clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all])
  const seen = new Set<string>()
  return jobs.flatMap(({ form, key }) => {
    const drawn = cache.get(key)
    if (drawn && 'svg' in drawn && !form.on) {
      if (seen.has(drawn.svg)) return []
      seen.add(drawn.svg)
    }
    return [{ form, drawn }]
  })
}
