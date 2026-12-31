import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fracturaProject, isItalic, newProject, type Project } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import { createApp } from './app'
import { createLab } from './lab'
import type { Release } from './release'

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, json?: unknown) => {
  const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any }
}
const pairs = async () => Object.fromEntries(((await call('GET', '/api/projects')).body as { id: string; pair?: { id: string; half: string } }[]).map((p) => [p.id, p.pair]))
const mate = async (id: string) => (await lab.store.companion(id))?.project.id

/** What Font Bakery failed; a run that left no results counts as one. */
const failures = (g: { error?: string; counts: Record<string, number> }) => (g.error || !g.counts.PASS ? 1 : 0) + (g.counts.FAIL ?? 0) + (g.counts.ERROR ?? 0) + (g.counts.FATAL ?? 0)

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-italic-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Romana', 'romana', STARTS.find((s) => s.id === 'romana')!.make)
})
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

/** What a blocked release of `id` has to say of the release there is when it is asked: its number, or nothing when none went out. */
const before = async (id: string) => {
  const rev: number | undefined = await Bun.file(join(root, id, 'build', 'release.json')).json().then((m) => m.rev, () => undefined)
  return rev === undefined ? { data: {}, intact: '' } : { data: { earlier: { rev } }, intact: ` El release anterior (rev ${rev}) sigue intacto.` }
}

test('the italic is a new project tied to its upright, which stays as it was', async () => {
  const before = await call('GET', '/api/projects/romana'), history = await lab.store.history('romana')
  const { status, body } = await call('POST', '/api/projects/romana/italic', {})
  expect([status, body.id, body.meta.family, isItalic(body as Project)]).toEqual([201, 'romana-italica', 'Romana', true])
  expect([(await call('GET', '/api/projects/romana')).body, await lab.store.history('romana')]).toEqual([before.body, history])
  const p = await pairs()
  expect([p.romana!.half, p['romana-italica']!.half, p.romana!.id === p['romana-italica']!.id]).toEqual(['upright', 'italic', true])
  expect([await mate('romana'), await mate('romana-italica')]).toEqual(['romana-italica', 'romana'])
  const twice = await call('POST', '/api/projects/romana/italic', {})
  expect([twice.status, twice.body.companion]).toEqual([409, 'romana-italica'])
  expect((await call('POST', '/api/projects/romana-italica/italic', {})).status).toBe(422)
})

test('the tie outlives a new name, an older revision and another id', async () => {
  const p: Project = (await call('GET', '/api/projects/romana')).body
  await call('PUT', '/api/projects/romana', { project: { ...p, meta: { ...p.meta, family: 'Otra' } } })
  await call('POST', '/api/projects/romana/restore', { rev: 0 })
  expect(await mate('romana')).toBe('romana-italica')
  const { entry, pair } = (await call('DELETE', '/api/projects/romana-italica')).body
  expect([pair.half, await mate('romana')]).toEqual(['italic', undefined])
  // a lab from before the bin held the ids could give this one away
  await Bun.write(join(root, 'romana-italica', 'project.json'), JSON.stringify(newProject('romana-italica', 'Intrusa')))
  expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe('romana-italica-2')
  expect([await mate('romana'), await mate('romana-italica-2'), await mate('romana-italica')]).toEqual(['romana-italica-2', 'romana', undefined])
})

test('with its half gone a family can have another; the old one comes back on its own and can be tied by hand', async () => {
  const { entry } = (await call('DELETE', '/api/projects/romana-italica-2')).body
  const next = (await call('POST', '/api/projects/romana/italic', {})).body.id
  const old = (await call('POST', `/api/trash/${entry}/restore`, {})).body.id
  expect([await mate('romana'), await mate(old)]).toEqual([next, undefined])
  expect((await call('POST', `/api/projects/${old}/pair`, { with: 'romana' })).status).toBe(409)
  await call('DELETE', `/api/projects/${next}`)
  expect((await call('POST', `/api/projects/${old}/pair`, { with: 'romana-italica' })).status).toBe(200)
  await call('DELETE', '/api/projects/romana-italica')
  expect((await call('POST', `/api/projects/${old}/pair`, { with: 'romana' })).body).toEqual({ upright: 'romana', italic: old })
  expect(await mate('romana')).toBe(old)
  expect((await call('POST', `/api/projects/${old}/pair`, { with: old })).status).toBe(422)
})

test('only an upright of the letter engine has an italic to derive', async () => {
  await lab.store.create('Gótica', 'gotica', fracturaProject)
  const no = await call('POST', '/api/projects/gotica/italic', {})
  expect([no.status, no.body.error]).toEqual([422, expect.stringContaining('biblioteca')])
  expect((await call('POST', '/api/projects/nadie/italic', {})).status).toBe(404)
})

test('a release stopped by the other half says which half, as data and in words', async () => {
  const id = (await mate('romana'))!, p: Project = (await call('GET', `/api/projects/${id}`)).body
  const empty = { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: '', adv: 500 }])) }
  const put = await call('PUT', `/api/projects/${id}`, { project: { ...p, glyphEdits: { ...p.glyphEdits, n: { drawing: empty } } } })
  expect(put.status).toBe(200)
  try {
    const r = await call('POST', '/api/projects/romana/release', {})
    expect([r.status, r.body]).toEqual([409, { error: 'Release bloqueado por la cursiva: esta letra tiene el dibujo vacío: n. Dibújalas o quita su dibujo.', code: 'drawings-empty', data: { half: 'italic', glyphs: ['n'] } }])
  } finally {
    // the tests after this one release the pair
    await call('POST', `/api/projects/${id}/restore`, { rev: p.rev })
  }
})

test('either half releases the whole family, and QA finds nothing to fail', async () => {
  const italic = (await mate('romana'))!, r: Release = (await call('POST', `/api/projects/${italic}/release`, {})).body, names = r.files.map((f) => f.name)
  expect(names).toEqual(expect.arrayContaining(['static/Romana-Regular.ttf', 'static/Romana-Italic.ttf', 'static/Romana-BoldItalic.ttf', 'variable/Romana[wght].ttf', 'variable/Romana-Italic[wght].ttf', 'fonts.css']))
  expect(new Set(names).size).toBe(names.length)
  expect([r.companion?.id, r.css.match(/font-style: italic/g)!.length, r.css.match(/font-style: normal/g)!.length, r.css.match(/Metric-matched/g)!.length]).toEqual(['romana', 4, 4, 1])
  const qa = (await call('POST', '/api/projects/romana/qa', {})).body
  expect([qa.companion.id, qa.note, qa.ots.length, qa.ots.every((o: { pass: boolean }) => o.pass)]).toEqual([italic, undefined, 24, true])
  expect(qa.fontbakery.map(failures)).toEqual([0, 0])
}, 240_000)

test('an italic is born with the skin of its upright, and a skin that breaks the axis of one half leaves the family with one font per weight', async () => {
  const skin = { id: 'cortes', seed: 5, knobs: { hueco: 20 } }
  await lab.store.create('Vestida', 'vestida', (id, name) => ({ ...STARTS.find((s) => s.id === 'didona')!.make(id, name), skin }))
  const italic: Project = (await call('POST', '/api/projects/vestida/italic', {})).body
  expect(italic.skin).toEqual(skin)
  // the dashboard learns from the event whether the other half still has a variable font
  const told: unknown[] = [], off = lab.bus.subscribe((e) => { if (e.event === 'project:updated') told.push((e.data as { fixed: boolean }).fixed) })
  await call('PUT', `/api/projects/${italic.id}`, { project: { ...italic, skin: { id: 'facetas', seed: 1, knobs: {} } } })
  await call('PUT', '/api/projects/vestida', { project: await lab.store.get('vestida') })
  off()
  expect(told).toEqual([false, true])
  const listed = (await call('GET', '/api/projects')).body as { id: string; fixed?: boolean }[]
  expect(['vestida', italic.id].map((id) => listed.find((p) => p.id === id)!.fixed)).toEqual([true, undefined])

  const r: Release = (await call('POST', '/api/projects/vestida/release', {})).body, names = r.files.map((f) => f.name)
  expect(names.filter((n) => n.startsWith('static/')).length).toBe(6)
  expect(names.filter((n) => n.includes('[wght]'))).toEqual([])
  // every weight of both halves has its own face, and every face its file
  const faces = [...r.css.matchAll(/url\("([^"]+)"\)[^}]*font-weight: (\d+);\s*font-style: (\w+)/g)].map(([, file, weight, style]) => [file, weight, style])
  expect(faces.map(([, w, s]) => `${s} ${w}`)).toEqual(['normal 300', 'normal 400', 'normal 700', 'italic 300', 'italic 400', 'italic 700'])
  expect(faces.every(([file, , s]) => names.includes(file) && file.includes('Italic') === (s === 'italic'))).toBe(true)
  expect(r.css).not.toContain('variations')
  const html = await Bun.file(join(root, 'vestida', 'build', 'specimen.html')).text()
  expect(html.match(/class="row"/g)!.length).toBe(6)
  const qa = (await call('POST', '/api/projects/vestida/qa', {})).body
  expect(qa.ots.every((o: { pass: boolean }) => o.pass)).toBe(true)
  expect(qa.fontbakery.map(failures)).toEqual([0])
}, 240_000)

test('halves whose files would share a name do not go out', async () => {
  const id = (await mate('romana'))!, p: Project = (await call('GET', `/api/projects/${id}`)).body
  try {
    await call('PUT', `/api/projects/${id}`, { project: { ...p, masters: p.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, slant: 0 } })) } })
    const was = await before('romana'), r = await call('POST', '/api/projects/romana/release', {})
    const sentence = 'Release bloqueado: la cursiva tiene algún master sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus masters.'
    expect([r.status, r.body]).toEqual([409, { error: sentence + was.intact, code: 'italic-upright', data: was.data }])
  } finally {
    await call('POST', `/api/projects/${id}/restore`, { rev: p.rev })
  }
})

test('an upright with a slanted master does not go out with its italic', async () => {
  const p: Project = (await call('GET', '/api/projects/romana')).body
  try {
    const put = await call('PUT', '/api/projects/romana', { project: { ...p, masters: p.masters.map((m, i) => (i ? m : { ...m, params: { ...m.params, slant: 8 } })) } })
    expect(put.status).toBe(200)
    const was = await before('romana'), r = await call('POST', '/api/projects/romana/release', {})
    const sentence = 'Release bloqueado: la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos.'
    expect([r.status, r.body]).toEqual([409, { error: sentence + was.intact, code: 'upright-slanted', data: was.data }])
  } finally {
    await call('POST', '/api/projects/romana/restore', { rev: p.rev })
  }
})

test('an italic alone still goes out, and QA says what it misses', async () => {
  const id = (await mate('romana'))!
  await call('DELETE', '/api/projects/romana')
  const qa = (await call('POST', `/api/projects/${id}/qa`, {})).body
  expect([qa.companion, qa.note]).toEqual([undefined, expect.stringContaining('redonda')])
  const fails = qa.fontbakery.flatMap((g: { issues: { id: string; status: string }[] }) => g.issues.filter((i) => i.status === 'FAIL').map((i) => i.id))
  expect(new Set(fails)).toEqual(new Set(['opentype/STAT/ital_axis']))
}, 240_000)
