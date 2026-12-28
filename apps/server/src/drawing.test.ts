import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { projectToIR, buildMaster, missingChars, newProject, outlineOf, projectProblem, retouchBase, type GlyphEdit, type Outline, type Project } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import { createApp } from './app'
import { createLab } from './lab'
import { applyPatch, mergeEdit, type ProposalPatch } from './patch'
import { previewKey } from './preview'
import { foldCase, releasable, specimenHtml } from './release'
import { missingIn, renderSvg } from './render'
import { ProjectSchema } from './specs'

const REPO = resolve(import.meta.dir, '../../..'), EVIL = 'a.ss01 by b;} ss01; include(x); feature ss02 {'
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const send = (path: string, json: unknown, method = 'POST', on = app) => on.request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
const tool = async (name: string, input: object, id = 'demo', mode = 'propose', on = app) => {
  const r = await send(`/api/tools/${name}`, { projectId: id, mode, input: name.startsWith('get') || name.startsWith('render') || name.startsWith('run') ? input : { rationale: 'se vio en el render', ...input } }, 'POST', on)
  return { status: r.status, ...((await r.json()) as { text: string; data: any; images?: { data: string }[]; error?: string }) }
}
const get = async (id = 'demo'): Promise<Project> => (await app.request(`/api/projects/${id}`)).json()
const put = async (p: Project) => { const r = await send(`/api/projects/${p.id}`, { project: p }, 'PUT'); return { status: r.status, ...((await r.json()) as Project & { error?: string }) } }
const proposals = async (id = 'demo') => (await app.request(`/api/projects/${id}/proposals?status=open`)).json() as Promise<{ id: string; patch: ProposalPatch }[]>
const accept = async (pid: string) => { const r = await send(`/api/proposals/${pid}/accept`, {}); return { status: r.status, ...((await r.json()) as { project: Project; error?: string }) } }
const same = (p: Project, d: string, adv = 500): Outline => ({ kind: 'outline', masters: Object.fromEntries(p.masters.map((m) => [m.id, { d, adv }])) })
const drawn = (p: Project, name: string, k = 1) => buildMaster(p, p.masters[k], new Set([name]))[0]

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-drawing-'))
  lab = createLab({ root, allowAuto: true })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

describe('merge', () => {
  const p = newProject('x', 'X'), drawing = outlineOf(p, 'n'), cur: GlyphEdit = { lsb: 7, rsb: -3, note: 'mío', paramDeltas: { weight: 4 }, nudges: [{ stroke: 0, node: 0, dx: 1, dy: 0 }] as GlyphEdit['nudges'], retouch: { sig: 'LL', moves: [[0, 0, 1, 1]] } }
  test('an outline takes over the shape and leaves the designer\'s sidebearings and note', () => expect(mergeEdit(cur, { drawing })).toEqual({ lsb: 7, rsb: -3, note: 'mío', drawing }))
  test('a skeleton is still dressed by the param deltas', () => {
    const strokes = { kind: 'strokes' as const, strokes: [{ d: 'M0 0V500' }], ref: {} as never, lsb: 1, rsb: 1 }
    expect(mergeEdit(cur, { drawing: strokes })).toEqual({ lsb: 7, rsb: -3, note: 'mío', paramDeltas: { weight: 4 }, drawing: strokes })
  })
  test('an edit without a drawing works as ever, and the drawing stays', () => {
    expect(mergeEdit({ lsb: 7, rsb: -3 }, { lsb: 2 })).toEqual({ lsb: 2 })
    expect(mergeEdit({ lsb: 7, drawing }, { rsb: 2 })).toEqual({ rsb: 2, drawing })
  })
  test('null takes the drawing or the retouch away', () => {
    expect(mergeEdit({ lsb: 7, drawing }, { drawing: null })).toEqual({ lsb: 7 })
    expect(mergeEdit({ ...cur, nudges: undefined }, { retouch: null })).toEqual({ lsb: 7, rsb: -3, note: 'mío', paramDeltas: { weight: 4 } })
  })
  test('own glyphs are added or replaced by name; kept letters only mean something on an empty canvas', () => {
    const q = applyPatch({ ...p, extra: [{ name: 'a.ss01', category: 'lower' }] }, { extra: [{ name: 'a.ss01', category: 'symbol' }, { name: 'f_i', category: 'lower' }], blank: { kept: ['n'] } })
    expect([q.extra, q.blank]).toEqual([[{ name: 'a.ss01', category: 'symbol' }, { name: 'f_i', category: 'lower' }], undefined])
    expect(applyPatch({ ...p, blank: { kept: ['n'] } }, { blank: { kept: ['n', 'o'] } }).blank).toEqual({ kept: ['n', 'o'] })
  })
})

describe('doors', () => {
  const bad: [string, (p: Project) => Partial<Project>, RegExp][] = [
    ['a path that is not one', (p) => ({ glyphEdits: { a: { drawing: same(p, 'M0 0"/><script>alert(1)</script>') } } }), /glyph "a"/],
    ['a master without its drawing', (p) => ({ glyphEdits: { a: { drawing: { kind: 'outline', masters: { regular: { d: 'M0 0H9V9Z', adv: 9 } } } } } }), /glyph "a"/],
    ['masters that do not match', (p) => ({ glyphEdits: { a: { drawing: { ...same(p, 'M0 0H9V9Z'), masters: { ...same(p, 'M0 0H9V9Z').masters, bold: { d: 'M0 0H9V9H0Z', adv: 9 } } } } } }), /glyph "a"/],
    ['a feature inside a name', () => ({ extra: [{ name: EVIL, category: 'lower' }] }), /glyph name/],
    ['repeated names', () => ({ extra: [{ name: 'a.ss01', category: 'lower' }, { name: 'a.ss01', category: 'lower' }] }), /repeated/],
    ['a surrogate', () => ({ extra: [{ name: 'heart', category: 'symbol', unicode: 0xd800 }] }), /character/],
    ['a name of the library', () => ({ extra: [{ name: 'a', category: 'lower' }] }), /own glyph "a" is already in this typeface/],
    ['a character that is taken', () => ({ extra: [{ name: 'other', category: 'upper', unicode: 65 }] }), /already belongs to "A"/],
    ['a retouch that is not numbers', () => ({ glyphEdits: { a: { retouch: { sig: 'LL', moves: [[0, 0, null, 1]] as never } } } }), /moves/],
    ['a path beyond the cap', (p) => ({ glyphEdits: { a: { drawing: same(p, `M0 0${'L1 1'.repeat(40_000)}Z`) } } }), /a/],
  ]
  test('PUT, the unsaved preview and proposals refuse what cannot be drawn', async () => {
    const p = await get()
    for (const [what, over, why] of bad) {
      const project = { ...p, ...over(p) } as Project, saved = await put(project), seen = await send('/api/projects/demo/preview', { project })
      expect([what, saved.status, seen.status]).toEqual([what, 400, 400])
      expect(saved.error).toMatch(why)
      const { glyphEdits, extra } = over(p)
      expect([what, (await send('/api/projects/demo/proposals', { title: 't', patch: { glyphEdits, extra } })).status]).toEqual([what, 400])
    }
    expect([(await get()).rev, (await proposals()).length]).toEqual([p.rev, 0])
  })
  test('too many points or strokes is refused before drawing', async () => {
    const p = await get()
    expect((await put({ ...p, glyphEdits: { a: { drawing: same(p, `M0 0${'L1 1L2 2'.repeat(5000)}Z`) } } })).error).toMatch(/points/)
    expect((await put({ ...p, glyphEdits: { a: { drawing: { kind: 'strokes', strokes: Array(65).fill({ d: 'M0 0V9' }), ref: {}, lsb: 0, rsb: 0 } as never } } })).status).toBe(400)
  })
  test('masters added or removed under a drawing are refused by name', async () => {
    const p = await get(), q = { ...p, glyphEdits: { n: { drawing: outlineOf(p, 'n') } } }
    expect((await put({ ...q, masters: [...q.masters, { ...q.masters[0], id: 'hairline' }] })).error).toMatch(/glyph "n".*hairline/)
    expect((await put({ ...q, masters: q.masters.slice(1) })).status).toBe(400)
  })
  test('every committed project still passes, whole', async () => {
    for (const id of await readdir(join(REPO, 'projects'))) {
      const p = await Bun.file(join(REPO, 'projects', id, 'project.json')).json().catch(() => null) as Project | null
      if (p) expect([id, ProjectSchema.safeParse(p).success, projectProblem(p)]).toEqual([id, true, null])
    }
  })
})

describe('preview key', () => {
  const p = newProject('x', 'X'), key = (q: object) => previewKey({ ...p, ...q } as Project, { wght: 400 })
  test('everything that can shape a font counts, a field nobody has invented included', () => {
    const seen = [{}, { extra: [{ name: 'a.ss01', category: 'lower' }] }, { blank: { kept: [] } }, { blank: { kept: ['n'] } }, { glyphEdits: { n: { lsb: 1 } } }, { tomorrow: 1 }].map(key)
    expect(new Set(seen).size).toBe(seen.length)
    expect([key({ rev: 9 }), key({ updatedAt: 'x' }), key({ brief: { ...p.brief, purpose: 'x' } })]).toEqual([key({}), key({}), key({})])
  })
  test('an unsaved draft never answers for the stored project', async () => {
    const p = await get(), draft = { ...p, blank: { kept: ['n'] } }
    const a = await send('/api/projects/demo/preview', { project: draft }), b = await send('/api/projects/demo/preview', {})
    expect([a.status, b.status, b.headers.get('X-Preview-Cache')]).toEqual([200, 200, 'miss'])
    expect((await a.arrayBuffer()).byteLength).toBeLessThan((await b.arrayBuffer()).byteLength)
  }, 30_000)
})

describe('tools', () => {
  test('get_outline → draw_glyph → accept gives back the very same letter, with the designer\'s sidebearings and note', async () => {
    const p = await get(), before = await put({ ...p, glyphEdits: { a: { lsb: 9, rsb: -6, note: 'mío' } } }), seen = await tool('get_outline', { glyph: 'a' })
    expect([seen.data.kind, seen.data.deltas, seen.images!.length]).toEqual(['knobs', { lsb: 9, rsb: -6 }, 1])
    expect(seen.data.points.flat()[0]).toMatchObject({ id: '0:0', role: 'corner' })
    const r = await tool('draw_glyph', { glyph: 'a', masters: seen.data.masters })
    expect([r.status, r.images!.length, r.data.lint]).toEqual([200, 1, []])
    const [open] = await proposals(), { project } = await accept(open.id)
    expect(project.glyphEdits.a).toMatchObject({ lsb: 9, rsb: -6, note: 'mío' })
    for (const k of [0, 1, 2]) {
      const was = drawn(before, 'a', k), now = drawn(project, 'a', k)
      expect(now.advance).toBeCloseTo(was.advance, 0)
      const at = (g: typeof was) => retouchBase(g.contours).points.flat().flatMap((v) => [v.x, v.y])
      expect(Math.max(...at(now).map((v, i) => Math.abs(v - at(was)[i])))).toBeLessThan(0.02)
    }
  })
  test('auto mode still only proposes a drawing, a retouch or a glyph of its own', async () => {
    const p = await get(), rev = p.rev, masters = Object.fromEntries(p.masters.map((m) => [m.id, { d: 'M50 0V700H140V0Z', adv: 190 }]))
    const all = [await tool('draw_glyph', { glyph: 'l', masters }, 'demo', 'auto'), await tool('add_glyph', { name: 'a.ss01' }, 'demo', 'auto'), await tool('set_glyph_edit', { glyph: 'n', edit: { retouch: { moves: [[0, 0, 4, 0]] } } }, 'demo', 'auto')]
    expect(all.map((r) => [r.status, r.text.startsWith('Proposal ')])).toEqual([[200, true], [200, true], [200, true]])
    expect((await get()).rev).toBe(rev)
    // what does not draw applies, and leaves the drawing of the letter where it was
    await tool('set_glyph_edit', { glyph: 'a', edit: { lsb: 3 } }, 'demo', 'auto')
    await tool('set_glyph_edit', { glyph: 'a', edit: null }, 'demo', 'auto')
    const q = await get()
    expect([q.rev, q.glyphEdits.a.drawing?.kind, q.glyphEdits.a.lsb]).toEqual([rev + 2, 'outline', undefined])
  })
  test('clearing the edit of a letter proposed before it was drawn leaves the drawing made since', async () => {
    await tool('set_glyph_edit', { glyph: 'u', edit: { lsb: 3, note: 'x' } }, 'demo', 'auto')
    await tool('set_glyph_edit', { glyph: 'u', edit: null })
    const [open] = await proposals(), p = await get(), drawing = outlineOf(p, 'u')
    await put({ ...p, glyphEdits: { ...p.glyphEdits, u: { ...p.glyphEdits.u, drawing } } })
    expect((await accept(open.id)).project.glyphEdits.u).toEqual({ drawing })
  })
  test('in auto mode a restore that changes what is drawn waits for the designer; one that does not applies', async () => {
    const auto = (input: object) => tool('restore', input, 'demo', 'auto'), cleared = async (over: Partial<Project>) => { const p = await get(); return put({ ...p, ...over }) }
    const p = await get(), own = { name: 'q.ss01', category: 'lower' as const }, drawing = outlineOf(p, 'q'), { u: _, ...without } = p.glyphEdits
    const bare = await cleared({ glyphEdits: without }), moved = await cleared({ glyphEdits: { ...without, v: { retouch: { sig: 'L', moves: [[0, 0, 1, 1]] } } } }), drawn = await cleared({ glyphEdits: { ...without, q: { drawing } } })
    const extra = await cleared({ glyphEdits: without, extra: [...(p.extra ?? []), own] }), empty = await cleared({ glyphEdits: without, extra: p.extra, blank: { kept: ['n'] } }), last = await cleared({ glyphEdits: without, blank: undefined })
    for (const [what, { rev }] of Object.entries({ moved, drawn, extra, empty })) {
      const r = await auto({ rev })
      expect([what, r.status, r.text.startsWith('Proposal '), (await get()).rev]).toEqual([what, 200, true, last.rev])
    }
    const same = await auto({ rev: bare.rev })
    expect([same.text.startsWith('Applied'), (await get()).rev]).toEqual([true, last.rev + 1])
    await put({ ...(await get()), glyphEdits: p.glyphEdits })
  })
  test('a skin draws nothing: in auto mode it applies, and a restore with one still waits when letters change under it', async () => {
    const p = await get(), auto = async (name: string, input: object) => { const { rev } = await get(), r = await tool(name, input, 'demo', 'auto'); return [r.text.split(' ')[0], (await get()).rev - rev] }
    const drawing = outlineOf(p, 'z'), skin = { id: 'hueso', seed: 2, knobs: {} }
    const worn = await put({ ...p, skin }), both = await put({ ...(await get()), skin, glyphEdits: { ...p.glyphEdits, z: { drawing } } })
    await put({ ...(await get()), skin: undefined, glyphEdits: p.glyphEdits })
    expect(await auto('restore', { rev: both.rev })).toEqual(['Proposal', 0])
    expect(await auto('restore', { rev: worn.rev })).toEqual(['Applied', 1])
    expect(await auto('set_skin', { id: 'eco' })).toEqual(['Applied', 1])
    const q = await get()
    expect([q.skin!.id, q.glyphEdits]).toEqual(['eco', p.glyphEdits])
    // a drawing is read and proposed bare, whatever it wears
    expect(outlineOf(q, 'n')).toEqual(outlineOf(p, 'n'))
    expect(await auto('set_skin', { id: null })).toEqual(['Applied', 1])
  })
  test('one master is enough when the structure is known; otherwise it says what to do', async () => {
    const o = (await tool('get_outline', { glyph: 'o', master: 'regular' })).data.masters.regular
    const r = await tool('draw_glyph', { glyph: 'o', masters: { regular: { d: o.d, adv: o.adv + 20 } } })
    expect(r.text).toContain('bold worked out from regular')
    const patch = (await proposals()).at(0)!.patch.glyphEdits!.o!.drawing as Outline, own = outlineOf(await get(), 'o')
    expect([Math.round(patch.masters.bold.adv - own.masters.bold.adv), patch.masters.bold.d]).toEqual([20, own.masters.bold.d])
    const no = await tool('draw_glyph', { glyph: 'o', masters: { regular: { d: 'M0 0H90V500H0Z', adv: 100 } } })
    expect([no.status, no.error]).toEqual([400, expect.stringMatching(/light, bold.*strokes/s)])
  })
  test('a skeleton comes on every weight; what cannot be drawn is refused with its reason', async () => {
    const r = await tool('draw_glyph', { glyph: 'l', strokes: [{ d: 'M100 0V700' }] })
    const patch = (await proposals()).at(0)!.patch, q = applyPatch(await get(), patch), w = [0, 1, 2].map((k) => { const xs = drawn(q, 'l', k).contours[0].map((s) => s.p0.x); return Math.round(Math.max(...xs) - Math.min(...xs)) })
    expect([r.status, w]).toEqual([200, q.masters.map((m) => m.params.weight)])
    for (const [input, why] of [[{ glyph: 'l', masters: { regular: { d: 'M0 0 nope', adv: 9 } } }, /regular/], [{ glyph: 'zz', strokes: [{ d: 'M0 0V9' }] }, /not in this typeface/], [{ glyph: 'l' }, /either/], [{ glyph: 'space', strokes: [{ d: 'M0 0V9' }] }, /not a letter/], [{ glyph: 'l', strokes: [{ d: 'M0 0V9M9 9V0' }] }, /one subpath/]] as const) {
      const no = await tool('draw_glyph', input)
      expect([no.status, no.error]).toEqual([400, expect.stringMatching(why)])
    }
    expect((await tool('add_glyph', { name: EVIL })).status).toBe(400)
    // within the limit as sent, past it once every coordinate is written in full
    const long = `M9999.55 9999.55${'l1 1-1-1'.repeat(7000)}`, every = (d: string) => Object.fromEntries(ids.map((id) => [id, { d, adv: 100 }])), ids = (await get()).masters.map((m) => m.id)
    for (const input of [{ masters: every(`${long}Z`) }, { strokes: [{ d: long }] }, { masters: every('M19999 0l5 0 0 5-5 0z') }, { strokes: [{ d: 'M19999 0l5 5' }] }]) {
      const no = await tool('draw_glyph', { glyph: 'l', ...input })
      expect([no.status, no.error]).toEqual([400, expect.stringMatching(/more than 120000 characters|within ±20000/)])
    }
    expect((await tool('add_glyph', { name: 'other', unicode: 65, from: ['A'] })).error).toMatch(/already "A"/)
  })
  test('own glyphs arrive with their drawing and can be seen, read and corrected', async () => {
    await tool('add_glyph', { name: 'f_i' })
    const { project } = await accept((await proposals()).at(0)!.id)
    expect([project.extra, project.glyphEdits.f_i.drawing?.kind]).toEqual([[{ name: 'f_i', category: 'lower' }], 'outline'])
    expect((await tool('get_outline', { glyph: 'f_i' })).data.kind).toBe('outline')
    expect((await tool('set_glyph_edit', { glyph: 'f_i', edit: { lsb: 4 } })).status).toBe(200)
    expect([missingIn(project, 'n/f_i n'), missingIn(project, '1/2')]).toEqual([[], []])
    expect(renderSvg(project, { text: '/f_i ', rows: [{}] }).match(/<path/g)!.length).toBe(1)
    expect((await tool('add_glyph', { name: 'f_i' })).error).toMatch(/already exists/)
  })
  test('get_project summarises drawings instead of dumping their paths', async () => {
    const r = await tool('get_project', {}), all = await tool('list_proposals', {})
    for (const x of [r, all]) expect(JSON.stringify(x)).not.toMatch(/"d":|M-?\d+[^"]*[LC]-?\d+/)
    expect(all.data.some((x: { patch: ProposalPatch }) => x.patch.glyphEdits?.o?.drawing)).toBe(true)
    expect(r.data.glyphEdits.a.drawing).toMatchObject({ kind: 'outline', masters: { regular: { contours: 2 } } })
  })
  test('a drawing proposed before the masters changed is refused when accepted, and stays open', async () => {
    await lab.store.create('Otra', 'otra')
    await tool('draw_glyph', { glyph: 'l', masters: Object.fromEntries((await get('otra')).masters.map((m) => [m.id, { d: 'M50 0V700H140V0Z', adv: 190 }])) }, 'otra')
    const p = await get('otra')
    expect((await put({ ...p, masters: [...p.masters, { ...p.masters[0], id: 'hairline', location: { wght: 310 } }] })).status).toBe(200)
    const [open] = await proposals('otra'), r = await accept(open.id)
    expect([r.status, r.error, (await proposals('otra')).length]).toEqual([409, expect.stringMatching(/ya no encaja.*hairline/s), 1])
  })
  test('spacing proposals carry deltas, never a copy of the drawing', async () => {
    const r = await tool('solve_spacing', {})
    expect(r.status).toBe(200)
    expect(JSON.stringify(r)).not.toContain('"drawing"')
  }, 30_000)
})

describe('what the tools store, the doors accept', () => {
  test.each([['llena', undefined], ['lienzo', { kept: ['n', 'o', 'i', 'f'] }]] as const)('%s: accept, save again, preview the draft', async (id, blank) => {
    await lab.store.create(id, id, (i, f) => ({ ...newProject(i, f), ...(blank && { blank: { kept: [...blank.kept] } }) }))
    for (const [name, input] of [
      ['draw_glyph', { glyph: 'l', strokes: [{ d: 'M100 0V700', ws: [1, 0.6], ends: ['serif', 'auto'] }, { d: 'M100 60C140 -10 200 -10 240 40' }] }],
      ['set_glyph_edit', { glyph: 'n', edit: { rsb: 3, retouch: { moves: [[0, 0, 4, 0], [1, 2, -3, 2.5]] } } }],
      ['add_glyph', { name: 'f_i' }],
      ['add_glyph', { name: 'heart', unicode: 0x2665, category: 'symbol', strokes: [{ d: 'M300 0L40 400L560 400Z' }] }],
    ] as const) {
      expect([name, (await tool(name, input, id)).status]).toEqual([name, 200])
      const [open] = await proposals(id)
      // the same patch, as another client would send it
      expect((await send(`/api/projects/${id}/proposals`, { title: 't', patch: open.patch })).status).toBe(201)
      expect((await accept(open.id)).status).toBe(200)
    }
    const p = await get(id)
    expect([p.glyphEdits.l.drawing?.kind, p.glyphEdits.n.retouch?.moves.length, p.extra?.map((o) => o.name)]).toEqual(['strokes', 2, ['f_i', 'heart']])
    expect((await send(`/api/projects/${id}/preview`, { project: p })).status).toBe(200)
    const saved = await put(p)
    expect([saved.status, saved.glyphEdits]).toEqual([200, p.glyphEdits])
  }, 30_000)
})

describe('read-only demo', () => {
  test('reads outlines, draws nothing, and compiles no feature code from a name', async () => {
    const demo = createApp(lab, { readOnly: true }), p = await get()
    expect((await tool('get_outline', { glyph: 'n' }, 'demo', 'propose', demo)).status).toBe(200)
    for (const [name, input] of [['draw_glyph', { glyph: 'l', strokes: [{ d: 'M0 0V9' }] }], ['add_glyph', { name: 'a.ss02' }], ['set_glyph_edit', { glyph: 'n', edit: { retouch: { moves: [[0, 0, 1, 1]] } } }]] as const) expect([name, (await tool(name, input, 'demo', 'auto', demo)).status]).toEqual([name, 403])
    expect((await send('/api/projects/demo/preview', { project: { ...p, extra: [{ name: EVIL, category: 'lower' }], glyphEdits: { [EVIL]: { drawing: outlineOf(p, 'a') } } } }, 'POST', demo)).status).toBe(400)
    // and were it to reach the engine, the name would not enter the font
    expect(JSON.stringify(projectToIR({ ...p, extra: [{ name: EVIL, category: 'lower' }], glyphEdits: { [EVIL]: { drawing: outlineOf(p, 'a') } } }))).not.toContain('include(x)')
  })
})

describe('empty canvas', () => {
  const blank = async (id: string, names: string) => lab.store.create(id, id, (i, f) => { const p = newProject(i, f); return { ...p, blank: { kept: [] }, glyphEdits: Object.fromEntries([...names].map((n) => [n, { drawing: outlineOf(p, n) }])) } })
  test('it can be looked at, and says what is missing', async () => {
    await blank('vacia', '')
    const seen = await tool('render_specimen', { text: 'no 1' }, 'vacia')
    expect([seen.status, seen.data.missing, seen.images!.length]).toEqual([200, ['n', 'o', '1'], 1])
    expect((await tool('render_specimen', {}, 'vacia')).status).toBe(200)
    expect((await tool('get_outline', { glyph: 'n' }, 'vacia')).text).toContain('NOT in the font yet')
    expect((await send('/api/projects/vacia/preview', {})).status).toBe(200)
    const r = await send('/api/projects/vacia/release', {})
    expect([r.status, (await r.json()).error]).toEqual([409, expect.stringContaining('lienzo está vacío')])
  }, 30_000)
  test('a full family with an emptied letter does not go out', async () => {
    const p = await lab.store.create('Hueca', 'hueca', (i, f) => { const q = newProject(i, f); return { ...q, glyphEdits: { b: { drawing: same(q, '') } } } })
    const r = await send(`/api/projects/${p.id}/release`, {})
    expect([r.status, (await r.json()).error]).toEqual([409, expect.stringMatching(/dibujo vacío: b/)])
  })
  test('capitals alone also answer to lowercase; an emptied letter is left out', async () => {
    const p = await blank('caps', 'AB'), q = { ...p, glyphEdits: { ...p.glyphEdits, C: { drawing: same(p, '') } } }, ir = foldCase(q, projectToIR(releasable(q)))
    expect(['A', 'a', 'b', 'C', 'c', '1'].map((c): string | undefined => ir.cmap[c.codePointAt(0)!])).toEqual(['A', 'A', 'B', undefined, undefined, undefined])
    expect(foldCase(newProject('n', 'N'), ir)).toBe(ir)
    const low = { ...p, glyphEdits: { i: { drawing: outlineOf(p, 'i') } } }, lower = foldCase(low, projectToIR(low)).cmap
    expect([lower[0x49], lower[0x69]]).toEqual(['i', 'i'])
    expect(specimenHtml(q, ir)).not.toContain('Hamburgefonstiv')
  })
  test('one letter releases, and the rest is listed', async () => {
    await blank('una', 'a')
    const r = await tool('build_release', {}, 'una')
    expect([r.status, r.data.missing.includes('b'), r.data.missing.includes('a')]).toEqual([200, true, false])
    expect(r.data.files.some((f: { name: string }) => f.name.includes('wght'))).toBe(true)
  }, 60_000)
})

describe('completing the alphabet', () => {
  const canvas = (id: string, names: string, over: Partial<Project['masters'][number]['params']> = {}) => lab.store.create(id, id, (i, f) => { const p = newProject(i, f), src = { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, ...over } })) }; return { ...p, blank: { kept: [] }, glyphEdits: Object.fromEntries([...names].map((n) => { const o = outlineOf(src, n); return [n, { lsb: 2, drawing: { ...o, masters: Object.fromEntries(Object.entries(o.masters).map(([k, l]) => [k, { d: l.d, adv: l.adv, spacing: 1 }])) } }] })) } })
  test('always proposals, one per group, sound in any order, the drawn letters untouched', async () => {
    const ends: Project[] = []
    for (const [id, back] of [['completa', false], ['al-reves', true]] as const) {
      const p = await canvas(id, 'noHO', { slant: 8, spacing: 1.15, width: 1.1 }), r = await tool('complete_alphabet', {}, id, 'auto')
      expect([r.status, r.images!.length, (await get(id)).rev]).toEqual([200, 1, p.rev])
      expect(r.data.proposals.map((x: { group: string }) => x.group)).toEqual(['perillas', 'minusculas', 'mayusculas'])
      expect(r.data.letters.find((l: { name: string }) => l.name === 'm')).toEqual({ name: 'm', how: 'partes', from: ['n'], why: expect.any(String) })
      expect(JSON.stringify(r.data)).not.toContain('"d":')
      const open = r.data.proposals.map((x: { id: string }) => x.id)
      for (const pid of back ? open.reverse() : open) expect((await accept(pid)).status).toBe(200)
      const q = await get(id)
      for (const n of 'noHO') for (const k of [0, 1, 2]) expect([n, Math.abs(drawn(q, n, k).advance - drawn(p, n, k).advance) <= 1, q.glyphEdits[n].lsb]).toEqual([n, true, 2])
      expect((await put(q)).status).toBe(200)
      ends.push(q)
    }
    for (const n of 'noHOmbdEaRs') for (const k of [0, 1, 2]) expect(Math.abs(drawn(ends[0], n, k).advance - drawn(ends[1], n, k).advance)).toBeLessThanOrEqual(1)
    expect(missingIn(ends[0], 'Hamburgefonstiv 0123 ¿ñ? é')).toEqual([])
    expect([missingChars(ends[0]), missingChars(await get('completa')).length]).toEqual([[], 0])
    expect((await tool('complete_alphabet', { dryRun: true }, 'completa')).status).toBe(200)
  }, 60_000)
  test('a letter drawn after the proposal is not drawn over', async () => {
    await canvas('luego', 'noHO')
    const r = await tool('complete_alphabet', { letters: ['m', 'h', '1'] }, 'luego')
    expect(r.data.proposals.map((x: { group: string; letters: string[] }) => [x.group, x.letters])).toEqual([['perillas', ['one']], ['minusculas', ['h', 'm']]])
    const p = await get('luego'), mine = outlineOf(newProject('x', 'X'), 'w')
    await put({ ...p, glyphEdits: { ...p.glyphEdits, m: { drawing: mine } } })
    const { project } = await accept(r.data.proposals[1].id)
    expect([project.glyphEdits.m.drawing, project.glyphEdits.h.drawing?.kind]).toEqual([mine, 'outline'])
  }, 30_000)
  test('it says what to draw first, and what is missing for more', async () => {
    await canvas('nada', '')
    expect((await tool('complete_alphabet', {}, 'nada'))).toMatchObject({ status: 400, error: expect.stringContaining('Dibuja primero n, o, H y O') })
    await canvas('una-n', 'n')
    const r = await tool('complete_alphabet', { dryRun: true }, 'una-n')
    expect([r.text.includes('Faltan letras clave: o H O'), r.data.proposals, (await proposals('una-n')).length]).toEqual([true, [], 0])
    expect((await tool('complete_alphabet', { letters: ['漢'] }, 'una-n')).status).toBe(400)
    expect((await tool('complete_alphabet', { dryRun: true }, 'una-n', 'propose', createApp(lab, { readOnly: true }))).status).toBe(403)
  }, 30_000)
})

test.each(['titular', 'experimental', 'texto'] as const)('a starting point for %s says what it is for, and draws the same font', async (use) => {
  const start = STARTS.find((s) => s.use === use)!
  const p = (await (await send('/api/projects', { family: `Uso ${use}`, start: start.id })).json()) as Project, plain = start.make(p.id, p.meta.family)
  expect(p.brief.intent).toBe(use === 'texto' ? undefined : use)
  expect(projectToIR({ ...p, brief: plain.brief })).toEqual(projectToIR(p))
}, 120_000)

test('what the designer says a typeface is for wins over its starting point', async () => {
  const mine = (await (await send('/api/projects', { family: 'Mía', start: STARTS.find((s) => s.use === 'titular')!.id, brief: { intent: 'texto' } })).json()) as Project
  expect(mine.brief.intent).toBe('texto')
}, 30_000)

describe('feature code', () => {
  const compiled = (p: Project) => lab.batch.request('compile_preview', { ir: projectToIR(p) }).then(() => 'ok', (e: Error) => e.message)
  const drawing = (p: Project) => same(p, 'M50 0V700H140V0Z')
  test('an empty canvas compiles in every library, bare, with one letter and with only some of its alternates', async () => {
    const base = newProject('x', 'X')
    for (const library of ['sans', 'fractura', 'organic', 'elastic', 'deco'] as const)
      for (const names of [[], ['A'], ['A', 'B', 'n', 'o'], ['A.ss01'], ['A', 'a', 'A.h1'], ['one.pnum'], ['A', 'a', 'A.h1', 'A.h2', 'A.h3', 'B', 'A.swsh']]) {
        const p: Project = { ...base, library, blank: { kept: [] }, glyphEdits: Object.fromEntries(names.map((n) => [n, { drawing: drawing(base) }])) }
        expect([library, names, await compiled(p)]).toEqual([library, names, 'ok'])
      }
  }, 120_000)
  test('a glyph may be called like a word of the feature language', async () => {
    const p = newProject('x', 'X')
    for (const n of ['by', 'include', 'mark', 'from', 'sub', 'NULL']) {
      const names = [n, `${n}.ss01`, `b_${n}`]
      expect([n, await compiled({ ...p, extra: names.map((name) => ({ name, category: 'lower' })), kerning: { ...p.kerning, manual: { [`${n} A`]: -40 } }, glyphEdits: Object.fromEntries(names.map((x) => [x, { drawing: drawing(p) }])) })]).toEqual([n, 'ok'])
    }
  }, 120_000)
  test('a Fractura started from nothing gets its release', async () => {
    const made = await lab.store.create('Gotica', 'gotica', (id, family) => ({ ...STARTS.find((s) => s.id === 'fractura')!.make(id, family), blank: { kept: [] } }))
    const p = await lab.store.save({ ...made, glyphEdits: { n: { drawing: same(made, 'M50 0V500H140V0Z') } } }, { author: 'designer', message: 'n' })
    expect((await lab.releaser.release(p)).files.length).toBeGreaterThan(0)
  }, 120_000)
})

test('a skeleton for a letter with deltas of its own comes out where it was drawn, and get_outline reads it with them', async () => {
  const p = STARTS.find((s) => s.id === 'romana')!.make('esqueleto', 'E'), middles = (q: Project) => drawn(q, 'H').contours.map((c) => { const xs = c.map((s) => s.p0.x); return [Math.min(...xs), Math.max(...xs)] })
  await lab.store.create('E', 'esqueleto', () => p)
  // the bar is the one stroke of a book H; the stems are outlines
  const { data } = await tool('get_outline', { glyph: 'H' }, 'esqueleto'), ends = data.strokes[0].d.match(/-?[\d.]+/g)!.map(Number), [bar] = middles(p)
  expect(Math.abs(ends[2] - ends[0])).toBeCloseTo(bar[1] - bar[0], 0)
  const { data: made } = await tool('draw_glyph', { glyph: 'H', strokes: [{ d: 'M90 0L90 652' }, { d: 'M590 0L590 652' }] }, 'esqueleto')
  const [l, r] = middles(applyPatch(p, (await proposals('esqueleto')).find((x) => x.id === made.proposalId)!.patch)).map(([a, b]) => (a + b) / 2)
  expect(r - l).toBeCloseTo(500, 0)
})

test('get_outline reads a skeleton as the font builds it: its own slant in the coordinates, and only its own deltas', async () => {
  const p = await lab.store.create('Lectura', 'lectura'), box = (q: Project) => { const xs = drawn(q, 'H').contours.flat().map((s) => s.p0.x); return Math.max(...xs) - Math.min(...xs) }
  const now = await lab.store.save({ ...p, glyphEdits: { H: { paramDeltas: { slant: 10 } }, n: { paramDeltas: { width: 0.2 } }, ntilde: { lsb: 4 } } }, { author: 'designer', message: 'x' })
  const read = async (glyph: string) => (await tool('get_outline', { glyph }, 'lectura')).data.strokes as { d: string }[]
  const { data } = await tool('draw_glyph', { glyph: 'H', strokes: await read('H') }, 'lectura'), back = applyPatch(now, (await proposals('lectura')).find((x) => x.id === data.proposalId)!.patch)
  expect(Math.abs(box(back) - box(now))).toBeLessThan(3)
  // the accent has an edit of its own, so the width of its base is not its own
  const tilde = await read('ntilde')
  await lab.store.save({ ...now, glyphEdits: { ntilde: { lsb: 4 } } }, { author: 'designer', message: 'x' })
  expect(tilde).toEqual(await read('ntilde'))
})
