"""Temporary: how often, and how soon, the message of the job object arrives."""
import os, sys, time
os.environ["FONTLAB_MEMORY"] = str(2**30)
from fontlab import job
job.tie()
n, misses, waits, extra = int(sys.argv[1]), 0, [], 0
for i in range(n):
    try:
        bytearray(2**30)
        print("made?")
    except MemoryError:
        pass
    t = time.perf_counter()
    here = job.reached()
    if not here:
        misses += 1
        while not here and time.perf_counter() - t < 5:
            here = job.reached()
    waits.append(time.perf_counter() - t if here else None)
    while job.reached():
        extra += 1
late = [w for w in waits if w is not None]
print(f"port | {n} refusals, {misses} without the message at the first look, {waits.count(None)} never in 5 s, {extra} more messages, the slowest look {max(late, default=0) * 1000:.3f} ms")
