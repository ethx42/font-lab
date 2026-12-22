import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'
import { useBareFont, useViewProject } from '../lib/hooks'
import { openSketch } from '../lib/sketch'
import { hasInk } from '../lib/engine'
import { useDraw } from '../lib/drawing'
import { Canvas } from './glyph/Canvas'
import { Grades } from './glyph/Grades'
import { Strip } from './glyph/Strip'
import { ContextBar, Hud, Toolbar } from './glyph/Tools'
import { useViewport } from './glyph/useViewport'

export const GlyphEditor = () => {
  const name = useStore((s) => s.glyph), id = useStore((s) => s.project.id), font = useBareFont('cur')
  const previewing = useViewProject() !== useStore((s) => s.project), fresh = useDraw((s) => s.fresh)
  const g = font.glyph(name), { asc, desc } = font.metrics
  const vp = useViewport(`${id}/${name}`, (!fresh && hasInk(g) ? g : font.guide(name) ?? g)?.advance ?? 600, asc, desc)
  const [space, setSpace] = useState(false), [filled, setFilled] = useState(false), [bones, setBones] = useState(true)
  useEffect(() => void openSketch(id, name), [id, name])
  return (
    <>
      <Grades />
      <div className="editor-wrap">
        <Canvas vp={vp} space={space} setSpace={setSpace} filled={filled} bones={bones} />
        {!previewing && <Toolbar />}
        {!previewing && <ContextBar />}
        <Hud s={vp.view.s} zoom={vp.zoom} fit={vp.fit} filled={filled || space} setFilled={setFilled} bones={bones} setBones={setBones} />
      </div>
      <Strip />
    </>
  )
}
