import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_PARAMS, newProject, previewIR, projectToIR, releaseIR, type FontIR, type Project } from './index'

const root = join(import.meta.dir, '../../../projects')
const SAMPLES = readdirSync(root).filter((d) => existsSync(join(root, d, 'project.json'))).sort()
const sample = (id: string): Promise<Project> => Bun.file(join(root, id, 'project.json')).json()

/**
 * Every number of the IR that the font file stores as a whole number and that is not one, as `[where, value]`. Outlines (two decimals, rounded
 * with their curves by the compiler), the slant and the places of the design space are fractions in the file too.
 */
const fractions = (ir: FontIR) => {
  const all: [string, number][] = [['upm', ir.upm], ...Object.entries(ir.metrics).map(([k, v]): [string, number] => [`metrics.${k}`, v])]
  const sources = [...ir.masters, ...(ir.supports ?? [])]
  sources.forEach((s, i) => {
    if ('weightClass' in s) all.push([`source ${i} weightClass`, s.weightClass])
    for (const [name, g] of Object.entries(s.glyphs)) all.push([`source ${i} advance of ${name}`, g.advance])
    for (const [l, r, v] of s.kerning ?? []) all.push([`source ${i} kerning ${l} ${r}`, v])
  })
  // the positions that a library writes in its feature code
  for (const [, v] of (ir.features ?? '').matchAll(/\bpos [^;]*? (-?[\d.]+);/g)) all.push(['features pos', Number(v)])
  return all.filter(([, v]) => !Number.isInteger(v))
}

/** The default master of a new sans with these knobs, and the others as they are. */
const regular = (params: Partial<typeof DEFAULT_PARAMS>): Project => {
  const p = newProject('x', 'X')
  return { ...p, masters: p.masters.map((m) => (m.id === 'regular' ? { ...m, params: { ...m.params, ...params } } : m)) }
}

describe('what the font file stores as a whole number leaves the engine whole', () => {
  test('a preview of espina between its masters, where the blend of four equal descenders is not whole', async () => {
    const ir = previewIR(await sample('espina'), { wght: 400, GROW: 3 })
    expect(fractions(ir)).toEqual([])
    expect([ir.metrics.ascender, ir.metrics.descender]).toEqual([860, -300])
  }, 120_000)

  test('a preview of prisma between its masters', async () => {
    expect(fractions(previewIR(await sample('prisma-display'), { wght: 400, STEN: 34 }))).toEqual([])
  })

  test('a stored descender of -210.5, in the preview and in the release, halves going up as for every other number', () => {
    const p = regular({ descender: -210.5, ascender: 750.5, xHeight: 520.5, capHeight: 710.5, weight: 88.5 })
    for (const ir of [previewIR(p, { wght: 400 }), releaseIR(p)]) {
      expect(fractions(ir)).toEqual([])
      expect(ir.metrics).toEqual({ ascender: 751, descender: -210, xHeight: 521, capHeight: 711, stem: 89 })
    }
  }, 120_000)

  test('the weight class of a master that no instance names and that sits between two whole weights', () => {
    const p = newProject('x', 'X'), far: Project = { ...p, axes: [{ ...p.axes[0], max: 750.5 }], masters: p.masters.map((m) => (m.id === 'bold' ? { ...m, location: { wght: 750.5 } } : m)), instances: [] }
    const ir = projectToIR(far)
    expect(fractions(ir)).toEqual([])
    expect(ir.masters.map((m) => m.weightClass)).toEqual([300, 400, 751])
  })

  test('a kerning of the designer with a fraction, in the masters and in the supports of the variable font', () => {
    const p = newProject('x', 'X'), [left, right] = releaseIR(p).supports!.flatMap((s) => s.kerning)[0]
    const whole = releaseIR({ ...p, kerning: { ...p.kerning, manual: { [`${left} ${right}`]: -10 } } })
    const ir = releaseIR({ ...p, kerning: { ...p.kerning, manual: { [`${left} ${right}`]: -10.5 } } })
    expect(fractions(ir)).toEqual([])
    expect(ir.supports!.some((s) => s.kerning.some(([l, r]) => l === left && r === right))).toBe(true)
    // -10.5 goes to -10
    expect(ir.masters.map((m) => m.kerning)).toEqual(whole.masters.map((m) => m.kerning))
    expect(ir.supports!.map((s) => s.kerning)).toEqual(whole.supports!.map((s) => s.kerning))
  }, 120_000)

  test('outlines keep their decimals: the compiler rounds them with their curves', () => {
    const coords = Object.values(projectToIR(newProject('x', 'X')).masters[0].glyphs).flatMap((g) => g.contours.flatMap((c) => c.flatMap((s) => s.filter((v) => typeof v === 'number'))))
    expect(coords.some((v) => !Number.isInteger(v))).toBe(true)
  })

  // at the masters, at the ends and the default of each axis, and at places that are and are not whole
  test.each(SAMPLES)('the sample %s, as a release and previewed across its design space', async (id) => {
    const p = await sample(id), at = (t: number, round: boolean) => Object.fromEntries(p.axes.map((a, i) => {
      // each axis at its own share of the range, so that two axes are not asked for the same one
      const v = a.min + (a.max - a.min) * ((t + i * 0.29) % 1)
      return [a.tag, round ? Math.round(v) : v]
    }))
    expect(fractions(projectToIR(p))).toEqual([])
    for (const place of [at(0.03, true), at(0.34, false), at(0.71, true)]) expect([place, fractions(previewIR(p, place))]).toEqual([place, []])
  }, 120_000)
})
