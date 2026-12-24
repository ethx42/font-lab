/**
 * The dashboard's real texts as shared/catalog.json: bun real-catalog.ts <inventory.json> <study catalog.json> <out>
 * One message per inventory row (repeats, fragments, English and neutral rows included), in source order, area = source file,
 * plus the study's few messages that the shared page asks for by name. Control and variants read the same file, so the rule is symmetric.
 * There is no real English yet: English is the Spanish with every letter replaced by another of its kind (same length, same
 * redundancy, no substring shared with the Spanish), so a build that holds both languages cannot hide one behind the other.
 */
type M = { area: string; id: string; en: any; es: any; kind: string }
const [inventory, study, out] = process.argv.slice(2)
const rows = (await Bun.file(inventory).json()).filter((r: any) => r.package === 'web')
const PAGE = new Set(['common.close', 'common.chosen', 'common.sentinel', 'trash.isBack', 'trash.restoreFailed', 'trash.usesLetters', 'trash.erased', 'engine.coverageToDraw', 'engine.coverageTarget', 'engine.ascenderLow', 'engine.coverageMissingFix'])
const seeds = ((await Bun.file(study).json()) as M[]).filter((m) => PAGE.has(`${m.area}.${m.id}`))
const from = 'aeiou' + 'bcdfghjklmnpqrstvwxyz', to = 'oaeui' + 'dfghjklmnpqrstvwcbzyx'
const swap = (s: string) => s.split(/(\{\w+(?::number)?\})/).map((p, i) => (i % 2 ? p : p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿¡]/g, '').replace(/[a-z]/gi, (c) => { const x = to[from.indexOf(c.toLowerCase())]; return c === c.toLowerCase() ? x : x.toUpperCase() }))).join('')
const camel = (s: string) => s.replace(/^./, (c) => c.toLowerCase())
const taken = new Set(seeds.map((m) => `${m.area}.${m.id}`))
const messages: M[] = rows.map((r: any) => {
  const area = camel(r.file.split('/').at(-1).replace(/\.\w+$/, '').replace(/\W+(.)?/g, (_: string, c = '') => c.toUpperCase()))
  const names = new Map<string, string>(r.variables.map((v: any) => [v.name, `${/^\d/.test(v.name) ? `v${v.name}` : v.name}${/\.length$|^n$|^count\b/.test(v.expr) ? ':number' : ''}`]))
  const es = r.text.replace(/\{(\w+)\}/g, (all: string, n: string) => (names.has(n) ? `{${names.get(n)}}` : all))
  const words = r.text.replace(/\{\w+\}/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]{3,}/g) ?? [r.kind.replace(/\W/g, '')]
  const base = words.slice(0, 3).map((w: string, i: number) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join('')
  let id = base, n = 1
  while (taken.has(`${area}.${id}`) || /^(default|delete|new|in|of)$/.test(id)) id = `${base}${++n}`
  taken.add(`${area}.${id}`)
  return { area, id, es, en: swap(es), kind: /\{\w+(:number)?\}/.test(es) ? 'vars' : 'plain' }
})
const all = [...seeds, ...messages]
await Bun.write(out, JSON.stringify(all))
const text = all.flatMap((m) => (typeof m.es === 'string' ? [m.es] : Object.values(m.es) as string[])), ids = all.map((m) => `${m.area}.${m.id}`)
console.log({ messages: all.length, rows: rows.length, withVariables: all.filter((m) => m.kind === 'vars').length, distinct: new Set(text).size, textBytes: Buffer.byteLength(text.join('')), idBytes: ids.join('').length, meanId: ids.join('').length / ids.length, areas: new Set(all.map((m) => m.area)).size })
