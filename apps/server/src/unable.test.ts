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
const refuse = (path: string) => { const was = disk.read; disk.read = (async (p: string) => { if (p === path) throw Object.assign(new Error('EACCES: /a/path'), { code: 'EACCES' }); return was(p) }) as never }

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
const checker = async (dir: string, report: string | null, code: number, patch = '', first = '') => {
  await mkdir(join(dir, 'fontbakery'), { recursive: true })
  await mkdir(join(dir, 'tmp'))
  await Bun.write(join(dir, 'fontbakery/__init__.py'), '')
  await Bun.write(join(dir, 'fontbakery/__main__.py'), `${first}import os, sys, tempfile\ntempfile.mkstemp()\nreport = ${JSON.stringify(report)}\n`.replace('= null', '= None') + `if report is not None:\n    open(sys.argv[sys.argv.index('--json') + 1], 'w').write(report)\nos._exit(${code})\n`)
  await Bun.write(join(dir, 'run.py'), `import errno, os, sys, tempfile\nsys.path.insert(0, ${JSON.stringify(PIPELINE_DIR)})\nos.environ['PYTHONPATH'] = ${JSON.stringify(dir)}\nfrom fontlab import qa, worker\ntempfile.tempdir = ${JSON.stringify(join(dir, 'tmp'))}\n${patch}\nworker.main()\n`)
  return createWorker('prueba', { cmd: ['uv', 'run', '--quiet', 'python', '-u', join(dir, 'run.py')] })
}
const report = (...checks: [id: string, result: string][]) => JSON.stringify({ result: { PASS: 9, ...Object.fromEntries(checks.map(([, result]) => [result, checks.filter((c) => c[1] === result).length])) }, sections: [{ checks: checks.map(([id, result]) => ({ key: ['s', `<FontBakeryCheck:${id}>`, []], result, filename: 'FONT', logs: [{ status: result, message: { message: 'x' } }] })) }] })
type Qa = { ots: { pass: boolean; unable?: boolean }[]; unable?: string[]; disk?: object | null }
const asked = async (args: [string | null, number, string?, string?], paths = [font], otsPaths = paths) => {
  const dir = await mkdtemp(join(tmpdir(), 'fontlab-checker-')), w = await checker(dir, args[0]?.replaceAll('FONT', basename(paths[0]!)) ?? null, args[1], args[2], args[3])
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
    expect(await asked([null, 1, '', `import errno\nraise OSError(errno.ENOSPC, 'x')\n`])).toMatchObject({ unable: [ALL], disk: { op: 'writing', code: 'ENOSPC' } })
  // a disk is to blame for what did not go in, and not for having less than somebody thought of: this one takes 1 MB
  const small = `import io\nclass Small(io.BytesIO):\n    def write(self, b):\n        if self.tell() + len(b) > ROOM: raise OSError(errno.ENOSPC, 'x')\n        return super().write(b)\n    def fileno(self): return 0\nos.fsync = lambda n: None\ntempfile.TemporaryFile = lambda **k: Small()`
  expect(await asked([report(['kern_table', 'ERROR']), 1, small.replace('ROOM', '1 << 20')])).toMatchObject({ unable: ['Font Bakery: kern_table'], disk: null })
  expect(await asked([report(['ttx_roundtrip', 'FAIL']), 1, small.replace('ROOM', '1 << 17')])).toMatchObject({ unable: ['Font Bakery: ttx_roundtrip'], disk: { code: 'ENOSPC' }, fontbakery: [{ counts: { PASS: 9, FAIL: 0, ERROR: 1 }, issues: [{ status: 'ERROR' }] }] })
}, 60_000)

test('a QA that could not be done says why, saves nothing, and leaves the one before', async () => {
  const saved = () => readFile(at('prueba', 'build', 'qa.json'), 'utf8')
  let answer = async (): Promise<unknown> => ({ ots: [], fontbakery: [] })
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, { request: () => answer() } as never) }, { readOnly: false }), qa = () => call('POST', '/api/projects/prueba/qa', {}, on)
  expect((await qa()).status).toBe(200)
  const before = await saved(), { rev, mark } = JSON.parse(before), kept = { rev, mark }, END = 'así que no hay resultado nuevo. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.'
  const checks = { ots: [{ file: 'a.ttf', pass: true }], fontbakery: [{ counts: { PASS: 9, ERROR: 1 }, issues: [{ id: 'ttx_roundtrip', status: 'ERROR' }] }, { counts: {}, issues: [{ id: 'license', status: 'FAIL' }], error: 'cut' }], unable: ['OTS: b.ttf', 'Font Bakery: ttx_roundtrip'] }
  for (const [give, said] of [
    [async () => ({ ...checks, disk: null }), `El QA no se terminó: no se pudieron hacer todas las comprobaciones (OTS: b.ttf y Font Bakery: ttx_roundtrip), ${END}`],
    [async () => ({ ...checks, disk: { op: 'writing', code: 'ENOSPC', path: tmpdir() } }), 'El QA no se terminó: el disco está lleno. Libera espacio y vuelve a intentarlo.'],
    [async () => ({ ...checks, disk: { op: 'writing', code: 'EACCES', path: tmpdir() } }), `El QA no se terminó: no se pudieron hacer todas las comprobaciones (OTS: b.ttf y Font Bakery: ttx_roundtrip), ${END}`],
    [async () => ({ ...checks, unable: Array.from('abcdefg'), disk: null }), `El QA no se terminó: no se pudieron hacer todas las comprobaciones (a, b, c, d, e y 2 más), ${END}`],
    [async () => { throw new WorkerError('qa: TimeoutExpired') }, `El QA no se terminó: no se pudieron hacer todas las comprobaciones, ${END}`],
  ] as const) {
    answer = give
    const r = await qa()
    expect([r.status, r.body, await saved()]).toEqual([500, { error: said, ...(said.includes('lleno') ? { code: 'disk-full', again: false } : { code: 'work-failed', again: false }), kept }, before])
  }
  // a FAIL stands by itself, whatever could not be checked beside it
  for (const failing of [{ ots: [{ file: 'a.ttf', pass: false }] }, { fontbakery: [{ counts: { PASS: 9, FAIL: 1 }, issues: [{ id: 'license', status: 'FAIL' }] }] }]) {
    // but when the disk refused the lab there is a whole result to be had, and the one there is stays
    const was = await saved()
    for (const [code, said] of [['ENOSPC', 'el disco está lleno. Libera espacio y vuelve a intentarlo.'], ['EACCES', `no se pudieron hacer todas las comprobaciones (OTS: b.ttf y Font Bakery: ttx_roundtrip), ${END}`]]) {
      answer = async () => ({ ...checks, ...failing, disk: { op: 'writing', code, path: tmpdir() } })
      expect([await qa(), await saved()]).toEqual([{ status: 500, body: { error: `El QA no se terminó: ${said}`, ...(code === 'ENOSPC' ? { code: 'disk-full', again: false } : { code: 'work-failed', again: false }), kept } }, was])
    }
    answer = async () => ({ ...checks, ...failing, disk: null })
    const r = await qa()
    expect([r.status, r.body]).toEqual([200, expect.objectContaining({ ...failing, unable: checks.unable })])
    expect([JSON.parse(await saved()), 'disk' in r.body]).toEqual([r.body, false])
  }
  // and with none kept, none is spoken of
  await rm(at('prueba', 'build', 'qa.json'))
  answer = async () => checks
  expect(Object.keys((await qa()).body)).toEqual(['error', 'code', 'again'])
})

test('an agent reads what fails before what could not be checked, and how much was left out', async () => {
  const broke = Array.from({ length: 60 }, (_, i): [string, string] => [`check_${i}`, 'ERROR'])
  const { ots, fontbakery: [g] } = (await asked([report(...broke, ['required_tables', 'FAIL'], ['kern_table', 'WARN'], ['contour_count', 'FAIL']), 1])) as any
  const on = createApp({ ...lab, releaser: createReleaser(lab.store, { request: async () => ({ ots, fontbakery: [{ group: 'static', ...g }], unable: ['x'] }) } as never) }, { readOnly: false })
  const lines = (await call('POST', '/api/tools/run_qa', { projectId: 'prueba', input: {} }, on)).body.text.split('\n').filter((l: string) => /^  (FAIL|ERROR|WARN|…)/.test(l))
  expect(lines.map((l: string) => l.trim().split(' ')[0])).toEqual(['FAIL', 'FAIL', ...Array(23).fill('ERROR'), '…'])
  expect(lines.at(-1)).toBe('  … {"ERROR":37,"WARN":1}')
}, 60_000)

test('a released font that is broken fails its QA, and the checks that broke with it are listed and not passed', async () => {
  const good = await Bun.file(font).bytes(), broken = good.slice(), v = new DataView(broken.buffer), n = v.getUint16(4)
  const gpos = Array.from({ length: n }, (_, i) => 12 + i * 16).find((x) => new TextDecoder().decode(broken.slice(x, x + 4)) === 'GPOS')!
  broken.fill(0, v.getUint32(gpos + 8), v.getUint32(gpos + 8) + v.getUint32(gpos + 12))
  const qa = () => call('POST', '/api/projects/prueba/qa'), statuses = (r: any) => Object.fromEntries(r.body.fontbakery.find((g: { group: string }) => g.group === 'static').issues.filter((i: { status: string }) => i.status !== 'WARN').map((i: { id: string; status: string }) => [i.id, i.status]))
  try {
    const passed = await qa()
    expect([passed.status, passed.body.unable, statuses(passed)]).toEqual([200, undefined, {}])
    await Bun.write(font, broken)
    const failed = await qa()
    expect([failed.status, failed.body.unable, statuses(failed)]).toEqual([200, ['Font Bakery: vtt_volt_data'], { vtt_volt_data: 'ERROR', ots: 'FAIL', ttx_roundtrip: 'FAIL' }])
    expect(failed.body.ots.filter((o: { pass: boolean }) => !o.pass)).toEqual([{ file: basename(font), pass: false, message: expect.stringContaining('GPOS') }])
    expect(JSON.parse(await readFile(at('prueba', 'build', 'qa.json'), 'utf8'))).toEqual(failed.body)
    // most of the checks break with this one: what is said to an agent has an end
    await Bun.write(font, good.slice(0, good.length >> 1))
    const { status, body } = await call('POST', '/api/tools/run_qa', { projectId: 'prueba', input: {} })
    expect([status, body.text.length < 12_000, body.text]).toEqual([200, true, expect.stringMatching(/^QA of release .*\nNot checked, so not passed either \(\d{3}\), among them .*\. .*\nOTS: 11\/12 pass\n  FAIL /)])
  } finally { await Bun.write(font, good) }
}, 120_000)

test('a list of proposals that cannot be read is not one without the proposal', async () => {
  const id = 'lista', piece = { composition: newComposition('logo', 'n', {}), message: 'x' }
  await lab.store.create('Lista', id)
  await call('PUT', `/api/projects/${id}/lettering/logo`, piece)
  const made = async (tool: string, input: object) => (await call('POST', `/api/tools/${tool}`, { projectId: id, input: { ...input, rationale: 'r' } })).body.data.proposalId as string
  const own = await made('set_brief', { brief: { purpose: 'x' } }), set = await made('compose_lettering', { name: 'logo', patch: { seed: 3 } })
  for (const [pid, path, file] of [[own, '/api/proposals', `${id}/proposals.json`], [set, '/api/lettering-proposals', `${id}/lettering/proposals.json`]]) {
    const good = await readFile(at(file), 'utf8')
    for (const does of ['accept', 'reject']) {
      refuse(at(...file.split('/')))
      const shut = await call('POST', `${path}/${pid}/${does}`)
      Object.assign(disk, real)
      expect(shut).toEqual({ status: 500, body: { error: `No se guardó: el laboratorio no pudo leer «${file}», dentro de la carpeta de proyectos. Da permiso de lectura en ese lugar y vuelve a intentarlo.`, code: 'disk-refused', again: false } })
      await Bun.write(at(file), good.slice(0, 40))
      expect(await call('POST', `${path}/${pid}/${does}`)).toEqual({ status: 422, body: { error: `No se guardó: «${file}», dentro de la carpeta de proyectos, está dañado y no se puede leer. Repón una copia de seguridad de ese archivo y vuelve a intentarlo.` } })
      await Bun.write(at(file), good)
    }
    expect((await call('POST', `${path}/${pid.slice(0, -1)}x/accept`)).status).toBe(404)
    expect((await call('POST', `${path}/nadie~12345678/accept`)).status).toBe(404)
    expect((await call('POST', `${path}/${pid}/accept`)).status).toBe(200)
  }
})

test('what another program has open is told when it is of the one that was asked for, and not when an earlier one left it', async () => {
  await lab.store.create('Abierta', 'abierta')
  const { entry } = (await call('DELETE', '/api/projects/abierta')).body, older = `${entry.replace('--2', '--1')}.borrando`, ask = () => call('DELETE', `/api/trash/${entry}`)
  await Bun.write(at(TRASH, older, 'x'), 'x')
  let held = `${entry}.borrando`
  disk.rm = (async (path: string, how: object) => { if (String(path).endsWith(held)) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return real.rm(path, how) }) as typeof disk.rm
  try {
    expect(await ask()).toEqual({ status: 500, body: { error: expect.stringMatching(/^Ya no está en la papelera ni se puede recuperar, pero parte de sus archivos sigue en el disco: .*que ningún otro programa lo tenga abierto, y vuelve a intentarlo\.$/), code: 'erased-in-part', again: false } })
    held = older
    // gone by then, but its folder is what a lab that was cut would have left
    await mkdir(at(TRASH, `${entry}.borrando`), { recursive: true })
    expect((await ask()).status).toBe(200)
    await lab.store.settled(5000)
  } finally { Object.assign(disk, real) }
  await rm(at(TRASH, older), { recursive: true, force: true })
}, 30_000)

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

  // put back by hand while a part of it was still there
  const twice = await deleted('doble')
  await mkdir(join(bin, `${twice}.borrando`))
  await Bun.write(join(bin, `${twice}.borrando`, 'x'), 'x')
  expect([(await call('DELETE', `/api/trash/${twice}`)).status, await readdir(bin)]).toEqual([200, []])

  await lab.store.create('Rota', 'rota')
  await Bun.write(at('rota', 'project.json'), '{"a')
  const { digest } = (await call('GET', '/api/projects/rota')).body.trouble
  await chmod(at('rota', 'history'), 0o333)
  const mended = await call('POST', '/api/projects/rota/repair', { digest })
  await chmod(at('rota', 'history'), 0o755)
  expect(mended).toEqual({ status: 500, body: { error: 'No se guardó: el laboratorio no pudo leer «rota/history», dentro de la carpeta de proyectos. Da permiso de lectura en ese lugar y vuelve a intentarlo.', code: 'disk-refused', again: false } })
  expect((await call('POST', '/api/projects/rota/repair', { digest })).status).toBe(200)
})
