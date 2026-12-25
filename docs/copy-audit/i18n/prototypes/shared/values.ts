/** Arguments of the calls, out of the bundler's sight so nothing is folded at build time. */
const text: Record<string, string> = { family: 'Lab Sans', name: 'Lab Sans', why: 'Failed to fetch', charset: 'latin-core', letters: 'ß→ẞ ŉ→N', master: 'Black', letter: 'g', where: 'wght 550' }
let n = 0
export const S = (name: string) => text[name] ?? name
export const N = () => (n = (n + 7) % 5000)
