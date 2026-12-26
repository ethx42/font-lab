// bun scripts/copy-audit/walk.ts [--only <id,id*>] [--headed] [--out <dir>] [--work <dir>] [--list]
import { mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchChrome } from './lib/cdp'
import { startLab, type Lab } from './lib/lab'
import { createWalker, type LabKind } from './walk/driver'
import { writeOutputs, type RawState } from './walk/outputs'
import { STATES } from './walk/states'
import { commandRoot } from './lib/tree'

// it runs the lab of its own checkout and records it there
commandRoot({ own: true })
const flag = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1] }
const has = (name: string) => process.argv.includes(`--${name}`)
const out = flag('out') ?? join(import.meta.dir, '../../docs/copy-audit/browser-walk'), work = flag('work') ?? join(tmpdir(), 'fontlab-walk')
const raw = join(work, 'raw'), shots = join(work, 'shots'), only = flag('only')?.split(',')
const wanted = STATES.filter(({ id }) => !only || only.some((o) => (o.endsWith('*') ? id.startsWith(o.slice(0, -1)) : id === o)))
if (has('list')) console.log(STATES.map((s) => `${s.id}\t${s.lab}\t${s.description}`).join('\n')), process.exit(0)
if (!wanted.length) throw new Error(`No state matches ${only}`)
for (const dir of [raw, shots, out]) mkdirSync(dir, { recursive: true })

const PORTS: Record<LabKind, [number, number]> = { samples: [4427, 5427], readonly: [4447, 5447], empty: [4457, 5457] }
const labs = new Map<LabKind, Lab>()
const labOf = async (kind: LabKind) => {
  if (!labs.has(kind)) labs.set(kind, await startLab({ apiPort: PORTS[kind][0], webPort: PORTS[kind][1], seed: kind === 'empty' ? 'empty' : 'samples', readonly: kind === 'readonly' }))
  return labs.get(kind)!
}
/** What the lab holds as data after a state: names a person or a fixture gave. */
const dataOf = async ({ api }: Lab) => {
  const get = async (path: string) => (await fetch(api + path)).json().catch(() => []) as Promise<any>
  const projects = await Promise.all((await get('/api/projects')).map((p: any) => get(`/api/projects/${p.id}`)))
  const pieces = (await Promise.all(projects.map(async (p) => (await get(`/api/projects/${p.id}/lettering`)) as any[]))).flat()
  const bin = await get('/api/trash')
  return { projects, pieces, bin: Array.isArray(bin) ? bin : [] }
}

const browser = async () => { const { page, close } = await launchChrome({ headless: !has('headed') }); return { page, close, ...(await createWalker(page, shots)) } }
let chrome = await browser()
let bad = 0
try {
  for (const [i, state] of wanted.entries()) {
    const t0 = Date.now(), attempt = async () => {
      if (state.fresh && labs.has(state.lab)) await labs.get(state.lab)!.stop(), labs.delete(state.lab)
      const lab = await labOf(state.lab), { page, walk, begin, end } = chrome, before = page.consoleMessages().length
      await begin(state.id, lab)
      await walk.step('run', () => Promise.race([state.run(walk), Bun.sleep(state.timeout ?? 180_000).then(() => { throw new Error('the state took too long') })]))
      const consoleErrors = page.consoleMessages().slice(before).filter((m) => /error|exception/.test(m.type)).map((m) => m.text.slice(0, 200))
      return { lab, consoleErrors, ...(await end()) }
    }
    let seen = await attempt().catch(async (e: Error) => ({ lab: await labOf(state.lab), consoleErrors: [] as string[], records: [], unnamed: [], failures: [e.message] }) as Awaited<ReturnType<typeof attempt>>)
    // a lab can stop answering for minutes and a browser can die: once more, with both new
    if (seen.failures.length) {
      const first = seen
      console.log(`   again in a fresh lab: ${first.failures.join(' | ')}`)
      await first.lab.stop(); labs.delete(state.lab); await chrome.close().catch(() => {}); chrome = await browser()
      const again = await attempt()
      seen = { ...again, records: [...first.records, ...again.records], unnamed: [...first.unnamed, ...again.unnamed] }
    }
    const { lab, records, unnamed, failures, consoleErrors } = seen
    const { run: _, ...about } = state
    await Bun.write(join(raw, `${state.id}.json`), JSON.stringify({ ...about, records, unnamed, failures, consoleErrors, data: await dataOf(lab) } satisfies RawState))
    bad += failures.length ? 1 : 0
    console.log(`${i + 1}/${wanted.length} ${state.id} ${records.length} records ${((Date.now() - t0) / 1000).toFixed(1)}s${failures.map((f) => `\n   FAILED ${f}`).join('')}`)
  }
} finally {
  await chrome.close().catch(() => {})
  await Promise.all([...labs.values()].map((lab) => lab.stop()))
}
const kept = new Set(readdirSync(raw).map((f) => f.replace(/\.json$/, '')))
const states: RawState[] = await Promise.all(STATES.filter((s) => kept.has(s.id)).map((s) => Bun.file(join(raw, `${s.id}.json`)).json()))
const missing = STATES.filter((s) => !kept.has(s.id)).map((s) => s.id)
await writeOutputs(out, states)
console.log(`${states.length} of ${STATES.length} states in ${out}${missing.length ? `; not walked yet: ${missing.join(', ')}` : ''}; ${bad} with a failed step`)
process.exit(bad ? 1 : 0)
