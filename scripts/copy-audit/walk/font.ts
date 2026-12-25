/** The font modes: Tester, Glyphs, Glyph, Rhythm, Variations with its Criadero, and the inspector beside them. */
import type { State, Walk } from './driver'
import { outline } from './fixtures'
import { dressed, expand } from './projects'
import { fail, MODES } from './shell'

const blur = (w: Walk) => w.evaluate('document.activeElement?.blur()')
const EDITOR = '.editor', GRADE = '.glyph-bar .seg button', TOOL = '.tools button', BAR = '.float.bar'
/** Drags on the canvas, from and to in fractions of it. */
const drag = async (w: Walk, from: [number, number], to: [number, number]) => {
  const at = ([x, y]: [number, number]) => w.evaluate<[number, number]>(`(() => { const r = document.querySelector('${EDITOR}').getBoundingClientRect(); return [r.x + r.width * ${x}, r.y + r.height * ${y}] })()`)
  const [a, b] = [await at(from), await at(to)]
  await w.page.drag(a, b); await w.settle(250)
}
const tap = (w: Walk, x: number, y: number) => w.evaluate<[number, number]>(`(() => { const r = document.querySelector('${EDITOR}').getBoundingClientRect(); return [r.x + r.width * ${x}, r.y + r.height * ${y}] })()`).then((p) => w.mouse(p))
/** Pastes as the browser would: the clipboard of a test browser is not to be trusted. */
const paste = async (w: Walk, text: string, type = 'text/plain') => {
  await w.evaluate(`(() => { const d = new DataTransfer(); d.setData(${JSON.stringify(type)}, ${JSON.stringify(text)}); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) })()`)
  await w.settle(500)
}
const picture = (w: Walk, good: boolean) => w.evaluate(`(async () => {
  const c = Object.assign(document.createElement('canvas'), { width: 80, height: 80 }); c.getContext('2d').fillRect(10, 10, 40, 40)
  const file = ${good} ? new File([await new Promise((r) => c.toBlob(r))], 'walk.png', { type: 'image/png' }) : new File(['zzzz'], 'walk.png', { type: 'image/png' })
  const d = new DataTransfer(); d.items.add(file)
  const i = document.querySelector('.tools input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true }))
})()`).then(() => w.settle(900))
const eachOption = async (w: Walk, sel: string, n = 0) => { for (const o of await w.options(sel, n)) await w.step(`${sel} ${o}`, () => w.fill(sel, o, n)) }

export const font: State[] = [
  {
    id: 'tester-sections', lab: 'samples', description: 'Tester: each section with each renderer, presets, languages, new roll, undrawn characters shown and hidden, an empty line', how: 'Tester sub-bars', timeout: 300_000,
    run: async (w) => {
      await w.open({ p: 'demo' })
      for (let s = 0; s < 5; s++) {
        await w.step(`section ${s}`, async () => {
          await w.click('.canvas .subbar .seg button, main .subbar .seg button, .subbar .seg button', s); await w.settle(700)
          for (let r = 0; r < 3; r++) { await w.click('.subbar .seg button', 5 + r); await w.settle(r === 2 ? 2500 : 700); await w.snap(`s${s}-r${r}`) }
          await w.click('.subbar .seg button', 5)
        })
        if (s === 2) for (const l of [0, 1, 2]) await w.step(`language ${l}`, async () => { await w.click('.stage-pad .seg button', l); await w.settle(700); await w.snap(`lang${l}`) })
        if (s === 4) await w.step('roll', () => w.click('.stage-pad h3 .btn'))
      }
      await w.click('.subbar .seg button', 0)
      const presets = '.subbar select.field'
      const at = await w.evaluate<number>(`[...document.querySelectorAll('${presets}')].findIndex((e) => e.options.length > 4)`)
      for (const o of (await w.options(presets, at)).filter(Boolean)) { await w.fill(presets, o, at); await w.settle(500) }
      await w.fill('.subbar input.field:not(.num)', '漢字 Walk'); await w.settle(700); await w.snap('undrawn')
      await w.click('.subbar input[type=checkbox]'); await w.settle(400)
      await w.fill('.subbar input.field:not(.num)', ''); await w.settle(400); await w.snap('blank')
    },
  },
  {
    id: 'tester-compare', lab: 'samples', description: 'Tester: snapshot taken, A/B, recovered; a snapshot this browser cannot keep', how: 'snapshot button, edit, compare, recover; storage broken',
    run: async (w) => {
      const { id } = await w.project('Walk Compare')
      await w.open({ p: id })
      await w.evaluate(`[...document.querySelectorAll('.subbar')][0].querySelector('.btn:last-child').click()`); await w.settle(600)
      await w.slide('#p-contrast', 0.4); await w.settle(900); await w.snap('ab')
      await w.click('.subbar .btn', 0); await w.settle(900); await w.snap('recovered')
      await w.breakDisk()
      await w.evaluate(`[...document.querySelectorAll('.subbar')][0].querySelector('.btn:last-child').click()`); await w.settle(900)
    },
  },
  {
    id: 'inspector-libraries', lab: 'samples', description: 'Inspector with every group open, for each glyph library, on one master, on all, between two; the hints of knobs that do nothing', how: 'each sample and one project per starting point, expand, hover', timeout: 400_000,
    run: async (w) => {
      const own = [] as string[]
      for (const s of (await w.api<any>('GET', '/api/starts').catch(() => [])) as any[]) own.push((await w.project(`Walk ${s.id}`, s.id)).id)
      const samples = (await w.api<any[]>('GET', '/api/projects')).map((p) => p.id).filter((id) => !id.startsWith('walk'))
      for (const p of [...samples, ...own])
        await w.step(p, async () => {
          await w.open({ p, m: 'glyphs' }); await expand(w); await w.snap(`${p}`)
          const n = await w.count('.insp-head .seg button'); await w.click('.insp-head .seg button', n - 1); await w.settle(300)
          await w.click('.insp-head .seg button', 0); await w.settle(200)
        })
      await w.open({ p: 'demo' }); await w.fill('.subbar .ctl input[type=range]', '550', 2); await w.settle(500)
    },
  },
  {
    id: 'inspector-knobs', lab: 'samples', description: 'Every knob of a sans moved to both ends, every option, resets, out of range, undo and redo', how: 'inspector sliders, number fields and segments', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Knobs')
      await w.open({ p: id, m: 'glyphs' }); await expand(w)
      const ids = await w.evaluate<string[]>(`[...document.querySelectorAll('.inspector input[type=range]:not(:disabled)')].map((e) => e.id)`)
      for (const k of ids) await w.step(k, async () => {
        const [lo, hi] = await w.evaluate<number[]>(`[+document.getElementById('${k}').min, +document.getElementById('${k}').max]`)
        await w.slide(`#${k}`, hi); if (k === ids[2]) await w.snap('experimental'); await w.slide(`#${k}`, lo)
        await w.evaluate(`document.getElementById('${k}').closest('.prow').querySelector('.reset[data-on=true]')?.click()`); await w.settle(120)
      })
      await w.step('typed out of range', async () => { await w.fill('.inspector .prow .field.num', '99999', 3, true); await w.settle(500) })
      for (let i = 0; i < (await w.count('.inspector .discrete .seg button:not(:disabled)')); i++) await w.click('.inspector .discrete .seg button:not(:disabled)', i)
      for (let i = 0; i < 4; i++) await w.press('z', { ctrl: true })
      await w.press('z', { ctrl: true, shift: true }); await w.settle(300); await w.snap('undone')
    },
  },
  {
    id: 'inspector-glyph', lab: 'samples', description: 'Inspector on a letter: margins, every per-letter knob, note, cleared; manual kerning on, off, erased; what the font is for; metadata', how: 'Glyphs mode, inspector', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Letters'); await dressed(w, id)
      await w.open({ p: id, m: 'glyph', g: 'n' }); await expand(w)
      const add = '.inspector select.field'
      for (const k of (await w.options(add)).filter(Boolean)) await w.step(k, () => w.fill(add, k))
      await w.slide('#g-lsb', 20); await w.slide('#g-rsb', -10); await w.fill('.inspector textarea', 'walk note', 0, true); await w.snap('deltas')
      for (const reset of ['#g-lsb', '#g-rsb']) await w.evaluate(`document.querySelector('${reset}').closest('.prow').querySelector('.reset')?.click()`)
      await w.step('take one off', () => w.click('.inspector .prow .reset[data-on=true]', 0))
      for (const g of ['h', 'l', 'e', 'o', 'aacute']) await w.step(g, async () => { await w.open({ p: id, m: 'glyph', g }); await expand(w); await w.settle(600); await w.snap(g); await w.tryClick('.inspector .btn.sm.ghost', 0) })
      await w.open({ p: id, m: 'glyphs' }); await expand(w)
      const intents = await w.count('[aria-labelledby=intent] button')
      for (let i = 0; i < intents; i++) { await w.click('[aria-labelledby=intent] button', i); await w.settle(200) }
      const kern = `.pgroup:has(#k-strength)`
      await w.slide('#k-strength', 1.5); await w.click(`${kern} .seg button`, 1); await w.click(`${kern} .seg button`, 0)
      await w.tryClick(`${kern} .btn`, 0); await w.snap('kerning')
      for (const m of ['designer', 'vendor', 'version', 'license', 'licenseUrl', 'description']) await w.step(m, () => w.fill(`#meta-${m}`, m === 'vendor' ? 'WALK' : m === 'version' ? '1.001' : 'Walk designer', 0, true))
      await w.step('refused', async () => { await w.fill('#meta-version', 'zzzz', 0, true); await w.fill('#meta-vendor', 'zzzzzzzz', 0, true) })
    },
  },
  {
    id: 'skins', lab: 'samples', description: 'Every skin: what it does, put on, each knob, another roll, what it hides, taken off', how: 'inspector, skin group', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Skins'); await dressed(w, id)
      await w.open({ p: id, m: 'glyphs' }); await expand(w); await w.settle(2500)
      const card = '.skin-cards button', n = await w.count(card)
      for (let i = 1; i < n; i++)
        await w.step(`skin ${i}`, async () => {
          await w.click(card, i); await w.settle(400); await w.snap(`k${i}-look`)
          await w.click('.skin-note .btn.primary'); await w.settle(2500); await w.snap(`k${i}-on`)
          for (const k of await w.evaluate<string[]>(`[...document.querySelectorAll('.skins input[type=range]')].map((e) => e.id)`)) await w.step(k, async () => { await w.slide(`#${k}`, await w.evaluate(`document.getElementById('${k}').max`)); await w.evaluate(`document.getElementById('${k}').closest('.prow').querySelector('.reset')?.click()`) })
          if ((await w.count('.skin-foot .btn')) > 1) await w.click('.skin-foot .btn', 0)
          await blur(w); await w.page.press(MODES.glyph); await w.settle(900)
          for (const g of ['o', 'h', 'l', 'n']) { await w.click(`.gcell[title]`, 0).catch(() => {}); await w.evaluate(`[...document.querySelectorAll('.gcell')].find((e) => e.querySelector('.gname')?.textContent === '${g}')?.click()`); await w.settle(700) }
          await w.snap(`k${i}-glyph`)
          await blur(w); await w.page.press(MODES.glyphs); await w.settle(400)
        })
      await w.click(card, 0); await w.settle(300); await w.snap('off-look')
      await w.click('.skin-foot .btn.ghost'); await w.settle(700)
    },
  },
  {
    id: 'glyphs-grid', lab: 'samples', description: 'Glyphs: margins, cell size, a letter of each kind; rail search with no results, groups closed, only the letters with a remark', how: 'Glyphs sub-bar and the rail',
    run: async (w) => {
      const { id } = await w.project('Walk Grid'); await dressed(w, id)
      await w.open({ p: id, m: 'glyphs' }); await w.settle(1500)
      await w.click('.subbar input[type=checkbox]'); await w.settle(600); await w.snap('margins')
      await w.fill('.subbar input[type=range]', '200'); await w.settle(500)
      await w.slide('#p-contrast', 0.6); await w.settle(3500); await w.snap('remarks')
      if (await w.has('.notices')) { await w.click('.notices'); await w.settle(400); await w.snap('only-remarks'); await w.click('.notices') }
      await w.fill('.rail input.field', 'zzzz'); await w.settle(400); await w.snap('none'); await w.fill('.rail input.field', '')
      await w.settle(300); await w.click('.rail .group-h', 0); await w.settle(300)
    },
  },
  {
    id: 'blank-canvas', lab: 'samples', description: 'Empty canvas: guides, first letters, a letter kept and dropped, a group kept, drawing with the pen, with strokes', how: 'project from the empty start, Glyphs and Glyph', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Blank', 'lienzo')
      await w.open({ p: id, m: 'glyphs', g: 'n' }); await w.settle(1500); await w.snap('grid')
      const own = '.subbar .btn.sm'
      await w.evaluate(`[...document.querySelectorAll('.ggrid button')].find((b) => b.querySelector('.meta span')?.textContent === 'n')?.click()`); await w.settle(300); await w.snap('chosen')
      const labels = () => w.evaluate<number>(`document.querySelectorAll('${own}').length`)
      await w.click(own, (await labels()) - 1); await w.settle(400); await w.snap('kept')
      await w.click(own, (await labels()) - 1); await w.settle(400)
      await w.step('keep the group', async () => { await w.click('section h3 .btn', 1); await w.settle(700) })
      await w.open({ p: id, m: 'glyph', g: 'O' }); await w.settle(600); await w.snap('letter')
      await w.click(`${BAR} .btn`, 0); await w.settle(200); await w.snap('pen')
      for (const [x, y] of [[0.4, 0.6], [0.6, 0.6], [0.6, 0.4]] as const) await tap(w, x, y)
      await w.snap('pen-down'); await w.press('Backspace'); await tap(w, 0.6, 0.35); await w.press('Enter'); await w.settle(600); await w.snap('drawn')
      await w.press('Backspace'); await w.settle(400); await w.press('z', { ctrl: true })
      await w.open({ p: id, m: 'glyph', g: 'L' }); await w.settle(500); await w.click(`${BAR} .btn`, 1); await w.snap('strokes')
      await tap(w, 0.5, 0.3); await tap(w, 0.5, 0.65); await w.snap('stroke-down'); await w.press('Enter'); await w.settle(600); await w.snap('stroke')
      await w.step('erase', async () => { await w.press('a', { ctrl: true }); await w.press('Backspace'); await w.settle(600) })
      await w.open({ p: id, m: 'glyph', g: 'V' }); await w.settle(500); await w.click(`${BAR} .btn`, 2); await w.settle(500)
      for (const m of ['tester', 'rhythm', 'variations'] as const) await w.step(m, async () => { await w.open({ p: id, m }); await w.settle(900); await w.snap(m) })
    },
  },
  {
    id: 'add-glyph', lab: 'samples', description: 'Add a glyph: each problem with the name, each kind, an alternate, a ligature, a new sign; removed', how: 'rail plus button',
    run: async (w) => {
      const { id } = await w.project('Walk Add')
      await w.open({ p: id, m: 'glyphs' })
      const field = 'dialog.add-glyph input.field', open = async () => { await w.click('.rail-head .btn.icon'); await w.wait('dialog.add-glyph') }
      await open(); await w.snap('ask')
      for (const [i, name] of ['a', 'zzzz.ss01', 'a.zzzz', '1a', 'a b', 'a.ss01', 'f_i', 'f_¬', 'space.ss01', 'a.ss99', 'walk', 'n.sc', '.notdef', 'x'.repeat(60)].entries()) { await w.fill(field, name); await w.settle(150); await w.snap(`n${i}`) }
      await w.fill(field, ''); for (const [i, c] of ['₿', 'a', '漢', '🙂', ' '].entries()) { await w.fill(field, c, 1); await w.settle(150); await w.snap(`c${i}`) }
      await eachOption(w, 'dialog.add-glyph select')
      await w.fill(field, '', 1); await w.fill(field, 'a.ss01'); await w.click('dialog.add-glyph .btn.primary'); await w.settle(900); await w.snap('alternate')
      await w.open({ p: id, m: 'glyphs', g: 'a.ss01' }); await open(); await w.fill(field, 'a.ss01'); await w.snap('taken')
      await w.fill(field, 'f_i'); await w.tryClick('dialog.add-glyph input[type=checkbox]'); await w.click('dialog.add-glyph .btn.primary'); await w.settle(900); await w.snap('ligature')
      await open(); await w.fill(field, '₿', 1); await w.tryClick('dialog.add-glyph .btn.primary'); await w.settle(900); await w.snap('sign')
      await blur(w); await w.page.press(MODES.glyphs); await w.settle(700)
      await w.step('remove', async () => { await w.click('.subbar > .btn.sm.ghost', 0); await w.settle(700) })
    },
  },
  {
    id: 'complete', lab: 'samples', description: 'Complete the alphabet: nothing drawn, measuring, letters to add, groups taken off, applied, nothing left', how: 'Glyphs, complete button', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Complete', 'lienzo'), p = await w.api('GET', `/api/projects/${id}`)
      const open = async () => { await w.click('.subbar > .btn.sm', 0); await w.wait('dialog.complete') }
      await w.open({ p: id, m: 'glyphs' }); await open(); await w.settle(500); await w.snap('nothing-drawn')
      const ring = (r: number) => `M50 250C50 100 140 -10 260 -10C380 -10 470 100 470 250C470 400 380 510 260 510C140 510 50 400 50 250ZM${50 + r} 250C${50 + r} 370 180 ${510 - r / 2} 260 ${510 - r / 2}C340 ${510 - r / 2} ${470 - r} 370 ${470 - r} 250C${470 - r} 130 340 ${r / 2 - 10} 260 ${r / 2 - 10}C180 ${r / 2 - 10} ${50 + r} 130 ${50 + r} 250Z`
      const rings = { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any, i: number) => [m.id, { d: ring([40, 80, 120][i] ?? 80), adv: 520 }])) }
      await w.propose(id, 'Walk first letters', { glyphEdits: { n: { drawing: outline(p.masters) }, o: { drawing: rings }, H: { drawing: outline(p.masters) }, O: { drawing: rings } } }).then((r) => w.api('POST', `/api/proposals/${r.id}/accept`))
      await w.open({ p: id, m: 'glyphs' }); await open(); await w.snap('measuring')
      await w.wait('dialog.complete .btn.primary', 90_000); await w.settle(4000); await w.snap('ready')
      for (let i = 0; i < (await w.count('dialog.complete .seg button')); i++) await w.click('dialog.complete .seg button', i)
      const all = 'dialog.complete .complete-body h3 .btn'; await w.click(all, 0); await w.settle(300); await w.snap('group-off'); await w.click(all, 0)
      await w.click('dialog.complete .tile input', 0); await w.settle(300)
      await w.click('dialog.complete .btn.primary'); await w.settle(3000); await w.snap('applied')
      await w.step('again', async () => { await open(); await w.settle(8000); await w.snap('again') })
    },
  },
  {
    id: 'glyph-editor', lab: 'samples', description: 'Glyph: each grade, each tool, points in hand (corner, smooth, line, curve, flipped, reversed, erased), margins, zoom, guides, undo and redo', how: 'keys and buttons of the canvas', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Editor')
      await w.open({ p: id, m: 'glyph', g: 'n' }); await w.settle(800); await w.snap('knobs')
      for (let i = 0; i < (await w.count(TOOL)) - 1; i++) { await w.click(TOOL, i); await w.snap(`tool${i}`) }
      await w.click(TOOL, 0)
      for (let i = 0; i < (await w.count('.hud button')); i++) await w.click('.hud button', i)
      await w.step('skeleton node', async () => { await drag(w, [0.5, 0.5], [0.52, 0.5]) })
      for (const g of [1, 2, 3]) await w.step(`grade ${g}`, async () => {
        await w.click(GRADE, g); await w.settle(700); await w.snap(`grade${g}`)
        await w.evaluate(`document.querySelector('${EDITOR}').focus()`); await w.press('Enter'); await w.press('Tab'); await w.snap(`grade${g}-point`)
        await w.press('ArrowRight'); await w.press('ArrowUp', { shift: true }); await w.settle(300)
        await w.press('a', { ctrl: true }); await w.settle(200); await w.snap(`grade${g}-all`)
      })
      const bar = (n: number) => w.click(`${BAR} button`, n)
      for (let i = 0; i < (await w.count(`${BAR} button`)) - 1; i++) await w.step(`bar ${i}`, async () => { await w.press('a', { ctrl: true }); await bar(i); await w.settle(250) })
      await w.step('margins', async () => { for (const v of ['99999', '-99999', '300']) for (const n of [0, 1, 2]) await w.fill('[class=nrow] .field.num, .nrow .field.num', v, n, true) })
      await w.press('a', { ctrl: true }); await w.press('Backspace'); await w.settle(600); await w.snap('erased')
      for (let i = 0; i < 5; i++) await w.press('z', { ctrl: true })
      await w.settle(300); await w.press('z', { ctrl: true, shift: true }); await w.snap('undone')
      await w.step('back to the knobs', async () => { await w.click(GRADE, 0); await w.settle(500); await w.click(GRADE, 1); await w.settle(300) })
      await w.step('between masters', async () => { await w.open({ p: id, m: 'glyph', g: 'v', wght: '550' }); await w.click(GRADE, 3); await w.settle(400); await w.press('a', { ctrl: true }); await w.press('ArrowRight'); await w.settle(400) })
      for (const [t, g] of [[3, 'x'], [4, 'z']] as const) await w.step(`shape ${t}`, async () => { await w.open({ p: id, m: 'glyph', g }); await w.settle(400); await w.click(TOOL, t); await drag(w, [0.45, 0.4], [0.55, 0.55]); await w.settle(700); await w.snap(`shape${t}`) })
      for (const g of ['space', 'aacute', '.notdef']) await w.step(g, async () => { await w.open({ p: id, m: 'glyph', g }); await w.settle(500); await w.snap(g.replace('.', '')); await w.tryClick('.grade-says .btn') })
      await w.click('.glyph-bar > .btn', 0); await w.click('.glyph-bar > .btn', 1)
    },
  },
  {
    id: 'glyph-strokes', lab: 'samples', description: 'Glyph drawn as strokes: thickness, every ending, with and without serifs; the most strokes a letter takes', how: 'grade stroke, end point, select', timeout: 300_000,
    run: async (w) => {
      for (const [name, start] of [['Walk Strokes', 'neutra'], ['Walk Serifs', 'romana']] as const) {
        const { id } = await w.project(name, start), ref = { xHeight: 520, capHeight: 710, ascender: 750, descender: -210, width: 1, weight: 88, slant: 0, spacing: 0 }
        await w.put(id, (p) => ({ ...p, glyphEdits: { l: { drawing: { kind: 'strokes', strokes: [{ d: 'M0 0L0 700' }], ref, lsb: 70, rsb: 70 } }, i: { drawing: { kind: 'strokes', strokes: Array.from({ length: 64 }, (_, i) => ({ d: `M${i * 4} 0L${i * 4} 500` })), ref, lsb: 70, rsb: 70 } } } }))
          .catch((e) => w.step('fixture', () => Promise.reject(e)))
        await w.open({ p: id, m: 'glyph', g: 'l' }); await w.settle(500)
        await w.evaluate(`document.querySelector('${EDITOR}').focus()`); await w.press('Enter'); await w.snap(start)
        await eachOption(w, `${BAR} select`)
        await w.step('thickness', async () => { await w.fill(`${BAR} .field.num`, '1.5', 0, true); await w.settle(300) })
        if (start === 'neutra') await w.step('full', async () => { await w.open({ p: id, m: 'glyph', g: 'i' }); await w.settle(600); await w.click(TOOL, 2); await tap(w, 0.5, 0.5); await w.settle(400) })
      }
    },
  },
  {
    id: 'glyph-paste', lab: 'samples', description: 'Glyph: paste a drawing, one that is not readable, one with too much detail, one with too many contours; a sketch behind, a file that is not a picture', how: 'paste events and the sketch file field',
    run: async (w) => {
      const { id } = await w.project('Walk Paste')
      await w.open({ p: id, m: 'glyph', g: 'n' }); await w.settle(500)
      const svg = (d: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}"/></svg>`
      await paste(w, svg('M10 10L60 10L60 90L10 90Z')); await w.snap('pasted')
      await paste(w, svg('M10 zzzz Q')); await w.snap('unreadable')
      await paste(w, '<svg xmlns="http://www.w3.org/2000/svg"><text>Walk</text></svg>')
      await paste(w, svg(`M0 0${'L1 1'.repeat(40_000)}`)); await w.snap('too-long')
      await paste(w, svg(Array.from({ length: 400 }, (_, i) => `M${i} 0L${i + 1} 0L${i + 1} 9Z`).join(''))); await w.snap('too-many')
      await picture(w, false); await w.snap('no-picture')
      await picture(w, true); await w.snap('sketch')
      await w.fill(`${BAR} input[type=range]`, '0.4'); await w.click(`${BAR} .btn`, 1); await w.click(TOOL, 5); await w.settle(200); await w.click(`${BAR} .btn`, 0); await w.settle(300)
      await w.breakDisk(); await picture(w, true); await w.settle(400)
    },
  },
  {
    id: 'glyph-notes', lab: 'samples', description: 'Glyph: a drawing with everything a proof would mark, on all weights and on one; the retouch a new serif puts to sleep', how: 'outlines with kinks, missing extremes, crossings, wrong stems',
    run: async (w) => {
      const { id } = await w.project('Walk Notes'), p = await w.api('GET', `/api/projects/${id}`), ids: string[] = p.masters.map((m: any) => m.id)
      const draw = (d: (i: number) => string) => ({ drawing: { kind: 'outline', masters: Object.fromEntries(ids.map((m, i) => [m, { d: d(i), adv: 560 }])) } })
      await w.put(id, (x) => ({ ...x, glyphEdits: {
        n: draw(() => 'M80 0L95 0L97 260L90 520L80 520Z'),
        o: draw(() => 'M60 200C90 420 330 560 470 380C520 300 480 60 300 20C200 0 60 80 60 200Z'),
        u: draw((i) => (i ? 'M50 0L450 0L450 500L50 500Z' : 'M50 0L450 500L450 0L50 500Z')),
        h: draw(() => 'M50 0L130 0L130 700L50 700ZM100 200L300 200L300 280L100 280Z'),
        s: draw(() => 'M50 0C50 3 300 1 300 2C301 200 420 220 419 400C300 502 200 480 51 499L50 300C52 200 49 100 50 0Z'),
        c: draw(() => 'M50 0L51 0L51 1L300 1L300 300L50 301Z'),
      } })).catch((e) => w.step('fixture', () => Promise.reject(e)))
      for (const g of ['n', 'o', 'u', 'h', 's', 'c']) await w.step(g, async () => { await w.open({ p: id, m: 'glyph', g }); await w.settle(1600); await w.tryClick('.notes .more'); await w.snap(g); if (await w.has('.notes button:not(.more)')) await w.click('.notes button:not(.more)', 0); await w.settle(200) })
      const other = await w.project('Walk Paused')
      await dressed(w, other.id)
      await w.open({ p: other.id, m: 'glyph', g: 'f' }); await w.settle(400)
      for (let i = 0; i < (await w.count('.inspector .discrete .seg button:not(:disabled)')); i++) await w.click('.inspector .discrete .seg button:not(:disabled)', i)
      await w.settle(400); await w.snap('paused')
      await w.step('replaced', async () => { await w.click(GRADE, 1); await w.press('a', { ctrl: true }); await w.press('ArrowRight'); await w.settle(300) })
    },
  },
  {
    id: 'rhythm', lab: 'samples', description: 'Rhythm: each kind of target, tightened and loosened, dragged; own text, one with a character that is not drawn; back to the letter', how: 'Tab, arrows, drag, text field',
    run: async (w) => {
      const { id } = await w.project('Walk Rhythm')
      await w.open({ p: id, m: 'rhythm', g: 'n' }); await w.settle(1000); await w.snap('left')
      await w.evaluate(`document.querySelector('.rhythm').focus()`)
      for (const step of ['right', 'pair']) { await w.press('Tab'); await w.press('ArrowRight'); await w.press('ArrowLeft', { shift: true }); await w.settle(300); await w.snap(step) }
      await w.press('ArrowRight', { alt: true }); await w.settle(300)
      const at = await w.spot('.rh-line .band', 1); await w.page.drag(at, [at[0] + 30, at[1]]); await w.settle(400)
      await w.fill('.subbar input.field', 'Walk 漢'); await w.settle(700); await w.snap('own-text')
      await w.click('.subbar .btn', 0); await w.settle(300)
    },
  },
  {
    id: 'variations', lab: 'samples', description: 'Variations: a roll, groups on and off, one chosen, two, interpolation, a cross, one applied', how: 'sub-bars and cells', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Variations')
      await w.open({ p: id, m: 'variations' }); await w.settle(3000); await w.snap('roll')
      const cell = '.vgrid .vcell', act = (n: number) => w.click('.subbar + .subbar .btn', n)
      for (let i = 0; i < (await w.count('.subbar .seg button')); i++) { await w.click('.subbar .seg button', i); await w.settle(200) }
      for (let i = 0; i < (await w.count('.subbar .seg button')); i++) await w.click('.subbar .seg button', i)
      await w.click(cell, 1); await w.snap('one'); await w.click(cell, 2); await w.snap('two')
      await act(1); await w.settle(1500); await w.snap('between'); await w.click('.interp .vcell', 3); await w.settle(700)
      await w.step('cross', async () => { await w.click(cell, 1); await w.click(cell, 2); await act(2); await w.settle(1500); await w.snap('crossed') })
      await w.click(cell, 1); await act(0); await w.settle(700); await w.snap('applied')
      for (const p of ['espina', 'orbita', 'quebrada', 'cubierta']) await w.step(p, async () => { await w.open({ p, m: 'variations' }); await w.settle(1800); await w.snap(p) })
      const osario = await w.project('Walk Osario', 'osario'); await w.open({ p: osario.id, m: 'variations' }); await w.settle(1800); await w.snap('osario')
    },
  },
  {
    id: 'criadero-font', lab: 'samples', description: 'Criadero of a typeface: levels, locks, one and two picked, a child beside its parent, the next generation, kept as a proposal, refused', how: 'Variations, C; keys', timeout: 500_000,
    run: async (w) => brood(w, async () => {
      const { id } = await w.project('Walk Brood'); await dressed(w, id)
      await w.open({ p: id, m: 'variations' }); await w.settle(1500); await blur(w); await w.press('c')
    }),
  },
]

/** The Criadero is one screen with two hosts: a typeface and a piece. */
/** The litter is bred and painted. */
export const bred = (w: Walk) => w.page.waitFor(`document.querySelector('.cr-grid')?.getAttribute('aria-busy') === 'false' && !document.querySelector('.cr-tile .skel')`, { timeout: 90_000 })
export const brood = async (w: Walk, enter: () => Promise<unknown>) => {
  await enter(); await w.wait('.cr-grid'); await w.settle(500); await w.snap('litter')
  const ready = () => bred(w).catch(() => {}), tile = '.cr-tile'
  await ready(); await w.settle(500); await w.snap('ready')
  for (let i = 0; i < (await w.count('.cr-locks button')); i++) await w.step(`lock ${i}`, async () => { await w.click('.cr-locks button', i); await w.settle(400) })
  await ready(); await w.snap('locked')
  for (let i = 0; i < (await w.count('.cr-locks button')); i++) await w.click('.cr-locks button', i)
  for (const l of [0, 2, 1]) await w.step(`level ${l}`, async () => { await w.click('.subbar .ctl .seg button', l); await ready(); await w.settle(300); await w.snap(`level${l}`) })
  await w.click(tile, 1); await w.settle(300); await w.snap('one')
  await w.step('beside its parent', async () => { await w.click('.cr-zoom', 0); await w.wait('.cr-ab'); await w.settle(600); await w.snap('beside'); await w.press('v'); await w.snap('in-place'); await w.press('a'); await w.snap('parent'); await w.press('ArrowRight'); await w.press('Escape') })
  await w.click(tile, 2, { shift: true }); await w.settle(300); await w.snap('two')
  await blur(w); await w.press('Enter'); await ready(); await w.settle(500); await w.snap('crossed')
  await w.click(tile, 1); await blur(w); await w.press('Enter'); await ready(); await w.settle(400); await w.snap('third')
  await w.click(tile, 1)
  const save = '.subbar .btn:not(.primary):not(.sm)', last = (await w.count(save)) - 1
  await w.intercept(({ method }) => (method === 'POST' ? fail(500) : undefined)); await w.click(save, last); await w.settle(700); await w.snap('refused')
  await w.intercept(({ method }) => (method === 'POST' ? 'hold' : undefined)); await w.click(save, last); await w.snap('saving')
  await w.release(); await w.settle(2500); await w.snap('kept')
  if (last > 0) await w.step('apply', async () => { await w.click(save, 0); await w.settle(900); await w.snap('applied'); await w.press('z', { ctrl: true }); await w.settle(400) })
  await w.step('current one', async () => { await blur(w); for (let i = 0; i < 3; i++) await w.press('Backspace'); await w.settle(500); await ready(); await w.click(tile, 0); if (last > 0) await w.click(save, 0); await w.settle(500) })
  await blur(w); await w.press('Escape'); await w.press('Escape'); await w.settle(500)
}
