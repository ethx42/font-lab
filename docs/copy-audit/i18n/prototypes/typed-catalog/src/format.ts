import type { Message } from './types'

/** Turns a message into text in one language. Knows neither React nor the DOM: the browser, a worker, the server and the tests share it. */
export const formatter = (locale: string, messages: Readonly<Record<string, Message>>) => {
  const rules = new Intl.PluralRules(locale), numbers = new Intl.NumberFormat(locale), parsed = new Map<string, string[]>()
  // odd parts are names
  const parts = (s: string) => parsed.get(s) ?? (parsed.set(s, s.split(/\{(\w+)(?::number)?\}/)), parsed.get(s)!)
  const fill = (s: string, vars: Record<string, string | number>) => {
    const p = parts(s)
    let out = p[0]
    for (let i = 1; i < p.length; i += 2) {
      const v = vars[p[i]]
      out += (typeof v === 'number' ? numbers.format(v) : v) + p[i + 1]
    }
    return out
  }
  return (key: string, vars?: Record<string, string | number>): string => {
    const m = messages[key]
    if (typeof m === 'string') return vars ? fill(m, vars) : m
    if ('by' in m) return fill(m.of[vars![m.by as string]], vars!)
    return fill(m[rules.select(vars!.count as number)] ?? m.other, vars!)
  }
}
