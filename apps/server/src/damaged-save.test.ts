import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { chmod, cp, mkdir, mkdtemp, readFile, readdir, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition, refusalOf } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { restDrawing } from './ir'
import { createLab } from './lab'

/** One save of a history that cannot be read: whoever asks for it is told which and what to do, and the rest of the history goes on. */

let root: string, whole: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>, back: string
const call = async (method: string, path: string, json?: unknown) => {
  const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) }), said = await r.text()
  return { status: r.status, body: (() => { try { return JSON.parse(said) } catch { return null } })() as any }
}
const tool = (name: string, input: object) => call('POST', `/api/tools/${name}`, { projectId: 'x', input })
const at = (...p: string[]) => join(root, 'x', ...p)
const TYPEFACE = { file: at.bind(null, 'history'), url: '/api/projects/x', subject: 'la tipografía «Equis»', place: 'x/history/1.json', revs: [2, 1, 0] }
const PIECE = { file: at.bind(null, 'lettering', 'history', 'pz'), url: '/api/projects/x/lettering/pz', subject: 'la pieza «pz»', place: 'x/lettering/history/pz/1.json', revs: [3, 2, 1] }
type Kind = typeof TYPEFACE
/** All that reads revision 1. */
const ASKS: [string, Kind, () => ReturnType<typeof call>][] = [
  ['the revision', TYPEFACE, () => call('GET', '/api/projects/x/history/1')],
  ['the restore', TYPEFACE, () => call('POST', '/api/projects/x/restore', { rev: 1 })],
  ['a proposal of the restore', TYPEFACE, () => call('POST', '/api/projects/x/proposals', { author: 'agent:t', title: 't', rationale: 'r', patch: { restore: 1 } })],
  ['the restore tool', TYPEFACE, () => tool('restore', { rev: 1, rationale: 'r' })],
  ['the image of a proposal', TYPEFACE, () => call('GET', `/api/projects/x/render.png?text=n&proposal=${back}`)],
  ['the image tool', TYPEFACE, () => tool('render_specimen', { proposalId: back, text: 'n' })],
  ['the checks tool', TYPEFACE, () => tool('run_checks', { proposalId: back })],
  ['accepting', TYPEFACE, () => call('POST', `/api/proposals/${back}/accept`, {})],
  ['the revision of a piece', PIECE, () => call('GET', '/api/projects/x/lettering/pz/history/1')],
]
const BY_PROPOSAL = ['the image of a proposal', 'the image tool', 'the checks tool', 'accepting'], GIVEN = ['the revision', 'the revision of a piece']
/** One asked for by a proposal has no other to choose. */
const sentence = (who: string, said: string) => `${said}${BY_PROPOSAL.includes(who) ? ' Si no se puede arreglar, rechaza la propuesta.' : ''}`
const copyOf = (who: string, kind: Kind) => sentence(who, `${BY_PROPOSAL.includes(who) ? 'Repón' : 'Prueba con otra revisión, o repón'} una copia de seguridad de «${kind.place}», dentro de la carpeta de proyectos.`)
const dataOf = (who: string, kind: Kind, of: string) => ({ rev: 1, kind: of, ...(kind === TYPEFACE ? { family: 'Equis' } : { piece: 'pz' }), file: kind.place, ...(BY_PROPOSAL.includes(who) && { proposal: true }) })
const edit = (change: (save: any) => object) => async (path: string) => writeFile(path, JSON.stringify(change(JSON.parse(await readFile(path, 'utf8')))))
const inside = (change: object) => edit((s) => ({ ...s, ...(s.project ? { project: { ...s.project, ...change } } : { composition: { ...s.composition, ...change } }) }))
const DAMAGE: Record<string, (path: string) => Promise<unknown>> = {
  truncated: async (path) => truncate(path, Math.floor((await readFile(path)).length / 2)),
  empty: (path) => writeFile(path, ''),
  ...Object.fromEntries(['null', '[]', '{}', '3', '"x"', '{"rev":1,"author":"a","message":"m","at":"x"}', '{"rev":1,"project":"x","composition":"x"}'].map((text) => [text, (path: string) => writeFile(path, text)])),
}
/** What is on the disk, by name: nothing may be repaired, moved or erased by asking. */
const files = async () => Promise.all((await readdir(at(), { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort().map(async (f): Promise<string[]> => [f, await readFile(f, 'utf8').catch(() => 'shut')]))
/** Starts from the lab as it was, spoils revision 1 of that kind, and asks. */
const spoiled = async <T>(kind: Kind, harm: (path: string) => Promise<unknown>, ask: () => Promise<T>) => {
  await rm(at(), { recursive: true, force: true })
  await cp(join(whole, 'x'), at(), { recursive: true })
  await harm(kind.file('1.json'))
  const quiet = [spyOn(console, 'error').mockImplementation(() => {}), spyOn(console, 'warn').mockImplementation(() => {})]
  try {
    return await ask()
  } finally {
    for (const q of quiet) q.mockRestore()
    await chmod(kind.file('1.json'), 0o644).catch(() => {})
  }
}

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-damaged-save-'))
  whole = await mkdtemp(join(tmpdir(), 'fontlab-whole-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Equis', 'x')
  for (const designer of ['uno', 'dos']) await lab.store.update('x', (p) => ({ ...p, meta: { ...p.meta, designer } }), { author: 'designer', message: designer })
  for (const [rev, text] of ['uno', 'dos', 'tres'].entries()) await call('PUT', PIECE.url, { composition: { ...newComposition('pz', text), rev }, author: 'designer', message: text })
  back = (await call('POST', '/api/projects/x/proposals', { author: 'agent:t', title: 't', rationale: 'r', patch: { restore: 1 } })).body.id
  await cp(join(root, 'x'), join(whole, 'x'), { recursive: true })
})
afterAll(async () => {
  await lab.stop()
  restDrawing()
  for (const dir of [root, whole]) await rm(dir, { recursive: true, force: true })
})

test('a damaged save is named, with what to do, whoever asks for it, and nothing changes on the disk', async () => {
  for (const [harm, spoil] of Object.entries(DAMAGE)) for (const [who, kind, ask] of ASKS) {
    let was: string[][] = []
    const r = await spoiled(kind, async (path) => { await spoil(path); was = await files() }, ask)
    expect([harm, who, r.status, r.body]).toEqual([harm, who, 422, {
      error: `La revisión 1 de ${kind.subject} está dañada y no se puede abrir. No se ha cambiado nada. ${copyOf(who, kind)}`,
      code: 'save-unopenable', data: dataOf(who, kind, 'damaged'),
    }])
    expect(refusalOf(r.body)?.code).toBe('save-unopenable')
    expect([harm, who, await files()]).toEqual([harm, who, was])
  }
}, 60_000)

test('one of a newer lab says what it needs, and one that is not understood says what does not fit', async () => {
  const CASES: [Kind, object, string, string][] = [
    [TYPEFACE, { library: 'nube' }, 'newer', 'La revisión 1 de la tipografía «Equis» usa las letras «nube», que este laboratorio no tiene. No se ha cambiado nada: actualiza el laboratorio para abrirla.'],
    [PIECE, { schemaVersion: 2 }, 'newer', 'La revisión 1 de la pieza «pz» es de la versión 2 del formato, y este laboratorio entiende hasta la 1. No se ha cambiado nada: actualiza el laboratorio para abrirla.'],
    [TYPEFACE, { masters: [] }, 'unclear', 'Este laboratorio no entiende la revisión 1 de la tipografía «Equis»: no le encaja «masters». No se ha cambiado nada: prueba a actualizar el laboratorio.'],
    [PIECE, { text: 3 }, 'unclear', 'Este laboratorio no entiende la revisión 1 de la pieza «pz»: no le encaja «text». No se ha cambiado nada: prueba a actualizar el laboratorio.'],
  ]
  for (const [of, change, why, error] of CASES) for (const [who, kind, ask] of ASKS) {
    if (kind !== of) continue
    const r = await spoiled(kind, inside(change), ask)
    expect([who, r.status, r.body.error, r.body.data?.kind]).toEqual([who, 422, sentence(who, error), why])
  }
})

test('one that the disk does not let read says so: a permission has to be given, and a disk that was away may come back', async () => {
  const { read, json } = disk
  for (const [code, status, more] of [['EACCES', 422, { code: 'save-unopenable' }], ['EIO', 503, { code: 'unreadable', again: true }]] as const) for (const [who, kind, ask] of ASKS) {
    const refuse = <A extends unknown[], T>(as: (path: string, ...rest: A) => T) => (path: string, ...rest: A) => { if (path === kind.file('1.json')) throw Object.assign(new Error(code), { code }); return as(path, ...rest) }
    const r = await spoiled(kind, async () => { Object.assign(disk, { read: refuse(read as never), json: refuse(json as never) }) }, () => ask().finally(() => Object.assign(disk, { read, json })))
    expect([who, r.status, r.body.error]).toEqual([who, status, code === 'EACCES'
      ? sentence(who, `El laboratorio no tiene permiso para leer la revisión 1 de ${kind.subject}. No se ha cambiado nada: da permiso de lectura a «${kind.place}», dentro de la carpeta de proyectos, y a su carpeta, y vuelve a intentarlo.`)
      : `El disco no dejó leer la revisión 1 de ${kind.subject} (EIO). No se ha cambiado nada: comprueba que el disco está conectado y vuelve a intentarlo.`])
    expect(r.body).toMatchObject(more)
  }
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('the same with a real file that may not be read', async () => {
  for (const [who, kind, ask] of ASKS) {
    const r = await spoiled(kind, (path) => chmod(path, 0), ask)
    expect([who, r.status, r.body.data]).toEqual([who, 422, dataOf(who, kind, 'unreadable')])
  }
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('with the whole history shut, a change says which folder stops it, as any other change does', async () => {
  for (const [who, kind, ask] of ASKS) {
    if (!['the restore', 'accepting'].includes(who)) continue
    const r = await spoiled(kind, () => chmod(kind.file(), 0), () => ask().finally(() => chmod(kind.file(), 0o755)))
    expect([who, r.status, r.body]).toEqual([who, 500, { error: 'No se guardó: el laboratorio no tiene permiso para escribir en la carpeta «x/history», dentro de la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.', code: 'disk-refused', again: false }])
  }
})

/** What a file edited by hand may lack, or have wrong, and still open: the part of it that is named. */
const UNFIT: [string, (project: any) => void, string][] = [
  ...['kerning', 'axes', 'instances', 'glyphEdits'].map((key): [string, (p: any) => void, string] => [`no ${key}`, (p) => { delete p[key] }, key]),
  ['no params', (p) => { delete p.masters[0].params }, 'masters.0.params'],
  ['a skin that is a number', (p) => { p.skin = 3 }, 'skin'],
  ['a param out of range', (p) => { p.masters[1].params.xHeight = 0 }, 'masters.regular'],
  ['a letter that cannot be', (p) => { p.glyphEdits = { n: { lsb: -1e9 } } }, 'glyphEdits.n.lsb'],
]
test('one that opens and could not be saved again is given as it is, and refused to whoever would use it, with the part that does not fit', async () => {
  for (const [name, change, field] of UNFIT) for (const [who, kind, ask] of ASKS) {
    if (kind === PIECE) continue
    const r = await spoiled(kind, edit((s) => { change(s.project); return s }), ask), given = GIVEN.includes(who)
    expect([name, who, r.status, r.body.error]).toEqual([name, who, ...(given ? [200, undefined] : [422, sentence(who, `Este laboratorio no entiende la revisión 1 de la tipografía «Equis»: no le encaja «${field}». No se ha cambiado nada: prueba a actualizar el laboratorio.`)])])
    if (!given) expect([name, who, r.body.data]).toEqual([name, who, { ...dataOf(who, kind, 'unclear'), field, reason: expect.any(String) }])
  }
  // and nothing was proposed
  const before = JSON.parse(await readFile(join(whole, 'x', 'proposals.json'), 'utf8')).length
  await spoiled(TYPEFACE, edit((s) => { delete s.project.kerning; return s }), () => tool('restore', { rev: 1, rationale: 'r' }))
  expect(JSON.parse(await readFile(at('proposals.json'), 'utf8')).length).toBe(before)
}, 60_000)

test('one that the history lists and is not there, or is a folder, says so; one that nobody lists is only not found', async () => {
  const gone: Record<string, (path: string) => Promise<unknown>> = { missing: (path) => rm(path), folder: async (path) => { await rm(path); await mkdir(path) } }
  for (const [harm, spoil] of Object.entries(gone)) for (const [who, kind, ask] of ASKS) {
    const r = await spoiled(kind, spoil, ask)
    expect([harm, who, r.status, r.body]).toEqual([harm, who, 404, {
      error: `Falta el archivo de la revisión 1 de ${kind.subject}, aunque su historial la nombra. No se ha cambiado nada. ${copyOf(who, kind)}`, code: 'save-unopenable', data: dataOf(who, kind, 'lost'),
    }])
  }
  for (const rev of ['99', '-1', '1.5', 'x']) for (const kind of [TYPEFACE, PIECE]) expect([rev, (await call('GET', `${kind.url}/history/${rev}`))]).toEqual([rev, { status: 404, body: { error: expect.stringMatching(/^rev .* not found$/) } }])
})

test('one that is well is given and used', async () => {
  for (const [who, kind, ask] of ASKS) expect([who, (await spoiled(kind, async () => {}, ask)).status]).toEqual([who, who === 'a proposal of the restore' ? 201 : 200])
}, 60_000)

test('one whose file is gone is told as the history lists it, however its line is written', async () => {
  const index = TYPEFACE.file('index.jsonl'), was = await readFile(index, 'utf8')
  await writeFile(index, was.split('\n').map((l) => l.replace('{"rev":1,', '{ "rev": 1,')).join('\n'))
  const r = await spoiled(TYPEFACE, (path) => rm(path), () => call('GET', '/api/projects/x/history/1'))
  await writeFile(index, was)
  expect([r.status, r.body.data?.kind]).toEqual([404, 'lost'])
})

test('the rest of the history is listed, with the line of the spoiled one or without it', async () => {
  const lineless = (kind: Kind) => async () => writeFile(kind.file('index.jsonl'), (await readFile(kind.file('index.jsonl'), 'utf8')).split('\n').filter((l) => !l.startsWith('{"rev":1,')).join('\n'))
  const harms = { ...DAMAGE, shut: (path: string) => chmod(path, 0), missing: (path: string) => rm(path) }
  for (const [harm, spoil] of Object.entries(harms)) for (const [kind, ask] of [[TYPEFACE, () => call('GET', '/api/projects/x/history').then((r) => r.body)], [TYPEFACE, () => tool('list_history', {}).then((r) => r.body.data)], [PIECE, () => call('GET', `${PIECE.url}/history`).then((r) => r.body)]] as const) {
    const listed = await spoiled(kind, spoil, ask)
    expect([harm, listed.map((e: any) => e.rev)]).toEqual([harm, kind.revs])
    const without = await spoiled(kind, async (path) => { await lineless(kind)(); await spoil(path) }, ask), rest = without.map((e: any) => e.rev).filter((rev: number) => rev !== 1)
    expect([harm, rest]).toEqual([harm, kind.revs.filter((rev) => rev !== 1)])
  }
})

test('the revisions beside a damaged one are read and restored', async () => {
  const [seen, restored] = await spoiled(TYPEFACE, DAMAGE.truncated!, async () => [await call('GET', '/api/projects/x/history/0'), await call('POST', '/api/projects/x/restore', { rev: 0 })])
  expect([seen!.status, restored!.status, restored!.body.rev]).toEqual([200, 200, 3])
})
