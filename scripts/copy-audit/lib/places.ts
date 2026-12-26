/**
 * Where each row of a repeated text is. Such rows have the keys `…:hash`, `…:hash~1`, `…:hash~2` in the order of the file, so a use added
 * above the others, or two uses swapped, renames them: every key exists, every key has a decision, and the decisions are on other rows.
 */
import { byText, type Extraction, type Row } from './inventory'

export type Placed = Row & { code: string; before: string; after: string }
const textOf = (key: string) => key.replace(/~\d+$/, '')
/** What was decided, as one value: two rows with the same one can change places and nothing is lost. */
const decided = (r: Row) => JSON.stringify([r.id, r.decision, r.en, r.es, r.gender])

/** Rows by text, in the order of the file, each with the code of its line and the rows around it. */
export const placesOf = ({ rows, lineOf }: Pick<Extraction, 'rows' | 'lineOf'>) => {
  const groups = new Map<string, Placed[]>()
  rows.forEach((r, i) => {
    const near = (j: number) => (rows[j]?.file === r.file ? rows[j].text : '')
    groups.set(textOf(r.key), [...(groups.get(textOf(r.key)) ?? []), { ...r, code: lineOf(r), before: near(i - 1), after: near(i + 1) }])
  })
  return groups
}

// the surest sign first; each pairs only what is alone on both sides. Null: this sign says nothing of the row
const SIGNS: ((r: Placed) => string[] | null)[] = [
  (r) => [r.component ?? '', r.context, r.code, r.before, r.after],
  (r) => [r.component ?? '', r.code],
  (r) => [r.code],
  // the lines around a row come after its own: they say less, since a line added beside it changes them
  (r) => [r.component ?? '', r.context, r.before, r.after],
  // having no text on a side is no sign: a row added above the others has none before it either
  (r) => (r.before ? [r.component ?? '', r.context, 'before', r.before] : null),
  (r) => (r.after ? [r.component ?? '', r.context, 'after', r.after] : null),
  (r) => [r.component ?? '', r.context],
]
const pairs = (before: Placed[], after: Placed[]) => {
  const found = new Map<Placed, Placed>(), taken = new Set<Placed>()
  // a row that stayed in its file pairs there first: in a group of two files, one carried over may look like it
  for (const sign of SIGNS.flatMap((s) => [(r: Placed) => { const of = s(r); return of && [r.file, ...of] }, s])) {
    const by = (list: Placed[]) => list.reduce((m, r) => { const of = sign(r); return of ? m.set(JSON.stringify(of), [...(m.get(JSON.stringify(of)) ?? []), r]) : m }, new Map<string, Placed[]>())
    const [old, now] = [by(before.filter((r) => !found.has(r))), by(after.filter((r) => !taken.has(r)))]
    for (const [k, a] of old) { const b = now.get(k); if (a.length === 1 && b?.length === 1) { found.set(a[0], b[0]); taken.add(b[0]) } }
  }
  return found
}

/**
 * Decisions that change rows on purpose: the repair of one that was on the wrong row looks the same as the fault. `check.ts` lets these through;
 * a line goes in the pull request that needs it, with its reason, and is deleted in a later one. A line names a key and an id: it does not tell
 * apart two decisions of one id, so read the rows of one that has them before adding it.
 */
export type Meant = { key: string; id: string; reason: string }
export const MEANT: Meant[] = []

/**
 * The rows to compare: those of one text in one file. When a text leaves a file and comes to another (a rename, a piece carved out), both
 * are one group, by the hash of the text alone, or nothing would be compared.
 */
const compared = (old: Map<string, Placed[]>, now: Map<string, Placed[]>) => {
  const texts = [...new Set([...old.keys(), ...now.keys()])].sort(byText), change = (t: string) => (now.get(t)?.length ?? 0) - (old.get(t)?.length ?? 0)
  const hash = (t: string) => t.slice(t.lastIndexOf(':') + 1), lost = new Set(texts.filter((t) => change(t) < 0).map(hash))
  const carried = new Set(texts.filter((t) => change(t) > 0 && lost.has(hash(t))).map(hash)), groups = new Map<string, string[]>()
  for (const t of texts) { const of = change(t) && carried.has(hash(t)) ? hash(t) : t; groups.set(of, [...(groups.get(of) ?? []), t]) }
  return [...groups.values()].map((of) => ({ of, a: of.flatMap((t) => old.get(t) ?? []), b: of.flatMap((t) => now.get(t) ?? []) }))
}

const equal = (a: Placed, b: Placed) => a.component === b.component && a.code === b.code
/** Whether only the order tells this row from one with an equal line: its own text beside it, or the same text before or after both. */
const alike = (rows: Placed[], r: Placed) => rows.some((x) => x !== r && equal(x, r)
  && (r.before === r.text || r.after === r.text || (!!r.before && r.before === x.before) || (!!r.after && r.after === x.after)))
/** Whether lines equal to the one of `r`, in this list, are such. */
const twins = (rows: Placed[], r: Placed) => rows.some((x) => equal(x, r) && alike(rows, x))

export type Move = { text: string; from: Placed; to: Placed }

/** All that places a row: the same before and after, and nothing in the source says a row went anywhere. */
const shape = (rows: Placed[]) => JSON.stringify(rows.map((r) => [r.file, r.component, r.context, r.code, r.before, r.after]))
/**
 * Whether equal lines, as many as before, can have carried both decisions: the one `from` had is still on one of them, or the one `to` has
 * was already on one. Once the source changes, any order of such lines can be what it now says, so a decision that stays among them is right.
 */
const among = (a: Placed[], b: Placed[], from: Placed, to: Placed) => {
  const has = (rows: Placed[], of: Placed, r: Placed) => rows.some((x) => equal(x, of) && decided(x) === decided(r))
  const stayed = (of: Placed) => a.filter((x) => equal(x, of)).length === b.filter((x) => equal(x, of)).length
  return (stayed(from) && has(b, from, from)) || (stayed(to) && has(a, to, to))
}
/** Rows whose place holds what was decided for another row of the same text; and the texts whose rows could not all be told apart. */
export const movedDecisions = (before: Extraction, after: Extraction) => {
  const old = placesOf(before), now = placesOf(after), moved: Move[] = [], unsure: { text: string; rows: Placed[] }[] = []
  const odd = new Set([...before.orphans, ...before.undecided.map((r) => r.key)].map(textOf))
  for (const { of, a, b } of compared(old, now)) {
    const text = textOf((b[0] ?? a[0]).key)
    if (Math.max(a.length, b.length) < 2 || new Set([...a, ...b].map(decided)).size < 2) continue
    // the rules that say what is a text are this folder's. If one of them changed, the other tree has a row more or less than its decisions, and
    // its keys do not say which row had which: that is for a person to look at
    if (of.some((t) => odd.has(t))) { unsure.push({ text, rows: b }); continue }
    const pair = pairs(a, b), back = new Map([...pair].map(([x, y]) => [y, x]))
    // with a use more or less among lines only their order tells apart, a look is asked for, whatever the pairs say
    const changed = a.length !== b.length, edited = shape(a) !== shape(b)
    // lines that are equal and decided differently, in rows that are not as they were: which is which, nobody can tell, whatever the pairs say
    let doubt = edited && [a, b].some((rows) => rows.some((r) => rows.some((x) => equal(x, r) && decided(x) !== decided(r))))
    // and so with a use more or less among lines only their order tells apart, however they are decided
    if (changed && [a, b].some((rows) => rows.some((r) => alike(rows, r)))) doubt = true
    for (const [from, to] of [...pair].sort(([, x], [, y]) => x.line - y.line || x.col - y.col)) {
      if (decided(from) === decided(to)) continue
      // rewording a row is not a move: what it had is gone, or stays only where it already was
      const went = b.some((r) => decided(r) === decided(from) && (!back.has(r) || decided(back.get(r)!) !== decided(r)))
      const came = a.some((r) => decided(r) === decided(to) && (!pair.has(r) || decided(pair.get(r)!) !== decided(r)))
      const ids = from.id !== to.id && (b.some((r) => r.id === from.id && back.get(r)?.id !== r.id) || a.some((r) => r.id === to.id && pair.get(r)?.id !== r.id))
      if (!(went || came || ids)) continue
      // and no advice to move a decision, which would spoil one that is right: for such a row, for one paired with other code while lines equal to
      // its own are such, or for one that equal lines can have carried
      if (edited && (alike(a, from) || alike(b, to) || (changed && from.code !== to.code && (twins(b, from) || twins(a, to))) || among(a, b, from, to))) { doubt = true; continue }
      moved.push({ text, from, to })
    }
    // what pairs with nothing on one side only was added or is gone; on both, and not decided alike in the same order, nobody can say
    const lost = a.filter((r) => !pair.has(r)).map(decided), fresh = b.filter((r) => !back.has(r)).map(decided)
    if (doubt || (lost.length && fresh.length && lost.join('\n') !== fresh.join('\n'))) unsure.push({ text, rows: b })
  }
  return { moved, unsure }
}

/** Each row of `after` with the row it was in `before`: by its place when the text is repeated, by its key when it is not, or when places do not tell. */
export const sameRows = (before: Extraction, after: Extraction) => {
  const old = placesOf(before), was = new Map<string, Row>(), used = new Set<string>()
  const link = (a: Row, b: Row) => { was.set(b.key, a); used.add(a.key) }
  for (const [text, b] of placesOf(after)) for (const [x, y] of pairs(old.get(text) ?? [], b)) link(x, y)
  const left = new Map(before.rows.filter((r) => !used.has(r.key)).map((r) => [r.key, r]))
  for (const r of after.rows) { const a = left.get(r.key); if (a && !was.has(r.key)) link(a, r) }
  return { was, gone: before.rows.filter((r) => !used.has(r.key)) }
}

const place = (r: Row) => `${r.file}:${r.line}${r.component ? ` in ${r.component}` : ''}`
export const tellMove = ({ from, to }: Move) => [
  `the decision of ${place(to)} is another row's (${to.key})`,
  `    text      ${JSON.stringify(to.text.slice(0, 100))}`,
  `    it had    ${from.id ?? '(no id)'}  ${JSON.stringify(from.en ?? '')}`,
  `    it has    ${to.id ?? '(no id)'}  ${JSON.stringify(to.en ?? '')}`,
  '    a use of the same text was added, removed or moved, here or to another file: the keys ~1, ~2… follow the order of the file. Move the entries back to their rows,',
  '    or, if it is meant, say so in MEANT of scripts/copy-audit/lib/places.ts',
].join('\n')

/** The rows of a repeated text, for whoever has to give a decision to one of them. */
export const tellRepeated = (e: Extraction, keys: string[]) => {
  const groups = placesOf(e), wanted = [...new Set(keys.map(textOf))]
  return wanted.flatMap((text) => {
    const rows = groups.get(text) ?? [], extra = e.orphans.filter((k) => textOf(k) === text)
    if (rows.length + extra.length < 2) return []
    return [[
      `${text} is used ${rows.length} times. The keys follow the order of the file, so the row without a decision may not be the new one: check each`,
      ...rows.map((r) => `    ${r.key.slice(text.length).padEnd(3) || '   '} line ${String(r.line).padEnd(5)} ${r.component ?? ''}  ${r.code.slice(0, 110)}\n        decided: ${r.id ? `${r.id}  ${JSON.stringify(r.en ?? '')}` : 'nothing'}`),
      ...extra.map((k) => `    ${k.slice(text.length)} has a decision (${e.decisions[k].id ?? 'no id'}) and no row`),
    ].join('\n')]
  })
}
