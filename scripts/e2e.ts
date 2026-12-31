/**
 * The dashboard as a person uses it, in a real browser over a throwaway lab: a typeface from the gallery, its knobs, saves that fail, two
 * typefaces with a piece each while the lab goes away, and a release that is stopped. What it checks is on the screen and in the saved files.
 *   bun run e2e [--headed] [--shots=dir]
 * No step has a time of its own, so a slow machine only takes longer. A step fails when the console says something wrong, or when what it
 * waits for is still missing and the page has nothing left to do (`PATIENCE`); E2E_LIMIT, in minutes, ends a run that hangs.
 * Leaves a picture and the console of the moment it failed in `out/e2e` (or `--shots`). E2E_API_PORT and E2E_WEB_PORT move its ports,
 * CHROME_PATH says which browser. It never touches `projects/`.
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { launchChrome } from './copy-audit/lib/cdp'
import { startLab } from './copy-audit/lib/lab'

const args = Bun.argv.slice(2), shots = args.find((a) => a.startsWith('--shots='))?.slice(8) ?? join(import.meta.dir, '../out/e2e')
const picture = join(shots, 'failed.png'), said = join(shots, 'console.txt')
for (const old of [picture, said]) rmSync(old, { force: true })
const q = JSON.stringify, MAC = process.platform === 'darwin', t0 = performance.now(), seconds = (since: number) => `${((performance.now() - since) / 1000).toFixed(1)} s`
const LIMIT = Number(process.env.E2E_LIMIT ?? 10) * 60_000
// the lab and the browser already end with this process, also on Ctrl+C: a terminal that closes is one more way
process.once('SIGHUP', () => process.exit(129))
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

/** The console must stay clean. A failure made on purpose allows its own lines, and only in its step. A slow machine is no failure. */
const SLOW = /slow response|status=timeout/
let read = 0, allowed: RegExp | undefined
const clean = () => {
  const all = page.consoleMessages(), lines = all.slice(read).filter((m) => /^(error|warning|exception|assert)$/.test(m.type) && !SLOW.test(m.text) && !allowed?.test(m.text))
  read = all.length
  if (lines.length) throw new Error(`the console says:\n${lines.map((m) => `      ${m.type}: ${m.text.slice(0, 300)}`).join('\n')}`)
  if (questions.length) throw new Error(`the browser asks: ${questions.join(' | ')}`)
}

/** Turns of 50 ms of the page itself with no request on its way and, for what the lab does by itself, with the lab not `busy`. Well over its longest wait, the 5 s before a save is tried again. */
const PATIENCE = 400
const until = async (done: () => unknown, missing: () => string | Promise<string>, busy: () => Promise<boolean> | boolean = () => false) => {
  for (let idle = 0; !(await done()); ) {
    clean()
    if (performance.now() - t0 > LIMIT) throw new Error(`${await missing()} (the ${LIMIT / 60_000} minutes of the whole run are up)`)
    if (idle > PATIENCE) throw new Error(await missing())
    const waiting = asked.size
    await page.evaluate('new Promise((r) => setTimeout(r, 50))').catch(() => Bun.sleep(50)) // a page on its way out takes its timers along
    if (!waiting && !asked.size && !(await busy())) idle++
  }
}
const holds = (expression: string) => () => page.evaluate<boolean>(`!!(${expression})`).catch(() => false)

// ---- what a person does and sees ----
const seen = (sel: string, text = '') => `[...document.querySelectorAll(${q(sel)})].find((e) => e.getClientRects().length && !e.disabled && e.textContent.includes(${q(text)}))`
const appears = (element: string, what: string) => until(holds(element), () => `never saw ${what}`)
const goes = (sel: string, what: string) => until(holds(`!document.querySelector(${q(sel)})`), () => `${what} never went away`)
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
const open = async () => {
  asked.clear()
  await page.send('Page.navigate', { url: 'about:blank' })
  await until(holds(`location.href === 'about:blank'`), () => 'the page never closed')
  asked.clear()
  await page.send('Page.navigate', { url: lab.web })
}
const text = (sel: string) => page.evaluate<string>(`document.querySelector(${q(sel)})?.textContent ?? ''`)
const mod = (key: string, shift = false) => page.press(key, { ...(MAC ? { meta: true } : { ctrl: true }), shift })
const status = (says: string) => appears(seen('.statusbar', says), `"${says}" in the status bar`)
const focused = (name: string) => until(holds(`document.activeElement?.textContent.includes(${q(name)})`), async () => `the keyboard is not on "${name}" but on "${await page.evaluate(`document.activeElement?.textContent.slice(0, 80)`)}"`)
const equal = (a: unknown, b: unknown, what: string) => { if (q(a) !== q(b)) throw new Error(`${what}: ${q(a)}, not ${q(b)}`) }

const knob = '#p-weight'
const shown = () => page.evaluate<number>(`Number(document.querySelector('${knob}')?.value)`)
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

const create = async (family: string) => {
  await mod('k')
  // for an instant it still holds what was typed in it before
  await appears(`document.activeElement?.matches('.palette input') && !document.activeElement.value && document.activeElement`, 'the command palette, empty')
  await page.type('Nueva tipografía')
  await page.press('Enter')
  await click(seen('dialog.starts button.start', 'Humanista'), 'the card "Humanista"')
  await click(seen('dialog.starts input[aria-label="Nombre de la familia"]'), 'the name field')
  await page.type(family)
  await click(seen('dialog.starts button.primary', `Crear «${family}»`), `the button "Crear «${family}»"`)
  await goes('dialog.starts', 'the gallery')
  await opened(family)
  return ((await (await fetch(`${lab.api}/api/projects`)).json()) as { id: string; family: string }[]).find((p) => p.family === family)?.id ?? ''
}
const opened = (family: string) => until(async () => (await text('.proj-btn')) === family, async () => `"${family}" is not the open typeface, but "${await text('.proj-btn')}"`)
const choose = async (family: string) => {
  await click(seen('.proj-btn'), 'the menu of typefaces')
  await click(seen('[role=menuitem]', family), `"${family}" in the menu`)
}

const field = seen('.subbar input[aria-label="Texto"]')
const piece = () => page.evaluate<string | null>(`${field}?.value ?? null`)
const reads = (word: string | null, when: string) => until(async () => (await piece()) === word, async () => `${when}: the piece on screen says ${q(await piece())}, not ${q(word)}`)
const write = async (into: string, word: string) => {
  await click(into, 'the text of the piece')
  await mod('a')
  await page.type(word)
}
const compose = async (word: string) => {
  await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
  await write(seen('.lt-empty input[aria-label="Texto"]'), word)
  await click(seen('.lt-empty button', 'Crear'), 'the button "Crear"')
  await reads(word, 'after creating it')
}
const rewrite = async (word: string) => {
  await write(field, word)
  await page.press('Enter')
  await leave()
  await reads(word, 'after typing')
}

// ---- what is on the disk ----
const file = (...path: string[]) => join(lab.projectsDir, ...path)
const json = (...path: string[]) => Bun.file(file(...path)).json().catch(() => null)
const weight = async (id: string) => (await json(id, 'project.json'))?.masters.find((m: { id: string }) => m.id === 'regular').params.weight as number
/** The document and its history, which must tell of the same save. */
const stored = async (id: string, v: number, when: string) => {
  await until(async () => (await weight(id)) === v, async () => `${when}: the file of "${id}" holds ${await weight(id)}, not ${v}`)
  const { rev } = await json(id, 'project.json')
  await until(async () => (await Bun.file(file(id, 'history/index.jsonl')).text()).trim().split('\n').some((l) => JSON.parse(l).rev === rev), () => `${when}: the history of "${id}" has no revision ${rev}`)
}
// both typefaces call their piece by the name the page proposes, so that one of them can take the place of the other
const word = async (id: string) => (await json(id, 'lettering/nasqa.json'))?.text as string | undefined
/** And the page knows: a lab that ends before it answers leaves a new piece twice. */
const settled = () => status('nasqa · rev')
const written = (id: string, says: string, when: string) => until(async () => (await word(id)) === says, async () => `${when}: the file of the piece of "${id}" says ${q(await word(id))}, not ${q(says)}`)

type Told = { running: unknown[]; last?: { how: string } }
const release = async (id: string) => ((await (await fetch(`${lab.api}/api/projects/${id}/work`)).json()) as { release: Told }).release

/** How it goes wrong: the lab's own words, a lab that breaks, or one that is back and that the page has not heard yet. */
let trouble: 'refuse' | 'break' | 'unheard' | null = null
await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] })
page.on('Fetch.requestPaused', ({ requestId, request }) => {
  const save = request.method === 'PUT' && /\/api\/projects\//.test(request.url)
  const answer = (responseCode: number, error: string) => ['Fetch.fulfillRequest', { responseCode, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(q({ error })).toString('base64') }] as const
  const [method, params] = trouble === 'unheard' && request.url.endsWith('/api/health') ? ['Fetch.failRequest', { errorReason: 'ConnectionRefused' }] as const
    : trouble === 'refuse' && save ? answer(400, 'invalid project: masters.1.params.weight')
    : trouble === 'break' && save ? answer(500, 'ENOSPC: no space left on device')
    : ['Fetch.continueRequest', {}] as const
  void page.send(method, { requestId, ...params }).catch(() => {})
})
/** Lines of a lab that is not there: the dashboard goes with it, or outlives it for a moment. */
const AWAY = /net::ERR_(CONNECTION|INCOMPLETE|EMPTY|SOCKET)|status of 50\d|status=(network|50\d)/

let one = '', two = '', first = 0, now = 0
const steps: [name: string, run: () => Promise<void>, allowed?: RegExp][] = [
  ['a new lab opens', async () => {
    await open()
    await appears(seen('.shell'), 'the dashboard')
    await status('En vivo')
  }],
  ['creates a typeface from the gallery, typing its name', async () => {
    one = await create('Paseo')
    await appears(seen(knob), 'the weight knob')
    first = await shown()
    equal(await weight(one), first, 'the file and the knob start apart')
  }],
  ['turns a knob with the keyboard, and it saves itself', async () => {
    for (let i = 0; i < 6; i++) now = await turn('ArrowRight')
    if (now <= first) throw new Error(`six arrows left the knob at ${now}`)
    await stored(one, now, 'after the knob')
  }],
  ['undoes and redoes from the keyboard, and the file follows', async () => {
    await leave()
    for (let i = 0; i < 12 && (await shown()) !== first; i++) await mod('z')
    await shows(first, 'after undoing')
    await stored(one, first, 'after undoing')
    for (let i = 0; i < 12 && (await shown()) !== now; i++) await mod('z', true)
    await shows(now, 'after redoing')
    await stored(one, now, 'after redoing')
  }],
  ['moves between screens with the number keys', async () => {
    const was = await page.evaluate<string>('location.hash')
    await page.press('2')
    await until(holds(`location.hash !== ${q(was)}`), () => 'the key 2 changed no screen')
    await page.press('1')
    await until(holds(`location.hash === ${q(was)}`), () => 'the key 1 did not come back')
  }],
  ['reloads, and finds the work as it was', async () => {
    await open()
    await opened('Paseo')
    await shows(now, 'after reloading')
  }],
  ['a save the lab refuses says so in Spanish, keeps the work and goes through on retry', async () => {
    trouble = 'refuse'
    const mine = await turn('ArrowLeft')
    await appears(seen('.banner.refused'), 'the notice that it is not saved')
    const says = await text('.banner.refused')
    if (!/No se guarda\..*Hay una copia en este navegador\./.test(says) || /invalid|params/.test(says)) throw new Error(`the notice says: ${says}`)
    equal([await shown(), await weight(one)], [mine, now], 'the work here and the file')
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
    equal(await weight(one), now, 'the file, while saves fail')
    trouble = null
    await leave()
    await mod('s')
    await stored(one, (now = mine), 'after saving by hand')
    await goes('.banner.refused', 'the notice that it is not saved')
  }, /status of 500|request failed: PUT \S+ status=500|save refused/],
  ['with the lab stopped the work goes on, and it is saved when the lab is back', async () => {
    await lab.pause()
    const mine = await turn('ArrowRight')
    await appears(seen('.banner.offline'), 'the notice that there is no lab')
    equal(await weight(one), now, 'the file, while the lab is away')
    await lab.resume()
    await goes('.banner.offline', 'the notice that there is no lab')
    await stored(one, (now = mine), 'after coming back')
    await status('En vivo')
  }, AWAY],
  ['a second typeface, and a piece in each', async () => {
    two = await create('Vuelta')
    await compose('vuelta')
    await written(two, 'vuelta', 'after creating it')
    await settled()
    await choose('Paseo')
    await opened('Paseo')
    await compose('paseo')
    await written(one, 'paseo', 'after creating it')
    await settled()
  }],
  ['a piece edited with the lab stopped is not left for another typeface, and is saved to its own', async () => {
    await lab.pause()
    await rewrite('paseo dos')
    await choose('Vuelta')
    await appears(seen('.toast', 'tiene cambios sin guardar: sigue abierta para no perderlos.'), 'the message that the piece stays open')
    equal([await text('.proj-btn'), await piece()], ['Paseo', 'paseo dos'], 'the typeface and the piece on screen')
    await lab.resume()
    await written(one, 'paseo dos', 'after coming back')
    equal(await word(two), 'vuelta', 'the piece of the other typeface')
    await settled()
    await status('En vivo')
  }, new RegExp(`${AWAY.source}|save (retry scheduled|gave up)`)],
  ['another typeface opened before the page hears that the lab is back, and back again: each edit goes to its own file', async () => {
    // only a typeface that cannot be saved tells the page that the lab is away
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await appears(seen(knob), 'the weight knob')
    await lab.pause()
    await turn('ArrowRight')
    await appears(seen('.banner.offline'), 'the notice that there is no lab')
    trouble = 'unheard'
    await lab.resume()
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    await reads('paseo dos', 'with no lab')
    await choose('Vuelta')
    await opened('Vuelta')
    await appears(seen('.toast', 'Está en sus instantáneas, en este navegador.'), 'where the knob that could not be saved is')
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
    equal(await word(two), 'vuelta', 'the piece of the other typeface')
    await status('En vivo')
    await choose('Vuelta')
    await opened('Vuelta')
    await reads('vuelta', 'in the other typeface, with the lab')
    await rewrite('vuelta dos')
    await written(two, 'vuelta dos', 'after typing')
    equal([await word(one), await weight(one)], ['paseo', now], 'the files of the first typeface')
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
    const before = existsSync(file(two, 'build/release.json'))
    await page.press('Enter')
    await until(() => says('Regenerar'), async () => `the release never ended well: ${await page.evaluate(card)}`, running)
    const { files } = await json(two, 'build/release.json') as { files: { name: string; bytes: number }[] }
    if (before || !files.length) throw new Error(before ? 'a stopped release left its files' : 'the release has no files')
    for (const f of files) equal([Bun.file(file(two, 'build', f.name)).size, await says(f.name)], [f.bytes, true], `${f.name}, on the disk and on the page`)
  }],
  ['a last reload finds the last work of both', async () => {
    await open()
    await opened('Vuelta')
    await click(seen('.topbar button', 'Composición'), 'the button "Composición"')
    await reads('vuelta dos', 'after the last reload')
    await choose('Paseo')
    await opened('Paseo')
    await reads('paseo', 'after the last reload')
    await click(seen('.topbar button', 'Tipografía'), 'the button "Tipografía"')
    await shows(now, 'after the last reload')
    await status('En vivo')
  }],
]

let failed = false
for (const [name, run, own] of steps) {
  const t = performance.now()
  allowed = own
  try {
    await run()
    clean()
    console.log(`  ok    ${name} (${seconds(t)})`)
  } catch (e) {
    failed = true
    console.error(`  FAIL  ${name} (${seconds(t)})\n    ${e instanceof Error ? e.message : e}`)
    mkdirSync(shots, { recursive: true })
    await page.screenshot(picture).catch(() => {})
    await Bun.write(said, page.consoleMessages().map((m) => `${m.type}: ${m.text}\n`).join(''))
    console.error(`    see ${shots}`)
    break
  }
}
await chrome.close()
await lab.stop()
console.log(`${failed ? 'FAILED' : 'OK'} in ${seconds(t0)}`)
process.exit(failed ? 1 : 0)
