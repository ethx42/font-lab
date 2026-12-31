/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { completeFrom, newProject, outlineOf, placeAt, sameAt } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { act, createElement } from 'react'
import { useGlobalKeys } from '../App'
import { CommandPalette } from '../components/CommandPalette'
import { Complete, openComplete } from '../components/Complete'
import { Inspector } from '../components/Inspector'
import { TopBar } from '../components/TopBar'
import { Strip } from '../modes/glyph/Strip'
import { Tester } from '../modes/Tester'
import { Criadero } from '../modes/Criadero'
import { advanceLitter, applyCriadero, clearPicks, openCriadero, pick, useCriadero, type Kind } from './criadero'
import { letteringKind } from './criadero-lettering'
import { type Fake, fieldOf, onScreen, toWindow, withActive } from './dom.fixture'
import { useLettering } from './lettering'
import { nextStep, useNextStep } from './history'
import { masterAt } from './letter'
import { play, still, usePlay } from './play'
import { masterValue, useStore } from './store'
import { NO_STEPS } from './view'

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
  S().toast({ text: 'Cambio hecho.', action: { label: 'Deshacer', can: () => true, run: () => void S().undo() } })
  S().toasts[0].action!.run()
  expect([said(), S().past.length]).toEqual([['Cambio hecho.'], 0])
})

const View = () => (useGlobalKeys(), createElement('div', null, createElement(TopBar), createElement(Tester), createElement(CommandPalette)))
const named = (screen: Fake, name: string) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === name)!)
const slider = { tagName: 'INPUT', type: 'range', dataset: {} }, body = { tagName: 'BODY' }
const left = () => toWindow('focusout', {})
/** The Tester with a change of the typeface behind, as `xh` tells. */
const inTester = (run: (screen: Fake, is: (active: object) => void, xh: () => unknown) => Promise<void>) =>
  withActive((is) => onScreen(createElement(View), async (screen) => {
    const xh = () => masterValue(S().project, 'regular', 'xHeight'), first = xh()
    await act(async () => { useStore.setState({ location: { wght: 400 } }); S().setParam('xHeight', 560) })
    is(body)
    await run(screen, is, () => (xh() === first ? 'as it was' : xh()))
  }))
const FIELDS: [string, string, () => unknown, unknown][] = [
  ['Tamaño valor', '60', () => S().tester.size, 60],
  ['Interlínea valor', '1,5', () => S().tester.lineHeight, 1.5],
  ['Tracking valor', '-15', () => S().tester.tracking, -15],
  ['Peso valor', '700', () => S().location.wght, 700],
  ['Valor wght', '700', () => S().location.wght, 700],
  ['Texto de prueba', 'sol', () => S().tester.text, 'sol'],
]

for (const [name, typed, now, value] of FIELDS)
  for (const how of ['Enter', 'Tab'] as const)
    // Enter stays in the sample text, where the browser takes back the letters: it is left with a click
    test(`«${name}», left with ${how === 'Enter' && name === 'Texto de prueba' ? 'a click' : how}: undo gives back its value and never touches the typeface`, () =>
      inTester(async (screen, is, xh) => {
        const field = named(screen, name), first = now(), { project, past, serverRev, dirty } = S(), same = () => S().project === project && S().past === past && S().serverRev === serverRev && S().dirty === dirty
        await field.focus()
        for (let i = 1; i <= typed.length; i++) (await field.put(typed.slice(0, i)), await toWindow('keyup', { key: typed[i - 1] }))
        await (how === 'Enter' && name !== 'Texto de prueba' ? field.key('Enter') : field.blur())
        await left()
        is(how === 'Enter' ? body : slider)
        expect(now()).toEqual(value)
        await press()
        expect([now(), same(), said()]).toEqual([first, true, []])
        await press({ shiftKey: true })
        expect([now(), same()]).toEqual([value, true])
        await press()
        await press({ key: 'y' })
        expect([now(), same()]).toEqual([value, true])
        // spent, the next one is the typeface's, and says so
        await press()
        await press()
        expect([now(), xh(), said()]).toEqual([first, 'as it was', [expect.stringMatching(/^Se deshizo: Altura de x/)]])
      }))

test('each visit, each press of an arrow and each drag of a slider is a step; what changes nothing is none', () =>
  inTester(async (screen, is, xh) => {
    const size = named(screen, 'Tamaño valor'), track = named(screen, 'Tracking'), seen = () => [S().tester.size, S().tester.tracking]
    await size.focus()
    for (const typed of ['7', '70']) await size.put(typed)
    await size.key('Enter')
    await left()
    // held: many values, one step
    for (let i = 0; i < 5; i++) await size.key('ArrowUp')
    await toWindow('keyup', { key: 'ArrowUp' })
    await size.key('ArrowUp', {}, { shiftKey: true })
    await toWindow('keyup', { key: 'ArrowUp' })
    for (const value of ['5', '20']) await track.put(value)
    await toWindow('pointerup', {})
    for (const value of ['30', '40']) await track.put(value)
    await toWindow('pointerup', {})
    // typed and dropped, or typed back as it was
    for (const end of ['Escape', 'Enter']) (await size.put('9'), await size.put('90'), end === 'Enter' && (await size.put('85')), await size.key(end), await left())
    expect(seen()).toEqual([85, 40])
    const back = []
    for (let i = 0; i < 5; i++) (await press(), back.push(seen()))
    expect([back, xh()]).toEqual([[[85, 20], [85, 0], [75, 0], [70, 0], [96, 0]], 560])
    // forward again, until something else is changed
    await press({ shiftKey: true })
    expect(seen()).toEqual([70, 0])
    await track.put('5')
    await left()
    await press({ shiftKey: true })
    expect(seen()).toEqual([70, 5])
    // with the arrow still down and the field in hand, it is the lab's too
    await size.key('ArrowDown')
    is(size.active)
    await press()
    expect([seen(), xh()]).toEqual([[70, 5], 560])
  }))

test('steps go back and forward in order, and one of another value is its own', () =>
  inTester(async (screen, is, xh) => {
    const size = named(screen, 'Tamaño valor'), track = named(screen, 'Tracking'), seen = () => [S().tester.size, S().tester.tracking]
    // with nothing heard between them
    await size.put('60')
    await track.put('20')
    is(body)
    const all = [seen()]
    for (const shiftKey of [false, false, true, true, true]) (await press({ shiftKey }), all.push(seen()))
    expect([all, S().views.past.length, said()]).toEqual([[[60, 20], [60, 0], [96, 0], [60, 0], [60, 20], [60, 20]], 2, []])
    // a value brought back by hand, its visit still open, is nothing to take back
    await press()
    await press()
    await track.put('20')
    await track.put('0')
    await press()
    expect([seen(), xh()]).toEqual([[96, 0], 'as it was'])
  }))

test('a drag of the typeface under way comes first', () =>
  inTester(async (screen, _, xh) => {
    await named(screen, 'Tamaño valor').put('60')
    await left()
    await act(async () => S().setParam('xHeight', 550, true))
    await press()
    expect([S().tester.size, xh(), S().gestureStart]).toEqual([60, 560, null])
  }))

test('half typed, undo is the browser’s; what it leaves in the field is what counts', () =>
  inTester(async (screen, is, xh) => {
    const size = named(screen, 'Tamaño valor')
    await size.focus()
    await size.put('60')
    is(size.active)
    await press()
    expect([S().tester.size, xh()]).toEqual([60, 560])
    await browserUndo(size, '96')
    await size.key('Enter')
    await left()
    is(body)
    await press()
    expect([S().tester.size, xh()]).toEqual([96, 'as it was'])
  }))

/** The browser's undo in a field: the page hears that it is coming, then the field changes, then the window hears that it did. */
const browserUndo = async (field: ReturnType<typeof fieldOf>, value: string) => {
  await toWindow('beforeinput', { inputType: 'historyUndo' })
  await field.browserUndo(value)
  await toWindow('input', { inputType: 'historyUndo' })
}
/** The caret goes elsewhere in the field: by a key, and by a click or the end of a selection. */
const caret = async () => { await toWindow('keyup', { key: 'ArrowLeft' }); await toWindow('keyup', { key: 'Home' }); await toWindow('pointerup', {}) }
for (const [name, typed, now, value] of FIELDS) {
  test(`«${name}»: with the caret moved, it is still one visit, and one step`, () =>
    inTester(async (screen, is, xh) => {
      const field = named(screen, name), first = now()
      await field.focus()
      for (let i = 1; i <= typed.length; i++) {
        await field.put(typed.slice(0, i))
        is(field.active)
        await caret()
      }
      await field.blur()
      await left()
      is(body)
      expect([now(), S().views.past.length]).toEqual([value, 1])
      await press()
      expect([now(), xh(), S().views.past]).toEqual([first, 560, []])
    }))

  test(`«${name}», typed and put back by the browser’s undo: there is no step, no button names one, and it does not come back`, () =>
    inTester(async (screen, is, xh) => {
      const field = named(screen, name), undo = button(screen, 'Deshacer'), first = now(), shown = field.shown
      await field.focus()
      await field.put(typed)
      is(field.active)
      await caret()
      expect(undo.prop('title')).not.toMatch(/Altura de x/)
      await browserUndo(field, shown)
      expect([now(), undo.prop('title')]).toEqual([first, expect.stringMatching(/^Deshacer: Altura de x/)])
      await field.blur()
      await left()
      is(body)
      expect(S().views.past).toEqual([])
      await undo.click()
      expect([now(), xh(), said()]).toEqual([first, 'as it was', [expect.stringMatching(/^Se deshizo: Altura de x/)]])
      expect(undo.prop('disabled')).toBe(true)
    }))
}

for (const [name, one, two] of [['Texto de prueba', 'sol', 'sola'], ['Tamaño valor', '60', '70']] as const)
  test(`«${name}», typed in two visits and undone by the browser past the second: it does not come back either`, () =>
    inTester(async (screen, is, xh) => {
      const field = named(screen, name), first = S().tester, shown = field.shown
      for (const typed of [one, two]) (await field.focus(), await field.put(typed), typed === one && (await field.blur(), await left()))
      is(field.active)
      await browserUndo(field, one)
      await browserUndo(field, shown)
      await field.blur()
      await left()
      is(body)
      expect([S().tester, S().views.past]).toEqual([first, []])
      await press()
      expect([S().tester, xh()]).toEqual([first, 'as it was'])
    }))

/** What drops the steps of the view while the typeface stays the same one: someone else's save, the server's version, a restored one. */
const theirs = () => act(async () => { const p = S().project; S().replaceProject({ ...p }, 'Cambio remoto (agente)', { serverRev: 9 }) })
for (const [name, typed, now, value] of FIELDS)
  test(`«${name}», with someone else's save in the middle of the visit: the step still goes from arriving to leaving`, () =>
    inTester(async (screen, is) => {
      const field = named(screen, name), undo = button(screen, 'Deshacer'), first = now(), shown = field.shown
      const visit = async (then: () => Promise<unknown>) => { is(field.active); await field.focus(); await field.put(typed); is(field.active); await theirs(); await then(); await field.blur(); await left(); is(body) }
      // put back by the browser: none
      await visit(async () => {
        expect(undo.prop('title')).toMatch(/^Deshacer: Cambio remoto/)
        await caret()
        await browserUndo(field, shown)
        expect(undo.prop('title')).toMatch(/^Deshacer: Cambio remoto/)
      })
      expect([now(), S().views.past]).toEqual([first, []])
      // two saves, and it goes on: one, back to what there was on arriving
      const more = { 'Texto de prueba': 'sola', 'Tamaño valor': '61', 'Interlínea valor': '1,6', 'Tracking valor': '-16' }[name] ?? '701'
      await visit(async () => (await theirs(), await field.put(more)))
      expect([S().views.past.length, now() === value]).toEqual([1, false])
      await press()
      expect([now(), S().views.past]).toEqual([first, []])
      // left as it was at the save: nothing done since, so undo is of what came last
      await visit(async () => {})
      expect([now(), undo.prop('title')]).toEqual([value, expect.stringMatching(/^Deshacer: Cambio remoto/)])
      // and the next visit is its own
      await field.focus()
      await field.put(more)
      await field.blur()
      await left()
      await press()
      expect(now()).toEqual(value)
    }))

test('a visit already over when the typeface changed is not gone back into, nor does another value start where it did', () =>
  inTester(async (screen, is) => {
    const size = named(screen, 'Tamaño valor'), track = named(screen, 'Tracking valor')
    await size.put('60')
    await left()
    await theirs()
    await size.put('70')
    await theirs()
    // with nothing heard between them
    await track.put('20')
    is(body)
    await press()
    expect([S().tester.size, S().tester.tracking, S().views.past]).toEqual([70, 0, []])
    await size.put('80')
    await left()
    await theirs()
    await size.put('90')
    await left()
    await press()
    expect(S().tester.size).toBe(80)
  }))

test('what a visit began with is not kept for another typeface, mode, section or master, nor past a weight the lab moved', () =>
  inTester(async (screen, is) => {
    const size = named(screen, 'Tamaño valor')
    const gone: [string, () => void][] = [
      ['typeface', () => S().replaceProject({ ...S().project, id: `${S().project.id}o` }, 'Otra', { history: false })],
      ['mode', () => (S().setMode('glyph'), S().setMode('tester'))],
      ['section', () => (S().setTester({ section: 'paragraphs' }), S().setTester({ section: 'text' }))],
      ['master', () => S().set({ target: S().target === 'all' ? 'regular' : 'all' })],
      ['weight', () => useStore.setState({ location: { wght: S().location.wght! + 1 } })],
    ]
    for (const saved of [false, true]) for (const [what, run] of gone) {
      const typed = String(S().tester.size === 60 ? 70 : 60)
      await size.focus()
      await size.put(typed)
      is(size.active)
      if (saved) await theirs()
      await act(async () => run())
      expect([what, saved, S().views]).toEqual([what, saved, NO_STEPS])
      await size.put(`${+typed + 1}`)
      await size.blur()
      await left()
      is(body)
      await press()
      expect([what, saved, S().tester.size]).toEqual([what, saved, +typed])
    }
  }))

test('back in the text, the browser’s undo of what was typed the visit before takes that step away, and it does not come back', () =>
  inTester(async (screen, is, xh) => {
    const field = named(screen, 'Texto de prueba'), { text } = S().tester
    await field.focus()
    await field.put('sol')
    await field.blur()
    await left()
    await field.focus()
    is(field.active)
    await browserUndo(field, text)
    await field.blur()
    await left()
    is(body)
    expect([S().tester.text, S().views.past]).toEqual([text, []])
    await press()
    expect([S().tester.text, xh()]).toEqual([text, 'as it was'])
  }))

test('on a slider, Home, End and a page are a step each', () =>
  inTester(async (screen, is) => {
    const track = named(screen, 'Tracking')
    is(slider)
    for (const [key, to] of [['PageUp', '10'], ['End', '200'], ['Home', '-50'], ['ArrowRight', '-49']] as const) (await track.put(to), await toWindow('keyup', { key }))
    expect(S().views.past.length).toBe(4)
  }))

test('typed again in another visit, the text is another step', () =>
  inTester(async (screen, is) => {
    const field = named(screen, 'Texto de prueba')
    for (const typed of ['sol', 'sal']) {
      await field.focus()
      is(field.active)
      await toWindow('input', { inputType: 'insertText' })
      await field.put(typed)
      await field.blur()
      await left()
    }
    is(body)
    await press()
    expect(S().tester.text).toBe('sol')
  }))

test('the browser’s undo that jumps to a field nobody types in opens nothing there', () =>
  inTester(async (screen, is) => {
    const size = named(screen, 'Tamaño valor')
    await size.put('60')
    await size.key('Enter')
    await left()
    is(size.active)
    await toWindow('beforeinput', { inputType: 'historyUndo' })
    await size.key('ArrowUp')
    is(body)
    await press()
    expect(S().tester.size).toBe(60)
  }))

test('put back by hand in another visit it is a step, as any other value', () =>
  inTester(async (screen, is) => {
    const size = named(screen, 'Tamaño valor')
    for (const typed of ['60', '96']) (await size.focus(), await size.put(typed), await size.key('Enter'), await left())
    is(body)
    const back = [S().tester.size]
    for (let i = 0; i < 2; i++) (await press(), back.push(S().tester.size))
    expect(back).toEqual([96, 60, 96])
  }))

test('typing is announced too, and that opens no visit again: two visits to a field are two steps', () =>
  inTester(async (screen, is) => {
    const field = named(screen, 'Texto de prueba'), { text } = S().tester
    is(field.active)
    for (const typed of ['sol', 'mar']) {
      await field.focus()
      await toWindow('beforeinput', { inputType: 'insertText' })
      await field.put(typed)
      await field.blur()
      await left()
    }
    is(body)
    const back = [S().tester.text]
    for (let i = 0; i < 2; i++) (await press(), back.push(S().tester.text))
    expect(back).toEqual(['mar', 'sol', text])
  }))

test('a word composed with arrows among its syllables, and one pasted, are part of the visit', () =>
  inTester(async (screen, is) => {
    const field = named(screen, 'Texto de prueba'), { text } = S().tester
    await field.focus()
    await field.composing('に')
    is(field.active)
    await caret()
    await field.compose(['にほ'], '日本')
    await caret()
    await field.put('pegado')
    await field.blur()
    await left()
    is(body)
    expect([S().tester.text, S().views.past.length]).toEqual(['pegado', 1])
    await press()
    expect(S().tester.text).toBe(text)
  }))

test('an arrow after typing sets the number, and the next one is another step; so is each choice of a list', () =>
  inTester(async (screen, is) => {
    const size = named(screen, 'Tamaño valor'), list = fieldOf(() => screen.all('SELECT').find((n) => n.attributes['aria-label'] === 'Instancia')!)
    const arrow = async () => { await size.key('ArrowUp'); is(size.active); await toWindow('keyup', { key: 'ArrowUp' }) }
    await size.focus()
    await size.put('60')
    await arrow()
    await arrow()
    await size.blur()
    await left()
    is({ tagName: 'SELECT' })
    for (const to of ['Bold', 'Light']) (await list.put(to), await toWindow('keyup', { key: 'ArrowDown' }))
    const back = []
    for (let i = 0; i < 4; i++) (await press(), back.push([S().location.wght, S().tester.size]))
    expect(back).toEqual([[700, 62], [400, 62], [400, 61], [400, 96]])
  }))

test('the last hundred steps are kept', () =>
  inTester(async (screen, is, xh) => {
    const size = named(screen, 'Tamaño valor')
    for (let i = 0; i <= 100; i++) (await size.put(String(101 + i)), await size.key('Enter'), await left())
    is(body)
    expect([S().tester.size, S().views.past.length]).toEqual([201, 100])
    for (let i = 0; i < 100; i++) await press()
    // the first visit is out of reach: undo never goes from it to the start by a leap
    expect([S().tester.size, S().views.past, xh()]).toEqual([101, [], 560])
  }))

test('it ends with the next change of the typeface, and when what shows it goes: another mode, section, master or typeface, a weight nobody typed', () =>
  inTester(async (screen) => {
    const size = named(screen, 'Tamaño valor')
    const change: [string, () => void][] = [
      ['typeface change', () => S().setParam('xHeight', 550)],
      ['undo from a message', () => void S().undo()],
      ['mode', () => (S().setMode('glyph'), S().setMode('tester'))],
      ['section', () => S().setTester({ section: 'paragraphs' })],
      ['master', () => S().set({ target: 'all' })],
      ['typeface', () => S().set({ project: { ...S().project, id: 'otra' } })],
      ['weight', () => useStore.setState({ location: { wght: 500 } })],
    ]
    for (const [what, run] of change) {
      await size.put(String(60 + S().tester.size % 2 + 1))
      await size.key('Enter')
      await left()
      const { size: at } = S().tester
      expect([what, S().views.past.length]).toEqual([what, 1])
      await act(async () => run())
      expect([what, S().views.past.length, S().views.future.length, S().tester.size]).toEqual([what, 0, 0, at])
    }
    // a choice of how it is drawn, or of what to compare with, is not a value: it neither is a step nor ends one
    await size.put('64')
    await size.key('Enter')
    await left()
    const { project } = S()
    await act(async () => S().setTester({ missing: 'hide' }))
    await press()
    expect([S().tester.missing, S().tester.size === 64, S().project === project]).toEqual(['hide', false, true])
  }))

test('the buttons and the palette take back the same step as the keys, and name it', () =>
  inTester(async (screen, _, xh) => {
    const size = named(screen, 'Tamaño valor'), undo = button(screen, 'Deshacer'), redo = button(screen, 'Rehacer')
    await size.put('60')
    await size.key('Enter')
    await left()
    expect(undo.prop('title')).toMatch(/^Deshacer: Tamaño \(/)
    await undo.click()
    expect([S().tester.size, xh(), redo.prop('title')]).toEqual([96, 560, expect.stringMatching(/^Rehacer: Tamaño \(/)])
    expect(undo.prop('title')).toMatch(/^Deshacer: Altura de x/)
    await redo.click()
    expect(S().tester.size).toBe(60)
    // a weight chosen from the list of instances is the same value as one typed
    await fieldOf(() => screen.all('SELECT').find((n) => n.attributes['aria-label'] === 'Instancia')!).put('Bold')
    expect([S().location.wght, undo.prop('title')]).toEqual([700, expect.stringMatching(/^Deshacer: Weight \(/)])
    await undo.click()
    expect([S().location.wght, S().tester.size]).toEqual([400, 60])
    // going where one already is changes nothing: what was taken back can still come again
    await act(async () => S().setLocation({ wght: 400 }))
    await redo.click()
    expect(S().location.wght).toBe(700)
    await run(screen, 'ver instancia light')
    expect(S().location.wght).toBe(300)
    await run(screen, 'deshacer')
    expect(S().location.wght).toBe(700)
    // in Composición the last thing done is the piece's, also after choosing a weight there
    const comp = newComposition('rotulo', 'nasqa', { seed: 7, finish: { kind: 'mono' } })
    await act(async () => { S().setMode('lettering'); useLettering.setState({ projectId: 'espina', comp, past: [], future: [], composeWith: null }); L().edit('Texto', (c) => ({ ...c, text: 'sol' })) })
    await run(screen, 'ver instancia light')
    await press()
    expect([S().location.wght, L().comp!.text]).toEqual([300, 'nasqa'])
  }))

test('a weight chosen on the strip of a letter goes back too', () =>
  onScreen(createElement(() => (useGlobalKeys(), createElement(Strip))), async (screen) => {
    await act(async () => useStore.setState({ mode: 'glyph', location: { wght: 400 } }))
    await fieldOf(() => screen.all('BUTTON').find((n) => n.attributes.title === 'Ver en Bold')!).click()
    expect(S().location.wght).toBe(800)
    await withActive(async (is) => (is(body), await press()))
    expect(S().location.wght).toBe(400)
  }))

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

test('and so does the weight in which «Completar» is looked at', () =>
  withActive((is) => onScreen(createElement(() => (useGlobalKeys(), createElement(Complete))), async (screen) => {
    const project = newProject('lienzo'), drawn = { ...project, glyphEdits: Object.fromEntries(['n', 'o'].map((n) => [n, { drawing: outlineOf(project, n) }])) }
    const found = completeFrom(drawn, { rounds: 1 }), completion = { ...found, letters: found.letters.slice(0, 1) }, [one, two] = drawn.masters
    // the worker answers at once
    Object.assign(globalThis, { Worker: class { onmessage(_: object) {} postMessage() { this.onmessage({ data: { completion } }) } terminate() {} } })
    await act(async () => useStore.setState({ mode: 'glyphs', project: drawn, location: one!.location, past: [] }))
    await act(async () => openComplete())
    await fieldOf(() => screen.all('BUTTON').find((n) => n.textContent === two!.name)!).click()
    expect(S().location).toEqual(two!.location)
    // the dialog keeps its keys: undo is the lab's once it is closed
    await act(async () => (fieldOf(() => screen.all('DIALOG')[0]!).prop('onClose') as () => void)())
    is(body)
    await press()
    expect([S().location, S().project === drawn, said()]).toEqual([one!.location, true, []])
  })))

for (const [name, one, two, now, step] of [['Tamaño valor', '60', '72', () => S().tester.size, 'Tamaño'], ['Valor wght', '600', '700', () => S().location.wght, 'Weight']] as const)
  test(`Enter leaves «${name}», and that ends the visit: what is typed next is another step`, () =>
    inTester(async (screen, is) => {
      const field = named(screen, name), first = now()
      // the field as the browser hands it to its handler: left by it, the window hears that the keyboard went
      const enter = async () => {
        const box = { value: field.shown, tagName: 'INPUT', form: null, select() {}, blur: () => (is(body), void field.blur(), void left()) }
        await field.key('Enter', {}, { currentTarget: box, target: box })
      }
      for (const typed of [one, two]) {
        await field.focus()
        is(field.active)
        await field.put(typed)
        await enter()
      }
      const names: (string | undefined)[] = [], back: number[] = []
      for (let i = 0; i < 2; i++) (names.push(nextStep(S(), 'undo')), await press(), back.push(now()))
      expect([names, back]).toEqual([[step, step], [Number(one), first]])
    }))

test('B2 the palette names what it undoes, also when a number is settled as the palette takes the keyboard', () =>
  inTester(async (screen) => {
    const size = named(screen, 'Tamaño valor')
    await size.focus()
    await size.put('2')
    await act(async () => S().set({ paletteOpen: true }))
    await size.blur()
    await left()
    const undo = screen.all('DIV').find((n) => n.attributes.role === 'option' && n.textContent.includes('Deshacer'))!
    expect([nextStep(S(), 'undo'), undo.textContent.includes('Tamaño')]).toEqual(['Tamaño', true])
  }))

test('B3 two commands of the palette are two steps, in a browser that does not tell that its box went', () =>
  onKeys(async (screen) => {
    await act(async () => useStore.setState({ location: { wght: 400 } }))
    const back: number[] = []
    for (const name of ['ver instancia bold', 'ver instancia light']) await run(screen, name)
    for (let i = 0; i < 2; i++) (await press(), back.push(S().location.wght!))
    expect(back).toEqual([700, 400])
  }))

// A place with a name, an instance's or a master's, may leave an axis out: there it is at the axis's default, so going to it sets that axis too.
/** A second axis, `GROW` at 100, the person at 700 with it at 0, and one instance that names the weight only. */
const twoAxes = async (project = S().project) => {
  await act(async () => useStore.setState({ project: { ...project, axes: [...project.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 100, max: 100 }], instances: [{ name: 'Plain', location: { wght: 400 }, weightClass: 400 }] } }))
  await act(async () => useStore.setState({ location: { wght: 700, GROW: 0 } }))
}
const picker = (screen: Fake) => fieldOf(() => screen.all('SELECT').find((n) => n.attributes['aria-label'] === 'Instancia')!)

/** The dialog of «Completar» stays open until it is closed, also for the next test that renders it. */
const closeComplete = (screen: Fake) => act(async () => (fieldOf(() => screen.all('DIALOG')[0]!).prop('onClose') as () => void)())
for (const [from, go] of [
  ['the palette', (screen: Fake) => run(screen, 'ver instancia plain')],
  // picked from the top bar, the axis stayed where it was before the palette had the same fault
  ['the top bar’s picker', (screen: Fake) => picker(screen).put('Plain')],
] as const)
  test(`an instance that leaves an axis out, chosen from ${from}, puts that axis at its default, in one step`, () =>
    onKeys(async (screen) => {
      await twoAxes()
      await go(screen)
      expect([S().location, nextStep(S(), 'undo')]).toEqual([{ wght: 400, GROW: 100 }, 'Weight, Grow'])
      await press()
      expect([S().location, nextStep(S(), 'undo')]).toEqual([{ wght: 700, GROW: 0 }, undefined])
    }))

test('a master that leaves an axis out, chosen on the strip of a letter, is where the page goes', () =>
  onScreen(createElement(Strip), async (screen) => {
    await act(async () => useStore.setState({ mode: 'glyph' }))
    await twoAxes()
    const master = S().project.masters.find((m) => m.location.wght !== 400)!
    await fieldOf(() => screen.all('BUTTON').find((n) => n.attributes.title === `Ver en ${master.name}`)!).click()
    expect([S().location, masterAt(S().project, S().location)?.id]).toEqual([{ ...master.location, GROW: 100 }, master.id])
  }))

test('and so is one chosen in «Completar»', () =>
  onScreen(createElement(Complete), async (screen) => {
    const project = newProject('lienzo'), drawn = { ...project, glyphEdits: Object.fromEntries(['n', 'o'].map((n) => [n, { drawing: outlineOf(project, n) }])) }
    const found = completeFrom(drawn, { rounds: 1 }), completion = { ...found, letters: found.letters.slice(0, 1) }, master = drawn.masters[1]!
    Object.assign(globalThis, { Worker: class { onmessage(_: object) {} postMessage() { this.onmessage({ data: { completion } }) } terminate() {} } })
    await act(async () => useStore.setState({ mode: 'glyphs' }))
    await twoAxes(drawn)
    await act(async () => openComplete())
    await fieldOf(() => screen.all('BUTTON').find((n) => n.textContent === master.name)!).click()
    expect([S().location, masterAt(S().project, S().location)?.id]).toEqual([{ ...master.location, GROW: 100 }, master.id])
    await closeComplete(screen)
  }))

test('the control of one axis leaves the others where they are', () =>
  onKeys(async (screen) => {
    await twoAxes()
    const box = named(screen, 'Valor wght')
    await box.focus()
    await box.put('500')
    await box.blur()
    expect(S().location).toEqual({ wght: 500, GROW: 0 })
  }))

test('an instance the page is already at makes no step', () =>
  onKeys(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ location: { wght: 400, GROW: 100 } }))
    await run(screen, 'ver instancia plain')
    await picker(screen).put('Plain')
    expect([S().location, nextStep(S(), 'undo')]).toEqual([{ wght: 400, GROW: 100 }, undefined])
  }))

/** The location may leave an axis out itself, as after a master that does: the person is at its default. */
const lacking = async () => {
  await twoAxes()
  await act(async () => useStore.setState({ location: { wght: 400 } }))
}
const read = () => S().project.axes.map((a) => S().location[a.tag] ?? a.default)

test('an instance the page is at, with an axis left out on both sides, makes no step', () =>
  onKeys(async (screen) => {
    await lacking()
    await run(screen, 'ver instancia plain')
    await picker(screen).put('Plain')
    expect([S().location, nextStep(S(), 'undo')]).toEqual([{ wght: 400 }, undefined])
  }))

test('a place that differs only in the axis the location leaves out is one step, named for it', () =>
  onKeys(async () => {
    await lacking()
    await act(async () => S().setPlace({ wght: 400, GROW: 0 }))
    expect([read(), nextStep(S(), 'undo')]).toEqual([[400, 0], 'Grow'])
    await press()
    expect([read(), nextStep(S(), 'undo')]).toEqual([[400, 100], undefined])
  }))

for (const [tag, away, back] of [['wght', '500', '400'], ['GROW', '50', '100']] as const)
  test(`a visit to «Valor ${tag}» that ends where it began leaves no step, from a location that leaves an axis out`, () =>
    onKeys(async (screen) => {
      await lacking()
      const box = named(screen, `Valor ${tag}`)
      await box.focus()
      await box.put(away)
      await box.put(back)
      await box.blur()
      await left()
      expect([read(), nextStep(S(), 'undo')]).toEqual([[400, 100], undefined])
    }))

test('a control names its own axis only, and does not write the one the location leaves out', () =>
  onKeys(async (screen) => {
    await lacking()
    const box = named(screen, 'Valor wght')
    await box.focus()
    await box.put('500')
    await box.blur()
    await left()
    expect([S().location, nextStep(S(), 'undo')]).toEqual([{ wght: 500 }, 'Weight'])
    await press()
    expect(read()).toEqual([400, 100])
  }))

for (const [where, view, mode, button] of [
  ['on the strip of a letter', Strip, 'glyph', (screen: Fake, m: { name: string }) => screen.all('BUTTON').find((n) => n.attributes.title === `Ver en ${m.name}`)!],
  ['in «Completar»', Complete, 'glyphs', (screen: Fake, m: { name: string }) => screen.all('BUTTON').find((n) => n.textContent === m.name)!],
] as const)
  test(`a master ${where} is shown pressed only where the page is at it, the axes it leaves out too`, () =>
    onScreen(createElement(view), async (screen) => {
      const project = newProject('lienzo'), drawn = { ...project, glyphEdits: Object.fromEntries(['n', 'o'].map((n) => [n, { drawing: outlineOf(project, n) }])) }
      const found = completeFrom(drawn, { rounds: 1 }), completion = { ...found, letters: found.letters.slice(0, 1) }, master = drawn.masters.find((m) => m.location.wght === 400)!
      Object.assign(globalThis, { Worker: class { onmessage(_: object) {} postMessage() { this.onmessage({ data: { completion } }) } terminate() {} } })
      await act(async () => useStore.setState({ mode }))
      await twoAxes(drawn)
      await act(async () => useStore.setState({ location: { wght: 400, GROW: 0 } }))
      if (view === Complete) await act(async () => openComplete())
      const shown = fieldOf(() => button(screen, master))
      expect(shown.prop('aria-pressed')).toBe(false)
      await shown.click()
      expect(shown.prop('aria-pressed')).toBe(true)
      if (view === Complete) await closeComplete(screen)
    }))

test('a place is named for the axes that change, not for one the location leaves out', () =>
  onKeys(async () => {
    await lacking()
    await act(async () => S().setPlace({ wght: 700 }))
    expect(nextStep(S(), 'undo')).toBe('Weight')
  }))

for (const location of [{ wght: 400 }, { wght: 400, GROW: 100 }] as Record<string, number>[])
  test(`the picker names the instance the page is at, ${'GROW' in location ? 'an axis left out by the instance' : 'the axis left out by both'}`, () =>
    onKeys(async (screen) => {
      await twoAxes()
      await act(async () => useStore.setState({ location }))
      expect(picker(screen).prop('value')).toBe('Plain')
    }))

// the bar of a typeface with one axis has its own reading of which instance the page is at
for (const [who, instance, location] of [['the instance', {}, { wght: 400 }], ['the location', { wght: 400 }, {}]] as [string, Record<string, number>, Record<string, number>][])
  test(`with one axis, the picker names the instance at the default when ${who} leaves the axis out`, () =>
    onKeys(async (screen) => {
      await act(async () => useStore.setState({ project: { ...S().project, instances: [{ name: 'Plain', location: instance, weightClass: 400 }] } }))
      await act(async () => useStore.setState({ location }))
      expect([S().project.axes.length, picker(screen).prop('value')]).toEqual([1, 'Plain'])
    }))

test('a letter is drawn on the master the page is at, though the location leaves an axis out', async () => {
  await twoAxes()
  await act(async () => useStore.setState({ project: { ...S().project, masters: S().project.masters.map((m) => ({ ...m, location: { ...m.location, GROW: 100 } })) }, location: { wght: 400 } }))
  expect(masterAt(S().project, S().location)?.location).toEqual({ wght: 400, GROW: 100 })
})

test('B5 the step named is the step taken, with a slider in hand too', () =>
  inTester(async () => {
    await act(async () => S().setTester({ size: 60 }))
    await left()
    await act(async () => S().setParam('xHeight', 600, true))
    const name = nextStep(S(), 'undo')
    await press()
    expect([said().at(-1), S().tester.size]).toEqual([`Se deshizo: ${name}.`, 60])
  }))

test('while a number is held, undo is named for the last step', () => {
  const comp = newComposition('rotulo', 'nasqa')
  useStore.setState({ mode: 'lettering' })
  useLettering.setState({ comp, saved: comp, past: [], future: [], gestureStart: null })
  L().edit('Uno', (c) => ({ ...c, seed: 1 }))
  L().edit('Dos', (c) => ({ ...c, seed: 2 }))
  L().undo()
  L().hold()
  expect(nextStep(S(), 'undo')).toBe('Uno')
})

test('what shows the name of the next step is told again only when the name changes', async () => {
  let renders = 0, name: string | undefined
  const Reader = () => (renders++, (name = useNextStep('undo')), null)
  const comp = newComposition('rotulo', 'nasqa')
  useStore.setState({ mode: 'lettering' })
  useLettering.setState({ comp, saved: comp, past: [], future: [], gestureStart: null })
  await onScreen(createElement(Reader), async () => {
    /** How many times it is told over these acts, and the name it is left with. */
    const told = async (...acts: (() => void)[]) => {
      const before = renders
      for (const one of acts) await act(async () => one())
      return [renders - before, name]
    }
    const drag = (seed: number) => () => L().edit('Semilla', (c) => ({ ...c, seed }), { transient: true })
    expect(await told(drag(1))).toEqual([1, 'Semilla'])
    // the hand goes on, and then lets go: the same name all along
    expect(await told(...[2, 3, 4, 5, 6, 7, 8, 9, 10].map(drag), () => L().endGesture('Semilla'))).toEqual([0, 'Semilla'])
    expect(await told(() => L().edit('Tracking', (c) => ({ ...c, layout: { ...c.layout, tracking: 0.1 } })))).toEqual([1, 'Tracking'])

    // the typeface's modes: the name is that history's, and what the piece does is no news
    expect(await told(() => useStore.setState({ mode: 'tester' }))).toEqual([1, undefined])
    const slide = (x: number) => () => S().setParam('xHeight', x, true)
    const [first, named] = await told(slide(560.0001))
    expect([first, String(named).startsWith('Altura de x → 560 ')]).toEqual([1, true])
    // other values under the same name
    expect(await told(...[2, 3, 4, 5, 6, 7, 8, 9].map((i) => slide(560 + i / 100000)), () => S().endGesture(S().lastLabel))).toEqual([0, named])
    expect(await told(drag(11), () => L().endGesture('Semilla'))).toEqual([0, named])
    expect(await told(() => S().setKern('A V', -40))).toEqual([1, 'Kerning A·V -40'])
    // and back, the piece's name is there at once
    expect(await told(() => useStore.setState({ mode: 'lettering' }))).toEqual([1, 'Semilla'])
  })
})


const Panel = () => (useGlobalKeys(), createElement('div', null, createElement(TopBar), createElement(Inspector), createElement(CommandPalette)))
const onPanel = (run: (screen: Fake) => Promise<void>) => withActive((is) => onScreen(createElement(Panel), async (screen) => (is({ tagName: 'BODY' }), await run(screen))))
const CHOOSE = {
  'the panel': (screen: Fake, name: string) => fieldOf(() => screen.all('BUTTON').find((n) => n.textContent === name && 'aria-pressed' in n.attributes)!).click(),
  'the palette': (screen: Fake, name: string) => run(screen, name === 'Todos' ? 'editar todos los masters' : `editar master ${name.toLowerCase()}`),
}
const inHand = () => [S().target, S().location], xh = () => masterValue(S().project, 'regular', 'xHeight')
const place = (id: string) => S().project.masters.find((m) => m.id === id)!.location

for (const [from, choose] of Object.entries(CHOOSE)) {
  test(`a master taken in hand from ${from} is one step, and going back gives back the master and the place`, () =>
    onPanel(async (screen) => {
      await act(async () => useStore.setState({ location: { wght: 400 } }))
      await choose(screen, 'Bold')
      expect([inHand(), nextStep(S(), 'undo')]).toEqual([['bold', place('bold')], 'Master Bold'])
      await press()
      expect([inHand(), nextStep(S(), 'undo'), nextStep(S(), 'redo')]).toEqual([['regular', { wght: 400 }], undefined, 'Master Bold'])
      await press({ shiftKey: true })
      expect(inHand()).toEqual(['bold', place('bold')])
    }))
  for (const [name, id] of [['Bold', 'bold'], ['Todos', 'all']] as const)
    test(`«${name}» taken in hand from ${from} where the page already is: undo takes back the choice, not the design before it`, () =>
      onPanel(async (screen) => {
        await act(async () => { useStore.setState({ location: { ...place('bold') } }); S().setParam('xHeight', 560) })
        await choose(screen, name)
        expect([inHand(), nextStep(S(), 'undo')]).toEqual([[id, place('bold')], id === 'all' ? 'Todos los masters' : 'Master Bold'])
        await press()
        expect([inHand(), xh()]).toEqual([['regular', place('bold')], 560])
        await press()
        expect(xh()).not.toBe(560)
      }))
  test(`the master already in hand, chosen again from ${from} where it is, makes no step`, () =>
    onPanel(async (screen) => {
      await act(async () => useStore.setState({ location: { ...place('regular') } }))
      await choose(screen, 'Regular')
      expect(nextStep(S(), 'undo')).toBeUndefined()
    }))
  test(`a master that leaves an axis out, chosen from ${from}, says every axis, and the way back too`, () =>
    onPanel(async (screen) => {
      await twoAxes()
      await choose(screen, 'Bold')
      expect(inHand()).toEqual(['bold', { ...place('bold'), GROW: 100 }])
      await press()
      expect(inHand()).toEqual(['regular', { wght: 700, GROW: 0 }])
    }))
}

test('all the masters taken in hand where the page is stay a step once the visit is over', () =>
  onPanel(async (screen) => {
    await act(async () => useStore.setState({ location: { wght: 400 } }))
    await CHOOSE['the panel'](screen, 'Todos')
    await left()
    expect([S().views.open, nextStep(S(), 'undo')]).toEqual([false, 'Todos los masters'])
  }))

test('the panel tells the master by all its axes, not by its weight', () =>
  onPanel(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ target: 'regular', location: { wght: 400, GROW: 0 } }))
    const says = () => screen.textContent.includes('Editando el master Regular')
    expect(says()).toBe(false)
    await act(async () => useStore.setState({ location: { wght: 400 } }))
    expect(says()).toBe(true)
  }))

test('a place with a name is where the page is then: an axis the typeface no longer has does not stay', () =>
  onKeys(async (screen) => {
    await act(async () => useStore.setState({ location: { wght: 700, GROW: 30 }, project: { ...S().project, instances: [{ name: 'Plain', location: { wght: 400 }, weightClass: 400 }] } }))
    await run(screen, 'ver instancia plain')
    expect(S().location).toEqual({ wght: 400 })
    await press()
    expect(S().location).toEqual({ wght: 700 })
  }))

test('the mark of an instance that leaves an axis out sits at the default of that axis', () =>
  onKeys(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ location: { wght: 400, GROW: 0 } }))
    const marks = screen.all('DIV').filter((n) => n.attributes.title?.startsWith('Plain'))
    expect(marks.map((n) => n.attributes.title)).toEqual(['Plain · 100'])
  }))

test('a weight moved and put back leaves no step, also when the address has an axis the typeface does not', () =>
  onKeys(async (screen) => {
    await act(async () => useStore.setState({ location: { wght: 400, opsz: 12 } }))
    const box = named(screen, 'Valor wght')
    await box.focus()
    await box.put('500')
    await box.put('400')
    await box.blur()
    await left()
    expect(nextStep(S(), 'undo')).toBeUndefined()
  }))

test('a master taken in hand where the page is, with an axis left out, is kept as a step and goes back and forward at the same place', () =>
  onPanel(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ location: { wght: 400 } }))
    const stands = () => [S().target, placeAt(S().project.axes, S().location)], here = { wght: 400, GROW: 100 }
    await CHOOSE['the panel'](screen, 'Todos')
    await left()
    expect([stands(), nextStep(S(), 'undo')]).toEqual([['all', here], 'Todos los masters'])
    await press()
    expect([stands(), nextStep(S(), 'redo')]).toEqual([['regular', here], 'Todos los masters'])
    await press({ shiftKey: true })
    expect(stands()).toEqual(['all', here])
  }))

test('a master seen from the strip of a letter is not taken in hand', () =>
  onScreen(createElement(Strip), async (screen) => {
    await act(async () => useStore.setState({ mode: 'glyph', location: { wght: 400 } }))
    await fieldOf(() => screen.all('BUTTON').find((n) => n.attributes.title === 'Ver en Bold')!).click()
    expect([S().location.wght, S().target, nextStep(S(), 'undo')]).toEqual([800, 'regular', 'Weight'])
  }))

test('a value of the Tester taken back leaves the master in hand', () =>
  onKeys(async () => {
    await act(async () => { useStore.setState({ target: 'bold' }); S().setTester({ size: 60 }) })
    await press()
    expect([S().target, nextStep(S(), 'redo')]).toEqual(['bold', 'Tamaño'])
  }))

test('the mark of an instance that leaves an axis out has a position on its track', () =>
  onKeys(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ location: { wght: 400, GROW: 0 } }))
    const mark = fieldOf(() => screen.all('DIV').find((n) => n.attributes.title?.startsWith('Plain'))!)
    expect((mark.prop('style') as { left: string }).left).toBe('100%')
  }))

test('a master taken in hand where the page is writes its place: an axis the typeface does not have goes', () =>
  onPanel(async (screen) => {
    const before = { wght: 800, opsz: 12 }
    await act(async () => useStore.setState({ location: before }))
    await CHOOSE['the panel'](screen, 'Bold')
    expect([inHand(), nextStep(S(), 'undo')]).toEqual([['bold', { wght: 800 }], 'Master Bold'])
    await press()
    // the way back is to the same point, said with the axes of the typeface only: the other one does not come back
    expect([inHand(), sameAt(S().project.axes, S().location, before)]).toEqual([['regular', { wght: 800 }], true])
    await press({ shiftKey: true })
    expect(inHand()).toEqual(['bold', { wght: 800 }])
  }))

test('a master taken in hand where the page is says the axis the location left out', () =>
  onPanel(async (screen) => {
    await twoAxes()
    await act(async () => useStore.setState({ location: { wght: 800 } }))
    await CHOOSE['the panel'](screen, 'Bold')
    expect(inHand()).toEqual(['bold', { wght: 800, GROW: 100 }])
  }))

test('the master already in hand, chosen again where it is, writes nothing and keeps the earlier steps, whatever else the location holds', () =>
  onPanel(async (screen) => {
    await act(async () => useStore.setState({ location: { ...place('regular'), opsz: 12 } }))
    await act(async () => S().setTester({ size: 60 }))
    const { location, views } = S()
    await CHOOSE['the panel'](screen, 'Regular')
    expect(S().location).toBe(location)
    expect([S().views.past, nextStep(S(), 'undo')]).toEqual([views.past, 'Tamaño'])
  }))

test('all the masters taken in hand leave the location as it is', () =>
  onPanel(async (screen) => {
    const location = { wght: 400, opsz: 12 }
    await act(async () => useStore.setState({ location }))
    await CHOOSE['the panel'](screen, 'Todos')
    expect(S().location).toBe(location)
    expect([S().target, nextStep(S(), 'undo')]).toEqual(['all', 'Todos los masters'])
  }))

test('with a change in hand there is nothing to redo, in either space, and no step is named', () =>
  onKeys(async () => {
    const comp = newComposition('rotulo', 'nasqa', { seed: 7, finish: { kind: 'mono' } }), first = S().project
    await act(async () => { S().setParam('xHeight', 560); S().undo(); S().setParam('ascender', 800, true) })
    const dragged = S().project
    expect(nextStep(S(), 'redo')).toBeUndefined()
    await press({ shiftKey: true })
    expect([S().project === dragged, S().gestureStart, S().past.map((e) => e.project === first), S().future]).toEqual([true, null, [true], []])
    await act(async () => { useLettering.setState({ projectId: 'espina', comp, past: [], future: [], composeWith: null }); S().setMode('lettering'); L().edit('Texto', (c) => ({ ...c, text: 'sol' })); L().undo(); L().edit('Tinta', (c) => ({ ...c, seed: 9 }), { transient: true }) })
    expect(nextStep(S(), 'redo')).toBeUndefined()
  }))

/** The page with a change of the typeface behind and the weight playing. `frame` lets one go by, at that time of the lap: at 1000 the weight is between masters, at 2000 it is at the last. */
const whilePlaying = (run: (screen: Fake, frame: (ms: number) => Promise<void>) => Promise<void>) =>
  onPanel(async (screen) => {
    let next: ((t: number) => void) | null = null
    const clock = spyOn(performance, 'now').mockImplementation(() => 0)
    Object.assign(globalThis, { requestAnimationFrame: (f: (t: number) => void) => ((next = f), 1), cancelAnimationFrame: () => void (next = null) })
    try {
      await act(async () => { useStore.setState({ location: { wght: 400 } }); S().setParam('xHeight', 560); play('wght') })
      await run(screen, (ms) => act(async () => { const f = next; next = null; f?.(ms) }))
    } finally { await act(async () => still()); clock.mockRestore() }
  })
const plays = () => 'wght' in usePlay.getState().since, undoes = () => nextStep(S(), 'undo')

for (const from of ['the panel', 'the palette'] as const) {
  test(`«Todos» taken in hand from ${from} while the weight plays: it plays on, and undo gives back the master and nothing else`, () =>
    whilePlaying(async (screen, frame) => {
      await frame(1000)
      await CHOOSE[from](screen, 'Todos')
      await frame(1100)
      await frame(1200)
      expect([plays(), S().target, undoes()]).toEqual([true, 'all', 'Todos los masters'])
      const { location } = S()
      await press()
      expect([plays(), inHand(), xh(), undoes(), nextStep(S(), 'redo')]).toEqual([true, ['regular', location], 560, expect.stringMatching(/^Altura de x/), 'Todos los masters'])
      await frame(1300)
      expect([S().location.wght === location.wght, nextStep(S(), 'redo')]).toEqual([false, 'Todos los masters'])
    }))
  for (const ms of [1000, 2000])
    test(`«Bold» taken in hand from ${from} while the weight plays${ms === 2000 ? ', just as it passes there' : ''}: it stops there, and undo gives back the master and the place`, () =>
      whilePlaying(async (screen, frame) => {
        await frame(ms)
        const { location } = S()
        expect(location.wght === 800).toBe(ms === 2000)
        await CHOOSE[from](screen, 'Bold')
        await frame(ms + 100)
        await frame(ms + 200)
        expect([plays(), inHand(), undoes()]).toEqual([false, ['bold', place('bold')], 'Master Bold'])
        await press()
        expect([plays(), inHand(), xh()]).toEqual([false, ['regular', location], 560])
      }))
}
for (const [what, go] of [['the master in hand', () => S().setMaster('bold')], ['a place with a name', () => S().setPlace({ wght: 800 })], ['a weight', () => S().setLocation({ wght: 800 })]] as const)
  test(`${what} chosen just as the weight passes there stops it, and makes no step`, () =>
    whilePlaying(async (_, frame) => {
      await act(async () => useStore.setState({ target: 'bold' }))
      await frame(2000)
      await act(async () => go())
      await frame(2100)
      expect([plays(), S().location.wght, undoes()]).toEqual([false, 800, expect.stringMatching(/^Altura de x/)])
    }))

test('the weight playing neither makes a step nor ends one: what was done before it is still taken back, and stops it only if it moves the page', () =>
  whilePlaying(async (screen, frame) => {
    await act(async () => still())
    await CHOOSE['the panel'](screen, 'Bold')
    await act(async () => { S().setTester({ size: 60 }); play('wght') })
    await frame(500)
    await frame(1000)
    expect([S().views.past.length, undoes()]).toEqual([2, 'Tamaño'])
    await press()
    expect([S().tester.size === 60, plays(), undoes()]).toEqual([false, true, 'Master Bold'])
    await frame(1100)
    await press()
    await frame(1200)
    expect([plays(), inHand(), xh()]).toEqual([false, ['regular', { wght: 400 }], 560])
    await press({ shiftKey: true })
    expect(inHand()).toEqual(['bold', place('bold')])
  }))

test('a master chosen where the page already was, undone and done again after the weight played: redo goes to its place, as choosing it does', () =>
  whilePlaying(async (screen, frame) => {
    await act(async () => { still(); useStore.setState({ location: { wght: 800 } }) })
    await CHOOSE['the panel'](screen, 'Bold')
    await left()
    await act(async () => play('wght'))
    await frame(1000)
    await press()
    expect([plays(), S().target, S().location.wght]).toEqual([true, 'regular', 550])
    await press({ shiftKey: true })
    await frame(1100)
    expect([plays(), inHand()]).toEqual([false, ['bold', place('bold')]])
  }))

test('sample text typed while the weight plays lets it play and is one step, also when the typeface changes under it', () =>
  whilePlaying(async (_, frame) => {
    const { text } = S().tester
    await act(async () => S().setTester({ text: 's' }))
    await frame(500)
    await act(async () => S().setTester({ text: 'so' }))
    await frame(600)
    expect([plays(), S().views.past.length, undoes()]).toEqual([true, 1, 'Texto de prueba'])
    await act(async () => S().replaceProject({ ...S().project }, 'Cambio', { serverRev: 2 }))
    await frame(700)
    await act(async () => S().setTester({ text: 'sol' }))
    await left()
    await press()
    await frame(800)
    expect([plays(), S().tester.text]).toEqual([true, text])
  }))

test('«Todos» done again while the weight plays lets it play on', () =>
  whilePlaying(async (screen, frame) => {
    await frame(500)
    await CHOOSE['the panel'](screen, 'Todos')
    await press()
    await frame(1000)
    await press({ shiftKey: true })
    expect([S().target, S().location.wght]).toEqual(['all', 550])
    await frame(1500)
    expect([plays(), S().location.wght === 550]).toEqual([true, false])
  }))
