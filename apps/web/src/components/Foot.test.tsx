import { afterEach, beforeEach, expect, jest, test } from 'bun:test'
import { newComposition } from '@lab/lettering'
import { newProject } from '@lab/engine'
import { act, createElement } from 'react'
import { App } from '../App'
import { Fake, onScreen } from '../lib/dom.fixture'
import { disk } from '../lib/copies'
import { useLettering } from '../lib/lettering'
import { always } from '../lib/messages'
import { recover } from '../lib/persistence'
import { useStore } from '../lib/store'
import { wayBack } from '../lib/way-back'
import { StatusBar, Toasts } from './Chrome'

const S = useStore.getState
beforeEach(() => void useStore.setState({ toasts: [] }))
afterEach(() => void jest.useRealTimers())

const say = (text: string, more: object = {}) => act(async () => S().toast({ text, ...more }))
const offer = { action: { label: 'Deshacer', can: always, run: () => false } }, error = { tone: 'error' as const }
const byClass = (screen: Fake, name: string) => ['DIV', 'SPAN'].flatMap((tag) => screen.all(tag)).filter((n) => (n.attributes.class ?? '').split(' ').includes(name))
/** The messages on the page: one that is covered is not there. */
const seen = (screen: Fake) => byClass(screen, 'toast')
const shown = (screen: Fake) => seen(screen).map((n) => byClass(n, 'grow')[0]!.textContent)
/** How many errors wait, as the row says it. */
const unread = (screen: Fake) => byClass(screen, 'unread')[0]!.textContent
const buttons = (screen: Fake) => seen(screen).flatMap((n) => n.all('BUTTON'))
const on = (node: Fake) => (node as unknown as Record<string, Record<string, (e: object) => void>>)[Object.keys(node).find((k) => k.startsWith('__reactProps$'))!]!
const row = (screen: Fake) => byClass(screen, 'toasts')[0]!
const send = (screen: Fake, name: string, e: object = {}) => act(async () => on(row(screen))[name]?.(e))
const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms))
const messages = (run: (screen: Fake) => Promise<void>) => onScreen(createElement(Toasts), async (screen) => (jest.useFakeTimers(), await run(screen)))
/** A press as the browser sends it: the message hears it before its button does. */
const press = (screen: Fake, name: string) =>
  act(async () => {
    const button = buttons(screen).find((b) => (b.attributes['aria-label'] ?? b.textContent) === name)!
    let stopped = false
    const e = { stopPropagation: () => { stopped = true }, preventDefault() {} }
    for (let n: Fake | null = button; n; n = n.parentNode) on(n)?.onClickCapture?.(e)
    if (!stopped) on(button).onClick!(e)
  })
/** Takes away the one on show; `closeOne` the newest. */
const closeShown = (screen: Fake) => act(async () => S().dismissToast(S().toasts.find((t) => t.text === shown(screen)[0])!.id))
const closeOne = () => act(async () => S().dismissToast(S().toasts.at(-1)!.id))
const way = {
  pointer: { enter: (s: Fake) => send(s, 'onPointerMove'), leave: (s: Fake) => send(s, 'onPointerLeave', { currentTarget: { querySelector: () => ({}) } }) },
  keyboard: {
    enter: (s: Fake) => send(s, 'onFocus', { target: { matches: () => true }, currentTarget: {} }),
    leave: (s: Fake) => send(s, 'onBlur', { currentTarget: { contains: () => false }, relatedTarget: null }),
  },
}

test('one message is shown at a time, the newest; errors and offers it covered come back', () =>
  messages(async (screen) => {
    await say('Falló.', error)
    await say('Una.', offer)
    await say('Otra.')
    expect(shown(screen)).toEqual(['Otra.'])
    await closeOne()
    expect(shown(screen)).toEqual(['Una.'])
    await closeOne()
    expect(shown(screen)).toEqual(['Falló.'])
  }))

test('a notice does not come back, unless it was asked to be kept', () =>
  messages(async (screen) => {
    await say('CSS copiado.')
    await say('Está en las instantáneas.', { keep: true })
    await say('Una.', offer)
    await closeOne()
    expect(shown(screen)).toEqual(['Está en las instantáneas.'])
    await closeOne()
    expect(shown(screen)).toEqual([])
    // each says where some work is: there is no limit to them
    for (let n = 1; n <= 7; n++) await say(`Está en ${n}.`, { keep: true })
    for (let n = 7; n >= 1; n--) {
      expect(shown(screen)).toEqual([`Está en ${n}.`])
      await closeOne()
    }
  }))

test('an offer that no longer holds does not come back', () =>
  messages(async (screen) => {
    let holds = true
    await say('Un agente actualizó.', { tone: 'agent', action: { ...offer.action, can: () => holds } })
    await say('Falló.', error)
    holds = false
    await closeOne()
    expect(shown(screen)).toEqual([])
  }))

test('an offer that came while the row was in use is told after it, without its button if it stopped holding meanwhile', () =>
  messages(async (screen) => {
    let holds = true
    await say('Una.', offer)
    await way.pointer.enter(screen)
    await say('Otra.', { action: { ...offer.action, can: () => holds } })
    holds = false
    // the row is drawn again, still in use
    await say('Falló.', error)
    expect(shown(screen)).toEqual(['Una.'])
    await way.pointer.leave(screen)
    expect(shown(screen)).toEqual(['Falló.'])
    await closeOne()
    expect([shown(screen), buttons(screen).length]).toEqual([['Otra.'], 1])
    await closeOne()
    expect(shown(screen)).toEqual(['Una.'])
  }))

/** What says nothing but what is so now: it has no button, and nobody asked to keep it. */
const NOTICES = { 'with no tone': {}, 'of an agent': { tone: 'agent' }, 'for information': { tone: 'info' } }
for (const [kind, notice] of Object.entries(NOTICES)) {
  test(`a notice ${kind} does not come back once it was on show`, () =>
    messages(async (screen) => {
      await say('Un aviso.', notice)
      await say('Una.', offer)
      await closeOne()
      expect(shown(screen)).toEqual([])
    }))

  test(`a notice ${kind} that came while the row was in use is on show after it, once, and the newest first`, () =>
    messages(async (screen) => {
      await say('Una.', offer)
      await way.pointer.enter(screen)
      await say('La respuesta.', notice)
      await say('Otro aviso.', notice)
      expect(shown(screen)).toEqual(['Una.'])
      await way.pointer.leave(screen)
      expect(shown(screen)).toEqual(['Otro aviso.'])
      // its time starts when it comes up
      await pass(4600)
      expect(shown(screen)).toEqual(['La respuesta.'])
      await say('Falló.', error)
      await closeOne()
      expect(shown(screen)).toEqual(['Una.'])
    }))
}

for (const how of ['pointer', 'keyboard'] as const)
  test(`the answer to a press in the row is told, though another message comes up under the hand: by ${how}`, () =>
    messages(async (screen) => {
      const { promise, resolve } = Promise.withResolvers<void>()
      await say('Alfa.', offer)
      await say('Beta.', { action: { label: 'Deshacer', can: always, run: () => void promise.then(() => S().toast({ text: 'Beta ya no está.' })) } })
      await way[how].enter(screen)
      await pass(600)
      await press(screen, 'Deshacer')
      expect(shown(screen)).toEqual(['Alfa.'])
      await act(async () => resolve())
      expect(shown(screen)).toEqual(['Alfa.'])
      await way[how].leave(screen)
      expect(shown(screen)).toEqual(['Beta ya no está.'])
    }))

test('of the notices that came while the row was in use the four newest wait, and they take the place of no offer', () =>
  messages(async (screen) => {
    for (const n of [1, 2, 3, 4]) await say(`Oferta ${n}.`, offer)
    await way.pointer.enter(screen)
    for (const n of [1, 2, 3, 4, 5, 6]) await say(`Aviso ${n}.`)
    await way.pointer.leave(screen)
    const told: string[] = []
    for (; seen(screen).length; await closeShown(screen)) told.push(...shown(screen))
    expect(told).toEqual([6, 5, 4, 3].map((n) => `Aviso ${n}.`).concat([4, 3, 2, 1].map((n) => `Oferta ${n}.`)))
  }))

test('an offer that stopped holding before anyone saw it is a notice: it has the time of one, and is counted with them', () =>
  messages(async (screen) => {
    let last = 0
    const save = (n: number) => (last = n, say(`Rev ${n}.`, { tone: 'agent', action: { ...offer.action, can: () => last === n } }))
    await say('Una.', offer)
    await say('Otra.', offer)
    await way.pointer.enter(screen)
    await say('Aviso.')
    for (const n of [2, 3, 4, 5, 6]) await save(n)
    await way.pointer.leave(screen)
    expect([shown(screen), buttons(screen).length]).toEqual([['Rev 6.'], 2])
    await pass(8900)
    expect(shown(screen)).toEqual(['Rev 6.'])
    await pass(200)
    // the four newest of what has no button, and no more: «Aviso.» is the fifth
    for (const n of [5, 4, 3, 2]) {
      expect([shown(screen), buttons(screen).length]).toEqual([[`Rev ${n}.`], 1])
      await pass(4600)
    }
    // and none of them took the place of an offer that holds
    expect(shown(screen)).toEqual(['Otra.'])
    await closeOne()
    expect(shown(screen)).toEqual(['Una.'])
  }))

test('what nobody has seen and is said twice while the row is in use is told once after it', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.pointer.enter(screen)
    for (const text of ['Copiado.', 'Otro aviso.', 'Copiado.', 'El último.']) await say(text)
    await way.pointer.leave(screen)
    const told: string[] = []
    for (; seen(screen).length; await closeShown(screen)) told.push(...shown(screen))
    expect(told).toEqual(['El último.', 'Copiado.', 'Otro aviso.', 'Una.'])
  }))

test('the row remembers what was on show only while it is on the page', () =>
  messages(async (screen) => {
    // the store never gives a number twice: here it does, to see what the row still knows
    const put = (id: number, text: string, more: object = {}) => act(async () => useStore.setState({ toasts: [...S().toasts, { id, text, ...more }] }))
    await put(-2, 'Un aviso.')
    await closeOne()
    await put(-1, 'Una.', offer)
    await way.pointer.enter(screen)
    await put(-2, 'Otro aviso.')
    expect(shown(screen)).toEqual(['Una.'])
    await way.pointer.leave(screen)
    expect(shown(screen)).toEqual(['Otro aviso.'])
  }))

test('what a message starts, it ends: its time, the half second, the watch on its size and on the page being in sight', async () => {
  const page = globalThis as unknown as { document?: object }, had = page.document, on = new Set<unknown>(), watched = new Set<unknown>()
  try {
    await messages(async (screen) => {
      page.document = { ...had, visibilityState: 'visible', addEventListener: (_: string, f: unknown) => on.add(f), removeEventListener: (_: string, f: unknown) => on.delete(f) }
      globalThis.ResizeObserver = class { observe() { watched.add(this) } disconnect() { watched.delete(this) } } as never
      const alive = () => [jest.getTimerCount(), on.size, watched.size], none = alive()
      await say('Una.', offer)
      expect(alive()).toEqual([none[0]! + 2, 1, 1])
      // another takes its place, and both go before their half second
      await say('Otra.', offer)
      expect(alive()).toEqual([none[0]! + 2, 1, 1])
      await closeOne()
      await closeOne()
      expect([shown(screen), alive()]).toEqual([[], none])
    })
  } finally { page.document = had }
})

test('the focus on the row itself, where it is left after the last message, is not use', () =>
  messages(async (screen) => {
    const itself = { matches: () => true }
    await send(screen, 'onFocus', { target: itself, currentTarget: itself })
    await say('Una.', offer)
    await say('Otra.', offer)
    expect(shown(screen)).toEqual(['Otra.'])
  }))

test('only time on show counts, and an error has more of it', () =>
  messages(async (screen) => {
    await say('Falló.', error)
    await pass(19_000)
    await say('Hecho.', offer)
    await pass(8900)
    expect(shown(screen)).toEqual(['Hecho.'])
    await pass(200)
    expect(shown(screen)).toEqual(['Falló.'])
    await pass(19_800)
    expect(shown(screen)).toEqual(['Falló.'])
    await pass(300)
    expect(shown(screen)).toEqual([])
    await say('Copiado.')
    await pass(4600)
    expect(shown(screen)).toEqual([])
  }))

test('time does not run while the page is out of sight', async () => {
  const page = globalThis as unknown as { document?: object }, had = page.document
  let tell = () => {}
  const doc = { visibilityState: 'visible', addEventListener: (_: string, f: () => void) => { tell = f }, removeEventListener() {} }
  page.document = doc
  const sight = (state: string) => act(async () => { doc.visibilityState = state; tell() })
  try {
    await messages(async (screen) => {
      await say('Falló.', error)
      await sight('hidden')
      await pass(60_000)
      expect(shown(screen)).toEqual(['Falló.'])
      await sight('visible')
      await pass(20_100)
      expect(shown(screen)).toEqual([])
    })
  } finally { page.document = had }
})

test('no number of newer messages drops an error, the row says how many wait, and only the four newest offers wait', () =>
  messages(async (screen) => {
    await say('Falló.', error)
    await say('Falló otra cosa.', error)
    for (const n of [1, 2, 3, 4, 5, 6, 7]) await say(`Oferta ${n}.`, offer)
    expect([shown(screen), unread(screen)]).toEqual([['Oferta 7.'], '2'])
    expect(S().toasts.map((t) => t.text)).toEqual(['Falló.', 'Falló otra cosa.', ...[3, 4, 5, 6, 7].map((n) => `Oferta ${n}.`)])
    for (let n = 0; n < 6; n++) await closeOne()
    expect([shown(screen), unread(screen)]).toEqual([['Falló.'], ''])
  }))

test('errors and what was asked to be kept have no limit', () =>
  messages(async (screen) => {
    for (const n of [1, 2, 3, 4, 5, 6]) await say(`Falló ${n}.`, error)
    for (const n of [1, 2, 3, 4, 5, 6]) await say(`Guardado aparte ${n}.`, { keep: true })
    expect([S().toasts.length, unread(screen)]).toEqual([12, '6'])
  }))

test('a message of a kind nobody has thought of waits', () =>
  messages(async (screen) => {
    await say('Algo nuevo.', { tone: 'raro' })
    await say('Otra.', offer)
    await closeOne()
    expect(shown(screen)).toEqual(['Algo nuevo.'])
  }))

test('an error comes back even when its action no longer holds, without its button', () =>
  messages(async (screen) => {
    let holds = true
    await say('Falló.', { ...error, action: { label: 'Descargar copia', run: () => {}, can: () => holds } })
    await say('Otra.', offer)
    holds = false
    await closeOne()
    expect([shown(screen), buttons(screen).length]).toEqual([['Falló.'], 1])
  }))

test('an error said again is one error, also while the row is in use; in another tone or with a button of its own it is not', () =>
  messages(async (screen) => {
    const waiting = () => S().toasts.length
    for (let n = 0; n < 5; n++) await say('No cabe.', error)
    expect(waiting()).toBe(1)
    await way.pointer.enter(screen)
    await say('No cabe.', error)
    expect([waiting(), unread(screen)]).toEqual([1, ''])
    await say('No cabe.', offer)
    await say('No cabe.', { ...error, ...offer })
    await say('No cabe.', { ...error, ...offer })
    expect([waiting(), unread(screen)]).toEqual([4, '2'])
    await way.pointer.leave(screen)
    await act(async () => useStore.setState({ toasts: [] }))
    await say('No cabe.', error)
    await say('No cabe.', { keep: true })
    expect([waiting(), unread(screen)]).toEqual([2, '1'])
  }))

test('an error that is said again and again can be pressed half a second after it first came up, and lasts from the last time', () =>
  messages(async (screen) => {
    await say('No cabe.', error)
    await pass(400)
    await say('No cabe.', error)
    await pass(200)
    expect(seen(screen)[0]!.attributes['data-settled']).toBe('true')
    await pass(19_700)
    expect(shown(screen)).toEqual(['No cabe.'])
    await press(screen, 'Cerrar')
    expect(shown(screen)).toEqual([])
  }))

test('what is said again is told again: its text comes up anew, in use too, and nothing else does', () =>
  messages(async (screen) => {
    const words = () => byClass(screen, 'grow')[0]!.all('SPAN')[0]!, again = () => words().attributes.class
    await say('No cabe.', error)
    const first = words(), close = buttons(screen)[0]
    expect(again()).toBeUndefined()
    await say('No cabe.', error)
    const second = words()
    expect([second === first, again(), buttons(screen)[0] === close]).toEqual([false, 'again', true])
    await way.pointer.enter(screen)
    await say('No cabe.', error)
    expect([words() === second, again(), buttons(screen)[0] === close, S().toasts.length]).toEqual([false, 'again', true, 1])
    // another one waits: what is on show was not said again
    const third = words()
    await say('Otra.', error)
    expect([words() === third, unread(screen)]).toEqual([true, '1'])
    // a plain notice too
    await act(async () => useStore.setState({ toasts: [] }))
    await say('Copiado.')
    await way.pointer.enter(screen)
    const notice = words()
    await say('Copiado.')
    expect([words() === notice, shown(screen), S().toasts.length]).toEqual([false, ['Copiado.'], 1])
  }))

test('the room for the number is there before it is needed, so an error that comes moves no button', () =>
  messages(async (screen) => {
    const parts = () => seen(screen)[0]!.childNodes.map((n) => `${n.nodeName} ${n.attributes.class}`)
    await say('Una.', offer)
    await way.pointer.enter(screen)
    const before = parts()
    await say('Falló.', error)
    expect([parts(), before[0], unread(screen)]).toEqual([before, 'SPAN unread', '1'])
  }))

for (const how of ['pointer', 'keyboard'] as const) {
  const { enter, leave } = way[how]
  test(`with the ${how} on the row what is on show stays, whatever comes and however much`, () =>
    messages(async (screen) => {
      await say('Se deshizo: Remate.', { about: 'undo' })
      await enter(screen)
      for (const n of [1, 2, 3, 4, 5, 6]) await say(`Oferta ${n}.`, offer)
      await say('Falló.', error)
      await say('Copiado.')
      await pass(60_000)
      expect(shown(screen)).toEqual(['Se deshizo: Remate.'])
      await leave(screen)
      // nobody has seen it: it is told late, and not lost
      expect(shown(screen)).toEqual(['Copiado.'])
      await closeShown(screen)
      expect(shown(screen)).toEqual(['Falló.'])
    }))

  test(`after a message is closed with the ${how}, the next one is in use as well`, () =>
    messages(async (screen) => {
      await say('Una.', offer)
      await say('Otra.', offer)
      await enter(screen)
      await pass(600)
      await press(screen, 'Cerrar')
      await say('Nueva.', offer)
      await pass(60_000)
      expect(shown(screen)).toEqual(['Una.'])
    }))
}

test('each undo is told while the row is in use, though the store takes the one before away', () =>
  messages(async (screen) => {
    await say('Se deshizo: Uno.', { about: 'undo' })
    await way.pointer.enter(screen)
    await say('Se deshizo: Dos.', { about: 'undo' })
    expect(shown(screen)).toEqual(['Se deshizo: Dos.'])
    await say('Se deshizo: Tres.', { about: 'undo' })
    expect([shown(screen), seen(screen)[0]!.attributes['data-settled']]).toEqual([['Se deshizo: Tres.'], 'false'])
  }))

test('use by the pointer ends with the last message', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.pointer.enter(screen)
    await closeOne()
    await say('Otra.', offer)
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Nueva.'])
  }))

test('the pointer leaving does not end the use of the keyboard', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.pointer.enter(screen)
    await way.keyboard.enter(screen)
    await way.pointer.leave(screen)
    await say('Otra.', offer)
    expect(shown(screen)).toEqual(['Una.'])
  }))

test('a click on a button is not use by the keyboard, and going from one button to the other does not end it', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.keyboard.enter(screen)
    await send(screen, 'onBlur', { currentTarget: { contains: () => true }, relatedTarget: {} })
    await say('Otra.', offer)
    expect(shown(screen)).toEqual(['Una.'])
    await way.keyboard.leave(screen)
    await send(screen, 'onFocus', { target: { matches: () => false }, currentTarget: {} })
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Nueva.'])
  }))

/** Presses «Cerrar» as each hand does: the browser counts the clicks of a pointer, and those of a key or a screen reader not. React draws between the way down and the way up. */
const closeBy = async (screen: Fake, detail: number) => {
  const button = buttons(screen).at(-1)!, e = { detail, stopPropagation() {}, preventDefault() {} }
  await act(async () => on(row(screen)).onClickCapture?.(e))
  await act(async () => { if (button.parentNode) for (let n: Fake | null = button; n; n = n.parentNode) on(n)?.onClick?.(e) })
}

test('a click ends the use of the keyboard: what comes up next is held by nobody, and the focus is not handed to it', () =>
  messages(async (screen) => {
    const { focus } = Fake.prototype
    let handed = 0
    Fake.prototype.focus = () => void handed++
    try {
      await say('Falló.', error)
      await say('Una.', offer)
      await way.keyboard.enter(screen)
      await way.pointer.enter(screen)
      await pass(600)
      await closeBy(screen, 1)
      expect([shown(screen), handed]).toEqual([['Falló.'], 0])
      // the pointer is still there
      await say('Nueva.', offer)
      expect(shown(screen)).toEqual(['Falló.'])
      await way.pointer.leave(screen)
      expect(shown(screen)).toEqual(['Nueva.'])
    } finally { Fake.prototype.focus = focus }
  }))

test('a touch, which leaves before it clicks, closes what it touched and holds nothing after', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.keyboard.enter(screen)
    await say('Falló.', error)
    await pass(600)
    await way.pointer.leave(screen)
    expect(shown(screen)).toEqual(['Una.'])
    await closeBy(screen, 1)
    expect(S().toasts.map((t) => t.text)).toEqual(['Falló.'])
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Nueva.'])
  }))

test('a click with no pointer, from a key or a screen reader, does not end the use of the keyboard', () =>
  messages(async (screen) => {
    await say('Falló.', error)
    await say('Una.', offer)
    await way.keyboard.enter(screen)
    await pass(600)
    await closeBy(screen, 0)
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Falló.'])
  }))

test('a press let go outside ends the use of the keyboard: the pointer left, and the focus is where the pointer put it', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await way.keyboard.enter(screen)
    // the focus is on a button of the row, with no ring
    await send(screen, 'onPointerLeave', { currentTarget: { querySelector: (what: string) => (what === ':focus-visible' ? null : {}) } })
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Nueva.'])
  }))

/** A key pressed on a button of the row that has the focus. The browser draws the ring first; for a key held with Ctrl it draws none. */
const key = (screen: Fake, ring: boolean) => send(screen, 'onKeyDown', { target: { matches: (what: string) => what !== ':focus-visible' || ring }, currentTarget: {} })

test('a key on a button where the pointer left the focus is use by the keyboard, until the pointer clicks', () =>
  messages(async (screen) => {
    const { focus } = Fake.prototype
    let handed = 0
    Fake.prototype.focus = () => void handed++
    try {
      await say('Una.', offer)
      await say('Falló.', error)
      await key(screen, true)
      await pass(25_000)
      expect(shown(screen)).toEqual(['Falló.'])
      await closeBy(screen, 0)
      expect([shown(screen), handed]).toEqual([['Una.'], 1])
      await say('Otra.', offer)
      expect(shown(screen)).toEqual(['Una.'])
      await pass(600)
      await closeBy(screen, 1)
      expect([shown(screen), handed]).toEqual([['Otra.'], 1])
      await say('Nueva.', offer)
      expect(shown(screen)).toEqual(['Nueva.'])
    } finally { Fake.prototype.focus = focus }
  }))

test('a key that brings no ring, such as Ctrl+Z, or that is pressed on the row itself, is not use', () =>
  messages(async (screen) => {
    const itself = { matches: () => true }
    await say('Una.', offer)
    await key(screen, false)
    await send(screen, 'onKeyDown', { target: itself, currentTarget: itself })
    await say('Nueva.', offer)
    expect(shown(screen)).toEqual(['Nueva.'])
  }))

test('when a message goes with the keyboard on it, the focus passes to the next one’s «Cerrar», and to the row after the last', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await say('Otra.', offer)
    await way.keyboard.enter(screen)
    const to: string[] = [], { focus } = Fake.prototype
    Fake.prototype.focus = function (this: Fake) { to.push(this === row(screen) ? 'row' : `${this.attributes['aria-label']} ${shown(screen)}`) }
    try {
      await closeOne()
      await closeOne()
    } finally { Fake.prototype.focus = focus }
    expect(to).toEqual(['Cerrar Una.', 'row'])
    // an empty row is used by nobody
    await say('Una.', offer)
    await say('Otra.', offer)
    expect(shown(screen)).toEqual(['Otra.'])
  }))

test('a message that has just come up takes no press, and does not look as if it did', () =>
  messages(async (screen) => {
    const ran: string[] = [], undo = (text: string) => say(text, { action: { label: 'Deshacer', can: always, run: () => void ran.push(text) } })
    const settled = () => seen(screen)[0]!.attributes['data-settled']
    await undo('Quebrada')
    // long enough on show to be pressed, then covered
    await pass(600)
    await undo('Espina')
    await press(screen, 'Deshacer')
    expect([ran, settled()]).toEqual([[], 'false'])
    await pass(500)
    expect(settled()).toBe('true')
    // a double click: the second press falls on the message that was under the first
    await press(screen, 'Deshacer')
    await press(screen, 'Deshacer')
    expect([ran, shown(screen), settled()]).toEqual([['Espina'], ['Quebrada'], 'false'])
    await pass(500)
    await press(screen, 'Deshacer')
    expect([ran, shown(screen)]).toEqual([['Espina', 'Quebrada'], []])
  }))

test('a press does not land on a button that came or moved less than half a second ago: an agent’s save, an edit of one’s own, Ctrl+Z', async () => {
  const was = S()
  try {
    await messages(async (screen) => {
      const { project } = S(), settled = () => seen(screen)[0]!.attributes['data-settled'], labels = () => buttons(screen).map((b) => b.attributes['aria-label'] ?? b.textContent)
      await act(async () => S().replaceProject({ ...project, meta: { ...project.meta, designer: 'agente' } }, 'Cambio remoto (agente)', {}))
      await say('agente actualizó el proyecto (rev 2).', { tone: 'agent', action: wayBack(useStore, (s) => s.project.id) })
      await way.pointer.enter(screen)
      await pass(600)
      expect([labels(), settled()]).toEqual([['Deshacer', 'Cerrar'], 'true'])
      await act(async () => S().setParam('xHeight', 533))
      expect([labels(), settled()]).toEqual([['Cerrar'], 'false'])
      await pass(600)
      expect(settled()).toBe('true')
      await act(async () => S().undo())
      expect([labels(), settled()]).toEqual([['Deshacer', 'Cerrar'], 'false'])
      // aimed at the ×, it falls on what has taken its place
      await press(screen, 'Deshacer')
      expect([S().project.meta.designer, labels().length]).toEqual(['agente', 2])
      await pass(600)
      await press(screen, 'Deshacer')
      expect([S().project.meta.designer, shown(screen)]).toEqual([project.meta.designer, []])
    })
  } finally { useStore.setState(was, true) }
})

test('nor when the message changes size because of what is beside it', () =>
  messages(async (screen) => {
    const tellers: (() => void)[] = [], settled = () => seen(screen)[0]!.attributes['data-settled']
    globalThis.ResizeObserver = class { constructor(readonly f: () => void) {} observe() { tellers.push(this.f) } disconnect() {} } as never
    await say('Falló.', error)
    await pass(600)
    expect(settled()).toBe('true')
    await act(async () => tellers.at(-1)!())
    expect(settled()).toBe('false')
    await pass(600)
    expect(settled()).toBe('true')
  }))

test('the row lasts from the connection to an empty lab, is read aloud, and there has no save state or hint', async () => {
  const page = globalThis as unknown as Record<string, unknown>, had = { document: page.document, location: page.location, history: page.history }
  const { fetch } = globalThis, { booted, server, projects } = S()
  // a lab that never answers
  globalThis.fetch = (() => new Promise(() => {})) as never
  const listen = { addEventListener() {}, removeEventListener() {} }
  Object.assign(page, { document: { ...listen, documentElement: { dataset: {} }, activeElement: null, visibilityState: 'visible' }, location: { hash: '', pathname: '/', search: '', href: 'http://lab/' }, history: { replaceState() {} } })
  try {
    useStore.setState({ booted: false })
    await onScreen(createElement(App), async (screen) => {
      await say('«Alfa» está en la papelera.', offer)
      const region = row(screen), bar = () => byClass(screen, 'statusbar').length
      expect([!!region, region?.attributes['aria-live'], shown(screen), bar(), region.parentNode!.attributes['data-passing']]).toEqual([true, 'polite', ['«Alfa» está en la papelera.'], 0, '24'])
      await act(async () => useStore.setState({ booted: true, server: 'online', projects: [] }))
      expect([screen.all('H1').length, row(screen) === region, shown(screen), bar()]).toEqual([1, true, ['«Alfa» está en la papelera.'], 0])
    })
  } finally {
    globalThis.fetch = fetch
    useStore.setState({ booted, server, projects })
    for (const [name, was] of Object.entries(had)) was === undefined ? Reflect.deleteProperty(page, name) : (page[name] = was)
  }
})

test('a button takes no press before the half second is over', () =>
  messages(async (screen) => {
    await say('Una.', offer)
    await pass(450)
    await press(screen, 'Cerrar')
    expect(shown(screen)).toEqual(['Una.'])
    await pass(60)
    await press(screen, 'Cerrar')
    expect(shown(screen)).toEqual([])
  }))

test('a message said again is on show for its whole time from the last saying, and then goes', () =>
  messages(async (screen) => {
    await say('No cabe.', error)
    await pass(10_000)
    await say('No cabe.', error)
    await pass(19_900)
    expect(shown(screen)).toEqual(['No cabe.'])
    await pass(200)
    expect(shown(screen)).toEqual([])
  }))

test('the number says what it counts, to the pointer and to a screen reader', () =>
  messages(async (screen) => {
    for (const text of ['Uno.', 'Dos.', 'Tres.']) await say(text, error)
    const [number] = byClass(screen, 'unread')[0]!.all('B')
    expect([number!.attributes.role, number!.attributes.title, number!.attributes['aria-label']]).toEqual(['img', 'Errores sin leer: 2', 'Errores sin leer: 2'])
  }))

test('a save error that the bar cuts can still be read whole, on the save state', async () => {
  const was = S(), why = 'El disco está lleno y no se pudo escribir nada en la carpeta del proyecto.'
  try {
    useStore.setState({ saveError: why, server: 'online', readOnly: false, mode: 'glyph' })
    await onScreen(createElement(StatusBar), async (screen) => {
      const [save] = byClass(screen, 'save')
      expect([save!.textContent, save!.attributes.title]).toEqual([`Error al guardar: ${why}`, why])
    })
  } finally { useStore.setState(was, true) }
})

test('only what the app was given can be cut in the save state, and it is whole in its tooltip', async () => {
  const was = S(), piece = useLettering.getState(), why = 'El disco está lleno y no se pudo escribir nada en la carpeta del proyecto.'
  try {
    useStore.setState({ saveError: why, server: 'online', readOnly: false, mode: 'glyph' })
    await onScreen(createElement(StatusBar), async (screen) => {
      const state = (): unknown[] => { const [save] = byClass(screen, 'save'); return [save!.textContent, save!.attributes.title, byClass(save!, 'given')[0]?.textContent] }
      expect(state()).toEqual([`Error al guardar: ${why}`, why, why])
      // the lab is away: the state does not say the reason, and nothing of it is cut
      await act(async () => useStore.setState({ server: 'offline' }))
      expect(state()).toEqual(['Guardado en este navegador', undefined, undefined])
      await act(async () => useStore.setState({ server: 'online', saveError: null }))
      expect(state().slice(1)).toEqual([undefined, undefined])
      // a piece: its own error, and not that of the typeface; then its name
      await act(async () => { useStore.setState({ saveError: why, mode: 'lettering' }); useLettering.setState({ comp: newComposition('una-pieza', 'x'), dirty: true, error: `No se pudo guardar tras 4 intentos: ${why} Pulsa Guardar.` }) })
      expect(state()).toEqual([`No se pudo guardar tras 4 intentos: ${why} Pulsa Guardar.`, `${why} Pulsa Guardar.`, `${why} Pulsa Guardar.`])
      await act(async () => useLettering.setState({ error: 'Conflicto de revisión' }))
      expect(state()).toEqual(['Conflicto de revisión', undefined, undefined])
      await act(async () => useLettering.setState({ error: null, dirty: false, serverRev: 3 }))
      expect(state()).toEqual(['una-pieza · rev 3', 'una-pieza', 'una-pieza'])
    })
  } finally { useStore.setState(was, true); useLettering.setState(piece, true) }
})

test('a message that says where work went, and has no button to get it, is kept until it has been read', async () => {
  const code = await Bun.file(new URL('../lib/persistence.ts', import.meta.url)).text()
  const where = code.split('\n').filter((line) => /\.toast\(\{ text: .*(instantáneas|papelera)/.test(line) && !line.includes('action:'))
  expect([where.length, where.filter((line) => !line.includes('keep: true'))]).toEqual([3, []])
})

test('the stylesheet: the foot lies over nothing, the room for the number is kept, no text is cut and no word widens the page', async () => {
  const css = (await Bun.file(new URL('../styles.css', import.meta.url)).text()).replace(/\/\*[^]*?\*\//g, '')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1]!.trim(), m[2]!] as const), of = (at: RegExp) => rules.filter(([s]) => at.test(s)).map(([, r]) => r)
  expect(of(/\.foot\b/).length).toBeGreaterThan(0)
  expect(of(/\.(foot|toasts?)\b/).filter((r) => /position|z-index|transform|margin/.test(r))).toEqual([])
  // the message has its width first; the state is never narrower than the app's own words and its buttons, whatever it was given to say
  expect(of(/^\.foot$/).join()).toMatch(/display: grid; grid-template-columns: minmax\(0, max-content\) minmax\(min-content, 1fr\);/)
  expect(of(/^\.save$/)).toEqual([' display: flex; white-space: pre; '])
  expect(of(/^\.given$/)).toEqual([' display: grid; grid-template-columns: minmax(2em, max-content); '])
  expect(of(/^\.given > span$/)).toEqual([' overflow: hidden; text-overflow: ellipsis; '])
  expect(of(/\.(save|statusbar|foot|toasts?)\b/).filter((r) => /max-width|\dvw/.test(r))).toEqual([])
  expect(of(/^\.statusbar \.grow$/).join()).toMatch(/width: 0;/)
  // an error is red, and what is said again comes up again
  expect(of(/^\.toast\.error$/).join()).toMatch(/background: var\(--red\)/)
  expect(of(/^\.toast \.again$/).join()).toMatch(/animation: again /)
  expect(of(/^\.unread$/)).toEqual([' flex: none; width: 20px; '])
  expect(of(/\.toasts?\b(?!.*statusbar)/).filter((r) => /ellipsis|nowrap|overflow:|height: \d+px;.*overflow/.test(r))).toEqual([])
  expect(of(/^\.toast \.grow$/).join()).toMatch(/min-width: 0;.*overflow-wrap: anywhere/)
  expect(of(/^\.toast\[data-settled='false'\] \.btn$/).join()).toMatch(/opacity.*pointer-events: none/)
})

/** Saves by an agent, as they come: each ends the way back of the one before. */
const saves = () => {
  let last = 0
  return (n: number) => ((last = n), say(`Rev ${n}.`, { about: 'saves:a', tone: 'agent', action: { ...offer.action, can: () => last === n } }))
}
const told = async (screen: Fake) => {
  const all: string[] = []
  for (; seen(screen).length; await closeShown(screen)) all.push(...shown(screen))
  return all
}

test('a later message about the same thing takes the earlier away, seen or not; one about another thing stays', () =>
  messages(async (screen) => {
    const save = saves()
    await say('Una.', offer)
    await way.pointer.enter(screen)
    for (const n of [2, 3, 4, 5]) await save(n)
    await say('Rev 9 de otra.', { about: 'saves:b', tone: 'agent' })
    expect(shown(screen)).toEqual(['Una.'])
    await way.pointer.leave(screen)
    expect(await told(screen)).toEqual(['Rev 9 de otra.', 'Rev 5.', 'Una.'])
  }))

test('an error goes when a later message says that the same thing went well, and not for any other', () =>
  messages(async (screen) => {
    await say('No se pudo copiar css.', { ...error, about: 'copy:CSS' })
    await say('No se pudo copiar tokens.', { ...error, about: 'copy:Tokens' })
    await say('CSS copiado.', { about: 'copy:CSS' })
    expect(await told(screen)).toEqual(['CSS copiado.', 'No se pudo copiar tokens.'])
  }))

test('a message that takes the place of one in use takes no press for half a second, and the use goes on', () =>
  messages(async (screen) => {
    const save = saves()
    await save(2)
    await way.pointer.enter(screen)
    await pass(600)
    await save(3)
    expect([shown(screen), seen(screen)[0]!.attributes['data-settled']]).toEqual([['Rev 3.'], 'false'])
    await say('Falló.', error)
    expect(shown(screen)).toEqual(['Rev 3.'])
  }))

test('a message that came up while the page was hidden has not been on show', async () => {
  const page = globalThis as unknown as { document?: object }, had = page.document, hear = new Set<() => void>()
  const doc = { visibilityState: 'visible', addEventListener: (_: string, f: () => void) => hear.add(f), removeEventListener: (_: string, f: () => void) => hear.delete(f) }
  page.document = doc
  const sight = (state: string) => act(async () => { doc.visibilityState = state; for (const f of [...hear]) f() })
  try {
    await messages(async (screen) => {
      const save = saves()
      await sight('hidden')
      await say('Aviso.')
      for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) await save(n)
      await sight('visible')
      expect(await told(screen)).toEqual(['Rev 8.', 'Aviso.'])
      // in sight with the same message up, it has been on show from then on
      await sight('hidden')
      await say('Otro.')
      await sight('visible')
      await say('Una.', offer)
      expect(await told(screen)).toEqual(['Una.'])
    })
  } finally { page.document = had }
})

test('the focus on the row itself ends the use of the keyboard: a touch on a pale button leaves it there', () =>
  messages(async (screen) => {
    const itself = { matches: () => false }
    await say('Una.', offer)
    await way.keyboard.enter(screen)
    await send(screen, 'onFocus', { target: itself, currentTarget: itself })
    await say('Falló.', error)
    expect(shown(screen)).toEqual(['Falló.'])
  }))

test('a failure changed nothing: it takes away an earlier failure about the same thing, and not what is still true', () =>
  messages(async (screen) => {
    await say('En la papelera.', { ...offer, about: 'trash:a' })
    await say('No se pudo.', { ...error, about: 'trash:a' })
    await say('Tampoco ahora.', { ...error, about: 'trash:a' })
    expect(await told(screen)).toEqual(['Tampoco ahora.', 'En la papelera.'])
    await say('En la papelera.', { ...offer, about: 'trash:a' })
    await say('No se pudo.', { ...error, about: 'trash:a' })
    await say('De vuelta.', { about: 'trash:a' })
    expect(await told(screen)).toEqual(['De vuelta.'])
  }))

test('what went well in silence takes away what was said of it, and nothing else', () =>
  messages(async (screen) => {
    await say('No se pudo aceptar.', { ...error, about: 'proposal:1' })
    await say('No se pudo aceptar la otra.', { ...error, about: 'proposal:2' })
    await act(async () => S().settle('proposal:1'))
    expect(await told(screen)).toEqual(['No se pudo aceptar la otra.'])
  }))

test('an offer to keep whose button cannot do its work now waits out of sight, and comes up when it can', () =>
  messages(async (screen) => {
    const here = S().project, other = { ...here, id: 'otra' }, go = (project: typeof here) => act(async () => useStore.setState({ project }))
    try {
      await say('Hay cambios.', { keep: true, action: { ...offer.action, can: () => S().project.id === here.id } })
      await say('Copiado.')
      await go(other)
      await pass(4600)
      expect(shown(screen)).toEqual([])
      await pass(60_000)
      await go(here)
      expect([shown(screen), buttons(screen).length]).toEqual([['Hay cambios.'], 2])
      await pass(9100)
      expect(S().toasts).toEqual([])
      // one that is not to be kept is over the first time
      await say('Aplicada.', { action: { ...offer.action, can: () => S().project.id === here.id } })
      await say('Copiado.')
      await go(other)
      await go(here)
      expect(await told(screen)).toEqual(['Copiado.'])
    } finally { useStore.setState({ project: here }) }
  }))

test('«Recuperar», covered while another typeface opens, waits and is there on the way back', async () => {
  const kept = { ...disk }, was = S().project, as = (id: string) => ({ ...newProject(id, id.toUpperCase()), rev: 1 }), here = as('recuperar'), other = as('otra')
  const held = new Map<string, unknown>([['open/recuperar/gone', { at: Date.now() - 60_000, project: { ...here, meta: { ...here.meta, designer: 'D' } } }]])
  const go = (project: typeof here) => act(async () => useStore.setState({ project, saved: project }))
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, v), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), read: async (keys: string[]) => keys.map((k) => held.get(k)),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) v === undefined ? held.delete(k) : held.set(k, v) },
  })
  try {
    await messages(async (screen) => {
      await go(here)
      await act(() => recover('recuperar'))
      const offered = shown(screen)
      expect(offered).toEqual([expect.stringMatching(/^Hay cambios de las /)])
      await say('CSS copiado al portapapeles.')
      await go(other)
      await closeShown(screen)
      expect(shown(screen)).toEqual([])
      await pass(60_000)
      await go(here)
      expect([shown(screen), buttons(screen).map((b) => b.textContent)]).toEqual([offered, expect.arrayContaining(['Recuperar'])])
    })
  } finally {
    Object.assign(disk, kept)
    useStore.setState({ project: was, saved: was, snapshots: [] })
  }
})
