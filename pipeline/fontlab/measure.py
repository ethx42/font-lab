"""What a compiled variable font draws at each place of its design space, read from the file itself.

stdin:  {"path": "Font[wght].ttf", "at": [{"wght": 550}, ...], "text": [["C", "hyphen"], ...]}
stdout: one JSON line per place: {"glyphs": {name: {"advance", "contours"}}, "kern": [value per pair of glyphs]}
Contours come as [[x, y], ["L", x, y], ["Q", cx, cy, x, y], ...]. HarfBuzz does the kerning, as a browser would.
"""

from __future__ import annotations

import io
import json
import sys

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable


class _Outline(BasePen):
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.contours: list = []

    def _moveTo(self, p):
        self.contours.append([list(p)])

    def _lineTo(self, p):
        self.contours[-1].append(["L", *p])

    def _qCurveToOne(self, c, p):
        self.contours[-1].append(["Q", *c, *p])


def measure(path: str, at: list[dict], text: list[list[str]]):
    with TTFont(path) as font:
        order = font.getGlyphOrder()
        ids = {name: i for i, name in enumerate(order)}
        # HarfBuzz takes characters: a private one per glyph reaches the ones nobody can type (alternates)
        cmap = newTable("cmap")
        cmap.tableVersion, sub = 0, CmapSubtable.newSubtable(12)
        sub.platformID, sub.platEncID, sub.language, sub.cmap = 3, 10, 0, {0xF0000 + i: name for name, i in ids.items()}
        cmap.tables, typed = [sub], io.BytesIO()
        with TTFont(path) as copy:
            copy["cmap"] = cmap
            copy.save(typed)
        shaper = hb.Font(hb.Face(typed.getvalue()))
        for place in at:
            shaper.set_variations(place)
            glyphs, drawn = font.getGlyphSet(location=place), {}
            for name in order:
                pen = _Outline(glyphs)
                glyphs[name].draw(pen)
                drawn[name] = {"advance": glyphs[name].width, "contours": pen.contours}
            kern = []
            for a, b in text:
                buf = hb.Buffer()
                buf.add_codepoints([0xF0000 + ids[a], 0xF0000 + ids[b]])
                buf.direction, buf.script = "ltr", "latn"
                hb.shape(shaper, buf, {"kern": True, "liga": False, "calt": False, "clig": False, "ccmp": False, "locl": False, "rlig": False})
                kern.append(buf.glyph_positions[0].x_advance - shaper.get_glyph_h_advance(ids[a]))
            yield {"glyphs": drawn, "kern": kern}


if __name__ == "__main__":
    ask = json.loads(sys.stdin.buffer.read())
    for place in measure(ask["path"], ask["at"], ask.get("text", [])):
        sys.stdout.write(json.dumps(place) + "\n")
