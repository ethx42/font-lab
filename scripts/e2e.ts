/**
 * The dashboard as a person uses it, in a real browser over a throwaway lab: create a typeface, turn a knob, undo, reload, and get
 * through a save that fails. No test library: the Chrome of the machine, driven by the same few lines as the copy audit.
 *   bun run e2e [--headed] [--shots=dir]
 * No step has a time of its own, so a slow machine only takes longer. A step fails when the console says something wrong, or when what it
 * waits for is still missing and the page has nothing left to do (`PATIENCE`); E2E_LIMIT, in minutes, ends a run that hangs.
 * Leaves a picture and the console of the moment it failed in `out/e2e` (or `--shots`). E2E_API_PORT and E2E_WEB_PORT move its ports,
 * CHROME_PATH says which browser. It never touches `projects/`.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome } from './copy-audit/lib/cdp'
import { startLab } from './copy-audit/lib/lab'

const args = Bun.argv.slice(2), shots = args.find((a) => a.startsWith('--shots='))?.slice(8) ?? join(import.meta.dir, '../out/e2e')
const q = JSON.stringify, MAC = process.platform === 'darwin', t0 = performance.now()
const LIMIT = Number(process.env.E2E_LIMIT ?? 12) * 60_000, left = () => Math.max(1, LIMIT - (performance.now() - t0))
const lab = await startLab({ apiPort: Number(process.env.E2E_API_PORT ?? 4917), webPort: Number(process.env.E2E_WEB_PORT ?? 5917), seed: 'empty', web: 'preview', limit: left() })
const chrome = await launchChrome({ headless: !args.includes('--headed'), limit: left() }).catch(async (e) => { await lab.stop(); throw e })
const { page } = chrome
// a page that hangs answers nothing: without its browser, what waits for it ends
setTimeout(() => void page.send('Browser.close').catch(() => {}), left() + 5000)

// ---- waiting ----
/** What the page asked for and has not got. The stream of events never ends, and a worker's own script never tells the page that it did. */
const asked = new Set<string>(), over = ({ requestId }: { requestId: string }) => void asked.delete(requestId)
page.on('Network.requestWillBeSent', ({ requestId, request }) => void (/\/api\/events|\.worker[-.]/.test(request.url) || asked.add(requestId)))
page.on('Network.loadingFinished', over)
page.on('Network.loadingFailed', over)
await page.send('Network.enable')

/** The console must stay clean. A failure made on purpose allows its own lines, and only in its step. A slow machine is no failure. */
const SLOW = /slow response|status=timeout/
let read = 0, allowed: RegExp | undefined
const clean = () => {
  const lines = page.consoleMessages().slice(read).filter((m) => /^(error|warning|exception|assert)$/.test(m.type) && !SLOW.test(m.text) && !allowed?.test(m.text))
  read = page.consoleMessages().length
  if (lines.length) throw new Error(`the console says:\n${lines.map((m) => `      ${m.type}: ${m.text.slice(0, 300)}`).join('\n')}`)
}

/** Turns of 50 ms of the page itself, with no request on its way: a busy page or a busy lab does not spend them. More than its longest wait, the retries of a save. */
const PATIENCE = 900
const until = async (done: () => Promise<unknown>, missing: () => string | Promise<string>) => {
  for (let idle = 0; !(await done()); ) {
    clean()
    if (performance.now() - t0 > LIMIT) throw new Error(`${await missing()} (the ${LIMIT / 60_000} minutes of the whole run are up)`)
    if (idle > PATIENCE) throw new Error(await missing())
    const waiting = asked.size
    await page.evaluate('new Promise((r) => setTimeout(r, 50))').catch(() => Bun.sleep(50)) // a page on its way out takes its timers along
    idle += waiting || asked.size ? 0 : 1
  }
}
const holds = (expression: string) => () => page.evaluate<boolean>(`!!(${expression})`).catch(() => false)

// ---- what a person does and sees ----
const seen = (sel: string) => `[...document.querySelectorAll(${q(sel)})].find((e) => e.getClientRects().length && !e.disabled)`
const named = (sel: string, text: string) => `[...document.querySelectorAll(${q(sel)})].find((e) => e.getClientRects().length && !e.disabled && e.textContent.includes(${q(text)}))`
const appears = (element: string, what: string) => until(holds(element), () => `never saw ${what}`)
const goes = (sel: string, what: string) => until(holds(`!document.querySelector(${q(sel)})`), () => `${what} never went away`)
const click = async (element: string, what: string) => {
  await appears(element, what)
  const [x, y] = await page.evaluate<[number, number]>(`(() => { const e = ${element}; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
  await page.click(x, y)
}
const open = async () => {
  asked.clear()
  await page.send('Page.navigate', { url: 'about:blank' })
  await until(holds(`location.href === 'about:blank'`), () => 'the page never closed')
  asked.clear()
  await page.send('Page.navigate', { url: lab.web })
}
const text = (sel: string) => page.evaluate<string>(`document.querySelector(${q(sel)})?.textContent ?? ''`)
const mod = (key: string, shift = false) => page.press(key, { ...(MAC ? { meta: true } : { ctrl: true }), shift })
const status = (says: string) => appears(named('.statusbar', says), `"${says}" in the status bar`)
const knob = '#p-weight'
const shown = () => page.evaluate<number>(`Number(document.querySelector('${knob}').value)`)
const shows = (v: number, when: string) => until(holds(`Number(document.querySelector('${knob}')?.value) === ${v}`), async () => `${when}: the knob shows ${await shown()}, not ${v}`)
/** Off the knob, where the shortcuts of the lab listen. */
const leave = () => page.evaluate(`document.activeElement?.blur()`)

/** One step of the knob from the keyboard; gives back what it shows. */
const turn = async (key: string) => {
  const was = await shown()
  await page.evaluate(`document.querySelector('${knob}').focus()`)
  await page.press(key)
  await until(async () => (await shown()) !== was, () => `${key} left the knob at ${was}`)
  return shown()
}

const api = async (path: string) => (await fetch(`${lab.api}${path}`)).json() as any
const regular = async (id: string) => (await api(`/api/projects/${id}`)).masters.find((m: any) => m.id === 'regular').params.weight as number
const stored = (id: string, v: number, when: string) => until(async () => (await regular(id)) === v, async () => `${when}: the lab holds ${await regular(id)}, not ${v}`)
const equal = (a: unknown, b: unknown, what: string) => { if (q(a) !== q(b)) throw new Error(`${what}: ${q(a)}, not ${q(b)}`) }

/** How a save goes wrong: the lab's own words, a lab that breaks, or no lab at all. */
let trouble: 'refuse' | 'break' | 'gone' | null = null
await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] })
page.on('Fetch.requestPaused', ({ requestId, request }) => {
  const save = request.method === 'PUT' && /\/api\/projects\//.test(request.url), json = [{ name: 'Content-Type', value: 'application/json' }], body = (x: object) => Buffer.from(q(x)).toString('base64')
  const [method, params] = trouble === 'gone' ? ['Fetch.failRequest', { errorReason: 'ConnectionRefused' }] as const
    : trouble === 'refuse' && save ? ['Fetch.fulfillRequest', { responseCode: 400, responseHeaders: json, body: body({ error: 'invalid project: masters.1.params.weight' }) }] as const
    : trouble === 'break' && save ? ['Fetch.fulfillRequest', { responseCode: 500, responseHeaders: json, body: body({ error: 'ENOSPC: no space left on device' }) }] as const
    : ['Fetch.continueRequest', {}] as const
  void page.send(method, { requestId, ...params }).catch(() => {})
})

let id = '', step = '', first = 0, now = 0
const steps: [name: string, run: () => Promise<void>, allowed?: RegExp][] = [
  ['a new lab opens', async () => {
    await open()
    await appears(seen('.shell'), 'the dashboard')
    await status('En vivo')
  }],
  ['creates a typeface from the gallery, typing its name', async () => {
    await mod('k')
    await appears(seen('[role=dialog] input, dialog input'), 'the command palette')
    await page.type('Nueva tipografía')
    await page.press('Enter')
    await click(named('dialog.starts button.start', 'Humanista'), 'the card "Humanista"')
    await click(seen('dialog.starts input[aria-label="Nombre de la familia"]'), 'the name field')
    await page.type('Paseo')
    await click(named('dialog.starts button.primary', 'Crear «Paseo»'), 'the button "Crear «Paseo»"')
    await goes('dialog.starts', 'the gallery')
    id = (await api('/api/projects')).find((p: any) => p.family === 'Paseo')?.id
    if (!id) throw new Error('the lab has no "Paseo"')
    await appears(seen(knob), 'the weight knob')
    first = await shown()
    equal(first, await regular(id), 'the knob and the lab start apart')
  }],
  ['turns a knob with the keyboard, and it saves itself', async () => {
    for (let i = 0; i < 6; i++) now = await turn('ArrowRight')
    if (now <= first) throw new Error(`six arrows left the knob at ${now}`)
    await stored(id, now, 'after the knob')
  }],
  ['undoes and redoes from the keyboard, and the lab follows', async () => {
    await leave()
    for (let i = 0; i < 12 && (await shown()) !== first; i++) await mod('z')
    await shows(first, 'after undoing')
    await stored(id, first, 'after undoing')
    for (let i = 0; i < 12 && (await shown()) !== now; i++) await mod('z', true)
    await shows(now, 'after redoing')
    await stored(id, now, 'after redoing')
  }],
  ['moves between screens with the number keys', async () => {
    const on = () => page.evaluate<string>(`location.hash`), was = await on()
    await page.press('2')
    await until(holds(`location.hash !== ${q(was)}`), () => 'the key 2 changed no screen')
    await page.press('1')
    await until(holds(`location.hash === ${q(was)}`), () => 'the key 1 did not come back')
  }],
  ['reloads, and finds the work as it was', async () => {
    await open()
    await appears(seen(knob), 'the weight knob')
    await shows(now, 'after reloading')
    equal((await text('.shell')).includes('Paseo'), true, 'the open typeface is "Paseo"')
  }],
  ['a save the lab refuses says so in Spanish, keeps the work and goes through on retry', async () => {
    trouble = 'refuse'
    const mine = await turn('ArrowLeft')
    await appears(seen('.banner.refused'), 'the notice that it is not saved')
    const says = await text('.banner.refused')
    if (!/No se guarda\..*Hay una copia en este navegador\./.test(says) || /invalid|params/.test(says)) throw new Error(`the notice says: ${says}`)
    equal([await shown(), await regular(id)], [mine, now], 'the work here and the lab')
    trouble = null
    await click(named('.banner.refused button', 'Reintentar'), 'the button "Reintentar"')
    await goes('.banner.refused', 'the notice that it is not saved')
    await stored(id, (now = mine), 'after retrying')
  }, /status of 400|request failed: PUT \S+ status=400|save refused/],
  ['a lab that breaks while saving is told in Spanish, and nothing is lost', async () => {
    trouble = 'break'
    const mine = await turn('ArrowLeft')
    // the dashboard waits a restart out before it says anything
    await appears(seen('.banner.refused'), 'the notice that it is not saved')
    const says = await text('.banner.refused')
    if (!says.includes('El laboratorio falló al guardar. Tus cambios siguen aquí.') || says.includes('ENOSPC')) throw new Error(`the notice says: ${says}`)
    trouble = null
    await leave()
    await mod('s')
    await stored(id, (now = mine), 'after saving by hand')
    await goes('.banner.refused', 'the notice that it is not saved')
  }, /status of 500|request failed: PUT \S+ status=500|save refused/],
  ['without a lab the work goes on, and it is saved when the lab is back', async () => {
    trouble = 'gone'
    const mine = await turn('ArrowRight')
    await appears(seen('.banner.offline'), 'the notice that there is no lab')
    equal(await regular(id), now, 'the lab, while it is away')
    trouble = null
    await goes('.banner.offline', 'the notice that there is no lab')
    await stored(id, (now = mine), 'after coming back')
  }, /ERR_CONNECTION_REFUSED|request failed: \S+ \S+ status=network/],
  ['a last reload finds the last work', async () => {
    await open()
    await appears(seen(knob), 'the weight knob')
    await shows(now, 'after the last reload')
    await status('En vivo')
  }],
]

let failed = ''
try {
  for (const [name, run, own] of steps) {
    const t = performance.now()
    step = name
    allowed = own
    await run()
    clean()
    console.log(`  ok    ${name} (${((performance.now() - t) / 1000).toFixed(1)} s)`)
  }
} catch (e) {
  failed = e instanceof Error ? e.message : String(e)
  console.error(`  FAIL  ${step}\n    ${failed}`)
  mkdirSync(shots, { recursive: true })
  await page.screenshot(join(shots, 'failed.png')).catch(() => {})
  await Bun.write(join(shots, 'console.txt'), page.consoleMessages().map((m) => `${m.type}: ${m.text}`).join('\n'))
  console.error(`    see ${shots}`)
} finally {
  await chrome.close()
  await lab.stop()
}
console.log(`${failed ? 'FAILED' : 'OK'} in ${((performance.now() - t0) / 1000).toFixed(1)} s`)
process.exit(failed ? 1 : 0)
