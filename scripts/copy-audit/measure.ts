/** Performance baseline of the dashboard, with its noise. Method and usage: docs/copy-audit/baseline/baseline.md */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, loadavg } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { launchChrome } from './lib/cdp'
import { startLab } from './lib/lab'
import { measureBundle, withVisits, type Bundle } from './measure/bundle'
import { createDriver, PROJECT } from './measure/drive'
import { recorder } from './measure/recorder'
import { compare, writeReport, type Baseline } from './measure/report'
import { SCENARIOS, type Values } from './measure/scenarios'
import { RULE, summarise } from './measure/stats'
import { commandRoot } from './lib/tree'

// it runs the lab of its own checkout and records it there
commandRoot({ own: true })
const REPO = join(import.meta.dir, '../..')
const { values: args } = parseArgs({
  options: {
    preset: { type: 'string', default: 'full' }, runs: { type: 'string' }, sessions: { type: 'string', default: '3' }, only: { type: 'string' }, mode: { type: 'string', default: 'both' }, out: { type: 'string' },
    compare: { type: 'string' }, all: { type: 'boolean', default: false }, serve: { type: 'boolean', default: false }, handicap: { type: 'string', default: '0' },
    'api-port': { type: 'string', default: '4477' }, 'web-port': { type: 'string', default: '5477' },
  },
})
const fail = (why: string): never => (console.error(why), process.exit(2))
const count = (text: string, name: string) => (/^[1-9]\d*$/.test(text) ? +text : fail(`--${name} takes a whole number above 0`))
const KINDS = ['bundle', 'load', 'drag', 'typing'], { only } = args
if (only && !KINDS.includes(only)) fail(`--only takes one of: ${KINDS.join(', ')}`)
if (!['preview', 'dev', 'both'].includes(args.mode)) fail('--mode takes preview, dev or both')
const sessions = count(args.sessions, 'sessions'), handicap = Number(args.handicap)
if (!(handicap >= 0)) fail('--handicap takes milliseconds')
const PRESETS: Record<string, { load: number; drag: number; typing: number; throttled: number }> = { full: { load: 15, drag: 10, typing: 10, throttled: 3 }, quick: { load: 6, drag: 4, typing: 2, throttled: 1 } }
const preset = PRESETS[args.preset] ?? fail(`--preset takes one of: ${Object.keys(PRESETS).join(', ')}`)
const runs = args.runs ? { load: count(args.runs, 'runs'), drag: +args.runs, typing: +args.runs, throttled: Math.min(preset.throttled, +args.runs) } : preset
const modes = args.mode === 'both' ? (['preview', 'dev'] as const) : [args.mode as 'preview' | 'dev']
const partial = !!(only || args.preset !== 'full' || args.runs || handicap || args.mode !== 'both' || sessions !== 3)
if (partial && !args.out && !args.serve && !args.compare) fail('A partial run would replace the baseline: give it a folder with --out')
const out = args.out ?? join(REPO, 'docs/copy-audit/baseline')
const load = (file: string): Baseline => { try { return JSON.parse(readFileSync(file, 'utf8')) } catch { return fail(`No measurements in ${file}`) } }
const log = (text: string) => console.error(`${new Date().toTimeString().slice(0, 8)} ${text}`)
const ports = { apiPort: count(args['api-port'], 'api-port'), webPort: count(args['web-port'], 'web-port') }

if (args.compare) process.exit(compare(load(args.compare), load(join(out, 'baseline.json')), args.all) ? 0 : 1)
if (args.serve) {
  const lab = await startLab({ ...ports, web: modes[0] })
  log(`${modes[0]} at ${lab.web}/#/p=${PROJECT}&m=tester&r=engine (Ctrl+C stops it)`)
  await new Promise(() => {})
}

// a laptop that dozes off in the middle spoils the session
if (process.platform === 'darwin') Bun.spawn(['caffeinate', '-dims', '-w', String(process.pid)], { stdout: 'ignore', stderr: 'ignore' }).unref()

let built: Bundle | undefined
const visits: string[][] = []
const samples = new Map<string, { unit: string; gate: boolean; sessions: number[][] }>()
const keep = (session: number, prefix: string, values: Values) => {
  for (const [name, [value, unit, gate = false]] of Object.entries(values)) {
    const id = `${prefix}/${name}`, entry = samples.get(id) ?? { unit, gate, sessions: [] }
    samples.set(id, entry)
    ;(entry.sessions[session] ??= []).push(value)
  }
}
const cores = cpus().length, started = performance.now()
const machine = process.platform === 'darwin' && process.arch === 'arm64' ? 'Apple silicon' : `${process.platform} ${process.arch}`
const result: Baseline = {
  complete: false, takenAt: new Date().toISOString(), minutes: 0, commit: Bun.spawnSync(['git', 'rev-parse', '--short', 'HEAD'], { cwd: REPO }).stdout.toString().trim(),
  environment: { machine, cores, chrome: '', bun: Bun.version, loadAverages: [], busy: false, frameMs: [], handicapMs: handicap },
  settings: { sessions, runs, modes: [...modes], only: only ?? null }, rule: RULE,
  notes: { lcpElements: [], unsettledRuns: 0, retried: [], worstScheduleDelayMs: 0 }, metrics: {},
}
const save = () => {
  result.minutes = +((performance.now() - started) / 60_000).toFixed(1)
  result.metrics = Object.fromEntries([...samples].map(([id, m]) => [id, summarise(m.unit, m.gate, m.sessions.filter(Boolean))]))
  if (built) result.bundle = withVisits(built, visits)
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'baseline.json'), `${JSON.stringify(result, null, 1).replace(/\[\s+(-?[\d.]+(?:,\s+-?[\d.]+)*)\s+\]/g, (_, list: string) => `[${list.replace(/\s+/g, ' ')}]`)}\n`)
  writeReport(join(out, 'baseline.md'), result)
}

const wanted = SCENARIOS.filter((s) => !only || s.kind === only)
/** `visit`: only what a cold load asks for, when no load of the production build is measured anyway. */
const measureMode = async (session: number, mode: 'preview' | 'dev', visit = false) => {
  const lab = await startLab({ ...ports, web: mode })
  const { page, close } = await launchChrome().catch(async (error) => { await lab.stop(); throw error })
  try {
    const projectFile = async () => (await (await fetch(`${lab.api}/api/projects/${PROJECT}`)).text()) + (await (await fetch(`${lab.api}/api/projects/${PROJECT}/lettering`)).text())
    const untouched = await projectFile()
    result.environment.chrome = (await page.send('Browser.getVersion')).product.split('/')[1]
    await page.send('Runtime.addBinding', { name: '__usable' })
    await page.addInitScript(recorder(handicap))
    const d = await createDriver(page, lab.web)
    // discarded: a new browser is busy with itself, and the dev server transforms every module on its first load
    for (let i = 0; i < 2; i++) await SCENARIOS[0].run(d)
    if (visit) {
      for (let i = 0; i < 3; i++) visits.push((await SCENARIOS[0].run(d))[0].info.files ?? [])
      return
    }
    const frame = +(await page.evaluate<number>('window.__idle()')).toFixed(2)
    if (Math.abs(frame - 1000 / 60) > 0.5) throw new Error(`An idle frame takes ${frame} ms: this suite needs a 60 Hz clock`)
    result.environment.frameMs.push(frame)

    const measure = async (scenario: (typeof SCENARIOS)[number], cpu: string) => {
      const label = `${mode}${cpu} ${scenario.id}`
      const taken = await scenario.run(d).catch(async (error) => {
        log(`${label} again: ${error instanceof Error ? error.message : error}`)
        result.notes.retried.push(label)
        return scenario.run(d)
      })
      if ((await projectFile()) !== untouched) throw new Error(`${label}: an edit reached the server, so the next run would not start from the same letters`)
      taken.forEach(({ values, info }, i) => {
        if (mode === 'preview' && scenario.kind === 'load' && i === 0) visits.push(info.files ?? [])
        keep(session, `${mode}${cpu}/${scenario.names?.[i] ?? scenario.id}`, values)
        result.notes.worstScheduleDelayMs = Math.max(result.notes.worstScheduleDelayMs, +info.late.toFixed(1))
        if (info.lcpElement && !result.notes.lcpElements.includes(info.lcpElement)) result.notes.lcpElements.push(info.lcpElement)
      })
    }
    // one run of each in turn, so that a slow minute touches all of them a little and none a lot
    const most = Math.max(...wanted.map((s) => runs[s.kind]), 0)
    for (let i = 0; i < most; i++) {
      for (const s of wanted) if (i < runs[s.kind]) await measure(s, '')
      log(`session ${session + 1}/${sessions} ${mode}: round ${i + 1}/${most}`)
    }
    await page.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    for (let i = 0; i < runs.throttled; i++) for (const s of wanted) if (s.kind !== 'load') await measure(s, '-4x')
    result.notes.unsettledRuns += d.unsettled()
  } finally {
    await close()
    await lab.stop()
  }
}

if (!only || only === 'bundle') {
  built = measureBundle()
  if (only || args.mode === 'dev') await measureMode(0, 'preview', true)
}
if (only !== 'bundle')
  for (let session = 0; session < sessions; session++) {
    const busyness = +loadavg()[0].toFixed(1)
    result.environment.loadAverages.push(busyness)
    // from the second session on, part of the load is this suite's own
    if (busyness > cores * (session ? 0.6 : 0.3)) result.environment.busy = true
    if (result.environment.busy) log(`load average ${busyness} on ${cores} cores: too busy for numbers that decide anything`)
    for (const mode of modes) await measureMode(session, mode)
    save()
  }
result.complete = true
save()
log(`${result.minutes} minutes, written to ${out}`)
process.exit(0)
