// Compile a deco direction through the production pipeline and run QA.
// bun scripts/deco-release.ts prisma|orbita|sigilo
import { createWorker } from '../apps/server/src/worker'
import { decoProject, projectToIR, runChecks, type DecoDirection } from '@lab/engine'

const dir = (process.argv[2] ?? 'prisma') as DecoDirection
const out = `${import.meta.dir}/../out/release-${dir}`
const p = decoProject(dir, dir)
const lab = runChecks(p).filter((c) => c.severity !== 'info')
console.log('lab checks:', lab.map((c) => `${c.severity}:${c.id}${c.glyphs ? ` [${c.glyphs.slice(0, 8).join(' ')}]` : ''}`).join('\n  ') || 'clean')
const ir = projectToIR(p)
const worker = createWorker('deco')
try {
  const rel = await worker.request<any>('build_release', { ir, outDir: out })
  const fonts = rel.files.filter((f: any) => f.kind === 'ttf' || f.kind === 'variable-ttf')
  console.log('files:', rel.files.map((f: any) => `${f.name} ${f.bytes}B`).join(', '))
  const qa = await worker.request<any>('qa', { paths: fonts.map((f: any) => f.path) })
  console.log('OTS:', qa.ots.map((o: any) => `${o.file}:${o.pass ? 'PASS' : 'FAIL ' + o.message}`).join(' '))
  for (const g of qa.fontbakery) {
    console.log(`FB ${g.group}:`, JSON.stringify(g.counts), g.error ?? '')
    for (const i of g.issues.filter((x: any) => x.status !== 'WARN' || process.argv.includes('--warn'))) console.log(`  ${i.status} ${i.id} (${i.file}): ${i.messages.join(' | ').slice(0, 400)}`)
  }
} finally {
  worker.stop()
}
