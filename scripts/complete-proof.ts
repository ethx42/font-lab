// Completing an alphabet from a few drawn letters, judged by eye: what was drawn, what came of it, the knobs alone, and the original when there is one.
// bun scripts/complete-proof.ts <folder outside the repo> [start|altered|file.json ...] [--only=letters] [--master=id] [--size=0.15] [--text=word]
// A .json holds one object per master: { "n": { "d": "<path, y up>", "adv": 560 }, … }; every letter in it but n o H O is the truth to compare with.
import { basename, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import {
  DEFAULT_PARAMS, applyCompletion, bounds, buildMaster, completeFrom, contoursToSvgPath, newProject, outlineOf, pathContours, tidyOutline, mapPoints, type Completion, type Contour, type Drawing, type Glyph, type Seg, type Outline, type Project, type Pt,
} from '@lab/engine'
import { STARTS } from '@lab/lettering'

const args = process.argv.slice(2), [out, ...asked] = args.filter((a) => !a.startsWith('--')), opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3)
if (!out || resolve(out).startsWith(resolve(import.meta.dir, '..'))) throw new Error('give a folder outside the repo for the sheets')

const KEYS = ['n', 'o', 'H', 'O']
const some = opt('only') ? new Set(opt('only')) : null, LOWER = [...'nohmuribdpqlceagsftjkvwxyz'].filter((n) => !some || some.has(n)), UPPER = [...'HOILEFTDCGQUJBPRSKANMVWXYZ'].filter((n) => !some || some.has(n))
type Case = { id: string; drawn: Project; truth?: (name: string, i: number) => string | undefined; note?: (c: Completion) => string }

/** An empty canvas with the masters of `like`, factory knobs, and the given drawings. */
const canvas = (like: Project, drawings: Record<string, Drawing>): Project => ({
  ...newProject('proof'), axes: like.axes, instances: like.instances, blank: { kept: [] }, masters: like.masters.map((m) => ({ ...m, params: { ...DEFAULT_PARAMS } })), glyphEdits: Object.fromEntries(Object.entries(drawings).map(([n, drawing]) => [n, { drawing }])),
})
/** The outline as the canvas would store it: what is seen, with the canvas's own slant and spacing. */
const asDrawn = (o: Outline): Outline => ({ ...o, masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => [id, { d: l.d, adv: l.adv, spacing: 1 }])) })

const fromStart = (id: string): Case => {
  const src = STARTS.find((s) => s.id === id)!.make(id, id), names = new Set([...LOWER, ...UPPER]), built = src.masters.map((m) => new Map(buildMaster(src, m, names).map((g) => [g.name, g])))
  return {
    id, drawn: canvas(src, Object.fromEntries(KEYS.map((n) => [n, asDrawn(outlineOf(src, n))]))), truth: (n, i) => { const g = built[i].get(n); return g && contoursToSvgPath(g.contours) },
    note: (c) => src.masters.map((m) => `${m.id}: ` + (Object.entries(c.params[m.id]).filter(([k, v]) => typeof v === 'number' && v !== m.params[k as 'weight']).map(([k, v]) => `${k} ${v} (era ${m.params[k as 'weight']})`).join(', ') || 'todas las perillas recuperadas')).join('  ·  '),
  }
}
const each = (o: Outline, f: (cs: Contour[], id: string) => Contour[]): Outline => ({ ...o, masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => [id, { ...l, d: contoursToSvgPath(f(pathContours(l.d), id)) }])) })
const points = (f: (p: Pt) => Pt) => (cs: Contour[]) => mapPoints(cs, (_c, _i, p) => f(p))
/** Long uprights become hollow curves, wide at the ends: a flared stem. */
const flare = (cs: Contour[]) => cs.map((c) => c.map((s): Seg => {
  const dy = s.p1.y - s.p0.y
  if (s.kind === 'C' || Math.abs(dy) < 200 || Math.abs(s.p1.x - s.p0.x) > 1) return s
  const inward = Math.sign(dy) * 16
  return { kind: 'C', p0: s.p0, c1: { x: s.p0.x + inward, y: s.p0.y + dy * 0.3 }, c2: { x: s.p1.x + inward, y: s.p1.y - dy * 0.3 }, p1: s.p1 }
}))
/** Letters no knob gives, bent out of a start. */
const ALTERED: Record<string, { from: string; f: (cs: Contour[], id: string, name: string) => Contour[]; wide?: number }> = {
  acampanada: { from: 'neutra', f: flare },
  torcida: { from: 'neutra', f: (cs, _id, name) => (name.toLowerCase() === 'o' ? points((p) => ({ x: p.x + (p.x > 260 ? (p.x - 260) * 0.12 : 0), y: p.y + (p.x - 260) * 0.09 }))(cs) : cs) },
  espigada: { from: 'neutra', f: points((p) => ({ x: p.x * 0.72, y: p.y * 1.13 })), wide: 0.72 },
}
const altered = (id: string): Case => {
  const { from, f, wide = 1 } = ALTERED[id], src = STARTS.find((s) => s.id === from)!.make(id, id)
  return { id, drawn: canvas(src, Object.fromEntries(KEYS.map((n) => { const o = asDrawn(outlineOf(src, n)); const bent = each(o, (cs, mid) => f(cs, mid, n)); return [n, { ...bent, masters: Object.fromEntries(Object.entries(bent.masters).map(([mid, l]) => [mid, { ...l, adv: Math.round(l.adv * wide) }])) }] }))) }
}
const fromFile = async (path: string): Promise<Case> => {
  const layers: Record<string, { d: string; adv: number }>[] = await Bun.file(path).json(), base = newProject('proof'), masters = layers.length === 3 ? base.masters : [base.masters[1]]
  const of = (n: string) => tidyOutline({ kind: 'outline', masters: Object.fromEntries(masters.map((m, i) => [m.id, { ...layers[i][n], spacing: 1 }])) })
  return { id: basename(path, '.json'), drawn: canvas({ ...base, masters, axes: masters.length > 1 ? base.axes : [] }, Object.fromEntries(KEYS.map((n) => [n, of(n)]))), truth: (n, i) => layers[i][n]?.d }
}

const esc = (s: string) => s.replace(/[&<]/g, (c) => `&#${c.charCodeAt(0)};`)
const S = Number(opt('size') ?? 0.15), LINE = S * 1190
const setLine = (gs: Map<string, Glyph>, text: string[], colour: (n: string) => string, y: number, x0 = 130) => {
  let x = x0 / S
  return text.map((n) => { const g = gs.get(n); if (!g) return ''; const at = x; x += g.advance; return `<path transform="translate(${at * S} ${y}) scale(${S} ${-S})" fill="${colour(n)}" d="${contoursToSvgPath(g.contours)}"/>` }).join('')
}
const sheet = (c: Case) => {
  const t0 = performance.now(), done = completeFrom(c.drawn), ms = Math.round(performance.now() - t0)
  const full = applyCompletion(c.drawn, done), knobsOnly = applyCompletion(c.drawn, { ...done, letters: done.letters.map((l) => ({ ...l, how: 'perillas', drawing: undefined, ...(l.name.length === 1 && l.name === l.name.toUpperCase() && { deltas: done.fit.caps }) })) })
  const how = new Map(done.letters.map((l) => [l.name, l.how])), ink = (n: string) => (c.drawn.glyphEdits[n] ? '#1452cc' : how.get(n) === 'partes' ? '#111' : '#9a9a9a')
  const rows: string[] = []
  let y = LINE
  const text = (s: string, size = 12, fill = '#666') => rows.push(`<text x="16" y="${y}" font-size="${size}" font-family="Helvetica" fill="${fill}">${esc(s)}</text>`)
  y = 26
  text(`${c.id} · ${ms} ms · azul: dibujada, negro: partes, gris: perillas · error ${JSON.stringify(done.fit.error)}${done.fit.caps ? ` · mayúsculas ${JSON.stringify(done.fit.caps)}` : ''}`, 14, '#111')
  if (c.note) { y += 20; text(c.note(done)) }
  c.drawn.masters.forEach((m, i) => {
    if (opt('master') && opt('master') !== m.id) return
    const only = new Set([...LOWER, ...UPPER]), a = new Map(buildMaster(full, full.masters[i], only).map((g) => [g.name, g])), b = new Map(buildMaster(knobsOnly, knobsOnly.masters[i], only).map((g) => [g.name, g]))
    const real = c.truth && new Map([...only].flatMap((n) => { const d = c.truth!(n, i), g = d && pathContours(d), box = g && bounds(g); return g && box ? [[n, { contours: g, advance: a.get(n)?.advance ?? 600 } as Glyph]] : [] }))
    for (const set of [LOWER, UPPER].filter((l) => l.length)) for (const [label, gs, paint] of [['completa', a, ink], ['perillas', b, (n: string) => (c.drawn.glyphEdits[n] ? '#1452cc' : '#b5764a')], ...(real ? [['original', real, () => '#3a8a5a'] as const] : [])] as const) {
      y += LINE
      text(`${m.id} ${label}`)
      rows.push(setLine(gs as Map<string, Glyph>, set, paint as (n: string) => string, y))
    }
    y += LINE
    text(`${m.id} texto`)
    rows.push(setLine(new Map([...buildMaster(full, full.masters[i])].map((g) => [g.unicode ? String.fromCodePoint(g.unicode) : g.name, g])), [...(opt('text') ?? 'hamburbolnumeroHOLLOWdepuebloquimeroFIDELITECODGQ')], () => '#111', y))
  })
  y += 70
  const why = done.letters.filter((l) => l.name.length === 1 && l.how === 'perillas' && !l.why.startsWith('no comparte')).map((l) => `${l.name}: ${l.why}`)
  for (const w of why) { text(w); y += 17 }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="2500" height="${y + 20}"><rect width="100%" height="100%" fill="#fff"/>${rows.join('')}</svg>`, ms, done }
}

const known = ['neutra', 'humanista', 'egipcia', 'condensada', 'redonda', 'fractura']
for (const id of asked.length ? asked : [...known, ...Object.keys(ALTERED)]) {
  const c = id.endsWith('.json') ? await fromFile(id) : ALTERED[id] ? altered(id) : fromStart(id), { svg, ms, done } = sheet(c), file = `${out}/${c.id}${opt('tag') ?? ''}.png`
  await Bun.write(file, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng())
  console.log(file, `${ms} ms`, done.letters.filter((l) => l.how === 'partes').map((l) => l.name).join(' '), '| perillas:', done.letters.filter((l) => l.name.length === 1 && l.how === 'perillas' && !l.why.startsWith('no comparte')).map((l) => `${l.name} (${l.why})`).join('; ') || '—')
}
