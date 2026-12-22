/** Hash of every font the lab draws, to prove a change leaves them alone: `bun scripts/identity.ts > after.json` on both commits, on one machine, then `diff`. */
import '@lab/lettering/src/libraries'
import { projectToIR, previewIR } from '@lab/engine'
import { STARTS } from '@lab/lettering/src/starts'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.argv[2] ?? join(import.meta.dir, '../projects'), out: Record<string, string> = {}
const hash = (x: unknown) => Bun.hash(JSON.stringify(x)).toString(36)
for (const s of STARTS) {
  const p = { ...s.make('x', 'X'), updatedAt: '' }, axis = p.axes[0]
  out[`start:${s.id}`] = hash(projectToIR(p))
  if (axis) out[`mid:${s.id}`] = hash(previewIR(p, { [axis.tag]: (axis.min + axis.max) / 2.3 }))
}
for (const d of readdirSync(root)) if (existsSync(join(root, d, 'project.json'))) out[`lab:${d}`] = hash(projectToIR(await Bun.file(join(root, d, 'project.json')).json()))
console.log(JSON.stringify(out, null, 1))
