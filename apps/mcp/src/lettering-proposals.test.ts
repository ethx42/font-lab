import { afterAll, beforeAll, expect, test } from 'bun:test'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { startLab, startMcp } from './mcp.fixture'

let lab: Awaited<ReturnType<typeof startLab>>, mcp: Awaited<ReturnType<typeof startMcp>>
const post = async (path: string, method = 'POST', json: object = {}) => (await fetch(`${lab.url}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })).status
const compose = async (style: object, more: object = {}, name = 'nasqa') => {
  const r = await mcp.call('compose_lettering', { name, patch: { style, ...more }, title: `Style ${Object.keys(style)}` })
  return { ...r, id: r.text.match(/demo~L\w+/)![0] }
}
/** The designer saves the piece by hand. */
const save = async (style: object) => {
  const piece = await (await fetch(`${lab.url}/api/projects/demo/lettering/nasqa`)).json()
  expect(await post('/api/projects/demo/lettering/nasqa', 'PUT', { composition: { ...piece, style: { ...piece.style, ...style } } })).toBe(200)
}
beforeAll(async () => {
  lab = await startLab()
  mcp = await startMcp(lab.url)
})
afterAll(async () => {
  await mcp.stop()
  await lab.stop()
  await lab.remove()
})

test('an agent sees the proposals for a piece, which are out of date, and looks at one', async () => {
  expect((await mcp.call('list_proposals')).text).toBe('No proposals.')
  const born = await compose({ grow: 0.2 }, { text: 'ns' }), line = `${born.id} [open] agent:test: Style grow · lettering piece "nasqa", made as a new piece, not saved yet`
  expect((await mcp.call('list_proposals')).text).toBe(line)
  expect((await mcp.call('list_proposals', { status: 'accepted' })).text).toBe('No proposals.')
  expect(JSON.parse((await mcp.call('get_project')).text)).toMatchObject({ openProposals: 0, openLetteringProposals: 1 })
  expect(await post(`/api/lettering-proposals/${born.id}/accept`)).toBe(200)

  const { id } = await compose({ chaos: 0.4 })
  expect((await mcp.call('list_proposals', { status: 'open' })).text).toBe(`${id} [open] agent:test: Style chaos · lettering piece "nasqa", made on rev 1, now at rev 1`)
  await save({ drip: 0.8 })
  const [note, stale] = (await mcp.call('list_proposals', { status: 'open' })).text.split('\n')
  expect(stale).toBe(`${id} [open] agent:test: Style chaos · lettering piece "nasqa", made on rev 1, now at rev 2: out of date`)
  expect(note).toMatch(/^Out of date: .*accepting it would undo what was saved since\. If it is yours, propose the change again and say which one it replaces; if not, tell the designer\.$/)

  expect(await mcp.call('render_lettering', { proposalId: id })).toMatchObject({ isError: false, images: 1 })
  // the way an agent looks at the others: the refusal says how to look at this one
  for (const wrong of ['render_specimen', 'run_checks']) expect(await mcp.call(wrong, { proposalId: id })).toEqual({ isError: true, images: 0, text: `[project demo] proposal ${id} is for the lettering piece "nasqa": look at it with render_lettering {"proposalId": "${id}"}` })
  expect(await post(`/api/lettering-proposals/${id}/reject`)).toBe(200)
}, 60_000)

test('two proposals for one piece: each answer and the list say that they do not add up', async () => {
  const one = await compose({ chaos: 0.41 }, { text: 'si' }, 'siempre'), two = await compose({ grow: 0.99 }, { text: 'si' }, 'siempre')
  expect(one.text).not.toContain('Also open')
  expect(two.text).toContain(`Also open for this piece: ${one.id}. This one does not include their changes`)
  const list = (await mcp.call('list_proposals', { status: 'open' })).text
  expect(list).toContain('Several open for the same piece (siempre)')
  expect(list).not.toContain(': out of date')
  expect(await post(`/api/lettering-proposals/${one.id}/accept`)).toBe(200)
  expect((await mcp.call('list_proposals', { status: 'open' })).text).toMatch(/^Out of date: .*\ndemo~L\w+ \[open\] .*made as a new piece, now at rev 1: out of date$/)
}, 60_000)

test('an answer names three of the others and counts the rest', async () => {
  const ids: string[] = []
  for (const chaos of [0.1, 0.2, 0.3, 0.4]) ids.push((await compose({ chaos }, { text: 'no' }, 'corta')).id)
  expect((await compose({ chaos: 0.5 }, { text: 'no' }, 'corta')).text).toContain(`Also open for this piece: ${ids.slice(1).join(', ')} and 1 more. This`)
}, 60_000)

test('an answer does not call open what the designer has already decided', async () => {
  const gone = (await compose({ chaos: 0.1 }, { text: 'no' }, 'resuelta')).id, open = (await compose({ chaos: 0.2 }, { text: 'no' }, 'resuelta')).id
  expect(await post(`/api/lettering-proposals/${gone}/reject`)).toBe(200)
  expect((await compose({ chaos: 0.3 }, { text: 'no' }, 'resuelta')).text).toContain(`Also open for this piece: ${open}. This`)
}, 60_000)

test('one made on another revision than the piece has is out of date, whichever is newer, and does not count as one more to choose from', async () => {
  const path = join(lab.root, 'demo/lettering/vieja.json'), open = async () => (await mcp.call('list_proposals', { status: 'open' })).text.split('\n').filter((l) => l.includes('"vieja"') || l.includes('(')), piece = newComposition('vieja', 'ns')
  await compose({ chaos: 0.1 }, { text: 'ns' }, 'vieja')
  await Bun.write(path, JSON.stringify({ ...piece, rev: 5 }))
  const { id } = await compose({ chaos: 0.2 }, {}, 'vieja')
  expect((await mcp.call('list_proposals', { status: 'open' })).text).not.toMatch(/Several open .*vieja/)
  // an older file put back by hand
  await Bun.write(path, JSON.stringify({ ...piece, rev: 2 }))
  expect((await open()).find((l) => l.startsWith(id))).toEndWith('made on rev 5, now at rev 2: out of date')
  await Bun.write(path, '{"broken"')
  expect((await open()).find((l) => l.startsWith(id))).toEndWith('made on rev 5')
}, 60_000)

test('a piece that somebody took away is not called unsaved, nor saved since', async () => {
  const own = await startLab(), alone = await startMcp(own.url)
  try {
    const path = join(own.root, 'demo/lettering/ida.json')
    await alone.call('compose_lettering', { name: 'ida', patch: { text: 'ns' }, title: 'Uno' })
    await Bun.write(path, JSON.stringify({ ...newComposition('ida', 'ns'), rev: 3 }))
    await alone.call('compose_lettering', { name: 'ida', patch: { style: { chaos: 0.2 } }, title: 'Dos' })
    await rm(path)
    const [one, two, ...rest] = (await alone.call('list_proposals')).text.split('\n')
    expect([one, two, rest]).toEqual([expect.stringMatching(/Uno · lettering piece "ida", made as a new piece, not saved yet$/), expect.stringMatching(/Dos · lettering piece "ida", made on rev 3, the piece is not there now$/), []])
  } finally {
    await alone.stop()
    await own.stop()
    await own.remove()
  }
}, 60_000)

test('the tools that propose on a piece say that a proposal holds all of it', async () => {
  const tools = await mcp.tools(), about = (name: string) => tools.find((t) => t.name === name)!.description
  for (const name of ['compose_lettering', 'reroll_letter']) expect(about(name)).toMatch(/holds the whole piece/)
  expect(about('list_proposals')).toMatch(/lettering pieces/)
})
