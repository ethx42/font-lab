import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject, outerLibrary, projectProblem, registerLibrary, wholePlaces, type Project } from '@lab/engine'
import { startOf } from '@lab/lettering/src/starts'
import { createApp } from './app'
import { checkProject } from './gate'
import { createLab } from './lab'
import { createReleaser } from './release'
import { WorkerError } from './worker'
import { specimen } from './tools'
import * as ir from './ir'

let root: string, lab: ReturnType<typeof createLab>
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-places-')); lab = createLab({ root }) })
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

test('a specimen names the instance at its place, also one that leaves an axis out', async () => {
  const x = newProject('dos', 'Dos')
  await lab.store.create('Dos', 'dos', () => ({ ...x, axes: [...x.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }], masters: x.masters.map((m) => ({ ...m, location: { ...m.location, GROW: 0 } })), instances: [{ name: 'Plain', location: { wght: 400 }, weightClass: 400 }] }))
  const drawn = spyOn(ir, 'renderPng')
  await specimen(lab, 'dos', { text: 'n', locations: [400, { wght: 400, GROW: 50 }] as never })
  expect(drawn.mock.calls[0]![1].rows!.map((r) => r.label)).toEqual(['Plain', 'wght 400 GROW 50'])
  drawn.mockRestore()
})

const app = () => createApp(lab)
const call = async (method: string, path: string, json?: unknown) => {
  const r = await app().request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any, mark: r.headers.get('X-Document-Mark') }
}

const size = { tag: 'opsz', name: 'Size', min: 12, default: 12, max: 72 }
/** A master at each corner of weight and size, every instance at the small size, and few letters. */
const corners = (id: string): Project => {
  const q = newProject(id, id.toUpperCase())
  return { ...q, blank: { kept: ['n'] }, axes: [...q.axes, size], masters: q.masters.flatMap((m) => [12, 72].map((opsz) => ({ ...m, id: `${m.id}${opsz}`, location: { ...m.location, opsz } }))), instances: q.instances.map((i) => ({ ...i, location: { ...i.location, opsz: 12 } })) }
}
const file = (id: string) => join(root, id, 'project.json')
const revision = (id: string, rev = 0) => join(root, id, 'history', `${rev}.json`)
const onDisk = async (path: string) => JSON.parse(await readFile(path, 'utf8'))
const edit = async (path: string, change: (d: any) => void) => {
  const d = await onDisk(path)
  change(d)
  await writeFile(path, JSON.stringify(d, null, 2))
}
/** The place of the master `id`, or of the instance of that name. */
const at = (p: any, id: string) => (p.masters.find((m: any) => m.id === id) ?? p.instances.find((i: any) => i.name === id)).location
const set = (id: string, location: Record<string, number>) => (p: any) => { (p.masters.find((m: any) => m.id === id) ?? p.instances.find((i: any) => i.name === id)).location = location }
/** A typeface of the lab whose file, and whose first revision when said, somebody then edited by hand. */
const byHand = async (id: string, change: (p: any) => void, history = false) => {
  await lab.store.create(id, id, () => corners(id))
  await edit(file(id), change)
  if (history) await edit(revision(id), (s) => change(s.project))
}
const short = set('regular12', { wght: 400 })
const WHOLE = { wght: 400, opsz: 12 }
const said = (run: Promise<unknown>) => run.then(() => 'ok', (e: Error) => e.message)
const answered = (r: { status: number; body: any }) => [r.status, r.body?.error]
/** A second save, so that the first revision is one of the past. */
const movedOn = (id: string) => lab.store.update(id, (p) => ({ ...p, meta: { ...p.meta, designer: 'D' } }), { author: 'a', message: 'm' })
/** What is read of a typeface, sent back as a save. */
const sendBack = async (id: string, change: (p: any) => void = () => {}, author = 'designer') => {
  const got = await call('GET', `/api/projects/${id}`)
  change(got.body)
  return call('PUT', `/api/projects/${id}`, { project: got.body, author, message: 'm', basedOn: got.mark })
}

// ---------- the file ----------

test('a file edited by hand opens with its places whole, and reading it writes nothing and answers the same twice', async () => {
  await byHand('read', (p) => { short(p); set('Bold', { wght: 700 })(p) })
  const before = await readFile(file('read'), 'utf8'), one = await call('GET', '/api/projects/read'), two = await call('GET', '/api/projects/read')
  expect([at(one.body, 'regular12'), at(one.body, 'Bold')]).toEqual([WHOLE, { wght: 700, opsz: 12 }])
  expect([two.body, two.mark]).toEqual([one.body, one.mark])
  expect(await readFile(file('read'), 'utf8')).toBe(before)
})

test('what was opened of such a file can be saved, and the save writes the axis', async () => {
  await byHand('saved', short)
  expect(answered(await sendBack('saved'))).toEqual([200, undefined])
  expect(at(await onDisk(file('saved')), 'regular12')).toEqual(WHOLE)
})

test('a file without a list of instances has its masters completed all the same', async () => {
  await byHand('bare', (p) => { short(p); delete p.instances })
  const before = await readFile(file('bare'), 'utf8')
  expect(at((await call('GET', '/api/projects/bare')).body, 'regular12')).toEqual(WHOLE)
  expect(await readFile(file('bare'), 'utf8')).toBe(before)
})

test('a file with a master under a mistyped tag opens with that master as it is written, and saving it is refused with the tag', async () => {
  await byHand('typo', set('regular12', { wght: 400, opzs: 12 }))
  const before = await readFile(file('typo'), 'utf8')
  expect(at((await call('GET', '/api/projects/typo')).body, 'regular12')).toEqual({ wght: 400, opzs: 12 })
  const r = await sendBack('typo')
  expect([r.status, r.body.error]).toEqual([400, expect.stringMatching(/regular12.*opzs/)])
  expect(await readFile(file('typo'), 'utf8')).toBe(before)
})

test('a file whose short master would land on another is not made whole: it opens, and saving it is refused with both names', async () => {
  await byHand('pair', set('regular72', { wght: 400 }))
  const before = await readFile(file('pair'), 'utf8')
  expect(at((await call('GET', '/api/projects/pair')).body, 'regular72')).toEqual({ wght: 400 })
  const r = await sendBack('pair')
  expect([r.status, r.body.error]).toEqual([400, expect.stringMatching(/regular72.*regular12/)])
  expect(await readFile(file('pair'), 'utf8')).toBe(before)
})

// ---------- the history ----------

test('a file and its history short alike take a change that says nothing of what it was made on: it is not another version', async () => {
  await byHand('unsaid', short, true)
  expect(await said(lab.store.update('unsaid', (p) => ({ ...p, meta: { ...p.meta, designer: 'D' } }), { author: 'a', message: 'm' }))).toBe('ok')
  expect(at(await onDisk(file('unsaid')), 'regular12')).toEqual(WHOLE)
})

test('a short instance, in the file and in its history, does not turn the next unsaid change into another version', async () => {
  await byHand('lone', set('Bold', { wght: 700 }), true)
  expect(await said(lab.store.update('lone', (p) => ({ ...p, meta: { ...p.meta, designer: 'D' } }), { author: 'a', message: 'm' }))).toBe('ok')
})

test('an agent proposes on a file edited by hand, and the proposal is accepted', async () => {
  await byHand('agent', short, true)
  const made = await lab.store.propose('agent', { author: 'a', title: 't', rationale: 'r', patch: { meta: { designer: 'D' } } }).catch((e: Error) => e.message)
  expect(typeof made).toBe('object')
  expect(await said(lab.store.resolve((made as { id: string }).id, 'accepted'))).toBe('ok')
  expect(at(await onDisk(file('agent')), 'regular12')).toEqual(WHOLE)
})

test('an old revision is read whole, with the mark of what is read, and stays as it was written', async () => {
  await byHand('old', short, true)
  const before = await readFile(revision('old'), 'utf8')
  const was = await call('GET', '/api/projects/old/history/0'), now = await call('GET', '/api/projects/old')
  expect([at(was.body.project, 'regular12'), was.mark === now.mark]).toEqual([WHOLE, true])
  expect(await readFile(revision('old'), 'utf8')).toBe(before)
})

test('a revision that leaves an axis out is restored whole', async () => {
  await byHand('back', () => {})
  await movedOn('back')
  await edit(revision('back'), (s) => short(s.project))
  expect(answered(await call('POST', '/api/projects/back/restore', { rev: 0 }))).toEqual([200, undefined])
  expect(at(await onDisk(file('back')), 'regular12')).toEqual(WHOLE)
})

test('a revision whose short master would land on another is not restored, and both are named', async () => {
  await byHand('crowd', () => {})
  await movedOn('crowd')
  await edit(revision('crowd'), (s) => set('regular72', { wght: 400 })(s.project))
  const r = await call('POST', '/api/projects/crowd/restore', { rev: 0 })
  expect([r.status, r.body.error]).toEqual([422, expect.stringContaining('no le encaja «masters.regular72»')])
  expect(r.body.data.reason).toMatch(/regular72.*regular12/)
})

test('a damaged file goes back to a revision that leaves an axis out, and it is written whole', async () => {
  await byHand('mend', () => {})
  await movedOn('mend')
  // the newest revision is the short one: the way back is that one, not one further back
  await edit(revision('mend', 1), (s) => short(s.project))
  await writeFile(file('mend'), '{\n  "rev": 1,\n  "id": "me')
  const digest = (await call('GET', '/api/projects?all=1')).body.find((x: any) => x.id === 'mend').trouble.digest
  const r = await call('POST', '/api/projects/mend/repair', { digest })
  expect([...answered(r), r.body.from]).toEqual([200, undefined, 1])
  expect(at(await onDisk(file('mend')), 'regular12')).toEqual(WHOLE)
})

test('a revision that holds no typeface, or whose file holds nothing, is refused and named', async () => {
  await byHand('empty', () => {})
  await edit(revision('empty'), (s) => { delete s.project })
  await byHand('nothing', () => {})
  await writeFile(revision('nothing'), 'null')
  for (const id of ['empty', 'nothing']) {
    const r = await call('GET', `/api/projects/${id}/history/0`)
    expect([id, r.status, r.body.data]).toEqual([id, 422, expect.objectContaining({ rev: 0, kind: 'damaged' })])
  }
})

// ---------- the bin ----------

test('a typeface edited by hand goes to the bin and comes back, read whole', async () => {
  await byHand('bin', short, true)
  const gone = await lab.store.remove('bin')
  const back = await lab.store.recover(gone.entry).then((p) => at(p, 'regular12'), (e: Error) => e.message)
  expect(back).toEqual(WHOLE)
})

test('one with a master under a mistyped tag comes back as it was; under another id it would have to be written again, so it stays, and the tag is named', async () => {
  await byHand('lost', set('regular12', { wght: 400, opzs: 12 }))
  const before = await readFile(file('lost'), 'utf8'), gone = await lab.store.remove('lost')
  await byHand('lost', () => {})
  const r = await call('POST', `/api/trash/${gone.entry}/restore`)
  expect([r.status, r.body.error, r.body.reason]).toEqual([409, expect.stringContaining('no le encaja «masters.regular12»'), expect.stringMatching(/regular12.*opzs/)])
  expect((await lab.store.trashed()).map((x) => x.entry)).toContain(gone.entry)
  await lab.store.remove('lost')
  await lab.store.recover(gone.entry)
  expect(await readFile(file('lost'), 'utf8')).toBe(before)
})

// ---------- the door ----------

test('the door completes a place that leaves an axis out, of a master as of an instance, and gives a whole typeface back as it came', () => {
  const whole = corners('door'), p = structuredClone(whole)
  short(p)
  set('Bold', { wght: 700 })(p)
  expect(checkProject(whole)).toBe(whole)
  expect([at(checkProject(p), 'regular12'), at(checkProject(p), 'Bold')]).toEqual([WHOLE, { wght: 700, opsz: 12 }])
})

test('a save that leaves an axis out is taken, stored and answered whole', async () => {
  await lab.store.create('put', 'put', () => corners('put'))
  const r = await sendBack('put', (p) => { for (const x of [...p.masters, ...p.instances]) if (x.location.opsz === 12) delete x.location.opsz }, 'agent')
  expect(answered(r)).toEqual([200, undefined])
  const now = await onDisk(file('put'))
  expect([...r.body.masters, ...r.body.instances, ...now.masters, ...now.instances].filter((x: any) => x.location.opsz === undefined)).toEqual([])
})

test('a new typeface that leaves an axis out is born whole', async () => {
  const p = corners('born')
  short(p)
  expect(await said(lab.store.create('born', 'born', () => p))).toBe('ok')
  expect(at(await onDisk(file('born')), 'regular12')).toEqual(WHOLE)
})

test('a draft sent for a preview may leave an axis out', async () => {
  await lab.store.create('draft', 'draft', () => corners('draft'))
  const { body } = await call('GET', '/api/projects/draft')
  short(body)
  const r = await app().request('/api/projects/draft/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project: body, location: { wght: 400, opsz: 12 } }) })
  expect([r.status, r.headers.get('Content-Type')]).toEqual([200, 'font/ttf'])
}, 120_000)

test('a Bold sent under a mistyped tag is refused with the tag, and is not moved to the default', async () => {
  const two = corners('two')
  const family = { ...two, axes: [two.axes[0]!], masters: two.masters.filter((m) => m.id === 'light12' || m.id === 'bold12').map((m) => ({ ...m, location: { wght: m.location.wght! } })), instances: [] }
  await lab.store.create('two', 'two', () => family)
  const before = await readFile(file('two'), 'utf8')
  const r = await sendBack('two', set('bold12', { wgth: 800 }))
  expect([r.status, r.body.error]).toEqual([400, expect.stringMatching(/bold12.*wgth/)])
  expect(await readFile(file('two'), 'utf8')).toBe(before)
})

test('a master whose missing axis would put it on another one is refused with both names', async () => {
  await lab.store.create('onto', 'onto', () => corners('onto'))
  const r = await sendBack('onto', set('regular72', { wght: 400 }))
  expect([r.status, r.body.error]).toEqual([400, expect.stringMatching(/regular72.*regular12/)])
})

test('of a short master and a mistyped one beside it, the mistyped one is refused, and mending it is enough', async () => {
  await lab.store.create('beside', 'beside', () => corners('beside'))
  const both = (p: any) => { set('regular12', { wght: 400 })(p); set('regular72', { wght: 400, opzs: 72 })(p) }
  expect(answered(await sendBack('beside', both))).toEqual([400, 'invalid project: master "regular72" has no place on the axis opsz, and it names opzs, which is no axis of this typeface'])
  const r = await sendBack('beside', (p) => { both(p); set('regular72', { wght: 400, opsz: 72 })(p) })
  expect([...answered(r), at(r.body, 'regular12')]).toEqual([200, undefined, WHOLE])
})

test('an instance that leaves an axis out under a mistyped tag is refused with its name and the tag', async () => {
  await lab.store.create('itypo', 'itypo', () => corners('itypo'))
  const r = await sendBack('itypo', set('Bold', { wght: 700, opzs: 12 }))
  expect([r.status, r.body?.error]).toEqual([400, expect.stringMatching(/Bold.*opzs/)])
})

test('two instances may stand at one place: that is no fault of a typeface', async () => {
  await lab.store.create('twins', 'twins', () => corners('twins'))
  const r = await sendBack('twins', set('Bold', { wght: 400, opsz: 12 }))
  expect(answered(r)).toEqual([200, undefined])
  expect([at(r.body, 'Regular'), at(r.body, 'Bold')]).toEqual([WHOLE, WHOLE])
})

test('a short instance that lands on another is completed all the same, and both stand, each with its name', async () => {
  await lab.store.create('ionto', 'ionto', () => corners('ionto'))
  const names = corners('ionto').instances.map((i) => i.name)
  const r = await sendBack('ionto', set('Bold', { wght: 400 }))
  expect(answered(r)).toEqual([200, undefined])
  const stored = await onDisk(file('ionto'))
  expect([at(stored, 'Regular'), at(stored, 'Bold'), stored.instances.map((i: any) => i.name)]).toEqual([WHOLE, WHOLE, names])
})

test('a tag that is no axis stays beside a whole place, of a master as of an instance', async () => {
  await lab.store.create('stray', 'stray', () => corners('stray'))
  const r = await sendBack('stray', (p) => { set('bold72', { wght: 800, opsz: 72, GONE: 5 })(p); set('Bold', { wght: 700, opsz: 12, GONE: 5 })(p) })
  expect(answered(r)).toEqual([200, undefined])
  expect([at(r.body, 'bold72'), at(r.body, 'Bold')]).toEqual([{ wght: 800, opsz: 72, GONE: 5 }, { wght: 700, opsz: 12, GONE: 5 }])
})

test('a default changed after the places were written moves neither a master nor an instance', async () => {
  await lab.store.create('later', 'later', () => corners('later'))
  expect(answered(await sendBack('later', (p) => { short(p); set('Bold', { wght: 700 })(p) }))).toEqual([200, undefined])
  expect(answered(await sendBack('later', (p) => { p.axes[1].default = 40 }))).toEqual([200, undefined])
  const now = (await call('GET', '/api/projects/later')).body
  expect([at(now, 'regular12'), at(now, 'Bold')]).toEqual([WHOLE, { wght: 700, opsz: 12 }])
})

// ---------- the release ----------

/** A release of `id`, or its QA, with a compiler that stands in for the real one: what it was asked, and what was answered. */
const released = async (id: string, compile: (p: any) => Promise<unknown>, work = 'release') => {
  const asked: { cmd: string; p: any }[] = []
  const worker = { request: async (cmd: string, p: any) => { asked.push({ cmd, p }); return compile(p) } }
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, worker as never) }, { readOnly: false })
  const r = await on.request(`/api/projects/${id}/${work}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  return { asked, status: r.status, error: ((await r.json()) as any).error as string | undefined }
}
const commands = (r: { asked: { cmd: string }[] }) => r.asked.map((a) => a.cmd)
/** As the real one does with a master that leaves an axis out. */
const choke = async () => { throw new WorkerError('build_release: KeyError: opsz') }
/** A compiler that makes one file, and measures it. */
const works = async (p: any) => {
  if (p.otsPaths) return { ots: [], fontbakery: [] }
  if (!p.outDir) return { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
  const name = 'static/One-Regular.ttf'
  await Bun.write(join(p.outDir, name), 'fuente')
  return { files: [{ name, path: join(p.outDir, name), bytes: 6, kind: 'ttf' }] }
}
/** What the door says of the typeface in that file. */
const doorSays = async (id: string) => projectProblem(wholePlaces(await onDisk(file(id))))!
/** Refused, and the compiler never started: the status, and the whole text. */
const refusedWith = (r: { asked: { cmd: string }[]; status: number; error?: string }, text: string) => expect([commands(r), r.status, r.error]).toEqual([[], 409, text])
const eco = { id: 'eco', seed: 1, knobs: {} }

for (const [id, who, location, why] of [
  ['mistyped', 'regular12', { wght: 400, opzs: 12 }, 'it names opzs, which is no axis'],
  ['landing', 'regular72', { wght: 400 }, 'it would stand where master "regular12" does'],
] as const) {
  test(`a release of a typeface with a ${id} master is refused with what the door says, and nothing is compiled`, async () => {
    await byHand(id, set(who, location))
    const sentence = await doorSays(id)
    expect(sentence).toContain(why)
    refusedWith(await released(id, choke), `Release bloqueado: ${sentence}`)
  })
}

test('a mistyped instance is refused as a master is: it would go out as another style, with no word', async () => {
  await byHand('estilo', set('Bold', { wgth: 700 }))
  const sentence = await doorSays('estilo')
  expect(sentence).toStartWith('instance "Bold" has no place on the axis wght')
  refusedWith(await released('estilo', works), `Release bloqueado: ${sentence}`)
})

test('a mistyped master is refused also under a skin that breaks the axis, where the compiler would not fail', async () => {
  await lab.store.create('piel', 'piel', () => ({ ...corners('piel'), skin: eco }))
  await edit(file('piel'), set('regular12', { wght: 400, opzs: 12 }))
  refusedWith(await released('piel', works), `Release bloqueado: ${await doorSays('piel')}`)
}, 60_000)

test('a QA that has to make the release first is refused the same way', async () => {
  await byHand('revisada', set('regular12', { wght: 400, opzs: 12 }))
  refusedWith(await released('revisada', works, 'qa'), `Release bloqueado: ${await doorSays('revisada')}`)
})

test('a refusal leaves the release there was as it was, byte for byte, and says so', async () => {
  await lab.store.create('antes', 'antes', () => corners('antes'))
  expect((await released('antes', works)).status).toBe(200)
  const build = join(root, 'antes', 'build')
  const bytes = async () => Object.fromEntries(await Promise.all((await readdir(build, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort().map(async (path) => [path, (await readFile(path)).toString('base64')])))
  const before = await bytes()
  expect(Object.keys(before)).toContain(join(build, 'release.json'))
  await edit(file('antes'), set('regular12', { wght: 400, opzs: 12 }))
  refusedWith(await released('antes', works), `Release bloqueado: ${await doorSays('antes')}. El release anterior (rev 0) sigue intacto.`)
  expect(await bytes()).toEqual(before)
}, 60_000)

test('whatever stops a release before it begins says that the one there was is intact', async () => {
  await lab.store.create('vaciada', 'vaciada', () => corners('vaciada'))
  expect((await released('vaciada', works)).status).toBe(200)
  await edit(file('vaciada'), (p) => { p.blank.kept = [] })
  refusedWith(await released('vaciada', works), 'Release bloqueado: el lienzo está vacío. Dibuja al menos una letra. El release anterior (rev 0) sigue intacto.')
}, 60_000)

test('a place nobody knows is said before the letters that are owed: until it is mended, none can be saved', async () => {
  const whole = outerLibrary('menguante')!
  await lab.store.create('debe', 'debe', () => startOf('menguante')!.make('debe', 'Debe'))
  registerLibrary('menguante', { ...whole, glyphs: () => whole.glyphs().filter((g) => g.unicode !== 0xf1) })
  try {
    refusedWith(await released('debe', works), 'Release bloqueado: faltan 1 letras por dibujar (ñ)')
    await edit(file('debe'), (p) => { p.masters[0].location = { wgth: 300 } })
    refusedWith(await released('debe', works), `Release bloqueado: ${await doorSays('debe')}`)
  } finally {
    registerLibrary('menguante', whole)
  }
}, 60_000)

/** The id of the italic made of `id`, a typeface with four corners. */
const paired = async (id: string) => {
  await lab.store.create(id, id, () => corners(id))
  return (await call('POST', `/api/projects/${id}/italic`)).body.id as string
}

test('an upright is not compiled either when a master of its italic has no place', async () => {
  const italic = await paired('pareja')
  await edit(file(italic), set('regular12', { wght: 400, opzs: 12 }))
  refusedWith(await released('pareja', choke), `Release bloqueado por la cursiva: ${await doorSays(italic)}`)
})

test('nor an italic when a master of its upright has none', async () => {
  const italic = await paired('dupla')
  await edit(file('dupla'), set('regular12', { wght: 400, opzs: 12 }))
  refusedWith(await released(italic, choke), `Release bloqueado por la redonda: ${await doorSays('dupla')}`)
})

test('what stops a release is said as data too: the place, the half, the glyphs, and the release there was', async () => {
  const body = async (id: string, work = 'release') => (await call('POST', `/api/projects/${id}/${work}`, {})).body, data = { kind: 'master', id: 'regular12', name: expect.any(String), axis: { tag: 'opsz', name: 'Size' }, stray: 'opzs' }
  await lab.store.create('dato', 'dato', () => corners('dato'))
  expect((await released('dato', works)).status).toBe(200)
  await edit(file('dato'), set('regular12', { wght: 400, opzs: 12 }))
  const said = { error: expect.stringContaining('sigue intacto'), code: 'place-unknown-axis', data: { ...data, earlier: { rev: 0 } } }
  expect([await body('dato'), await body('dato', 'qa')]).toEqual([said, said])
  const italic = await paired('datos')
  await edit(file(italic), set('regular12', { wght: 400, opzs: 12 }))
  expect(await body('datos')).toEqual({ error: expect.any(String), code: 'place-unknown-axis', data: { ...data, half: 'italic' } })
  const both = await paired('datas')
  expect((await released('datas', works)).status).toBe(200)
  await edit(file(both), set('regular12', { wght: 400, opzs: 12 }))
  expect(await body('datas')).toEqual({ error: expect.stringContaining('sigue intacto'), code: 'place-unknown-axis', data: { ...data, half: 'italic', earlier: { rev: 0 } } })
  await lab.store.create('hueca', 'hueca', () => corners('hueca'))
  expect((await released('hueca', works)).status).toBe(200)
  await edit(file('hueca'), (p) => { p.blank.kept = [] })
  expect(await body('hueca')).toEqual({ error: expect.any(String), code: 'canvas-empty', data: { earlier: { rev: 0 } } })
}, 60_000)

test('a file with no name on a master or an axis is answered with no name in the data, and by the id and the tag', async () => {
  await byHand('anonimo', (p) => { delete p.masters.find((m: any) => m.id === 'regular12').name; delete p.axes.find((a: any) => a.tag === 'opsz').name; set('regular12', { wght: 400, opzs: 12 })(p) })
  const r = await call('POST', '/api/projects/anonimo/release', {})
  expect([r.status, r.body]).toEqual([409, {
    error: 'Release bloqueado: master "regular12" has no place on the axis opsz, and it names opzs, which is no axis of this typeface',
    code: 'place-unknown-axis', data: { kind: 'master', id: 'regular12', axis: { tag: 'opsz' }, stray: 'opzs' },
  }])
})

test('the letters a release owes are said as characters, with the release there was when there was one', async () => {
  const whole = outerLibrary('menguante')!, short = { ...whole, glyphs: () => whole.glyphs().filter((g) => g.unicode !== 0xf1 && g.unicode !== 0xe9) }
  await lab.store.create('merma', 'merma', () => startOf('menguante')!.make('merma', 'Merma'))
  const stopped = async () => { const r = await call('POST', '/api/projects/merma/release', {}); return [r.status, r.body] }
  const owed = 'Release bloqueado: faltan 2 letras por dibujar (é ñ)', data = { letters: ['é', 'ñ'] }
  try {
    registerLibrary('menguante', short)
    expect(await stopped()).toEqual([409, { error: owed, code: 'letters-missing', data }])
    registerLibrary('menguante', whole)
    expect((await released('merma', works)).status).toBe(200)
    registerLibrary('menguante', short)
    expect(await stopped()).toEqual([409, { error: `${owed}. El release anterior (rev 0) sigue intacto.`, code: 'letters-missing', data: { ...data, earlier: { rev: 0 } } }])
  } finally {
    registerLibrary('menguante', whole)
  }
}, 60_000)

// what is not a place that nobody knows goes on as before

/** What the compiler was given to build, of a release of `id` that stops there. */
const sentToCompiler = async (id: string) => {
  const r = await released(id, choke)
  expect([commands(r), r.status]).toEqual([['build_release'], 500])
  return r.asked[0]!.p.ir
}

test('a parameter past its limit still reaches the compiler', async () => {
  await byHand('pasada', (p) => { p.masters[0].params.weight = 401 })
  expect(await doorSays('pasada')).toContain('out of range')
  await sentToCompiler('pasada')
})

test('a short master that can be completed still reaches the compiler, with every axis said', async () => {
  await byHand('corta', short)
  expect((await sentToCompiler('corta')).masters.map((m: any) => Object.keys(m.location).sort())).toEqual(Array(6).fill(['opsz', 'wght']))
})

test('two instances at one point still reach the compiler', async () => {
  await byHand('mismo', set('Bold', { wght: 400, opsz: 12 }))
  expect((await sentToCompiler('mismo')).instances.filter((i: any) => i.location.wght === 400).map((i: any) => i.name)).toEqual(['Regular', 'Bold'])
})

test('a file with no instances, or with a master with no place at all, is answered as before', async () => {
  const failed = [[], 500, 'El release no se terminó: el compilador falló. Vuelve a intentarlo; si se repite, deshaz el último cambio.']
  for (const [id, change] of [['sin-estilos', (p: any) => { delete p.instances }], ['sin-lugar', (p: any) => { delete p.masters[0].location }]] as const) {
    await byHand(id, change)
    const r = await released(id, works)
    expect([id, [commands(r), r.status, r.error]]).toEqual([id, failed])
  }
})

test('a tag that is no axis, beside a whole place, does not reach the compiler through a release, and the cut keeps its family', async () => {
  // the skin breaks the axis: one file per master, and a cut with a family of its own
  await lab.store.create('suelta', 'suelta', () => ({ ...startOf('prisma')!.make('suelta', 'Suelta'), blank: { kept: ['n'] }, skin: eco }))
  await edit(file('suelta'), set('stencil', { wght: 400, STEN: 100, GONE: 5 }))
  const r = await released('suelta', works)
  expect([r.status, r.error]).toEqual([200, undefined])
  const { ir } = r.asked.find((a) => a.cmd === 'build_release')!.p
  expect(ir.masters.map((m: any) => Object.keys(m.location).sort())).toEqual(Array(4).fill(['STEN', 'wght']))
  const html = await readFile(join(root, 'suelta', 'build', 'specimen.html'), 'utf8')
  expect(/class="tag">Stencil 400<\/span><p style="[^"]*"/.exec(html)?.[0]).toContain('font-family:&#34;Suelta Stencil&#34;')
}, 60_000)
