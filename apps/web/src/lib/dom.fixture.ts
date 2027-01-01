import { act, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'

/** Just enough of a document for React to keep a tree in, for tests that type in a field without a browser. */
export class Fake {
  childNodes: Fake[] = []
  parentNode: Fake | null = null
  attributes: Record<string, string> = {}
  style = { setProperty() {} }
  nodeValue = ''
  ownerDocument = { nodeType: 9, createElement: (tag: string) => new Fake(tag), createElementNS: (_: string, tag: string) => new Fake(tag), createTextNode: (text: string) => Object.assign(new Fake('#text', 3), { nodeValue: text }), addEventListener() {}, defaultView: { HTMLIFrameElement: class {}, document: { activeElement: null } } }
  namespaceURI = 'http://www.w3.org/1999/xhtml'
  nodeName: string
  tagName: string
  constructor(tag: string, readonly nodeType = 1) { this.nodeName = this.tagName = tag.toUpperCase() }
  get firstChild() { return this.childNodes[0] ?? null }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue : this.childNodes.length ? this.childNodes.map((c) => c.textContent).join('') : this.nodeValue }
  set textContent(text: string) { this.childNodes = []; this.nodeValue = text }
  get options() { return this.all('OPTION') }
  all(tag: string): Fake[] { return this.childNodes.flatMap((c) => [...(c.nodeName === tag ? [c] : []), ...c.all(tag)]) }
  appendChild(child: Fake) { return this.insertBefore(child, null) }
  insertBefore(child: Fake, before: Fake | null) {
    child.parentNode?.removeChild(child)
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, child)
    child.parentNode = this
    return child
  }
  removeChild(child: Fake) { this.childNodes.splice(this.childNodes.indexOf(child), 1); child.parentNode = null; return child }
  setAttribute(name: string, value: unknown) { this.attributes[name] = String(value) }
  removeAttribute(name: string) { delete this.attributes[name] }
  hasAttribute(name: string) { return name in this.attributes }
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 } }
  getClientRects() { return [this.getBoundingClientRect()] }
  /** What the element itself listens to. */
  readonly hears: Record<string, ((e: object) => void)[]> = {}
  addEventListener(type: string, on: (e: object) => void) { (this.hears[type] ??= []).push(on) }
  removeEventListener() {}
  focus(_how?: FocusOptions) {}
  /** Tag names and attributes only: `input, [data-x]`. */
  matches(selector: string) { return selector.split(', ').some((s) => (s[0] === '[' ? this.hasAttribute(s.slice(1, -1)) : s === this.tagName.toLowerCase())) }
  closest(selector: string): Fake | null { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null }
  scrollTop = 0
  get parentElement(): Fake | null { return this.parentNode?.nodeType === 1 ? this.parentNode : null }
  showModal() {}
  close() {}
  /** A textarea's first text is its value, as in a browser, until something else is written there. */
  private first?: string
  get defaultValue() { return this.first }
  set defaultValue(text: string | undefined) { this.first = text; if (this.nodeName === 'TEXTAREA') (this as { value?: string }).value ??= text }
  /** What is selected in it: all of it, or from one place to another. */
  selected: 'all' | readonly [number, number] | null = null
  select() { this.selected = 'all' }
  setSelectionRange(from: number, to: number) { this.selected = [from, to] }
  scrollIntoView() {}
  querySelector() { return null }
}

type Props = Record<string, unknown>
/** What React holds for an element: its last props, handlers among them. */
const props = (node: Fake) => (node as unknown as Record<string, Props>)[Object.keys(node).find((k) => k.startsWith('__reactProps$'))!]

/** A field as a person has it: `shown` is what a controlled input shows, whatever was typed. */
export const fieldOf = (find: () => Fake) => {
  const get = (name: string) => props(find())[name]
  const send = (names: string | string[], e: object = {}) => {
    const target = { value: get('value'), tagName: find().tagName, form: get('form') ?? null, select() {}, blur: () => (get('onBlur') as ((e: object) => void) | undefined)?.({ target, currentTarget: target }) }
    return act(async () => [names].flat().forEach((name) => (get(name) as ((e: object) => void) | undefined)?.({ target, currentTarget: target, nativeEvent: {}, preventDefault() {}, stopPropagation() {}, ...e })))
  }
  const put = (value: string, isComposing = false) => {
    // an input never takes more than its maxLength, which counts UTF-16 units
    const target = { value: isComposing ? value : value.slice(0, (get('maxLength') as number | undefined) ?? Infinity) }
    // as a browser does: the one event of the box is heard as input and as change
    return send(['onInput', 'onChange'], { target, currentTarget: target, nativeEvent: { isComposing } })
  }
  const field = {
    get shown() { return get('value') as string },
    prop: get,
    focus: (more: object = {}) => { const target = { select() {}, ...more }; return send('onFocus', { target, currentTarget: target }) },
    blur: () => send('onBlur'),
    /** An input event and no change: the same text typed or pasted over itself. */
    input: () => send('onInput'),
    click: () => send('onClick'),
    /** Something dragged comes over it. */
    dragOver: () => send('onDragEnter'),
    /** The window loses the keyboard: a blur is heard, and the field is still the active one. */
    away: () => { const box = { value: get('value'), ownerDocument: { activeElement: null as unknown } }; box.ownerDocument.activeElement = box; return send('onBlur', { target: box, currentTarget: box }) },
    key: (key: string, nativeEvent: object = {}, more: object = {}) => send('onKeyDown', { key, nativeEvent, ...more }),
    put,
    /** The browser's own undo, which reaches the last field typed in: it is already the active one, but the keyboard only gets there afterwards. */
    browserUndo: (value: string, inputType = 'historyUndo') => { const box = { value, ownerDocument: { activeElement: null as unknown } }; box.ownerDocument.activeElement = box; return send(['onInput', 'onChange'], { target: box, currentTarget: box, nativeEvent: { inputType } }) },
    /** What the page takes for the element with the keyboard. */
    get active() { return { tagName: find().tagName, type: 'text', dataset: { idle: get('data-idle') } } },
    release: (key: string) => send('onKeyUp', { key }),
    /** The pointer that dragged it is let go. */
    lift: () => send('onPointerUp'),
    /** The browser changes it while another element has the keyboard. */
    putFromAfar: (value: string) => { const box = { value, ownerDocument: { activeElement: null } }; return send(['onInput', 'onChange'], { target: box, currentTarget: box }) },
    /** One keystroke after another, each on what the field shows by then. */
    type: async (text: string) => { for (const ch of text) await put(`${field.shown}${ch}`) },
    backspace: async (times = 1) => { while (times--) await put([...String(field.shown)].slice(0, -1).join('')) },
    /** Left half way, as after the first key of an accent. */
    composing: async (step: string) => { const before = field.shown; await send('onCompositionStart'); await put(before + step, true) },
    /** The composition ends, and the input that a browser may send for it has not come. */
    composed: (value: string) => { const target = { value }; return send('onCompositionEnd', { target, currentTarget: target }) },
    compose: async (steps: string[], end: string) => {
      const before = field.shown
      await send('onCompositionStart')
      for (const s of steps) await put(before + s, true)
      const target = { value: before + end }
      await put(before + end, true)
      await send('onCompositionEnd', { target, currentTarget: target })
    },
  }
  return field
}

const heard: Record<string, ((e: object) => void)[]> = {}
/** What the window hears while something is on screen. */
export const toWindow = (type: string, e: object) =>
  act(async () => {
    let over = false
    for (const on of heard[type] ?? []) if (!over) on({ preventDefault() {}, stopImmediatePropagation: () => void (over = true), ...e })
  })

/** `run` where `focus()` gives the keyboard, as a browser's: the element is the active one and hears of it. Taken off the page with it, it says so to whoever listens, up to the window. `given`: who was given it, what each showed by then, and whether the page stayed where it was. */
export const withKeyboard = async (run: (given: { to: Fake; showed: unknown; still: boolean }[]) => Promise<void>) => {
  const { focus, removeChild } = Fake.prototype, given: { to: Fake; showed: unknown; still: boolean }[] = []
  Fake.prototype.focus = function (this: Fake & { value?: unknown }, how?: FocusOptions) {
    given.push({ to: this, showed: this.value, still: !!how?.preventScroll })
    Object.assign(this.ownerDocument, { activeElement: this })
    ;(props(this)?.onFocus as ((e: object) => void) | undefined)?.({ target: this, currentTarget: this })
  }
  Fake.prototype.removeChild = function (this: Fake, child: Fake) {
    if ((child.ownerDocument as { activeElement?: unknown }).activeElement === child) {
      let on = true
      const e = { target: child, stopPropagation: () => void (on = false) }
      child.hears.focusout?.forEach((f) => f(e))
      if (on) heard.focusout?.forEach((f) => f(e))
    }
    return removeChild.call(this, child)
  }
  try { await run(given) } finally { Object.assign(Fake.prototype, { focus, removeChild }) }
}

/** `run` with this element as the one that has the keyboard. */
export const withActive = async (run: (is: (active: object) => void) => Promise<void>) => {
  const page = globalThis as unknown as { document?: object }, had = page.document
  try { await run((activeElement) => (page.document = { activeElement })) } finally { page.document = had }
}

/** `element` on screen for as long as `run` takes. */
export const onScreen = async (element: ReactElement, run: (screen: Fake) => Promise<void>) => {
  const { window, ResizeObserver, Worker, requestAnimationFrame, cancelAnimationFrame, IS_REACT_ACT_ENVIRONMENT } = globalThis as unknown as Props
  const had = { window, ResizeObserver, Worker, requestAnimationFrame, cancelAnimationFrame, IS_REACT_ACT_ENVIRONMENT }
  const listen = { addEventListener: (type: string, on: (e: object) => void) => void (heard[type] = [...(heard[type] ?? []), on]), removeEventListener() {} }
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, window: listen, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, ResizeObserver: class { observe() {} disconnect() {} }, Worker: class { postMessage() {} terminate() {} } })
  const screen = new Fake('div'), root = createRoot(screen as never)
  for (const type of Object.keys(heard)) delete heard[type]
  try {
    await act(async () => root.render(element))
    await run(screen)
  } finally {
    await act(async () => root.unmount())
    for (const [name, was] of Object.entries(had)) was === undefined ? Reflect.deleteProperty(globalThis, name) : Object.assign(globalThis, { [name]: was })
  }
}
