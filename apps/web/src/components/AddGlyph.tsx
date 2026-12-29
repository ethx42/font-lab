import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { create } from 'zustand'
import { OWN_NAME, glyphCodepoints, type OwnGlyph, type Project } from '@lab/engine'
import { useStore, withGlyphEdit } from '../lib/store'
import { glyphDef, glyphSet } from '../lib/engine'
import { toOutline } from '../lib/letter'
import { setTool } from '../lib/drawing'
import { DraftField } from './DraftField'

const useOpen = create<{ open: boolean }>()(() => ({ open: false }))
export const openAddGlyph = () => useOpen.setState({ open: true })

const KINDS: [OwnGlyph['category'], string][] = [['upper', 'Mayúscula'], ['lower', 'Minúscula'], ['figure', 'Cifra'], ['punct', 'Puntuación'], ['symbol', 'Símbolo']]
const stemOf = (name: string) => name.split('.')[0].split('_')[0]
/** Its kind, from the letter it comes from or from its character. */
export const kindOf = (p: Project, name: string, char: string): OwnGlyph['category'] => {
  const from = glyphDef(stemOf(name), p)?.category, base = from === 'accented' ? glyphDef(glyphDef(stemOf(name), p)!.base ?? '', p)?.category : from
  if (!char && base && base !== 'space' && base !== 'accented') return base
  return /\p{Lu}/u.test(char) ? 'upper' : /\p{L}/u.test(char) ? 'lower' : /\p{Nd}/u.test(char) ? 'figure' : /\p{P}/u.test(char) ? 'punct' : char ? 'symbol' : 'lower'
}
/** Why a glyph with that name and character cannot join the font; null when it can. */
export const glyphProblem = (p: Project, name: string, char: string): string | null => {
  const { defs } = glyphSet(p)
  if (!OWN_NAME.test(name)) return 'El nombre empieza por letra y usa letras y cifras; tras el punto va una terminación conocida: ss01 a ss20, sc, salt, swsh, init, fina, alt.'
  if (defs.has(name)) return `«${name}» ya está en el juego de caracteres.`
  if (!char) return null
  if ([...char].length !== 1) return 'Escribe un solo carácter.'
  const u = char.codePointAt(0)!, taken = [...defs.values()].find((d) => glyphCodepoints(d).includes(u))
  return taken ? `«${char}» ya lo dibuja «${taken.name}».` : null
}

const Dialog = () => {
  const ref = useRef<HTMLDialogElement>(null), project = useStore((s) => s.project)
  const [name, setName] = useState(''), [char, setChar] = useState(''), [kind, setKind] = useState<OwnGlyph['category'] | null>(null), [copy, setCopy] = useState(true)
  useEffect(() => ref.current?.showModal(), [])
  const typed = name.trim() || (char ? `uni${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}` : ''), problem = useMemo(() => (typed ? glyphProblem(project, typed, char) : null), [project, typed, char])
  const category = kind ?? kindOf(project, typed, char), stem = typed.includes('.') || typed.includes('_') ? stemOf(typed) : '', source = stem && glyphSet(project).has.has(stem) ? stem : ''
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!typed || problem) return
    const added = useStore.getState().edit(`Añadir el glifo ${typed}`, (p) => {
      const next: Project = { ...p, extra: [...(p.extra ?? []), { name: typed, category, ...(char && { unicode: char.codePointAt(0)! }) }] }
      return source && copy ? withGlyphEdit(next, typed, { ...toOutline(p, source), note: undefined }) : next
    })
    if (!added) return
    useStore.setState({ glyph: typed, mode: 'glyph' })
    setTool(source && copy ? 'mover' : 'pluma')
    ref.current?.close()
  }
  return (
    <dialog ref={ref} className="fitness add-glyph" aria-label="Añadir glifo" onClose={() => useOpen.setState({ open: false })} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <form onSubmit={add}>
        <div className="panel-h"><span className="grow">Añadir glifo</span><button type="button" className="btn sm ghost" onClick={() => ref.current?.close()}>Cerrar</button></div>
        <div className="add-body">
          <label>Nombre<input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={char ? typed : 'a.ss01'} maxLength={60} spellCheck={false} autoCapitalize="off" /></label>
          <label>Carácter <small>opcional: el que se teclea</small><DraftField of={['glifo nuevo']} className="field" value={char} read={(typed) => ({ value: [...typed.normalize('NFC').trim()].slice(-1).join('') })} gesture={{ send: setChar }} placeholder="₿" /></label>
          <label>Tipo<select className="field" value={category} onChange={(e) => setKind(e.target.value as OwnGlyph['category'])}>{KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          {source && <label className="check"><input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} /> Empezar con una copia de «{source}»</label>}
          <p className={problem ? 'fit-error' : 'muted'} role={problem ? 'alert' : undefined}>{problem ?? <>El nombre dice cuándo aparece: <span className="code">a.ss01</span> es una alternativa de la a, <span className="code">f_i</span> la ligadura de f e i, <span className="code">a.sc</span> una versalita.</>}</p>
        </div>
        <div className="starts-foot"><span className="grow" /><button className="btn primary" disabled={!typed || !!problem}>{typed ? `Añadir «${typed}»` : 'Añadir'}</button></div>
      </form>
    </dialog>
  )
}
export const AddGlyph = () => (useOpen((s) => s.open) ? <Dialog /> : null)
