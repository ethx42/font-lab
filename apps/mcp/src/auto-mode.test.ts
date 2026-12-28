import { afterAll, beforeAll, expect, test } from 'bun:test'
import { startLab, startMcp } from './mcp.fixture'

const labs: Awaited<ReturnType<typeof startLab>>[] = [], servers: Awaited<ReturnType<typeof startMcp>>[] = []
const open = async (allowAuto: boolean) => {
  const lab = await startLab({ allowAuto })
  labs.push(lab)
  const mcp = await startMcp(lab.url, { FONTLAB_MODE: 'auto' })
  servers.push(mcp)
  return { lab, mcp }
}
let off: Awaited<ReturnType<typeof open>>, on: typeof off
beforeAll(async () => { off = await open(false); on = await open(true) }, 60_000)
afterAll(async () => {
  for (const s of servers) await s.stop()
  for (const lab of labs) { await lab.stop(); await lab.remove() }
})
const brief = { brief: { purpose: 'agente' }, rationale: 'x' }, piece = { name: 'nasqa', patch: { text: 'ns' } }
const NOTHING = /^Nothing was applied: auto mode is off in this lab/

test('a harness in auto mode, on a lab that does not allow it, leaves proposals and is told so', async () => {
  const { lab, mcp } = off, font = await mcp.call('set_brief', brief), lettering = await mcp.call('compose_lettering', piece)
  for (const r of [font, lettering]) expect(r).toMatchObject({ isError: false, text: expect.stringMatching(NOTHING) })
  expect([(await lab.store.get('demo')).rev, (await lab.store.proposals('demo')).length]).toEqual([0, 1])
  expect((await mcp.call('list_lettering')).text).toBe('No lettering compositions yet.')
  expect((await mcp.call('list_proposals')).text.match(/\[open\]/g)).toHaveLength(2)
}, 30_000)

test('on a lab that allows it, the same calls apply', async () => {
  const { lab, mcp } = on
  expect((await mcp.call('set_brief', brief)).text).toStartWith('Applied as rev 1 ')
  expect((await mcp.call('compose_lettering', piece)).text).toStartWith('Saved "nasqa" as rev 1 ')
  expect([(await lab.store.get('demo')).rev, (await lab.store.proposals('demo')).length]).toEqual([1, 0])
}, 30_000)

test('what it reads before a call promises no more than the lab does', async () => {
  const tools = await off.mcp.tools(), said = (name: string) => tools.find((t) => t.name === name)!.description
  expect(said('set_brief')).toEndWith('(applies immediately if the lab allows auto mode; if not, creates a proposal for the designer)')
  expect(said('draw_glyph')).toEndWith('(always a proposal for the designer)')
  expect(off.mcp.instructions).toContain('when the lab allows auto mode; when it does not, they create proposals')
})
