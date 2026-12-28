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

from fontlab.disk import disk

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


def run(cmd: list[str], timeout: float) -> subprocess.CompletedProcess:
    """A command that ends with all that it started: at its limit, and with this process (`stop_children`)."""
    with _lock:
        if _stopped:
            raise InterruptedError  # nobody hears it: this process is about to end
        # in a group of its own, to be ended whole; and without our stdin: on Windows a child that looks at it waits for whoever is reading it
        proc = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, start_new_session=True)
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


def run_ots(path: str) -> dict:
    with disk("writing", tempfile.gettempdir()):
        tmp = Path(tempfile.mkdtemp())
    try:
        # the binding's program run here, and not by the binding, so that it ends as everything we start does
        proc = run([ots.OTS_SANITIZE, path, str(tmp / "sanitized.ttf")], timeout=60)
    except subprocess.TimeoutExpired as e:  # this font did not pass, and the others are still checked
        return {"file": Path(path).name, "pass": False, "message": f"{type(e).__name__}: {e}"[-2000:]}
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    msg = (proc.stderr or proc.stdout or "").strip()
    return {"file": Path(path).name, "pass": proc.returncode == 0, "message": msg[-2000:]}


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
    with disk("writing", tempfile.gettempdir()):
        tmp = Path(tempfile.mkdtemp())
    report = tmp / "fb.json"
    cmd = [sys.executable, "-m", "fontbakery", f"check-{profile}", "--skip-network", "-q", "-n", "-C", "--json", str(report), *(a for c in without or [] for a in ("-x", c)), *paths]
    proc = run(cmd, timeout=600)
    if not report.exists():
        return {"profile": profile, "error": (proc.stderr or proc.stdout)[-2000:], "counts": {}, "issues": []}
    with disk("reading", report):
        data = json.loads(report.read_text())
    shutil.rmtree(tmp, ignore_errors=True)
    issues = []
    for section in data.get("sections", []):
        for check in section.get("checks", []):
            status = check.get("result", "")
            if status not in ("FATAL", "ERROR", "FAIL", "WARN"):
                continue
            logs = [l for l in check.get("logs", []) if l.get("status") in ("FATAL", "ERROR", "FAIL", "WARN")]
            issues.append({
                "id": _check_id(check),
                "status": status,
                "title": (check.get("description") or "").strip().split("\n")[0],
                "file": Path(check.get("filename") or "").name,
                "messages": [_message(l)[:600] for l in logs][:4],
            })
    issues.sort(key=lambda i: SEVERITY.index(i["status"]))
    return {"profile": profile, "counts": data.get("result", {}), "issues": issues}


def run_qa(paths: list[str], profiles: list[str] | None = None, ots_paths: list[str] | None = None, without: dict[str, list[str]] | None = None) -> dict:
    """OTS on every shipped binary (`ots_paths`, WOFF2 included); Font Bakery on the TTFs, grouped by folder (static/, variable/) as one family each. `without`: checks a folder leaves out."""
    profiles = profiles or ["universal"]
    groups: dict[str, list[str]] = {}
    for p in paths:
        groups.setdefault(str(Path(p).parent), []).append(p)
    return {
        "ots": [run_ots(p) for p in (ots_paths or paths)],
        "fontbakery": [{**run_fontbakery(g, pr, (without or {}).get(Path(k).name)), "group": Path(k).name} for k, g in groups.items() for pr in profiles],
    }
