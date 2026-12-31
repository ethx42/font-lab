"""Compile Font Lab IR (JSON) into production TrueType fonts.

IR contour encoding: [[x0, y0], ["L", x, y], ["C", c1x, c1y, c2x, c2y, x, y], ...] (closed).
Every master shares glyph order and segment structure, so curves are converted to
quadratic jointly across masters and the outlines stay interpolation-compatible.
"""

from __future__ import annotations

import io
import math
import re
import sys
import time
from datetime import datetime, timezone

from fontTools.cu2qu import curves_to_quadratic
from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, InstanceDescriptor, SourceDescriptor
from fontTools.feaLib import ast as fea_ast
from fontTools.feaLib.builder import addOpenTypeFeatures
from fontTools.feaLib.error import FeatureLibError
from fontTools.feaLib.parser import Parser
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.roundTools import otRound
from fontTools.otlLib.builder import buildStatTable
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import ttProgram
from fontTools.ttLib.removeOverlaps import RemoveOverlapsError, removeOverlaps
from fontTools.ttLib.tables._g_l_y_f import flagOverlapSimple
from fontTools import varLib
from fontTools.varLib.models import VariationModel, normalizeLocation
from fontTools.subset import Options, Subsetter

MAX_ERR = 1.0  # font units; ~0.1% of the em

RIBBI = {"Regular", "Italic", "Bold", "Bold Italic"}
WEIGHT_NAMES = {
    100: "Thin", 200: "ExtraLight", 300: "Light", 400: "Regular", 500: "Medium",
    600: "SemiBold", 700: "Bold", 800: "ExtraBold", 900: "Black",
}


def whole(ir: dict) -> dict:
    """The door every IR goes through, whoever made it: what is packed, or computed with, as it comes is made a whole number here, and this is what
    guarantees it. Halves go up, as in the engine, which rounds the heights and the weight class the same way so that whoever reads an IR there sees
    the numbers of the font: the two agree. Advances and kerning are only looked at: they are rounded where they are used, kerning last of all,
    once the supports have been given their pairs. What is not a finite number is refused by its name."""

    def number(what: str, v):
        if not isinstance(v, (int, float)) or not math.isfinite(v):
            raise ValueError(f"{what} is {v}, not a number")
        return v

    upm = otRound(number("upm", ir.get("upm", 1000)))
    # the heights the compiler cannot do without are asked for by name, so that an IR that lacks them, or all its metrics, is told which
    given = ir.get("metrics") or {}
    needed = {k: given.get(k) for k in ("ascender", "descender", "xHeight", "capHeight")}
    metrics = {k: otRound(number(f"metrics.{k}", v)) for k, v in (needed | given).items()}
    masters = [{**m, "weightClass": otRound(number(f"weightClass of {m.get('name', i)}", m.get("weightClass", 400)))} for i, m in enumerate(ir["masters"])]
    sources = [(m.get("name", i), m) for i, m in enumerate(masters)] + [(f"support {i}", s) for i, s in enumerate(ir.get("supports") or [], 1)]
    for where, source in sources:
        for name, glyph in source["glyphs"].items():
            number(f"advance of {name} on {where}", glyph["advance"])
        for left, right, value in source.get("kerning") or []:
            number(f"kerning {left} {right} on {where}", value)
    return {**ir, "upm": upm, "metrics": metrics, "masters": masters}


def _quadratic_glyphs(masters: list[dict], name: str) -> list:
    """Build one TT glyph per master with jointly converted quadratic curves."""
    pens = [TTGlyphPen(None) for _ in masters]
    contours_per_master = [m["glyphs"][name]["contours"] for m in masters]
    for ci in range(len(contours_per_master[0])):
        contours = [cs[ci] for cs in contours_per_master]
        starts = [tuple(c[0]) for c in contours]
        for pen, s in zip(pens, starts):
            pen.moveTo(s)
        currents = list(starts)
        for si in range(1, len(contours[0])):
            segs = [c[si] for c in contours]
            if segs[0][0] == "L":
                for k, (pen, seg) in enumerate(zip(pens, segs)):
                    pen.lineTo((seg[1], seg[2]))
                    currents[k] = (seg[1], seg[2])
                continue
            curves = [
                [currents[k], (seg[1], seg[2]), (seg[3], seg[4]), (seg[5], seg[6])]
                for k, seg in enumerate(segs)
            ]
            splines = curves_to_quadratic(curves, [MAX_ERR] * len(curves))
            for k, (pen, spline) in enumerate(zip(pens, splines)):
                pen.qCurveTo(*spline[1:])
                currents[k] = spline[-1]
        for pen in pens:
            pen.closePath()
    return [pen.glyph() for pen in pens]


def _upright(style: str) -> str:
    """The weight an italic style leans: "Bold Italic" → "Bold", "Italic" → "Regular"."""
    return re.sub(r"\s*\bItalic$", "", style) or "Regular"


def _names(ir: dict, style: str, variable: bool) -> dict:
    family = ir["family"]
    ps_family = family.replace(" ", "")
    ps_style = style.replace(" ", "")
    ribbi = style in RIBBI
    names = {
        "copyright": ir.get("copyright") or f"Copyright {datetime.now().year} {ir.get('designer') or 'Font Lab'}",
        # a four-style family per weight: "Light Italic" is the Italic of "Family Light"
        "familyName": family if ribbi or variable else f"{family} {_upright(style)}",
        "styleName": style if ribbi or variable else "Italic" if style.endswith(" Italic") else "Regular",
        "uniqueFontIdentifier": f"{ir.get('version', '1.000')};{ir.get('vendor', 'NONE')};{ps_family}-{ps_style}",
        "fullName": f"{family} {style}",
        "version": f"Version {ir.get('version', '1.000')}",
        "psName": f"{ps_family}-{ps_style}",
        "designer": ir.get("designer", ""),
        "description": ir.get("description", ""),
        "licenseDescription": ir.get("license", ""),
        "licenseInfoURL": ir.get("licenseUrl", ""),
    }
    if not ribbi and not variable:
        names["typographicFamily"] = family
        names["typographicSubfamily"] = style
    if variable:
        names["typographicFamily"] = family
        names["typographicSubfamily"] = style
    return {k: v for k, v in names.items() if v}


def _vertical(ir: dict, glyf) -> dict:
    """Google Fonts schema: typo == hhea (sized to ~1.2 em, line gap 0), win == glyph bbox."""
    m, upm = ir["metrics"], ir.get("upm", 1000)
    y_max = max((glyf[g].yMax for g in glyf.keys() if glyf[g].numberOfContours), default=m["ascender"])
    y_min = min((glyf[g].yMin for g in glyf.keys() if glyf[g].numberOfContours), default=m["descender"])
    span = m["ascender"] - m["descender"]
    extra = max(0, round(upm * 1.2) - span)
    typo_asc = m["ascender"] + round(extra * m["ascender"] / span)
    typo_desc = m["descender"] - (extra - round(extra * m["ascender"] / span))
    fam = ir.get("win") or {}
    return dict(
        typo_asc=typo_asc, typo_desc=typo_desc,
        win_asc=max(int(round(y_max)), typo_asc, fam.get("asc", 0)), win_desc=max(int(round(-y_min)), -typo_desc, fam.get("desc", 0)),
    )


def family_win(ir: dict) -> dict:
    """usWin* shared by every font of the family: the outline extremes of all masters (Font Bakery family/win_ascent_and_descent)."""
    ys = [y for m in ir["masters"] for name in ir["glyphOrder"] for _, y in getattr(_quadratic_glyphs([m], name)[0], "coordinates", [])]
    return {"asc": max(ys, default=0), "desc": -min(ys, default=0)}


def is_italic(ir: dict) -> bool:
    """Whether the family leans at its default location (what the variable font is named after)."""
    default = {ax["tag"]: ax["default"] for ax in ir.get("axes") or []}
    return bool(next((m for m in ir["masters"] if m.get("location") == default), ir["masters"][0]).get("italic"))


def build_master(ir: dict, master: dict, glyphs: dict, style: str, weight_class: int, italic: bool, variable: bool) -> TTFont:
    order = ir["glyphOrder"]
    fb = FontBuilder(ir.get("upm", 1000), isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({int(cp): name for cp, name in ir["cmap"].items()})
    fb.setupGlyf(glyphs)
    glyf = fb.font["glyf"]
    metrics = {}
    for name in order:
        g = glyf[name]
        g.recalcBounds(glyf)
        metrics[name] = (int(round(master["glyphs"][name]["advance"])), getattr(g, "xMin", 0) if g.numberOfContours else 0)
    fb.setupHorizontalMetrics(metrics)
    v = _vertical(ir, glyf)
    m = ir["metrics"]
    upm = ir.get("upm", 1000)
    caret = dict(caretSlopeRise=upm, caretSlopeRun=round(math.tan(math.radians(ir.get("slant", 0))) * upm)) if italic else {}
    fb.setupHorizontalHeader(ascent=v["typo_asc"], descent=v["typo_desc"], lineGap=0, **caret)
    fb.setupNameTable(_names(ir, style, variable), mac=False)
    bold = style in ("Bold", "Bold Italic")
    fs_selection = 0x80  # USE_TYPO_METRICS
    if italic:
        fs_selection |= 0x01
    if bold:
        fs_selection |= 0x20
    if not bold and not italic:
        fs_selection |= 0x40  # REGULAR (nameID 2 is "Regular" for non-RIBBI statics too)
    fb.setupOS2(
        version=4,
        usWeightClass=weight_class,
        usWidthClass=5,
        fsType=0 if re.search(r"\b(OFL|OPEN FONT LICENSE|APACHE|MIT)\b", ir.get("license", ""), re.I) else 8,
        fsSelection=fs_selection,
        achVendID=(ir.get("vendor", "NONE") + "    ")[:4],
        sTypoAscender=v["typo_asc"],
        sTypoDescender=v["typo_desc"],
        sTypoLineGap=0,
        usWinAscent=v["win_asc"],
        usWinDescent=v["win_desc"],
        sxHeight=m["xHeight"],
        sCapHeight=m["capHeight"],
        usDefaultChar=0,
        usBreakChar=32,
        usMaxContext=2,
        ySubscriptXSize=650, ySubscriptYSize=600, ySubscriptYOffset=75,
        ySuperscriptXSize=650, ySuperscriptYSize=600, ySuperscriptYOffset=350,
        yStrikeoutSize=max(20, int(m.get("stem", 80) * 0.6)), yStrikeoutPosition=int(m["xHeight"] * 0.52),
    )
    fea = _features(ir, master)
    if fea:
        _add_features(fb.font, fea)
    fb.setupPost(
        italicAngle=-float(ir.get("slant", 0)),
        underlinePosition=-int(abs(m["descender"]) * 0.45),
        underlineThickness=max(20, int(m.get("stem", 80) * 0.55)),
    )
    head = fb.font["head"]
    head.fontRevision = float(ir.get("version", "1.000"))
    head.macStyle = (0x01 if style in ("Bold", "Bold Italic") else 0) | (0x02 if italic else 0)
    os2 = fb.font["OS/2"]
    os2.recalcUnicodeRanges(fb.font)
    os2.recalcCodePageRanges(fb.font)
    os2.panose.bFamilyType = 2
    return fb.font


def fix_unhinted(font: TTFont) -> None:
    """Smart dropout control + gasp for unhinted fonts (same as gftools fix-nonhinting)."""
    prep = newTable("prep")
    prep.program = ttProgram.Program()
    prep.program.fromAssembly(["PUSHW[]", "511", "SCANCTRL[]", "PUSHB[]", "4", "SCANTYPE[]"])
    font["prep"] = prep
    gasp = newTable("gasp")
    gasp.version = 1
    gasp.gaspRange = {0xFFFF: 0x000F}
    font["gasp"] = gasp
    maxp = font["maxp"]
    maxp.maxStackElements = max(getattr(maxp, "maxStackElements", 0), 64)
    maxp.maxZones = max(getattr(maxp, "maxZones", 1), 1)


def _ref(name: str) -> str:
    """A glyph in feature code: the backslash tells names like `by` or `mark` from the language's own words."""
    return name if name.startswith("@") else f"\\{name}"


def _features(ir: dict, master: dict) -> str:
    kerning = master.get("kerning") or []
    parts = []
    if kerning:
        classes = ir.get("kernClasses", {})
        cls = "\n".join(f"@{n} = [{' '.join(map(_ref, gs))}];" for n, gs in classes.items())
        pairs = "\n".join(f"  pos {_ref(a)} {_ref(b)} {int(round(v))};" for a, b, v in kerning)  # zeros kept: exceptions + shared pair set across masters
        parts.append(f"{cls}\nfeature kern {{\n{pairs}\n}} kern;")
    if ir.get("features"):
        parts.append(ir["features"])
    if not parts:
        return ""
    return "languagesystem DFLT dflt;\nlanguagesystem latn dflt;\n" + "\n".join(parts)


class FeatureError(ValueError):
    """Rejected or uncompilable feature code. The message is safe to show to clients (no paths, no file content).
    `below`: how many lines follow the faulty one. The code of the project goes last, so that tells which of its own lines it is."""

    def __init__(self, message: str, detail: str, below: int | None = None):
        super().__init__(message)
        self.info = {"detail": detail, "below": below}


def _includes(statements) -> bool:
    return any(isinstance(s, fea_ast.IncludeStatement) or _includes(getattr(s, "statements", ())) for s in statements)


def _add_features(font: TTFont, fea: str) -> None:
    """Feature code comes from the project (API clients, agents): never follow include(), build from the parsed AST."""
    try:
        doc = Parser(io.StringIO(fea), font.getReverseGlyphMap(), followIncludes=False).parse()
        if _includes(doc.statements):
            raise FeatureError("OpenType features: include() is not allowed", "include() is not allowed")
        addOpenTypeFeatures(font, doc)
    except FeatureLibError as e:
        said = str(e.args[0]) if e.args else "syntax error"
        # glyphs that are missing say where only in the text, one each
        first = re.search(r"\(first found at [^)]*?:(\d+):\d+\)", said)
        line = e.location.line if e.location else int(first[1]) if first else None
        detail = " ".join(re.sub(r"\(first found at [^)]*\)", "", said).split())
        raise FeatureError(f"OpenType features do not compile: {said}", detail, line and fea.count("\n") + 1 - line) from None


def _to_bytes(font: TTFont, flavor: str | None = None) -> bytes:
    font.flavor = flavor
    buf = io.BytesIO()
    font.save(buf)
    font.flavor = None
    return buf.getvalue()


def _remove_overlaps(font: TTFont) -> list[str]:
    """Merge overlapping contours. Skia's pathops occasionally gives up on a busy glyph (many thin overlapping
    contours); that glyph keeps its overlaps, flagged OVERLAP_SIMPLE like a variable font's. Returns those glyphs."""
    try:
        removeOverlaps(font)
        return []
    except RemoveOverlapsError:
        pass
    kept = []
    for name in font.getGlyphOrder():
        try:
            removeOverlaps(font, [name], removeUnusedSubroutines=False)
        except RemoveOverlapsError:
            g = font["glyf"][name]
            if g.numberOfContours > 0:
                g.flags[0] |= flagOverlapSimple
            kept.append(name)
    print(f"removeOverlaps gave up on {kept}: kept their overlaps (OVERLAP_SIMPLE)", file=sys.stderr)
    return kept


def _ital_axis(ir: dict, italic: bool) -> list[dict]:
    """The `ital` axis of STAT ties an italic to its upright. An upright only declares it when it is built with its italic (`paired`, see worker.build_release)."""
    if italic:
        return [{"tag": "ital", "name": "Italic", "values": [{"value": 1, "name": "Italic"}]}]
    return [{"tag": "ital", "name": "Italic", "values": [{"value": 0, "name": "Roman", "flags": 0x2, "linkedValue": 1}]}] if ir.get("paired") else []


def compile_static(ir: dict, master_index: int = 0, preview: bool = False) -> dict:
    t0 = time.perf_counter()
    masters = ir["masters"]
    master = masters[master_index]
    glyphs = {name: _quadratic_glyphs([master], name)[0] for name in ir["glyphOrder"]}
    font = build_master(ir, master, glyphs, master.get("style", "Regular"), master.get("weightClass", 400), bool(master.get("italic")), variable=False)
    if not preview:
        if ital := _ital_axis(ir, bool(master.get("italic"))):
            weight = {"value": master.get("weightClass", 400), "name": _upright(master.get("style", "Regular"))}
            buildStatTable(font, [{"tag": "wght", "name": "Weight", "values": [weight | ({"flags": 0x2} if weight["value"] == 400 else {})]}, *ital], macNames=False)
        _remove_overlaps(font)
        fix_unhinted(font)
    ttf = _to_bytes(font)
    out = {"ttf": ttf, "ms": round((time.perf_counter() - t0) * 1000)}
    if not preview:
        out["woff2"] = _to_bytes(font, "woff2")
    return out


def _support_kerning(ir: dict) -> tuple[list, list[list]]:
    """Kerning of the masters and of each support, over one set of pairs. A support says only the pairs it corrects;
    the rest take there the value they were going to have, which costs nothing in the file."""
    masters, supports = ir["masters"], ir["supports"]
    axes = {ax["tag"]: (ax["min"], ax["default"], ax["max"]) for ax in ir["axes"]}
    places = [normalizeLocation(s["location"], axes) for s in [*masters, *supports]]
    values = [{(a, b): v for a, b, v in s.get("kerning") or []} for s in [*masters, *supports]]
    # a pair only a support has joins the masters at zero
    pairs = list(dict.fromkeys(pair for v in values for pair in v))
    n, model, told = len(masters), VariationModel(places, axisOrder=list(axes)), {}
    out: list[list] = [[] for _ in values]
    for a, b in pairs:
        own = [v.get((a, b), 0 if i < n else None) for i, v in enumerate(values)]
        has = tuple(v is not None for v in own)
        if has not in told:
            told[has] = {i: model.getSubModel(own)[0].getMasterScalars(places[i]) for i, h in enumerate(has) if not h}
        known = [v for v in own if v is not None]
        for i, v in enumerate(own):
            out[i].append([a, b, v if v is not None else VariationModel.interpolateFromValuesAndScalars(known, told[has][i]) or 0])
    return out[:n], out[n:]


def _support_font(ir: dict, support: dict, glyphs: dict, kerning: list) -> TTFont:
    """A source with nothing but what the support says: varLib leaves out of its sum the letters and tables it lacks."""
    fb = FontBuilder(ir.get("upm", 1000), isTTF=True)
    fb.setupGlyphOrder(ir["glyphOrder"])
    fb.font["glyf"] = glyf = newTable("glyf")
    fb.font["loca"], fb.font["hmtx"] = newTable("loca"), newTable("hmtx")
    glyf.glyphOrder, glyf.glyphs = ir["glyphOrder"], glyphs
    fb.font["hmtx"].metrics = {}
    for name, g in glyphs.items():
        g.recalcBounds(glyf)
        fb.font["hmtx"].metrics[name] = (int(round(support["glyphs"][name]["advance"])), g.xMin if g.numberOfContours else 0)
    if support["kerning"]:
        # the designer's code may speak to any table: give it them all, and keep the layout
        kept = {"GlyphOrder", "glyf", "loca", "hmtx", "GSUB", "GPOS", "GDEF"}
        fb.setupCharacterMap({int(cp): name for cp, name in ir["cmap"].items()})
        fb.setupHorizontalHeader()
        fb.setupNameTable({"familyName": ir["family"], "styleName": "Regular"}, mac=False)
        fb.setupOS2(version=4, sxHeight=0, sCapHeight=0, usDefaultChar=0, usBreakChar=32, usMaxContext=2)
        fb.setupPost()
        _add_features(fb.font, _features(ir, {"kerning": kerning}))
        for tag in [t for t in fb.font.keys() if t not in kept]:
            del fb.font[tag]
    return fb.font


def compile_variable(ir: dict) -> dict:
    t0 = time.perf_counter()
    masters, supports = ir["masters"], ir.get("supports") or []
    order = ir["glyphOrder"]
    per_glyph, support_glyphs = {}, [{} for _ in supports]
    for name in order:
        at = [i for i, s in enumerate(supports) if name in s["glyphs"]]
        drawn = _quadratic_glyphs([*masters, *(supports[i] for i in at)], name)
        per_glyph[name] = drawn[: len(masters)]
        for i, g in zip(at, drawn[len(masters):]):
            support_glyphs[i][name] = g
    support_kerning: list = [[] for _ in supports]
    if any(s["kerning"] for s in supports):
        own, support_kerning = _support_kerning(ir)
        masters = [{**m, "kerning": k} for m, k in zip(masters, own)]
    ds = DesignSpaceDocument()
    for ax in ir["axes"]:
        a = AxisDescriptor()
        a.tag, a.name = ax["tag"], ax["name"]
        a.minimum, a.default, a.maximum = ax["min"], ax["default"], ax["max"]
        ds.addAxis(a)
    default_loc = {ax["name"]: ax["default"] for ax in ir["axes"]}
    for i, m in enumerate(masters):
        glyphs = {name: per_glyph[name][i] for name in order}
        font = build_master(ir, m, glyphs, m.get("style", "Regular"), m.get("weightClass", 400), bool(m.get("italic")), variable=True)
        src = SourceDescriptor()
        src.font = font
        src.name = m.get("name", f"master{i}")
        src.location = {ax["name"]: m["location"][ax["tag"]] for ax in ir["axes"]}
        ds.addSource(src)
    for i, s in enumerate(supports):
        src = SourceDescriptor()
        src.font = _support_font(ir, s, support_glyphs[i], support_kerning[i])
        src.name = src.layerName = f"support{i}"
        src.location = {ax["name"]: s["location"][ax["tag"]] for ax in ir["axes"]}
        ds.addSource(src)
    for inst in ir.get("instances", []):
        d = InstanceDescriptor()
        d.styleName = inst["name"]
        d.familyName = ir["family"]
        d.location = {ax["name"]: inst["location"][ax["tag"]] for ax in ir["axes"]}
        ds.addInstance(d)
    # the default master must sit at the default location
    assert any(s.location == default_loc for s in ds.sources), "no master at the default location"
    res = varLib.build(ds)
    vf = res[0] if isinstance(res, tuple) else res
    for name in vf.getGlyphOrder():
        g = vf["glyf"][name]
        if g.numberOfContours > 0:
            g.flags[0] |= flagOverlapSimple
    stat_axes = []
    for ax in ir["axes"]:
        values = []
        for inst in ir.get("instances", []):
            loc = inst["location"][ax["tag"]]
            if all(v["value"] != loc for v in values):
                values.append({"value": loc, "name": _upright(inst["name"]).split(" ")[0], **({"flags": 0x2} if loc == ax["default"] else {})})
        stat_axes.append({"tag": ax["tag"], "name": ax["name"], "values": values})
    buildStatTable(vf, [*stat_axes, *_ital_axis(ir, is_italic(ir))])
    vf["name"].removeNames(platformID=1)
    fix_unhinted(vf)
    ttf = _to_bytes(vf)
    return {"ttf": ttf, "woff2": _to_bytes(vf, "woff2"), "ms": round((time.perf_counter() - t0) * 1000)}


def subset_woff2(ttf: bytes, unicodes: list[int]) -> bytes:
    font = TTFont(io.BytesIO(ttf))
    opts = Options()
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.flavor = "woff2"
    sub = Subsetter(opts)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    buf = io.BytesIO()
    font.flavor = "woff2"
    font.save(buf)
    return buf.getvalue()


def stamp() -> str:
    return datetime.now(timezone.utc).isoformat()
