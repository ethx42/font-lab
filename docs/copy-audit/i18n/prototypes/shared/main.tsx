import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { benches, calls, now, start, useT } from '#i18n'
import { chosen, type Locale } from './locale'

/** 200 labelled controls, with the product's mix of plain texts, variables and plurals. */
const CONTROLS = Array.from({ length: 200 }, (_, i) => calls[i * 8])
const Control = ({ call }: { call: (typeof calls)[number] }) => {
  const t = useT()
  return <button type="button">{call(t)}</button>
}
let tick = () => {}
const App = ({ locale }: { locale: Locale }) => {
  const [n, set] = useState(0), t = useT()
  tick = () => set((x) => x + 1)
  return (
    <main lang={locale}>
      <h1>{benches.title(t, 0)}</h1>
      <p>{n}</p>
      {CONTROLS.map((call, i) => <Control key={i} call={call} />)}
    </main>
  )
}

const root = createRoot(document.getElementById('root')!)
const show = async (locale: Locale) => {
  await start(locale)
  document.documentElement.lang = locale
  root.render(import.meta.env.DEV ? <StrictMode><App key={locale} locale={locale} /></StrictMode> : <App key={locale} locale={locale} />)
}
void show(chosen())

Object.assign(window, {
  __switch: async (locale: Locale) => (localStorage.setItem('locale', locale), show(locale)),
  __all: () => calls.map((c) => c(now())),
  /** ns per call, one figure per round. */
  __bench: (rounds: number, n: number) => Object.fromEntries(Object.entries(benches).map(([name, f]) => {
    const t = now()
    let sink = 0
    for (let i = 0; i < n; i++) sink += f(t, i).length
    return [name, Array.from({ length: rounds }, () => {
      const t0 = performance.now()
      for (let i = 0; i < n; i++) sink += f(t, i).length
      return ((performance.now() - t0) * 1e6) / n + (sink < 0 ? 1 : 0)
    })]
  })),
  /** ms per re-render of the 200 controls, one figure per round (mean of `n`). */
  __rerender: (rounds: number, n: number) => Array.from({ length: rounds }, () => {
    const t0 = performance.now()
    for (let i = 0; i < n; i++) flushSync(tick)
    return (performance.now() - t0) / n
  }),
})
