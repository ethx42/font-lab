const swap = (ch: string) => { const up = ch.toUpperCase(); return up === ch ? ch.toLowerCase() : up }

/** Splits the characters a release leaves out: those typed with their drawn other case, as the server maps them, and those it lacks. */
export const leftOut = (missing: string[]) => {
  const gone = new Set(missing)
  // only true pairs answer: ı goes up to I, but I comes down to i
  const twin = (ch: string) => { const o = swap(ch); return o !== ch && [...o].length === 1 && swap(o) === ch && !gone.has(o) ? o : null }
  return { twins: missing.flatMap((ch) => { const o = twin(ch); return o ? [[ch, o] as const] : [] }), none: missing.filter((ch) => !twin(ch)) }
}
