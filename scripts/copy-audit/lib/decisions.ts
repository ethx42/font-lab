/** The audit's data written by hand: JSON objects by key (`decisions/*.json`, `browser-walk/unseen.json`). Only `node:`, so it runs in the middle of a merge. */
type Values = Record<string, unknown>
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const has = (o: Values, k: string) => Object.hasOwn(o, k)

/** The object, and the keys written more than once at its first level: `JSON.parse` keeps the last one in silence. */
export const readMap = (text: string): { map: Values; repeated: string[] } => {
  const map = JSON.parse(text) as Values, seen = new Set<string>(), repeated = new Set<string>()
  let depth = 0
  for (const m of text.matchAll(/"(?:[^"\\]|\\.)*"(\s*:)?|[{}[\]]/g)) {
    if (m[0] === '{' || m[0] === '[') depth++
    else if (m[0] === '}' || m[0] === ']') depth--
    else if (depth === 1 && m[1]) { const key = JSON.parse(m[0].slice(0, m[0].length - m[1].length)) as string; if (seen.has(key)) repeated.add(key); seen.add(key) }
  }
  return { map, repeated: [...repeated] }
}

export type Clash = { key: string; base: unknown; ours: unknown; theirs: unknown }
/** Three-way merge by key. An entry only one side changed is that side's; changed by both in different ways, it is a clash and nobody decides for them. */
export const mergeMaps = (base: Values, ours: Values, theirs: Values, take: Record<string, 'ours' | 'theirs'> = {}) => {
  const clashes: Clash[] = [], value = (key: string) => {
    const [b, o, t] = [base, ours, theirs].map((m) => (has(m, key) ? m[key] : undefined))
    if (same(o, t) || same(b, t)) return o
    if (same(b, o)) return t
    if (take[key]) return take[key] === 'ours' ? o : t
    clashes.push({ key, base: b, ours: o, theirs: t })
    return undefined
  }
  // the order of our side; a key of theirs goes after the key it follows there
  const order = Object.keys(ours), known = new Set(order), others = Object.keys(theirs)
  others.forEach((key, i) => { if (known.has(key)) return; order.splice(i ? order.indexOf(others[i - 1]) + 1 : 0, 0, key); known.add(key) })
  const merged = Object.fromEntries(order.map((key) => [key, value(key)] as const).filter(([, v]) => v !== undefined))
  return { merged, clashes }
}

/** The text of a map in the layout its file already has: the indent and the last line break differ between files. */
export const writeMap = (map: Values, like: string) => `${JSON.stringify(map, null, /^\{\r?\n( +)"/.exec(like)?.[1].length ?? 2)}${like.endsWith('\n') ? '\n' : ''}`
