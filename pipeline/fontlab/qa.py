"""Compatibility QA: OpenType Sanitizer (what Chrome/Firefox run) + Font Bakery profiles."""

from __future__ import annotations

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

SEVERITY = ["FATAL", "ERROR", "FAIL", "WARN", "INFO", "SKIP", "PASS", "DEBUG"]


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
    """What the disk refuses in `folder`: a tool says it only in its own words, so it is asked here."""
    try:
        with disk("writing", folder), tempfile.TemporaryFile(dir=folder) as f:
            for _ in range(0, room, 1 << 20):
                f.write(os.urandom(1 << 20))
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
        return {**font, "message": f"{type(e).__name__}: {e}"[-2000:], "unable": True, "disk": failed(e)}
    msg = (proc.stderr or proc.stdout or "").strip()[-2000:]
    # 1 is its no; any other is that of a process that was ended
    return {**font, "pass": proc.returncode == 0, "message": msg or f"exit {proc.returncode}", **({} if proc.returncode in (0, 1) else {"unable": True})}


# what `ttx_roundtrip` does, in memory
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
except MemoryError:
    sys.exit(3)
"""


def _roundtrips(path: str) -> bool:
    """False only when the font is to blame."""
    try:
        proc = run([sys.executable, "-c", ROUNDTRIP, path], timeout=120)
    except (OSError, subprocess.TimeoutExpired):
        return True
    return proc.returncode not in (0, 1) or not (proc.returncode or proc.stdout.strip() or proc.stderr.strip())


# these two run another program, and call a FAIL of the font whatever goes wrong with it: each is asked again without what may have failed
AGAIN = {"ttx_roundtrip": _roundtrips, "ots": lambda path: run_ots(path)["pass"]}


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
    """`unable`: the checks that could not be made, or all of it. ERROR is Font Bakery's word for one that broke, and says nothing of the font."""
    with disk("writing", tempfile.gettempdir()):
        tmp = tempfile.mkdtemp()
    try:
        # its checks write there too
        proc, data = _fontbakery(paths, profile, without, Path(tmp))
        issues, unable = _issues(data, {Path(p).name: p for p in paths})
        # 1 when a check is FAIL or worse, and also when it broke; and there is always something that passes
        counts = data.get("result", {})
        if proc.returncode != int(any(i["status"] != "WARN" for i in issues)) or not counts.get("PASS") or counts.get("(not finished)"):
            unable = ["all"]
        out = {"profile": profile, "counts": counts, "issues": issues}
        if unable:
            out["unable"] = unable
            out["disk"] = _probe(tmp, max(16 << 20, 40 * max(os.path.getsize(p) if os.path.exists(p) else 0 for p in paths)))
        if unable == ["all"]:
            out["error"] = (proc.stderr or proc.stdout or f"exit {proc.returncode}")[-2000:]
        return out
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def _fontbakery(paths: list[str], profile: str, without: list[str] | None, tmp: Path) -> tuple[subprocess.CompletedProcess, dict]:
    report = tmp / "fb.json"
    cmd = [sys.executable, "-m", "fontbakery", f"check-{profile}", "--skip-network", "-q", "-n", "-C", "--json", str(report), *(a for c in without or [] for a in ("-x", c)), *paths]
    proc = run(cmd, timeout=600, env={**os.environ, **dict.fromkeys(("TMPDIR", "TEMP", "TMP"), str(tmp))})
    try:
        return proc, json.loads(report.read_text(encoding="utf-8"))
    except (OSError, ValueError):  # missing, or cut short
        return proc, {}


def _issues(data: dict, paths: dict[str, str]) -> tuple[list[dict], list[str]]:
    issues, unable = [], []
    for section in data.get("sections", []):
        for check in section.get("checks", []):
            status = check.get("result", "")
            if status not in ("FATAL", "ERROR", "FAIL", "WARN"):
                continue
            logs = [l for l in check.get("logs", []) if l.get("status") in ("FATAL", "ERROR", "FAIL", "WARN")]
            name, file = _check_id(check), Path(check.get("filename") or "").name
            issues.append({
                "id": name,
                "status": status,
                "title": (check.get("description") or "").strip().split("\n")[0],
                "file": file,
                "messages": [_message(l)[:600] for l in logs][:4],
            })
            if (status == "ERROR" or (status == "FAIL" and name in AGAIN and file in paths and AGAIN[name](paths[file]))) and name not in unable:
                unable.append(name)
    issues.sort(key=lambda i: SEVERITY.index(i["status"]))
    return issues, unable


def run_qa(paths: list[str], profiles: list[str] | None = None, ots_paths: list[str] | None = None, without: dict[str, list[str]] | None = None) -> dict:
    """OTS on every shipped binary (`ots_paths`, WOFF2 included); Font Bakery on the TTFs, grouped by folder (static/, variable/) as one family each. `without`: checks a folder leaves out.
    `unable`: what could not be checked, when there is something; then this is no verdict, whatever the rest says. `disk`: the refusal behind it, if it was the disk."""
    profiles = profiles or ["universal"]
    groups: dict[str, list[str]] = {}
    for p in paths:
        groups.setdefault(str(Path(p).parent), []).append(p)
    checked = [run_ots(p) for p in (ots_paths or paths)]
    baked = [{**run_fontbakery(g, pr, (without or {}).get(Path(k).name)), "group": Path(k).name} for k, g in groups.items() for pr in profiles]
    unable = [f"OTS: {o['file']}" for o in checked if o.get("unable")] + [f"Font Bakery: {g['group']}" if u == "all" else f"Font Bakery: {u}" for g in baked for u in g.get("unable", [])]
    out = {"ots": checked, "fontbakery": baked}
    if unable:
        out |= {"unable": list(dict.fromkeys(unable)), "disk": next((x["disk"] for x in [*checked, *baked] if x.get("disk")), None)}
    return out
