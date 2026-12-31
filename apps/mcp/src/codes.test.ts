import { expect, spyOn, test } from 'bun:test'
import { join } from 'node:path'
import { disk } from '../../server/src/disk'
import { startLab, startMcp } from './mcp.fixture'

test('an agent, and its program, are told what happened and whether the same call can help', async () => {
  const quiet = spyOn(console, 'error').mockImplementation(() => {}), real = { ...disk }, refusal = (code: string) => Object.assign(new Error(`${code}: /a/path`), { code })
  const lab = await startLab(), mcp = await startMcp(lab.url)
  try {
    const kern = () => mcp.call('set_kerning', { pairs: { 'n o': -5 }, rationale: 'x' })
    disk.open = async () => { throw refusal('ENOSPC') }
    const full = await kern(), error = 'No se guardó: el disco está lleno. Libera espacio y vuelve a intentarlo.'
    expect(full).toEqual({ isError: true, images: 0, text: expect.stringMatching(/^\[project demo\] No se guardó: el disco está lleno\..*\n\(disk-full\) Do not just make the same call again: tell the designer first\.$/), failure: { error, code: 'disk-full', again: false } })
    expect((await mcp.call('create_project', { family: 'Otra', start: 'neutra' })).failure).toEqual({ error, code: 'disk-full', again: false })
    Object.assign(disk, real)
    disk.read = async () => { throw refusal('EIO') }
    expect(await kern()).toMatchObject({ isError: true, text: expect.stringMatching(/\n\(unreadable\) Nothing was changed\. The same call may work if you make it again\.$/), failure: { code: 'unreadable', again: true } })
    Object.assign(disk, real)
    expect(await mcp.call('set_kerning', { project: 'nadie', pairs: { 'n o': -5 }, rationale: 'x' })).not.toHaveProperty('failure')
  } finally {
    Object.assign(disk, real)
    quiet.mockRestore()
    await mcp.stop()
    await lab.stop()
    await lab.remove()
  }
}, 60_000)

test('a release that is blocked gives its reason as data beside the same words, and no advice to call again', async () => {
  const lab = await startLab(), mcp = await startMcp(lab.url)
  try {
    const file = Bun.file(join(lab.root, 'demo', 'project.json'))
    await Bun.write(file, JSON.stringify({ ...(await file.json()), blank: { kept: [] } }))
    const error = 'Release bloqueado: el lienzo está vacío. Dibuja al menos una letra.'
    for (const tool of ['build_release', 'run_qa']) expect(await mcp.call(tool)).toEqual({ isError: true, images: 0, text: `[project demo] ${error}`, failure: { error, code: 'canvas-empty', data: {} } })
    // a refusal without a code is as it was
    expect(await mcp.call('set_kerning', { project: 'nadie', pairs: { 'n o': -5 }, rationale: 'x' })).not.toHaveProperty('failure')
  } finally { await mcp.stop(); await lab.stop(); await lab.remove() }
}, 60_000)

test('a drawing that fails says why too, beside the list and the ones that were made', async () => {
  const lab = await startLab(), why = { error: 'No ahora.', code: 'busy', again: true }
  // only one of them is refused
  const door = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (req) => { const { pathname, search } = new URL(req.url); return pathname.endsWith('/neutra/render.png') ? Response.json(why, { status: 503 }) : fetch(`${lab.url}${pathname}${search}`) } })
  const mcp = await startMcp(`http://127.0.0.1:${door.port}`)
  try {
    const starts = (await (await fetch(`${lab.url}/api/starts`)).json()) as { id: string }[], other = starts.find((s) => s.id !== 'neutra')!.id
    const out = await mcp.call('list_starts', { draw: ['neutra', other] })
    expect(out).toEqual({ isError: false, images: 1, text: expect.stringMatching(/\nCould not draw: neutra\nNo ahora\.\n\(busy\) Nothing was changed\. The same call may work if you make it again\.$/), meta: { 'font-lab/failed': [{ id: 'neutra', ...why }] } })
    expect(out.text).toContain(other)
  } finally { await mcp.stop(); await door.stop(true); await lab.stop(); await lab.remove() }
}, 60_000)
