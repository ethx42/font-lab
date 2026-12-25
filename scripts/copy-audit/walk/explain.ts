/** Where a rendered string comes from: the inventory, a composition of its rows, or data by a named rule. */
import { GLYPHS, PARAM_SPECS } from '@lab/engine'
import { adhesion } from '../../../apps/web/src/lib/texts'
import { LIQUID_START } from '../../../packages/lettering/src/liquid/style'
import { FAILURE, WORDS } from './fixtures'
import type { Data } from './outputs'

export type Row = { key: string; text: string; raw: string; file: string; line: number; package: string; surface: string; kind: string; audience: 'person' | 'agent' | 'both'; persisted: boolean; fragment: boolean; within: string | null; plural: unknown; variables: unknown[] }
export type Told = { how: string; rows: string[] }
type Template = { row: Row; parts: string[]; anchor: string; letters: number }

export const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()
const EDGES = /^[\s«»“”"'(){}[\].,:;…!?¡¿·+*/×→–—›-]+|[\s«»“”"'(){}[\].,:;…!?·+*/×→–—-]+$/gu
const trimmed = (s: string) => s.replace(EDGES, '')
const HOLE = /\{[^{}]*\}/g
const letters = (s: string) => s.replace(/[^\p{L}]/gu, '').length

/** Data that needs no list: the reason is the name of the rule. */
export const RULES: [string, string, RegExp][] = [
  ['punctuation', 'no letters: numbers, signs and separators', /^[^\p{L}]+$/u],
  ['quantity', 'a number with its unit or an axis with its value', /^[a-zA-Z]{4} -?\d+$|^[×+−-]?[\d.,]+ ?(px|ms|s|B|KB|MB|em|u|%|x|‰|pt|k)?$/],
  ['character', 'one character, the glyph being shown', /^\P{Cc}\p{M}*$/u],
  ['code-point', 'a Unicode code point, or the glyph name made from one', /^(?:U\+|uni|u)[0-9A-F]{4,6}(?:\.\w+)?$/],
  ['fixture-id', 'the id of a project or piece the walk made', /^walk-[\w-]+(?:~\w+)?$|^walk-[\w-]+\/walk-[\w-]+$/],
  ['key', 'the name of a key', /^(?:[⌘⇧⌥⌃↵⌫↑↓←→\s+/–-]|Ctrl|Alt|Shift|Esc|Tab|Enter|[A-Z0-9]\b|F\d+)+$/],
  ['file-name', 'a file, a path or an address', /^(?:https?:\/\/)?[\w.\-<>/[\]]+\.(?:ttf|woff2?|css|html|json|svg|pdf|png|txt|fea|designspace|md|zip|env|ts)$|^<(?:path|host)>\S*$|^https?:\/\/\S+$/i],
  ['colour', 'a colour value', /^#[0-9a-f]{3,8}$/i],
  ['revision', 'an identifier the lab makes', /^(?:rev )?[0-9a-f]{6,}$|^[a-z]+_[0-9a-z]{6,}$/],
  ['generation', 'the place of a child in the breeding: generation and number', /^(?:G\d+|#\d+|G\d+ #\d+(?:×#\d+)?)$/],
  ['letter-pair', 'two letters, or two groups of them, set against each other', /^\S{1,2} ?\/ ?\S{1,2}$|^\S→\S$|^(?:rn|ri|cl|vv|nn|cj|lo|rv|ij|ii)$/],
  ['sample-letters', 'the letters a skin is shown on', /^(?:nao|hla|ano|nol|noa|aa|NAO|HLA|NOL|NOA|AA)$/],
  ['check-id', 'the id of a Font Bakery check', /^\w+(?:_\w+)+$|^(?:walk|[\w.]+\/check)\/[\w.:]+$/],
  ['kerning-class', 'a class of the feature file with its value', /^@K[LR]_\w+$/],
  ['tool-name', 'a tool of the agents by its name', /^(?:[a-z]+(?:_[a-z]+)+|restore|retouch|draw)$/],
  ['role-id', 'the inner name of a role, shown as it is', /^(?:art-director|explorer|drafter|spacer|engineer|qa)$/],
  ['absent-value', 'a value that was not set, printed as «undefined»: a fault of the interface', /^undefined$/],
  ['browser-message', 'an error in the words of the browser', /^Failed to fetch$/],
  ['inner-name', 'the inner name of a knob, of one of its values or of a class of glyph, shown as it is', new RegExp(`^(?:${[...PARAM_SPECS.flatMap((p) => [p.key, ...(p.options ?? [])]), ...Object.keys(LIQUID_START), 'lsb', 'rsb', 'figure', 'parenL', 'parenR', 'intent', 'goal', 'audience', 'family', 'version', 'license', 'licenseUrl', 'designer', 'vendor', 'description'].join('|')})$`)],
  ['postscript-name', 'the name of a font inside its file: family and style without spaces', /^[A-Z][A-Za-z0-9]+-[A-Z][A-Za-z]+$/],
  ['signature', 'who saved or proposed: a kind and a name the walk or the lab gives', /^(?:agent|designer|mcp|ui|server)(?::[\w-]+)?$/],
  ['format', 'the name of a file format, a glyph set or a feature', /^(?:ttf|woff2|css|html|svg|pdf|png|json|SVG|PDF|PNG|CSS|HTML|JSON|TTF|WOFF2|latin-(?:es|core|basic)|ss\d\d|(?:variable|static|woff2)(?:-\w+)*|universal)$/],
  ['clock', 'an hour or a date', /^(?:\d{1,2} \p{L}{3,4}\.?,? ?)?<time>$|^\d{1,2} \p{L}{3,4}\.?$/u],
  ['spacing-string', 'letters repeated to judge spacing', /^(?:(?:nn|oo|HH|OO|00|11|hh|NN)\S*\s?)+$/i],
]

/** Every way of filling the holes of a template with a text, a few at most. Spaces beside a hole may vanish with it. */
const fill = (parts: string[], s: string): string[][] => {
  const first = parts[0], last = parts[parts.length - 1], found: string[][] = []
  if (!s.startsWith(first) || !s.endsWith(last) || s.length < first.length + last.length) return found
  const end = s.length - last.length
  const from = (n: number, at: number, holes: string[]) => {
    if (n === parts.length - 1) { found.push([...holes, s.slice(at, end)]); return }
    for (let i = s.indexOf(parts[n], at); i >= 0 && i + parts[n].length <= end && found.length < 12; i = s.indexOf(parts[n], i + 1)) from(n + 1, i + parts[n].length, [...holes, s.slice(at, i)])
  }
  from(1, first.length, [])
  return found
}

export const createExplainer = (rows: Row[], data: Data) => {
  const facts = new Map<string, string>()
  const put = (rule: string, values: Iterable<string>) => { for (const v of values) { const t = tidy(v); if (t && !facts.has(t)) facts.set(t, rule) } }
  put('walk-fixture', [FAILURE, ...WORDS])
  put('cut-sample', ['Hambur'])
  put('glyph-name', GLYPHS.map((g) => g.name))
  const specimen = new Set(adhesion([...new Set('abcdefghijklmnopqrstuvwxyzáéíóúñ')], 20_000, 3).split(' '))
  const cells = new Set(GLYPHS.flatMap((g) => (g.unicode == null ? [] : [String.fromCodePoint(g.unicode)])))

  const exact = new Map<string, Row[]>(), pieces = new Map<string, Row[]>(), templates: Template[] = []
  // the comments of a generated file are read one by one
  const texts = rows.flatMap((row) => [{ row, text: row.text }, ...(row.kind === 'export' ? [...row.text.matchAll(/\/\*([\s\S]*?)\*\//g)].map(([, text]) => ({ row, text })) : [])])
  for (const { row, text: said } of texts) {
    const text = tidy(said.replace(/\\n/g, ' '))
    if (!HOLE.test(text)) for (const x of new Set([text, trimmed(text), text.toLowerCase()])) exact.set(x, [...(exact.get(x) ?? []), row])
    HOLE.lastIndex = 0
    const parts = text.split(HOLE).map((p) => p.trim()).filter((p, i, all) => p || i === 0 || i === all.length - 1)
    if (parts.length < 2 || !parts.join('') || /^\p{L}$/u.test(parts.join(''))) continue
    // React writes each stretch between two holes as a text of its own
    for (const p of parts) if (letters(p) > 0) for (const x of new Set([tidy(p), trimmed(p)])) pieces.set(x, [...(pieces.get(x) ?? []), row])
    templates.push({ row, parts, anchor: parts.reduce((a, b) => (letters(b.trim()) > letters(a.trim()) ? b : a), '').trim(), letters: letters(parts.join('')) })
  }
  templates.sort((a, b) => b.letters - a.letters)
  for (const [rule, values] of Object.entries(data)) put(rule, values)

  /** Whether a text fits a template that says enough on its own. */
  const strong = (s: string) => templates.some((t) => t.letters >= 6 && s.includes(t.anchor) && fill(t.parts, s).length > 0)
  const memo = new Map<string, Told>(), failed = new Map<string, number>()
  const all = (parts: string[], depth: number): string[] | null => {
    const out: string[] = []
    for (const p of parts) { const t = explain(p, depth) ?? (depth <= 3 ? sequence(p, 40) : null); if (!t) return null; out.push(...t.rows) }
    return out
  }
  const isData = (s: string): string | undefined => {
    const fact = facts.get(s) ?? RULES.find(([, , re]) => re.test(s))?.[0]
    if (fact) return fact
    if (/^Walk\b/.test(s) && /^[\w /¬-]+$/.test(s)) return 'walk-fixture'
    if (s.length > 12 && s.split(' ').every((w) => specimen.has(w))) return 'adhesion-text'
    if (/^\/?[\w.]+$/.test(s) && s.split('_').every((p) => facts.get(p.replace(/^\//, '').split('.')[0]) === 'glyph-name' && /^[^.]+(\.(ss\d\d|sc|salt|swsh|init|fina|alt|flourish|roots|\w{2,8}))?$/.test(p))) return 'glyph-name'
    if ([...s.replace(/ /g, '')].every((c) => cells.has(c)) && s.split(' ').every((w) => [...w].length === 1)) return 'character'
  }
  const SPLITS = [/\n+/, / · /, / — /, /; /, /: /, / → /, / × /, /, /, / [ye] (?=[«\p{L}])/u]

  const explain = (raw: string, depth = 0): Told | null => {
    const s = tidy(raw)
    if (!s) return { how: 'punctuation', rows: [] }
    const known = memo.get(s)
    if (known) return known
    if ((failed.get(s) ?? 99) <= depth) return null
    failed.set(s, depth)
    const told = ((): Told | null => {
      const same = exact.get(s)
      if (same) return { how: 'inventory', rows: same.map((r) => r.key) }
      const fact = isData(s)
      if (fact) return { how: `data:${fact}`, rows: [] }
      const lower = s[0].toLowerCase() + s.slice(1)
      if (lower !== s && depth < 4) { const t = explain(lower, depth + 1); if (t && t.how === 'inventory') return t }
      const piece = pieces.get(s)
      if (piece) return { how: 'fragments', rows: piece.map((r) => r.key) }
      const pair = s.split(' ')
      if (pair.length === 2 && pair.every(isData)) return { how: 'data:glyph-name', rows: [] }
      if (depth > 5) return null
      for (const { row, parts, anchor, letters: weight } of templates) {
        if (!s.includes(anchor) || (weight < 4 && s.length > 200)) continue
        for (const holes of fill(parts, s)) {
          if (holes.some((x) => tidy(x) === s)) continue
          // little fixed text proves little: its holes take data or a whole row, never prose pieced together
          if (weight < 6 && !holes.every((x) => { const h = tidy(x), l = h.slice(0, 1).toLowerCase() + h.slice(1); return !h || exact.has(h) || exact.has(l) || exact.has(trimmed(h)) || isData(h) || isData(trimmed(h)) || SPLITS.some((by) => by.test(h) && h.split(by).every((y) => { const t = trimmed(tidy(y)); return !t || exact.has(t) || isData(t) || explain(t, depth + 2)?.how === 'inventory' })) || /^[^\p{L}]*(?:.*\d.*)$/u.test(h) || explain(h, depth + 1)?.how === 'inventory' && strong(h) })) continue
          const inner = all(holes, depth + 1)
          if (inner) return { how: 'inventory', rows: [row.key, ...inner] }
        }
      }
      const bare = trimmed(s)
      if (bare !== s) { const t = explain(bare, depth + 1); if (t) return { how: t.how === 'inventory' ? 'composition' : t.how, rows: t.rows } }
      for (const by of SPLITS) {
        const parts = s.split(by)
        if (parts.length < 2) continue
        const inner = all(parts, depth + 1)
        if (inner) return { how: 'composition', rows: inner }
      }
      return null
    })()
    if (told) memo.set(s, told)
    return told
  }

  /** A run of whole texts one after the other, as an accessible name or a sentence with inline marks is built. */
  const sequence = (s: string, most = 400): Told | null => {
    const words = tidy(s).split(' '), n = words.length
    if (n > most) return null
    const from: (string[] | null | undefined)[] = Array(n + 1)
    from[n] = []
    for (let i = n - 1; i >= 0; i--)
      for (let j = Math.min(n, i + 60); j > i; j--) {
        if (!from[j]) continue
        const part = words.slice(i, j).join(' '), told = exact.get(part) || pieces.get(part) ? { rows: (exact.get(part) ?? pieces.get(part))!.map((r) => r.key) } : isData(part) ? { rows: [] } : j - i > 1 || letters(part) > 1 ? explain(part, 3) : null
        if (told) { from[i] = [...told.rows, ...from[j]!]; break }
      }
    return from[0] ? { how: 'fragments', rows: from[0] } : null
  }
  /** Whether a rendered text is this very row, whatever other row would explain it too. */
  const isRow = (row: Row) => {
    const comment = row.kind === 'export' && row.text.includes('/*') ? tidy(row.text.replace(/\/\*([\s\S]*?)\*\//, '\u0000$1\u0000').split('\u0000')[1]) : null, text = comment ?? tidy(row.text.replace(/\\n/g, ' '))
    if (!text.includes('{')) { const bare = trimmed(text).toLowerCase() || text; return (s: string) => s === text || (bare.length > 1 && trimmed(s).toLowerCase() === bare) }
    const parts = text.split(HOLE).map((p) => p.trim()).filter((p, i, all) => p || i === 0 || i === all.length - 1)
    if (!parts.join('')) return () => false
    const anchor = parts.reduce((a, b) => (b.length > a.length ? b : a), '')
    return (s: string) => s.includes(anchor) && fill(parts, s).some((holes) => holes.every((h) => explain(h, 2) !== null))
  }
  return { explain, sequence, isRow }
}

/** Whether a longer text carries a row between word limits. Short rows are not told apart that way. */
export const carries = (row: Row) => {
  const parts = tidy(row.text).split(HOLE).map((p) => p.trim()).filter(Boolean), letter = /\p{L}/u
  if (letters(parts.join('')) < 6) return null
  return (s: string) => {
    let at = 0
    for (const [n, p] of parts.entries()) {
      let i = s.indexOf(p, at)
      while (i >= 0 && ((n === 0 && letter.test(p[0]) && letter.test(s[i - 1] ?? '')) || (n === parts.length - 1 && letter.test(p[p.length - 1]) && letter.test(s[i + p.length] ?? '')))) i = s.indexOf(p, i + 1)
      if (i < 0) return false
      at = i + p.length
    }
    return true
  }
}
