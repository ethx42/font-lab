import type { Driver } from './drive'
import { FRAME } from './drive'
import { USABLE, type Run } from './recorder'
import { quantile } from './stats'

/** Values of one run: metric name → [value, unit, gate]. */
export type Values = Record<string, [value: number, unit: string, gate?: boolean]>
export type Info = { late: number; lcpElement?: string; files?: string[] }
export type Scenario = { id: string; kind: 'load' | 'drag' | 'typing'; run: (d: Driver) => Promise<{ values: Values; info: Info }[]>; names?: string[] }

const share = (xs: number[], over: number) => (100 * xs.filter((x) => x > over).length) / xs.length
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

const loaded = async (d: Driver, go: () => Promise<unknown>, reload: boolean) => {
  const before = reload ? await d.metrics() : { script: 0, task: 0 }
  const usable = Promise.withResolvers<Awaited<ReturnType<Driver['metrics']>>>()
  let files: string[] = []
  const off = d.page.on('Runtime.bindingCalled', ({ name }) => {
    if (name !== '__usable') return
    files = d.files()
    void d.metrics().then(usable.resolve, usable.reject)
  })
  const timer = setTimeout(() => usable.reject(new Error('The first letters never appeared')), 60_000)
  d.resetCount()
  try {
    await go()
    const at = await usable.promise
    await d.quiet()
    const page = await d.page.evaluate<{ fcp: number; lcp: number; lcpElement: string; usable: number }>(`({ ...window.__load, fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime })`)
    // the counters start again with a new renderer, not with a reload in the same one
    const since = (k: 'script' | 'task') => (at[k] >= before[k] ? at[k] - before[k] : at[k])
    const { bytes, requests } = d.counted()
    const values: Values = {
      fcp: [page.fcp, 'ms', true], lcp: [page.lcp, 'ms', true], usable: [page.usable, 'ms', true],
      script: [since('script'), 'ms', true], mainThread: [since('task'), 'ms'],
      transferred: [bytes, 'bytes'], requests: [requests, 'requests'],
    }
    return { values, info: { late: 0, lcpElement: page.lcpElement, files } }
  } finally {
    clearTimeout(timer)
    off()
  }
}

const load: Scenario = {
  id: 'load', kind: 'load', names: ['load.cold', 'load.warm'],
  run: async (d) => {
    await d.discard()
    await d.page.send('Network.clearBrowserCache')
    const cold = await loaded(d, () => d.page.goto(d.url('m=tester&r=engine')), false)
    const warm = await loaded(d, () => d.page.send('Page.reload'), true)
    return [cold, warm]
  },
}

const record = async (d: Driver, pointer: boolean, act: () => Promise<{ late: number }>) => {
  const before = await d.metrics()
  await d.page.evaluate(`window.__start(${pointer})`)
  const { late } = await act()
  if (!pointer) await Bun.sleep(100)
  const run = await d.page.evaluate<Run>('window.__stop()')
  return { run, task: (await d.metrics()).task - before.task, late }
}

type Drag = { id: string; hash: string; ready: string; grab: [sel: string, n: number, hit: string]; state: string; path: (u: number) => [number, number] }
const wave = (u: number, turns: number) => Math.sin(2 * Math.PI * turns * u)
const DRAGS: Drag[] = [
  // the top of the arch of n
  { id: 'drag.point', hash: 'm=glyph&g=n', ready: 'g.points .node', grab: ['g.points .node', 5, '.editor'], state: `document.querySelector('.ed path.outline').getAttribute('d')`, path: (u) => [60 * wave(u, 2.25), 40 * wave(u, 3.25)] },
  // the weight of the family, with the Tester's text in view
  { id: 'drag.slider', hash: 'm=tester&r=engine', ready: '#p-weight', grab: ['.slider:has(#p-weight) .knob', 0, '#p-weight'], state: `document.querySelector('#p-weight').value`, path: (u) => [70 * wave(u, 2.25), 0] },
  // the left margin of the n in HHnHH
  { id: 'drag.margin', hash: 'm=rhythm&g=n', ready: '.rh-line .band', grab: ['.rh-line .band', 4, '.band'], state: `document.querySelectorAll('.rh-line .band')[4].getAttribute('width')`, path: (u) => [40 * wave(u, 2.25), 0] },
]
const drags = DRAGS.map(({ id, hash, ready, grab, state, path }): Scenario => ({
  id, kind: 'drag',
  run: async (d) => {
    await d.discard()
    await d.open(hash, ready)
    const at = await d.spot(...grab), was = await d.page.evaluate<string>(state)
    let release = async () => {}
    const { run, task, late } = await record(d, true, async () => {
      const done = await d.dragAlong(at, path)
      release = done.release
      return done
    })
    if ((await d.page.evaluate<string>(state)) === was) throw new Error(`${id}: the drag changed nothing`)
    await release()
    await d.discard()
    const gaps = run.frames.slice(1).map((t, i) => t - run.frames[i])
    const values: Values = {
      frameMedian: [quantile(gaps, 0.5), 'ms'], frameP95: [quantile(gaps, 0.95), 'ms', true], frameMax: [Math.max(...gaps), 'ms'],
      // a tick of a 60 Hz clock is 16.6 to 16.8 ms: only a missed one counts
      over16: [share(gaps, FRAME + 1), '%', true], over33: [share(gaps, 2 * FRAME + 1), '%'],
      // from the tick of the clock to the end of its paint: a frame can start on time and still arrive late, and only this sees it
      workMedian: [quantile(run.work, 0.5), 'ms', true], workP95: [quantile(run.work, 0.95), 'ms', true], late: [share(run.work, FRAME), '%', true],
      inputMedian: [quantile(run.delays, 0.5), 'ms', true], inputP95: [quantile(run.delays, 0.95), 'ms'],
      busy: [(100 * task) / run.ms, '%', true],
      longFrames: [run.loafs.length, 'count'], longTasks: [sum(run.tasks), 'ms'],
    }
    return [{ values, info: { late } }]
  },
}))

const PROSE = 'handgloves and hamburgefonstiv show how the letters of a family sit together in a line of quiet text that keeps on growing'.slice(0, 120)
const rounds = (words: string[]) => words.map((w) => `|${w}`).join('')
/** 15 words of 8 letters: the lettering field holds 40, and a search is a short word. */
const WORDS = rounds(['handglov', 'espinado', 'quebrada', 'naturals', 'mosquito', 'lampiños'.replace('ñ', 'n'), 'orbitals', 'prismado', 'serifado', 'cubierta', 'verdades', 'fonsitos', 'gargolas', 'jazmines', 'universo'])
/** Glyph names, the same in every language. */
const SEARCHES = rounds(['adieresi', 'egrave s', 'ccedilla', 'ntilde a', 'oslash b', 'uni0394 ', 'aogonek ', 'question', 'germandb', 'parenlef', 'scaron z', 'quotelef', 'ampersan', 'numbersi', 'semicolo'])

type Typing = { id: string; hash: string; ready: string; field: string; open?: (d: Driver) => Promise<unknown>; text: string }
const TYPING: Typing[] = [
  { id: 'typing.tester', hash: 'm=tester&r=engine', ready: USABLE, field: '.canvas .subbar input.field:not(.num)', text: `|${PROSE}` },
  { id: 'typing.lettering', hash: 'm=lettering', ready: '.canvas .subbar input.field', field: '.canvas .subbar input.field', text: WORDS },
  { id: 'typing.palette', hash: 'm=tester&r=engine', ready: USABLE, field: '.palette input', open: (d) => d.page.press('k', process.platform === 'darwin' ? { meta: true } : { ctrl: true }), text: SEARCHES },
]
const typing = TYPING.map(({ id, hash, ready, field, open, text }): Scenario => ({
  id, kind: 'typing',
  run: async (d) => {
    await d.discard()
    await d.open(hash, ready)
    if (open) {
      await open(d)
      await d.page.waitFor(`document.querySelector(${JSON.stringify(field)})`)
      await d.quiet()
    }
    await d.page.click(...(await d.spot(field)))
    if (!(await d.page.evaluate<boolean>(`document.activeElement === document.querySelector(${JSON.stringify(field)})`))) throw new Error(`${id}: the field has no focus`)
    let keys = 0
    const { run, task, late } = await record(d, false, async () => {
      const done = await d.typeAlong(text)
      keys = done.keys
      return done
    })
    const want = text.split('|').at(-1), got = await d.page.evaluate<string>(`document.querySelector(${JSON.stringify(field)}).value`)
    if (got !== want || run.delays.length !== keys) throw new Error(`${id}: typed "${want}", the field holds "${got}"; ${run.delays.length} of ${keys} keys seen`)
    await d.discard()
    const values: Values = {
      keyMedian: [quantile(run.delays, 0.5), 'ms', true], keyP95: [quantile(run.delays, 0.95), 'ms', true], keyMax: [Math.max(...run.delays), 'ms'],
      mainPerKey: [task / keys, 'ms', true],
      // Event Timing only reports events of 16 ms or more, in steps of 8
      slowEvents: [run.events.length, 'count'], eventP95: [run.events.length ? quantile(run.events, 0.95) : 0, 'ms'],
      longFrames: [run.loafs.length, 'count'], longTasks: [sum(run.tasks), 'ms'],
    }
    return [{ values, info: { late } }]
  },
}))

export const SCENARIOS = [load, ...drags, ...typing]
