import { useBlobUrl } from '../../lib/hooks'
import type { Sketch } from '../../lib/sketch'

/** The picture under the letter; the canvas has the y up, a picture has it down. */
export const SketchImage = ({ sketch: k }: { sketch: Sketch }) => {
  const url = useBlobUrl(k.blob)
  return url && <image href={url} width={k.w} height={k.h} opacity={k.opacity} transform={`translate(${k.x} ${k.y}) scale(${k.scale} ${-k.scale})`} preserveAspectRatio="none" />
}
export const SketchFrame = ({ sketch: k, s }: { sketch: Sketch; s: number }) => {
  const w = k.w * k.scale, h = k.h * k.scale, r = 5 / s
  return (
    <g className="sketch-frame">
      <rect x={k.x} y={k.y - h} width={w} height={h} />
      <rect className="grip" data-part="size" x={k.x + w - r} y={k.y - h - r} width={r * 2} height={r * 2}><title>Tamaño: arrastra</title></rect>
    </g>
  )
}
