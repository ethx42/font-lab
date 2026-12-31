import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Project, buildMaster, contoursOf, defaultMaster, mapContour, projectToIR, registerSkin, skinCache } from '@lab/engine'
import { startOf } from '@lab/lettering/src/starts'
import { createApp } from './app'
import { createLab } from './lab'
import { cutFamilies, fontsCss, specimenHtml } from './release'
import { renderSvg } from './render'

// a skin is a module that signs itself in: nothing else in the lab knows this one
registerSkin('prueba', {
  label: 'Prueba', note: 'Sube cada letra.', on: 'contours',
  knobs: { alto: { label: 'Alto', min: 0, max: 100, default: 40, step: 1, hint: 'cuánto sube' } },
  caution: (p) => (p.masters.length > 1 ? 'Aquí sube demasiado.' : undefined),
  dress: (d, c, _glyph, { knobs }) => ({ contours: contoursOf(d, c).map((k) => mapContour(k, ({ x, y }) => ({ x, y: y + knobs.alto }))) }),
})

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const post = async (path: string, json: unknown) => { const r = await app.request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) }); return { status: r.status, body: (await r.json()) as any } }
const tool = (name: string, input: unknown) => post(`/api/tools/${name}`, { projectId: 'x', input })
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-skin-')); lab = createLab({ root }); app = createApp(lab); await lab.store.create('X', 'x') })
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('a skin from outside is listed, proposed with its caution, bounded, accepted and drawn', async () => {
  const plain: Project = await lab.store.get('x')
  expect((await tool('list_skins', {})).body.data.skins).toContainEqual(expect.objectContaining({ id: 'prueba', label: 'Prueba', static: false, caution: 'Aquí sube demasiado.' }))
  const r = await tool('set_skin', { id: 'prueba', knobs: { alto: 900 }, rationale: 'r' })
  expect([r.status, (await lab.store.get('x')).rev]).toEqual([200, plain.rev])
  expect(r.body.text).toContain('Aquí sube demasiado.')
  expect(r.body.text).toContain('alto was 900: it stays at 100 (0 to 100, step 1).')
  expect((await tool('set_skin', { id: null, rationale: 'r' })).status).toBe(400)
  expect((await tool('set_skin', { id: 'prueba', knobs: { ancho: 1 }, rationale: 'r' })).body.error).toContain('have: alto')
  const { project } = (await post(`/api/proposals/${r.body.data.proposalId}/accept`, {})).body
  expect(project.skin).toEqual({ id: 'prueba', seed: 0, knobs: { alto: 100 } })
  const foot = (p: Project) => Math.min(...buildMaster(p, defaultMaster(p), new Set(['H']))[0].contours.flat().map((k) => k.p0.y))
  expect(foot(project)).toBe(foot(plain) + 100)
  expect(projectToIR(project).axes).toHaveLength(1)
})

test('a preview dresses only the letters of its text', async () => {
  const p: Project = { ...(await lab.store.get('x')), skin: { id: 'prueba', seed: 9, knobs: {} } }, before = skinCache().letters
  expect(renderSvg(p, { text: 'nono', rows: [{}] }).match(/<path/g)).toHaveLength(4)
  expect(skinCache().letters - before).toBe(2)
})

const wear = async (skin?: Project['skin']) => { const { skin: _, ...p } = await lab.store.get('x'); return lab.store.save({ ...p, ...(skin && { skin }) }, { author: 'designer', message: 'x' }) }
const propose = async (input: object) => (await tool('set_skin', { rationale: 'r', ...input })).body.data.proposalId as string
const accept = (id: string) => post(`/api/proposals/${id}/accept`, {})

test('a skin proposal carries only what it asks for: what the designer or another proposal changed meanwhile stays', async () => {
  await wear({ id: 'hueso', seed: 7, knobs: { cuernos: 0.2 } })
  const a = await propose({ id: 'hueso', knobs: { calado: 0.1 } }), b = await propose({ id: 'hueso', knobs: { azar: 0.9 } })
  await wear({ id: 'hueso', seed: 55, knobs: { cuernos: 0.8 } })
  expect([(await accept(a)).status, (await accept(b)).status]).toEqual([200, 200])
  expect((await lab.store.get('x')).skin).toEqual({ id: 'hueso', seed: 55, knobs: { cuernos: 0.8, calado: 0.1, azar: 0.9 } })
  expect((await tool('list_proposals', {})).body.text).toContain('Piel: Hueso (calado)')
})

test('a retune never puts back a skin taken off since', async () => {
  await wear({ id: 'hueso', seed: 7, knobs: {} })
  const id = await propose({ id: 'hueso', knobs: { calado: 0.1 } })
  await wear()
  const no = await accept(id)
  expect([no.status, no.body.error, (await lab.store.get('x')).skin]).toEqual([409, expect.stringContaining('ya no está puesta'), undefined])
})

test('knobs: inherited names are strangers, counts are whole, and nothing to change is said', async () => {
  await wear({ id: 'eco', seed: 1, knobs: {} })
  expect((await tool('set_skin', { id: 'eco', knobs: { constructor: 3 }, rationale: 'r' })).body.error).toContain('has no knob constructor')
  expect((await tool('set_skin', { id: 'eco', knobs: { anillos: 2.6 }, rationale: 'r' })).body.text).toContain('anillos was 2.6: it stays at 3')
  expect((await tool('set_skin', { id: 'eco', rationale: 'r' })).status).toBe(400)
})

test('cuts of one weight get a family each when there is no variable font, and keep the one name when there is', () => {
  const p = startOf('prisma')!.make('p', 'P'), ir = projectToIR(p)
  const named = (x: typeof ir) => { const fam = [...cutFamilies(x).values()]; return x.masters.map((m, i) => [m.style, fam[i]]) }, cuts = [['Regular', 'P'], ['Stencil', 'P Stencil'], ['Black', 'P'], ['Black Stencil', 'P Stencil']]
  expect(named({ ...ir, axes: [] })).toEqual(cuts)
  // nothing keeps two masters from sharing a display name
  expect(named({ ...ir, axes: [], masters: ir.masters.map((m) => ({ ...m, name: 'Igual' })) })).toEqual(cuts)
  expect(new Set(cutFamilies(ir).values())).toEqual(new Set(['P']))
  const files = ir.masters.map((m) => ({ name: `web/P-${m.style.replace(/ /g, '')}.woff2`, kind: 'woff2', bytes: 1, url: `/build/${m.style}` }))
  const css = fontsCss({ ...ir, axes: [] }, files, { local: ['Arial'], sizeAdjust: 100, ascentOverride: 90, descentOverride: 20, lineGapOverride: 0, reference: 'Arial' })
  const faces = [...css.matchAll(/font-family: (.+);\n.*\n\s*font-weight: (\d+);\n\s*font-style: (\w+)/g)].map((m) => m.slice(1).join())
  expect([faces.length, new Set(faces).size]).toEqual([4, 4])
  // the project keeps its masters in another order than the font
  const rows = [...specimenHtml(p, { ...ir, axes: [] }).matchAll(/class="tag">([A-Z][\w ]*?) \d+<\/span><p style="([^"]*)"/g)].map(([, name, style]) => [name, style.includes('P Stencil')])
  expect(Object.fromEntries(rows)).toEqual({ Regular: false, Stencil: true, Black: false, 'Black Stencil': true })
})

/** A wght and a STEN axis (default 0): a place may be written whole or leave out the axis where it stands at the default. */
const whole = () => startOf('prisma')!.make('p', 'P')
const short = (at: Record<string, number>) => Object.fromEntries(Object.entries(at).filter(([tag, v]) => v !== { wght: 400, STEN: 0 }[tag]))
const shortMasters = (p: Project): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, location: short(m.location) })) })
const shortInstances = (p: Project): Project => ({ ...p, instances: p.instances.map((i) => ({ ...i, location: short(i.location) })) })
// a skin that breaks the axis leaves the IR without axes: one file per master
const still = (p: Project) => ({ ...projectToIR(p), axes: [] })
const rowsOf = (html: string) => [...html.matchAll(/class="tag">([A-Z][\w ]*?) \d+<\/span><p style="([^"]*)"/g)].map(([, name, style]) => [name, /font-family:&#34;(.*?)&#34;/.exec(style!)?.[1] ?? 'P'])
const filesOf = (ir: ReturnType<typeof still>) => ir.masters.map((m) => ({ name: `web/P-${m.style.replace(/ /g, '')}.woff2`, kind: 'woff2', bytes: 1, url: `/build/${m.style}` }))
/** The family `fontsCss` gives the file of each cut, under `style` (normal or italic). */
const declared = (css: string, style = 'normal') => Object.fromEntries([...css.matchAll(/font-family: "(.+)";\n\s*src: url\("(.+?)"\).*\n\s*font-weight: \d+;\n\s*font-style: (\w+)/g)].filter((m) => m[3] === style).map((m) => [m[2], m[1]]))
const noFallback = { local: ['Arial'], sizeAdjust: 100, ascentOverride: 90, descentOverride: 20, lineGapOverride: 0, reference: 'Arial' }
const CUTS = { Regular: 'P', Stencil: 'P Stencil', Black: 'P', 'Black Stencil': 'P Stencil' }

test('without a variable font, a cut whose master leaves an axis out is a row of the specimen', () => {
  const p = shortMasters(whole())
  expect(Object.fromEntries(rowsOf(specimenHtml(p, still(p))))).toEqual(CUTS)
})

test('without a variable font, a cut whose instance leaves an axis out is a row of the specimen', () => {
  const p = shortInstances(whole())
  expect(Object.fromEntries(rowsOf(specimenHtml(p, still(p))))).toEqual(CUTS)
})

test('a cut whose master leaves an axis out wears in the specimen the family fonts.css gives its file', () => {
  // Stencil is at the default weight and says only STEN
  const p = shortMasters(whole()), ir = still(p), faces = declared(fontsCss(ir, filesOf(ir), noFallback))
  const rows = Object.fromEntries(rowsOf(specimenHtml({ ...p, instances: whole().instances }, ir)))
  expect(faces).toEqual(CUTS)
  expect(rows).toEqual(faces)
})

test('two masters at one place, with a file each, have a family each', () => {
  // no instance stands there, so each is named after itself; one of them also names a tag that is no axis
  const w = whole(), plain = w.masters.find((m) => m.location.wght === 400 && m.location.STEN === 0)!
  const other = { ...plain, id: 'otro', name: 'Otro', location: { ...plain.location, GONE: 5 } }
  const p = { ...w, masters: [plain, other], instances: w.instances.filter((i) => i.name === 'Black') }, ir = still(p)
  expect(ir.masters.map((m) => m.location)).toEqual([{ wght: 400, STEN: 0 }, { wght: 400, STEN: 0 }])
  expect(declared(fontsCss(ir, filesOf(ir), noFallback))).toEqual({ [plain.name.replace(/ /g, '')]: 'P', Otro: 'P Otro' })
})

test('one place written two ways is one family', () => {
  const p = whole(), ir = still(p)
  // the font says every axis; the document leaves some out
  expect(Object.fromEntries(rowsOf(specimenHtml(shortMasters(p), ir)))).toEqual(CUTS)
})

test('the italic of a pair finds its cuts and their families the same way', () => {
  const p = whole(), slanted: Project = { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, slant: 10 } })) }
  const italic = shortInstances(slanted), ir = still(p), italicIr = still(italic)
  const faces = declared(fontsCss(ir, filesOf(ir), noFallback, { ir: italicIr, files: filesOf(italicIr) }), 'italic')
  const rows = Object.fromEntries(rowsOf(specimenHtml(p, ir, italic, italicIr).split('>Cursiva<')[1]!))
  expect(rows).toEqual({ Regular: faces.Italic, Stencil: faces['Stencil Italic'], Black: faces['Black Italic'], 'Black Stencil': faces['Black Stencil Italic'] })
})
