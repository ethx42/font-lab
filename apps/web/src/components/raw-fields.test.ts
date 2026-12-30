/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'

/** Fields written before the rule. Only taken away from. */
const LATER: string[] = []

/** Where the quote at `at` has its pair. */
const pair = (s: string, at: number) => {
  const to = s.indexOf(s[at]!, at + 1)
  if (to < 0) throw new Error(`a ${s[at]} with no pair`)
  return to
}
/** Where a tag or a value that opens at `from` closes: braces and quotes inside it do not count. Only the last part of a list may run to the end with nothing to close it:
 * anything else this cannot follow is said, never guessed at. A quote or a bracket inside a regular expression or a comment does it. */
const end = (s: string, from: number, close: string) => {
  let depth = 0
  for (let i = from; i < s.length; i++) {
    const ch = s[i]!
    if (ch === close && !depth) return i
    if ('{(['.includes(ch)) depth++
    else if ('})]'.includes(ch)) depth--
    else if ('\'"`'.includes(ch)) i = pair(s, i)
  }
  if (close !== ',') throw new Error(`no ${close} closes it`)
  return s.length
}
/** The attributes of the tag that opens at `from`. */
const attributes = (s: string, from: number) => {
  const tag = s.slice(from, end(s, from, '>')), at: Record<string, string> = {}
  for (let i = 0; i < tag.length; ) {
    const name = /^\s*([\w-]+)(=\s*)?/.exec(tag.slice(i))
    if (tag[i] === '{') { const to = end(tag, i + 1, '}'); at['...'] = tag.slice(i + 1, to); i = to + 1; continue }
    if (!name) { i++; continue }
    i += name[0].length
    if (!name[2]) { at[name[1]!] = ''; continue }
    if (!['{', '"', "'"].includes(tag[i]!)) throw new Error(`the value of ${name[1]} is neither quoted nor in braces`)
    const to = tag[i] === '{' ? end(tag, i + 1, '}') : pair(tag, i)
    at[name[1]!] = tag.slice(i + 1, to)
    i = to + 1
  }
  return at
}
const tags = (s: string, file = 'this source') =>
  [...s.matchAll(/<(?:input|textarea)\b/g)].map((m) => {
    try {
      return attributes(s, m.index + m[0].length)
    } catch (e) {
      throw new Error(`${file}:${s.slice(0, m.index).split('\n').length}: the field that opens here cannot be read: ${(e as Error).message}. Take it out of the tag.`)
    }
  })

/** The parts of a list, by its commas outside brackets. */
const parts = (s: string) => {
  const all: string[] = []
  for (let i = 0; i < s.length; ) { const to = end(s, i, ','); all.push(s.slice(i, to).trim()); i = to + 1 }
  return all
}
/** Setters of a store, which keep what they are given. */
const STORES = ['setTester']
/** What a file keeps as it is typed: only its own state. A function from another file, or a hook's, may have a rule. */
const kept = (code: string) => {
  const own = [...code.matchAll(/\[\s*\w+\s*,\s*(\w+)\s*\]\s*=\s*useState\b/g)].map((m) => m[1]!)
  // the same name given to something else further on: which of the two the field calls cannot be read here
  return (name: string) => (own.includes(name) && !new RegExp(`\\b(?:const|let|var|function)\\s+${name}\\b`).test(code)) || STORES.includes(name)
}
/** What is wrong with a field written by hand; null when it only keeps what is typed, as it is. */
const wrong = (at: Record<string, string>, keeper: (name: string) => boolean = () => true) => {
  if (['range', 'checkbox', 'radio', 'color', 'file'].includes(at.type ?? '')) return null
  if (at.type === 'number') return 'the browser hides what it cannot read as a number'
  if ('...' in at) return 'its handlers are out of sight'
  if ('onBeforeInput' in at) return 'it refuses keys'
  if ('onBlur' in at) return 'it settles on leaving'
  if ('defaultValue' in at) return at.onChange ? 'it has two values' : null
  if (!('value' in at)) return null
  if (!/^[\w$.]+$/.test(at.value!)) return 'it shows something else than its value'
  const [, e, body] = /^\((\w+)\) => (.+)$/s.exec(at.onChange?.trim() ?? '') ?? []
  if (!e || !body) return 'its handler is out of sight'
  const all = parts(body.startsWith('(') ? body.slice(1, -1) : body), typed = `${e}\\.target\\.value`
  const keeps = all.filter((p) => new RegExp(`^[\\w$.]+\\((?:${typed}|\\{ \\w+: ${typed} \\})\\)$`).test(p))
  if (keeps.some((p) => !keeper(p.slice(0, p.indexOf('('))))) return 'what it calls is not state of this file'
  return keeps.length === 1 && all.every((p) => keeps.includes(p) || !new RegExp(`\\b${e}\\b|&&|\\|\\||\\?`).test(p)) ? null : 'its handler does something with what is typed'
}

/** A file's name under `src`, written with `/` on every system: Windows gives it with `\\`. */
const named = (path: string) => path.replaceAll('\\', '/')

/** A field that writes a design says what its value is for (`of`). `[]` says nothing changes it: that is only so for a field of a form, which writes its own form's
 * state and nothing else. The forms that have such fields today, and how many. Only taken away from. */
const FORMS = { 'components/AddGlyph.tsx': 1, 'modes/Lettering.tsx': 2 }

test('only a form’s field says its value is for nothing', async () => {
  const root = join(import.meta.dir, '..'), found: Record<string, number> = {}
  for (const f of [...new Bun.Glob('**/*.tsx').scanSync(root)].map(named).sort()) {
    if (f.includes('.test.')) continue
    const empty = (await Bun.file(join(root, f)).text()).match(/\bof(=\{|:)\s*\[\s*\]/g)
    if (empty) found[f] = empty.length
  }
  expect(found).toEqual(FORMS)
})

test('a field with a rule is a DraftField, a DraftArea or a NumberField', async () => {
  const root = join(import.meta.dir, '..'), found: string[] = [], seen = new Set<string>()
  let count = 0
  for (const f of [...new Bun.Glob('**/*.tsx').scanSync(root)].map(named).sort()) {
    if (f.includes('.test.') || f === 'components/DraftField.tsx') continue
    const code = await Bun.file(join(root, f)).text()
    for (const at of tags(code, f)) {
      count++
      const why = wrong(at, kept(code))
      if (why) (seen.add(f), LATER.includes(f) || found.push(`${f}: «${at['aria-label'] ?? at.id ?? at.className}», ${why}`))
    }
  }
  expect(found).toEqual([])
  expect(LATER.filter((f) => !seen.has(f))).toEqual([])
  // the reader of tags still finds them
  expect(count).toBeGreaterThan(20)
})

/* What this cannot see: a rule inside a setter of a store, a field made with `createElement` or by a component of a library, a component of this project whose rule is given where it is used,
 * a `<select>` (it only gives values that are valid), an `onKeyDown` that refuses keys (those here move through a list or keep a form from being sent), what is listened to through a `ref`,
 * an element with `contentEditable`, a `maxLength` that counts otherwise than the document, a `read` that says less than the schema, and a prop called like a setter of the same file
 * (`Variations.tsx` hands one down with its own name).
 * It also refuses three shapes that keep what is typed: `e.currentTarget.value`, a handler with a block for a body, and a list of calls with a last comma. Write them the short way. */
test('what the check takes for a rule', () => {
  const one = (code: string) => wrong(tags(code)[0]!)
  for (const code of [
    '<input value={text} onChange={(e) => clean(e.target.value).trim() && edit(e.target.value)} />',
    '<input value={text} onChange={(e) => setText(e.target.value || SAMPLE)} />',
    '<input value={text} onChange={(e) => setText(e.target.value.toLowerCase())} />',
    '<input value={n} onChange={(e) => setN(+e.target.value)} />',
    '<input value={n} onChange={(e) => (setN(e.target.value), e.target.value > 3 && stop())} />',
    '<input value={n} onChange={(e) => ok && setN(e.target.value)} />',
    '<input value={n.toFixed(2)} onChange={(e) => setN(e.target.value)} />',
    '<input value={n} onChange={change} />',
    '<input {...props} />',
    '<input value={n} onChange={(e) => setN(e.target.value)} onBeforeInput={only} />',
    '<textarea defaultValue={note} key={note} onBlur={(e) => save(e.target.value)} />',
    '<input type="number" value={n} onChange={(e) => setN(e.target.value)} />',
  ]) expect([code, one(code)]).toEqual([code, expect.any(String)])
  for (const code of [
    '<input value={q} onChange={(e) => setQ(e.target.value)} />',
    '<input value={t.text} onChange={(e) => setTester({ text: e.target.value })} title="a > b" />',
    '<input value={q} onChange={(e) => (setQ(e.target.value), setSel(0))} />',
    '<input type="range" value={n} onChange={(e) => setN(+e.target.value)} />',
    '<input defaultValue="nombre" />',
  ]) expect([code, one(code)]).toEqual([code, null])
  // a name is only trusted when this file says what it does
  const field = '<input value={text} onChange={(e) => change(e.target.value)} />', from = (code: string) => wrong(tags(code)[0]!, kept(code))
  expect([
    `const [text, change] = useState('')\n${field}`,
    `import { change } from './rules'\n${field}`,
    `const { text, change } = useRuled()\n${field}`,
    `const [text, change] = useRuled('')\n${field}`,
    `const A = () => { const [text, change] = useState('') }\nconst change = (t: string) => save(t.trim())\n${field}`,
    `const A = () => { const [text, change] = useState('') }\nfunction change(t: string) { save(t.trim()) }\n${field}`,
  ].map(from)).toEqual([null, ...Array(5).fill('what it calls is not state of this file')])
})

test('a file is named the same on every system', () => {
  expect(['components\\DraftField.tsx', 'modes\\glyph\\Tools.tsx', 'components/DraftField.tsx'].map(named)).toEqual(['components/DraftField.tsx', 'modes/glyph/Tools.tsx', 'components/DraftField.tsx'])
})

test('a field the check cannot read is said, with its file and line, and never stalls it', () => {
  // valid TSX all of it; the limit of time is that of the machine that runs JavaScript, which alone stops a loop that never ends
  const said = (field: string) => {
    try {
      runInNewContext('read()', { read: () => tags(`const A = () => (\n  ${field}\n)`, 'modes/X.tsx') }, { timeout: 1000 })
      return 'read without a word'
    } catch (e) {
      return (e as Error).message
    }
  }
  expect([
    `<input value={t} onChange={(e) => setT(e.target.value.replace(/"/g, ''))} />`,
    `<input value={t} onChange={(e) => setT(e.target.value.replace(/\\{/g, ''))} />`,
    `<input value={t} title="open />`,
    `<input value={t} title=<b /> />`,
  ].map(said)).toEqual(['a " with no pair', 'no > closes it', 'a " with no pair', 'the value of title is neither quoted nor in braces']
    .map((why) => `modes/X.tsx:2: the field that opens here cannot be read: ${why}. Take it out of the tag.`))
})
