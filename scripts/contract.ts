import { createWorker } from '../apps/server/src/worker'
import { newProject, projectToIR, previewIR } from '@lab/engine'
const p = newProject('demo', 'Lab Contract')
const ir = projectToIR(p)
const prev = previewIR(p, { wght: 550 })
const out = `${import.meta.dir}/../out/contract`
const worker = createWorker('contract')
try {
  const { files } = await worker.request<{ files: { name: string; bytes: number }[] }>('build_release', { ir, outDir: out })
  console.log(files.map((f) => `${f.name}:${f.bytes}`).join(' '))
  const preview = await worker.request<{ bytes: number; ms: number }>('compile_preview', { ir: prev })
  console.log(`preview ${preview.bytes}B ${preview.ms}ms`)
} finally {
  worker.stop()
}
