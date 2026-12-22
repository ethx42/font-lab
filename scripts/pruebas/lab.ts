/** A throwaway lab for the trial typefaces: the real API and tools over a temporary folder. It never touches `projects/`. */
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import type { Project } from '@lab/engine'
import { createApp } from '../../apps/server/src/app'
import { createLab } from '../../apps/server/src/lab'

type Reply = { text: string; data?: { proposalId?: string }; images?: { data: string }[] }
type Qa = { ots: { pass: boolean }[]; fontbakery: { error?: string; counts: Record<string, number>; issues?: { id: string; status: string }[] }[] }

/** Why a release is not good enough; empty when it is. A checker that did not run is a failure too. */
export const faults = ({ ots, fontbakery }: Qa): string[] => [
  ...(ots.length ? ots.flatMap((o) => (o.pass ? [] : ['OTS'])) : ['OTS did not run']),
  ...(fontbakery.length ? fontbakery : [{ counts: {} } as Qa['fontbakery'][number]]).flatMap((g) => (g.error || !g.counts.PASS ? [`Font Bakery did not run: ${g.error ?? 'no results'}`] : (g.issues ?? []).filter((i) => ['FAIL', 'ERROR', 'FATAL'].includes(i.status)).map((i) => i.id))),
]

export const openTrial = async (name: string) => {
  const dir = Bun.argv[2] ? resolve(Bun.argv[2], name) : await mkdtemp(join(tmpdir(), `fontlab-${name}-`)), sheets = join(dir, 'laminas')
  if (existsSync(join(dir, 'projects'))) throw new Error(`${dir} already holds a trial: give another folder`)
  console.log(`${name}: ${dir}`)
  await mkdir(sheets, { recursive: true })
  const lab = createLab({ root: join(dir, 'projects') }), app = createApp(lab)
  const call = async <T>(method: string, path: string, json?: unknown): Promise<T> => {
    const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) }), body = await r.json()
    if (!r.ok) throw new Error(`${method} ${path}: ${(body as { error?: string }).error}`)
    return body as T
  }
  const tool = (projectId: string, tool: string, input: object) => call<Reply>('POST', `/api/tools/${tool}`, { projectId, input })
  return {
    dir,
    create: (family: string, start: string, brief: object) => call<Project>('POST', '/api/projects', { family, start, brief }),
    italic: (id: string) => call<Project>('POST', `/api/projects/${id}/italic`, {}),
    project: (id: string) => call<Project>('GET', `/api/projects/${id}`),
    tool,
    /** Propose with a tool and accept it, as the designer would: this lab has no other. */
    apply: async (id: string, name: string, input: object) => {
      const { data, text } = await tool(id, name, { rationale: 'Tipografía de prueba', ...input })
      if (!data?.proposalId) throw new Error(`${name}: ${text}`)
      const { project: { rev } } = await call<{ project: Project }>('POST', `/api/proposals/${data.proposalId}/accept`, {})
      // nobody goes back here, and hundreds of whole copies of a drawn typeface take over a gigabyte
      await rm(join(dir, 'projects', id, 'history', `${rev}.json`), { force: true })
    },
    sheet: async (id: string, file: string, input: object) => {
      const { images } = await tool(id, 'render_specimen', input)
      await Bun.write(join(sheets, `${file}.png`), Buffer.from(images![0].data, 'base64'))
    },
    /** Release and QA; throws unless both checkers ran and found nothing to fail. */
    finish: async (id: string) => {
      const release = await call<{ files: { name: string }[] }>('POST', `/api/projects/${id}/release`, {}), qa = await call<Qa>('POST', `/api/projects/${id}/qa`, {})
      const passed = qa.ots.filter((o) => o.pass).length, bad = faults(qa)
      console.log(`${id}: ${release.files.length} files, OTS ${passed}/${qa.ots.length}, Font Bakery ${JSON.stringify(qa.fontbakery.map((g) => g.counts))}`)
      if (bad.length) throw new Error(`QA: ${bad.join(', ')}`)
    },
    close: () => lab.stop(),
  }
}
