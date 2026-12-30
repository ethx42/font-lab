import { afterAll, beforeAll, expect, test } from 'bun:test'
import { newProject, previewIR, projectToIR, type FontIR, type Project } from '@lab/engine'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createWorker } from './worker'

const worker = createWorker('whole-units')
let dir = ''
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'fontlab-whole-')) })
afterAll(async () => { await worker.stop(); await rm(dir, { recursive: true, force: true }) })

const preview = (ir: FontIR) => worker.request('compile_preview', { ir }).then(() => 'ok', (e: Error) => e.message)
const release = (ir: FontIR) => worker.request('build_release', { ir, outDir: dir }).then(() => 'ok', (e: Error) => e.message)

test('the compiler takes a preview of espina between its masters', async () => {
  const p = (await Bun.file(join(import.meta.dir, '../../../projects/espina/project.json')).json()) as Project
  expect(await preview(previewIR(p, { wght: 400, GROW: 3 }))).toBe('ok')
}, 120_000)

// a few letters are enough for the tables of the whole font
const small = (p: Project): Project => ({ ...p, blank: { kept: ['A', 'V', 'n'] } })

const odd = (): Project => {
  const p = small(newProject('x', 'X'))
  return {
    ...p,
    axes: [{ ...p.axes[0], max: 750.5 }],
    masters: p.masters.map((m) => (m.id === 'regular' ? { ...m, params: { ...m.params, descender: -210.5 } } : m.id === 'bold' ? { ...m, location: { wght: 750.5 } } : m)),
    instances: p.instances.filter((i) => i.location.wght < 750),
    kerning: { ...p.kerning, manual: { 'A V': -10.5 } },
  }
}

test('the compiler takes a preview of a stored descender that is not whole', async () => {
  expect(await preview(previewIR(odd(), { wght: 400 }))).toBe('ok')
}, 120_000)

test('the compiler takes a release with a descender, a weight and a kerning that are not whole', async () => {
  expect(await release(projectToIR(odd()))).toBe('ok')
}, 120_000)
