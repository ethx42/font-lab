/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { act, createElement } from 'react'
import { api } from '../lib/api'
import { fieldOf, onScreen } from '../lib/dom.fixture'
import { useStore } from '../lib/store'
import { AgentPanel } from './AgentPanel'

const real = { ...api }, was = useStore.getState()
afterEach(() => { Object.assign(api, real); useStore.setState(was, true) })

test('«Autónomo» says in view what it does in this lab, asked again each time it is chosen', async () => {
  let auto: boolean | undefined
  Object.assign(api, { agentStatus: async () => ({ available: true, auto, roles: [] }) })
  useStore.setState({ server: 'online', readOnly: false, agentOpen: true })
  await onScreen(createElement(AgentPanel), async (all) => {
    const button = (name: string) => all.all('BUTTON').find((b) => b.textContent === name)!, press = (name: string) => fieldOf(() => button(name)).click()
    const says = () => all.all('P').filter((p) => p.attributes.role === 'status').map((p) => p.textContent)
    await act(async () => {})
    expect(says()).toEqual([])
    for (const [allowed, text] of [[false, /^En este laboratorio los agentes no aplican cambios: dejan propuestas.*FONTLAB_ALLOW_AUTO=1\.$/], [true, /^Aplica los cambios directamente, .*siguen siendo propuestas\.$/], [undefined, /si este laboratorio lo permite\. Si no, deja propuestas\.$/]] as const) {
      auto = allowed
      await press('Proponer')
      await press('Autónomo')
      expect(says()).toEqual([expect.stringMatching(text)])
      expect(button('Autónomo').attributes.title).toBe(says()[0]!)
    }
  })
})
