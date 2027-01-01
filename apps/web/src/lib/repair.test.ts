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
import { aboutOf, askRepair, brokenPieces, brokenType, loadBroken, useBroken, type Broken } from './damaged'
import { fieldOf, onScreen, type Fake } from './dom.fixture'
import { listenWith } from './events.fixture'
import { catchUpLettering, lackSays, loadLettering, resolveLetteringConflict, saveByHand, startLetteringAutosave, switchProject, useLettering } from './lettering'
import { startPage } from './page'
import { AGAIN, boot, catchUp, forget, keep, resolveConflict, saveNow, startEvents, stopListening } from './persistence'
import { lookAgain, repair, startBroken } from './repair'
import { begin, reset } from './state.fixture'
import { useStore, withGlyphEdit } from './store'

/** The page and a real lab, with files damaged by hand. */
const S = useStore, L = useLettering, st = () => S.getState(), realFetch = globalThis.fetch, realDisk = { ...disk }, was = { project: newProject('local', 'Lab Sans'), projects: st().projects, server: st().server }
const wait = AGAIN.ms, fakes = ['history', 'location'].filter((k) => !(k in globalThis))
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

let out = 0
/** Every request is answered, and whoever waited for them has gone on. */
const idle = async () => { for (let quiet = 0; quiet < 5; quiet = out ? 0 : quiet + 1) await new Promise((r) => setImmediate(r)) }

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-web-repair-'))
  lab = createLab({ root })
  app = createApp(lab)
  posts = []
  AGAIN.ms = 0
  hangUp = listenWith(class { close() {} addEventListener() {} })
  Object.assign(globalThis, { history: globalThis.history ?? { replaceState: () => {} }, location: { hash: '#p=sx' } })
  globalThis.fetch = ((url: string, init: RequestInit = {}) => { const path = url.replace(/^https?:\/\/[^/]+/, ''); if (init.method === 'POST') posts.push(path); out++; return Promise.resolve(app.request(path, init)).finally(() => { out-- }) }) as never
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), alive: async () => new Set([windowId]) })
  await call('POST', '/api/projects', { family: 'X', id: 'sx' })
  reset(S, { dirty: false, conflict: null, toasts: [], saving: false, gestureStart: null, saveError: null, unsaved: null, snapshots: [], readOnly: false, startsOpen: false })
  reset(useBroken, { types: [], asking: null })
  await boot()
})
afterEach(async () => {
  // offline, the page would go on looking for this lab, and the run would not end
  stopListening()
  AGAIN.ms = wait
  // a list on its way would look for a typeface to open once this lab is gone
  await idle()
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
      expect(screen.all('BUTTON').some((b) => b.textContent === 'Comprobar otra vez')).toBe(trouble.kind !== 'newer')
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

test('one that broke since the list was read says why, and the open one stays', async () => {
  await call('POST', '/api/projects', { family: 'Otra', id: 'otra' })
  await loadBroken()
  await half(at('otra', 'project.json'))
  expect([await switchProject('otra'), st().project.id]).toEqual([false, 'sx'])
  expect(says()).toEqual([expect.stringContaining('el archivo de la tipografía «Otra» está dañado y no se puede abrir')])
})

test('one brought back from the trash that cannot be opened is not opened: its reason is offered', async () => {
  await broken('rota', 'Rota')
  await call('DELETE', '/api/projects/rota')
  const [entry] = await api.trash()
  expect(entry.trouble?.kind).toBe('damaged')
  st().toast({ about: `trash:${entry.entry}`, text: '«Rota» está en la papelera.' })
  await restore(entry, true)
  expect([st().project.id, says(), st().toasts.at(-1)?.action?.label]).toEqual(['sx', ['«Rota» salió de la papelera, pero no se puede abrir.'], 'Recuperar…'])
  await st().toasts.at(-1)!.action!.run()
  expect(useBroken.getState().asking?.project).toBe('rota')
  // recovered, what was said of it is over
  await repair(useBroken.getState().asking!, 2)
  expect(says().map((t) => t.split(',')[0])).toEqual(['«Rota» está de vuelta'])
})

test('one back from the trash is not offered to be opened while it is broken', async () => {
  await call('POST', '/api/projects', { family: 'Otra', id: 'otra' })
  await call('DELETE', '/api/projects/otra')
  await restore((await api.trash())[0], false)
  const back = st().toasts.at(-1)!
  expect([back.action?.label, back.action?.can()]).toEqual(['Abrir', true])
  await half(at('otra', 'project.json'))
  await loadBroken()
  expect(back.action?.can()).toBe(false)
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

/** On screen, `dos`, whose save the lab lost: it can only go back to `uno`. The same for a typeface and a piece. */
const lost = {
  type: async () => {
    await named('sx', 'uno')
    await named('sx', 'dos')
    await boot()
    await lateRev((r) => at('sx', 'history', `${r}.json`), at('sx', 'project.json'), 2)
    return asked('sx')
  },
  piece: async () => {
    await piece('pz', 'uno')
    await piece('pz', 'dos')
    await loadLettering('sx')
    await lateRev((r) => at('sx', 'lettering', 'history', 'pz', `${r}.json`), pieceAt('pz'), 2)
    return askPiece('pz')
  },
}
type Kind = keyof typeof lost
const KINDS = ['type', 'piece'] as const
/** On screen, and what the band offers. */
const choice = (kind: Kind) => (kind === 'type' ? [st().project.meta.designer, st().conflict?.remote.meta.designer, st().dirty] : [L.getState().comp?.text, L.getState().conflict?.text, L.getState().dirty])
const REPAIR = /\/repair$/, DOC = /\/api\/projects\/sx(\/lettering\/pz)?$/
/** Every request passes here, in its order. */
const through = (pass: (path: string, init: RequestInit | undefined, go: () => Promise<Response>) => Promise<Response>) => {
  const ours = globalThis.fetch
  globalThis.fetch = ((url: string, init?: RequestInit) => pass(url.replace(/^https?:\/\/[^/]+/, ''), init, () => ours(url, init) as Promise<Response>)) as never
}
const never = () => { throw new TypeError('Failed to fetch') }
const elsewhere = ({ project, piece, trouble }: Broken) => call('POST', `/api/projects/${project}${piece ? `/lettering/${piece}` : ''}/repair`, { digest: trouble.digest, rev: 1 })

for (const kind of KINDS) {
  test(`${kind}: the answer of the recovery is lost, and what was on screen is a choice all the same`, async () => {
    const it = await lost[kind]()
    through(async (path, _, go) => { const answer = await go(); return REPAIR.test(path) ? never() : answer })
    expect(await repair(it, 1)).toBeNull()
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: recovered already by another window, what was on screen is a choice all the same`, async () => {
    const it = await lost[kind]()
    await elsewhere(it)
    expect(await repair(it, 1)).toBeNull()
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: put right by hand with an older copy, what was on screen is a choice all the same`, async () => {
    const it = await lost[kind](), save = JSON.parse(await readFile(kind === 'type' ? at('sx', 'history', '1.json') : at('sx', 'lettering', 'history', 'pz', '1.json'), 'utf8'))
    await writeFile(kind === 'type' ? at('sx', 'project.json') : pieceAt('pz'), JSON.stringify(save.project ?? save.composition))
    expect(await lookAgain(it)).toBeNull()
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: recovered, but it cannot be read: what was on screen stays as work not saved, and its save asks`, async () => {
    const it = await lost[kind]()
    let failed = 0, after = 0
    through((path, init, go) => { if (failed) after++; return (!init?.method || init.method === 'GET') && DOC.test(path) && !failed++ ? never() : go() })
    await repair(it, 1)
    // for a piece, nothing else is asked for: it could take its place
    if (kind === 'piece') expect(after).toBe(0)
    expect([failed > 0, choice(kind)[0], choice(kind)[2]]).toEqual([true, 'dos', true])
    await (kind === 'type' ? saveNow() : saveByHand())
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: its history cannot be read: that is not taken for a yes, and it is a choice`, async () => {
    const it = await lost[kind]()
    through((path, _, go) => (/\/history(\/\d+)?$/.test(path) ? never() : go()))
    await repair(it, 1)
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: no answer, and the lab still at it: what is on screen counts as not saved, so what comes later is a choice`, async () => {
    const it = await lost[kind]()
    through((path, _, go) => (REPAIR.test(path) ? never() : go()))
    expect((await repair(it, 1))?.trouble.digest).toBe(it.trouble.digest)
    expect([choice(kind)[0], choice(kind)[2]]).toEqual(['dos', true])
    await elsewhere(it)
    await (kind === 'type' ? saveNow() : saveByHand())
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: gone back to an earlier one that was chosen, though the later is whole, it is a choice`, async () => {
    const it = await lost[kind](), folder = kind === 'type' ? at('sx', 'history') : at('sx', 'lettering', 'history', 'pz')
    // the lab has the later one again, and went on from the earlier
    const whole = kind === 'type' ? { rev: 2, author: 'designer', message: 'dos', project: st().project } : { rev: 2, author: 'designer', message: 'dos', composition: L.getState().comp }
    await elsewhere(it)
    await writeFile(join(folder, '2.json'), JSON.stringify(whole))
    await lookAgain(it)
    expect(choice(kind)).toEqual(['dos', 'uno', true])
  })

  test(`${kind}: by hand, whatever the history says: the same work asks nothing, an older one asks, and so does one that went on by itself`, async () => {
    const it = await lost[kind](), folder = kind === 'type' ? at('sx', 'history') : at('sx', 'lettering', 'history', 'pz'), file = kind === 'type' ? at('sx', 'project.json') : pieceAt('pz')
    const here = kind === 'type' ? st().project : L.getState().comp!, doc = (save: any) => save.project ?? save.composition, uno = JSON.parse(await readFile(join(folder, '1.json'), 'utf8'))
    await writeFile(file, JSON.stringify({ ...here, updatedAt: '2020-01-01T00:00:00.000Z' }))
    await lookAgain(it)
    expect(choice(kind)).toEqual(['dos', undefined, false])
    // its save is whole, and the lab is before it
    await writeFile(join(folder, '2.json'), JSON.stringify({ ...uno, rev: 2, ...(kind === 'type' ? { project: here } : { composition: here }) }))
    await writeFile(file, JSON.stringify(doc(uno)))
    await lookAgain(it)
    expect(choice(kind)).toEqual(['dos', 'uno', true])
    await (kind === 'type' ? resolveConflict('theirs') : act(async () => resolveLetteringConflict('theirs')))
  })

  test(`${kind}: put right by hand, and saved by others up to a later number: it did not go on from what was on screen`, async () => {
    const it = await lost[kind](), folder = kind === 'type' ? at('sx', 'history') : at('sx', 'lettering', 'history', 'pz'), save = JSON.parse(await readFile(join(folder, '1.json'), 'utf8'))
    await writeFile(kind === 'type' ? at('sx', 'project.json') : pieceAt('pz'), JSON.stringify(save.project ?? save.composition))
    for (const text of ['otra', 'y otra']) await (kind === 'type' ? named('sx', text) : piece('pz', text))
    await lookAgain(it)
    expect(choice(kind)).toEqual(['dos', 'y otra', true])
  })

  test(`${kind}: the lab went on from what was on screen: it is taken, and nothing is asked`, async () => {
    const it = await lost[kind]()
    await elsewhere(it)
    await (kind === 'type' ? boot() : catchUpLettering())
    if (kind === 'piece') await act(async () => resolveLetteringConflict('theirs'))
    await (kind === 'type' ? named('sx', 'tres') : piece('pz', 'tres'))
    expect(await lookAgain(it)).toBeNull()
    expect(choice(kind)).toEqual(['tres', undefined, false])
  })
}

test('the lab tells of the recovery of a piece before it answers it: what was on screen stays, with its steps, and is a choice', async () => {
  const it = await lost.piece(), before = L.getState()
  through(async (path, _, go) => {
    const answer = await go()
    if (REPAIR.test(path)) { await catchUpLettering(); expect([L.getState().comp, L.getState().past]).toEqual([before.comp, before.past]) }
    return answer
  })
  await repair(it, 1)
  const { serverRev, serverMark, past, saved } = L.getState()
  expect([choice('piece'), serverRev, serverMark, past, saved]).toEqual([['dos', 'uno', true], before.serverRev, before.serverMark, before.past, before.saved])
  await act(async () => { resolveLetteringConflict('mine') })
  await until(() => !L.getState().dirty)
  expect((await call('GET', '/api/projects/sx/lettering/pz')).text).toBe('dos')
})

for (const press of ['Recuperar la revisión 1', 'Comprobar otra vez']) test(`another window recovers the piece while the dialog is open: «${press}» still asks about what was on screen`, async () => {
  const it = await lost.piece()
  askRepair(press.startsWith('Rec') ? it : { ...it, trouble: { ...it.trouble, recover: undefined } })
  await onScreen(createElement(Repair), async (screen) => {
    await act(async () => { await elsewhere(it); await catchUpLettering() })
    expect(choice('piece')).toEqual(['dos', 'uno', true])
    await button(screen, press).click()
    await until(() => !!L.getState().conflict)
  })
  expect(choice('piece')).toEqual(['dos', 'uno', true])
})

test('the piece that is a choice is copied in this browser, and what is half typed in it stays in hand', async () => {
  const stop = (Object.assign(globalThis, { window: { addEventListener() {}, removeEventListener() {} } }), startLetteringAutosave()), kept: string[] = [], { put } = disk
  disk.put = (async (key: string) => void kept.push(key)) as never
  try {
    const it = await lost.piece()
    await repair(it, 1)
    await until(() => kept.some((k) => k.includes('pz')))
    L.getState().hold()
    expect([choice('piece'), !!L.getState().gestureStart]).toEqual([['dos', 'uno', true], true])
  } finally { stop(); disk.put = put; Reflect.deleteProperty(globalThis, 'window') }
})

test('a number half typed when the recovery comes stays in hand, and the piece is a choice', async () => {
  const it = await lost.piece()
  L.getState().hold()
  await repair(it, 1)
  const { gestureStart, comp } = L.getState()
  expect([choice('piece'), !!gestureStart && gestureStart === comp]).toEqual([['dos', 'uno', true], true])
})

test('the lab tells of the recovery of a typeface while the page reads it: it is a choice, not a snapshot', async () => {
  const it = await lost.type()
  let told = false
  through(async (path, _, go) => {
    if (DOC.test(path) && !told) { told = true; await catchUp() }
    return go()
  })
  await repair(it, 1)
  expect([told, choice('type'), st().snapshots.length]).toEqual([true, ['dos', 'uno', true], 0])
})

/** What the lab says goes to the page when `tell` is called. */
const events = () => {
  const news: { event: string; data: unknown }[] = [], heard: Record<string, (e: { data: string }) => void> = {}
  hangUp()
  hangUp = listenWith(class { close() {} addEventListener(type: string, on: never) { heard[type] = on } })
  const stop = startEvents(), off = lab.bus.subscribe((e) => news.push(e))
  return { tell: () => news.splice(0).forEach(({ event, data }) => heard[event]?.({ data: JSON.stringify(data) })), stop: () => { stop(); off() } }
}

for (const when of ['before it answers', 'after'] as const) test(`the designer's own recovery of the open piece, told by the lab ${when}, is not said to be somebody's`, async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  // saved while this window heard nothing: the lab went on from what is here, and there is nothing to choose
  await piece('pz', 'dos')
  await half(pieceAt('pz'))
  const it = await askPiece('pz'), line = events()
  through(async (path, _, go) => { const answer = await go(); if (REPAIR.test(path) && when === 'before it answers') { line.tell(); await new Promise((r) => setTimeout(r, 30)) } return answer })
  try {
    await repair(it, 2)
    line.tell()
    await idle()
    expect([choice('piece'), says().filter((t) => t.includes('actualizó')), says().length]).toEqual([['dos', undefined, false], [], 1])
    // over: what an agent saves next is said
    await call('PUT', '/api/projects/sx/lettering/pz', { composition: { ...(await call('GET', '/api/projects/sx/lettering/pz')), text: 'tres' }, author: 'agent:x', message: 'tres' })
    line.tell()
    await until(() => L.getState().comp?.text === 'tres')
    expect(says().at(-1)).toContain('agent:x actualizó la pieza')
  } finally { line.stop() }
})

test('another piece put by hand under the same number is a choice, though the history has what was on screen', async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  await writeFile(pieceAt('pz'), JSON.stringify({ ...JSON.parse(await readFile(pieceAt('pz'), 'utf8')), text: 'a mano' }))
  await catchUpLettering()
  expect(choice('piece')).toEqual(['uno', 'a mano', true])
})

test('the open piece is not replaced while its recovery is out: what the designer does meanwhile goes on from what was on screen, and is a choice', async () => {
  const it = await lost.piece()
  through(async (path, _, go) => {
    const answer = await go()
    if (REPAIR.test(path)) { await catchUpLettering(); L.getState().edit('Semilla', (c) => ({ ...c, seed: 77 })) }
    return answer
  })
  await repair(it, 1)
  await until(() => !!L.getState().conflict)
  expect([choice('piece'), L.getState().comp?.seed, L.getState().past.map((e) => e.comp?.text)]).toEqual([['dos', 'uno', true], 77, ['dos']])
  expect((await call('GET', '/api/projects/sx/lettering/pz')).text).toBe('uno')
})

for (const heard of ['told', 'not told'] as const) for (const later of ['damaged', 'whole'] as const) test(`another window takes the open piece back to an earlier one, ${heard}, with the later save ${later}: it is a choice, and nothing is said to be of somebody`, async () => {
  const it = await lost.piece(), line = events(), mine = L.getState().comp
  try {
    await elsewhere(it)
    if (later === 'whole') await writeFile(at('sx', 'lettering', 'history', 'pz', '2.json'), JSON.stringify({ rev: 2, author: 'designer', message: 'dos', composition: mine }))
    if (heard === 'told') line.tell(); else await catchUpLettering()
    await until(() => !!L.getState().conflict)
    expect([choice('piece'), L.getState().past, says()]).toEqual([['dos', 'uno', true], [], []])
    await act(async () => { resolveLetteringConflict('mine') })
    await until(() => !L.getState().dirty)
    expect((await call('GET', '/api/projects/sx/lettering/pz')).text).toBe('dos')
  } finally { line.stop() }
})

test('a piece saved by others from the one on screen takes its place, told or not, and an edit made while that is looked at stays', async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  const line = events()
  let asked = 0
  through((path, _, go) => { if (/pz\/history/.test(path)) asked++; return go() })
  try {
    await piece('pz', 'dos')
    line.tell()
    await until(() => L.getState().comp?.text === 'dos')
    // the event says what it was made on: nothing more is read
    expect([asked, L.getState().conflict]).toEqual([0, null])
    await piece('pz', 'tres')
    await piece('pz', 'cuatro')
    await catchUpLettering()
    expect([asked > 0, choice('piece')]).toEqual([true, ['cuatro', undefined, false]])
    await piece('pz', 'cinco')
    through((path, _, go) => { if (/pz\/history/.test(path)) L.getState().edit('Texto', (c) => ({ ...c, text: 'sigo' })); return go() })
    await catchUpLettering()
    expect([L.getState().comp?.text, L.getState().dirty]).toEqual(['sigo', true])
  } finally { line.stop() }
})

test('the open typeface breaks with work not saved and the page reconnects: that work stays as it was, and goes once when the lab can open it', async () => {
  const file = at('sx', 'project.json'), whole = await readFile(file), copies: string[] = [], { put, drop } = disk
  let puts = 0, dropped = 0
  through((path, init, go) => { if (init?.method === 'PUT') puts++; return go() })
  disk.put = (async (key: string) => void copies.push(key)) as never
  disk.drop = (async () => void dropped++) as never
  try {
    await half(file)
    edit(7)
    const { project, serverRev, serverMark } = st()
    await boot()
    expect(st().server).toBe('online')
    expect([st().project === project, st().dirty, st().serverRev, st().serverMark, st().conflict]).toEqual([true, true, serverRev, serverMark, null])
    expect([st().server, puts, dropped, !!st().unsaved, copies.length > 0]).toEqual(['online', 1, 0, true, true])
    await writeFile(file, whole)
    await boot()
    await idle()
    expect([puts, st().dirty, st().unsaved, st().conflict, (await held()).glyphEdits.o.lsb]).toEqual([2, false, null, null, 7])
    await boot()
    expect(puts).toBe(2)
  } finally { Object.assign(disk, { put, drop }) }
})

test('a typeface that is gone, with work not saved, is still told apart from one that is damaged', async () => {
  await call('POST', '/api/projects', { family: 'Otra', id: 'otra' })
  edit(7)
  await call('DELETE', '/api/projects/sx')
  await boot()
  expect([st().project.id, st().server]).toEqual(['otra', 'online'])
})

test('with every typeface broken the gallery does not cover the list; with none at all, or when that cannot be asked, it opens', async () => {
  await half(at('sx', 'project.json'))
  await boot()
  expect([st().project.id, st().startsOpen, st().booted]).toEqual(['local', false, true])
  await rm(at('sx'), { recursive: true })
  await boot()
  expect([st().project.id, st().startsOpen]).toEqual(['local', true])
  S.setState({ startsOpen: false })
  through((path, _, go) => (path.includes('all=1') ? never() : go()))
  await boot()
  expect(st().startsOpen).toBe(true)
})

test('a broken piece does not open by itself: the first that can does, and none when none can', async () => {
  await piece('pz', 'sana')
  await piece('aa', 'rota')
  await half(pieceAt('aa'))
  await loadLettering('sx')
  expect([L.getState().list.map((x) => x.name), L.getState().comp?.name, L.getState().error]).toEqual([['pz', 'aa'], 'pz', null])
  L.setState({ comp: null, projectId: null })
  await half(pieceAt('pz'))
  await loadLettering('sx')
  expect([L.getState().comp, L.getState().error]).toEqual([null, null])
})

test('a save refused by a broken piece says its reason, and nothing about a rejection', async () => {
  await piece('pz', 'uno')
  await loadLettering('sx')
  await half(pieceAt('pz'))
  L.getState().edit('Texto', (c) => ({ ...c, text: 'dos' }))
  await saveByHand()
  const { error } = L.getState(), { why } = (await askPiece('pz')).trouble
  expect(error).toContain(`No se pudo guardar: ${why[0].toLowerCase()}${why.slice(1).replace(/\.$/, '')}.`)
  expect(error).not.toContain('422')
})

test('a piece with letters of a broken typeface says it cannot be opened, not that it is in the trash', async () => {
  await broken('rota', 'Rota')
  await loadBroken()
  const says = (id: string) => [false, true].map((caption) => lackSays({ id, caption }))
  expect(says('rota').every((t) => t.includes('no se puede abrir') && !t.includes('Papelera'))).toBe(true)
  expect(says('fuera').every((t) => t.includes('no está en el laboratorio') && t.includes('Papelera'))).toBe(true)
})

test('one that another window recovered leaves the list of the broken', async () => {
  await broken('rota', 'Rota')
  const line = events(), stop = startBroken()
  try {
    await loadBroken()
    const { trouble } = useBroken.getState().types[0]
    await call('POST', '/api/projects/rota/repair', { digest: trouble.digest, rev: 2 })
    line.tell()
    await until(() => !useBroken.getState().types.length)
    expect(st().projects.some((p) => p.id === 'rota')).toBe(true)
  } finally { stop(); line.stop() }
})

test('every message about a document names it, with its typeface when it is a piece, and what it offers says until when', async () => {
  expect([aboutOf({ project: 'sx' }), aboutOf({ project: 'sx', piece: 'pz' }), aboutOf({ project: 'sy', piece: 'pz' })]).toEqual(['damaged:sx', 'damaged:["sx","pz"]', 'damaged:["sy","pz"]'])
  await broken('rota', 'Rota')
  await repair(await asked('rota'), 2, () => false)
  const back = st().toasts.at(-1)!
  expect([back.about, back.action?.label, back.action?.can()]).toEqual(['damaged:rota', 'Abrir', true])
  await boot()
  expect(back.action?.can()).toBe(true)
  // it breaks again: it cannot be opened, and is offered again once it can
  await half(at('rota', 'project.json'))
  await loadBroken()
  expect(back.action?.can()).toBe(false)
  await repair(await asked('rota'), 3, () => false)
  expect([says().filter((t) => t.includes('está de vuelta')).length, st().toasts.at(-1)?.action?.can()]).toEqual([1, true])
  forget('rota')
  expect(back.action?.can()).toBe(false)
  keep('rota')
})

/** The same numbers for the same seed. */
const dice = (seed: number) => <T>(...of: T[]): T => { seed = (seed * 48271) % 2147483647; return of[seed % of.length] }
for (const kind of KINDS) for (let seed = 1; seed <= 40; seed++) test(`${kind}, order ${seed}: what was on screen stays there, or is a choice${kind === 'type' ? ', or is a snapshot with its notice' : ''}`, async () => {
  const it = await lost[kind](), roll = dice(seed * 7919), how = roll('answered', 'lost', 'elsewhere', 'by hand'), done: string[] = [how], news: { event: string; data: unknown }[] = [], heard: Record<string, (e: { data: string }) => void> = {}
  hangUp()
  hangUp = listenWith(class { close() {} addEventListener(type: string, on: never) { heard[type] = on } })
  const stop = startEvents(), off = lab.bus.subscribe((e) => news.push(e)), agent = async () => {
    const doc = await call('GET', `/api/projects/sx${kind === 'type' ? '' : '/lettering/pz'}`)
    if (doc.error) return
    await call('PUT', `/api/projects/sx${kind === 'type' ? '' : '/lettering/pz'}`, { ...(kind === 'type' ? { project: { ...doc, meta: { ...doc.meta, designer: 'agente' } } } : { composition: { ...doc, text: 'agente' } }), author: 'agent:x', message: 'agente' })
  }
  let calm = false
  const screenSays = () => choice(kind)[0], tell = () => news.splice(0).forEach(({ event, data }) => heard[event]?.({ data: JSON.stringify(data) }))
  const between = async () => {
    const what = calm ? '' : roll('', '', '', '', 'tell', 'tell', 'agent', 'edit')
    if (what) done.push(what)
    if (what === 'tell') tell()
    if (what === 'agent') await agent()
    if (what === 'edit') { if (kind === 'type') edit(done.length); else L.getState().edit('Semilla', (c) => ({ ...c, seed: done.length })) }
  }
  through(async (path, init, go) => {
    out++
    try {
      await between()
      // the list of typefaces is read again by the clock, which would go on after its test
      const read = (!init?.method || init.method === 'GET') && !calm && path !== '/api/projects' && roll(false, false, false, true)
      if (read) done.push(`no ${path}`), never()
      const answer = await go()
      await between()
      return REPAIR.test(path) && how === 'lost' ? never() : answer
    } finally { out-- }
  })
  try {
    if (how === 'elsewhere') await elsewhere(it)
    if (how === 'by hand') {
      const save = JSON.parse(await readFile(kind === 'type' ? at('sx', 'history', '1.json') : at('sx', 'lettering', 'history', 'pz', '1.json'), 'utf8'))
      await writeFile(kind === 'type' ? at('sx', 'project.json') : pieceAt('pz'), JSON.stringify(save.project ?? save.composition))
    }
    await between()
    await (how === 'by hand' ? lookAgain(it) : repair(it, 1))
    calm = true
    for (let i = 0; i < 3; i++) { tell(); await idle(); await (kind === 'type' ? saveNow() : saveByHand()); await idle() }
  } finally { stop(); off() }
  const there = await call('GET', `/api/projects/sx${kind === 'type' ? '' : '/lettering/pz'}`), kept = kind === 'type' && st().snapshots.some((s) => s.project.meta.designer === 'dos') && says().some((t) => t.includes('instantáneas'))
  expect([done, screenSays() === 'dos' || kept]).toEqual([done, true])
  // on screen without the lab having it, it is a choice; and nobody chose yet
  expect([done, screenSays() !== 'dos' || !!choice(kind)[1] || !!there.error, (there.meta?.designer ?? there.text) !== 'dos']).toEqual([done, true, true])
})

test('a piece somebody else saves while it is recovered: theirs is in the lab, and the one that was here is only here, so it is a choice', async () => {
  await piece('pz', 'uno')
  await piece('pz', 'dos')
  await loadLettering('sx')
  await lateRev((r) => at('sx', 'lettering', 'history', 'pz', `${r}.json`), pieceAt('pz'), 2)
  const it = await askPiece('pz'), line = events()
  let told = false
  // read, and then another save is heard before the answer is used
  through(async (path, init, go) => {
    const answer = await go()
    if (!told && answer.ok && DOC.test(path) && path.includes('pz') && (!init?.method || init.method === 'GET')) { told = true; await piece('pz', 'de otro'); line.tell() }
    return answer
  })
  try { await repair(it, 1); await idle() } finally { line.stop() }
  expect(choice('piece')).toEqual(['dos', 'de otro', true])
  expect((await call('GET', '/api/projects/sx/lettering/pz')).text).toBe('de otro')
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
    expect(screen.all('BUTTON').some((b) => b.textContent === 'Recuperar')).toBe(false)
    await button(screen, 'Por qué…').click()
  })
  expect(useBroken.getState().asking?.trouble.why).toBe(trouble.why)
  // one the lab does not understand is not looked for among those that are not in the trash
  useBroken.setState((b) => ({ asking: { ...b.asking!, trouble: { ...trouble, kind: 'unclear' } } }))
  await onScreen(createElement(Repair), async (screen) => { expect(screen.all('BUTTON').map((b) => b.textContent)).toEqual(['Cerrar', 'Entendido']) })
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
    // what works on the stores begins before anything is drawn, as in the page
    await onScreen(createElement(App), async (screen) => { const stop = startPage(); try { await run(screen) } finally { stop() } })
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
