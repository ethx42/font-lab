/**
 * Rasterizer subprocess: SVG on stdin → PNG on stdout. Arg: <width px>. A resvg panic or a timeout kills only this process.
 * The finishes shaded per pixel come as JSON {scene, finish, format, title} and leave as PNG, or as an SVG or PDF holding that image.
 */
import { deflateSync } from 'node:zlib'
import { renderPdf, renderPixels, type Finish, type Scene } from '@lab/lettering'
import { Resvg } from '@resvg/resvg-js'
import { encodePng, packRows } from './png'

const width = Number(Bun.argv[2])
const shaded = ({ scene, finish, format, title }: { scene: Scene; finish: Finish; format: 'png' | 'svg' | 'pdf'; title: string }) => {
  const pixels = renderPixels(scene, finish, width), rows = packRows(pixels)
  if (format === 'pdf') return renderPdf(scene, { finish, title, picture: { width: pixels.width, height: pixels.height, rows }, deflate: (b) => deflateSync(b) })
  const png = encodePng(pixels, rows)
  if (format === 'png') return png
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.width} ${scene.height}" width="${scene.width}" height="${scene.height}"><title>${Bun.escapeHTML(title)}</title><image width="${scene.width}" height="${scene.height}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`)
}
const input = await Bun.stdin.text()
const out = input.startsWith('{') ? shaded(JSON.parse(input)) : new Resvg(input, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng()
// wait for the pipe to take every byte before exiting
await new Promise<void>((done, fail) => process.stdout.write(out, (e) => (e ? fail(e) : done())))
