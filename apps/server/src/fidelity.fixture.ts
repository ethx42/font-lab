import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { projectToIR, releaseIR, type FontIR } from '@lab/engine'
import { STARTS, type Start } from '@lab/lettering/src/starts'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beyond, fidelityOf } from '../../../scripts/fidelity'
import { createWorker } from './worker'

export type Built = { files: { name: string; path: string; kind: string; bytes: number }[] }
/** Espina takes minutes and does not fit the room for supports (compat.path says so): measure it with `bun scripts/fidelity.ts espina`. */
export const FAMILIES = STARTS.filter((s) => s.id !== 'espina' && s.make('x', 'X').axes.length)

/** Two compilers and a folder for the fonts of one test file. */
export const foundry = () => {
  const workers = [createWorker('fidelity-a'), createWorker('fidelity-b')]
  let dir = '', turn = 0
  beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'fontlab-fidelity-')) })
  afterAll(async () => { await Promise.all(workers.map((w) => w.stop())); await rm(dir, { recursive: true, force: true }) })
  return (ir: FontIR, name: string, sibling?: FontIR) => workers[turn++ % 2].request<Built>('build_release', { ir, sibling, outDir: join(dir, name) })
}
export const fileOf = (b: Built, kind: string) => b.files.find((f) => f.kind === kind)!

/** Each family compiled as a release and read back at every place: nothing past the limits, and the file within its size. */
export const holds = (families: Start[]) => {
  const build = foundry()
  describe('the variable font gives back what the engine draws', () => {
    for (const s of families)
      test(s.label, async () => {
        const p = s.make('x', s.id), [plain, faithful] = await Promise.all([build(projectToIR(p), `${s.id}-plain`), build(releaseIR(p), s.id)])
        const out = beyond(await fidelityOf(p, fileOf(faithful, 'variable-ttf').path)), said = (k: 'advance' | 'box' | 'curve') => out[k].map((g) => `${g.name} ${JSON.stringify(g.at)} ${g[k]}`)
        expect({ advance: said('advance'), box: said('box'), curve: said('curve'), kern: out.kern.map((k) => `${k.name} ${JSON.stringify(k.at)} ${k.by}`) }).toEqual({ advance: [], box: [], curve: [], kern: [] })
        expect(fileOf(faithful, 'variable-woff2').bytes / fileOf(plain, 'variable-woff2').bytes).toBeLessThan(1.8)
      }, 180_000)
  })
}
