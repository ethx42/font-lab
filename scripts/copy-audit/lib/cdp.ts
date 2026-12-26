// The little of the Chrome DevTools Protocol the audit scripts need, over Bun's WebSocket.
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnTree } from './lab'

type Modifiers = { meta?: boolean; ctrl?: boolean; shift?: boolean; alt?: boolean }

export type Page = {
  send: <T = any>(method: string, params?: object) => Promise<T>
  on: (event: string, cb: (params: any) => void) => () => void
  goto: (url: string) => Promise<void>
  evaluate: <T = unknown>(expression: string) => Promise<T>
  waitFor: (expression: string, opts?: { timeout?: number; interval?: number }) => Promise<void>
  addInitScript: (source: string) => Promise<void>
  click: (x: number, y: number) => Promise<void>
  drag: (from: [number, number], to: [number, number], opts?: { steps?: number; stepDelayMs?: number }) => Promise<void>
  type: (text: string, opts?: { delayMs?: number }) => Promise<void>
  press: (key: string, modifiers?: Modifiers) => Promise<void>
  screenshot: (path: string) => Promise<void>
  consoleMessages: () => { type: string; text: string }[]
}

const KEY_CODES: Record<string, number> = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, ' ': 32, PageUp: 33, PageDown: 34, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46 }

const findChrome = (chromePath?: string) => {
  const explicit = chromePath ?? process.env.CHROME_PATH
  if (explicit) {
    if (existsSync(explicit)) return explicit
    throw new Error(`No browser at "${explicit}": fix CHROME_PATH (or chromePath)`)
  }
  const mac = ['Google Chrome', 'Chromium', 'Google Chrome Canary'].flatMap((name) =>
    ['/', process.env.HOME ?? '/'].map((base) => join(base, 'Applications', `${name}.app`, 'Contents/MacOS', name)),
  )
  const windows = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].flatMap((base) =>
    base ? ['Google/Chrome', 'Chromium'].map((name) => join(base, name, 'Application/chrome.exe')) : [],
  )
  const linux = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].flatMap((name) => Bun.which(name) ?? [])
  const found = (process.platform === 'darwin' ? mac : process.platform === 'win32' ? windows : linux).find((path) => existsSync(path))
  if (!found) throw new Error('Chrome or Chromium not found: set CHROME_PATH to its executable')
  return found
}

const connect = async (url: string) => {
  const socket = new WebSocket(url)
  const pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>()
  const listeners = new Map<string, Set<(params: any) => void>>()
  let lastId = 0
  socket.onmessage = ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(String(data))
    if (id === undefined) return listeners.get(method)?.forEach((cb) => cb(params))
    const call = pending.get(id)
    pending.delete(id)
    if (error) return call?.reject(new Error(error.message))
    call?.resolve(result)
  }
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(new Error('Could not connect to Chrome'))
  })
  socket.onclose = () => {
    pending.forEach((call) => call.reject(new Error('Chrome connection closed')))
    pending.clear()
  }
  let sessionId: string | undefined
  const send = <T = any>(method: string, params: object = {}) =>
    new Promise<T>((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) return reject(new Error('Chrome connection closed'))
      pending.set(++lastId, { resolve, reject })
      socket.send(JSON.stringify({ id: lastId, method, params, sessionId }))
    })
  const on = (event: string, cb: (params: any) => void) => {
    const set = listeners.get(event) ?? new Set()
    listeners.set(event, set.add(cb))
    return () => void set.delete(cb)
  }
  const attach = async () => {
    const { targetInfos } = await send('Target.getTargets')
    const targetId = targetInfos.find((target: any) => target.type === 'page')?.targetId ?? (await send('Target.createTarget', { url: 'about:blank' })).targetId
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId
  }
  return { send, on, attach, socket }
}

export const launchChrome = async (opts: { headless?: boolean; width?: number; height?: number; chromePath?: string; /** ms it has to start */ limit?: number } = {}) => {
  const { headless = true, width = 1440, height = 900, chromePath, limit = 30_000 } = opts
  const executable = findChrome(chromePath)
  const profile = mkdtempSync(join(tmpdir(), 'fontlab-chrome-'))
  const chrome = spawnTree(
    [
      executable,
      `--user-data-dir=${profile}`,
      '--remote-debugging-port=0',
      ...(headless ? ['--headless=new'] : []),
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { tempDirs: [profile] },
  )
  const discard = async () => {
    await chrome.kill()
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }

  try {
    const portFile = Bun.file(join(profile, 'DevToolsActivePort'))
    const deadline = Date.now() + limit
    let lines: string[] = []
    while (lines.length < 2) {
      if (chrome.proc.exitCode !== null || Date.now() > deadline) throw new Error(`Chrome did not start\n${chrome.output()}`)
      await Bun.sleep(50)
      lines = (await portFile.text().catch(() => '')).split('\n').filter(Boolean)
    }
    const { send, on, attach, socket } = await connect(`ws://127.0.0.1:${lines[0]}${lines[1]}`)
    await attach()

    const messages: { type: string; text: string }[] = []
    on('Runtime.consoleAPICalled', ({ type, args }) => messages.push({ type, text: args.map((arg: any) => String(arg.value ?? arg.description ?? arg.unserializableValue ?? arg.type)).join(' ') }))
    on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => messages.push({ type: 'exception', text: e.exception?.description ?? e.text }))
    on('Log.entryAdded', ({ entry }) => messages.push({ type: entry.level, text: entry.url ? `${entry.text} (${entry.url})` : entry.text }))
    await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable'].map((method) => send(method)))
    // the window size includes browser chrome: pin the viewport itself
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0, mobile: false })

    const goto: Page['goto'] = async (url) => {
      const loaded = Promise.withResolvers<void>()
      const off = on('Page.loadEventFired', () => loaded.resolve())
      const timer = setTimeout(() => loaded.reject(new Error(`Timed out loading ${url}`)), 60_000)
      try {
        const { errorText, loaderId } = await send('Page.navigate', { url })
        if (errorText) throw new Error(`${errorText} loading ${url}`)
        if (loaderId) await loaded.promise // no loader: same-document navigation
      } finally {
        clearTimeout(timer)
        off()
      }
    }

    const evaluate = async <T>(expression: string) => {
      const { result, exceptionDetails: e } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })
      if (e) throw new Error(e.exception?.description ?? String(e.exception?.value ?? e.text))
      return result.value as T
    }

    const waitFor: Page['waitFor'] = async (expression, { timeout = 30_000, interval = 100 } = {}) => {
      const until = Date.now() + timeout
      while (!(await evaluate<boolean>(`Promise.resolve(${expression}).then(Boolean)`))) {
        if (Date.now() > until) throw new Error(`Timed out after ${timeout} ms waiting for: ${expression}`)
        await Bun.sleep(interval)
      }
    }

    const mouse = (type: string, x: number, y: number, held = false) =>
      send('Input.dispatchMouseEvent', { type, x, y, button: held || type !== 'mouseMoved' ? 'left' : 'none', buttons: held ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1 })

    const click: Page['click'] = async (x, y) => {
      await mouse('mouseMoved', x, y)
      await mouse('mousePressed', x, y, true)
      await mouse('mouseReleased', x, y)
    }

    const drag: Page['drag'] = async ([x0, y0], [x1, y1], { steps = 10, stepDelayMs = 16 } = {}) => {
      await mouse('mouseMoved', x0, y0)
      await mouse('mousePressed', x0, y0, true)
      for (let i = 1; i <= steps; i++) {
        await Bun.sleep(stepDelayMs)
        await mouse('mouseMoved', x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, true)
      }
      await mouse('mouseReleased', x1, y1)
    }

    const press: Page['press'] = async (key, { meta, ctrl, shift, alt } = {}) => {
      const upper = key.toUpperCase()
      const letter = /^[A-Z]$/.test(upper)
      const digit = /^\d$/.test(key)
      const text = meta || ctrl ? undefined : key === 'Enter' ? '\r' : [...key].length === 1 ? (shift ? upper : key) : undefined
      const event = {
        key: shift && letter ? upper : key,
        code: letter ? `Key${upper}` : digit ? `Digit${key}` : key === ' ' ? 'Space' : key.length > 1 ? key : '',
        windowsVirtualKeyCode: KEY_CODES[key] ?? (letter || digit ? upper.charCodeAt(0) : 0),
        modifiers: (alt ? 1 : 0) | (ctrl ? 2 : 0) | (meta ? 4 : 0) | (shift ? 8 : 0),
      }
      // synthetic keys skip the OS menu, where macOS keeps "select all"
      const commands = (meta || ctrl) && upper === 'A' ? ['selectAll'] : undefined
      await send('Input.dispatchKeyEvent', { ...event, type: text ? 'keyDown' : 'rawKeyDown', text, commands })
      await send('Input.dispatchKeyEvent', { ...event, type: 'keyUp' })
    }

    const page: Page = {
      send,
      on,
      goto,
      evaluate,
      waitFor,
      click,
      drag,
      press,
      addInitScript: async (source) => void (await send('Page.addScriptToEvaluateOnNewDocument', { source })),
      type: async (text, { delayMs = 0 } = {}) => {
        for (const char of text) {
          await press(char === '\n' ? 'Enter' : char)
          if (delayMs) await Bun.sleep(delayMs)
        }
      },
      screenshot: async (path) => void (await Bun.write(path, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'))),
      consoleMessages: () => [...messages],
    }

    const close = async () => {
      await send('Browser.close').catch(() => {})
      await Promise.race([chrome.proc.exited, Bun.sleep(3000)])
      socket.close()
      await discard()
    }
    return { page, close }
  } catch (error) {
    await discard()
    throw error
  }
}
