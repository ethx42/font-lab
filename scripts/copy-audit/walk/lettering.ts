/** Composition: pieces of every source and finish, their inspector, proposals, conflicts, the Criadero and the way to a typeface. */
import type { State, Walk } from './driver'
import { bred, brood } from './font'
import { fail } from './shell'
import { expand } from './projects'

const BAR = '.subbar', INSP = '.inspector'
export const piece = (w: Walk, p: string, name: string, patch: object, mode = 'auto') => w.tool(p, 'compose_lettering', { name, patch, rationale: 'Walk rationale' }, mode)
export const enter = async (w: Walk, p: string, name?: string) => {
  await w.open({ p, m: 'lettering' }); await w.settle(1200)
  const pick = `${BAR} select`
  if (name && (await w.has(pick))) { await w.fill(pick, name); await w.settle(1500) }
}
const drawn = (w: Walk) => w.page.waitFor(`document.querySelector('.lt-hit polygon')`, { timeout: 40_000 }).catch(() => {})
const blur = (w: Walk) => w.evaluate('document.activeElement?.blur()')
const letter = async (w: Walk, i: number) => { await w.evaluate(`document.querySelectorAll('.rail .gcell')[${i}]?.click()`); await w.settle(500) }

export const lettering: State[] = [
  {
    id: 'lettering-new', lab: 'samples', description: 'New piece: the form, names it does not take, created, a second one from the list, composed with the open typeface, cancelled; loading', how: 'Composition on a project without pieces',
    run: async (w) => {
      const { id } = await w.project('Walk Pieces')
      await w.intercept(({ path, method }) => (method === 'GET' && path.includes('/lettering') ? 'hold' : undefined)); await w.open({ p: id, m: 'lettering' }); await w.snap('loading'); await w.release()
      await w.settle(1000); await w.snap('form')
      const field = '.lt-empty input.field'
      for (const [i, n] of ['Walk Piece', '', 'proposals', 'walk'].entries()) { await w.fill(field, n); await w.settle(150); await w.snap(`name${i}`) }
      await w.fill(field, 'Walk', 1); await w.click('.lt-empty .btn.primary'); await drawn(w); await w.settle(2500); await w.snap('created')
      await w.fill(`${BAR} select`, '+'); await w.settle(500); await w.snap('another')
      await w.open({ p: id }); await w.click('.canvas > .modebar .btn, nav + div + .btn', -1); await w.settle(700); await w.snap('from-button')
      await w.open({ p: id }); await w.press('k', { ctrl: true }); await w.wait('.palette')
      await w.step('compose with', async () => {
        const n = await w.count('.palette .item')
        for (let i = 0; i < n; i++) { await w.evaluate(`document.querySelectorAll('.palette .item')[${i}]?.click()`); await w.settle(300); if (await w.has('.lt-empty')) break; if (!(await w.has('.palette'))) { await w.open({ p: id }); await w.press('k', { ctrl: true }); await w.wait('.palette') } if (i > 30) break }
        await w.snap('with-font'); await w.tryClick('.lt-empty .btn:not(.primary)')
      })
      await w.intercept(({ path, method }) => (method === 'GET' && path.includes('/lettering') ? fail(500) : undefined)); await w.reload(); await w.settle(1000); await w.evaluate(`location.hash.includes('lettering') || 0`); await blur(w); await w.page.press('7'); await w.settle(1200); await w.snap('not-loaded')
    },
  },
  {
    id: 'lettering-sources', lab: 'samples', description: 'A piece from every source: its inspector with every group open, starting points, both ends of each knob, a letter in hand with its forms, the caption', how: 'pieces composed through the API', timeout: 1_500_000,
    run: async (w) => {
      const { id } = await w.project('Walk Sources')
      await piece(w, id, 'walk-source', { text: 'walk' }); await enter(w, id, 'walk-source'); await drawn(w)
      const source = `${BAR} select`, kinds = (await w.options(source, 1)).filter((o) => o.startsWith(':'))
      for (const [n, kind] of [...kinds, 'demo', 'fractura', id].entries())
        await w.step(kind, async () => {
          const name = `walk-${n}`
          await piece(w, id, name, { text: 'Walk no', source: kind.startsWith(':') ? { kind: kind.slice(1) } : { kind: 'font', project: kind === 'fractura' ? 'quebrada' : kind } })
          await enter(w, id, name); await drawn(w); await expand(w); await w.settle(1500); await w.snap(name)
          for (const v of [1, 2, 0]) for (const g of ['.pgroup:first-of-type .seg']) await w.tryClick(`${INSP} ${g} button`, v)
          for (let i = 0; i < (await w.count(`${INSP} .lt-presets button`)); i++) { await w.click(`${INSP} .lt-presets button`, i); await w.settle(400) }
          for (let i = 0; i < (await w.count(`${INSP} .discrete .seg button`)); i++) { await w.tryClick(`${INSP} .discrete .seg button`, i); await w.settle(150) }
          await w.settle(600); await w.snap(`${name}-options`)
          const knobs = await w.evaluate<string[]>(`[...document.querySelectorAll('${INSP} input[type=range]:not(:disabled)')].map((e) => e.id).filter((k) => !/canvas/.test(k))`)
          for (const k of knobs) await w.step(k, async () => { await w.slide(`#${k}`, await w.evaluate(`(document.getElementById('${k}').value - -document.getElementById('${k}').max) / 2`)); await w.evaluate(`document.getElementById('${k}').closest('.prow').querySelector('.reset')?.click()`) })
          await letter(w, 0); await w.settle(2500); await w.snap(`${name}-letter`)
          await w.step('forms', async () => { for (let i = 0; i < (await w.count('section .lt-letters .gcell')); i++) { await w.tryClick('section .lt-letters .gcell', i); await w.settle(200) } })
          for (const k of await w.evaluate<string[]>(`[...document.querySelectorAll('${INSP} input[id^=lt-letter]')].map((e) => e.id)`)) await w.step(k, async () => { await w.slide(`#${k}`, await w.evaluate(`(document.getElementById('${k}').value - -document.getElementById('${k}').max) / 2`)); await w.evaluate(`document.getElementById('${k}').closest('.prow').querySelector('.reset')?.click()`) })
          await w.tryClick(`${INSP} .pgroup .btn.sm[title]`, 0); await w.tryClick(`${INSP} .pgroup .btn.sm.ghost`, 0)
          await w.fill('#lt-pie-lead', 'Walk').catch(() => {}); await w.fill('#lt-pie-1', 'Walk').catch(() => {}); await w.fill('#lt-pie-2', 'Walk').catch(() => {}); await w.settle(800)
        })
    },
  },
  {
    id: 'lettering-finishes', lab: 'samples', description: 'Every finish on a liquid and on a typeface: its knobs and choices, the full render, each export', how: 'finish buttons and the export buttons', timeout: 600_000,
    run: async (w) => {
      const { id } = await w.project('Walk Finishes')
      for (const source of [{ kind: 'liquid' }, { kind: 'font', project: id }] as const) {
        const name = `walk-${source.kind}`; await piece(w, id, name, { text: 'Walk', source }); await enter(w, id, name); await drawn(w)
        const kinds = `${BAR} .seg button`
        for (let i = 0; i < (await w.count(kinds)); i++) await w.step(`finish ${i}`, async () => {
          await w.click(kinds, i); await w.settle(3500); await w.snap(`${name}-${i}`)
          for (let j = 0; j < (await w.count(`${INSP} .discrete .seg button`)); j++) await w.tryClick(`${INSP} .discrete .seg button`, j)
          if (source.kind === 'liquid') for (const e of [-3, -2, -1]) { await w.click(`${BAR} .btn.sm`, e); await w.settle(300); if (e === -1) await w.snap(`${name}-${i}-exporting`); await w.page.waitFor(`![...document.querySelectorAll('${BAR} .btn.sm')].at(-1).disabled`, { timeout: 90_000 }).catch(() => {}) }
        })
      }
      await w.intercept(({ path }) => (path.endsWith('/render') ? fail(500) : undefined)); await w.click(`${BAR} .btn.sm`, -2); await w.settle(700); await w.snap('export-refused')
      await w.click(`${BAR} .seg button`, -1); await w.settle(2500); await w.snap('render-refused')
      await w.intercept(() => 'drop'); await w.settle(9000); for (const e of [-3, -2]) { await w.click(`${BAR} .btn.sm`, e); await w.settle(900) } await w.snap('offline')
      await w.step('offline, shaded', async () => { await w.click(`${BAR} .seg button`, 2); await w.settle(900); await w.click(`${BAR} .btn.sm`, -3); await w.settle(900) })
    },
  },
  {
    id: 'lettering-letters', lab: 'samples', description: 'A letter in hand by the keys: moved, reseeded, next, put back; the canvas options; undo and redo; nothing chosen, a new seed', how: 'rail, arrows, R, brackets, backspace, drag',
    run: async (w) => {
      const { id } = await w.project('Walk Keys'); await piece(w, id, 'walk-keys', { text: 'walk', source: { kind: 'organic' } })
      await enter(w, id, 'walk-keys'); await drawn(w); await letter(w, 1)
      for (const k of ['ArrowRight', 'ArrowUp', 'r', ']', '[', 'Backspace']) { await blur(w); await w.press(k); await w.settle(500) }
      const at = await w.spot('.lt-hit polygon', 0); await w.page.drag(at, [at[0] + 40, at[1] + 10]); await w.settle(700); await w.snap('moved')
      await w.hover('.lt-hit polygon', 1); for (let i = 0; i < 3; i++) await w.press('z', { ctrl: true }); await w.press('z', { ctrl: true, shift: true }); await w.press('Escape'); await blur(w); await w.press('R', { shift: true }); await w.settle(900)
      await expand(w); for (const k of ['ink', 'background']) await w.fill(`#lt-${k}`, '#223344', 0, true); await w.fill(`${BAR} input.field`, 'Walk no', 0, true); await w.settle(1500)
    },
  },
  {
    id: 'lettering-commissions', lab: 'samples', description: 'Characters nobody has drawn: said in the piece, marked on the canvas, commissioned, dropped, asked for again, refused', how: 'a liquid piece with signs outside the alphabet',
    run: async (w) => {
      const { id } = await w.project('Walk Commissions'); await piece(w, id, 'walk-owed', { text: 'Wa☂l漢', source: { kind: 'liquid' } })
      await enter(w, id, 'walk-owed'); await drawn(w); await w.settle(1500); await w.snap('owed')
      await w.step('one', async () => { await w.click('.encargos button', 0); await w.settle(500); await w.snap('dropped'); await w.click('.encargos button', 0); await w.settle(400) })
      await w.intercept(({ method, path }) => (method !== 'GET' && path.includes('/encargos') ? fail(500) : undefined)); await w.step('refused', () => w.click('.encargos button', 0)); await w.settle(400); await w.intercept()
      await w.fill(`${BAR} input.field`, 'Wa☂⚓'); await w.settle(250); await w.snap('unsaved'); await w.settle(2500); await w.snap('saved')
      await w.fill(`${BAR} input.field`, '☂⚓'); await w.settle(2500); await w.snap('none-drawn')
    },
  },
  {
    id: 'lettering-saves', lab: 'samples', description: 'A piece saving, not saved and tried again, left with changes, changed on the server meanwhile: mine or theirs; a piece that does not open', how: 'PUT held or refused; edits through the API', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Saves'); for (const n of ['walk-a', 'walk-b']) await piece(w, id, n, { text: 'walk', source: { kind: 'liquid' } })
      const put = (r: { method: string; path: string }) => r.method === 'PUT' && r.path.includes('/lettering')
      const change = async (v: number) => { await w.slide('#lt-layout-tracking', v).catch(() => w.slide(`${INSP} input[type=range]`, v)); await w.settle(300) }
      await enter(w, id, 'walk-a'); await drawn(w)
      await w.intercept((r) => (put(r) ? 'hold' : undefined)); await change(0.1); await w.settle(1500); await w.snap('saving'); await w.release(); await w.settle(1200)
      await w.intercept((r) => (put(r) ? fail(500) : undefined)); await change(0.2); await w.settle(3000); await w.snap('again'); await w.settle(16_000); await w.snap('given-up')
      await w.fill(`${BAR} select`, 'walk-b'); await w.settle(2500); await w.snap('kept-open')
      await w.press('s', { ctrl: true }); await w.settle(1200); await w.intercept((r) => (put(r) ? fail(400) : undefined)); await change(0.25); await w.settle(2500); await w.snap('refused')
      await w.intercept(); await w.press('s', { ctrl: true }); await w.settle(1500)
      for (const n of [0, 1]) await w.step(`conflict ${n}`, async () => {
        await w.intercept((r) => (put(r) ? 'hold' : undefined)); await change(0.05 + n / 10); await w.settle(1200)
        await piece(w, id, 'walk-a', { seed: 77 + n }); await w.release(); await w.wait('.proposal-flag[role=alert] .btn', 60_000); await w.settle(400); await w.snap(`conflict${n}`); await w.click('.proposal-flag .btn', n); await w.settle(1500)
      })
      await w.step('changed elsewhere', async () => { await piece(w, id, 'walk-a', { seed: 99 }); await w.settle(1800) })
      await w.intercept((r) => (r.method === 'GET' && r.path.includes('/lettering/walk-b') ? fail(500) : undefined)); await w.fill(`${BAR} select`, 'walk-b'); await w.settle(1500); await w.snap('not-opened')
    },
  },
  {
    id: 'lettering-editions', lab: 'samples', description: 'Pieces that keep an older edition of the liquid letters: said in the inspector, bred as they are, reviewed, moved to the new one', how: 'pieces saved with their edition through the API', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Editions')
      for (const edition of [1, 2]) await w.step(`edition ${edition}`, async () => {
        const name = `walk-e${edition}`; await piece(w, id, name, { text: 'walk', source: { kind: 'liquid' } })
        const { rev, ...comp } = await w.api<any>('GET', `/api/projects/${id}/lettering/${name}`), { edition: _, ...knobs } = comp.liquid ?? {}
        await w.api('PUT', `/api/projects/${id}/lettering/${name}`, { composition: { ...comp, rev, liquid: { ...knobs, ...(edition === 2 && { edition }) } }, author: 'designer', message: 'Walk' })
        await enter(w, id, name); await drawn(w); await expand(w); await w.settle(600); await w.snap(name)
        await blur(w); await w.press('c'); await w.settle(1000); await bred(w).catch(() => {}); await w.snap(`${name}-litter`); await w.press('Escape'); await w.press('Escape')
        const at = await w.evaluate<number>(`[...document.querySelectorAll('.subbar .btn')].findIndex((b) => !b.querySelector('svg') && b.textContent.trim().endsWith('…'))`)
        await w.step('review', async () => { await w.click('.subbar .btn', at); await w.wait('dialog.fitness'); await w.page.waitFor(`document.querySelector('.fit-checks')?.getAttribute('aria-busy') === 'false'`, { timeout: 120_000 }); await w.settle(500); await w.snap(`${name}-review`); await w.press('Escape') })
        await w.step('to the new one', async () => { await w.click(`${INSP} .pgroup .btn.sm[title]:not([aria-pressed])`, 0); await w.settle(1500); await w.snap(`${name}-new`) })
      })
    },
  },
  {
    id: 'lettering-offline', lab: 'samples', description: 'A piece with no server: what the browser can still export, its breeding, what it cannot propose; breeding with changes not saved yet', how: 'requests refused after the piece opens', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Alone'); await piece(w, id, 'walk-alone', { text: 'walk', source: { kind: 'liquid' } }); await enter(w, id, 'walk-alone'); await drawn(w)
      const propose = async () => { await bred(w); await w.settle(300); await w.click('.cr-tile', 1); await w.settle(300); const save = '.subbar .btn:not(.primary):not(.sm)'; await w.click(save, -1); await w.settle(900) }
      await w.step('unsaved', async () => { await w.intercept((r) => (r.method === 'PUT' ? 'hold' : undefined)); await w.slide(`${INSP} input[type=range]`, 0.6); await blur(w); await w.press('c'); await w.settle(5000); await propose(); await w.snap('unsaved') })
      for (let i = 0; i < 3 && (await w.has('.cr-grid')); i++) await w.press('Escape')
      await w.release()
      await w.settle(1500); await w.intercept(() => 'drop'); await w.slide(`${INSP} input[type=range]`, 0.5); await w.settle(1500); await w.evaluate(`import('/src/lib/persistence.ts').then((K) => K.goOffline('walk'))`); await w.wait('.banner.offline', 40_000); await w.settle(800); await w.snap('offline')
      const finishes = await w.count(`${BAR} .seg button`)
      for (let f = 0; f < finishes; f++) await w.step(`finish ${f}`, async () => { await w.click(`${BAR} .seg button`, f); await w.settle(1200); for (const n of [-1, -2, -3]) { await w.tryClick(`${BAR} .btn`, n); await w.settle(300) } await w.snap(`finish${f}`) })
      await w.step('litter', async () => { await blur(w); await w.press('c'); await w.settle(5000); await w.snap('litter'); await propose() })
    },
  },
  {
    id: 'lettering-proposals', lab: 'samples', description: 'Lettering proposals: arriving, listed, on the canvas, accepted, rejected, refused by the server', how: 'compose, reroll through the tools in propose mode',
    run: async (w) => {
      const { id } = await w.project('Walk Lettering'); await piece(w, id, 'walk-asked', { text: 'walk', source: { kind: 'liquid' } })
      await enter(w, id, 'walk-asked'); await drawn(w)
      for (const seed of [2, 3, 4]) await piece(w, id, 'walk-asked', { seed }, 'propose')
      await w.step('reroll', () => w.tool(id, 'reroll_letter', { name: 'walk-asked', index: 1, rationale: 'Walk rationale' })); await piece(w, id, 'walk-fresh', { text: 'Walk' }, 'propose')
      await w.settle(1500); await w.snap('listed'); await w.click(`${INSP} .prow .btn.sm`, 0); await w.settle(1800); await w.snap('on-canvas')
      await w.intercept(({ path }) => (/accept|reject/.test(path) ? fail(500) : undefined)); await w.click('.proposal-flag .btn', 2); await w.settle(600); if (await w.has('.proposal-flag')) await w.click('.proposal-flag .btn', 1); else await w.click(`${INSP} .prow .btn.icon`, 0); await w.settle(600); await w.snap('refused'); await w.intercept()
      await w.step('accept', () => w.click(`${INSP} .prow .btn.ai`, 0)); await w.settle(1500); await w.step('reject', () => w.click(`${INSP} .prow .btn.ghost.icon`, 0)); await w.settle(1000)
    },
  },
  {
    id: 'criadero-lettering', lab: 'samples', description: 'Criadero of a piece for each source: levels, picked, beside its parent, next generation, proposed, applied, undone; a piece it cannot breed', how: 'R with nothing chosen', timeout: 900_000,
    run: async (w) => {
      const { id } = await w.project('Walk Litter'); await piece(w, id, 'walk-l', { text: 'walk', source: { kind: 'liquid' } }); await enter(w, id, 'walk-l'); await drawn(w)
      const kinds = (await w.options(`${BAR} select`, 1)).filter((o) => o.startsWith(':'))
      await brood(w, async () => { await blur(w); await w.press('r') })
      for (const kind of [...kinds.filter((k) => k !== ':liquid').map((k) => ({ kind: k.slice(1) })), { kind: 'font', project: id }]) await w.step(kind.kind, async () => {
        await piece(w, id, `walk-${kind.kind}`, { text: 'no', source: kind }); await enter(w, id, `walk-${kind.kind}`); await drawn(w); await w.settle(800); await w.snap(`${kind.kind}-bar`)
        await blur(w); await w.press('c'); await w.settle(6000); await w.snap(kind.kind)
        for (const l of [0, 2]) { await w.tryClick('.subbar .ctl .seg button', l); await w.settle(2500) }
        await w.snap(`${kind.kind}-wide`)
      })
    },
  },
  {
    id: 'fitness', lab: 'samples', description: 'Can this piece be a typeface: reviewing, fit, fit with commissions, not yet; turned into one, refused by the server; the family it makes', how: 'convert button on pieces of each species', timeout: 600_000,
    run: async (w) => {
      const { id } = await w.project('Walk Fitness'), convert = async () => { await blur(w); const at = await w.evaluate<number>(`[...document.querySelectorAll('.subbar .btn')].findIndex((b) => !b.querySelector('svg') && b.textContent.trim().endsWith('…'))`); await w.click('.subbar .btn', at); await w.wait('dialog.fitness') }
      const pieces: [string, object][] = [['walk-liquid', { text: 'walk', source: { kind: 'liquid' } }], ['walk-organic', { text: 'walk', source: { kind: 'organic' } }], ['walk-owes', { text: 'wa☂', source: { kind: 'liquid' } }], ['walk-first', { text: 'walk', source: { kind: 'liquid' }, liquid: { edition: undefined, tension: 0.35 } }], ['walk-tense', { text: 'walk', source: { kind: 'liquid' }, liquid: { tension: 1, fusion: 1, extend: 0.8 } }], ['walk-slack', { text: 'walk', source: { kind: 'liquid' }, liquid: { tension: 0, tips: 0, fusion: 0 } }], ['walk-thin', { text: 'walk', source: { kind: 'liquid' }, liquid: { weight: 0, swell: 1, contrast: 1 } }]]
      for (const [name, patch] of pieces) await w.step(name, async () => {
        await piece(w, id, name, patch); await enter(w, id, name); await drawn(w); await w.settle(800); await w.snap(`${name}-bar`)
        if (name === 'walk-organic' && (await w.has('.subbar .btn:disabled'))) return
        await convert(); await w.snap(`${name}-reviewing`); await w.page.waitFor(`document.querySelector('.fit-checks')?.getAttribute('aria-busy') === 'false'`, { timeout: 120_000 }); await w.settle(700); await w.snap(name)
        await w.evaluate(`document.querySelector('.fit-checks').scrollTo?.(0, 1e6)`); await w.snap(`${name}-end`)
      })
      await enter(w, id, 'walk-liquid'); await drawn(w); await convert(); await w.wait('.fit-promote', 120_000)
      await w.fill('.fit-promote input', 'Walk/Born'); await w.click('.fit-promote .btn'); await w.settle(1500); await w.snap('name-refused')
      await w.intercept(({ method }) => (method === 'POST' ? fail(422) : undefined)); await w.fill('.fit-promote input', 'Walk Born'); await w.click('.fit-promote .btn'); await w.settle(700); await w.snap('refused')
      await w.intercept(({ method }) => (method === 'POST' ? 'hold' : undefined)); await w.click('.fit-promote .btn'); await w.snap('creating'); await w.release(); await w.gone('dialog.fitness', 90_000); await w.settle(3000); await w.snap('born')
      for (const m of ['2', '3', '5', '6']) await w.step(`born ${m}`, async () => { await blur(w); await w.page.press(m); await w.settle(2000); await expand(w); await w.snap(`born-${m}`) })
    },
  },
]
