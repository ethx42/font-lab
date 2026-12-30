import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type CompositionEvent, type FocusEvent, type FormEvent, type InputHTMLAttributes, type KeyboardEvent, type TextareaHTMLAttributes } from 'react'
import { flushSync } from 'react-dom'
import { showNote } from '../lib/show-note'

type Box = HTMLInputElement | HTMLTextAreaElement
/** What a typed text is worth. `value`: the document can take it as it is typed. `near`: it cannot yet, and gets this if the field is left so. Neither: nothing. `note`: said under the field. */
export type Reading<T> = { value?: T; near?: T; note?: string }
/** What a field with a limit takes of what is typed: what fits, and when some does not, a note that says so. The same note however much is over: it is read aloud when it appears, not at every key. */
export const taking = (text: string, cut: boolean, max: number): Reading<string> => ({ value: text, note: cut ? `Caben ${max} caracteres: el resto queda fuera.` : undefined })
/** What a field's value is for, in parts: the typeface and the master, the piece and its finish. Each caller says it, and what is on the page is told by it, not read by the
 * field. A part belongs in it when `send` writes another thing once it changes; what `send` names by itself (a letter, some points) does not, and its value still reaches it */
export type Of = readonly (string | number)[]
export type Gesture<T> = {
  /** the document gets this value */
  send: (value: T) => void
  /** nothing it can take: it goes back to what it was before the typing. Without it, the value from then is sent.
   * Where the document gets the value only on leaving, it holds the step while something is typed */
  hold?: () => void
  /** the visit is over, or paused */
  done?: () => void
}
type Rules<T> = {
  of: Of
  /** the document's value, and how the field shows it */
  value: T
  shown: string
  read: (typed: string) => Reading<T>
  gesture: Gesture<T>
  /** the document follows every keystroke; else it gets the value when the field is left */
  live?: boolean
  /** leaving the field settles something */
  settles?: boolean
  /** what it shows does not tell whose it is, as with a number: every visit gets a box of its own, and the browser undoes no more than the visit */
  anew?: boolean
}
/** `from`: the value before the typing. `send`: where the typing began, and where a value given on leaving goes. `at`: what it was for. `sent`: the document has what is typed. `moved`: it had some of it. `away`: the person is in another window. */
type Draft<T> = { text: string; from: T; send: (value: T) => void; at: string; sent?: boolean; moved?: boolean; composing?: boolean; away?: boolean }

/** Which box of the field is on the page, and, once it is typed in, what was left there and for what. `leaving`: it is being left. `owed`: a new box, when somebody comes to write in it. */
type Mark = { nth: number; left: { at: string; text: string; leaving?: boolean; owed?: boolean } | null }

/** A key that belongs to an accent or a syllable being composed; 229 is how Safari marks the last one. */
export const composes = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

/** One comparison for what a field given on leaving may hold: numbers, to what the arithmetic of a step leaves, and texts */
const same = <T,>(a: T, b: T) => (typeof a === 'number' ? Math.abs(a - (b as number)) <= 1e-12 : a === b)

/** The one way a field with rules is typed in. What is typed is the field's until it is left: nobody rewrites it, neither the document's rules nor a change from outside,
 * and the document only gets values it can hold, always whole. A change from outside goes to the document, and shows when the field is left.
 * Where the document gets the value on leaving, the value is for what it was typed for, though the field shows another by then (a letter is chosen as it is pressed,
 * before the field hears it was left). Once what the field is for (`of`) is another, what was half typed is dropped there and then: neither it nor Escape touches what came. And a value that is both the value before the typing and the value now changes nothing, so it is not sent: it would be a step, and wipe what could be redone */
const useField = <T,>({ of, value, shown, read, gesture, live = true, settles = !live || !!gesture.done, anew = false }: Rules<T>) => {
  // a draft for another subject is not drawn, so that the box of the new one shows its value from the start; the effect below lets it go
  const at = JSON.stringify(of)
  const [kept, setDraft] = useState<Draft<T> | null>(null), draft = kept?.at === at ? kept : null
  // the blur that a key causes comes before the next render
  const held = useRef(kept), now = useRef(gesture), inside = useRef(false)
  const put = (d: Draft<T> | null) => ((held.current = d), setDraft(d))
  useEffect(() => {
    now.current = gesture
    // away, with the document showing the very same: nothing is being typed
    if (held.current?.away && held.current.text === shown) put(null)
  })
  // taken off the page mid-word: no blur is heard, and a gesture left open would never be saved
  useEffect(() => () => { if (held.current) now.current.done?.() }, [])
  // another target under the field, by the address, the browser's Back or an agent, with no blur heard first. Before the effect above takes the new gesture: the step in hand is the old one's
  useLayoutEffect(() => { if (held.current && held.current.at !== at) (put(null), now.current.done?.()) }, [at])

  // The browser's undo and redo are right only in a box that shows what the keyboard left there, for the same subject. So a box typed in is replaced as soon as anything else writes
  // in it or its subject changes, and the new one has the keyboard if the old one had it. A box left with something else to show waits while its subject is the same, whatever is
  // written in it: the next Tab starts from it. It is replaced when somebody comes to write in it, with the keyboard or with something dragged over it. A number's box always waits
  // so: the same number may be another letter's or another point's by then, which no text tells. State, not a ref: what React draws and throws away must take no mark with it
  const text = draft?.text ?? shown
  const [mark, setMark] = useState<Mark>({ nth: 0, left: null }), { nth, left } = mark
  const stale = !!left && (left.at !== at || left.text !== text)
  if (left?.leaving || (left?.owed && left.at === at && stale)) setMark({ nth, left: { at, text, owed: stale || anew } })
  else if (stale) setMark({ nth: nth + 1, left: null })
  // the mark as this drawing has it, never a function of the latest state: React may hand such a function the state of a drawing it threw away
  const typedIn = (text: string) => (left?.at === at && left.text === text) || setMark({ nth, left: { at, text } })
  // the box that is owed, before anything of the person's can fall on the old one
  const give = () => { if (left?.owed) setMark({ nth: nth + 1, left: null }) }
  const box = useRef<Box | null>(null), had = useRef(false), gone = useRef(false)
  // the whole field is taken off the page: React runs this before it lets go of the element
  useLayoutEffect(() => ((gone.current = false), () => void (gone.current = true)), [])
  const attach = useCallback((el: Box | null) => {
    box.current = el
    // read as the element is let go, while it is still on the page
    if (!el) return
    // a replaced element says that it lost the keyboard, which goes on to the next one: nobody left the field
    const mute = (e: Event) => { if (box.current !== el && !gone.current) e.stopPropagation() }
    el.addEventListener('focusout', mute)
    return () => { had.current = el.ownerDocument?.activeElement === el; box.current = null }
  }, [])
  useLayoutEffect(() => {
    const el = box.current
    if (!had.current || !el) return
    // the caret at the end of a text; then the keyboard, at which a number box selects its number
    el.setSelectionRange(el.value.length, el.value.length)
    el.focus({ preventScroll: true })
  }, [nth])

  const settle = (text: string) => {
    const d = held.current, from = d ? d.from : value, send = d ? d.send : gesture.send, v = live ? read(text).value : undefined
    let moved = !!d?.moved
    if (v !== undefined) (gesture.send(v), (moved = true))
    else if (live) (back(d), (moved = false))
    if (!live) gesture.hold?.()
    put({ text, from, send, at, sent: v !== undefined, moved })
  }
  const back = (d: Draft<T> | null) => (gesture.hold ? gesture.hold() : d?.moved && gesture.send(d.from))
  const leave = (d: Draft<T>, away: boolean) => {
    if (d.sent || d.composing || d.text === shown) return d.sent
    const r = read(d.text), v = r.value ?? (away ? undefined : r.near)
    if (v === undefined || (!live && same(v, value) && same(v, d.from))) return d.sent
    ;(live ? gesture : d).send(v)
    return true
  }
  return {
    draft,
    /** the element of the field: a new one for each `nth`, to be given `attach` */
    nth,
    attach,
    box,
    drop: () => put(null),
    note: draft && !draft.composing ? read(draft.text).note : undefined,
    on: {
      value: text,
      // nothing typed: undo is the lab's here, as anywhere else
      'data-idle': draft ? undefined : '',
      onFocus: () => { inside.current = true; give() },
      // drawn at once: the drop can be the next thing heard
      onDragEnter: () => flushSync(give),
      // every edit that the browser keeps is heard here; `onChange` is silent when the text ends as it was
      onInput: (e: FormEvent<Box>) => void typedIn(e.currentTarget.value),
      onChange: (e: ChangeEvent<Box>) => {
        const text = e.target.value, box = e.currentTarget, native = e.nativeEvent as InputEvent
        // the browser's undo, past what was typed in another field: what was left here is a step of the lab's, not letters
        if (!inside.current && native.inputType?.startsWith('history')) return
        // an accent or a syllable still being composed is nobody's text yet
        if (native.isComposing) put({ from: value, send: gesture.send, at, ...held.current, text, sent: false, composing: true })
        else settle(text)
        // changed with nobody in it: no blur will follow
        if (box.ownerDocument && box.ownerDocument.activeElement !== box) (put(null), gesture.done?.())
      },
      // opens the gesture as it is, so nothing from outside lands under the composition
      onCompositionStart: () => { if (live && gesture.hold) gesture.send(value) },
      onCompositionEnd: (e: CompositionEvent<Box>) => (typedIn(e.currentTarget.value), settle(e.currentTarget.value)),
      onBlur: (e: FocusEvent<Box>) => {
        const d = held.current, box = e.currentTarget
        inside.current = false
        // the window lost the keyboard, not the field: the person comes back to what was typed
        const away = box.ownerDocument?.activeElement === box
        const sent = d ? leave(d, away) : false
        put(away && d ? { ...d, sent, away } : null)
        if (left && !away) setMark({ nth, left: { ...left, leaving: true } })
        gesture.done?.()
      },
      onKeyDown: (e: KeyboardEvent<Box>) => {
        if (composes(e)) return
        const d = held.current, box = e.currentTarget
        // Enter leaves a field when leaving it settles something: a value the document gets only then, a step to end, or a visit that is an undo step.
        // Elsewhere it does nothing. In a form, and in a field of several lines, Enter is theirs
        if (e.key === 'Enter' && settles && box.tagName !== 'TEXTAREA' && !box.form) {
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

type Own = 'type' | 'value' | 'onChange' | 'onInput' | 'onFocus' | 'onBlur' | 'onKeyDown' | 'onDragEnter' | 'defaultValue'
type TextRules = { of: Of; value: string; read?: Rules<string>['read']; gesture: Gesture<string>; live?: boolean }
const asTyped = (typed: string): Reading<string> => ({ value: typed })

/** A text with rules. Where it has something to say about what is typed, it says it once, under the field.
 * The wrapper stands where the field would, so what a caller says of the place the field takes (`style`) is the wrapper's, and the input fills it: a width left on the input
 * holds it wider than a row with no room can give, over what comes next. A style of the text itself would need a way of its own to the input. */
export const DraftField = ({ of, value, read = asTyped, gesture, live, style, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, Own> & TextRules) => {
  const { on, note, nth, attach, box } = useField({ of, value, shown: value, read, gesture, live }), noteId = useId(), said = useRef<HTMLSpanElement>(null), says = !!note
  // a note goes under its field, past the edge of what scrolls when the field is at it: a note nobody sees says nothing. Once as it appears, so whoever scrolls away from it is let
  useLayoutEffect(() => { if (says && said.current && box.current) showNote(said.current, box.current) }, [says])
  return (
    <span className="draft" style={style}>
      <input key={nth} {...rest} {...on} ref={attach} aria-invalid={note ? true : undefined} aria-describedby={note ? noteId : undefined} />
      <span ref={said} id={noteId} role="status" className="draft-note">{note}</span>
    </span>
  )
}

/** The same for several lines. */
export const DraftArea = ({ of, value, read = asTyped, gesture, live, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, Own> & TextRules) => {
  const { on, nth, attach } = useField({ of, value, shown: value, read, gesture, live })
  return <textarea key={nth} {...rest} {...on} ref={attach} />
}

const nearest = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
/** The way a key steps a number; 0: it does not. */
const stepOf = (key: string) => (key === 'ArrowUp' ? 1 : key === 'ArrowDown' ? -1 : 0)
/** A typed number; a comma is a point. Under a range, one too small may be the first figures of another: it waits. One too big can only grow, and is the end of the range. */
export const readNumber = (typed: string, min = -Infinity, max = Infinity): Reading<number> => {
  const v = parseFloat(typed.replace(',', '.')), near = nearest(v, min, max)
  if (!Number.isFinite(v)) return {}
  return v === near || Math.abs(v) > Math.abs(near) ? { value: near } : { near }
}

type NumberProps = Omit<InputHTMLAttributes<HTMLInputElement>, Own | 'min' | 'max' | 'step' | 'onKeyUp'> & {
  of: Of
  value: number
  shown?: string
  min?: number
  max?: number
  live?: boolean
  onSet: (v: number) => void
  /** what an arrow does (`big`: with Shift): so many steps, unless the field has its own way */
  step?: number
  onStep?: (dir: 1 | -1, big: boolean) => void
  /** holds a step while something is typed */
  onHold?: () => void
  onDone?: () => void
}
export const NumberField = ({ of, value, shown = String(value), min, max, live = false, onSet, step = 1, onStep, onHold, onDone, className, ...rest }: NumberProps) => {
  const { draft, drop, on, nth, attach, box } = useField({ of, value, shown, live, settles: true, anew: true, read: (typed) => readNumber(typed, min, max), gesture: { send: onSet, hold: onHold, done: onDone } })
  // visited, and changed from outside, by an arrow or by what was half typed being dropped: the next figure starts a number, as on arriving. The drop leaves `shown` as it
  // came in the render before, which still had the draft: that there is none counts too
  useLayoutEffect(() => { if (!draft && box.current && box.current.ownerDocument?.activeElement === box.current) box.current.select() }, [shown, !draft])
  return (
    <input
      key={nth}
      {...rest}
      {...on}
      ref={attach}
      className={className ?? 'field num'}
      inputMode="decimal"
      // back from another window, what was half typed goes on
      onFocus={(e) => (on.onFocus(), draft || e.currentTarget.select())}
      onKeyDown={(e) => {
        on.onKeyDown(e)
        const dir = stepOf(e.key)
        if (composes(e) || !dir) return
        e.preventDefault()
        // counted from the value, not from what was half typed
        drop()
        if (onStep) onStep(dir, e.shiftKey)
        else onSet(nearest(+(value + dir * step * (e.shiftKey ? 10 : 1)).toFixed(6), min ?? -Infinity, max ?? Infinity))
      }}
      // the arrow's step ends with the arrow. With a figure typed meanwhile, a field that holds a step while something is typed goes on holding the figure's
      onKeyUp={(e) => stepOf(e.key) && !(draft && onHold) && onDone?.()}
    />
  )
}
