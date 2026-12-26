/**
 * Every literal of a source file, with the place its value goes to.
 *
 * Parser: `typescript/async` (TypeScript 7). The package root no longer exports a compiler API and `typescript/sync` needs Node's
 * private pipe handles, which Bun lacks; the async client works under Bun on every platform and gives the real AST and the checker.
 * The checker answers one question here: is the value expected at this place one of a closed set of literals (a key), or any string?
 */
import { API, TypeFlags, type Checker, type Type } from 'typescript/async'
import { serverFS } from 'typescript/fs'
import { SyntaxKind as K, type Node, type SourceFile } from 'typescript/ast'
import type { Tree } from './tree'

export type Variable = { name: string; expr: string }
export type Lit = {
  file: string
  pos: number
  end: number
  /** the message as a template, its substitutions as {name} */
  text: string
  raw: string
  form: 'string' | 'template' | 'jsx' | 'css' | 'html' | 'markup' | 'py'
  variables: Variable[]
  /** where the value goes, nearest first: `prop:title`, `call:toast#0`, `attr:aria-label`, `jsx`… */
  sinks: string[]
  /** tag of the element that shows it, its class names and role */
  el?: { tag: string; cls: string; role: string }
  symbol: string | null
  /** what the type checker expects here */
  expects: 'keys' | 'string' | 'unknown'
  /** the literal this one is spliced into */
  within?: Lit
  /** this JSX text or string is part of the message anchored at another literal */
  mergedInto?: Lit
  glued: boolean
  plural: string | null
  /** markup: its visible texts are literals of their own */
  html?: boolean
}
export type Reader = { file: string; pos: number; how: string; operand: string }
export type LocaleFix = { file: string; pos: number; code: string }
/** `spliced`: identifiers whose value ends up inside another string or a JSX sentence of the file. */
export type Parsed = { file: string; source: string; lits: Lit[]; readers: Reader[]; locales: LocaleFix[]; spliced: Set<string>; pluralHelpers: Set<string> }

type N = Node & Record<string, any>
export const LETTER = /\p{L}/u
const VISIBLE = /[^\s]/
const squash = (s: string) => s.replace(/\s+/g, ' ')

const INLINE = new Set(['b', 'i', 'em', 'strong', 'code', 'kbd', 's', 'u', 'a', 'span', 'small', 'mark', 'sub', 'sup', 'br'])
/** Methods that hand the string on, changed or not. */
const PASS = new Set(['trim', 'filter', 'join', 'concat', 'slice', 'toUpperCase', 'toLowerCase', 'padStart', 'padEnd', 'replace', 'replaceAll', 'flat', 'repeat', 'sort', 'reverse', 'map', 'flatMap', 'trimEnd', 'trimStart', 'toString', 'at', 'normalize', 'pop', 'find'])
const PASS_CALLBACK = new Set(['map', 'flatMap', 'from'])
const COMPARE = new Set([K.EqualsEqualsToken, K.EqualsEqualsEqualsToken, K.ExclamationEqualsToken, K.ExclamationEqualsEqualsToken, K.LessThanToken, K.GreaterThanToken])
const ONE = /(?<!\bedition )(?:[!=]==|>|<=)\s*1\b(?!\.)|(?:<|>=)\s*2\b(?!\.)/
const ENTITIES: Record<string, string> = { nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', hellip: '…' }

/** JSX drops line breaks and the indentation around them. */
const jsxCook = (s: string) => {
  const lines = s.split('\n')
  return lines.map((l, i) => { const a = i ? l.replace(/^[ \t]+/, '') : l; return i < lines.length - 1 ? a.replace(/[ \t]+$/, '') : a }).filter((l, i) => l || (lines.length === 1 && i === 0)).join(' ')
    .replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? m))
}

const kids = (n: N) => { const out: N[] = []; n.forEachChild((c) => { out.push(c as N); return undefined }); return out }
const contains = (n: N, kinds: number[]): boolean => kinds.includes(n.kind) || kids(n).some((c) => contains(c, kinds))
const JSX = [K.JsxElement, K.JsxSelfClosingElement, K.JsxFragment]
const isString = (n: N) => n.kind === K.StringLiteral || n.kind === K.NoSubstitutionTemplateLiteral
const unwrap = (n: N): N => ([K.ParenthesizedExpression, K.AsExpression, K.NonNullExpression, K.SatisfiesExpression, K.AwaitExpression].includes(n.kind) ? unwrap(n.expression) : n)

/** Name of a substitution: its identifier, last property or, for a method, what it is called on. */
const nameOf = (e: N): string | null => {
  const n = unwrap(e)
  if (n.kind === K.Identifier) return n.text
  if (n.kind === K.PropertyAccessExpression) return n.name.text
  if (n.kind === K.CallExpression) return n.expression.kind === K.PropertyAccessExpression ? nameOf(n.expression.expression) ?? n.expression.name.text : nameOf(n.expression)
  if (n.kind === K.ElementAccessExpression) return nameOf(n.expression)
  if (n.kind === K.BinaryExpression && [K.QuestionQuestionToken, K.BarBarToken].includes(n.operatorToken.kind)) return nameOf(n.left)
  return null
}
const namer = (sf: SourceFile) => {
  const variables: Variable[] = []
  let anonymous = 0
  const slot = (e: N) => {
    const base = nameOf(e), expr = squash(sf.text.slice(e.getStart(sf), e.end)), known = base && variables.find((v) => v.expr === expr)
    if (known) return `{${known.name}}`
    const free = (b: string) => { let name = b; for (let i = 2; variables.some((v) => v.name === name); i++) name = `${b}${i}`; return name }
    const name = base ? free(base) : String(anonymous++)
    variables.push({ name, expr })
    return `{${name}}`
  }
  return { variables, slot }
}

export type Program = { sourceOf: (file: string) => Promise<SourceFile>; checkerOf: (file: string) => Checker | null; close: () => Promise<void> }
/** Web sources belong to the dashboard's program and the rest to the root one; a file in neither is parsed alone, without types. */
export const openPrograms = async ({ root, read, folder }: Tree): Promise<Program> => {
  const at = (f: string) => `${root}/${f}`
  /** Path inside the tree; null for a dependency or a file of the system, which the compiler reads from the disk. */
  const inside = (name: string) => { const f = name.replace(/\\/g, '/'); return f === root ? '' : f.startsWith(`${root}/`) && !/(^|\/)node_modules(\/|$)/.test(f.slice(root.length + 1)) ? f.slice(root.length + 1) : null }
  // the compiler reads what this script reads, so a CRLF checkout gives the same positions
  const readFile = (name: string) => { const f = inside(name); return f && /\.tsx?$/.test(f) ? read(f) : serverFS.useOS }
  const disk = { directoryExists: serverFS.useOS, fileExists: serverFS.useOS, getAccessibleEntries: serverFS.useOS, realpath: serverFS.useOS, stat: serverFS.useOS, writeFile: serverFS.noop, removeFile: serverFS.noop, readFile } as const
  // a commit is not on the disk: its files and folders are answered from git, its dependencies are those installed here
  const commit = folder && {
    ...disk,
    fileExists: (name: string) => { const f = inside(name); return f === null ? serverFS.useOS : folder.files.has(f) },
    directoryExists: (name: string) => { const f = inside(name); return f === null ? serverFS.useOS : folder.entries.has(f) },
    getAccessibleEntries: (name: string) => {
      const f = inside(name), here = f === null ? null : folder.entries.get(f)
      return f === null ? serverFS.useOS : { files: here?.files ?? [], directories: here?.directories ?? [], symlinks: undefined }
    },
    readFile: (name: string) => { const f = inside(name); return f === null ? serverFS.useOS : folder.files.has(f) ? read(f) : undefined },
  }
  const api = new API({ cwd: root, fs: commit ?? disk })
  const open = async (config: string) => (await api.createSnapshot({ openProjects: [at(config)] })).getProjects()[0]
  const [lab, web] = [await open('tsconfig.json'), await open('apps/web/tsconfig.json')], owner = (f: string) => (f.startsWith('apps/web/') ? web : lab)
  const typed = new Set<string>()
  return {
    sourceOf: async (f) => {
      const own = await owner(f).program.getSourceFile(at(f))
      return own ? (typed.add(f), own) : (await api.createSourceFile(at(f), read(f))).sourceFile
    },
    checkerOf: (f) => (typed.has(f) ? owner(f).checker : null),
    close: () => api.close(),
  }
}

const FREE = TypeFlags.String | TypeFlags.Any | TypeFlags.Unknown | TypeFlags.TemplateLiteral
const expectation = async (t: Type | undefined): Promise<Lit['expects']> => {
  if (!t) return 'unknown'
  const parts = t.flags & TypeFlags.Union ? await (t as unknown as { getTypes: () => Promise<readonly Type[]> }).getTypes() : [t]
  if (parts.some((p) => p.flags & FREE)) return 'string'
  return parts.some((p) => p.flags & TypeFlags.StringLiteral) ? 'keys' : 'unknown'
}

/** Text a person reads inside markup held in a string: what is between tags, and the attributes that speak. */
const markupPieces = (masked: string) => {
  const out: { at: number; end: number; sink: string; tag: string }[] = []
  const body = masked.replace(/<(style|script)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, (m) => m.replace(/[^\n]/g, '\u0001'))
  for (const m of body.matchAll(/\s(title|alt|aria-label|placeholder)="([^"]*)"/g)) if (LETTER.test(m[2].replace(/[\uE000\u0001]/g, ''))) out.push({ at: m.index + m[0].length - 1 - m[2].length, end: m.index + m[0].length - 1, sink: `attr:${m[1]}`, tag: '' })
  const bare = body.replace(/<\/?[a-z!][^<>]*(>|$)|^[^<>]*>|\\[nt]/gi, (m) => m.replace(/[^\n]/g, '\u0001'))
  for (const m of bare.matchAll(/[^\u0001]+/g)) {
    if (!LETTER.test(m[0].replace(/\uE000/g, ''))) continue
    const lead = m[0].length - m[0].trimStart().length, tag = /<([a-z][\w-]*)[^<>]*>$/i.exec(masked.slice(0, m.index))?.[1] ?? ''
    out.push({ at: m.index + lead, end: m.index + m[0].trimEnd().length, sink: 'markup', tag })
  }
  return out.sort((a, b) => a.at - b.at)
}
/** Markup, and not a sentence that names a tag or a <placeholder>: it opens with one, or closes one. */
export const isMarkup = (s: string) => /^\s*<(!doctype|\/?(svg|html|text|path|g|rect|circle|div|p|span|line|filter|image|defs|title|h\d|section|input|label|style|fe\w+|mask|clipPath|linearGradient|radialGradient|use|stop|pattern|tspan|b|table|t[rdh])\b)/i.test(s) || /<\/(svg|html|text|g|div|p|span|filter|title|h\d|section|label|style|b)>|\s\/>/i.test(s)

export const parseTs = async (file: string, source: string, program: Program): Promise<Parsed> => {
  const sf = await program.sourceOf(file), checker = program.checkerOf(file)
  const lits: Lit[] = [], readers: Reader[] = [], locales: LocaleFix[] = [], spliced = new Set<string>(), pluralHelpers = new Set<string>()
  const byNode = new Map<N, Lit>(), src = (n: N) => sf.text.slice(n.getStart(sf), n.end), short = (n: N) => squash(src(n))
  const calleeOf = (e: N): string => { const n = unwrap(e); return n.kind === K.PropertyAccessExpression ? n.name.text : n.kind === K.Identifier ? n.text : n.kind === K.ImportKeyword ? 'import' : n.kind === K.CallExpression ? `${calleeOf(n.expression)}()` : '?' }
  const nameText = (n: N | undefined): string => (!n ? '?' : n.kind === K.Identifier || isString(n) || n.kind === K.PrivateIdentifier ? n.text : short(n).slice(0, 40))

  const symbolOf = (n: N): string | null => {
    const path: string[] = []
    for (let c = n; c.parent; c = c.parent as N) {
      const p = c.parent as N
      if ([K.VariableDeclaration, K.FunctionDeclaration, K.ClassDeclaration].includes(p.kind) && p.name) path.unshift(nameText(p.name))
      else if (p.kind === K.PropertyAssignment && p.initializer === c) path.unshift(nameText(p.name))
    }
    return path.length ? path.slice(0, 2).join('.') : null
  }

  /** Follow the value of `node` outwards to the places that receive it. */
  const follow = (node: N) => {
    const sinks: string[] = [], conds: string[] = []
    let glued = false, withinNode: N | undefined, el: Lit['el'], cur = node, pluralCall: string | null = null
    for (let hops = 0; hops < 60 && cur.parent; hops++) {
      const p = cur.parent as N
      const up = () => { cur = p }
      const callee = (fn: N): boolean => {
        // the value of a function: through map and the like it goes on, otherwise to whoever holds the function
        cur = fn
        const holder = unwrapUp(fn), q = holder.parent as N
        if (q.kind === K.CallExpression && q.arguments.includes(holder)) {
          const m = calleeOf(q.expression)
          if (PASS_CALLBACK.has(m)) return (cur = q), true
        }
        if (q.kind === K.CallExpression && q.expression === holder) return (cur = q), true
        return true
      }
      if ([K.ParenthesizedExpression, K.AsExpression, K.SatisfiesExpression, K.NonNullExpression, K.TypeAssertionExpression, K.SpreadElement, K.SpreadAssignment, K.AwaitExpression].includes(p.kind)) { up(); continue }
      if (p.kind === K.ConditionalExpression) { if (p.condition === cur) { sinks.push('test'); break } conds.push(short(p.condition)); up(); continue }
      if (p.kind === K.BinaryExpression) {
        const op = p.operatorToken.kind
        if (COMPARE.has(op)) { sinks.push('compare'); break }
        if (op === K.InKeyword) { sinks.push(p.left === cur ? 'key' : 'compare'); break }
        if (op === K.AmpersandAmpersandToken) { if (p.left === cur) { sinks.push('test'); break } conds.push(short(p.left)); up(); continue }
        if (op === K.BarBarToken || op === K.QuestionQuestionToken || op === K.CommaToken) { up(); continue }
        if (op === K.PlusToken) { if (!withinNode) glued = true; up(); continue }
        if (p.right === cur) { if (op === K.PlusEqualsToken) glued = true; sinks.push(`assign:${calleeOf(p.left)}`) } else sinks.push('key')
        break
      }
      if (p.kind === K.TemplateSpan) { if (sinks.length) glued = true; else withinNode ??= p.parent as N; cur = p.parent as N; continue }
      if (p.kind === K.ArrayLiteralExpression) { up(); continue }
      if (p.kind === K.JsxExpression) {
        const q = p.parent as N
        if (q.kind === K.JsxAttribute) { cur = p; continue }
        sinks.push('jsx'); el = elementOf(q); cur = p
        break
      }
      if (p.kind === K.JsxAttribute) { sinks.push(`attr:${nameText(p.name)}`); el = elementOf(p.parent.parent as N); break }
      if (p.kind === K.JsxElement || p.kind === K.JsxFragment) { sinks.push('jsx'); el = elementOf(p); break }
      if (p.kind === K.ArrowFunction && p.body === cur) { callee(p); if (cur === p) { sinks.push('returned') } else continue; const q = unwrapUp(p); cur = q; continue }
      if (p.kind === K.ReturnStatement || p.kind === K.YieldExpression) {
        let fn = p.parent as N
        while (fn && ![K.ArrowFunction, K.FunctionExpression, K.FunctionDeclaration, K.MethodDeclaration, K.GetAccessor].includes(fn.kind)) fn = fn.parent as N
        if (!fn) { sinks.push('returned'); break }
        if (fn.kind === K.FunctionDeclaration || fn.kind === K.MethodDeclaration) { sinks.push('returned', `var:${nameText(fn.name)}`); break }
        callee(fn)
        if (cur === fn) { sinks.push('returned'); cur = unwrapUp(fn) }
        continue
      }
      if (p.kind === K.PropertyAssignment) {
        if (p.name === cur) { sinks.push('key'); break }
        sinks.push(`prop:${nameText(p.name)}`); cur = p.parent as N
        continue
      }
      if (p.kind === K.ComputedPropertyName || p.kind === K.PropertySignature || p.kind === K.EnumMember) { sinks.push('key'); break }
      if (p.kind === K.ElementAccessExpression) { sinks.push(p.argumentExpression === cur ? 'key' : 'on:[]'); if (p.expression === cur) { cur = p; continue } break }
      if (p.kind === K.PropertyAccessExpression) {
        const m = p.name.text, call = p.parent as N
        if (call.kind === K.CallExpression && call.expression === p && PASS.has(m)) { cur = call; continue }
        sinks.push(`on:${m}`)
        if (call.kind === K.CallExpression && call.expression === p) { cur = call; continue }
        break
      }
      if (p.kind === K.CallExpression || p.kind === K.NewExpression) {
        if (p.expression === cur) { cur = p; continue }
        const name = calleeOf(p.expression), i = p.arguments.indexOf(cur)
        sinks.push(`${p.kind === K.NewExpression ? 'new' : 'call'}:${name}#${i}`)
        if (pluralHelpers.has(name)) pluralCall ??= short(p)
        // what a call makes of it goes on, for whoever asks: `toast(sentence(x))`
        cur = p
        continue
      }
      if (p.kind === K.VariableDeclaration) { sinks.push(`var:${nameText(p.name)}`); break }
      if (p.kind === K.BindingElement || p.kind === K.Parameter || p.kind === K.PropertyDeclaration) { sinks.push(`default:${nameText(p.name)}`); break }
      if (p.kind === K.ThrowStatement) { sinks.push('throw'); break }
      if (p.kind === K.CaseClause) { sinks.push('case'); break }
      if (p.kind === K.TypeOfExpression || p.kind === K.PrefixUnaryExpression) { sinks.push('test'); break }
      if ([K.IfStatement, K.WhileStatement].includes(p.kind)) { sinks.push('test'); break }
      if (p.kind === K.ForOfStatement) { sinks.push(`loop`); break }
      if ([K.ObjectLiteralExpression].includes(p.kind)) { up(); continue }
      if (p.kind === K.TaggedTemplateExpression) { sinks.push('tagged'); break }
      if ([K.ImportDeclaration, K.ExportDeclaration, K.ExternalModuleReference, K.ImportAttribute, K.ModuleDeclaration].includes(p.kind)) { sinks.push('import'); break }
      if (p.kind === K.LiteralType || p.kind === K.ImportType || p.kind === K.IndexedAccessType) { sinks.push('type'); break }
      sinks.push(`at:${K[p.kind]}`)
      break
    }
    const plural = conds.find((c) => ONE.test(c)) ?? pluralCall
    return { sinks: sinks.length ? sinks : ['at:nothing'], glued, withinNode, el, plural }
  }
  const unwrapUp = (n: N): N => ([K.ParenthesizedExpression, K.AsExpression, K.SatisfiesExpression].includes((n.parent as N).kind) ? unwrapUp(n.parent as N) : n)
  const elementOf = (n: N): NonNullable<Lit['el']> => {
    const open = n.kind === K.JsxElement ? n.openingElement as N : n.kind === K.JsxFragment ? null : n
    const attrs = (open?.attributes?.properties ?? []) as N[], attr = (name: string) => { const a = attrs.find((x) => x.name && nameText(x.name) === name); return a?.initializer ? src(a.initializer) : '' }
    const tag = open ? short(open.tagName) : ''
    if ((!open || INLINE.has(tag)) && n.parent && (n.parent.kind === K.JsxElement || n.parent.kind === K.JsxFragment)) return elementOf(n.parent as N)
    return { tag, cls: attr('className'), role: attr('role') }
  }
  const add = (n: N, form: Lit['form'], text: string, variables: Variable[], more: Partial<Lit> = {}): Lit => {
    const { sinks, glued, withinNode, el, plural } = follow(n), at = n.kind === K.JsxText ? n.pos + (sf.text.slice(n.pos, n.end).length - sf.text.slice(n.pos, n.end).trimStart().length) : n.getStart(sf)
    const lit: Lit = { file, pos: Math.min(at, n.end), end: n.end, text, raw: n.kind === K.JsxText ? sf.text.slice(n.pos, n.end).trim() : src(n), form, variables, sinks, el, symbol: symbolOf(n), expects: 'unknown', glued, plural, ...(withinNode && { within: byNode.get(withinNode) }), ...more }
    lits.push(lit)
    byNode.set(n, lit)
    return lit
  }

  /** One message per stretch of text and expressions between elements. */
  const runs = (parent: N) => {
    const children = [...parent.children] as N[], breaks = (c: N) => JSX.includes(c.kind) || (c.kind === K.JsxExpression && (!c.expression || contains(c.expression, JSX)))
    const wordy = (c: N | undefined): boolean => !!c && (c.kind === K.JsxText ? LETTER.test(src(c)) : c.kind === K.JsxExpression ? !!c.expression : c.kind === K.JsxElement && INLINE.has(short(c.openingElement.tagName)) && (c.children as N[]).some(wordy))
    const groups: N[][] = [[]]
    for (const c of children) if (breaks(c)) groups.push([c], []); else groups[groups.length - 1].push(c)
    groups.forEach((g, gi) => {
      const texts = g.filter((c) => c.kind === K.JsxText)
      if (!texts.length || breaks(g[0])) return
      const { variables, slot } = namer(sf), head = texts.find((c) => VISIBLE.test(sf.text.slice(c.pos, c.end)))
      const text = g.map((c) => (c.kind === K.JsxText ? jsxCook(sf.text.slice(c.pos, c.end)) : isString(unwrap(c.expression)) ? unwrap(c.expression).text : slot(c.expression))).join('')
      const inline = (i: number) => { const c = groups[i]?.[0]; return !!c && groups[i].length === 1 && breaks(c) && c.kind === K.JsxElement && wordy(c) }
      // inside <b> or <span>, with the rest of the sentence outside
      const inner = parent.kind === K.JsxElement && INLINE.has(short(parent.openingElement.tagName)) && [K.JsxElement, K.JsxFragment].includes((parent.parent as N).kind) && ((parent.parent as N).children as N[]).some((c) => c !== parent && c.kind === K.JsxText && LETTER.test(src(c)))
      const raw = squash(sf.text.slice(g[0].pos, g[g.length - 1].end)).trim()
      const whole = head && add(head, 'jsx', text.trim(), variables, { raw, glued: inline(gi - 1) || inline(gi + 1) || inner })
      for (const c of texts) if (c !== head) add(c, 'jsx', jsxCook(sf.text.slice(c.pos, c.end)), [], VISIBLE.test(sf.text.slice(c.pos, c.end)) ? { mergedInto: whole } : {})
      if (whole) for (const c of g) if (c.kind === K.JsxExpression) byNode.set(c, whole)
    })
  }

  // helpers told apart first: their calls may come before them
  const scout = (n: N) => {
    if ([K.ArrowFunction, K.FunctionDeclaration].includes(n.kind)) {
      const names = (n.parameters as N[]).map((q) => nameText(q.name)), holder = n.kind === K.FunctionDeclaration ? n : unwrapUp(n).parent as N
      if (names.includes('one') && names.includes('many') && holder.name) pluralHelpers.add(nameText(holder.name))
    }
    const mark = (e: N) => { const x = unwrap(e); if (x.kind === K.Identifier) spliced.add(x.text); else if (x.kind === K.CallExpression) { if (x.expression.kind === K.Identifier) spliced.add(x.expression.text); (x.arguments as N[]).forEach(mark) } else if (x.kind === K.ConditionalExpression) { mark(x.whenTrue); mark(x.whenFalse) } else if (x.kind === K.BinaryExpression) { mark(x.left); mark(x.right) } }
    if (n.kind === K.TemplateSpan) { const t = n.parent as N; if (LETTER.test(t.head.text) || (t.templateSpans as N[]).some((s) => LETTER.test(s.literal.text))) mark(n.expression) }
    if (n.kind === K.BinaryExpression && n.operatorToken.kind === K.PlusToken && contains(n, [K.StringLiteral, K.TemplateExpression, K.NoSubstitutionTemplateLiteral])) { mark(n.left); mark(n.right) }
    if (n.kind === K.JsxExpression && n.expression && [K.JsxElement, K.JsxFragment].includes((n.parent as N).kind) && ((n.parent as N).children as N[]).some((c) => c.kind === K.JsxText && LETTER.test(src(c)))) mark(n.expression)
    kids(n).forEach(scout)
  }

  const visit = (n: N) => {
    if (n.kind === K.JsxElement || n.kind === K.JsxFragment) runs(n)
    if (n.kind === K.TemplateExpression) {
      const { variables, slot } = namer(sf)
      add(n, 'template', n.head.text + (n.templateSpans as N[]).map((s) => slot(s.expression) + s.literal.text).join(''), variables)
    } else if (isString(n)) {
      const run = n.parent.kind === K.JsxExpression ? byNode.get(n.parent as N) : undefined
      const lit = add(n, 'string', n.text, [])
      if (run && VISIBLE.test(n.text)) lit.mergedInto = run
    } else if (n.kind === K.TemplateLiteralType) lits.push({ file, pos: n.getStart(sf), end: n.end, text: src(n), raw: src(n), form: 'template', variables: [], sinks: ['type'], symbol: symbolOf(n), expects: 'unknown', glued: false, plural: null })
    if (n.kind === K.RegularExpressionLiteral) readers.push({ file, pos: n.getStart(sf), how: 'regex', operand: src(n) })
    if (n.kind === K.CallExpression || n.kind === K.NewExpression) {
      const name = calleeOf(n.expression), whole = short(n.expression), first = n.arguments?.[0] as N | undefined
      if (/^toLocale/.test(name) || /^Intl\./.test(whole)) locales.push({ file, pos: n.getStart(sf), code: `${/^Intl/.test(whole) ? whole : name}(${first ? short(first).slice(0, 60) : ''}${(n.arguments?.length ?? 0) > 1 ? ', …' : ''})` })
    }
    if (n.kind === K.JsxAttribute && nameText(n.name) === 'lang') locales.push({ file, pos: n.getStart(sf), code: short(n) })
    kids(n).forEach(visit)
  }
  scout(sf as unknown as N)
  visit(sf as unknown as N)

  // the sentence a spliced word belongs to, when that sentence is JSX
  for (const [n, lit] of byNode) if (!lit.within && !lit.mergedInto && lit.form !== 'jsx') {
    let c = n
    while (c.parent && c.kind !== K.JsxExpression && !JSX.includes(c.kind) && c.kind !== K.JsxAttribute) c = c.parent as N
    if (lit.sinks[0] === 'jsx' && c.kind === K.JsxExpression && byNode.get(c) && byNode.get(c) !== lit) lit.within = byNode.get(c)
  }

  const nodes = [...byNode].filter(([n, l]) => l.form === 'string' && isString(n))
  if (checker) {
    const types = await Promise.all(nodes.map(([n]) => (['import', 'type'].includes(byNode.get(n)!.sinks[0]) ? undefined : checker.getContextualType(n as never))))
    const expected = await Promise.all(types.map(expectation))
    nodes.forEach(([, l], i) => { l.expects = expected[i] })
  }

  for (const l of lits) {
    if (['compare', 'case'].includes(l.sinks[0]) || /^call:(includes|startsWith|endsWith|indexOf|split|replace|replaceAll|match)#0$/.test(l.sinks[0]) || /^on:(includes|indexOf|split)$/.test(l.sinks[0])) readers.push({ file, pos: l.pos, how: l.sinks[0].replace(/^(call|on):/, '').replace(/#0$/, ''), operand: l.text })
    if (/\blang="(es|en)\b/.test(l.raw) && l.form === 'template') locales.push({ file, pos: l.pos + l.raw.search(/lang="/), code: /lang="[^"]*"/.exec(l.raw)![0] })
  }

  // markup in a string is read as markup: a row per text a person sees in it
  for (const l of lits.filter((x) => (x.form === 'template' || x.form === 'string') && x.sinks[0] !== 'type' && isMarkup(x.text))) {
    const n = [...byNode].find(([, v]) => v === l)![0]
    const holes = n.kind === K.TemplateExpression ? (n.templateSpans as N[]).map((s) => ({ a: sf.text.lastIndexOf('${', s.expression.getStart(sf)), b: s.literal.getStart(sf) + 1, e: s.expression as N })) : []
    const masked = holes.reduce((s, h) => s.slice(0, h.a - l.pos) + '\uE000'.repeat(h.b - h.a) + s.slice(h.b - l.pos), l.raw).replace(/^.|.$/gs, '\u0001')
    l.html = true
    for (const m of markupPieces(masked)) {
      const from = l.pos + m.at, to = l.pos + m.end, { variables, slot } = namer(sf)
      let text = '', at = from
      for (const h of holes.filter((x) => x.a >= from && x.b <= to)) { text += sf.text.slice(at, h.a) + slot(h.e); at = h.b }
      text += sf.text.slice(at, to)
      lits.push({ ...l, pos: from, end: to, text, raw: sf.text.slice(from, to), form: 'markup', variables, sinks: [m.sink, ...l.sinks], el: { tag: m.tag, cls: '', role: '' }, within: undefined, html: false })
    }
  }
  return { file, source, lits, readers, locales, spliced, pluralHelpers }
}

const plain = (file: string, pos: number, raw: string, text: string, form: Lit['form'], sinks: string[], symbol: string | null = null, variables: Variable[] = []): Lit =>
  ({ file, pos, end: pos + raw.length, text, raw, form, variables, sinks, symbol, expects: 'unknown', glued: false, plural: null })
const parsed = (file: string, source: string, lits: Lit[], locales: LocaleFix[] = []): Parsed => ({ file, source, lits, readers: [], locales, spliced: new Set(), pluralHelpers: new Set() })

/** Only what CSS puts on screen: the strings of `content`. */
export const parseCss = (file: string, source: string): Parsed => {
  const quiet = source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  return parsed(file, source, [...quiet.matchAll(/(?<![\w-])content\s*:\s*([^;}]*)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]*)"|'([^']*)'/g)].map((s) => plain(file, m.index + m[0].length - m[1].length + s.index, s[0], s[1] ?? s[2], 'css', ['css:content']))))
}

export const parseHtml = (file: string, source: string): Parsed => {
  const locales = [...source.matchAll(/\blang="[^"]*"/g)].map((m) => ({ file, pos: m.index, code: m[0] }))
  const attrs = [...source.matchAll(/\s([\w-]+)="([^"]*)"/g)].map((m) => plain(file, m.index + m[0].length - m[2].length - 2, `"${m[2]}"`, m[2], 'html', [`html-attr:${m[1]}`]))
  const texts = markupPieces(source).filter((m) => m.sink === 'markup').map((m) => plain(file, m.at, source.slice(m.at, m.end), source.slice(m.at, m.end), 'html', [`html:${m.tag}`]))
  return parsed(file, source, [...attrs, ...texts].sort((a, b) => a.pos - b.pos), locales)
}

/** Python strings with the code that leads to each: enough for the few that leave the pipeline. */
export const parsePy = (file: string, source: string): Parsed => {
  const lits: Lit[] = [], token = /#[^\n]*|([rbfuRBFU]{0,2})("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/g
  const heads = [...source.matchAll(/^(?:def|class)\s+(\w+)/gm)]
  // a quote inside the braces of an f-string would end it early for the pattern above: find its end by hand
  const endOf = (at: number, quote: string) => {
    let depth = 0
    for (let i = at + quote.length; i < source.length; i++) {
      if (source[i] === '\\') { i++; continue }
      if (source[i] === '{') { if (source[i + 1] === '{' && !depth) i++; else depth++ } else if (source[i] === '}' && depth) depth--
      else if (!depth && source.startsWith(quote, i)) return i + quote.length
    }
    return source.length
  }
  for (let m = token.exec(source); m; m = token.exec(source)) {
    if (m[0][0] === '#') continue
    const prefix = m[1].toLowerCase(), quote = /^("""|'''|"|')/.exec(m[2])![1], open = m.index + m[1].length
    const end = prefix.includes('f') ? endOf(open, quote) : m.index + m[0].length, raw = source.slice(m.index, end), body = source.slice(open + quote.length, end - quote.length), variables: Variable[] = []
    token.lastIndex = end
    let text = body, anonymous = 0
    if (prefix.includes('f')) {
      text = ''
      for (let i = 0, depth = 0, from = 0; i < body.length; i++) {
        if ((body[i] === '{' || body[i] === '}') && body[i + 1] === body[i] && !depth) { text += body[i++]; continue }
        if (body[i] === '{' && !depth++) { from = i + 1; continue }
        if (body[i] === '}' && depth && !--depth) {
          const expr = body.slice(from, i), name = /^ir\.get\(['"](\w+)/.exec(expr)?.[1] ?? /(\w+)(?:\([^()]*\))?$/.exec(expr.replace(/\[[^\]]*\]$/, ''))?.[1] ?? String(anonymous++)
          if (!variables.some((v) => v.name === name)) variables.push({ name, expr })
          text += `{${name}}`
          continue
        }
        if (!depth) text += body[i]
      }
    }
    const before = source.slice(source.lastIndexOf('\n', m.index - 1) + 1, m.index), after = source.slice(end, end + 3)
    const key = /"([\w ]+)":\s*(?:[^,{}]*\bor\s+)?$/.exec(before)?.[1]
    const sink = quote.length === 3 && !before.trim() ? 'py:docstring' : /raise\s+\w+\($|^\s*assert\b.*,\s*$/.test(before) ? 'py:raise' : /\bprint\($/.test(before) ? 'py:print' : /^\s*:/.test(after) && /[{,]\s*$|^\s*$/.test(before) ? 'py:key' : key ? `py:value:${key}` : `py:${/(\w+)\s*(?:\(|\[|=|==|\+=)\s*[^()=]*$/.exec(before)?.[1] ?? 'other'}`
    lits.push(plain(file, m.index, raw, text.replace(/\\n/g, '\n'), 'py', [sink], heads.filter((h) => h.index < m!.index).pop()?.[1] ?? null, variables))
  }
  return parsed(file, source, lits)
}
