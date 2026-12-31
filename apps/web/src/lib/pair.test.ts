import { expect, test } from 'bun:test'
import { fracturaProject, italicOf } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import type { ProjectSummary } from './api'
import { familiesOf, mateOf, pairState, titleOf } from './pair'

const roman = STARTS.find((s) => s.id === 'romana')!.make('romana', 'Romana'), italic = italicOf(roman)
const up: ProjectSummary = { id: 'romana', family: 'Romana' }, it: ProjectSummary = { id: 'romana-italica', family: 'Romana', italic: true }
const tied = [{ ...up, pair: { id: 't', half: 'upright' as const } }, { ...it, pair: { id: 't', half: 'italic' as const } }]

test('each half finds the other, and the action opens it', () => {
  expect([mateOf(tied, 'romana')?.id, mateOf(tied, 'romana-italica')?.id, mateOf([up, it], 'romana')]).toEqual(['romana-italica', 'romana', null])
  expect([pairState(roman, tied)?.label, pairState(italic, tied)?.label]).toEqual(['Abrir cursiva', 'Abrir redonda'])
  expect(tied.map(titleOf)).toEqual(['Romana', 'Romana cursiva'])
})

test('the menu gives a family one line, the upright first; halves without each other keep their own', () => {
  const other: ProjectSummary = { id: 'otra', family: 'Otra' }, ids = (ps: ProjectSummary[]) => familiesOf(ps).map((f) => f.map((p) => p.id).join('+'))
  expect(ids([tied[1], other, tied[0]])).toEqual(['romana+romana-italica', 'otra'])
  expect(ids([other, tied[1]])).toEqual(['otra', 'romana-italica'])
  expect(ids([up, it])).toEqual(['romana', 'romana-italica'])
  // a folder copied by hand carries the same token: nobody drops off the list
  expect(ids([...tied, { ...tied[1], id: 'copia' }])).toEqual(['romana+romana-italica', 'copia'])
})

test('alone, an upright can have an italic and an italic looks for its upright', () => {
  expect(pairState(roman, [up, it])).toMatchObject({ kind: 'create', trashed: null, options: [it] })
  expect(pairState(italic, [up, it])).toMatchObject({ kind: 'join', trashed: null, options: [up] })
  expect(pairState(fracturaProject('g', 'Gótica'), [{ id: 'g', family: 'Gótica' }])).toBeNull()
})

test('the half in the trash is offered first; one of another pair is not', () => {
  const entry = { entry: 'e', id: 'romana-italica', family: 'Romana', deletedAt: '', pair: tied[1].pair }
  expect(pairState(roman, [tied[0]], [{ ...entry, entry: 'x', pair: { id: 'u', half: 'italic' } }, entry])).toMatchObject({ kind: 'create', trashed: { entry: 'e' } })
})

test('a half that cannot be opened keeps its own line, is never offered to join, and its mate says so', () => {
  const trouble = { kind: 'damaged' as const, why: 'x' }, half = [tied[0], { ...tied[1], trouble }]
  expect(familiesOf(half).map((f) => f.map((p) => p.id).join('+'))).toEqual(['romana', 'romana-italica'])
  expect([pairState(roman, half)?.label, pairState(italic, [{ ...tied[0], trouble }, tied[1]])?.label]).toEqual(['Su cursiva no se puede abrir…', 'Su redonda no se puede abrir…'])
  expect(pairState(roman, [up, { ...it, trouble }])).toMatchObject({ kind: 'create', options: [] })
})
