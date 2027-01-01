"""Temporary: how often, and how soon, the message of the job object arrives."""
import os, sys, time
os.environ["FONTLAB_MEMORY"] = str(2**30)
from fontlab import job
job.tie()
how, n, seen = sys.argv[1], int(sys.argv[2]), []
def refuse():
    try:
        if how == "piece":
            bytearray(2**30)
        else:
            held = []
            while True:
                held.append(bytearray(2**22 if how == "steps" else 2**28))
    except MemoryError:
        pass
for i in range(n):
    refuse()
    t, here = time.perf_counter(), job.reached()
    first = here
    while not here and time.perf_counter() - t < 0.5:
        here = job.reached()
    seen.append("first look" if first else "late" if here else "never")
print(f"port | {how}:", " ".join(f"{i + 1}={s}" for i, s in enumerate(seen)) if n < 20 else {s: seen.count(s) for s in set(seen)}, flush=True)
