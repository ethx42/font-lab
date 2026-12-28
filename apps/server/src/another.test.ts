import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject, type Project } from '@lab/engine'
import { newComposition, type Composition } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { letteringOf } from './lettering/store'
import { runTool } from './tools'

/** A document in the place of another that has its id and its number: a branch, a backup, another folder. */
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-another-')); lab = createLab({ root, allowAuto: true }); app = createApp(lab) })
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

const MARK = 'X-Document-Mark', real = { ...disk }
const ask = async (method: string, path: string, json?: unknown) => {
  const r = await app.request(path, json === undefined ? { method } : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
  return { status: r.status, mark: r.headers.get(MARK), body: await r.json() as any }
}
const bytes = (path: string) => Bun.file(path).text()

/** The same three things of a typeface and of a piece. Each is at revision 2, with what the lab saved in its history. */
const kinds = {
  typeface: async (id: string) => {
    let p = await lab.store.create('Mina', id)
    for (const x of ['uno', 'mina']) p = await lab.store.save({ ...p, meta: { ...p.meta, description: x } }, { author: 'designer', message: x })
    const url = `/api/projects/${id}`, file = join(root, id, 'project.json')
    const { id: pid } = await lab.store.propose(id, { author: 'agent', title: 't', rationale: 'r', patch: { meta: { designer: 'agent' } } })
    const set = (d: Project, text: string): Project => ({ ...d, meta: { ...d.meta, description: text } })
    return {
      url, file, history: join(root, id, 'history'), other: set(p, 'otra'),
      get: () => ask('GET', url),
      put: (d: Project, more: object = {}) => ask('PUT', url, { project: set(d, 'editada'), ...more }),
      accept: (more: object = {}) => ask('POST', `/api/proposals/${pid}/accept`, more),
      status: async () => (await lab.store.proposals(id)).find((x) => x.id === pid)!.status,
      auto: () => runTool({ lab, projectId: id, mode: 'auto', author: 'agent' }, 'set_brief', { brief: { purpose: 'agente' }, title: 't', rationale: 'r' }),
    }
  },
  piece: async (id: string) => {
    const L = letteringOf(lab)
    await lab.store.create('Mina', id)
    let c: Composition = { ...newComposition('rotulo', 'nano', {}), text: 'uno' }
    for (const text of ['uno', 'mina']) c = await L.save(id, { ...c, text }, { author: 'designer', message: text })
    const url = `/api/projects/${id}/lettering/rotulo`, file = join(root, id, 'lettering', 'rotulo.json')
    const { id: pid } = await L.propose(id, { author: 'agent', title: 't', rationale: 'r', composition: { ...c, text: 'agent' } })
    return {
      url, file, history: join(root, id, 'lettering', 'history', 'rotulo'), other: { ...c, text: 'otra' },
      get: () => ask('GET', url),
      put: (d: Composition, more: object = {}) => ask('PUT', url, { composition: { ...d, text: 'editada' }, ...more }),
      accept: (more: object = {}) => ask('POST', `/api/lettering-proposals/${pid}/accept`, { rev: 2, ...more }),
      status: async () => (await L.proposals(id)).find((x) => x.id === pid)!.status,
      auto: () => runTool({ lab, projectId: id, mode: 'auto', author: 'agent' }, 'compose_lettering', { name: 'rotulo', patch: { text: 'agente' }, rationale: 'r' }),
    }
  },
}
const swap = async (k: { file: string; other: object }) => { await Bun.write(k.file, JSON.stringify(k.other)); return bytes(k.file) }
const CHANGED = 'Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada.'
/** What only a request that said no mark, and can say one, is told besides. */
const UNSAID = `${CHANGED} Esta petición no dijo sobre cuál se hizo: al repetirla, manda en basedOn la marca del documento que leíste, que viene en la cabecera X-Document-Mark de esa lectura.`

for (const [kind, make] of Object.entries(kinds)) {
  test(`${kind}: work made on one document is not saved over another with its number`, async () => {
    const k = await make(`put-${kind}`), mine = await k.get(), there = await swap(k), now = await k.get()
    expect([mine.body.rev, now.body.rev]).toEqual([2, 2])
    const r = await k.put(mine.body, { basedOn: mine.mark })
    expect([r.status, await bytes(k.file)]).toEqual([409, there])
    expect(r.body).toEqual({ error: CHANGED, rev: 2, mark: now.mark })
    // read again, it goes
    expect((await k.put(now.body, { basedOn: now.mark })).status).toBe(200)
  })

  test(`${kind}: without a mark, a save is told by its number, as an older page does`, async () => {
    const k = await make(`numero-${kind}`), mine = await k.get()
    const late = await k.put({ ...mine.body, rev: 1 })
    expect([late.status, late.body.error]).toEqual([409, 'rev conflict: you sent rev 1, current is 2'])
    expect((await k.put(mine.body)).status).toBe(200)
  })

  test(`${kind}: without a mark, a save is refused when the history has another document under that number`, async () => {
    const k = await make(`muda-${kind}`), mine = await k.get(), there = await swap(k), now = await k.get()
    const r = await k.put(mine.body)
    expect([r.status, r.body, await bytes(k.file)]).toEqual([409, { error: UNSAID, rev: 2, mark: now.mark }, there])
    // the refusal and the reading say its mark: with it, the save is told apart, and goes
    expect((await k.put(now.body, { basedOn: r.body.mark })).status).toBe(200)
    expect((await k.put((await k.get()).body)).status).toBe(200)
  })

  test(`${kind}: a proposal is not accepted over another document with the number in view`, async () => {
    const k = await make(`acepta-${kind}`), mine = await k.get(), there = await swap(k)
    const r = await k.accept({ basedOn: mine.mark })
    expect([r.status, r.body.error, await bytes(k.file), await k.status()]).toEqual([409, CHANGED, there, 'open'])
    const done = await k.accept({ basedOn: (await k.get()).mark })
    expect([done.status, await k.status()]).toEqual([200, 'accepted'])
    expect(done.mark).toBe((await k.get()).mark)
  })

  test(`${kind}: whoever says nothing is refused only when the history has another document under that number`, async () => {
    const k = await make(`calla-${kind}`), there = await swap(k)
    const r = await k.accept()
    expect([r.status, r.body.error === UNSAID, r.body.error.startsWith(CHANGED), await bytes(k.file), await k.status()]).toEqual([409, true, true, there, 'open'])
    // a history that did not come with it, or that is damaged, says nothing against it
    await Bun.write(join(k.history, '2.json'), '{"rev": 2, "au')
    expect([(await k.accept()).status, await k.status()]).toEqual([200, 'accepted'])
    const alone = await make(`sola-${kind}`)
    await swap(alone)
    await rm(alone.history, { recursive: true })
    expect([(await alone.accept()).status, await alone.status()]).toEqual([200, 'accepted'])
  })

  test(`${kind}: a history that cannot be read stops the change, and nothing is written`, async () => {
    const k = await make(`niega-${kind}`), there = await swap(k), error = console.error
    let refused = 0
    disk.json = async (path) => { if (path === join(k.history, '2.json')) { refused++; throw Object.assign(new Error('EIO'), { code: 'EIO' }) } return real.json(path) }
    console.error = () => {}
    try {
      expect([(await k.accept()).status, await bytes(k.file), await k.status(), refused > 0]).toEqual([500, there, 'open', true])
    } finally {
      Object.assign(disk, real)
      console.error = error
    }
  })

  test(`${kind}: auto mode leaves a proposal, and says so, when another document took the place of the one saved here`, async () => {
    const k = await make(`auto-${kind}`), there = await swap(k), r = await k.auto()
    expect([!!(r.data as any).proposalId, (r.data as any).rev, await bytes(k.file)]).toEqual([true, undefined, there])
    expect([r.text.includes('only when the designer accepts it'), r.text.includes('what changes drawn letters')]).toEqual([true, false])
    // as before when it is the one saved here
    const same = await make(`auto-igual-${kind}`)
    expect(((await same.auto()).data as any).rev).toBe(3)
  })

  test(`${kind}: the mark of a save is that of the next read, whatever the spaces, and one letter changes it`, async () => {
    const k = await make(`marca-${kind}`), before = await k.get(), saved = await k.put(before.body, { basedOn: before.mark }), after = await k.get()
    expect([saved.mark, saved.mark === before.mark, /^[0-9a-f]{32}$/.test(saved.mark ?? '')]).toEqual([after.mark, false, true])
    await Bun.write(k.file, JSON.stringify(after.body, null, 7).replaceAll('\n', '\r\n'))
    expect((await k.get()).mark).toBe(after.mark)
    await Bun.write(k.file, (await bytes(k.file)).replace('editada', 'editado'))
    expect((await k.get()).mark).not.toBe(after.mark)
    // the same work under another number, or another date, is another document
    for (const more of [{ rev: 9 }, { updatedAt: '2020-01-01T00:00:00.000Z' }]) {
      await Bun.write(k.file, JSON.stringify({ ...after.body, ...more }))
      expect((await k.get()).mark).not.toBe(after.mark)
    }
    // never in what is saved
    const files = [k.file, ...(await readdir(k.history)).map((f) => join(k.history, f))]
    for (const f of files) expect((await bytes(f)).includes(saved.mark!)).toBe(false)
    expect((await k.put(after.body, { basedOn: 'x' })).status).toBe(400)
  })

  test(`${kind}: an event says which document was saved, and which one it was made on`, async () => {
    const k = await make(`dice-${kind}`), before = await k.get(), told: any[] = []
    const stop = lab.bus.subscribe((e) => /:updated$/.test(e.event) && told.push(e.data))
    const saved = await k.put(before.body, { basedOn: before.mark })
    stop()
    expect(told).toMatchObject([{ rev: 3, mark: saved.mark, from: before.mark }])
  })
}

test('a revision is not restored over another document with the number in view', async () => {
  const k = await kinds.typeface('vuelve'), mine = await k.get(), there = await swap(k), restore = (more: object) => ask('POST', `${k.url}/restore`, { rev: 0, ...more })
  for (const more of [{ basedOn: mine.mark }, {}]) {
    const r = await restore(more)
    expect([r.status, r.body.error, await bytes(k.file)]).toEqual([409, 'basedOn' in more ? CHANGED : UNSAID, there])
  }
  const done = await restore({ basedOn: (await k.get()).mark })
  expect([done.status, done.body.rev, done.mark]).toEqual([200, 3, (await k.get()).mark])
})

test('a piece believed new does not go over one that is there with no number', async () => {
  await lab.store.create('Nueva', 'nueva')
  const file = join(root, 'nueva', 'lettering', 'rotulo.json'), { rev: _, ...bare } = { ...newComposition('rotulo', 'hecha a mano', {}), rev: 0 }
  await Bun.write(file, JSON.stringify(bare))
  const there = await bytes(file), composition = newComposition('rotulo', 'nueva', {})
  expect([(await ask('PUT', '/api/projects/nueva/lettering/rotulo', { composition, basedOn: null })).status, await bytes(file)]).toEqual([409, there])
  expect((await ask('PUT', '/api/projects/nueva/lettering/otro', { composition: { ...composition, name: 'otro' }, basedOn: null })).status).toBe(200)
})

test('a typeface back from the trash under another id is still told from another: its history came with it', async () => {
  const k = await kinds.typeface('vuelto'), { entry } = (await ask('DELETE', k.url, {})).body
  // its id was taken meanwhile by a folder brought by hand
  const { body: other } = await ask('GET', `/api/projects/${(await lab.store.create('Otra', 'traida')).id}`)
  await Bun.write(join(root, 'vuelto', 'project.json'), JSON.stringify({ ...other, id: 'vuelto' }))
  const { id } = await lab.store.recover(entry)
  expect(id).toBe('vuelto-2')
  const accept = (more: object) => ask('POST', `/api/proposals/vuelto-2~${pid}/accept`, more), pid = (await lab.store.proposals(id))[0]!.id.split('~')[1]
  const now = await ask('GET', `/api/projects/${id}`), there = await swap({ file: join(root, id, 'project.json'), other: { ...now.body, meta: { ...now.body.meta, description: 'otra' } } })
  expect([(await accept({})).status, (await accept({ basedOn: now.mark })).status, await bytes(join(root, id, 'project.json'))]).toEqual([409, 409, there])
  await Bun.write(join(root, id, 'project.json'), JSON.stringify(now.body))
  expect((await accept({})).status).toBe(200)
})

test('whoever changes the document as it is by then waits for the ones before: none is written over', async () => {
  const p = await lab.store.create('Turno', 'turno'), who = { author: 'agent', message: 'x' }
  await Promise.all(Array.from({ length: 12 }, () => lab.store.update('turno', async (q) => { await Bun.sleep(1); return { ...q, meta: { ...q.meta, description: `${q.meta.description ?? ''}.` } } }, who)))
  const now = await lab.store.get('turno')
  expect([now.rev, now.meta.description]).toEqual([p.rev + 12, `${p.meta.description ?? ''}${'.'.repeat(12)}`])
})

test('a save and an accept on the same document, at once: one goes, the other is refused, and nothing of the first is lost', async () => {
  const k = await kinds.typeface('juntos'), mine = await k.get()
  const [saved, accepted] = await Promise.all([k.put(mine.body, { basedOn: mine.mark }), k.accept({ basedOn: mine.mark })]), now = (await k.get()).body
  expect([saved.status, accepted.status].sort()).toEqual([200, 409])
  expect([now.rev, now.meta.description === 'editada', now.meta.designer === 'agent']).toEqual([3, saved.status === 200, accepted.status === 200])
})

test('the same work saved here under another date is not another document for whoever says nothing', async () => {
  for (const [kind, make] of Object.entries(kinds)) {
    const k = await make(`fecha-${kind}`), { body } = await k.get()
    await Bun.write(k.file, JSON.stringify({ ...body, updatedAt: '2020-01-01T00:00:00.000Z' }))
    expect([kind, (await k.accept()).status]).toEqual([kind, 200])
  }
})

test('a restore says it too; whoever cannot send a mark is not told to, and a number that is not the one there is another matter', async () => {
  const k = await kinds.typeface('como'), mine = await k.get()
  await swap(k)
  expect((await ask('POST', `${k.url}/restore`, { rev: 1 })).body.error).toBe(UNSAID)
  expect((await ask('POST', `${k.url}/restore`, { rev: 1, basedOn: mine.mark })).body.error).toBe(CHANGED)
  expect(await lab.store.update('como', (p) => p, { author: 'agent', message: 'x' }).catch((e) => e.message)).toBe(CHANGED)
  expect((await k.put({ ...mine.body, rev: 1 })).body.error).toBe('rev conflict: you sent rev 1, current is 2')
})

test('the dashboard may read the mark from another origin', async () => {
  const r = await app.request('/api/health', { headers: { origin: 'http://localhost:5317' } })
  expect(r.headers.get('access-control-expose-headers')).toContain(MARK)
})

test('nothing else in the lab puts a document in its place', async () => {
  const found: string[] = []
  for await (const f of new Bun.Glob('**/*.ts').scan(import.meta.dir)) {
    if (/\.(test|fixture)\.ts$/.test(f)) continue
    const text = await Bun.file(join(import.meta.dir, f)).text()
    for (const m of text.matchAll(/\bsaveWithHistory\(|\breplace(?:<\w+>)?\(\{|writeJson\((?:projectFile|file)\(|writeJson\([^\n]*?project\.json/g)) found.push(`${f.replaceAll('\\', '/')}: ${m[0]}`)
  }
  // the list of letters asked for is no document with a history; the trash writes in its own entry, before it is a typeface of the lab again
  expect(found.sort()).toEqual(['history.ts: saveWithHistory(', 'lettering/encargos.ts: writeJson(file(', 'lettering/store.ts: replace<Composition>({', 'store.ts: replace<Project>({', "trash.ts: writeJson(join(dir, 'project.json"])
})
