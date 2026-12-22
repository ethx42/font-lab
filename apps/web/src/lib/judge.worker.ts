/// <reference lib="webworker" />
// The judge and the lab checks, off the main thread: a comparison takes about half a second, and seconds in a grown family.
import '@lab/lettering/src/libraries'
import { judge, readFont, runChecks, type Check, type Finding, type Project, type Reading } from '@lab/engine'

type State = { key: string; project: Project }
export type JudgeJob = { job: 'compare'; before: State; after: State } | { job: 'checks'; project: Project }
export type JudgeReply = { findings: Finding[] } | { checks: Check[] } | { error: string }

/** The last states read: the one compared against stays, and the next edit is drawn from the one before it. */
const readings = new Map<string, Reading>()
const read = ({ key, project }: State): Reading => {
  const hit = readings.get(key)
  const r = hit ?? readFont(project, [...readings.values()].filter((x) => x.project.id === project.id).at(-1))
  readings.delete(key)
  readings.set(key, r)
  if (readings.size > 4) readings.delete(readings.keys().next().value!)
  return r
}

self.onmessage = ({ data }: MessageEvent<JudgeJob>) => {
  try {
    if (data.job === 'checks') return self.postMessage({ checks: runChecks(data.project) } satisfies JudgeReply)
    const before = read(data.before)
    self.postMessage({ findings: judge(before, read(data.after)) } satisfies JudgeReply)
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) } satisfies JudgeReply)
  }
}
