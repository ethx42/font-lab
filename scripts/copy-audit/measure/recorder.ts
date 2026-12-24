// Runs in the page, before the dashboard. Everything it looks for is structure, never text: labels change with the language.

/** The first letters drawn by the engine in the Tester's main block. */
export const USABLE = '.canvas .stage-pad .spec-block svg use'

/** `handicap` ms of busy wait per input event (x20 once per load): a known regression, to prove that the comparison sees one. */
export const recorder = (handicap: number) => `(() => {
  const burn = (ms) => { const end = performance.now() + ms; while (performance.now() < end); }
  const afterPaint = (done) => { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => done(performance.now()); port2.postMessage(0) }
  const observe = (type, each, extra) => { try { new PerformanceObserver((l) => l.getEntries().forEach(each)).observe({ type, buffered: true, ...extra }) } catch {} }
  if (${handicap} && location.protocol !== 'about:') burn(${handicap} * 20)

  const load = (window.__load = { lcp: 0, lcpElement: '', usable: 0 })
  observe('largest-contentful-paint', (e) => { load.lcp = e.startTime; load.lcpElement = e.element ? e.element.tagName.toLowerCase() + (e.element.closest('footer,header,aside,main,.boot')?.className ? ' in .' + e.element.closest('footer,header,aside,main,.boot').className.split(' ')[0] : '') : '' })
  const look = () => document.querySelector(${JSON.stringify(USABLE)}) ? afterPaint((now) => { load.usable = now; window.__usable?.('') }) : requestAnimationFrame(look)
  if (location.protocol !== 'about:') requestAnimationFrame(look)

  let run = null
  observe('long-animation-frame', (e) => run && e.startTime >= run.t0 && run.loafs.push(e.duration))
  observe('longtask', (e) => run && e.startTime >= run.t0 && run.tasks.push(e.duration))
  observe('event', (e) => run && e.startTime >= run.t0 && e.name === 'keydown' && run.events.push(e.duration), { durationThreshold: 16 })

  let moved = 0, key = 0
  addEventListener('pointermove', (e) => { if (!run) return; if (${handicap}) burn(${handicap}); moved ||= e.getCoalescedEvents()[0]?.timeStamp ?? e.timeStamp }, true)
  addEventListener('keydown', (e) => { key = e.timeStamp }, true)
  addEventListener('input', (e) => {
    if (!run || e.target.type === 'range') return
    if (${handicap}) burn(${handicap})
    const { delays } = run, from = key
    requestAnimationFrame(() => requestAnimationFrame(() => delays.push(performance.now() - from)))
  }, true)

  const tick = (at) => {
    if (!run) return
    run.frames.push(at)
    const { work, delays, pointer } = run, from = moved
    moved = 0
    afterPaint((now) => { work.push(now - at); if (pointer && from) delays.push(now - from) })
    requestAnimationFrame(tick)
  }
  window.__start = (pointer) => { moved = 0; run = { pointer, t0: performance.now(), frames: [], work: [], delays: [], loafs: [], tasks: [], events: [] }; requestAnimationFrame(tick) }
  window.__stop = () => { const done = run; run = null; return { ...done, ms: performance.now() - done.t0 } }
  window.__idle = () => new Promise((done) => { const t = []; const f = (at) => (t.push(at), t.length < 61 ? requestAnimationFrame(f) : done((t[60] - t[0]) / 60)); requestAnimationFrame(f) })
})()`

export type Run = { ms: number; frames: number[]; work: number[]; delays: number[]; loafs: number[]; tasks: number[]; events: number[] }
