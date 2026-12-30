import { afterEach, expect, test } from 'bun:test'
import { act, createElement } from 'react'
import { onScreen } from '../lib/dom.fixture'
import { useStore } from '../lib/store'
import { Banner } from './Chrome'

const was = useStore.getState()
afterEach(() => useStore.setState(was, true))

test('the warning of a lab that is away stays while it is asked again, and one that never was away has none', async () => {
  const server = (server: 'connecting' | 'online' | 'offline') => act(async () => useStore.setState({ server }))
  useStore.setState({ booted: true, server: 'connecting' })
  await onScreen(createElement(Banner), async (all) => {
    const up = () => all.all('DIV').filter((n) => n.attributes.class === 'banner offline').length, seen = [up()]
    for (const s of ['online', 'connecting', 'offline', 'connecting', 'offline', 'connecting', 'online', 'connecting'] as const) seen.push((await server(s), up()))
    expect(seen).toEqual([0, 0, 0, 1, 1, 1, 1, 0, 0])
  })
})

test('«Reintentar» is grey, and says why, while the lab is asked again', async () => {
  const server = (server: 'connecting' | 'offline') => act(async () => useStore.setState({ server }))
  useStore.setState({ booted: true, server: 'offline' })
  await onScreen(createElement(Banner), async (all) => {
    const button = () => { const b = all.all('BUTTON')[0]; return `${b?.hasAttribute('disabled') ? 'grey' : 'can be pressed'} ${b?.attributes.title ?? ''}`.trim() }
    expect(button()).toBe('can be pressed')
    await server('connecting')
    expect(button()).toBe('grey Conectando')
    await server('offline')
    expect(button()).toBe('can be pressed')
  })
})
