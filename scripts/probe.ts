/** Temporary: what the limit of the checks does with several shapes of heavy code. */
import { defsOf, newProject, type Project } from '@lab/engine'
import { startOf } from '@lab/lettering'
import '@lab/lettering/src/libraries'
import { hollowIR } from '../apps/server/src/features'
import { createWorker } from '../apps/server/src/worker'

const letters = '@a = [a-z A-Z];\n'
export const SHAPES: Record<string, string> = {
  liga4: `${letters}feature liga { sub @a @a @a @a by d; } liga;`,
  liga3x: letters + Array.from({ length: 20 }, (_, i) => `feature ss${String(i + 1).padStart(2, '0')} { sub @a @a @a by ${String.fromCharCode(97 + i)}; } ss${String(i + 1).padStart(2, '0')};`).join('\n'),
  liga3: `${letters}feature liga { sub @a @a @a by d; } liga;`,
  ...Object.fromEntries([6, 9, 12, 15].map((n) => [`liga3x${n}`, letters + Array.from({ length: n }, (_, i) => `feature ss${String(i + 1).padStart(2, '0')} { sub @a @a @a by ${String.fromCharCode(97 + i)}; } ss${String(i + 1).padStart(2, '0')};`).join('\n')])),
  liga2x: letters + Array.from({ length: 400 }, (_, i) => `lookup l${i} { sub @a @a by a; } l${i};`).join('\n'),
  chain: letters + `feature calt { ${Array.from({ length: 20000 }, () => "sub @a @a @a' @a by a;").join('\n')} } calt;`,
  enum: letters + `feature kern { ${Array.from({ length: 400 }, (_, i) => `lookup k${i} { enum pos @a @a ${i + 1}; } k${i};`).join('\n')} } kern;`,
}
const names = (p: Project) => defsOf(p).map((d) => d.name).filter((n) => !/^(\.notdef|space|nbspace)$/.test(n))
/** Sound code that names every letter there is: alternates, ligatures and context. */
export const sound = (p: Project) => {
  const n = names(p), half = n.length >> 1
  return `@all = [${n.join(' ')}];
feature salt { ${n.slice(0, half).map((g, i) => `sub ${g} by ${n[half + i]};`).join(' ')} } salt;
feature liga { ${n.slice(0, -2).map((g, i) => `sub ${g} ${n[i + 1]} by ${n[i + 2]};`).join(' ')} } liga;
feature calt { lookup one { sub ${n[0]} by ${n[1]}; } one; sub @all @all ${n[0]}' lookup one @all; } calt;`
}
const N = Number(process.env.N ?? 3), LOAD = Number(process.env.LOAD ?? 0), only = process.env.ONLY?.split(',')
const time = async (run: Promise<unknown>) => { const t = performance.now(), said = await run.then(() => 'ok', (e) => `${e.constructor.name} ${e.what ?? ''} «${String(e.message).slice(0, 110)}» ${JSON.stringify(e.detail ?? '')}`); return `${Math.round(performance.now() - t)} ms ${said}` }
const ir = (p: Project, extra: string) => hollowIR({ ...p, features: { ...p.features, extra } }, false)
const plain = newProject('a', 'A'), espina = startOf('espina')!.make('espina', 'Espina')
if (process.env.OUT) {
  for (const [name, extra] of Object.entries({ plain: sound(plain), ...SHAPES })) await Bun.write(`${process.env.OUT}/${name}.json`, JSON.stringify(ir(plain, extra)))
  await Bun.write(`${process.env.OUT}/espina.json`, JSON.stringify(ir(espina, sound(espina))))
  process.exit(0)
}
const loads = Array.from({ length: LOAD }, () => Bun.spawn([process.execPath, '-e', 'for(;;);']))
const worker = createWorker('probe', { most: { memory: 2 ** 30 } })
await worker.request('ping')
console.log(`load ${LOAD} | good`, await time(worker.request('check_features', { ir: ir(plain, sound(plain)) })), '| espina', names(espina).length, await time(worker.request('check_features', { ir: ir(espina, sound(espina)) })))
for (const [name, extra] of Object.entries(SHAPES)) if (!only || only.includes(name)) for (let i = 0; i < N; i++) {
  await worker.request('ping')
  const said = await time(worker.request('check_features', { ir: ir(plain, extra) }))
  const back = await time(worker.request('ping'))
  console.log(`load ${LOAD} |`, name, said, '| ping', back, '| next good', await time(worker.request('check_features', { ir: ir(espina, sound(espina)) })))
}
await worker.stop()
loads.forEach((p) => p.kill())
