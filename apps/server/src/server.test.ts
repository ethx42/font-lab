import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Project } from '@lab/engine'
import { createApp } from './app'
import { createLab } from './lab'
import type { Release } from './release'

let root: string
let lab: ReturnType<typeof createLab>
let app: ReturnType<typeof createApp>

const req = (path: string, init?: { method?: string; json?: unknown }) =>
  app.request(path, init?.json === undefined ? { method: init?.method } : { method: init.method ?? 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.json) })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-test-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})

afterAll(async () => {
  lab.stop()
  await rm(root, { recursive: true, force: true })
})

describe('store', () => {
  test('optimistic rev: save bumps rev, stale rev is 409, history records author', async () => {
    const p: Project = await (await req('/api/projects/demo')).json()
    expect(p.rev).toBe(0)
    const ok = await req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, meta: { ...p.meta, designer: 'Ana' } }, author: 'designer', message: 'Set designer' } })
    expect(ok.status).toBe(200)
    expect((await ok.json()).rev).toBe(1)
    const stale = await req('/api/projects/demo', { method: 'PUT', json: { project: p, author: 'designer', message: 'stale' } })
    expect(stale.status).toBe(409)
    expect((await stale.json()).rev).toBe(1)
    const history = await (await req('/api/projects/demo/history')).json()
    expect(history.map((h: { rev: number }) => h.rev)).toEqual([1, 0])
    expect(history[0]).toMatchObject({ author: 'designer', message: 'Set designer' })
  })

  test('restore creates a new rev with the old content', async () => {
    const r = await req('/api/projects/demo/restore', { json: { rev: 0 } })
    const p: Project = await r.json()
    expect(p.rev).toBe(2)
    expect(p.meta.designer).toBe('')
  })

  test('concurrent saves on the same rev: exactly one wins', async () => {
    const p: Project = await (await req('/api/projects/demo')).json()
    const results = await Promise.all([1, 2, 3].map((i) => req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, meta: { ...p.meta, description: `v${i}` } }, author: 'designer', message: `race ${i}` } })))
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409])
  })
})

describe('proposals', () => {
  test('accept applies the patch as a new rev authored by the agent', async () => {
    const before: Project = await (await req('/api/projects/demo')).json()
    const created = await req('/api/projects/demo/proposals', {
      json: { author: 'agent:explorer', title: 'Heavier regular', rationale: 'Stems looked thin at 16px', patch: { masters: [{ id: 'regular', params: { weight: 100, terminal: 'round' } }], kerning: { manual: { 'H O': -12 } } } },
    })
    expect(created.status).toBe(201)
    const prop = await created.json()
    expect(prop.status).toBe('open')
    const res = await req(`/api/proposals/${prop.id}/accept`, { json: {} })
    expect(res.status).toBe(200)
    const { project, proposal } = await res.json()
    expect(proposal.status).toBe('accepted')
    expect(project.rev).toBe(before.rev + 1)
    expect(project.masters.find((m: { id: string }) => m.id === 'regular').params.weight).toBe(100)
    // discrete params are family-wide
    expect(project.masters.every((m: { params: { terminal: string } }) => m.params.terminal === 'round')).toBe(true)
    expect(project.kerning.manual['H O']).toBe(-12)
    const [last] = await (await req('/api/projects/demo/history')).json()
    expect(last).toMatchObject({ rev: project.rev, author: 'agent:explorer', message: 'Heavier regular' })
    expect((await req(`/api/proposals/${prop.id}/accept`, { json: {} })).status).toBe(409)
  })

  test('mutating tools propose by default and apply in auto mode', async () => {
    const proposed = await (await req('/api/tools/set_meta', { json: { projectId: 'demo', input: { meta: { designer: 'Lab' }, rationale: 'credit' } } })).json()
    expect(proposed.data.proposalId).toContain('demo~')
    const applied = await (await req('/api/tools/set_meta', { json: { projectId: 'demo', mode: 'auto', author: 'agent:engineer', input: { meta: { designer: 'Lab' }, rationale: 'credit' } } })).json()
    expect(applied.data.rev).toBeGreaterThan(0)
    expect((await req('/api/tools/set_meta', { json: { projectId: 'demo', input: { meta: { vendor: 'TOOLONG' } } } })).status).toBe(400)
  })

  test('propose_params warns about params the library ignores', async () => {
    const r = await (await req('/api/tools/propose_params', { json: { projectId: 'demo', input: { master: 'regular', params: { stencil: 20, weight: 90 }, rationale: 'probe' } } })).json()
    expect(r.data.ignored).toEqual(['stencil'])
    expect(r.text).toContain('stencil (No aplica a esta biblioteca)')
  })
})

describe('read-only mode', () => {
  test('mutations are 403, reads, render and read-only tools still work', async () => {
    const ro = createApp(lab, { readOnly: true })
    const call = (path: string, method = 'POST', json: unknown = {}) => ro.request(path, method === 'GET' ? {} : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
    const p: Project = await (await call('/api/projects/demo', 'GET')).json()
    expect((await (await call('/api/health', 'GET')).json()).readOnly).toBe(true)
    const put = await call('/api/projects/demo', 'PUT', { project: p, author: 'designer', message: 'x' })
    expect(put.status).toBe(403)
    expect((await put.json()).error).toContain('Solo lectura')
    for (const path of ['/api/projects', '/api/projects/demo/restore', '/api/projects/demo/release', '/api/projects/demo/qa', '/api/projects/demo/proposals', '/api/proposals/demo~x/accept', '/api/proposals/demo~x/reject', '/api/agent/run', '/api/agent/runs/r1/stop', '/api/tools/build_release', '/api/tools/run_qa', '/api/tools/set_meta'])
      expect([path, (await call(path)).status]).toEqual([path, 403])
    expect((await call('/api/tools/list_history', 'POST', { projectId: 'demo', input: {} })).status).toBe(200)
    expect((await call('/api/projects/demo/render.png?text=no&size=32', 'GET')).status).toBe(200)
    expect((await (await call('/api/projects/demo', 'GET')).json()).rev).toBe(p.rev)
  })
})

describe('rendering', () => {
  test('render.png returns a PNG', async () => {
    const res = await req('/api/projects/demo/render.png?text=noon&size=64&location=wght:550')
    expect(res.status).toBe(200)
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])
  })
})

describe('python worker', () => {
  test(
    'preview returns TrueType bytes (0x00010000) and caches by content',
    async () => {
      const res = await req('/api/projects/demo/preview', { json: { location: { wght: 550 } } })
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toBe('font/ttf')
      const bytes = new Uint8Array(await res.arrayBuffer())
      expect([...bytes.slice(0, 4)]).toEqual([0x00, 0x01, 0x00, 0x00])
      const again = await req('/api/projects/demo/preview', { json: { location: 550 } })
      expect(again.headers.get('x-preview-cache')).toBe('hit')
    },
    60_000,
  )

  test(
    'concurrent previews at different locations each get their own font',
    async () => {
      const p: Project = await (await req('/api/projects/demo')).json()
      const at = (wght: number) => req('/api/projects/demo/preview', { json: { location: { wght }, project: { ...p, meta: { ...p.meta, description: 'concurrency' } } } })
      // hash with head timestamps/checksums zeroed (fontTools stamps the compile time)
      const bytes = async (r: Response) => {
        const v = new DataView(await r.arrayBuffer())
        for (let i = 0; i < v.getUint16(4); i++) {
          const rec = 12 + 16 * i
          if (v.getUint32(rec) !== 0x68656164) continue
          const off = v.getUint32(rec + 8)
          v.setUint32(rec + 4, 0)
          v.setUint32(off + 8, 0)
          for (let k = 20; k < 36; k += 4) v.setUint32(off + k, 0)
        }
        return Bun.hash(v.buffer)
      }
      const parallel = await Promise.all([320, 480, 640, 780].map(async (w) => bytes(await at(w))))
      expect(new Set(parallel).size).toBe(4)
      lab.stop() // fresh cache + worker: sequential compiles must match
      lab = createLab({ root })
      app = createApp(lab)
      for (const [i, w] of [320, 480, 640, 780].entries()) expect(await bytes(await at(w))).toBe(parallel[i])
    },
    60_000,
  )

  test(
    'release writes static, variable, subset, css and specimen files',
    async () => {
      const res = await req('/api/projects/demo/release', { json: {} })
      expect(res.status).toBe(200)
      const r: Release = await res.json()
      const kinds = new Set(r.files.map((f) => f.kind))
      for (const k of ['ttf', 'woff2', 'woff2-subset', 'variable-ttf', 'variable-woff2', 'css', 'html']) expect(kinds.has(k)).toBe(true)
      for (const f of r.files) expect(await Bun.file(join(root, 'demo', 'build', f.name)).exists()).toBe(true)
      expect(r.css).toContain('font-display: swap')
      expect(r.css).toContain('font-weight: 300 800')
      expect(r.css).toMatch(/size-adjust: [\d.]+%/)
      const variable = r.files.find((f) => f.kind === 'variable-woff2')!
      expect(variable.url).toContain('%5Bwght%5D')
      const served = await req(variable.url)
      expect(served.status).toBe(200)
      expect(new TextDecoder().decode(new Uint8Array(await served.arrayBuffer()).slice(0, 4))).toBe('wOF2')
      expect((await req('/files/demo/build/..%2F..%2Fproject.json')).status).toBe(404)
    },
    240_000,
  )
})
