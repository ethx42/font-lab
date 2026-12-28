// Espina (organic library): proofs, live project and evidence.
// bun scripts/espina.ts proof [text] | zoom A B … | create | sync | poster | frame <name> [text]
import { Resvg } from '@resvg/resvg-js'
import { organicity, organicityFailures, blendedStraight, VF_BLENDS } from '../packages/engine/src/styles/organic/organicity'
import { legibility } from './espina-legib'
import { ORGANIC_FORMS, formSpec } from '../packages/engine/src/styles/organic'
import { og, grow } from '../packages/engine/src/styles/organic/organism'
import { webKinds } from '../packages/engine/src/styles/organic/spiderwebs'
import { projectToIR, buildWithParams, contoursToSvgPath, kernFor, organicProject, paramsAt, resolve, glyphDefs, glyphCodepoints, type Glyph, type Params, type Project } from '@lab/engine'

const OUT = process.env.ESPINA_OUT ?? `${import.meta.dir}/../out/espina`
const API = process.env.FONTLAB_URL ?? 'http://127.0.0.1:4317'
const json = { 'Content-Type': 'application/json' }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

const local = organicProject('espina', 'Espina')
/** Params at a location, with OVER (JSON, e.g. '{"field":1}') laid on top: the spikes' params are off by default. */
const OVER: Partial<Params> = JSON.parse(process.env.OVER ?? '{}')
const pat = (p: Project, loc: Record<string, number>): Params => ({ ...paramsAt(p, loc), ...OVER })
/** The live project, and its mark: what a save says it was made on. Without it, a file the history does not know would refuse every sync. */
const remote = async (): Promise<{ project: Project; mark: string | null } | null> => {
  const r = await fetch(`${API}/api/projects/espina`).catch(() => null)
  return r?.ok ? { project: await r.json(), mark: r.headers.get('X-Document-Mark') } : null
}

type Face = { p: Project; params: Params }
const build = (f: Face) => {
  const glyphs = buildWithParams(f.p, f.params)
  const pairs = new Map(kernFor(f.p, glyphs, f.params).map((k) => [`${k.left} ${k.right}`, k.value]))
  const defs = new Map(glyphDefs(f.p.charset, f.p.library).map((d) => [d.name, d]))
  const kern = (l: string, r: string) => {
    for (const a of [l, defs.get(l)?.kr && `@KR_${defs.get(l)!.kr}`]) for (const b of [r, defs.get(r)?.kl && `@KL_${defs.get(r)!.kl}`]) {
      const v = a && b ? pairs.get(`${a} ${b}`) : undefined
      if (v !== undefined) return v
    }
    return 0
  }
  return { glyphs, byName: new Map(glyphs.map((g) => [g.name, g])), byChar: new Map(glyphs.flatMap((g) => glyphCodepoints(g).map((u) => [String.fromCodePoint(u), g] as const))), kern }
}

/** Glyph run for a text; `names` lets callers swap in alternates (features are not applied by the engine). */
const run = (b: ReturnType<typeof build>, text: string, pick: (g: Glyph, i: number, all: Glyph[]) => Glyph = (g) => g) => {
  const base = [...text].map((ch) => b.byChar.get(ch) ?? b.byName.get('.notdef')!)
  const gs = base.map((g, i) => pick(g, i, base))
  let x = 0
  return {
    placed: gs.map((g, i) => {
      if (i) x += b.kern(gs[i - 1].name, g.name)
      const at = x
      x += g.advance
      return { g, x: at }
    }),
    width: x,
  }
}

const row = (placed: { g: Glyph; x: number; y?: number }[], s: number, x: number, y: number, fill: string) =>
  `<g fill="${fill}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s} ${-s})">${placed.map(({ g, x: gx, y: gy = 0 }) => `<path transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)})" d="${contoursToSvgPath(g.contours)}"/>`).join('')}</g>`

const png = async (svg: string, file: string, width?: number) => {
  await Bun.$`mkdir -p ${OUT}`.quiet()
  const r = new Resvg(svg, { background: '#000', fitTo: width ? { mode: 'width', value: width } : { mode: 'original' }, font: { loadSystemFonts: true } })
  await Bun.write(`${OUT}/${file}`, r.render().asPng())
  console.log(`${OUT}/${file}`)
}

const LOCS = [100, 50, 0].flatMap((grow) => [400, 900].map((wght) => ({ wght, GROW: grow })))

const proof = async (text: string, file = 'proof.png', p = local) => {
  const W = 2000, pad = 50
  const rows = LOCS.map((loc) => {
    const b = build({ p, params: pat(p, loc) })
    return { loc, r: run(b, text) }
  })
  const maxW = Math.max(...rows.map((r) => r.r.width))
  const s = Math.min(0.2, (W - 2 * pad) / maxW)
  const lh = 1500 * s
  const body = rows.map(({ loc, r }, i) => `<text x="${pad}" y="${pad + i * lh + 14}" fill="#777" font-family="Helvetica" font-size="13">wght ${loc.wght} · GROW ${loc.GROW}</text>${row(r.placed, s, pad, pad + i * lh + 1050 * s, '#f2f2f2')}`)
  await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(2 * pad + rows.length * lh)}">${body.join('')}</svg>`, file)
}

/** One glyph per column, big, with outline points (QA of curves, needles and joins). */
const zoom = async (names: string[], loc = { wght: 400, GROW: 100 }, file = 'zoom.png') => {
  const b = build({ p: local, params: pat(local, loc) })
  const s = Number(process.env.SCALE ?? 0.55), cell = 1300 * s, pad = 40 + 500 * s, cols = Number(process.env.COLS ?? 99), rowH = 1500 * s
  const gs = names.map((n) => b.byName.get(n) ?? b.byChar.get(n)!).filter(Boolean)
  const body = gs.map((g, i) => {
    const x = pad + (i % cols) * cell + 120 * s, y = pad + 1050 * s + Math.floor(i / cols) * rowH
    const pts = g.contours.flatMap((c) => c.map((sg) => sg.p0))
    if (process.env.POINTS === '0') return row([{ g, x: 0 }], s, x, y, '#ececec')
    return `${row([{ g, x: 0 }], s, x, y, '#e8e8e8')}<g transform="translate(${x} ${y}) scale(${s} ${-s})">${g.contours.map((c) => `<path d="${contoursToSvgPath([c])}" fill="none" stroke="#e0444a" stroke-width="1.6"/>`).join('')}${pts.map((q) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="3.2" fill="#3fa9f5"/>`).join('')}<line x1="-200" x2="1200" y1="0" y2="0" stroke="#333"/><line x1="-200" x2="1200" y1="700" y2="700" stroke="#333"/></g>`
  })
  const nc = Math.min(cols, gs.length), nr = Math.ceil(gs.length / nc)
  await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(2 * pad + nc * cell)}" height="${Math.round(2 * pad + nr * rowH)}"><rect width="100%" height="100%" fill="#000"/>${body.join('')}</svg>`, file)
}

const create = async () => {
  if (!(await remote())) {
    const r = await fetch(`${API}/api/projects`, { method: 'POST', headers: json, body: JSON.stringify({ family: 'Espina', id: 'espina' }) })
    console.log('create', r.status)
  }
  await sync('Biblioteca organic: Espina (wght × GROW)')
}

/** Push the preset's design space and library onto the live project (keeps edits, kerning, proposals). */
const sync = async (message = 'Espina: espacio de diseño') => {
  const live = await remote()
  if (!live) throw new Error('no espina project')
  const { project: cur, mark } = live
  const project = { ...cur, library: 'organic', axes: local.axes, masters: local.masters, instances: local.instances, charset: local.charset, kerning: { ...cur.kerning, auto: false }, meta: { ...cur.meta, family: 'Espina', description: local.meta.description }, brief: local.brief }
  const r = await fetch(`${API}/api/projects/espina`, { method: 'PUT', headers: json, body: JSON.stringify({ project, author: 'agent:engineer', message, ...(mark && { basedOn: mark }) }) })
  console.log('sync', r.status, r.ok ? '' : await r.text())
}

/** Composition, white/silver on black like the reference: lines of [text, cap height px, x, y (baseline), loc]. */
type Line = { text: string; cap: number; x: number; y: number; loc?: { wght: number; GROW: number }; track?: number; drop?: number; calt?: boolean; ss01?: boolean; ss02?: boolean; swsh?: boolean; over?: Partial<Params> }
/** What the font's features do (calt: no repeated form per glyph within a word, else the letters' rotation; ss01; ss02; swsh), since the engine applies none. */
const ALT = new Set(ORGANIC_FORMS.filter((f) => f.suffix === '.v1').map((f) => f.e.name))
const BASE = new Set(ORGANIC_FORMS.filter((f) => !f.suffix && ['upper', 'accented'].includes(f.e.cat) && !f.e.name.includes('_')).map((f) => f.e.name))
const WORD = new Set([...BASE, ...ORGANIC_FORMS.filter((f) => f.e.cat === 'figure' || f.e.name.includes('_')).map((f) => f.e.name)])
const NEXT: Record<string, string> = { '': '.v1', '.v1': '.v2', '.v2': '' }
const features = (b: ReturnType<typeof build>, l: Line) => (gs: Glyph[]) => {
  const out: Glyph[] = []
  const root = (n: string) => n.split('.')[0]
  for (const g of gs) {
    const sym = l.ss01 && b.byName.get(`${g.name}.ss01`)
    if (sym || !l.calt || !ALT.has(g.name)) {
      out.push(sym || g)
      continue
    }
    let pick: string | undefined
    for (let j = out.length - 1, k = 0; j >= 0 && k < 8 && WORD.has(root(out[j].name)); j--, k++) {
      const [n, sf = ''] = out[j].name.split(/(?=\.)/)
      if (n === g.name) {
        if (sf !== '.ss01') pick = g.name + NEXT[sf]
        break
      }
    }
    const prev = out[out.length - 1]?.name ?? ''
    pick ??= !BASE.has(g.name) ? g.name : prev.endsWith('.v1') ? `${g.name}.v2` : BASE.has(prev) ? `${g.name}.v1` : g.name
    out.push(b.byName.get(pick) ?? g)
  }
  const lig: Glyph[] = []
  for (const g of out) {
    const prev = lig[lig.length - 1], joined = l.ss02 && prev && b.byName.get(`${root(prev.name)}_${root(g.name)}`)
    if (joined) lig[lig.length - 1] = joined
    else lig.push(g)
  }
  return lig.map((g, i) => (l.swsh && !WORD.has(root(lig[i + 1]?.name ?? ' ')) && b.byName.get(`${root(g.name)}.swsh`)) || g)
}
const SILVER = `<defs><linearGradient id="ag" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#d9d9d9"/><stop offset="0.7" stop-color="#f4f4f4"/><stop offset="1" stop-color="#9c9c9c"/></linearGradient></defs>`
const compose = (lines: Line[], W: number, H: number, p = local) => {
  const body = lines.map((l) => {
    const b = build({ p, params: { ...pat(p, l.loc ?? { wght: 400, GROW: 100 }), ...l.over } })
    const gs = features(b, l)([...l.text].map((ch) => b.byChar.get(ch) ?? b.byName.get('.notdef')!))
    const s = l.cap / 700
    let x = 0
    const placed = gs.map((g, i) => {
      if (i) x += b.kern(gs[i - 1].name, g.name)
      const at = x
      x += g.advance
      return { g, x: at + i * (l.track ?? 0), y: -i * (l.drop ?? 0) }
    })
    return row(placed, s, l.x, l.y, 'url(#ag)')
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${SILVER}<rect width="100%" height="100%" fill="#000"/>${body.join('')}</svg>`
}
const poster = async (lines: Line[], W: number, H: number, file: string, p = local) => png(compose(lines, W, H, p), file)

const [cmd = 'proof', ...args] = process.argv.slice(2)
if (cmd === 'proof') await proof(args[0] ?? 'ESPINA RAÍZ ¿AÑO?', args[1])
else if (cmd === 'zoom') await zoom(args, { wght: Number(process.env.WGHT ?? 400), GROW: Number(process.env.GROW ?? 100) })
else if (cmd === 'word') await poster([{ text: args[0] ?? 'ESPINA', cap: Number(process.env.CAP ?? 260), x: 140, y: Number(process.env.CAP ?? 260) * 1.75, loc: { wght: Number(process.env.WGHT ?? 400), GROW: Number(process.env.GROW ?? 100) }, calt: process.env.CALT !== '0', ss02: !!process.env.SS02, swsh: !!process.env.SWSH }], Number(process.env.W ?? 2400), Number(process.env.H ?? 800), args[1] ?? 'word.png')
else if (cmd === 'checkpoint') {
  // diagonal logotype like the reference (each letter steps down), Ñ in a word, and the axes at a glance
  const at = (wght: number, GROW: number) => ({ wght, GROW })
  const strip: [string, { wght: number; GROW: number }][] = [['GROW 0 · Sobria', at(400, 0)], ['GROW 50 · Brote', at(400, 50)], ['GROW 100 · Regular', at(400, 100)], ['wght 900 · Black', at(900, 100)]]
  const W = 2600, H = 1560
  const svg = compose([
    { text: 'ESPINA', cap: 340, x: 170, y: 480, loc: at(400, 100), drop: 62 },
    { text: 'PIÑAS', cap: 170, x: 1560, y: 1020, loc: at(400, 100) },
    ...strip.map(([, loc], i): Line => ({ text: 'ESPINA', cap: 80, x: 190 + (i % 2) * 640, y: 1170 + Math.floor(i / 2) * 230, loc })),
  ], W, H)
  const labels = strip.map(([t], i) => `<text x="${190 + (i % 2) * 640}" y="${1170 + Math.floor(i / 2) * 230 + 70}" fill="#6d6d6d" font-family="Helvetica" font-size="22">${t}</text>`).join('')
  await png(svg.replace('</svg>', `${labels}</svg>`), args[0] ?? 'checkpoint.png')
}
else if (cmd === 'audit') {
  let bad = 0
  for (const loc of [{ wght: 400, GROW: 100 }, { wght: 900, GROW: 100 }, { wght: 400, GROW: 0 }]) {
    const rows = organicity(pat(local, loc), args.length ? args : undefined)
    console.log(`\n wght ${loc.wght} GROW ${loc.GROW}\n glyph     straight  thick:thin  depth  junct/membr   webs  contours  segments`)
    for (const r of rows) console.log(` ${r.name.padEnd(9)} ${(r.straight * 100).toFixed(1).padStart(6)} %  ${r.ratio.toFixed(1).padStart(8)}  ${String(r.level).padStart(5)}  ${`${r.junctions}/${r.membranes}`.padStart(11)}  ${`${r.webs}/${r.webSpecs}`.padStart(5)}  ${String(r.contours).padStart(8)}  ${String(r.segments).padStart(8)}`)
    // the gate is the default (= max GROW) location; the other corners are reported
    const gate = loc.wght === 400 && loc.GROW === 100
    organicityFailures(rows).forEach((x) => console.log(gate ? ' FAIL ' : ' note ', x))
    if (gate) bad += organicityFailures(rows).length
  }
  if (bad) process.exit(1)
}
else if (cmd === 'seeds') {
  // per form, the first dress seed that passes the organicity gate at every corner of the design space
  // and between them (the variable font's linear blends of the four masters)
  const corners = [pat(local, { wght: 400, GROW: 100 }), pat(local, { wght: 900, GROW: 100 }), pat(local, { wght: 400, GROW: 0 }), pat(local, { wght: 900, GROW: 0 })]
  const masters = VF_BLENDS.masters.map((loc) => pat(local, loc))
  const table: Record<string, number> = {}, start = { '': 0, '.v1': 1, '.v2': 2, '.ss01': 0, '.swsh': 3 }
  // siblings (X, X.v1, X.v2) never share a dress seed, or calt would swap in a look-alike
  const taken = new Map<string, Set<number>>()
  let unresolved = 0
  for (const fm of ORGANIC_FORMS) {
    // ss01 and swsh are not calt siblings; the swash starts from its base letter's seed (same dress, longer whips)
    const name = fm.e.name + fm.suffix, own = fm.suffix === '.ss01' || fm.suffix === '.swsh'
    const s0 = fm.suffix === '.swsh' ? (table[fm.e.name] ?? 0) : start[fm.suffix], used = own ? new Set<number>() : (taken.get(fm.e.name) ?? new Set<number>())
    let best = { seed: s0, score: Infinity, fails: [] as string[] }
    for (const seed of [s0, ...Array.from({ length: fm.suffix === '.swsh' ? 400 : 150 }, (_, k) => 10 + k)].filter((sd) => !used.has(sd))) {
      let score = 0
      const fails: string[] = []
      for (const params of corners) {
        const rows = organicity(params, undefined, [{ ...fm, v: { ...fm.v, seed } }]), fl = organicityFailures(rows)
        fails.push(...fl)
        score += fl.length * 10 + rows[0].straight
        if (score > best.score) break
      }
      if (score <= best.score) {
        const mid = blendedStraight(masters, VF_BLENDS.weights, [{ ...fm, v: { ...fm.v, seed } }])[0].straight
        if (mid >= 0.1) fails.push(`${name}: straight run ${(mid * 100).toFixed(1)} % between masters`)
        score += (mid >= 0.1 ? 10 : 0) + mid
      }
      if (score < best.score) best = { seed, score, fails }
      if (!fails.length) break
    }
    if (best.seed !== s0) table[name] = best.seed
    if (!own) taken.set(fm.e.name, used.add(best.seed))
    if (best.fails.length) (unresolved++, console.log('still failing', name, best.fails.join('; ')))
  }
  const body = Object.entries(table).map(([k, v]) => `  ${JSON.stringify(k)}: ${v},`).join('\n')
  // SEEDS_OUT: write the table there as JSON (an experiment's table never overwrites the shipped seeds.ts)
  if (process.env.SEEDS_OUT) await Bun.write(process.env.SEEDS_OUT, JSON.stringify(table, null, 1))
  else await Bun.write(`${import.meta.dir}/../packages/engine/src/styles/organic/seeds.ts`, `/** Dress seeds per form, chosen by \`bun scripts/espina.ts seeds\` (first seed whose form passes the organicity gate at every corner). */\nexport const SEEDS: Record<string, number> = {\n${body}\n}\n`)
  console.log(Object.keys(table).length, 'of', ORGANIC_FORMS.length, 'forms need a searched seed;', unresolved, 'unresolved')
}
else if (cmd === 'legib') {
  // 48 px legibility report (not a gate): silhouette separation of confusable pairs and counter clearance
  for (const [wght, GROW] of [[400, 100], [900, 100], [400, 0]]) {
    const rows = legibility(pat(local, { wght, GROW }))
    console.log(`${wght}/${GROW}`.padEnd(8), rows.map((r) => `${r.a}/${r.b} sep ${r.sep.toFixed(3)} clear ${r.clearA.toFixed(2)}/${Number.isNaN(r.clearB) ? '–' : r.clearB.toFixed(2)}`).join('  '))
  }
}
else if (cmd === 'muestra') {
  // hero (diagonal logotype, words with calt applied, an ss01 logotype), ss02 + swsh, the whole set, the axes,
  // and a legibility strip at 48 px (font size, in the 2400 px output) on three corners, silver on black
  const at = (wght: number, GROW: number) => ({ wght, GROW })
  const W = 3000, H = 4700, PX = Number(process.env.PX ?? 2400), cap48 = 48 * 0.7 * (W / PX)
  const strip = 'ESPINA ESTE RAÍZ AÑO  6G S5 OQ IL 0O 2026'
  const lines: Line[] = [
    { text: 'ESPINA', cap: 400, x: 230, y: 720, drop: 70, calt: true },
    { text: '¿RAÍZ O ESPINA?', cap: 150, x: 300, y: 1400, calt: true },
    { text: '«ESTE» 2026', cap: 150, x: 300, y: 1800, calt: true },
    { text: 'MAYO', cap: 150, x: 2200, y: 1800, ss01: true },
    { text: 'LAS ROSAS ARDEN', cap: 130, x: 300, y: 2250, calt: true, ss02: true, swsh: true },
    ...(['ABCDEFGHIJKLM', 'NÑOPQRSTUVWXYZ', 'ÁÉÍÓÚÜ 0123456789', '.,:;¡!¿?\'"‘’“”-–—()«»/€&'] as const).map((t, i): Line => ({ text: t, cap: 120, x: 220, y: 2780 + i * 330, track: 40 })),
    ...(['ESPINA', 'ESPINA', 'ESPINA'] as const).map((t, i): Line => ({ text: t, cap: 78, x: 260 + i * 900, y: 4130, loc: [at(400, 0), at(400, 50), at(900, 100)][i], calt: true })),
    ...[at(400, 100), at(900, 100), at(400, 0)].map((loc, i): Line => ({ text: strip, cap: cap48, x: 260, y: 4400 + i * 95, loc, calt: true })),
  ]
  const labels = [['ss01 · Simetría', 2200, 1930], ['ss02 · ligaduras ramificadas (LA OS AR EN ES) · swsh · látigo final', 300, 2390], ['GROW 0 · Sobria', 260, 4240], ['GROW 50 · Brote', 1160, 4240], ['wght 900 · Black', 2060, 4240],
    ['48 px', 2700, 4400], ['48 px · Black', 2700, 4495], ['48 px · Sobria', 2700, 4590],
    ['calt: tres formas por letra y por cifra; en una palabra, cada repetición toma la forma siguiente (ESTE: dos E distintas) · unicase · español completo', 220, 2540]]
    .map(([t, x, y]) => `<text x="${x}" y="${y}" fill="#6d6d6d" font-family="Helvetica" font-size="30">${t}</text>`).join('')
  await png(compose(lines, W, H).replace('</svg>', `${labels}</svg>`), args[0] ?? 'muestra.png', PX)
}
else if (cmd === 'spikes') {
  // round-5 spikes side by side at Regular (400/100): off, A (counter field), B (coherent-noise tremor), A+B;
  // each at hero size and at 48 px (font size in the 2400 px output), with the confusable pairs at 48 px
  const W = 3000, PX = 2400, cap48 = 48 * 0.7 * (W / PX), text = '«ESPINA ESTE RAÍZ 6G S5 OQ»'
  const sets: [string, Partial<Params>][] = [['Antes (aprobado)', {}], ['A · campo de contraformas (field 1, reach 0.5)', { field: 1 } as Partial<Params>], ['B · temblor de ruido coherente (noise 1)', { noise: 1 } as Partial<Params>], ['A+B', { field: 1, noise: 1 } as Partial<Params>]]
  const H = 80 + sets.length * 600
  const lines = sets.flatMap(([, over], i): Line[] => [
    { text, cap: 100, x: 150, y: 330 + i * 600, over, calt: true },
    { text, cap: cap48, x: 150, y: 560 + i * 600, over, calt: true },
    { text: 'E6 S5 OQ IL', cap: cap48, x: 1500, y: 560 + i * 600, over, track: 30 },
  ])
  const labels = sets.map(([t], i) => `<text x="150" y="${90 + i * 600}" fill="#8a8a8a" font-family="Helvetica" font-size="34">${t}</text><text x="2350" y="${560 + i * 600}" fill="#5d5d5d" font-family="Helvetica" font-size="26">48 px · 400/100</text>`).join('')
  await png(compose(lines, W, H).replace('</svg>', `${labels}</svg>`), args[0] ?? 'spikes.png', PX)
}
else if (cmd === 'telas') {
  // contact sheet of single counters at Regular (400/100): classic nests above (webs: 'classic'), grown webs
  // below (the default) with their moorings marked (red: frame, chord and bridge ends; orange: stray thread)
  const picks = (args.length ? args : ['U', 'zero', 'P:0', 'P:1', 'Aacute:0', 'Uacute', 'Udieresis', 'O_S:0', 'O_S:1', 'O', 'Q', 'D', 'B:0', 'C:1', 'N:1', 'M:1', 'six:0', 'L:0']).map((a) => a.split(':'))
  const cell = 380, cols = 6, groups = Math.ceil(picks.length / cols), W = cols * cell + 40, H = groups * (2 * cell + 90) + 40
  const cells = picks.map(([name, j = '0'], i) => {
    const fm = ORGANIC_FORMS.find((x) => x.e.name + x.suffix === name)!
    const row = (over: Partial<Params>, r: number) => {
      const f = og(resolve({ ...pat(local, { wght: 400, GROW: 100 }), ...over } as Params), fm.v), spec = formSpec(f, fm), k = spec.counters![Number(j)]
      const R = 1.55 * Math.max(...k.r), x = 20 + (i % cols) * cell, y = 60 + Math.floor(i / cols) * (2 * cell + 90) + r * (cell + 10)
      const kind = r ? webKinds(f, spec, `${fm.e.name}|${f.v.seed}`, fm.e.name.split('_').length)[Number(j)] : 'clásica', g = grow(f, fm.e.name, spec)
      const dots = g.moorings.filter((m) => m.counter === Number(j)).flatMap((m) => [...m.anchors.map((q) => [q, '#ff3b30'] as const), ...m.ends.map((q) => [q, '#ff9f0a'] as const)])
      return `<svg x="${x}" y="${y}" width="${cell - 8}" height="${cell}" viewBox="${k.c.x - R} ${-k.c.y - R} ${2 * R} ${2 * R}"><rect x="${k.c.x - R}" y="${-k.c.y - R}" width="${2 * R}" height="${2 * R}" fill="#0b0b0b"/><path transform="scale(1 -1)" d="${contoursToSvgPath(g.contours)}" fill="#ececec"/>${dots.map(([q, c]) => `<circle cx="${q.x.toFixed(1)}" cy="${(-q.y).toFixed(1)}" r="${(R / 60).toFixed(1)}" fill="${c}"/>`).join('')}</svg><text x="${x + 8}" y="${y + cell - 10}" fill="#8a8a8a" font-family="Helvetica" font-size="18">${name} · ${kind}</text>`
    }
    return row({ webs: 'classic' }, 0) + row({}, 1)
  })
  const label = `<text x="20" y="36" fill="#9a9a9a" font-family="Helvetica" font-size="24">Telarañas · arriba: receta clásica (webs: classic) · abajo: cada contraforma cría la suya, anclada a los trazos (webs: grown; rojo: amarres) · 400/100</text>`
  await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/>${label}${cells.join('')}</svg>`, process.env.FILE ?? 'telas.png')
}
else if (cmd === 'film') {
  // GROW 0 → 100 → 0 on the logotype, then wght 400 → 900 → 400, one PNG per frame (ffmpeg stitches them)
  const n = Number(process.env.N ?? 48), dir = process.env.DIR ?? `${OUT}/film`
  await Bun.$`mkdir -p ${dir}`.quiet()
  const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t)
  const locs = [
    ...Array.from({ length: n }, (_, k) => ({ wght: 400, GROW: Math.round(100 * ease(k / (n - 1))) })),
    ...Array.from({ length: n / 2 }, (_, k) => ({ wght: Math.round(400 + 500 * ease(Math.sin((Math.PI * k) / (n / 2 - 1)))), GROW: 100 })),
  ]
  for (const [k, loc] of locs.entries()) {
    const svg = compose([{ text: 'ESPINA', cap: 200, x: 170, y: 620, loc, drop: 30, calt: true }], 1920, 1080)
    const label = `<text x="300" y="1000" fill="#6d6d6d" font-family="Helvetica" font-size="30">wght ${loc.wght} · GROW ${loc.GROW}</text>`
    const r = new Resvg(svg.replace('</svg>', `${label}</svg>`), { background: '#000', fitTo: { mode: 'width', value: 1280 }, font: { loadSystemFonts: true } })
    await Bun.write(`${dir}/g${String(k).padStart(3, '0')}.png`, r.render().asPng())
  }
  console.log(locs.length, 'frames in', dir)
}
else if (cmd === 'create') await create()
else if (cmd === 'sync') await sync(args[0])
else if (cmd === 'vf') {
  // OVER lays experiment params on every master (VF_NAME keeps it apart from the shipped build)
  const p = { ...local, masters: local.masters.map((m) => ({ ...m, params: { ...m.params, ...OVER } })) }, name = process.env.VF_NAME ?? 'Espina-VF'
  await Bun.write(`${OUT}/${name}.ir.json`, JSON.stringify(projectToIR(p)))
  console.log(await Bun.$`cd pipeline && uv run --quiet python .espina_vf.py ${OUT}/${name}.ir.json ${OUT}/${name}.ttf`.text())
}
else console.log('usage: proof [text] [file] | zoom A B … | create | sync [message]')

export { esc, run, build, row, png, LOCS, compose, poster, type Line }
