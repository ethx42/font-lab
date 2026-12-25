/** Messages behind a fault no control lets a person make on purpose: the page's own store is given the fault, and the interface says what it says. */
import type { State, Walk } from './driver'
import { DEFAULT_PARAMS, frameOf } from '@lab/engine'
import { bred } from './font'
import { enter, piece } from './lettering'
import { fail } from './shell'

const PROP = '.agent-pane article.prop'
/** Runs `code` in the page with the modules the dashboard itself has loaded: `S` its store, `D` the drawing one, `draw` the drawing functions, `U` the actions. */
const inside = (w: Walk, code: string) => w.evaluate(`(async () => { const S = (await import('/src/lib/store.ts')).useStore, draw = await import('/src/lib/drawing.ts'), U = await import('/src/lib/actions.ts'), K = await import('/src/lib/persistence.ts'); ${code}; return true })()`)
const box = (n: number) => Array.from({ length: n }, (_, i) => `M${i} 0L${i + 1} 0L${i} 9Z`).join('')
const layer = (d: string, adv = 500) => `{ drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: ${JSON.stringify(d)}, adv: ${adv} }])) } }`
const letters = (edits: string) => `{ ...p, glyphEdits: { ...p.glyphEdits, ${edits} } }`
const first = (change: string) => `{ ...p, masters: p.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, ${change} } })) }`

/** What the server refuses, one fault at a time. */
const FAULTS: Record<string, string> = {
  'knob out of range': first('xHeight: 99999'),
  'mix without a range of its own': first('contrast: NaN'),
  'delta out of range': letters('n: { paramDeltas: { contrast: 9 } }'),
  'margin too wide': letters('n: { lsb: 99999 }'),
  'advance too wide': letters(`n: ${layer(box(1), 99999)}`),
  'path too long': letters(`n: ${layer(`${box(1)}${' '.repeat(300_000)}`)}`),
  'too many contours': letters(`n: ${layer(box(401))}`),
  'too many points': letters(`n: ${layer(`M0 0${Array.from({ length: 8100 }, (_, i) => `L${i} ${i % 9}`).join('')}Z`)}`),
  'point too far': letters(`n: ${layer('M0 0L19000 0L19999 30000Z')}`),
  'too many strokes': letters(`n: { drawing: { kind: 'strokes', strokes: Array.from({ length: 65 }, (_, i) => ({ d: 'M' + i + ' 0L' + i + ' 500' })) } }`),
  'other letter fault': letters(`n: { nudges: [{ stroke: -4, node: 0, dx: 1e9, dy: 0 }] }`),
  'skin not here': `{ ...p, skin: { id: 'walk', seed: 1, knobs: {} } }`,
  'kerning too far': `{ ...p, kerning: { ...p.kerning, manual: { 'T o': -9000 } } }`,
  'family name': `{ ...p, meta: { ...p.meta, family: '///' } }`,
  'too many added letters': `{ ...p, extra: Array.from({ length: 257 }, (_, i) => ({ name: 'a.alt' + i, from: 'a' })) }`,
  'added letter twice': `{ ...p, extra: [{ name: 'a.ss01', like: 'a', from: 'a' }, { name: 'a.ss01', like: 'a', from: 'a' }] }`,
  'drawings too heavy': letters(`...Object.fromEntries([...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((g) => [g, { drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: 'M0 0L9 0L0 9Z' + ' '.repeat(90_000), adv: 400 }])) } }]))`),
}

/** What a skeleton is drawn against. */
const FRAME = { ref: frameOf(DEFAULT_PARAMS), lsb: 50, rsb: 50 }

export const edges: State[] = [
  {
    id: 'refusal-reasons', lab: 'samples', description: 'Why a change cannot be saved, one fault at a time, in the banner of the refused save', how: 'the fault is put in the page store and the server refuses it', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Reasons'); await w.open({ p: id, m: 'glyph', g: 'n' })
      for (const [what, next] of Object.entries(FAULTS)) await w.step(what, async () => {
        await inside(w, `S.getState().edit('Walk', (p) => (${next})); await K.saveNow()`)
        await w.settle(500); await w.snap(what.replace(/ /g, '-'))
        if (await w.has('.banner.refused')) await inside(w, 'K.backToSaved()'); await w.settle(300)
      })
      await w.step('name', async () => { await w.fill('.meta input, input[maxlength]', '///', 0, true).catch(() => {}); await w.settle(600) })
    },
  },
  {
    id: 'drawing-notices', lab: 'samples', description: 'What the letter editor says: grades that take something away, a skeleton where there is none, margins at their end, a letter that is full, a stroke gone on with, a letter left with the pen down', how: 'the editor functions called with the letter open', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Notices'); await w.open({ p: id, m: 'glyph', g: 'n' }); await w.settle(800)
      const go = (what: string, code: string) => w.step(what, async () => { await inside(w, code); await w.settle(700); await w.snap(what.replace(/ /g, '-')) })
      const line = (x: number) => `{ segs: [{ kind: 'L', p0: { x: ${x}, y: 0 }, p1: { x: ${x}, y: 500 } }], closed: false }`
      await go('margins', `draw.setMargin('left', 99999); await new Promise((r) => setTimeout(r, 500)); draw.setMargin('left', -99999); draw.setMargin('advance', -99999)`)
      await go('to strokes', `draw.setGrade('trazo')`)
      await go('erase all', `draw.selectAll(); draw.erase()`)
      await go('two strokes away', `S.getState().edit('Walk', (p) => ({ ...p, glyphEdits: { ...p.glyphEdits, n: { drawing: { kind: 'strokes', strokes: [{ d: 'M80 0L80 500' }, { d: 'M300 0L300 500' }], ...${JSON.stringify(FRAME)} } } } })); await new Promise((r) => setTimeout(r, 400)); draw.setGrade('perillas')`)
      await go('one stroke away', `S.getState().edit('Walk', (p) => ({ ...p, glyphEdits: { ...p.glyphEdits, n: { drawing: { kind: 'strokes', strokes: [{ d: 'M80 0L80 500' }], ...${JSON.stringify(FRAME)} } } } })); await new Promise((r) => setTimeout(r, 400)); draw.setGrade('perillas')`)
      await go('retouch away', `draw.setGrade('retoque'); draw.selectAll(); draw.nudge({ x: 6, y: 4 }, false); await new Promise((r) => setTimeout(r, 600)); draw.setGrade('perillas')`)
      await go('outline margins', `draw.setGrade('contorno'); await new Promise((r) => setTimeout(r, 600)); draw.setMargin('advance', 99999); await new Promise((r) => setTimeout(r, 400)); draw.setMargin('advance', -99999)`)
      await go('erase points', `draw.selectAll(); const k = [...draw.useDraw.getState().sel]; draw.select(k.slice(0, 1)); draw.erase()`)
      await go('erase the outline', `draw.selectAll(); draw.erase()`)
      await go('no skeleton', `S.setState({ glyph: 'period' }); await new Promise((r) => setTimeout(r, 500)); draw.setGrade('trazo')`)
      await go('from zero', `S.setState({ glyph: 'dieresis' }); draw.useDraw.setState({ fresh: 'trazo' })`)
      await go('from zero outline', `draw.useDraw.setState({ fresh: 'contorno' })`)
      await go('full', `S.getState().edit('Walk', (p) => ({ ...p, glyphEdits: { ...p.glyphEdits, o: { drawing: { kind: 'strokes', strokes: Array.from({ length: 64 }, (_, i) => ({ d: 'M' + i * 6 + ' 0L' + i * 6 + ' 500' })), ...${JSON.stringify(FRAME)} } } } })); S.setState({ glyph: 'o' }); await new Promise((r) => setTimeout(r, 900)); draw.strokesFull('trazo')`)
      await go('does not fit', `S.setState({ glyph: 'v' }); draw.useDraw.setState({ fresh: null }); await new Promise((r) => setTimeout(r, 500)); draw.setGrade('contorno'); await new Promise((r) => setTimeout(r, 500)); draw.addPaths('dibujar un contorno', 'contorno', Array.from({ length: 401 }, () => (${line(5)})))`)
      await go('go on with a stroke', `S.setState({ glyph: 'i' }); await new Promise((r) => setTimeout(r, 400)); draw.setGrade('trazo'); await new Promise((r) => setTimeout(r, 500)); draw.takeUp(0, 0); const d = draw.useDraw.getState().draft; draw.useDraw.setState({ draft: { ...d, nodes: [...d.nodes, { p: { x: 260, y: 90 } }] } }); draw.endDraft()`)
      await go('go on and leave', `draw.takeUp(0, 0); const d = draw.useDraw.getState().draft; draw.useDraw.setState({ draft: { ...d, nodes: [...d.nodes, { p: { x: 300, y: 200 } }] } }); draw.endDraft(false, 'l'); S.setState({ glyph: 'l' })`)
      await go('bone', `S.setState({ glyph: 'u' }); await new Promise((r) => setTimeout(r, 400)); draw.moveBone('0:0', { x: 5, y: 5 }, false)`)
      await w.step('its nodes', async () => { await w.click('.inspector .btn.sm[title], aside .btn.sm.ghost', -1).catch(() => {}); await w.settle(400) })
      for (const p of ['quebrada', 'cubierta', 'orbita-display']) await w.step(p, async () => { await w.open({ p, m: 'glyph', g: 'O' }); await w.settle(900); await inside(w, `draw.setGrade('trazo')`); await w.settle(600); await w.snap(`grade-${p}`); await w.press('z', { ctrl: true }); await w.settle(300) })
    },
  },
  {
    id: 'proposal-changes', lab: 'samples', description: 'The rest of the changes a proposal card can list, and cards some hours old', how: 'proposals through the API over a font with a skin, drawings and an empty canvas; the clock of the page is put forward',
    run: async (w) => {
      const { id } = await w.project('Walk Changes'), p = await w.api('GET', `/api/projects/${id}`)
      const outline = (x: number) => ({ drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: `M${x} 0L300 0L300 500Z`, adv: 400 }])) } })
      const retouch = w.tool(id, 'set_glyph_edit', { glyph: 'e', edit: { retouch: { moves: [{ contour: 0, point: 0, dx: 8, dy: 0 }] } }, rationale: 'Walk rationale' }).catch(() => {}); await retouch
      await w.put(id, (q) => ({ ...q, skin: { id: 'eco', seed: 2, knobs: {} }, glyphEdits: { n: outline(40), o: { drawing: { kind: 'strokes', strokes: [{ d: 'M80 0L80 500' }], ...FRAME } } }, brief: { ...q.brief, goal: 'walk goal' } }))
      const made: [string, object][] = [
        ['Walk redraws', { glyphEdits: { n: outline(60), o: { drawing: { kind: 'strokes', strokes: [{ d: 'M90 0L90 500' }, { d: 'M200 0L200 500' }], ...FRAME } } } }],
        ['Walk undraws', { glyphEdits: { n: null } }], ['Walk strength', { kerning: { strength: 0.6 } }], ['Walk version', { skin: { id: 'eco', seed: 9, knobs: {} } }], ['Walk words', { brief: { goal: 'walk other goal', audience: 'walk' } }],
      ]
      for (const [title, patch] of made) await w.step(title, () => w.propose(id, title, patch))
      await w.step('older', () => w.tool(id, 'restore', { rev: 0, rationale: 'Walk rationale' }))
      const later = (h: number) => w.evaluate(`(() => { const real = window.__now ??= Date.now.bind(Date); Date.now = () => real() + ${h} * 3600e3; return true })()`)
      await w.open({ p: id }, { local: { 'fontlab:agentOpen': 'true' } }); await w.wait(PROP); await w.settle(5000); await w.snap('cards')
      for (const h of [0.4, 5, 60]) { await later(h); await inside(w, 'S.setState((s) => ({ proposals: s.proposals.map((x) => ({ ...x })) }))'); await w.settle(700); await w.snap(`after-${h}`) }
      await w.step('cannot tell', async () => { await inside(w, `S.setState((s) => ({ proposals: s.proposals.map((x, i) => (i ? x : { ...x, patch: { restore: 999 }, title: 'Walk older' })) }))`); await w.settle(700) })
      await w.step('knob on the canvas', async () => { await w.propose(id, 'Walk knob', { masters: p.masters.map((m: any) => ({ id: m.id, params: { contrast: 0.45 } })) }); await w.settle(3500); await w.click(`${PROP} .prop-actions .btn`, 0); await w.settle(1200); await w.snap('knob') })
      await w.step('already wanted', async () => {
        const { id: calm } = await w.project('Walk Wanted'), all = [...'abcdefghijklmnopqrstuvwxyz'].flatMap((c) => [[`colour:${c}`, 99], [`counter:${c}`, 99], ...['a', 'c', 'e', 'o', 's'].flatMap((d) => [[`alike:${c}/${d}`, 99], [`alike:${d}/${c}`, 99]])])
        await w.put(calm, (q) => ({ ...q, accepted: { ...Object.fromEntries(all), uneven: 99 } })); await w.propose(calm, 'Walk heavier', { glyphEdits: { e: { paramDeltas: { weight: 60 } } } })
        await w.open({ p: calm }, { local: { 'fontlab:agentOpen': 'true' } }); await w.wait(PROP); await w.settle(7000); await w.snap('wanted')
      })
      await w.step('skins on an italic', async () => {
        const { id: roman } = await w.project('Walk Leant'), { id: leant } = await w.api('POST', `/api/projects/${roman}/italic`)
        for (const skin of ['cortes', 'facetas', 'hueso', 'espinas']) await w.tool(leant, 'set_skin', { id: skin, rationale: 'Walk rationale' })
        await w.open({ p: leant }, { local: { 'fontlab:agentOpen': 'true' } }); await w.wait(PROP); await w.settle(7000); await w.snap('skins-italic')
      })
      const { id: blank } = await w.project('Walk Kept'); await w.put(blank, (q) => ({ ...q, blank: { kept: ['n', 'o'] } })); await w.step('kept', async () => { await w.tool(blank, 'restore', { rev: 0, rationale: 'Walk rationale' }); await w.open({ p: blank }, { local: { 'fontlab:agentOpen': 'true' } }); await w.wait(PROP); await w.settle(3000); await w.snap('kept') })
    },
  },
  {
    id: 'criadero-stale', lab: 'samples', description: 'The font changes while the Criadero is open: proposing, applying, undoing later, and with a change the server does not take', how: 'the font edited in the page store under an open litter', timeout: 200_000,
    run: async (w) => {
      const { id } = await w.project('Walk Stale'); const act = async (n: number) => { await w.click('.cr-tile', 2); await w.settle(400); await w.click('.subbar + .subbar .btn, .subbar .btn.primary ~ .btn', n); await w.settle(900) }
      const open = async () => { await w.open({ p: id, m: 'variations' }); await w.settle(800); await w.press('c'); await w.wait('.cr-tile', 60_000); await bred(w); await w.settle(500) }
      const poke = `S.getState().edit('Walk', (p) => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, contrast: 0.2 + Math.random() / 9 } })) }))`
      for (const n of [0, 1]) await w.step(`act ${n}`, async () => {
        await open(); await act(n); await w.snap(`act${n}`); await inside(w, poke); await w.settle(300); await w.tryClick('.toast .btn', 0); await w.settle(600); await w.snap(`undone${n}`)
      })
      await w.step('not saved', async () => { await open(); await w.intercept((r) => (r.method === 'PUT' ? fail(500) : undefined)); await inside(w, `S.getState().edit('Walk', (p) => ({ ...p, meta: { ...p.meta, designer: 'Walk designer' } }))`); await w.settle(400); await act(1); await w.settle(1500); await w.snap('not-saved'); await w.intercept() })
    },
  },
  {
    id: 'breeding-notes', lab: 'samples', description: 'Criadero of a brush piece with no letter the brush draws, and of one with the grown texture', how: 'pieces composed through the API, C',
    run: async (w) => {
      const { id } = await w.project('Walk Notes')
      for (const [name, patch] of [['walk-none', { text: '☂⚓', source: { kind: 'organic' } }], ['walk-grown', { text: 'no', source: { kind: 'organic' }, finish: { kind: 'engrave', texture: 'rd' } }]] as const) await w.step(name, async () => {
        await piece(w, id, name, patch); await enter(w, id, name); await w.settle(3000); await w.evaluate('document.activeElement?.blur()'); await w.press('c'); await w.settle(9000); await w.snap(name)
      })
    },
  },
  {
    id: 'odd-corners', lab: 'samples', description: 'Release with odd metadata, a skin this lab does not have, an accepted notice that no longer shows; what a read-only lab refuses; a weight between masters', how: 'fonts put in the page store', timeout: 300_000,
    run: async (w) => {
      const { id } = await w.project('Walk Corners'); await w.open({ p: id, m: 'release' }); await w.settle(1500)
      const as = (what: string, next: string) => w.step(what, async () => { await inside(w, `S.setState((s) => ({ project: ((p) => (${next}))(s.project) }))`); await w.settle(1500); await w.evaluate(`document.querySelectorAll('details:not([open])').forEach((d) => { d.open = true })`); await w.settle(300); await w.snap(what.replace(/ /g, '-')) })
      await w.intercept((r) => (r.method === 'PUT' ? 'hold' : undefined))
      await as('metadata', `{ ...p, meta: { ...p.meta, family: '', version: '1', license: 'OFL-1.1', licenseUrl: '', vendor: 'WALK', designer: 'Walk designer' } }`)
      await as('skin not here', `{ ...p, skin: { id: 'walk', seed: 1, knobs: {} } }`)
      await as('skin on', `{ ...p, skin: { id: 'eco', seed: 1, knobs: {} } }`); await w.settle(9000); await w.snap('skin-on-done')
      await as('accepted few', `(({ skin, ...q }) => ({ ...q, accepted: { 'counter:0': 9, ['step:' + p.masters[0].id + '/' + p.masters[1].id]: 9, 'check:walk.gone/n': 1 } }))(p)`); await w.settle(5000); await w.snap('accepted-few-done')
      await as('accepted many', `{ ...p, accepted: { ...Object.fromEntries([...'abcdefghijk'].flatMap((c) => [['colour:' + c, 9], ['step:' + c + '/' + c + c, 9]])), 'check:walk.gone/n': 1, 'check:walk.gone/o': 1 } }`); await w.settle(5000); await w.snap('accepted-many-done')
      await w.intercept()
      await w.step('nothing to save it', async () => { await w.open({ p: id }); await w.settle(800); await inside(w, `S.setState({ readOnly: true }); await U.runQa(); await U.acceptProposal('walk'); await U.rejectProposal('walk')`); await w.settle(500); await w.snap('read-only') })
      await w.step('nobody named', async () => {
        const { id: open } = await w.project('Walk Nobody'); await w.open({ p: open }, { local: { 'fontlab:agentOpen': 'true' } }); await w.settle(1000)
        for (const [type, more] of [['agent:start', { goal: 'walk goal', runId: 'walk' }], ['agent:done', {}], ['agent:error', {}], ['project:updated', { rev: 1 }], ['proposal:created', { title: 'Walk shown' }], ['lettering:proposal', { title: 'Walk shown' }]] as [string, object][]) { await w.emit(type, { projectId: open, ...more }); await w.settle(500) }
        await w.snap('nobody')
      })
      await w.step('nothing to complete', async () => {
        await w.open({ p: id }); const show = `(await import('/src/components/Complete.tsx')).openComplete()`
        await inside(w, show); await w.settle(6000); await w.snap('complete-full'); await w.press('Escape')
        const { id: bare } = await w.project('Walk Bare'); await w.put(bare, (p) => ({ ...p, blank: { kept: ['n', 'o', 'H', 'O'] } })); await w.open({ p: bare }); await w.intercept(({ path }) => (path.includes('/complete') ? fail(500) : undefined)); await inside(w, show); await w.settle(2500); await w.snap('complete-refused'); await w.intercept()
      })
      await w.step('the italic of a retouched font', async () => {
        const { id: roman } = await w.project('Walk Leaning'); await w.open({ p: roman, m: 'glyph', g: 'a' }); await w.settle(700)
        for (const g of 'aefg') await inside(w, `S.setState({ glyph: '${g}' }); await new Promise((r) => setTimeout(r, 300)); draw.setGrade('retoque'); draw.selectAll(); draw.nudge({ x: 4, y: 2 }, false)`)
        await w.settle(1500); await inside(w, `(await import('/src/components/Italic.tsx')).goToPair({ kind: 'create', label: 'Walk' })`); await w.settle(1200); await w.snap('italic-of-retouched')
      })
      await w.step('skins with chance', async () => {
        const { id: worn } = await w.project('Walk Worn')
        for (const skin of ['espinas', 'hueso']) { await w.tool(worn, 'set_skin', { id: skin, rationale: 'Walk rationale' }, 'auto'); await w.open({ p: worn }); await w.settle(800); await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.settle(400); await w.snap(`palette-${skin}`); await w.press('Escape'); await inside(w, `(await import('/src/lib/skin.ts')).reroll()`); await w.settle(900); await w.snap(`again-${skin}`) }
      })
      await w.step('at an instance', async () => { await inside(w, `S.setState((s) => ({ location: { ...s.location, wght: 523 } }))`); await w.settle(700); await w.snap('between') })
    },
  },
  {
    id: 'font-faults', lab: 'samples', description: 'What the review and the notices say of fonts the controls do not let a person make: masters that do not match, heights the wrong way round, letters with no width or no numbers, bad names, a letter the skin cannot dress, three axes; and of the same fonts mended', how: 'fonts put in the page store, the fault first and then mended', timeout: 700_000,
    run: async (w) => {
      const drawn = (d: (i: number) => string, adv = 500) => `{ drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m, i) => [m.id, { d: ${JSON.stringify([0, 1, 2].map(d))}[i], adv: ${adv} }])) } }`
      const every = (params: string) => `{ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, ${params} } })) }`
      const BOX = 'M50 0L450 0L450 700L50 700Z', faults: [string, string][] = [
        ['one-terminal', first(`terminal: p.masters[0].params.terminal === 'round' ? 'flat' : 'round'`)], ['descender', every('descender: 20')], ['heights', every('xHeight: 720, capHeight: 700')],
        ['structures', letters(`n: ${drawn((i) => (i ? BOX : 'M50 0L450 0L250 700Z'))}`)], ['no width', letters(`n: ${drawn(() => BOX, 0)}`)], ['no numbers', letters(`n: ${drawn(() => 'M50 0L450 0LNaN 700Z')}`)],
        ['zero like O', letters(`O: ${drawn(() => BOX)}, zero: ${drawn(() => BOX)}`)], ['names', `{ ...p, extra: [{ name: 'a' }, { name: 'Walk Bad' }] }`],
        ['letters missing', `{ ...p, charset: ['n', 'o'] }`], ['three axes', `{ ...p, axes: [...p.axes, { tag: 'WALK', name: 'Walk', min: 0, default: 0, max: 1 }, { tag: 'WALL', name: 'Wall', min: 0, default: 0, max: 1 }] }`],
        ['undressed', `{ ...p, skin: { id: 'eco', seed: 1, knobs: {} }, glyphEdits: { n: ${drawn(() => box(500))}, o: ${drawn(() => 'M0 0L99999 0L99999 99999Z')} } }`],
      ]
      const show = async (name: string) => { await w.settle(6500); await w.evaluate(`document.querySelectorAll('details:not([open])').forEach((d) => { d.open = true })`); await w.settle(400); await w.snap(name) }
      for (const [name, fault] of faults) await w.step(name, async () => {
        const { id } = await w.project(`Walk Fault ${name}`), as = (next: string) => inside(w, `S.setState((s) => ({ project: ((p) => (${next}))(s.project) }))`), at = name.replace(/ /g, '-')
        await w.open({ p: id, m: 'release' }); await w.settle(3000); await w.intercept((r) => (r.method === 'PUT' ? 'hold' : undefined))
        await as(`(window.__was = p, ${fault})`); await show(at)
        await inside(w, `(S.setState((s) => ({ mode: 'glyph', glyph: 'n' })))`); await w.settle(5000); await w.snap(`${at}-letter`)
        await w.intercept()
      })
      await w.step('mended', async () => {
        const { id } = await w.project('Walk Mended')
        for (const [name, fault] of faults.slice(0, 6)) await w.step(`mend ${name}`, async () => {
          const p = await w.api('GET', `/api/projects/${id}`), spoiled = new Function('p', 'window', `return (${fault})`)(p, {})
          await w.open({ p: id, m: 'release' }); await w.settle(1500); await w.intercept((r) => (r.method === 'PUT' ? 'hold' : r.method === 'GET' && r.path === `/api/projects/${id}` ? { status: 200, body: spoiled } : undefined))
          await w.reload(); await w.settle(5000); await w.snap(`mend-${name.replace(/ /g, '-')}-before`)
          await inside(w, `S.setState({ project: ${JSON.stringify(p)} })`); await show(`mend-${name.replace(/ /g, '-')}`); await w.intercept()
        })
      })
      await w.step('between instances of two axes', async () => { await w.open({ p: 'espina' }); await w.settle(2500); await inside(w, `S.setState((s) => ({ location: { ...s.location, wght: 433, GROW: 0.37 } }))`); await w.settle(800); await w.snap('interpolated') })
    },
  },
  {
    id: 'last-corners', lab: 'samples', description: 'The note a roman H starts with, a proposal that no longer fits, a deletion during a release, an italic that blocks the pair, a knob that does not reach an outline, moved nodes put back, a side of the outline pulled, the reasons of a litter on its card, retouches proposed, knobs over a letter with its own', how: 'fonts and proposals through the API, some changes in the page store', timeout: 600_000,
    run: async (w) => {
      const outline = (p: any, d = 'M50 0L450 0L450 500L50 500Z') => ({ kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d, adv: 500 }])) }), pane = { local: { 'fontlab:agentOpen': 'true' } }
      await w.step('note of the roman', async () => { const { id } = await w.project('Walk Roman', 'romana'); await w.open({ p: id, m: 'glyph', g: 'H' }); await w.settle(900); await w.snap('roman-note') })
      await w.step('no longer fits', async () => {
        const { id } = await w.project('Walk Unfit'); await w.tool(id, 'set_skin', { id: 'eco', rationale: 'Walk rationale' }, 'auto')
        const { proposals: _, ...made } = await w.propose(id, 'Walk retune', { skin: { id: 'eco', seed: 7, retune: true } })
        await w.put(id, ({ skin: _s, ...p }) => p); await w.open({ p: id }, pane); await w.wait(PROP); await w.settle(1500); await w.snap('unfit')
        await inside(w, `await U.acceptProposal(${JSON.stringify(made.id)})`); await w.settle(700); await w.snap('unfit-accepted')
      })
      await w.step('deleted during a release', async () => {
        const { id } = await w.project('Walk Busy'); await w.open({ p: id }); const going = w.api('POST', `/api/projects/${id}/release`).catch(() => {})
        await w.settle(300); await inside(w, `(await import('/src/components/Trash.tsx')).askDelete({ id: '${id}', family: 'Walk Busy' })`); await w.wait('dialog.trash'); await w.settle(400); await w.click('dialog.trash .btn', -1); await w.settle(700); await w.snap('busy'); await Promise.race([going, Bun.sleep(60_000)])
      })
      await w.step('blocked by the italic', async () => {
        const { id } = await w.project('Walk Blocked'), italic = await w.api('POST', `/api/projects/${id}/italic`)
        await w.put(italic.id, (p) => ({ ...p, glyphEdits: { ...p.glyphEdits, n: { drawing: outline(p, '') } } })); await w.open({ p: id, m: 'release' }); await w.settle(1500)
        await w.click('.card .card-h .btn.primary', 1); await w.settle(4000); await w.snap('blocked')
      })
      const { id } = await w.project('Walk Last')
      await w.put(id, (p) => ({ ...p, glyphEdits: { n: { drawing: outline(p), paramDeltas: { width: 0.1, contrast: 0.1 } }, o: { nudges: [{ s: 0, n: 0, dx: 6, dy: 0 }] }, e: { paramDeltas: { weight: 60 } } } })).catch(async () => w.put(id, (p) => ({ ...p, glyphEdits: { n: { drawing: outline(p), paramDeltas: { width: 0.1, contrast: 0.1 } }, e: { paramDeltas: { weight: 60 } } } })))
      await w.step('out of reach', async () => { await w.open({ p: id, m: 'glyph', g: 'n' }); await w.settle(900); await w.snap('out-of-reach') })
      await w.step('all weights', async () => { await w.click('.inspector .seg button, aside .seg button', -1); await w.settle(500); await w.snap('all-weights') })
      await w.step('nodes back', async () => { await w.open({ p: id, m: 'glyph', g: 'o' }); await w.settle(900); await w.snap('nodes'); await inside(w, `S.getState().setGlyphEdit?.('o', (e) => e)`); const at = await w.evaluate<number>(`[...document.querySelectorAll('.inspector .prow > .btn.sm, aside .prow > .btn.sm')].length`); if (at) await w.click('.inspector .prow > .btn.sm, aside .prow > .btn.sm', 0); await w.settle(400); await w.press('z', { ctrl: true }); await w.settle(500); await w.snap('nodes-undone') })
      await w.step('knobs over a letter with its own', async () => { await inside(w, `const m = S.getState().project.masters; S.getState().edit('Walk', (p) => ({ ...p, masters: p.masters.map((x, i) => (i === m.length - 1 ? { ...x, params: { ...x.params, weight: 215 } } : x)) }))`); await w.settle(600); await w.snap('own-out-of-range') })
      await w.step('retouch proposed', async () => {
        const { id: worn } = await w.project('Walk Retouch'); await w.open({ p: worn, m: 'glyph', g: 'a' }); await w.settle(800)
        await inside(w, `draw.setGrade('retoque'); draw.selectAll(); draw.nudge({ x: 6, y: 4 }, false)`); await w.settle(2500)
        const { glyphEdits } = await w.api('GET', `/api/projects/${worn}`); await w.put(worn, (p) => ({ ...p, glyphEdits: {} }))
        await w.propose(worn, 'Walk retouch', { glyphEdits }); await w.open({ p: worn }, pane); await w.wait(PROP); await w.settle(4000); await w.snap('retouch-card')
      })
      await w.step('a skin that cannot dress a letter', async () => {
        const { id: worn } = await w.project('Walk Undressed'); await w.open({ p: worn, m: 'glyph', g: 'n' }); await w.settle(900); await w.intercept((r) => (r.method === 'PUT' ? 'hold' : undefined))
        const saw = `M0 0${Array.from({ length: 700 }, (_, i) => `L${10 + (i % 350)} ${(i % 2 ? 700 : 20) - (i % 7)}`).join('')}Z`
        for (const skin of ['espinas', 'cortes', 'hueso', 'facetas', 'eco']) await w.step(`skin ${skin}`, async () => {
          await inside(w, `S.setState((s) => ({ glyph: 'n', project: { ...s.project, skin: { id: '${skin}', seed: 1, knobs: {} }, glyphEdits: { n: ${JSON.stringify({ drawing: { kind: 'outline', masters: {} } })} } } })); S.setState((s) => ({ project: { ...s.project, glyphEdits: { n: { drawing: { kind: 'outline', masters: Object.fromEntries(s.project.masters.map((m) => [m.id, { d: ${JSON.stringify(saw)}, adv: 500 }])) } } } } }))`)
          await w.settle(6000); await w.snap(`undressed-${skin}`); await inside(w, `S.setState({ mode: 'release' })`); await w.settle(7000); await w.evaluate(`document.querySelectorAll('details:not([open])').forEach((d) => { d.open = true })`); await w.settle(300); await w.snap(`undressed-${skin}-review`); await inside(w, `S.setState({ mode: 'glyph' })`)
        })
        await w.intercept()
      })
      await w.step('the reasons of a litter', async () => {
        const { id: bredFont } = await w.project('Walk Card'); await w.open({ p: bredFont, m: 'variations' }, pane); await w.settle(800); await w.press('c'); await w.wait('.cr-tile', 60_000); await bred(w)
        for (const n of [0, 6]) { await w.click('.cr-locks button', n); await w.settle(300) }
        await bred(w); await w.click('.cr-tile', 2); await w.settle(400); await w.click('.subbar + .subbar .btn, .subbar .btn.primary ~ .btn', 1); await w.settle(3000); await w.snap('litter-card')
      })
      await w.step('the first letters', async () => {
        const { id: bare } = await w.project('Walk First', 'lienzo'); await w.put(bare, (p) => ({ ...p, glyphEdits: { n: { drawing: outline(p) } } })); await w.open({ p: bare }); await w.settle(800); await inside(w, `(await import('/src/components/Complete.tsx')).openComplete()`); await w.settle(5000); await w.snap('first-letters')
      })
      await w.step('a static skin on one half', async () => {
        const { id: roman } = await w.project('Walk Halves'); await w.api('POST', `/api/projects/${roman}/italic`)
        await w.tool(roman, 'set_skin', { id: 'cortes', rationale: 'Walk rationale' }, 'auto'); await w.open({ p: roman, m: 'release' }); await w.settle(3000); await w.snap('halves')
      })
      await w.step('to be tied', async () => {
        const { id: roman } = await w.project('Walk Tied'), italic = await w.api('POST', `/api/projects/${roman}/italic`); await w.open({ p: roman }); await w.settle(600)
        await inside(w, `S.setState((s) => ({ projects: s.projects.map(({ pair, ...x }) => x) }))`); await w.settle(300); await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.settle(400); await w.snap(`tied-${italic.id ? 'palette' : ''}`)
      })
    },
  },
]
