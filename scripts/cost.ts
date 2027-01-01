import { newProject } from '@lab/engine'
import { createWorker } from '../apps/server/src/worker'
import { hollowIR } from '../apps/server/src/features'
const p = newProject('a', 'A'), ir = { ...hollowIR(p, false), features: 'feature ss02 { sub a by b; } ss02;' }
for (const most of [undefined, { memory: 2 ** 30 }]) for (const wait of [0, 1000]) {
  const w = createWorker('c', most ? { most } : {}), ms: number[] = []
  await w.request('ping'); await w.request('check_features', { ir })
  for (let i = 0; i < 12; i++) { await Bun.sleep(wait); const t = performance.now(); await w.request('ping'); await w.request('check_features', { ir }); ms.push(performance.now() - t) }
  console.log(most ? 'own process' : 'one process', `after ${wait} ms`, ms.sort((a, b) => a - b).map(Math.round).join(' ')); await w.stop()
}
