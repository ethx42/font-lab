/** The same calls outside the browser, as the server and the MCP server would make them: bun shared/bun-bench.ts */
const out: Record<string, unknown> = {}
for (const d of ['typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide']) {
  const { benches, start, now } = await import(`../${d}/src/i18n.ts`)
  await start('en')
  const t = now()
  out[d] = Object.fromEntries(Object.entries(benches as Record<string, (t: unknown, i: number) => string>).map(([name, f]) => {
    const xs: number[] = []; let sink = 0
    for (let r = 0; r < 16; r++) { const t0 = Bun.nanoseconds(); for (let i = 0; i < 100_000; i++) sink += f(t, i).length; if (r) xs.push((Bun.nanoseconds() - t0) / 1e5) }
    xs.sort((a, b) => a - b)
    return [name, { median: Math.round(xs[7]), min: Math.round(xs[0]), max: Math.round(xs[14]), sink: sink > 0 }]
  }))
}
await Bun.write(`${import.meta.dir}/../results/bun.json`, JSON.stringify(out, null, 2))
for (const [d, v] of Object.entries(out)) console.log(d, Object.entries(v as Record<string, { median: number }>).map(([k, x]) => `${k} ${x.median}`).join('  '))
