import { listen, overheard } from './qa'
import type { State, Walk } from './driver'
import { FAILURE } from './fixtures'

const SAMPLES = ['demo', 'cubierta', 'espina', 'orbita-display', 'prisma-display', 'quebrada', 'sigilo-display']
export const MODES = { tester: '1', glyphs: '2', glyph: '3', rhythm: '4', variations: '5', release: '6', lettering: '7' }
export const menu = async (w: Walk) => { await w.click('.proj-btn'); await w.wait('.menu'); await w.settle(400) }
/** A row under the rules of the project menu, by its place: the pair first when there is one, the bin last when it holds something. */
export const menuRow = async (w: Walk, row: 'pair' | 'new' | 'delete' | 'bin') => {
  if (!(await w.has('.menu'))) await menu(w)
  const rows = '.menu > hr ~ button', n = await w.count(rows), bin = await w.has(`${rows} .muted`)
  await w.click(rows, row === 'pair' ? 0 : n - (row === 'bin' ? 1 : row === 'delete' ? 1 : 2) - (bin && row !== 'bin' ? 1 : 0))
}
export const fail = (status: number, error = FAILURE) => ({ status, body: { error } })

export const shell: State[] = [
  {
    id: 'boot-loading', lab: 'samples', description: 'First load while the API has not answered', how: 'hold every API request, open the dashboard',
    run: async (w) => { await w.intercept(() => 'hold'); await w.open({ p: 'demo' }, { ready: '.boot' }) },
  },
  {
    id: 'boot-loading-parts', lab: 'samples', description: 'The shell with the preview font, the proposals and Release still on their way', how: 'hold the preview and the proposals, open Release',
    run: async (w) => {
      await w.intercept(({ path }) => (/preview|proposals/.test(path) ? 'hold' : undefined))
      await w.open({ p: 'demo', m: 'release' }, { ready: '.boot, .shell' })
      await w.settle(1000)
    },
  },
  {
    id: 'boot-offline', lab: 'samples', description: 'No API from the start: local engine, menus, agents, Release and Composition without a server, then the server is back', how: 'refuse every API request, open the dashboard, wait 8 s; then let them through',
    run: async (w) => {
      await w.intercept(() => 'drop')
      await w.open({}, { ready: '.banner.offline', timeout: 40_000 })
      await w.snap('banner')
      await w.step('menu', async () => { await menu(w); await w.snap('menu'); await w.click('.proj-btn') })
      await w.step('agents', async () => { await w.press('j', { ctrl: true }); await w.wait('.mcp'); await w.snap('agents') })
      await w.step('palette agent', async () => { await w.press('k', { ctrl: true }); await w.fill('.palette input', 'walk goal'); await w.press('ArrowUp'); await w.click('.palette .item.agent') })
      for (const mode of ['release', 'lettering', 'tester'] as const) await w.step(mode, async () => { await w.page.press(MODES[mode]); await w.settle(900); await w.snap(mode) })
      await w.intercept()
      await w.page.waitFor(`!document.querySelector('.banner.offline')`, { timeout: 20_000 })
      await w.settle(800)
    },
  },
  {
    id: 'offline-mid-session', lab: 'samples', description: 'The API goes away with a change unsaved, and comes back', how: 'edit, refuse every API request, save; open another project; retry; let them through',
    run: async (w) => {
      const { id } = await w.project('Walk Offline')
      await w.open({ p: id })
      await w.intercept(() => 'drop')
      await w.slide('#p-contrast', 0.3)
      await w.press('s', { ctrl: true })
      await w.snap('saving')
      await w.wait('.banner.offline', 30_000)
      await w.snap('offline')
      await w.step('open another', async () => { await menu(w); await w.click('.menu-row button', 1); await w.settle(1500); await w.snap('open-another') })
      await w.step('retry', async () => { await w.click('.banner.offline .btn'); await w.settle(500) })
      await w.intercept()
      await w.page.waitFor(`!document.querySelector('.banner.offline')`, { timeout: 25_000 })
      await w.settle(1000)
    },
  },
  {
    id: 'offline-local-work', lab: 'samples', description: 'Work done on the placeholder with no server, then the server is back', how: 'refuse the API from the start, edit, let it through',
    run: async (w) => {
      await w.intercept(() => 'drop')
      await w.open({}, { ready: '.banner.offline', timeout: 40_000 })
      await w.slide('#p-contrast', 0.35)
      await w.settle(900)
      await w.intercept()
      await w.page.waitFor(`!document.querySelector('.banner.offline')`, { timeout: 25_000 })
      await w.settle(800)
    },
  },
  ...SAMPLES.map((id): State => ({
    id: `sample-${id}`, lab: 'samples', description: `Sample project «${id}» in every mode`, how: 'open it by its address, press 1 to 6', timeout: 300_000,
    run: async (w) => {
      await w.open({ p: id })
      for (const mode of Object.keys(MODES).filter((m) => m !== 'lettering') as (keyof typeof MODES)[])
        await w.step(mode, async () => { await w.page.press(MODES[mode]); await w.page.waitFor(`document.querySelector('main.canvas')?.getAttribute('aria-busy') !== 'true'`, { timeout: 60_000 }); await w.settle(1200); await w.snap(mode) })
    },
  })),
  {
    id: 'topbar', lab: 'samples', description: 'Axis animation, instances, themes, panels hidden, undo and redo, keyboard sheet', how: 'use each control of the top bar once and the shortcuts Ctrl+B, Ctrl+Z, Ctrl+Y, Ctrl+S and ?',
    run: async (w) => {
      const { id } = await w.project('Walk Topbar')
      await w.open({ p: id })
      await w.click('.axis .btn'); await w.settle(600); await w.click('.axis .btn')
      for (const key of ['Home', 'End', 'ArrowLeft']) { await w.evaluate(`document.querySelector('.axis-track').focus()`); await w.press(key) }
      for (const v of (await w.options('.axis select')).filter(Boolean)) await w.fill('.axis select', v)
      await w.fill('.axis input', '512')
      await w.slide('#p-contrast', 0.4)
      await w.snap('edited')
      await w.saved()
      await w.press('Escape'); await w.evaluate('document.activeElement?.blur()')
      await w.press('z', { ctrl: true }); await w.press('y', { ctrl: true }); await w.press('z', { ctrl: true })
      await w.snap('undone')
      await w.press('b', { ctrl: true }); await w.snap('no-rail'); await w.press('b', { ctrl: true })
      await w.click('.topbar > .btn.icon', 2); await w.snap('light'); await w.click('.topbar > .btn.icon', 2)
      await w.press('?'); await w.wait('.help'); await w.snap('keys'); await w.press('Escape')
      await w.press(']'); await w.press('['); await w.press('/'); await w.press('Escape')
    },
  },
  {
    id: 'saving', lab: 'samples', description: 'Save status while a save is on its way and when it lands', how: 'edit with the save held, then let it go',
    run: async (w) => {
      const { id } = await w.project('Walk Saving')
      await w.open({ p: id })
      await w.intercept(({ method }) => (method === 'PUT' ? 'hold' : undefined))
      await w.fill('#p-contrast', '0.3'); await w.snap('dragging')
      await w.slide('#p-contrast', 0.32); await w.snap('unsaved'); await w.settle(1200); await w.snap('saving')
      await w.release(); await w.settle(1000)
    },
  },
  ...([['500', 500], ['400', 400], ['403', 403], ['404', 404]] as const).map(([name, status]): State => ({
    id: `save-refused-${name}`, lab: 'samples', description: `A save the server answers with ${name}`, how: `edit; the PUT answers ${name}`,
    run: async (w) => {
      const { id } = await w.project(`Walk Refused ${name}`)
      await w.open({ p: id })
      await w.intercept(({ method }) => (method === 'PUT' ? fail(status) : undefined))
      await w.slide('#p-contrast', 0.3)
      await w.settle(status === 500 ? 11_000 : 1800)
      if (status === 500 || status === 400) {
        await w.wait('.banner.refused'); await w.snap('banner')
        await w.step('retry', () => w.click('.banner.refused .btn', 0))
        await w.settle(status === 500 ? 10_000 : 800)
        await w.step('back to saved', () => w.click('.banner.refused .btn', 1))
        await w.settle(600)
      }
    },
  })),
  {
    id: 'save-refused-letter', lab: 'samples', description: 'A save refused after changing one letter, and after changing several', how: 'edit glyph n through its deltas; the PUT answers 400',
    run: async (w) => {
      const { id } = await w.project('Walk Refused Letter')
      await w.open({ p: id, m: 'glyph', g: 'n' })
      await w.intercept(({ method }) => (method === 'PUT' ? fail(400) : undefined))
      await w.slide('#g-lsb', 12); await w.wait('.banner.refused', 20_000); await w.settle(300); await w.snap('one')
      await w.step('undo the letter', () => w.click('.banner.refused .btn.primary')); await w.settle(600)
      await w.slide('#g-lsb', 14); await w.settle(1800)
      await w.page.press(']'); await w.slide('#g-lsb', 12); await w.settle(1800); await w.snap('several')
    },
  },
  {
    id: 'save-refused-no-copy', lab: 'samples', description: 'A refused save in a browser that cannot keep a copy, then leaving the project', how: 'break IndexedDB; the PUT answers 400; download the copy; open another project',
    run: async (w) => {
      const { id } = await w.project('Walk No Copy')
      await w.open({ p: id })
      await w.breakDisk()
      await w.intercept(({ method }) => (method === 'PUT' ? fail(400) : undefined))
      await w.slide('#p-contrast', 0.3); await w.settle(1800); await w.snap('banner')
      await w.step('download', () => w.click('.banner.refused .btn', 0))
      await w.step('leave', async () => { await menu(w); await w.click('.menu-row button', 0); await w.settle(1200); await w.snap('leave') })
      await w.step('snapshot', async () => { await w.click('.subbar .btn:has(svg)'); await w.settle(500) })
      await w.step('pin', async () => { await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.evaluate(`document.querySelectorAll('.palette .item')[11]?.click()`); await w.settle(500) })
    },
  },
  {
    id: 'leave-unsaved', lab: 'samples', description: 'Leaving a project whose last change was refused: it goes to a snapshot; a window closed with work unsaved offers it back', how: 'the PUT answers 400; open another project; edit again and reload',
    run: async (w) => {
      const { id } = await w.project('Walk Leave')
      await w.open({ p: id })
      await w.intercept(({ method }) => (method === 'PUT' ? fail(400) : undefined))
      await w.slide('#p-contrast', 0.3); await w.settle(1500)
      await menu(w); await w.click('.menu-row button', 0); await w.settle(1500); await w.snap('left')
      await w.evaluate(`location.hash = ${JSON.stringify(`#/p=${id}`)}`); await w.reload()
      await w.slide('#p-contrast', 0.45); await w.settle(1500)
      await w.reload(); await w.settle(1500); await w.snap('offered')
      await w.step('recover', () => w.click('.toast .btn', 0)); await w.settle(400)
    },
  },
  {
    id: 'conflict', lab: 'samples', description: 'Someone else saved while editing, and a save the server answers with a newer revision', how: 'hold the save and change the project through the API; then answer 409 with a newer project',
    run: async (w) => {
      const { id } = await w.project('Walk Conflict')
      await w.open({ p: id })
      await w.intercept(({ method }) => (method === 'PUT' ? fail(500) : undefined))
      await w.slide('#p-contrast', 0.3)
      await w.tool(id, 'propose_params', { master: 'regular', params: { width: 1.1 }, rationale: 'Walk rationale' }, 'auto')
      await w.step('remote', async () => { await w.wait('.banner.conflict', 15_000); await w.snap('remote'); await w.click('.banner.conflict .btn', 0) })
      await w.settle(500)
      const newer = { ...(await w.api('GET', `/api/projects/${id}`)), rev: 90 }
      await w.intercept(({ method }) => (method === 'PUT' ? { status: 409, body: { error: FAILURE, project: newer } } : undefined))
      await w.slide('#p-contrast', 0.5); await w.wait('.banner.conflict', 15_000); await w.snap('409')
      await w.intercept()
      await w.click('.banner.conflict .btn', 1); await w.settle(1000)
    },
  },
  {
    id: 'remote-changes', lab: 'samples', description: 'An agent changes the open project, and another window deletes it', how: 'auto-mode tool call through the API, then delete through the API',
    run: async (w) => {
      const { id } = await w.project('Walk Remote')
      await w.open({ p: id })
      await w.settle(1000)
      await w.tool(id, 'propose_params', { master: 'regular', params: { width: 1.1 }, rationale: 'Walk rationale' }, 'auto')
      await w.settle(1200); await w.snap('updated')
      await w.step('undo', () => w.click('.toast .btn', 0))
      await w.settle(1500)
      await w.api('DELETE', `/api/projects/${id}`)
      await w.settle(1800); await w.snap('deleted')
    },
  },
  {
    id: 'remote-delete-no-copy', lab: 'samples', description: 'The project is deleted elsewhere with work that is only in this window', how: 'break IndexedDB, hold the save, delete through the API',
    run: async (w) => {
      const { id } = await w.project('Walk Gone')
      await w.open({ p: id }); await w.settle(800)
      await w.breakDisk()
      await w.intercept(({ method }) => (method === 'PUT' ? 'hold' : undefined))
      await w.slide('#p-contrast', 0.3)
      await w.api('DELETE', `/api/projects/${id}`)
      await w.settle(2500)
    },
  },
  {
    id: 'palette', lab: 'samples', description: 'Command palette: empty query, one query per group, a request for an agent, no results', how: 'Ctrl+K, type',
    run: async (w) => {
      await w.open({ p: 'demo' })
      await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.snap('all')
      for (const [i, query] of ['a', 'v', 'e', 'skin', 'walk goal', '¬¬'].entries()) { await w.fill('.palette input', query); await w.snap(`q${i}`) }
    },
  },
  {
    id: 'palette-context', lab: 'samples', description: 'Palette with a skin on, both panels open and an italic pair, and in Composition', how: 'project with skin and italic; Ctrl+K in Tester and in Composition',
    run: async (w) => {
      const { id } = await w.project('Walk Palette')
      const { id: other } = await w.api('POST', `/api/projects/${id}/italic`)
      await w.tool(id, 'set_skin', { id: 'eco', rationale: 'Walk rationale' }, 'auto')
      for (const p of [id, other]) {
        await w.open({ p }, { local: { 'fontlab:theme': '"light"', 'fontlab:agentOpen': 'true' } })
        await w.press('b', { ctrl: true }); await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.snap(p === id ? 'skin' : 'italic'); await w.press('Escape')
      }
      await w.page.press('7'); await w.settle(1200); await w.press('k', { ctrl: true })
    },
  },
  {
    id: 'palette-commands', lab: 'samples', description: 'What the palette commands do, one by one', how: 'run each command that is not a mode, a glyph or a project',
    run: async (w) => {
      const { id } = await w.project('Walk Commands')
      await w.open({ p: id })
      await listen(w)
      const ids = await (async () => { await w.press('k', { ctrl: true }); await w.wait('.palette'); const n = await w.count('.palette .item'); await w.press('Escape'); return n })()
      for (let i = 7; i < ids - 12; i++)
        await w.step(`command ${i}`, async () => {
          if (!(await w.has('.shell'))) await w.open({ p: id })
          await w.press('k', { ctrl: true }); await w.wait('.palette')
          // opening another project ends the list
          const stop = await w.evaluate<boolean>(`(() => { const e = document.querySelectorAll('.palette .item')[${i}]; if (!e || e.querySelector('.glyph-prev')) return true; e.click(); return false })()`)
          await w.settle(700)
          if (stop) return w.press('Escape')
          for (const sel of ['dialog[open] .btn.ghost', '.help']) if (await w.has(sel)) await w.snap(`c${i}`)
          await w.evaluate(`document.querySelectorAll('dialog[open]').forEach((d) => d.close())`); await w.press('Escape')
        })
      await w.page.waitFor('window.__qa', { timeout: 60_000 }).catch(() => {}); await w.settle(500); await overheard(w)
    },
  },
  {
    id: 'read-only', lab: 'readonly', description: 'Read-only server: each mode, every disabled control, the refusals', how: 'open the read-only lab, press 1 to 7, edit, open menu, agents, palette', timeout: 300_000,
    run: async (w) => {
      await w.open({ p: 'demo' }, { local: { 'fontlab:agentOpen': 'true' } })
      await w.snap('agents')
      await w.step('menu', async () => { await menu(w); await w.snap('menu'); await w.click('.proj-btn') })
      await w.step('edit', async () => { await w.slide('#p-contrast', 0.3); await w.settle(1200); await w.snap('edited') })
      await w.step('palette', async () => { await w.press('k', { ctrl: true }); await w.snap('palette'); await w.fill('.palette input', 'zzzz'); await w.snap('palette-none'); await w.press('Escape') })
      for (const [mode, key] of Object.entries(MODES)) await w.step(mode, async () => { await w.evaluate('document.activeElement?.blur()'); await w.page.press(key); await w.settle(1800); await w.snap(mode); if (mode === 'release') for (const n of [0, 1]) await w.tryClick('.card .btn.primary', n) })
    },
  },
  {
    id: 'narrow', lab: 'samples', description: 'Window 900 px wide, in every mode', how: 'resize, press 1 to 7',
    run: async (w) => {
      await w.resize(900, 800); await w.open({ p: 'demo' })
      for (const [mode, key] of Object.entries(MODES)) { await w.page.press(key); await w.settle(1200); await w.snap(mode) }
    },
  },
]
