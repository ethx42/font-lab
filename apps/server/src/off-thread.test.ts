import { expect, test } from 'bun:test'
import { newProject, previewIR, projectToIR } from '@lab/engine'
import { LIQUID_START, fromPiece, newComposition } from '@lab/lettering'
import { drawIR } from './ir'
import { RASTER, rasterize } from './lettering/raster'

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40"/></svg>'
const plain = (v: unknown) => JSON.parse(JSON.stringify(v))

test('the worker draws the same IR as the engine, for releases and previews', async () => {
  const p = newProject('x', 'X')
  expect(plain(await drawIR(p))).toEqual(plain(projectToIR(p)))
  expect(plain(await drawIR(p, { wght: 550 }))).toEqual(plain(previewIR(p, { wght: 550 })))
})

test('the server keeps answering while a whole family is drawn', async () => {
  const p = fromPiece(newComposition('x', 'hola', { source: { kind: 'liquid' }, seed: 7, liquid: LIQUID_START } as never), 'l', 'L')
  if (typeof p === 'string') throw new Error(p)
  let beats = 0
  const timer = setInterval(() => beats++, 20)
  await drawIR(p)
  clearInterval(timer)
  // drawn on this thread, the timer would not fire once
  expect(beats).toBeGreaterThan(5)
}, 30_000)

test('a drawing error reaches the caller and the next job still works', async () => {
  const p = newProject('x', 'X')
  await expect(drawIR({ ...p, library: 'nada' as never })).rejects.toThrow('Unknown glyph library')
  expect((await drawIR(p)).family).toBe('X')
})

test('an abandoned render leaves the line or dies, and frees its place', async () => {
  const gone = new AbortController(), queued = new AbortController()
  const first = Array.from({ length: RASTER.concurrency }, () => rasterize(svg, 40, gone.signal).catch((e) => e.message))
  const waiting = rasterize(svg, 40, queued.signal).catch((e) => e.message)
  await Promise.resolve()
  queued.abort()
  gone.abort()
  expect(await waiting).toBe('Render abandoned')
  expect(await Promise.all(first)).toEqual(first.map(() => 'Render abandoned'))
  expect((await rasterize(svg, 40)).length).toBeGreaterThan(50)
})
