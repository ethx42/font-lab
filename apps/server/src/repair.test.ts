import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { chmod, mkdtemp, readFile, readdir, rename, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Project } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { toolList } from './tools'

/** What a file that cannot be read must never cost: the work in its history, or a word about what is lost. */

let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, json?: unknown, on = app) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
  return { status: r.status, body: (await r.json().catch(() => null)) as any }
}
const at = (...p: string[]) => join(root, ...p)
const text = (...p: string[]) => readFile(at(...p), 'utf8')
const designer = async (id: string, name: string) => {
  const p: Project = (await call('GET', `/api/projects/${id}`)).body
  return call('PUT', `/api/projects/${id}`, { project: { ...p, meta: { ...p.meta, designer: name } }, author: 'designer', message: name })
}
const half = async (path: string) => truncate(path, Math.floor((await readFile(path)).length / 2))
/** What a disk that failed leaves: its size, and nothing of what it said. */
const lose = (path: string) => writeFile(path, '\0'.repeat(400))
/** The disk refuses to put `path` in its place while `fn` runs: a save gets as far as its history and no further. */
const without = async <T>(path: string, fn: () => Promise<T>): Promise<T> => {
  const { rename } = disk, quiet = spyOn(console, 'error').mockImplementation(() => {})
  disk.rename = async (from, to) => { if (to === path) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return rename(from, to) }
  try {
    return await fn()
  } finally {
    disk.rename = rename
    quiet.mockRestore()
  }
}
const kern = (value: number) => ({ author: 'agent:t', title: `Kern ${value}`, rationale: 'x', patch: { kerning: { manual: { 'n o': value } } } })
const row = async (id: string) => (await call('GET', '/api/projects')).body.find((p: { id: string }) => p.id === id)
const offered = async (id: string) => (await row(id)).recover
const repaired = (id: string, body: object = {}) => call('POST', `/api/projects/${id}/repair`, body)
const revs = async (id: string) => (await call('GET', `/api/projects/${id}/history`)).body.map((h: { rev: number }) => h.rev)
const told = (choices: { rev: number; sure: boolean }[]) => choices.map((c) => [c.rev, c.sure])

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-repair-'))
  lab = createLab({ root })
  app = createApp(lab)
})
afterAll(async () => {
  lab.stop()
  await rm(root, { recursive: true, force: true })
})

describe('a damaged project.json', () => {
  test('one that comes back from the bin, or comes and goes, while its folder is looked at is not taken for damaged', async () => {
    await lab.store.create('Vuelve', 'vuelve')
    const { json } = disk, file = at('vuelve', 'project.json'), here = at('vuelve'), away = at('_lejos')
    const goes = () => rename(here, away), comes = () => rename(away, here)
    /** `before` and `after` each read of its file, in order. */
    const look = async (...steps: { before?: () => Promise<void>; after?: () => Promise<void> }[]) => {
      await goes()
      disk.json = async (path) => {
        const step = path === file ? steps.shift() : undefined
        await step?.before?.()
        return json(path).finally(step?.after)
      }
      try {
        return [(await call('GET', '/api/projects/vuelve')).status, steps.length]
      } finally {
        disk.json = json
      }
    }
    expect(await look({ after: comes })).toEqual([200, 0])
    expect(await look({ after: comes }, { before: goes })).toEqual([404, 0])
  })
  test('shows in the list, says what to do, and comes back only when asked, with the damaged file kept', async () => {
    await lab.store.create('Rota', 'rota')
    await lab.store.create('Sana', 'sana')
    await designer('rota', 'Ana')
    await half(at('rota', 'project.json'))
    const bytes = await readFile(at('rota', 'project.json')), files = await readdir(at('rota'), { recursive: true })
    expect(await row('rota')).toMatchObject({ family: 'Rota', damaged: true, recover: { rev: 1, at: expect.any(String) } })
    const said = await call('GET', '/api/projects/rota')
    expect([said.status, said.body.damaged, said.body.error]).toEqual([422, true, expect.stringMatching(/dañado.*Recuperar.*revisión 1/)])
    for (const [m, path, body] of [['PUT', '', { project: { id: 'rota', rev: 1 } }], ['POST', '/release', {}], ['GET', '/history']] as const) expect([path, (await call(m, `/api/projects/rota${path}`, body)).status]).toEqual([path, 422])
    // looking at it changed nothing, and the others go on
    expect([(await readFile(at('rota', 'project.json'))).equals(bytes), (await readdir(at('rota'), { recursive: true })).sort()]).toEqual([true, files.sort()])
    expect((await call('GET', '/api/projects/sana')).status).toBe(200)

    const events: string[] = [], off = lab.bus.subscribe((e) => events.push(e.event)), back = await repaired('rota')
    off()
    expect([back.status, back.body.from, back.body.project.rev, back.body.project.meta.designer]).toEqual([200, 1, 2, 'Ana'])
    expect(events).toEqual(['project:updated', 'project:restored'])
    expect((await readFile(at('rota', back.body.kept))).equals(bytes)).toBe(true)
    expect((await call('GET', '/api/projects/rota')).body.meta.designer).toBe('Ana')
    expect((await call('GET', '/api/projects/rota/history')).body[0]).toMatchObject({ rev: 2, author: 'designer', message: 'Recuperada de la revisión 1' })
    expect((await row('rota')).damaged).toBeUndefined()
    expect([(await repaired('rota')).status, (await repaired('ninguna')).status, (await repaired('sana')).status]).toEqual([409, 404, 409])
    expect((await designer('rota', 'Eva')).body.rev).toBe(3)
  })

  test('goes back past a revision that is damaged too, and never writes over it', async () => {
    await lab.store.create('Doble', 'doble')
    await designer('doble', 'Uno')
    await designer('doble', 'Dos')
    await half(at('doble', 'history', '2.json'))
    await writeFile(at('doble', 'project.json'), '')
    const bytes = await readFile(at('doble', 'history', '2.json')), back = await repaired('doble')
    expect([back.body.from, back.body.project.rev, back.body.project.meta.designer]).toEqual([1, 3, 'Uno'])
    expect((await readFile(at('doble', 'history', '2.json'))).equals(bytes)).toBe(true)
  })

  test('a lost file with its history is recovered too; with no readable revision it stays listed and untouched', async () => {
    await lab.store.create('Perdida', 'perdida')
    await rm(at('perdida', 'project.json'))
    expect(await row('perdida')).toMatchObject({ damaged: true, recover: { rev: 0 } })
    expect((await repaired('perdida')).body).toMatchObject({ from: 0, kept: null, project: { rev: 1 } })
    await lab.store.create('Nada', 'nada')
    await writeFile(at('nada', 'project.json'), '{"id":')
    await writeFile(at('nada', 'history', '0.json'), '{')
    expect(await row('nada')).toMatchObject({ family: 'nada', damaged: true })
    expect(await offered('nada')).toBeUndefined()
    expect(await repaired('nada')).toMatchObject({ status: 422, body: { error: expect.stringContaining('No se ha borrado nada') } })
    expect(await text('nada', 'project.json')).toBe('{"id":')
  })

  test('goes to the bin and back as it is; no agent tool recovers it, nor does the read-only demo', async () => {
    await lab.store.create('Viaje', 'viaje')
    await half(at('viaje', 'project.json'))
    const gone = await call('DELETE', '/api/projects/viaje', {})
    expect(gone.body).toMatchObject({ family: 'Viaje', damaged: true })
    expect((await call('GET', '/api/trash')).body).toContainEqual(gone.body)
    expect((await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).body).toEqual({ id: 'viaje', damaged: true })
    expect((await row('viaje')).damaged).toBe(true)
    expect(toolList().filter((t) => /repair|recover/.test(t.name))).toEqual([])
    expect((await call('POST', '/api/projects/viaje/repair', {}, createApp(lab, { readOnly: true }))).status).toBe(403)
    // where another took its place it waits, whole
    const { entry } = (await call('DELETE', '/api/projects/viaje', {})).body
    await lab.store.create('Viaje', 'viaje-2')
    await writeFile(at('viaje-2', 'project.json'), (await text('viaje-2', 'project.json')).replace('"viaje-2"', '"viaje"'))
    const { rename } = await import('node:fs/promises')
    await rename(at('viaje-2'), at('viaje'))
    expect((await call('POST', `/api/trash/${entry}/restore`, {})).status).toBe(409)
    expect((await call('GET', '/api/trash')).body.map((e: { entry: string }) => e.entry)).toContain(entry)
  })

  test('the other half of its family is not released as if it were alone', async () => {
    await lab.store.create('Par', 'par')
    const italic = await lab.store.createItalic('par')
    await half(at(italic.id, 'project.json'))
    expect(await call('POST', '/api/projects/par/release', {})).toMatchObject({ status: 422, body: { error: expect.stringContaining('dañado') } })
    expect(await row(italic.id)).toMatchObject({ damaged: true, italic: true, pair: { half: 'italic' } })
  })

  test('one the lab may not read is in the list with the reason, and nothing takes its place', async () => {
    await lab.store.create('Cerrada', 'cerrada')
    await designer('cerrada', 'Ana')
    await call('PUT', '/api/projects/cerrada/lettering/logo', { composition: newComposition('logo', 'hola', {}), message: 'x' })
    const { json } = disk, shut = [at('cerrada', 'project.json'), at('cerrada', 'lettering', 'logo.json')], held = await Promise.all(shut.map((f) => readFile(f, 'utf8'))), files = (await readdir(at('cerrada'), { recursive: true })).sort()
    const why = expect.stringMatching(/no tiene permiso para leer.*da permiso de lectura/)
    disk.json = async (path) => { if (shut.includes(path)) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return json(path) }
    try {
      const seen = await row('cerrada')
      expect(seen).toMatchObject({ family: 'Cerrada', damaged: true, unreadable: why })
      expect(seen.recover).toBeUndefined()
      for (const [m, path, body] of [['GET', ''], ['PUT', '', { project: { id: 'cerrada', rev: 1 } }], ['POST', '/repair', { rev: 1 }], ['POST', '/repair', {}], ['DELETE', '', {}]] as const) expect([m, path, await call(m, `/api/projects/cerrada${path}`, body)]).toEqual([m, path, { status: 422, body: { damaged: true, unreadable: true, error: why } }])
      shut.shift()
      const [piece] = (await call('GET', '/api/projects/cerrada/lettering')).body
      expect([piece.name, piece.damaged, piece.unreadable, piece.recover]).toEqual(['logo', true, why, undefined])
      for (const [m, path, body] of [['PUT', '', { composition: newComposition('logo', 'otra', {}), message: 'x' }], ['POST', '/repair', {}]] as const) expect((await call(m, `/api/projects/cerrada/lettering/logo${path}`, body)).status).toBe(422)
      expect((await call('POST', '/api/tools/list_lettering', { projectId: 'cerrada', input: {} })).body.text).toContain('cannot read its file')
    } finally {
      disk.json = json
    }
    expect([await Promise.all([at('cerrada', 'project.json'), ...shut].map((f) => readFile(f, 'utf8'))), (await readdir(at('cerrada'), { recursive: true })).sort()]).toEqual([held, files])
    expect((await row('cerrada')).damaged).toBeUndefined()
  })
  // root reads everything, and Windows has no such permission
  test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('the same with a real file, and with its whole folder', async () => {
    await lab.store.create('Candado', 'candado')
    // its name is in its history, when that can be read
    for (const [path, family] of [[at('candado', 'project.json'), 'Candado'], [at('candado'), 'candado']]) {
      await chmod(path, 0)
      try {
        expect(await row('candado')).toMatchObject({ family, damaged: true, unreadable: expect.stringContaining('permiso') })
      } finally {
        await chmod(path, 0o700)
      }
    }
    expect((await row('candado')).damaged).toBeUndefined()
  })

  test('one being created is not taken for a damaged one', async () => {
    const seen: unknown[] = [], { rename } = disk
    disk.rename = async (from, to) => { if (to === at('naciendo', 'project.json')) seen.push(await row('naciendo')); return rename(from, to) }
    try {
      await lab.store.create('Naciendo', 'naciendo')
    } finally {
      disk.rename = rename
    }
    expect([seen, (await row('naciendo')).damaged]).toEqual([[undefined], undefined])
  })
})

describe('which revision a damaged file goes back to', () => {
  const index = (id: string, ...p: string[]) => at(id, ...p, 'history', 'index.jsonl')
  /** A font at rev `last`, its designer's name telling each revision apart. */
  const past = async (id: string, last: number) => {
    await lab.store.create('Pasado', id)
    for (let i = 1; i <= last; i++) await designer(id, `d${i}`)
  }
  const keepLines = async (file: string, keep: (rev: number) => boolean) => writeFile(file, (await readFile(file, 'utf8')).split('\n').filter((l) => l && keep(JSON.parse(l).rev)).map((l) => `${l}\n`).join(''))

  test('lines lost from the list do not hide the revisions they were about', async () => {
    await past('cola', 6)
    await keepLines(index('cola'), (r) => r <= 2)
    // the start of the damaged file still says where it was
    await half(at('cola', 'project.json'))
    expect(await offered('cola')).toEqual({ rev: 6, at: expect.any(String) })
    expect((await repaired('cola')).body).toMatchObject({ from: 6, project: { meta: { designer: 'd6' } } })
    expect(await revs('cola')).toEqual([7, 6, 5, 4, 3, 2, 1, 0])

    await past('sin-linea', 5)
    await keepLines(index('sin-linea'), (r) => r > 3)
    for (const r of [4, 5]) await lose(at('sin-linea', 'history', `${r}.json`))
    await lose(at('sin-linea', 'project.json'))
    expect((await repaired('sin-linea')).body).toMatchObject({ from: 3, project: { rev: 6, meta: { designer: 'd3' } } })
  })

  test('when nothing tells whether the last one was saved both are shown and the designer chooses; the other one leaves the history and stays on the disk', async () => {
    for (const choice of [4, 3]) {
      const id = `duda-${choice}`
      await past(id, 4)
      await keepLines(index(id), (r) => r < 4)
      await lose(at(id, 'project.json'))
      const fourth = await text(id, 'history', '4.json')
      expect(await offered(id)).toEqual({ rev: 3, at: expect.any(String), choices: [{ rev: 4, at: expect.any(String), message: 'd4', sure: false }, { rev: 3, at: expect.any(String), message: 'd3', sure: true }] })
      expect((await call('GET', `/api/projects/${id}`)).body.error).toMatch(/Recuperar.*elige.*revisión 4.*revisión 3/)
      // it is never chosen for them
      expect([(await repaired(id)).status, (await repaired(id, { rev: 1 })).status]).toEqual([409, 409])
      const { body } = await repaired(id, { rev: choice })
      expect([body.from, body.project.rev, body.project.meta.designer]).toEqual([choice, 5, `d${choice}`])
      expect(await revs(id)).toEqual(choice === 4 ? [5, 4, 3, 2, 1, 0] : [5, 3, 2, 1, 0])
      const held = (await readdir(at(id, 'history'))).find((f) => f.startsWith('4.json'))!
      expect([held === '4.json', await text(id, 'history', held)]).toEqual([choice === 4, fourth])
      // the choice stands when what came after is lost
      await lose(at(id, 'history', '5.json'))
      await lose(at(id, 'project.json'))
      expect(await offered(id)).toEqual({ rev: choice, at: expect.any(String) })
    }
  })

  /** An accept cut before the project was changed: its revision is in the history and nowhere else. `applied`: cut right after. */
  const cutAccept = async (id: string, applied: boolean) => {
    await past(id, 1)
    const pid = (await call('POST', `/api/projects/${id}/proposals`, kern(-8))).body.id as string, accept = () => call('POST', `/api/proposals/${pid}/accept`, {})
    if (!applied) {
      expect((await without(at(id, 'project.json'), accept)).status).toBe(500)
      return pid
    }
    const open = await text(id, 'proposals.json')
    await accept()
    await writeFile(at(id, 'proposals.json'), open)
    await keepLines(index(id), (r) => r < 2)
    return pid
  }
  const status = async (id: string) => (await call('GET', `/api/projects/${id}/proposals`)).body[0].status

  test('a proposal cut on its way in follows what the designer chooses', async () => {
    for (const [rev, then] of [[2, 'accepted'], [1, 'open']] as const) for (const applied of [true, false]) {
      const id = `abierta-${rev}-${applied}`, pid = await cutAccept(id, applied)
      await lose(at(id, 'project.json'))
      expect(told((await offered(id)).choices)).toEqual([[2, false], [1, true]])
      expect((await repaired(id, { rev })).body.project.kerning.manual).toEqual(rev === 2 ? { 'n o': -8 } : {})
      // applied by now or not, it goes in once
      const again = await call('POST', `/api/proposals/${pid}/accept`, {})
      expect([await status(id), (await call('GET', `/api/projects/${id}`)).body.kerning.manual]).toEqual(['accepted', { 'n o': -8 }])
      expect([again.status, (await call('GET', `/api/projects/${id}`)).body.rev]).toEqual(then === 'accepted' ? [200, 3] : [200, 4])
    }
    // and where the file tells, nobody is asked
    for (const applied of [true, false]) {
      const id = `dice-${applied}`
      await cutAccept(id, applied)
      await half(at(id, 'project.json'))
      expect(await offered(id)).toEqual({ rev: applied ? 2 : 1, at: expect.any(String) })
      expect((await repaired(id)).body.project.kerning.manual).toEqual(applied ? { 'n o': -8 } : {})
      expect(await revs(id)).toEqual(applied ? [3, 2, 1, 0] : [3, 1, 0])
    }
  })

  test('a recovery that fails, or is cut, leaves the same choices', async () => {
    for (const [from, how] of [[3, 'fails'], [4, 'fails'], [4, 'cut']] as const) {
      const id = `intento-${from}-${how}`
      await past(id, 4)
      await keepLines(index(id), (r) => r < 4)
      await writeFile(at(id, 'project.json'), '')
      const before = await offered(id)
      expect(told(before.choices)).toEqual([[4, false], [3, true]])
      if (how === 'fails') {
        expect((await without(at(id, 'project.json'), () => repaired(id, { rev: from }))).status).toBe(500)
        expect((await readdir(at(id))).filter((f) => f.endsWith('.danado'))).toEqual([])
      } else {
        const was = await text(id, 'history', 'index.jsonl')
        await repaired(id, { rev: from })
        await writeFile(index(id), was)
        await writeFile(at(id, 'project.json'), '')
      }
      expect(await offered(id)).toEqual(before)
      expect((await repaired(id, { rev: 4 })).body).toMatchObject({ from: 4, project: { meta: { designer: 'd4' } } })
    }
    // cut with the one that was not chosen out of the history, before the document was saved, or right after: once or twice, it is still offered
    const id = 'intento-a-medias'
    await past(id, 4)
    await keepLines(index(id), (r) => r < 4)
    await writeFile(at(id, 'project.json'), '')
    const before = await offered(id), fourth = await text(id, 'history', '4.json'), was = await text(id, 'history', 'index.jsonl')
    for (const saved of [false, false, true]) {
      if (saved) {
        await repaired(id, { rev: 3 })
        await writeFile(index(id), was)
        await writeFile(at(id, 'project.json'), '')
      } else {
        const { rename, move } = disk, dead = async () => { throw new Error('dead') }
        // the process ends here: nothing is put back
        disk.rename = async (from, to) => (String(to).endsWith('5.json') ? (Object.assign(disk, { rename: dead, move: dead }), dead()) : rename(from, to))
        const quiet = spyOn(console, 'error').mockImplementation(() => {})
        try {
          await repaired(id, { rev: 3 })
        } finally {
          Object.assign(disk, { rename, move })
          quiet.mockRestore()
        }
      }
      expect((await readdir(at(id, 'history'))).filter((f) => f.startsWith('4.json'))).toEqual([expect.stringMatching(/\.descartada$/)])
      expect(await offered(id)).toEqual(before)
    }
    expect((await repaired(id, { rev: 4 })).body).toMatchObject({ from: 4, project: { meta: { designer: 'd4' } } })
    expect([await text(id, 'history', '4.json'), (await revs(id)).slice(1)]).toEqual([fourth, [4, 3, 2, 1, 0]])
    // its copy is worth something once what it copied is lost
    await past('copia', 1)
    await writeFile(at('copia', 'project.json'), '')
    await without(at('copia', 'project.json'), () => repaired('copia'))
    for (const r of [0, 1]) await lose(at('copia', 'history', `${r}.json`))
    expect((await repaired('copia', { rev: 2 })).body.project.meta.designer).toBe('d1')
  })

  test('a file that is behind a revision with its line, as older versions could leave it, is a doubt too', async () => {
    await past('vieja', 2)
    const was = await readFile(at('vieja', 'project.json'))
    await designer('vieja', 'd3')
    await writeFile(at('vieja', 'project.json'), was.subarray(0, was.length / 2))
    expect(told((await offered('vieja')).choices)).toEqual([[3, false], [2, true]])
  })
})

test('a damaged piece of lettering follows the same rules', async () => {
  await lab.store.create('Letra', 'letra')
  const base = '/api/projects/letra/lettering', file = at('letra', 'lettering', 'logo.json'), lines = at('letra', 'lettering', 'history', 'logo', 'index.jsonl')
  const list = async () => (await call('GET', base)).body, put = (text: string, rev: number) => call('PUT', `${base}/logo`, { composition: { ...newComposition('logo', text, {}), rev }, message: text })
  for (const [rev, word] of ['uno', 'dos', 'tres'].entries()) await put(word, rev)
  await lose(file)
  const bytes = await readFile(file)
  expect(await list()).toEqual([expect.objectContaining({ name: 'logo', text: 'tres', damaged: true, recover: { rev: 3, at: expect.any(String) } })])
  expect(await call('GET', `${base}/logo`)).toMatchObject({ status: 422, body: { damaged: true, error: expect.stringContaining('Recuperar') } })
  expect((await put('cuatro', 3)).status).toBe(422)
  expect((await call('POST', '/api/tools/list_lettering', { projectId: 'letra', input: {} })).body.text).toContain('damaged file')
  // the last one with no line: the designer says
  await writeFile(lines, (await readFile(lines, 'utf8')).split('\n').slice(0, 2).join('\n') + '\n')
  const before = (await list())[0].recover
  expect(told(before.choices)).toEqual([[3, false], [2, true]])
  expect((await call('GET', `${base}/logo`)).body.error).toMatch(/elige.*revisión 3.*revisión 2/)
  expect((await call('POST', `${base}/logo/repair`, {})).status).toBe(409)
  expect((await without(file, () => call('POST', `${base}/logo/repair`, { rev: 2 }))).status).toBe(500)
  expect((await list())[0].recover).toEqual(before)
  const back = await call('POST', `${base}/logo/repair`, { rev: 3 })
  expect(back).toMatchObject({ status: 200, body: { from: 3, composition: { name: 'logo', text: 'tres', rev: 5 } } })
  expect((await readFile(at('letra', 'lettering', back.body.kept))).equals(bytes)).toBe(true)
  expect((await list()).map((x: { name: string; damaged?: boolean }) => [x.name, x.damaged])).toEqual([['logo', undefined]])
  expect([(await call('POST', `${base}/logo/repair`, {})).status, (await call('POST', `${base}/otra/repair`, {})).status]).toEqual([409, 404])
  // one of letters this lab does not know cannot be opened either: it does not disappear
  await writeFile(file, JSON.stringify({ ...back.body.composition, source: { kind: 'ninguna' } }))
  expect((await list())[0]).toMatchObject({ name: 'logo', damaged: true, recover: { rev: 5 } })
}, 30_000)

test('a piece whose file is lost is in the list, comes back, and nothing is written over its past', async () => {
  await lab.store.create('Sin pieza', 'sin-pieza')
  const base = '/api/projects/sin-pieza/lettering', file = at('sin-pieza', 'lettering', 'logo.json'), first = () => text('sin-pieza', 'lettering', 'history', 'logo', '1.json')
  const list = async () => (await call('GET', base)).body, put = (name: string, text: string, rev = 0) => call('PUT', `${base}/${name}`, { composition: { ...newComposition(name, text, {}), rev }, message: text })
  await put('logo', 'uno')
  await put('logo', 'dos', 1)
  const was = await first()
  await rm(file)
  expect(await list()).toEqual([expect.objectContaining({ name: 'logo', text: 'dos', damaged: true, recover: { rev: 2, at: expect.any(String) } })])
  // no other takes its name, by hand or by an agent
  expect(await put('logo', 'otra')).toMatchObject({ status: 422, body: { damaged: true } })
  expect((await call('POST', '/api/tools/compose_lettering', { projectId: 'sin-pieza', input: { name: 'logo', patch: { text: 'otra' }, rationale: 'x', title: 'x' } })).status).toBe(422)
  expect(await call('POST', `${base}/logo/repair`, { rev: 2 })).toMatchObject({ status: 200, body: { from: 2, kept: null, composition: { text: 'dos', rev: 3 } } })
  // with nothing of it that can be read it stays there, untouched
  await rm(file)
  for (const r of [1, 2, 3]) await lose(at('sin-pieza', 'lettering', 'history', 'logo', `${r}.json`))
  const [row] = await list()
  expect([row.name, row.damaged, row.recover, (await put('logo', 'otra')).status]).toEqual(['logo', true, undefined, 422])
  expect([was.length > 0, await first()]).toEqual([true, '\0'.repeat(400)])

  // one being made is not a lost one, and one that could not be made leaves its name free
  const { rename } = disk, seen: unknown[] = []
  disk.rename = async (from, to) => { if (String(to).endsWith('nueva.json')) seen.push((await list()).length); return rename(from, to) }
  try {
    expect((await put('nueva', 'nueva')).status).toBe(200)
  } finally {
    disk.rename = rename
  }
  expect(seen).toEqual([1])
  expect((await without(at('sin-pieza', 'lettering', 'fallida.json'), () => put('fallida', 'uno'))).status).toBe(500)
  expect([(await list()).length, (await put('fallida', 'uno')).status]).toEqual([2, 200])
}, 30_000)
