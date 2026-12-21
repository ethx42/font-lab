/** Rasterizer subprocess: SVG on stdin → PNG on stdout. Arg: <width px>. A resvg panic or a timeout kills only this process. */
import { Resvg } from '@resvg/resvg-js'

const width = Number(Bun.argv[2])
const out = new Resvg(await Bun.stdin.text(), { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng()
// wait for the pipe to take every byte before exiting
await new Promise<void>((done, fail) => process.stdout.write(out, (e) => (e ? fail(e) : done())))
