/**
 * Writes shared/catalog.json: 1,600 messages, the same for every prototype.
 *   bun shared/make-catalog.ts <repo root>
 * The seeds and the plurals are translated by hand. The rest is filler with the length and vocabulary of the product: Spanish from its
 * string literals, English from its comments and documents, matched by length. Filler pairs are NOT translations of each other.
 */
import { API } from 'typescript/async'
import { SyntaxKind, type Node } from 'typescript/ast'
import { FRAMES, NOUNS, SEEDS, type Message } from './seeds'

const SENTINEL = 'ZZ-centinela-solo-en-español'
const WANT = { total: 1600, vars: 360, plural: 90, area: { engine: 320, lettering: 190, server: 65 } as Record<string, number> }

const root = process.argv[2]
if (!root) throw new Error('usage: bun shared/make-catalog.ts <repo root>')
const files = ['apps/web', 'apps/server', 'packages/engine', 'packages/lettering'].flatMap((d) => [...new Bun.Glob(`${d}/src/**/*.{ts,tsx}`).scanSync(root)].map((f) => f.replaceAll('\\', '/'))).filter((f) => !/\.test\./.test(f)).sort()
const areaOf = (f: string) => {
  if (f.startsWith('packages/engine')) return 'engine'
  if (f.startsWith('packages/lettering')) return 'lettering'
  if (f.startsWith('apps/server')) return 'server'
  const name = f.split('/').at(-1)!.replace(/\.tsx?$/, '').toLowerCase()
  return ({ topbar: 'topbar', inspector: 'inspector', trash: 'trash', review: 'review', judge: 'review', commandpalette: 'palette', criadero: 'criadero', variations: 'criadero', lettering: 'pieces', letteringinspector: 'pieces', glypheditor: 'glyphs', glyphsgrid: 'glyphs', glyphrail: 'glyphs', release: 'release' } as Record<string, string>)[name] ?? 'common'
}
const SPANISH = /[áéíóúñ¿¡«]|\b(el|la|los|las|un|una|de|del|que|se|no|con|sin|para|por|en|es|su|más|ya|lo|al)\b/i
const clean = (s: string) => s.replace(/\s+/g, ' ').trim()

const api = new API(), plain: { area: string; es: string }[] = [], withVars: { area: string; es: string }[] = [], seen = new Set<string>(), english: string[] = []
for (const f of files) {
  const code = await Bun.file(`${root}/${f}`).text(), { sourceFile: sf, ...r } = await api.createSourceFile(`/v/${f}`, code)
  const area = areaOf(f)
  const add = (to: typeof plain, es: string) => { if (!seen.has(es)) seen.add(es), to.push({ area, es }) }
  const walk = (x: Node) => {
    if (x.kind === SyntaxKind.JsxText || x.kind === SyntaxKind.StringLiteral || x.kind === SyntaxKind.NoSubstitutionTemplateLiteral) {
      const es = clean((x as Node & { text: string }).text)
      if (es.length > 3 && es.length < 220 && SPANISH.test(es) && !/[{}<>=;]|^[a-z-]+$/.test(es)) add(plain, es)
    } else if (x.kind === SyntaxKind.TemplateExpression) {
      let n = 0
      const names = new Set<string>(), raw = sf.text.slice(x.getStart(sf) + 1, x.end - 1)
      const es = clean(raw.replace(/\$\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, e: string) => {
        const id = e.match(/([a-zA-Z]+)\W*$/)?.[1] ?? 'value', name = names.has(id) || id === 'count' ? `${id}${++n}` : id
        names.add(name)
        return `{${name}${/length|round|size|toFixed|Count/.test(e) ? ':number' : ''}}`
      }))
      if (names.size <= 3 && es.length > 10 && es.length < 240 && SPANISH.test(es.replace(/\{[^}]*\}/g, '')) && !/[`$<>=;]/.test(es)) add(withVars, es)
    }
    x.forEachChild((c) => (walk(c), undefined))
  }
  walk(sf)
  for (const [, c] of code.matchAll(/^\s*(?:\/\*\*|\*|\/\/) ?(.+?)(?:\*\/)?$/gm)) english.push(...c.split(/(?<=[.:;]) /))
  void r
}
await api.close()
for (const f of ['README.md', 'AGENTS.md']) english.push(...(await Bun.file(`${root}/${f}`).text()).split(/\n|(?<=[.:;]) /))
const pool = [...new Set(english.map((s) => clean(s.replace(/[`*{}<>|#$=\\[\]]/g, '').replace(/^[-\d. ]+/, ''))))].filter((s) => s.length > 3 && !SPANISH.test(s.replace(/\b(no|de|es|en)\b/gi, '')) && /[a-z]{3}/.test(s))
const words = pool.join(' ').split(' ').filter((w) => /^[a-z]{2,}$/.test(w))

/** An unused English text of about the length asked; made of the same words when none is left. */
let cursor = 0
const englishOf = (length: number) => {
  let best = -1
  for (let i = 0; i < pool.length; i++) if (best < 0 || Math.abs(pool[i].length - length) < Math.abs(pool[best].length - length)) best = i
  if (best >= 0 && Math.abs(pool[best].length - length) <= 4 + length * 0.15) return pool.splice(best, 1)[0]
  let s = ''
  while (s.length < length - 2) s += `${s ? ' ' : ''}${words[(cursor += 37) % words.length]}`
  return s[0].toUpperCase() + s.slice(1)
}
const out: Message[] = [], ids = new Set<string>()
const push = (m: Message) => { ids.add(`${m.area}.${m.id}`); out.push(m) }
const idOf = (area: string, en: string) => {
  const base = clean(en.replace(/\{[^}]*\}/g, ' ').replace(/[^a-zA-Z ]/g, ' ')).split(' ').filter((w) => w.length > 2).slice(0, 3).map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('') || 'text'
  let id = base
  for (let n = 2; ids.has(`${area}.${id}`) || /^(default|new|delete|class|return|for|with|function|import|export)$/.test(id); n++) id = `${base}${n}`
  return id
}

for (const s of SEEDS) push({ area: s.area, id: s.id, en: s.en, es: s.es, kind: s.kind ?? (/\{/.test(s.en as string) ? 'vars' : 'plain') })
const areas = ['glyphs', 'criadero', 'pieces', 'engine', 'topbar', 'inspector']
frames: for (const fr of FRAMES) for (const [id, en, es, f] of NOUNS) {
  if (out.filter((m) => m.kind === 'plural').length >= WANT.plural) break frames
  push({ area: areas[out.length % areas.length], id: id + fr.id, kind: 'plural', en: fr.en(...en), es: { ...fr.es(...es, f), many: fr.es(es[0], `de ${es[1]}`, f).other } })
}
const room = (area: string) => out.filter((m) => m.area === area).length < (WANT.area[area] ?? 400)
const fill = (from: typeof plain, kind: 'plain' | 'vars', until: () => boolean) => {
  // round robin over what the product has, spread evenly
  const step = Math.max(1, Math.floor(from.length / 1000))
  for (let k = 0; k < step; k++) for (let i = k; i < from.length; i += step) {
    if (until()) return
    const { area, es } = from[i]
    if (!room(area)) continue
    const slots = es.match(/\{[^}]*\}/g) ?? [], text = englishOf(Math.max(4, Math.round((es.length - slots.join('').length) * 0.92))), ws = text.split(' ')
    slots.forEach((s, j) => ws.splice(Math.round(((j + 1) * ws.length) / (slots.length + 1)), 0, s))
    const en = ws.join(' ')
    push({ area, id: idOf(area, en), kind, en, es })
  }
}
fill(withVars, 'vars', () => out.filter((m) => m.kind === 'vars').length >= WANT.vars)
// the product has fewer templates of three variables or less than asked: a name after a plain sentence makes the rest
for (const p of plain.filter((_, i) => i % 7 === 3)) {
  if (out.filter((m) => m.kind === 'vars').length >= WANT.vars) break
  if (!room(p.area)) continue
  const en = `${englishOf(Math.round(p.es.length * 0.92)).replace(/[.:;,]$/, '')}: {name}`
  push({ area: p.area, id: idOf(p.area, en), kind: 'vars', en, es: `${p.es.replace(/[.:;,]$/, '')}: {name}` })
}
fill(plain, 'plain', () => out.length >= WANT.total - 1)
// short of real text in some area: words of the product fill what is left
for (let i = 0; out.length < WANT.total - 1; i++) {
  const p = plain[(i * 7) % plain.length], q = plain[(i * 13 + 5) % plain.length], es = `${p.es} ${q.es}`.slice(0, 60), en = englishOf(55)
  push({ area: ['glyphs', 'pieces', 'criadero', 'inspector', 'release', 'topbar'][i % 6], id: idOf('x', en) + i, kind: 'plain', en, es })
}
push({ area: 'common', id: 'sentinel', kind: 'plain', en: 'ZZ-sentinel-only-in-english', es: SENTINEL })

const count = (k: string) => out.filter((m) => m.kind === k).length
await Bun.write(`${import.meta.dir}/catalog.json`, `[\n${out.map((m) => JSON.stringify(m)).join(',\n')}\n]\n`)
const by = Object.groupBy(out, (m) => m.area)
console.log(out.length, { plain: count('plain'), vars: count('vars'), plural: count('plural'), select: count('select') }, Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v!.length])), 'found in the product:', { plain: plain.length, vars: withVars.length })
