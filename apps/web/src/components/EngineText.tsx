import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { glyphNamesIn, layoutLine, layoutParagraph, type FontView, type Missing, type RGlyph } from '../lib/engine'
import { useWarm } from '../lib/warm'

export const gid = (fontId: string, name: string) => `${fontId}-${name.replace(/[^A-Za-z0-9_-]/g, (c) => `_${c.charCodeAt(0)}`)}`

/** Shared glyph paths for every <use> in a view: params change → only these paths update. `offThread`: the glyphs are built in a
 * worker first (pair it with the TextLine that uses them). */
export const FontDefs = memo(function FontDefs({ font, text, offThread = false }: { font: FontView; text: string; offThread?: boolean }) {
  const ready = useWarm(font, text, offThread)
  const names = useMemo(() => (ready ? glyphNamesIn(font, text) : []), [font, text, ready])
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {names.map((n) => {
          const g = font.glyph(n)
          return g ? <path key={n} id={gid(font.id, n)} d={g.d} /> : null
        })}
      </defs>
    </svg>
  )
})

type TextOpts = { tracking?: number; kerning?: boolean; missing?: Missing }

const Run = ({ font, items, missingH }: { font: FontView; items: ReturnType<typeof layoutLine>['items']; missingH: number }) => (
  <>
    {items.map((it, i) =>
      it.missing ? (
        <rect key={i} className="missing" x={it.x + 50} y={0} width={it.adv - 100} height={missingH} />
      ) : it.name === 'space' || it.name === 'nbspace' ? null : (
        <use key={i} href={`#${gid(font.id, it.name)}`} x={it.x} />
      ),
    )}
  </>
)

/** `offThread`: a skeleton of the line's height until a worker has built its glyphs (and kerning), never a main-thread build. */
export const TextLine = memo(function TextLine({
  font, text, size, tracking = 0, kerning = true, missing = 'box', inlineDefs = false, label, offThread = false,
}: { font: FontView; text: string; size: number; inlineDefs?: boolean; label?: string; offThread?: boolean } & TextOpts) {
  const ready = useWarm(font, text, offThread)
  const line = useMemo(() => (ready ? layoutLine(font, text, { tracking, kerning, missing }) : null), [ready, font, text, tracking, kerning, missing])
  const { asc, desc, cap } = font.metrics
  const h = asc - desc
  if (!line) return <span className="skel" role="img" aria-label={label ?? text} aria-busy="true" style={{ display: 'inline-block', width: (Math.max(1, [...text].length) * size) / 2, height: (h * size) / 1000 }} />
  const { items, width } = line
  const w = Math.max(width, 1)
  return (
    <svg className="engine-text" role="img" aria-label={label ?? text} width={(w * size) / 1000} height={(h * size) / 1000} viewBox={`0 0 ${w} ${h}`} fill="currentColor">
      {inlineDefs && <InlineDefs font={font} text={text} />}
      <g transform={`translate(0 ${asc}) scale(1 -1)`}>
        <Run font={font} items={items} missingH={cap} />
      </g>
    </svg>
  )
})

const InlineDefs = ({ font, text }: { font: FontView; text: string }) => (
  <defs>
    {glyphNamesIn(font, text).map((n) => {
      const g = font.glyph(n)
      return g ? <path key={n} id={gid(font.id, n)} d={g.d} /> : null
    })}
  </defs>
)

export const useWidth = <T extends HTMLElement>() => {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Wrapped paragraph: measures its container and breaks lines with engine advances. */
export const Paragraph = memo(function Paragraph({
  font, text, size, lineHeight = 1.4, tracking = 0, kerning = true, missing = 'box', inlineDefs = false, maxWidth,
}: { font: FontView; text: string; size: number; lineHeight?: number; inlineDefs?: boolean; maxWidth?: number } & TextOpts) {
  const [ref, measured] = useWidth<HTMLDivElement>()
  const width = Math.min(maxWidth ?? Infinity, measured || 600)
  const lines = useMemo(() => layoutParagraph(font, text, (width * 1000) / size, { tracking, kerning, missing }), [font, text, width, size, tracking, kerning, missing])
  const { asc, desc, cap } = font.metrics
  const lb = 1000 * lineHeight
  const base = (lb - (asc - desc)) / 2 + asc
  const wu = (width * 1000) / size
  return (
    <div ref={ref} style={{ width: '100%', maxWidth }}>
      <svg className="engine-text" role="img" aria-label={text} width={width} height={(lines.length * lb * size) / 1000} viewBox={`0 0 ${wu} ${lines.length * lb}`} fill="currentColor">
        {inlineDefs && <InlineDefs font={font} text={text} />}
        {lines.map((l, i) => (
          <g key={i} transform={`translate(0 ${base + i * lb}) scale(1 -1)`}>
            <Run font={font} items={l.items} missingH={cap} />
          </g>
        ))}
      </svg>
    </div>
  )
})

/** One glyph fitted in a square: shared baseline across a grid so proportions compare honestly. It redraws only when the glyph does. */
export const GlyphShape = memo(function GlyphShape({ g, asc, desc, pad = 80, className }: { g: RGlyph | null; asc: number; desc: number; pad?: number; className?: string }) {
  const S = asc - desc + pad * 2
  if (!g) return <svg className={className} viewBox={`0 0 ${S} ${S}`} />
  return (
    <svg className={className} viewBox={`${g.advance / 2 - S / 2} ${-asc - pad} ${S} ${S}`} fill="currentColor" aria-hidden="true">
      <path d={g.d} transform="scale(1 -1)" />
    </svg>
  )
})
export const GlyphIcon = ({ font, name, ...rest }: { font: FontView; name: string; pad?: number; className?: string }) => <GlyphShape g={font.glyph(name)} asc={font.metrics.asc} desc={font.metrics.desc} {...rest} />
