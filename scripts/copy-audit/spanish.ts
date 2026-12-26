/**
 * The Spanish left in the repository outside the visible texts (those are the rows of lib/inventory.ts).
 *
 *   bun scripts/copy-audit/spanish.ts           write docs/copy-audit/spanish-in-code.{json,md}
 *   bun scripts/copy-audit/spanish.ts --check   write nothing; fail if a document has no class, or if a saved name of the lexicon,
 *                                               or the line that shows it is saved, is gone
 *
 * The two files are the dated work list of PR 42 to PR 44, full of line numbers: any change of code moves them, so `--check` does not
 * compare them. **A new Spanish name or comment is therefore not reported.** PR 42 starts by writing the files again.
 * Which word is Spanish was judged once and is in spanish-lexicon.json; words in no list of it are printed.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { API } from 'typescript/async'
import { serverFS } from 'typescript/fs'
import { SyntaxKind as K, type Node } from 'typescript/ast'
import { extractAll, type Row } from './lib/inventory'
import { parsePy, parseTs, type Parsed, type Program } from './lib/parse'
import { commandRoot, git, onDisk, verdict } from './lib/tree'

type N = Node & Record<string, any>
type Lexicon = {
  spanish: Record<string, string>
  /** product and species names: flagged, never a rename candidate by themselves */
  proper: Record<string, string>
  /** spelled the same in both languages: treated as English */
  ambiguous: Record<string, string>
  english: string[]
  /** better suggestions than the word by word one */
  names: Record<string, string>
  /** names that are saved or exchanged: where, and the line that shows it as `file#text on that line` */
  data: Record<string, [group: string, ...evidence: string[]]>
  docs: Record<string, [cls: 'living' | 'dated' | 'translation', reason: string]>
}

const root = commandRoot({ installed: true })
const read = (file: string) => readFileSync(join(root, file), 'utf8').replace(/^\ufeff/, '').replace(/\r\n/g, '\n')
// the lexicon is the tool's own, like its rules; what it says of files is checked in the repository
const lexicon: Lexicon = JSON.parse(readFileSync(join(import.meta.dir, 'spanish-lexicon.json'), 'utf8'))
const { rows } = await extractAll(onDisk(root))
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const groupBy = <T>(xs: T[], key: (x: T) => string) => xs.reduce((out, x) => out.set(key(x), [...(out.get(key(x)) ?? []), x]), new Map<string, T[]>())

const tracked = git(root, ['ls-files', '-z']).toString().split('\0').filter(Boolean).sort(byText)
const OWN = /^(projects\/|scripts\/copy-audit\/|docs\/copy-audit\/)/
const paths = tracked.filter((f) => !OWN.test(f))
const BINARY = /\.(png|jpe?g|gif|webp|pdf|mp4|ttf|otf|woff2?|ico)$/i
const GENERATED = /(^|\/)(bun\.lock|uv\.lock)$|^propuestas\/builds\/|\.svg$/
const files = paths.filter((f) => !BINARY.test(f) && !GENERATED.test(f))
const source = new Map(files.map((f) => [f, read(f)]))

const TEST = /\.test\.tsx?$|\.fixture\.ts(x)?$|\/(test-fixtures|judge-cases|judge-fixtures)\.ts$/
const TS = /\.tsx?$/
const DOC = /\.(md|txt)$/
const packageOf = (file: string) => /^(apps|packages)\/[^/]+/.exec(file)?.[0] ?? (file.includes('/') ? file.split('/')[0] : '(root)')
const lineAt = (text: string) => {
  const starts = [0, ...[...text.matchAll(/\n/g)].map((m) => m.index + 1)]
  return (pos: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1 } return { line: lo + 1, col: pos - starts[lo] + 1 } }
}
const lines = new Map([...source].map(([f, t]) => [f, lineAt(t)]))

// ---- words
const wordsOf = (name: string) => (name.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2').match(/\p{L}+/gu) ?? []).map((w) => w.toLowerCase())
const has = (o: object, k: string) => Object.hasOwn(o, k)
const isSpanishWord = (w: string) => has(lexicon.spanish, w) || has(lexicon.proper, w)
const spanishIn = (name: string) => [...new Set(wordsOf(name).filter(isSpanishWord))]
const english = new Set(lexicon.english)

// ---- language of prose
const ES_STOP = new Set('el la los las un una unos unas de del al que en con por para se su sus lo le les es son está están ser como más pero si ya sin sobre entre cuando donde qué cada este esta estos estas ese esa eso cual quien porque también solo sólo hasta desde muy todo toda todos todas otro otra otros otras ni fue hay tiene puede letra letras'.split(' '))
const EN_STOP = new Set('the of and to is are be was were it its this that these those with for from by an or not but as at if when where which who what can will would should could has have had does do did so than then there here they them their we you your each every only also into over under more most one two all any'.split(' '))
for (const w of [...ES_STOP]) if (EN_STOP.has(w)) ES_STOP.delete(w), EN_STOP.delete(w)
type Lang = 'es' | 'en' | 'mixed' | 'unclear'
const SPANISH_RATIO = 0.7, ENGLISH_RATIO = 0.3, MIN_STOPS = 2
/** Quoted words and code are cited, not the language of the sentence. */
const uncited = (s: string) => s.replace(/`[^`]*`|«[^»]*»|“[^”]*”|"[^"\n]*"|https?:\/\/\S+|\b[a-z]{2}-[A-Z]{2}\b/g, ' ')
const languageOf = (text: string): Lang => {
  const words = uncited(text).toLowerCase().match(/\p{L}+/gu) ?? []
  const es = words.filter((w) => ES_STOP.has(w)).length, en = words.filter((w) => EN_STOP.has(w)).length
  if (es + en >= MIN_STOPS) return es / (es + en) >= SPANISH_RATIO ? 'es' : es / (es + en) <= ENGLISH_RATIO ? 'en' : 'mixed'
  const lexical = words.filter((w) => has(lexicon.spanish, w)).length
  if (es > en || (!en && lexical && lexical * 2 >= words.length)) return 'es'
  return en || words.some((w) => english.has(w)) ? 'en' : 'unclear'
}

// ---- parse
const parsed = new Map<string, Parsed>(), declared: { name: string; kind: string; file: string; pos: number }[] = []
const DECLARES: [number, string][] = [
  [K.VariableDeclaration, 'variable'], [K.FunctionDeclaration, 'function'], [K.FunctionExpression, 'function'], [K.ClassDeclaration, 'class'], [K.Parameter, 'parameter'], [K.BindingElement, 'variable'],
  [K.TypeAliasDeclaration, 'type'], [K.InterfaceDeclaration, 'interface'], [K.TypeParameter, 'type'], [K.PropertySignature, 'property'], [K.PropertyDeclaration, 'property'], [K.PropertyAssignment, 'property'],
  [K.ShorthandPropertyAssignment, 'property'], [K.MethodDeclaration, 'function'], [K.MethodSignature, 'function'], [K.EnumMember, 'property'],
]
const kindBySyntax = new Map(DECLARES)
{
  const api = new API({ cwd: root, fs: { directoryExists: serverFS.useOS, fileExists: serverFS.useOS, getAccessibleEntries: serverFS.useOS, realpath: serverFS.useOS, stat: serverFS.useOS, writeFile: serverFS.noop, removeFile: serverFS.noop, readFile: serverFS.useOS } })
  const program: Program = { sourceOf: async (f) => (await api.createSourceFile(`${root}/${f}`, source.get(f)!)).sourceFile, checkerOf: () => null, close: () => api.close() }
  try {
    for (const f of files.filter((x) => TS.test(x))) {
      const sf = await program.sourceOf(f)
      parsed.set(f, await parseTs(f, source.get(f)!, { ...program, sourceOf: async () => sf }))
      const visit = (n: N) => {
        const kind = kindBySyntax.get(n.kind), name = n.name as N | undefined
        if (kind && name && (name.kind === K.Identifier || name.kind === K.StringLiteral || name.kind === K.PrivateIdentifier)) declared.push({ name: name.text.replace(/^#/, ''), kind, file: f, pos: name.getStart(sf) })
        n.forEachChild((c) => (visit(c as N), undefined))
      }
      visit(sf as unknown as N)
    }
  } finally {
    await program.close()
  }
}
for (const f of files.filter((x) => x.endsWith('.py'))) parsed.set(f, parsePy(f, source.get(f)!))

const blank = (s: string) => s.replace(/[^\n]/g, ' ')
const masked = (text: string, spans: { pos: number; end: number }[]) => {
  const chars = text.split('')
  for (const { pos, end } of spans) for (let i = pos; i < end; i++) if (chars[i] !== '\n') chars[i] = ' '
  return chars.join('')
}

// ---- comments
type Comment = { file: string; from: number; to: number; text: string; pos?: number; end?: number }
const comments: Comment[] = []
const addComments = (file: string, code: string, pattern: RegExp) => {
  const at = lines.get(file)!
  let last: Comment | undefined, lastOwnLine = false
  for (const m of code.matchAll(pattern)) {
    const from = at(m.index).line, to = at(m.index + m[0].length - 1).line, text = source.get(file)!.slice(m.index, m.index + m[0].length)
    const ownLine = !code.slice(code.lastIndexOf('\n', m.index - 1) + 1, m.index).trim()
    // consecutive whole-line comments are one block
    if (last && ownLine && lastOwnLine && from === last.to + 1 && !/^(\/\*|<!--)/.test(text)) { last.to = to; last.end = m.index + m[0].length; last.text += `\n${text}` } else comments.push((last = { file, from, to, text, pos: m.index, end: m.index + m[0].length }))
    lastOwnLine = ownLine
  }
}
const HASH = /\.(ya?ml|toml|py)$|(^|\/)\.(env\.example|gitignore|gitattributes)$/
for (const f of files) {
  const text = source.get(f)!, p = parsed.get(f)
  if (TS.test(f)) {
    const literal = p!.lits.filter((l) => l.form !== 'markup'), regexes = p!.readers.filter((r) => r.how === 'regex').map((r) => ({ pos: r.pos, end: r.pos + r.operand.length }))
    addComments(f, masked(text, [...literal, ...regexes]), /\/\/[^\n]*|\/\*[\s\S]*?\*\//g)
  } else if (/\.swift$|\.jsonc$/.test(f)) addComments(f, text.replace(/"(?:\\.|[^"\\\n])*"/g, blank), /\/\/[^\n]*|\/\*[\s\S]*?\*\//g)
  else if (f.endsWith('.css')) addComments(f, text, /\/\*[\s\S]*?\*\//g)
  else if (f.endsWith('.html')) addComments(f, text, /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g)
  else if (f.endsWith('.py')) addComments(f, masked(text, p!.lits), /#[^\n]*/g)
  else if (HASH.test(f)) addComments(f, text.replace(/"[^"\n]*"|'[^'\n]*'/g, blank), /(?<=^|\s)#[^\n]*/g)
  for (const l of p?.lits.filter((l) => l.sinks[0] === 'py:docstring') ?? []) comments.push({ file: f, from: lines.get(f)!(l.pos).line, to: lines.get(f)!(l.end - 1).line, text: l.text })
}
const commentRows = [...new Set(comments.map((c) => c.file))].sort(byText).map((file) => {
  const mine = comments.filter((c) => c.file === file).map((c) => ({ ...c, lang: languageOf(c.text) })).sort((a, b) => a.from - b.from)
  const count = (lang: Lang) => mine.filter((c) => c.lang === lang).reduce((s, c) => s + c.to - c.from + 1, 0)
  const ranges = (lang: Lang) => mine.filter((c) => c.lang === lang).map((c) => (c.from === c.to ? `${c.from}` : `${c.from}-${c.to}`))
  return { file, spanish: count('es'), english: count('en'), mixed: count('mixed'), unclear: count('unclear'), spanishRanges: ranges('es'), mixedRanges: ranges('mixed') }
})

// ---- identifiers
const position = (file: string, pos: number) => `${file}:${lines.get(file)!(pos).line}`
const copyAt = new Set(rows.map((r) => `${r.file}:${r.line}:${r.col}`))
const isCopyRow = (file: string, pos: number) => { const { line, col } = lines.get(file)!(pos); return copyAt.has(`${file}:${line}:${col}`) }
type Seen = { name: string; kind: string; file: string; pos: number }
const seen: Seen[] = [...declared]
const NAME = /^[\p{L}_$.#-][\p{L}\p{N}_$.:~-]*$/u
const kindOfValue = (sinks: string[], text: string) => {
  const [first] = sinks
  if (/^\/(api|files)\//.test(text)) return 'route-segment'
  if (first === 'type') return 'union-value'
  if (/^call:(enum|literal)#0$/.test(first)) return 'enum-value'
  if (/^attr:data-testid$/.test(first)) return 'test-id'
  if (/^prop:(id|kind|status|use|intent|source|tag)$/.test(first)) return 'id-value'
  if (/^call:(get|set|drop|open|createObjectStore|getItem|setItem|transaction|objectStore)#0$/.test(first)) return 'key-or-field-name'
  return 'string-value'
}
for (const [f, p] of parsed) {
  if (!TS.test(f) || TEST.test(f)) continue
  for (const l of p.lits) {
    if (l.form === 'markup' || l.form === 'jsx' || l.sinks[0] === 'import') continue
    if (l.sinks.some((s) => s === 'attr:className')) {
      for (const m of l.text.matchAll(/(?<![\w{-])[a-z][\w-]*(?![\w}-])/g)) seen.push({ name: m[0], kind: 'css-class', file: f, pos: l.pos })
      continue
    }
    // names built around a value: `${id}-italica`, `abierta/${id}/`
    if (l.form === 'template' && !/\s/.test(l.text) && !/^\/(api|files)\//.test(l.text)) {
      for (const part of l.text.split(/\{\w+\}|[/?&=|]/)) { const name = part.replace(/^[-_.:~#]+|[-_.:~#]+$/g, ''); if (NAME.test(name)) seen.push({ name, kind: 'built-name', file: f, pos: l.pos }) }
    } else if (/^\/(api|files)\//.test(l.text)) for (const s of l.text.split(/[/?&=]/)) { if (NAME.test(s)) seen.push({ name: s, kind: 'route-segment', file: f, pos: l.pos }) }
    else {
      const kind = kindOfValue(l.sinks, l.text), name = l.text.replace(/^[./]+|[./:]+$/g, '')
      // a capitalised word that the inventory lists is copy
      if (NAME.test(name) && !/\.(ts|tsx|json|png|svg|md)$/.test(name) && !(isCopyRow(f, l.pos) && ((kind === 'string-value' && !/[-_:]/.test(name)) || /^\p{Lu}/u.test(name)))) seen.push({ name, kind, file: f, pos: l.pos })
    }
  }
}
for (const f of files.filter((x) => x.endsWith('.css'))) for (const m of source.get(f)!.replace(/\/\*[\s\S]*?\*\//g, blank).matchAll(/(?<![\w\d])(\.|--)([a-zA-Z_][\w-]*)/g)) seen.push({ name: m[2], kind: m[1] === '.' ? 'css-class' : 'css-variable', file: f, pos: m.index + m[1].length })
const OTHER_CODE: [RegExp, RegExp, string][] = [
  [/\.py$/, /\b(?:def|class)\s+(\w+)|^[ \t]*(\w+)\s*=(?!=)|\bfor\s+(\w+)\s+in\b/gm, 'python-name'],
  [/\.swift$/, /\b(?:func|let|var|struct|class|enum|case)\s+(\w+)|[(,]\s*(\w+)\s*:/g, 'swift-name'],
]
for (const [match, pattern, kind] of OTHER_CODE) for (const f of files.filter((x) => match.test(x))) for (const m of source.get(f)!.matchAll(pattern)) {
  const name = m.slice(1).find(Boolean)!
  seen.push({ name, kind, file: f, pos: m.index + m[0].indexOf(name) })
}

/** Code only: comments and sentences would count Spanish words that are not the identifier. */
const code = files.filter((f) => !DOC.test(f)).map((f) => {
  const text = masked(source.get(f)!, comments.filter((c) => c.file === f && c.pos !== undefined) as { pos: number; end: number }[])
  const prose = parsed.get(f)?.lits.filter((l) => l.form !== 'markup' && /\s/.test(l.text) && !l.sinks.includes('attr:className') && (l.form === 'jsx' || l.form === 'string' || l.form === 'py')) ?? []
  return { file: f, text: masked(text, prose) }
})
const tally = (pattern: RegExp) => {
  const out = new Map<string, { files: Set<string>; occurrences: number }>()
  for (const { file, text } of code) for (const [token] of text.matchAll(pattern)) {
    const t = out.get(token) ?? { files: new Set<string>(), occurrences: 0 }
    t.files.add(file); t.occurrences++; out.set(token, t)
  }
  return out
}
const plain = tally(/[\p{L}\p{N}_$]+/gu), dashed = tally(/[\p{L}\p{N}_$]+(?:-[\p{L}\p{N}_$]+)*/gu)

const sample = tracked.filter((f) => /^projects\/.+\.json$/.test(f)).map((f) => [f, read(f).split('\n')] as const)
const inSample = (name: string) => {
  const quoted = `"${name}"`
  // as a key or an id-like value: the same word inside a label or a message is copy
  for (const [f, ls] of sample) { const i = ls.findIndex((l) => l.includes(quoted) && !/^\s*"(message|title|label|rationale|note|family|description|text|purpose|name)": /.test(l)); if (i >= 0) return `${f}:${i + 1}` }
}
const problems: string[] = []
const evidenceOf = (ref: string) => {
  const [file, ...rest] = ref.split('#'), needle = rest.join('#'), i = source.get(file)?.split('\n').findIndex((l) => l.includes(needle)) ?? -1
  if (i < 0) problems.push(`data evidence not found: ${ref}`)
  return `${file}:${i + 1}`
}

const camel = (name: string) => {
  const out = name.replace(/\p{L}+?(?=\p{Lu}|[^\p{L}]|$)|\p{Lu}+/gu, (part) => {
    const en = has(lexicon.spanish, part.toLowerCase()) ? lexicon.spanish[part.toLowerCase()] : null
    if (!en) return part
    const words = en.split(/[ -]/), kebab = name.includes('-'), snake = name.includes('_')
    if (part === part.toUpperCase() && part.length > 1) return words.join('_').toUpperCase()
    const joined = words.map((w, i) => (i && !kebab && !snake ? w[0].toUpperCase() + w.slice(1) : w)).join(kebab ? '-' : snake ? '_' : '')
    return /^\p{Lu}/u.test(part) ? joined[0].toUpperCase() + joined.slice(1) : joined
  })
  return out
}
const grouped = groupBy(seen.filter((s) => spanishIn(s.name).length), (s) => s.name)
const identifiers = [...grouped].sort(([a], [b]) => byText(a, b)).map(([name, all]) => {
  const at = all.sort((a, b) => +TEST.test(a.file) - +TEST.test(b.file) || byText(a.file, b.file) || a.pos - b.pos)[0]
  const words = spanishIn(name), count = (name.includes('-') ? dashed : plain).get(name)
  const listed = has(lexicon.data, name) ? lexicon.data[name] : null, saved = inSample(name)
  const data = !!listed || !!saved
  const evidence = [...new Set([...(listed?.slice(1).map(evidenceOf) ?? []), ...(saved ? [saved] : [])])]
  const properOnly = words.every((w) => has(lexicon.proper, w))
  // words a proof sheet or a panel shows, never declared as a name
  const display = !data && all.every((s) => s.kind === 'string-value' || s.kind === 'built-name') && (all.every((s) => s.file.startsWith('scripts/')) || /^\p{Lu}|[áéíóúñ]/u.test(name))
  return {
    name, words, kind: display ? 'display-text' : at.kind, kinds: [...new Set(all.map((s) => s.kind))].sort(byText), declaredAt: position(at.file, at.pos),
    files: count?.files.size ?? new Set(all.map((s) => s.file)).size, occurrences: count?.occurrences ?? all.length,
    suggested: has(lexicon.names, name) ? lexicon.names[name] : properOnly ? name : camel(name),
    package: packageOf(at.file), testOnly: all.every((s) => TEST.test(s.file)), properName: properOnly, data,
    ...(data && { savedIn: listed?.[0] ?? 'Ids and keys found in the tracked sample projects', dataEvidence: evidence }),
  }
})
for (const name of Object.keys(lexicon.data)) if (!grouped.has(name)) problems.push(`data name not found among the identifiers: ${name}`)

// ---- file names
const folders = [...new Set(paths.flatMap((f) => f.split('/').slice(0, -1).map((_, i, all) => `${all.slice(0, i + 1).join('/')}/`)))]
const fileNames = [...folders, ...paths].sort(byText).flatMap((path) => {
  const base = path.replace(/\/$/, '').split('/').pop()!, stem = base.replace(/(\.test|\.fixture)?\.[a-z0-9]+$/i, ''), words = spanishIn(base)
  if (!words.length || (path.startsWith('propuestas/builds/') && !path.endsWith('/'))) return []
  const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const needle = path.endsWith('/') ? new RegExp(`(?<![\\w-])${escaped(base)}/|/${escaped(base)}(?![\\w-])`) : new RegExp(`${escaped(base)}|['"/]${escaped(stem)}['"]${/^(scripts|docs|propuestas)\//.test(path) ? `|${escaped(path.replace(/\.ts$/, ''))}` : ''}`)
  const referencedBy = [...source].flatMap(([f, text]) => (f === path ? [] : text.split('\n').flatMap((l, i) => (needle.test(l) ? [`${f}:${i + 1}`] : []))))
  const en = base.replace(/[\p{L}]+/gu, (w) => (has(lexicon.spanish, w.toLowerCase()) ? lexicon.spanish[w.toLowerCase()].replace(/ /g, '-') : w))
  const suggested = has(lexicon.names, base) ? lexicon.names[base] : en
  return [{ path, words, suggested, properName: words.every((w) => has(lexicon.proper, w)), referenced: referencedBy.length, referencedBy: referencedBy.slice(0, 12) }]
})

// ---- tests
const spanishRows = rows.filter((r) => (r.lang === 'es' || r.lang === 'mixed') && !TEST.test(r.file)), allRows = new Set(rows.map((r) => r.text))
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const templates = spanishRows.filter((r) => /\{\w+\}/.test(r.text) && r.text.replace(/\{\w+\}/g, '').trim().length >= 8).map((r) => ({ r, re: new RegExp(r.text.split(/\{\w+\}/).map(escape).join('[\\s\\S]*?')) }))
const looksSpanish = (s: string) => /[áéíóúñ¿¡«]/i.test(s) || (s.toLowerCase().match(/\p{L}+/gu) ?? []).some((w) => has(lexicon.spanish, w) && !english.has(w)) && languageOf(s) !== 'en'
/** The Spanish text of the interface that an asserted string or pattern takes its words from. */
const copyFor = (text: string, regex?: RegExp) => {
  if (regex) {
    const hits = spanishRows.filter((r) => regex.test(r.text))
    return hits.length && hits.length <= 20 && looksSpanish(regex.source) ? hits[0] : undefined
  }
  const t = text.trim()
  // ids, keys and HTTP methods are not copy
  if (t.length < 3 || /^([\p{Ll}\d_./~:-]+|[A-Z_]+)$/u.test(t)) return undefined
  // only words the identifiers use in English: a name, not Spanish copy
  if (wordsOf(t).every((w) => english.has(w))) return undefined
  return spanishRows.find((r) => r.text === t) ?? (looksSpanish(t) || (/\s/.test(t) && !allRows.has(t)) ? (t.length >= 6 ? spanishRows.find((r) => r.text.includes(t)) : undefined) ?? templates.find((x) => x.re.test(t))?.r : undefined)
}
/** Spanish of its own, beyond what it quotes: an expected sentence or label rather than a letter or an id. */
const sentenceIn = (s: string) => {
  const own = s.replace(/«[^»]*»|\{\w+\}|\\[a-z]|[^\p{L}\s]+/gu, ' ').trim()
  return ((/\s/.test(own) && /\s/.test(s)) || /^\p{Lu}\p{Ll}+$/u.test(own)) && languageOf(own) !== 'en'
}
const ASSERT = /^(call:(toBe|toEqual|toStrictEqual|toContain|toContainEqual|toMatch|toMatchObject|toThrow|toThrowError|toHaveBeenCalledWith|toHaveProperty|includes)#\d|compare|on:includes)/
type TestRow = { at: string; type: 'title' | 'message' | 'asserts-copy' | 'uses-copy' | 'spanish-id' | 'other-spanish'; text: string; copy?: string }
const tests: TestRow[] = [...parsed].filter(([f]) => TEST.test(f)).flatMap(([f, p]) => {
  const out: (TestRow & { pos: number })[] = []
  const add = (pos: number, type: TestRow['type'], text: string, copy?: Row) => out.push({ pos, at: position(f, pos), type, text: text.slice(0, 160), ...(copy && { copy: `${copy.file}:${copy.line}` }) })
  for (const l of p.lits) {
    if (l.form === 'markup' || ['import', 'type'].includes(l.sinks[0])) continue
    const first = l.sinks[0], title = /^call:(test|it|describe|each|\?|if|skipIf|todoIf)(\(\))?#0$/.test(first), message = /^call:expect#1$/.test(first)
    if (title || message) { if (looksSpanish(l.text) && ['es', 'mixed'].includes(languageOf(l.text))) add(l.pos, /^[\p{Ll}\d_./~:-]+$/u.test(l.text) ? 'spanish-id' : title ? 'title' : 'message', l.text); continue }
    const asserted = l.sinks.some((s) => ASSERT.test(s)), copy = copyFor(l.text)
    if (copy) add(l.pos, asserted ? 'asserts-copy' : 'uses-copy', l.text, copy)
    else if (looksSpanish(l.text)) add(l.pos, /^[\p{Ll}\d_./~:-]+$/u.test(l.text) ? 'spanish-id' : asserted && sentenceIn(l.text) ? 'asserts-copy' : 'other-spanish', l.text)
  }
  for (const r of p.readers.filter((x) => x.how === 'regex')) {
    const m = /^\/([\s\S]*)\/(\w*)$/.exec(r.operand)!, copy = copyFor('', new RegExp(m[1], m[2].replace(/[gy]/g, '')))
    if (copy) add(r.pos, 'asserts-copy', r.operand, copy)
    else if (looksSpanish(m[1])) add(r.pos, /\.(toMatch|toThrow|toThrowError|toContain|toEqual)\(/.test(source.get(f)!.split('\n')[lines.get(f)!(r.pos).line - 1]) && sentenceIn(m[1]) ? 'asserts-copy' : 'other-spanish', r.operand)
  }
  return out.sort((a, b) => a.pos - b.pos).map(({ pos: _, ...row }) => row)
})

// ---- documents
const docs = files.filter((f) => DOC.test(f)).map((file) => {
  const prose = source.get(file)!.replace(/```[\s\S]*?```/g, '')
  const blocks = prose.split(/\n\s*\n|\n(?=[-|#*]|\d+\.)/).filter((b) => /\p{L}/u.test(b)).map((b) => ({ lang: languageOf(b), size: (b.match(/\p{L}+/gu) ?? []).length }))
  const words = (lang: Lang) => blocks.filter((b) => b.lang === lang).reduce((s, b) => s + b.size, 0)
  const es = words('es') + words('mixed') / 2, en = words('en') + words('mixed') / 2, share = es + en ? es / (es + en) : 0
  const [cls, reason] = lexicon.docs[file] ?? (problems.push(`document without a class: ${file}`), ['dated', '?'])
  return { file, language: share >= 0.8 ? 'Spanish' : share <= 0.2 ? 'English' : 'mixed', spanishShare: Math.round(share * 100) / 100, lines: source.get(file)!.split('\n').length, words: (source.get(file)!.match(/\p{L}+/gu) ?? []).length, class: cls, reason }
})

// ---- configuration, CI, scripts and the pipeline
const CONFIG = /^(\.[^/]+(\/|$)|package\.json|(apps|packages)\/[^/]+\/(package\.json|tsconfig\.json|vite\.config\.ts)|tsconfig\.json|opencode\.jsonc|pipeline\/)/
const other = files.filter((f) => CONFIG.test(f) && !DOC.test(f)).flatMap((file) => source.get(file)!.split('\n').flatMap((text, i) => {
  const words = spanishIn(text).filter((w) => !english.has(w)), accented = /[áéíóúñ¿¡]/i.test(text) && languageOf(text) !== 'en'
  return words.length || accented ? [{ at: `${file}:${i + 1}`, words, text: text.trim().slice(0, 160) }] : []
}))

// ---- output
const unknown = new Map<string, number>()
for (const s of [...seen.map((x) => x.name), ...paths.filter((p) => !p.startsWith('propuestas/builds/'))]) for (const w of wordsOf(s)) if (w.length > 1 && !isSpanishWord(w) && !english.has(w) && !has(lexicon.ambiguous, w)) unknown.set(w, (unknown.get(w) ?? 0) + 1)

const count = <T>(xs: T[], key: (x: T) => string) => Object.fromEntries([...groupBy(xs, key)].sort(([a, x], [b, y]) => y.length - x.length || byText(a, b)).map(([k, v]) => [k, v.length]))
const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
const names = identifiers.filter((i) => i.kind !== 'display-text')
const totals = {
  identifiers: { names: names.length, displayText: identifiers.length - names.length, data: names.filter((i) => i.data).length, properNameOnly: names.filter((i) => i.properName).length, testOnly: names.filter((i) => i.testOnly).length, renameCandidates: names.filter((i) => !i.data && !i.properName).length, occurrences: sum(names, (i) => i.occurrences), byPackage: count(names, (i) => i.package) },
  fileNames: { paths: fileNames.length, referenced: fileNames.filter((f) => f.referenced).length, properNameOnly: fileNames.filter((f) => f.properName).length, byPackage: count(fileNames, (f) => packageOf(f.path.replace(/\/$/, ''))) },
  comments: { spanishLines: sum(commentRows, (c) => c.spanish), englishLines: sum(commentRows, (c) => c.english), mixedLines: sum(commentRows, (c) => c.mixed), unclearLines: sum(commentRows, (c) => c.unclear), filesWithSpanish: commentRows.filter((c) => c.spanish).length, spanishByPackage: Object.fromEntries([...groupBy(commentRows.filter((c) => c.spanish), (c) => packageOf(c.file))].map(([k, v]) => [k, sum(v, (c) => c.spanish)])) },
  tests: { ...count(tests, (t) => t.type), byPackage: count(tests, (t) => packageOf(t.at.split(':')[0])) },
  docs: { documents: docs.length, byClassAndLanguage: count(docs, (d) => `${d.class} ${d.language}`) },
  other: { lines: other.length, files: new Set(other.map((o) => o.at.split(':')[0])).size },
}
const method = {
  lexicon: 'scripts/copy-audit/spanish-lexicon.json',
  comments: `a block is Spanish when Spanish function words / (Spanish + English ones) >= ${SPANISH_RATIO}, English when <= ${ENGLISH_RATIO}, else mixed; under ${MIN_STOPS} function words the lexicon decides, or it is unclear`,
  properNames: lexicon.proper,
  ambiguous: lexicon.ambiguous,
}
const list = (xs: object[]) => `[\n${xs.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]`
const json = `{\n  "method": ${JSON.stringify(method)},\n  "totals": ${JSON.stringify(totals)},\n${Object.entries({ identifiers, fileNames, comments: commentRows, tests, docs, other }).map(([k, v]) => `  "${k}": ${list(v)}`).join(',\n')}\n}\n`

const table = (head: string[], body: (string | number)[][]) => [head, head.map(() => '---'), ...body].map((r) => `| ${r.map((c) => String(c).replace(/\|/g, '\\|')).join(' | ')} |`).join('\n')
const pairs = (o: object) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(', ')
const top = names.filter((i) => !i.testOnly).sort((a, b) => b.occurrences - a.occurrences || byText(a.name, b.name)).slice(0, 20)
const asserting = count(tests.filter((t) => t.type === 'asserts-copy'), (t) => t.at.split(':')[0]), using = count(tests.filter((t) => t.type === 'uses-copy'), (t) => t.at.split(':')[0])
const md = `# Spanish left in the code

Generated by \`bun scripts/copy-audit/spanish.ts\`: a dated list, not compared by \`--check\`. Visible interface texts are not here: see \`inventory.json\`. Every row behind these numbers is in the JSON.

## Totals

- **Identifiers**: ${totals.identifiers.names} distinct names with a Spanish word. ${totals.identifiers.data} are saved or exchanged data, ${totals.identifiers.properNameOnly} are only a product or species name (some of them also data), ${totals.identifiers.renameCandidates} are rename candidates. Found in tests only: ${totals.identifiers.testOnly}. Not counted: ${totals.identifiers.displayText} strings that are only shown (proof sheets, sample words, group titles), kind \`display-text\` in the JSON. By package of first declaration: ${pairs(totals.identifiers.byPackage)}.
- **File and folder names**: ${totals.fileNames.paths}, of which ${totals.fileNames.referenced} are referred to by some file and ${totals.fileNames.properNameOnly} are Spanish only by a proper name. ${pairs(totals.fileNames.byPackage)}.
- **Comment lines**: ${totals.comments.spanishLines} Spanish in ${totals.comments.filesWithSpanish} files, ${totals.comments.mixedLines} mixed, ${totals.comments.englishLines} English, ${totals.comments.unclearLines} unclear. Spanish by package: ${pairs(totals.comments.spanishByPackage) || 'none'}.
- **Tests**: ${pairs(count(tests, (t) => t.type))}. Of the asserts-copy, ${tests.filter((t) => t.type === 'asserts-copy' && t.copy).length} match an inventory text and ${tests.filter((t) => t.type === 'asserts-copy' && !t.copy).length} are Spanish expectations that match none. By package: ${pairs(totals.tests.byPackage)}.
- **Documents**: ${totals.docs.documents} (${pairs(totals.docs.byClassAndLanguage)}).
- **Configuration, CI and pipeline**: ${totals.other.lines} lines; files: ${totals.other.files}.

## Twenty most used Spanish identifiers

${table(['Name', 'Occurrences', 'Files', 'Suggested', 'Data', 'First declared'], top.map((i) => [`\`${i.name}\``, i.occurrences, i.files, `\`${i.suggested}\``, i.data ? 'yes' : '', i.declaredAt]))}

## Do not rename without a migration

Names with \`data: true\`, by where they are saved or exchanged. The evidence line of each is \`dataEvidence\` in the JSON.

${[...groupBy(identifiers.filter((i) => i.data), (i) => i.savedIn!)].sort(([a], [b]) => byText(a, b)).map(([group, xs]) => `- **${group}**: ${xs.map((i) => `\`${i.name}\``).join(', ')}`).join('\n')}

## Tests that depend on Spanish copy

\`asserts\`: a Spanish string or pattern is in an expectation; most match a text of the inventory, which the JSON row names in \`copy\`. \`uses\`: it matches one but only feeds or finds something. Change them with the copy. Other Spanish literals in tests are in the JSON: \`spanish-id\` (ids and data values) and \`other-spanish\` (fixtures and input text).

${table(['File', 'Asserts', 'Uses'], [...new Set([...Object.keys(asserting), ...Object.keys(using)])].sort(byText).map((f) => [f, asserting[f] ?? 0, using[f] ?? 0]))}

## Names with more than one use

Only the use the evidence line cites is frozen: \`contorno\` (the espinas seed stream; the drawing grade and the fitness check of the same name can be renamed), \`cortes\` (skin id and knob), \`espina\` and \`fractura\` (ids; identifiers built on the word, such as \`fracturaFea\`, are free).

Checked and not stored, so not data: the breeding levels \`menos|media|mas\` (\`packages/engine/src/breed.ts:5\`; a lettering proposal stores only a style patch and writes the lineage into its rationale, \`criaderoProposal\` in \`packages/lettering/src/breed.ts\`), and the liquid preset ids (\`packages/lettering/src/liquid/style.ts:63\`; a preset applies its style values, \`LetteringInspector.tsx\` does not write its id).

## File and folder names

${table(['Path', 'Suggested', 'References'], fileNames.map((f) => [f.path, f.properName ? 'keep (proper name)' : f.suggested, f.referenced]))}

## Documents

living: README, AGENTS.md, CLAUDE.md, the stack brief, and what AGENTS.md tells agents to judge work against. dated: designs, plans, briefs, analyses and research with a date or a past decision, linked or not.

${table(['Document', 'Language', 'Class', 'Why'], [...docs].sort((a, b) => byText(a.class, b.class) || byText(a.file, b.file)).map((d) => [d.file, d.language, d.class, d.reason]))}

## Method and limits

- A word is Spanish when the lexicon says so; it was judged once, by hand. A new Spanish word is not flagged until added: the script prints the words it does not know.
- Proper names (${Object.keys(lexicon.proper).join(', ')}) are flagged with \`properName\`; renaming them is a product decision. Words spelled alike in both languages (${Object.keys(lexicon.ambiguous).join(', ')}) are treated as English, so a Spanish use of them is missed.
- \`data\` is a hand list in the lexicon plus any name found quoted in a tracked sample project. It is not a data-flow analysis: check the persistence code before renaming a name that is not listed. Saved data also holds Spanish sentences (history messages, notes, proposal titles); those are copy, marked \`persisted\` in the inventory.
- Names are matched as text: \`occurrences\` adds up unrelated things that share a name, and skips comments, documents and strings with spaces. Names built at run time are not seen.
- Comments: ${method.comments}. Short comments are the weakest, and an English comment that cites Spanish labels without quotes counts as Spanish or mixed.
- Tests: \`spanish-id\` is one Spanish id or data value (\`neutra\`, \`romana\`); renaming code does not change it unless the value is migrated.
- Test matching compares strings with inventory texts; an expectation built from pieces, a snapshot or a value computed elsewhere is missed, and a short common phrase can match a text it does not test.
- Not scanned: \`projects/\` (read only as evidence), lockfiles, binary files (including text drawn inside images, PDFs and fonts), SVG renderings, \`propuestas/builds/\`, and the audit's own folders. Python and Swift names are read with regular expressions.
- Suggested names are word by word unless the lexicon gives one; check word order.
`

const outputs = { 'docs/copy-audit/spanish-in-code.json': json, 'docs/copy-audit/spanish-in-code.md': md }
if (unknown.size) console.log(`unknown words (${unknown.size}): ${[...unknown].sort(([a, x], [b, y]) => y - x || byText(a, b)).map(([w]) => w).join(' ')}`)
console.log(JSON.stringify(totals))
if (!process.argv.includes('--check')) for (const [f, text] of Object.entries(outputs)) writeFileSync(join(root, f), text)
if (problems.length) console.error(problems.join('\n'))
process.exit(verdict('spanish.ts', problems))
