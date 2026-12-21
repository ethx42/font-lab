"""Compatibility QA: OpenType Sanitizer (what Chrome/Firefox run) + Font Bakery profiles."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

import ots
import shutil

SEVERITY = ["FATAL", "ERROR", "FAIL", "WARN", "INFO", "SKIP", "PASS", "DEBUG"]


def run_ots(path: str) -> dict:
    tmp = Path(tempfile.mkdtemp())
    try:
        proc = ots.sanitize(path, str(tmp / "sanitized.ttf"), capture_output=True, text=True)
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


def run_fontbakery(paths: list[str], profile: str = "universal") -> dict:
    tmp = Path(tempfile.mkdtemp())
    report = tmp / "fb.json"
    cmd = [sys.executable, "-m", "fontbakery", f"check-{profile}", "--skip-network", "-q", "-n", "-C", "--json", str(report), *paths]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if not report.exists():
        return {"profile": profile, "error": (proc.stderr or proc.stdout)[-2000:], "counts": {}, "issues": []}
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


def run_qa(paths: list[str], profiles: list[str] | None = None, ots_paths: list[str] | None = None) -> dict:
    """OTS on every shipped binary (`ots_paths`, WOFF2 included); Font Bakery on the TTFs, grouped by folder (static/, variable/) as one family each."""
    profiles = profiles or ["universal"]
    groups: dict[str, list[str]] = {}
    for p in paths:
        groups.setdefault(str(Path(p).parent), []).append(p)
    return {
        "ots": [run_ots(p) for p in (ots_paths or paths)],
        "fontbakery": [{**run_fontbakery(g, pr), "group": Path(k).name} for k, g in groups.items() for pr in profiles],
    }
