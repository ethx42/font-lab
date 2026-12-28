import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import type { Project } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { markOf } from './history'
import { createLab } from './lab'
import { letteringOf } from './lettering/store'
import { lockOf } from './builds'
import { tryLock } from './file-lock'
import { runTool, toolList } from './tools'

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
const row = async (id: string) => (await call('GET', '/api/projects?all=1')).body.find((p: { id: string }) => p.id === id)
const offered = async (id: string) => (await row(id)).trouble?.recover
const LYING = 'f'.repeat(32)
/** As whoever has just looked at the list asks for it. */
const repaired = async (id: string, body: object = {}) => call('POST', `/api/projects/${id}/repair`, { digest: (await row(id))?.trouble?.digest ?? LYING, ...body })
const revs = async (id: string) => (await call('GET', `/api/projects/${id}/history`)).body.map((h: { rev: number }) => h.rev)
const told = (choices: { rev: number; sure: boolean }[]) => choices.map((c) => [c.rev, c.sure])

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-repair-'))
  lab = createLab({ root })
  app = createApp(lab)
})
afterAll(async () => {
  await lab.stop()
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
    expect(await row('rota')).toMatchObject({ family: 'Rota', trouble: { kind: 'damaged', digest: expect.stringMatching(/^[0-9a-f]{32}$/), recover: { rev: 1, at: expect.any(String) } } })
    const said = await call('GET', '/api/projects/rota')
    expect([said.status, said.body]).toEqual([422, { error: 'El archivo de la tipografía «Rota» está dañado y no se puede abrir. No se ha cambiado nada. Su historial conserva la revisión 1, la última que se puede leer.', trouble: (await row('rota')).trouble }])
    for (const [m, path, body] of [['PUT', '', { project: { id: 'rota', rev: 1 } }], ['POST', '/release', {}], ['GET', '/history']] as const) expect([path, (await call(m, `/api/projects/rota${path}`, body)).status]).toEqual([path, 422])
    // looking at it changed nothing, and the others go on
    expect([(await readFile(at('rota', 'project.json'))).equals(bytes), (await readdir(at('rota'), { recursive: true })).sort()]).toEqual([true, files.sort()])
    expect((await call('GET', '/api/projects/sana')).status).toBe(200)

    const events: string[] = [], off = lab.bus.subscribe((e) => { events.push(e.event); if (e.event === 'project:updated') told.push(e.data) }), told: any[] = [], back = await repaired('rota')
    off()
    expect([back.status, back.body.from, back.body.project.rev, back.body.project.meta.designer]).toEqual([200, 1, 2, 'Ana'])
    expect(events).toEqual(['project:updated', 'project:restored'])
    // whoever has it on screen can tell that it is not one saved over theirs
    expect(told).toEqual([{ id: 'rota', rev: 2, fixed: false, author: 'designer', message: 'Recuperada de la revisión 1', mark: markOf(back.body.project), from: null }])
    expect((await readFile(at('rota', back.body.kept))).equals(bytes)).toBe(true)
    expect((await call('GET', '/api/projects/rota')).body.meta.designer).toBe('Ana')
    expect((await call('GET', '/api/projects/rota/history')).body[0]).toMatchObject({ rev: 2, author: 'designer', message: 'Recuperada de la revisión 1' })
    expect((await row('rota')).trouble).toBeUndefined()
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
    expect(await row('perdida')).toMatchObject({ trouble: { kind: 'lost', digest: 'lost', why: expect.stringContaining('Falta el archivo'), recover: { rev: 0 } } })
    expect((await repaired('perdida')).body).toMatchObject({ from: 0, kept: null, project: { rev: 1 } })
    await lab.store.create('Nada', 'nada')
    await writeFile(at('nada', 'project.json'), '{"id":')
    await writeFile(at('nada', 'history', '0.json'), '{')
    expect(await row('nada')).toMatchObject({ family: 'nada', trouble: { kind: 'damaged' } })
    expect(await offered('nada')).toBeUndefined()
    expect(await repaired('nada')).toMatchObject({ status: 422, body: { error: expect.stringContaining('Ninguna de sus revisiones se puede leer') } })
    expect(await text('nada', 'project.json')).toBe('{"id":')
  })

  test('goes to the bin and back as it is; no agent tool recovers it, nor does the read-only demo', async () => {
    await lab.store.create('Viaje', 'viaje')
    await half(at('viaje', 'project.json'))
    const gone = await call('DELETE', '/api/projects/viaje', {})
    expect(gone.body).toMatchObject({ family: 'Viaje', trouble: { kind: 'damaged' } })
    expect((await call('GET', '/api/trash')).body).toContainEqual(gone.body)
    expect((await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).body).toEqual({ id: 'viaje', trouble: gone.body.trouble })
    expect((await row('viaje')).trouble.kind).toBe('damaged')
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
    expect(await row(italic.id)).toMatchObject({ trouble: { kind: 'damaged' }, italic: true, pair: { half: 'italic' } })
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
      expect(seen).toMatchObject({ family: 'cerrada', trouble: { kind: 'unreadable', why } })
      expect([seen.trouble.recover, seen.trouble.digest]).toEqual([undefined, undefined])
      for (const [m, path, body] of [['GET', ''], ['PUT', '', { project: { id: 'cerrada', rev: 1 } }], ['POST', '/repair', { rev: 1, digest: LYING }], ['POST', '/repair', { digest: 'lost' }]] as const) expect([m, path, await call(m, `/api/projects/cerrada${path}`, body)]).toEqual([m, path, { status: 422, body: { error: why, trouble: seen.trouble } }])
      shut.shift()
      const [piece] = (await call('GET', '/api/projects/cerrada/lettering')).body
      expect([piece.name, piece.trouble.kind, piece.trouble.why, piece.trouble.recover]).toEqual(['logo', 'unreadable', why, undefined])
      for (const [m, path, body] of [['PUT', '', { composition: newComposition('logo', 'otra', {}), message: 'x' }], ['POST', '/repair', { digest: 'lost' }]] as const) expect((await call(m, `/api/projects/cerrada/lettering/logo${path}`, body)).status).toBe(422)
      expect((await call('POST', '/api/tools/list_lettering', { projectId: 'cerrada', input: {} })).body.text).toContain('cannot be opened (unreadable)')
    } finally {
      disk.json = json
    }
    expect([await Promise.all([at('cerrada', 'project.json'), ...shut].map((f) => readFile(f, 'utf8'))), (await readdir(at('cerrada'), { recursive: true })).sort()]).toEqual([held, files])
    expect((await row('cerrada')).trouble).toBeUndefined()
  })
  // root reads everything, and Windows has no such permission
  test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('the same with a real file, and with its whole folder', async () => {
    await lab.store.create('Candado', 'candado')
    for (const path of [at('candado', 'project.json'), at('candado')]) {
      await chmod(path, 0)
      try {
        expect(await row('candado')).toMatchObject({ family: 'candado', trouble: { kind: 'unreadable', why: expect.stringContaining('permiso') } })
      } finally {
        await chmod(path, 0o700)
      }
    }
    expect((await row('candado')).trouble).toBeUndefined()
  })

  test('one being created is not taken for a damaged one', async () => {
    const seen: unknown[] = [], { rename } = disk
    disk.rename = async (from, to) => { await rename(from, to); if (to === at('naciendo', 'history', '0.json')) seen.push(await row('naciendo')) }
    try {
      await lab.store.create('Naciendo', 'naciendo')
    } finally {
      disk.rename = rename
    }
    expect([seen, (await row('naciendo')).trouble]).toEqual([[undefined], undefined])
    // and one that the disk refused leaves nothing that looks like a lost one
    await expect(without(at('fallida', 'project.json'), () => lab.store.create('Fallida', 'fallida'))).rejects.toThrow('EIO')
    expect(await row('fallida')).toBeUndefined()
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
      expect((await call('GET', `/api/projects/${id}`)).body.error).toContain('conserva las revisiones 4 y 3, y no se sabe si la más nueva llegó a guardarse')
      // it is never chosen for them
      expect([(await repaired(id)).status, (await repaired(id, { rev: 1 })).status]).toEqual([409, 409])
      expect((await repaired(id)).body.error).toBe('No se sabe cuál fue la última revisión que se guardó: puede ser la 4 o la 3. No se cambió nada.')
      const { body } = await repaired(id, { rev: choice })
      expect([body.from, body.project.rev, body.project.meta.designer]).toEqual([choice, 5, `d${choice}`])
      expect(await revs(id)).toEqual(choice === 4 ? [5, 4, 3, 2, 1, 0] : [5, 3, 2, 1, 0])
      const held = (await readdir(at(id, 'history'))).find((f) => f.startsWith('4.json'))!
      expect([held === '4.json', await text(id, 'history', held)]).toEqual([choice === 4, fourth])
      // the choice stands when what came after is lost
      await lose(at(id, 'history', '5.json'))
      await lose(at(id, 'project.json'))
      expect(await offered(id)).toEqual({ rev: choice, at: expect.any(String), passed: [5] })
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
  const list = async () => (await call('GET', base)).body, mend = async (body: object = {}) => call('POST', `${base}/logo/repair`, { digest: (await list()).find((x: any) => x.name === 'logo')?.trouble?.digest ?? LYING, ...body }), put = (text: string, rev: number) => call('PUT', `${base}/logo`, { composition: { ...newComposition('logo', text, {}), rev }, message: text })
  for (const [rev, word] of ['uno', 'dos', 'tres'].entries()) await put(word, rev)
  await lose(file)
  const bytes = await readFile(file)
  expect(await list()).toEqual([expect.objectContaining({ name: 'logo', text: 'tres', trouble: expect.objectContaining({ kind: 'damaged', recover: { rev: 3, at: expect.any(String) } }) })])
  expect(await call('GET', `${base}/logo`)).toMatchObject({ status: 422, body: { trouble: { kind: 'damaged' }, error: expect.stringContaining('la pieza «logo» está dañado') } })
  expect((await put('cuatro', 3)).status).toBe(422)
  expect((await call('POST', '/api/tools/list_lettering', { projectId: 'letra', input: {} })).body.text).toContain('cannot be opened (damaged)')
  // the last one with no line: the designer says
  await writeFile(lines, (await readFile(lines, 'utf8')).split('\n').slice(0, 2).join('\n') + '\n')
  const before = (await list())[0].trouble.recover
  expect(told(before.choices)).toEqual([[3, false], [2, true]])
  expect((await call('GET', `${base}/logo`)).body.error).toContain('las revisiones 3 y 2')
  expect((await mend({})).status).toBe(409)
  expect((await without(file, () => mend({ rev: 2 }))).status).toBe(500)
  expect((await list())[0].trouble.recover).toEqual(before)
  const back = await mend({ rev: 3 })
  expect(back).toMatchObject({ status: 200, body: { from: 3, composition: { name: 'logo', text: 'tres', rev: 5 } } })
  expect((await readFile(at('letra', 'lettering', back.body.kept))).equals(bytes)).toBe(true)
  expect((await list()).map((x: { name: string; trouble?: object }) => [x.name, x.trouble])).toEqual([['logo', undefined]])
  expect([(await mend({})).status, (await call('POST', `${base}/otra/repair`, { digest: 'lost' })).status]).toEqual([409, 404])
}, 30_000)

test('a piece whose file is lost is in the list, comes back, and nothing is written over its past', async () => {
  await lab.store.create('Sin pieza', 'sin-pieza')
  const base = '/api/projects/sin-pieza/lettering', file = at('sin-pieza', 'lettering', 'logo.json'), first = () => text('sin-pieza', 'lettering', 'history', 'logo', '1.json')
  const list = async () => (await call('GET', base)).body, mend = async (body: object = {}) => call('POST', `${base}/logo/repair`, { digest: (await list()).find((x: any) => x.name === 'logo')?.trouble?.digest ?? LYING, ...body }), put = (name: string, text: string, rev = 0) => call('PUT', `${base}/${name}`, { composition: { ...newComposition(name, text, {}), rev }, message: text })
  await put('logo', 'uno')
  await put('logo', 'dos', 1)
  const was = await first()
  await rm(file)
  expect(await list()).toEqual([expect.objectContaining({ name: 'logo', text: 'dos', trouble: expect.objectContaining({ kind: 'lost', digest: 'lost', recover: { rev: 2, at: expect.any(String) } }) })])
  // no other takes its name, by hand or by an agent
  expect(await put('logo', 'otra')).toMatchObject({ status: 422, body: { trouble: { kind: 'lost' } } })
  expect((await call('POST', '/api/tools/compose_lettering', { projectId: 'sin-pieza', input: { name: 'logo', patch: { text: 'otra' }, rationale: 'x', title: 'x' } })).status).toBe(422)
  expect(await mend({ rev: 2 })).toMatchObject({ status: 200, body: { from: 2, kept: null, composition: { text: 'dos', rev: 3 } } })
  // with nothing of it that can be read it stays there, untouched
  await rm(file)
  for (const r of [1, 2, 3]) await lose(at('sin-pieza', 'lettering', 'history', 'logo', `${r}.json`))
  const row = (await list()).find((x: any) => x.name === 'logo')
  expect([row.name, row.trouble.kind, row.trouble.recover, (await put('logo', 'otra')).status]).toEqual(['logo', 'lost', undefined, 422])
  expect([was.length > 0, await first()]).toEqual([true, '\0'.repeat(400)])

  // one being made is not a lost one, and one that could not be made leaves its name free
  const { rename } = disk, seen: unknown[] = []
  disk.rename = async (from, to) => { await rename(from, to); if (to === at('sin-pieza', 'lettering', 'history', 'nueva', '1.json')) seen.push((await list()).length) }
  try {
    expect((await put('nueva', 'nueva')).status).toBe(200)
  } finally {
    disk.rename = rename
  }
  expect(seen).toEqual([1])
  expect((await without(at('sin-pieza', 'lettering', 'fallida.json'), () => put('fallida', 'uno'))).status).toBe(500)
  expect([(await list()).length, (await put('fallida', 'uno')).status]).toEqual([2, 200])
}, 30_000)


const flip = async (path: string, change: (d: any) => object) => { const text = JSON.stringify(change(JSON.parse(await readFile(path, 'utf8'))), null, 2); await writeFile(path, text); return text }
/** A typeface and a piece, each at a second revision that can be read, with its routes. */
const pair = async (id: string) => {
  await lab.store.create('Dos', id)
  await designer(id, 'Ana')
  const base = `/api/projects/${id}`, piece = `${base}/lettering/logo`
  await call('PUT', piece, { composition: newComposition('logo', 'uno', {}) })
  return {
    typeface: { url: base, file: at(id, 'project.json'), save: { project: (await call('GET', base)).body }, trouble: async () => (await row(id)).trouble },
    piece: { url: piece, file: at(id, 'lettering', 'logo.json'), save: { composition: (await call('GET', piece)).body }, trouble: async () => (await call('GET', `${base}/lettering`)).body[0].trouble },
  }
}

test('one that needs a newer lab says so, is not offered as damaged, and its file is left alone', async () => {
  const { typeface, piece } = await pair('futura'), warned = 'Actualiza el laboratorio para abrirla. Su archivo no se ha tocado. Su historial guarda '
  for (const [k, change, why] of [
    [typeface, (d: any) => ({ ...d, library: 'nube' }), 'usa las letras «nube»'],
    [typeface, (d: any) => ({ ...d, skin: { id: 'escarcha', seed: 1, knobs: {} } }), 'lleva la piel «escarcha»'],
    [piece, (d: any) => ({ ...d, schemaVersion: 2 }), 'es de la versión 2 del formato, y este laboratorio entiende hasta la 1'],
    [piece, (d: any) => ({ ...d, source: { kind: 'coral' } }), 'usa «coral» en source.kind'],
    [piece, (d: any) => ({ ...d, finish: { ...d.finish, kind: 'vidrio' } }), 'usa «vidrio» en finish.kind'],
  ] as const) {
    const was = await readFile(k.file, 'utf8'), there = await flip(k.file, change), told = await k.trouble()
    expect([told.kind, told.digest, told.recover, told.why.includes(why), told.why.includes(warned)]).toEqual(['newer', undefined, undefined, true, true])
    // whatever is tried on it is refused with the same words, and touches nothing
    const tries = [['GET', '', undefined], ['PUT', '', k.save], ['POST', '/repair', { digest: 'lost' }], ['POST', '/repair', { digest: LYING, rev: 1 }], ...(k === typeface ? [['POST', '/restore', { rev: 0 }]] : [['PUT', '', { ...k.save, basedOn: null }]])] as [string, string, object | undefined][]
    for (const [m, path, body] of tries) expect([m, path, await call(m, k.url + path, body)]).toEqual([m, path, { status: 422, body: { error: told.why, trouble: told } }])
    expect(await readFile(k.file, 'utf8')).toBe(there)
    await writeFile(k.file, was)
    expect((await call('GET', k.url)).status).toBe(200)
  }
})

test('one that is whole and does not fit, with nothing in it that says why, is neither: both reasons are said and nothing is offered', async () => {
  const { typeface, piece } = await pair('ni')
  for (const [k, change, field] of [[typeface, (d: any) => ({ ...d, masters: [] }), 'masters'], [typeface, () => ({ nota: 1 }), 'id, rev, meta.family'], [typeface, (d: any) => ({ ...d, masters: [null] }), 'masters'], [piece, (d: any) => ({ ...d, style: { ...d.style, grow: 9 } }), 'style.grow'], [piece, (d: any) => ({ ...d, text: 3 }), 'text']] as const) {
    const was = await readFile(k.file, 'utf8'), there = await flip(k.file, change), told = await k.trouble()
    expect([told.kind, told.digest, told.recover, told.why.includes(`«${field}»`), told.why.includes('no se sabe cuál de las dos')]).toEqual(['unclear', undefined, undefined, true, true])
    expect([(await call('PUT', k.url, k.save)).status, (await call('POST', `${k.url}/repair`, { digest: LYING })).status, await readFile(k.file, 'utf8')]).toEqual([422, 422, there])
    await writeFile(k.file, was)
  }
  // JSON that no lab would write is damage
  for (const text of ['null', '3', '[]', '"x"', '{}']) {
    await writeFile(typeface.file, text)
    expect([text, (await typeface.trouble()).kind]).toEqual([text, 'damaged'])
  }
})

test('a damaged file whose last revision needs a newer lab is not taken back past it', async () => {
  const { typeface } = await pair('ambas')
  await flip(at('ambas', 'history', '1.json'), (s) => ({ ...s, project: { ...s.project, library: 'nube' } }))
  await lose(typeface.file)
  const told = await typeface.trouble()
  expect([told.kind, told.recover, told.why.includes('Su revisión 1 usa las letras «nube», que este laboratorio no tiene: actualiza el laboratorio antes de recuperarla')]).toEqual(['damaged', undefined, true])
  expect((await repaired('ambas', { rev: 0 })).status).toBe(422)
})

test('nothing goes over a damaged or a lost file, whatever the change says it was made on', async () => {
  const k = await pair('nadie'), L = letteringOf(lab), mark = 'a'.repeat(32)
  const { id: pid } = (await call('POST', '/api/projects/nadie/proposals', kern(-8))).body
  const { id: lid } = await L.propose('nadie', { author: 'agent', title: 't', rationale: 'r', composition: { ...k.piece.save.composition, text: 'dos' } })
  const auto = (name: string, input: object) => runTool({ lab, projectId: 'nadie', mode: 'auto', author: 'agent' }, name, input).catch((e) => e.status)
  for (const how of [half, lose, (path: string) => rm(path)]) {
    for (const [{ url, file, save }, accept, tool] of [[k.typeface, `/api/proposals/${pid}/accept`, () => auto('set_brief', { brief: { purpose: 'x' }, title: 't', rationale: 'r' })], [k.piece, `/api/lettering-proposals/${lid}/accept`, () => auto('compose_lettering', { name: 'logo', patch: { text: 'x' }, rationale: 'r' })]] as const) {
      const was = await readFile(file)
      await how(file)
      const files = async () => Promise.all((await readdir(at('nadie'), { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort().map(async (f) => [f, (await readFile(f)).toString('base64')])), before = await files()
      const none = 'composition' in save ? { composition: { ...save.composition, rev: 0 } } : { project: { ...save.project, rev: 0 } }
      for (const body of [save, { ...save, basedOn: mark }, ...('composition' in save ? [none, { ...none, basedOn: null }] : [])]) expect((await call('PUT', url, body)).status).toBe(422)
      for (const body of [{}, { basedOn: mark }]) expect((await call('POST', accept, body)).status).toBe(422)
      expect(await tool()).toBe(422)
      expect(await files()).toEqual(before)
      await writeFile(file, was)
    }
  }
})

test('the file is not the one the designer was told about: nothing is done', async () => {
  const k = await pair('otra')
  for (const { url, file, trouble } of [k.typeface, k.piece]) {
    const whole = await readFile(file)
    await writeFile(file, '{"uno')
    const { digest } = await trouble(), repair = (body: object) => call('POST', `${url}/repair`, body)
    expect([(await repair({})).status, (await repair({ digest: 'x' })).status, (await repair({ digest: 'lost' })).status]).toEqual([400, 400, 409])
    await writeFile(file, '{"dos')
    const no = await repair({ digest })
    // and it says how it is now
    expect([no.status, no.body.trouble]).toEqual([409, await trouble()])
    await rm(file)
    expect([(await repair({ digest })).status, (await trouble()).digest]).toEqual([409, 'lost'])
    await writeFile(file, whole)
    expect([await repair({ digest }), await readFile(file)]).toEqual([{ status: 409, body: { error: expect.stringContaining('Ya se puede abrir') } }, whole])
  }
  // it changes once the repair has begun: in the last moment before the save
  for (const { url, file, trouble } of [k.typeface, k.piece]) for (const then of [await readFile(file, 'utf8'), '{"tres']) {
    await writeFile(file, '{"uno')
    const { digest } = await trouble(), { rename } = disk
    disk.rename = async (from, to) => { await rename(from, to); if (String(to).endsWith('.danado')) await writeFile(file, then) }
    try {
      expect((await call('POST', `${url}/repair`, { digest })).status).toBe(409)
    } finally {
      disk.rename = rename
    }
    expect([await readFile(file, 'utf8'), (await readdir(join(file, '..'))).filter((f) => f.endsWith('.danado'))]).toEqual([then, []])
    if (then === '{"tres') expect((await call('POST', `${url}/repair`, { digest: (await trouble()).digest })).status).toBe(200)
  }
})

test('an error after the save keeps the damaged file and what was set aside', async () => {
  const k = await pair('despues')
  for (const { url, file, trouble } of [k.typeface, k.piece]) {
    await lose(file)
    const bytes = await readFile(file), { digest } = await trouble(), quiet = spyOn(console, 'error').mockImplementation(() => {})
    const off = lab.bus.subscribe((e) => { if (/:updated$/.test(e.event)) throw new Error('a listener') })
    try {
      expect((await call('POST', `${url}/repair`, { digest })).status).toBe(500)
    } finally {
      off()
      quiet.mockRestore()
    }
    const folder = join(file, '..'), copies = (await readdir(folder)).filter((f) => f.endsWith('.danado'))
    expect([copies.length, (await readFile(join(folder, copies[0]!))).equals(bytes), (await call('GET', url)).status]).toEqual([1, true, 200])
  }
})

test('cut at any step, both the damaged file and every revision are on the disk, and it can be tried again', async () => {
  for (const kind of ['typeface', 'piece'] as const) for (let step = 0; ; step++) {
    const id = `corte-${kind}-${step}`, k = (await pair(id))[kind]
    await lose(k.file)
    const past = kind === 'piece' ? at(id, 'lettering', 'history', 'logo') : at(id, 'history'), saves = async () => Promise.all((await readdir(past)).filter((f) => /^\d+\.json/.test(f)).map((f) => readFile(join(past, f), 'utf8')))
    const { digest } = await k.trouble(), bytes = await readFile(k.file), before = await saves(), real = { ...disk }, quiet = spyOn(console, 'error').mockImplementation(() => {})
    let left = step
    // from there on the process does nothing more
    const cut = <A extends unknown[], R>(fn: (...a: A) => Promise<R>) => async (...a: A) => { if (left-- <= 0) throw new Error('dead'); return fn(...a) }
    Object.assign(disk, { rename: cut(real.rename), move: cut(real.move), append: cut(real.append) })
    let done = false
    try {
      done = (await call('POST', `${k.url}/repair`, { digest })).status === 200
    } finally {
      Object.assign(disk, real)
      quiet.mockRestore()
    }
    const now = await saves(), copies = await Promise.all((await readdir(join(k.file, '..'))).filter((f) => f === basename(k.file) || f.endsWith('.danado')).map((f) => readFile(join(k.file, '..', f))))
    expect([id, before.every((s) => now.includes(s)), copies.some((c) => c.equals(bytes))]).toEqual([id, true, true])
    if (!done) expect((await call('POST', `${k.url}/repair`, { digest: (await k.trouble()).digest })).status).toBe(200)
    expect((await call('GET', k.url)).status).toBe(200)
    if (left > 0) break
  }
}, 60_000)

test('two labs on one folder at once: one repairs it, the other is told that it is done, and nothing is written twice', async () => {
  const k = await pair('juntos'), code = (url: string, digest: string) => `
    const { createLab } = await import(${JSON.stringify(join(import.meta.dir, 'lab.ts'))}), { createApp } = await import(${JSON.stringify(join(import.meta.dir, 'app.ts'))})
    const lab = createLab({ root: ${JSON.stringify(root)} }), app = createApp(lab)
    const r = await app.request(${JSON.stringify(url)}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify({ digest }))} })
    console.log(r.status)
    process.exit(0)`
  for (const { url, file, trouble } of [k.typeface, k.piece]) {
    await lose(file)
    const { digest } = await trouble()
    const said = await Promise.all([0, 1, 2].map(async () => (await new Response(Bun.spawn([process.execPath, '-e', code(`${url}/repair`, digest)], { stdout: 'pipe', stderr: 'inherit' }).stdout).text()).trim()))
    expect(said.sort()).toEqual(['200', '409', '409'])
    expect([(await call('GET', url)).body.rev, (await readdir(join(file, '..'))).filter((f) => f.endsWith('.danado')).length]).toEqual([2, 1])
  }
  // while another has it in hand, it waits its turn
  await lose(k.typeface.file)
  const { digest } = await k.typeface.trouble(), lock = tryLock(lockOf(at('juntos'), '.repair.lock'))
  let over = false
  const mine = call('POST', `${k.typeface.url}/repair`, { digest }).then((r) => { over = true; return r })
  await Bun.sleep(300)
  expect(over).toBe(false)
  if (typeof lock === 'object') lock.free()
  expect((await mine).status).toBe(200)
}, 60_000)

test('the list that the dashboard of today asks for has all of them, and none that it would open by itself', async () => {
  await pair('fuera')
  await half(at('fuera', 'project.json'))
  const rows = async (path: string) => (await call('GET', path)).body as any[], today = await rows('/api/projects'), shut = today.filter((p) => p.trouble)
  // a page that does not know of them would open the one it had last, or the first: it has neither here
  expect([today.some((p) => p.id === 'fuera'), today.slice(-shut.length).every((p) => p.trouble), (await rows('/api/projects?all=1')).find((p) => p.id === 'fuera').family]).toEqual([false, true, 'Dos'])
  // its menu has it all the same, and choosing it says why it does not open
  const { id, family, trouble } = shut.find((p) => p.id === '~fuera')
  expect([family, await call('GET', `/api/projects/${id}`)]).toEqual(['Dos (no se puede abrir)', { status: 422, body: { error: trouble.why, trouble } }])
  expect([(await call('GET', `/api/projects/${id}/uses`)).status, (await call('PUT', `/api/projects/${id}`, { project: { id, rev: 0 } })).status]).toEqual([200, 404])
  // its pieces are still there, and so is what the designer is asked before deleting it
  expect([(await call('GET', '/api/projects/fuera/lettering/logo')).status, (await call('GET', '/api/projects/fuera/uses')).status]).toEqual([200, 200])
  // among the pieces the one that does not open goes last, so that whoever opens the first one opens one
  await call('PUT', '/api/projects/fuera/lettering/zeta', { composition: newComposition('zeta', 'z', {}) })
  await half(at('fuera', 'lettering', 'logo.json'))
  expect((await call('GET', '/api/projects/fuera/lettering')).body.map((c: any) => [c.name, c.trouble?.kind])).toEqual([['zeta', undefined], ['logo', 'damaged']])
})

test('a typeface whose file is lost goes to the bin and comes back, and is still recovered', async () => {
  const { typeface } = await pair('ida')
  await rm(typeface.file)
  const gone = await call('DELETE', '/api/projects/ida', {})
  expect([gone.status, await row('ida')]).toEqual([200, undefined])
  expect((await call('GET', '/api/trash')).body.find((e: any) => e.id === 'ida')).toMatchObject({ family: 'Dos', trouble: { kind: 'lost' } })
  expect(await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).toMatchObject({ status: 200, body: { id: 'ida', trouble: { kind: 'lost' } } })
  expect(await repaired('ida')).toMatchObject({ status: 200, body: { from: 1, kept: null, project: { rev: 2 } } })
})

test('a past that the disk does not let read is not a past that is lost', async () => {
  const { typeface } = await pair('calla'), { json } = disk, quiet = spyOn(console, 'warn').mockImplementation(() => {})
  await lose(typeface.file)
  disk.json = async (path) => { if (path === at('calla', 'history', '1.json')) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return json(path) }
  try {
    const told = await typeface.trouble()
    expect([told.recover, told.why.includes('Su historial no se deja leer ahora')]).toEqual([undefined, true])
  } finally {
    disk.json = json
    quiet.mockRestore()
  }
  expect(await offered('calla')).toMatchObject({ rev: 1 })
})

const pieces = (id: string) => ({ url: (name: string) => `/api/projects/${id}/lettering/${name}`, past: (name: string, ...p: string[]) => at(id, 'lettering', 'history', name, ...p), file: (name: string) => at(id, 'lettering', `${name}.json`) })
const asides = async (folder: string) => Promise.all((await readdir(folder)).filter((f) => f.endsWith('.cortada')).sort().map(async (f) => JSON.parse(await readFile(join(folder, f), 'utf8'))))

test('a first save that was cut is not a lost piece: sent again it is saved, and what the cut one had stays', async () => {
  await lab.store.create('Corte', 'corte')
  const { url, past, file } = pieces('corte'), put = (name: string, text: string, more = {}) => call('PUT', url(name), { composition: newComposition(name, text, {}), message: 'x', ...more })
  for (const [name, more] of [['uno', {}], ['dos', { basedOn: null }]] as const) {
    expect((await without(file(name), () => put(name, 'cortada', more))).status).toBe(500)
    expect([await readdir(past(name)), (await call('GET', url(name))).status, (await call('GET', '/api/projects/corte/lettering')).body.some((c: any) => c.name === name)]).toEqual([['1.json'], 404, false])
    // the very same work needs no second copy; another does
    expect([(await without(file(name), () => put(name, 'cortada', more))).status, await asides(past(name))]).toEqual([500, []])
    expect(await put(name, 'nueva', more)).toMatchObject({ status: 200, body: { text: 'nueva', rev: 1 } })
    expect([(await asides(past(name))).map((s) => s.composition.text), JSON.parse(await readFile(past(name, '1.json'), 'utf8')).composition.text]).toEqual([['cortada'], 'nueva'])
    // from here on it is one that was
    await rm(file(name))
    expect([(await put(name, 'otra', more)).status, (await call('POST', `${url(name)}/repair`, { digest: 'lost' })).body.composition?.text]).toEqual([422, 'nueva'])
  }
  // the process that ends between its history and its file, which no code sees
  await mkdir(past('muerta'), { recursive: true })
  await writeFile(past('muerta', '1.json'), JSON.stringify({ rev: 1, author: 'designer', message: 'x', at: '2026-01-01T00:00:00.000Z', composition: { ...newComposition('muerta', 'cortada', {}), rev: 1 } }, null, 2))
  expect([(await put('muerta', 'nueva')).status, (await asides(past('muerta'))).map((s) => s.composition.text)]).toEqual([200, ['cortada']])
  // what was cut was never the piece: nothing goes back to it, though the save that came after is lost
  await rm(past('muerta', '1.json'))
  await lose(file('muerta'))
  const [dead] = (await call('GET', '/api/projects/corte/lettering')).body.filter((c: any) => c.name === 'muerta')
  expect([dead.trouble.kind, dead.trouble.recover]).toEqual(['damaged', undefined])
  // one that has its line did get to its file
  await put('tres', 'hecha')
  await rm(file('tres'))
  expect(await put('tres', 'otra')).toMatchObject({ status: 422, body: { trouble: { kind: 'lost', recover: { rev: 1 } } } })
})

test('no save is written over another: one that was cut under the same number stays beside it', async () => {
  const { typeface, piece } = await pair('numero')
  for (const [k, folder, change, of] of [
    [typeface, at('numero', 'history'), (n: string) => ({ project: { ...typeface.save.project, meta: { ...typeface.save.project.meta, designer: n } } }), (s: any) => s.project.meta.designer],
    [piece, at('numero', 'lettering', 'history', 'logo'), (n: string) => ({ composition: { ...piece.save.composition, text: n } }), (s: any) => s.composition.text],
  ] as [typeof typeface, string, (n: string) => object, (s: any) => string][]) {
    for (const n of ['a', 'b']) expect((await without(k.file, () => call('PUT', k.url, change(n)))).status).toBe(500)
    const rev = 2
    expect((await call('PUT', k.url, change('c'))).body.rev).toBe(rev)
    expect([(await asides(folder)).map(of), of(JSON.parse(await readFile(join(folder, `${rev}.json`), 'utf8')))]).toEqual([['a', 'b'], 'c'])
  }
})

test('a link that leads nowhere, or a folder, in the place of a document is not an empty place', async () => {
  const { typeface, piece } = await pair('sitio')
  const all = async () => (await readdir(at('sitio'), { recursive: true })).sort()
  for (const k of [typeface, piece]) {
    const whole = await readFile(k.file)
    for (const [put, why] of [[() => symlink(at('no', 'esta'), k.file), 'es un enlace, y el archivo al que lleva no está'], [() => mkdir(k.file), 'hay una carpeta']] as const) {
      await rm(k.file, { recursive: true })
      await put()
      const before = await all(), told = await k.trouble()
      expect([told.kind, told.recover, told.why.includes(why)]).toEqual(['unreadable', undefined, true])
      for (const body of [k.save, ...(k === piece ? [{ ...k.save, basedOn: null }] : [])]) expect((await call('PUT', k.url, body)).status).toBe(422)
      expect([(await call('POST', `${k.url}/repair`, { digest: 'lost' })).status, await all()]).toEqual([422, before])
    }
    await rm(k.file, { recursive: true })
    await writeFile(k.file, whole)
  }
  // also with no past at all
  const { url, file } = pieces('sitio')
  await symlink(at('no', 'esta'), file('suelta'))
  expect((await call('PUT', url('suelta'), { composition: newComposition('suelta', 'x', {}) })).status).toBe(422)
})

test('one that is left alone says what its history has, so that nobody takes the work for lost', async () => {
  const { typeface, piece } = await pair('queda')
  await call('PUT', piece.url, { composition: { ...piece.save.composition, text: 'dos' } })
  for (const [k, change, rev, folder, foreignSave] of [
    [typeface, (d: any) => ({ ...d, library: 'sanz' }), 1, at('queda', 'history'), (s: any) => ({ ...s, project: { ...s.project, masters: [] } })],
    [piece, (d: any) => ({ ...d, text: 3 }), 2, at('queda', 'lettering', 'history', 'logo'), (s: any) => ({ ...s, composition: { ...s.composition, schemaVersion: 9 } })],
  ] as const) {
    await flip(k.file, change)
    const told = await k.trouble()
    expect([told.reads, told.recover, told.why.endsWith(`Su historial guarda 2 revisiones, y la más nueva que este laboratorio lee bien es la ${rev}.`)]).toEqual([{ rev, at: expect.any(String) }, undefined, true])
    // the last save is not understood either
    await flip(join(folder, `${rev}.json`), foreignSave)
    expect((await k.trouble()).reads.rev).toBe(rev - 1)
    await rm(join(folder, `${rev - 1}.json`))
    expect([(await k.trouble()).reads, (await k.trouble()).why.includes('Ninguna de las revisiones de su historial se puede leer en este laboratorio')]).toEqual([undefined, true])
  }
})

test('a damaged file whose last revision is whole and not understood is not taken back past it either', async () => {
  const { typeface } = await pair('entera')
  await flip(at('entera', 'history', '1.json'), (s) => ({ ...s, project: { ...s.project, masters: [] } }))
  await lose(typeface.file)
  const told = await typeface.trouble()
  expect([told.kind, told.recover, told.reads.rev]).toEqual(['damaged', undefined, 0])
  expect(told.why).toContain('Su revisión 1 está entera, pero este laboratorio no la entiende: no le encaja «masters». No se vuelve a una anterior, para no perder lo último. Su historial guarda 2 revisiones, y la más nueva que este laboratorio lee bien es la 0.')
  expect((await repaired('entera', { rev: 0 })).status).toBe(422)
})

test('a disk that does not take the recovery says why, and everything stays as it was', async () => {
  const k = await pair('lleno')
  for (const { url, file, trouble } of [k.typeface, k.piece]) {
    await lose(file)
    const { digest } = await trouble(), before = (await readdir(at('lleno'), { recursive: true })).sort()
    for (const [code, why] of [['ENOSPC', 'el disco está lleno. Libera espacio y vuelve a intentarlo.'], ['EROFS', 'el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («lleno»']] as const) {
      const { open } = disk
      disk.open = (async (path: string, flags: string, mode?: number) => { if (flags === 'wx') throw Object.assign(new Error(code), { code }); return open(path, flags, mode) }) as typeof open
      try {
        expect(await call('POST', `${url}/repair`, { digest })).toMatchObject({ status: 500, body: { error: expect.stringMatching(/^No se pudo recuperar la (tipografía «Dos»|pieza «logo»): /) } })
        expect((await call('POST', `${url}/repair`, { digest })).body.error).toContain(why)
      } finally {
        disk.open = open
      }
    }
    expect((await readdir(at('lleno'), { recursive: true })).sort()).toEqual(before)
    expect((await call('POST', `${url}/repair`, { digest })).status).toBe(200)
  }
})

test('one bad typeface never hides the others, in the lab or in the bin', async () => {
  const bad = { nula: { masters: [null] }, vacia: { masters: [{}] }, piel: { skin: 7, masters: ['x'] }, ejes: { axes: null, glyphEdits: null } }
  await lab.store.create('Buena', 'buena')
  for (const [id, change] of Object.entries(bad)) {
    await lab.store.create(id, id)
    await flip(at(id, 'project.json'), (d) => ({ ...d, ...change }))
  }
  const list = await call('GET', '/api/projects?all=1')
  expect([list.status, ['buena', ...Object.keys(bad)].every((id) => list.body.some((p: any) => p.id === id)), (await row('nula')).trouble.kind]).toEqual([200, true, 'unclear'])
  await call('DELETE', '/api/projects/nula', {})
  const bin = await call('GET', '/api/trash')
  expect([bin.status, bin.body.some((e: any) => e.id === 'nula')]).toEqual([200, true])
})

test('telling of a damaged typeface looks into its last save, however many it has', async () => {
  const past = (await lab.store.create('Larga', 'larga'), at('larga', 'history')), save = JSON.parse(await readFile(join(past, '0.json'), 'utf8')), lines: string[] = []
  for (let rev = 0; rev <= 60; rev++) {
    const entry = { rev, author: 'designer', message: `m${rev}`, at: save.at }
    lines.push(JSON.stringify(entry))
    await writeFile(join(past, `${rev}.json`), JSON.stringify({ ...entry, project: { ...save.project, rev } }, null, 2))
  }
  await writeFile(join(past, 'index.jsonl'), `${lines.join('\n')}\n`)
  await lose(at('larga', 'project.json'))
  const { json, open } = disk, whole: string[] = [], begun: string[] = [], mine = (path: string) => path.startsWith(past)
  disk.json = async (path) => { if (mine(path)) whole.push(basename(path)); return json(path) }
  disk.open = (async (path: string, ...how: [string, number?]) => { if (mine(path)) begun.push(basename(path)); return open(path, ...how) }) as typeof open
  try {
    expect([(await offered('larga')).rev, whole, begun]).toEqual([60, ['60.json'], []])
    // all of them of a newer lab: it stops looking, and says so
    const whose = async (library?: string) => { for (let rev = 0; rev <= 60; rev++) await writeFile(join(past, `${rev}.json`), JSON.stringify({ rev, author: 'designer', message: `m${rev}`, at: save.at, project: { ...save.project, rev, ...(library && { library }) } }, null, 2)) }
    await whose('nube')
    whole.length = 0
    expect([(await row('larga')).trouble.why.endsWith('Este laboratorio no puede leer las 20 revisiones más nuevas de su historial, que guarda 61. Las demás no se han mirado.'), whole.length]).toEqual([true, 20])
    await whose()
    begun.length = 0
    // with its list lost, each is asked only what it says of itself
    await rm(join(past, 'index.jsonl'))
    whole.length = 0
    expect([told((await offered('larga')).choices), whole, begun.length]).toEqual([[[60, false], [59, true]], ['60.json', '59.json'], 61])
  } finally {
    Object.assign(disk, { json, open })
  }
})
