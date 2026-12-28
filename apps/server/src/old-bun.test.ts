/** The lab runs on the Bun of `packageManager`; on an older one it starts all the same, and says what to do. */
import { expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packageManager } from '../../../package.json'
import { oldBun, REPO } from './config'

test('only an older Bun is told, by its number and not by its letters', () => {
  expect(oldBun('1.3.10', '1.5.0')).toBe('[font-lab] Tu Bun es el 1.3.10 y el laboratorio necesita el 1.5.0 o uno posterior: con el tuyo puede dar resultados equivocados. Ejecuta «bun upgrade» y vuelve a arrancar el laboratorio.')
  expect(['1.5.0', '1.5.1', '1.10.0', '2.0.0'].map((has) => oldBun(has, '1.5.0'))).toEqual([undefined, undefined, undefined, undefined])
  expect(oldBun('1.9.9', '1.10.0')).toBeString()
  // the setup action of CI and people's tools read the same field
  expect(packageManager).toMatch(/^bun@\d+\.\d+\.\d+$/)
})

/** What the lab writes when it starts, asked of package.json for a Bun that is `wants`. */
const start = async (wants: string) => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-bun-')), asks = join(root, 'asks.ts')
  await Bun.write(asks, `import { mock } from 'bun:test'\nmock.module(${JSON.stringify(join(REPO, 'package.json'))}, () => ({ packageManager: 'bun@${wants}' }))\n`)
  const server = Bun.spawn([process.execPath, '--no-env-file', '--preload', asks, join(import.meta.dir, 'index.ts')], { env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', PORT: '0', FONTLAB_PROJECTS_DIR: join(root, 'projects') }, stdout: 'pipe', stderr: 'pipe' })
  try {
    const started = new TextDecoder().decode((await server.stdout.getReader().read()).value)
    server.kill()
    return { started, said: (await new Response(server.stderr).text()).split('\n').filter((line) => line.includes('Bun')) }
  } finally {
    server.kill()
    await server.exited
    await rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  }
}
test('a lab on an older Bun starts, and says so in one line', async () => {
  const { started, said } = await start('99.0.0')
  expect(started).toContain('Font Lab server on')
  expect(said).toEqual([oldBun(Bun.version, '99.0.0')!])
}, 30_000)
test('a lab on the Bun it asks for says nothing about it', async () => {
  const { started, said } = await start(Bun.version)
  expect(started).toContain('Font Lab server on')
  expect(said).toEqual([])
}, 30_000)
