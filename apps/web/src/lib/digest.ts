/**
 * A key for a text's content: its length, and 53 bits of cyrb53. The same text gives the same key here and in a worker, and it needs no secure
 * context, as `crypto.subtle` does. Not for security: two texts of one length share a key about once in 2^53, and whoever relies on it shows a
 * stale drawing, or takes a stored copy for the one its mark was kept with.
 */
export const digest = (s: string) => {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${s.length.toString(36)}.${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`
}
