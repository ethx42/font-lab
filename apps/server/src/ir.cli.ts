// Draws off the server, in a process of its own: a family takes seconds, and a runaway drawing can only be stopped by ending its
// process (in Bun a Worker that is looping goes on after `terminate`). Same protocol as the Python worker: one JSON per line.
import '@lab/lettering/src/libraries'
import { checksChange, completeFrom, judge, previewIR, projectToIR, readFont, releaseIR, runChecks, solveSpacing, type Project, type SpacingOpts } from '@lab/engine'
import { type RenderOpts, drawPng } from './render'

export type DrawJobs = {
  ir: { project: Project }
  release: { project: Project }
  kerned: { project: Project }
  preview: { project: Project; location: Record<string, number> }
  complete: { project: Project }
  png: { project: Project; opts: RenderOpts }
  checks: { project: Project }
  compare: { before: Project; after: Project }
  spacing: { project: Project; opts: SpacingOpts }
}
const jobs: { [K in keyof DrawJobs]: (p: DrawJobs[K]) => unknown } = {
  ir: ({ project }) => projectToIR(project),
  release: ({ project }) => releaseIR(project),
  kerned: ({ project }) => !!projectToIR(project).masters[0].kerning?.length,
  preview: ({ project, location }) => previewIR(project, location),
  complete: ({ project }) => completeFrom(project),
  checks: ({ project }) => runChecks(project),
  compare: ({ before, after }) => { const from = readFont(before); return { findings: judge(from, readFont(after, from)), checks: checksChange(runChecks(before), runChecks(after)) } },
  spacing: ({ project, opts }) => solveSpacing(project, opts),
  png: async ({ project, opts }) => Buffer.from(await drawPng(project, opts)).toString('base64'),
}

const answer = async (line: string) => {
  const { id, cmd, payload } = JSON.parse(line) as { id: number; cmd: keyof DrawJobs; payload: never }
  const reply = await Promise.resolve().then(() => jobs[cmd](payload)).then((result) => ({ id, ok: true, result }), (e) => ({ id, ok: false, error: e instanceof Error ? e.message : String(e), trace: e?.stack }))
  await Bun.write(Bun.stdout, JSON.stringify(reply) + '\n')
}

const dec = new TextDecoder()
let parts: string[] = []
for await (const chunk of Bun.stdin.stream()) {
  const [first, ...rest] = dec.decode(chunk, { stream: true }).split('\n')
  parts.push(first)
  for (const next of rest) {
    const line = parts.join('')
    parts = [next]
    if (line.trim()) await answer(line)
  }
}
