import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { chmod, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { PIPELINE_DIR } from './config'
import { disk } from './disk'
import { createLab } from './lab'
import { createReleaser } from './release'
import { TRASH } from './trash'
import { WorkerError, createWorker } from './worker'

// What could not be done, or read, is said as it is: it is no verdict on the font, no «not found», and no work undone that was done.
const real = { ...disk }
let root: string, lab: ReturnType<typeof createLab>, font: string, errors: { mockRestore: () => void }
const at = (...p: string[]) => join(root, ...p)
const call = async (method: string, path: string, body: unknown = {}, on = createApp(lab, { readOnly: false })) => {
  const r = await on.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(method !== 'GET' && { body: JSON.stringify(body) }) })
  return { status: r.status, body: (await r.json()) as any }
}
const refuse = (what: 'read', end: string) => { const was = disk[what] as any; disk[what] = (async (p: string) => { if (p.endsWith(end)) throw Object.assign(new Error('EACCES: /a/path'), { code: 'EACCES' }); return was(p) }) as never }

beforeAll(async () => {
  errors = spyOn(console, 'error').mockImplementation(() => {})
  root = await mkdtemp(join(tmpdir(), 'fontlab-unable-'))
  lab = createLab({ root })
  await lab.store.create('Prueba', 'prueba')
  const release = await call('POST', '/api/projects/prueba/release')
  font = at('prueba', 'build', release.body.files.find((f: { kind: string }) => f.kind === 'ttf').name)
}, 120_000)
afterAll(async () => { errors.mockRestore(); await lab.stop(); await rm(root, { recursive: true, force: true }) })

/** The real worker with a stand-in for Font Bakery: `report` is what it writes, `code` how it ends. */
const checker = async (dir: string, report: string | null, code: number, patch = '') => {
  await mkdir(join(dir, 'fontbakery'), { recursive: true })
  await mkdir(join(dir, 'tmp'))
  await Bun.write(join(dir, 'fontbakery/__init__.py'), '')
  await Bun.write(join(dir, 'fontbakery/__main__.py'), `import os, sys, tempfile\ntempfile.mkstemp()\nreport = ${JSON.stringify(report)}\n`.replace('= null', '= None') + `if report is not None:\n    open(sys.argv[sys.argv.index('--json') + 1], 'w').write(report)\nos._exit(${code})\n`)
  await Bun.write(join(dir, 'run.py'), `import errno, os, sys, tempfile\nsys.path.insert(0, ${JSON.stringify(PIPELINE_DIR)})\nos.environ['PYTHONPATH'] = ${JSON.stringify(dir)}\nfrom fontlab import qa, worker\ntempfile.tempdir = ${JSON.stringify(join(dir, 'tmp'))}\n${patch}\nworker.main()\n`)
  return createWorker('prueba', { cmd: ['uv', 'run', '--quiet', 'python', '-u', join(dir, 'run.py')] })
}
const report = (...checks: [id: string, result: string][]) => JSON.stringify({ result: { PASS: 9 }, sections: [{ checks: checks.map(([id, result]) => ({ key: ['s', `<FontBakeryCheck:${id}>`, []], result, filename: 'FONT', logs: [{ status: result, message: { message: 'x' } }] })) }] })
type Qa = { ots: { pass: boolean; unable?: boolean }[]; unable?: string[]; disk?: object | null }
const asked = async (args: [string | null, number, string?], paths = [font], otsPaths = paths) => {
  const dir = await mkdtemp(join(tmpdir(), 'fontlab-checker-')), w = await checker(dir, args[0]?.replaceAll('FONT', basename(paths[0]!)) ?? null, args[1], args[2])
  try {
    const out = await w.request<Qa>('qa', { paths, otsPaths })
    expect(await readdir(join(dir, 'tmp'))).toEqual([])
    return out
  } finally { await w.stop(); await rm(dir, { recursive: true, force: true }) }
}
const ALL = 'Font Bakery: static', NOROOM = `class Full:\n    def __init__(self, **k): raise OSError(errno.ENOSPC, 'x')\ntempfile.TemporaryFile = Full`

test.each<[string, [string | null, number, string?], string[] | undefined]>([
  ['every check passed', [report(), 0], undefined],
  ['the font fails a check', [report(['kern_table', 'FAIL']), 1], undefined],
  ['a warning', [report(['kern_table', 'WARN']), 0], undefined],
  ['no report', [null, 1], [ALL]],
  ['a report cut short', [report(['kern_table', 'FAIL']).slice(0, -9), 1], [ALL]],
  ['a report with nothing in it', ['{}', 0], [ALL]],
  ['checks not finished', [report().replace('"PASS":9', '"PASS":9,"(not finished)":2'), 0], [ALL]],
  ['an end that its report does not explain', [report(), 1], [ALL]],
  ['an end by force', [report(['kern_table', 'FAIL']), 9], [ALL]],
  ['a check that broke', [report(['kern_table', 'ERROR'], ['license', 'FAIL']), 1], ['Font Bakery: kern_table']],
  ['a round trip that fails, and not because of the font', [report(['ttx_roundtrip', 'FAIL']), 1], ['Font Bakery: ttx_roundtrip']],
  ['a sanitizer of its own that fails, and not because of the font', [report(['ots', 'FAIL']), 1], ['Font Bakery: ots']],
])('QA tells a check that failed from one that could not be made: %s', async (_, args, unable) => {
  const out = await asked(args)
  expect([out.unable, out.ots.map((o) => o.pass)]).toEqual([unable, [true]])
}, 60_000)

test('a font that is broken is one that fails: neither it nor its round trip is taken for a check that could not be made', async () => {
  const cut = at('cortada.ttf')
  await Bun.write(cut, (await Bun.file(font).bytes()).slice(0, 3000))
  const out = await asked([report(['ttx_roundtrip', 'FAIL'], ['ots', 'FAIL']), 1], [cut])
  expect([out.unable, out.ots.map((o) => [o.pass, o.unable])]).toEqual([undefined, [[false, undefined]]])
}, 60_000)

test('a sanitizer that could not look at the font has said nothing of it, and the refusal of the disk is told as data', async () => {
  const gone = await asked([report(), 0], [font], [at('no-esta.ttf')])
  expect(gone).toMatchObject({ unable: ['OTS: no-esta.ttf'], disk: { op: 'reading', code: 'ENOENT' } })
  // on Windows no file of Python ends by a signal, but with a code that is not 1 either
  const killed = await asked([report(), 0, `qa.ots.OTS_SANITIZE = sys.executable`], [font], [await Bun.write(at('muere.ttf'), 'import os\nos._exit(9)').then(() => at('muere.ttf'))])
  expect(killed.unable).toEqual(['OTS: muere.ttf'])
  expect(await asked([null, 1, NOROOM])).toMatchObject({ unable: [ALL], disk: { op: 'writing', code: 'ENOSPC' } })
}, 60_000)

test('a QA that could not be done says why, saves nothing, and leaves the one before', async () => {
  const saved = () => readFile(at('prueba', 'build', 'qa.json'), 'utf8')
  let answer = async (): Promise<unknown> => ({ ots: [], fontbakery: [] })
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, { request: () => answer() } as never) }, { readOnly: false }), qa = () => call('POST', '/api/projects/prueba/qa', {}, on)
  expect((await qa()).status).toBe(200)
  const before = await saved(), END = 'así que no hay resultado nuevo. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.'
  const checks = { ots: [{ file: 'a.ttf', pass: true }], fontbakery: [{ counts: { PASS: 9, FAIL: 1 }, issues: [{ id: 'ttx_roundtrip', status: 'FAIL' }] }], unable: ['OTS: b.ttf', 'Font Bakery: ttx_roundtrip'] }
  for (const [give, said] of [
    [async () => ({ ...checks, disk: null }), `El QA no se terminó: no se pudieron hacer todas las comprobaciones (OTS: b.ttf y Font Bakery: ttx_roundtrip), ${END}`],
    [async () => ({ ...checks, disk: { op: 'writing', code: 'ENOSPC', path: tmpdir() } }), 'El QA no se terminó: el disco está lleno. Libera espacio y vuelve a intentarlo.'],
    [async () => ({ ...checks, disk: { op: 'writing', code: 'EACCES', path: tmpdir() } }), `El QA no se terminó: no se pudieron hacer todas las comprobaciones (OTS: b.ttf y Font Bakery: ttx_roundtrip), ${END}`],
    [async () => { throw new WorkerError('qa: TimeoutExpired') }, `El QA no se terminó: no se pudieron hacer todas las comprobaciones, ${END}`],
  ] as const) {
    answer = give
    const r = await qa()
    expect([r.status, r.body, await saved()]).toEqual([500, { error: said }, before])
  }
})

test('a list of proposals that cannot be read is not one without the proposal', async () => {
  const id = 'lista', piece = { composition: newComposition('logo', 'n', {}), message: 'x' }
  await lab.store.create('Lista', id)
  await call('PUT', `/api/projects/${id}/lettering/logo`, piece)
  const made = async (tool: string, input: object) => (await call('POST', `/api/tools/${tool}`, { projectId: id, input: { ...input, rationale: 'r' } })).body.data.proposalId as string
  const own = await made('set_brief', { brief: { purpose: 'x' } }), set = await made('compose_lettering', { name: 'logo', patch: { seed: 3 } })
  for (const [pid, path, file] of [[own, '/api/proposals', `${id}/proposals.json`], [set, '/api/lettering-proposals', `${id}/lettering/proposals.json`]]) {
    const good = await readFile(at(file), 'utf8')
    for (const does of ['accept', 'reject']) {
      refuse('read', file.split('/').slice(1).join('/'))
      const shut = await call('POST', `${path}/${pid}/${does}`)
      Object.assign(disk, real)
      expect(shut).toEqual({ status: 500, body: { error: `No se guardó: el laboratorio no pudo leer «${file}», dentro de la carpeta de proyectos. Da permiso de lectura en ese lugar y vuelve a intentarlo.` } })
      await Bun.write(at(file), good.slice(0, 40))
      expect(await call('POST', `${path}/${pid}/${does}`)).toEqual({ status: 422, body: { error: `No se guardó: «${file}», dentro de la carpeta de proyectos, está dañado y no se puede leer. Repón una copia de seguridad de ese archivo y vuelve a intentarlo.` } })
      await Bun.write(at(file), good)
    }
    expect((await call('POST', `${path}/${pid.slice(0, -1)}x/accept`)).status).toBe(404)
    expect((await call('POST', `${path}/nadie~12345678/accept`)).status).toBe(404)
    expect((await call('POST', `${path}/${pid}/accept`)).status).toBe(200)
  }
})

test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('a folder that can be written and not listed: what is erased is gone, what is not is told and can be asked again, and a recovery says what it could not read', async () => {
  const bin = at(TRASH), deleted = async (id: string) => { await lab.store.create('Fuera', id); return (await call('DELETE', `/api/projects/${id}`)).body.entry as string }
  const whole = await deleted('entera')
  await chmod(bin, 0o333)
  const erased = await call('DELETE', `/api/trash/${whole}`)
  await chmod(bin, 0o755)
  expect([erased.status, await readdir(bin)]).toEqual([200, []])

  const part = await deleted('parte'), shut = `${part}.borrando/history`
  await chmod(join(bin, part, 'history'), 0o333)
  for (const _ of [1, 2]) {
    const { status, body } = await call('DELETE', `/api/trash/${part}`)
    expect([status, body.error]).toEqual([500, expect.stringMatching(/^Ya no está en la papelera ni se puede recuperar, pero parte de sus archivos sigue en el disco: .*vuelve a intentarlo\.$/)])
  }
  await chmod(join(bin, shut), 0o755)
  expect((await call('DELETE', `/api/trash/${part}`)).status).toBe(200)
  expect([await readdir(bin), (await call('DELETE', `/api/trash/${part}`)).status]).toEqual([[], 404])

  await lab.store.create('Rota', 'rota')
  await Bun.write(at('rota', 'project.json'), '{"a')
  const { digest } = (await call('GET', '/api/projects/rota')).body.trouble
  await chmod(at('rota', 'history'), 0o333)
  const mended = await call('POST', '/api/projects/rota/repair', { digest })
  await chmod(at('rota', 'history'), 0o755)
  expect(mended).toEqual({ status: 500, body: { error: 'No se guardó: el laboratorio no pudo leer «rota/history», dentro de la carpeta de proyectos. Da permiso de lectura en ese lugar y vuelve a intentarlo.' } })
  expect((await call('POST', '/api/projects/rota/repair', { digest })).status).toBe(200)
})
