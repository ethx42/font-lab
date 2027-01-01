import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { FontIR, Project } from '@lab/engine'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { fontsCss, specimenHtml, type Release } from './release'
import { renderSvg } from './render'

let root: string
let lab: ReturnType<typeof createLab>
let app: ReturnType<typeof createApp>

const req = (path: string, init?: { method?: string; json?: unknown }) =>
  app.request(path, init?.json === undefined ? { method: init?.method } : { method: init.method ?? 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.json) })

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-test-'))
  lab = createLab({ root, allowAuto: true })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})

afterAll(async () => {
  await lab.stop()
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
  test('a skin is listed, proposed, retuned and taken off; the project keeps id, seed and knobs only', async () => {
    const tool = (name: string, input: unknown) => req(`/api/tools/${name}`, { json: { projectId: 'demo', input } })
    const read = async (): Promise<Project> => (await req('/api/projects/demo')).json()
    const wear = async (input: object) => {
      const r = await (await tool('set_skin', { rationale: 'r', ...input })).json()
      expect((await req(`/api/proposals/${r.data.proposalId}/accept`, { json: {} })).status).toBe(200)
      return r.text as string
    }
    const listed = await (await tool('list_skins', {})).json()
    expect(listed.data.worn).toBe(null)
    expect(listed.data.skins.map((s: { id: string }) => s.id)).toContain('hueso')
    expect((await tool('set_skin', { id: 'nope', rationale: 'r' })).status).toBe(400)
    expect((await tool('set_skin', { id: 'cortes', knobs: { filo: 1 }, rationale: 'r' })).status).toBe(400)
    const before = await read()
    expect((await tool('set_skin', { id: 'cortes', rationale: 'r' })).status).toBe(200)
    expect((await read()).rev).toBe(before.rev)
    expect(await wear({ id: 'cortes', seed: 4, knobs: { cortes: 99 } })).toContain('no variable font')
    expect((await read()).skin).toEqual({ id: 'cortes', seed: 4, knobs: { cortes: 9 } })
    await wear({ id: 'cortes', knobs: { hueco: 20 } })
    expect((await read()).skin).toEqual({ id: 'cortes', seed: 4, knobs: { cortes: 9, hueco: 20 } })
    await wear({ id: null })
    expect('skin' in (await read())).toBe(false)
    const p = await read()
    expect((await req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, skin: { id: 'nope', seed: 0, knobs: {} } }, author: 'designer', message: 'x' } })).status).toBe(400)
  })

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

  test(
    'solve_spacing reports in dry run and proposes one proposal per chosen group, never touching the controls',
    async () => {
      const dry = await (await req('/api/tools/solve_spacing', { json: { projectId: 'demo', input: { dryRun: true } } })).json()
      expect(dry.data.proposals).toEqual([])
      expect(dry.data.groups.length).toBeGreaterThan(0)
      for (const g of dry.data.groups) for (const n of ['n', 'o', 'H', 'O', 'zero']) expect(g.edits[n]).toBeUndefined()
      expect(dry.text).toContain('Optical centring offsets')
      const first = dry.data.groups[0].id
      const r = await (await req('/api/tools/solve_spacing', { json: { projectId: 'demo', input: { groups: [first] } } })).json()
      expect(r.data.proposals).toHaveLength(1)
      expect(r.data.proposals[0].proposalId).toContain('demo~')
      expect((await req('/api/tools/solve_spacing', { json: { projectId: 'demo', input: { groups: ['nope'], dryRun: true } } })).status).toBe(400)
    },
    120_000,
  )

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
    for (const path of ['/api/projects', '/api/projects/from-piece', '/api/projects/demo/restore', '/api/projects/demo/release', '/api/projects/demo/qa', '/api/projects/demo/proposals', '/api/proposals/demo~x/accept', '/api/proposals/demo~x/reject', '/api/agent/run', '/api/agent/runs/r1/stop', '/api/tools/build_release', '/api/tools/run_qa', '/api/tools/set_meta', '/api/projects/demo/lettering/x/export', '/api/lettering-proposals/demo~Lx/accept', '/api/tools/compose_lettering', '/api/tools/reroll_letter', '/api/tools/export_lettering'])
      expect([path, (await call(path)).status]).toEqual([path, 403])
    expect((await call('/api/projects/demo/lettering/x', 'PUT', { composition: { schemaVersion: 1, name: 'x', text: 'x' } })).status).toBe(403)
    expect((await call('/api/tools/list_history', 'POST', { projectId: 'demo', input: {} })).status).toBe(200)
    expect((await call('/api/tools/list_lettering', 'POST', { projectId: 'demo', input: {} })).status).toBe(200)
    expect((await call('/api/projects/demo/lettering/render', 'POST', { composition: { schemaVersion: 1, name: 'x', text: 'ok', canvas: { width: 200, height: 100 } }, format: 'svg', fast: true })).status).toBe(200)
    expect((await call('/api/projects/demo/render.png?text=no&size=32', 'GET')).status).toBe(200)
    expect((await (await call('/api/projects/demo', 'GET')).json()).rev).toBe(p.rev)
  })
})

describe('csrf', () => {
  const send = (path: string, headers: Record<string, string>, json: unknown = {}, method = 'POST', target = app) => target.request(path, { method, headers, body: JSON.stringify(json) })
  const JSON_CT = { 'Content-Type': 'application/json' }

  test('non-GET requests need a JSON content type and an allowed (or no) Origin', async () => {
    expect((await send('/api/projects/demo/restore', { 'Content-Type': 'text/plain' }, { rev: 0 })).status).toBe(415)
    expect((await send('/api/projects/demo/restore', { 'Content-Type': 'application/x-www-form-urlencoded' }, { rev: 0 })).status).toBe(415)
    expect((await send('/api/projects', { ...JSON_CT, Origin: 'https://evil.example' }, { family: 'Evil' })).status).toBe(403)
    expect((await send('/api/projects', { ...JSON_CT, Origin: 'null' }, { family: 'Evil' })).status).toBe(403)
    expect((await (await req('/api/projects')).json()).some((x: { family: string }) => x.family === 'Evil')).toBe(false)
    const p: Project = await (await req('/api/projects/demo')).json()
    // stale rev: the request got through the middleware and the schema to the store
    expect((await send('/api/projects/demo', { 'Content-Type': 'application/json; charset=utf-8', Origin: 'http://localhost:5317' }, { project: { ...p, rev: p.rev - 1 } }, 'PUT')).status).toBe(409)
    expect((await send('/api/tools/list_history', { ...JSON_CT, Origin: 'http://127.0.0.1:5317' }, { projectId: 'demo', input: {} })).status).toBe(200)
  })

  test('the Cloudflare tunnel origin is accepted only by the read-only demo', async () => {
    const tunnel = { ...JSON_CT, Origin: 'https://some-words-here.trycloudflare.com' }
    expect((await send('/api/tools/list_history', tunnel, { projectId: 'demo', input: {} })).status).toBe(403)
    const ro = createApp(lab, { readOnly: true })
    expect((await send('/api/tools/list_history', tunnel, { projectId: 'demo', input: {} }, 'POST', ro)).status).toBe(200)
    expect((await send('/api/tools/set_meta', tunnel, { projectId: 'demo', input: { meta: { designer: 'x' }, rationale: 'x' } }, 'POST', ro)).status).toBe(403)
  })
})

describe('project schema', () => {
  test('family names are restricted on create, PUT and set_meta', async () => {
    expect((await req('/api/projects', { json: { family: '</style><script>alert(1)</script>' } })).status).toBe(400)
    expect((await req('/api/tools/set_meta', { json: { projectId: 'demo', input: { meta: { family: 'A</style>' }, rationale: 'x' } } })).status).toBe(400)
    const p: Project = await (await req('/api/projects/demo')).json()
    expect((await req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, meta: { ...p.meta, family: 'x<y' } } } })).status).toBe(400)
    expect((await req('/api/tools/set_meta', { json: { projectId: 'demo', input: { meta: { family: 'Diseño Ñandú 2.0' }, rationale: 'x' } } })).status).toBe(200)
  })

  test('PUT and preview cap axes, masters and instances and type what the release HTML prints', async () => {
    const p: Project = await (await req('/api/projects/demo')).json()
    const axes = Array.from({ length: 5 }, (_, i) => ({ tag: `ax${i}`, name: `Axis ${i}`, min: 0, default: 0, max: 1 }))
    const bad: Partial<Project>[] = [
      { axes },
      { masters: Array.from({ length: 17 }, () => p.masters[0]) },
      { instances: [{ ...p.instances[0], weightClass: '400"><script>' as unknown as number }] },
    ]
    for (const over of bad) {
      expect((await req('/api/projects/demo', { method: 'PUT', json: { project: { ...p, ...over } } })).status).toBe(400)
      expect((await req('/api/projects/demo/preview', { json: { location: 400, project: { ...p, ...over } } })).status).toBe(400)
    }
    expect((await (await req('/api/projects/demo')).json()).rev).toBe(p.rev)
  })
})

describe('rendering', () => {
  test('render.png returns a PNG', async () => {
    const res = await req('/api/projects/demo/render.png?text=noon&size=64&location=wght:550')
    expect(res.status).toBe(200)
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect([...bytes.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])
  })

  test('render.png enforces the render_specimen caps', async () => {
    const nine = Array.from({ length: 9 }, (_, i) => 300 + i * 50).join(';')
    for (const q of [`text=${'n'.repeat(401)}`, 'size=10000', 'size=abc', `locations=${nine}`, `params=${encodeURIComponent('{"weight":1e9}')}`])
      expect([q.slice(0, 20), (await req(`/api/projects/demo/render.png?${q}`)).status]).toEqual([q.slice(0, 20), 400])
  })

  test('renderSvg keeps the output within 4000×4000 px', async () => {
    const p: Project = await (await req('/api/projects/demo')).json()
    const svg = renderSvg(p, { text: Array(12).fill('Hamburgefonstiv').join('\n'), size: 320, maxWidth: 99999, rows: Array.from({ length: 8 }, (_, i) => ({ label: `r${i}`, location: { wght: 300 + i * 60 } })) })
    const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/)!.map(Number)
    expect(w).toBeLessThanOrEqual(4000)
    expect(h).toBeLessThanOrEqual(4000)
    expect(h).toBeGreaterThan(3000) // the em shrank to fit, rows were not cut
  })
})

describe('release html', () => {
  test('the family name cannot break out of the specimen <style> or the fonts.css comment', async () => {
    const p: Project = await (await req('/api/projects/demo')).json()
    const family = 'X</style><script>alert(1)</script>*/body{}'
    const ir = { family, version: '1.000', axes: p.axes, cmap: { 97: 'a' }, masters: [] } as unknown as FontIR
    const html = specimenHtml({ ...p, meta: { ...p.meta, family } }, ir)
    expect(html).not.toContain('<script')
    expect(html.match(/<\/style/gi)).toHaveLength(1) // only the real closing tag
    expect(html).toContain('"X\\3c /style\\3e ')
    expect(html).not.toMatch(/\son\w+=/) // no inline handlers: /files serves it with script-src 'none'
    const css = fontsCss(ir, [], { local: ['Arial'], sizeAdjust: 100, ascentOverride: 90, descentOverride: 20, lineGapOverride: 0, reference: 'Arial' })
    expect(css.split('\n')[0]).toBe('/* X</style><script>alert(1)</script>* /body{} 1.000 — generated by Font Lab */')
    expect(css).toContain('font-family: "X\\3c /style\\3e ')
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
    'feature code with include() is rejected with a generic message; the read-only demo ignores client features',
    async () => {
      const p: Project = await (await req('/api/projects/demo')).json()
      for (const extra of ['include(/etc/passwd);', 'feature liga { include(/etc/passwd); } liga;']) {
        const res = await req('/api/projects/demo/preview', { json: { location: 400, project: { ...p, features: { extra } } } })
        expect(res.status).toBe(400)
        const { error } = await res.json()
        expect(error).toContain('las funciones OpenType no compilan')
        expect(error).not.toMatch(/etc|root:|\.py|Traceback/)
      }
      const ro = createApp(lab, { readOnly: true })
      const res = await ro.request('/api/projects/demo/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 400, project: { ...p, features: { extra: 'include(/etc/passwd);' } } }) })
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toBe('font/ttf')
    },
    60_000,
  )

  test(
    'concurrent previews at different locations each get their own font',
    async () => {
      const p: Project = await (await req('/api/projects/demo')).json()
      const at = (wght: number) => req('/api/projects/demo/preview', { json: { location: { wght }, project: { ...p, meta: { ...p.meta, description: 'concurrency' } } } })
      // its own copyright, which no project says yet: the one it has by default names the year, and a run may go across two
      const signed = () => { const { fast } = lab, { request } = fast; fast.request = ((cmd: string, q: { ir: FontIR }, ...rest: []) => request(cmd, { ...q, ir: { ...q.ir, copyright: 'Copyright Lab Sans' } }, ...rest)) as typeof request }
      signed()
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
      expect(Buffer.from(await (await at(320)).arrayBuffer()).includes(Buffer.from('Copyright Lab Sans', 'utf16le').swap16())).toBe(true)
      await lab.stop() // fresh cache + worker: sequential compiles must match
      lab = createLab({ root })
      app = createApp(lab)
      signed()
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
      const specimen = await req(r.specimenUrl)
      expect(specimen.headers.get('content-security-policy')).toContain("script-src 'none'")
      expect(await specimen.text()).toContain('type="radio"')
      expect(new TextDecoder().decode(new Uint8Array(await served.arrayBuffer()).slice(0, 4))).toBe('wOF2')
      expect((await req('/files/demo/build/..%2F..%2Fproject.json')).status).toBe(404)
    },
    240_000,
  )

  // Proves the fix only on Bun 1.3.10: there, a file sent as a stream ends the pipe of a drawing process, and the release after a download
  // is a 500 (it waited 600 s before the lab noticed). On 1.4.5 and on 1.5.0, the version of CI, it passes without the fix too
  test(
    'a release answers after a file of another one is downloaded',
    async () => {
      await lab.store.create('Vecina', 'vecina')
      const first: Release = await (await req('/api/projects/vecina/release', { json: {} })).json()
      for (const { url } of first.files) expect((await (await req(url)).arrayBuffer()).byteLength).toBeGreaterThan(0)
      const next = await Promise.race([(async () => (await req('/api/projects/demo/release', { json: {} })).status)(), Bun.sleep(60_000).then(() => 'no answer in 60 s')])
      expect(next).toBe(200)
    },
    240_000,
  )

  test('a release file that is not there, or is a folder, is a 404; one that cannot be read is not', async () => {
    const build = join(root, 'demo', 'build'), was = disk.read
    await Bun.write(join(build, 'static', 'held.ttf'), 'x')
    expect([(await req('/files/demo/build/static/no.ttf')).status, (await req('/files/demo/build/static')).status, (await req('/files/demo/build/static/held.ttf')).status]).toEqual([404, 404, 200])
    disk.read = async (path) => { if (path.endsWith('held.ttf')) throw Object.assign(new Error('held'), { code: 'EBUSY' }); return was(path) }
    try {
      expect((await req('/files/demo/build/static/held.ttf')).status).toBe(500)
    } finally {
      disk.read = was
      await rm(join(build, 'static', 'held.ttf'))
    }
  })

  test('a release file replaced by a longer one while it is asked for comes whole', async () => {
    const path = join(root, 'demo', 'build', 'static', 'grows.ttf'), was = Bun.file
    await Bun.write(path, 'short.')
    Bun.file = ((p: string) => {
      const f = was(p), there = f.exists.bind(f)
      return Object.assign(f, String(p).endsWith('grows.ttf') && { exists: async () => { const ok = await there(); await Bun.write(path, `${'long'.repeat(100)}.`); return ok } })
    }) as never
    try {
      expect((await (await req('/files/demo/build/static/grows.ttf')).text()).endsWith('.')).toBe(true)
    } finally {
      Bun.file = was
      await rm(path)
    }
  })

  test('a release file that goes between being found and being read is a 404', async () => {
    const was = Bun.file
    // says it is there when it is not: the read that follows fails as it does for a file that has just gone
    Bun.file = ((path: string) => Object.assign(was(path), String(path).endsWith('gone.ttf') && { exists: async () => true })) as never
    try {
      expect((await req('/files/demo/build/static/gone.ttf')).status).toBe(404)
    } finally {
      Bun.file = was
    }
  })

  test('a file that is there but outside build/ is a 404, in a folder whose name starts the same too', async () => {
    const beside = join(root, 'demo', 'build-old')
    await Bun.write(join(beside, 'note.txt'), 'x')
    try {
      expect([await Bun.file(join(root, 'demo', 'project.json')).exists(), (await req('/files/demo/build/..%2Fproject.json')).status, (await req('/files/demo/build/..%2Fbuild-old%2Fnote.txt')).status]).toEqual([true, 404, 404])
    } finally {
      await rm(beside, { recursive: true })
    }
  })
})
