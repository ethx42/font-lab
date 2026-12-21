// Experiment 1 (propuestas/naturaleza-para-todas-las-familias.md §9): does a learned recognizer (macOS Vision OCR)
// catch confusable glyphs that the template correlation of the simulated reader misses?
// bun scripts/recognizer/run.ts [--only espina,demo] [--keep]   (macOS only: needs `swift` and Vision)
// → out/recognizer/results.json; then `bun scripts/recognizer/sheet.ts` for propuestas/reconocedor-experimento.png
//
// What Vision gives (macOS 27, VNRecognizeTextRequest rev 3, accurate): one candidate per line whatever topCandidates asks,
// confidence in three tiers (0.3 / 0.5 / 1), lone glyphs mostly undetected, and rotation-symmetric strings (H?H, n?n, xxx)
// often read upside down (6↔9, d→p, W→M). So each glyph is read in asymmetric frames (two of letters, two of figures)
// on three canvases (Vision drops large text on a tight canvas), and the margin is averaged over those 12 views:
// conf(label) = Σ conf of the views reading it / 12.
import { mkdir, rm } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { type Project, type PerceptFont, buildForChecks, contoursToSvgPath, fontForMaster, layoutText, outlineHash } from '@lab/engine'

export const ROOT = `${import.meta.dir}/../..`
const TMP = `${process.env.TMPDIR ?? '/tmp'}/font-lab-recognizer`

export const TARGETS = [
  // Invadida is the default (what the template measure ran on); Sobria is the same skeleton with less ornament
  { project: 'espina', masters: ['invadida', 'sobria'] },
  { project: 'cubierta', masters: ['regular', 'bold'] },
  { project: 'sigilo-display', masters: ['regular', 'medium'] },
  { project: 'demo', masters: ['regular', 'bold'] },
]
export const CONTROL = { project: 'demo', master: 'regular' }
export const SIZES = [48, 120]
export const CHARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÑabcdefghijklmnopqrstuvwxyzñ0123456789']
/** Scored frames: `_` is the glyph. Asymmetric so the recognizer can't flip them; letters and figures pull opposite ways. */
export const FRAMES = [
  { text: 'Ra_aR', kind: 'letters' },
  { text: 'ka_ak', kind: 'letters' },
  { text: '2_7', kind: 'figures' },
  { text: '47_74', kind: 'figures' },
] as const
const PADS = [0.35, 1, 2]
/** Reported, not scored: the lone glyph and the brief's H?H frame. */
const PROBES = ['_', 'H_H']

export const loadFont = async (project: string, master: string) => {
  const p: Project = await Bun.file(`${ROOT}/projects/${project}/project.json`).json()
  const m = p.masters.find((x) => x.id === master)
  if (!m) throw new Error(`${project}: no master ${master}`)
  const [b] = buildForChecks({ ...p, masters: [m] })
  return { p, m, font: fontForMaster(p, b) }
}

/** Black on white (or `bg`) at `size` px per em; `pad` em of white around the ink, font-wide vertical window. */
export const png = (font: PerceptFont, text: string, size: number, pad = 0.35, bg = '#fff') => {
  const inked = layoutText(font, text).placed.filter((q) => q.g.contours.length)
  const s = size / 1000, m = pad * 1000
  const x0 = Math.min(...inked.map((q) => q.x + q.g.xMin)) - m, x1 = Math.max(...inked.map((q) => q.x + q.g.xMax)) + m
  const y1 = Math.max(font.inkY[1], font.capBand[1]) + m, y0 = Math.min(font.inkY[0], -250) - m
  const w = Math.ceil((x1 - x0) * s), h = Math.ceil((y1 - y0) * s)
  const paths = inked.map((q) => `<path transform="translate(${q.x} 0)" d="${contoursToSvgPath(q.g.contours)}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}"/><g transform="scale(${s} ${-s}) translate(${-x0} ${-y1})" fill="#000">${paths}</g></svg>`
  return { w, h, png: new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng() }
}

type Cand = { s: string; c: number }
type Obs = { box: number[]; cands: Cand[] }
/** Batches in fresh Swift processes; images whose request failed (Neural Engine errors under load) are retried twice. */
const recognize = async (files: string[], batch = 1500) => {
  const res = new Map<string, Obs[]>()
  const pass = async (todo: string[]) => {
    const failed: { file: string; error?: string }[] = []
    for (let i = 0; i < todo.length; i += batch) {
      const part = todo.slice(i, i + batch), list = `${TMP}/list.txt`
      await Bun.write(list, part.join('\n') + '\n')
      const proc = Bun.spawn(['swift', `${import.meta.dir}/recognize.swift`, 'es-ES,en-US', 'accurate'], { stdin: Bun.file(list), stdout: 'pipe', stderr: 'inherit' })
      const out = await new Response(proc.stdout).text()
      if ((await proc.exited) !== 0) throw new Error('recognize.swift failed')
      const lines = out.trim().split('\n').map((l) => JSON.parse(l) as { file: string; obs?: Obs[]; error?: string })
      if (lines.length !== part.length) throw new Error(`recognize.swift answered ${lines.length} of ${part.length}`)
      for (const r of lines) r.error ? failed.push(r) : res.set(r.file, r.obs ?? [])
    }
    return failed
  }
  let failed = await pass(files)
  for (let k = 0; k < 2 && failed.length; k++) {
    console.log(`retrying ${failed.length} images (${failed[0].error})`)
    failed = await pass(failed.map((f) => f.file))
  }
  if (failed.length) throw new Error(`${failed.length} images failed: ${failed[0].error}`)
  return res
}

// Cyrillic and Greek letters drawn exactly like Latin ones (Vision emits them even for es-ES/en-US)
const HOMOGLYPHS: Record<string, string> = Object.fromEntries(
  ['АA', 'ВB', 'ЕE', 'КK', 'МM', 'НH', 'ОO', 'РP', 'СC', 'ТT', 'ХX', 'аa', 'еe', 'оo', 'рp', 'сc', 'уy', 'хx', 'іi', 'јj', 'ЅS', 'ѕs', 'ІI', 'ЈJ',
    'ΑA', 'ΒB', 'ΕE', 'ΖZ', 'ΗH', 'ΙI', 'ΚK', 'ΜM', 'ΝN', 'ΟO', 'ΡP', 'ΤT', 'ΥY', 'ΧX', 'οo'].map(([a, b]) => [a, b]),
)
const fold = (s: string) => [...s.replace(/\s+/g, '')].map((c) => HOMOGLYPHS[c] ?? c).join('')
/** Case doesn't count (Espina is unicase, Cubierta and Sigilo draw lowercase at cap height): letters compare case-folded. */
export const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export type View = { frame: string; pad: number; raw: string; cands: Cand[]; label: string | null; status: 'read' | 'none' | 'broken'; conf: number }
/** The subject of a frame, by position: same length as the frame → the glyph's slot; otherwise the frame broke (or nothing was read). */
const view = (frame: string, pad: number, obs: Obs[]): View => {
  const sorted = [...obs].sort((a, b) => a.box[0] - b.box[0])
  const raw = fold(sorted.map((o) => o.cands[0]?.s ?? '').join(''))
  const cands = sorted.flatMap((o) => o.cands)
  const conf = sorted.length ? Math.min(...sorted.map((o) => o.cands[0]?.c ?? 0)) : 0
  if (!sorted.length || !raw) return { frame, pad, raw: '', cands, label: null, status: 'none', conf: 0 }
  const chars = [...raw], slots = [...frame]
  return chars.length === slots.length
    ? { frame, pad, raw, cands, label: chars[slots.indexOf('_')], status: 'read', conf }
    : { frame, pad, raw, cands, label: null, status: 'broken', conf }
}

export type Reading = { label: string; conf: number; votes: number; correct: boolean }
export type SizeScore = { size: number; views: View[]; readRate: number; top: Reading[]; correct: number; wrong: Reading | null; margin: number; status: 'ok' | 'tie' | 'wrong' | 'unread'; byKind: Record<string, number> }
const round = (v: number) => Math.round(v * 1000) / 1000

/** margin = conf(correct) − conf(best wrong), each the view-averaged confidence of that reading; wrong below 0, a tie at 0. */
const scoreViews = (ch: string, size: number, views: View[]): SizeScore => {
  const tally = (vs: View[]) => {
    // readings differing only in case are one reading, shown as the glyph itself or its first-seen form
    const m = new Map<string, Reading>()
    for (const v of vs) {
      if (!v.label) continue
      const k = v.label.toLowerCase()
      const r = m.get(k) ?? { label: same(v.label, ch) ? ch : v.label, conf: 0, votes: 0, correct: same(v.label, ch) }
      r.conf += v.conf / vs.length
      r.votes++
      m.set(k, r)
    }
    const top = [...m.values()].map((r) => ({ ...r, conf: round(r.conf) })).sort((a, b) => b.conf - a.conf || b.votes - a.votes)
    const correct = top.find((r) => r.correct)?.conf ?? 0
    const wrong = top.find((r) => !r.correct) ?? null
    return { top, correct, wrong, margin: round(correct - (wrong?.conf ?? 0)) }
  }
  const all = tally(views)
  const readRate = round(views.filter((v) => v.status === 'read').length / views.length)
  const byKind = Object.fromEntries(['letters', 'figures'].map((k) => [k, tally(views.filter((v) => FRAMES.find((f) => f.text === v.frame)!.kind === k)).margin]))
  return { size, views, readRate, ...all, status: !all.top.length ? 'unread' : all.margin > 0 ? 'ok' : all.margin < 0 ? 'wrong' : 'tie', byKind }
}

/** A lowercase drawn exactly as its capital (Espina, Cubierta and Sigilo are unicase) is the same test twice: keep the capital. */
export const unicaseCopy = (font: PerceptFont, c: string) => {
  const up = c.toUpperCase(), a = font.byChar.get(c), b = font.byChar.get(up)
  return c !== up && !!a && !!b && outlineHash([a], false) === outlineHash([b], false)
}

export type Probe = { frame: string; size: number; raw: string; label: string | null; status: View['status']; correct: boolean }
export type GlyphResult = { char: string; glyph: string; sizes: SizeScore[]; probes: Probe[] }
export type FontResult = { project: string; family: string; library: string; master: string; masterId: string; weight: number; glyphs: GlyphResult[] }

if (import.meta.main) {
  const only = process.argv.find((a, i) => process.argv[i - 1] === '--only')?.split(',')
  await rm(TMP, { recursive: true, force: true })
  await mkdir(TMP, { recursive: true })
  const fonts: FontResult[] = []
  const jobs: { file: string; font: number; char: string; frame: string; pad: number; size: number; probe: boolean }[] = []
  for (const t of TARGETS.filter((t) => !only || only.includes(t.project)))
    for (const mid of t.masters) {
      const { p, m, font } = await loadFont(t.project, mid)
      const fi = fonts.push({ project: p.id, family: p.meta.family, library: p.library ?? 'sans', master: m.name, masterId: m.id, weight: m.params.weight, glyphs: [] }) - 1
      const chars = CHARS.filter((c) => font.byChar.get(c)?.contours.length && !unicaseCopy(font, c))
      for (const ch of chars) {
        fonts[fi].glyphs.push({ char: ch, glyph: font.byChar.get(ch)!.name, sizes: [], probes: [] })
        for (const size of SIZES) {
          const views = [...FRAMES.flatMap((f) => PADS.map((pad) => ({ frame: f.text, pad, probe: false }))), ...PROBES.map((frame) => ({ frame, pad: 0.35, probe: true }))]
          for (const v of views) {
            const file = `${TMP}/${jobs.length}.png`
            await Bun.write(file, png(font, v.frame.replace('_', ch), size, v.pad).png)
            jobs.push({ file, font: fi, char: ch, size, ...v })
          }
        }
      }
    }
  console.log(`${jobs.length} images; recognizing…`)
  const t0 = performance.now()
  const res = await recognize(jobs.map((j) => j.file))
  console.log(`recognized in ${Math.round((performance.now() - t0) / 1000)} s`)
  for (const [fi, f] of fonts.entries())
    for (const g of f.glyphs)
      for (const size of SIZES) {
        const js = jobs.filter((j) => j.font === fi && j.char === g.char && j.size === size)
        const vs = js.map((j) => ({ j, v: view(j.frame, j.pad, res.get(j.file) ?? []) }))
        g.sizes.push(scoreViews(g.char, size, vs.filter(({ j }) => !j.probe).map(({ v }) => v)))
        for (const { j, v } of vs.filter(({ j }) => j.probe))
          g.probes.push({ frame: j.frame, size, raw: v.raw, label: j.frame === '_' && v.status === 'broken' ? v.raw : v.label, status: v.status, correct: !!v.label && same(v.label, g.char) })
      }
  await mkdir(`${ROOT}/out/recognizer`, { recursive: true })
  await Bun.write(`${ROOT}/out/recognizer/results.json`, JSON.stringify(fonts, null, 1))
  if (!process.argv.includes('--keep')) await rm(TMP, { recursive: true, force: true })
  console.log('wrote out/recognizer/results.json')
}
