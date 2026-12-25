/** What the walk itself puts in the labs. All of it starts with «Walk» or is listed here, so the reconciliation knows it as data. */
export const FAILURE = 'Walk failure'
export const WORDS = ['Walk', 'OFL-1.1', 'NaN', 'WALK', 'WALL', 'Wall', 'Hamburgo', 'walk goal', 'Walk rationale', 'Walk designer', 'walk note', '¬¬¬', 'Wa☂⚓', '☂⚓', 'Art director', 'QA auditor', 'zzzz', 'zzzz.ss01', '1a', 'f_¬', 'walk', 'WALK', 'walk: no room', '漢字 Walk', 'Walk 漢', 'x'.repeat(60)]
/** A stem with a slab: closed, five commands, on every master. */
export const block = (stem: number, height = 520) => `M80 0L${80 + stem} 0L${80 + stem} ${height}L80 ${height}Z`
export const outline = (masters: { id: string }[], stems = [50, 90, 150]) => ({ kind: 'outline', masters: Object.fromEntries(masters.map((m, i) => [m.id, { d: block(stems[i] ?? 90), adv: 160 + (stems[i] ?? 90) }])) })
