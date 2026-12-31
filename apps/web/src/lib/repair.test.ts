/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { copyFile, mkdtemp, readFile, readdir, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { act, createElement } from 'react'
import { createApp } from '../../../server/src/app'
import { disk as labDisk } from '../../../server/src/disk'
import { createLab } from '../../../server/src/lab'
import { App } from '../App'
import { Banner } from '../components/Chrome'
import { CommandPalette } from '../components/CommandPalette'
import { Repair } from '../components/Repair'
import { ProjectMenu } from '../components/TopBar'
import { EmptyLab, Trash, askDelete, openTrash, restore, useTrash } from '../components/Trash'
import { Lettering } from '../modes/Lettering'
import { api } from './api'
import { disk, windowId } from './copies'
import { askRepair, brokenPieces, brokenType, loadBroken, useBroken } from './damaged'
import { fieldOf, onScreen, type Fake } from './dom.fixture'
import { listenWith } from './events.fixture'
import { loadLettering, saveByHand, useLettering } from './lettering'
import { markOf } from './mark'
import { boot, resolveConflict, saveNow, startEvents } from './persistence'
import { lookAgain, repair, startBroken } from './repair'
import { begin, reset } from './state.fixture'
import { useStore, withGlyphEdit } from './store'

/** The page and a real lab, with files damaged by hand. */
const S = useStore, L = useLettering, st = () => S.getState(), realFetch = globalThis.fetch, realDisk = { ...disk }, was = { project: newProject('local', 'Lab Sans'), projects: st().projects, server: st().server }
const fakes = ['history', 'location'].filter((k) => !(k in globalThis))
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>, hangUp = () => {}, posts: string[] = []
const at = (...p: string[]) => join(root, ...p)
const call = async (method: string, path: string, body?: object) => (await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) })).json() as Promise<any>
const held = (id = 'sx') => call('GET', `/api/projects/${id}`)
const half = async (path: string) => truncate(path, Math.floor((await readFile(path)).length / 2))
const named = async (id: string, designer: string) => { const p = await held(id); await call('PUT', `/api/projects/${id}`, { project: { ...p, meta: { ...p.meta, designer } }, author: 'designer', message: designer }) }
/** A typeface with revisions 0 to 2, whose file is cut in half. */
const broken = async (id: string, family = id) => { await call('POST', '/api/projects', { family, id }); await named(id, 'dos'); await named(id, 'tres'); await half(at(id, 'project.json')) }
/** Nothing tells whether the last one was saved: its line was lost, and so was the document. */
const doubtful = async (id: string) => {
  await call('POST', '/api/projects', { family: id, id })
  await named(id, 'dos')
  await named(id, 'tres')
  const index = at(id, 'history', 'index.jsonl')
  await writeFile(index, (await readFile(index, 'utf8')).split('\n').filter((l) => l && JSON.parse(l).rev !== 2).map((l) => `${l}\n`).join(''))
  await writeFile(at(id, 'project.json'), '\0'.repeat(400))
}
const ask = async (id: string) => askRepair(brokenType((await api.brokenProjects()).find((p) => p.id === id) as never))
const asked = async (id: string) => (await ask(id), useBroken.getState().asking!)
const edit = (lsb: number) => S.setState({ project: withGlyphEdit(st().project, 'o', { lsb }), dirty: true })
const says = () => st().toasts.map((t) => t.text)
const button = (screen: Fake, text: string) => { const found = screen.all('BUTTON').find((b) => b.textContent.startsWith(text)); if (!found) throw new Error(`no «${text}» in: ${screen.textContent}`); return fieldOf(() => found) }
/** What is under way, however long this machine takes. */
const until = async (done: () => boolean) => { for (let i = 0; !done(); i++) { if (i > 300) throw new Error(`never came: ${done}`); await act(async () => { await new Promise((r) => setTimeout(r, 10)) }) } }

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-web-repair-'))
  lab = createLab({ root })
  app = createApp(lab)
  posts = []
  hangUp = listenWith(class { close() {} addEventListener() {} })
  Object.assign(globalThis, { history: globalThis.history ?? { replaceState: () => {} }, location: { hash: '#p=sx' } })
  globalThis.fetch = ((url: string, init: RequestInit = {}) => { const path = url.replace(/^https?:\/\/[^/]+/, ''); if (init.method === 'POST') posts.push(path); return app.request(path, init) }) as never
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), alive: async () => new Set([windowId]) })
  await call('POST', '/api/projects', { family: 'X', id: 'sx' })
  reset(S, { dirty: false, conflict: null, toasts: [], saving: false, gestureStart: null, saveError: null, unsaved: null, snapshots: [], readOnly: false, startsOpen: false })
  reset(useBroken, { types: [], asking: null })
  await boot()
})
afterEach(async () => {
  globalThis.fetch = realFetch
  Object.assign(disk, realDisk)
  reset(L, { projectId: null, comp: null, saved: null, list: [], dirty: false, saving: false, conflict: null, failure: null, retrying: false, error: null, serverRev: 0, serverMark: null, gestureStart: null, composeWith: null })
  reset(S, { ...begin(was.project), projects: was.projects, server: was.server, dirty: false, conflict: null, unsaved: null, saveError: null, toasts: [], snapshots: [], startsOpen: false })
  reset(useBroken, { types: [], asking: null })
  reset(useTrash, { entries: [], asking: null, open: false })
  for (const k of fakes) delete (globalThis as Record<string, unknown>)[k]
  hangUp()
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

test('what cannot be opened is never among what can, and is read with its own id and reason', async () => {
  await broken('rota', 'Rota')
  expect((await api.listProjects()).map((p) => p.id)).toEqual(['sx'])
  expect((await api.brokenProjects()).map((p) => [p.id, p.family, p.trouble?.kind, p.trouble?.recover?.rev])).toEqual([['rota', 'Rota', 'damaged', 2]])
})

test('a damaged one comes back at its last good revision, is opened, and its damaged file stays', async () => {
  await broken('rota', 'Rota')
  await ask('rota')
  await onScreen(createElement(Repair), async (screen) => {
    expect(screen.textContent).toContain('Vuelve a la revisión 2')
    expect(screen.textContent).toContain('El archivo dañado no se borra')
    await button(screen, 'Recuperar la revisión 2').click()
    await until(() => says().length > 0 && st().project.id === 'rota')
  })
  const kept = (await readdir(at('rota'))).find((f) => f.endsWith('.danado'))!
  expect([st().project.id, st().project.meta.designer, st().projects.some((p) => p.id === 'rota'), useBroken.getState().types]).toEqual(['rota', 'tres', true, []])
  expect(says()).toEqual([`«Rota» está de vuelta, como en su revisión 2. El archivo dañado sigue en su carpeta: «${kept}».`])
})

test('when its files do not tell, nothing is chosen beforehand, and it goes back to the one that is chosen', async () => {
  await doubtful('duda')
  await ask('duda')
  await onScreen(createElement(Repair), async (screen) => {
    const radios = () => screen.all('INPUT'), go = () => button(screen, 'Recuperar')
    expect(radios().map((_, i) => fieldOf(() => radios()[i]).prop('checked'))).toEqual([false, false])
    expect(go().prop('disabled')).toBe(true)
    expect(screen.textContent).toContain('Puede que no llegara a guardarse.')
    await fieldOf(() => radios()[1]).put('')
    await button(screen, 'Recuperar la revisión 1').click()
    await until(() => st().project.id === 'duda')
  })
  expect((await held('duda')).meta.designer).toBe('dos')
})

test('one from a newer lab, or not understood, is told and never asked to be recovered', async () => {
  for (const [id, change] of [['nueva', { library: 'nube' }], ['rara', { masters: [] }]] as const) {
    await call('POST', '/api/projects', { family: id, id })
    const file = at(id, 'project.json'), text = JSON.stringify({ ...JSON.parse(await readFile(file, 'utf8')), ...change })
    await writeFile(file, text)
    posts = []
    await ask(id)
    const { trouble } = useBroken.getState().asking!
    expect([id, trouble.recover]).toEqual([id, undefined])
    await onScreen(createElement(Repair), async (screen) => {
      expect(screen.textContent).toContain(trouble.why)
      expect(screen.all('BUTTON').some((b) => b.textContent.startsWith('Recuperar'))).toBe(false)
      expect(screen.all('BUTTON').some((b) => b.textContent === 'Volver a mirar')).toBe(trouble.kind !== 'newer')
    })
    expect([posts, await readFile(file, 'utf8')]).toEqual([[], text])
  }
})

test('one put right meanwhile opens when it is looked at again; one that is gone is told', async () => {
  await call('POST', '/api/projects', { family: 'Va', id: 'va' })
  await copyFile(at('va', 'project.json'), at('copia'))
  await half(at('va', 'project.json'))
  const it = await asked('va')
  expect(await lookAgain(it)).toEqual({ trouble: it.trouble, error: '«Va» sigue sin poderse abrir.' })
  await copyFile(at('copia'), at('va', 'project.json'))
  expect([await lookAgain(it), st().project.id, says().at(-1)]).toEqual([null, 'va', '«Va» ya se puede abrir.'])
  await rm(at('va'), { recursive: true })
  await lookAgain(it)
  expect(says()).toContain('«Va» ya no está en el laboratorio.')
})

test('a file that changed since it was looked at is not touched: what is offered is what there is now', async () => {
  await broken('rota')
  const it = await asked('rota')
  await writeFile(at('rota', 'project.json'), '{"otra')
  const next = await repair(it, 2)
  expect(next!.trouble.digest).not.toBe(it.trouble.digest)
  expect(next!.error).toContain('cambió después de que lo miraras')
  expect(await readFile(at('rota', 'project.json'), 'utf8')).toBe('{"otra')
})

test('a recovery that fails says why, stays open, and can be done again', async () => {
  await broken('rota')
  await ask('rota')
  const { rename } = labDisk, quiet = spyOn(console, 'error').mockImplementation(() => {})
  labDisk.rename = async (from, to) => { if (to === at('rota', 'project.json')) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return rename(from, to) }
  try {
    await onScreen(createElement(Repair), async (screen) => {
      await button(screen, 'Recuperar la revisión 2').click()
      await until(() => screen.textContent.includes('el disco está lleno'))
      expect(screen.textContent).toContain('el disco está lleno')
      labDisk.rename = rename
      await button(screen, 'Recuperar la revisión 2').click()
      await until(() => st().project.id === 'rota')
    })
  } finally {
    labDisk.rename = rename
    quiet.mockRestore()
  }
  expect(st().project.id).toBe('rota')
})

test('an answer that never came may be of a recovery that was done: what is there is looked at', async () => {
  await broken('rota', 'Rota')
  const it = await asked('rota'), ours = globalThis.fetch
  globalThis.fetch = (async (url: string, init: RequestInit) => { const r = await ours(url, init); if (init?.method === 'POST') throw new TypeError('Failed to fetch'); return r }) as never
  expect([await repair(it, 2), st().project.id, says().at(-1)]).toEqual([null, 'rota', '«Rota» ya se puede abrir.'])
  globalThis.fetch = (async () => { throw new TypeError('Failed to fetch') }) as never
  expect((await repair(it, 2))!.error).toBe('El laboratorio no respondió. Comprueba que sigue en marcha y vuelve a intentarlo.')
})

test('the open typeface, with work not saved: recovered where it was, the work is saved over it', async () => {
  await named('sx', 'dos')
  await boot()
  await half(at('sx', 'project.json'))
  edit(77)
  expect(await repair(await asked('sx'), 1)).toBeNull()
  expect([st().project.glyphEdits.o?.lsb, st().conflict, st().dirty, (await held()).glyphEdits.o?.lsb]).toEqual([77, null, false, 77])
})

test('the open typeface, with work not saved: recovered further back, the designer chooses and nothing is lost', async () => {
  for (const choice of ['mine', 'theirs'] as const) {
    const lsb = choice === 'mine' ? 77 : 88
    await named('sx', 'antes')
    await named('sx', `luego ${choice}`)
    await boot()
    const { rev } = await held()
    await half(at('sx', 'project.json'))
    await half(at('sx', 'history', `${rev}.json`))
    edit(lsb)
    expect(await repair(await asked('sx'), rev - 1)).toBeNull()
    expect([st().project.glyphEdits.o?.lsb, st().dirty, !!st().conflict]).toEqual([lsb, true, true])
    await resolveConflict(choice)
    if (choice === 'theirs') { expect(st().project.meta.designer).toBe('antes'); st().undo() }
    await saveNow()
    expect((await held()).glyphEdits.o?.lsb).toBe(lsb)
  }
})

const piece = async (name: string, text: string) => call('PUT', `/api/projects/sx/lettering/${name}`, { composition: { ...newComposition(name, text), rev: (await call('GET', `/api/projects/sx/lettering/${name}`)).rev ?? 0 }, author: 'designer', message: text })
const pieceAt = (name: string) => at('sx', 'lettering', `${name}.json`)
const askPiece = async (name: string) => brokenPieces('sx', await api.lettering.list('sx')).find((b) => b.piece === name)!

test('a piece comes back and is put on the table; the list marks it until then, and choosing it asks', async () => {
  await piece('buena', 'uno')
  await piece('mala', 'dos')
  await half(pieceAt('mala'))
  await loadLettering('sx')
  await onScreen(createElement(Lettering), async (screen) => {
    const pick = fieldOf(() => screen.all('SELECT').find((s) => s.attributes.id === 'lt-piece')!)
    expect(screen.all('OPTGROUP').map((g) => [g.attributes.label, g.textContent])).toEqual([['No se pueden abrir', 'mala']])
    await pick.put('mala')
  })
  expect([L.getState().comp?.name, useBroken.getState().asking?.piece]).toEqual(['buena', 'mala'])
  expect(await repair(useBroken.getState().asking!, 1)).toBeNull()
  expect([L.getState().comp?.name, L.getState().comp?.text, L.getState().list.some((x) => x.trouble)]).toEqual(['mala', 'dos', false])
})

test('the open piece, with work not saved, keeps it: over what came back, or with a choice', async () => {
  await piece('pz', 'uno')
  await piece('pz', 'dos')
  await loadLettering('sx')
  await half(pieceAt('pz'))
  L.setState((s) => ({ comp: { ...s.comp!, text: 'mio' }, dirty: true }))
  expect(await repair(await askPiece('pz'), 2)).toBeNull()
  await until(() => !L.getState().dirty)
  expect([L.getState().comp?.text, L.getState().conflict, (await call('GET', '/api/projects/sx/lettering/pz')).text]).toEqual(['mio', null, 'mio'])
  const { rev } = await call('GET', '/api/projects/sx/lettering/pz')
  await half(pieceAt('pz'))
  await half(at('sx', 'lettering', 'history', 'pz', `${rev}.json`))
  L.setState((s) => ({ comp: { ...s.comp!, text: 'otro' }, dirty: true }))
  expect(await repair(await askPiece('pz'), rev - 1)).toBeNull()
  await until(() => !!L.getState().conflict)
  expect([L.getState().comp?.text, L.getState().dirty, !!L.getState().conflict]).toEqual(['otro', true, true])
})

test('a piece whose file breaks while it is open says why, and offers the way back', async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  const stop = startBroken()
  try {
    await onScreen(createElement(Lettering), async (screen) => {
      await until(() => !L.getState().loading)
      await half(pieceAt('pz'))
      await act(async () => { L.setState((s) => ({ comp: { ...s.comp!, text: 'mio' }, dirty: true })); await saveByHand() })
      await until(() => screen.textContent.includes('está dañado'))
      expect(screen.textContent).toContain('El archivo de la pieza «pz» está dañado')
      await button(screen, 'Recuperar…').click()
    })
  } finally {
    stop()
  }
  expect([L.getState().comp?.text, useBroken.getState().asking?.piece]).toEqual(['mio', 'pz'])
})

test('with none that opens, the page says so and lists each with its way', async () => {
  await half(at('sx', 'project.json'))
  reset(S, { ...begin(was.project), projects: [] })
  await onScreen(createElement(EmptyLab), async (screen) => {
    await until(() => screen.all('LI').length > 0)
    expect(screen.all('H1')[0].textContent).toBe('Ninguna tipografía se puede abrir')
    expect(screen.all('LI').map((l) => l.textContent)).toEqual(['X (no se puede abrir)Recuperar…'])
    await button(screen, 'Recuperar…').click()
  })
  expect(useBroken.getState().asking?.project).toBe('sx')
})

test('the menu and the palette mark them, and choosing one asks instead of opening it', async () => {
  await broken('rota', 'Rota')
  await onScreen(createElement(ProjectMenu), async (screen) => {
    await fieldOf(() => screen.all('BUTTON')[0]).click()
    await until(() => screen.textContent.includes('Recuperar…'))
    await button(screen, 'Rota(no se puede abrir) Recuperar…').click()
  })
  expect([st().project.id, useBroken.getState().asking?.project]).toEqual(['sx', 'rota'])
  reset(useBroken, { types: [], asking: null })
  reset(S, { paletteOpen: true })
  await onScreen(createElement(CommandPalette), async (screen) => {
    await until(() => screen.textContent.includes('Recuperar…'))
    expect(screen.textContent).toContain('Rota (no se puede abrir)')
  })
  reset(S, { paletteOpen: false })
})

test('one brought back from the trash that cannot be opened is not opened: its reason is offered', async () => {
  await broken('rota', 'Rota')
  await call('DELETE', '/api/projects/rota')
  const [entry] = await api.trash()
  expect(entry.trouble?.kind).toBe('damaged')
  await restore(entry, true)
  expect([st().project.id, says().at(-1), st().toasts.at(-1)?.action?.label]).toEqual(['sx', '«Rota» salió de la papelera, pero no se puede abrir.', 'Recuperar…'])
  await st().toasts.at(-1)!.action!.run()
  expect(useBroken.getState().asking?.project).toBe('rota')
})

test('the one the page was to open is told when another took its place, also when its file breaks while it is open', async () => {
  await broken('rota', 'Rota')
  reset(S, { ...begin(was.project), server: 'connecting' })
  location.hash = '#p=rota'
  const stop = startBroken()
  try {
    await boot()
    await until(() => says().length > 0)
    expect([st().project.id, says(), st().toasts.at(-1)?.action?.can?.()]).toEqual(['sx', ['«Rota» no se puede abrir, así que se abrió otra tipografía.'], true])
    await half(at('sx', 'project.json'))
    edit(5)
    await saveNow()
    await until(() => useBroken.getState().types.length > 1)
    expect([!!st().unsaved, st().project.glyphEdits.o?.lsb, useBroken.getState().types.map((t) => t.id).sort()]).toEqual([true, 5, ['rota', 'sx']])
  } finally {
    stop()
  }
})

test('one of a newer lab stays in the trash, and says why in words for the designer', async () => {
  await call('POST', '/api/projects', { family: 'Nueva', id: 'nueva' })
  const file = at('nueva', 'project.json')
  await writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, 'utf8')), library: 'nube' }))
  await call('DELETE', '/api/projects/nueva')
  const [entry] = await api.trash()
  await restore(entry, true)
  expect([says().at(-1), (await api.trash()).length]).toEqual([`«Nueva» sigue en la papelera. ${entry.trouble!.why}`, 1])
})

const lateRev = async (path: (rev: number) => string, file: string, rev: number) => { await half(file); await half(path(rev)) }

test('what is on screen, saved at a revision the lab lost, is not replaced by an older one: the designer chooses', async () => {
  await named('sx', 'uno')
  await named('sx', 'dos')
  await boot()
  await lateRev((r) => at('sx', 'history', `${r}.json`), at('sx', 'project.json'), 2)
  await repair(await asked('sx'), 1)
  expect([st().project.meta.designer, !!st().conflict]).toEqual(['dos', true])
  await resolveConflict('mine')
  expect((await held()).meta.designer).toBe('dos')
  await piece('pz', 'uno')
  await piece('pz', 'dos')
  await loadLettering('sx')
  await lateRev((r) => at('sx', 'lettering', 'history', 'pz', `${r}.json`), pieceAt('pz'), 2)
  await repair(await askPiece('pz'), 1)
  expect([L.getState().comp?.text, L.getState().conflict?.text, L.getState().dirty]).toEqual(['dos', 'uno', true])
})

test('a piece somebody else saves while it is recovered is not covered by the one that was here', async () => {
  await piece('pz', 'uno')
  await piece('pz', 'dos')
  await loadLettering('sx')
  await lateRev((r) => at('sx', 'lettering', 'history', 'pz', `${r}.json`), pieceAt('pz'), 2)
  const it = await askPiece('pz'), { get } = api.lettering
  // read, and then another save is heard and taken before the answer is used
  api.lettering.get = (async (...a: Parameters<typeof get>) => {
    const read = await get(...a)
    api.lettering.get = get
    await piece('pz', 'de otro')
    const now = await get('sx', 'pz')
    L.setState({ comp: now, saved: now, serverRev: now.rev, serverMark: markOf(now) })
    return read
  }) as never
  try { await repair(it, 1) } finally { api.lettering.get = get }
  expect([L.getState().comp?.text, L.getState().conflict]).toEqual(['de otro', null])
})

test('the echo of the recovery is not told as somebody else saving', async () => {
  await named('sx', 'uno')
  await named('sx', 'dos')
  await boot()
  await lateRev((r) => at('sx', 'history', `${r}.json`), at('sx', 'project.json'), 2)
  const it = await asked('sx'), list = api.listProjects
  // heard as soon as the answer is in, before the page reads the typeface
  api.listProjects = async () => { S.setState({ conflict: { remote: await held(), author: 'designer', reason: 'remote' } }); return list() }
  try { await repair(it, 1) } finally { api.listProjects = list }
  expect([st().conflict?.reason, st().conflict?.author, st().conflict?.remote.meta.designer]).toEqual(['409', undefined, 'uno'])
})

test('one recovered over an older screen is not said to be of an agent', async () => {
  await named('sx', 'fuera')
  await half(at('sx', 'project.json'))
  await repair(await asked('sx'), 1)
  expect([st().project.meta.designer, says().filter((t) => t.includes('actualizó'))]).toEqual(['fuera', []])
})

test('while a piece is recovered, what an agent saves of the open typeface is heard', async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  await half(pieceAt('pz'))
  const it = await askPiece('pz'), heard: Record<string, (e: { data: string }) => void> = {}
  hangUp()
  hangUp = listenWith(class { close() {} addEventListener(type: string, on: never) { heard[type] = on } })
  const stop = startEvents()
  const ours = globalThis.fetch
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    if (init?.method === 'POST') { await named('sx', 'agente'); heard['project:updated']!({ data: JSON.stringify({ id: 'sx', rev: 1, author: 'agent:x' }) }); await new Promise((r) => setTimeout(r, 50)) }
    return ours(url, init)
  }) as never
  await repair(it, 1)
  await until(() => st().project.meta.designer === 'agente')
  stop()
})

test('closed while it recovers, it is not put over what the designer went on to: a notice has the way', async () => {
  await broken('rota', 'Rota')
  const it = await asked('rota')
  expect(await repair(it, 2, () => false)).toBeNull()
  expect([st().project.id, st().projects.some((p) => p.id === 'rota'), st().toasts.at(-1)?.action?.label]).toEqual(['sx', true, 'Abrir'])
  await st().toasts.at(-1)!.action!.run()
  expect(st().project.id).toBe('rota')
})

test('one of a newer lab goes to the trash with the truth: this lab cannot bring it back', async () => {
  await call('POST', '/api/projects', { family: 'Nueva', id: 'nueva' })
  const file = at('nueva', 'project.json')
  await writeFile(file, JSON.stringify({ ...JSON.parse(await readFile(file, 'utf8')), library: 'nube' }))
  await loadBroken()
  await ask('nueva')
  const { trouble } = useBroken.getState().asking!
  await onScreen(createElement(Trash), async (screen) => {
    await act(async () => askDelete({ id: 'nueva', family: 'Nueva' }))
    expect(screen.textContent).toContain('No podrás recuperarla hasta que el laboratorio pueda abrirla.')
    await until(() => !button(screen, 'Eliminar «Nueva»').prop('disabled'))
    await button(screen, 'Eliminar «Nueva»').click()
    await until(() => says().length > 0)
    expect([says().at(-1), st().toasts.at(-1)?.action]).toEqual(['«Nueva» está en la papelera.', undefined])
    await act(async () => { useTrash.setState({ asking: null }); openTrash() })
    await until(() => screen.textContent.includes(trouble.why))
    expect(screen.textContent).toContain('Nueva (no se puede abrir)')
  })
})

test('an empty page that could not ask says so, and asks again', async () => {
  await half(at('sx', 'project.json'))
  reset(S, { ...begin(was.project), projects: [] })
  const ours = globalThis.fetch
  globalThis.fetch = (async () => { throw new TypeError('Failed to fetch') }) as never
  await onScreen(createElement(EmptyLab), async (screen) => {
    await until(() => screen.textContent.includes('No se pudo comprobar qué tipografías hay'))
    globalThis.fetch = ours
    await button(screen, 'Reintentar').click()
    await until(() => screen.all('H1')[0].textContent === 'Ninguna tipografía se puede abrir')
  })
})

test('the banner of a save refused by a broken file says its reason and has the way', async () => {
  await half(at('sx', 'project.json'))
  edit(5)
  await saveNow()
  await loadBroken()
  const it = await asked('sx')
  reset(useBroken, { asking: null })
  await onScreen(createElement(Banner), async (screen) => {
    expect(screen.textContent).toContain(it.trouble.why)
    expect(screen.textContent).not.toContain('Volver a lo último guardado')
    await button(screen, 'Recuperar…').click()
  })
  expect(useBroken.getState().asking?.project).toBe('sx')
})

/** The whole page, from its start. */
const page = async (run: (screen: Fake) => Promise<void>) => {
  // nothing is drawn: the lab goes before its drawings are done
  const ours = globalThis.fetch
  globalThis.fetch = (async (url: string, init?: RequestInit) => { if (init?.method === 'POST') throw new TypeError('Failed to fetch'); return ours(url, init) }) as never
  Object.assign(globalThis, { document: { documentElement: { dataset: {} }, addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' } })
  try {
    await onScreen(createElement(App), run)
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
  }
}

test('the page itself: with nothing that opens, the list and its dialog', async () => {
  await half(at('sx', 'project.json'))
  reset(S, { ...begin(was.project), projects: [], booted: false })
  await page(async (screen) => {
    await until(() => screen.all('LI').length > 0)
    expect(screen.textContent).toContain('Ninguna tipografía se puede abrir')
    await button(screen, 'Recuperar…').click()
    expect(screen.textContent).toContain('Recuperar tipografía')
  })
})

test('the page itself: another in its place is said, and an empty list does not cover the typeface in hand', async () => {
  await broken('rota', 'Rota')
  reset(S, { ...begin(was.project), projects: [], booted: false, server: 'connecting' })
  location.hash = '#p=rota'
  await page(async (screen) => {
    await until(() => says().some((t) => t.includes('se abrió otra tipografía')))
    await act(async () => S.setState({ projects: [] }))
    expect(screen.textContent).not.toContain('Ninguna tipografía se puede abrir')
    expect(screen.all('H1').length).toBe(0)
  })
})
