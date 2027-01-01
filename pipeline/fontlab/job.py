"""On Windows, this process and all that it starts are one job of the system: when this one ends, however it ends, the system ends the rest."""

from __future__ import annotations

import ctypes
import json
import os
import sys
import threading
import time
from ctypes import wintypes
from functools import cache

PROCESS_MEMORY, KILL_ON_JOB_CLOSE, EXTENDED_LIMITS, PROCESS_IDS = 0x100, 0x2000, 9, 3
TELLS, MEMORY_LIMIT = 7, 9  # JobObjectAssociateCompletionPortInformation and JOB_OBJECT_MSG_PROCESS_MEMORY_LIMIT of winnt.h
TERMINATE, QUERY, SYNCHRONIZE = 0x0001, 0x1000, 0x100000


class _Limits(ctypes.Structure):
    _fields_ = [
        ("process_time", ctypes.c_int64), ("job_time", ctypes.c_int64), ("flags", ctypes.c_uint32), ("min_set", ctypes.c_size_t), ("max_set", ctypes.c_size_t),
        ("processes", ctypes.c_uint32), ("affinity", ctypes.c_size_t), ("priority", ctypes.c_uint32), ("scheduling", ctypes.c_uint32),
        ("io", ctypes.c_uint64 * 6), ("memory", ctypes.c_size_t * 4),
    ]


class _Used(ctypes.Structure):
    _fields_ = [("size", ctypes.c_uint32), ("faults", ctypes.c_uint32), ("others", ctypes.c_size_t * 6), ("now", ctypes.c_size_t), ("peak", ctypes.c_size_t)]


class _Ids(ctypes.Structure):
    _fields_ = [("assigned", ctypes.c_uint32), ("listed", ctypes.c_uint32), ("ids", ctypes.c_size_t * 1024)]


class _Port(ctypes.Structure):
    _fields_ = [("key", ctypes.c_void_p), ("port", wintypes.HANDLE)]


_job = None
_port = None
_said = False


@cache
def _kernel():
    k = ctypes.WinDLL("kernel32", use_last_error=True)
    for name, gives, *takes in [
        ("CreateJobObjectW", wintypes.HANDLE, wintypes.LPVOID, wintypes.LPCWSTR),
        ("SetInformationJobObject", wintypes.BOOL, wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD),
        ("QueryInformationJobObject", wintypes.BOOL, wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD, wintypes.LPVOID),
        ("AssignProcessToJobObject", wintypes.BOOL, wintypes.HANDLE, wintypes.HANDLE),
        ("IsProcessInJob", wintypes.BOOL, wintypes.HANDLE, wintypes.HANDLE, ctypes.POINTER(wintypes.BOOL)),
        ("GetCurrentProcess", wintypes.HANDLE),
        ("OpenProcess", wintypes.HANDLE, wintypes.DWORD, wintypes.BOOL, wintypes.DWORD),
        ("TerminateProcess", wintypes.BOOL, wintypes.HANDLE, wintypes.UINT),
        ("WaitForSingleObject", wintypes.DWORD, wintypes.HANDLE, wintypes.DWORD),
        ("CloseHandle", wintypes.BOOL, wintypes.HANDLE),
        ("CreateIoCompletionPort", wintypes.HANDLE, wintypes.HANDLE, wintypes.HANDLE, ctypes.c_size_t, wintypes.DWORD),
        ("GetQueuedCompletionStatus", wintypes.BOOL, wintypes.HANDLE, wintypes.LPVOID, wintypes.LPVOID, wintypes.LPVOID, wintypes.DWORD),
        ("K32GetProcessMemoryInfo", wintypes.BOOL, wintypes.HANDLE, wintypes.LPVOID, wintypes.DWORD),
    ]:
        f = getattr(k, name)
        f.restype, f.argtypes = gives, takes
    return k


def _most() -> int:
    return int(os.environ.get("FONTLAB_MEMORY") or 0)


def near_limit():
    """Waits until this process has nearly all the memory that its job may give it; for ever where the job has no such limit. Once it is reached Python may say MemoryError, or go on for minutes with what small pieces it still gets."""
    if _job is None or not _most():
        threading.Event().wait()
    k, used = _kernel(), _Used()
    while not (k.K32GetProcessMemoryInfo(k.GetCurrentProcess(), ctypes.byref(used), ctypes.sizeof(used)) and used.now >= _most() * 31 // 32):
        time.sleep(0.1)


def reached() -> bool:
    """Whether the system has refused memory to this process for the limit of its job. What the process holds does not tell: one large piece may be refused far below the limit, and the whole computer may have none left.
    To be asked once: the message comes for the first refusal of a process and for no other. Windows does not promise to deliver it, and without it the answer is no, which is never a verdict on the code."""
    return False
    message, key, whose = ctypes.c_uint32(), ctypes.c_size_t(), ctypes.c_void_p()
    while _port and _kernel().GetQueuedCompletionStatus(_port, ctypes.byref(message), ctypes.byref(key), ctypes.byref(whose), 0):
        if message.value == MEMORY_LIMIT and whose.value == os.getpid():
            return True
    return False


def tie():
    """Before anything is started. The only handle of the job is here and no child gets it, so the end of this process closes it."""
    global _job, _port
    if sys.platform != "win32":
        return
    try:
        k = _kernel()
        job, limits = k.CreateJobObjectW(None, None), _Limits(flags=KILL_ON_JOB_CLOSE)
        if most := _most():
            limits.flags |= PROCESS_MEMORY
            limits.memory[0] = most
            port = k.CreateIoCompletionPort(wintypes.HANDLE(-1), None, 0, 1)
            if not (port and k.SetInformationJobObject(job, TELLS, ctypes.byref(_Port(None, port)), ctypes.sizeof(_Port))):
                raise ctypes.WinError(ctypes.get_last_error())
            _port = port
        # the launcher of the venv has this process in a job already: this one goes inside
        if not (job and k.SetInformationJobObject(job, EXTENDED_LIMITS, ctypes.byref(limits), ctypes.sizeof(limits)) and k.AssignProcessToJobObject(job, k.GetCurrentProcess())):
            raise ctypes.WinError(ctypes.get_last_error())
        _job = job
    except Exception as e:  # it compiles all the same
        print(f"[fontlab] no job object, so what this process starts may outlive it: {e}", file=sys.stderr, flush=True)


def introduce():
    """The first thing a worker does, and only once: its job, and then a line with its number. `job`: false when what it starts may outlive it, null where the system has none."""
    global _said
    if _said:
        return
    _said = True
    tie()
    print(json.dumps({"pid": os.getpid(), "job": _job is not None if sys.platform == "win32" else None}), flush=True)


def end_others(limit: float = 5):
    """Ends all that is in the job but this process, and waits until it is gone. The list is the system's own, and is asked again until nobody is left: whoever was being started is in the next one."""
    if _job is None:
        return
    k, until = _kernel(), time.monotonic() + limit
    while time.monotonic() < until:
        found = _Ids()
        if not k.QueryInformationJobObject(_job, PROCESS_IDS, ctypes.byref(found), ctypes.sizeof(found), None):
            raise ctypes.WinError(ctypes.get_last_error())
        others = [pid for pid in found.ids[: found.listed] if pid != os.getpid()]
        if not others:
            return
        for pid in others:
            handle, ours = k.OpenProcess(TERMINATE | QUERY | SYNCHRONIZE, False, pid), wintypes.BOOL()
            if not handle:
                continue
            try:
                # its number may be another's since the list was made; with the handle open it is not any more
                if k.IsProcessInJob(handle, _job, ctypes.byref(ours)) and ours:
                    k.TerminateProcess(handle, 1)
                    k.WaitForSingleObject(handle, max(0, int((until - time.monotonic()) * 1000)))
            finally:
                k.CloseHandle(handle)
        time.sleep(0.001)
