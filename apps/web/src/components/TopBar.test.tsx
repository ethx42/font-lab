import { afterEach, expect, test } from 'bun:test'
import { createElement } from 'react'
import { newProject } from '@lab/engine'
import { fieldOf, onScreen } from '../lib/dom.fixture'
import { compileNow } from '../lib/preview'
import { useStore } from '../lib/store'
import { CompileStatus } from './TopBar'

const S = useStore, was = S.getState(), real = globalThis.fetch, had = { FontFace: globalThis.FontFace, document: globalThis.document }
afterEach(() => { S.setState(was, true); Object.assign(globalThis, { fetch: real, ...had }) })
const why = 'No hay vista previa: las funciones OpenType no compilan: el compilador dice «Expected ;». Corrige su código.'
const said = () => S.getState().toasts.map((t) => [t.tone, t.text])
const compile = async (answer: () => Response) => {
  Object.assign(globalThis, { fetch: async () => answer() })
  compileNow()
  for (let i = 0; i < 200 && S.getState().preview.status === 'compiling'; i++) await Bun.sleep(2)
}
const refusal = (error = why, status = 400) => () => Response.json({ error, code: 'features-broken', data: {} }, { status })

test('why there is no preview is said once in the row of messages, stays in the bar, and goes when there is one', async () => {
  S.setState({ server: 'online', booted: true, toasts: [], project: newProject('a', 'Alfa') })
  await compile(refusal())
  expect([S.getState().preview.status, S.getState().preview.error, said()]).toEqual(['error', why, [['error', why]]])
  // each edit compiles again: the same reason is not said again once it was dismissed
  S.setState({ toasts: [] })
  await compile(refusal())
  expect(said()).toEqual([])
  // pressed in the bar, it is
  await onScreen(createElement(CompileStatus), async (all) => {
    const button = all.all('BUTTON')[0]!
    expect([button.textContent, button.attributes.title]).toEqual(['Error de compilación', why])
    await fieldOf(() => button).click()
  })
  expect(said()).toEqual([['error', why]])
  await compile(refusal('No hay vista previa: otra cosa.'))
  expect(said()).toEqual([['error', 'No hay vista previa: otra cosa.']])
  Object.assign(globalThis, { FontFace: class { load = async () => {} }, document: { fonts: { add() {}, delete() {} }, documentElement: { style: { setProperty() {} } } } })
  await compile(() => new Response(new Uint8Array(4)))
  expect([S.getState().preview.status, S.getState().preview.error, said()]).toEqual(['ready', undefined, []])
})

test('a failure that has no words for the designer is not put in the row', async () => {
  S.setState({ server: 'online', booted: true, toasts: [], project: newProject('a', 'Alfa') })
  await compile(() => Response.json({ error: 'Internal server error (see the server log)' }, { status: 500 }))
  await compile(() => new Response('Bad gateway', { status: 502 }))
  expect([S.getState().preview.status, S.getState().preview.error, said()]).toEqual(['error', 'Bad gateway', []])
})
