import { type Contour, bounds } from './geometry'
import { type Placed } from './build'
import { contoursOf } from './drawing'
import type { Ctx } from './params'
import type { Drawn, GlyphDef } from './glyphs/types'
import type { Project } from './project'

/** What a project keeps of a skin: which one, its seed and the knobs moved from their defaults. Never its geometry. */
export type Skin = { id: string; seed: number; knobs: Record<string, number> }
export type SkinKnob = { label: string; min: number; max: number; default: number; step: number; hint: string }
/** A letter a skin gives up on: it is built without it, and the checks say so. */
export class TooComplex extends Error {}
/** `air`: room added on each side of the letter, for ornaments that need it. */
export type Dressed = { contours: Contour[]; air?: number; undressed?: string }
/** The letter on the default master, with the measures it was drawn with. */
export type Home = { drawn: Drawn; ctx: Ctx }
/** A finish that dresses the letters of any library. It lives outside the engine and signs itself in on load, as the outer libraries do. */
export type SkinDef = {
  label: string
  note: string
  /** what it dresses: the skeleton when the letter has one, or always the outline (then retouches show) */
  on: 'strokes' | 'contours'
  /** its structure changes with the weight: one font per master, no variable axis */
  static?: boolean
  /** another seed gives another drawing: always, or only while this knob is above its minimum */
  seeded?: true | string
  knobs: Record<string, SkinKnob>
  /** where it draws poorly on this typeface, in one sentence; nothing when it suits it */
  caution?: (p: Project) => string | undefined
  /** A skin that keeps its structure across weights takes every decision on `home`, and only measures on `drawn`. Knobs come complete and in range. */
  dress: (drawn: Drawn, ctx: Ctx, glyph: string, skin: Skin, home: () => Home) => Dressed
}

const skins = new Map<string, SkinDef>()
export const registerSkin = (id: string, def: SkinDef) => void skins.set(id, def)
export const isSkin = (id: string) => skins.has(id)
export const skinDef = (id: string): SkinDef => {
  const def = skins.get(id)
  if (!def) throw new Error(`Unknown skin "${id}"`)
  return def
}
/** Every skin with its knobs, as data: what a picker or an agent needs. */
export const skinList = () => [...skins].map(([id, { label, note, on, static: fixed = false, seeded = false, knobs }]) => ({ id, label, note, on, static: fixed, seeded, knobs }))

/** The skin as its code receives it: every knob present, finite and in range, the ones it does not have dropped, and a whole seed. */
export const fullSkin = ({ id, seed, knobs }: Skin): Skin => ({
  id,
  seed: Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) % 2 ** 32 : 0,
  // a knob that counts takes whole numbers
  knobs: Object.fromEntries(Object.entries(skinDef(id).knobs).map(([k, s]) => [k, Number.isFinite(knobs?.[k]) ? Math.min(s.max, Math.max(s.min, s.step < 1 ? knobs[k] : Math.round(knobs[k]))) : s.default])),
})

/** Bytes the dressed letters may take: a whole family in bone, with its weights. The least used go first. */
export const skinBudget = { bytes: 128e6 }
const kept = new Map<string, { out: Dressed; bytes: number }>()
let bytes = 0
const remember = (key: string, make: () => Dressed): Dressed => {
  const hit = kept.get(key)
  if (hit) {
    kept.delete(key), kept.set(key, hit)
    return hit.out
  }
  const out = make(), size = key.length + 200 * out.contours.reduce((n, c) => n + c.length, 1)
  kept.set(key, { out, bytes: size })
  bytes += size
  for (const [k, x] of kept) {
    if (bytes <= skinBudget.bytes) break
    kept.delete(k), (bytes -= x.bytes)
  }
  return out
}
export const skinCache = () => ({ letters: kept.size, bytes })

/** Coordinates and measures past this are not a letter: nothing below has to survive them. */
const FAR = 100_000
const sane = (d: Drawn, c: Ctx) => {
  const ok = (v: number) => Number.isFinite(v) && Math.abs(v) <= FAR
  return [c.V, c.H, c.xh, c.ch, c.asc, c.dsc].every(ok) && c.V > 0 && c.H > 0 && c.xh > 0 && c.ch > 0
    && d.strokes.every((s) => s.nodes.every((n) => ok(n.p.x) && ok(n.p.y) && ok(n.w ?? 0)) && s.segs.every((g) => g.kind === 'L' || [g.c1.x, g.c1.y, g.c2.x, g.c2.y].every(ok)))
    && (d.contours ?? []).every((k) => k.every((g) => ok(g.p0.x) && ok(g.p0.y) && (g.kind === 'L' || [g.c1.x, g.c1.y, g.c2.x, g.c2.y].every(ok))))
}

/** The def with its skin on. The letter keeps its place and its sides: they are measured on the body, not on what grows from it. */
export const withSkin = (def: GlyphDef, skin: Skin, home: () => Home, plain = () => def): GlyphDef => {
  const look = fullSkin(skin), { dress, static: fixed } = skinDef(skin.id)
  return {
    ...def,
    draw: (c): Placed => {
      const d = def.draw(c), bareLetter = (undressed: string): Placed => ({ ...plain().draw(c), undressed })
      if (!sane(d, c) || !(fixed || (({ drawn, ctx }) => sane(drawn, ctx))(home()))) return bareLetter('medidas imposibles')
      const b = bounds(contoursOf(d, c))
      if (!b) return d
      const { spacing: _s, slant: _l, mix: _m, species: _p, ...shape } = c.p
      const key = JSON.stringify([def.name, look, d.strokes, d.contours, shape, fixed ? 0 : (({ drawn, ctx }) => [drawn.strokes, drawn.contours, ctx.V, ctx.H, ctx.xh])(home())])
      const { contours, air = 0, undressed } = remember(key, () => {
        // one letter too many must not take the font with it
        try { return dress(d, c, def.name, look, home) } catch (e) { return { contours: [], undressed: e instanceof TooComplex ? e.message : `la piel falló (${(e as Error).message})` } }
      })
      if (undressed) return bareLetter(undressed)
      return { ...d, strokes: [], contours, body: { xMin: b.xMin - air, xMax: b.xMax + air } }
    },
  }
}
