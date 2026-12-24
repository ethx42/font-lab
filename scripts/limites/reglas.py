"""Three strokes no font has, as n o H O: what a completion must copy when there is no original to compare it with.
uv run --project pipeline python -I scripts/limites/reglas.py <out folder>
"""
import json, math, sys
from fontTools.pens.svgPathPen import SVGPathPen
from pathops import Path, PathOp, op

K, XH, CH = 0.5523, 500, 700
number = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')

def poly(*pts):
    p = Path(); pen = p.getPen(); pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath(); return p
def rect(x0, y0, x1, y1): return poly((x0, y0), (x0, y1), (x1, y1), (x1, y0))
def oval(cx, cy, rx, ry):
    p = Path(); pen = p.getPen(); pen.moveTo((cx + rx, cy))
    for a, b in (((1, 0), (0, 1)), ((0, 1), (-1, 0)), ((-1, 0), (0, -1)), ((0, -1), (1, 0))):
        pen.curveTo((cx + rx * (a[0] + b[0] * K), cy + ry * (a[1] + b[1] * K)), (cx + rx * (b[0] + a[0] * K), cy + ry * (b[1] + a[1] * K)), (cx + rx * b[0], cy + ry * b[1]))
    pen.closePath(); return p
def join(*ps):
    out = ps[0]
    for p in ps[1:]: out = op(out, p, PathOp.UNION)
    return out
def less(a, *ps):
    for p in ps: a = op(a, p, PathOp.DIFFERENCE)
    return a
def within(a, b): return op(a, b, PathOp.INTERSECTION)

# 1. Peine: three square teeth bitten out of the left edge of every stroke; the right edge stays clean.
def peine():
    V, T = 112, 74
    def stem(x, h): return less(rect(x, 0, x + V, h), *[rect(x - 5, h * f - 19, x + 34, h * f + 19) for f in (0.3, 0.5, 0.7)])
    def ring(x, w, h):
        cy = h / 2
        return less(oval(x + w / 2, cy, w / 2, h / 2 + 10), oval(x + w / 2, cy, w / 2 - V, h / 2 + 10 - T), *[rect(x - 5, cy + d - 19, x + 38, cy + d + 19) for d in (-h * 0.2, 0, h * 0.2)])
    def n():
        w, r = 440, 170
        a = less(oval(w - 50 - r - 10, XH - r + 10, r + 10, r), oval(w - 50 - r - 10, XH - r + 10, r + 10 - V, r - T))
        half = within(a, rect(60, XH - r + 10, w, XH + 30))
        return join(stem(50, XH), half, stem(w - 50 - V, XH - r + 12))
    return {'n': (n(), 440), 'o': (ring(35, 440, XH), 510), 'H': (join(stem(60, CH), stem(430, CH), rect(120, 325, 480, 325 + T)), 602), 'O': (ring(40, 600, CH), 680)}

# 2. Hilo desigual: a thick thread and a thin one to its right, cut askew at the foot and at the head.
def hilo():
    A, G, B = 66, 26, 18; V, T = A + G + B, 14
    def stem(x, h):
        cut = lambda x0, x1: poly((x0, (x - x0) * 0.35), (x0, h + (x - x0) * 0.35), (x1, h + (x - x1) * 0.35), (x1, (x - x1) * 0.35))
        return join(cut(x, x + A), cut(x + A + G, x + V))
    def ring(x, w, h):
        cx, cy, rx, ry = x + w / 2, h / 2, w / 2, h / 2 + 10
        return join(less(oval(cx, cy, rx, ry), oval(cx, cy, rx - A, ry - A * 0.7)), less(oval(cx, cy, rx - A - G, ry - A * 0.7 - G), oval(cx, cy, rx - V, ry - A * 0.7 - G - T)))
    def n():
        w, r = 450, 185; cx = w - 45 - r; cy = XH + 10 - r
        o = lambda d: oval(cx, cy, r - d, r - d * 0.8)
        top = rect(45 + V - 4, cy, w, XH + 30)
        thick, thin = within(less(o(0), o(A)), top), within(less(o(A + G), o(V)), top)
        x1 = w - 45
        legs = join(poly((x1 - A, 0), (x1 - A, cy + 1), (x1, cy + 1), (x1, -A * 0.35)), poly((x1 - V, B * 0.35), (x1 - V, cy + 1), (x1 - A - G, cy + 1), (x1 - A - G, 0)))
        return join(stem(45, XH), thick, thin, legs)
    H = join(stem(55, CH), stem(440, CH), rect(55 + V - 4, 330, 444, 330 + 44), rect(55 + V - 4, 330 - G - T, 444, 330 - G))
    return {'n': (n(), 450), 'o': (ring(35, 450, XH), 520), 'H': (H, 605), 'O': (ring(40, 620, CH), 700)}

# 3. Cola de pez: a waist in the middle, a notch in the head and a point under the foot.
def cola():
    W, N, T = 134, 62, 40
    def stem(x, h):
        p = Path(); pen = p.getPen(); c = x + W / 2
        pen.moveTo((x, 0)); pen.curveTo((x + 14, h * 0.2), (c - N / 2, h * 0.32), (c - N / 2, h * 0.5)); pen.curveTo((c - N / 2, h * 0.68), (x + 14, h * 0.8), (x, h))
        pen.lineTo((c, h - 52)); pen.lineTo((x + W, h)); pen.curveTo((x + W - 14, h * 0.8), (c + N / 2, h * 0.68), (c + N / 2, h * 0.5)); pen.curveTo((c + N / 2, h * 0.32), (x + W - 14, h * 0.2), (x + W, 0))
        pen.lineTo((c, -58)); pen.closePath(); return p
    def ring(x, w, h): return less(oval(x + w / 2, h / 2, w / 2, h / 2 + 10), poly((x + 62, h / 2), (x + w / 2, h + 10 - T), (x + w - 62, h / 2), (x + w / 2, T - 10)))
    def n():
        w, r = 470, 175; cx, cy = w - 45 - W / 2 + N / 2 - r, XH + 10 - r
        half = within(less(oval(cx, cy, r, r), oval(cx, cy, r - N, r - T)), rect(45 + W / 2, cy - 1, w, XH + 30))
        leg = within(stem(w - 45 - W, XH), rect(0, -90, w, cy))
        return join(stem(45, XH), half, leg)
    return {'n': (n(), 470), 'o': (ring(35, 450, XH), 520), 'H': (join(stem(50, CH), stem(420, CH), rect(110, 330, 490, 330 + T)), 604), 'O': (ring(40, 600, CH), 680)}

for name, make in (('peine', peine), ('hilo', hilo), ('cola', cola)):
    layer = {}
    for ch, (path, adv) in make().items():
        pen = SVGPathPen(None, ntos=number); path.simplify(fix_winding=True, keep_starting_points=True); path.draw(pen); layer[ch] = {'d': pen.getCommands(), 'adv': adv}
    json.dump([layer], open(f'{sys.argv[1]}/{name}.json', 'w'))
