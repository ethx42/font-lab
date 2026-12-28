import { useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type FocusEvent, type InputHTMLAttributes, type KeyboardEvent } from 'react'
import { showNote } from '../lib/show-note'

type Box = HTMLInputElement | HTMLTextAreaElement
/** What a typed text is worth. `value`: the document can take it as it is typed. `near`: it cannot yet, and gets this if the field is left so. Neither: nothing. `note`: said under the field. */
export type Reading<T> = { value?: T; near?: T; note?: string }
/** What a field with a limit takes of what is typed: what fits, and when some does not, a note that says so. The same note however much is over: it is read aloud when it appears, not at every key. */
export const taking = (text: string, cut: boolean, max: number): Reading<string> => ({ value: text, note: cut ? `Caben ${max} caracteres: el resto queda fuera.` : undefined })
export type Gesture<T> = {
  /** the document gets this value */
  send: (value: T) => void
  /** nothing it can take: it goes back to what it was before the typing. Without it, the value from then is sent */
  hold?: () => void
  /** the visit is over, or paused */
  done?: () => void
}
type Rules<T> = {
  /** the document's value, and how the field shows it */
  value: T
  shown: string
  read: (typed: string) => Reading<T>
  gesture: Gesture<T>
  /** the document follows every keystroke; else it gets the value when the field is left */
  live?: boolean
}
/** `from`: the value before the typing. `sent`: the document has what is typed. `moved`: it had some of it. `away`: the person is in another window. */
type Draft<T> = { text: string; from: T; sent?: boolean; moved?: boolean; composing?: boolean; away?: boolean }

/** A key that belongs to an accent or a syllable being composed; 229 is how Safari marks the last one. */
export const composes = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

/** The one way a field with rules is typed in. What is typed is the field's until it is left: nobody rewrites it, neither the document's rules nor a change from outside,
 * and the document only gets values it can hold, always whole. A change from outside goes to the document, and shows when the field is left. */
const useField = <T,>({ value, shown, read, gesture, live = true }: Rules<T>) => {
  const [draft, setDraft] = useState<Draft<T> | null>(null)
  // the blur that a key causes comes before the next render
  const held = useRef(draft), now = useRef(gesture), inside = useRef(false)
  const put = (d: Draft<T> | null) => ((held.current = d), setDraft(d))
  useEffect(() => {
    now.current = gesture
    // away, with the document showing the very same: nothing is being typed
    if (held.current?.away && held.current.text === shown) put(null)
  })
  // taken off the page mid-word: no blur is heard, and a gesture left open would never be saved
  useEffect(() => () => { if (held.current) now.current.done?.() }, [])

  const settle = (text: string) => {
    const d = held.current, from = d ? d.from : value, v = live ? read(text).value : undefined
    let moved = !!d?.moved
    if (v !== undefined) (gesture.send(v), (moved = true))
    else if (live) (back(d), (moved = false))
    put({ text, from, sent: v !== undefined, moved })
  }
  const back = (d: Draft<T> | null) => (gesture.hold ? gesture.hold() : d?.moved && gesture.send(d.from))
  const leave = (d: Draft<T>, away: boolean) => {
    if (d.sent || d.composing || d.text === shown) return d.sent
    const r = read(d.text), v = r.value ?? (away ? undefined : r.near)
    if (v !== undefined) gesture.send(v)
    return v !== undefined
  }
  return {
    draft,
    drop: () => put(null),
    note: draft && !draft.composing ? read(draft.text).note : undefined,
    on: {
      value: draft?.text ?? shown,
      // nothing typed: undo is the lab's here, as anywhere else
      'data-idle': draft ? undefined : '',
      onFocus: () => void (inside.current = true),
      onChange: (e: ChangeEvent<Box>) => {
        const text = e.target.value, box = e.currentTarget, native = e.nativeEvent as InputEvent
        // the browser's undo, past what was typed in another field: what was left here is a step of the lab's, not letters
        if (!inside.current && native.inputType?.startsWith('history')) return
        // an accent or a syllable still being composed is nobody's text yet
        if (native.isComposing) put({ from: value, ...held.current, text, sent: false, composing: true })
        else settle(text)
        // changed with nobody in it: no blur will follow
        if (box.ownerDocument && box.ownerDocument.activeElement !== box) (put(null), gesture.done?.())
      },
      // opens the gesture as it is, so nothing from outside lands under the composition
      onCompositionStart: () => { if (gesture.hold) gesture.send(value) },
      onCompositionEnd: (e: CompositionEvent<Box>) => settle(e.currentTarget.value),
      onBlur: (e: FocusEvent<Box>) => {
        const d = held.current, box = e.currentTarget
        inside.current = false
        // the window lost the keyboard, not the field: the person comes back to what was typed
        const away = box.ownerDocument?.activeElement === box
        const sent = d ? leave(d, away) : false
        put(away && d ? { ...d, sent, away } : null)
        gesture.done?.()
      },
      onKeyDown: (e: KeyboardEvent<Box>) => {
        if (composes(e)) return
        const d = held.current, box = e.currentTarget
        // Enter leaves a field that can have something to settle on leaving (a value the document gets only then, or a step to end), typed in or not. Elsewhere it does nothing.
        // In a form, and in a field of several lines, Enter is theirs
        if (e.key === 'Enter' && (!live || gesture.done) && box.tagName !== 'TEXTAREA' && !box.form) {
          const r = d && read(d.text)
          if (!(r?.note && r.value === undefined)) box.blur()
        }
        if (e.key !== 'Escape') return
        // the same key closes what is around the field
        e.stopPropagation()
        put(null)
        if (d && live) back(d)
        box.blur()
      },
    },
  }
}

type Own = 'value' | 'onChange' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'defaultValue'
type TextRules = { value: string; read?: Rules<string>['read']; gesture: Gesture<string>; live?: boolean }
const asTyped = (typed: string): Reading<string> => ({ value: typed })

/** A text with rules. Where it has something to say about what is typed, it says it once, under the field.
 * The wrapper stands where the field would, so what a caller says of the place the field takes (`style`) is the wrapper's, and the input fills it: a width left on the input
 * holds it wider than a row with no room can give, over what comes next. A style of the text itself would need a way of its own to the input. */
export const DraftField = ({ value, read = asTyped, gesture, live, style, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, Own> & TextRules) => {
  const { on, note } = useField({ value, shown: value, read, gesture, live }), noteId = useId(), said = useRef<HTMLSpanElement>(null), box = useRef<HTMLInputElement>(null), says = !!note
  // a note goes under its field, past the edge of what scrolls when the field is at it: a note nobody sees says nothing. Once as it appears, so whoever scrolls away from it is let
  useLayoutEffect(() => { if (says && said.current && box.current) showNote(said.current, box.current) }, [says])
  return (
    <span className="draft" style={style}>
      <input {...rest} {...on} ref={box} aria-invalid={note ? true : undefined} aria-describedby={note ? noteId : undefined} />
      <span ref={said} id={noteId} role="status" className="draft-note">{note}</span>
    </span>
  )
}
