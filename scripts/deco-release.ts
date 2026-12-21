// Compile a deco direction through the production pipeline and run QA.
// bun scripts/deco-release.ts prisma|orbita|sigilo
import { decoProject, projectToIR, runChecks, type DecoDirection } from '@lab/engine'

const dir = (process.argv[2] ?? 'prisma') as DecoDirection
const out = `${import.meta.dir}/../out/release-${dir}`
const p = decoProject(dir, dir)
const lab = runChecks(p).filter((c) => c.severity !== 'info')
console.log('lab checks:', lab.map((c) => `${c.severity}:${c.id}${c.glyphs ? ` [${c.glyphs.slice(0, 8).join(' ')}]` : ''}`).join('\n  ') || 'clean')
const ir = projectToIR(p)
const proc = Bun.spawn(['uv', 'run', 'python', '-u', '-m', 'fontlab.worker'], { cwd: `${import.meta.dir}/../pipeline`, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
const reader = proc.stdout.getReader()
let buf = ''
const ask = async (id: number, cmd: string, payload: unknown) => {
  proc.stdin.write(JSON.stringify({ id, cmd, payload }) + '\n')
  proc.stdin.flush()
  while (!buf.includes('\n')) {
    const { value, done } = await reader.read()
    if (done) throw new Error('worker exited')
    buf += new TextDecoder().decode(value)
  }
  const i = buf.indexOf('\n'), line = buf.slice(0, i)
  buf = buf.slice(i + 1)
  const r = JSON.parse(line)
  if (!r.ok) throw new Error(r.error + '\n' + r.trace)
  return r.result
}
const rel = await ask(1, 'build_release', { ir, outDir: out })
const fonts = rel.files.filter((f: any) => f.kind === 'ttf' || f.kind === 'variable-ttf')
console.log('files:', rel.files.map((f: any) => `${f.name} ${f.bytes}B`).join(', '))
const qa = await ask(2, 'qa', { paths: fonts.map((f: any) => f.path) })
console.log('OTS:', qa.ots.map((o: any) => `${o.file}:${o.pass ? 'PASS' : 'FAIL ' + o.message}`).join(' '))
for (const g of qa.fontbakery) {
  console.log(`FB ${g.group}:`, JSON.stringify(g.counts), g.error ?? '')
  for (const i of g.issues.filter((x: any) => x.status !== 'WARN' || process.argv.includes('--warn'))) console.log(`  ${i.status} ${i.id} (${i.file}): ${i.messages.join(' | ').slice(0, 400)}`)
}
proc.stdin.end()
