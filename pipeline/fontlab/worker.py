"""JSON-lines worker: one request per line on stdin, one response per line on stdout.

The first line says the number of this process, and whether what it starts ends with it, for whoever has to end it: `uv` and the launcher of the venv may be in between.
It lives as long as its stdin is open: whoever asks reads the answers before closing it.
"""

from __future__ import annotations

from fontlab.job import introduce, near_limit, reached

if __name__ == "__main__":
    introduce()  # before the rest is imported, which may take seconds

import base64
import json
import os
import queue
import signal
import sys
import threading
import time
import traceback
from pathlib import Path

from fontlab.compile import FeatureError, compile_static, compile_variable, family_win, is_italic, subset_woff2, whole
from fontlab.disk import disk, failed
from fontlab.qa import run_qa, stop_children

# web subset: ASCII + Latin-1 (Spanish ÁÉÍÓÚÜÑ ¡¿ «») + typographic quotes, dashes, ellipsis and €
LATIN = list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x20AC]


def _b64(b: bytes) -> str:
    return base64.b64encode(b).decode()


def _slug(s: str) -> str:
    return "".join(ch for ch in s if ch.isalnum())


def build_release(p: dict) -> dict:
    ir, out_dir = {**p["ir"], "win": family_win(p["ir"])}, Path(p["outDir"])
    if p.get("sibling"):  # the upright of this italic, or its italic: one family, so one set of vertical metrics and one underline
        other = p["sibling"]
        upright, far = other if is_italic(ir) else ir, family_win(other)
        ir |= {"paired": True, "win": {k: max(v, far[k]) for k, v in ir["win"].items()}, "metrics": {**ir["metrics"], **{k: upright["metrics"][k] for k in ("ascender", "descender", "stem")}}}
    with disk("writing", out_dir):
        out_dir.mkdir(parents=True, exist_ok=True)
    family = _slug(ir["family"])
    files = []

    def write(name: str, data: bytes, kind: str):
        path = out_dir / name
        with disk("writing", path):
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        files.append({"name": name, "path": str(path), "bytes": len(data), "kind": kind})

    for i, m in enumerate(ir["masters"]):
        style = m.get("style", "Regular")
        res = compile_static(ir, i)
        base = f"{family}-{_slug(style)}"
        write(f"static/{base}.ttf", res["ttf"], "ttf")
        write(f"web/{base}.woff2", res["woff2"], "woff2")
        if p.get("subsets"):
            write(f"web/{base}.latin.woff2", subset_woff2(res["ttf"], LATIN), "woff2-subset")
    if ir.get("axes") and len(ir["masters"]) > 1:
        tags = ",".join(a["tag"] for a in ir["axes"])
        res = compile_variable(ir)
        family += "-Italic" if is_italic(ir) else ""
        write(f"variable/{family}[{tags}].ttf", res["ttf"], "variable-ttf")
        write(f"web/{family}[{tags}].woff2", res["woff2"], "variable-woff2")
        if p.get("subsets"):
            write(f"web/{family}[{tags}].latin.woff2", subset_woff2(res["ttf"], LATIN), "variable-woff2-subset")
    return {"files": files}


def font_metrics(p: dict) -> dict:
    """hhea metrics + advance widths of `chars` (for metric-matched CSS fallbacks)."""
    from fontTools.ttLib import TTFont

    fonts = []
    for path in p["paths"]:
        with disk("reading", path), TTFont(path, lazy=True) as f:  # close the handle now: on Windows an open file blocks deleting the build folder
            cmap, hmtx = f.getBestCmap(), f["hmtx"]
            widths = {ch: hmtx[cmap[ord(ch)]][0] for ch in p.get("chars", "") if ord(ch) in cmap}
            hhea = f["hhea"]
            fonts.append({"path": path, "upm": f["head"].unitsPerEm, "ascent": hhea.ascent, "descent": hhea.descent, "lineGap": hhea.lineGap, "widths": widths})
    return {"fonts": fonts}


def handle(req: dict) -> dict:
    cmd, p = req["cmd"], req.get("payload", {})
    p = {**p, **{k: whole(p[k]) for k in ("ir", "sibling") if p.get(k)}}  # whatever the command: no IR gets past this line as it came
    if cmd == "ping":
        return {"pong": True}
    if cmd == "compile_preview":
        if p.get("variable") and len(p["ir"]["masters"]) > 1:
            res = compile_variable(p["ir"])
        else:
            res = compile_static(p["ir"], p.get("master", 0), preview=True)
        return {"ttf": _b64(res["ttf"]), "ms": res["ms"], "bytes": len(res["ttf"])}
    if cmd == "check_features":  # a font without drawings: only whether a release could be made with its features
        compile_static(p["ir"], 0, preview=True)
        if len(p["ir"]["masters"]) > 1:
            compile_variable(p["ir"])
        return {}
    if cmd == "build_release":
        return build_release(p)
    if cmd == "qa":
        return run_qa(p["paths"], p.get("profiles"), p.get("otsPaths"), p.get("without"))
    if cmd == "metrics":
        return font_metrics(p)
    raise ValueError(f"unknown cmd {cmd}")


def requests():
    """Each line of stdin. The end of the input, or a signal to end, is heard during a job too: whoever asked is gone, and nothing of this may outlive it."""
    # SimpleQueue: a signal handler may put in it whatever the main thread is doing
    lines: queue.SimpleQueue[str] = queue.SimpleQueue()
    over: queue.SimpleQueue[int] = queue.SimpleQueue()

    def read():
        try:
            for line in sys.stdin:
                lines.put(line)
        finally:
            over.put(0)

    def leave():
        code = over.get()
        try:
            stop_children()
        finally:  # whatever went wrong
            os._exit(code)

    for name in ("SIGINT", "SIGTERM", "SIGHUP"):  # Windows has no SIGHUP
        if hasattr(signal, name):
            signal.signal(getattr(signal, name), lambda number, _: over.put(128 + number))
    for work in (leave, read):
        threading.Thread(target=work, daemon=True).start()
    while True:
        yield lines.get()


def _spent(e: BaseException | None) -> bool:
    """The memory ran out, whatever it is called by now: fontTools says of some code that it does not compile, without the reason."""
    while e and not isinstance(e, MemoryError):
        e = e.__cause__ or e.__context__
    return e is not None


def main():
    introduce()
    limited = bool(os.environ.get("FONTLAB_MEMORY"))
    over = None  # the answer of the job at hand if it takes more memory than it may, made before: then there is none to make it

    def watch():
        while True:
            try:
                near_limit()
                if line := over:
                    os.write(1, line)
            except Exception:  # most likely the same lack of memory
                pass
            time.sleep(0.1)

    if limited:
        threading.Thread(target=watch, daemon=True).start()
    sys.stdin.reconfigure(encoding="utf-8")  # requests are UTF-8; Windows decodes a pipe with the ANSI code page
    for line in requests():
        line = line.strip()
        if not line:
            continue
        req = json.loads(line)
        over, lacking = ((json.dumps({"id": req.get("id"), "ok": False, "error": "MemoryError: out of memory", "memory": ours}) + "\n").encode() for ours in (True, False))
        resp = None
        try:
            resp = {"id": req.get("id"), "ok": True, "result": handle(req)}
        except Exception as e:  # report every failure back to the caller
            spent = _spent(e)
            if limited and spent:
                pass
            elif isinstance(e, FeatureError) and not spent:  # the client's own input: a safe message, no trace
                resp = {"id": req.get("id"), "ok": False, "error": str(e), "features": e.info}
            else:
                name = "MemoryError" if isinstance(e, FeatureError) else type(e).__name__
                resp = {"id": req.get("id"), "ok": False, "error": f"{name}: {e}", "trace": traceback.format_exc()[-3000:], "disk": failed(e)}
        if not resp:  # once the error is gone, and with it what it held
            os.write(1, over if reached() else lacking)
            continue
        over = None
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
