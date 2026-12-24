export type Metric = {
  unit: string
  /** decides a comparison; the others explain it */
  gate: boolean
  sessions: number[][]
  median: number
  p10: number
  p90: number
  cv: number
  sessionMedians: number[]
  /** largest minus smallest session median */
  spread: number
  threshold: number
  /** false: the threshold is so wide that "same" proves little */
  decisive: boolean
}

/** Smallest difference worth calling one, per unit. */
const FLOOR: Record<string, number> = { bytes: 0, requests: 0, ms: 0.2, '%': 1, count: 1 }

export const quantile = (xs: number[], q: number) => {
  const sorted = [...xs].sort((a, b) => a - b), at = (sorted.length - 1) * q, low = Math.floor(at)
  return sorted[low] + (sorted[Math.ceil(at)] - sorted[low]) * (at - low)
}
export const median = (xs: number[]) => quantile(xs, 0.5)
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const tidy = (n: number) => +n.toFixed(3)

export const RULE =
  'worse = after.median - before.median > X, with X the larger of the two baselines\' thresholds. threshold = max(2 x spread between session medians, 3 x sqrt(2) x standard error of the median within sessions, floor of the unit). Bytes and requests: X = the spread itself, 0 when they repeat exactly.'

export const summarise = (unit: string, gate: boolean, sessions: number[][]): Metric => {
  const all = sessions.flat(), sessionMedians = sessions.map(median), spread = Math.max(...sessionMedians) - Math.min(...sessionMedians)
  const m = median(all), avg = mean(all)
  const cv = avg ? Math.sqrt(mean(all.map((x) => (x - avg) ** 2))) / Math.abs(avg) : 0
  // robust deviation of a run around its own session, then the standard error of a median of that many runs
  const deviation = 1.4826 * median(sessions.flatMap((runs, i) => runs.map((x) => Math.abs(x - sessionMedians[i]))))
  const error = (1.253 * deviation) / Math.sqrt(all.length)
  const exact = unit === 'bytes' || unit === 'requests'
  const threshold = exact ? spread : Math.max(2 * spread, 3 * Math.SQRT2 * error, FLOOR[unit])
  return {
    unit, gate, sessions: sessions.map((runs) => runs.map(tidy)), median: tidy(m), p10: tidy(quantile(all, 0.1)), p90: tidy(quantile(all, 0.9)), cv: tidy(cv),
    sessionMedians: sessionMedians.map(tidy), spread: tidy(spread), threshold: tidy(threshold), decisive: threshold <= Math.max(0.2 * Math.abs(m), 5 * FLOOR[unit]),
  }
}
