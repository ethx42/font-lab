import type { State, Walk } from './driver'
import { fail, menu, menuRow } from './shell'

const erased = ({ method, path }: { method: string; path: string }) => method === 'DELETE' && path.includes('/trash/')
const PRIMARY = '.starts-foot .btn.primary', DANGER = 'dialog.trash .btn.danger', CANCEL = 'dialog.trash .starts-foot .btn:not(.danger):not(.primary)'
/** Pieces of `host` set in the letters of `id`. */
export const usersOf = async (w: Walk, id: string, host: string, n: number) => {
  for (let i = 1; i <= n; i++) await w.tool(host, 'compose_lettering', { name: `walk-uses-${i}`, patch: { text: 'no', source: { kind: 'font', project: id } }, rationale: 'Walk rationale' }, 'auto')
}
const italicOf = (w: Walk, id: string) => w.api('POST', `/api/projects/${id}/italic`)
const remove = (w: Walk, id: string) => w.api('DELETE', `/api/projects/${id}`)
const drain = async (w: Walk) => { for (const e of await w.api<any[]>('GET', '/api/trash')) await w.api('DELETE', `/api/trash/${e.entry}`) }

export const projects: State[] = [
  {
    id: 'project-menu', lab: 'samples', description: 'Project menu with a family of two halves and something in the bin', how: 'create an upright with its italic, delete another, open the menu on each half',
    run: async (w) => {
      const { id } = await w.project('Walk Menu'), italic = await italicOf(w, id), gone = await w.project('Walk Binned')
      await remove(w, gone.id)
      for (const p of [id, italic.id]) { await w.open({ p }); await menu(w); await w.snap(p === id ? 'upright' : 'italic') }
      await menuRow(w, 'pair'); await w.settle(1200)
    },
  },
  {
    id: 'starts', lab: 'samples', description: 'Gallery of starting points: every card, a word of the designer, creation on its way, refused, a name the server does not take, created', how: 'project menu, new typeface; type; the POST is held, then refused, then let through',
    run: async (w) => {
      await w.open({ p: 'demo' })
      await menuRow(w, 'new'); await w.wait('dialog.starts'); await w.settle(3000); await w.snap('gallery')
      for (let i = 0; i < (await w.count('.start')); i++) await w.click('.start', i)
      await w.snap('last')
      await w.fill('.starts .panel-h input', 'Walk')
      await w.click('.start', 1)
      await w.fill('.starts-foot input', 'Walk Start'); await w.fill('.starts-foot input', 'walk goal', 1)
      await w.intercept(({ method }) => (method === 'POST' ? fail(500) : undefined))
      await w.click(PRIMARY); await w.settle(500); await w.snap('refused')
      await w.intercept(({ method }) => (method === 'POST' ? 'hold' : undefined))
      await w.click(PRIMARY); await w.snap('creating')
      await w.release(); await w.gone('dialog.starts'); await w.settle(1500); await w.snap('created')
      await menuRow(w, 'new'); await w.wait('dialog.starts')
      await w.fill('.starts-foot input', 'Walk/Start'); await w.click(PRIMARY); await w.settle(800)
    },
  },
  {
    id: 'starts-each', lab: 'samples', description: 'A typeface born from each starting point, in Tester (the empty canvas opens on its first letter)', how: 'gallery, pick the card, create', timeout: 400_000,
    run: async (w) => {
      await w.open({ p: 'demo' })
      await menuRow(w, 'new'); await w.wait('dialog.starts')
      const cards = await w.count('.start')
      await w.evaluate(`document.querySelector('dialog.starts').close()`)
      for (let i = 0; i < cards; i++)
        await w.step(`start ${i}`, async () => {
          await menuRow(w, 'new'); await w.wait('dialog.starts')
          await w.click('.start', i); await w.fill('.starts-foot input', `Walk Start ${i}`); await w.click(PRIMARY)
          await w.gone('dialog.starts', 40_000); await w.settle(2500); await w.snap(`s${i}`)
        })
    },
  },
  {
    id: 'rename', lab: 'samples', description: 'Family renamed, and a name it cannot take', how: 'inspector, family and metadata, type a name',
    run: async (w) => {
      const { id } = await w.project('Walk Rename')
      await w.open({ p: id })
      await expand(w)
      await w.fill('#meta-family', 'Walk Renamed', 0, true); await w.settle(1500)
      await w.fill('#meta-family', 'Walk/Renamed', 0, true); await w.settle(600)
    },
  },
  {
    id: 'italic-create', lab: 'samples', description: 'Creating an italic: what happens to the letters, busy, refused, created', how: 'project with drawn, retouched and kerned letters; project menu, pair row',
    run: async (w) => {
      const { id } = await w.project('Walk Italic')
      await w.project('Walk Slanted').then((p) => w.put(p.id, (x) => ({ ...x, masters: x.masters.map((m: any) => ({ ...m, params: { ...m.params, slant: 10 } })) })))
      await dressed(w, id)
      await w.tool(id, 'set_skin', { id: 'eco', rationale: 'Walk rationale' }, 'auto')
      await w.open({ p: id }); await menuRow(w, 'pair'); await w.wait('dialog.trash'); await w.settle(1500); await w.snap('ask')
      if (await w.has('dialog .join select')) { const [, first] = await w.options('dialog .join select'); await w.fill('dialog .join select', first) }
      await w.intercept(({ method }) => (method === 'POST' ? fail(500) : undefined)); await w.click(PRIMARY); await w.settle(500); await w.snap('refused')
      await w.intercept(({ method }) => (method === 'POST' ? 'hold' : undefined)); await w.click(PRIMARY); await w.snap('creating')
      await w.release(); await w.gone('dialog.trash', 30_000); await w.settle(1500)
    },
  },
  {
    id: 'italic-unsaved', lab: 'samples', description: 'Creating an italic with changes the server refused', how: 'the PUT answers 400; pair row, create',
    run: async (w) => {
      const { id } = await w.project('Walk Italic Unsaved')
      await w.open({ p: id })
      await w.intercept(({ method }) => (method === 'PUT' ? fail(400) : undefined))
      await w.slide('#p-contrast', 0.3); await w.settle(1500)
      await menuRow(w, 'pair'); await w.wait('dialog.trash'); await w.click(PRIMARY); await w.settle(1200)
    },
  },
  {
    id: 'italic-halves', lab: 'samples', description: 'One half in the bin, seen from the other; joining an italic to an upright', how: 'delete a half, open the pair row; bring it back; join a loose pair',
    run: async (w) => {
      const { id } = await w.project('Walk Halves'), italic = await italicOf(w, id)
      await remove(w, italic.id)
      await w.open({ p: id }); await menu(w); await w.settle(600); await menuRow(w, 'pair'); await w.wait('dialog.trash'); await w.settle(800); await w.snap('italic-binned')
      await w.click('dialog .uses .btn'); await w.gone('dialog.trash'); await w.settle(1000); await w.snap('back')
      await remove(w, id)
      await w.open({ p: italic.id }); await menu(w); await w.settle(600); await menuRow(w, 'pair'); await w.wait('dialog.trash'); await w.settle(800); await w.snap('upright-binned')
      await drain(w); await w.open({ p: italic.id }); await menuRow(w, 'pair'); await w.wait('dialog.trash'); await w.settle(500); await w.snap('join')
      const loose = await w.options('dialog .join select')
      if (loose[1]) { await w.fill('dialog .join select', loose[1]); await w.click('dialog .join .btn'); await w.settle(1500) }
    },
  },
  {
    id: 'italic-nobody', lab: 'empty', description: 'An italic with no upright to join', how: 'empty lab: create an upright and its italic, erase the upright',
    run: async (w) => {
      for (const p of await w.api<any[]>('GET', '/api/projects')) await remove(w, p.id)
      const { id } = await w.project('Walk Alone'), italic = await italicOf(w, id)
      await remove(w, id); await drain(w)
      await w.open({ p: italic.id }); await menuRow(w, 'pair'); await w.wait('dialog.trash')
    },
  },
  {
    id: 'delete-one', lab: 'samples', description: 'Deleting a typeface: alone, used by one piece, by seven; while it is checked, when that fails, when the server refuses; deleted, undone', how: 'project menu, delete; requests held or refused',
    run: async (w) => {
      const { id } = await w.project('Walk Delete'), host = await w.project('Walk Host')
      await w.open({ p: id })
      await menuRow(w, 'delete'); await w.settle(600); await w.snap('plain'); await w.click(CANCEL)
      await w.intercept(({ path }) => (path.endsWith('/uses') ? 'hold' : undefined)); await menuRow(w, 'delete'); await w.snap('checking'); await w.click(CANCEL)
      await w.intercept(({ path }) => (path.endsWith('/uses') ? fail(500) : undefined)); await menuRow(w, 'delete'); await w.settle(400); await w.snap('unknown'); await w.click(CANCEL)
      await w.intercept()
      await usersOf(w, id, host.id, 1); await menuRow(w, 'delete'); await w.settle(600); await w.snap('used-once'); await w.click(CANCEL)
      await usersOf(w, id, host.id, 7); await menuRow(w, 'delete'); await w.settle(600); await w.snap('used')
      await w.intercept(({ method }) => (method === 'DELETE' ? fail(500) : undefined)); await w.click(DANGER); await w.settle(600); await w.snap('refused')
      await w.intercept(({ method }) => (method === 'DELETE' ? fail(409) : undefined)); await w.click(DANGER); await w.settle(600); await w.snap('refused-409')
      await w.intercept(); await w.click(DANGER); await w.gone('dialog.trash'); await w.settle(1000); await w.snap('deleted')
      await w.step('undo', () => w.click('.toast .btn', 0)); await w.settle(1500)
    },
  },
  {
    id: 'delete-pair', lab: 'samples', description: 'Deleting a family of two halves: both, only the upright, only the italic', how: 'project menu, the bin on the family row, each option',
    run: async (w) => {
      const { id } = await w.project('Walk Pair'); await italicOf(w, id)
      await w.open({ p: id }); await menu(w)
      const row = await w.evaluate<number>(`[...document.querySelectorAll('.menu-row')].findIndex((r) => r.querySelector('[aria-current=true]'))`)
      await w.hover('.menu-row', row); await w.click('.menu-row .quiet', row); await w.settle(700); await w.snap('both')
      for (const n of [1, 2]) { await w.click('dialog.trash .seg button', n); await w.settle(600); await w.snap(n === 1 ? 'upright' : 'italic') }
      await w.click('dialog.trash .seg button', 0); await w.settle(500)
      await w.click(DANGER); await w.settle(2500)
    },
  },
  {
    id: 'bin', lab: 'samples', description: 'The bin: empty, with entries, restore (done, refused, already gone), erase one, empty it, refused', how: 'delete through the API, open the bin from the menu',
    run: async (w) => {
      await drain(w)
      await w.open({ p: 'demo' }); await w.press('k', { ctrl: true }); await w.wait('.palette')
      await w.evaluate(`[...document.querySelectorAll('.palette .item')].filter((e) => !e.querySelector('.glyph-prev') && e.querySelector('.sub')).length`)
      await w.press('Escape')
      const made = [] as string[]
      for (const n of [1, 2, 3, 4]) made.push((await w.project(`Walk Bin ${n}`)).id)
      await usersOf(w, made[0], made[3], 1)
      for (const id of made.slice(0, 3)) await remove(w, id)
      await menu(w); await menuRow(w, 'bin'); await w.wait('dialog.trash .trash-list'); await w.snap('entries')
      const restore = 'dialog.trash li .btn:not(.ghost)', erase = 'dialog.trash li .btn.ghost'
      await w.intercept(({ method }) => (method === 'POST' ? fail(500) : undefined)); await w.click(restore, 0); await w.settle(700)
      await w.intercept(({ method }) => (method === 'POST' ? fail(404) : undefined)); await w.click(restore, 0); await w.settle(700)
      await w.intercept(({ method }) => (method === 'POST' ? fail(409) : undefined)); await w.click(restore, 0); await w.settle(700); await w.snap('refused')
      await w.intercept(({ path }) => (path.endsWith('/uses') ? fail(500) : undefined)); await w.click(erase, 0); await w.settle(400); await w.snap('erase-unknown'); await w.click(CANCEL)
      await w.intercept()
      for (const n of [0, 1, 2]) { await w.click(erase, n); await w.settle(500); await w.snap(`erase-${n}`); await w.click(CANCEL) }
      await w.click(erase, 0); await w.settle(500)
      await w.intercept((r) => (erased(r) ? fail(500) : undefined)); await w.click(DANGER); await w.settle(500); await w.snap('erase-refused')
      await w.click(CANCEL); await w.intercept()
      await w.click('dialog.trash .starts-foot .btn'); await w.settle(600); await w.snap('empty-ask')
      await w.intercept((r) => (erased(r) ? 'hold' : undefined)); await w.click(DANGER); await w.press('Escape')
      await w.evaluate(`document.querySelector('dialog.trash')?.close()`)
      await w.intercept((r) => (erased(r) ? fail(500) : undefined)); await w.settle(300)
      await w.intercept(); await w.settle(500)
      const last = await w.project('Walk Bin 5'); await remove(w, last.id); await w.open({ p: 'demo' })
      await menuRow(w, 'bin'); await w.wait(restore); await w.click(restore, 0); await w.settle(1200); await w.snap('restored')
      if (await w.has('.toast .btn')) await w.step('open it', () => w.click('.toast .btn:not(.ghost)', 0))
    },
  },
  {
    id: 'empty-lab', lab: 'empty', description: 'No typeface left, something in the bin, nothing in it; the last one deleted from the dashboard', how: 'delete the only one, close the gallery, open the bin; erase the entry',
    run: async (w) => {
      for (const p of await w.api<any[]>('GET', '/api/projects')) await remove(w, p.id)
      const { id } = await w.project('Walk Only')
      await w.open({ p: id }); await menuRow(w, 'delete'); await w.settle(500); await w.snap('last'); await w.click(DANGER)
      await w.wait('.empty-lab'); await w.settle(800); await w.snap('gallery')
      await w.evaluate(`document.querySelector('dialog.starts')?.close()`); await w.settle(300); await w.snap('nothing')
      await w.click('.empty-lab .btn', 1); await w.wait('dialog.trash'); await w.settle(400); await w.snap('bin')
      for (;;) {
        if (!(await w.has('dialog.trash li .btn.ghost'))) break
        await w.click('dialog.trash li .btn.ghost', 0); await w.settle(400); await w.click(DANGER); await w.settle(700)
      }
      await w.snap('bin-empty')
      await w.evaluate(`document.querySelector('dialog.trash')?.close()`)
    },
  },
]

/** Every group of the inspector open. */
export const expand = async (w: Walk) => {
  for (let i = 0; i < 20 && (await w.has('.inspector .group-h[aria-expanded=false]')); i++) await w.click('.inspector .group-h[aria-expanded=false]', 0)
}
/** A project with one letter of each kind: drawn, retouched, with deltas, kerned by hand. */
export const dressed = async (w: Walk, id: string) => {
  const p = await w.api('GET', `/api/projects/${id}`), ids: string[] = p.masters.map((m: any) => m.id)
  await w.propose(id, 'Walk drawing', { glyphEdits: { h: { drawing: { kind: 'outline', masters: Object.fromEntries(ids.map((m, i) => [m, { d: `M80 0L${130 + 40 * i} 0L${130 + 40 * i} 700L80 700Z`, adv: 260 + 40 * i }])) } }, l: { drawing: { kind: 'strokes', strokes: [{ d: 'M0 0L0 700' }], ref: { xHeight: 520, capHeight: 710, ascender: 750, descender: -210, width: 1, weight: 88, slant: 0, spacing: 0 }, lsb: 70, rsb: 70 } }, e: { lsb: 6, note: 'walk note' }, a: { lsb: 4 } }, kerning: { manual: { 'a e': -12, 'T o': -40 } } })
    .then((pr) => w.api('POST', `/api/proposals/${pr.id}/accept`))
  for (const g of ['o', 'f', 'a'])
    await w.tool(id, 'set_glyph_edit', { glyph: g, edit: { retouch: { moves: [[0, 0, 6, 4]] } }, rationale: 'Walk rationale' }).then((r) => w.api('POST', `/api/proposals/${r.data?.proposalId ?? r.data?.id}/accept`))
}
