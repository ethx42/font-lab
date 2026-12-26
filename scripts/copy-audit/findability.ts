/**
 * The findability test of the copy audit: given a task and only the labels, where does someone go?
 *   bun scripts/copy-audit/findability.ts <answers-dir>     scores <tree>.<model>.<n>.json, writes results.json and results.md
 *   bun scripts/copy-audit/findability.ts --check           tasks against trees: no reused words, every target in place
 *   bun scripts/copy-audit/findability.ts --build           writes trees, keys, task lists and prompts
 *   bun scripts/copy-audit/findability.ts --build --map <interface-map.json> --as actual-es
 *                                                           one tree from the labels of a finished interface
 * Never build between taking the test and scoring it: the keys must be those of the trees that were read.
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { commandRoot } from './lib/tree'

type Lang = 'es' | 'en'
type Label = { today: string | null; en: string | null; es: string | null }
type MapItem = { id: string; kind: string; label: string; parent: string | null; visibleLabel?: boolean }
type Place = { item: string; status?: string; label: Label; accessibleName?: { en: string | null; es: string | null }; moved?: boolean; renamed?: boolean }
type OtherName = { name: string; en: string; es: string }
type Node = { id: string; parent: string | null; label: string; onScreen: boolean }
type Entry = { items: string[]; label: string; path: string; area: string; onScreen: boolean }
type Key = Record<string, Entry>
type Target = { id: string; direct?: boolean; in?: string; onlyAfter?: boolean; reason: string; note?: string }
type Task = { id: string; about: string; audit: string; control: boolean; en: string; es: string; targets: Target[] }
type Choice = { mode?: string | null; control?: string | null } | null
type Answer = { task: string; first: Choice; second?: Choice; confidence?: string }

const DOCS = join(commandRoot(), 'docs/copy-audit'), OUT = join(DOCS, 'findability')
const read = <T>(path: string): Promise<T> => Bun.file(path).json()
const groupBy = <T, K>(xs: T[], by: (x: T) => K) => xs.reduce((m, x) => m.set(by(x), [...(m.get(by(x)) ?? []), x]), new Map<K, T[]>())
const write = (name: string, x: unknown) => Bun.write(join(OUT, name), typeof x === 'string' ? x : `${JSON.stringify(x, null, 2)}\n`)
const langOf = (tree: string): Lang => (tree.endsWith('-en') ? 'en' : 'es')
/** A target may exist in both conditions and lead there in only one: `in` is `before` or `after`; a finished interface counts as after. */
const holds = (t: Target, tree: string) => !t.in || (t.in === 'before') === tree.startsWith('before')

// ---- where things stand ----

/** Sentences and readouts that instruct (hints, not labels), and the keys, whose labels today are only the keys. */
const LEFT_OUT = (id: string) => /^shortcuts?(\.|$)/.test(id) || ['toasts', 'statusbar.hints', 'panel.dna.note', 'panel.dna.footer', 'panel.lt.note', 'mode.rhythm.readout'].includes(id)
const ROOTS = ['new.skip', 'topbar', 'banner', 'modebar', 'rail', 'mode.tester', 'mode.glyphs', 'mode.glyph', 'mode.rhythm', 'mode.variations', 'mode.release', 'panel.dna', 'panel.agents', 'panel.agents.tab', 'new.panel.proposals', 'flag.proposal', 'statusbar', 'mode.lettering', 'emptylab']
/** What opens over the lab stands under the control that opens it. */
const OPENED_BY: Record<string, string> = {
  'dialog.starts': 'menu.project.new', 'dialog.delete': 'menu.project.delete', 'dialog.trash': 'menu.project.trash', 'dialog.italic': 'menu.project.pair',
  'dialog.complete': 'mode.glyphs.complete', 'dialog.addglyph': 'mode.glyphs.add', 'dialog.fitness': 'panel.lt.bar.convert', 'dialog.palette': 'topbar.palette',
  'dialog.help': 'command.help', 'panel.criadero': 'mode.variations.criadero', 'dialog.criadero.compare': 'panel.criadero.zoom',
}
const SIDE = 'side.rhythm'
/** Final places, by hand from `place.final` of names.json: [item, parent, the sibling it follows (`^`: first)]. An item may stand in two places. */
const MOVES: [string, string | null, string?][] = [
  ['new.skip', null], ['new.panel.proposals', null],
  ['new.panel.fontinfo', 'menu.project', 'menu.project.new'], ['new.fontinfo.brief', 'new.panel.fontinfo', 'group.meta.intent'],
  ['new.group.optical', 'panel.dna', 'group.forma'], ['new.group.ornament', 'panel.dna', 'group.remates'],
  ...['overshoot', 'joinThin', 'roundComp'].map((k): [string, string] => [`group.forma.knob.${k}`, 'new.group.optical']),
  ...['color.knob.taper', 'color.knob.engrave', 'remates.knob.branch', 'remates.knob.web', 'remates.knob.webs', 'remates.knob.drip', 'remates.knob.hook'].map((k): [string, string] => [`group.${k}`, 'new.group.ornament']),
  ['group.remates.knob.cutWidth', 'group.forma'], ['group.remates.knob.stencil', 'group.forma'], ['group.ritmo.knob.slant', 'group.forma'],
  [SIDE, 'mode.rhythm'], ['group.ritmo.knob.spacing', SIDE], ['group.kerning', SIDE], ['new.rhythm.pairs', SIDE, 'group.kerning'],
  ['group.glyph.addparam', 'panel.dna', 'group.any.reset'],
  ['panel.lt.bar.finish', 'group.lt.acabado', '^'],
  ...['reference', 'pin', 'unpin'].flatMap((k): [string, string][] => [[`card.review.${k}`, 'card.review'], [`card.review.${k}`, 'panel.note']]),
  ['panel.agents.empty', 'new.panel.proposals'], ['panel.agents.card', 'new.panel.proposals'], ['panel.agents.done', 'new.panel.proposals'],
  ['new.statusbar.shortcuts', 'statusbar'], ['dialog.help', 'new.statusbar.shortcuts'],
  ['new.tester.share', 'mode.tester'], ['new.piece.new', 'panel.lt.bar', 'panel.lt.bar.piece'], ['new.piece.breed', 'panel.lt.bar', 'panel.lt.bar.criadero'],
  ['new.review.field', 'card.review'],
]
/** Two items of today that are one line in the final interface. */
const SAME_AS: Record<string, string> = {
  'group.meta': 'new.panel.fontinfo', 'group.lt.propuestas': 'new.panel.proposals',
  ...Object.fromEntries(['view', 'reject', 'accept'].map((k) => [`group.lt.propuestas.${k}`, `panel.agents.card.${k}`])),
}
/** Names of `otherNames` that a control of the tree takes in one library or with one finish: they stand on its line, after its own. */
const ALSO: Record<string, string> = {
  'group.lt.acabado.intensity': 'piece.finish.flat.intensity', 'group.color.knob.taper': 'osario.knob.taper', 'group.color.knob.engrave': 'osario.knob.engrave',
  'group.remates.knob.branch': 'osario.knob.branch', 'group.remates.knob.web': 'osario.knob.web', 'group.remates.knob.hook': 'osario.knob.hook',
}

// ---- what a line says ----

const NO_NAME = { es: 'sin nombre', en: 'no name' }
const NAMELESS: Record<string, Record<Lang, string>> = {
  topbar: { es: 'barra superior', en: 'top bar' }, statusbar: { es: 'barra al pie', en: 'bar at the foot' }, banner: { es: 'aviso bajo la barra superior', en: 'notice under the top bar' },
  'panel.lt.bar': { es: 'barra sobre el lienzo', en: 'bar over the canvas' },
}
/** One example for each value that varies, the same in every tree; what would name the answer of a task stays generic. */
const VALUES: Record<string, string | [es: string, en: string]> = {
  ...Object.fromEntries(['the family name', 'family', 'familia', 'tipografía'].map((k) => [k, 'Lab Sans'])), tipografías: 'Lab Sans, Lab Serif',
  ...Object.fromEntries(['glyph', 'glifo', 'n', 'x', 'char', 'letra'].map((k) => [k, 'n'])), a: 'a', first: 'T', second: 'o', letters: 'n, o', letras: 'n, o', characters: 'ñ',
  axis: ['Peso', 'Weight'], 'axis.name': 'Weight', 'Weight (wght)': 'Weight (wght)', 'axis.tag': 'wght', tag: 'wght',
  master: 'Regular', masters: 'Light, Regular, Bold', Light: 'Light', Regular: 'Regular', Bold: 'Bold', X: 'Regular', instance: 'Medium',
  ...Object.fromEntries(['N', 'count'].map((k) => [k, '3'])), ...Object.fromEntries(['number', 'position', '1', 'v', 'k'].map((k) => [k, '1'])),
  KB: '48 KB', ms: '120 ms', '461': '461', '305/305': '305/305', done: '305', total: '305', value: '400', factor: '1', advance: '574', avance: '574', left: '67', right: '67',
  adjustment: '0', seed: '11', semilla: '11', hora: '10:24', time: '10:24', file: 'LabSans.woff2', size: '38 KB', grupo: 'Universal', group: 'Universal',
  nombre: 'nube', piece: 'nube', text: 'nube', field: ['Licencia', 'License'], kind: ['esquina', 'corner'],
  groups: ['Proporciones, Grosor y contraste, Forma, Correcciones ópticas, Serifas y terminales, Ornamento, Espaciado general', 'Proportions, Thickness & contrast, Shape, Optical corrections, Serifs & terminals, Ornament, Overall spacing'],
  what: ['Actual', 'Current'], '…': ['Actual', 'Current'],
  ...Object.fromEntries([['título', 'title'], ['autor', 'author'], ['perilla', 'parameter'], ['piel', 'skin'], ['modo', 'mode'], ['alternativa', 'alternate'], ['perillas que cambian', 'changes']]
    .flatMap(([es, en]) => [es, en].map((k) => [k, [{ perilla: '(parámetro)', 'perillas que cambian': '(cambios)' }[es] ?? `(${es})`, `(${en})`] as [string, string]]))),
  oldSkin: ['(otra piel)', '(other skin)'], texto: ['(texto)', '(text)'],
}
const VALUES_OF: Record<string, typeof VALUES> = {
  'topbar.axis.marks': { n: '400' }, 'mode.glyph.base': { glyph: 'a' }, 'dialog.addglyph.copy': { glyph: 'a' }, 'command.ask': { text: ['(texto)', '(text)'] },
  'dialog.starts.create': { nombre: 'Lab Sans' }, 'mode.variations.seed': { N: '11' }, 'mode.glyphs.count': { count: '307' }, 'panel.lt.missing': { x: 'ñ' },
  'mode.rhythm.band': { value: '67' }, 'mode.rhythm.kern': { value: '−20' }, 'command.instance': { X: 'Medium' }, 'mode.glyph.strip': { master: 'Light Regular Bold' }, 'mode.glyph.canvas.point': { total: '24' },
  ...Object.fromEntries(['panel.criadero.tile', 'panel.criadero.zoom', 'dialog.criadero.compare'].map((k) => [k, { n: '2', number: '2' }])),
}
const fill = (id: string, lang: Lang, raw: string) => raw.replace(/\{([^}]*)\}/g, (_, k: string) => {
  const v = VALUES_OF[id]?.[k] ?? VALUES[k]
  if (v === undefined) throw new Error(`${id}: no example value for {${k}}`)
  return typeof v === 'string' ? v : v[lang === 'es' ? 0 : 1]
})
/** The English descriptions of what has no name go; states and options are separated in one way everywhere. */
const say = (id: string, lang: Lang, raw: string | null, final?: { options: boolean }) => {
  const bare = (raw ?? '').replace(/\[[^\]]{2,}\]\s*/g, '').replace(/ {2,}/g, ' ').trim()
  const apart = !final || id === 'mode.rhythm.canvas' ? bare : bare.replace(/ ?; /g, ' / ')
  const one = final?.options ? apart.replace(/(: )(.+)$/, (_, colon: string, list: string) => colon + list.replaceAll(', ', ' / ')) : apart
  if (one) return fill(id, lang, one)
  return `(${[NAMELESS[id]?.[lang], NO_NAME[lang]].filter(Boolean).join(', ')})`
}

// ---- trees ----

/** `places` corrects the map where the audit wrote today's label in full (its options). */
const nodesToday = (items: MapItem[], lang: Lang, places: Place[] = []): Node[] => items.filter((i) => !LEFT_OUT(i.id)).map((i) => ({
  id: i.id, parent: OPENED_BY[i.id] ?? i.parent, label: say(i.id, lang, places.find((p) => p.item === i.id)?.label.today ?? i.label), onScreen: i.visibleLabel !== false && !/^\[[^\]]{2,}\]$/.test(i.label),
}))
const nodesFinal = (items: MapItem[], places: Place[], added: Place[], others: OtherName[], lang: Lang): Node[] => {
  const other = (name: string) => { const o = others.find((x) => x.name === name); if (!o) throw new Error(`names.json has no ${name}`); return o }
  const byId = new Map(items.map((i) => [i.id, i])), moves = groupBy(MOVES, ([id]) => id)
  const all: Place[] = [...places.filter((p) => !LEFT_OUT(p.item) && !SAME_AS[p.item] && p.status !== 'removed' && p.status !== 'merged'), ...added, { item: SIDE, label: { today: null, ...other('spacing.sidePanel') } }]
  return all.flatMap((p) => {
    const old = byId.get(p.item), hidden = old?.visibleLabel === false, own = p.label[lang]
    // a field called by what is typed in it has only an accessible name today; both trees give that name
    const raw = p.item === 'panel.lt.bar.text' ? p.accessibleName?.[lang] ?? own : own
    const label = [say(p.item, lang, raw, { options: / \/ /.test(p.label.today ?? '') }), ...(ALSO[p.item] ? [other(ALSO[p.item])[lang]] : [])].join(' / ')
    const node = { id: p.item, label, onScreen: !hidden && raw !== null && p.item !== SIDE }
    const to = moves.get(p.item)
    const parent = OPENED_BY[p.item] ?? old?.parent ?? null
    return (to ? to.map(([, at]) => at) : [parent]).map((at) => ({ ...node, parent: at && (SAME_AS[at] ?? at) }))
  })
}

const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  const a = Math.imul(seed ^ (seed >>> 15), 1 | seed), b = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a
  return ((b ^ (b >>> 14)) >>> 0) / 2 ** 32
}
const codes = (tree: string) => {
  const next = random(Number(Bun.hash.crc32(`findability ${tree}`)))
  return [...'ABCDEFGHJKLMNPQRSTUVWXYZ'].flatMap((l) => Array.from({ length: 90 }, (_, i) => `${l}${i + 10}`)).map((c) => [next(), c] as const).sort(([a], [b]) => a - b).map(([, c]) => c)
}
const plant = (tree: string, nodes: Node[]) => {
  const kids = groupBy(nodes, (n) => n.parent), ids = new Set(nodes.map((n) => n.id)), code = codes(tree), key: Key = {}, lines: string[] = [], seen = new Set<Node>()
  const lost = nodes.filter((n) => n.parent && !ids.has(n.parent))
  if (lost.length) throw new Error(`${tree}: no parent for ${lost.map((n) => `${n.id} (${n.parent})`).join(', ')}`)
  const inOrder = (parent: string | null) => {
    const all = kids.get(parent) ?? []
    if (parent === null) return ROOTS.flatMap((id) => all.filter((n) => n.id === id)).concat(all.filter((n) => !ROOTS.includes(n.id)))
    if (tree.startsWith('before')) return all
    return MOVES.filter(([, at, after]) => at === parent && after).reduce((list, [id, , after]) => {
      const it = list.find((n) => n.id === id)
      if (!it) return list
      const rest = list.filter((n) => n !== it)
      return after === '^' ? [it, ...rest] : rest.flatMap((n) => (n.id === after ? [n, it] : [n]))
    }, all)
  }
  const walk = (parent: string | null, path: string[], area: string | null) => inOrder(parent).forEach((n) => {
    const at = code[lines.length], here = [...path, n.label], top = area ?? at
    const twins = tree.startsWith('before') ? [] : Object.keys(SAME_AS).filter((k) => SAME_AS[k] === n.id)
    key[at] = { items: [n.id, ...twins], label: n.label, path: here.join(' › '), area: top, onScreen: n.onScreen }
    lines.push(`${'  '.repeat(path.length)}${n.label} [${at}]`)
    seen.add(n)
    walk(n.id, here, top)
  })
  walk(null, [], null)
  if (seen.size !== nodes.length) throw new Error(`${tree}: ${nodes.filter((n) => !seen.has(n)).map((n) => n.id).join(', ')} hang from nothing`)
  return { key, text: `${lines.join('\n')}\n` }
}

const prompt = (tree: string) => `# Where would you go?

You are a stand-in for a person who designs typefaces and opens a program for the first time. That person sees only its labels: no icons, no hints, no layout, no manual. You are a stress test of those labels, not a user, and nobody will take your answers for those of one.

## What you may do

1. Read \`tree-${tree}.txt\`, in the folder of this file: every label of the program, indented by what holds what.
2. Read \`tasks-${langOf(tree)}.json\`, in the same folder: the tasks, each with its \`id\`.
3. Write your answer, once, to the output path you were given.

Nothing else. Do not open, list or search any other file or folder, do not look at the code of the program, do not use any other tool, and do not delegate. If you already know something about this program from elsewhere, leave it out: answer from the labels.

## How to read the tree

- The code in brackets at the end of a line, such as \`[A12]\`, only identifies the line. It means nothing.
- A line without indentation is a mode or a part of the window; the lines under it are what it holds. What a button opens stands under the button.
- « / » separates the states or options of one control. A word in parentheses stands for something that varies, or says that a thing has no name on screen. Names such as Lab Sans, nube, n or Regular are examples of content.

## What to answer

Take the tasks one by one, as if each were the first. For each, write where you would go first, where you would go if that were wrong, and how confident you are. Answer as that person would, quickly and by the words; do not reason out how the program must be built, and do not look for a trick. Never leave out a task: if you are lost, give your best guess and say so.

- \`first\`: \`mode\` is the code of the line without indentation, \`control\` the code of the line you would use inside it. If you would only open the mode, repeat its code in \`control\`.
- \`second\`: the same, for another place.
- \`confidence\`: \`"sure"\`, \`"unsure"\` or \`"lost"\`.

The file is JSON and holds nothing else:

\`\`\`json
{
  "tree": "${tree}",
  "answers": [
    { "task": "t01", "first": { "mode": "A12", "control": "B34" }, "second": { "mode": "C56", "control": "D78" }, "confidence": "unsure" }
  ]
}
\`\`\`

The codes of the example are not real. When the file is written, reply only «done».
`

const build = async (mapPath: string | undefined, as: string | undefined) => {
  const items = (await read<{ items: MapItem[] }>(mapPath ? resolve(mapPath) : join(DOCS, 'interface-map.json'))).items
  const { places, newControls, otherNames } = await read<{ places: Place[]; newControls: Place[]; otherNames: OtherName[] }>(join(DOCS, 'names.json'))
  if (mapPath && !/^actual-(es|en)$/.test(as ?? '')) throw new Error('--map needs --as actual-es or --as actual-en')
  const trees: [string, Node[]][] = mapPath ? [[as!, nodesToday(items, langOf(as!))]]
    : [['before-es', nodesToday(items, 'es', places)], ['after-es', nodesFinal(items, places, newControls, otherNames, 'es')], ['after-en', nodesFinal(items, places, newControls, otherNames, 'en')]]
  const tasks = (await read<{ tasks: Task[] }>(join(OUT, 'tasks.json'))).tasks
  mkdirSync(join(OUT, 'keys'), { recursive: true })
  for (const [tree, nodes] of trees) {
    const { key, text } = plant(tree, nodes)
    await Promise.all([write(`tree-${tree}.txt`, text), write(`keys/${tree}.json`, key), write(`prompt-${tree}.md`, prompt(tree))])
    console.log(`${tree}: ${Object.keys(key).length} lines`)
  }
  await Promise.all((['es', 'en'] as const).map((lang) => write(`tasks-${lang}.json`, tasks.map((t) => ({ id: t.id, task: t[lang] })))))
}

const treesOf = async () => {
  const names = readdirSync(join(OUT, 'keys')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
  const order = ['before-es', 'after-es', 'after-en', 'actual-es', 'actual-en']
  return new Map(await Promise.all(names.sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(async (n) => [n, await read<Key>(join(OUT, 'keys', `${n}.json`))] as const)))
}
const placesOf = (key: Key, targets: Target[]) => Object.keys(key).filter((c) => targets.some((t) => key[c].items.includes(t.id)))

// ---- check ----

const STOP = new Set(`the and for with that this from its into what which who how you your are was not but them they their there has have had can than then when where
  a an as at be by do go he if in is it me my no of on or so to up us we you y o u e el la lo le de en al se si su tu te mi me ya que es
  las los del que con por para como esta este esto estas estos ese esa eso sus tus pero son hay donde cuando cual quien`.split(/\s+/))
/** Words no task about type can avoid. */
const ALLOWED = new Set(['letr', 'lett'])
const stems = (s: string) => new Set(s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\{[^}]*\}|\[[^\]]{2,}\]/g, ' ').split(/[^a-z0-9/]+/)
  .flatMap((w) => (w === 'a/b' ? [w] : w.split('/'))).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.slice(0, 4)).filter((w) => !ALLOWED.has(w)))
const check = async () => {
  const { tasks } = await read<{ tasks: Task[] }>(join(OUT, 'tasks.json')), trees = await treesOf(), bad: string[] = []
  const { places, newControls } = await read<{ places: Place[]; newControls: Place[] }>(join(DOCS, 'names.json'))
  const names = new Map([...places, ...newControls].map((p) => [p.item, p]))
  tasks.forEach((t) => {
    t.targets.forEach((x) => {
      const p = names.get(x.id)
      if (!p) return bad.push(`${t.id}: ${x.id} is not an item`)
      for (const [name, label] of Object.entries(p.label)) for (const lang of ['en', 'es'] as const) {
        const said = stems(t[lang]), shared = [...stems(label ?? '')].filter((w) => said.has(w))
        if (shared.length) bad.push(`${t.id} (${lang}) shares «${shared.join(', ')}» with ${x.id}, ${name}: ${label}`)
      }
    })
    trees.forEach((key, tree) => {
      const here = t.targets.filter((x) => holds(x, tree))
      if (!placesOf(key, here.filter((x) => x.direct)).length) bad.push(`${t.id}: no direct target in ${tree}`)
    })
    const paths = (tree: string) => placesOf(trees.get(tree)!, t.targets.filter((x) => x.direct && holds(x, tree))).map((c) => trees.get(tree)![c].path).join('|')
    if (t.control !== (paths('before-es') === paths('after-es'))) bad.push(`${t.id}: control should be ${!t.control}`)
  })
  const reached = new Set(tasks.flatMap((t) => [...placesOf(trees.get('before-es')!, t.targets.filter((x) => x.direct))].map((c) => trees.get('before-es')![trees.get('before-es')![c].area].items[0])))
  ROOTS.filter((r) => r.startsWith('mode.') && !reached.has(r)).forEach((r) => bad.push(`no task leads to ${r}`))
  console.log(bad.length ? bad.join('\n') : `${tasks.length} tasks: no shared words, every target in place, every mode covered`)
  if (bad.length) process.exit(1)
}

// ---- score ----

const CONFIDENCE = ['sure', 'unsure', 'lost']
const score = async (dir: string) => {
  const { tasks } = await read<{ tasks: Task[] }>(join(OUT, 'tasks.json')), trees = await treesOf()
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  const problems: string[] = []
  const runs = (await Promise.all(files.map(async (file) => {
    const [, tree, model, n] = file.match(/^([^.]+)\.(.+)\.([^.]+)\.json$/) ?? []
    if (!tree || !trees.has(tree)) { problems.push(`${file}: the name is not <tree>.<model>.<n>.json with a known tree`); return [] }
    try {
      const x = await read<{ tree?: string; answers: Answer[] }>(join(dir, file))
      if (!Array.isArray(x.answers)) throw new Error('no answers')
      if (x.tree && x.tree !== tree) { problems.push(`${file}: says it read ${x.tree}; left out`); return [] }
      const twice = x.answers.filter((a, i) => x.answers.findIndex((b) => b.task === a.task) !== i).map((a) => a.task)
      if (twice.length) problems.push(`${file}: ${twice.join(', ')} answered twice; the first counts`)
      const unknown = x.answers.filter((a) => !tasks.some((t) => t.id === a.task)).map((a) => a.task)
      if (unknown.length) problems.push(`${file}: unknown tasks ${unknown.join(', ')}`)
      return [{ tree, model, n, file, answers: new Map([...x.answers].reverse().map((a) => [a.task, a])) }]
    } catch (e) { problems.push(`${file}: cannot be read (${(e as Error).message})`); return [] }
  }))).flat()
  if (!runs.length) throw new Error(`no answers to score in ${dir}${problems.length ? `\n${problems.join('\n')}` : ''}`)

  const clean = (c: unknown) => (typeof c === 'string' ? c.replace(/[[\]\s]/g, '').toUpperCase() : '')
  const rows = runs.flatMap((r) => tasks.map((t) => {
    const key = trees.get(r.tree)!, here = t.targets.filter((x) => holds(x, r.tree)), hits = placesOf(key, here), direct = placesOf(key, here.filter((x) => x.direct)), areas = new Set(hits.map((c) => key[c].area))
    const a = r.answers.get(t.id)
    const pick = (c?: Choice) => clean(c?.control) || clean(c?.mode)
    const first = pick(a?.first), second = pick(a?.second)
    if (first && !key[first]) problems.push(`${r.file}: ${t.id} answers ${first}, which is not in the tree`)
    if (second && !key[second]) problems.push(`${r.file}: ${t.id} gives ${second} as second choice, which is not in the tree`)
    if (!a) problems.push(`${r.file}: ${t.id} has no answer`)
    const hit = hits.includes(first)
    return {
      tree: r.tree, model: r.model, run: r.n, task: t.id, first: key[first]?.path ?? null, second: key[second]?.path ?? null, item: key[first]?.items[0] ?? null,
      hit, direct: direct.includes(first), secondHit: !hit && hits.includes(second), rightMode: !hit && !!key[first] && areas.has(key[first].area),
      confidence: CONFIDENCE.includes(a?.confidence ?? '') ? a!.confidence! : 'none',
    }
  }))
  type Rows = typeof rows
  const sum = (xs: Rows) => {
    const share = (f: (x: Rows[number]) => boolean) => (xs.length ? xs.filter(f).length / xs.length : null)
    return {
      n: xs.length, hit: share((x) => x.hit), direct: share((x) => x.direct), secondHit: share((x) => x.secondHit), rightMode: share((x) => x.rightMode),
      ...Object.fromEntries(CONFIDENCE.map((c) => [c, share((x) => x.confidence === c)])) as Record<'sure' | 'unsure' | 'lost', number | null>, sureAndWrong: share((x) => !x.hit && x.confidence === 'sure'),
    }
  }
  const named = [...trees.keys()].filter((t) => rows.some((r) => r.tree === t))
  /** Tasks whose direct targets have, today, a name only for assistive technology: their gain may not show on screen. */
  const unseen = new Set(tasks.filter((t) => { const key = trees.get('before-es')!; return placesOf(key, t.targets.filter((x) => x.direct && holds(x, 'before-es'))).every((c) => !key[c].onScreen) }).map((t) => t.id))
  const controls = new Set(tasks.filter((t) => t.control).map((t) => t.id))
  const missed = (xs: Rows) => [...groupBy(xs.filter((x) => !x.hit), (x) => x.first ?? '(no valid answer)')].map(([path, ys]) => ({ path, times: ys.length, item: ys[0].item })).sort((a, b) => b.times - a.times)
  const perTask = tasks.map((t) => ({
    task: t.id, en: t.en, es: t.es, audit: t.audit, control: t.control, nameNotOnScreen: unseen.has(t.id),
    trees: Object.fromEntries(named.map((tree) => { const xs = rows.filter((r) => r.tree === tree && r.task === t.id); return [tree, { ...sum(xs), wentTo: missed(xs) }] })),
  }))
  const totals = Object.fromEntries(named.map((tree) => {
    const xs = rows.filter((r) => r.tree === tree)
    return [tree, {
      runs: runs.filter((r) => r.tree === tree).length, all: sum(xs), controls: sum(xs.filter((x) => controls.has(x.task))), changed: sum(xs.filter((x) => !controls.has(x.task))),
      namesOnScreen: sum(xs.filter((x) => !unseen.has(x.task))), byModel: Object.fromEntries([...groupBy(xs, (x) => x.model)].map(([m, ys]) => [m, sum(ys)])),
    }]
  }))
  const PAIRS = [['before-es', 'after-es'], ['after-en', 'after-es'], ['after-es', 'actual-es'], ['after-en', 'actual-en'], ['before-es', 'actual-es']].filter((p) => p.every((t) => named.includes(t)))
  const comparisons = PAIRS.map(([from, to]) => {
    const moved = perTask.map((t) => ({ ...t, by: t.trees[to].hit! - t.trees[from].hit! })).sort((a, b) => a.by - b.by)
    return { from, to, change: totals[to].all.hit! - totals[from].all.hit!, worse: moved.filter((t) => t.by < 0), better: moved.filter((t) => t.by > 0).reverse(), same: moved.filter((t) => t.by === 0).length }
  })
  const brief = ({ worse, better, ...c }: (typeof comparisons)[number]) => ({ ...c, worse: worse.map((t) => ({ task: t.task, by: t.by, wentTo: t.trees[c.to].wentTo })), better: better.map((t) => ({ task: t.task, by: t.by })) })
  await write('results.json', { note: 'Agents standing in for people: a stress test of the labels, not user research.', files: runs.map((r) => r.file), problems, totals, comparisons: comparisons.map(brief), tasks: perTask, answers: rows })

  // ---- the report ----
  const pc = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)} %`), points = (x: number) => `${x > 0 ? '+' : ''}${Math.round(x * 100)}`
  const cell = (s: string) => s.replaceAll('|', '\\|').replaceAll('\n', ' ')
  const table = (head: string[], body: (string | number)[][]) => [`| ${head.join(' | ')} |`, `|${head.map(() => ' --- |').join('')}`, ...body.map((r) => `| ${r.map((c) => cell(String(c))).join(' | ')} |`)].join('\n')
  const sumRow = (s: ReturnType<typeof sum>) => [s.n, pc(s.hit), pc(s.direct), pc(s.secondHit), pc(s.rightMode), pc(s.sure), pc(s.unsure), pc(s.lost), pc(s.sureAndWrong)]
  const HEAD = ['n', 'first hits', 'most direct', 'second hits', 'right mode, wrong control', 'sure', 'unsure', 'lost', 'sure and wrong']
  const marks = (t: { control: boolean; nameNotOnScreen: boolean }) => `${t.control ? ' (control)' : ''}${t.nameNotOnScreen ? ' ‡' : ''}`
  const went = (xs: { path: string; times: number }[]) => xs.slice(0, 4).map((w) => `${w.path} (${w.times})`).join('; ') || '–'
  const least = Math.min(...named.map((t) => totals[t].runs))
  await write('results.md', [
    '# Findability: results', '',
    'Agents standing in for people. This is a stress test of the labels, **not user research**: it says which names mislead a reader of words, not what designers do. Written by `scripts/copy-audit/findability.ts`; the method and its limits are in [README.md](README.md).', '',
    `${runs.length} runs: ${named.map((t) => `${t} ${totals[t].runs}`).join(', ')}. One answer weighs ${least ? Math.round(100 / least) : '–'} points in a task of the tree with fewest runs, so a small difference in one task is noise. n counts answers; an answer that is missing or names no line of the tree counts as a miss.`, '',
    '## Totals', '',
    table(['tree', 'tasks', ...HEAD], named.flatMap((t) => [[t, 'all', ...sumRow(totals[t].all)], [t, 'changed by the audit', ...sumRow(totals[t].changed)], [t, 'controls', ...sumRow(totals[t].controls)], [t, 'without ‡', ...sumRow(totals[t].namesOnScreen)]])), '',
    'Second hits and right mode count only answers whose first choice missed. ‡: today the most direct target has a name only for assistive technology, or none, so what the tree gains may not show on screen. Controls are the tasks whose target has the same words in the same place before and after: they should not change.', '',
    '### By model', '',
    table(['tree', 'model', ...HEAD], named.flatMap((t) => Object.entries(totals[t].byModel).map(([m, s]) => [t, m, ...sumRow(s)]))), '',
    ...comparisons.flatMap((c) => [
      `## ${c.from} → ${c.to}`, '', `First hits: ${pc(totals[c.from].all.hit)} → ${pc(totals[c.to].all.hit)} (${points(c.change)} points). Better in ${c.better.length} tasks, worse in ${c.worse.length}, the same in ${c.same}.`, '',
      `### Worse in ${c.to}`, '',
      c.worse.length ? table(['task', 'asked', c.from, c.to, `where they went in ${c.to}`], c.worse.map((t) => [t.task + marks(t), t[langOf(c.to)], pc(t.trees[c.from].hit), pc(t.trees[c.to].hit), went(t.trees[c.to].wentTo)])) : 'None.', '',
      `### Better in ${c.to}`, '', c.better.length ? table(['task', 'asked', c.from, c.to], c.better.map((t) => [t.task + marks(t), t[langOf(c.to)], pc(t.trees[c.from].hit), pc(t.trees[c.to].hit)])) : 'None.', '',
    ]),
    '## Labels that attract the wrong task', '', 'Where first choices went when they missed. A line that collects several tasks is a finding about its name.', '',
    ...named.flatMap((tree) => {
      const by = [...groupBy(rows.filter((r) => r.tree === tree && !r.hit && r.first), (r) => r.first!)].map(([path, xs]) => [path, xs.length, [...new Set(xs.map((x) => x.task))].join(', ')] as const).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 15)
      return [`### ${tree}`, '', by.length ? table(['line', 'times', 'tasks'], by.map((r) => [...r])) : 'None twice.', '']
    }),
    '## Every task', '',
    ...perTask.flatMap((t) => [`### ${t.task}${marks(t)}`, '', `${t.en} / ${t.es}`, '', table(['tree', ...HEAD, 'where the misses went'], named.map((tree) => [tree, ...sumRow(t.trees[tree]), went(t.trees[tree].wentTo)])), '']),
    ...(problems.length ? ['## Problems in the answers', '', ...problems.map((p) => `- ${p}`), ''] : []),
  ].join('\n'))
  console.log(`${runs.length} runs scored; ${problems.length} problems in the answers`)
  named.forEach((t) => console.log(`${t}: ${pc(totals[t].all.hit)} first hits in ${totals[t].all.n} answers`))
}

const args = Bun.argv.slice(2), after = (flag: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined)
if (args.includes('--build')) await build(after('--map'), after('--as'))
if (args.includes('--build') || args.includes('--check')) await check()
else if (args[0] && existsSync(args[0])) await score(resolve(args[0]))
else { console.error('Usage: bun scripts/copy-audit/findability.ts <answers-dir> | --check | --build [--map <interface-map.json> --as actual-es]'); process.exit(1) }
