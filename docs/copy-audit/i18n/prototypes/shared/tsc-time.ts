/** Wall time of `tsc` per prototype, in a new order each round: bun shared/tsc-time.ts [rounds] */
const root = `${import.meta.dir}/..`, rounds = Number(process.argv[2] ?? 15)
const dirs = ['baseline', 'typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide'], ms: Record<string, number[]> = {}
for (let r = 0; r <= rounds; r++) for (const d of dirs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)) {
  const t0 = performance.now(), p = Bun.spawnSync([`${root}/node_modules/.bin/tsc`, '-p', d], { cwd: root, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${d}: ${p.stdout}`)
  if (r) (ms[d] ??= []).push(performance.now() - t0)
}
const out = Object.fromEntries(dirs.map((d) => { const s = ms[d].sort((a, b) => a - b); return [d, { medianMs: Math.round(s[s.length >> 1]), minMs: Math.round(s[0]), maxMs: Math.round(s.at(-1)!), n: s.length }] }))
await Bun.write(`${root}/results/tsc.json`, JSON.stringify(out, null, 2))
console.table(out)
