/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { join } from 'node:path'

/** `saveByHand` ends what is in hand and then sends; `saveLettering` is only the sending, and carries nothing that is in hand. Only the store sends with it, in its own file. */
test('a person saves a piece through saveByHand: nothing outside the store names saveLettering', async () => {
  const root = join(import.meta.dir, '..'), found: string[] = []
  let count = 0
  for (const f of [...new Bun.Glob('**/*.{ts,tsx}').scanSync(root)].map((f) => f.replaceAll('\\', '/')).sort()) {
    if (f === 'lib/lettering.ts' || f.includes('.test.')) continue
    count++
    if (/\bsaveLettering\b/.test(await Bun.file(join(root, f)).text())) found.push(f)
  }
  expect(found).toEqual([])
  // the files are still read
  expect(count).toBeGreaterThan(20)
})
