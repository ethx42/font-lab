/** Made the first time it is asked for. */
export const once = <T>(make: () => T) => {
  let v: { is: T } | undefined
  return () => (v ??= { is: make() }).is
}
/** Forgets everything when it is full. */
export const memo = <T>(size: number, make: (k: string) => T) => {
  const seen = new Map<string, T>()
  return (k: string): T => {
    if (seen.size >= size && !seen.has(k)) seen.clear()
    if (!seen.has(k)) seen.set(k, make(k))
    return seen.get(k)!
  }
}
