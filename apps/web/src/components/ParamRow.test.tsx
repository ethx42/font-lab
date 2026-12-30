/// <reference types="bun" />
import { expect, spyOn, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { type Fake, fieldOf, onScreen } from '../lib/dom.fixture'
import { ParamRow } from './ParamRow'

test('a param the project lacks (an organic knob in a sans) renders a resting slider, never value NaN', () => {
  const warn = spyOn(console, 'error').mockImplementation(() => {})
  try {
    // the Inspector passes the master's value as is: undefined when the library has no such param
    const html = renderToStaticMarkup(
      <ParamRow of={[]} id="p-taper" label="Afilado" value={undefined as unknown as number} min={0} max={1} step={0.01} lo={-0.25} hi={1.25} onChange={() => {}} onCommit={() => {}} inactive="No aplica a esta biblioteca" />,
    )
    expect(html).not.toContain('NaN')
    expect(html).toContain('value="-0.25"')
    expect(warn).not.toHaveBeenCalled()
  } finally {
    warn.mockRestore()
  }
})

/** A row, and what it was told: a value, a hold, an end. */
const row = (run: (box: ReturnType<typeof fieldOf>, slider: ReturnType<typeof fieldOf>, told: () => string[]) => Promise<void>, holds = true) => {
  const told: string[] = [], tell = (what: string) => () => void told.push(what)
  return onScreen(createElement(ParamRow, { of: [], id: 'n', label: 'n', value: 0.5, min: 0, max: 1, step: 0.01, onChange: (v: number) => void told.push(String(v)), onCommit: tell('end'), ...(holds && { onHold: tell('hold') }) }), (screen: Fake) => {
    const [box, slider] = screen.all('INPUT')
    return run(fieldOf(() => box!), fieldOf(() => slider!), () => told.splice(0))
  })
}

for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'])
  test(`a slider moved with ${key} ends its step when the key is let go`, () =>
    row(async (_, slider, told) => {
      await slider.release(key)
      expect(told()).toEqual(['end'])
    }))
for (const key of ['Shift', 'Control', 'Meta', 'Alt', 's', 'z', 'Tab', 'Escape', 'Enter', ' '])
  test(`«${key}» let go in the middle of a drag does not end the step of a slider`, () =>
    row(async (_, slider, told) => {
      await slider.put('0.7')
      await slider.release(key)
      expect(told()).toEqual(['0.7'])
    }))

for (const key of ['ArrowUp', 'ArrowDown']) {
  test(`${key} let go in a number ends its step; any other key does not`, () =>
    row(async (box, _, told) => {
      await box.release(key)
      await box.release('Shift')
      await box.release('ArrowLeft')
      expect(told()).toEqual(['end'])
    }))
  test(`${key} let go with a figure typed meanwhile keeps the step of the figure`, () =>
    row(async (box, _, told) => {
      await box.key(key)
      await box.put('0.')
      told()
      await box.release(key)
      // the figure holds its step already: the arrow has nothing to say
      expect(told()).toEqual([])
      await box.key('Escape')
    }))
  test(`${key} let go with a figure typed meanwhile, where nothing is held for a figure, ends the step of the arrow`, () =>
    row(async (box, _, told) => {
      await box.key(key)
      await box.put('0.')
      told()
      await box.release(key)
      expect(told()).toEqual(['end'])
    }, false))
}
