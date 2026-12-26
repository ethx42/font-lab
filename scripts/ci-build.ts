/**
 * Headless release check (CI): compile typefaces to TTF + WOFF2 through the Python worker, as the server's release does, then run OTS
 * on every binary. No HTTP server needed.
 *   bun scripts/ci-build.ts [project, starting point or "liquida" …] [--libraries] [--except=id] [--fontbakery] [--fidelity]
 * --libraries: one typeface per glyph library. A library nobody listed here fails the run.
 * --except=id leaves one out, for a slow one that has a step of its own.
 * Writes out/ci/<id>/. Exits 1 on any failure. --fontbakery also runs Font Bakery `universal` on the TTFs (static/ and variable/ as
 * separate families) and fails only on FATAL, ERROR or FAIL; WARNs are listed. --fidelity reads the variable font back and fails when a
 * letter strays from what the engine draws; the starting points already have that in fidelity.fixture.ts.
 */
import { rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import '@lab/lettering/src/libraries'
import { isStatic, libraryIds, releaseIR, type FontIR, type Project } from '@lab/engine'
import { LIQUID_START, fromPiece, newComposition, startOf } from '@lab/lettering'
import { PROJECTS_DIR, REPO } from '../apps/server/src/config'
import { foldCase, releasable, withoutAxes } from '../apps/server/src/release'
import { createWorker, WorkerError } from '../apps/server/src/worker'
import { beyond, fidelityOf } from './fidelity'

type BuiltFile = { name: string; path: string; bytes: number; kind: string }
type OtsResult = { file: string; pass: boolean; message: string }
type FbIssue = { id: string; status: string; title: string; file: string; messages: string[] }
type FbResult = { profile: string; group: string; counts: Record<string, number>; issues: FbIssue[]; error?: string }

/** Who stands for each library. A new one adds its line; so will the exact stroke when it comes to main, as another typeface of `sans`. */
const LIBRARIES: Record<string, string> = { sans: 'neutra', deco: 'prisma', elastic: 'cubierta', fractura: 'fractura', organic: 'espina', liquid: 'liquida', osario: 'osario', menguante: 'menguante' }

/**
 * Font Bakery checks one file is too big for: Espina's variable font (7.5 MB) keeps each of these busy for minutes, and the whole run past
 * the ten minutes the lab gives it. Its static fonts run them all, and the log says what was left out.
 */
const TOO_BIG: Record<string, Record<string, string[]>> = { espina: { variable: ['ttx_roundtrip', 'interpolation_issues'] } }

const BLOCKING = ['FATAL', 'ERROR', 'FAIL']
const args = Bun.argv.slice(2), flag = (name: string) => args.includes(`--${name}`)
const named = args.filter((a) => !a.startsWith('--')), ids = [...new Set([...(flag('libraries') ? Object.values(LIBRARIES) : []), ...named])].filter((id) => !args.includes(`--except=${id}`))
if (!ids.length) ids.push('demo')
const failures: string[] = [], since = (t: number) => `${((performance.now() - t) / 1000).toFixed(1)} s`

/** A saved project, a starting point or a font born from a piece, which is how the liquid library makes one. */
const typeface = async (id: string): Promise<Project> => {
  const file = join(PROJECTS_DIR, id, 'project.json'), start = startOf(id)
  if (start) return start.make(id, start.label)
  if (id === 'liquida') {
    const p = fromPiece(newComposition('liquida', 'hola', { source: { kind: 'liquid' }, seed: 7, liquid: LIQUID_START } as never), id, 'Liquida')
    if (typeof p === 'string') throw new Error(p)
    return p
  }
  if (!existsSync(file)) throw new Error(`no starting point or project "${id}"`)
  return Bun.file(file).json()
}

/** What the server compiles (release.ts): only what is drawn, one case for the other, and no axis for a skin that breaks it. */
const irOf = (p: Project): FontIR => { const q = releasable(p), ir = foldCase(q, releaseIR(q)); return isStatic(p) ? withoutAxes(ir) : ir }

const worker = createWorker('ci')
const check = async (id: string, fail: (why: string) => void) => {
  const project = await typeface(id), outDir = join(REPO, 'out', 'ci', id)
  await rm(outDir, { recursive: true, force: true })

  let t = performance.now()
  const { files } = await worker.request<{ files: BuiltFile[] }>('build_release', { ir: irOf(project), outDir, subsets: true })
  console.log(`build_release: "${project.meta.family}" (${project.library ?? 'sans'}) rev ${project.rev}, ${files.length} files in ${since(t)} → ${outDir}`)
  for (const f of files) console.log(`  ${f.kind.padEnd(16)} ${f.name} (${f.bytes} B)`)

  const binaries = files.filter((f) => /\.(ttf|woff2)$/.test(f.name))
  const ttfs = binaries.filter((f) => f.name.endsWith('.ttf'))
  if (!ttfs.length) fail('no TTF was built')
  if (ttfs.length === binaries.length) fail('no WOFF2 was built')

  // run_qa groups Font Bakery by the folders of `paths`: an empty list runs OTS only
  t = performance.now()
  const qa = await worker.request<{ ots: OtsResult[]; fontbakery: FbResult[] }>('qa', {
    paths: flag('fontbakery') ? ttfs.map((f) => f.path) : [],
    otsPaths: binaries.map((f) => f.path),
    without: TOO_BIG[id],
  })
  console.log(`qa in ${since(t)}. OTS on ${qa.ots.length} binaries:`)
  for (const r of qa.ots) {
    console.log(`  ${r.pass ? 'PASS' : 'FAIL'} ${r.file}${r.message ? `: ${r.message.split('\n').join(' | ')}` : ''}`)
    if (!r.pass) fail(`OTS rejected ${r.file}`)
  }
  if (qa.ots.length !== binaries.length) fail(`OTS checked ${qa.ots.length} of ${binaries.length} binaries`)

  for (const fb of qa.fontbakery) {
    console.log(`Font Bakery ${fb.profile} [${fb.group}]: ${JSON.stringify(fb.counts)}${TOO_BIG[id]?.[fb.group] ? `. NOT RUN, the file is too big: ${TOO_BIG[id][fb.group].join(', ')}` : ''}`)
    if (fb.error) fail(`Font Bakery ${fb.group} did not run: ${fb.error}`)
    for (const i of fb.issues) {
      console.log(`  ${i.status.padEnd(5)} ${i.id} (${i.file}): ${i.title}`)
      if (BLOCKING.includes(i.status)) i.messages.forEach((m) => console.log(`        ${m.split('\n').join(' ')}`))
    }
    const blocking = BLOCKING.reduce((n, s) => n + (fb.counts[s] ?? 0), 0)
    if (blocking || fb.issues.some((i) => BLOCKING.includes(i.status))) fail(`Font Bakery ${fb.group}: ${blocking} FATAL/ERROR/FAIL`)
  }
  const groups = new Set(ttfs.map((f) => f.name.split('/')[0])).size
  if (flag('fontbakery') && qa.fontbakery.length !== groups) fail(`Font Bakery ran on ${qa.fontbakery.length} of ${groups} TTF folders`)

  const variable = files.find((f) => f.kind === 'variable-ttf')
  if (variable && !flag('fidelity')) console.log('fidelity of the variable font: not measured in this run')
  if (flag('fidelity') && variable) {
    t = performance.now()
    const b = beyond(await fidelityOf(project, variable.path)), strays = [...new Set([...b.advance, ...b.box, ...b.curve].map((g) => g.name))], pairs = new Set(b.kern.map((k) => k.name))
    console.log(`fidelity in ${since(t)}: ${strays.length} letters and ${pairs.size} pairs past the limits`)
    if (strays.length || pairs.size) fail(`the variable font strays from the drawing: ${strays.slice(0, 20).join(' ')}${pairs.size ? `; ${pairs.size} pairs` : ''}`)
  }
}

if (flag('libraries')) for (const lib of libraryIds()) if (!LIBRARIES[lib]) failures.push(`the library "${lib}" has no typeface in ci-build.ts, so nothing checks what it releases`)
for (const id of ids) {
  const t = performance.now(), before = failures.length
  await check(id, (why) => failures.push(`${id}: ${why}`)).catch((e) => {
    failures.push(`${id}: ${e instanceof Error ? e.message : e}`)
    if (e instanceof WorkerError && e.trace) console.error(e.trace)
  })
  console.log(`${id}: ${failures.length > before ? 'FAILED' : 'ok'} in ${since(t)}\n`)
}
worker.stop()

console.log(failures.length ? `FAILED:\n${failures.map((f) => `  - ${f}`).join('\n')}` : 'OK: every binary passed')
process.exit(failures.length ? 1 : 0)
