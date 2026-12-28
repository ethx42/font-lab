import { afterAll, beforeAll, expect, test } from 'bun:test'
import { startLab, startMcp } from './mcp.fixture'

let lab: Awaited<ReturnType<typeof startLab>>
const servers: Awaited<ReturnType<typeof startMcp>>[] = []
const connect = async (env?: Record<string, string>) => {
  const mcp = await startMcp(lab.url, env)
  servers.push(mcp)
  return mcp
}
beforeAll(async () => {
  lab = await startLab({ allowAuto: true })
})
afterAll(async () => {
  await Promise.all(servers.map((s) => s.stop()))
  await lab.stop()
  await lab.remove()
})

/** Every file of the lab with its content. */
const disk = async () => {
  const files = [...new Bun.Glob('**/*').scanSync({ cwd: lab.root, dot: true })].sort()
  return Object.fromEntries(await Promise.all(files.map(async (f) => [f, Bun.hash(await Bun.file(`${lab.root}/${f}`).bytes()).toString(16)])))
}

/** One call per tool that does not change the design. A new one needs its line here: without it the test below names it. */
const CALLS: Record<string, object> = {
  list_projects: {}, use_project: { project: 'demo' }, list_starts: { draw: ['neutra'] },
  get_project: {}, list_skins: {}, generate_variations: { n: 2 }, get_outline: { glyph: 'n' }, render_specimen: { text: 'nn' }, run_checks: {}, list_history: {}, list_proposals: {},
  list_lettering: {}, list_commissions: {}, render_lettering: { name: 'nasqa' },
  export_lettering: { name: 'nasqa' }, build_release: {},
}
/** It takes minutes, and writes its report beside the release. */
const NOT_CALLED = ['run_qa']

test('a tool says it only reads when it leaves every file as it was, and only then', async () => {
  const mcp = await connect(), auto = await connect({ FONTLAB_MODE: 'auto' })
  expect((await auto.call('compose_lettering', { name: 'nasqa', patch: { text: 'ns' } })).isError).toBe(false)
  const tools = await mcp.tools(), says: Record<string, boolean> = {}, does: Record<string, boolean> = {}
  for (const { name, annotations } of tools.filter((t) => t.annotations.readOnlyHint || t.name in CALLS)) {
    if (NOT_CALLED.includes(name)) continue
    expect(CALLS, `${name} needs a call in CALLS`).toHaveProperty(name)
    const before = await disk(), r = await mcp.call(name, CALLS[name])
    expect([name, r.isError, r.isError && r.text]).toEqual([name, false, false])
    says[name] = annotations.readOnlyHint
    does[name] = Bun.deepEquals(before, await disk())
  }
  expect(says).toEqual(does)
  expect(tools.find((t) => t.name === 'run_qa')!.annotations.readOnlyHint).toBe(false)
}, 120_000)

test('a proposal adds and a build replaces; in auto mode a change replaces too, unless it draws', async () => {
  const said = async (mode: string) => Object.fromEntries((await (await connect({ FONTLAB_MODE: mode })).tools()).filter((t) => !t.annotations.readOnlyHint).map((t) => [t.name, t.annotations.destructiveHint]))
  const propose = await said('propose'), auto = await said('auto')
  const where = (hints: Record<string, boolean>, destructive: boolean) => Object.keys(hints).filter((k) => hints[k] === destructive).sort()
  expect(where(propose, true)).toEqual(['build_release', 'export_lettering', 'run_qa'])
  expect(where(auto, false)).toEqual(['add_glyph', 'complete_alphabet', 'create_project', 'draw_glyph'])
  expect(Object.keys(auto).sort()).toEqual(Object.keys(propose).sort())
}, 30_000)

test('no tool says it reaches beyond the lab: a harness takes it that one does, unless it says not', async () => {
  const tools = await (await connect()).tools()
  expect(tools.filter((t) => t.annotations.openWorldHint !== false).map((t) => t.name)).toEqual([])
}, 30_000)
