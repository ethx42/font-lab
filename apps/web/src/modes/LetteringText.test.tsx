/// <reference types="bun" />
import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { LIMITS, LiquidCaptionSchema, newComposition, parseComposition, type Composition } from '@lab/lettering'
import { act, createElement, Fragment } from 'react'
import { DraftField } from '../components/DraftField'
import { StatusBar } from '../components/Chrome'
import { CommandPalette } from '../components/CommandPalette'
import { LetteringInspector } from '../components/LetteringInspector'
import { api, ApiError } from '../lib/api'
import { ACCEPT_HOLD, SAVE_RETRY, backUpPiece, choosePiece, createComposition, leavePiece, loadLettering, onLetteringEvent, resolveLetteringConflict, saveByHand, saveLettering, startLetteringAutosave, useLettering } from '../lib/lettering'
import { advanceLitter, litterOf, openCriadero, pick, saveCriadero, useCriadero } from '../lib/criadero'
import { letteringKind } from '../lib/criadero-lettering'
import { keepsItsSaves } from '../lib/saves.fixture'
import { disk } from '../lib/copies'
import { useStore } from '../lib/store'
import { useGlobalKeys } from '../App'
import { Fake, fieldOf, onScreen, toWindow, withActive } from '../lib/dom.fixture'
import { Lettering } from './Lettering'

const real = { ...api.lettering }, was = { font: useStore.getState(), piece: useLettering.getState() }
const piece = newComposition('rotulo', 'nasqa', { seed: 7, finish: { kind: 'mono' } })
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const L = () => useLettering.getState()
/** Every text the piece had: none may be one that cannot be saved. */
let texts: string[] = [], stop = () => {}, forgetSaves = () => {}
const open = (comp: Composition) => useLettering.setState({ projectId: 'espina', comp, serverRev: 3, past: [], future: [], dirty: false, gestureStart: null, conflict: null })
beforeEach(() => {
  useStore.setState({ server: 'online', booted: false, readOnly: false, project: newProject('espina', 'Espina'), mode: 'lettering' })
  Object.assign(api.lettering, { list: async () => [], proposals: async () => [], get: async () => piece })
  open(piece)
  forgetSaves = keepsItsSaves()
  texts = []
  stop = useLettering.subscribe((s) => { if (s.comp && s.comp.text !== texts.at(-1)) texts.push(s.comp.text) })
})
afterEach(() => {
  stop()
  forgetSaves()
  Object.assign(api.lettering, real)
  useStore.setState(was.font, true)
  useLettering.setState(was.piece, true)
})
const textOf = (screen: Fake) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Texto')!)
const typing = (run: (field: ReturnType<typeof textOf>, screen: Fake) => Promise<void>) => onScreen(createElement(Lettering), (screen) => run(textOf(screen), screen))
const state = () => [L().comp!.text, L().past.map((e) => e.comp.text), L().gestureStart === null]
const note = (screen: Fake, field: ReturnType<typeof textOf>) => screen.all('SPAN').find((n) => 'id' in n.attributes && n.attributes.id === field.prop('aria-describedby'))?.textContent

test('a word deleted letter by letter goes to its last letter, and the next word is typed in the empty field', () =>
  typing(async (field) => {
    await field.backspace(5)
    expect(field.shown).toBe('')
    await field.type('sol')
    expect([field.shown, L().comp!.text]).toEqual(['sol', 'sol'])
    await field.blur()
    expect(state()).toEqual(['sol', ['nasqa'], true])
    await act(async () => L().undo())
    expect(L().comp!.text).toBe('nasqa')
  }))

test('a field left empty gives the word back, with no step to undo and nothing to save', () =>
  typing(async (field) => {
    await field.backspace(5)
    expect(field.shown).toBe('')
    await field.blur()
    expect([field.shown, ...state(), L().dirty]).toEqual(['nasqa', 'nasqa', [], true, false])
  }))

test('however the gesture is closed with the field empty, no leftover letter becomes the piece', () =>
  typing(async (field) => {
    await field.backspace(5)
    // what a change of mode, another window or leaving the page do
    await act(async () => L().endGesture())
    expect([...state(), L().dirty]).toEqual(['nasqa', [], true, false])
  }))

test('an empty field says why, and never gives the piece a text it cannot have', () =>
  typing(async (field, screen) => {
    expect([field.prop('aria-invalid'), field.prop('aria-describedby')]).toEqual([undefined, undefined])
    await field.backspace(5)
    expect([field.prop('aria-invalid'), note(screen, field)]).toEqual([true, 'Escribe al menos una letra. Si sales, queda «nasqa».'])
    await field.key('Enter')
    expect(field.shown).toBe('')
    await field.type(' ')
    expect([field.shown, field.prop('aria-invalid')]).toEqual([' ', true])
    await field.type('a')
    expect([field.shown, field.prop('aria-invalid')]).toEqual([' a', undefined])
    for (const text of texts) expect(() => parseComposition({ ...piece, text })).not.toThrow()
  }))

test('Escape gives the word back, also when what is typed could stay; Enter keeps it', () =>
  typing(async (field) => {
    await field.type('x')
    await field.key('Escape')
    expect([field.shown, ...state()]).toEqual(['nasqa', 'nasqa', [], true])
    await field.type('y')
    await field.key('Enter')
    expect([field.shown, ...state()]).toEqual(['nasqay', 'nasqay', ['nasqa'], true])
  }))

test('a word typed back as it was is not a step', () =>
  typing(async (field) => {
    await field.backspace(2)
    await field.type('qa')
    await field.blur()
    expect([...state(), L().dirty]).toEqual(['nasqa', [], true, false])
  }))

test('a letter still being composed stays in the field; the piece gets it when it is done', () =>
  typing(async (field) => {
    await field.compose(['´'], 'é')
    expect([field.shown, L().comp!.text, texts.filter((t) => t.includes('´'))]).toEqual(['nasqaé', 'nasqaé', []])
    await field.blur()
    expect(L().past.length).toBe(1)
    // a key that belongs to the composition is not the field's
    await field.backspace(6)
    await field.key('Escape', { isComposing: true })
    expect(field.shown).toBe('')
  }))

test('nothing from outside lands under a composition, from its first key', () =>
  typing(async (field) => {
    await field.composing('´')
    expect([field.shown, L().gestureStart !== null, field.prop('aria-invalid')]).toEqual(['nasqa´', true, undefined])
  }))

test('a field taken off the page mid-word leaves its step closed, so the piece is saved', async () => {
  await typing((field) => field.type('x'))
  expect([...state(), L().dirty]).toEqual(['nasqax', ['nasqa'], true, true])
})

test('the limit counts characters, not UTF-16 units, and says what does not fit', () =>
  typing(async (field, screen) => {
    await field.put('👍'.repeat(30))
    expect([...L().comp!.text].length).toBe(30)
    await field.put('n'.repeat(45))
    expect([field.shown.length, L().comp!.text.length, note(screen, field)]).toEqual([45, 40, 'Caben 40 caracteres: el resto queda fuera.'])
    await field.blur()
    expect([field.shown.length, L().past.length]).toEqual([40, 1])
  }))

test('an invisible character pasted with a word does not reach the piece, which could not be saved with it', () =>
  typing(async (field) => {
    await field.put('ho\u200Bla\t')
    expect(L().comp!.text).toBe('hola')
  }))

test('nor does it reach the caption, where it took the whole dashboard down', async () => {
  open(newComposition('pie', 'nano', { source: { kind: 'liquid' }, liquid: { caption: {} } }))
  await onScreen(createElement(LetteringInspector), async (screen) => {
    const lead = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === 'lt-pie-lead')!)
    await lead.put('a\u200Bb')
    await lead.blur()
    expect(L().comp!.liquid!.caption!.lead).toBe('ab')
    // a caption may be empty
    await lead.backspace(2)
    await lead.blur()
    expect([lead.shown, L().comp!.liquid!.caption!.lead, L().past.length]).toEqual(['', '', 2])
    // typed back as it was, it is not a step
    await lead.type('a')
    await lead.backspace()
    await lead.blur()
    expect([L().past.length, L().gestureStart]).toEqual([2, null])
  })
})

test('a change from outside is not mixed with what is typed: it shows when the field is left', () =>
  typing(async (field) => {
    await field.type('x')
    await field.away()
    await act(async () => useLettering.setState({ comp: { ...L().comp!, text: 'agente' }, serverRev: 4 }))
    // the word was whole, so nothing was being typed: the new one shows
    expect(field.shown).toBe('agente')
    await field.backspace(6)
    await field.away()
    await act(async () => useLettering.setState({ comp: { ...L().comp!, text: 'otra' }, serverRev: 5 }))
    expect([field.shown, L().comp!.text]).toEqual(['', 'otra'])
    await field.type('sol')
    await field.blur()
    // whole, and as a step over the one that arrived, which undo brings back
    expect([field.shown, L().comp!.text, L().past.at(-1)!.comp.text]).toEqual(['sol', 'sol', 'otra'])
    await field.backspace(3)
    await field.away()
    await act(async () => useLettering.setState({ comp: { ...L().comp!, text: 'ultima' } }))
    await field.key('Escape')
    await field.blur()
    expect([field.shown, L().comp!.text]).toEqual(['ultima', 'ultima'])
  }))

test('another piece with the same word is another piece', () =>
  typing(async (field) => {
    await field.backspace(5)
    await act(async () => open({ ...piece, name: 'segunda' }))
    expect(field.shown).toBe('nasqa')
  }))

test('going to another window is not leaving: the field stays empty, and nothing is added to the old word', () =>
  typing(async (field) => {
    await field.backspace(5)
    await field.away()
    expect([field.shown, ...state(), L().dirty]).toEqual(['', 'nasqa', [], true, false])
    await field.put(`${field.shown}sol`)
    await field.blur()
    expect(state()).toEqual(['sol', ['nasqa'], true])
    // a word that can stay closes its step there, so it is saved
    await field.type('x')
    await field.away()
    expect([field.shown, ...state()]).toEqual(['solx', 'solx', ['nasqa', 'sol'], true])
  }))

test('a composition begun after a letter keeps that letter', () =>
  typing(async (field) => {
    await field.type('x')
    await field.composing('´')
    expect(L().comp!.text).toBe('nasqax')
    // left half way: nobody finished it
    await field.blur()
    expect([field.shown, L().comp!.text]).toEqual(['nasqax', 'nasqax'])
  }))

test('Ctrl+S in the middle of a word saves the whole word, once', async () => {
  const put = api.lettering.put, sent: string[] = [], wait = { ms: 0 }
  api.lettering.put = (async (_: string, c: Composition) => (sent.push(c.text), await sleep(wait.ms), { ...c, rev: L().serverRev + 1 })) as typeof put
  const doc = globalThis as unknown as { document?: object }, had = doc.document
  doc.document = { activeElement: null }
  const Keys = () => (useGlobalKeys(), createElement(Lettering))
  try {
    await onScreen(createElement(Keys), async (screen) => {
      const w = globalThis.window
      Object.assign(w, { addEventListener() {} })
      const stopSaving = startLetteringAutosave()
      const field = textOf(screen)
      await field.type('x')
      await toWindow('keydown', { key: 's', ctrlKey: true })
      await act(() => sleep(20))
      expect([sent, L().past.length, L().dirty, L().serverRev]).toEqual([['nasqax'], 1, false, 4])
      await act(() => sleep(1000))
      expect(sent).toEqual(['nasqax'])
      // emptied, nothing changed: nothing goes out
      await field.backspace(6)
      await toWindow('keydown', { key: 's', ctrlKey: true })
      await act(() => sleep(20))
      expect([sent.length, field.shown]).toEqual([1, ''])
      stopSaving()
    })
  } finally {
    doc.document = had
  }
})

test('the browser’s undo reaches a field already left: a step of its own, closed', () =>
  typing(async (field) => {
    await field.type('x')
    await field.blur()
    await field.putFromAfar('nas')
    expect([field.shown, ...state()]).toEqual(['nas', 'nas', ['nasqa', 'nasqax'], true])
    // back to nothing, which the piece cannot have: no draft stays in a field nobody is in
    await field.putFromAfar('')
    expect([field.shown, ...state()]).toEqual(['nas', 'nas', ['nasqa', 'nasqax'], true])
  }))

test('Ctrl+Z after leaving with Tab, on the list beside the field, undoes the piece', () => {
  const doc = globalThis as unknown as { document?: object }, had = doc.document
  const Keys = () => (useGlobalKeys(), createElement(Lettering))
  return onScreen(createElement(Keys), async (screen) => {
    const field = textOf(screen)
    await field.type('x')
    doc.document = { activeElement: { tagName: 'INPUT', type: 'text' } }
    await toWindow('keydown', { key: 'z', ctrlKey: true })
    expect(L().comp!.text).toBe('nasqax')
    await field.blur()
    doc.document = { activeElement: { tagName: 'SELECT' } }
    await toWindow('keydown', { key: 'z', ctrlKey: true })
    expect(L().comp!.text).toBe('nasqa')
    await toWindow('keydown', { key: 'y', ctrlKey: true })
    expect(L().comp!.text).toBe('nasqax')
  }).finally(() => (doc.document = had))
})

test('Ctrl+Z after leaving a caption with Tab, in the next one, undoes the whole word; one typed in keeps the browser’s undo', () => {
  open(newComposition('pie', 'nano', { source: { kind: 'liquid' }, liquid: { caption: {} } }))
  const Keys = () => (useGlobalKeys(), createElement(LetteringInspector))
  const undo = () => toWindow('keydown', { key: 'z', ctrlKey: true })
  return withActive((is) => onScreen(createElement(Keys), async (screen) => {
    const [lead, line] = ['lt-pie-lead', 'lt-pie-1'].map((id) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === id)!))
    const now = () => [lead.shown, line.shown, L().past.length, L().gestureStart]
    const was = now()
    await lead.focus()
    await lead.put('hola')
    await lead.blur()
    await line.focus()
    is(line.active)
    await undo()
    expect(now()).toEqual(was)
    await toWindow('keydown', { key: 'z', ctrlKey: true, shiftKey: true })
    expect(now()).toEqual(['hola', was[1], 1, null])
    // typed in: the keys are the field's
    await line.type('x')
    is(line.active)
    await undo()
    expect([line.shown, L().past.length]).toEqual([`${was[1]}x`, 1])
    // back at its own word by the browser's undo: the keys are still the browser's, which can bring it again
    await line.browserUndo(String(was[1]))
    is(line.active)
    await undo()
    expect([line.shown, lead.shown, L().past.length]).toEqual([String(was[1]), 'hola', 1])
  }))
})

test('the browser’s undo that goes on into a field already left changes nothing there; in the field it goes on', () => {
  open(newComposition('pie', 'nano', { source: { kind: 'liquid' }, liquid: { caption: {} } }))
  return onScreen(createElement(LetteringInspector), async (screen) => {
    const lead = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === 'lt-pie-lead')!)
    await lead.focus()
    await lead.put('hola')
    await lead.browserUndo('hol')
    expect(lead.shown).toBe('hol')
    await lead.put('hola')
    await lead.blur()
    for (const how of ['historyUndo', 'historyRedo']) await lead.browserUndo(how === 'historyUndo' ? 'hol' : 'holas', how)
    await lead.focus()
    await lead.blur()
    expect([lead.shown, L().comp!.liquid!.caption!.lead, L().past.length, L().gestureStart]).toEqual(['hola', 'hola', 1, null])
  })
})

/** What the stylesheet says of these classes. */
const css = async (selector: string) => {
  const all = await Bun.file(new URL('../styles.css', import.meta.url)).text(), at = all.indexOf(`\n${selector} {`)
  return at < 0 ? '' : all.slice(all.indexOf('{', at) + 1, all.indexOf('}', at))
}
test('a note is never over the controls of the bar: it hangs from the bar, below its last row', () =>
  typing(async (field, screen) => {
    await field.backspace(5)
    const said = screen.all('SPAN').find((n) => n.attributes.id === field.prop('aria-describedby'))!
    expect([said.attributes.class, said.parentNode!.attributes.class, said.parentNode!.parentNode!.attributes.class]).toEqual(['draft-note', 'draft', 'subbar'])
    // what the note is placed from is the bar, whatever its rows, not the field; and it ends where the bar does, before the panel beside it
    expect([await css('.subbar'), await css('.subbar .draft')]).toEqual([expect.stringContaining('position: relative'), expect.stringContaining('position: static')])
    const at = await css('.subbar .draft-note')
    for (const rule of ['left: var(--s3)', 'top: calc(100% +', 'max-width: calc(100% - 2 * var(--s3))']) expect(at).toContain(rule)
    // a letter under it can still be dragged
    expect(await css('.draft-note')).toContain('pointer-events: none')
    // in the form of a new piece the field is in the last row, and nothing follows
    await act(async () => useLettering.setState({ comp: null }))
    const row = screen.all('INPUT')[0]!.parentNode!.parentNode!
    expect([row.attributes.class, row.parentNode!.childNodes.at(-1) === row]).toEqual(['row', true])
  }))

test('nor over words a person needs: every strip is above the bar, and only the drawing is below it', () =>
  typing(async (_, screen) => {
    const bar = screen.all('DIV').find((n) => n.attributes.class === 'subbar')!, before = () => bar.parentNode!.childNodes.slice(0, bar.parentNode!.childNodes.indexOf(bar)).map((n) => n.textContent)
    const { stage } = L(), strips = { left: [{ window: 'otra', project: 'espina', comp: piece, at: 0, rev: 3 }], conflict: { ...piece, rev: 4 } }
    await act(async () => useLettering.setState({ stage: { ...stage!, chars: ['ж'], letters: [] }, ...strips } as never))
    expect(before()).toEqual([expect.stringContaining('«rotulo» tiene cambios'), expect.stringContaining('El servidor tiene la rev 4'), expect.stringContaining('Sin dibujo todavía: ж')])
    expect(bar.parentNode!.childNodes.slice(bar.parentNode!.childNodes.indexOf(bar) + 1).map((n) => n.attributes.role)).not.toContain('status')
    // the bar is the same one, so the field keeps the keyboard when a strip comes or goes
    await act(async () => useLettering.setState({ stage, left: [], conflict: null }))
    expect([screen.all('DIV').find((n) => n.attributes.class === 'subbar') === bar, before().length]).toEqual([true, 0])
  }))

test('a save that lands while the field is empty leaves no step and no other save', () =>
  typing(async (field) => {
    let land = () => {}
    const sent: string[] = []
    api.lettering.put = (async (_: string, c: Composition) => (sent.push(c.text), await new Promise<void>((r) => (land = r)), { ...c, rev: 4 })) as typeof api.lettering.put
    await field.type('x')
    await act(async () => L().endGesture())
    const saving = saveLettering()
    await field.backspace(6)
    await act(async () => (land(), await saving))
    await field.blur()
    expect([sent, state(), L().dirty, L().serverRev, L().comp!.rev]).toEqual([['nasqax'], ['nasqax', ['nasqa'], true], false, 4, 4])
    // and one that lands on a changed word leaves the change to be saved
    await field.type('y')
    await field.blur()
    const next = saveLettering()
    await field.type('z')
    await act(async () => (land(), await next))
    await field.blur()
    expect([L().comp!.text, L().dirty]).toEqual(['nasqaxyz', true])
    // on a changed word that goes back to the one saved, nothing
    const last = saveLettering(), steps = L().past.length
    await field.type('w')
    await act(async () => (land(), await last))
    await field.backspace()
    await field.blur()
    expect([L().comp!.text, L().dirty, L().past.length]).toEqual(['nasqaxyz', false, steps])
  }))

test('a field that goes with its piece leaves nothing to save', async () => {
  await typing(async (field) => {
    await field.type('x')
    await act(async () => useLettering.setState({ comp: null }))
  })
  expect([L().comp, L().past, L().dirty, L().gestureStart]).toEqual([null, [], false, null])
})

test('the note is told once, and Escape closes only the field', () =>
  typing(async (field, screen) => {
    const status = () => screen.all('SPAN').filter((n) => n.attributes.role === 'status').map((n) => n.textContent)
    // there before it has anything to say, or it would not be read aloud
    expect(status()).toEqual([''])
    await field.put('n'.repeat(41))
    const said = status()
    await field.put('n'.repeat(45))
    expect([said[0].length > 0, status()]).toEqual([true, said])
    const around = mock(() => {})
    await field.key('Escape', {}, { stopPropagation: around })
    expect(around).toHaveBeenCalledTimes(1)
  }))

test('the text of a new piece keeps every letter: typing in the middle of a full one drops nothing from the field', () => {
  useStore.setState({ project: newProject('larga', 'Una\u200B tipografía con un nombre que no cabe entero') })
  useLettering.setState({ comp: null, composeWith: 'larga' })
  return typing(async (field, screen) => {
    expect([field.shown.length, field.shown.startsWith('Una tipografía')]).toEqual([40, true])
    const full = 'abcdefghijklmnopqrstuvwxyzabcdefghijklmn'
    await field.put(full)
    await field.put(`aX${full.slice(1)}`)
    await field.put(`aXY${full.slice(1)}`)
    expect([field.shown, note(screen, field)]).toEqual([`aXY${full.slice(1)}`, 'Caben 40 caracteres: el resto queda fuera.'])
    await field.blur()
    expect(field.shown).toBe(`aXY${full.slice(1)}`.slice(0, 40))
    // nothing is made yet: it may be left empty, and then there is nothing to create
    await field.put('')
    await field.blur()
    expect([field.shown, fieldOf(() => screen.all('BUTTON').find((n) => n.textContent.includes('Crear'))!).prop('disabled')]).toEqual(['', true])
    await field.put('ho\u200Bla')
    await field.blur()
    expect(field.shown).toBe('hola')
  })
})

test('a capital in the name of a new piece is not rewritten under the caret; the name is lowercase all the same', () => {
  useLettering.setState({ comp: null })
  return onScreen(createElement(Lettering), async (screen) => {
    const field = fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Nombre de la composición')!)
    await field.put('hAola')
    expect(field.shown).toBe('hAola')
    await field.blur()
    expect(field.shown).toBe('haola')
    await field.put('otra')
    await field.key('Escape')
    expect(field.shown).toBe('haola')
  })
})

test('what an agent saves while the field is empty waits, and arrives when it is left', () =>
  typing(async (field) => {
    api.lettering.list = async () => [{ name: 'rotulo', text: 'agente', source: piece.source, finish: 'mono', rev: 4 }]
    api.lettering.get = async () => ({ ...piece, text: 'agente', rev: 4 })
    await field.put('')
    await act(async () => (onLetteringEvent('lettering:updated', { projectId: 'espina', name: 'rotulo', rev: 4 }), await sleep(20)))
    expect([field.shown, L().comp!.text]).toEqual(['', 'nasqa'])
    await field.blur()
    await act(async () => { for (const end = Date.now() + 5000; L().comp!.text !== 'agente' && Date.now() < end; ) await sleep(5) })
    expect([L().comp!.text, L().serverRev]).toEqual(['agente', 4])
  }))

test('a new piece whose name is taken while its field is empty is renamed as one piece: no step, nothing left to save', () => {
  const sent: string[] = [], answered = Promise.withResolvers<void>()
  Object.assign(api.lettering, {
    put: async (_: string, c: Composition) => {
      sent.push(`${c.name}: ${c.text}`)
      if (sent.length > 1) return { ...c, rev: 1 }
      await answered.promise
      throw new ApiError(409, { error: 'revision conflict' }, 'revision conflict')
    },
    get: async () => ({ ...piece, text: 'ajena', rev: 2 }),
    list: async () => [{ name: 'rotulo', text: 'ajena', source: piece.source, finish: 'mono', rev: 2 }],
  })
  useLettering.setState({ comp: { ...piece, rev: 0 }, serverRev: 0, saved: null, dirty: true })
  return typing(async (field) => {
    let saving!: Promise<void>
    await act(async () => void (saving = saveLettering()))
    await field.backspace(5)
    await act(async () => (answered.resolve(), await saving))
    expect([L().comp!.name, field.shown, sent]).toEqual(['rotulo-2', '', ['rotulo: nasqa', 'rotulo-2: nasqa']])
    await field.blur()
    expect([field.shown, ...state(), L().dirty]).toEqual(['nasqa', 'nasqa', [], true, false])
  })
})

/** The lab holds `rev` 3 and refuses, as the real one, a save made on another. `sent`: what each save carried. `held`: saves stop there until it is called. */
type Lab = { agent: (text: string) => Promise<void>; lab: () => Composition; sent: Composition[]; hold: () => () => void }
const inLab = async (run: (lab: Lab) => Promise<void>) => {
  let there: Composition = { ...piece, rev: 3 }, gate: Promise<void> | undefined
  const sent: Composition[] = []
  useLettering.setState({ comp: there, saved: there, serverRev: 3, serverMark: null })
  Object.assign(api.lettering, {
    list: async () => [{ name: 'rotulo', text: there.text, source: piece.source, finish: 'mono', rev: there.rev }], get: async () => there,
    put: async (_: string, c: Composition) => {
      sent.push(c)
      await gate
      if (c.rev !== there.rev) throw new ApiError(409, null, 'rev')
      return (there = { ...c, rev: there.rev! + 1 })
    },
  })
  await run({
    sent, lab: () => there,
    hold: () => {
      const { promise, resolve } = Promise.withResolvers<void>()
      gate = promise
      return () => ((gate = undefined), resolve())
    },
    agent: (text) => act(async () => {
      there = { ...there, text, rev: there.rev! + 1 }
      onLetteringEvent('lettering:updated', { projectId: 'espina', name: 'rotulo', rev: there.rev, author: 'agente' })
      await sleep(20)
    }),
  })
}
const withAgent = (run: (field: ReturnType<typeof textOf>, lab: Lab) => Promise<void>) => inLab((lab) => typing((field) => run(field, lab)))
const ctrlS = () => act(async () => void (await saveByHand()))
/** Left, and what is not saved sent. */
const leaveAndSave = async (field: { blur: () => Promise<void> }) => {
  await field.blur()
  await act(async () => { await saveLettering(); await sleep(20) })
}

test('Ctrl+S in the middle of a word, an agent saves, and the word goes on: the agent’s save is not written over without a question', () =>
  withAgent(async (field, { agent, lab }) => {
    await field.type('x')
    await ctrlS()
    expect(lab().text).toBe('nasqax')
    await agent('agente')
    await field.type('y')
    await leaveAndSave(field)
    expect([lab().text, L().conflict?.text, L().comp!.text]).toEqual(['agente', 'agente', 'nasqaxy'])
  }))

test('… and left with nothing more typed, the agent’s save shows', () =>
  withAgent(async (field, { agent }) => {
    await field.type('x')
    await ctrlS()
    await agent('agente')
    await field.blur()
    await act(() => sleep(20))
    expect([field.shown, L().comp!.text, L().conflict, L().past.map((e) => e.comp.text)]).toEqual(['agente', 'agente', null, ['nasqa', 'nasqax']])
  }))

test('… and Ctrl+Z in the field after Ctrl+S is over the designer’s own word: the agent’s save waits, and is asked about', () =>
  withAgent(async (field, { agent, lab }) => {
    await field.focus()
    await field.type('x')
    await ctrlS()
    await agent('agente')
    await field.browserUndo('nasqa')
    await leaveAndSave(field)
    expect([lab().text, L().conflict?.text, L().comp!.text]).toEqual(['agente', 'agente', 'nasqa'])
  }))

test('Ctrl+S in the middle of a word leaves it saved, and each part of the word a step; with nothing more typed, one step and no other save', () =>
  withAgent(async (field, { sent }) => {
    await field.type('x')
    await ctrlS()
    // the field still holds the step, and what it holds is saved
    expect([L().dirty, L().gestureStart === L().comp, L().comp!.rev]).toEqual([false, true, 4])
    await ctrlS()
    await ctrlS()
    expect([sent.length, L().past.length]).toEqual([1, 1])
    await field.type('y')
    await ctrlS()
    await field.blur()
    expect([sent.map((c) => c.text), ...state(), L().dirty]).toEqual([['nasqax', 'nasqaxy'], 'nasqaxy', ['nasqa', 'nasqax'], true, false])
  }))

test('Ctrl+S while a save is on its way saves what there is by then, without waiting for the field to be left', () =>
  withAgent(async (field, { sent, lab, hold }) => {
    const land = hold()
    await field.type('x')
    let first!: unknown, second!: unknown
    await act(async () => void (first = saveByHand()))
    await field.type('y')
    await act(async () => void (second = saveByHand()))
    await act(async () => (land(), await first, await second))
    expect([sent.map((c) => c.text), lab().text, L().dirty, L().past.map((e) => e.comp.text)]).toEqual([['nasqax', 'nasqaxy'], 'nasqaxy', false, ['nasqa', 'nasqax']])
  }))

test('no copy is written in this browser for a word that Ctrl+S has just saved', () =>
  withAgent(async (field) => {
    const had = globalThis.window
    Object.assign(had, { addEventListener() {} })
    const stopSaving = startLetteringAutosave()
    try {
      await field.type('x')
      await ctrlS()
      // what a copy that could not be written, or one that was, leaves said
      useLettering.setState({ uncopied: false, copied: null })
      await act(() => sleep(500))
      expect([L().uncopied, L().copied]).toEqual([false, null])
    } finally {
      stopSaving()
    }
  }))

test('a message’s «Deshacer», with the field holding a step that changed nothing since Ctrl+S, takes back what it is about', () =>
  withAgent(async (field, { agent }) => {
    await agent('agente')
    const action = useStore.getState().toasts.at(-1)!.action!
    await field.type('x')
    await field.backspace()
    await ctrlS()
    expect([L().gestureStart !== null, action.can!()]).toEqual([true, true])
    await act(async () => void expect(action.run()).toBe(true))
    expect([L().comp!.text, L().gestureStart]).toEqual(['nasqa', null])
  }))

// These two cover a drag while the keys of the shortcut are still down: the slider takes any key released as the end of its step, those keys too.
test('Ctrl+S in the middle of a drag saves once, and the drag goes on as one more step', () =>
  inLab(({ sent, lab, agent }) => onScreen(createElement(LetteringInspector), async (screen) => {
    const slider = fieldOf(() => screen.all('INPUT').find((n) => 'aria-valuetext' in n.attributes)!)
    const [min, max] = [String(slider.prop('min')), String(slider.prop('max'))]
    await slider.put(max)
    await ctrlS()
    expect([sent.length, L().past.length, L().dirty, L().gestureStart !== null]).toEqual([1, 1, false, true])
    const saved = lab()
    await slider.put(min)
    await slider.blur()
    expect([L().past.length, L().past[1]!.comp.layout, L().gestureStart]).toEqual([2, saved.layout, null])
    // an agent saves while the next drag is held, after its Ctrl+S: it waits, and is asked about if the drag goes on
    await act(async () => { await saveLettering(); await sleep(20) })
    await slider.put(max)
    await ctrlS()
    await agent('agente')
    expect(L().comp!.text).toBe('nasqa')
    await slider.put(min)
    await leaveAndSave(slider)
    expect([lab().text, L().conflict?.text]).toEqual(['agente', 'agente'])
  })))

test('… and a drag left as Ctrl+S saved it shows what an agent saved meanwhile', () =>
  inLab(({ agent }) => onScreen(createElement(LetteringInspector), async (screen) => {
    const slider = fieldOf(() => screen.all('INPUT').find((n) => 'aria-valuetext' in n.attributes)!)
    await slider.put(String(slider.prop('max')))
    await ctrlS()
    await agent('agente')
    expect(L().comp!.text).toBe('nasqa')
    await slider.blur()
    await act(() => sleep(20))
    expect([L().comp!.text, L().conflict, L().past.length]).toEqual(['agente', null, 2])
  })))

/** The bar and the inspector of the piece in the lab, and its number boxes. */
const numbered = (run: (by: (name: string) => ReturnType<typeof fieldOf>, lab: Lab) => Promise<void>) =>
  inLab((lab) => onScreen(createElement(Fragment, null, createElement(Lettering), createElement(LetteringInspector)), (screen) =>
    run((name) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === name)!), lab)))
const held = () => [L().gestureStart, L().conflict]

test('a number is for the letter it was typed for, whichever is chosen by the time the box is left, and so is the name of its step', () =>
  numbered(async (by) => {
    await act(async () => useLettering.setState({ selected: 0 }))
    const field = by('Escala valor')
    await field.focus()
    await field.put('1.5')
    // a letter is chosen as it is pressed, before the box hears that it was left
    await act(async () => useLettering.setState({ selected: 3 }))
    await field.blur()
    expect([L().comp!.letters[0]?.scale, L().comp!.letters[3]?.scale, L().past.map((e) => e.label)]).toEqual([1.5, undefined, ['Escala: letra 1']])
  }))

test('the number of a piece typed again another way is no step, nothing to save, and what could be redone stays', () =>
  numbered(async (by, { sent }) => {
    const field = by('Crecimiento valor'), before = field.shown
    await field.focus()
    await field.put(`${before}0`)
    await field.blur()
    expect([L().past.length, L().dirty, sent.length, ...held()]).toEqual([0, false, 0, null, null])
    await field.put('0.1')
    await field.blur()
    await act(async () => void L().undo())
    await field.focus()
    await field.put(`${field.shown}0`)
    await field.blur()
    await act(async () => void L().redo())
    expect(field.shown).toBe('0.10')
  }))

test('a number of a letter half typed holds its piece: an agent’s save leaves the letter chosen, and the number is there on leaving', () =>
  numbered(async (by, { agent }) => {
    await act(async () => useLettering.setState({ selected: 0 }))
    const field = by('Escala valor')
    await field.focus()
    await field.put('1.5')
    await agent('nasqo')
    expect([L().selected, field.shown]).toEqual([0, '1.5'])
    await field.blur()
    expect([L().comp!.letters[0]?.scale, field.shown]).toEqual([1.5, '1.50'])
  }))

test('a number half typed is nothing in the piece: an agent’s save of it is taken under it, and the number goes on top, with no question', () =>
  numbered(async (by, { agent, lab }) => {
    const field = by('Crecimiento valor')
    await field.focus()
    await field.put('0.1')
    await agent('agente')
    expect([L().comp!.text, field.shown]).toEqual(['agente', '0.1'])
    await leaveAndSave(field)
    expect([lab().text, lab().style.grow, L().comp!.text, ...held(), L().past.map((e) => e.label)]).toEqual(['agente', 0.1, 'agente', null, null, ['Cambio remoto (agente)', 'Crecimiento']])
  }))

test('… a number of a letter the agent’s save no longer has goes with the letter: nothing is sent, asked or held', () =>
  numbered(async (by, { agent, lab, sent }) => {
    await act(async () => useLettering.setState({ selected: 3 }))
    const field = by('Escala valor')
    await field.focus()
    await field.put('1.5')
    await agent('nas')
    await act(() => sleep(20))
    expect([L().selected, lab().text, lab().letters.filter(Boolean), sent.length, ...held(), L().past.map((e) => e.label)]).toEqual([null, 'nas', [], 0, null, null, ['Cambio remoto (agente)']])
  }))

test('… and Ctrl+S with the number half typed puts none of it in the piece: the agent’s save that comes next is taken under it too', () =>
  numbered(async (by, { agent, lab }) => {
    const field = by('Crecimiento valor')
    await field.focus()
    await field.put('0.1')
    await ctrlS()
    await agent('agente')
    expect([L().comp!.text, field.shown]).toEqual(['agente', '0.1'])
    await leaveAndSave(field)
    expect([lab().text, lab().style.grow, ...held()]).toEqual(['agente', 0.1, null, null])
  }))

test('… and an arrow still held is in the piece: the agent’s save waits, as for a drag', () =>
  numbered(async (by, { agent }) => {
    const field = by('Crecimiento valor')
    await field.focus()
    await field.key('ArrowUp')
    await agent('agente')
    expect(L().comp!.text).toBe('nasqa')
  }))

/** Two pieces of the same typeface in a lab, «uno» open in the whole page. `pick` asks for the other in the list; `land` lets its read arrive. */
type Two = { pick: (name: string) => Promise<void>; land: () => Promise<void>; there: Map<string, Composition>; sent: string[]; slowSave: () => () => void; screen: Fake; by: (id: string) => ReturnType<typeof fieldOf>; on: () => string | undefined }
const between = async (run: (two: Two) => Promise<void>, kind: 'liquid' | 'organic' = 'liquid') => {
  const made = (name: string, line: string) => ({
    ...newComposition(name, name, { seed: 7, source: { kind }, finish: { kind: 'mono' } }), rev: 1,
    ...(kind === 'liquid' ? { liquid: { ...newComposition(name, name, { source: { kind } }).liquid!, caption: { lead: `${name}-lead`, lines: [line, ''] as [string, string] } } } : {}),
  }) as Composition
  const there = new Map([['uno', made('uno', 'A-uno')], ['dos', made('dos', 'B-uno')]]), sent: string[] = [], waiting: (() => void)[] = []
  let gate: Promise<void> | undefined
  Object.assign(api.lettering, {
    list: async () => [...there.values()].map((c) => ({ name: c.name, text: c.text, source: c.source, finish: 'mono', rev: c.rev })),
    get: async (_: string, name: string) => { if (name === 'dos') await new Promise<void>((r) => waiting.push(r)); return there.get(name)! },
    put: async (_: string, c: Composition) => {
      // a piece just made has no caption, and an organic one no liquid section
      sent.push(`${c.name}: ${c.text} ${c.liquid?.caption?.lines[0] ?? ''}`)
      await gate
      if (c.rev !== (there.get(c.name)?.rev ?? 0)) throw new ApiError(409, null, 'rev')
      const saved = { ...c, rev: c.rev! + 1 }
      there.set(c.name, saved)
      return saved
    },
  })
  const uno = there.get('uno')!
  useLettering.setState({ projectId: 'espina', comp: uno, saved: uno, serverRev: 1, serverMark: null })
  await onScreen(createElement(Fragment, null, createElement(Lettering), createElement(LetteringInspector)), async (screen) => {
    const list = fieldOf(() => screen.all('SELECT').find((n) => n.attributes['aria-label'] === 'Composición')!)
    await run({
      there, sent, screen, on: () => L().comp?.name,
      by: (id) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === id)!),
      pick: async (name) => { await list.put(name); await act(() => sleep(5)) },
      land: () => act(async () => { for (let i = 0; i < 4; i++) { waiting.splice(0).forEach((go) => go()); await sleep(5) } }),
      slowSave: () => { const { promise, resolve } = Promise.withResolvers<void>(); gate = promise; return () => ((gate = undefined), resolve()) },
    })
  })
}
const line = (c?: Composition) => c?.liquid?.caption?.lines[0]

test('a piece that arrives while a word is being typed in another does not take its place: the word stays whole, and the piece opens when it is chosen again', () =>
  between(async ({ pick, land, there, by, on }) => {
    const field = by('lt-pie-1')
    await pick('dos')
    await field.focus()
    await field.type('Z')
    await land()
    await field.type('Q')
    await field.blur()
    await land()
    // nothing is left waiting: letting go opens nothing
    expect([on(), field.shown, line(there.get('dos')), L().past.length]).toEqual(['uno', 'A-unoZQ', 'B-uno', 1])
    await pick('dos')
    await land()
    expect([on(), field.shown, line(there.get('uno')), line(there.get('dos')), L().past.length]).toEqual(['dos', 'B-uno', 'A-unoZQ', 'B-uno', 0])
    // and the field is the other piece's from then on
    await field.type('x')
    await field.blur()
    expect(line(L().comp!)).toBe('B-unox')
  }))

test('a number half typed holds its piece: the other one does not open under it, and the number is this one’s once it is let go', () =>
  between(async ({ pick, land, there, screen, on }) => {
    // «Lienzo» starts closed
    await button(screen, 'Lienzo').click()
    const named = (tag: string, called: string) => fieldOf(() => screen.all(tag).find((n) => n.attributes['aria-label'] === called)!)
    const field = named('INPUT', 'Ancho valor'), list = named('SELECT', 'Composición'), width = there.get('dos')!.canvas.width
    await pick('dos')
    await field.focus()
    // nothing yet: the narrowest canvas is wider
    await field.put('12')
    await land()
    expect([on(), list.shown, field.shown, there.get('dos')!.canvas.width]).toEqual(['uno', 'uno', '12', width])
    await field.blur()
    await land()
    expect([on(), L().comp!.canvas.width, there.get('dos')!.canvas.width, L().past.map((e) => e.label)]).toEqual(['uno', LIMITS.minCanvas, width, ['Ancho']])
    // nothing is left in hand: the other piece opens when chosen
    await pick('dos')
    await land()
    expect([on(), L().gestureStart, there.get('uno')!.canvas.width]).toEqual(['dos', null, LIMITS.minCanvas])
  }))

test('Ctrl+S in the middle of that word is not letting go of it', () =>
  between(async ({ pick, land, there, by, on }) => {
    const field = by('lt-pie-1')
    await pick('dos')
    await field.type('Z')
    await ctrlS()
    await land()
    expect([on(), field.shown]).toEqual(['uno', 'A-unoZ'])
    await field.type('Q')
    await field.blur()
    await land()
    expect([on(), field.shown, line(there.get('uno')), line(there.get('dos'))]).toEqual(['uno', 'A-unoZQ', 'A-unoZ', 'B-uno'])
  }))

test('a drag begun before the other piece arrives ends on its own piece', () =>
  between(async ({ pick, land, there, by, on }) => {
    const slider = by('lt-finish-intensity'), was = there.get('dos')!.finish.intensity
    await pick('dos')
    await slider.put('0.1')
    await land()
    await slider.put('0.2')
    await slider.blur()
    await land()
    expect([on(), L().comp!.finish.intensity, there.get('dos')!.finish.intensity, L().past.length]).toEqual(['uno', 0.2, was, 1])
  }))

test('what is typed while the piece being left is still being saved is saved too', () =>
  between(async ({ pick, land, there, by, on, slowSave }) => {
    const field = by('lt-pie-1'), go = slowSave()
    await field.type('Y')
    await field.blur()
    await pick('dos')
    await field.type('Z')
    await act(async () => { go(); await sleep(5) })
    await land()
    await field.blur()
    await land()
    // the word is still in hand when the other piece could open, so it does not
    expect([on(), line(there.get('uno')), line(there.get('dos'))]).toEqual(['uno', 'A-unoYZ', 'B-uno'])
  }))

test('nothing a person can write or drag in outlives its piece; the list they pick from does', () =>
  between(async ({ pick, land, screen, by }) => {
    const inputs = () => screen.all('INPUT'), list = () => screen.all('SELECT').find((n) => n.attributes['aria-label'] === 'Composición')
    const before = inputs(), picker = list(), box = fieldOf(() => inputs().find((n) => n.attributes['aria-label'] === 'Intensidad valor')!)
    expect(before.length).toBeGreaterThan(10)
    // a number half typed holds no step: only the field has it
    await box.focus()
    await box.put('0.33')
    await pick('dos')
    await land()
    expect([inputs().filter((n) => before.includes(n)).map((n) => n.attributes.id ?? n.attributes['aria-label']), list() === picker]).toEqual([[], true])
    await box.blur()
    expect([L().comp!.name, L().past.length, by('lt-pie-1').shown]).toEqual(['dos', 0, 'B-uno'])
  }))

for (const [way, end] of Object.entries({
  'the pointer is released': (slider) => slider.lift(),
  'a key of the slider is released': (slider) => slider.release('ArrowLeft'),
  'the window loses the keyboard': () => toWindow('blur', {}),
  'the pointer is cancelled': () => toWindow('pointercancel', {}),
  'the page is hidden': () => toWindow('pagehide', {}),
  'the mode changes': () => act(async () => useStore.getState().setMode('tester')),
  'the other piece is chosen again': (_, pick) => pick('dos'),
} as Record<string, (slider: ReturnType<typeof fieldOf>, pick: Two['pick']) => Promise<void>>))
  test(`a drag let go before the other piece arrives does not keep it out: ${way}`, () =>
    between(async ({ pick, land, there, by, on }) => {
      const stop = startLetteringAutosave()
      try {
        const slider = by('lt-finish-intensity')
        await pick('dos')
        await slider.put('0.1')
        expect([on(), L().gestureStart !== null]).toEqual(['uno', true])
        await end(slider, pick)
        await land()
        expect([on(), there.get('uno')!.finish.intensity, L().gestureStart]).toEqual(['dos', 0.1, null])
      } finally {
        stop()
      }
    }))

test('another typeface loaded while a piece is on its way: the piece does not open there, and nothing is written on it', () =>
  between(async ({ pick, land, sent, by, on }) => {
    const field = by('lt-pie-1')
    await pick('dos')
    await field.type('Z')
    await land()
    api.lettering.list = async () => []
    await act(async () => { await loadLettering('larga'); await sleep(20) })
    await land()
    expect([L().projectId, on(), L().past.length, sent.filter((x) => x.startsWith('dos'))]).toEqual(['larga', undefined, 0, []])
  }))

test('on the way to another typeface, a word begun while the last save was out is saved before the piece is left', () =>
  between(async ({ there, by, slowSave }) => {
    const field = by('lt-pie-1'), go = slowSave()
    await field.type('Y')
    await field.blur()
    let safe: boolean | undefined
    await act(async () => void leavePiece().then((ok) => (safe = ok)))
    await field.type('Z')
    await act(async () => { go(); await sleep(5) })
    await act(() => sleep(20))
    // saved as it is, without waiting for the field to be left
    expect([safe, line(there.get('uno'))]).toEqual([true, 'A-unoYZ'])
  }))

test('Escape after Ctrl+S goes back to what Ctrl+S saved, and undo to the word before', () =>
  withAgent(async (field, { sent }) => {
    await field.type('x')
    await ctrlS()
    await field.type('y')
    await field.key('Escape')
    await field.blur()
    expect([field.shown, L().dirty, sent.length]).toEqual(['nasqax', false, 1])
    await act(async () => L().undo())
    expect(field.shown).toBe('nasqa')
  }))

test('Ctrl+S pressed over and over while a save is on its way is one more save, not one each', () =>
  withAgent(async (field) => {
    let puts = 0
    api.lettering.put = (async () => { puts++; await sleep(30); throw new TypeError('Failed to fetch') }) as never
    await field.type('x')
    await act(async () => void (await Promise.all(Array.from({ length: 10 }, () => saveByHand()))))
    expect(puts).toBe(2)
  }))

test('Ctrl+S that waited for a save does nothing to a piece that took the place of its own', () =>
  withAgent(async (field, { sent, hold }) => {
    const land = hold()
    await field.type('x')
    let first!: unknown, second!: unknown
    await act(async () => void (first = saveByHand()))
    await act(async () => void (second = saveByHand()))
    const other = { ...newComposition('otra', 'mar'), rev: 9 }
    await act(async () => useLettering.setState({ comp: other, saved: other, serverRev: 9, dirty: false, gestureStart: null, past: [] }))
    await act(async () => L().edit('Semilla', (c) => ({ ...c, seed: 8 }), { transient: true }))
    await act(async () => (land(), await first, await second))
    expect([sent.map((c) => c.name), L().past.length, L().gestureStart !== null]).toEqual([['rotulo'], 0, true])
  }))

test('Ctrl+S that fails with the field held leaves the word in this browser’s copy', () =>
  withAgent(async (field) => {
    const real = { ...disk }, held = new Map<string, unknown>()
    Object.assign(disk, {
      get: async (k: string) => held.get(k), put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)), drop: async (k: string) => void held.delete(k),
      all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)), read: async (keys: string[]) => keys.map((k) => held.get(k)),
      write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) v === undefined ? held.delete(k) : held.set(k, structuredClone(v)) },
    })
    api.lettering.put = (async () => { throw new ApiError(400, null, 'no') }) as never
    try {
      await field.type('x')
      await ctrlS()
      expect([L().dirty, L().gestureStart === L().comp]).toEqual([true, true])
      await act(async () => void (await backUpPiece()))
      expect([...held.values()].map((v) => (v as { comp?: Composition }).comp?.text)).toEqual(['nasqax'])
    } finally {
      Object.assign(disk, real)
    }
  }))

test('Ctrl+S with nothing held holds nothing: what an agent saves next shows at once', () =>
  withAgent(async (field, { agent }) => {
    await field.type('x')
    await field.blur()
    await ctrlS()
    expect(L().gestureStart).toBe(null)
    await agent('agente')
    expect(L().comp!.text).toBe('agente')
  }))

test('a field left empty in another window says, when a person is back, that the word that would stay is the one an agent saved', () =>
  inLab(({ agent }) => typing(async (field, screen) => {
    await field.backspace(5)
    await field.away()
    await agent('agente')
    expect([field.shown, note(screen, field)]).toEqual(['', 'Escribe al menos una letra. Si sales, queda «agente».'])
  })))

test('«Nueva…» chosen after another piece is what stays: the piece that was waiting does not take its place', () =>
  between(async ({ pick, land, by, on, there }) => {
    const field = by('lt-pie-1')
    await pick('dos')
    await field.type('Z')
    await land()
    await field.blur()
    await pick('+')
    await land()
    expect([on(), line(there.get('uno'))]).toEqual([undefined, 'A-unoZ'])
  }))

test('a group that starts closed is of its piece too', () =>
  between(async ({ pick, land, screen }) => {
    const header = screen.all('BUTTON').find((n) => n.textContent.includes('Lienzo'))!
    await fieldOf(() => header).click()
    const box = () => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Ancho valor')
    const was = box()
    expect(was === undefined).toBe(false)
    await pick('dos')
    await land()
    expect([box() === undefined, box() === was]).toEqual([false, false])
  }))

test('«Nueva…» chosen while another piece is still being read is what stays', () =>
  between(async ({ pick, land, on }) => {
    await pick('dos')
    await pick('+')
    await land()
    expect(on()).toBeUndefined()
  }))

test('a word let go before the other piece arrives is saved, and the other opens as it is by then', () =>
  between(async ({ pick, land, by, on, there }) => {
    const field = by('lt-pie-1')
    await pick('dos')
    await field.type('Z')
    await field.blur()
    there.set('dos', { ...there.get('dos')!, text: 'agente', rev: 2 })
    await land()
    expect([on(), L().comp!.text, L().past.length, line(there.get('uno'))]).toEqual(['dos', 'agente', 0, 'A-unoZ'])
  }))

test('an agent’s save of the open piece does not call off the one that was chosen', () =>
  between(async ({ pick, land, on, there }) => {
    await pick('dos')
    there.set('uno', { ...there.get('uno')!, text: 'agente', rev: 2 })
    await act(async () => { onLetteringEvent('lettering:updated', { projectId: 'espina', name: 'uno', rev: 2, author: 'agente' }); await sleep(20) })
    expect(L().comp!.text).toBe('agente')
    await land()
    expect(on()).toBe('dos')
  }))

test('read-only, what is typed while the copy of the piece being left is written is copied too', () =>
  between(async ({ pick, land, by, on }) => {
    const real = { ...disk }, kept: (string | undefined)[] = []
    const keep = async (v: unknown) => { await sleep(20); kept.push(line((v as { comp?: Composition } | undefined)?.comp)) }
    Object.assign(disk, { get: async () => undefined, all: async () => [], drop: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), put: async (_: string, v: unknown) => keep(v), write: async (all: Record<string, unknown>) => { for (const v of Object.values(all)) await keep(v) } })
    useStore.setState({ readOnly: true })
    const field = by('lt-pie-1')
    try {
      await field.type('Y')
      await field.blur()
      await pick('dos')
      await field.type('Z')
      await field.blur()
      await act(() => sleep(60))
      await land()
      expect([on(), kept.at(-1)]).toEqual(['dos', 'A-unoYZ'])
    } finally {
      Object.assign(disk, real)
      useStore.setState({ readOnly: false })
    }
  }))

test('of two pieces that Ctrl+S waited for, the one open last is saved', () =>
  withAgent(async (field, { sent, hold }) => {
    const land = hold()
    await field.type('x')
    let first!: unknown, second!: unknown, third!: unknown
    await act(async () => void (first = saveByHand()))
    await act(async () => void (second = saveByHand()))
    const other = { ...newComposition('otra', 'mar'), rev: 3 }
    await act(async () => useLettering.setState({ comp: other, saved: other, serverRev: 3, dirty: false, gestureStart: null, past: [] }))
    await act(async () => L().edit('Semilla', (c) => ({ ...c, seed: 8 }), { transient: true }))
    await act(async () => void (third = saveByHand()))
    await act(async () => (land(), await first, await second, await third))
    expect([sent.map((c) => c.name), L().past.length]).toEqual([['rotulo', 'otra'], 1])
  }))

/** The page's own say on where the keyboard is: a control that has gone does not keep it. A focus moves what the control is scrolled in, as a browser may. */
type Keys = { now: { active: Fake | null }; asked: (object | undefined)[]; on: (n: Fake) => boolean; all: (tag: string) => Fake[]; every: () => Fake[]; name: (n: Fake) => string; focused: () => Fake | null }
const keyboard = async (screen: Fake, run: (keys: Keys) => Promise<void>) => {
  const page = globalThis as unknown as { document?: object }, had = page.document, now = { active: null as Fake | null }, asked: (object | undefined)[] = []
  const seen = (n: Fake) => Object.assign(n, {
    id: n.attributes.id ?? '', type: fieldOf(() => n).prop('type') ?? 'text', dataset: { idle: fieldOf(() => n).prop('data-idle') }, disabled: !!fieldOf(() => n).prop('disabled'),
    getAttribute: (k: string) => n.attributes[k] ?? null, focus: (how?: object) => { asked.push(how); now.active = n; for (let el = n.parentElement; el; el = el.parentElement) el.scrollTop = 0 },
  })
  const on = (n: Fake): boolean => n === screen || (!!n.parentNode && on(n.parentNode))
  Object.defineProperty(Fake.prototype, 'isConnected', { configurable: true, get() { return on(this as Fake) } })
  const all = (tag: string) => screen.all(tag).map(seen), every = () => ['INPUT', 'SELECT', 'BUTTON'].flatMap(all)
  // the page has the keyboard once the control that had it is gone
  page.document = { get activeElement() { return now.active && on(now.active) ? now.active : null }, querySelectorAll: all, getElementById: (id: string) => every().find((n) => n.id === id) ?? null }
  const name = (n: Fake) => n.attributes.id ?? n.attributes['aria-label'] ?? n.textContent.trim()
  try {
    await run({ now, asked, on, all, every, name, focused: () => (page.document as { activeElement: Fake | null }).activeElement })
  } finally {
    page.document = had
    Reflect.deleteProperty(Fake.prototype, 'isConnected')
  }
}

for (const kind of ['liquid', 'organic'] as const) test(`whatever control has the keyboard when the other piece arrives, the same one of that piece has it next; with something half typed, the list of pieces (${kind})`, () =>
  between(async ({ pick, land, screen }) => {
    // every group of the inspector open: «Lienzo» starts closed
    await button(screen, 'Lienzo').click()
    await keyboard(screen, async ({ now, asked, on, all, every, name }) => {
      const panel = () => screen.all('DIV').find((n) => n.attributes.class === 'scroll')!
      const other = () => (L().comp!.name === 'uno' ? 'dos' : 'uno'), before = every()
      await pick(other())
      await land()
      const inSeats = before.filter((n) => !on(n) && !(n as unknown as { disabled: boolean }).disabled).map((n) => [n.nodeName, name(n)] as const)
      expect(inSeats.length).toBeGreaterThan(30)
      for (const [tag, called] of inSeats) {
        const was = all(tag).find((n) => name(n) === called)!, { dataset, type } = was as unknown as { dataset: { idle?: string }; type: string }
        // a field that does not say that it is idle may hold something half typed
        const typed = tag === 'INPUT' && type !== 'range' && dataset.idle === undefined
        now.active = was
        panel().scrollTop = 374
        await act(async () => useLettering.setState((s) => ({ comp: { ...s.comp!, name: other() } })))
        // and the panel is where it was, whatever the browser did with it meanwhile
        expect([called, on(was), now.active && name(now.active), panel().scrollTop]).toEqual([called, false, typed ? 'lt-piece' : called, 374])
      }
      // the panel is not scrolled to it: whoever had scrolled away from it stays where they were
      expect([asked.length > 0, asked.every((how) => (how as { preventScroll?: boolean } | undefined)?.preventScroll)]).toEqual([true, true])
    })
  }, kind))

/** Another typeface is loaded: nothing of the piece is on the page until its list is read, and then its first piece opens. */
const elsewhere = async (meanwhile: () => Promise<unknown> = async () => {}) => {
  const { list } = api.lettering, read = Promise.withResolvers<void>()
  api.lettering.list = async (...args) => (await read.promise, list(...args))
  let loading: Promise<void>
  await act(async () => void (loading = loadLettering('demo')))
  await meanwhile()
  await act(async () => { read.resolve(); await loading; await sleep(20) })
  api.lettering.list = list
}

test('the keyboard is not lost when another typeface opens: it goes to the same control of its piece, or stays on the list of pieces', () =>
  between(async ({ screen }) => {
    await keyboard(screen, async ({ now, all, name, focused }) => {
      for (const [tag, called, project] of [['INPUT', 'lt-pie-1', 'espina'], ['SELECT', 'lt-piece', 'cubierta']] as const) {
        // loading «demo» is another typeface both times
        await act(async () => useLettering.setState({ projectId: project }))
        const was = all(tag).find((n) => name(n) === called)!
        now.active = was
        await elsewhere()
        expect([L().comp?.name, focused() === was, focused() && name(focused()!)]).toEqual(['uno', false, called])
      }
    })
  }))

test('… and is not taken from where the person has put it while the typeface was being read', () =>
  between(async ({ screen }) => {
    await keyboard(screen, async ({ now, all, name, focused }) => {
      now.active = all('INPUT').find((n) => name(n) === 'lt-pie-1')!
      await elsewhere(() => toWindow('pointerdown', {}))
      expect([L().comp?.name, focused()]).toEqual(['uno', null])
    })
  }))

test('«Nueva…» chosen while the last save is out, and a word typed meanwhile: the piece stays', () =>
  between(async ({ pick, by, on, slowSave }) => {
    const field = by('lt-pie-1'), go = slowSave()
    await field.type('Y')
    await field.blur()
    await pick('+')
    await field.type('Z')
    await act(async () => { go(); await sleep(20) })
    expect([on(), field.shown]).toEqual(['uno', 'A-unoYZ'])
  }))

test('«Nueva…» chosen after a piece, both while the last save is out, is what stays', () =>
  between(async ({ pick, land, by, on, slowSave }) => {
    const field = by('lt-pie-1'), go = slowSave()
    await field.type('Y')
    await field.blur()
    await pick('dos')
    await pick('+')
    await act(async () => { go(); await sleep(20) })
    await land()
    expect(on()).toBeUndefined()
  }))

test('a piece that is typed in through every save of the way out is not left', () =>
  between(async ({ by }) => {
    const field = by('lt-pie-1'), { put } = api.lettering
    api.lettering.put = (async (...a: Parameters<typeof put>) => { await sleep(2); L().edit('Pie', (c) => ({ ...c, text: `${c.text}x` }), { transient: true }); return put(...a) }) as typeof put
    await field.type('Y')
    let safe: boolean | undefined
    await act(async () => void (safe = await leavePiece()))
    expect(safe).toBe(false)
  }))

test('a piece made while another one is being read is what stays', () =>
  between(async ({ pick, land, there, on, sent }) => {
    there.set('tres', { ...newComposition('tres', 'tres'), rev: 0 })
    await pick('dos')
    await act(async () => { await createComposition('tres', 'tres', { kind: 'liquid' }); await sleep(5) })
    expect([sent, there.get('tres')!.rev, L().dirty, L().error]).toEqual([['tres: tres '], 1, false, null])
    // saved, so that nothing but the choice itself keeps it on the table
    await act(async () => useLettering.setState((s) => ({ dirty: false, saving: false, error: null, saved: s.comp, serverRev: 1 })))
    await land()
    expect(on()).toBe('tres')
  }))

const button = (screen: Fake, says: string) => fieldOf(() => screen.all('BUTTON').find((n) => n.textContent.trim() === says || n.attributes['aria-label'] === says)!)

test('a proposal of a piece that is not open, accepted and then a word typed before that piece arrives: nothing is accepted, the word stays, and it can be accepted again', () =>
  between(async ({ pick, land, there, by, on, screen }) => {
    let accepted = 0
    api.lettering.accept = (async () => (accepted++, { composition: { ...there.get('dos')!, text: 'propuesta', rev: 2 } })) as unknown as typeof api.lettering.accept
    const prop = { id: 'p1', name: 'dos', title: 'Otra', author: 'agente', rationale: '', status: 'pending', baseRev: 1, createdAt: new Date(0).toISOString(), composition: there.get('dos')! }
    api.lettering.proposals = async () => [prop]
    await act(async () => useLettering.setState({ list: await api.lettering.list('espina'), proposals: [prop] }))
    ACCEPT_HOLD.at = 0
    const field = by('lt-pie-1'), said = useStore.getState().toasts.length
    await button(screen, 'Aceptar').click()
    await field.type('Z')
    await land()
    expect([accepted, on(), field.shown, L().proposals.map((p) => p.id), useStore.getState().toasts.length - said]).toEqual([0, 'uno', 'A-unoZ', ['p1'], 0])
    await field.blur()
    await land()
    // nothing is left waiting: letting go accepts nothing
    expect([accepted, on()]).toEqual([0, 'uno'])
    ACCEPT_HOLD.at = 0
    await button(screen, 'Aceptar').click()
    await land()
    expect([accepted, on(), L().comp!.text, line(there.get('uno'))]).toEqual([1, 'dos', 'propuesta', 'A-unoZ'])
  }))

/** A piece that this browser keeps and the lab never had, offered over the canvas. */
const offer = () => {
  const made = newComposition('suelta', 'sol', { source: { kind: 'liquid' } })
  const comp = { ...made, rev: 0, liquid: { ...made.liquid!, caption: { lead: 'suelta-lead', lines: ['de suelta', ''] } } } as Composition
  return act(async () => useLettering.setState({ left: [{ window: 'otra', project: 'espina', comp, at: 0 }] as never }))
}

test('a kept piece recovered while the last save is out, and a word typed meanwhile: it does not take the place of the word, and is still offered', () =>
  between(async ({ there, by, on, screen, slowSave }) => {
    await offer()
    ACCEPT_HOLD.at = 0
    const field = by('lt-pie-1'), go = slowSave()
    await field.type('Y')
    await field.blur()
    await button(screen, 'Recuperar').click()
    await field.type('Z')
    await act(async () => { go(); await sleep(20) })
    expect([on(), field.shown, line(there.get('uno')), L().left.length]).toEqual(['uno', 'A-unoYZ', 'A-unoYZ', 1])
    await field.blur()
    ACCEPT_HOLD.at = 0
    await button(screen, 'Recuperar').click()
    await act(() => sleep(20))
    expect([on(), line(there.get('uno'))]).toEqual(['suelta', 'A-unoYZ'])
  }))

test('a kept piece recovered while another piece is on its way is what stays', () =>
  between(async ({ pick, land, on, screen }) => {
    await offer()
    ACCEPT_HOLD.at = 0
    await pick('dos')
    await button(screen, 'Recuperar').click()
    await act(() => sleep(20))
    await land()
    expect(on()).toBe('suelta')
  }))

test('a proposal of a new piece, accepted, does not take the place of a field being typed in, emptied', () =>
  between(async ({ on, there, screen }) => {
    let go = () => {}
    api.lettering.accept = (async () => (await new Promise<void>((r) => (go = r)), { composition: { ...newComposition('nueva', 'nueva'), rev: 1 } })) as unknown as typeof api.lettering.accept
    const prop = { id: 'p1', name: 'nueva', title: 'Otra', author: 'agente', rationale: '', status: 'pending', baseRev: 0, createdAt: new Date(0).toISOString(), composition: there.get('dos')! } as const
    await act(async () => useLettering.setState({ list: await api.lettering.list('espina'), proposals: [prop] }))
    ACCEPT_HOLD.at = 0
    const field = fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Texto')!)
    await button(screen, 'Aceptar').click()
    await field.focus()
    await field.put('')
    await act(async () => { go(); await sleep(20) })
    expect(on()).toBe('uno')
  }))

/** The piece open with the keys of the whole page, and a lab whose saves stop at `hold`. */
const keyed = (run: (field: ReturnType<typeof textOf>, lab: Lab & { ctrlS: () => Promise<void> }) => Promise<void>) => {
  const page = globalThis as unknown as { document?: object }, had = page.document
  const Keys = () => (useGlobalKeys(), createElement(Lettering))
  page.document = { activeElement: null }
  return inLab((lab) => onScreen(createElement(Keys), (screen) => run(textOf(screen), { ...lab, ctrlS: () => toWindow('keydown', { key: 's', ctrlKey: true }) }))).finally(() => (page.document = had))
}

test('a Ctrl+S that has to wait ends the step when it is pressed: Escape after it keeps the word, which is sent once and undone in its two parts', () =>
  keyed(async (field, { ctrlS, hold, sent, lab }) => {
    const land = hold()
    await field.type('w')
    await ctrlS()
    await field.type('v')
    await ctrlS()
    await field.key('Escape')
    await field.blur()
    expect(field.shown).toBe('nasqawv')
    await act(async () => { land(); await sleep(20) })
    expect([sent.map((c) => c.text), lab().text, field.shown, L().dirty, L().past.map((e) => e.comp.text)]).toEqual([['nasqaw', 'nasqawv'], 'nasqawv', 'nasqawv', false, ['nasqa', 'nasqaw']])
    await act(async () => L().undo())
    expect(field.shown).toBe('nasqaw')
    await act(async () => L().undo())
    expect(field.shown).toBe('nasqa')
  }))

test('… what is typed after that Ctrl+S stays in hand, as after a save that did not wait: the save that waited carries what was there at the press, and an agent’s save waits while the field is held and is then taken', () =>
  keyed(async (field, { ctrlS, hold, sent, lab, agent }) => {
    const land = hold()
    await field.type('w')
    await ctrlS()
    await field.type('v')
    await ctrlS()
    await field.type('z')
    await act(async () => { land(); await sleep(20) })
    expect(sent.map((c) => c.text)).toEqual(['nasqaw', 'nasqawv'])
    await agent('agente')
    expect([L().comp!.text, L().past.length]).toEqual(['nasqawvz', 2])
    // Escape drops what was never saved: nothing of the person's is left to set against the agent's
    await field.key('Escape')
    await field.blur()
    await act(() => sleep(20))
    expect([field.shown, L().conflict, sent.length, L().past.map((e) => e.comp.text)]).toEqual(['agente', null, 2, ['nasqa', 'nasqaw', 'nasqawv']])
  }))

/** This browser's store of copies, in memory. */
const copies = () => {
  const real = { ...disk }, held = new Map<string, { comp?: Composition }>()
  Object.assign(disk, {
    get: async (k: string) => held.get(k), put: async (k: string, v: { comp?: Composition }) => void held.set(k, structuredClone(v)), drop: async (k: string) => void held.delete(k),
    all: async (p: string) => [...held].filter(([k]) => k.startsWith(p)), alive: async () => new Set(), read: async (ks: string[]) => ks.map((k) => held.get(k)),
    write: async (all: Record<string, { comp?: Composition } | undefined>) => { for (const [k, v] of Object.entries(all)) v === undefined ? held.delete(k) : held.set(k, structuredClone(v)) },
  })
  return { texts: () => [...held.values()].map((v) => v.comp?.text), end: () => Object.assign(disk, real) }
}

test('a save by hand that waited, with nothing of its own to send, leaves this browser’s copy of the word typed since', () =>
  keyed(async (field, { ctrlS, hold, sent }) => {
    const kept = copies()
    Object.assign(globalThis.window, { addEventListener() {} })
    const stop = startLetteringAutosave()
    try {
      const land = hold()
      await field.type('w')
      await ctrlS()
      await ctrlS()
      await field.type('z')
      await act(() => sleep(450))
      expect(kept.texts()).toEqual(['nasqawz'])
      await act(async () => { land(); await sleep(30) })
      await act(() => sleep(600))
      expect([sent.map((c) => c.text), kept.texts()]).toEqual([['nasqaw'], ['nasqawz']])
    } finally {
      stop()
      kept.end()
    }
  }))

for (const from of ['«Nueva…»', '«Componer con…»']) test(`a piece made with the button of the form does not have the keyboard on the list: ${from}`, () =>
  between(async ({ there, screen, on, sent }) => {
    there.set('tres', { ...newComposition('tres', 'tres'), rev: 0 })
    await keyboard(screen, async ({ now, all, name, focused }) => {
      await act(async () => useLettering.setState(from === '«Nueva…»' ? { comp: null } : { composeWith: 'espina' }))
      // the button of the form
      now.active = all('BUTTON').find((n) => name(n) === 'Crear')!
      expect(!!now.active).toBe(true)
      await act(async () => { await createComposition('tres', 'tres', { kind: 'liquid' }); await sleep(5) })
      expect([on(), focused() && name(focused()!)]).toEqual(['tres', null])
      expect([sent, there.get('tres')!.rev, L().dirty, L().error]).toEqual([['tres: tres '], 1, false, null])
    })
  }))

test('a button that is not of the piece, gone as another piece comes, leaves the keyboard alone: «Aceptar»', () =>
  between(async ({ there, screen, on }) => {
    const prop = { id: 'p1', name: 'nueva', title: 'Otra', author: 'agente', rationale: '', status: 'pending', baseRev: 0, createdAt: new Date(0).toISOString(), composition: there.get('dos')! } as const
    await act(async () => useLettering.setState({ proposals: [prop] }))
    await keyboard(screen, async ({ now, all, name, focused }) => {
      now.active = all('BUTTON').find((n) => name(n) === 'Aceptar')!
      await act(async () => useLettering.setState((s) => ({ proposals: [], comp: { ...s.comp!, name: 'dos' } })))
      expect([on(), focused() && name(focused()!)]).toEqual(['dos', null])
    })
  }))

test('the keyboard is given back once: an arrival after that does not move it again', () =>
  between(async ({ screen }) => {
    await keyboard(screen, async ({ now, all, name, focused }) => {
      now.active = all('INPUT').find((n) => name(n) === 'lt-pie-1')!
      await act(async () => useLettering.setState((s) => ({ comp: { ...s.comp!, name: 'dos' } })))
      expect(focused() && name(focused()!)).toBe('lt-pie-1')
      // the person leaves the field, and the keyboard is on the page
      now.active = null
      await act(async () => useLettering.setState((s) => ({ comp: { ...s.comp!, name: 'uno' } })))
      expect(focused()).toBeNull()
    })
  }))

test('what is not a control does not have the keyboard to give back, though it goes with its piece', () =>
  between(async ({ screen }) => {
    await keyboard(screen, async ({ now, on, focused }) => {
      // a row of the inspector, not the control in it
      const row = screen.all('DIV').find((n) => n.attributes.class === 'prow' && !!n.closest('[data-piece]') && n.all('INPUT').length > 0)!
      now.active = row
      await act(async () => useLettering.setState((s) => ({ comp: { ...s.comp!, name: 'dos' } })))
      expect([on(row), focused()]).toEqual([false, null])
    })
  }))

/** As `keyed`, with the autosave at work: what leaving the field sends is sent. */
const autosaved = (run: (field: ReturnType<typeof textOf>, lab: Lab & { ctrlS: () => Promise<void> }, left: () => Promise<void>) => Promise<void>) =>
  keyed(async (field, lab) => {
    const kept = copies()
    Object.assign(globalThis.window, { addEventListener() {} })
    const stop = startLetteringAutosave()
    try {
      await run(field, lab, async () => { await field.blur(); await act(() => sleep(1100)) })
    } finally {
      stop()
      kept.end()
    }
  })
/** «w», Ctrl+S, «a», and a Ctrl+S that has to wait for the first save; then `meanwhile`, and both saves land. */
const waited = async (field: ReturnType<typeof textOf>, { ctrlS, hold }: Lab & { ctrlS: () => Promise<void> }, meanwhile: () => Promise<unknown> = async () => {}) => {
  const land = hold()
  await field.type('w')
  await ctrlS()
  await field.type('a')
  await ctrlS()
  await meanwhile()
  await act(async () => { land(); await sleep(30) })
}
const textsOf = (sent: Composition[]) => sent.map((c) => c.text)

for (const escape of [true, false]) test(`a save by hand that waited leaves what one that did not leaves: what was there at the press saved, the rest in hand. ${escape ? 'Escape goes back to what the lab holds' : 'Leaving the field saves the rest, once'}`, () =>
  autosaved(async (field, keys, left) => {
    const { sent, lab } = keys
    await waited(field, keys, () => field.type('b'))
    expect([textsOf(sent), lab().text, field.shown, L().dirty, L().saving]).toEqual([['nasqaw', 'nasqawa'], 'nasqawa', 'nasqawab', false, false])
    if (escape) await field.key('Escape')
    await left()
    expect([field.shown, lab().text, L().dirty, textsOf(sent).slice(2)]).toEqual(escape ? ['nasqawa', 'nasqawa', false, []] : ['nasqawab', 'nasqawab', false, ['nasqawab']])
  }))

test('… with nothing typed since that press, an agent’s save is taken on leaving, with no question and no save of ours', () =>
  autosaved(async (field, keys, left) => {
    const { sent, lab, agent } = keys
    await waited(field, keys)
    await agent('agente')
    await left()
    expect([field.shown, lab().text, L().conflict, sent.length]).toEqual(['agente', 'agente', null, 2])
  }))

test('… with a letter in hand, an agent’s save waits while the field is held, and on leaving ours is refused and both are offered', () =>
  autosaved(async (field, keys, left) => {
    const { sent, lab, agent } = keys
    await waited(field, keys, () => field.type('b'))
    await agent('agente')
    expect([field.shown, L().conflict]).toEqual(['nasqawab', null])
    await left()
    expect([textsOf(sent), lab().text, field.shown, L().conflict?.text]).toEqual([['nasqaw', 'nasqawa', 'nasqawab'], 'agente', 'nasqawab', 'agente'])
  }))

test('… and if the save that waited fails with the field held, that is said, and leaving sends everything in one', () =>
  autosaved(async (field, keys, left) => {
    const { sent, lab } = keys, { put } = api.lettering
    let calls = 0
    api.lettering.put = async (...args) => {
      if (++calls !== 2) return put(...args)
      sent.push(args[1])
      throw new ApiError(500, null, 'x')
    }
    await waited(field, keys, () => field.type('b'))
    expect([field.shown, L().error]).toEqual(['nasqawab', expect.stringContaining('No se pudo guardar')])
    await left()
    expect([textsOf(sent), lab().text, L().dirty, L().error]).toEqual([['nasqaw', 'nasqawa', 'nasqawab'], 'nasqawab', false, null])
  }))

test('«Guardar» in the status bar is a save by hand: a colour still held goes with it, and the page does not call it saved without it', () =>
  inLab(({ sent }) => onScreen(createElement(StatusBar), async (screen) => {
    await act(async () => L().edit('Texto', (c) => ({ ...c, text: 'nasqax' })))
    // some browsers do not give a colour the keyboard when it is clicked, so nothing says that it was let go
    await act(async () => L().edit('Tinta', (c) => ({ ...c, finish: { ...c.finish, ink: '#ff0000' } }), { transient: true }))
    await button(screen, 'Guardar').click()
    await act(() => sleep(20))
    expect([sent.map((c) => [c.text, c.finish.ink]), L().dirty, L().gestureStart === L().comp]).toEqual([[['nasqax', '#ff0000']], false, true])
  })))

test('«Guardar ahora» in the palette is a save by hand: a slider still held goes with it, and the page says saved of what is on screen', () =>
  inLab(({ sent, lab }) => onScreen(createElement(Fragment, null, createElement(LetteringInspector), createElement(CommandPalette)), async (screen) => {
    const slider = fieldOf(() => screen.all('INPUT').find((n) => 'aria-valuetext' in n.attributes)!)
    await slider.put(String(slider.prop('max')))
    const held = L().comp!
    await act(async () => useStore.setState({ paletteOpen: true }))
    const command = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.role === 'combobox')!)
    await command.put('Guardar ahora')
    await command.key('Enter')
    await act(() => sleep(20))
    expect([sent.length, sent[0] && JSON.stringify(sent[0].style) + JSON.stringify(sent[0].finish), L().dirty, L().comp === L().gestureStart, lab().rev]).toEqual([1, JSON.stringify(held.style) + JSON.stringify(held.finish), false, true, 4])
  })))

test('a piece made while a step is held is what is saved, not the piece the step was in', () =>
  inLab(async ({ sent }) => {
    const { put } = api.lettering
    // the lab of this test has one piece: the new one is taken too
    api.lettering.put = async (...args) => (args[1].name === 'rotulo' ? put(...args) : (sent.push(args[1]), { ...args[1], rev: 1 }))
    await act(async () => {
      L().edit('Tinta', (c) => ({ ...c, finish: { ...c.finish, ink: '#ff0000' } }), { transient: true })
      await createComposition('nueva', 'nueva', { kind: 'liquid' })
      await sleep(20)
    })
    expect([sent.map((c) => c.name), L().gestureStart]).toEqual([['nueva'], null])
  }))

test('Enter in the form that makes a piece leaves the keyboard where it is, and makes nothing: what is typed next is the field’s', () => {
  useLettering.setState({ comp: null, composeWith: 'espina' })
  return onScreen(createElement(Lettering), (screen) => keyboard(screen, async ({ now, all, focused }) => {
    for (const says of ['Nombre de la composición', 'Texto']) {
      const node = all('INPUT').find((n) => n.attributes['aria-label'] === says)!, field = fieldOf(() => node)
      now.active = node
      await field.focus()
      await field.put('ab')
      // the field as the browser hands it to its handler: leaving it takes the keyboard from the page
      const box = { value: field.shown, tagName: 'INPUT', form: null, select() {}, blur: () => ((now.active = null), void field.blur()) }
      await field.key('Enter', {}, { currentTarget: box, target: box })
      expect([says, focused() === node]).toEqual([says, true])
      await field.put(`${field.shown}g`)
      expect([says, field.shown, L().comp]).toEqual([says, 'abg', null])
    }
  }))
})

test('«Mantener la mía» keeps the piece on screen: a colour still held goes with it, and the page does not call it saved without it', () =>
  between(async ({ screen, there }) => {
    await act(async () => useLettering.setState({ conflict: { ...there.get('uno')!, text: 'agente' }, dirty: true }))
    await act(async () => L().edit('Tinta', (c) => ({ ...c, finish: { ...c.finish, ink: '#ff0000' } }), { transient: true }))
    await button(screen, 'Mantener la mía').click()
    await act(() => sleep(20))
    expect([there.get('uno')!.text, there.get('uno')!.finish.ink, L().dirty]).toEqual(['uno', '#ff0000', false])
  }))

// «Proponer» is `saveCriadero`. In a browser a click on it takes the keyboard from the field, and that ends the step; a browser that gives a colour no keyboard does not
/** The piece on screen with these edits, a tile of its Criadero picked and «Proponer» pressed. */
const proposed = async (lab: Lab, { held, other }: { held: boolean; other: boolean }, then: (asked: string[][]) => void) => {
  const asked: string[][] = [], { propose } = api.lettering
  api.lettering.propose = async () => (asked.push([lab.lab().text, lab.lab().finish.ink]), { text: '', data: { proposalId: 'p1' } })
  try {
    if (other) await act(async () => L().edit('Texto', (c) => ({ ...c, text: 'nasqax' })))
    if (held) await act(async () => L().edit('Tinta', (c) => ({ ...c, finish: { ...c.finish, ink: '#ff0000' } }), { transient: true }))
    const kind = letteringKind(L().comp!)
    if (typeof kind === 'string') throw new Error(kind)
    // the tiles are measured here: there are no workers in a test
    openCriadero({ ...kind, measure: undefined })
    for (let spins = 0; advanceLitter() && spins < 1000; spins++);
    expect(litterOf(useCriadero.getState()).done).toBe(true)
    pick(0)
    await act(async () => { await saveCriadero(); await sleep(20) })
    then(asked)
  } finally {
    api.lettering.propose = propose
    useCriadero.setState({ open: null, kind: null, root: '', gens: [], at: 0, saving: false, saved: null, landed: 0 })
  }
}

// «Proponer» is `saveCriadero`. In a browser a click on it takes the keyboard from the field, and that ends the step; a browser that gives a colour no keyboard does not
for (const [says, what] of [
  ['a colour still held is saved first, with other work unsaved', { held: true, other: true }],
  ['a colour still held is saved first, with nothing else unsaved', { held: true, other: false }],
  ['other work unsaved is saved first, with nothing held', { held: false, other: true }],
] as const) test(`the Criadero’s «Proponer» is asked of the piece on screen: ${says}`, () =>
  inLab(async (lab) => {
    const ink = what.held ? '#ff0000' : L().comp!.finish.ink
    await proposed(lab, what, (asked) => expect([asked, L().dirty]).toEqual([[[what.other ? 'nasqax' : 'nasqa', ink]], false]))
  }))

for (const status of [500, 409]) test(`the Criadero’s «Proponer» proposes nothing when the save before it is refused (${status}), and says the piece has unsaved changes`, () =>
  inLab(async (lab) => {
    const { put } = api.lettering, was = lab.lab()
    api.lettering.put = async () => { throw new ApiError(status, null, 'no') }
    try {
      await proposed(lab, { held: true, other: false }, (asked) =>
        expect([asked, lab.lab(), L().dirty, useStore.getState().toasts.at(-1)?.text]).toEqual([[], was, true, 'El lettering tiene cambios sin guardar: guárdalos y vuelve a intentarlo.']))
    } finally {
      api.lettering.put = put
    }
  }))

// the page of the tests measures nothing: what it can hold is that every field with a note stands in a row the stylesheet lays its note out in
test('a note of a field is placed in its row, not from the field’s own edge: the page, the form of a new piece and «Pie»', async () => {
  const css = await Bun.file(new URL('../styles.css', import.meta.url)).text()
  // the rule that hands the note to the row, as `.prow .draft`, and each row the containing block of its note
  const rows = [...css.matchAll(/^([^{}\n]*\.draft) \{ position: static; \}$/gm)].flatMap((rule) => rule[1].split(', ')).map((one) => one.split(' ').slice(0, -1))
  for (const row of rows) expect([row.join(' '), new RegExp(`^${row.join(' ').replaceAll('.', '\\.')}( \\.row)? \\{[^}]*position: relative`, 'm').test(css)]).toEqual([row.join(' '), true])
  const unplaced = (screen: Fake) => screen.all('SPAN').filter((n) => n.attributes.class === 'draft').filter((n) => {
    const above: string[] = []
    for (let at = n.parentElement; at; at = at.parentElement) above.push(...(at.attributes.class ?? '').split(' '))
    return !rows.some((row) => row.every((c) => above.includes(c.slice(1))))
  }).map((n) => n.all('INPUT')[0].attributes['aria-label'] ?? n.all('INPUT')[0].attributes.id)
  const liquid = newComposition('rotulo', 'nasqa', { source: { kind: 'liquid' } })
  useLettering.setState({ comp: { ...liquid, liquid: { ...liquid.liquid!, caption: LiquidCaptionSchema.parse({}) } }, composeWith: null })
  const seen: unknown[] = []
  await onScreen(createElement(Fragment, null, createElement(Lettering), createElement(LetteringInspector)), async (screen) => void seen.push(screen.all('SPAN').filter((n) => n.attributes.class === 'draft').length, unplaced(screen)))
  useLettering.setState({ comp: null, composeWith: 'espina' })
  await onScreen(createElement(Lettering), async (screen) => void seen.push(screen.all('SPAN').filter((n) => n.attributes.class === 'draft').length, unplaced(screen)))
  expect(seen).toEqual([4, [], 2, []])
})

// each under its own field and inside its panel. Two fields share the row of the form, and the one with a note is the second: placed from the left of the row it stood under the other.
// Placed at neither side it starts where its field does and wraps where the row ends; a row of the inspector ends where its field does, and there it is held from that side
test('a note stands under its own field: in the form where the field starts, in the inspector where it ends', async () => {
  const form = await css('.lt-empty .draft-note'), row = await css('.prow .draft-note')
  for (const rule of ['left: auto', 'width: auto']) expect(form).toContain(rule)
  for (const rule of ['left: auto', 'right: var(--s3)']) expect(row).toContain(rule)
})

test('a word too long for a note breaks in it: the note of an emptied «Texto» quotes the word, whole', async () => {
  expect(await css('.draft-note')).toContain('overflow-wrap: anywhere')
})

test('«Texto» filled to its limit leaves nothing out, so it says nothing, with a character no piece holds among them too', () =>
  typing(async (field, screen) => {
    const seen: unknown[] = []
    for (const typed of ['n'.repeat(40), `${'n'.repeat(20)}\t${'n'.repeat(20)}`, 'n'.repeat(41)]) {
      await field.put(typed)
      seen.push([L().comp!.text.length, note(screen, field)])
    }
    expect(seen).toEqual([[40, undefined], [40, undefined], [40, 'Caben 40 caracteres: el resto queda fuera.']])
  }))

test('a note is brought into view when it appears, once: not again at each key while it shows, and the keyboard stays where it is', () =>
  typing(async (field, screen) => {
    // the fixture measures nothing: the box around the field is given a panel's sizes, and the note stands past its bottom
    const said = screen.all('SPAN').find((n) => n.attributes.id !== undefined && n.attributes.class === 'draft-note')!, panel = said.parentNode!
    const typed = screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Texto')!, at = (top: number, bottom: number) => () => ({ left: 0, width: 800, height: bottom - top, top, bottom })
    const asked: number[] = []
    Object.assign(panel, { clientTop: 0, clientHeight: 100, scrollHeight: 300, getBoundingClientRect: at(0, 100) })
    Object.defineProperty(panel, 'scrollTop', { get: () => 0, set: (to: number) => void asked.push(to) })
    Object.assign(said, { getBoundingClientRect: at(98, 122), ownerDocument: { ...said.ownerDocument, defaultView: { ...said.ownerDocument.defaultView, getComputedStyle: (of: Fake) => ({ overflowY: of === panel ? 'auto' : 'visible' }) } } })
    Object.assign(typed, { getBoundingClientRect: at(70, 94) })
    const seen: unknown[] = []
    for (const typed of ['n'.repeat(40), 'n'.repeat(41), 'n'.repeat(42), 'n'.repeat(43), 'n'.repeat(40), 'n'.repeat(41)]) {
      await field.put(typed)
      seen.push(asked.length)
    }
    expect([seen, asked[0]]).toEqual([[0, 1, 1, 1, 1, 2], 22])
  }))

// `ref` is not in the field's type, and an object spread into it carries one past the compiler: the field's own is what its note is brought into view by
test('a `ref` spread into a field does not take the place of the one the field holds its input by', () => {
  const theirs = { current: null }, extra = { ref: theirs } as object
  return onScreen(createElement(DraftField, { ...extra, of: [], value: '', gesture: { send: () => {} } }), async () => expect(theirs.current).toBeNull())
})

// a wrapper with no least width shrank to nothing in a row with no room, and its input, which keeps its own, lay over the field and the button after it
test('a field never spills out of its wrapper: no rule lets a wrapper be narrower than its field can be, and the field fills it', async () => {
  const all = await Bun.file(new URL('../styles.css', import.meta.url)).text()
  expect(all).toMatch(/^\.draft > input \{ width: 100%; \}$/m)
  // every rule of a wrapper, in whatever row; `.ed .draft` is a line of the drawing
  const rules = [...all.matchAll(/^([^{}\n]*\.draft(?![-\w])[^{}\n>]*)\{([^}]*)\}/gm)].filter(([, selector]) => !selector.startsWith('.ed'))
  expect(rules.length).toBeGreaterThan(2)
  expect(rules.filter(([, , body]) => /(^|[\s;])(min-width|width|flex-basis)\s*:/.test(body)).map(([rule]) => rule)).toEqual([])
})

test('a width given to a field is the width of its wrapper, so a row with no room squeezes the pair: the bar’s «Texto»', () =>
  typing(async (_, screen) => {
    const box = screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Texto')!
    const width = (n: Fake) => (n.style as { width?: string }).width
    expect([width(box), width(box.parentElement!)]).toEqual([undefined, '150px'])
  }))

test('a style given to a field says what place it takes, so the wrapper has it and the input has none', () =>
  onScreen(createElement(DraftField, { of: [], value: '', gesture: { send: () => {} }, style: { flex: 'none', marginTop: 4 } }), async (screen) => {
    const [box] = screen.all('INPUT'), placed = (n: Fake) => { const { flex, marginTop } = n.style as { flex?: string; marginTop?: string }; return [flex, marginTop] }
    expect([placed(box!), placed(box!.parentElement!)]).toEqual([[undefined, undefined], ['none', '4px']])
  }))

// an input method or a script can hand a field more than its `maxLength`: the field and the schema keep one limit, and one note says it
for (const [how, typed, kept] of [['pasted', 'a'.repeat(55), 'a'.repeat(48)], ['composed', 'b'.repeat(49), 'b'.repeat(48)], ['pasted, ending in a character of two units', `${'c'.repeat(47)}😀`, 'c'.repeat(47)]] as const)
  test(`a line of «Pie» longer than a piece can hold, ${how}: the piece gets what fits, the field says so, and what is sent is taken`, () =>
    inLab(async ({ lab }) => {
      const { put } = api.lettering, refused: unknown[] = []
      // as the server reads it
      api.lettering.put = async (...args) => {
        try {
          parseComposition(args[1])
        } catch (e) {
          refused.push(e)
          throw new ApiError(400, null, 'no')
        }
        return put(...args)
      }
      const liquid = newComposition('rotulo', 'nasqa', { source: { kind: 'liquid' } })
      await act(async () => L().edit('Pie', (c) => ({ ...c, source: liquid.source, liquid: { ...liquid.liquid!, caption: LiquidCaptionSchema.parse({ lead: '', lines: ['', ''] }) } })))
      await onScreen(createElement(LetteringInspector), async (screen) => {
        const field = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === 'lt-pie-1')!)
        await field.focus()
        if (how === 'composed') {
          await field.put(typed, true)
          await act(async () => void (field.prop('onCompositionEnd') as (e: object) => void)({ currentTarget: { value: typed } }))
        } else await field.put(typed)
        expect([L().comp!.liquid!.caption!.lines[0], note(screen, field)]).toEqual([kept, 'Caben 48 caracteres: el resto queda fuera.'])
        await field.blur()
        await act(async () => { await saveByHand(); await sleep(20) })
        expect([field.shown, lab().liquid!.caption!.lines[0], refused.length, L().dirty, L().error]).toEqual([kept, kept, 0, false, null])
      })
    }))

test('… and an edit made just before is saved while the number waits: the agent’s save that comes next asks nothing', () =>
  numbered(async (by, { agent, lab }) => {
    const stop = startLetteringAutosave()
    await act(async () => L().edit('Semilla', (c) => ({ ...c, seed: c.seed + 1 })))
    const field = by('Crecimiento valor'), { seed } = L().comp!
    await field.focus()
    await field.put('0.1')
    await act(() => sleep(1000))
    expect([lab().seed, L().dirty]).toEqual([seed, false])
    await agent('agente')
    await leaveAndSave(field)
    expect([lab().text, lab().seed, lab().style.grow, ...held()]).toEqual(['agente', seed, 0.1, null, null])
    stop()
  }))

test('a text emptied after a number was typed still makes the agent’s save wait', () =>
  numbered(async (by, { agent }) => {
    const number = by('Crecimiento valor'), text = by('Texto')
    await number.focus()
    await number.put('0.1')
    await leaveAndSave(number)
    await text.focus()
    await text.put('')
    await agent('agente')
    expect(L().comp!.text).toBe('nasqa')
  }))

test('a number typed for a letter is sent to it also when the letter pressed next has that very number', () =>
  numbered(async (by) => {
    await act(async () => L().edit('Escala', (c) => ({ ...c, letters: [{}, {}, {}, { scale: 1.5 }] })))
    await act(async () => useLettering.setState({ selected: 0 }))
    const field = by('Escala valor')
    await field.focus()
    await field.put('1.5')
    await act(async () => useLettering.setState({ selected: 3 }))
    await field.blur()
    expect(L().comp!.letters[0]?.scale).toBe(1.5)
  }))

// by hand the box is left before another piece is chosen: it is a choice already being read that the number holds back
test('an agent saves under a number half typed while another piece is on its way: the number still holds its piece', () =>
  numbered(async (by, { agent }) => {
    const field = by('Crecimiento valor'), { get } = api.lettering, read = Promise.withResolvers<void>()
    api.lettering.get = async (...args) => (args[1] === 'otra' ? (await read.promise, { ...newComposition('otra', 'mar'), rev: 9 }) : get(...args))
    const opening = choosePiece('otra')
    await act(() => sleep(5))
    await field.focus()
    await field.put('0.1')
    await agent('agente')
    await act(async () => (read.resolve(), await opening))
    expect([L().comp!.name, L().comp!.text, field.shown]).toEqual(['rotulo', 'agente', '0.1'])
  }))

test('a number half typed for one finish is not written once the piece wears another', () =>
  numbered(async (by) => {
    const field = by('Intensidad valor')
    await field.focus()
    await field.put('0.9')
    // as an agent’s save changes it under the number
    await act(async () => useLettering.setState((s) => { const comp = { ...s.comp!, finish: { ...s.comp!.finish, kind: 'chrome' as const } }; return { comp, gestureStart: comp } }))
    const there = L().comp!
    // what was half typed is gone there and then, and the step it held is let go: the box shows the piece's, with nothing left in hand
    expect([field.shown, L().gestureStart]).toEqual([there.finish.intensity.toFixed(2), null])
    await field.blur()
    expect([L().comp!.finish.intensity, L().past.length]).toEqual([there.finish.intensity, 0])
  }))


test('B6 what is saved while a number is half typed is called by its own name', () =>
  numbered(async (by) => {
    const said: string[] = [], put = api.lettering.put
    Object.assign(api.lettering, { put: (...a: Parameters<typeof put>) => (said.push(a[2]), put(...a)) })
    await act(async () => L().edit('Semilla', (c) => ({ ...c, seed: 8 })))
    await by('Crecimiento valor').focus()
    await by('Crecimiento valor').put('0.')
    await act(async () => { await saveLettering(); await sleep(20) })
    expect(said).toEqual(['Semilla'])
  }))

for (const [text, what] of [['nasxa', 'is another'], ['nas', 'is gone']] as const)
  test(`B7 a letter's number is not given once that letter ${what}, whichever is chosen by then`, () =>
    numbered(async (by, { agent }) => {
      await act(async () => useLettering.setState({ selected: 3 }))
      const field = by('Escala valor')
      await field.focus()
      await field.put('1.5')
      await act(async () => useLettering.setState({ selected: 0 }))
      await agent(text)
      expect(L().comp!.text).toBe(text)
      if (L().selected !== null) await field.blur()
      expect<unknown[]>([L().comp!.letters[3], L().gestureStart]).toEqual([undefined, null])
    }))

test('a letter’s number is given in a piece shown in capitals too', () => numbered(async (by) => {
  await act(async () => useLettering.setState({ selected: 3, comp: { ...L().comp!, layout: { ...L().comp!.layout, case: 'upper' } } }))
  const field = by('Escala valor')
  await field.focus()
  await field.put('1.5')
  await field.blur()
  expect(L().comp!.letters[3]?.scale).toBe(1.5)
}))

test('a figure typed with an arrow still down keeps its hold when the arrow is let go', () => numbered(async (by) => {
  const field = by('Crecimiento valor')
  await field.focus()
  await field.key('ArrowUp')
  await field.put('0.')
  await field.release('ArrowUp')
  expect([L().drafting, L().gestureStart === L().comp, L().past.length, field.shown]).toEqual([true, true, 1, '0.'])
  await field.blur()
  expect(L().gestureStart).toBe(null)
}))

for (const first of [true, false])
  test(`B8 what an arrow did stays when a sign is typed ${first ? 'after' : 'before'} the arrow is let go, and the box is left so`, () =>
    numbered(async (by) => {
      const field = by('Crecimiento valor'), had = L().comp!.style.grow
      await field.focus()
      await field.key('ArrowUp')
      if (first) await field.release('ArrowUp')
      await field.put('-')
      if (!first) await field.release('ArrowUp')
      await field.blur()
      expect([+(L().comp!.style.grow - had).toFixed(4), L().past.map((e) => e.label), L().gestureStart]).toEqual([0.01, ['Crecimiento'], null])
    }))

/** The lab does not answer until `back`; while it does not, a save is tried again after `ms`. */
const withLabDown = (run: (field: ReturnType<typeof textOf>, lab: Lab & { back: () => void; puts: () => number }) => Promise<void>) => withAgent(async (field, lab) => {
  const { put } = api.lettering, { ms } = SAVE_RETRY
  let down = true, puts = 0
  SAVE_RETRY.ms = 20
  api.lettering.put = (async (...a: Parameters<typeof put>) => { puts++; if (down) throw new ApiError(502, null, 'down'); return put(...a) }) as typeof put
  try { await run(field, { ...lab, back: () => (down = false), puts: () => puts }) } finally { SAVE_RETRY.ms = ms }
})
const says = () => (L().error?.endsWith('Reintentando…') ? 'trying' : L().error?.endsWith('pulsa Guardar para reintentar.') ? 'gave up' : L().error)

test('a word that Ctrl+S could not save is sent again by itself, with the field still held', () =>
  withLabDown(async (field, { back, lab }) => {
    await field.type('x')
    await ctrlS()
    expect([says(), L().dirty]).toEqual(['trying', true])
    back()
    await act(() => sleep(60))
    expect([lab().text, says(), L().dirty, L().gestureStart === L().comp, L().past.length]).toEqual(['nasqax', null, false, true, 1])
  }))

test('with the word gone on, half of it is not sent and the page does not say it is trying: it goes out by itself once left', () =>
  withLabDown(async (field, { back, lab, puts }) => {
    const end = startLetteringAutosave()
    try {
      await field.type('x')
      await ctrlS()
      await field.type('y')
      back()
      await act(() => sleep(60))
      expect([puts(), lab().text, says()]).toEqual([1, 'nasqa', 'gave up'])
      await field.blur()
      await act(async () => { for (let i = 0; i < 300 && L().dirty; i++) await sleep(10) })
      expect([lab().text, says()]).toEqual(['nasqaxy', null])
    } finally { end() }
  }))

test('a try that is due while the page is joining the lab again is not lost: it says it is trying, and it does', () =>
  withLabDown(async (field, { back, lab, puts }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    useStore.setState({ server: 'connecting' })
    back()
    await act(() => sleep(70))
    expect([puts(), says()]).toEqual([1, 'trying'])
    useStore.setState({ server: 'online' })
    await act(() => sleep(60))
    expect([puts(), lab().text, says(), L().dirty]).toEqual([2, 'nasqax', null, false])
  }))

for (const [what, now] of [
  ['the lab’s version takes the place of the piece', () => ({ comp: piece, saved: piece, dirty: false })],
  ['another piece is on the table, with work of its own', () => ({ comp: { ...piece, name: 'otra' }, dirty: true })],
  ['another typeface is on the table, with a piece of the same name', () => ({ projectId: 'otra', dirty: true })],
  ['the piece has two versions to choose between', () => ({ conflict: { ...piece, text: 'agente' } })],
] as const)
  test(`a save that failed is not told any more once ${what}, nor later`, () =>
    withLabDown(async (field) => {
      await field.type('x')
      await ctrlS()
      await field.blur()
      expect(says()).toBe('trying')
      await act(async () => useLettering.setState(now()))
      expect(says()).toBe(null)
      useStore.setState({ server: 'connecting' })
      await act(() => sleep(60))
      expect(says()).toBe(null)
      // work done later on it did not fail
      await act(async () => useLettering.setState({ dirty: true, conflict: null }))
      expect(says()).toBe(null)
    }))

test('a clash found by a second try, with the lab’s version out of reach, is said', () =>
  withLabDown(async (field) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    api.lettering.get = async () => { throw new ApiError(502, null, 'down') }
    api.lettering.put = async () => { throw new ApiError(409, null, 'rev') }
    await act(() => sleep(60))
    expect(says()).toBe('Conflicto de revisión')
  }))

test('a save that cannot be sent while a try is due does not cancel that try', () =>
  withLabDown(async (field, { back, lab, puts }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    useStore.setState({ server: 'connecting' })
    await act(async () => void saveByHand())
    back()
    useStore.setState({ server: 'online' })
    await act(() => sleep(60))
    expect([puts(), lab().text, says()]).toEqual([2, 'nasqax', null])
  }))

test('a save that fails again is told again, over what was said meanwhile of something else', () =>
  withLabDown(async (field, { puts }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    await act(async () => useLettering.setState({ error: 'No se pudo cargar el lettering: no hay conexión con el servidor.' }))
    await act(async () => { for (let i = 0; i < 100 && puts() < 2; i++) await sleep(2); await sleep(5) })
    expect([puts() > 1, L().dirty, says()]).toEqual([true, true, 'trying'])
  }))

test('while the last try is on its way the page still says it is trying', () =>
  withLabDown(async (field) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    const { promise, resolve } = Promise.withResolvers<void>()
    api.lettering.put = async () => { await promise; throw new ApiError(502, null, 'down') }
    await act(() => sleep(60))
    expect([L().saving, says()]).toEqual([true, 'trying'])
    resolve()
    await act(() => sleep(5))
  }))

test('a save that goes in with more done meanwhile is not told as one that failed', () =>
  withLabDown(async (field, { back, hold }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    back()
    const free = hold()
    await act(async () => void saveByHand())
    await field.type('y')
    await field.blur()
    const said: (string | null)[] = [], off = useLettering.subscribe((s) => { if (s.serverRev === 4) said.push(s.error) })
    free()
    await act(() => sleep(5))
    off()
    expect([said.length > 0, said.filter(Boolean), L().dirty]).toEqual([true, [], false])
  }))

test('waiting for the lab spends no try: once it is back they are all there', () =>
  withLabDown(async (field, { puts }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    useStore.setState({ server: 'connecting' })
    await act(() => sleep(130))
    useStore.setState({ server: 'online' })
    await act(async () => { for (let i = 0; i < 300 && says() !== 'gave up'; i++) await sleep(2) })
    expect([puts(), L().error?.includes(`tras ${SAVE_RETRY.max + 1} intentos`)]).toEqual([SAVE_RETRY.max + 1, true])
  }))

test('a try that was due for one piece does not send another', () =>
  withLabDown(async (field, { puts }) => {
    await field.type('x')
    await ctrlS()
    await field.blur()
    await act(async () => useLettering.setState({ comp: { ...piece, name: 'otra' }, dirty: true }))
    await act(() => sleep(60))
    expect(puts()).toBe(1)
  }))

test('a save that fails with a clash on screen leaves no try due', () =>
  withLabDown(async (field, { puts }) => {
    await field.type('x')
    await field.blur()
    await act(async () => { const sent = saveLettering(); useLettering.setState({ conflict: { ...piece, text: 'agente' } }); await sent })
    await act(async () => { resolveLetteringConflict('theirs'); L().edit('Texto', (c) => ({ ...c, text: 'sol' })) })
    await act(() => sleep(60))
    expect(puts()).toBe(1)
  }))

for (const [how, leave] of [['with the field held', false], ['with the field left', true]] as const)
  test(`asked to save twice, ${how}: the first goes in, and the second, failing, is sent again only after the wait`, () =>
    withAgent(async (field, { lab }) => {
      const { put } = api.lettering, { ms } = SAVE_RETRY, sent: { text: string; at: number }[] = [], texts = () => sent.map((s) => s.text)
      const { promise: landing, resolve: land } = Promise.withResolvers<void>()
      SAVE_RETRY.ms = 100
      api.lettering.put = (async (...a: Parameters<typeof put>) => {
        if (sent.push({ text: a[1].text, at: performance.now() }) > 1) throw new ApiError(502, null, 'down')
        await landing
        return put(...a)
      }) as typeof put
      try {
        await field.type('x')
        await act(async () => void saveByHand())
        await field.type('y')
        if (leave) await field.blur()
        await act(async () => void saveByHand())
        land()
        // waited for, not slept: a slow machine only makes the gap longer
        await act(async () => { for (let i = 0; i < 300 && sent.length < 3; i++) await sleep(5) })
        expect([texts().slice(0, 3), lab().text, says(), sent[2]!.at - sent[1]!.at >= 90]).toEqual([['nasqax', 'nasqaxy', 'nasqaxy'], 'nasqax', 'trying', true])
      } finally { SAVE_RETRY.ms = ms }
    }))

test('while letters or a slider are in hand and not saved, the panel and the bar say so, and the revision again once they are', () => {
  const Both = () => createElement(Fragment, null, createElement(LetteringInspector), createElement(StatusBar))
  return inLab(() => onScreen(createElement(Both), async (screen) => {
    await act(async () => useStore.setState({ mode: 'lettering' }))
    const says = () => ['rotulo · sin guardar', 'Cambios sin guardar', 'rotulo · rev'].map((t) => screen.textContent.split(t).length - 1)
    const slider = fieldOf(() => screen.all('INPUT').find((n) => 'aria-valuetext' in n.attributes)!)
    expect(says()).toEqual([0, 0, 2])
    // held, with nothing changed: all of it is in the lab
    await act(async () => L().hold())
    expect([L().gestureStart === L().comp, says()]).toEqual([true, [0, 0, 2]])
    await slider.put(String(slider.prop('max')))
    expect(says()).toEqual([1, 1, 0])
    await ctrlS()
    expect(says()).toEqual([0, 0, 2])
    await leaveAndSave(slider)
    expect(says()).toEqual([0, 0, 2])
  }))
})

test('the same of a word: typed and in hand it is not saved, after Ctrl+S it is, and with more letters it is not again', () => {
  const All = () => createElement(Fragment, null, createElement(Lettering), createElement(LetteringInspector), createElement(StatusBar))
  return inLab(() => onScreen(createElement(All), async (screen) => {
    await act(async () => useStore.setState({ mode: 'lettering' }))
    const says = () => ['rotulo · sin guardar', 'Cambios sin guardar', 'rotulo · rev'].map((t) => screen.textContent.split(t).length - 1)
    const field = textOf(screen)
    await field.type('x')
    expect(says()).toEqual([1, 1, 0])
    await ctrlS()
    expect([L().gestureStart === L().comp, says()]).toEqual([true, [0, 0, 2]])
    await field.type('y')
    expect(says()).toEqual([1, 1, 0])
    await leaveAndSave(field)
    expect(says()).toEqual([0, 0, 2])
  }))
})

test('a word that was left and not sent yet is not saved, and the panel and the bar say so', () => {
  const All = () => createElement(Fragment, null, createElement(Lettering), createElement(LetteringInspector), createElement(StatusBar))
  return inLab(() => onScreen(createElement(All), async (screen) => {
    await act(async () => useStore.setState({ mode: 'lettering' }))
    const field = textOf(screen)
    await field.type('x')
    await field.blur()
    expect([L().gestureStart, screen.textContent.includes('rotulo · sin guardar'), screen.textContent.includes('Cambios sin guardar')]).toEqual([null, true, true])
  }))
})

test('a save by hand that waits for another piece does not keep back what is done on this one', () =>
  withAgent(async (field, { hold, sent }) => {
    const free = hold(), put = api.lettering.put
    await field.type('x')
    await act(async () => void saveByHand())
    await act(async () => void saveByHand())
    const second = Promise.withResolvers<void>()
    api.lettering.put = (async (...a: Parameters<typeof put>) => {
      sent.push(a[1])
      if (a[1].text === 'uno') await second.promise
      return { ...a[1], rev: 9 }
    }) as typeof put
    await act(async () => {
      useLettering.setState({ comp: { ...piece, name: 'otra', text: 'uno' }, saved: null, gestureStart: null, dirty: true })
      free()
      await sleep(10)
      L().edit('Texto', (c) => ({ ...c, text: 'dos' }))
      second.resolve()
      await sleep(20)
    })
    expect([sent.map((c) => c.text), L().dirty]).toEqual([['nasqax', 'uno', 'dos'], false])
  }))
