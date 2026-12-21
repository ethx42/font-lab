import { describe, expect, test } from 'bun:test'
import type { Side as SideKind } from '../glyphs/types'
import { PRO_SANS, SPACING_CALIBRATION, type SpacingCalibration, calibratedTarget } from './calibration'
import fixture from './calibration.fixture.json'

type Row = [string, 'left' | 'right', 'x' | 'cap', SideKind | 'overhang', number, number]
const sides = fixture.sides as Row[]

/**
 * Null test on the held-out font: the move the solver proposes for each side of a professionally spaced font, which
 * should be none. Fixture: the solver's uncalibrated move per side; a calibration shifts its target, and the move
 * follows one for one (the white of a side grows by one unit per unit of sidebearing).
 */
const nullMae = (cal: SpacingCalibration | null) =>
  sides.reduce((a, [, side, band, kind, , solved]) => a + Math.abs(solved + calibratedTarget(cal, { band, kind, side }, fixture.target[band], fixture.controls[band]) - fixture.target[band]), 0) / sides.length

describe('spacing calibration', () => {
  test('held-out Source Sans 3: the calibrated solver moves its sides less (MAE 5.24 → 3.8 u)', () => {
    expect(sides).toHaveLength(96)
    expect(nullMae(null)).toBeCloseTo(5.24, 1)
    // 4.3 u: fails if the table loses a third of its held-out gain; the per-class floor on this font is 3.0 u
    expect(nullMae(PRO_SANS)).toBeLessThan(4.3)
  })

  test('the open capitals, biased the same way in every font, lose their bias; the stems keep theirs near zero', () => {
    const bias = (cal: SpacingCalibration | null, cls: string) => {
      const rs = sides.filter(([, , band, kind]) => `${band}:${kind}` === cls)
      return rs.reduce((a, [, side, band, kind, , solved]) => a + solved + calibratedTarget(cal, { band, kind, side }, fixture.target[band], fixture.controls[band]) - fixture.target[band], 0) / rs.length
    }
    expect(bias(null, 'cap:open')).toBeLessThan(-15)
    expect(Math.abs(bias(PRO_SANS, 'cap:open'))).toBeLessThan(5)
    expect(Math.abs(bias(PRO_SANS, 'x:stem'))).toBeLessThan(2)
  })

  test('opt-in per library: only sans; figures and uncalibrated sides keep the control white', () => {
    expect(Object.keys(SPACING_CALIBRATION)).toEqual(['sans'])
    const controls = { stem: { left: 100, right: 102 }, round: { left: 110, right: 111 } }
    expect(calibratedTarget(null, { band: 'x', kind: 'stem', side: 'left' }, 105, controls)).toBe(105)
    expect(calibratedTarget(PRO_SANS, { band: 'fig', kind: 'round', side: 'left' }, 105, null)).toBe(105)
    expect(calibratedTarget(PRO_SANS, { band: 'cap', kind: 'round', side: 'right' }, 105, controls)).toBe(111)
    expect(calibratedTarget(PRO_SANS, { band: 'cap', kind: 'diag', side: 'right' }, 105, controls)).toBe(105)
    expect(calibratedTarget(PRO_SANS, { band: 'cap', kind: 'open', side: 'right' }, 105, controls)).toBe(105 + PRO_SANS.offset['cap:open']!)
  })
})
