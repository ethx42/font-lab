import { expect, test } from 'bun:test'
import { fracturaProject, italicOf } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import type { ProjectSummary } from './api'
import { mateOf, pairState, titleOf } from './pair'

const roman = STARTS.find((s) => s.id === 'romana')!.make('romana', 'Romana'), italic = italicOf(roman)
const up: ProjectSummary = { id: 'romana', family: 'Romana' }, it: ProjectSummary = { id: 'romana-italica', family: 'Romana', italic: true }
const tied = [{ ...up, pair: { id: 't', half: 'upright' as const } }, { ...it, pair: { id: 't', half: 'italic' as const } }]

test('each half finds the other, and the action opens it', () => {
  expect([mateOf(tied, 'romana')?.id, mateOf(tied, 'romana-italica')?.id, mateOf([up, it], 'romana')]).toEqual(['romana-italica', 'romana', null])
  expect([pairState(roman, tied)?.label, pairState(italic, tied)?.label]).toEqual(['Abrir cursiva', 'Abrir redonda'])
  expect(tied.map(titleOf)).toEqual(['Romana', 'Romana cursiva'])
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
