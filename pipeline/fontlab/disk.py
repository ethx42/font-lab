"""Which operation on the disk failed: only whoever does it knows, and the system's error does not say."""

from __future__ import annotations

import errno
from contextlib import contextmanager


@contextmanager
def disk(op: str, path):
    """`op`: "writing" or "reading"."""
    try:
        yield
    except OSError as e:
        e.disk = (op, str(path))
        raise


def failed(e: Exception) -> dict | None:
    """As data, for the server."""
    if not hasattr(e, "disk") or e.errno not in errno.errorcode:
        return None
    op, path = e.disk
    return {"op": op, "code": errno.errorcode[e.errno], "path": path}
