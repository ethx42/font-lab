import type { Side as SideKind } from '../glyphs/types'
import type { Band } from '../perception'
import type { Library } from '../libraries'

/**
 * What professional spacing does that pure white equalisation does not, as a target per side class.
 * - `follow`: sides of these kinds are spaced like their own control (stem → n / H, round → o / O): the target is the
 *   white that control's same side makes against the partners (Tracy). Arithmetic, not learned: the controls of a
 *   professional font do not have equal white (OO is usually looser than HH), and the mean of the two misplaces both.
 * - `offset`: units (1000 upm) added to the target of a band:kind class, only where the bias had the same sign in every
 *   fit font. Diagonals (−26 to +15 u across fonts), overhangs and the rest stay at the control white.
 */
export type SpacingCalibration = { id: string; follow: SideKind[]; offset: Partial<Record<`${'x' | 'cap'}:${SideKind | 'overhang'}`, number>> }

/**
 * Fit 2026-12-21 (solver at 12 ppem, raw white, no kerning; ASCII letter sides; each offset the median of
 * white − followed target over its class) on google/fonts `main`, wght 400 and 700 instances (fontTools instancer;
 * wdth 100, Inter opsz 14), sha256 of the variable TTF:
 *   IBM Plex Sans 3.201   IBMPlexSans[wdth,wght].ttf  3b031aa4216174205bd8471f88a49b91f093169e9e87bd5262242bc5967fe2e3
 *   Inter 4.001           Inter[opsz,wght].ttf        29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031
 *   Noto Sans 2.015       NotoSans[wdth,wght].ttf     bfb7bb691513f12e734dc346c03a03f784912432d7e3fa8e56efcf906fe86b3d
 *   Work Sans 2.012       WorkSans[wght].ttf          f50f61f2ba738e239442d40bf1069adb195c224b6a5a73a581fc2f3ed62a9f63
 * Held out: Source Sans 3 3.052, SourceSans3[wght].ttf  042fe2cc0b933e328410d7acbd0aa6a1873dca5aef81875f4bc214b08825c7b9
 * Null test (mean |move| the solver proposes, should be 0): held-out Regular 5.24 → 3.81 u, Bold 6.55 → 4.59 u; fit fonts
 * 7.85 → 5.75 u. (Its proposals fall 5 → 0, but the two-sided gate was chosen after seeing this font: not out of sample.)
 * x:open overshoots on the held-out font (−4.1 → +5.4 u) while it helps Plex, Work and Noto 400. Each family held out in turn: Plex 6.84 → 5.04, Inter 13.55 → 9.43,
 * Noto 6.08 → 5.69, Source Sans 5.89 → 4.20, Work 4.94 → 3.62. Best any per-class table can do (per-font medians): ~3.5 u.
 */
export const PRO_SANS: SpacingCalibration = {
  id: 'pro-sans-2026-12',
  follow: ['stem', 'round'],
  offset: { 'cap:open': 14.8, 'x:open': 9.5, 'x:stem': -1.6 },
}

/** Libraries opted in. Display, blackletter, elastic and organic families are spaced on purpose against this norm. */
export const SPACING_CALIBRATION: Partial<Record<Library, SpacingCalibration>> = { sans: PRO_SANS }

/** The white each control's own sides make against the partners of its band (raw, units). */
export type ControlSides = Record<'stem' | 'round', Record<'left' | 'right', number | null>>

/** Target white of one side: the band's control white `target`, or with a calibration the white of its kind in professional spacing. */
export const calibratedTarget = (cal: SpacingCalibration | null, s: { band: Band; kind: SideKind | 'overhang'; side: 'left' | 'right' }, target: number, controls: ControlSides | null) => {
  if (!cal || s.band === 'fig') return target
  const k = s.kind === 'stem' || s.kind === 'round' ? (cal.follow.includes(s.kind) ? s.kind : null) : null
  return ((k && controls?.[k][s.side]) ?? target) + (cal.offset[`${s.band}:${s.kind}`] ?? 0)
}
