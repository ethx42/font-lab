/** Skyline (calt) and chained stems (ss01): one table drives the .fea and the TS layout used for proofs. */

export const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const ACCENTED: [name: string, ch: string, base: string, mark: 'acute' | 'dieresis' | 'tilde'][] = [
  ['Aacute', 'Á', 'A', 'acute'], ['Eacute', 'É', 'E', 'acute'], ['Iacute', 'Í', 'I', 'acute'], ['Oacute', 'Ó', 'O', 'acute'],
  ['Uacute', 'Ú', 'U', 'acute'], ['Udieresis', 'Ü', 'U', 'dieresis'], ['Ntilde', 'Ñ', 'N', 'tilde'],
]
/** Letters that take part in the skyline (uppercase names; lowercase code points get their own defs). */
export const SKY = [...ABC, ...ACCENTED.map((a) => a[0])]
export const ALTS = [1, 2, 3] as const
export const lc = (n: string) => n[0].toLowerCase() + n.slice(1)
export const altName = (n: string, k: number) => (k ? `${n}.h${k}` : n)

const baseOf = (n: string) => ACCENTED.find((a) => a[0] === n)?.[2] ?? n
/** Pseudo-random but deterministic rhythm: each letter belongs to one of three groups. */
export const group = (n: string) => ABC.indexOf(baseOf(n)) % 3
/** Height state of a letter after a letter in state `prev` (null = word start). Never repeats the previous state. */
export const nextState = (prev: number | null, g: number) => (prev === null ? g : (prev + g + 1) % 4)

/** Stem sharing classes (uppercase base names). R = full-height right stem, L = full-height left stem, T* = arms that touch a stem. */
export const JOIN = {
  R: ['A', 'H', 'M', 'N', 'Aacute', 'Ntilde'],
  L: ['A', 'B', 'D', 'E', 'F', 'H', 'K', 'L', 'M', 'N', 'P', 'R', 'Aacute', 'Eacute', 'Ntilde'],
  RT: ['L', 'T'],
  LT: ['T'],
}

const every = (ns: string[]) => ns.flatMap((n) => [n, lc(n), ...ALTS.map((k) => altName(n, k))])
const cls = (name: string, ns: string[]) => `@${name} = [${ns.join(' ')}];`

export type JoinValues = { stem: number; touch: number }

export const cubiertaFea = (join: JoinValues) => {
  const groups = [0, 1, 2].map((g) => SKY.filter((n) => group(n) === g))
  const defs = [
    ...groups.flatMap((ns, g) => [cls(`UC${g}`, ns), cls(`LC${g}`, ns.map(lc)), ...ALTS.map((k) => cls(`H${k}_${g}`, ns.map((n) => altName(n, k))))]),
    cls('S0', [...SKY, ...SKY.map(lc)]),
    ...ALTS.map((k) => cls(`S${k}`, SKY.map((n) => altName(n, k)))),
  ]
  const to = (ctx: string, g: number, k: number) =>
    k === 0
      ? [`  ignore sub ${ctx}@UC${g}';`, `  ignore sub ${ctx}@LC${g}';`]
      : [`  sub ${ctx}@UC${g}' by @H${k}_${g};`, `  sub ${ctx}@LC${g}' by @H${k}_${g};`]
  const chain = [0, 1, 2].flatMap((g) => [0, 1, 2, 3].flatMap((prev) => to(`@S${prev} `, g, nextState(prev, g))))
  const start = [0, 1, 2].flatMap((g) => (nextState(null, g) ? to('', g, nextState(null, g)) : []))
  return [
    ...defs,
    cls('JR', every(JOIN.R)), cls('JL', every(JOIN.L)), cls('JRT', every(JOIN.RT)), cls('JLT', every(JOIN.LT)),
    '',
    '# skyline: every letter takes a height state from the (already substituted) letter before it',
    'lookup SKYLINE {', ...chain, ...start, '} SKYLINE;',
    '',
    'feature calt {', '  lookup SKYLINE;', '} calt;',
    '',
    '# encadenado: neighbours share one stem (or an arm runs into the next stem)',
    'feature ss01 {',
    '  featureNames { name "Encadenado"; };',
    `  pos @JR @JL ${-join.stem};`,
    `  pos @JR @JLT ${-join.touch};`,
    `  pos @JRT @JL ${-join.touch};`,
    '} ss01;',
  ].join('\n')
}

const upperOf = (name: string) => {
  const n = name.replace(/\.h\d$/, '')
  return SKY.find((s) => s === n || lc(s) === n) ?? null
}

export type Placed = { name: string; x: number }

/** Same rules as the .fea, for SVG proofs: map text to glyph names, run the skyline and the stem sharing. */
export const layout = (text: string, cmap: Map<number, string>, advance: (name: string) => number, join: JoinValues, opts: { calt?: boolean; ss01?: boolean } = {}) => {
  const { calt = true, ss01 = false } = opts
  let prev: number | null = null
  const names = [...text].map((ch) => {
    const n = cmap.get(ch.codePointAt(0)!) ?? 'space'
    const up = upperOf(n)
    if (!calt || !up) return (prev = null), n
    const k = nextState(prev, group(up))
    prev = k
    return k ? altName(up, k) : n
  })
  const has = (set: string[], n: string) => {
    const up = upperOf(n)
    return !!up && set.includes(up)
  }
  let x = 0
  return names.map((name, i): Placed => {
    const at = x
    const nx = names[i + 1]
    const kern = !ss01 || !nx ? 0 : has(JOIN.R, name) && has(JOIN.L, nx) ? -join.stem : (has(JOIN.R, name) && has(JOIN.LT, nx)) || (has(JOIN.RT, name) && has(JOIN.L, nx)) ? -join.touch : 0
    x += advance(name) + kern
    return { name, x: at }
  })
}
