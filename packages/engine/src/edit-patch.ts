import { type FillPatch, fillEdits } from './complete/patch'
import type { Drawing, Retouch } from './drawing'
import type { OwnGlyph } from './own-glyphs'
import type { GlyphEdit, Project } from './project'
import type { Skin } from './skin'

/** An edit as proposed: `drawing` and `retouch` stay as they are when absent and go when null. */
export type GlyphEditPatch = Omit<GlyphEdit, 'drawing' | 'retouch'> & { drawing?: Drawing | null; retouch?: Retouch | null }
/** A skin as proposed: only what was asked for. Over the same skin the rest stays as it is; `retune` belongs to that skin and never puts it back on. */
export type SkinPatch = Pick<Skin, 'id'> & Partial<Skin> & { retune?: true }
/** The part of a proposal that touches letters, applied the same way by the server and by the screen that previews it. */
export type LettersPatch = {
  /** null clears what the knobs carry (deltas, nudges, sidebearings, note); a drawing only goes with `drawing: null`, a retouch with `retouch: null` */
  glyphEdits?: Record<string, GlyphEditPatch | null>
  /** own glyphs to add, or to replace by name */
  extra?: OwnGlyph[]
  /** letters of the knobs that join an empty canvas */
  blank?: { kept: string[] }
  /** a completion: it only fills letters nobody has drawn, and the drawn ones stay as they look */
  fill?: true
  /** the finish: absent leaves the one worn, null takes it off; the drawing below is never touched */
  skin?: SkinPatch | null
}

/** Whether a patch draws or adds letters: those wait for the designer even in auto mode. */
export const draws = (patch: LettersPatch) =>
  !!patch.fill || !!patch.extra?.length || !!patch.blank?.kept.length || Object.values(patch.glyphEdits ?? {}).some((e) => e?.drawing !== undefined || e?.retouch !== undefined)

/**
 * A patch about the knobs replaces deltas, nudges, sidebearings and note, as ever, and leaves drawing and retouch alone.
 * One that draws keeps everything of the designer's but what the drawing takes over: the retouch and the nudges, and with an outline the param deltas too.
 */
export const mergeEdit = (cur: GlyphEdit | undefined, { drawing, retouch, ...knobs }: GlyphEditPatch): GlyphEdit => {
  const { drawing: hadDrawing, retouch: hadRetouch, paramDeltas, nudges, ...rest } = cur ?? {}
  const shape = drawing ? drawing : drawing === undefined ? hadDrawing : undefined, points = retouch ?? (retouch === undefined && drawing === undefined ? hadRetouch : undefined)
  const kept = drawing === undefined && retouch === undefined ? {} : { ...rest, ...(paramDeltas && drawing?.kind !== 'outline' && { paramDeltas }), ...(nudges && !drawing && { nudges }) }
  return { ...kept, ...knobs, ...(points && { retouch: points }), ...(shape && { drawing: shape }) }
}

const withLook = (worn: Skin | undefined, patch: SkinPatch): Skin | undefined => {
  const same = worn?.id === patch.id
  if (patch.retune && !same) return worn
  return { id: patch.id, seed: patch.seed ?? (same ? worn.seed : 0), knobs: { ...(same && worn.knobs), ...patch.knobs } }
}
const withOwn = (had: OwnGlyph[] = [], add: OwnGlyph[]) => [...had.filter((o) => !add.some((x) => x.name === o.name)), ...add]

/** `masters`: the ones the patch leaves, which a completion needs to keep the drawn letters as they look. */
export const patchLetters = (p: Project, patch: LettersPatch, masters = p.masters): Project => {
  const glyphEdits = patch.fill ? fillEdits(p, masters, (patch.glyphEdits ?? {}) as FillPatch['glyphEdits']) : { ...p.glyphEdits }
  if (!patch.fill) for (const [g, e] of Object.entries(patch.glyphEdits ?? {})) {
    const next = mergeEdit(glyphEdits[g], e ?? {})
    if (e || next.drawing || next.retouch) glyphEdits[g] = next
    else delete glyphEdits[g]
  }
  const { skin: worn, ...rest } = p, skin = patch.skin === undefined ? worn : patch.skin && withLook(worn, patch.skin)
  return {
    ...rest,
    ...(skin && { skin }),
    masters,
    glyphEdits,
    ...(patch.extra?.length && { extra: withOwn(p.extra, patch.extra) }),
    ...(p.blank && patch.blank && { blank: { kept: [...new Set([...p.blank.kept, ...patch.blank.kept])] } }),
  }
}
