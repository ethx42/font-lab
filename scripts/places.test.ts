import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newProject, type Project } from '@lab/engine'
import { REPO } from '../apps/server/src/config'

// a script that reads a project.json itself is one more place where a typeface comes in
const id = `places-${process.pid}`
let root = ''
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-places-'))
  const q = newProject(id, 'Places'), size = { tag: 'opsz', name: 'Size', min: 12, default: 12, max: 72 }
  const p: Project = { ...q, blank: { kept: ['n'] }, axes: [...q.axes, size], instances: [], masters: q.masters.flatMap((m) => [12, 72].map((opsz) => ({ ...m, id: `${m.id}${opsz}`, location: (m.id === 'regular' && opsz === 12 ? { wght: 400 } : { ...m.location, opsz }) as Record<string, number> }))) }
  await mkdir(join(root, id))
  await writeFile(join(root, id, 'project.json'), JSON.stringify(p))
})
afterAll(async () => { await rm(root, { recursive: true, force: true }); await rm(join(REPO, 'out', 'ci', id), { recursive: true, force: true }) })

const run = async (...args: string[]) => {
  const proc = Bun.spawn([process.execPath, ...args], { cwd: REPO, env: { ...process.env, FONTLAB_PROJECTS_DIR: root }, stdout: 'pipe', stderr: 'pipe' })
  const [out, err] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text()])
  return { code: await proc.exited, said: `${out}\n${err}`.trim().split('\n').slice(-6).join('\n') }
}

test('the release check of the CI reads a project that leaves an axis out, and builds it', async () => {
  const r = await run('scripts/ci-build.ts', id)
  expect([r.code, r.code ? r.said : '']).toEqual([0, ''])
}, 120_000)

test('the fidelity measure reads a project that leaves an axis out, and measures it', async () => {
  const r = await run('scripts/fidelity.ts', id, `--out=${join(root, 'out')}`)
  expect([r.code, r.code ? r.said : '']).toEqual([0, ''])
}, 120_000)
