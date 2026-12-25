/** Runs in the page before its own code: sends every readable or announceable text to `__walkEmit`, momentary ones included. */
export type Seen = { text: string; channel: string; where: string; parts?: string[] }

const record = () => {
  const w = window as any
  if (w.__walk) return
  const ATTRS = ['title', 'aria-label', 'aria-description', 'aria-valuetext', 'aria-roledescription', 'aria-placeholder', 'placeholder', 'alt', 'label', 'value']
  const INLINE = new Set(['A', 'ABBR', 'B', 'CODE', 'EM', 'I', 'KBD', 'MARK', 'S', 'SMALL', 'SPAN', 'STRONG', 'SUB', 'SUP', 'TIME', 'U', 'VAR'])
  const HIDDEN = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'])
  const tidy = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
  const queue: Seen[] = []
  const flush = () => {
    if (queue.length && w.__walkEmit) w.__walkEmit(JSON.stringify(queue.splice(0)))
  }

  // tag, id and classes only: a run in another language gives the same place
  const name = (el: Element) => {
    const id = el.id && !/[\d:«»]/.test(el.id) ? `#${el.id}` : ''
    const classes = [...el.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join('')
    const role = !id && !classes && el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : ''
    return el.tagName.toLowerCase() + id + classes + role
  }
  const place = (el: Element | null) => {
    if (!el) return 'document'
    const path = [name(el)]
    for (let up = el.parentElement; up && up !== document.body && path.length < 4; up = up.parentElement) if (up.id || up.classList.length || up.getAttribute('role')) path.unshift(name(up))
    return path.join(' > ')
  }
  const emit = (text: string | null | undefined, channel: string, el: Element | null, parts?: string[]) => {
    const clean = tidy(text)
    if (clean) queue.push({ text: clean, channel, where: place(el), ...(parts && { parts }) })
  }

  const onText = (node: Node) => {
    const el = node.parentElement
    if (!el || HIDDEN.has(el.tagName)) return
    if (el.tagName === 'TITLE' && el.closest('head')) return emit(node.nodeValue, 'document-title', el)
    emit(node.nodeValue, el instanceof SVGElement ? 'svg-text' : el.tagName === 'OPTION' ? 'option' : 'text', el)
  }
  /** React puts `{n} de {m}` in several nodes: the sentence is the text of the nearest element that mixes them. */
  const mixes = (el: Element) => {
    const kids = [...el.childNodes].filter((n) => n.nodeType === 3 ? tidy(n.nodeValue) : n.nodeType === 1)
    return kids.some((n) => n.nodeType === 3) && kids.length > 1 && kids.every((n) => n.nodeType === 3 || INLINE.has((n as Element).tagName))
  }
  const partsOf = (el: Node): string[] => [...el.childNodes].flatMap((n) => (n.nodeType === 3 ? tidy(n.nodeValue) || [] : partsOf(n)))
  const onElementText = (el: Element) => {
    if (!HIDDEN.has(el.tagName) && mixes(el)) emit(el.textContent, 'element-text', el, partsOf(el))
  }
  const onAttrs = (el: Element, only?: string) => {
    for (const key of only ? [only] : ATTRS) {
      const value = el.getAttribute(key)
      if (value === null) continue
      if (key === 'value' && !(el.tagName === 'BUTTON' || (el.tagName === 'INPUT' && /^(button|submit|reset)$/.test((el as HTMLInputElement).type)))) continue
      emit(value, `attr:${key}`, el)
    }
  }
  const onTree = (node: Node) => {
    if (node.nodeType === 3) return onText(node)
    if (node.nodeType !== 1) return
    const all = [node as Element, ...(node as Element).querySelectorAll('*')]
    for (const el of all) {
      onAttrs(el)
      onElementText(el)
      for (const child of el.childNodes) if (child.nodeType === 3) onText(child)
    }
  }

  const watch = new MutationObserver((changes) => {
    const mixed = new Set<Element>()
    const around = (n: Node | null) => {
      for (let el = n as Element | null, i = 0; el && i < 3; el = el.parentElement, i++) if (el.nodeType === 1) mixed.add(el)
    }
    for (const m of changes) {
      if (m.type === 'attributes') onAttrs(m.target as Element, m.attributeName!)
      else if (m.type === 'characterData') onText(m.target), around(m.target.parentElement)
      else {
        for (const n of m.addedNodes) onTree(n)
        around(m.target)
      }
    }
    mixed.forEach(onElementText)
  })
  watch.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS })
  if (document.documentElement) onTree(document.documentElement)

  for (const proto of [w.CanvasRenderingContext2D?.prototype, w.OffscreenCanvasRenderingContext2D?.prototype])
    for (const method of ['fillText', 'strokeText'])
      if (proto?.[method]) {
        const own = proto[method]
        proto[method] = function (this: any, text: string, ...rest: unknown[]) {
          emit(text, 'canvas', this.canvas instanceof Element ? this.canvas : null)
          return own.call(this, text, ...rest)
        }
      }

  const generated = () => {
    for (const el of document.querySelectorAll('body *'))
      for (const pseudo of ['::before', '::after']) {
        const { content } = getComputedStyle(el, pseudo)
        if (content.startsWith('"') && content !== '""') queue.push({ text: tidy(JSON.parse(content.split('" /')[0].replace(/"?$/, '"'))), channel: 'css-content', where: place(el) + pseudo })
      }
  }
  setInterval(flush, 100)
  addEventListener('pagehide', flush)
  w.__walk = { flush, generated, place }
}

export const RECORDER = `(${record.toString()})()`
