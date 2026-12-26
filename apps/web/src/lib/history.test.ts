/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { act, createElement } from 'react'
import { useGlobalKeys } from '../App'
import { CommandPalette } from '../components/CommandPalette'
import { TopBar } from '../components/TopBar'
import { Criadero } from '../modes/Criadero'
import { advanceLitter, applyCriadero, clearPicks, openCriadero, pick, useCriadero, type Kind } from './criadero'
import { letteringKind } from './criadero-lettering'
import { type Fake, fieldOf, onScreen, toWindow, withActive } from './dom.fixture'
import { useLettering } from './lettering'
import { useStore } from './store'

const S = useStore.getState, L = useLettering.getState, was = { font: S(), piece: L() }
beforeEach(() => useStore.setState({ project: newProject('espina', 'Espina'), past: [], future: [], toasts: [], mode: 'tester', target: 'regular', server: 'offline' }))
afterEach(() => (useStore.setState(was.font, true), useLettering.setState(was.piece, true)))

const said = () => S().toasts.map((t) => t.text)
const press = (more: object = {}) => toWindow('keydown', { key: 'z', ctrlKey: true, ...more })
const Keys = () => (useGlobalKeys(), createElement('div', null, createElement(TopBar), createElement(CommandPalette)))
const onKeys = (then: (screen: Fake) => Promise<void>) => withActive((is) => onScreen(createElement(Keys), async (screen) => (is({ tagName: 'BODY' }), await then(screen))))
/** A command of the palette, by what is typed in it. */
const run = async (screen: Fake, word: string) => {
  await act(async () => S().set({ paletteOpen: true }))
  const field = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.role === 'combobox')!)
  await field.put(word)
  await field.key('Enter')
}
const button = (screen: Fake, name: string) => fieldOf(() => screen.all('BUTTON').find((n) => n.attributes['aria-label'] === name)!)

test('undo and redo say what they did, one message at a time', () =>
  onKeys(async (screen) => {
    const xh = S().project.masters[0].params.xHeight
    await act(async () => { S().setParam('xHeight', 560); S().setParam('ascender', 760) })
    S().toast({ text: 'Otra cosa.' })
    await press()
    expect(said()).toEqual(['Otra cosa.', expect.stringMatching(/^Se deshizo: Ascendentes → 760 \(.+\)\.$/)])
    await press()
    expect([said(), S().project.masters[0].params.xHeight]).toEqual([['Otra cosa.', expect.stringMatching(/^Se deshizo: Altura de x → 560 \(.+\)\.$/)], xh])
    // nothing left: nothing to say, and what was said stays
    const { toasts } = S()
    await press()
    expect(S().toasts).toBe(toasts)
    await press({ shiftKey: true })
    expect(said()[1]).toMatch(/^Se rehízo: Altura de x → 560/)
    await press({ key: 'y' })
    expect(said()).toEqual(['Otra cosa.', expect.stringMatching(/^Se rehízo: Ascendentes/)])
    // also from the buttons, which stop telling it once they are pressed, and from the palette
    await button(screen, 'Deshacer').click()
    expect(said()[1]).toMatch(/^Se deshizo: Ascendentes/)
    await button(screen, 'Rehacer').click()
    expect(said()[1]).toMatch(/^Se rehízo: Ascendentes/)
    for (const [word, what] of [['deshacer', 'Se deshizo'], ['rehacer', 'Se rehízo']]) {
      await run(screen, word)
      expect(said()).toEqual(['Otra cosa.', expect.stringMatching(new RegExp(`^${what}: Ascendentes`))])
    }
  }))

test('in Composición they say the step of the piece', () =>
  onKeys(async () => {
    const comp = newComposition('rotulo', 'nasqa', { seed: 7, finish: { kind: 'mono' } })
    await act(async () => { S().setParam('xHeight', 560); useLettering.setState({ projectId: 'espina', comp, past: [], future: [], composeWith: null }); S().setMode('lettering') })
    const { project } = S()
    await press()
    expect(said()).toEqual([])
    await act(async () => L().edit('Texto', (c) => ({ ...c, text: 'sol' })))
    await press()
    expect([said(), L().comp!.text, S().project]).toEqual([['Se deshizo: Texto.'], 'nasqa', project])
    await press({ shiftKey: true })
    expect([said(), L().comp!.text]).toEqual([['Se rehízo: Texto.'], 'sol'])
    // a drag under way is ended by redo: that is not a step brought back
    await press()
    await act(async () => L().edit('Tinta', (c) => ({ ...c, finish: { ...c.finish, ink: '#ff0000' } }), { transient: true }))
    await press({ shiftKey: true })
    expect([said(), L().past.length, L().comp!.text]).toEqual([['Se deshizo: Texto.'], 1, 'nasqa'])
  }))

test('a way back offered by another message is told once', () => {
  S().setParam('xHeight', 560)
  S().toast({ text: 'Cambio hecho.', action: { label: 'Deshacer', run: () => void S().undo() } })
  S().toasts[0].action!.run()
  expect([said(), S().past.length]).toEqual([['Cambio hecho.'], 0])
})

test('dismissing a message that is not there changes nothing, so no reader of the list hears of it', () => {
  S().toast({ text: 'Cambio hecho.' })
  const { toasts } = S()
  let heard = 0
  const off = useStore.subscribe(() => heard++)
  try { S().dismissToast(toasts[0]!.id + 1) } finally { off() }
  expect([S().toasts === toasts, heard]).toEqual([true, 0])
})

test('dismissing a message removes it and only it', () => {
  for (const text of ['Uno.', 'Dos.', 'Tres.']) S().toast({ text })
  const [one, two, three] = S().toasts
  S().dismissToast(two!.id)
  expect(S().toasts).toEqual([one!, three!])
})

/** The Criadero of the open piece, with the keys of the lab behind, once a child is applied and the session goes on from it. */
const inCriadero = (then: (child: string) => Promise<void>) =>
  withActive(async (is) => {
    is({ tagName: 'BODY' })
    const comp = newComposition('rotulo', 'nasqa', { seed: 7, source: { kind: 'organic' } })
    // drawn here and not by workers
    const kind = () => { const k = letteringKind(L().comp!) as Kind<unknown>; return { ...k, prepare: undefined, measure: undefined, breed: { ...k.breed, describe: undefined, accept: undefined } } }
    const Screen = () => (useGlobalKeys(), createElement(Criadero, { kind: useCriadero((s) => s.kind)! }))
    useStore.setState({ mode: 'lettering', toasts: [] })
    useLettering.setState({ projectId: 'espina', comp, past: [], future: [], composeWith: null })
    try {
      openCriadero(kind())
      while (advanceLitter());
      // a session of this piece is found as it was left
      clearPicks()
      pick(1)
      applyCriadero()
      openCriadero(kind())
      await onScreen(createElement(Screen), () => then(L().past.at(-1)!.label))
    } finally { useCriadero.setState({ open: null, kind: null, root: '', gens: [], at: 0 }) }
  })

test('in the Criadero they say the child taken back; going back a generation says nothing', () =>
  inCriadero(async (child) => {
    await press()
    expect([child, said(), L().comp!.seed, L().past]).toEqual(['Criadero G0 #2', ['Criadero G0 #2: aplicada a la pieza.', 'Se deshizo: Criadero G0 #2.'], 7, []])
    const { toasts } = S()
    await press()
    expect(S().toasts).toBe(toasts)
  }))

test('a child that cannot be taken back is not said to be', () =>
  inCriadero(async () => {
    await act(async () => L().edit('Texto', (c) => ({ ...c, text: 'sol' })))
    await press()
    expect([said().slice(1), L().comp!.text]).toEqual([[expect.stringMatching(/^La pieza cambió después de aplicar «Criadero G0 #2»/)], 'sol'])
  }))

test('nor is it told twice when its own message takes it back', () =>
  inCriadero(async (child) => {
    await act(async () => S().toasts[0]!.action!.run())
    expect([said(), L().comp!.seed]).toEqual([[`${child}: aplicada a la pieza.`], 7])
  }))
