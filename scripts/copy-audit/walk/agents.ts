/** Proposals, agents, the review and the release. */
import { listen, overheard } from './qa'
import type { State, Walk } from './driver'
import { FAILURE, outline } from './fixtures'
import { dressed } from './projects'

import { fail, MODES } from './shell'

const AGENTS = { local: { 'fontlab:agentOpen': 'true' } }
const PROP = '.agent-pane article.prop', act = (n: number) => `${PROP} .prop-actions .btn:nth-of-type(${n})`
const ROLES = [['art-director', 'Art director'], ['qa', 'QA auditor']].map(([id, label]) => ({ id, label }))
const unfold = async (w: Walk, within = 'body') => { await w.evaluate(`document.querySelectorAll('${within} details:not([open])').forEach((d) => { d.open = true })`); await w.settle(400) }
const raise = (p: any, change: (m: any, i: number) => object) => p.masters.map((m: any, i: number) => ({ ...m, params: { ...m.params, ...change(m, i) } }))
const agentUp = ({ path }: { path: string }) => (path.startsWith('/api/agent/status') ? { status: 200, body: { available: true, provider: 'walk', model: 'walk-model', roles: ROLES } } : undefined)

const reviewed = async (w: Walk) => { await w.settle(1200); await w.page.waitFor(`document.querySelector('.review') && !document.querySelector('.review .skel')`, { timeout: 90_000 }); await w.settle(400); await unfold(w) }
/** The two buttons of Release: 0 runs the QA, 1 builds. */
const buttons = (w: Walk) => ({ main: (n: number) => w.click('.card .card-h .btn.primary', n), done: (n: number) => w.page.waitFor(`document.querySelectorAll('.card .card-h .btn.primary')[${n}]?.disabled === false`, { timeout: 100_000 }) })

export const agents: State[] = [
  {
    id: 'proposals', lab: 'samples', description: 'Proposal cards: every kind of change, none, more than eight, letters before and after, on the canvas, effects, accepted, rejected, refused, resolved list', how: 'proposals through the API, agents panel', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Proposals'); await dressed(w, id)
      const p = await w.api('GET', `/api/projects/${id}`), first = p.masters[0].id
      const letters = Object.fromEntries('abcdefgk'.split('').map((g) => [g, { drawing: outline(p.masters) }]))
      const made: [string, object][] = [
        ['Walk knobs', { masters: [{ id: first, params: { contrast: 0.4, weight: 60 } }] }], ['Walk letters', { glyphEdits: letters }],
        ['Walk deltas', { glyphEdits: { x: { lsb: 12, rsb: -8, note: 'walk note', paramDeltas: { weight: 6 } }, y: { nudges: [{ stroke: 0, node: 0, dx: 4, dy: 4 }] } } }],
        ['Walk kerning', { kerning: { auto: false, strength: 1.4, manual: Object.fromEntries('a c d e g o q s t v w y'.split(' ').map((g) => [`T ${g}`, -30])) } }],
        ['Walk metadata', { meta: { family: 'Walk Proposed', version: '1.002', license: 'Walk designer' }, brief: { intent: 'experimental', goal: 'walk goal' }, features: { liga: false } }],
        ['Walk skin', { skin: { id: 'eco', seed: 2, knobs: {} } }], ['Walk nothing', { masters: [] }],
      ]
      const ids = [] as string[]
      for (const [title, patch] of made) await w.step(title, async () => { ids.push((await w.propose(id, title, patch)).id) })
      for (const [tool, input] of [['add_glyph', { name: 'a.ss01', rationale: 'Walk rationale' }], ['restore', { rev: 1, rationale: 'Walk rationale' }], ['set_skin', { id: 'hueso', rationale: 'Walk rationale' }]] as const) await w.step(tool, () => w.tool(id, tool, input))
      await w.open({ p: id }, AGENTS); await w.wait(PROP); await w.settle(1000); await w.snap('comparing'); await w.settle(6000); await w.snap('cards')
      for (let i = 0; i < (await w.count(PROP)); i++) await w.step(`card ${i}`, async () => {
        const see = `${PROP}:nth-of-type(${i + 1}) .prop-actions .btn`
        if (!(await w.tryClick(see, 0))) return
        await w.settle(900); await w.snap(`see${i}`); await w.click(see, 0)
      })
      await w.step('effects', async () => { await w.tryClick('.effects .btn', 0) })
      await w.step('letter on the canvas', async () => { await w.click('.prop-letters button', 0); await w.settle(1200); await w.snap('letter'); await w.tryClick('.proposal-flag .btn', 0) })
      await w.intercept(({ path }) => (/accept|reject/.test(path) ? fail(500) : undefined)); await w.click(act(1).replace(/:nth.*$/, ''), 2); await w.settle(500); await w.click(act(1).replace(/:nth.*$/, ''), 1); await w.settle(500); await w.snap('refused'); await w.intercept()
      for (const n of [2, 1, 2, 2]) await w.step(`resolve ${n}`, async () => { await w.click(`${PROP} .prop-actions .btn`, n); await w.settle(1500) })
      await w.step('gone meanwhile', async () => { const left = await w.api<any[]>('GET', `/api/projects/${id}/proposals`); const open = left.find((x) => x.status === 'pending'); if (open) { await w.intercept(({ path }) => (path.includes('/accept') ? fail(409) : undefined)); await w.click(`${PROP} .prop-actions .btn`, 2); await w.settle(700); await w.intercept() } })
      await w.click('.agent-pane .btn[aria-expanded]'); await w.settle(500); await w.snap('resolved')
      await w.click('.agent-pane .panel-h .btn.icon'); await w.settle(300); await w.snap('strip')
    },
  },
  {
    id: 'proposal-arrives', lab: 'samples', description: 'A proposal comes in, by the event stream, with the panel closed and another mode open; the canvas flag, accepted from it, rejected from it', how: 'API call while the dashboard is open',
    run: async (w) => {
      const { id } = await w.project('Walk Arrives'), p = await w.api('GET', `/api/projects/${id}`), knob = (v: number) => ({ masters: [{ id: p.masters[0].id, params: { contrast: v } }] })
      await w.open({ p: id })
      for (const [i, v] of [0.3, 0.35].entries()) {
        await w.propose(id, `Walk arrives ${i}`, knob(v)); await w.settle(1500); await w.snap(`arrived${i}`)
        await w.step(`flag ${i}`, async () => { if (!(await w.has(PROP))) await w.press('j', { ctrl: true }); await w.wait(PROP); await w.click(`${PROP} .prop-actions .btn`, 0); await w.settle(700); await w.snap(`flag${i}`); await w.click('.proposal-flag .btn', i ? 0 : 1); await w.settle(1200) })
      }
    },
  },
  {
    id: 'agents-no-key', lab: 'samples', description: 'Agents panel with no provider key and nothing proposed; the run the server refuses', how: 'agents panel; POST run straight to the API',
    run: async (w) => {
      const { id } = await w.project('Walk Quiet')
      await w.open({ p: id }, AGENTS); await w.settle(800); await w.snap()
      await w.tryClick('.mcp .btn', 0); await w.settle(300)
      await w.intercept(({ path }) => (path.startsWith('/api/agent/status') ? fail(500) : undefined)); await w.reload(); await w.settle(800); await w.snap('unknown')
    },
  },
  {
    id: 'agents-running', lab: 'samples', description: 'Agents panel with a provider: roles, modes, a run with its events, stopped, failed, refused; the log cleared', how: 'the status is answered by the walk and the events of a run are played', timeout: 240_000,
    run: async (w) => {
      const { id } = await w.project('Walk Agents')
      const real = await w.api<any>('GET', '/api/agent/status'), roles = real.roles?.length ? real.roles : ROLES
      const up = (r: { method: string; path: string }) => (r.path.startsWith('/api/agent/status') ? { status: 200, body: { ...real, available: true, provider: 'walk', model: 'walk-model', roles } } : r.path.endsWith('/stop') ? { status: 200, body: {} } : r.path === '/api/agent/run' ? { status: 202, body: { runId: 'walk-run', role: roles[0].id } } : undefined)
      await w.intercept(up); await w.open({ p: id }, AGENTS); await w.settle(800); await w.snap('ready')
      for (const o of await w.options('.run-box select')) { await w.fill('.run-box select', o); await w.settle(150); await w.snap(`role-${o}`) }
      for (const i of [1, 0]) await w.click('.run-box .seg button', i)
      await w.fill('.run-box textarea', 'walk goal'); await w.click('.run-box .btn.agent'); await w.settle(400)
      const say = (type: string, data: object = {}) => w.emit(`agent:${type}`, { projectId: id, runId: 'walk-run', role: roles[0].id, goal: 'walk goal', ...data })
      await say('start'); await say('text', { text: 'walk note' })
      for (const t of await w.api<any[]>('GET', '/api/tools').then((x: any) => x.tools ?? x)) await say('tool', { tool: t.name, input: {} })
      await say('tool_result', { tool: 'get_project', ok: true, summary: 'walk note' }); await say('tool_result', { tool: 'propose_params', ok: false, error: FAILURE }); await w.snap('running')
      await w.step('stop', () => w.click('.run-box .btn:not(.agent)', -1)); await say('stopped'); await w.settle(300); await w.snap('stopped')
      await say('start'); await say('error', { error: FAILURE }); await w.snap('failed'); await say('start'); await say('done', { summary: 'walk note', proposals: 1 }); await w.snap('done')
      await w.intercept((r) => (r.path === '/api/agent/run' ? fail(500) : up(r))); await w.fill('.run-box textarea', 'walk goal'); await w.tryClick('.run-box .btn.agent'); await w.settle(500); await w.snap('refused')
      await w.press('k', { ctrl: true }); await w.wait('.palette'); await w.snap('palette'); await w.fill('.palette input', 'walk goal'); await w.snap('palette-goal'); await w.press('Escape')
      await w.step('clear', () => w.click('.agent-pane .panel-h .btn.sm.ghost', -1))
    },
  },
  {
    id: 'judge', lab: 'samples', description: 'What got worse and better: remarks on letters, wanted so, warned again, pinned, let go; compared without success', how: 'saved copy as reference, then knobs that spoil and mend', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Judge')
      await w.open({ p: id, m: 'glyph', g: 'o' }); await w.settle(1500)
      const spoil = async (set: Record<string, number>) => { for (const [k, v] of Object.entries(set)) await w.step(k, () => w.slide(`#p-${k}`, v)); await w.settle(7000) }
      const all = '.insp-head .seg button'; await w.click(all, (await w.count(all)) - 1)
      for (const [i, set] of ([{ xHeight: 380, width: 0.6 }, { overshoot: 0 }, { contrast: 0.9, joinThin: 0.1 }, { spacing: 0.3 }] as Record<string, number>[]).entries()) await w.step(`spoil ${i}`, async () => {
        await spoil(set)
        for (const g of ['o', 'n', 'l', 'a', 'e', 'c']) { await w.evaluate(`[...document.querySelectorAll('.gcell')].find((e) => e.querySelector('.gname')?.textContent === '${g}')?.click()`); await w.settle(400) }
        await w.snap(`note${i}`)
        await w.evaluate('document.activeElement?.blur()'); await w.page.press(MODES.release); await w.settle(5000); await unfold(w); await w.snap(`review${i}`)
        await w.evaluate('document.activeElement?.blur()'); await w.page.press(MODES.glyph); await w.settle(400)
      })
      await w.step('the note', async () => {
        await w.evaluate(`document.querySelector('.rail .gcell:has(.notice)')?.click()`); await w.settle(800); await w.snap('note')
        if (await w.has('.pager')) { await w.click('.pager .btn', 1); await w.click('.pager .btn', 0) }
        await w.click('.note-a > .btn'); await w.settle(1500); await w.snap('wanted'); await w.tryClick('.note-a > .btn'); await w.settle(800)
      })
      await w.page.press(MODES.release); await w.settle(5000); await unfold(w)
      for (let i = 0; i < 6 && (await w.has('.review .fix-row .btn, .review .issue > .btn, .review .issue .btn.ghost')); i++) await w.step(`want ${i}`, async () => { await w.click('.review .issue .btn.ghost[title]', 0); await w.settle(900) })
      await unfold(w); await w.snap('kept')
      await w.step('pin', async () => { await w.click('.review .against .btn', -1); await w.settle(2000); await w.snap('pinned'); await w.click('.toast .btn', 0); await w.settle(800) })
      await w.step('pin again', async () => { await w.click('.review .against .btn', -1); await w.settle(2000); await w.click('.review .against .btn', 0); await w.settle(1500); await w.snap('let-go') })
      await w.step('mend', async () => { await w.evaluate('document.activeElement?.blur()'); await w.page.press(MODES.glyph); await spoil({ xHeight: 520, overshoot: 0.014, contrast: 0.1 }); await w.page.press(MODES.release); await w.settle(5000); await unfold(w); await w.snap('mended') })
    },
  },
  {
    id: 'judge-family', lab: 'samples', description: 'What the family loses and gets back: heights that cross, weights that come together, letters without a drawing, counters that open, an even grey', how: 'saves that spoil the family and saves that mend it, compared since a point fixed between them', timeout: 400_000,
    run: async (w) => {
      const { id } = await w.project('Walk Family'), first = structuredClone((await w.api('GET', `/api/projects/${id}`)).masters)
      const back = (p: any, over: object = {}) => ({ ...p, masters: structuredClone(first).map((m: any) => ({ ...m, params: { ...m.params, ...over } })), glyphEdits: {} })
      const spoiled: [string, (p: any) => any][] = [
        ['ascenders', (p) => back(p, { ascender: 640, capHeight: 780 })], ['heights', (p) => back(p, { xHeight: 640, capHeight: 560 })], ['weights', (p) => { const q = back(p); q.masters.forEach((m: any) => { m.params = { ...first[1].params } }); return q }],
        ['void', (p) => ({ ...back(p), glyphEdits: Object.fromEntries([...'nhe'].map((g) => [g, { drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: '', adv: 340 }])) } }])) })],
        ['closed', (p) => back(p, { contrast: 0.9, joinThin: 0.1, weight: 170, width: 0.75 })], ['one', (p) => ({ ...back(p), glyphEdits: { e: { paramDeltas: { weight: 60 } } } })],
      ]
      const look = async (name: string) => { await w.settle(6500); await unfold(w); await w.snap(name) }
      for (const [name, change] of spoiled) await w.step(name, async () => {
        await w.put(id, (p) => back(p)); await w.open({ p: id, m: 'release' }); await w.settle(3500)
        await w.put(id, change); await look(`${name}-worse`)
        for (const g of (name === 'one' ? ['e'] : [])) { await w.evaluate(`[...document.querySelectorAll('.gcell')].find((e) => e.querySelector('.gname')?.textContent === '${g}')?.click()`); await w.settle(500) }
        await w.open({ p: id, m: 'release' }); await w.settle(3500); await w.put(id, (p) => back(p)); await look(`${name}-better`)
      })
      await w.propose(id, 'Walk shown', { masters: [{ id: first[0].id, params: { contrast: 0.5 } }] })
      await w.step('review under a proposal', async () => { await w.open({ p: id, m: 'release' }, AGENTS); await w.wait(PROP); await w.click(`${PROP} .prop-actions .btn`, 0); await look('proposal') })
    },
  },
  {
    id: 'judge-breaks', lab: 'samples', description: 'The comparison and the review cannot run; tried again', how: 'the page is opened with workers that fail',
    run: async (w) => {
      const { id } = await w.project('Walk Judge Breaks')
      await w.open({ p: id })
      await w.evaluate(`(() => { const Real = Worker; window.Worker = class { constructor(url, o) { if (!/judge/.test(String(url))) return new Real(url, o); setTimeout(() => this.onerror?.(new ErrorEvent('error', { message: '${FAILURE}', cancelable: true })), 50) } postMessage() { setTimeout(() => this.onerror?.(new ErrorEvent('error', { message: '${FAILURE}', cancelable: true })), 50) } terminate() {} addEventListener() {} removeEventListener() {} } })()`)
      await w.slide('#p-contrast', 0.5); await w.page.press(MODES.release); await w.settle(5000); await w.snap('review')
      await w.step('retry', () => w.click('.judge-failed .btn', 0)); await w.settle(1000)
      await w.evaluate('document.activeElement?.blur()'); await w.page.press(MODES.glyph); await w.settle(2500); await w.snap('note')
    },
  },
  {
    id: 'review', lab: 'samples', description: 'Review of each sample and of fonts with something wrong: empty, experimental, for text, bad metadata, letters missing, extremes', how: 'Release on each project, every row unfolded', timeout: 600_000,
    run: async (w) => {
      const look = (id: string) => w.step(id, async () => { await w.open({ p: id, m: 'release' }); await w.settle(1500); await w.page.waitFor(`document.querySelector('.review') && document.querySelector('.review').getAttribute('aria-busy') !== 'true' && !document.querySelector('.review .skel')`, { timeout: 90_000 }); await unfold(w); for (const more of ['.review .chips .btn.ghost']) await w.tryClick(more); await w.snap(id) })
      for (const p of (await w.api<any[]>('GET', '/api/projects')).filter((x) => !/^walk/.test(x.id))) await look(p.id)
      const make = async (name: string, start: string, change: (p: any) => any) => { const { id } = await w.project(name, start); await w.put(id, change).catch((e) => w.step(`fixture ${name}`, () => Promise.reject(e))); await look(id) }
      await make('Walk R Empty', 'lienzo', (p) => p)
      await make('Walk R Text', 'neutra', (p) => ({ ...p, brief: { ...p.brief, intent: 'texto' }, masters: raise(p, () => ({ contrast: 0.9, joinThin: 0.1, spacing: 0.3 })) }))
      await make('Walk R Experimental', 'neutra', (p) => ({ ...p, brief: { ...p.brief, intent: 'experimental' }, masters: raise(p, () => ({ width: 0.4, spacing: 0.25 })) }))
      await make('Walk R Metadata', 'neutra', (p) => ({ ...p, meta: { ...p.meta, designer: '', license: '', licenseUrl: '', vendor: '', description: '' } }))
      await make('Walk R Same', 'neutra', (p) => ({ ...p, masters: p.masters.map((m: any) => ({ ...m, params: p.masters[0].params })) }))
      await make('Walk R Crossed', 'neutra', (p) => ({ ...p, masters: raise(p, (_, i) => ({ weight: [220, 90, 30][i] ?? 90 })) }))
      await make('Walk R Ascender', 'neutra', (p) => ({ ...p, masters: raise(p, () => ({ ascender: 1070, descender: -380, xHeight: 700 })) }))
      await make('Walk R Drawn', 'neutra', (p) => ({ ...p, glyphEdits: { n: { drawing: outline(p.masters) }, m: { drawing: outline(p.masters) }, l: { drawing: outline(p.masters, [10, 10, 400]) }, i: { drawing: outline(p.masters) }, o: { lsb: 140, rsb: -140 } }, kerning: { ...p.kerning, manual: { 'T o': -400, 'a e': 300 } } }))
      await make('Walk R Blank', 'lienzo', (p) => ({ ...p, blank: { kept: ['n', 'o', 'a', 'H'] }, glyphEdits: { x: { drawing: outline(p.masters) } } }))
      await make('Walk R Extra', 'neutra', (p) => ({ ...p, extra: [{ name: 'a.ss01', category: 'lower' }], glyphEdits: {} }))
      await make('Walk R Osario', 'osario', (p) => p)
      await make('Walk R Heights', 'neutra', (p) => ({ ...p, masters: raise(p, () => ({ ascender: 640, capHeight: 780 })) }))
      await make('Walk R Even', 'neutra', (p) => ({ ...p, masters: raise(p, () => ({ xHeight: 640, capHeight: 560, aperture: 0.2 })) }))
      await make('Walk R Zero', 'neutra', (p) => ({ ...p, meta: { ...p.meta, version: '1.0' }, glyphEdits: { zero: { paramDeltas: { width: 0.3 } } } }))
      await make('Walk R Kerning', 'neutra', (p) => ({ ...p, kerning: { ...p.kerning, manual: { 'zzzz n': -30, 'n zzzz': -30 } } }))
      const crossed = (p: any) => ({ kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: 'M0 0L300 500L0 500L300 0Z', adv: 340 }])) })
      await make('Walk R Lint', 'neutra', (p) => ({ ...p, glyphEdits: Object.fromEntries([...'nmhuosl'].map((g) => [g, { drawing: crossed(p) }])) }))
      await make('Walk R Void', 'neutra', (p) => ({ ...p, glyphEdits: { n: { drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: '', adv: 340 }])) } } } }))
      await make('Walk R Idle', 'lienzo', (p) => ({ ...p, extra: [{ name: 'a.ss01', category: 'lower' }], blank: { kept: ['n'] }, glyphEdits: { 'a.ss01': { drawing: outline(p.masters) } } }))
      const slept = await w.project('Walk R Asleep'); await dressed(w, slept.id); await w.put(slept.id, (p) => ({ ...p, masters: raise(p, () => ({ serif: 'slab', terminal: 'round' })) })).catch(() => {}); await look(slept.id)
      for (const skin of ['hueso', 'cortes']) { const s = await w.project(`Walk R Skin ${skin}`); await w.put(s.id, (p) => ({ ...p, glyphEdits: Object.fromEntries([...'nol'].map((g) => [g, { drawing: outline(p.masters) }])) })); await w.tool(s.id, 'set_skin', { id: skin, rationale: 'Walk rationale' }, 'auto'); await look(s.id) }
    },
  },
  {
    id: 'release-build', lab: 'samples', fresh: true, description: 'A real release and its QA: running, files, css copied, what is out of date after an edit', how: 'Release buttons; needs the Python pipeline', timeout: 600_000,
    run: async (w) => {
      const { id } = await w.project('Walk Release'), { main, done } = buttons(w)
      await w.open({ p: id, m: 'release' }); await w.settle(3000); await w.snap('idle')
      await main(1); await w.snap('building'); await done(1); await w.settle(600); await w.snap('built')
      await w.click('table.files + * .btn, .card-b .btn', -1).catch(() => {}); await w.evaluate(`[...document.querySelectorAll('.card button.btn')].filter((b) => b.closest('.card').querySelector('table.files') && !b.classList.contains('primary'))[0]?.click()`); await w.settle(400)
      await listen(w)
      await main(0); await w.snap('checking'); await done(0)
      await overheard(w)
      await w.settle(600); await unfold(w); await w.snap('checked')
      await w.slide('#p-contrast', 0.25).catch(() => {}); await w.settle(2500); await w.snap('stale')
    },
  },
  {
    id: 'release-pair', lab: 'samples', fresh: true, description: 'The release of an upright with its italic', how: 'Release button; needs the Python pipeline', timeout: 300_000,
    run: async (w) => {
      const { main, done } = buttons(w)
      const pair = await w.project('Walk Release Pair'); await w.api('POST', `/api/projects/${pair.id}/italic`)
      await w.open({ p: pair.id, m: 'release' }); await w.settle(1500); await main(1); await done(1); await w.settle(500); await w.snap('pair')
    },
  },
  {
    id: 'release-canvas', lab: 'samples', fresh: true, description: 'The release of an empty canvas with a few letters, which leaves the rest out, and of one with none, refused', how: 'Release button; needs the Python pipeline', timeout: 300_000,
    run: async (w) => {
      const { main, done } = buttons(w)
      const none = await w.project('Walk Release Nothing', 'lienzo'); await w.open({ p: none.id, m: 'release' }); await w.settle(1500); await main(1); await done(1); await w.settle(400); await w.snap('refused')
      const bare = await w.project('Walk Release Blank', 'lienzo'); await w.put(bare.id, (p) => ({ ...p, blank: { kept: ['n', 'o', 'H', 'O'] } }))
      await w.open({ p: bare.id, m: 'release' }); await w.settle(1500); await main(1); await done(1); await unfold(w); await w.snap('left-out')
    },
  },
  {
    id: 'release-refused', lab: 'samples', fresh: true, description: 'Releases the server refuses: drawings without a contour, an italic with an upright master, a roman with a slanted one; the QA of an italic on its own', how: 'fonts saved with the fault through the API; needs the Python pipeline', timeout: 600_000,
    run: async (w) => {
      const main = async (id: string, n: number, name: string) => { await w.open({ p: id, m: 'release' }); await w.settle(1500); await listen(w); await w.click('.card .card-h .btn.primary', n); await w.page.waitFor(`document.querySelectorAll('.card .card-h .btn.primary')[${n}]?.disabled === false`, { timeout: 100_000 }); await overheard(w); await w.settle(500); await unfold(w); await w.snap(name) }
      const nothing = (p: any) => ({ drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: '', adv: 340 }])) } })
      for (const [name, letters] of [['One', 'n'], ['Two', 'no']]) await w.step(name, async () => { const v = await w.project(`Walk Void ${name}`); await w.put(v.id, (p) => ({ ...p, glyphEdits: Object.fromEntries([...letters].map((g) => [g, nothing(p)])) })); await main(v.id, 1, `void-${letters}`) })
      for (const [name, which, slant] of [['Upright', 1, 0], ['Slanted', 0, 9]] as const) await w.step(name, async () => {
        const roman = await w.project(`Walk ${name}`), italic = await w.api('POST', `/api/projects/${roman.id}/italic`), at = which ? italic.id : roman.id
        await w.put(at, (p) => ({ ...p, masters: raise(p, (m, i) => (i ? {} : { slant })) })); await main(at, 1, name.toLowerCase())
      })
      await w.step('lone italic', async () => { const roman = await w.project('Walk Lone'), italic = await w.api('POST', `/api/projects/${roman.id}/italic`); await w.api('DELETE', `/api/projects/${roman.id}`); await main(italic.id, 0, 'lone') })
    },
  },
  {
    id: 'release-results', lab: 'samples', description: 'QA results of every severity with each known fix, a sanitizer failure, a lone italic, a clean pass; QA and release failed; a skin and its static files', how: 'the answers of QA and release are written by the walk', timeout: 500_000,
    run: async (w) => {
      const { id } = await w.project('Walk Results'), italic = await w.api('POST', `/api/projects/${id}/italic`)
      const ids = ['ital_axis', 'license', 'vendor_id', 'version_format', 'vertical_metrics', 'kern_table', 'whitespace_widths', 'cmap_format', 'contour_count', 'name_entries', 'zzzz']
      const issues = [...ids.map((x) => ({ id: `walk/${x}`, title: 'Walk check', status: 'FAIL', messages: ['walk note'] })), ...['FATAL', 'ERROR', 'WARN', 'INFO', 'SKIP', 'PASS'].map((status) => ({ id: 'walk/zzzz', title: '', status, messages: [] }))]
      const counts = { FATAL: 1, ERROR: 1, FAIL: ids.length, WARN: 1, INFO: 1, SKIP: 1, PASS: 1 }
      const qa = (over: object) => ({ status: 200, body: { ots: [{ file: 'Walk.ttf', pass: true }], fontbakery: [{ group: 'Walk', profile: 'universal', counts: { PASS: 9 }, issues: [] }], ms: 1000, ...over } })
      const run = async (name: string, reply: any, n = 0, p = id) => w.step(name, async () => {
        await w.intercept((r) => agentUp(r) ?? (r.method === 'POST' && /\/(qa|release)$/.test(r.path) ? reply : undefined))
        await w.open({ p, m: 'release' }); await w.settle(1200); await w.click('.card .card-h .btn.primary', n); await w.settle(900); await unfold(w); await w.snap(name)
      })
      await run('failing', qa({ ots: [{ file: 'Walk.ttf', pass: false, message: 'walk note' }], fontbakery: [{ group: 'Walk', profile: 'universal', counts, issues }, { group: 'Walk', profile: 'universal', error: FAILURE, issues: [] }] }))
      await w.step('ask the agent', () => w.click('.issue .btn.ai', 0)); await run('clean', qa({}))
      await run('failed', fail(500)); await run('build-failed', fail(500), 1); await run('offline-build', 'drop', 1)
      const css = '@font-face { font-family: Walk }', files = [{ name: 'Walk.woff2', url: '/files/walk/build/Walk.woff2', kind: 'variable', bytes: 512 }, { name: 'Walk.ttf', url: '/files/walk/build/Walk.ttf', kind: 'static', bytes: 90_000 }]
      const built = (missing: string[]) => ({ status: 200, body: { rev: 1, files, css, specimenUrl: '/files/walk/build/specimen.html', missing, ms: 900 } })
      await run('one-twin', built(['a']), 1); await run('twins', built([...'abcdeñ']), 1); await run('one-missing', built(['7']), 1); await run('missing', built([...'789?']), 1)
      await w.step('copy refused', async () => { await w.evaluate(`Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('walk')) }, configurable: true })`); await w.evaluate(`document.querySelector('pre.css').previousElementSibling.querySelector('button').click()`); await w.settle(400) })
      await run('lone', qa({ note: 'walk note', fontbakery: [{ group: 'Walk', profile: 'universal', counts: { FAIL: 1 }, issues: [issues[0]] }] }), 0, italic.id)
      await w.intercept(); await w.api('DELETE', `/api/projects/${id}`); await w.open({ p: italic.id, m: 'release' }); await w.settle(900); await w.snap('half-binned')
      for (const skin of ['cortes', 'eco', 'espinas', 'facetas', 'hueso']) await w.step(skin, async () => { const s = await w.project(`Walk Static ${skin}`); await w.tool(s.id, 'set_skin', { id: skin, rationale: 'Walk rationale' }, 'auto'); await w.open({ p: s.id, m: 'release' }); await reviewed(w); await w.snap(skin) })
      for (const p of ['espina', 'quebrada']) await w.step(p, async () => { await w.open({ p, m: 'release' }); await reviewed(w); await w.snap(p) })
    },
  },
]
