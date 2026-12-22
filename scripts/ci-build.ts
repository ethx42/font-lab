/**
 * Headless release check (CI): compile a project to TTF + WOFF2 through the Python worker, then run OTS on every binary.
 * Same worker client and commands as the server (build_release, then qa), no HTTP server needed.
 *   bun scripts/ci-build.ts [project=demo] [--fontbakery]
 * Writes out/ci/<project>/. Exits 1 on any failure. --fontbakery also runs Font Bakery `universal` on the TTFs
 * (static/ and variable/ as separate families) and fails only on FATAL, ERROR or FAIL; WARNs are listed.
 */
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import '@lab/lettering/src/libraries'
import { releaseIR, type Project } from '@lab/engine'
import { PROJECTS_DIR, REPO } from '../apps/server/src/config'
import { createWorker, WorkerError } from '../apps/server/src/worker'

type BuiltFile = { name: string; path: string; bytes: number; kind: string }
type OtsResult = { file: string; pass: boolean; message: string }
type FbIssue = { id: string; status: string; title: string; file: string; messages: string[] }
type FbResult = { profile: string; group: string; counts: Record<string, number>; issues: FbIssue[]; error?: string }

const BLOCKING = ['FATAL', 'ERROR', 'FAIL']
const args = Bun.argv.slice(2)
const id = args.find((a) => !a.startsWith('--')) ?? 'demo'
const withFontBakery = args.includes('--fontbakery')
const outDir = join(REPO, 'out', 'ci', id)
const failures: string[] = []
const since = (t: number) => `${((performance.now() - t) / 1000).toFixed(1)} s`

const worker = createWorker('ci')
try {
  const project: Project = await Bun.file(join(PROJECTS_DIR, id, 'project.json')).json()
  await rm(outDir, { recursive: true, force: true })

  let t = performance.now()
  const { files } = await worker.request<{ files: BuiltFile[] }>('build_release', { ir: releaseIR(project), outDir })
  console.log(`build_release: "${project.meta.family}" rev ${project.rev}, ${files.length} files in ${since(t)} → ${outDir}`)
  for (const f of files) console.log(`  ${f.kind.padEnd(16)} ${f.name} (${f.bytes} B)`)

  const binaries = files.filter((f) => /\.(ttf|woff2)$/.test(f.name))
  const ttfs = binaries.filter((f) => f.name.endsWith('.ttf'))
  if (!ttfs.length) failures.push('no TTF was built')
  if (ttfs.length === binaries.length) failures.push('no WOFF2 was built')

  // run_qa groups Font Bakery by the folders of `paths`: an empty list runs OTS only
  t = performance.now()
  const qa = await worker.request<{ ots: OtsResult[]; fontbakery: FbResult[] }>('qa', {
    paths: withFontBakery ? ttfs.map((f) => f.path) : [],
    otsPaths: binaries.map((f) => f.path),
  })
  console.log(`\nqa in ${since(t)}. OTS on ${qa.ots.length} binaries:`)
  for (const r of qa.ots) {
    console.log(`  ${r.pass ? 'PASS' : 'FAIL'} ${r.file}${r.message ? `: ${r.message.split('\n').join(' | ')}` : ''}`)
    if (!r.pass) failures.push(`OTS rejected ${r.file}`)
  }
  if (qa.ots.length !== binaries.length) failures.push(`OTS checked ${qa.ots.length} of ${binaries.length} binaries`)

  for (const fb of qa.fontbakery) {
    console.log(`\nFont Bakery ${fb.profile} [${fb.group}]: ${JSON.stringify(fb.counts)}`)
    if (fb.error) failures.push(`Font Bakery ${fb.group} did not run: ${fb.error}`)
    for (const i of fb.issues) {
      console.log(`  ${i.status.padEnd(5)} ${i.id} (${i.file}): ${i.title}`)
      if (BLOCKING.includes(i.status)) i.messages.forEach((m) => console.log(`        ${m.split('\n').join(' ')}`))
    }
    const blocking = BLOCKING.reduce((n, s) => n + (fb.counts[s] ?? 0), 0)
    if (blocking || fb.issues.some((i) => BLOCKING.includes(i.status))) failures.push(`Font Bakery ${fb.group}: ${blocking} FATAL/ERROR/FAIL`)
  }
  const groups = new Set(ttfs.map((f) => f.name.split('/')[0])).size
  if (withFontBakery && qa.fontbakery.length !== groups) failures.push(`Font Bakery ran on ${qa.fontbakery.length} of ${groups} TTF folders`)
} catch (e) {
  failures.push(e instanceof Error ? e.message : String(e))
  if (e instanceof WorkerError && e.trace) console.error(e.trace)
} finally {
  worker.stop()
}

console.log(failures.length ? `\nFAILED:\n${failures.map((f) => `  - ${f}`).join('\n')}` : '\nOK: every binary passed')
process.exit(failures.length ? 1 : 0)
