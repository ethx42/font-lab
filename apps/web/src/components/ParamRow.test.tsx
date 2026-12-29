/// <reference types="bun" />
import { expect, spyOn, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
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
