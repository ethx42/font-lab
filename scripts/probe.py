"""Temporary: where the memory runs out, and how much there was."""
import ctypes, json, os, sys, time
os.environ["FONTLAB_MEMORY"] = str(2**30)
from fontlab import job
job.tie()
from fontlab.worker import handle

def peak():
    if sys.platform != "win32":
        import resource
        r = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        return r // (2**20 if sys.platform == "darwin" else 2**10)
    l = job._Limits()
    job._kernel().QueryInformationJobObject(job._job, 9, ctypes.byref(l), ctypes.sizeof(l), None)
    return l.memory[2] // 2**20

def go(ir):
    t, out, e = time.monotonic(), "ok", None
    try:
        handle({"cmd": "check_features", "payload": {"ir": ir}})
    except BaseException as x:
        tb = x.__traceback__
        c = x.__context__ or x
        tc = c.__traceback__
        while tc.tb_next: tc = tc.tb_next
        out = f"{type(x).__name__}({str(x)[:80]}) context {type(c).__name__} at {os.path.basename(tc.tb_frame.f_code.co_filename)}:{tc.tb_lineno}"
    return f"{time.monotonic() - t:.1f} s, peak {peak()} MB, {out}"

d, name = sys.argv[1:]
base = peak()
ir = json.load(open(f"{d}/{name}.json", encoding="utf-8"))
print(f"py | {name}: base {base} MB | {go(ir)}", flush=True)
print(f"py |   then espina in the same process: {go(json.load(open(f'{d}/espina.json', encoding='utf-8')))}", flush=True)
