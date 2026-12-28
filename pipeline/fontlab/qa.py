"""Compatibility QA: OpenType Sanitizer (what Chrome/Firefox run) + Font Bakery profiles."""

from __future__ import annotations

import errno
import json
import os
import signal
import subprocess
import sys
import tempfile
import threading
from contextlib import suppress
from pathlib import Path

import ots
import shutil

from fontlab.disk import disk, failed

QUOTED = 600  # characters of what a tool says
# what is certain of the font goes before the checks that broke
SEVERITY = ["FATAL", "FAIL", "ERROR", "WARN", "INFO", "SKIP", "PASS", "DEBUG"]


_children: set[subprocess.Popen] = set()
_lock = threading.Lock()  # between starting a child and noting it, nobody may conclude that there is none
_stopped = False


def _end(proc: subprocess.Popen):
    """A child and all that it started. It never fails: at worst something is left."""
    with suppress(Exception):
        if sys.platform == "win32":
            subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], stdin=subprocess.DEVNULL, capture_output=True, timeout=5)
        elif proc.returncode is None:  # not collected yet, so the number is still its own
            os.killpg(proc.pid, signal.SIGKILL)
    with suppress(Exception):
        proc.kill()


def run(cmd: list[str], timeout: float, env: dict[str, str] | None = None) -> subprocess.CompletedProcess:
    """A command that ends with all that it started: at its limit, and with this process (`stop_children`)."""
    with _lock:
        if _stopped:
            raise InterruptedError  # nobody hears it: this process is about to end
        # in a group of its own, to be ended whole; and without our stdin: on Windows a child that looks at it waits for whoever is reading it
        proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True, env=env)
        _children.add(proc)
    try:
        out, err = proc.communicate(timeout=timeout)
    except BaseException:
        _end(proc)
        proc.wait()  # and not `communicate`, which waits for everybody that has the output
        raise
    finally:
        _children.discard(proc)
    return subprocess.CompletedProcess(cmd, proc.returncode, out, err)


def stop_children():
    """For whoever is about to end: no more are started."""
    global _stopped
    with _lock:
        _stopped = True
        for proc in list(_children):
            _end(proc)


def _probe(folder: str, room: int) -> dict | None:
    """The refusal of the disk, if `room` bytes do not go into `folder`: a tool says it only in its own words, so what it was writing is written here."""
    try:
        with disk("writing", folder), tempfile.TemporaryFile(dir=folder) as f:
            for at in range(0, room, 1 << 20):
                f.write(os.urandom(min(1 << 20, room - at)))
            f.flush()
            os.fsync(f.fileno())
    except OSError as e:
        return failed(e)
    return None


def run_ots(path: str) -> dict:
    """`unable`: nothing is known of this font, because the sanitizer did not get to say."""
    font = {"file": Path(path).name, "pass": False}
    try:
        with disk("reading", path), open(path, "rb"):
            pass
        # the binding's program run here, and not by the binding, so that it ends as everything we start does. With no second path it writes nothing
        proc = run([ots.OTS_SANITIZE, path], timeout=60)
    except (OSError, subprocess.TimeoutExpired) as e:
        return {**font, "message": f"{type(e).__name__}: {e}"[-QUOTED:], "unable": True, "disk": failed(e)}
    msg = (proc.stderr or proc.stdout or "").strip()[-QUOTED:]
    # 1 is its no; any other is that of a process that was ended
    return {**font, "pass": proc.returncode == 0, "message": msg or f"exit {proc.returncode}", **({} if proc.returncode in (0, 1) else {"unable": True})}


# what `ttx_roundtrip` does, in memory; it says how much it would have written
ROUNDTRIP = """
import sys
from io import BytesIO
from fontTools import configLogger
from fontTools.ttLib import TTFont
configLogger(level="WARNING")
try:
    xml = BytesIO()
    TTFont(sys.argv[1]).saveXML(xml)
    xml.seek(0)
    font = TTFont()
    font.importXML(xml)
    font.save(BytesIO())
    print(xml.getbuffer().nbytes)
except MemoryError:
    sys.exit(3)
"""


def _roundtrip(path: str) -> int | None:
    """None when the font fails here too. If not, the bytes that the check had to write, as far as is known."""
    try:
        proc = run([sys.executable, "-c", ROUNDTRIP, path], timeout=120)
    except (OSError, subprocess.TimeoutExpired):
        return 0
    if proc.returncode == 0 and not proc.stderr.strip() and proc.stdout.strip().isdigit():
        return int(proc.stdout)
    return None if proc.returncode in (0, 1) else 0


def _sanitize(path: str) -> int | None:
    font = run_ots(path)
    return 0 if font["pass"] or font.get("unable") else None


# these two run another program, and call a FAIL of the font whatever goes wrong with it: each is asked again without what may have failed
AGAIN = {"ttx_roundtrip": _roundtrip, "ots": _sanitize}


def _message(log: dict) -> str:
    m = log.get("message")
    if isinstance(m, dict):
        return str(m.get("message", ""))
    return str(m or "")


def _check_id(check: dict) -> str:
    key = check.get("key")
    raw = key[1] if isinstance(key, list) and len(key) > 1 else str(key)
    return str(raw).replace("<FontBakeryCheck:", "").rstrip(">")


def run_fontbakery(paths: list[str], profile: str = "universal", without: list[str] | None = None) -> dict:
    """`unable`: the checks that could not be made; with `error`, none of it counts. ERROR is Font Bakery's word for a check that broke, and says nothing of the font."""
    with disk("writing", tempfile.gettempdir()):
        tmp = tempfile.mkdtemp()
    try:
        # its checks write there too
        proc, data = _fontbakery(paths, profile, without, Path(tmp))
        counts = dict(data.get("result", {}))
        issues, unable, room = _issues(data, {Path(p).name: p for p in paths}, counts)
        out = {"profile": profile, "counts": counts, "issues": issues}
        # 1 when a check is FAIL or worse, and also when it broke; and there is always something that passes
        if proc.returncode != int(any(i["status"] != "WARN" for i in issues)) or not counts.get("PASS") or counts.get("(not finished)"):
            out |= {"unable": ["all"], "error": (proc.stderr or proc.stdout or f"exit {proc.returncode}").strip()[-QUOTED:]}
        elif unable:
            out["unable"] = unable
            (Path(tmp) / "fb.json").unlink()  # it was not there yet
        if "unable" in out:
            code = FULL.get(proc.returncode)
            out["disk"] = {"op": "writing", "code": code, "path": tmp} if code else _probe(tmp, max(room, 1 << 16))
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# Font Bakery, ending with 100 and the number of the system's error when it cannot write its report
REPORTS = """
import runpy, sys, traceback
sys.argv[0] = "fontbakery"
try:
    runpy.run_module("fontbakery", run_name="__main__", alter_sys=True)
except OSError as e:
    traceback.print_exc()
    sys.exit(100 + (e.errno or 0))
"""
FULL = {100 + number: name for number, name in errno.errorcode.items() if name in ("ENOSPC", "EDQUOT", "EROFS")}


def _fontbakery(paths: list[str], profile: str, without: list[str] | None, tmp: Path) -> tuple[subprocess.CompletedProcess, dict]:
    report = tmp / "fb.json"
    cmd = [sys.executable, "-c", REPORTS, f"check-{profile}", "--skip-network", "-q", "-n", "-C", "--json", str(report), *(a for c in without or [] for a in ("-x", c)), *paths]
    proc = run(cmd, timeout=600, env={**os.environ, **dict.fromkeys(("TMPDIR", "TEMP", "TMP"), str(tmp))})
    try:
        return proc, json.loads(report.read_text(encoding="utf-8"))
    except (OSError, ValueError):  # missing, or cut short
        return proc, {}


def _issues(data: dict, paths: dict[str, str], counts: dict[str, int]) -> tuple[list[dict], list[str], int]:
    """With what could not be checked, and the most that one of those had to write. A FAIL that is not the font's is counted as what it is, a check that broke."""
    issues, unable, room = [], [], 0
    for section in data.get("sections", []):
        for check in section.get("checks", []):
            status = check.get("result", "")
            if status not in ("FATAL", "ERROR", "FAIL", "WARN"):
                continue
            logs = [l for l in check.get("logs", []) if l.get("status") in ("FATAL", "ERROR", "FAIL", "WARN")]
            name, file = _check_id(check), Path(check.get("filename") or "").name
            if name in AGAIN and file in paths and status in ("ERROR", "FAIL"):
                wrote = AGAIN[name](paths[file])
                room = max(room, wrote or 0)
                if status == "FAIL" and wrote is not None:
                    counts["FAIL"], counts["ERROR"], status = counts.get("FAIL", 1) - 1, counts.get("ERROR", 0) + 1, "ERROR"
            if status == "ERROR" and name not in unable:
                unable.append(name)
            issues.append({
                "id": name,
                "status": status,
                "title": (check.get("description") or "").strip().split("\n")[0],
                "file": file,
                "messages": [_message(l)[:600] for l in logs][:4],
            })
    issues.sort(key=lambda i: SEVERITY.index(i["status"]))
    return issues, unable, room


def run_qa(paths: list[str], profiles: list[str] | None = None, ots_paths: list[str] | None = None, without: dict[str, list[str]] | None = None) -> dict:
    """OTS on every shipped binary (`ots_paths`, WOFF2 included); Font Bakery on the TTFs, grouped by folder (static/, variable/) as one family each. `without`: checks a folder leaves out.
    `unable`: what could not be checked, when there is something; then nothing here is a pass, and a FAIL is one all the same. `disk`: the refusal behind it, if it was the disk."""
    profiles = profiles or ["universal"]
    groups: dict[str, list[str]] = {}
    for p in paths:
        groups.setdefault(str(Path(p).parent), []).append(p)
    checked = [run_ots(p) for p in (ots_paths or paths)]
    baked = [{**run_fontbakery(g, pr, (without or {}).get(Path(k).name)), "group": Path(k).name} for k, g in groups.items() for pr in profiles]
    unable = [f"OTS: {o['file']}" for o in checked if o.get("unable")] + [f"Font Bakery: {g['group']}" if u == "all" else f"Font Bakery: {u}" for g in baked for u in g.get("unable", [])]
    out = {"ots": checked, "fontbakery": baked}
    if unable:
        refused = [x.pop("disk", None) for x in [*checked, *baked]]
        out |= {"unable": list(dict.fromkeys(unable)), "disk": next(filter(None, refused), None)}
    return out
