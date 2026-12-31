/** One of several that must all run: what it throws is told, and stops none of the others. Never for what saves: work that is not being saved must not look as if it were. */
export const attempt = <T>(run: () => T): T | undefined => {
  try { return run() } catch (err) { console.error('[font-lab]', err) }
}
