/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { ProjectSummary, Trouble } from '../lib/api'
import { familiesOf } from '../lib/pair'
import { FamilyRow } from './TopBar'

/** The text of each button of each line, as it is read on the screen. */
const lines = (projects: ProjectSummary[]) => familiesOf(projects).map((halves) =>
  [...renderToStaticMarkup(<FamilyRow halves={halves} id="otra" canEdit={false} close={() => {}} />).matchAll(/<button.*?<\/button>/gs)].map(([b]) => b.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()))
const upright: ProjectSummary = { id: 'par', family: 'Par', pair: { id: 't', half: 'upright' } }, italic: ProjectSummary = { id: 'par-italica', family: 'Par', italic: true, pair: { id: 't', half: 'italic' } }
const shut = (p: ProjectSummary, trouble: Partial<Trouble>): ProjectSummary => ({ ...p, trouble: { kind: 'damaged', why: 'x', ...trouble } }), recover = { rev: 1, at: '' }

test('a family has one line with a button for each half; with a half that cannot be opened, each has its own', () => {
  expect(lines([upright, italic])).toEqual([['Par', 'Redonda', 'Cursiva']])
  expect(lines([shut(upright, { recover }), italic])).toEqual([['Par (no se puede abrir) Recuperar…'], ['Par cursiva par-italica']])
  expect(lines([upright, shut(italic, { recover })])).toEqual([['Par par'], ['Par cursiva (no se puede abrir) Recuperar…']])
})

test('one with no way back is not offered to be recovered', () => {
  expect(lines([shut({ id: 'par', family: 'Par' }, { kind: 'unreadable' })])).toEqual([['Par (no se puede abrir) Por qué…']])
})
