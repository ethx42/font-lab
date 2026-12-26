import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { Glob } from 'bun'
import { join } from 'node:path'
import { GLYPHS, glyphDefs, isItalic, isLibrary, italicProblem, libraryIds, libraryOf, libraryReads, measureBody, newProject, owedChars, paramInapplicable, projectToIR, registerLibrary, type GlyphLibrary, type Project } from './index'

const few = GLYPHS.filter((g) => ['.notdef', 'space', 'n', 'o', 'H'].includes(g.name))
const lean = (p: Project, slant: number): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, slant } })) })
const made = (library: string): Project => ({ ...newProject('x', 'X'), library })

test('no file of the engine asks for a library by its name', async () => {
  const names = libraryIds().filter((id) => id !== 'sans'), found: string[] = []
  expect(names).toEqual(expect.arrayContaining(['deco', 'elastic', 'fractura', 'organic']))
  for (const f of new Glob('**/*.ts').scanSync(import.meta.dir)) {
    if (/^styles[\\/]|\.test\.ts$|fixtures\.ts$/.test(f)) continue
    const source = await Bun.file(join(import.meta.dir, f)).text()
    for (const id of names) if (new RegExp(`library[^\\n]{0,40}['"]${id}['"]|\\b${id}: \\[`).test(source)) found.push(`${f}: ${id}`)
  }
  expect(found).toEqual([])
})

describe('a library signed in from outside gets all the old ones have', () => {
  const full: GlyphLibrary = {
    glyphs: () => few, ignores: ['serif'], idle: (p, key) => (key === 'ball' && p.contrast < 0.5 ? 'Sólo con contraste' : undefined),
    line: () => ({ ascender: 901, descender: -99 }), features: (_, has) => (has('n') && !has('z') ? '# hers' : ''), upright: true, ornate: true, partial: true,
  }
  beforeAll(() => { registerLibrary('prueba', full); registerLibrary('prueba-entera', { glyphs: () => few, reads: ['weight'] }) })
  // the registry has no way out: leave them with nothing to break
  afterAll(() => { registerLibrary('prueba', { glyphs: () => [] }); registerLibrary('prueba-entera', { glyphs: () => [] }) })

  test('its glyphs, line, features and upright names', () => {
    const p = made('prueba'), ir = projectToIR(lean(p, 9))
    expect([isLibrary('prueba'), glyphDefs('latin-core', 'prueba').length]).toEqual([true, 5])
    expect(ir.metrics).toMatchObject({ ascender: 901, descender: -99 })
    expect([ir.features?.startsWith('# hers'), ir.slant, ir.instances![0].name]).toEqual([true, 0, 'Light'])
    expect([isItalic(lean(p, 9)), measureBody(p)]).toEqual([false, true])
    const plain = projectToIR(lean(made('prueba-entera'), 9))
    expect([plain.slant, plain.instances![0].name, plain.metrics.ascender, plain.features ?? '']).toEqual([9, 'Light Italic', 750, ''])
  })

  test('the knobs it reads, and why one does nothing', () => {
    const { params } = made('prueba').masters[0]
    expect([libraryReads('prueba', 'serif'), libraryReads('prueba', 'weight'), libraryReads('prueba-entera', 'serif'), libraryReads('prueba-entera', 'weight')]).toEqual([false, true, false, true])
    expect([paramInapplicable('prueba', params, 'ball'), paramInapplicable('prueba', { ...params, contrast: 0.7 }, 'ball')]).toEqual(['Sólo con contraste', undefined])
  })

  test('it owes all of Latin Core unless it says its set is what it draws', () => {
    expect(owedChars(made('prueba'))).toEqual([])
    expect(owedChars(made('prueba-entera')).length).toBeGreaterThan(200)
    expect(italicProblem(made('prueba'))).toContain('otra biblioteca')
  })
})

test('an id nobody signed in is refused', () => {
  expect([isLibrary('nadie'), libraryOf('nadie')]).toEqual([false, undefined])
  expect(() => glyphDefs('latin-core', 'nadie')).toThrow('Unknown glyph library "nadie"')
})
