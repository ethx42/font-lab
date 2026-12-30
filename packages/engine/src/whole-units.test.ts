import { describe, expect, test } from 'bun:test'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_PARAMS, buildWithParams, newProject, paramsAt, previewIR, projectToIR, releaseIR, type FontIR, type Project } from './index'
import { glyphToIR } from './ir'
import { libraryOf } from './libraries'

const root = join(import.meta.dir, '../../../projects')
const SAMPLES = readdirSync(root).filter((d) => existsSync(join(root, d, 'project.json'))).sort()
const sample = (id: string): Promise<Project> => Bun.file(join(root, id, 'project.json')).json()

/**
 * Every number of the IR that the font file stores as a whole number and that is not one, as `[where, value]`. Outlines (two decimals, rounded
 * with their curves by the compiler), the slant and the places of the design space are fractions in the file too. Kerning leaves the engine as it
 * is stored: the compiler rounds it last, after giving every support its pairs, and rounding it before would change variable fonts already released.
 */
const fractions = (ir: FontIR) => {
  const all: [string, number][] = [['upm', ir.upm], ...Object.entries(ir.metrics).map(([k, v]): [string, number] => [`metrics.${k}`, v])]
  const sources = [...ir.masters, ...(ir.supports ?? [])]
  sources.forEach((s, i) => {
    if ('weightClass' in s) all.push([`source ${i} weightClass`, s.weightClass])
    for (const [name, g] of Object.entries(s.glyphs)) all.push([`source ${i} advance of ${name}`, g.advance])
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

// a few letters are drawn in no time, and the heights do not depend on which
const few = (p: Project, kept = ['n']): Project => ({ ...p, blank: { kept } })

describe('what the font file stores as a whole number leaves the engine whole', () => {
  test('a preview of espina between its masters, where the blend of four equal descenders is not whole', async () => {
    const ir = previewIR(few(await sample('espina')), { wght: 400, GROW: 3 })
    expect(fractions(ir)).toEqual([])
    expect([ir.metrics.ascender, ir.metrics.descender]).toEqual([860, -300])
  }, 120_000)

  test('a preview of prisma between its masters', async () => {
    expect(fractions(previewIR(few(await sample('prisma-display')), { wght: 400, STEN: 34 }))).toEqual([])
  })

  test('a stored descender of -210.5, in the preview and in the release, halves going up as for every other number', () => {
    const p = few(regular({ descender: -210.5, ascender: 750.5, xHeight: 520.5, capHeight: 710.5, weight: 88.5 }))
    for (const ir of [previewIR(p, { wght: 400 }), releaseIR(p)]) {
      expect(fractions(ir)).toEqual([])
      expect(ir.metrics).toEqual({ ascender: 751, descender: -210, xHeight: 521, capHeight: 711, stem: 89 })
    }
  }, 120_000)

  test('the weight class of a master that no instance names and that sits between two whole weights', () => {
    const p = few(newProject('x', 'X')), far: Project = { ...p, axes: [{ ...p.axes[0], max: 750.5 }], masters: p.masters.map((m) => (m.id === 'bold' ? { ...m, location: { wght: 750.5 } } : m)), instances: [] }
    const ir = projectToIR(far)
    expect(fractions(ir)).toEqual([])
    expect(ir.masters.map((m) => m.weightClass)).toEqual([300, 400, 751])
  })

  // each with a fraction on either side of the half, so that neither always up, always down nor towards zero passes for the nearest
  test.each([
    ['ascender', 'ascender', 750], ['descender', 'descender', -210], ['xHeight', 'xHeight', 520], ['capHeight', 'capHeight', 710], ['stem', 'weight', 88],
  ] as const)('the %s of the IR is the nearest whole number to what the knob gives', (field, knob, base) => {
    const of = (value: number) => projectToIR(few(regular({ [knob]: value }))).metrics[field]
    expect([of(base + 0.4), of(base + 0.6)]).toEqual([base, base + 1])
  })

  test('the weight class of a master is the nearest whole number to its place', () => {
    const of = (wght: number) => {
      const p = few(newProject('x', 'X'))
      return projectToIR({ ...p, axes: [{ ...p.axes[0], max: wght }], masters: p.masters.map((m) => (m.id === 'bold' ? { ...m, location: { wght } } : m)), instances: [] }).masters.at(-1)!.weightClass
    }
    expect([of(750.4), of(750.6)]).toEqual([750, 751])
  })

  test('the advance of a glyph is the nearest whole number', () => {
    expect([500.4, 500.6].map((advance) => glyphToIR({ advance, contours: [] } as unknown as Parameters<typeof glyphToIR>[0]).advance)).toEqual([500, 501])
  })

  test('a kerning of the designer with a fraction goes as it is stored, in the masters and in the supports: the compiler rounds it last', () => {
    const p = few(newProject('x', 'X'), ['guillemetleft', 'J', 'guillemetright']), [left, right] = releaseIR(p).supports!.flatMap((s) => s.kerning)[0]
    const of = (value: number) => {
      const ir = releaseIR({ ...p, kerning: { ...p.kerning, manual: { [`${left} ${right}`]: value } } })
      return [...ir.masters, ...ir.supports!].flatMap((s) => (s.kerning ?? []).filter(([l, r]) => l === left && r === right).map(([, , v]) => v))
    }
    const whole = of(-10)
    expect(whole.length).toBeGreaterThan(p.masters.length)
    expect(of(-10.5)).toEqual(whole.map((v) => v - 0.5))
  })

  test('outlines keep their decimals: the compiler rounds them with their curves', () => {
    const coords = Object.values(projectToIR(few(newProject('x', 'X'))).masters[0].glyphs).flatMap((g) => g.contours.flatMap((c) => c.flatMap((s) => s.filter((v) => typeof v === 'number'))))
    expect(coords.some((v) => !Number.isInteger(v))).toBe(true)
  })

  // at the masters, at the ends and the default of each axis, and at places that are and are not whole
  test.each(SAMPLES)('the sample %s, as a release and previewed across its design space', async (id) => {
    const p = await sample(id), at = (t: number, round: boolean) => Object.fromEntries(p.axes.map((a, i) => {
      // each axis at its own share of the range, so that two axes are not asked for the same one
      const v = a.min + (a.max - a.min) * ((t + i * 0.29) % 1)
      return [a.tag, round ? Math.round(v) : v]
    }))
    // a release draws every letter, for the advances and the feature code, but not of espina: its letters take seconds to draw, and their advances
    // are rounded where those of every other sample are. A preview is asked for the heights, and one letter is enough
    expect(fractions(projectToIR(id === 'espina' ? few(p) : p))).toEqual([])
    for (const place of [at(0.03, true), at(0.34, false), at(0.71, true)]) expect([place, fractions(previewIR(few(p), place))]).toEqual([place, []])
  }, 120_000)

  // Every whole place of the design space; where those are more than a few thousand, every fiftieth of the first axis, which keeps only some of
  // the places that have failed, but some in every sample that had them: one rounding serves every place. Nothing is drawn but what a library
  // measures its line on.
  test.each(SAMPLES)('the sample %s has whole vertical metrics at every place of its design space', async (id) => {
    const p = await sample(id), count = p.axes.reduce((n, a) => n * (a.max - a.min + 1), 1)
    const places = p.axes.reduce<Record<string, number>[]>((all, a, i) => {
      const step = !i && count > 5000 ? 50 : 1
      return all.flatMap((at) => Array.from({ length: Math.floor((a.max - a.min) / step) + 1 }, (_, k) => ({ ...at, [a.tag]: a.min + k * step })))
    }, [{}])
    const drawn = [libraryOf(p.library)?.line ? buildWithParams(p, paramsAt(p, {})) : []]
    const bad = places.filter((location) => {
      const masters = [{ id: 'preview', name: 'Preview', location, params: paramsAt(p, location) }]
      const ir = projectToIR({ ...p, masters, instances: [], kerning: { ...p.kerning, auto: false } }, drawn)
      return !Object.values(ir.metrics).every(Number.isInteger)
    })
    expect([places.length > 0, bad.length, bad.slice(0, 3)]).toEqual([true, 0, []])
  }, 120_000)
})
