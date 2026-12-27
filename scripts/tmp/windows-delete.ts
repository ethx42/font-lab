// TEMPORARY: what holds a typeface's folder on Windows. Removed before the pull request is ready.
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, open, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { lockOf } from '../../apps/server/src/builds'
import { disk } from '../../apps/server/src/disk'
import { tryLock, waitLock } from '../../apps/server/src/file-lock'
import { createLab } from '../../apps/server/src/lab'
import { createReleaser } from '../../apps/server/src/release'

const root = await mkdtemp(join(tmpdir(), 'fontlab-diag-')), ms = () => Math.round(performance.now())
const tally = (xs: string[]) => JSON.stringify(Object.fromEntries([...new Set(xs)].map((x) => [x, xs.filter((y) => y === x).length])))

// 1. does closing leave a handle? The first try to move the folder at once, and how long until it can be moved
const cases: Record<string, (dir: string) => Promise<void>> = {
  'a plain file, closed': async (d) => { const f = await open(join(d, 'x'), 'w'); await f.close() },
  'a lock, freed': async (d) => { const l = tryLock(join(d, 'x')); if (typeof l === 'object') l.free(); else throw new Error(l) },
  'a lock, refused to a second one and freed': async (d) => { const p = join(d, 'x'), l = tryLock(p); for (let i = 0; i < 5; i++) if (tryLock(p) !== 'busy') throw new Error('not busy'); if (typeof l === 'object') l.free() },
}
for (const [name, make] of Object.entries(cases)) {
  const first: string[] = []; let slowest = 0
  for (let i = 0; i < 300; i++) {
    const d = join(root, `p${i}`); await mkdir(d); await make(d)
    const t = performance.now(); let tries = 0
    for (;; tries++) { const e = await rename(d, `${d}-moved`).then(() => null, (x) => x.code as string); if (!tries) first.push(e ?? 'moved'); if (!e) break; await Bun.sleep(2) }
    slowest = Math.max(slowest, performance.now() - t); await rm(`${d}-moved`, { recursive: true })
  }
  console.log(`[handles] ${name}: first try ${tally(first)}, the slowest moved after ${slowest.toFixed(1)} ms`)
}
{ const d = join(root, 'held'); await mkdir(d); const l = tryLock(join(d, 'x')); console.log(`[handles] with the lock held: ${await rename(d, `${d}-moved`).then(() => 'moved', (e) => e.code)}`); if (typeof l === 'object') l.free() }

// 2. a delete and a release that wait for the same turn, as two labs on a folder
const lab = createLab({ root }), other = createLab({ root }), N = Number(process.argv[2] ?? 60), ends: string[] = [], SLOW = Number(process.argv[3] ?? 0)
let wrong = 0
const compiler = { request: async (cmd: string, p: any) => {
  if (cmd === 'metrics') return { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
  await Bun.sleep(SLOW); await Bun.write(join(p.outDir, 'static/x-Regular.ttf'), 'whole'); return { files: [{ name: 'static/x-Regular.ttf', path: join(p.outDir, 'static/x-Regular.ttf'), bytes: 5, kind: 'ttf' }] }
} }
const moves: string[] = [], real = disk.move
for (let i = 0; i < N; i++) {
  const id = `t${i}`
  await lab.store.create('T', id)
  const from = join(root, id), t = ms(); moves.length = 0
  disk.move = async (a, b) => { if (a !== from) return real(a, b); const at = ms() - t; return real(a, b).then((r) => (moves.push(`${at} moved`), r), (e) => { moves.push(`${at} ${e.code}`); throw e }) }
  const lockAt = lockOf(from, '.release.lock'); await mkdir(dirname(lockAt), { recursive: true })
  const held = await waitLock(lockAt, 1000); if (typeof held !== 'object') throw new Error(`${held}`)
  const said = (p: Promise<unknown>) => p.then(() => 'done', (e) => `${e.status} ${e.message.slice(0, 40).replace(id, 'X')}`).then((r) => ({ r, at: ms() - t }))
  const p = await lab.store.get(id), release = said(createReleaser(lab.store, compiler as never).release(p)), remove = said(Bun.sleep(i % 40).then(() => other.store.remove(id)))
  await Bun.sleep(150 + (i % 20)); held.free()
  const [r, d] = await Promise.all([release, remove]), folder = existsSync(from), whole = existsSync(join(from, 'project.json')), built = existsSync(join(from, 'build', 'release.json'))
  const end = `release: ${r.r} | delete: ${d.r} | folder ${folder ? (whole ? (built ? 'whole, with its release' : 'whole, no release') : 'GHOST') : 'gone'}`
  ends.push(end)
  if (/Otro programa/.test(d.r) || (r.r === 'done') === (d.r === 'done') || end.includes('GHOST')) wrong++
  if (i < 6 || (d.r !== 'done' && ends.filter((e) => e === end).length < 8)) console.log(`[turns] ${i}: ${end}; release ended at ${r.at} ms, delete at ${d.at} ms; moves tried at ${moves.join(', ')}`)
}
for (const e of new Set(ends)) console.log(`[turns] ${ends.filter((x) => x === e).length} of ${N}: ${e}`)
console.log(`[turns] wrong: ${wrong} of ${N}`)
lab.stop(); other.stop()
await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).then(() => console.log('[end] folder removed'), (e) => console.log(`[end] folder not removed: ${e.code} ${e.path}`))
process.exit(wrong ? 1 : 0)
