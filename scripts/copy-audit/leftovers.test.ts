import { afterEach, expect, test } from 'bun:test'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { clearLeftovers } from './lib/leftovers'

const lib = join(import.meta.dir, 'lib'), places: string[] = [], groups: number[] = []
afterEach(() => {
  for (const pid of groups.splice(0)) try { process.kill(-pid, 'SIGKILL') } catch {}
  for (const f of places.splice(0)) rmSync(f, { recursive: true, force: true })
})
const alive = (pid: number) => { try { return process.kill(pid, 0) } catch { return false } }
const gone = async (pid: number) => { for (let i = 0; i < 100 && alive(pid); i++) await Bun.sleep(20); return !alive(pid) }

/** A run with one program and its folder; killed outright unless it is asked to go on. */
const run = async (kill = true) => {
  const place = mkdtempSync(join(tmpdir(), 'fontlab-records-')), dir = mkdtempSync(join(tmpdir(), 'fontlab-audit-'))
  places.push(place, dir)
  const code = `import { keepRecord } from ${JSON.stringify(join(lib, 'leftovers.ts'))}; import { spawnTree } from ${JSON.stringify(join(lib, 'lab.ts'))}
    keepRecord(${JSON.stringify(place)}); console.log(spawnTree(['sh', '-c', 'sleep 600; :', ${JSON.stringify(dir)}], { tempDirs: [${JSON.stringify(dir)}] }).proc.pid); setInterval(() => {}, 1000)`
  const owner = Bun.spawn([process.execPath, '-e', code], { stdout: 'pipe' })
  const child = Number(new TextDecoder().decode((await owner.stdout.getReader().read()).value))
  groups.push(child)
  if (kill) owner.kill('SIGKILL'), await owner.exited
  return { place, dir, child, owner, record: join(place, `fontlab-e2e-${owner.pid}.json`) }
}

// Windows has no `ps`, and nothing is written down there
const unix = test.skipIf(process.platform === 'win32')

unix('what a run that was killed left is ended and erased, and its record goes', async () => {
  const { place, dir, child } = await run()
  expect([alive(child), existsSync(dir)]).toEqual([true, true])
  expect(clearLeftovers(place)).toEqual(['an earlier run was killed: cleared its 1 programs and 1 folders'])
  expect([await gone(child), existsSync(dir), readdirSync(place)]).toEqual([true, false, []])
})

unix('a run that goes on is left alone, and one that is asked to end takes its record along', async () => {
  const { place, dir, child, owner } = await run(false)
  expect(clearLeftovers(place)).toEqual([])
  expect([alive(child), existsSync(dir)]).toEqual([true, true])
  owner.kill('SIGTERM')
  await owner.exited
  expect([await gone(child), readdirSync(place)]).toEqual([true, []])
})

unix('the number of the run used again by another program does not keep it from being cleared', async () => {
  const { place, child, record } = await run(), was = JSON.parse(readFileSync(record, 'utf8'))
  writeFileSync(record, JSON.stringify({ ...was, owner: { ...was.owner, pid: process.pid } }))
  expect(clearLeftovers(place)).toHaveLength(1)
  expect(await gone(child)).toBe(true)
})

unix('a program of somebody else that looks at the folder goes on, and so does the folder', async () => {
  const { place, dir, child, record } = await run(), other = Bun.spawn(['sh', '-c', 'sleep 600; :', dir], { detached: true })
  groups.push(other.pid)
  expect(clearLeftovers(place)).toEqual([expect.stringContaining(`others use them: ${other.pid}`)])
  expect([await gone(child), alive(other.pid), existsSync(dir), existsSync(record)]).toEqual([true, true, true, true])
})

test('a record that is cut, or is not one, is said and left, and the others are cleared all the same', async () => {
  const place = mkdtempSync(join(tmpdir(), 'fontlab-records-')), owner = { pid: 1, started: 'Thu Dec 31 18:00:00 2026', command: 'x' }
  places.push(place)
  const bad = ['', '{"owner":', 'null', '3', '[]', '{}', JSON.stringify({ owner }), JSON.stringify({ dirs: [] }), JSON.stringify({ owner, dirs: [1] }), JSON.stringify({ owner, dirs: 'x' }), JSON.stringify({ owner: { ...owner, started: 'x' }, dirs: [] })]
  bad.forEach((text, i) => writeFileSync(join(place, `fontlab-e2e-${i}.json`), text))
  expect(clearLeftovers(place).sort()).toEqual(bad.map((_, i) => `the record of an earlier run cannot be used, so nothing of it is touched: ${join(place, `fontlab-e2e-${i}.json`)}`).sort())
  expect(readdirSync(place)).toHaveLength(bad.length)
  if (process.platform === 'win32') return
  const { record, child } = await run()
  writeFileSync(join(place, 'fontlab-e2e-99.json'), readFileSync(record))
  expect(clearLeftovers(place)).toHaveLength(bad.length + 1)
  expect([await gone(child), readdirSync(place).length]).toEqual([true, bad.length])
})

unix('a program started before the run is not of the run', async () => {
  const { place, child, record } = await run(), was = JSON.parse(readFileSync(record, 'utf8'))
  writeFileSync(record, JSON.stringify({ ...was, owner: { ...was.owner, started: 'Fri Jan  1 00:00:00 2100' } }))
  clearLeftovers(place)
  expect(alive(child)).toBe(true)
})

unix('a folder that no run makes is never erased, whatever a record says', async () => {
  const { place, dir, record } = await run(), other = mkdtempSync(join(tmpdir(), 'fontlab-other-'))
  places.push(other)
  const was = JSON.parse(readFileSync(record, 'utf8'))
  writeFileSync(record, JSON.stringify({ ...was, dirs: [other, `${dir}/../${other.split('/').at(-1)}`, `${place}/fontlab-audit-abcdef`, tmpdir()] }))
  clearLeftovers(place)
  expect([existsSync(other), existsSync(place)]).toEqual([true, true])
})
