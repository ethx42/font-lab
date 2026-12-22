import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Project, buildMaster, contoursOf, defaultMaster, mapContour, projectToIR, registerSkin, skinCache } from '@lab/engine'
import { createApp } from './app'
import { createLab } from './lab'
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
afterAll(async () => { lab.stop(); await rm(root, { recursive: true, force: true }) })

test('a skin from outside is listed, proposed with its caution, bounded, accepted and drawn', async () => {
  const plain: Project = await lab.store.get('x')
  expect((await tool('list_skins', {})).body.data.skins).toContainEqual(expect.objectContaining({ id: 'prueba', label: 'Prueba', static: false, caution: 'Aquí sube demasiado.' }))
  const r = await tool('set_skin', { id: 'prueba', knobs: { alto: 900 }, rationale: 'r' })
  expect([r.status, (await lab.store.get('x')).rev]).toEqual([200, plain.rev])
  expect(r.body.text).toContain('Aquí sube demasiado.')
  expect(r.body.text).toContain('alto was 900, out of range: it stays at 100 (0 to 100).')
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
