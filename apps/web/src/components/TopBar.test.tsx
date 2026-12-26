/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ProjectSummary } from '../lib/api'
import { familiesOf } from '../lib/pair'
import { Ways } from './Repair'
import { FamilyRow } from './TopBar'

/** The text of each button of each line, as it is read on the screen. */
const lines = (projects: ProjectSummary[]) => familiesOf(projects).map((halves) =>
  [...renderToStaticMarkup(<FamilyRow halves={halves} id="otra" canEdit={false} close={() => {}} />).matchAll(/<button.*?<\/button>/gs)].map(([b]) => b.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()))
const upright = { id: 'par', family: 'Par', pair: { id: 't', half: 'upright' } } as ProjectSummary, italic = { id: 'par-italica', family: 'Par', italic: true, pair: { id: 't', half: 'italic' } } as ProjectSummary

test('the menu shows the «Recuperar…» the error tells to press; a family with a damaged half has a line for each', () => {
  const [badUpright, badItalic] = [upright, italic].map((p) => ({ ...p, damaged: true }))
  expect(lines([{ ...badUpright, pair: undefined }])).toEqual([['Par dañada Recuperar…']])
  expect(lines([badUpright, italic])).toEqual([['Par dañada Recuperar…'], ['Par cursiva par-italica']])
  expect(lines([upright, badItalic])).toEqual([['Par par'], ['Par cursiva dañada Recuperar…']])
  expect(lines([badUpright, badItalic])).toEqual([['Par dañada Recuperar…'], ['Par cursiva dañada Recuperar…']])
  expect(lines([upright, italic])).toEqual([['Par', 'Redonda', 'Cursiva']])
})

test('one the lab cannot read is not offered to be recovered', () => {
  expect(lines([{ ...upright, pair: undefined, damaged: true, unreadable: 'Sin permiso.' }])).toEqual([['Par ilegible Por qué…']])
})

test('in doubt, the question shows each revision with what is known of it, and none chosen', () => {
  const choices = [{ rev: 6, at: '2026-12-01T10:00:00Z', message: 'Más ancha', sure: false }, { rev: 5, at: '2026-12-01T09:00:00Z', message: 'Más alta', sure: true }]
  const html = renderToStaticMarkup(<Ways recover={{ rev: 5, at: choices[1].at, choices }} pick={() => {}} />)
  expect(html.match(/<label.*?<\/label>/g)).toEqual([expect.stringMatching(/Revisión 6.*Más ancha.*Puede que no llegara a guardarse/), expect.stringMatching(/Revisión 5.*Más alta.*seguro se guardó/)])
  expect(html).not.toContain('checked')
  expect(renderToStaticMarkup(<Ways recover={{ rev: 5, at: '' }} pick={() => {}} />)).toMatch(/^<p>Puede volver a su revisión 5: la última/)
})
