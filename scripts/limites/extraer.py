"""Letters of a font as the lab's drawings: 1000 units per em, no overlaps, one weight.
uv run --project pipeline python -I scripts/limites/extraer.py <font.ttf> <out.json> <letters> [axis=value ...]
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from pathops import Path

src, out, letters, *axes = sys.argv[1:]
font = TTFont(src)
glyphs = font.getGlyphSet(location={k: float(v) for k, v in (a.split('=') for a in axes)})
cmap, k = font.getBestCmap(), 1000 / font['head'].unitsPerEm
number = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
layer = {}
for ch in letters:
    glyph, path, pen = glyphs[cmap[ord(ch)]], Path(), SVGPathPen(None, ntos=number)
    glyph.draw(TransformPen(path.getPen(glyphSet=glyphs), (k, 0, 0, k, 0, 0)))
    path.simplify(fix_winding=True, keep_starting_points=True)
    path.draw(pen)
    layer[ch] = {'d': pen.getCommands(), 'adv': round(glyph.width * k, 2)}
json.dump([layer], open(out, 'w'))
