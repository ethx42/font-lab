import {
  FONT_ROOT, PARAM_SPECS, REACH, buildWithParams, contoursToSvgPath, defaultMaster, dormant, fontBreed, fontLock, fontProject, fontProposal, glyphCodepoints, glyphDefs, kernFor, kernPairLookup,
  masterParams, outerLibrary, paramApplies, paramsAt, type FontGenome, type Params, type Project,
} from '@lab/engine'
import { hash } from '@lab/lettering'
import { api } from './api'
import type { Drawn, Kind } from './criadero'
import { saveNow } from './persistence'
import { useStore } from './store'

export const SAMPLE = 'Hamburgesa'
const CONTROLS = 'nHoOae cgsR 180'
/** The stage's own colours, so tiles and their skeletons sit in the theme like the grid does. */
const THEMES = { dark: { ink: '#e9e7e2', paper: '#17181a' }, light: { ink: '#1c1c1f', paper: '#fbfbfa' } }
const HELD = '#e0703a'
type Group = (typeof PARAM_SPECS)[number]['group']
const GROUPS: Group[] = ['Proporciones', 'Color', 'Forma', 'Remates', 'Ritmo']

/** Everything a litter depends on: another value starts the session over (an accepted proposal does). */
const pieceOf = (p: Project) => JSON.stringify([p.id, p.library ?? 'sans', p.charset, p.axes, p.masters, p.glyphEdits])

/** One breed per piece: its calibration (what a visible step is in this font) is paid once. */
const breeds = new Map<number, ReturnType<typeof fontBreed>>()
const breedOf = (p: Project, piece: string) => {
  const k = hash(piece)
  if (!breeds.has(k)) {
    if (breeds.size > 3) breeds.delete(breeds.keys().next().value!)
    breeds.set(k, fontBreed(p))
  }
  return breeds.get(k)!
}

const cmaps = new Map<string, Map<string, string>>()
const cmapOf = (p: Project) => {
  const k = `${p.library ?? 'sans'}:${p.charset}`
  if (!cmaps.has(k)) cmaps.set(k, new Map(glyphDefs(p.charset, p.library).flatMap((d) => glyphCodepoints(d).map((u) => [String.fromCodePoint(u), d.name] as const))))
  return cmaps.get(k)!
}

/** One line of text in font units: only its own glyphs are built, and kerned among themselves (the same pairs as the whole font). */
const line = (p: Project, params: Params, text: string, held: ReadonlySet<string>) => {
  const cmap = cmapOf(p), names = new Set([...text].flatMap((ch) => cmap.get(ch) ?? []))
  const glyphs = buildWithParams(p, params, names), by = new Map(glyphs.map((g) => [g.name, g]))
  const kern = kernPairLookup(kernFor(p, glyphs, params), glyphDefs(p.charset, p.library))
  let x = 0, prev = ''
  const d = [...text].map((ch) => {
    const g = by.get(cmap.get(ch) ?? '')
    if (!g) return ''
    x += prev ? kern(prev, g.name) : 0
    const path = g.contours.length ? `<path transform="translate(${Math.round(x)} 0)" d="${contoursToSvgPath(g.contours)}"${held.has(g.name) ? ` fill="${HELD}"` : ''}/>` : ''
    x += g.advance
    prev = g.name
    return path
  }).join('')
  return { d, width: x }
}

/** The Light and Bold ends of the weight axis, when the family has them apart from its default master. */
const ends = (p: Project) => {
  const wght = p.axes.find((a) => a.tag === 'wght'), base = Object.fromEntries(p.axes.map((a) => [a.tag, a.default]))
  return wght ? [wght.min, wght.max].filter((v) => v !== wght.default).map((v) => ({ ...base, wght: v })) : []
}

/** Regular word, control letters, then the word at each end of the weight axis; the locked letters in colour. Every tile shares the
 * parent's frame unless it is much wider, so a wide child looks wide. */
const drawer = (p: Project, text: string, held: ReadonlySet<string>, ink: string) => {
  const dm = masterParams(defaultMaster(p)), pitch = Math.round((dm.ascender - dm.descender) * 1.08), pad = Math.round(pitch * 0.4)
  const rowsOf = (q: Project, held: ReadonlySet<string>) => {
    const regular = masterParams(defaultMaster(q))
    return [line(q, regular, text, held), line(q, regular, CONTROLS, held), ...ends(q).map((loc) => line(q, paramsAt(q, loc), text, held))]
  }
  let span = 0
  return (g: FontGenome): Drawn => {
    try {
      span ||= Math.max(...rowsOf(p, held).map((r) => r.width)) * 1.2
      const rows = rowsOf(fontProject(p, g), held), w = Math.round(Math.max(span, ...rows.map((r) => r.width)) + 2 * pad), h = rows.length * pitch + 2 * pad
      const body = rows.map((r, i) => `<g transform="translate(${pad} ${Math.round(pad + dm.ascender + i * pitch)}) scale(1 -1)">${r.d}</g>`).join('')
      return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="${ink}">${body}</g></svg>`, frame: { x0: 0, y0: 0, x1: w, y1: h } }
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) }
    }
  }
}

const labelOf = (key: string) => PARAM_SPECS.find((s) => s.key === key)?.label ?? key
const FREEZES = 'Fijar una letra también congela el peso, los remates, las serifas y las alturas sobre las que se apoya: la letra los lleva consigo.'

/** Why this project cannot be bred, or ''. */
export const cannotBreed = (p: Project) => outerLibrary(p.library)?.noBreed ?? (p.library === 'organic' ? 'El Criadero de fuentes aún no cría la biblioteca orgánica: cada cría tarda segundos en construirse.' : '')

/** The font Criadero for the open project, its sample text and the letters already locked; or why it cannot breed it. */
export const fontKind = (p: Project, text: string, locked: readonly string[], theme: keyof typeof THEMES = 'dark'): Kind<FontGenome> | string => {
  if (cannotBreed(p)) return cannotBreed(p)
  const piece = pieceOf(p), breed = breedOf(p, piece), cmap = cmapOf(p), dm = masterParams(defaultMaster(p))
  const defs = new Map(glyphDefs(p.charset, p.library).map((d) => [d.name, d]))
  const chars = [...new Set([...text].filter((ch) => ch.trim() && cmap.has(ch)))]
  const extra = locked.filter((id) => id.startsWith('glyph:') && !chars.some((ch) => fontLock.glyph(cmap.get(ch)!) === id))
  const groupTip = (g: Group) => PARAM_SPECS.filter((s) => s.group === g && paramApplies(p.library, dm, s.key) && s.key !== 'slant').map((s) => s.label.toLowerCase())
  const letter = (label: string, name: string) => ({ id: fontLock.glyph(name), label, title: `Fijar «${label}»: su forma pasa igual a todas las crías, en todos los pesos (su espaciado sigue a la familia). ${FREEZES}` })
  const held = new Set(locked.filter((id) => id.startsWith('glyph:')).map((id) => id.slice(6))), { ink, paper } = THEMES[theme]
  return {
    host: 'fuente',
    piece,
    root: FONT_ROOT,
    breed,
    // the calibration in pieces of about 8 ms: no long task, and not one frame per piece
    // (a font that breaks here breaks again in the litter, which reports it)
    prepare: () => {
      const t = performance.now()
      try { while (breed.warm()) if (performance.now() - t > 8) return true } catch { /* reported by the litter */ }
      return false
    },
    draw: drawer(p, text, held, ink),
    // every input of a drawing: the root genome draws another font once the piece changes
    skin: `${hash(piece)}:${hash(JSON.stringify([text, p.kerning, [...held], theme]))}`,
    background: paper,
    rootLabel: 'Actual',
    levels: {
      menos: `Refinar: cada rasgo se mueve hasta ${REACH.menos} diferencias visibles; remates y serifas quietos`,
      media: `Parientes: hasta ${REACH.media} diferencias visibles; a veces cambia un remate o la serifa`,
      mas: `Otra dirección: hasta ${REACH.mas} diferencias visibles; remates y serifas cambian más a menudo`,
    },
    locks: [
      ...GROUPS.filter((g) => groupTip(g).length).map((g) => ({ id: fontLock.group(g), label: g, title: `Fijar ${g}: ${groupTip(g).join(', ')} quedan como en la elegida.` })),
      ...chars.map((ch) => letter(ch, cmap.get(ch)!)),
      ...extra.map((id) => { const name = id.slice(6), u = defs.get(name)?.unicode; return letter(u ? String.fromCodePoint(u) : name, name) }),
    ],
    notes: [
      { text: `Cada cría: ${defaultMaster(p).name} (palabra y control)${ends(p).length ? ` y la palabra en ${ends(p).map((loc) => p.masters.find((m) => m.location.wght === loc.wght)?.name ?? `wght ${loc.wght}`).join(' y ')}` : ''}; las dudosas no salen.` },
      { text: 'Aplicar cambia la fuente en un solo paso, que «Deshacer» o ⌘Z devuelven; Proponer la deja como está hasta que aceptes la propuesta.' },
      ...(held.size ? [{ text: 'Con una letra fijada quedan quietos el peso, los remates, las serifas y sus alturas.', warn: true }] : []),
    ],
    mark: (g) => {
      const asleep = dormant(p, g)
      return asleep.length ? { text: 'genes dormidos', title: `Lleva cambios de ${asleep.map(labelOf).join(', ')} que esta cría no usa (sus remates o serifas no los leen). No se ven en la cría ni van en la propuesta; una cría posterior que cambie de remate o serifa puede despertarlos.` } : undefined
    },
    propose: async (g, steps) => {
      if (useStore.getState().dirty) await saveNow()
      const s = useStore.getState()
      if (s.dirty || s.conflict) throw new Error('La fuente tiene cambios sin guardar: guárdalos y vuelve a intentarlo.')
      // the genome is relative to the font the litter was bred from
      if (pieceOf(s.project) !== piece) throw new Error('La fuente cambió mientras criabas: la camada se rehace con la versión actual.')
      const { id } = await api.propose(p.id, { author: 'designer:criadero', ...fontProposal(p, g, steps) })
      return { id, show: () => (useStore.getState().setMode('tester'), useStore.setState({ previewProposal: id })) }
    },
    // the proposal's patch (every master, and the edits that hold the locked letters) as one edit of the open font
    apply: (g, label) => {
      const s = useStore.getState()
      if (pieceOf(s.project) !== piece) throw new Error('La fuente cambió mientras criabas: la camada se rehace con la versión actual.')
      s.edit(label, (cur) => fontProject(cur, g))
      const entry = useStore.getState().past.at(-1)
      return {
        undo: () => {
          const now = useStore.getState()
          if (now.past.at(-1) === entry && !now.gestureStart) return now.undo(), true
          now.toast({ text: `La fuente cambió después de aplicar «${label}»: deshazlo con ⌘Z.` })
          return false
        },
      }
    },
  }
}
