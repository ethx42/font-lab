/**
 * The dashboard as a person uses it, in a real browser over a throwaway lab: a typeface from the gallery, its knobs, saves that fail, two
 * typefaces with a piece each while the lab goes away, and a release that is stopped. What it checks is what a person sees, not only what the page
 * says of it, and what is in the saved files and in this browser's copies.
 *   bun run e2e [--headed] [--shots=dir]
 * No step has a time of its own, so a slow machine only takes longer. A step fails when the console says something wrong, or when what it
 * waits for is still missing and the page has nothing left to do (`PATIENCE`); E2E_LIMIT, in minutes, ends a run that hangs.
 * Leaves a picture and the console of the moment it failed in a folder of its own under `out/e2e` (or `--shots`), where the last five stay.
 * E2E_API_PORT and E2E_WEB_PORT move its ports, CHROME_PATH says which browser. It never touches `projects/`.
 * A wait marked WAITS-FOR-MEND is there for a known fault of the product, and goes when that is mended.
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { STARTS } from '../packages/lettering/src/starts'
import { launchChrome } from './copy-audit/lib/cdp'
import { startLab } from './copy-audit/lib/lab'
import { clearLeftovers, keepRecord } from './copy-audit/lib/leftovers'

const args = Bun.argv.slice(2), shots = args.find((a) => a.startsWith('--shots='))?.slice(8) ?? join(import.meta.dir, '../out/e2e')
const q = JSON.stringify, MAC = process.platform === 'darwin', t0 = performance.now(), seconds = (since: number) => `${((performance.now() - since) / 1000).toFixed(1)} s`
const LIMIT = Number(process.env.E2E_LIMIT ?? 10) * 60_000
// the lab and the browser already end with this process, also on Ctrl+C: a terminal that closes is one more way
process.once('SIGHUP', () => process.exit(129))
// killed outright, nothing is cleaned: the next run does it
for (const line of clearLeftovers()) console.log(`  note  ${line}`)
keepRecord()
const lab = await startLab({ apiPort: Number(process.env.E2E_API_PORT ?? 4917), webPort: Number(process.env.E2E_WEB_PORT ?? 5917), seed: 'empty', web: 'preview' })
const chrome = await launchChrome({ headless: !args.includes('--headed') }).catch(async (e) => { await lab.stop(); throw e })
const { page } = chrome
console.log(`  the lab and the browser are up (${seconds(t0)})`)
// a page that hangs answers nothing: without its browser, what waits for it ends
setTimeout(() => void page.send('Browser.close').catch(() => {}), LIMIT + 5000)

// ---- waiting ----
/** What the page asked for and has not got. The stream of events never ends, and a worker's own script never tells the page that it did. */
const asked = new Set<string>(), over = ({ requestId }: { requestId: string }) => void asked.delete(requestId)
page.on('Network.requestWillBeSent', ({ requestId, request }) => void (/\/api\/events|\.worker[-.]/.test(request.url) || asked.add(requestId)))
page.on('Network.loadingFinished', over)
page.on('Network.loadingFailed', over)
await page.send('Network.enable')

/** No step expects a question of the browser, and one left open stops the page. */
const questions: string[] = []
page.on('Page.javascriptDialogOpening', ({ type, message }) => {
  questions.push(`${type}: ${message}`)
  void page.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
})

/** The console must stay clean. A failure made on purpose allows its own lines, and only in its step. A slow machine is no failure, but it is told. */
const SLOW = /slow response|status=timeout/
type Line = { type: string; text: string }
const about = (m: Line, own?: RegExp) => (!/^(error|warning|exception|assert)$/.test(m.type) ? 'info' : own?.test(m.text) ? 'expected' : SLOW.test(m.text) ? 'slow' : 'WRONG')
const begun: { name: string; own?: RegExp; from: number }[] = []
let read = 0, allowed: RegExp | undefined
const clean = () => {
  const all = page.consoleMessages(), fresh = all.slice(read), lines = fresh.filter((m) => about(m, allowed) === 'WRONG')
  read = all.length
  for (const m of fresh) if (about(m, allowed) === 'slow') console.log(`  slow  the page says: ${m.text.slice(0, 200)}`)
  if (lines.length) throw new Error(`the console says:\n${lines.map((m) => `      ${m.type}: ${m.text.slice(0, 300)}`).join('\n')}`)
  if (questions.length) throw new Error(`the browser asks: ${questions.join(' | ')}`)
}

/** Turns of 50 ms of the page itself with no request on its way and, for what the lab does by itself, with the lab not `busy`. Well over its longest wait, the 5 s before a save is tried again. */
const PATIENCE = 400
/** The longest wait of a machine at ease is under 10 s: the page itself waits 8 s for a lab that went away. */
const LONG = 15_000
const until = async (done: () => unknown, missing: () => string | Promise<string>, busy: () => Promise<boolean> | boolean = () => false) => {
  const from = performance.now()
  let last = ''
  for (let idle = 0; !(await done()); ) {
    clean()
    if (performance.now() - t0 > LIMIT) throw new Error(`${await missing()} (the ${LIMIT / 60_000} minutes of the whole run are up)`)
    if (idle > PATIENCE) throw new Error(await missing())
    if (performance.now() - from > LONG) last = await missing()
    const waiting = asked.size
    await page.evaluate('new Promise((r) => setTimeout(r, 50))').catch(() => Bun.sleep(50)) // a page on its way out takes its timers along
    if (!waiting && !asked.size && !(await busy())) idle++
  }
  if (last) console.log(`  slow  waited ${seconds(from)}, and until then: ${last.slice(0, 200)}`)
}
const holds = (expression: string) => () => page.evaluate<boolean>(`!!(${expression})`).catch(() => false)

// ---- what a person does and sees ----
const seen = (sel: string, text = '') => `[...document.querySelectorAll(${q(sel)})].find((e) => e.getClientRects().length && !e.disabled && e.textContent.includes(${q(text)}))`
const appears = (element: string, what: string) => until(holds(element), () => `never saw ${what}`)
const goes = (sel: string, what: string) => until(holds(`!document.querySelector(${q(sel)})`), () => `${what} never went away`)
const wide = (width: number) => page.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 0, mobile: false })
/** What is out of its bar or over its neighbour, and the panels that are out of the window or leave the canvas less than its tools need. What the axes scroll away is in its place. */
const SPILLS = `(() => {
  const box = (e) => e.getBoundingClientRect(), says = (e) => (e.ariaLabel || e.textContent || e.className).slice(0, 30), out = []
  for (const bar of document.querySelectorAll('.topbar, .modebar, .canvas > .subbar')) {
    const axes = bar.querySelector('.axes'), inside = (e, of) => box(e).left >= box(of).left - 0.5 && box(e).right <= box(of).right + 0.5
    const all = [...bar.querySelectorAll('button, select, input, .axis-track, .compile')].filter((e) => box(e).width && (!axes?.contains(e) || inside(e, axes)))
    for (const [i, a] of all.entries()) {
      if (!inside(a, bar) || box(a).bottom > box(bar).bottom) out.push(says(a) + ' is out of its bar')
      for (const b of all.slice(i + 1)) if (Math.min(box(a).right, box(b).right) - Math.max(box(a).left, box(b).left) > 1 && Math.min(box(a).bottom, box(b).bottom) - Math.max(box(a).top, box(b).top) > 1) out.push(says(a) + ' is over ' + says(b))
    }
  }
  if (box(document.querySelector('.agent-pane')).right > innerWidth + 0.5) out.push('the agents are out of the window')
  if (box(document.querySelector('.canvas')).width < 348) out.push('the canvas is ' + box(document.querySelector('.canvas')).width + ' px wide')
  return out
})()`
/** Where a click lands on it: once it stands still and nothing covers it. */
const spot = (element: string) => `(async () => {
  const e = ${element}, frame = () => new Promise((r) => requestAnimationFrame(r))
  if (!e) return null
  e.scrollIntoView({ block: 'nearest' })
  const was = e.getBoundingClientRect()
  await frame(); await frame()
  const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2
  return r.x === was.x && r.y === was.y && e.contains(document.elementFromPoint(x, y)) ? [x, y] : null
})()`
const click = async (element: string, what: string) => {
  let at: [number, number] | null = null
  await until(async () => (at = await page.evaluate<typeof at>(spot(element)).catch(() => null)), () => `never could click ${what}`)
  await page.click(...at!)
}
/** As a person does it: by way of an empty page, the window that was left counts as open for a while, and its work is not taken up. */
const reload = async () => {
  await page.evaluate('void (window.before = true)')
  asked.clear()
  await page.send('Page.reload')
  await until(holds('!window.before'), () => 'the page never reloaded')
}
const text = (sel: string) => page.evaluate<string>(`document.querySelector(${q(sel)})?.textContent ?? ''`)
const mod = (key: string, shift = false) => page.press(key, { ...(MAC ? { meta: true } : { ctrl: true }), shift })
const status = (says: string) => appears(seen('.statusbar', says), `"${says}" in the status bar`)
const focused = (name: string) => until(holds(`document.activeElement?.textContent.includes(${q(name)})`), async () => `the keyboard is not on "${name}" but on "${await page.evaluate(`document.activeElement?.textContent.slice(0, 80)`)}"`)
const equal = (a: unknown, b: unknown, what: string) => { if (q(a) !== q(b)) throw new Error(`${what}: ${q(a)}, not ${q(b)}`) }

const knob = '#p-weight'
const shown = () => page.evaluate<number>(`Number(document.querySelector('${knob}')?.value)`)
/** What the typeface draws for the letter n, in the list of letters. */
const drawing = () => page.evaluate<string>(`${seen('.gcell[title]', 'n')} && [...document.querySelectorAll('.gcell')].find((e) => e.textContent.trim() === 'n')?.querySelector('path')?.getAttribute('d') || ''`)
const draws = (d: string, when: string) => until(async () => (await drawing()) === d, () => `${when}: the letter n is not drawn as it was`)
const redraws = async (was: string, when: string) => (await until(async () => ![was, ''].includes(await drawing()), () => `${when}: the letter n is drawn as before`), drawing())
/** The share of an area that stands out strongly from its ground, as letters do and captions, lines and buttons do not; and the pixels, to compare. */
const look = async (area: string) => {
  const clip = await page.evaluate<object | null>(`(() => { const r = (${area})?.getBoundingClientRect(); return r && r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 } : null })()`)
  if (!clip) return { ink: 0, data: '' }
  const { data } = await page.send('Page.captureScreenshot', { clip })
  const ink = await page.evaluate<number>(`(async () => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(${q(data)}), (c) => c.charCodeAt(0))])), c = new OffscreenCanvas(image.width, image.height).getContext('2d')
    c.drawImage(image, 0, 0)
    const d = c.getImageData(0, 0, image.width, image.height).data, luma = (i) => 0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2], ground = luma(4 * (3 * image.width + 3))
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (Math.abs(luma(i) - ground) > 150) n++
    return (400 * n) / d.length
  })()`)
  return { ink, data: data as string }
}
const inked = async (area: string, what: string, least = 0.5) => {
  let ink = 0
  await until(async () => (ink = (await look(area)).ink) > least, () => `${what} is blank: ${ink.toFixed(2)} % of it stands out`)
  if (process.env.E2E_INK) console.log(`        ${what}: ${ink.toFixed(2)} %`)
}
const TEXT = `[...document.querySelectorAll('main.canvas > .scroll div')].find((e) => !e.children.length && e.textContent === 'Handgloves Hamburgefonstiv' && getComputedStyle(e).fontFamily.includes('LabPreview'))`
/** The Tester changes to the compiled font by itself, and the browser says that each letter is drawn with it. Gives back how heavy it is. */
const compiled = async (when: string) => {
  await until(holds(`${TEXT} && document.querySelector('.topbar .compile')?.textContent.startsWith('Fuente real')`), () => `${when}: the Tester never shows the compiled font`)
  await page.send('DOM.enable')
  await page.send('CSS.enable')
  await page.send('DOM.getDocument')
  const { nodeId } = await page.send('DOM.requestNode', { objectId: (await page.send('Runtime.evaluate', { expression: TEXT })).result.objectId })
  const { fonts } = await page.send('CSS.getPlatformFontsForNode', { nodeId }) as { fonts: { familyName: string; isCustomFont: boolean; glyphCount: number }[] }
  if (!fonts.length || fonts.some((f) => !f.isCustomFont)) throw new Error(`${when}: the Tester draws its text with ${q(fonts.map((f) => f.familyName))}, not with the compiled font`)
  return page.evaluate<number>(`(() => {
    const c = new OffscreenCanvas(400, 200).getContext('2d', { willReadFrequently: true })
    c.font = '150px ' + getComputedStyle(${TEXT}).fontFamily.split(',')[0]
    c.fillText('nHo', 5, 150)
    return c.getImageData(0, 0, 400, 200).data.reduce((n, v, j) => n + (j % 4 === 3 && v > 128 ? 1 : 0), 0)
  })()`)
}
const STAGE = `document.querySelector('main.canvas > .scroll, main.canvas > .masters-strip, main.canvas .rhythm')`, CANVAS = `document.querySelector('.lt-canvas')`
const shows = (v: number, when: string) => until(async () => (await shown()) === v, async () => `${when}: the knob shows ${await shown()}, not ${v}`)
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

const create = async (family: string, start = 'Humanista') => {
  await mod('k')
  // WAITS-FOR-MEND (palette): for an instant it still holds what was typed in it before
  await appears(`document.activeElement?.matches('.palette input') && !document.activeElement.value && document.activeElement`, 'the command palette, empty')
  await page.type('Nueva tipografía')
  await page.press('Enter')
  await click(seen('dialog.starts button.start', start), `the card "${start}"`)
  await click(seen('dialog.starts input[aria-label="Nombre de la familia"]'), 'the name field')
  await page.type(family)
  await click(seen('dialog.starts button.primary', `Crear «${family}»`), `the button "Crear «${family}»"`)
  await goes('dialog.starts', 'the gallery')
  await opened(family)
  const id = ((await (await fetch(`${lab.api}/api/projects`)).json()) as { id: string; family: string }[]).find((p) => p.family === family)?.id ?? ''
  // the one of the card that was chosen, as the gallery makes it
  const made = STARTS.find((x) => x.label === start)!.make(id, family), kept = await json(id, 'project.json')
  equal([kept?.meta.family, kept?.masters], [family, made.masters], `the file of "${id}"`)
  starts.set(id, kept)
  return id
}
const opened = (family: string) => until(async () => (await text('.proj-btn')) === family, async () => `"${family}" is not the open typeface, but "${await text('.proj-btn')}"`)
const choose = async (family: string) => {
  await click(seen('.proj-btn'), 'the menu of typefaces')
  await click(seen('[role=menuitem]', family), `"${family}" in the menu`)
}

const field = seen('.subbar input[aria-label="Texto"]')
const piece = () => page.evaluate<string | null>(`${field}?.value ?? null`)
const write = async (into: string, word: string) => {
  await click(into, 'the text of the piece')
  await mod('a')
  await page.type(word)
}
/** The drawing of the piece, and the letters it was made of. */
const image = () => page.evaluate<string>(`((e) => (e?.complete && e.naturalWidth ? e.src : ''))(document.querySelector('.lt-canvas > img'))`)
const letters = () => page.evaluate<string>(`[...document.querySelectorAll('.lt-hit polygon > title')].map((e) => e.textContent[0]).join('')`)
const composed = async (word: string, when: string) => {
  await until(async () => (await letters()) === word.replaceAll(' ', ''), async () => `${when}: the piece is drawn with "${await letters()}", not "${word}"`)
  await inked(CANVAS, `the piece "${word}"`)
}
const reads = async (word: string | null, when: string) => {
  await until(async () => (await piece()) === word, async () => `${when}: the piece on screen says ${q(await piece())}, not ${q(word)}`)
  if (word !== null) await composed(word, when)
}
const compose = async (word: string) => {
  await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
  await write(seen('.lt-empty input[aria-label="Texto"]'), word)
  await click(seen('.lt-empty button', 'Crear'), 'the button "Crear"')
  await reads(word, 'after creating it')
}
const rewrite = async (word: string) => {
  const was = await image()
  await write(field, word)
  await page.press('Enter')
  await leave()
  await reads(word, 'after typing')
  // and the drawing is another
  await until(async () => ![was, ''].includes(await image()), () => `the piece is drawn as before "${word}"`)
}

// ---- what is on the disk ----
const file = (...path: string[]) => join(lab.projectsDir, ...path)
const json = (...path: string[]) => Bun.file(file(...path)).json().catch(() => null)
type Doc = { rev: number; updatedAt?: string; masters: { id: string; params: { weight: number } }[] }
const at = (doc: Doc | null | undefined) => doc?.masters.find((m) => m.id === 'regular')?.params.weight
const weight = async (id: string) => at(await json(id, 'project.json'))
/** A document without what changes with each save. */
const work = <T extends object>(doc: T) => ({ ...doc, rev: 0, updatedAt: '' })
/** The document says what is on screen and nothing else changed, and so does the save of its history, whole: that is what coming back to it gives. */
const stored = async (id: string, v: number, when: string) => {
  await until(async () => (await weight(id)) === v, async () => `${when}: the file of "${id}" holds ${await weight(id)}, not ${v}`)
  const doc = (await json(id, 'project.json')) as Doc, { rev } = doc
  const expected = work({ ...starts.get(id)!, masters: starts.get(id)!.masters.map((m) => (m.id === 'regular' ? { ...m, params: { ...m.params, weight: v } } : m)) })
  if (!Bun.deepEquals(work(doc), expected)) throw new Error(`${when}: more than the weight changed in the file of "${id}"`)
  await until(async () => (await Bun.file(file(id, 'history/index.jsonl')).text()).trim().split('\n').some((l) => JSON.parse(l).rev === rev), () => `${when}: the history of "${id}" has no revision ${rev}`)
  const save = (await json(id, `history/${rev}.json`))?.project as Doc | undefined
  if (!save || !Bun.deepEquals(work(save), work(doc))) throw new Error(`${when}: revision ${rev} of "${id}" is not what was saved: its weight is ${at(save)}, not ${v}`)
}
const starts = new Map<string, Doc>()
/** What this browser keeps by itself, under the start of its keys. */
const copies = <T>(from: string) => page.evaluate<T[]>(`new Promise((ok, no) => {
  const q = indexedDB.open('fontlab-copias')
  q.onerror = () => no(q.error)
  q.onsuccess = () => {
    const all = q.result.transaction('copias').objectStore('copias').getAll(IDBKeyRange.bound(${q(from)}, ${q(`${from}\uffff`)}))
    all.onsuccess = () => (q.result.close(), ok(all.result))
    all.onerror = () => no(all.error)
  }
})`)
const unsaved = async (id: string) => (await copies<{ project: Doc }>(`open/${id}/`)).map((c) => at(c.project))
const copied = (id: string, v: number | null, when: string) => until(async () => q(await unsaved(id)) === q(v === null ? [] : [v]), async () => `${when}: this browser's copy of "${id}" holds ${q(await unsaved(id))}, not ${q(v)}`)
const unsavedWord = async (id: string) => (await copies<{ comp: { text: string } }>(`pieza/${id}/nasqa/`)).map((c) => c.comp.text)
const copiedWord = (id: string, says: string | null, when: string) => until(async () => q(await unsavedWord(id)) === q(says === null ? [] : [says]), async () => `${when}: this browser's copy of the piece of "${id}" says ${q(await unsavedWord(id))}, not ${q(says)}`)
// both typefaces call their piece by the name the page proposes, so that one of them can take the place of the other
const word = async (id: string) => (await json(id, 'lettering/nasqa.json'))?.text as string | undefined
const settled = () => status('nasqa · rev')
/** The piece, the save of its history, and no other piece beside it. */
const written = async (id: string, says: string, when: string) => {
  await until(async () => (await word(id)) === says, async () => `${when}: the file of the piece of "${id}" says ${q(await word(id))}, not ${q(says)}`)
  const doc = await json(id, 'lettering/nasqa.json'), save = async () => { const { rev: _, author: __, message: ___, at: ____, ...held } = (await json(id, `lettering/history/nasqa/${doc.rev}.json`)) ?? {}; return Object.values(held)[0] as object | undefined }
  await until(save, () => `${when}: the history of the piece of "${id}" has no revision ${doc.rev}`)
  if (!Bun.deepEquals(work((await save())!), work(doc))) throw new Error(`${when}: revision ${doc.rev} of the piece of "${id}" is not what was saved`)
  equal(readdirSync(file(id, 'lettering')).filter((f) => f.endsWith('.json') && !/proposals|encargos/.test(f)), ['nasqa.json'], `${when}: the pieces of "${id}"`)
}

type Told = { running: unknown[]; last?: { how: string } }
const release = async (id: string) => ((await (await fetch(`${lab.api}/api/projects/${id}/work`)).json()) as { release: Told }).release

/** How it goes wrong: the lab's own words, a lab that breaks, or one that is back and that the page has not heard yet. */
/** The lab has an agent, as far as the page is told. */
let agent = false
let trouble: 'refuse' | 'break' | 'unheard' | null = null
await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] })
page.on('Fetch.requestPaused', ({ requestId, request }) => {
  const save = request.method === 'PUT' && /\/api\/projects\//.test(request.url)
  const gives = (responseCode: number, body: object) => ['Fetch.fulfillRequest', { responseCode, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(q(body)).toString('base64') }] as const, answer = (code: number, error: string) => gives(code, { error })
  const [method, params] = trouble === 'unheard' && request.url.endsWith('/api/health') ? ['Fetch.failRequest', { errorReason: 'ConnectionRefused' }] as const
    : trouble === 'refuse' && save ? answer(400, 'invalid project: masters.1.params.weight')
    : trouble === 'break' && save ? answer(500, 'ENOSPC: no space left on device')
    : agent && request.url.endsWith('/api/agent/status') ? gives(200, { available: true })
    : ['Fetch.continueRequest', {}] as const
  void page.send(method, { requestId, ...params }).catch(() => {})
})
/** Lines of a lab that is not there: the dashboard goes with it, or outlives it for a moment. */
const AWAY = /net::ERR_(CONNECTION|INCOMPLETE|EMPTY|SOCKET)|status of 50\d|status=(network|50\d)/

let one = '', two = '', first = 0, now = 0, lost = 0, light = 0, plain = '', bold = ''
const steps: [name: string, run: () => Promise<void>, allowed?: RegExp][] = [
  ['a new lab opens', async () => {
    await page.goto(lab.web)
    await appears(seen('.shell'), 'the dashboard')
    await status('En vivo')
    await inked(STAGE, 'the text to try the typeface')
  }],
  ['creates a typeface from the gallery, typing its name', async () => {
    one = await create('Paseo')
    await appears(seen(knob), 'the weight knob')
    first = await shown()
    equal(await weight(one), first, 'the file and the knob start apart')
    plain = await redraws('', 'after creating it')
    light = await compiled('after creating it')
    await inked(STAGE, 'the text to try the typeface')
  }],
  ['turns a knob with the keyboard, and it saves itself', async () => {
    for (let i = 0; i < 6; i++) now = await turn('ArrowRight')
    if (now <= first) throw new Error(`six arrows left the knob at ${now}`)
    await stored(one, now, 'after the knob')
    // read once it is saved: the letters of the steps on the way are drawn too
    bold = await redraws(plain, 'after the knob')
    const heavy = await compiled('after the knob')
    if (heavy <= light) throw new Error(`the compiled font did not follow the knob: ${heavy} pixels of ink, and ${light} before`)
    await copied(one, null, 'after saving')
  }],
  ['undoes and redoes from the keyboard, and the file follows', async () => {
    await leave()
    for (let i = 0; i < 12 && (await shown()) !== first; i++) await mod('z')
    await shows(first, 'after undoing')
    await draws(plain, 'after undoing')
    await stored(one, first, 'after undoing')
    for (let i = 0; i < 12 && (await shown()) !== now; i++) await mod('z', true)
    await shows(now, 'after redoing')
    await draws(bold, 'after redoing')
    await stored(one, now, 'after redoing')
  }],
  ['moves between screens with the number keys, and each shows its letters', async () => {
    for (const [key, name] of [['2', 'Glifos'], ['3', 'Glifo'], ['4', 'Ritmo'], ['5', 'Variaciones'], ['1', 'Tester']] as const) {
      await page.press(key)
      await until(holds(`document.querySelector('.topbar ~ * [aria-current=page], [aria-current=page]')?.textContent === ${q(name + key)}`), () => `the key ${key} did not open "${name}"`)
      await inked(STAGE, `the screen "${name}"`, key === '3' ? 0.2 : 0.5)
      // drawn as an outline, which stands out little: only its points and lines are looked at
      if (key === '3') await until(holds(`((r) => r?.width > 100 && r.height > 100)(document.querySelector('.ed path.outline')?.getBoundingClientRect())`), () => 'the letter to edit has no outline')
      if (key !== '2') continue
      const cells = await page.evaluate<number[]>(`[document.querySelectorAll('.ggrid > *').length, [...document.querySelectorAll('.ggrid button')].filter((e) => e.querySelector('path')?.getAttribute('d')).length]`)
      if (cells[0]! < 300 || cells[1]! < 30) throw new Error(`"Glifos" has ${cells[0]} letters, ${cells[1]} of them drawn`)
      equal(await page.evaluate(`[...document.querySelectorAll('.ggrid button')].find((e) => e.querySelector('.meta span')?.textContent === 'H')?.querySelector('path')?.getAttribute('d').length > 20`), true, 'the letter H, drawn in "Glifos"')
    }
  }],
  ['reloads, and finds the work as it was', async () => {
    await reload()
    await opened('Paseo')
    await shows(now, 'after reloading')
    await draws(bold, 'after reloading')
    await inked(STAGE, 'the text to try the typeface')
  }],
  ['a save the lab refuses says so in Spanish, keeps the work and goes through on retry', async () => {
    trouble = 'refuse'
    const mine = await turn('ArrowLeft')
    await appears(seen('.banner.refused'), 'the notice that it is not saved')
    const says = await text('.banner.refused')
    if (!/No se guarda\..*Hay una copia en este navegador\./.test(says) || /invalid|params/.test(says)) throw new Error(`the notice says: ${says}`)
    equal([await shown(), await weight(one)], [mine, now], 'the work here and the file')
    await copied(one, mine, 'while it is refused')
    trouble = null
    await click(seen('.banner.refused button', 'Reintentar'), 'the button "Reintentar"')
    await goes('.banner.refused', 'the notice that it is not saved')
    await stored(one, (now = mine), 'after retrying')
  }, /status of 400|request failed: PUT \S+ status=400|save refused/],
  ['a lab that breaks while saving is told in Spanish, and nothing is lost', async () => {
    trouble = 'break'
    const mine = await turn('ArrowLeft')
    // the dashboard waits a restart out before it says anything
    await appears(seen('.banner.refused'), 'the notice that it is not saved')
    const says = await text('.banner.refused')
    if (!says.includes('El laboratorio falló al guardar. Tus cambios siguen aquí.') || says.includes('ENOSPC')) throw new Error(`the notice says: ${says}`)
    equal([await shown(), await weight(one)], [mine, now], 'the work here and the file, while saves fail')
    await copied(one, mine, 'while saves fail')
    trouble = null
    await leave()
    await mod('s')
    await stored(one, (now = mine), 'after saving by hand')
    await goes('.banner.refused', 'the notice that it is not saved')
    await copied(one, null, 'after saving by hand')
  }, /status of 500|request failed: PUT \S+ status=500|save refused/],
  ['work done with the lab stopped comes back from this browser after a reload, and is saved when the lab is back', async () => {
    await lab.pause()
    const mine = await turn('ArrowRight')
    await copied(one, mine, 'with the lab stopped')
    await lab.resume('web')
    await reload()
    await appears(seen('.banner.offline'), 'the notice that there is no lab')
    await opened('Paseo')
    await shows(mine, 'after reloading with no lab')
    await inked(STAGE, 'the text to try the typeface, with no lab')
    equal(await weight(one), now, 'the file, while the lab is away')
    await lab.resume()
    await goes('.banner.offline', 'the notice that there is no lab')
    await stored(one, (now = mine), 'after coming back')
    await copied(one, null, 'after coming back')
    await status('En vivo')
  }, AWAY],
  ['a second typeface, and a piece in each', async () => {
    two = await create('Vuelta')
    await compose('vuelta')
    await written(two, 'vuelta', 'after creating it')
    // WAITS-FOR-MEND (first save): a lab that ends before it answers the first save of a piece leaves the piece twice
    await settled()
    await choose('Paseo')
    await opened('Paseo')
    await compose('paseo')
    await written(one, 'paseo', 'after creating it')
    // WAITS-FOR-MEND (first save)
    await settled()
  }],
  ['a piece edited with the lab stopped is not left for another typeface, and is saved to its own', async () => {
    await lab.pause()
    await rewrite('paseo dos')
    await choose('Vuelta')
    await appears(seen('.toast', 'tiene cambios sin guardar: sigue abierta para no perderlos.'), 'the message that the piece stays open')
    equal([await text('.proj-btn'), await piece()], ['Paseo', 'paseo dos'], 'the typeface and the piece on screen')
    await copiedWord(one, 'paseo dos', 'with the lab stopped')
    await lab.resume()
    await written(one, 'paseo dos', 'after coming back')
    await copiedWord(one, null, 'after coming back')
    await written(two, 'vuelta', 'in the other typeface')
    // the lab is stopped again next, and a save on its way would be another case
    await settled()
    await status('En vivo')
  }, new RegExp(`${AWAY.source}|save (retry scheduled|gave up)`)],
  ['another typeface opened before the page hears that the lab is back, and back again: each edit goes to its own file', async () => {
    // only a typeface that cannot be saved tells the page that the lab is away
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await appears(seen(knob), 'the weight knob')
    await lab.pause()
    lost = await turn('ArrowRight')
    await appears(seen('.banner.offline'), 'the notice that there is no lab')
    trouble = 'unheard'
    await lab.resume()
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    await reads('paseo dos', 'with no lab')
    await choose('Vuelta')
    await opened('Vuelta')
    await appears(seen('.toast', 'Está en sus instantáneas, en este navegador.'), 'where the knob that could not be saved is')
    equal((await copies<{ project: Doc }>(`snap/${one}/`)).map((c) => at(c.project)), [lost], 'the snapshots of "Paseo" in this browser')
    await reads(null, 'in the other typeface')
    await mod('z')
    await choose('Paseo')
    await opened('Paseo')
    await reads('paseo dos', 'back in its typeface')
    await leave()
    await mod('z')
    await reads('paseo', 'after undoing')
    equal([await word(one), await word(two)], ['paseo dos', 'vuelta'], 'the two files, before the page hears the lab')
    trouble = null
    await goes('.banner.offline', 'the notice that there is no lab')
    await written(one, 'paseo', 'after coming back')
    await written(two, 'vuelta', 'in the other typeface')
    await status('En vivo')
    await choose('Vuelta')
    await opened('Vuelta')
    await reads('vuelta', 'in the other typeface, with the lab')
    await rewrite('vuelta dos')
    await written(two, 'vuelta dos', 'after typing')
    await written(one, 'paseo', 'in the first typeface')
    await stored(one, now, 'in the first typeface')
  }, AWAY],
  ['a release is stopped with the keyboard, and the next one leaves its files', async () => {
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await leave()
    await page.press('6')
    const LATE = 'terminó antes de poder detenerlo', card = `${seen('section.card', 'Release web')}?.textContent`, says = (what: string) => page.evaluate<boolean>(`!!${card}?.includes(${q(what)})`)
    const running = async () => (await release(two)).running.length > 0
    await click(seen('section.card button', 'Generar release'), 'the button "Generar release"')
    // one that ends before the order arrives is no fault, and says so: it is asked for again
    for (let tries = 1; ; tries++) {
      await until(() => says('En marcha desde'), () => 'the page never said that the release is under way')
      await page.press('Tab')
      await focused('Detener el release')
      await page.press('Enter')
      await until(async () => (await says('Se detuvo el release')) || (await says(LATE)), () => 'the page never said that the release was stopped', running)
      if (!(await says(LATE)) || tries === 3) break
      await focused('Regenerar')
      await page.press('Enter')
    }
    if (await says(LATE)) throw new Error('three releases ended before they could be stopped')
    equal([(await release(two)).last?.how, await running()], ['stopped', false], 'how the lab says that it ended')
    await focused('Generar release')
    const before = existsSync(file(two, 'build')) ? readdirSync(file(two, 'build')) : []
    await page.press('Enter')
    await until(() => says('Regenerar'), async () => `the release never ended well: ${await page.evaluate(card)}`, running)
    const { files } = await json(two, 'build/release.json') as { files: { name: string; bytes: number }[] }
    if (before.length || !files.length) throw new Error(before.length ? `a stopped release left ${before.join(', ')}` : 'the release has no files')
    for (const f of files) equal([Bun.file(file(two, 'build', f.name)).size, await says(f.name)], [f.bytes, true], `${f.name}, on the disk and on the page`)
    // each as a person gets it from its link: a font that the browser takes, and that draws, heavier with the weight
    const inks = await page.evaluate<Record<string, number[] | string>>(`(async () => {
      const links = [...${seen('section.card', 'Release web')}.querySelectorAll('a[href]')].filter((a) => /\\.(ttf|woff2)$/.test(a.textContent.trim())), out = {}
      for (const [i, a] of links.entries()) {
        const name = a.textContent.trim()
        try {
          const face = await new FontFace('e2e' + i, await (await fetch(a.href)).arrayBuffer(), { weight: name.includes('[wght]') ? '300 800' : '400' }).load(), c = new OffscreenCanvas(400, 200).getContext('2d', { willReadFrequently: true })
          document.fonts.add(face)
          // a variable one at three weights
          out[name] = (name.includes('[wght]') ? [300, 400, 800] : [400]).map((w) => {
            c.clearRect(0, 0, 400, 200)
            c.font = w + ' 150px e2e' + i
            c.fillText('nHo', 5, 150)
            return c.getImageData(0, 0, 400, 200).data.reduce((n, v, j) => n + (j % 4 === 3 && v > 128 ? 1 : 0), 0)
          })
          document.fonts.delete(face)
        } catch (e) { out[name] = String(e) }
      }
      return out
    })()`)
    const fonts = files.filter((f) => /\.(ttf|woff2)$/.test(f.name)).map((f) => f.name), of = (weight: string) => Number(inks[`static/Vuelta-${weight}.ttf`]?.[0]), grows = ([a, b, c]: number[]) => a! < b! && b! < c!
    const bad = fonts.filter((name) => !(Number(inks[name]?.[0]) > 500))
    if (bad.length || !fonts.length) throw new Error(`fonts of the release that do not draw: ${bad.map((n) => `${n} (${inks[n]})`).join(', ')}`)
    if (!grows([of('Light'), of('Regular'), of('ExtraBold')])) throw new Error(`the weights of the release do not grow: ${q(inks)}`)
    const variable = fonts.filter((name) => name.includes('[wght]')), flat = variable.filter((name) => !grows(inks[name] as number[]))
    if (!variable.length || flat.length) throw new Error(`the variable font does not grow with its weight: ${flat.map((name) => `${name} ${q(inks[name])}`).join(', ') || 'there is none'}`)
  }],
  ['a last reload finds the last work of both, and the snapshot of the knob that could not be saved comes back', async () => {
    await reload()
    await opened('Vuelta')
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    await reads('vuelta dos', 'after the last reload')
    await choose('Paseo')
    await opened('Paseo')
    await reads('paseo', 'after the last reload')
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await shows(now, 'after the last reload')
    await leave()
    await page.press('1')
    const list = seen('select[aria-label="Comparar con instantánea"]')
    await until(holds(`${list}?.options.length === 2`), () => 'the snapshot is not in the list of the tester')
    // the list of a select belongs to the system, where no click arrives
    await page.evaluate(`(() => { const e = ${list}; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, e.options[1].value); e.dispatchEvent(new Event('change', { bubbles: true })) })()`)
    await click(seen('.subbar button', 'Recuperar'), 'the button "Recuperar"')
    await shows(lost, 'after recovering the snapshot')
    await stored(one, lost, 'after recovering the snapshot')
    await status('En vivo')
  }],
  ['the bars and the panels hold in every width, with the agents and without, with one axis, two, or a piece', async () => {
    const first = (sel: string) => `document.createTreeWalker(document.querySelector(${q(sel)}), NodeFilter.SHOW_TEXT).nextNode().data`, name = first('.proj-btn')
    const holdUp = async (what: string, compile: string, tabs: string[]) => {
      const says = (a: string, b: string) => page.evaluate(`void (${name} = ${q(a)}${compile && `, ${compile} = ${q(b)}`})`), was = [await page.evaluate<string>(name), compile && await page.evaluate<string>(compile)] as const
      for (const agents of ['closed', 'open']) {
        await until(holds(`!!document.querySelector('.agent-strip') === ${agents === 'closed'}`), () => `the agents are not ${agents}`)
        // 900 is the narrowest window the walk of the copy audit looks at; 1195 and 1196 are the two sides of where the agents take the place of the inspector
        for (const width of [900, 1024, 1195, 1196, 1200, 1440, 1920]) {
          await wide(width)
          for (const said of [was, ['Una tipografía con un nombre muy largo', 'Desactualizada · 11.5 MB · 12345 ms']] as const) {
            await says(said[0], said[1])
            const at = `${what} at ${width} px, agents ${agents}, "${said[0]}"`
            equal(await page.evaluate(SPILLS), [], at)
            for (const tab of tabs) await until(async () => !!(await page.evaluate(spot(seen('.modebar button', tab)))), () => `${at}: "${tab}" cannot be clicked`)
          }
          await says(was[0], was[1])
        }
        await mod('j')
      }
      await wide(1440)
    }
    const status = first('.topbar .compile'), tabs = ['Tester', 'Variaciones', 'Release', 'Componer']
    await holdUp('one axis', status, tabs)
    await create('Dos ejes', 'Prisma')
    await until(holds(`document.querySelectorAll('.axis').length === 2`), () => 'the second axis never came')
    await holdUp('two axes', status, tabs)
    await choose('Paseo')
    await opened('Paseo')
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    await appears(field, 'the piece')
    await holdUp('a piece', '', [])
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await appears(seen('.modebar button', 'Tester'), 'the tabs')
  }],
  ['what is typed in the inspector is never a shortcut of the lab when the agents take its place, and the keyboard comes back', async () => {
    const hidden = holds(`!document.querySelector('.inspector').getClientRects().length`), shownAgain = holds(`document.querySelector('.inspector').getClientRects().length`)
    const tab = () => page.evaluate<string>(`document.querySelector('.modes [aria-current]').textContent`), had = await shown(), was = await tab()
    const box = `document.querySelector('.inspector input[inputmode=decimal][aria-label="Peso (asta) valor"]')`
    const half = async () => { await click(box, 'the number of the knob'); await page.press('1') }
    await half()
    await click(`document.querySelector('.foot')`, 'the bar at the foot')
    await page.evaluate('document.activeElement.blur()')
    const left = await shown()
    const back = async () => { await leave(); await mod('z'); await shows(had, 'after undoing') }
    await back()
    const ways: [string, () => unknown, () => unknown, () => unknown][] = [
      ['the agents open', () => wide(1100), () => mod('j'), () => mod('j')],
      ['the window gets narrow', () => mod('j'), () => wide(1100), () => mod('j')],
      ['the left column opens', async () => { await wide(1100); await mod('b'); await mod('j') }, () => mod('b'), () => mod('j')],
    ]
    for (const [how, before, hide, show] of ways) {
      await before()
      await until(shownAgain, () => `${how}: there is no inspector to begin with`)
      await half()
      await hide()
      await until(hidden, () => `${how}: the inspector is still there`)
      // the lab answers that there is no agent, and their box closes: what is typed goes on being nobody's shortcut
      for (const key of ['2', '?', '6']) await page.press(key)
      await appears(seen('.agent-pane .mcp'), 'that there is no agent')
      await page.evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')
      for (const key of ['2', '?', '6']) await page.press(key)
      equal([await tab(), await page.evaluate(`!!document.querySelector('.help')`), await page.evaluate(`!!document.activeElement.closest('.agent-pane')`), await shown()], [was, false, true, left], `${how}, and the person goes on typing`)
      await show()
      await until(shownAgain, () => `${how}: the inspector never came back`)
      await until(holds(`document.activeElement === ${box}`), async () => `${how}: the keyboard did not come back to its number, but is on ${await page.evaluate(`document.activeElement.outerHTML.slice(0, 200)`)}`)
      await back()
      await wide(1440)
    }
    const on = (element: string, what: string) => until(holds(`document.activeElement === ${element}`), async () => `the keyboard is not on ${what}, but on ${await page.evaluate(`document.activeElement.outerHTML.slice(0, 120)`)}`)
    // who went on elsewhere keeps the keyboard there, whether with a press or with Escape and a shortcut
    await wide(1100)
    for (const [how, leaves] of [['a press', () => click(`document.querySelector('.foot')`, 'the bar at the foot')], ['Escape', () => page.press('Escape')]] as const) {
      await half()
      await mod('j')
      await until(hidden, () => 'the inspector is still there')
      // there is no agent: once the lab says so, its box closes and the panel itself has the keyboard
      await on(`document.querySelector('.agent-pane[data-typing]')`, 'the panel of the agents')
      await leaves()
      await page.press('4')
      await until(async () => (await tab()).startsWith('Ritmo'), () => `after ${how}, the shortcuts of the lab are not back`)
      await mod('j')
      await until(shownAgain, () => 'the inspector never came back')
      await page.press('2')
      await until(async () => (await tab()).startsWith('Glifos'), () => `after ${how} and the inspector back, a shortcut is typed in its field`)
      await page.press('1')
      await back()
    }
    // with an agent, what is typed is for it; and the keyboard comes back also when the panel does beside the agents
    agent = true
    const goal = `document.querySelector('.agent-pane textarea:enabled')`
    await mod('j')
    await appears(goal, 'the box of the agents')
    await wide(1440)
    await half()
    await wide(1100)
    await on(goal, 'the box of the agents')
    await wide(1440)
    await on(box, 'the number, beside the agents')
    await wide(1100)
    await on(goal, 'the box of the agents again')
    await page.type('2?6')
    equal([await tab(), await page.evaluate(`${goal}.value`)], [was, '2?6'], 'what is typed for the agents')
    await mod('j')
    await on(box, 'the number, once the agents close')
    await back()
    // pressed by the person, the box of the agents is where they write, and not a loan that the panel takes back
    await wide(1440)
    await mod('j')
    await half()
    await wide(1100)
    await on(goal, 'the box of the agents')
    await click(goal, 'the box of the agents')
    await wide(1440)
    await until(shownAgain, () => 'the inspector never came back')
    await page.type('9')
    equal(await page.evaluate(`${goal}.value.includes('9')`), true, 'what is written for the agents, once the inspector is back')
    await mod('j')
    await back()
    // nor when their box closes under what was typed in it: the lab finds out that there is no agent
    await wide(1440)
    await mod('j')
    await half()
    await wide(1100)
    await on(goal, 'the box of the agents')
    await page.type('hola')
    agent = false
    await page.press('Enter', { meta: true })
    await on(`document.querySelector('.agent-pane[data-typing]')`, 'the panel of the agents, without an agent')
    await wide(1440)
    await until(shownAgain, () => 'the inspector never came back')
    await page.type('12')
    equal([await tab(), await shown(), await page.evaluate(`document.activeElement.matches('.agent-pane')`)], [was, left, true], 'what is typed for an agent that is no longer there')
    await mod('j')
    await back()
    // their button to close, with the keyboard
    await wide(1100)
    await half()
    await mod('j')
    await on(`document.querySelector('.agent-pane[data-typing]')`, 'the panel of the agents')
    equal(await page.evaluate(`document.querySelector('.agent-pane textarea').value.includes('1')`), false, 'typed for the inspector, it is in the box of the agents')
    await page.press('Tab')
    await page.press('Enter')
    await on(box, 'the number, once the agents close with their button')
    await back()
    // the inspector of a piece does the same
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    const text = `document.querySelector('.inspector input.num:enabled')`
    await appears(text, 'a number of the piece')
    await click(text, 'a number of the piece')
    await mod('j')
    await until(hidden, () => 'the inspector of the piece is still there')
    await page.press('2')
    equal(await page.evaluate(`!!document.querySelector('.modes')`), false, 'typed in a piece, it opens the letters')
    await mod('j')
    await on(text, 'the number of the piece')
    await leave()
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await wide(1440)
  }, /503 \(Service Unavailable\) \(\S+\/api\/agent\/run\)|POST \/api\/agent\/run status=503/],
]

let failed = false
for (const [name, run, own] of steps) {
  const t = performance.now()
  allowed = own
  begun.push({ name, own, from: page.consoleMessages().length })
  try {
    await run()
    clean()
    console.log(`  ok    ${name} (${seconds(t)})`)
  } catch (e) {
    failed = true
    console.error(`  FAIL  ${name} (${seconds(t)})\n    ${e instanceof Error ? e.message : e}`)
    // a folder of its own: two runs may fail at once
    const mine = join(shots, `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`), all = page.consoleMessages()
    mkdirSync(mine, { recursive: true })
    await page.screenshot(join(mine, 'failed.png')).catch(() => {})
    await Bun.write(join(mine, 'console.txt'), begun.map((b, i) => [`== ${b.name}${b.name === name ? ' (FAILED)' : ''}`, ...all.slice(b.from, begun[i + 1]?.from).map((m) => `  ${about(m, b.own).padEnd(8)} ${m.type}: ${m.text}`), ''].join('\n')).join('\n'))
    const past = readdirSync(shots).filter((f) => /^\d{4}-\d\d-\d\dT[\d-]+Z-\d+$/.test(f)).sort()
    for (const f of past.slice(0, -5)) rmSync(join(shots, f), { recursive: true, force: true })
    console.error(`    see ${mine}`)
    break
  }
}
await chrome.close()
await lab.stop()
console.log(`${failed ? 'FAILED' : 'OK'} in ${seconds(t0)}`)
process.exit(failed ? 1 : 0)
