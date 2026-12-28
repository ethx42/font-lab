import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FONT_ROOT, breedLitter, buildWithParams, fontBreed, fontLock, fontProject, fontProposal, masterParams, type Project } from '@lab/engine'
import { createApp } from './app'
import { createLab } from './lab'
import { applyPatch } from './patch'
import { ProposalPatchSchema } from './specs'

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const req = (path: string, json?: unknown) => app.request(path, json === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-criadero-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})
afterAll(async () => {
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

const outlines = (p: Project) => p.masters.map((m) => buildWithParams(p, masterParams(m), new Set(['a', 'aacute', 'n', 'H'])).map((g) => g.contours))

test('a bred child travels as one ordinary proposal and, accepted, is exactly the child', async () => {
  const p: Project = await (await req('/api/projects/demo')).json()
  const locks = new Set([fontLock.glyph('a')])
  const kid = breedLitter(fontBreed(p), { parents: [FONT_ROOT], generation: 0, seed: 2, level: 'mas', locks }).children[3].genome
  const { title, rationale, patch } = fontProposal(p, kid, [{ generation: 0, picks: [3], level: 'mas', locks: [...locks] }])
  expect(ProposalPatchSchema.safeParse(patch).success).toBe(true)
  expect(outlines(applyPatch(p, patch))).toEqual(outlines(fontProject(p, kid)))
  // the dashboard applies fontProject: the same masters and per-glyph edits an accepted proposal leaves
  const [merged, applied] = [applyPatch(p, patch), fontProject(p, kid)]
  expect([merged.masters, merged.glyphEdits]).toEqual([applied.masters, applied.glyphEdits])
  const made = await req('/api/projects/demo/proposals', { author: 'designer:criadero', title, rationale, patch })
  expect(made.status).toBe(201)
  const { project } = await (await req(`/api/proposals/${(await made.json()).id}/accept`, {})).json()
  expect(outlines(project)).toEqual(outlines(fontProject(p, kid)))
  // the locked letter, measured from its own ink edge (it keeps the new rhythm)
  const held = (q: Project) => q.masters.map((m) => buildWithParams(q, masterParams(m), new Set(['a', 'aacute'])).map((g) => g.contours.flat().map((s) => [s.p0.x - g.lsb, s.p0.y, s.p1.x - g.lsb, s.p1.y])))
  const [now, was] = [held(project).flat(3), held(p).flat(3)]
  expect(Math.max(...now.map((v, i) => Math.abs(v - was[i])))).toBeLessThan(1e-9)
  expect(outlines(project)).not.toEqual(outlines(p))
})
