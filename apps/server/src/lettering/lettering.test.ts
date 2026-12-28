import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { breedLitter, outerLibrary, registerLibrary, type Project } from '@lab/engine'
import {
  LIQUID_START, VARIATION, compose, criaderoProposal, isSafeSvg, liquidBreed, liquidChild, liquidProposal, liquidRoot, liquidSource, liquidStyle, litter, organicChild, organicGenomeBreed, organicProposal, organicRoot,
  organicSource, mergeComposition, renderSvg, rootGenome, tileComposition, type Composition,
} from '@lab/lettering'
import { createApp } from '../app'
import { createLab } from '../lab'
import { rasterWidth } from './raster'
import * as render from './render'
import { LETTERING_TOOL_SPECS } from './specs'

let root: string
let lab: ReturnType<typeof createLab>
let app: ReturnType<typeof createApp>

const req = (path: string, init?: { method?: string; json?: unknown }) =>
  app.request(path, init?.json === undefined ? { method: init?.method } : { method: init.method ?? 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.json) })
const comp = (patch: Partial<Composition> = {}) => ({ schemaVersion: 1, name: 'logo', text: 'nasqa', canvas: { width: 400, height: 240, padding: 0.08 }, ...patch })
const tool = (name: string, input: unknown, mode = 'propose') => req(`/api/tools/${name}`, { json: { projectId: 'demo', input, mode, author: 'agent:test' } })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-lettering-'))
  lab = createLab({ root, allowAuto: true })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})

afterAll(async () => {
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

describe('lettering store', () => {
  test('create, optimistic rev, history', async () => {
    const created = await req('/api/projects/demo/lettering/logo', { method: 'PUT', json: { composition: comp(), message: 'First' } })
    expect(created.status).toBe(200)
    const c: Composition = await created.json()
    expect(c.rev).toBe(1)
    expect(c.style.grow).toBeGreaterThan(0)
    const again = await req('/api/projects/demo/lettering/logo', { method: 'PUT', json: { composition: comp() } })
    expect(again.status).toBe(409)
    expect((await again.json()).rev).toBe(1)
    const next = await req('/api/projects/demo/lettering/logo', { method: 'PUT', json: { composition: { ...c, seed: 9 }, message: 'Reseed' } })
    expect((await next.json()).rev).toBe(2)
    const history = await (await req('/api/projects/demo/lettering/logo/history')).json()
    expect(history.map((h: { rev: number; message: string }) => [h.rev, h.message])).toEqual([[2, 'Reseed'], [1, 'First']])
    expect((await (await req('/api/projects/demo/lettering/logo/history/1')).json()).composition.seed).toBe(1)
    const list = await (await req('/api/projects/demo/lettering')).json()
    expect(list).toEqual([expect.objectContaining({ name: 'logo', text: 'nasqa', rev: 2 })])
  })

  test('liquid species: an older piece keeps its edition through saves and edits, one that turns liquid gets the current start', async () => {
    const get = async (name: string): Promise<Composition> => (await req(`/api/projects/demo/lettering/${name}`)).json()
    const compose = (name: string, patch: object) => tool('compose_lettering', { name, patch, rationale: 'x' }, 'auto')
    const old = { tension: 0.55, tips: 0.89, rhythm: 1 }
    for (const [name, liquid] of [['antigua', old], ['sin-seccion', undefined]] as const) {
      await req(`/api/projects/demo/lettering/${name}`, { method: 'PUT', json: { composition: comp({ name, source: { kind: 'liquid' }, liquid } as never) } })
      const first = liquidStyle((await get(name)).liquid)
      expect(first).toEqual(liquidStyle(liquid))
      expect((await compose(name, { seed: 5, source: { kind: 'liquid' }, finish: { intensity: 0.4 } })).status).toBe(200)
      const edited = await get(name)
      expect(edited.seed).toBe(5)
      expect(liquidStyle(edited.liquid)).toEqual(first)
      await req(`/api/projects/demo/lettering/${name}`, { method: 'PUT', json: { composition: { ...edited, text: 'sol' } } })
      expect(liquidStyle((await get(name)).liquid)).toEqual(first)
    }
    await req('/api/projects/demo/lettering/pincel', { method: 'PUT', json: { composition: comp({ name: 'pincel' }) } })
    expect((await compose('pincel', { source: { kind: 'liquid' } })).status).toBe(200)
    expect((await get('pincel')).liquid).toEqual(LIQUID_START)
    expect((await compose('nueva', { text: 'sol', source: { kind: 'liquid' }, liquid: { tips: 1 } })).status).toBe(200)
    expect((await get('nueva')).liquid).toEqual({ ...LIQUID_START, tips: 1 })
  })

  test('liquid print knobs: an older piece is never given them, a new or switched one is', async () => {
    const get = async (name: string): Promise<Composition> => (await req(`/api/projects/demo/lettering/${name}`)).json()
    const knobs = (c: Composition) => [c.finish.blacks, c.finish.dryness, c.finish.variation]
    const none = [undefined, undefined, undefined]
    await req('/api/projects/demo/lettering/viejo', { method: 'PUT', json: { composition: comp({ name: 'viejo', finish: { kind: 'liquid', fusion: 0.4 } as never }) } })
    expect(knobs(await get('viejo'))).toEqual(none)
    expect((await tool('compose_lettering', { name: 'viejo', patch: { seed: 5, finish: { inflate: 0.5 } }, rationale: 'x' }, 'auto')).status).toBe(200)
    expect((await get('viejo')).finish.inflate).toBe(0.5)
    expect(knobs(await get('viejo'))).toEqual(none)
    expect((await tool('compose_lettering', { name: 'nuevo', patch: { text: 'a', canvas: { width: 300, height: 200 }, finish: { kind: 'liquid', dryness: 0.1 } }, rationale: 'x' }, 'auto')).status).toBe(200)
    expect(knobs(await get('nuevo'))).toEqual([0.75, 0.1, 0.5])
  })

  test('validation: caps, names, mismatched URL, unknown project', async () => {
    const put = (name: string, composition: unknown) => req(`/api/projects/demo/lettering/${name}`, { method: 'PUT', json: { composition } })
    expect((await put('long', comp({ name: 'long', text: 'x'.repeat(41) }))).status).toBe(400)
    expect((await put('big', comp({ name: 'big', canvas: { width: 5000, height: 100, padding: 0 } }))).status).toBe(400)
    expect((await put('render', comp({ name: 'render' }))).status).toBe(400)
    expect((await put('other', comp())).status).toBe(400)
    expect((await req('/api/projects/demo/lettering/..%2F..%2Fetc')).status).toBe(400)
    expect((await req('/api/projects/nope/lettering')).status).toBe(404)
    expect((await req('/api/projects/demo/lettering/missing')).status).toBe(404)
    const huge = await req('/api/projects/demo/lettering/render', { json: { composition: comp(), pad: 'x'.repeat(300_000) } })
    expect(huge.status).toBe(400)
  })
})

describe('from piece to typeface', () => {
  const convert = (family: string, patch: object) => req('/api/projects/from-piece', { json: { family, composition: comp(patch) } })

  test('a sound piece becomes its own project; the piece and its project stay as they were', async () => {
    const before = await (await req('/api/projects/demo')).text()
    const res = await convert('Mercurio', { source: { kind: 'liquid' }, liquid: LIQUID_START } as never), p = (await res.json()) as Project
    expect([res.status, p.id, p.library, p.masters.length]).toEqual([201, 'mercurio', 'liquid', 1])
    expect(await (await req('/api/projects/demo')).text()).toBe(before)
    const png = await req('/api/projects/mercurio/render.png?text=ni&size=32')
    expect(png.status).toBe(200)
  })

  test('letters that cannot be a typeface yet are refused with the reason', async () => {
    const old = await convert('Vieja', { source: { kind: 'liquid' }, liquid: { edition: 2 } } as never)
    expect([old.status, ((await old.json()) as { error: string }).error]).toEqual([422, expect.stringContaining('ñ')])
    const brush = await convert('Pincel', { source: { kind: 'organic' } } as never)
    expect([brush.status, ((await brush.json()) as { error: string }).error]).toEqual([422, expect.stringContaining('Espina')])
    expect((await convert('', { source: { kind: 'liquid' }, liquid: LIQUID_START } as never)).status).toBe(400)
  })

  test('a name already taken, even twice at once, never touches the project that has it', async () => {
    const file = Bun.file(join(lab.store.dir('demo'), 'project.json')), before = await file.text()
    const made = await Promise.all([0, 1].map(async () => ((await (await convert('Demo', { source: { kind: 'liquid' }, liquid: LIQUID_START } as never)).json()) as Project).id))
    expect(made.sort()).toEqual(['demo-2', 'demo-3'])
    expect(await file.text()).toBe(before)
    expect((await convert('¡!', { source: { kind: 'liquid' }, liquid: LIQUID_START } as never)).status).toBe(400)
  })

  test('a family that owes characters is not released', async () => {
    const whole = outerLibrary('liquid')!, p = (await (await convert('Incompleta', { source: { kind: 'liquid' }, liquid: LIQUID_START } as never)).json()) as Project
    registerLibrary('liquid', { ...whole, glyphs: () => whole.glyphs().filter((g) => g.unicode !== 0xf1) })
    try {
      const res = await req(`/api/projects/${p.id}/release`, { method: 'POST', json: {} })
      expect([res.status, ((await res.json()) as { error: string }).error]).toEqual([409, 'Release bloqueado: faltan 1 letras por dibujar (ñ)'])
    } finally {
      registerLibrary('liquid', whole)
    }
  })

  test('a family can start in Osario, drawn whole by the server', async () => {
    const res = await req('/api/projects', { json: { family: 'Osario', start: 'osario', brief: { purpose: 'Carteles' } } }), p = (await res.json()) as Project
    expect([res.status, p.library, p.masters.length, p.brief.purpose]).toEqual([201, 'osario', 1, 'Carteles'])
    expect((await req('/api/projects/osario/render.png?text=ni&size=32')).status).toBe(200)
    expect((await req('/api/projects', { json: { family: 'X', start: 'nada' } })).status).toBe(400)
    expect(((await (await req('/api/starts')).json()) as { id: string }[]).map((s) => s.id)).toContain('osario')
    expect((await req('/api/starts/osario/render.png?text=ni')).status).toBe(200)
  })

  test('a glyph edit that would change nothing says so', async () => {
    const edit = async (project: string, edit: object) => ((await (await req('/api/tools/set_glyph_edit', { json: { projectId: project, mode: 'propose', author: 'agent:test', input: { glyph: 'n', edit, rationale: 'prueba' } } })).json()) as { text: string }).text
    const { id } = (await (await req('/api/projects', { json: { family: 'Aviso', start: 'osario', author: 'agent:test' } })).json()) as Project
    expect(((await (await req(`/api/projects/${id}/history`)).json()) as { author: string }[]).map((h) => h.author)).toEqual(['agent:test'])
    expect(await edit(id, { paramDeltas: { stress: 5, weight: 4 }, nudges: [{ stroke: 0, node: 0, dx: 5, dy: 0 }] })).toContain('no visible effect on this project (library osario): paramDeltas.stress, nudges.')
    expect(await edit('demo', { paramDeltas: { weight: 4 } })).not.toContain('Warning')
  })

  test('a project cannot be saved with a library nobody draws', async () => {
    const p = (await (await req('/api/projects/demo')).json()) as Project
    const res = await req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, library: 'nada' } } })
    expect(res.status).toBe(400)
  })
})

describe('lettering render', () => {
  test('draft → sanitized SVG, PNG and PDF', async () => {
    const svg = await req('/api/projects/demo/lettering/render', { json: { composition: comp(), format: 'svg' } })
    expect(svg.headers.get('content-type')).toBe('image/svg+xml')
    expect(isSafeSvg(await svg.text(), { picture: true })).toBe(true)
    const png = await req('/api/projects/demo/lettering/render', { json: { name: 'logo', format: 'png', width: 200 } })
    expect(png.status).toBe(200)
    expect([...new Uint8Array(await png.arrayBuffer()).slice(1, 4)]).toEqual([80, 78, 71])
    const pdf = await req('/api/projects/demo/lettering/render', { json: { composition: comp({ finish: { kind: 'mono' } as never }), format: 'pdf', width: 120 } })
    expect(new TextDecoder().decode((await pdf.arrayBuffer()).slice(0, 5))).toBe('%PDF-')
  })

  test('Plata and Cromo hold the same shaded picture in PNG, SVG and PDF', async () => {
    const out = async (format: string) => new Uint8Array(await (await req('/api/projects/demo/lettering/render', { json: { composition: comp({ text: 'a<b', finish: { kind: 'chrome' } as never }), format, width: 4000 } })).arrayBuffer())
    const [png, svg, pdf] = await Promise.all([out('png'), out('svg'), out('pdf')])
    const text = new TextDecoder().decode(svg)
    expect(text).toContain('<title>a&lt;b</title>')
    expect(Buffer.from(text.match(/base64,([^"]+)/)![1], 'base64').equals(Buffer.from(png))).toBe(true)
    expect(new TextDecoder('latin1').decode(pdf)).toContain('/Subtype/Image/Width 4000/Height 2400')
  })

  test('raster width respects the side and pixel budgets', () => {
    expect(rasterWidth({ width: 1000, height: 4000 }, 4000)).toBe(1000)
    expect(rasterWidth({ width: 4000, height: 1000 }, 9000)).toBe(4000)
    expect(rasterWidth({ width: 1600, height: 1000 })).toBe(1600)
  })

  test('a font source renders through the engine', async () => {
    const r = await req('/api/projects/demo/lettering/render', { json: { composition: comp({ source: { kind: 'font', project: 'demo' }, finish: { kind: 'engrave' } as never }), format: 'svg' } })
    expect(r.status).toBe(200)
    expect(isSafeSvg(await r.text())).toBe(true)
    const missing = await req('/api/projects/demo/lettering/render', { json: { composition: comp({ source: { kind: 'font', project: 'ghost' } }), format: 'svg' } })
    expect(missing.status).toBe(404)
  })
})

describe('lettering tools', () => {
  test('a proposal never replaces a save its reader has not seen; one from before the change can still be accepted', async () => {
    const put = async (c: object) => (await req('/api/projects/demo/lettering/movida', { method: 'PUT', json: { composition: c } })).json()
    const get = async (): Promise<Composition> => (await req('/api/projects/demo/lettering/movida')).json()
    const propose = async (seed: number) => (await (await tool('compose_lettering', { name: 'movida', patch: { seed }, rationale: 'x' })).json()).data.proposalId as string
    const accept = async (pid: string, json: object = {}) => { const r = await req(`/api/lettering-proposals/${pid}/accept`, { json }); return { status: r.status, body: await r.json() } }
    const one = await put(comp({ name: 'movida' })), pid = await propose(77)
    const two = await put({ ...one, text: 'nueva' })
    // nobody said what they were looking at: only the revision it was proposed on will do
    const blind = await accept(pid)
    expect([blind.status, blind.body.rev, (await get()).text]).toEqual([409, two.rev, 'nueva'])
    // looking at an older one than the saved
    expect((await accept(pid, { rev: one.rev })).status).toBe(409)
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    expect(open.map((p: { id: string }) => p.id)).toContain(pid)
    // looking at the saved one: the designer decides
    const seen = await accept(pid, { rev: two.rev })
    expect([seen.status, seen.body.composition.seed, seen.body.composition.rev, seen.body.proposal.status]).toEqual([200, 77, 3, 'accepted'])
    // what it replaced stays in the history
    expect((await (await req('/api/projects/demo/lettering/movida/history/2')).json()).composition.text).toBe('nueva')
    expect((await accept(await propose(78), { rev: 'x' })).status).toBe(400)
  })

  test('compose_lettering proposes; accept saves as the agent', async () => {
    const r = await tool('compose_lettering', { name: 'title', patch: { text: 'nasqa', style: { grow: 0.9 }, canvas: { width: 300, height: 200 } }, rationale: 'test' })
    expect(r.status).toBe(200)
    const out = await r.json()
    expect(out.images[0].mimeType).toBe('image/png')
    expect((await req('/api/projects/demo/lettering/title')).status).toBe(404)
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    expect(open[0].id).toBe(out.data.proposalId)
    const acc = await (await req(`/api/lettering-proposals/${out.data.proposalId}/accept`, { json: {} })).json()
    expect(acc.composition).toMatchObject({ rev: 1, text: 'nasqa' })
    expect(acc.composition.style.grow).toBe(0.9)
    expect((await req(`/api/lettering-proposals/${out.data.proposalId}/accept`, { json: {} })).status).toBe(409)
    expect((await (await req('/api/projects/demo/lettering/title/history')).json())[0].author).toBe('agent:test')
  })

  test('a patch over an existing composition keeps the untouched fields', async () => {
    const r = await tool('compose_lettering', { name: 'title', patch: { style: { chaos: 0.1 } }, rationale: '' }, 'auto')
    expect((await r.json()).data.rev).toBe(2)
    const c: Composition = await (await req('/api/projects/demo/lettering/title')).json()
    expect([c.style.grow, c.style.chaos, c.canvas.width]).toEqual([0.9, 0.1, 300])
    expect((await tool('compose_lettering', { name: 'fresh', patch: { style: { grow: 1 } } })).status).toBe(400)
  })

  test('reroll_letter re-seeds one letter only', async () => {
    const r = await tool('reroll_letter', { name: 'title', index: 2, rationale: '' }, 'auto')
    expect(r.status).toBe(200)
    const c: Composition = await (await req('/api/projects/demo/lettering/title')).json()
    expect(c.letters.length).toBe(3)
    expect(c.letters[0]).toBeNull()
    expect(c.letters[2]?.seed).toBeNumber()
    expect((await tool('reroll_letter', { name: 'title', index: 9 })).status).toBe(400)
  })

  test('render_lettering returns an image; export writes files served with the files CSP', async () => {
    const r = await (await tool('render_lettering', { name: 'title', width: 300 })).json()
    expect(r.images).toHaveLength(1)
    const e = await (await tool('export_lettering', { name: 'title', formats: ['svg', 'png'], width: 300 })).json()
    expect(e.data.files.map((f: { format: string }) => f.format)).toEqual(['svg', 'png'])
    const served = await req(e.data.files[0].url)
    expect(served.status).toBe(200)
    expect(served.headers.get('content-security-policy')).toContain("script-src 'none'")
    expect(isSafeSvg(await served.text(), { picture: true })).toBe(true)
  })

  test('Criadero save: the kept genome lands as an open proposal (nothing saved) that renders as its tile', async () => {
    await req('/api/projects/demo/lettering/brood', { method: 'PUT', json: { composition: comp({ name: 'brood', seed: 4 }), message: 'Base' } })
    const before: Composition = await (await req('/api/projects/demo/lettering/brood')).json()
    const kid = litter({ parents: [rootGenome(before)], generation: 1, seed: 1, sigma: VARIATION.media })[2]
    const input = criaderoProposal(before, kid, [{ generation: 0, picks: [0], sigma: VARIATION.media }, { generation: 1, picks: [2], sigma: VARIATION.media }])
    expect(LETTERING_TOOL_SPECS.compose_lettering.input.safeParse(input).success).toBe(true)
    const r = await req('/api/tools/compose_lettering', { json: { projectId: 'demo', input, mode: 'propose', author: 'designer' } })
    expect(r.status).toBe(200)
    const { data } = await r.json()
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    const p = open.find((x: { id: string }) => x.id === data.proposalId)
    expect(p).toMatchObject({ name: 'brood', author: 'designer', title: input.title })
    expect(p.composition.style).toMatchObject({ cppn: 0.8, genome: kid })
    expect((await (await req('/api/projects/demo/lettering/brood')).json()).rev).toBe(before.rev)
    const fast = (c: Composition) => renderSvg(compose(c, organicSource()), { finish: c.finish, fast: true })
    expect(fast(p.composition)).toBe(fast(tileComposition(before, kid)))
  })

  test('Criadero save, Líquida: knobs and seeds only, the piece keeps its edition, finish, caption, text and canvas', async () => {
    const piece = comp({ name: 'gota', seed: 9, source: { kind: 'liquid' }, liquid: { edition: 2, rhythm: 1.4, caption: { lines: ['Pie', 'de foto'] } }, finish: { kind: 'liquid', ink: '#111111', background: '#f2f0eb' }, letters: [null, { variant: 1, grow: 0.7 }] } as unknown as Partial<Composition>)
    await req('/api/projects/demo/lettering/gota', { method: 'PUT', json: { composition: piece, message: 'Base' } })
    const before: Composition = await (await req('/api/projects/demo/lettering/gota')).json()
    const steps = [{ generation: 0, picks: [3], level: 'media' as const }]
    const kid = breedLitter(liquidBreed(before), { parents: [liquidRoot(before)], generation: 0, seed: 1, level: 'media' }).children[3].genome
    const input = liquidProposal(before, kid, steps)
    expect(Object.keys(input.patch).sort()).toEqual(['letters', 'liquid', 'seed'])
    expect(LETTERING_TOOL_SPECS.compose_lettering.input.safeParse(input).success).toBe(true)
    const r = await req('/api/tools/compose_lettering', { json: { projectId: 'demo', input, mode: 'propose', author: 'designer' } })
    expect(r.status).toBe(200)
    const { data } = await r.json()
    const p = (await (await req('/api/projects/demo/lettering/proposals?status=open')).json()).find((x: { id: string }) => x.id === data.proposalId)
    expect(p).toMatchObject({ name: 'gota', author: 'designer', title: input.title })
    const { text, canvas, finish, layout, source } = before
    expect(p.composition).toMatchObject({ text, canvas, finish, layout, source, liquid: { edition: 2, caption: before.liquid?.caption } })
    expect(p.composition.liquid.caption.lines).toEqual(['Pie', 'de foto'])
    expect(p.composition.letters[1].grow).toBe(0.7)
    expect((await (await req('/api/projects/demo/lettering/gota')).json()).rev).toBe(before.rev)
    const fast = (c: Composition) => renderSvg(compose(c, liquidSource()), { finish: c.finish, fast: true })
    expect(fast(p.composition)).toBe(fast(liquidChild(before, kid)))
    expect(fast(p.composition)).not.toBe(fast(before))
  })

  test('Criadero save, organic: seeds, knobs, Espejo and letters only; merged on the server it is the child, the rest stays', async () => {
    const piece = comp({ name: 'espina', seed: 12, layout: { tracking: 0.2 }, style: { weight: 0.08, web: 0.6 }, letters: [null, { seed: 5, dx: 0.3, grow: 0.8 }], finish: { kind: 'engrave', ink: '#222222', texture: 'rd' } } as unknown as Partial<Composition>)
    await req('/api/projects/demo/lettering/espina', { method: 'PUT', json: { composition: piece, message: 'Base' } })
    const before: Composition = await (await req('/api/projects/demo/lettering/espina')).json()
    const kids = breedLitter(organicGenomeBreed(before), { parents: [organicRoot(before)], generation: 0, seed: 1, level: 'mas' }).children.slice(1).map((k) => k.genome)
    for (const kid of kids.slice(0, 3)) {
      const input = organicProposal(before, kid, [{ generation: 0, picks: [2], level: 'mas' }])
      expect(LETTERING_TOOL_SPECS.compose_lettering.input.safeParse(input).success).toBe(true)
      const r = await req('/api/tools/compose_lettering', { json: { projectId: 'demo', input, mode: 'propose', author: 'designer' } })
      expect(r.status).toBe(200)
      const { data } = await r.json()
      const p = (await (await req('/api/projects/demo/lettering/proposals?status=open')).json()).find((x: { id: string }) => x.id === data.proposalId)
      const { text, canvas, finish, source } = before
      expect(p.composition).toMatchObject({ text, canvas, finish, source, layout: { ...before.layout, mirror: kid.mirror } })
      expect(p.composition.letters[1]).toMatchObject({ dx: 0.3, grow: 0.8 })
      const { rev: _r, updatedAt: _u, ...child } = organicChild(before, kid)
      expect(p.composition).toMatchObject(child)
    }
    expect((await (await req('/api/projects/demo/lettering/espina')).json()).rev).toBe(before.rev)
  }, 60000)

  test('tool list exposes the lettering tools with JSON schemas', async () => {
    const names = (await (await req('/api/tools')).json()).map((t: { name: string }) => t.name)
    expect(names).toEqual(expect.arrayContaining(['list_lettering', 'compose_lettering', 'reroll_letter', 'render_lettering', 'export_lettering']))
  })
})

describe('encargos', () => {
  const list = async (id: string) => (await req(`/api/encargos/${id}`)).json() as Promise<{ char: string; pieces: string[]; status: string }[]>
  const save = (name: string, text: string, rev = 0) => req(`/api/projects/demo/lettering/${name}`, { method: 'PUT', json: { composition: comp({ name, text, rev, source: { kind: 'liquid' } }), message: 'x' } })

  test('saving a piece commissions what its letters do not draw, once', async () => {
    expect((await save('uno', 'aЖΩa')).status).toBe(200)
    expect((await save('uno', 'aЖΩaa', 1)).status).toBe(200)
    expect((await save('dos', 'Жb')).status).toBe(200)
    expect(await list('liquid')).toMatchObject([{ char: 'Ω', pieces: ['demo/uno'], status: 'pedido' }, { char: 'Ж', pieces: ['demo/uno', 'demo/dos'], status: 'pedido' }])
    expect((await (await req('/api/projects')).json()).map((p: { id: string }) => p.id)).not.toContain('_encargos')
    const said = await (await tool('list_commissions', { letters: 'liquid' })).json()
    expect(JSON.stringify(said)).toContain('demo/dos')
  })

  test('a discarded one stays so when asked again; one the species draws reads as drawn', async () => {
    expect((await req('/api/encargos/liquid', { json: { char: 'Ж', status: 'descartado' } })).status).toBe(200)
    await save('tres', 'Ж')
    expect((await list('liquid')).find((e) => e.char === 'Ж')).toMatchObject({ status: 'descartado', pieces: ['demo/uno', 'demo/dos', 'demo/tres'] })
    const file = join(root, '_encargos', 'liquid.json'), all = await Bun.file(file).json()
    await Bun.write(file, JSON.stringify({ ...all, a: { pieces: ['demo/uno'], at: '', status: 'pedido' } }))
    expect((await list('liquid')).find((e) => e.char === 'a')?.status).toBe('dibujado')
  })

  test('only known letters have a list', async () => {
    expect((await req('/api/encargos/..%2Fdemo')).status).toBe(400)
    expect((await req('/api/encargos/font')).status).toBe(400)
    expect(await list('organic')).toEqual([])
  })
})

describe('an agent\'s change made while the piece is saved', () => {
  const draw = render.renderComposition
  let spy: { mockRestore: () => void } | undefined
  afterEach(() => spy?.mockRestore())

  /** Holds the first `n` drawings until `release`, so that a save lands while a tool draws, with no clock involved. */
  const holdDrawings = (n = 1, later: typeof draw = draw) => {
    let release!: () => void, arrived!: () => void, count = 0
    const gate = new Promise<void>((r) => (release = r)), held = new Promise<void>((r) => (arrived = r))
    spy = spyOn(render, 'renderComposition').mockImplementation(async (...args) => {
      if (count >= n) return later(...args)
      if (++count === n) arrived()
      await gate
      return draw(...args)
    })
    return { held, release }
  }
  const url = (name: string) => `/api/projects/demo/lettering/${name}`
  const get = async (name: string): Promise<Composition> => (await req(url(name))).json()
  const put = async (c: object): Promise<Composition> => (await req(url((c as Composition).name), { method: 'PUT', json: { composition: c } })).json()
  const start = (name: string) => put(comp({ name }))
  const picture = async (composition: Composition) => Buffer.from(await (await req('/api/projects/demo/lettering/render', { json: { composition, format: 'png', width: 1200 } })).arrayBuffer()).toString('base64')
  /** Runs one tool and, while it draws its preview, does `meanwhile`. */
  const during = async (meanwhile: () => Promise<unknown>, name: string, input: object, mode: 'propose' | 'auto') => {
    const { held, release } = holdDrawings()
    const answer = tool(name, { rationale: 'x', ...input }, mode)
    await held
    await meanwhile()
    release()
    const res = await answer
    return { status: res.status, ...((await res.json()) as { text: string; error?: string; data: { rev: number; proposalId: string }; images: { data: string }[] }) }
  }

  test.each([
    ['compose_lettering', 'vista-compose', { patch: { seed: 77 } }],
    ['reroll_letter', 'vista-reroll', { index: 1 }],
  ])('%s: the proposal is made on the revision it was drawn from, and accepting it blind is refused', async (name, piece, input) => {
    const one = await start(piece)
    const out = await during(() => put({ ...one, text: 'nueva' }), name, { name: piece, ...input }, 'propose')
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    expect(open.find((p: { id: string }) => p.id === out.data.proposalId).baseRev).toBe(one.rev!)
    const blind = await req(`/api/lettering-proposals/${out.data.proposalId}/accept`, { json: {} })
    expect(blind.status).toBe(409)
    expect((await get(piece)).text).toBe('nueva')
  })

  test('compose_lettering: a proposal for a new piece that somebody else creates meanwhile is made on nothing', async () => {
    const out = await during(() => start('vista-nueva'), 'compose_lettering', { name: 'vista-nueva', patch: { text: 'sol' } }, 'propose')
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    expect(open.find((p: { id: string }) => p.id === out.data.proposalId).baseRev).toBe(0)
    expect((await req(`/api/lettering-proposals/${out.data.proposalId}/accept`, { json: {} })).status).toBe(409)
    expect((await get('vista-nueva')).text).toBe('nasqa')
  })

  // a re-roll goes on only while its index holds the letter that was read: `mano` keeps the "a" of `nasqa` at 1
  test.each([
    ['compose_lettering', 'auto-compose', 'nueva', { patch: { style: { web: 0.77 } } }, (c: Composition) => c.style.web, 0.77],
    ['reroll_letter', 'auto-reroll', 'mano', { index: 1, seed: 111 }, (c: Composition) => c.letters[1]?.seed, 111],
  ])('%s in auto: a save made while it draws is kept, with the tool\'s change on it', async (name, piece, theirs, input, read, want) => {
    const one = await start(piece)
    const out = await during(() => put({ ...one, text: theirs }), name, { name: piece, ...input }, 'auto')
    const saved = await get(piece)
    expect([out.status, out.data.rev, saved.rev, saved.text, read(saved)]).toEqual([200, 3, 3, theirs, want])
  })

  test.each([
    ['compose_lettering', 'vista-final', 'sol', { patch: { style: { web: 0.77 } } }, { style: { web: 0.77 } }],
    ['reroll_letter', 'vista-letra', 'mano', { index: 1, seed: 111 }, { letters: [null, { seed: 111 }] }],
  ])('%s in auto: the preview of a change made over a newer save shows the saved piece', async (name, piece, text, input, change) => {
    const one = await start(piece)
    let theirs!: Composition
    const out = await during(async () => (theirs = await put({ ...one, text })), name, { name: piece, ...input }, 'auto')
    const saved = await get(piece)
    expect(out.images[0].data).toBe(await picture(mergeComposition(theirs, change)))
    expect(out.images[0].data).toBe(await picture(saved))
  })

  test.each([
    ['compose_lettering', 'dos-compose', [{ patch: { style: { chaos: 0.91 } } }, { patch: { style: { grow: 0.92 } } }], (c: Composition) => [c.style.chaos, c.style.grow], [0.91, 0.92]],
    ['reroll_letter', 'dos-reroll', [{ index: 1, seed: 111 }, { index: 2, seed: 222 }], (c: Composition) => [c.letters[1]?.seed, c.letters[2]?.seed], [111, 222]],
  ])('%s: two calls at once in auto keep both changes', async (name, piece, inputs, read, want) => {
    await start(piece)
    const { held, release } = holdDrawings(2)
    const answers = inputs.map((input) => tool(name, { name: piece, rationale: 'x', ...input }, 'auto'))
    await held
    release()
    expect((await Promise.all(answers)).map((r) => r.status)).toEqual([200, 200])
    const saved = await get(piece)
    expect([saved.rev, ...read(saved)]).toEqual([3, ...want])
  })

  test('compose_lettering in auto: a new piece that somebody else creates meanwhile gets the patch over theirs', async () => {
    const out = await during(() => put(comp({ name: 'auto-nueva', text: 'suya' })), 'compose_lettering', { name: 'auto-nueva', patch: { text: 'mia', style: { web: 0.77 } } }, 'auto')
    const saved = await get('auto-nueva')
    // the patch names the text, so it wins; what it does not name stays as they saved it
    expect([out.status, saved.rev, saved.text, saved.style.web, saved.canvas.width]).toEqual([200, 2, 'mia', 0.77, 400])
    const other = await during(() => put(comp({ name: 'auto-otra', text: 'suya', seed: 41 })), 'compose_lettering', { name: 'auto-otra', patch: { text: 'mia' } }, 'auto')
    expect([other.status, (await get('auto-otra')).seed]).toEqual([200, 41])
  })

  test('reroll_letter in auto: a letter the text no longer has is refused and nothing is written', async () => {
    const one = await start('corta')
    const out = await during(() => put({ ...one, text: 'no' }), 'reroll_letter', { name: 'corta', index: 4 }, 'auto')
    expect([out.status, out.error]).toEqual([400, 'index 4 is past the end of "no"'])
    expect((await get('corta')).rev).toBe(2)
  })

  test('reroll_letter in auto: an index that holds another letter by then is refused and nothing is written', async () => {
    const one = await start('corrida')
    const out = await during(() => put({ ...one, text: 'elnasqa' }), 'reroll_letter', { name: 'corrida', index: 3 }, 'auto')
    expect([out.status, out.error]).toEqual([409, 'the text changed while this was drawn: letter 3 is now "a", not "q". Read the piece again and call again.'])
    const saved = await get('corrida')
    expect([saved.rev, saved.text, saved.letters]).toEqual([2, 'elnasqa', []])
    expect(await (await req(`${url('corrida')}/history`)).json()).toHaveLength(2)
  })

  const merged = (rev: number) => `\nThe piece had been saved meanwhile: your change is on top of rev ${rev}, and the preview shows the piece as saved.`
  const lastMessage = async (name: string) => (await (await req(`${url(name)}/history`)).json())[0].message

  test.each([
    ['compose_lettering', 'dicha-compose', 'final', { patch: { style: { web: 0.77 } } }, 'Compose "final"'],
    ['reroll_letter', 'dicha-reroll', 'mano', { index: 1 }, 'Reroll letter 1 ("a")'],
  ])('%s in auto: the answer says the piece had been saved meanwhile, and names it as written', async (name, piece, text, input, title) => {
    const one = await start(piece)
    const out = await during(() => put({ ...one, text }), name, { name: piece, ...input }, 'auto')
    expect(out.text).toBe(`Saved "${piece}" as rev 3 (auto mode): ${title}${merged(2)}`)
    expect(await lastMessage(piece)).toBe(title)
    // with nobody else saving, there is nothing to say
    const quiet = await (await tool(name, { name: piece, rationale: 'x', ...input }, 'auto')).json()
    expect(quiet.text).toBe(`Saved "${piece}" as rev 4 (auto mode): ${title}`)
  })

  test('compose_lettering in auto: a title the agent gave is kept over a newer save', async () => {
    const one = await start('con-titulo')
    const out = await during(() => put({ ...one, text: 'final' }), 'compose_lettering', { name: 'con-titulo', patch: { seed: 9 }, title: 'Mine' }, 'auto')
    expect(out.text).toBe(`Saved "con-titulo" as rev 3 (auto mode): Mine${merged(2)}`)
    expect(await lastMessage('con-titulo')).toBe('Mine')
  })

  test('auto: when the saved piece cannot be drawn again, the save stands and the answer says why', async () => {
    const one = await start('sin-vista')
    const broken = () => Promise.reject(new Error('out of ink'))
    const { held, release } = holdDrawings(1, broken)
    const answer = tool('compose_lettering', { name: 'sin-vista', patch: { style: { web: 0.77 } }, rationale: 'x' }, 'auto')
    await held
    await put({ ...one, text: 'sol' })
    release()
    const res = await answer, out = (await res.json()) as { text: string; data: { rev: number }; images: unknown[] }
    const saved = await get('sin-vista')
    expect([res.status, saved.rev, saved.text, saved.style.web]).toEqual([200, 3, 'sol', 0.77])
    expect(out.text).toContain('Saved "sin-vista" as rev 3')
    expect(out.text).toContain('\nThe piece had been saved meanwhile: your change is on top of rev 2.\nThe piece is saved, but its preview could not be drawn: out of ink')
    expect([out.data.rev, out.images]).toEqual([3, []])
  })
})
