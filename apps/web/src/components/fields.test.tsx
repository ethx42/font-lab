/// <reference types="bun" />
import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { act, createElement, Fragment, startTransition, Suspense, useLayoutEffect, useState, type ReactElement } from 'react'
import { newComposition } from '@lab/lettering'
import { closeCriadero } from '../lib/criadero'
import { endVisits } from '../lib/history'
import { useLettering } from '../lib/lettering'
import { useStore } from '../lib/store'
import { Fake, fieldOf, onScreen, toWindow, withActive, withKeyboard } from '../lib/dom.fixture'
import { select, setGrade, useDraw } from '../lib/drawing'
import { ContextBar } from '../modes/glyph/Tools'
import { Tester } from '../modes/Tester'
import { Variations } from '../modes/Variations'
import { openAddGlyph, AddGlyph } from './AddGlyph'
import { CommandPalette } from './CommandPalette'
import { GlyphRail } from './GlyphRail'
import { Inspector } from './Inspector'
import { LetteringInspector } from './LetteringInspector'
import { SkinSection } from './SkinSection'
import { DrawnMargins, SelectionFields } from './LetterFields'
import { DraftArea, DraftField, NumberField } from './DraftField'
import { ParamRow } from './ParamRow'
import { TopBar } from './TopBar'
import { useGlobalKeys } from '../App'

const S = useStore.getState, was = S()
beforeEach(() => useStore.setState({ project: newProject('espina', 'Espina'), location: { wght: 400 }, glyph: 'n', mode: 'tester', server: 'offline' }))
afterEach(() => (closeCriadero(), useStore.setState(was, true)))
const named = (screen: Fake, name: string, tag = 'INPUT') => fieldOf(() => screen.all(tag).find((n) => n.attributes['aria-label'] === name)!)

test('a weight is typed whole: drawn as soon as it can be one, and its first figures are not pulled to the end of the axis', () =>
  onScreen(createElement(TopBar), async (screen) => {
    const field = named(screen, 'Valor wght'), at = () => [field.shown, S().location.wght]
    await field.put('')
    const seen = []
    for (const ch of '550') (await field.type(ch), seen.push(at()))
    expect(seen).toEqual([['5', 400], ['55', 400], ['550', 550]])
    // no more figures can bring this one back: it is the end of the axis, and the field still says what was typed
    await field.type('0')
    expect(at()).toEqual(['5500', 800])
    await field.key('Escape')
    expect(at()).toEqual(['400', 400])
    // left too small, it is the nearest; left empty, nothing
    await field.put('20')
    expect(at()).toEqual(['20', 400])
    await field.away()
    expect(at()).toEqual(['20', 400])
    await field.blur()
    expect(at()).toEqual(['300', 300])
    await field.put('')
    await field.blur()
    expect(at()).toEqual(['300', 300])
    await field.key('ArrowUp')
    expect(at()).toEqual(['301', 301])
    await field.key('ArrowUp', {}, { shiftKey: true })
    expect(at()).toEqual(['311', 311])
    await act(async () => useStore.setState({ location: { wght: 795 } }))
    await field.key('ArrowUp', {}, { shiftKey: true })
    expect(at()).toEqual(['800', 800])
  }))

test('the numbers of the Tester follow what is typed: decimals, signs, a comma, empty', () =>
  onScreen(createElement(Tester), async (screen) => {
    const size = named(screen, 'Tamaño valor'), tracking = named(screen, 'Tracking valor'), weight = named(screen, 'Peso valor')
    const { size: before } = S().tester, sizes: number[] = [], stop = useStore.subscribe((s) => { if (s.tester.size !== (sizes.at(-1) ?? before)) sizes.push(s.tester.size) })
    await size.put('')
    expect([size.shown, S().tester.size]).toEqual(['', before])
    await size.type('200')
    stop()
    // 2 is under the smallest there is
    expect([size.shown, sizes]).toEqual(['200', [20, 200]])
    await size.put('3')
    await size.key('Enter')
    expect([size.shown, S().tester.size]).toEqual(['8', 8])
    await size.key('ArrowDown')
    expect(S().tester.size).toBe(8)
    await tracking.put('')
    await tracking.type('-15')
    expect([tracking.shown, S().tester.tracking]).toEqual(['-15', -15])
    await tracking.put('0,02')
    expect([tracking.shown, S().tester.tracking]).toEqual(['0,02', 0.02])
    await tracking.key('ArrowUp', {}, { shiftKey: true })
    expect([tracking.shown, S().tester.tracking]).toEqual(['10.02', 10.02])
    await weight.put('900')
    expect([weight.shown, S().location.wght]).toEqual(['900', 800])
    await weight.blur()
    expect(weight.shown).toBe('800')
  }))

test('the sample word of the variations can be emptied to type another; meanwhile the usual one is drawn', () =>
  onScreen(createElement(Variations), async (screen) => {
    const field = named(screen, 'Texto de muestra'), usual = field.shown
    const drawn = () => new Set(['SVG', 'SPAN'].flatMap((tag) => screen.all(tag)).filter((n) => n.attributes.role === 'img').map((n) => n.attributes['aria-label']))
    expect(drawn()).toEqual(new Set([usual]))
    await field.put('')
    expect([field.shown, field.prop('placeholder'), drawn()]).toEqual(['', usual, new Set([usual])])
    await field.type('sol')
    expect([field.shown, drawn()]).toEqual(['sol', new Set(['sol'])])
    // the Criadero has its own, and a brood of no letters is no brood
    await fieldOf(() => screen.all('BUTTON').find((n) => n.textContent.includes('Criadero'))!).click()
    const other = named(screen, 'Texto de muestra del Criadero')
    const letters = () => screen.all('BUTTON').filter((n) => n.attributes.title?.startsWith('Fijar «')).length, all = letters()
    await other.put('')
    expect([other.shown, all > 0, letters()]).toEqual(['', true, all])
  }))

test('a number field that was only visited gives back nothing: what changed meanwhile stays', async () => {
  let set = (_: number) => {}
  const sent: number[] = [], done = mock(() => {})
  const Row = () => {
    const [value, setValue] = useState(0.1)
    set = setValue
    return createElement(ParamRow, { of: [], id: 'x', label: 'X', value, min: 0, max: 1, step: 0.01, onChange: (v: number) => (sent.push(v), setValue(Math.min(1, v))), onCommit: done })
  }
  await onScreen(createElement(Row), async (screen) => {
    const field = named(screen, 'X valor')
    await field.focus()
    await act(async () => set(0.5))
    expect(field.shown).toBe('0.50')
    await field.blur()
    expect([sent, done.mock.calls.length]).toEqual([[], 1])
    await field.focus()
    await field.put('0,7')
    await field.key('Enter')
    expect([sent, field.shown]).toEqual([[0.7], '0.70'])
    await field.put('0.9')
    await field.key('Escape')
    expect([sent, field.shown]).toEqual([[0.7], '0.70'])
    // an arrow counts from the value, not from what was half typed
    await field.put('0.2')
    await field.key('ArrowUp')
    await field.blur()
    expect([sent, field.shown]).toEqual([[0.7, 0.71], '0.71'])
    // also at the end of the range, where the value does not move
    await act(async () => set(1))
    await field.put('0.2')
    await field.key('ArrowUp')
    expect(field.shown).toBe('1.00')
    await field.blur()
    expect(sent).toEqual([0.7, 0.71, 1.01])
  })
})

test('a number half typed when another arrives from outside is never mixed with it', async () => {
  let set = (_: number) => {}
  const sent: number[] = []
  const Row = () => {
    const [value, setValue] = useState(0.1)
    set = setValue
    return createElement(ParamRow, { of: [], id: 'x', label: 'X', value, min: 0, max: 1, step: 0.01, onChange: (v: number) => (sent.push(v), setValue(v)), onCommit() {} })
  }
  await onScreen(createElement(Row), async (screen) => {
    const field = named(screen, 'X valor')
    await field.put('0.3')
    await act(async () => set(0.55))
    expect(field.shown).toBe('0.3')
    await field.type('5')
    await field.blur()
    expect([sent, field.shown]).toEqual([[0.35], '0.35'])
    // Escape keeps the one that arrived
    await field.put('0.7')
    await act(async () => set(0.6))
    await field.key('Escape')
    expect([sent, field.shown]).toEqual([[0.35], '0.60'])
    // another window: what is typed is safe, and goes on
    await field.put('0.4')
    await field.away()
    await field.type('5')
    await field.blur()
    expect([sent, field.shown]).toEqual([[0.35, 0.4, 0.45], '0.45'])
    // more figures than it shows: typed back as shown, it stays as it was
    await act(async () => set(0.12345))
    await field.put('0.1')
    await field.put('0.12')
    await field.blur()
    expect([sent.at(-1), field.shown]).toEqual([0.45, '0.12'])
    // sent then, it is not sent again over what came later
    await field.put('0.8')
    await field.away()
    await act(async () => set(0.9))
    await field.blur()
    expect([sent.at(-1), field.shown]).toEqual([0.8, '0.90'])
    await field.key('ArrowUp', {}, { shiftKey: true })
    expect(sent.at(-1)).toBe(1)
  })
})

test('on a number the next figure starts another: on arriving, and when the value changes under it; not on coming back to one half typed', () => {
  let set = (_: number) => {}
  const Row = () => {
    const [value, setValue] = useState(0.1)
    set = setValue
    return createElement(ParamRow, { of: [], id: 'n', label: 'n', value, min: 0, max: 1, step: 0.01, onChange: setValue, onCommit() {} })
  }
  return onScreen(createElement(Row), async (screen) => {
    const field = named(screen, 'n valor'), node = screen.all('INPUT')[0], select = mock(() => {}), taken = () => select.mock.calls.splice(0).length
    Object.assign(node, { select })
    Object.assign(node.ownerDocument, { activeElement: node })
    await field.focus({ select })
    expect([taken(), field.prop('inputMode')]).toEqual([1, 'decimal'])
    await act(async () => set(0.5))
    expect(taken()).toBe(1)
    await field.put('0.')
    await act(async () => set(0.6))
    await field.focus({ select })
    expect(taken()).toBe(0)
  })
})

test('nor do the margins of a drawn letter', () =>
  onScreen(createElement(DrawnMargins, { name: 'n' }), async (screen) => {
    const field = fieldOf(() => screen.all('LABEL').find((l) => l.textContent.startsWith('Izq.'))!.all('INPUT')[0]), first = field.shown
    await field.focus()
    await act(async () => S().setGlyphEdit('n', (e) => ({ ...e, lsb: 40 }), 'aire'))
    const { project } = S()
    expect(field.shown).not.toBe(first)
    await field.blur()
    expect(S().project).toBe(project)
    const at = +field.shown
    await field.key('ArrowUp', {}, { shiftKey: true })
    expect(+field.shown).toBe(at + 10)
    // no letter is that wide: not even tried
    const { past } = S()
    await field.put('20000')
    await field.blur()
    expect([+field.shown, S().past, S().toasts]).toEqual([at + 10, past, was.toasts])
  }))

test('the note of a glyph and the data of the family: what an agent writes shows, another window keeps the field, Escape drops what is typed', () => {
  useStore.setState({ mode: 'glyph' })
  return onScreen(createElement(Inspector), async (screen) => {
    await fieldOf(() => screen.all('BUTTON').find((n) => n.textContent.includes('Familia y metadatos'))!).click()
    const boxes: [() => Fake, (v: string) => void, () => string][] = [
      [() => screen.all('TEXTAREA').find((n) => n.attributes['aria-label'] === 'Nota del glifo')!, (note) => S().setGlyphEdit('n', (e) => ({ ...e, note }), 'nota'), () => S().project.glyphEdits.n?.note ?? ''],
      [() => screen.all('INPUT').find((n) => n.attributes.id === 'meta-family')!, (family) => void S().edit('familia', (p) => ({ ...p, meta: { ...p.meta, family } })), () => S().project.meta.family],
    ]
    for (const [find, write, now] of boxes) {
      const field = fieldOf(find), first = find()
      await act(async () => write('de un agente'))
      expect(field.shown).toBe('de un agente')
      await field.put('mas ancha')
      await field.away()
      await field.type(' 3 y 5')
      expect([find() === first, field.shown]).toEqual([true, 'mas ancha 3 y 5'])
      await field.blur()
      expect(now()).toBe('mas ancha 3 y 5')
      await field.put('nada')
      await field.key('Escape')
      await field.blur()
      expect([field.shown, now()]).toEqual(['mas ancha 3 y 5', 'mas ancha 3 y 5'])
    }
    // a line of a note ends with Enter; a name is left with it
    const [note, family] = boxes.map(([find]) => fieldOf(find))
    await note.put('una')
    await note.key('Enter')
    expect(S().project.glyphEdits.n?.note).toBe('mas ancha 3 y 5')
    await family.put('Otra')
    await family.key('Enter')
    expect(S().project.meta.family).toBe('Otra')
  })
})

test('Ctrl+Z after leaving with Tab undoes the whole note, name or number, in whatever field the keyboard is now', () => {
  useStore.setState({ mode: 'glyph', past: [], future: [] })
  const Keys = () => (useGlobalKeys(), createElement(Inspector))
  return withActive((is) => onScreen(createElement(Keys), async (screen) => {
    await fieldOf(() => screen.all('BUTTON').find((n) => n.textContent.includes('Familia y metadatos'))!).click()
    const byId = (id: string) => fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === id)!)
    const note = named(screen, 'Nota del glifo', 'TEXTAREA'), family = byId('meta-family'), designer = byId('meta-designer')
    const weight = fieldOf(() => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Peso (asta) valor')!)
    const press = (more = {}) => toWindow('keydown', { key: 'z', ctrlKey: true, ...more })
    for (const [field, next, typed] of [[note, weight, 'mas ancha'], [family, designer, 'Otra'], [weight, note, '95']] as const) {
      const before = field.shown
      await field.focus()
      await field.put(typed)
      await field.blur()
      await next.focus()
      is(next.active)
      await press()
      expect([field.shown, S().past.length]).toEqual([before, 0])
      await press({ shiftKey: true })
      expect([field.shown, S().past.length]).toEqual([typed, 1])
      await press()
      // the browser's, going on into the field that was left, is not a draft there
      await field.browserUndo(typed.slice(0, -1))
      await field.focus()
      await field.blur()
      expect([field.shown, S().past.length]).toEqual([before, 0])
      // half typed, it is the browser's
      await next.put('9')
      is(next.active)
      await press({ shiftKey: true })
      expect(S().past.length).toBe(0)
      // and it goes on in the field it is in
      await next.put('95')
      await next.browserUndo('9')
      expect(next.shown).toBe('9')
      await next.key('Escape')
    }
  }))
})

test('beside a slider each press of an arrow is one step, closed when the key is released', async () => {
  const done = mock(() => {}), Row = () => {
    const [value, setValue] = useState(5)
    return createElement(ParamRow, { of: [], id: 'x', label: 'X', value, min: 0, max: 100, step: 1, onChange: setValue, onCommit: done })
  }
  await onScreen(createElement(Row), async (screen) => {
    const field = named(screen, 'X valor')
    for (const [key, steps] of [['ArrowUp', 1], ['ArrowDown', 2]] as const) {
      await field.key(key)
      await field.key(key)
      expect(done).toHaveBeenCalledTimes(steps - 1)
      await field.release(key)
      expect(done).toHaveBeenCalledTimes(steps)
    }
    await field.release('Shift')
    expect([field.shown, done.mock.calls.length]).toEqual(['5', 2])
  })
})

test('the thickness of a stroke is the one typed', () => {
  useStore.setState({ mode: 'glyph', target: S().project.masters[0].id, location: { ...S().project.masters[0].location } })
  setGrade('trazo')
  useDraw.setState({ tool: 'mover', draft: null, fresh: null, loose: new Set(), sel: new Set(['0:0']) })
  return onScreen(createElement(ContextBar), async (screen) => {
    const field = named(screen, 'Grosor del trazo en los puntos elegidos')
    expect(field.shown).toBe('1')
    await field.put('1,5')
    await field.key('Enter')
    expect(field.shown).toBe('1.5')
    await field.key('ArrowDown')
    expect(field.shown).toBe('1.4')
  })
})

test('a letter and its accent, typed apart, are one character', () => {
  openAddGlyph()
  return onScreen(createElement(AddGlyph), async (screen) => {
    const field = fieldOf(() => screen.all('INPUT').find((n) => fieldOf(() => n).prop('placeholder') === '₿')!)
    await field.put('e\u0301')
    await field.blur()
    expect(field.shown).toBe('é')
    // Enter is the form's: it adds the glyph
    const left = mock(() => {}), box = { form: {}, tagName: 'INPUT', blur: left }
    await field.key('Enter', {}, { currentTarget: box })
    expect(left).not.toHaveBeenCalled()
  })
})

test('the palette opened again shows nothing of the last time, from the first moment it can take a key, and Enter runs what is shown', async () => {
  const shown: string[] = []
  useStore.setState({ paletteOpen: true })
  let boxes = (): Fake[] => []
  const Seen = () => (useStore((s) => s.paletteOpen), useLayoutEffect(() => { for (const input of boxes()) shown.push(fieldOf(() => input).shown) }), null)
  await onScreen(createElement(Fragment, null, createElement(CommandPalette), createElement(Seen)), async (screen) => {
    boxes = () => screen.all('INPUT')
    const field = fieldOf(() => screen.all('INPUT')[0])
    await field.put('tema claro o algo así')
    await field.key('Escape')
    expect(S().paletteOpen).toBe(false)
    shown.length = 0
    await act(async () => useStore.setState({ paletteOpen: true }))
    expect(shown).toEqual([''])
    // the first of what the new text finds, though another was in hand
    await field.key('ArrowDown')
    await field.put('tema')
    await field.key('Enter')
    expect([S().paletteOpen, S().theme === was.theme, S().agentRunning]).toEqual([false, false, false])
  })
  useStore.setState({ theme: was.theme })
})

test('the Enter that ends a composition runs no command and opens no glyph', async () => {
  useStore.setState({ paletteOpen: true })
  await onScreen(createElement(CommandPalette), async (screen) => {
    const field = fieldOf(() => screen.all('INPUT')[0])
    await field.put('tema')
    await field.key('Enter', { isComposing: true })
    expect([S().paletteOpen, S().theme]).toEqual([true, was.theme])
  })
  await onScreen(createElement(GlyphRail), async (screen) => {
    const field = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === 'glyph-search')!)
    await field.put('a')
    await field.key('Enter', { isComposing: true })
    expect(S().glyph).toBe('n')
    // Safari ends it with this one
    await field.key('Enter', {}, { keyCode: 229 })
    expect(S().glyph).toBe('n')
    await field.key('Enter')
    expect(S().glyph).not.toBe('n')
  })
})

/** Enter in a field of a page with no form; true when the field was left, the keyboard with it. */
const entered = async (field: ReturnType<typeof fieldOf>) => {
  const left = mock(() => {}), box = { value: field.shown, tagName: 'INPUT', form: null, select() {}, blur: left }
  await field.key('Enter', {}, { currentTarget: box, target: box })
  return left.mock.calls.length > 0
}

test('Enter leaves a number box, the box of the axis too, whether or not there is something typed: leaving it ends a visit', async () => {
  await onScreen(createElement(TopBar), async (screen) => {
    const weight = named(screen, 'Valor wght')
    await weight.focus()
    expect(await entered(weight)).toBe(true)
    await weight.put('550')
    expect([await entered(weight), S().location.wght]).toEqual([true, 550])
    // under the axis it is nothing yet: only leaving makes it the nearest, and Enter leaves
    await weight.put('20')
    expect(await entered(weight)).toBe(true)
  })
  await onScreen(createElement(DrawnMargins, { name: 'n' }), async (screen) => {
    const margin = fieldOf(() => screen.all('LABEL').find((l) => l.textContent.startsWith('Izq.'))!.all('INPUT')[0])
    await margin.focus()
    expect(await entered(margin)).toBe(true)
  })
})

test('the number a field has, typed again another way, is no step, and what could be redone stays', () =>
  onScreen(createElement(Inspector), async (screen) => {
    const field = named(screen, 'Altura de x valor')
    const { past, project } = S()
    await field.focus()
    await field.put(`${field.shown}.0`)
    await field.blur()
    expect([S().past.map((e) => e.label), S().project === project]).toEqual([past.map((e) => e.label), true])
    await field.put(String(+field.shown + 20))
    await field.blur()
    const changed = +field.shown
    await act(async () => S().undo())
    await field.put(`${field.shown}.0`)
    await field.blur()
    await act(async () => S().redo())
    expect(+field.shown).toBe(changed)
  }))

test('a coordinate is for the point it was typed for', async () => {
  useStore.setState({ mode: 'glyph' })
  setGrade('contorno')
  select(['0:0'])
  await onScreen(createElement(SelectionFields), async (screen) => {
    const x = fieldOf(() => screen.all('LABEL').find((l) => l.textContent.startsWith('X'))!.all('INPUT')[0]!), at = async (k: string) => (await act(async () => select([k])), +x.shown)
    const [first, third] = [await at('0:0'), await at('0:3')]
    await at('0:0')
    await x.focus()
    await x.put(String(first + 9))
    // chosen by code, so no blur is heard first
    await act(async () => select(['0:3']))
    await x.blur()
    expect([await at('0:3'), await at('0:0')]).toEqual([third, first + 9])
  })
})

test('Enter in a number box of a form is the form’s: the box is not left by it', async () => {
  const set: number[] = []
  await onScreen(createElement(NumberField, { of: [], value: 1, onSet: (v: number) => void set.push(v), form: 'alta', 'aria-label': 'Cuántos' }), async (screen) => {
    const field = named(screen, 'Cuántos')
    await field.focus()
    await field.put('5')
    await field.key('Enter')
    expect(set).toEqual([])
    await field.blur()
    expect(set).toEqual([5])
  })
})

// the address, or the browser's Back, changes what is under a field and no blur is heard first: a value goes to what it was typed for, and with that gone, to nothing
const another = () => act(async () => useStore.setState({ project: newProject('demo', 'Demo'), past: [], future: [], dirty: false }))
const meta = (screen: Fake, key = 'designer') => fieldOf(() => screen.all('INPUT').find((n) => n.attributes.id === `meta-${key}`)!)
for (const [called, find, typed] of [
  ['the height of x', (s: Fake) => named(s, 'Altura de x valor'), '600'],
  ['the designer’s name', meta, 'Ana'],
  ['the note of a glyph', (s: Fake) => named(s, 'Nota del glifo', 'TEXTAREA'), 'Ojo con el hombro'],
  ['the strength of the kerning', (s: Fake) => named(s, 'Fuerza valor'), '0.5'],
  ['the description', (s: Fake) => meta(s, 'description'), 'Para carteles'],
  ['a margin', (s: Fake) => named(s, 'Margen izquierdo Δ valor'), '12'],
] as const) test(`${called}, half typed when another typeface is opened by the address, is not written in it`, () =>
  onScreen(createElement(Inspector), async (screen) => {
    useStore.setState({ mode: 'glyph' })
    // the groups that start closed
    for (const g of screen.all('BUTTON').filter((n) => n.attributes['aria-expanded'] === 'false')) await fieldOf(() => g).click()
    const field = find(screen)
    await field.focus()
    await field.put(typed)
    await another()
    const there = S().project
    await field.blur()
    expect([S().project === there, S().dirty, S().past]).toEqual([true, false, []])
  }))

test('a margin half typed when another glyph is opened by the address is for neither', () => {
  useStore.setState({ mode: 'glyph' })
  return onScreen(createElement(Inspector), async (screen) => {
    const field = named(screen, 'Margen izquierdo Δ valor'), before = S().project
    await field.focus()
    await field.put('12')
    await act(async () => useStore.setState({ glyph: 'o' }))
    await field.blur()
    expect([S().project === before, S().dirty, field.shown]).toEqual([true, false, '0'])
  })
})

test('a number half typed for one master is not written in another chosen by code', () => {
  useStore.setState({ mode: 'glyph', target: 'regular' })
  return onScreen(createElement(Inspector), async (screen) => {
    const field = named(screen, 'Altura de x valor'), before = S().project
    await field.focus()
    await field.put('600')
    await act(async () => useStore.setState({ target: 'bold' }))
    await field.blur()
    expect([S().project === before, S().dirty]).toEqual([true, false])
  })
})

test('a coordinate or a margin of an outline, half typed when the view goes to another weight, is written in neither master', async () => {
  useStore.setState({ mode: 'glyph', target: 'regular', location: { wght: 400 } })
  setGrade('contorno')
  select(['0:0'])
  await onScreen(createElement('div', null, createElement(SelectionFields), createElement(DrawnMargins, { name: 'n' })), async (screen) => {
    const row = (label: string) => fieldOf(() => screen.all('LABEL').find((l) => l.textContent.startsWith(label))!.all('INPUT')[0]!)
    for (const label of ['X', 'Avance']) {
      await act(async () => useStore.setState({ location: { wght: 400 } }))
      const field = row(label), before = S().project
      await field.focus()
      await field.put('123')
      await act(async () => useStore.setState({ location: { wght: 800 } }))
      // the box of the other master is another box: what was typed went with the first
      expect(row(label).shown).not.toBe('123')
      await row(label).blur()
      expect(S().project).toBe(before)
    }
  })
})

test('a thickness is for the points it was typed for', () => {
  useStore.setState({ mode: 'glyph', target: S().project.masters[0]!.id, location: { ...S().project.masters[0]!.location } })
  setGrade('trazo')
  useDraw.setState({ tool: 'mover', draft: null, fresh: null, loose: new Set(), sel: new Set(['0:0']) })
  return onScreen(createElement(ContextBar), async (screen) => {
    const field = named(screen, 'Grosor del trazo en los puntos elegidos'), at = async (k: string) => (await act(async () => useDraw.setState({ sel: new Set([k]) })), field.shown)
    await field.focus()
    await field.put('2')
    await at('0:1')
    await field.blur()
    expect([await at('0:1'), await at('0:0')]).toEqual(['1', '2'])
  })
})

// each field says what its value is for: with that still there, what was half typed is kept, whatever else the address changes
for (const [called, find, typed, written] of [
  ['the height of x', (s: Fake) => named(s, 'Altura de x valor'), '600', () => S().project.masters.find((m) => m.id === 'regular')!.params.xHeight],
  ['the strength of the kerning', (s: Fake) => named(s, 'Fuerza valor'), '0.5', () => S().project.kerning.strength],
  ['the designer’s name', (s: Fake) => meta(s), 'Ana', () => S().project.meta.designer],
  ['the description', (s: Fake) => meta(s, 'description'), 'Para carteles', () => S().project.meta.description],
] as const) test(`${called}, half typed when only the glyph changes by the address, is written`, () => {
  useStore.setState({ mode: 'glyph', target: 'regular' })
  return onScreen(createElement(Inspector), async (screen) => {
    for (const g of screen.all('BUTTON').filter((n) => n.attributes['aria-expanded'] === 'false')) await fieldOf(() => g).click()
    const field = find(screen)
    await field.focus()
    await field.put(typed)
    await act(async () => useStore.setState({ glyph: 'o' }))
    expect(field.shown).toBe(typed)
    await field.blur()
    expect(String(written())).toBe(typed)
  })
})

test('a number half typed for a knob of one skin is not written in another that has a knob of that name', () => {
  const skin = (id: string) => useStore.setState({ project: { ...S().project, skin: { id, seed: 1, knobs: {} } } })
  useStore.setState({ mode: 'glyph' })
  skin('cortes')
  return onScreen(createElement(SkinSection), async (screen) => {
    const field = named(screen, 'Azar valor')
    await field.focus()
    await field.put('0.9')
    // as an agent puts on another skin
    await act(async () => skin('espinas'))
    const there = S().project
    await field.blur()
    expect([S().project === there, named(screen, 'Azar valor').shown]).toEqual([true, '0.50'])
  })
})

test('Escape in a weight half typed, once another typeface is on the page, leaves its view where it is', () =>
  onScreen(createElement(TopBar), async (screen) => {
    const field = named(screen, 'Valor wght')
    await field.focus()
    await field.put('550')
    await another()
    await act(async () => useStore.setState({ location: { wght: 700 } }))
    await field.key('Escape')
    expect([S().location.wght, field.shown]).toEqual([700, '700'])
  }))

test('a number dropped under the keyboard leaves its box as on arriving: the next figure starts another', () => {
  let set = (_: string) => {}
  const Row = () => {
    const [skin, setSkin] = useState('cortes')
    set = setSkin
    return createElement(ParamRow, { of: [skin], id: 'n', label: 'n', value: skin === 'cortes' ? 0.1 : 0.5, min: 0, max: 1, step: 0.01, onChange() {}, onCommit() {} })
  }
  return onScreen(createElement(Row), async (screen) => {
    const field = named(screen, 'n valor'), node = screen.all('INPUT')[0]!, select = mock(() => {}), taken = () => select.mock.calls.splice(0).length
    // the box that will be on the page is not there yet: what is asked of any element is heard
    const selects = spyOn(Fake.prototype, 'select').mockImplementation(select)
    const focuses = spyOn(Fake.prototype, 'focus').mockImplementation(function (this: Fake) { Object.assign(this.ownerDocument, { activeElement: this }) })
    try {
      Object.assign(node.ownerDocument, { activeElement: node })
      await field.focus({ select })
      await field.put('0.')
      taken()
      await act(async () => set('espinas'))
      expect([field.shown, taken()]).toEqual(['0.50', 1])
    } finally { (selects.mockRestore(), focuses.mockRestore()) }
  })
})

test('Escape in the «Peso» of the Tester, once another typeface is on the page, leaves its view where it is', () =>
  onScreen(createElement(Tester), async (screen) => {
    const field = named(screen, 'Peso valor')
    await field.focus()
    await field.put('550')
    await another()
    await act(async () => useStore.setState({ location: { wght: 700 } }))
    await field.key('Escape')
    expect([S().location.wght, field.shown]).toEqual([700, '700'])
  }))

// what each kind of field that writes a design does with a value half typed when something changes under it with no blur heard: kept, and written to what it was typed
// for, or dropped, and nothing written. Every box stays on the page where it can, so that only what the field says of its value stands between the two
const L = useLettering.getState
type Row = { of: ReactElement; find: (screen: Fake) => Fake | undefined; typed: string; read?: () => unknown; set?: () => void }
const byName = (name: string, tag = 'INPUT') => (screen: Fake) => screen.all(tag).find((n) => n.attributes['aria-label'] === name)
const byId = (id: string) => (screen: Fake) => screen.all('INPUT').find((n) => n.attributes.id === id)
const labelled = (label: string) => (screen: Fake) => screen.all('LABEL').find((l) => l.textContent.startsWith(label))?.all('INPUT')[0]
const inspector = createElement(Inspector), piece = createElement(LetteringInspector)
const Outline = () => createElement('div', null, createElement(SelectionFields), createElement(DrawnMargins, { name: useStore((s) => s.glyph) }))
const outline = createElement(Outline)
const regular = () => S().project.masters.find((m) => m.id === 'regular')!
/** `n` drawn that way, a point of it in hand, and `o` drawn the same: its boxes stay when the glyph changes. */
const drawn = (grade: 'contorno' | 'trazo') => () => {
  setGrade(grade)
  useStore.setState({ project: { ...S().project, glyphEdits: { ...S().project.glyphEdits, o: structuredClone(S().project.glyphEdits.n!) } } })
  useDraw.setState({ tool: 'mover', draft: null, fresh: null, loose: new Set(), sel: new Set(['0:0']) })
}
const ROWS: Record<string, Row> = {
  'a master’s knob': { of: inspector, find: byName('Altura de x valor'), typed: '600', read: () => regular().params.xHeight },
  'the kerning': { of: inspector, find: byName('Fuerza valor'), typed: '0.5', read: () => S().project.kerning.strength },
  'a datum of the family': { of: inspector, find: byId('meta-designer'), typed: 'Ana', read: () => S().project.meta.designer },
  'the note of a glyph': { of: inspector, find: byName('Nota del glifo', 'TEXTAREA'), typed: 'Hombro', read: () => S().project.glyphEdits.n?.note },
  'a margin Δ': { of: inspector, find: byName('Margen izquierdo Δ valor'), typed: '12', read: () => S().project.glyphEdits.n?.lsb },
  'a parameter Δ of a glyph': {
    of: inspector, find: byName('Contraste Δ valor'), typed: '0.2', read: () => S().project.glyphEdits.n?.paramDeltas?.contrast,
    set: () => useStore.setState({ project: { ...S().project, glyphEdits: { n: { paramDeltas: { contrast: 0.1 } }, o: { paramDeltas: { contrast: 0.1 } } } } }),
  },
  'X of an outline': { of: outline, find: labelled('X'), typed: '123', set: drawn('contorno') },
  '«Avance» of an outline': { of: outline, find: labelled('Avance'), typed: '700', set: drawn('contorno') },
  'X of a stroke letter': { of: outline, find: labelled('X'), typed: '123', set: drawn('trazo') },
  '«Avance» of a stroke letter': { of: outline, find: labelled('Avance'), typed: '700', set: drawn('trazo') },
  '«Grosor»': { of: createElement(ContextBar), find: byName('Grosor del trazo en los puntos elegidos'), typed: '2', set: drawn('trazo') },
  'a knob of the skin': { of: createElement(SkinSection), find: byName('Azar valor'), typed: '0.9', read: () => S().project.skin?.knobs.azar },
  // one that no letter has a knob of its own for
  'a number of the piece': { of: piece, find: byName('Tracking valor'), typed: '0.1', read: () => L().comp!.layout.tracking },
  'a number of the piece’s finish': { of: piece, find: byName('Intensidad valor'), typed: '0.9', read: () => L().comp!.finish.intensity },
  'a number of a letter': { of: piece, find: byName('Escala valor'), typed: '1.5', read: () => L().comp!.letters[0]?.scale },
  // left too small to be given as it is typed, these are the ends of the axis once the box is left
  '«Valor wght»': { of: createElement(TopBar), find: byName('Valor wght'), typed: '20', read: () => S().location.wght },
  'the «Peso» of the Tester': { of: createElement(Tester), find: byName('Peso valor'), typed: '20', read: () => S().location.wght },
}
const CHANGES = {
  // the very same content under another name: every box stays
  typeface: () => (useStore.setState({ project: { ...S().project, id: 'demo' } }), useLettering.setState({ projectId: 'demo', comp: { ...L().comp! } })),
  glyph: () => useStore.setState({ glyph: 'o' }),
  master: () => useStore.setState({ target: 'bold' }),
  'weight on view': () => useStore.setState({ location: { wght: 800 } }),
  skin: () => useStore.setState({ project: { ...S().project, skin: { id: 'espinas', seed: 1, knobs: {} } } }),
  finish: () => useLettering.setState((s) => { const comp = { ...s.comp!, finish: { ...s.comp!.finish, kind: 'chrome' as const } }; return { comp, gestureStart: s.gestureStart && comp } }),
  letter: () => useLettering.setState({ selected: 3 }),
}
/** What drops each row's value; every other change keeps it. */
const DROPPED: Record<keyof typeof ROWS, (keyof typeof CHANGES)[]> = {
  'a master’s knob': ['typeface', 'master'],
  'the kerning': ['typeface'],
  'a datum of the family': ['typeface'],
  'the note of a glyph': ['typeface', 'glyph'],
  'a margin Δ': ['typeface', 'glyph'],
  'a parameter Δ of a glyph': ['typeface', 'glyph'],
  // another weight on view is another outline
  'X of an outline': ['typeface', 'glyph', 'weight on view'],
  '«Avance» of an outline': ['typeface', 'glyph', 'weight on view'],
  // a stroke holds in every weight, but its numbers are read at the one on view
  'X of a stroke letter': ['typeface', 'glyph', 'weight on view'],
  '«Avance» of a stroke letter': ['typeface', 'glyph', 'weight on view'],
  '«Grosor»': ['typeface', 'glyph', 'weight on view'],
  'a knob of the skin': ['typeface', 'skin'],
  'a number of the piece': ['typeface'],
  'a number of the piece’s finish': ['typeface', 'finish'],
  'a number of a letter': ['typeface'],
  '«Valor wght»': ['typeface'],
  'the «Peso» of the Tester': ['typeface'],
}
for (const [called, row] of Object.entries(ROWS)) for (const [under, change] of Object.entries(CHANGES) as [keyof typeof CHANGES, () => unknown][]) {
  const dropped = DROPPED[called]!.includes(under)
  test(`${called}, half typed when the ${under} changes: ${dropped ? 'dropped, nothing written' : 'kept, and written to its own'}`, () => {
    const comp = newComposition('rotulo', 'nasqa'), before = L()
    useStore.setState({ mode: 'glyph', target: 'regular', project: { ...S().project, skin: { id: 'cortes', seed: 1, knobs: {} } } })
    useLettering.setState({ projectId: 'espina', comp, saved: comp, selected: 0, gestureStart: null, past: [], future: [] })
    row.set?.()
    return onScreen(row.of, async (screen) => {
      for (const g of screen.all('BUTTON').filter((n) => n.attributes['aria-expanded'] === 'false')) await fieldOf(() => g).click()
      const box = () => row.find(screen), field = fieldOf(() => box()!)
      await field.focus()
      await field.put(row.typed)
      // the drawing lets its points go with another glyph or typeface, and their boxes with them: they are put back in hand in the same turn, so that here too what the
      // field says of its value is what stands between
      let there: unknown[] = []
      await act(async () => { const { sel } = useDraw.getState(); change(); useDraw.setState({ sel }); there = [S().project, S().location, L().comp] })
      if (box()) await field.blur()
      if (dropped) expect([S().project, S().location, L().comp].map((now, i) => now === there[i])).toEqual([true, true, true])
      else {
        // left too small, it is the nearest the axis has
        const written = /Peso|wght/.test(called) ? 300 : row.typed
        expect(String(row.read ? row.read() : Number(field.shown))).toBe(String(written))
      }
    }).finally(() => useLettering.setState(before, true))
  })
}

test('B1 two characters in the box of a new glyph are told and refused, not cut in silence', async () => {
  await act(async () => openAddGlyph())
  await onScreen(createElement(AddGlyph), async (screen) => {
    const box = fieldOf(() => screen.all('INPUT').find((n) => n.attributes.placeholder === '₿')!)
    await box.focus()
    await box.type('🜁🜂')
    const go = screen.all('BUTTON').at(-1)!
    expect([box.shown, fieldOf(() => go).prop('disabled'), screen.textContent.includes('Escribe un solo carácter.')]).toEqual(['🜁🜂', true, true])
  })
})

/** `n` drawn, on a page with the top bar, at 400. */
const onDrawing = (grade: 'contorno' | 'trazo', target: string, run: (screen: Fake) => Promise<void>) => {
  useStore.setState({ mode: 'glyph', target, location: { wght: 400 }, project: { ...S().project, glyphEdits: {} } })
  drawn(grade)()
  return onScreen(createElement('div', null, createElement(TopBar), createElement(ContextBar), outline), run)
}
const box = (screen: Fake, label: string) => fieldOf(() => (label === 'Grosor' ? byName('Grosor del trazo en los puntos elegidos') : labelled(label))(screen)!)

for (const [what, set, move] of [
  ['all the weights in hand', { target: 'all' }, { location: { wght: 800 } }],
  // the edit would go to every weight, not to one
  ['one weight in hand, and then all of them', { target: 'regular' }, { target: 'all' }],
  ['a second axis, and only that one moves', { target: 'regular' }, { location: { wght: 400, GROW: 50 } }],
] as const)
  test(`a number of an outline half typed with ${what}: dropped, nothing written`, () =>
    onDrawing('contorno', set.target, async (screen) => {
      if (what.includes('axis')) await act(async () => useStore.setState({ project: { ...S().project, axes: [...S().project.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }] } }))
      const field = box(screen, 'X'), before = S().project
      await field.focus()
      await field.put('123')
      await act(async () => useStore.setState(move))
      await field.blur()
      expect(S().project === before).toBe(true)
    }))

// ---- what moves the weight ------------------------------------------------------------------

const track = (screen: Fake) => fieldOf(() => screen.all('DIV').find((n) => n.attributes.role === 'slider')!)
/** A press on the track, with the field that has the keyboard: it hears it is left only if it is told so. */
const pressed = (screen: Fake, field: ReturnType<typeof fieldOf>, more: object = {}) => {
  const active = { tagName: 'INPUT', type: 'text', blur: () => (field.prop('onBlur') as (e: object) => void)({ currentTarget: {}, target: {} }) }
  const el = { ownerDocument: { activeElement: active }, setPointerCapture() {}, ...more }
  return act(async () => void (track(screen).prop('onPointerDown') as (e: object) => void)({ currentTarget: el, pointerId: 1, clientX: 700 }))
}
for (const [grade, label, typed] of [['contorno', 'X', '-100'], ['contorno', 'Avance', '900'], ['trazo', 'X', '-100'], ['trazo', 'Avance', '900'], ['trazo', 'Grosor', '2']] as const)
  test(`«${label}» of a ${grade} half typed when the weight slider is pressed is written as if left before`, async () => {
    const run = async (left: boolean) => {
      let stored = ''
      await onDrawing(grade, 'regular', async (screen) => {
        const field = box(screen, label)
        await field.focus()
        await field.put(typed)
        if (left) await field.blur()
        await pressed(screen, field)
        expect(S().location.wght).not.toBe(400)
        stored = JSON.stringify(S().project.glyphEdits.n!.drawing)
      })
      return stored
    }
    const had = await run(true)
    expect((await run(false)) === had).toBe(true)
  })

test('the press gives the keyboard to nobody: the browser does, and draws no ring for a press', () =>
  onDrawing('trazo', 'regular', async (screen) => {
    const focus = mock(() => {})
    await pressed(screen, box(screen, 'X'), { focus })
    expect(focus).not.toHaveBeenCalled()
  }))

test('the weight slider moves only for the pointer it holds, not for one pressed elsewhere that crosses it', () =>
  onDrawing('trazo', 'regular', async (screen) => {
    const over = (held: boolean) => act(async () => void (track(screen).prop('onPointerMove') as (e: object) => void)({ currentTarget: { hasPointerCapture: () => held }, pointerId: 1, buttons: 1, clientX: 700 }))
    await over(false)
    expect(S().location.wght).toBe(400)
    await over(true)
    expect(S().location.wght).not.toBe(400)
  }))

/** The frames of the page, one at a time. */
const inFrames = async (run: (frame: (ms: number) => Promise<void>) => Promise<void>) => {
  const names = ['requestAnimationFrame', 'cancelAnimationFrame'] as const, had = names.map((n) => Object.getOwnPropertyDescriptor(globalThis, n)), from = performance.now()
  let next: ((t: number) => void) | null = null
  Object.assign(globalThis, { requestAnimationFrame: (f: (t: number) => void) => ((next = f), 1), cancelAnimationFrame: () => void (next = null) })
  try { await run((ms) => act(async () => { const f = next; next = null; f?.(from + ms) })) }
  finally { useStore.setState({ location: { ...S().location } }); (next as ((t: number) => void) | null)?.(0); names.forEach((n, i) => (had[i] ? Object.defineProperty(globalThis, n, had[i]!) : Reflect.deleteProperty(globalThis, n))) }
}
const animate = (screen: Fake) => fieldOf(() => screen.all('BUTTON').find((n) => /^(Animar eje|Detener)$/.test(n.attributes['aria-label'] ?? ''))!)

for (const [grade, label] of [['contorno', 'X'], ['contorno', 'Avance'], ['trazo', 'Y'], ['trazo', 'Grosor']] as const)
  test(`entering «${label}» of a ${grade} stops the animation of the weight: what is typed is kept, at the weight it stopped at`, () =>
    onDrawing(grade, 'regular', (screen) => inFrames(async (frame) => {
      await animate(screen).click()
      await frame(500)
      const at = S().location.wght
      expect(at).not.toBe(400)
      const field = box(screen, label), row = fieldOf(() => screen.all('LABEL').find((l) => l.textContent.startsWith(label))!)
      // the browser tells the row too: the event goes up
      await act(async () => void (row.prop('onFocus') as (() => void) | undefined)?.())
      await field.put('2')
      await frame(1500)
      expect([S().location.wght, field.shown, animate(screen).prop('aria-label')]).toEqual([at, '2', 'Animar eje'])
    })))

test('the animation goes on by itself, and stops at its button or once the person takes the view elsewhere', () =>
  onDrawing('trazo', 'regular', (screen) => inFrames(async (frame) => {
    const seen = async (ms: number) => (await frame(ms), S().location.wght)
    await animate(screen).click()
    expect(await seen(500)).not.toBe(await seen(1500))
    await animate(screen).click()
    expect(await seen(500)).toBe(await seen(2500))
    await animate(screen).click()
    await frame(1500)
    await act(async () => S().setPlace({ wght: 700 }))
    expect([await seen(2000), await seen(3000)]).toEqual([700, 700])
  })))

// ---- arrows ---------------------------------------------------------------------------------

for (const target of ['regular', 'all']) for (const label of ['X', 'Avance'])
  test(`an arrow on «${label}» of an outline seen between two weights moves by one what it writes, with ${target === 'all' ? 'all the weights' : 'one weight'} in hand`, () =>
    onDrawing('contorno', target, async (screen) => {
      const field = box(screen, label), at = (wght: number) => act(async () => useStore.setState({ location: { wght } })), all = async () => { const out = []; for (const m of S().project.masters) { await at(m.location.wght!); out.push(Number(field.shown)) } return out }
      const was = await all(), only = S().project.masters.map((m) => target === 'all' || m.id === 'regular')
      for (const [key, by] of [['ArrowUp', 1], ['ArrowDown', -1]] as const) {
        const from = await all()
        await at(550)
        await field.key(key)
        expect((await all()).map((v, i) => +(v - from[i]!).toFixed(2))).toEqual(only.map((o) => (o ? by : 0)))
      }
      expect(await all()).toEqual(was)
    }))

test('the weight slider pressed and dragged follows the pointer: the press is what takes hold of it', () =>
  onDrawing('trazo', 'regular', async (screen) => {
    const held = new Set<number>(), el = { ownerDocument: { activeElement: null }, setPointerCapture: (id: number) => void held.add(id), hasPointerCapture: (id: number) => held.has(id) }
    const send = (name: string, clientX: number, pointerId = 1) => act(async () => void (track(screen).prop(name) as (e: object) => void)({ currentTarget: el, pointerId, buttons: 1, clientX }))
    await send('onPointerDown', 700)
    const pressed = S().location.wght
    await send('onPointerMove', 100)
    const dragged = S().location.wght
    expect(dragged).not.toBe(pressed)
    // a second finger that only crosses it
    await send('onPointerMove', 700, 2)
    expect(S().location.wght).toBe(dragged)
  }))

test('two axes play at once, each from when it began, and stopping one leaves the other going', () => {
  useStore.setState({ project: { ...S().project, axes: [...S().project.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }] } })
  return onScreen(createElement(TopBar), (screen) => inFrames(async (frame) => {
    const button = (i: number) => fieldOf(() => screen.all('BUTTON').filter((n) => /^(Animar eje|Detener)$/.test(n.attributes['aria-label'] ?? ''))[i]!)
    const at = async (ms: number) => (await frame(ms), { ...S().location }), names = () => [0, 1].map((i) => button(i).prop('aria-label'))
    await button(0).click()
    await button(1).click()
    const a = await at(500), b = await at(1500)
    expect([a.wght !== b.wght, a.GROW !== b.GROW, names()]).toEqual([true, true, ['Detener', 'Detener']])
    await button(0).click()
    const c = await at(2000)
    expect([c.wght === b.wght, c.GROW !== b.GROW, names()]).toEqual([true, true, ['Animar eje', 'Detener']])
    await button(1).click()
  }))
})

test('the same place written with the axis and without it is one place: what is half typed stays', () =>
  onDrawing('trazo', 'regular', async (screen) => {
    const field = box(screen, 'Avance')
    await field.focus()
    await field.put('700')
    await act(async () => useStore.setState({ location: {} }))
    expect(field.shown).toBe('700')
  }))

for (const label of ['Y', 'Izq.', 'Der.'])
  test(`an arrow on «${label}» of an outline seen between two weights counts from what is stored`, () =>
    onDrawing('contorno', 'regular', async (screen) => {
      const field = box(screen, label), at = (wght: number) => act(async () => useStore.setState({ location: { wght } }))
      // so that the two weights differ
      await at(800)
      await field.key('ArrowUp', {}, { shiftKey: true })
      await at(400)
      const was = Number(field.shown)
      await at(550)
      expect(Number(field.shown)).not.toBe(was)
      await field.key('ArrowUp')
      await at(400)
      expect(Number(field.shown)).toBe(was + 1)
    }))

test('pressing the slider just where the weight is takes it in hand too: the animation ends', () =>
  onDrawing('trazo', 'regular', (screen) => inFrames(async (frame) => {
    await animate(screen).click()
    await frame(1000)
    const { min, max } = S().project.axes[0]!
    const now = S().location.wght!
    await act(async () => void (track(screen).prop('onPointerDown') as (e: object) => void)({ currentTarget: { ownerDocument: { activeElement: null }, setPointerCapture() {} }, pointerId: 1, clientX: ((now - min) / (max - min)) * 800 }))
    await frame(1700)
    expect(S().location.wght).toBe(now)
  })))

test('starting a second axis does not send the first back to the start of its lap', async () => {
  useStore.setState({ project: { ...S().project, axes: [...S().project.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }] } })
  let now = 0
  const clock = spyOn(performance, 'now').mockImplementation(() => now)
  try {
    await onScreen(createElement(TopBar), (screen) => inFrames(async (frame) => {
      const button = (i: number) => fieldOf(() => screen.all('BUTTON').filter((n) => /^(Animar eje|Detener)$/.test(n.attributes['aria-label'] ?? ''))[i]!)
      await button(0).click()
      await frame(1000)
      now = 1000
      await button(1).click()
      await frame(2000)
      // half a lap of the first, a quarter of the second
      expect([S().location.wght, S().location.GROW]).toEqual([S().project.axes[0]!.max, 50])
      await button(0).click()
      await button(1).click()
    }))
  } finally { clock.mockRestore() }
})

test('the note of the glyph come to has the keyboard, when the glyph changes by the address: the half note is dropped, what is typed next is for the note on view, and one undo takes it back', () => {
  useStore.setState({ mode: 'glyph', past: [], future: [], project: { ...S().project, glyphEdits: { o: { note: 'Redonda' } } } })
  const Keys = () => (useGlobalKeys(), createElement(Inspector))
  return withKeyboard((given) => withActive((is) => onScreen(createElement(Keys), async (screen) => {
    const note = byName('Nota del glifo', 'TEXTAREA'), node = note(screen)!, field = fieldOf(() => note(screen)!)
    await act(async () => node.focus())
    await field.put('Hom')
    await act(async () => useStore.setState({ glyph: 'o' }))
    // another box, so that nothing typed for `n` can come back in it; with the keyboard, or the next letters would pick tools
    expect([note(screen) === node, given.at(-1)!.to === note(screen), field.shown]).toEqual([false, true, 'Redonda'])
    await field.type('!')
    await field.blur()
    const notes = () => [S().project.glyphEdits.n?.note, S().project.glyphEdits.o?.note]
    expect([notes(), S().past.length]).toEqual([[undefined, 'Redonda!'], 1])
    is({ tagName: 'BODY' })
    await toWindow('keydown', { key: 'z', ctrlKey: true })
    expect([notes(), field.shown, S().past.length]).toEqual([[undefined, 'Redonda'], 'Redonda', 0])
  })))
})

// ---- a box and its subject ------------------------------------------------------------------
// What was typed in a box never outlives its subject. The fault itself, the browser's redo writing old text, needs a browser's history and is not seen here

/** One box on the page, a text or a number, whose subject the test changes. A number is the same under both when `same`. */
const oneBox = (kind: 'text' | 'number', same = false) => {
  let go = (_: string) => {}
  const Row = () => {
    const [of, set] = useState('a')
    go = set
    return kind === 'text'
      ? createElement(DraftArea, { of: [of], value: `of ${of}`, live: false, gesture: { send() {} } })
      : createElement(NumberField, { of: [of], value: of === 'a' || same ? 1 : 2, onSet() {} })
  }
  const find = (screen: Fake) => screen.all(kind === 'text' ? 'TEXTAREA' : 'INPUT')[0]!
  return { element: createElement(Row), find, to: (of: string) => act(async () => go(of)) }
}

for (const kind of ['text', 'number'] as const) for (const typed of [false, true]) for (const keyboard of [false, true])
  test(`a ${kind} ${typed ? 'typed in' : 'nobody typed in'}, ${keyboard ? 'with' : 'without'} the keyboard, when its subject changes: ${typed ? (keyboard ? 'a new box, which has it' : 'a new box, which does not take it') : 'the same box'}`, () => {
    const { element, find, to } = oneBox(kind)
    return withKeyboard((given) => onScreen(element, async (screen) => {
      const first = find(screen), field = fieldOf(() => find(screen))
      if (keyboard) await act(async () => first.focus())
      if (typed) await field.put('7')
      given.length = 0
      await to('b')
      const now = find(screen), shown = kind === 'text' ? 'of b' : '2'
      expect([now === first, field.shown]).toEqual([!typed, shown])
      // given once, to the box on the page, which by then shows the new subject's value and never the old text
      expect(given.map((g) => [g.to === now, g.showed])).toEqual(typed && keyboard ? [[true, shown]] : [])
      // the caret at the end of a text; a number selected
      if (typed && keyboard) expect(now.selected).toEqual(kind === 'text' ? [4, 4] : 'all')
    }))
  })

test('a number stepped after typing, then given a subject with the same number, is selected in its new box', () => {
  const { element, find, to } = oneBox('number', true)
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    await field.key('ArrowUp')
    await to('b')
    expect([find(screen) === first, find(screen).selected]).toEqual([false, 'all'])
  }))
})

test('the same text typed over itself is typing too: an input event with no change is enough', () => {
  const { element, find, to } = oneBox('text')
  return onScreen(element, async (screen) => {
    const first = find(screen)
    await fieldOf(() => find(screen)).input()
    await to('b')
    expect(find(screen) === first).toBe(false)
  })
})

test('a box typed in and then left is replaced at the next subject, and does not take the keyboard back', () => {
  const { element, find, to } = oneBox('text')
  return withKeyboard((given) => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('Hom')
    await field.blur()
    Object.assign(first.ownerDocument, { activeElement: null })
    given.length = 0
    await to('b')
    expect([find(screen) === first, given.length]).toEqual([false, 0])
  }))
})

test('a drawing that React throws away takes no mark with it: the box typed in stays for its subject, and is replaced for the next', () => {
  let go = (_: string) => {}, waits = true
  const never = new Promise<never>(() => {})
  const Waits = ({ of }: { of: string }) => { if (waits && of === 'b') throw never; return null }
  const Row = () => {
    const [of, set] = useState('a')
    go = set
    return createElement(Suspense, { fallback: null }, createElement(DraftArea, { of: [of], value: of, live: false, gesture: { send() {} } }), createElement(Waits, { of }))
  }
  return onScreen(createElement(Row), async (screen) => {
    const find = () => screen.all('TEXTAREA')[0]!, first = find()
    await fieldOf(find).put('Hom')
    // drawn for the next subject and never put on the page
    await act(async () => startTransition(() => go('b')))
    await act(async () => go('a'))
    // and the box is drawn again for its own subject
    await fieldOf(find).put('Homb')
    expect([find() === first, fieldOf(find).shown]).toEqual([true, 'Homb'])
    waits = false
    await act(async () => go('b'))
    expect(find() === first).toBe(false)
  })
})

for (const typed of [false, true])
  test(`a play of the weight replaces ${typed ? 'the one box that was typed in, once' : 'no box that nobody typed in'}`, () =>
    onDrawing('contorno', 'regular', (screen) => inFrames(async (frame) => {
      const boxes = () => screen.all('LABEL').flatMap((l) => l.all('INPUT'))
      if (typed) {
        const field = box(screen, 'Avance')
        await field.focus()
        await field.put('700')
        await field.blur()
      }
      const seen = new Set(boxes()), shown = seen.size, weights = new Set<number>()
      await animate(screen).click()
      for (let i = 1; i <= 60; i++) {
        await frame((i * 1000) / 60)
        weights.add(S().location.wght!)
        for (const n of boxes()) seen.add(n)
      }
      await animate(screen).click()
      expect([shown, weights.size > 30, seen.size - shown]).toEqual([5, true, typed ? 1 : 0])
    })))

const FIELDS = {
  note: { find: byName('Nota del glifo', 'TEXTAREA'), typed: 'Hom' },
  '«Diseñador»': { find: byId('meta-designer'), typed: 'Ana' },
  '«Margen izquierdo Δ»': { find: byName('Margen izquierdo Δ valor'), typed: '12' },
}
for (const [called, subject, shown] of [['note', 'glyph', 'Redonda'], ['note', 'typeface', 'Otra'], ['«Diseñador»', 'typeface', 'Luis'], ['«Margen izquierdo Δ»', 'glyph', '30']] as const)
  test(`${called}, half typed when the ${subject} changes: a new box with the keyboard, showing the new ${subject}’s, and nothing written`, () => {
    useStore.setState({ mode: 'glyph', project: { ...S().project, glyphEdits: { o: { note: 'Redonda', lsb: 30 } } } })
    return withKeyboard((given) => onScreen(inspector, async (screen) => {
      for (const g of screen.all('BUTTON').filter((n) => n.attributes['aria-expanded'] === 'false')) await fieldOf(() => g).click()
      const { find, typed } = FIELDS[called], first = find(screen)!, field = fieldOf(() => find(screen)!)
      await act(async () => first.focus())
      await field.put(typed)
      given.length = 0
      await act(async () => useStore.setState(subject === 'glyph' ? { glyph: 'o' } : { project: { ...S().project, id: 'demo', meta: { ...S().project.meta, designer: 'Luis' }, glyphEdits: { n: { note: 'Otra' } } } }))
      const there = S().project
      expect([find(screen) === first, given.map((g) => g.to === find(screen)), field.shown]).toEqual([false, [true], shown])
      await field.blur()
      expect(S().project === there).toBe(true)
    }))
  })

// ---- a box shows what the keyboard left there, or is another ---------------------------------
/** A box over a value that anybody may write, with what its field sends written there unless `rounds` says what for. */
const written = (kind: 'text' | 'number', { shows = (v: unknown) => String(v), live = false }: { shows?: (v: unknown) => string; live?: boolean } = {}) => {
  const page = { drawn: 0, value: (kind === 'text' ? 'Hola' : 5) as string | number, done: 0 }
  let draw = () => {}
  const write = (v: string | number) => { page.value = v; draw() }
  const Row = () => {
    const [, tick] = useState(0)
    draw = () => tick((n) => n + 1)
    page.drawn++
    return kind === 'text'
      ? createElement(DraftArea, { of: ['a'], value: String(page.value), live, gesture: { send: write } })
      : createElement(NumberField, { of: ['a'], value: page.value as number, shown: shows(page.value), live, onSet: write, onDone: () => void page.done++ })
  }
  const find = (screen: Fake) => screen.all(kind === 'text' ? 'TEXTAREA' : 'INPUT')[0]!
  return { page, element: createElement(Row), find, write: (v: string | number) => act(async () => write(v)) }
}
const leaves = async (field: ReturnType<typeof fieldOf>, box: Fake) => { Object.assign(box.ownerDocument, { activeElement: null }); await field.blur() }

for (const typed of [false, true])
  test(`a box ${typed ? 'typed in' : 'nobody typed in'} and left, then written by something else for the same subject: ${typed ? 'another box, once, and no keyboard' : 'the same box'}`, () => {
    const { element, find, write } = written('text')
    return withKeyboard((given) => onScreen(element, async (screen) => {
      const first = find(screen), field = fieldOf(() => find(screen))
      await act(async () => first.focus())
      if (typed) await field.put('Hola, tú')
      await leaves(field, first)
      expect(find(screen) === first).toBe(true)
      given.length = 0
      await write('agente')
      const second = find(screen)
      expect([second === first, field.shown, given.length]).toEqual([!typed, 'agente', 0])
      await write('otra vez')
      expect(find(screen) === second).toBe(true)
    }))
  })

test('a number that is shown otherwise once it is left keeps its box, from which the next Tab starts; the keyboard back finds another, selected', () => {
  const { element, find, page } = written('number', { shows: (v) => (v as number).toFixed(2) })
  return withKeyboard((given) => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('0.5')
    await leaves(field, first)
    expect([find(screen) === first, field.shown, page.value]).toEqual([true, '0.50', 0.5])
    given.length = 0
    await act(async () => first.focus())
    const second = find(screen)
    expect([second === first, given.map((g) => g.to === second), second.selected]).toEqual([false, [false, true], 'all'])
    // and what is typed there is given
    await field.put('0.7')
    await leaves(field, second)
    expect([page.value, find(screen) === second]).toEqual([0.7, true])
  }))
})

test('the same number typed for one letter and held by the next: the box come back to is another, though it shows the same', () => {
  const { element, find } = written('number')
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    await leaves(field, first)
    expect([find(screen) === first, field.shown]).toEqual([true, '7'])
    await act(async () => first.focus())
    expect([find(screen) === first, field.shown]).toEqual([false, '7'])
  }))
})

test('two subjects with the same text: another box, with the keyboard, though it shows the same', () => {
  let to = (_: string) => {}
  const Row = () => { const [of, set] = useState('a'), [texts, write] = useState<Record<string, string>>({ a: 'Hola', b: 'x' }); to = set
    return createElement(DraftArea, { of: [of], value: texts[of]!, gesture: { send: (v) => write((t) => ({ ...t, [of]: v })) } }) }
  return withKeyboard((given) => onScreen(createElement(Row), async (screen) => {
    const find = () => screen.all('TEXTAREA')[0]!, first = find(), field = fieldOf(find)
    await act(async () => first.focus())
    await field.put('x')
    given.length = 0
    await act(async () => to('b'))
    expect([find() === first, field.shown, given.map((g) => g.to === find())]).toEqual([false, 'x', [true]])
  }))
})

test('no field takes a type: the caret is placed in a new box, which a number input does not allow', () => {
  const number: Parameters<typeof NumberField>[0] = {
    of: [], value: 0, onSet() {},
    // @ts-expect-error the types are what forbid it, and `tsc` is what runs this test
    type: 'number',
  }
  const text: Parameters<typeof DraftField>[0] = {
    of: [], value: '', gesture: { send() {} },
    // @ts-expect-error the same
    type: 'email',
  }
  expect([number.of, text.of]).toEqual([[], []])
})

test('a number half typed goes on in its box when the window comes back', () => {
  const { element, find } = written('number')
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    await field.away()
    await act(async () => first.focus())
    expect([find(screen) === first, field.shown]).toEqual([true, '7'])
  }))
})

test('a composition that ends before its input is heard is typing: the same box', () => {
  const { element, find } = written('text')
  return onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await field.composing('´')
    await field.composed('Holaá')
    expect([find(screen) === first, field.shown]).toEqual([true, 'Holaá'])
  })
})

test('a text left as it was typed keeps its box when the keyboard comes back', () => {
  const { element, find } = written('text')
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('Hola, tú')
    await leaves(field, first)
    await act(async () => first.focus())
    expect(find(screen) === first).toBe(true)
  }))
})

test('a live number is not replaced under the fingers, whatever the document makes of it', () => {
  const { element, find, page } = written('number', { live: true, shows: (v) => String(Math.min(9, v as number)) })
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    const seen = []
    for (const k of '1234') (await field.type(k), seen.push([find(screen) === first, field.shown]))
    expect(seen).toEqual([[true, '51'], [true, '512'], [true, '5123'], [true, '51234']])
    expect(page.value).toBe(51234)
  }))
})

test('an arrow after typing writes the number: another box, with the keyboard and the number selected, and nobody left the field', () => {
  const { element, find, page } = written('number')
  return withKeyboard((given) => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    given.length = 0
    page.done = 0
    let left = 0
    window.addEventListener('focusout', () => void left++)
    await field.key('ArrowUp')
    const second = find(screen)
    expect([second === first, field.shown, given.map((g) => g.to === second), second.selected, page.done, left]).toEqual([false, '6', [true], 'all', 0, 0])
    await field.key('ArrowUp')
    expect([find(screen) === second, field.shown]).toEqual([true, '7'])
  }))
})

test('a field taken off the page with the keyboard says so to the window, as any element does: only a box that was replaced keeps quiet', () => {
  let close = () => {}
  const Row = () => {
    const [open, set] = useState(true)
    close = () => set(false)
    return open ? createElement(NumberField, { of: ['a'], value: 1, onSet() {} }) : null
  }
  return withKeyboard(() => onScreen(createElement(Row), async (screen) => {
    await act(async () => screen.all('INPUT')[0]!.focus())
    let left = 0
    window.addEventListener('focusout', () => void left++)
    await act(async () => close())
    expect([screen.all('INPUT').length, left]).toEqual([0, 1])
  }))
})

test('nothing is replaced in the middle of a composition, whoever writes meanwhile', () => {
  const { element, find, write } = written('text')
  return onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await field.composing('´')
    await write('agente')
    expect([find(screen) === first, field.shown]).toEqual([true, 'Hola´'])
  })
})

test('a box replaced with the keyboard, typed in, left and replaced again does not take the keyboard back', () => {
  const { element, find, to } = oneBox('text')
  return withKeyboard((given) => onScreen(element, async (screen) => {
    const field = fieldOf(() => find(screen))
    await act(async () => find(screen).focus())
    await field.put('uno')
    await to('b')
    expect([given.at(-1)!.to === find(screen), given.at(-1)!.still]).toEqual([true, true])
    await field.put('dos')
    await leaves(field, find(screen))
    given.length = 0
    await to('c')
    expect(given.length).toBe(0)
  }))
})

test('a letter of a piece chosen after typing in the number of another: the number goes to its letter, and the box come back to is another', () =>
  withKeyboard(() => onScreen(createElement(LetteringInspector), async (screen) => {
    const L = useLettering, comp = { ...newComposition('rotulo', 'abab'), letters: [{}, {}] }
    await act(async () => L.setState({ comp, selected: 0, past: [], future: [], gestureStart: null } as never))
    const find = () => byName('Escala valor')(screen)!, field = fieldOf(find), first = find()
    await act(async () => first.focus())
    await field.put('1.2')
    // chosen as it is pressed, before the box hears that it was left
    await act(async () => L.setState({ selected: 1 }))
    await leaves(field, first)
    await act(async () => find().focus())
    expect([find() === first, field.shown, L.getState().comp!.letters[0]?.scale, L.getState().comp!.letters[1]?.scale]).toEqual([false, '1.00', 1.2, undefined])
    await act(async () => L.setState({ comp: null, selected: null }))
  })))

test('a coordinate typed for one point, then another point chosen: the box come back to is another', () =>
  withKeyboard(() => onDrawing('contorno', 'regular', async (screen) => {
    const find = () => labelled('X')(screen)!, field = fieldOf(find), first = find()
    const at = async (point: string) => (await act(async () => useDraw.setState({ sel: new Set([point]) })), field.shown)
    const other = await at('0:2'), own = await at('0:0')
    expect(other).not.toBe(own)
    await act(async () => first.focus())
    await field.put('71')
    await act(async () => useDraw.setState({ sel: new Set(['0:2']) }))
    await leaves(field, first)
    await act(async () => find().focus())
    expect([find() === first, field.shown]).toEqual([false, other])
  })))

/** The «Escala» of the letters of a piece, the first one chosen, on the real panel. */
const onLetters = (letters: { scale?: number }[], run: (find: () => Fake, given: { to: Fake }[]) => Promise<void>) =>
  withKeyboard((given) => onScreen(createElement(LetteringInspector), async (screen) => {
    const before = L()
    await act(async () => useLettering.setState({ comp: { ...newComposition('rotulo', 'abab'), letters }, selected: 0, past: [], future: [], gestureStart: null }))
    try { await run(() => byName('Escala valor')(screen)!, given) } finally { await act(async () => useLettering.setState(before, true)) }
  }))

test('two letters that hold the same number: the box come back to is another, though the text is the one typed', () =>
  onLetters([{ scale: 3 }, { scale: 2 }], async (find) => {
    const field = fieldOf(find), first = find()
    await act(async () => first.focus())
    await field.put('2.00')
    await act(async () => useLettering.setState({ selected: 1 }))
    await leaves(field, first)
    await act(async () => find().focus())
    expect([find() === first, field.shown]).toEqual([false, '2.00'])
  }))

for (const key of ['Enter', 'Escape'])
  test(`${key} on a number that is then shown otherwise leaves the box where it is, for the next Tab to start from, and gives the keyboard to no box`, () =>
    onLetters([{}], async (find, given) => {
      const field = fieldOf(find), first = find()
      await act(async () => first.focus())
      await field.put('1.5')
      given.length = 0
      Object.assign(first.ownerDocument, { activeElement: null })
      await field.key(key)
      expect([find() === first, given.length]).toEqual([true, 0])
    }))

test('two glyphs with the same note: the box of the one come to is another, with the keyboard', () => {
  useStore.setState({ mode: 'glyph', project: { ...S().project, glyphEdits: { n: { note: 'Redonda' }, o: { note: 'Hom' } } } })
  return withKeyboard((given) => onScreen(inspector, async (screen) => {
    const find = () => byName('Nota del glifo', 'TEXTAREA')(screen)!, field = fieldOf(find), first = find()
    await act(async () => first.focus())
    await field.put('Hom')
    given.length = 0
    await act(async () => useStore.setState({ glyph: 'o' }))
    expect([find() === first, given.map((g) => g.to === find()), field.shown]).toEqual([false, [true], 'Hom'])
  }))
})

test('the lab’s undo of a note that was typed and left: another box, showing what is stored, and no keyboard', () => {
  useStore.setState({ mode: 'glyph', past: [], future: [] })
  return withKeyboard((given) => onScreen(inspector, async (screen) => {
    const find = () => byName('Nota del glifo', 'TEXTAREA')(screen)!, field = fieldOf(find), first = find()
    await act(async () => first.focus())
    await field.put('uno')
    await leaves(field, first)
    expect([find() === first, S().project.glyphEdits.n?.note]).toEqual([true, 'uno'])
    given.length = 0
    await act(async () => S().undo())
    expect([find() === first, field.shown, given.length]).toEqual([false, '', 0])
  }))
})

test('an arrow held on the size of the Tester after typing there is one step with the typing: the box replaced under it ends no visit', () => {
  useStore.setState({ past: [], future: [], views: { past: [], future: [], open: false } })
  return withKeyboard(() => onScreen(createElement(Tester), async (screen) => {
    const stop = endVisits()
    try {
      const find = () => byName('Tamaño valor')(screen)!, field = fieldOf(find), first = find(), { size } = S().tester
      await act(async () => first.focus())
      await field.put('80')
      for (let i = 0; i < 5; i++) await field.key('ArrowUp')
      expect([find() === first, S().tester.size, S().views.past.map((s) => s.was.tester?.size)]).toEqual([false, 85, [size]])
    } finally { stop() }
  }))
})

test('a number left, then written by something else: its box waits, from which the next Tab starts; the keyboard back finds another', () => {
  const { element, find, write } = written('number')
  return withKeyboard((given) => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    await leaves(field, first)
    given.length = 0
    for (const v of [5, 8]) (await write(v), expect([find(screen) === first, field.shown, given.length]).toEqual([true, String(v), 0]))
    await act(async () => first.focus())
    expect([find(screen) === first, field.shown, given.at(-1)!.to === find(screen)]).toEqual([false, '8', true])
  }))
})

for (const typed of [false, true])
  test(`something dragged over a number ${typed ? 'typed in' : 'nobody typed in'} and left: ${typed ? 'another box before it is dropped, once' : 'the same box'}, and no keyboard`, () => {
    const { element, find, page } = written('number')
    return withKeyboard((given) => onScreen(element, async (screen) => {
      const first = find(screen), field = fieldOf(() => find(screen))
      await act(async () => first.focus())
      if (typed) await field.put('7')
      await leaves(field, first)
      given.length = 0
      await field.dragOver()
      const second = find(screen)
      expect([second === first, given.length]).toEqual([!typed, 0])
      await field.dragOver()
      expect(find(screen) === second).toBe(true)
      // dropped: the keyboard, then the text, in the box that is there
      await act(async () => second.focus())
      expect(find(screen) === second).toBe(true)
      await field.put('99')
      await leaves(field, second)
      expect(page.value).toBe(99)
    }))
  })

test('a text that is rewritten as it is left keeps its box, from which the next Tab starts; the keyboard back finds another', () => {
  const Tidy = () => { const [v, set] = useState('a'); return createElement(DraftField, { of: [], value: v, read: (typed: string) => ({ value: typed.trim() }), gesture: { send: set } }) }
  return withKeyboard(() => onScreen(createElement(Tidy), async (screen) => {
    const find = () => screen.all('INPUT')[0]!, first = find(), field = fieldOf(find)
    await act(async () => first.focus())
    await field.put(' é ')
    await leaves(field, first)
    expect([find() === first, field.shown]).toEqual([true, 'é'])
    await act(async () => first.focus())
    expect(find() === first).toBe(false)
  }))
})

test('the box owed to a drag is there as soon as the drag is heard of: the drop can follow before anything else is drawn', () => {
  const { element, find } = written('number')
  return withKeyboard(() => onScreen(element, async (screen) => {
    const first = find(screen), field = fieldOf(() => find(screen))
    await act(async () => first.focus())
    await field.put('7')
    await leaves(field, first)
    // heard as in a browser, with no `act` to draw for it afterwards; `onScreen` puts the setting back
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false })
    ;(field.prop('onDragEnter') as () => void)()
    const now = find(screen)
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    expect(now === first).toBe(false)
  }))
})
