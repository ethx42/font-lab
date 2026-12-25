/**
 * What a CI check needs beyond `tsc`: hard-coded text and unused messages. bun check-copy.ts <dir…>
 * TypeScript 7.1's own parser (`typescript/async`), so no linter and no second compiler.
 */
import { API } from 'typescript/async'
import { SyntaxKind as S, type Node } from 'typescript/ast'
import { messages } from './src/locales/locale-en'

const SPOKEN = new Set(['title', 'aria-label', 'aria-description', 'aria-valuetext', 'placeholder', 'alt', 'label'])
const isText = (s: string) => /\p{L}{2}/u.test(s)
const files = process.argv.slice(2).flatMap((d) => [...new Bun.Glob('**/*.{ts,tsx}').scanSync({ cwd: d, absolute: true })]).filter((f) => !/\/locales\/|\.test\./.test(f))
const api = new API(), used = new Set<string>(), found: string[] = []
for (const f of files) {
  const { sourceFile: sf } = await api.createSourceFile(f, await Bun.file(f).text())
  const report = (x: Node, s: string) => found.push(`${f.split('/').slice(-2).join('/')}:${sf.text.slice(0, x.getStart(sf)).split('\n').length} ${JSON.stringify(s.trim().replace(/\s+/g, ' ').slice(0, 60))}`)
  const walk = (x: Node) => {
    const text = (x as Node & { text?: string }).text ?? ''
    if (x.kind === S.StringLiteral && text in messages) used.add(text)
    if (x.kind === S.JsxText && isText(text)) report(x, text)
    if (x.kind === S.StringLiteral || x.kind === S.NoSubstitutionTemplateLiteral || x.kind === S.TemplateExpression) {
      let p = x.parent
      while (p.kind === S.JsxExpression || p.kind === S.ConditionalExpression || p.kind === S.ParenthesizedExpression) p = p.parent
      const spoken = p.kind === S.JsxAttribute ? SPOKEN.has((p as Node & { name: Node }).name.getText(sf)) : p.kind === S.JsxElement || p.kind === S.JsxFragment
      if (spoken && isText(x.getText(sf).replace(/\$\{[^}]*\}/g, ''))) report(x, x.getText(sf))
    }
    x.forEachChild((c) => (walk(c), undefined))
  }
  walk(sf)
}
await api.close()
const unused = Object.keys(messages).filter((k) => !used.has(k))
console.log(`${files.length} files, ${found.length} hard-coded texts, ${unused.length} unused messages`)
for (const l of found.slice(0, 12)) console.log('  text   ', l)
for (const k of unused.slice(0, 12)) console.log('  unused ', k)
process.exit(found.length || unused.length ? 1 : 0)
