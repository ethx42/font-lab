import { newProject, projectToIR, previewIR } from '@lab/engine'
const p = newProject('demo', 'Lab Contract')
const ir = projectToIR(p)
const prev = previewIR(p, { wght: 550 })
const out = `${import.meta.dir}/../out/contract`
const proc = Bun.spawn(['uv', 'run', 'python', '-u', '-m', 'fontlab.worker'], { cwd: `${import.meta.dir}/../pipeline`, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
proc.stdin.write(JSON.stringify({ id: 1, cmd: 'build_release', payload: { ir, outDir: out } }) + '\n' + JSON.stringify({ id: 2, cmd: 'compile_preview', payload: { ir: prev } }) + '\n')
proc.stdin.end()
for (const line of (await new Response(proc.stdout).text()).trim().split('\n')) {
  const r = JSON.parse(line)
  console.log(r.id, r.ok ? (r.result.files?.map((f: any) => f.name + ':' + f.bytes).join(' ') ?? `preview ${r.result.bytes}B ${r.result.ms}ms`) : r.error)
}
