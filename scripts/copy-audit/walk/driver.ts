/** What a state can do: open the dashboard clean, act on it by structure, break the API, and take a named look. */
import { join } from 'node:path'
import type { Page } from '../lib/cdp'
import type { Lab } from '../lib/lab'
import { RECORDER, type Seen } from './recorder'

export type LabKind = 'samples' | 'empty' | 'readonly'
export type Unnamed = { role: string; where: string }
export type Rec = Seen & { look: string }
export type Reply = { status: number; body: unknown } | 'drop' | 'hold' | undefined
export type Request = { method: string; path: string; body: string }

const INTERACTIVE = new Set(['button', 'link', 'textbox', 'searchbox', 'slider', 'spinbutton', 'combobox', 'listbox', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'treeitem'])
const tidy = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const q = JSON.stringify

export const createWalker = async (page: Page, shots: string) => {
  let records: Rec[] = [], unnamed: (Unnamed & { look: string })[] = [], look = 'idle', lab: Lab
  let rule: ((r: Request) => Reply) | undefined, held: string[] = [], failures: string[] = []
  const note = (r: Seen) => void records.push({ ...r, look })

  await page.send('Runtime.addBinding', { name: '__walkEmit' })
  page.on('Runtime.bindingCalled', ({ name, payload }) => name === '__walkEmit' && (JSON.parse(payload) as Seen[]).forEach(note))
  await page.addInitScript(RECORDER)
  // keeps the event stream at hand, so a state can play the events an agent's run would send
  await page.addInitScript(`window.__streams = []; window.EventSource = class extends EventSource { constructor(...a) { super(...a); window.__streams.push(this) } }`)
  await page.send('Accessibility.enable')
  await page.send('DOM.enable')

  let answer = true
  page.on('Page.javascriptDialogOpening', ({ message, type }) => {
    if (message) note({ text: tidy(message), channel: 'dialog', where: `window.${type}` })
    void page.send('Page.handleJavaScriptDialog', { accept: type === 'beforeunload' || answer }).catch(() => {})
  })
  page.on('Fetch.requestPaused', async ({ requestId, request }) => {
    const { pathname, search } = new URL(request.url)
    const reply = rule?.({ method: request.method, path: pathname + search, body: request.postData ?? '' })
    if (reply === 'hold') return void held.push(requestId)
    const [method, params] = reply === 'drop' ? ['Fetch.failRequest', { errorReason: 'ConnectionRefused' }]
      : reply ? ['Fetch.fulfillRequest', { responseCode: reply.status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(reply.body)).toString('base64') }]
      : ['Fetch.continueRequest', {}] as const
    await page.send(method as string, { requestId, ...(params as object) }).catch(() => {})
  })

  const evaluate = page.evaluate
  const flush = () => evaluate('window.__walk?.flush()').catch(() => {})
  const settle = async (ms = 400) => {
    await Bun.sleep(ms)
    await flush()
  }
  const all = (sel: string) => `[...document.querySelectorAll(${q(sel)})].filter((e) => e.getClientRects().length)`
  const count = (sel: string) => evaluate<number>(`${all(sel)}.length`)
  const wait = (sel: string, timeout = 20_000) => page.waitFor(`document.querySelector(${q(sel)})`, { timeout })
  const gone = (sel: string, timeout = 20_000) => page.waitFor(`!document.querySelector(${q(sel)})`, { timeout })
  const spot = async (sel: string, n = 0) => {
    await page.waitFor(`${all(sel)}.at(${n})`, { timeout: 8000 }).catch(() => { throw new Error(`Nothing visible matches ${sel} [${n}]`) })
    return evaluate<[number, number]>(`(() => {
      const e = ${all(sel)}.at(${n}); e.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]
    })()`)
  }
  const mouse = async ([x, y]: [number, number], { clicks = 1, shift = false, alt = false } = {}) => {
    const modifiers = (shift ? 8 : 0) | (alt ? 1 : 0)
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', modifiers })
    for (let clickCount = 1; clickCount <= clicks; clickCount++)
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount, modifiers })
    await settle(150)
  }
  const click = async (sel: string, n = 0, opts?: Parameters<typeof mouse>[1]) => mouse(await spot(sel, n), opts)
  const hover = async (sel: string, n = 0) => {
    const [x, y] = await spot(sel, n)
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' })
    await settle(200)
  }
  /** Clicks it if it is there and enabled; says whether it did. */
  const tryClick = async (sel: string, n = 0) => {
    if (!(await evaluate<boolean>(`(() => { const e = ${all(sel)}.at(${n}); return !!e && !e.disabled })()`))) return false
    await click(sel, n)
    return true
  }
  /** Through React's own setter, as typing would. */
  const fill = async (sel: string, value: string, n = 0, commit = false) => {
    await spot(sel, n)
    await evaluate(`(() => {
      const e = ${all(sel)}.at(${n}), proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : e.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement
      e.focus(); Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, ${q(value)})
      e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
      ${commit ? 'e.blur()' : ''}
    })()`)
    await settle(200)
  }
  const options = (sel: string, n = 0) => evaluate<string[]>(`[...(${all(sel)}.at(${n})?.options ?? [])].filter((o) => !o.disabled).map((o) => o.value)`)
  const press = async (key: string, mods?: Parameters<Page['press']>[1]) => {
    await page.press(key, mods)
    await settle(150)
  }

  /** The accessibility tree, the generated content and a picture, under `<state>` or `<state>.<suffix>`. */
  const snap = async (suffix = '') => {
    await evaluate('window.__walk?.generated()').catch(() => {})
    await flush()
    const { nodes } = await page.send('Accessibility.getFullAXTree')
    for (const { ignored, role, name, description, backendDOMNodeId } of nodes) {
      if (ignored) continue
      const kind = String(role?.value ?? ''), label = tidy(name?.value), more = tidy(description?.value)
      if (label && !/^(StaticText|InlineTextBox|RootWebArea)$/.test(kind)) note({ text: label, channel: 'ax-name', where: `[role=${kind}]` })
      if (more) note({ text: more, channel: 'ax-description', where: `[role=${kind}]` })
      if (label || !INTERACTIVE.has(kind)) continue
      const { object } = await page.send('DOM.resolveNode', { backendNodeId: backendDOMNodeId }).catch(() => ({ object: undefined }))
      const at = object && (await page.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: 'function () { return window.__walk.place(this) }', returnByValue: true }).catch(() => undefined))?.result?.value
      unnamed.push({ role: kind, where: at ?? 'unknown', look })
    }
    await page.screenshot(join(shots, `${look}${suffix && `.${suffix}`}.png`))
  }

  const intercept = async (next?: (r: Request) => Reply) => {
    rule = next
    if (next) return void (await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }, { urlPattern: '*/files/*' }] }))
    for (const requestId of held.splice(0)) await page.send('Fetch.continueRequest', { requestId }).catch(() => {})
    await page.send('Fetch.disable').catch(() => {})
  }
  /** Lets go of the requests on hold. */
  const release = () => intercept()

  const api = async <T = any>(method: string, path: string, body?: unknown): Promise<T> => {
    const res = await fetch(lab.api + path, { method, ...(method !== 'GET' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }) })
    const data = await res.json().catch(() => undefined)
    if (!res.ok) throw new Error(`${method} ${path} ${res.status}: ${JSON.stringify(data).slice(0, 300)}`)
    return data as T
  }
  const project = (family: string, start = 'neutra', extra: object = {}) => api<any>('POST', '/api/projects', { family, start, ...extra })
  /** Saves a change to the project as the designer would, whole. */
  const put = async (id: string, change: (p: any) => any) => {
    const now = await api('GET', `/api/projects/${id}`)
    return api('PUT', `/api/projects/${id}`, { project: change(structuredClone(now)), author: 'designer', message: 'Walk' })
  }
  const propose = (id: string, title: string, patch: object, rationale = 'Walk fixture') => api<any>('POST', `/api/projects/${id}/proposals`, { author: 'agent:walk', title, rationale, patch })
  const tool = (projectId: string, name: string, input: object, mode = 'propose') => api<any>('POST', `/api/tools/${name}`, { projectId, input, mode, author: 'agent:walk' })

  const hash = (at: Record<string, string>) => `#/${new URLSearchParams(at)}`
  const open = async (at: Record<string, string> = {}, { ready = '.shell', local = {} as Record<string, string>, timeout = 60_000 } = {}) => {
    await page.goto('about:blank')
    await page.send('Storage.clearDataForOrigin', { origin: lab.web, storageTypes: 'all' })
    if (Object.keys(local).length) {
      // a bare file of the same origin, to write the storage before the dashboard reads it
      await page.goto(`${lab.web}/@vite/client`)
      await evaluate(`Object.entries(${q(local)}).forEach(([k, v]) => localStorage.setItem(k, v))`)
      await page.goto('about:blank')
    }
    await page.goto(`${lab.web}/${Object.keys(at).length ? hash(at) : ''}`)
    if (ready) await wait(ready, timeout)
    await settle(600)
  }
  const reload = async (ready = '.shell') => {
    await flush()
    await page.send('Page.reload')
    await Bun.sleep(300)
    if (ready) await wait(ready, 60_000)
    await settle(600)
  }
  const resize = (width: number, height: number) => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0, mobile: false })

  const emit = async (type: string, data: object) => {
    await evaluate(`window.__streams.at(-1)?.dispatchEvent(new MessageEvent(${q(type)}, { data: ${q(JSON.stringify(data))} }))`)
    await settle(150)
  }
  /** Moves a slider and lets go of it. */
  const slide = async (sel: string, value: number | string, n = 0) => {
    await fill(sel, String(value), n)
    await evaluate(`(${all(sel)}.at(${n}) ?? window).dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))`)
    await settle(250)
  }
  /** From here on this browser cannot keep copies. */
  const breakDisk = () => evaluate(`(IDBObjectStore.prototype.put = () => { throw new Error('walk: no room') }, Storage.prototype.setItem = () => { throw new Error('walk: no room') }, 0)`)
  const saved = () => page.waitFor(`!document.querySelector('.statusbar button')`, { timeout: 20_000 })

  const walk = {
    emit, slide, breakDisk, saved, page, evaluate, settle, count, wait, gone, click, tryClick, hover, fill, options, press, snap, intercept, release, api, project, put, propose, tool, open, reload, resize, note, spot, mouse,
    get lab() { return lab },
    has: async (sel: string) => (await count(sel)) > 0,
    dbl: (sel: string, n = 0) => click(sel, n, { clicks: 2 }),
    say: (yes: boolean) => { answer = yes },
    /** A step that may fail without losing the rest of the state: what failed is kept and printed. */
    step: async (what: string, run: () => Promise<unknown>) => {
      try { await run() } catch (e) { failures.push(`${what}: ${e instanceof Error ? e.message.split('\n')[0] : e}`) }
    },
  }
  const begin = async (id: string, on: Lab) => {
    records = []; unnamed = []; failures = []; look = id; lab = on; answer = true
    await resize(1440, 900)
  }
  const end = async () => {
    await walk.step('last look', () => snap())
    await intercept()
    await page.goto('about:blank').catch(() => {})
    return { records, unnamed, failures }
  }
  return { walk, begin, end }
}
export type Walk = Awaited<ReturnType<typeof createWalker>>['walk']
/** `fresh`: in a lab of its own, because downloading a file of one release leaves the next one waiting (see the README). */
export type State = { id: string; description: string; lab: LabKind; fresh?: boolean; how: string; timeout?: number; run: (w: Walk) => Promise<void> }
