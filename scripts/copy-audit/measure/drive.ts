// Opens the dashboard in a known state and drives it with real input on an absolute clock.
import type { Page } from '../lib/cdp'

export const FRAME = 1000 / 60
export const PROJECT = 'demo'
const q = JSON.stringify

/** Each event is sent at its own time whatever the page is doing: waiting for an answer would hide the jank. */
const onSchedule = async (times: number[], send: (i: number) => Promise<unknown>) => {
  const t0 = performance.now(), sent: Promise<unknown>[] = []
  let late = 0
  for (const [i, at] of times.entries()) {
    const wait = t0 + at - performance.now()
    if (wait > 0) await Bun.sleep(wait)
    late = Math.max(late, performance.now() - t0 - at)
    sent.push(send(i))
  }
  await Promise.all(sent)
  return late
}
/** Spreads events evenly over the phase of a frame. Without it 120 Hz and 12 keys/s lock to 60 Hz, and each run measures its own phase. */
const phase = (i: number, span: number) => ((i * 0.618034) % 1) * span

export const createDriver = async (page: Page, origin: string) => {
  const inflight = new Set<string>()
  let lastTraffic = 0, bytes = 0, requests = 0, unsettled = 0, files = new Set<string>()
  const traffic = () => { lastTraffic = performance.now() }
  await Promise.all([page.send('Network.enable'), page.send('Performance.enable'), page.send('Emulation.setFocusEmulationEnabled', { enabled: true })])
  page.on('Network.requestWillBeSent', ({ requestId, type, request }) => {
    if (request.url.startsWith(`${origin}/`)) files.add(new URL(request.url).pathname.slice(1) || 'index.html')
    // the event stream never ends, and the end of a worker's file is told to the worker, not to the page
    if (type === 'EventSource' || !request.url.startsWith('http') || /\.worker[-.]/.test(request.url)) return
    inflight.add(requestId); requests++; traffic()
  })
  page.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => { if (inflight.delete(requestId)) { bytes += encodedDataLength; traffic() } })
  page.on('Network.loadingFailed', ({ requestId }) => { if (inflight.delete(requestId)) traffic() })
  // leaving with unsaved work asks first
  page.on('Page.javascriptDialogOpening', () => void page.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}))

  const metrics = async () => {
    const all = Object.fromEntries((await page.send('Performance.getMetrics')).metrics.map((m: { name: string; value: number }) => [m.name, m.value]))
    return { script: all.ScriptDuration * 1000, task: all.TaskDuration * 1000 }
  }
  /** No request on its way (the event stream never ends, so it does not count) and an idle main thread, for half a second. */
  const quiet = async () => {
    const until = performance.now() + 20_000
    for (let before = await metrics(); performance.now() < until; ) {
      await Bun.sleep(500)
      const now = await metrics(), idle = now.task - before.task < 40
      before = now
      if (idle && !inflight.size && performance.now() - lastTraffic > 500) return
    }
    unsettled++
  }

  /** Leaves without a trace: whatever was edited never reaches the server, and the browser keeps no copy. */
  const discard = async () => {
    await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] })
    const off = page.on('Fetch.requestPaused', ({ requestId }) => void page.send('Fetch.failRequest', { requestId, errorReason: 'Aborted' }).catch(() => {}))
    await page.goto('about:blank')
    await page.send('Storage.clearDataForOrigin', { origin, storageTypes: 'all' })
    await page.send('Fetch.disable')
    off()
    inflight.clear()
  }
  const url = (hash: string) => `${origin}/#/p=${PROJECT}&${hash}`
  const open = async (hash: string, ready: string) => {
    await page.goto(url(hash))
    await page.waitFor(`document.querySelector(${q(ready)})`)
    await quiet()
    await page.send('HeapProfiler.collectGarbage')
  }

  /** Centre of the n-th match, once it is really what the pointer would hit. */
  const spot = async (sel: string, n = 0, hit = sel) => {
    const at = await page.evaluate<[number, number] | string>(`(() => {
      const e = document.querySelectorAll(${q(sel)})[${n}]; if (!e) return 'is missing'
      e.scrollIntoView({ block: 'nearest' })
      const r = e.getBoundingClientRect(), p = [r.x + r.width / 2, r.y + r.height / 2]
      const under = document.elementFromPoint(...p); return under?.closest(${q(hit)}) ? p : 'is covered by ' + under?.outerHTML.slice(0, 80)
    })()`)
    if (typeof at === 'string') throw new Error(`${sel} [${n}] ${at}`)
    return at
  }
  const mouse = (type: string, x: number, y: number, held: boolean) => page.send('Input.dispatchMouseEvent', { type, x, y, button: held || type === 'mouseReleased' ? 'left' : 'none', buttons: held ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 })

  const HZ = 120, SECONDS = 3
  /** Ends away from its start, so the caller can check that the edit took. */
  const dragAlong = async ([x, y]: [number, number], path: (u: number) => [number, number]) => {
    const steps = Array.from({ length: HZ * SECONDS }, (_, i) => i)
    await mouse('mouseMoved', x, y, false)
    await mouse('mousePressed', x, y, true)
    const late = await onSchedule(steps.map((i) => (i * 1000) / HZ + phase(i, 4)), (i) => {
      const [dx, dy] = path((i + 1) / steps.length)
      return mouse('mouseMoved', x + dx, y + dy, true)
    })
    return { late, release: async () => { const [dx, dy] = path(1); await mouse('mouseReleased', x + dx, y + dy, false) } }
  }

  /** 12 keys per second. A `|` selects everything, so that the next key replaces it, without counting as a key. */
  const typeAlong = async (text: string) => {
    const keys = [...text].flatMap((char, i, all) => (char === '|' ? [] : [{ char, replace: all[i - 1] === '|' }]))
    const all = process.platform === 'darwin' ? { meta: true } : { ctrl: true }
    const late = await onSchedule(keys.map((_, i) => (i * 1000) / 12 + phase(i, FRAME)), (i) =>
      Promise.all([...(keys[i].replace ? [page.press('a', all)] : []), page.press(keys[i].char)]))
    return { late, keys: keys.length }
  }

  return {
    page, metrics, quiet, discard, open, url, spot, dragAlong, typeAlong,
    counted: () => ({ bytes, requests }),
    /** Paths asked for since the last reset, workers' files included. */
    files: () => [...files],
    resetCount: () => { bytes = 0; requests = 0; files = new Set() },
    unsettled: () => unsettled,
  }
}
export type Driver = Awaited<ReturnType<typeof createDriver>>
