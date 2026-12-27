# LA. What an agent is told is true, and a call is done once

Findings F3, F7, F8 and N4 of the MCP review, in five pull requests. Second round: revised after `break-LA.md`; every finding there is taken in. N6 was only checked (at the end).

| PR | Finding | Guarantee | Kind | Depends on | What a client can notice |
| --- | --- | --- | --- | --- | --- |
| **LA0** | the double sending, found on the way | One tool call is one request to the lab | **Internal**: may be merged once green | nothing (`main`, `ec07bf2`) | No text changes. A lost answer that Bun hid by sending the call again now shows as today's "not reachable" error: one proposal and an error, where there were two proposals and no error |
| **LAa** | N4 | What a tool says it leaves on the disk is what it leaves | **Waits** | LA0 (its test fixture) | A harness may ask for permission before `build_release`, `run_qa` and `export_lettering`, and need not treat a proposal as destructive |
| **LAb** | F8 | An agent sees every proposal, and which are out of date | **Waits** | LAa, and **L1a** (`l1a-piece-undo`, #37) | `list_proposals` and `get_project` count the proposals for pieces; four descriptions say more; more text in the answer of a proposal |
| **LAc** | F3, and the sentence of F7 | A long call is waited for; a lost answer is not called "the lab is off" | **Waits** | LAb (its sentence sends agents to `list_proposals`) | No limit at 300 s; progress notices for who asks; new error texts; one more line of instructions |
| **LAd** | F7 | A call sent again is done once, while the lab runs | **Waits** | LAc | A lost answer arrives by itself; a call made again after giving up begins with a word; two new headers in the API |

No screen of the dashboard changes. The four that wait do so because the words that agents read, and the moments a harness asks for permission, are not "internal" beyond doubt.

**Order:** LA0, LAa, (L1a), LAb, LAc, LAd. **Way back:** in reverse. LAd alone can be taken out and leaves a system that is truthful but does not retry.

**Patches.** For each PR `LAx-r2-tests.patch`, `LAx-r2-change.patch`, and `LAx-r2-audit.patch` where there are rows (LAb, LAc, LAd): the decisions files only. One commit each, in that order, and a fourth with the generated files, which are never carried in a patch: `git add -A`, then `bun scripts/copy-audit/extract.ts`, then `bun scripts/copy-audit/agent-surface.ts`. (Without the `git add`, new files are not seen and give false orphans.)

**Bases.** LA0 and LAa are for `main` (`ec07bf2`) and apply as they are on L1a too. LAb, LAc and LAd are built on L1a (`c9b2110`, which contains `ec07bf2`). LAb's PR is opened against that branch, or after it merges.

**Results** (Bun 1.3.10). Applied one after another on a clean `ec07bf2` (LA0, LAa) and on a clean `c9b2110` (all five): at each step both `tsc` clean, `extract.ts --strict` with 0 rows without a decision and 0 orphans, and every test file of `apps/mcp` passing (39 tests at the end), with `calls.test.ts` (8) from LAd. On the five together: `server` 25, `lettering` 43, `drawing` 41, `limits` 31, `agent` 3, `agent-chat` 7 and `new-skin` 6 tests, all passing. Lines broken one at a time: 35, all caught (`la-r2-mutations.txt`).

## What changed after the attack

| Finding | What was done |
| --- | --- |
| 1 (blocker) an old answer for a project that changed | LAd: a refusal that was owed is not given back, the call is made anew. An owed 5xx carries the word. A build is given back only if the first is still at work, or the typeface **and its companion** are at the revision it was built from. The word names the revision |
| 2 progress went backwards | LAc: one count for each tool call, on `performance.now()`, told only when it grows |
| 3 "up to date" when it was not | LAb depends on L1a |
| 4 "propose again" said of other people's proposals | LAb: the sentence says what to do with your own and with somebody else's; the same in `AGENTS.md` |
| 5 ten broken lines that no test saw | One test each; then 35 broken, 35 caught (`la-r2-mutations.txt`) |
| 6 a promise that is false against a lab from before | LAd: the cancelled call is remembered also without a run; the same call is answered once with the sentence of LAc and not sent. The line of the instructions promises nothing |
| 7 the lab known to be off was not said | LAd: one sentence more |
| 8 a slow health answer counted as silence | LAc: each check has the length of `silence`, one at a time, and only `status < 500` is life |
| 9 "not saved yet" of a piece taken away | LAb: "the piece is not there now", outside "Out of date" |
| 10 long lists | LAb: notes first; the last three ids "and N more" |
| 11 keys in the demo, and the walk over all of them | LAd: no key memory when read-only; a second map with only the answers kept |
| 12 the body read before its limit; the key held the host | LAd: refused by `Content-Length` first, 16 MB; the key is bound to method, path and query |
| 13, 14, 15 | `agent-surface.*` is a step of each PR; bases and conflicts said again; going on after a cancel said as the choice it is |

Found by me in this round, reading the texts again: a build whose answer was lost said "the lab knows this call and does not do it twice", which is no longer so once a build may be done anew; and "which makes them anew" is not so when it joins the first. Both now say "Its files may be half made: call it again to have them whole."

## Documentation checked

- **Progress**, MCP specification 2026-07-28, "Progress Flow", read again through Context7: *"The `progress` value **MUST** increase with each notification, even if the total is unknown."* Hence one count per call: with one per request, `list_starts` told 5, 10, 5, 5, 5, 10.
- **Cancellation**, same version: a server that receives it SHOULD stop, and MAY ignore it when the request cannot be cancelled. **Going on is a choice here**, and what `main` does: a release cannot be stopped halfway yet (L2d). It has a cost to know: in `auto`, a change that the person stopped is still made.
- **Tool annotations:** `destructiveHint` is true when absent and counts only when `readOnlyHint` is false.
- **MCP TypeScript SDK** 2.6.0: `ctx.mcpReq._meta.progressToken`, `.notify`, `.signal`. A client gives up after 60 s unless set otherwise, and progress does not restart that limit unless it asks (`resetTimeoutOnProgress`). So the default client still gives up on a release at 60 s; LAd is what makes the next call useful.
- **Tasks** (`io.modelcontextprotocol/tasks`) is the protocol's own way for long jobs: an optional extension, experimental in the SDK, and it needs a client that has it. Not used now. When it is, it goes inside `createLabClient` and `call`; the tools do not change.
- **State across requests** (2026-07-28): it should be referenced by something the client passes. Recognising "the same call" by its content departs from that, as the active project already does. It is one more reason to keep it narrow: once, only for a call whose answer was never given.
- **Bun `fetch`:** `timeout` is an idle limit, 5 minutes by default; `false` turns it off.

---

# LA0. One call, one request

**Goal.** A call whose answer is lost is not made twice behind everybody's back.

**The defect, reproduced.** Bun's `fetch` sends a request again by itself when a connection used before is closed by the other side. Requests that the server receives:

| | POST | GET |
| --- | --- | --- |
| 1.3.10 (the version CI uses) | **2** | 2 |
| 1.4.5 | 1 | **2** |
| either, `keepalive: false` | 1 | 1 |

On `main` with 1.3.10, one `set_brief` whose answer is cut leaves **two** proposals.

**Scope.** `keepalive: false` in the two places where the MCP server calls the lab. Nothing else: the limit of 300 s stays until LAc.

**On a newer Bun.** With 1.4.5 the first test (a change) passes without the fix, and the second (a read) still fails without it. So the pair fails first on both. The comment in the test says it.

**Cost.** Through the MCP server, medians of 400 `list_history`: 1.75 ms on `main`, 1.80 ms with LA0. Of 40 `set_brief`: 3.35 and 3.18 ms. Within the noise of a loaded machine.

**Files.** `apps/mcp/src/mcp.fixture.ts`, `apps/mcp/src/resend.test.ts`, `apps/mcp/src/index.ts`; and the generated ones.

**Write this test first.** `mcp.fixture.ts` starts the real MCP server over stdio, a lab with a folder of its own, and a gate between them that spoils an answer after the lab did the work.

`apps/mcp/src/mcp.fixture.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/mcp.fixture.ts
@@ -0,0 +1,101 @@
+/** The MCP server as a harness starts it, over stdio, on a lab with a projects folder of its own. */
+import { mkdtemp, rm } from 'node:fs/promises'
+import { tmpdir } from 'node:os'
+import { join, resolve } from 'node:path'
+import { createApp } from '../../server/src/app'
+import { createLab } from '../../server/src/lab'
+
+const REPO = resolve(import.meta.dir, '../../..')
+
+export const startLab = async (opts: { root?: string; port?: number } = {}) => {
+  const root = opts.root ?? (await mkdtemp(join(tmpdir(), 'fontlab-mcp-')))
+  const lab = createLab({ root }), server = Bun.serve({ port: opts.port ?? 0, hostname: '127.0.0.1', idleTimeout: 0, fetch: createApp(lab).fetch })
+  if (!(await lab.store.list()).length) await lab.store.create('Lab Sans', 'demo')
+  const stop = async () => {
+    lab.stop()
+    await server.stop(true)
+  }
+  return { root, port: server.port!, url: `http://127.0.0.1:${server.port}`, store: lab.store, stop, remove: () => rm(root, { recursive: true, force: true }) }
+}
+
+export type Answer = { text: string; isError: boolean; images: number }
+export type Message = { id?: number; method?: string; params?: any; result?: any; error?: { message: string } }
+
+export const startMcp = async (url: string, env: Record<string, string> = {}) => {
+  const proc = Bun.spawn([process.execPath, `--cwd=${REPO}`, '--no-env-file', join(REPO, 'apps/mcp/src/index.ts')], {
+    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', FONTLAB_URL: url, FONTLAB_AUTHOR: 'agent:test', ...env }, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit',
+  })
+  const waiting = new Map<number, (m: Message) => void>(), notices: Message[] = []
+  void (async () => {
+    let out = ''
+    for await (const chunk of proc.stdout.pipeThrough(new TextDecoderStream())) {
+      out += chunk
+      for (let end = out.indexOf('\n'); end >= 0; end = out.indexOf('\n')) {
+        const m = JSON.parse(out.slice(0, end)) as Message
+        out = out.slice(end + 1)
+        if (m.id !== undefined && waiting.has(m.id)) waiting.get(m.id)!(m), waiting.delete(m.id)
+        else notices.push(m)
+      }
+    }
+  })()
+  let last = 0
+  const send = (message: object) => {
+    proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
+    proc.stdin.flush()
+  }
+  const request = (method: string, params: object = {}) => {
+    const { promise, resolve } = Promise.withResolvers<Message>(), id = ++last
+    waiting.set(id, resolve)
+    send({ id, method, params })
+    return promise
+  }
+  const { result: hello } = await request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '0' } })
+  send({ method: 'notifications/initialized' })
+  const call = async (name: string, args: object = {}, meta?: object): Promise<Answer> => {
+    const { result, error } = await request('tools/call', { name, arguments: args, ...(meta && { _meta: meta }) })
+    const content: { type: string; text?: string }[] = result?.content ?? []
+    return { text: error?.message ?? content.flatMap((c) => c.text ?? []).join('\n'), isError: !!error || !!result.isError, images: content.filter((c) => c.type === 'image').length }
+  }
+  return {
+    instructions: hello.instructions as string, notices, call, send, lastId: () => last,
+    tools: async () => (await request('tools/list')).result.tools as { name: string; description: string; annotations: Record<string, boolean> }[],
+    stop: async () => {
+      proc.kill()
+      await proc.exited
+    },
+  }
+}
+
+/** What stands between the MCP server and the lab, and what it does with an answer of the lab (never of its health): `cut` closes without it, `half` in the middle of it, `page` puts its own error page in its place. */
+export type Fault = 'none' | 'cut' | 'half' | 'page'
+export const startGate = (to: string) => {
+  const gate = { fault: 'none' as Fault, times: Infinity, delay: 0, /** requests received, but for the health of the lab */ sent: 0, url: '', stop: () => server.stop(true) }
+  const server = Bun.listen<{ got: Buffer }>({
+    hostname: '127.0.0.1', port: 0,
+    socket: {
+      open: (s) => void (s.data = { got: Buffer.alloc(0) }),
+      data: async (s, chunk) => {
+        s.data.got = Buffer.concat([s.data.got, chunk])
+        const end = s.data.got.indexOf('\r\n\r\n'), head = s.data.got.subarray(0, Math.max(end, 0)).toString(), size = Number(head.match(/^content-length: (\d+)/im)?.[1] ?? 0)
+        if (end < 0 || s.data.got.length < end + 4 + size) return
+        const [method, path] = head.split(' '), body = s.data.got.subarray(end + 4, end + 4 + size)
+        s.data.got = Buffer.alloc(0)
+        const headers = Object.fromEntries(head.split('\r\n').slice(1).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]).filter(([k]) => !/^(host|connection|content-length|accept-encoding)$/i.test(k)))
+        const isCall = path !== '/api/health'
+        if (isCall) gate.sent++
+        const r = await fetch(`${to}${path}`, { method, headers, keepalive: false, ...(size > 0 && { body: new Uint8Array(body) }) }).catch(() => null)
+        if (!r) return void s.end()
+        const bytes = Buffer.from(await r.arrayBuffer()), fault = isCall && gate.times > 0 ? gate.fault : 'none'
+        if (isCall) await Bun.sleep(gate.delay)
+        if (fault !== 'none') gate.times--
+        if (fault === 'cut') return void s.end()
+        const page = Buffer.from('<h1>Bad gateway</h1>'), out = fault === 'page' ? page : bytes
+        const extra = [...r.headers].filter(([k]) => /^(x-|content-type)/i.test(k)).map(([k, v]) => `${k}: ${fault === 'page' && k === 'content-type' ? 'text/html' : v}\r\n`).join('')
+        s.write(Buffer.concat([Buffer.from(`HTTP/1.1 ${fault === 'page' ? 502 : r.status} -\r\n${extra}content-length: ${out.length}\r\nconnection: keep-alive\r\n\r\n`), fault === 'half' ? out.subarray(0, out.length >> 1) : out]))
+        if (fault === 'half') s.end()
+      },
+    },
+  })
+  gate.url = `http://127.0.0.1:${server.port}`
+  return gate
+}
````

`apps/mcp/src/resend.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/resend.test.ts
@@ -0,0 +1,31 @@
+import { afterAll, beforeAll, expect, test } from 'bun:test'
+import { startGate, startLab, startMcp } from './mcp.fixture'
+
+let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Awaited<ReturnType<typeof startMcp>>
+beforeAll(async () => {
+  lab = await startLab()
+  gate = startGate(lab.url)
+  mcp = await startMcp(gate.url)
+})
+afterAll(async () => {
+  await mcp.stop()
+  gate.stop()
+  await lab.stop()
+  await lab.remove()
+})
+
+// When the lab closes a connection that was used before, Bun's fetch sends the request again by itself. Bun 1.3.10 (CI) does it to a POST and to a GET;
+// 1.4.5 only to a GET, so there the first test passes without the fix and the second still fails
+test('a change whose answer is lost is made once', async () => {
+  await mcp.call('get_project')
+  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
+  await mcp.call('set_brief', { brief: { purpose: 'signs' }, rationale: 'test' })
+  expect({ proposals: (await lab.store.proposals('demo')).length, requests: gate.sent }).toEqual({ proposals: 1, requests: 1 })
+}, 30_000)
+test('a read whose answer is lost is asked for once', async () => {
+  gate.fault = 'none'
+  await mcp.call('list_projects')
+  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
+  await mcp.call('list_projects')
+  expect(gate.sent).toBe(1)
+}, 30_000)
````

On `main` (`la0-r2-failing.txt`):

```
-   "proposals": 1,        +   "proposals": 2,
-   "requests": 1,         +   "requests": 2,
(fail) a change whose answer is lost is made once
Expected: 1   Received: 2
(fail) a read whose answer is lost is asked for once
```

**The change.**

`apps/mcp/src/index.ts`:

````diff
--- a/apps/mcp/src/index.ts
+++ b/apps/mcp/src/index.ts
@@ -42,8 +42,11 @@ const INSTRUCTIONS = `Font Lab: a parametric type design lab. The designer keeps
 const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], isError })
 const OFFLINE = `Font Lab server is not reachable at ${BASE}. Start it from the lab repo root with \`bun run dev\` (or \`bun run server\`).`
 
+// a connection of its own for each request: on one used before, Bun's fetch sends the request again by itself when the lab closes it, and a change is made twice
+const ONCE = { keepalive: false } as const
+
 const api = async <T>(path: string, init?: RequestInit): Promise<{ ok: true; body: T } | { ok: false; error: string }> => {
-  const res = await fetch(`${BASE}${path}`, init).catch(() => null)
+  const res = await fetch(`${BASE}${path}`, { ...init, ...ONCE }).catch(() => null)
   if (!res) return { ok: false, error: OFFLINE }
   const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as T & { error?: string }
   return res.ok ? { ok: true, body } : { ok: false, error: body.error ?? `HTTP ${res.status}` }
@@ -63,7 +66,7 @@ const call = async (name: string, projectId: string, input: unknown) => {
 
 /** A PNG of the lab as base64, or null when it could not be drawn. */
 const image = async (path: string) => {
-  const res = await fetch(`${BASE}${path}`).catch(() => null)
+  const res = await fetch(`${BASE}${path}`, ONCE).catch(() => null)
   const bytes = res?.ok ? await res.arrayBuffer().catch(() => null) : null
   return bytes && Buffer.from(bytes).toString('base64')
 }
````

**Rows.** None.

**Tasks by model.** Test and change from the two patches: Sonnet. Both `tsc`, `--strict`, the test on 1.3.10 and on a newer Bun: Haiku. Review: an Opus that did not write it.

**Risk and way back.** Until LAc and LAd, an agent that reads "not reachable" may repeat a change that was made. That was so before for every answer lost on a new connection; it is now so for all of them. It is the honest state: one call, one change. Way back: revert.

**Kind.** Internal.

---

# LAa. A tool that writes files says so

**Goal.** A harness that asks before a tool that writes, asks before every one of them.

**The defect (N4), reproduced.** `readOnlyHint` came from `!spec.mutating`, and `mutating` means "changes the design". `build_release`, `run_qa` and `export_lettering` do not change the design and do write files. The API knew it, in a second list kept by hand. And a tool that proposes said nothing of `destructiveHint`, whose default is true.

**Scope.** `builds: true` in the registry for those three; one rule, `effectOf(spec, mode)` (`reads`, `adds`, `replaces`), from which follow the hints and the list of the read-only demo. The hand-kept list goes: the derived one is equal.

| Tools | `readOnlyHint` | `destructiveHint` in propose | in auto |
| --- | --- | --- | --- |
| Those that read, `list_projects`, `use_project`, `list_starts` | true | not sent | not sent |
| `build_release`, `run_qa`, `export_lettering` | **false** (was true) | **true** | **true** |
| Those that change the design | false | **false** (was absent: true) | **true** (was absent: true) |
| `draw_glyph`, `add_glyph`, `complete_alphabet` | false | **false** | **false**: they always propose |
| `create_project` | false | false | false |

**Not in scope.** `idempotentHint`. `use_project`: open question 1.

**Files.** `apps/mcp/src/hints.test.ts`, `AGENTS.md`, `apps/mcp/src/index.ts`, `apps/server/src/app.ts`, `apps/server/src/lettering/specs.ts`, `apps/server/src/specs.ts`; and the generated ones.

**Write this test first.** It calls every tool that says it only reads and compares every file of the lab before and after. A new tool that says it reads and has no line in `CALLS` fails by its name. It would not catch a new *mutating* tool that overwrites something in `propose`.

`apps/mcp/src/hints.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/hints.test.ts
@@ -0,0 +1,59 @@
+import { afterAll, beforeAll, expect, test } from 'bun:test'
+import { startLab, startMcp } from './mcp.fixture'
+
+let lab: Awaited<ReturnType<typeof startLab>>
+const servers: Awaited<ReturnType<typeof startMcp>>[] = []
+const connect = async (env?: Record<string, string>) => {
+  const mcp = await startMcp(lab.url, env)
+  servers.push(mcp)
+  return mcp
+}
+beforeAll(async () => {
+  lab = await startLab()
+})
+afterAll(async () => {
+  await Promise.all(servers.map((s) => s.stop()))
+  await lab.stop()
+  await lab.remove()
+})
+
+/** Every file of the lab with its content. */
+const disk = async () => {
+  const files = [...new Bun.Glob('**/*').scanSync({ cwd: lab.root, dot: true })].sort()
+  return Object.fromEntries(await Promise.all(files.map(async (f) => [f, Bun.hash(await Bun.file(`${lab.root}/${f}`).bytes()).toString(16)])))
+}
+
+/** One call per tool that does not change the design. A new one needs its line here: without it the test below names it. */
+const CALLS: Record<string, object> = {
+  list_projects: {}, use_project: { project: 'demo' }, list_starts: { draw: ['neutra'] },
+  get_project: {}, list_skins: {}, generate_variations: { n: 2 }, get_outline: { glyph: 'n' }, render_specimen: { text: 'nn' }, run_checks: {}, list_history: {}, list_proposals: {},
+  list_lettering: {}, list_commissions: {}, render_lettering: { name: 'nasqa' },
+  export_lettering: { name: 'nasqa' }, build_release: {},
+}
+/** It takes minutes, and writes its report beside the release. */
+const NOT_CALLED = ['run_qa']
+
+test('a tool says it only reads when it leaves every file as it was, and only then', async () => {
+  const mcp = await connect(), auto = await connect({ FONTLAB_MODE: 'auto' })
+  expect((await auto.call('compose_lettering', { name: 'nasqa', patch: { text: 'ns' } })).isError).toBe(false)
+  const tools = await mcp.tools(), says: Record<string, boolean> = {}, does: Record<string, boolean> = {}
+  for (const { name, annotations } of tools.filter((t) => t.annotations.readOnlyHint || t.name in CALLS)) {
+    if (NOT_CALLED.includes(name)) continue
+    expect(CALLS, `${name} needs a call in CALLS`).toHaveProperty(name)
+    const before = await disk(), r = await mcp.call(name, CALLS[name])
+    expect([name, r.isError, r.isError && r.text]).toEqual([name, false, false])
+    says[name] = annotations.readOnlyHint
+    does[name] = Bun.deepEquals(before, await disk())
+  }
+  expect(says).toEqual(does)
+  expect(tools.find((t) => t.name === 'run_qa')!.annotations.readOnlyHint).toBe(false)
+}, 120_000)
+
+test('a proposal adds and a build replaces; in auto mode a change replaces too, unless it draws', async () => {
+  const said = async (mode: string) => Object.fromEntries((await (await connect({ FONTLAB_MODE: mode })).tools()).filter((t) => !t.annotations.readOnlyHint).map((t) => [t.name, t.annotations.destructiveHint]))
+  const propose = await said('propose'), auto = await said('auto')
+  const where = (hints: Record<string, boolean>, destructive: boolean) => Object.keys(hints).filter((k) => hints[k] === destructive).sort()
+  expect(where(propose, true)).toEqual(['build_release', 'export_lettering', 'run_qa'])
+  expect(where(auto, false)).toEqual(['add_glyph', 'complete_alphabet', 'create_project', 'draw_glyph'])
+  expect(Object.keys(auto).sort()).toEqual(Object.keys(propose).sort())
+}, 30_000)
````

Without the change (`laa-r2-failing.txt`): the first says that `build_release` and `export_lettering` claim to read; the second, that nothing claims to replace.

**The change.**

`AGENTS.md`:

````diff
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -91,7 +91,7 @@ Each pull request says how it meets these, with evidence, or says plainly what i
 - Stack: Bun workspaces + TypeScript (`packages/engine`, `apps/server`, `apps/mcp`, `apps/web`) and a Python pipeline in `pipeline/` (uv, fontTools).
 - Checks before you call work done: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `bun run test` (every test file in parallel; `bun run test <path filter> --jobs=N` narrows it).
 - CI: ubuntu and windows must be green to merge a pull request; macOS runs the same steps on every merge to main. If macOS is red on main, fix it before anything else is merged; "not acquired by Runner" means GitHub had no machine, so rerun it later.
-- The tool contracts live in `apps/server/src/specs.ts` (lettering: `apps/server/src/lettering/specs.ts`) and are shared by the HTTP API, the in-app agent and the MCP server. Change them there, once.
+- The tool contracts live in `apps/server/src/specs.ts` (lettering: `apps/server/src/lettering/specs.ts`) and are shared by the HTTP API, the in-app agent and the MCP server. Change them there, once. `mutating`, `gated` and `builds` say what a call leaves on the disk: the hints a harness reads before it asks for permission, and what the read-only demo lets through, both follow from them (`effectOf`).
 - A new lettering species is its own module plus one entry in `packages/lettering/src/species/index.ts` (how it draws, its forms, its knobs, how it breeds) and one in `species/manifest.ts` (its `source` and document section). A new finish is its kind in `FinishSchema`, an entry in `finishes.ts` and a painter in `render.ts` and `pdf.ts`; TypeScript lists what is missing. Then describe either in `apps/server/src/lettering/specs.ts` for the agents.
 - A species that can be a typeface also registers a glyph library with the engine (`registerLibrary`, see `packages/lettering/src/liquid/library.ts`). The project stores knobs and a seed; `POST /api/projects/from-piece` creates it once the fitness report passes, and Release refuses a family that owes characters. Anything that draws such a project must import it, the drawing process included (`apps/server/src/ir.cli.ts`). `packages/lettering/src/libraries.ts` imports them all. A skin (`registerSkin`, `packages/lettering/src/skins`) is the lighter way in: a finish over any library that the project stores as id, seed and knobs; mark it `static` when its structure changes with the weight. Osario (`packages/lettering/src/osario`) is a library with no pieces behind it: it dresses the engine's skeletons as pierced bone, its knobs are the DNA's own, and it is one of the starting points.
 - What a change makes better or worse has one source, `packages/engine/src/judge.ts`: the Criadero (`verdict`), the dashboard and `run_checks` (`judge`) read the same exam and limits, and the sentences are written there. It compares shapes: say "se parecen más", never that a font reads better. Move a threshold only after `bun scripts/juez.ts` (small random changes; hardly any should raise a notice) and a look at its sheets.
````

`apps/mcp/src/index.ts`:

````diff
--- a/apps/mcp/src/index.ts
+++ b/apps/mcp/src/index.ts
@@ -10,7 +10,7 @@ import { McpServer } from '@modelcontextprotocol/server'
 import { serveStdio } from '@modelcontextprotocol/server/stdio'
 import { isLoopback, readDotenv } from '../../server/src/config'
 import { LETTERING_TOOL_SPECS } from '../../server/src/lettering/specs'
-import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, z, type ToolResult, type ToolSpec } from '../../server/src/specs'
+import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, effectOf, hintsOf, z, type ToolResult, type ToolSpec } from '../../server/src/specs'
 
 const REPO = resolve(import.meta.dir, '../../..')
 const dotenv = await readDotenv(join(REPO, '.env'))
@@ -79,7 +79,7 @@ const build = () => {
 
   server.registerTool(
     'list_projects',
-    { description: 'List the lab projects (id, family, revision) and mark the active one.', inputSchema: z.object({}), annotations: { readOnlyHint: true, openWorldHint: false } },
+    { description: 'List the lab projects (id, family, revision) and mark the active one.', inputSchema: z.object({}), annotations: hintsOf('reads') },
     async () => {
       const r = await api<Summary[]>('/api/projects')
       if (!r.ok) return text(r.error, true)
@@ -92,7 +92,7 @@ const build = () => {
     {
       description: 'Make a project the active one for the rest of this session (tools without "project" target it). Does not edit any file.',
       inputSchema: z.object({ project: z.string().min(1).describe('Project id from list_projects') }),
-      annotations: { readOnlyHint: true, openWorldHint: false },
+      annotations: hintsOf('reads'),
     },
     async ({ project }: { project: string }) => {
       const r = await api<{ id: string; rev: number; library?: string; meta: { family: string }; masters: { id: string }[]; axes: { tag: string; min: number; max: number }[] }>(`/api/projects/${encodeURIComponent(project)}`)
@@ -111,7 +111,7 @@ const build = () => {
     {
       description: 'List the starting points for a new typeface (id, use, library, axes), from text faces to experimental ones. Pass up to four ids in "draw" to see them set in your text before choosing. Creates nothing.',
       inputSchema: z.object({ draw: z.array(z.string()).max(4).default([]), text: z.string().max(60).optional().describe('Text to draw, e.g. the name the typeface is for') }),
-      annotations: { readOnlyHint: true, openWorldHint: false },
+      annotations: hintsOf('reads'),
     },
     async ({ draw, text: sample }: { draw: string[]; text?: string }) => {
       const r = await api<Start[]>('/api/starts')
@@ -130,7 +130,7 @@ const build = () => {
     {
       description: 'Create a new typeface project from a starting point and make it the active one. Existing projects are never touched: a taken name gets a new id. Only when the designer asked for a new typeface.',
       inputSchema: z.object({ family: z.string().min(1).describe('Family name'), start: z.string().describe('Starting point id from list_starts'), brief: BriefPatch.optional().describe('What it is for, in the designer\'s words') }),
-      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
+      annotations: hintsOf('adds'),
     },
     async (input: { family: string; start: string; brief?: unknown }) => {
       const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, author: AUTHOR }) })
@@ -147,7 +147,7 @@ const build = () => {
         description: spec.mutating ? `${spec.description} (${spec.gated ? 'always a proposal for the designer' : MODE === 'auto' ? 'applies immediately' : 'creates a proposal for the designer'})` : spec.description,
         // loose: an older client may still send `projectId`
         inputSchema: spec.input.extend({ project: z.string().optional().describe('Project id (default: the active project; see list_projects / use_project)') }).loose(),
-        annotations: { readOnlyHint: !spec.mutating, openWorldHint: false },
+        annotations: hintsOf(effectOf(spec, MODE)),
       },
       async (args: Record<string, unknown>) => {
         const { project, projectId, ...input } = args
````

`apps/server/src/app.ts`:

````diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -10,11 +10,12 @@ import { HttpError, badRequest, notFound, readOnly as readOnlyError } from './er
 import type { Lab } from './lab'
 import { STARTS, fitness, fromPiece, startOf } from '@lab/lettering'
 import { mountLettering } from './lettering/routes'
+import { LETTERING_TOOL_SPECS } from './lettering/specs'
 import { checkComposition, letteringOf } from './lettering/store'
 import { checkProject } from './gate'
 import { parseLocation } from './preview'
 import { renderPng } from './ir'
-import { BriefPatch, Family, ProposalPatchSchema } from './specs'
+import { BriefPatch, Family, ProposalPatchSchema, TOOL_SPECS, effectOf, type ToolSpec } from './specs'
 import { validId } from './store'
 import { runTool, specimen, toolList, type Mode } from './tools'
 
@@ -33,7 +34,7 @@ const parseJsonParam = (raw: string | undefined, what: string) => {
 
 /** Read-only mode allow-list (deny by default): POSTs that only compute, and tools that neither write the project nor the build dir. */
 const READ_ONLY_POST = /^\/api\/projects\/[^/]+\/(preview|lettering\/render)$/
-const READ_ONLY_TOOLS = new Set(['get_project', 'get_outline', 'render_specimen', 'generate_variations', 'run_checks', 'list_history', 'list_proposals', 'list_skins', 'list_lettering', 'list_commissions', 'render_lettering'])
+const READ_ONLY_TOOLS = new Set(Object.entries<ToolSpec>({ ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }).filter(([, spec]) => effectOf(spec) === 'reads').map(([name]) => name))
 /** Release files (specimen.html embeds the family name) are served same-origin with the dashboard: no script at all. */
 const FILES_CSP = "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'none'; base-uri 'none'"
 const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
````

`apps/server/src/lettering/specs.ts`:

````diff
--- a/apps/server/src/lettering/specs.ts
+++ b/apps/server/src/lettering/specs.ts
@@ -73,6 +73,7 @@ export const LETTERING_TOOL_SPECS = {
       width: z.int().min(200).max(4000).optional().describe('Raster width (default: canvas width)'),
     }),
     mutating: false,
+    builds: true,
   },
 } as const
````

`apps/server/src/specs.ts`:

````diff
--- a/apps/server/src/specs.ts
+++ b/apps/server/src/specs.ts
@@ -137,8 +137,18 @@ export const DRAWING_ADVICE = [
   'Look at the image of every proposal beside n o H O, on every master, read what the proof marks, and propose a corrected one until it holds. Say which proposal replaces which.',
 ]
 
-/** `gated`: it draws, so it only ever proposes, whatever the mode. */
-export type ToolSpec = { description: string; input: z.ZodObject; mutating: boolean; gated?: boolean }
+/**
+ * `mutating`: it changes the design, as a proposal or, in auto mode, at once. `gated`: it draws, so it only ever proposes, whatever the mode.
+ * `builds`: it leaves the design alone and writes files in the project's build folder, over the ones it left there before.
+ */
+export type ToolSpec = { description: string; input: z.ZodObject; mutating: boolean; gated?: boolean; builds?: boolean }
+
+/** What a call leaves on the disk: nothing; something beside what there was (a proposal, a typeface); or something in the place of what there was (a revision in auto mode, the files of a build). */
+export type Effect = 'reads' | 'adds' | 'replaces'
+export const effectOf = ({ mutating, gated, builds }: Pick<ToolSpec, 'mutating' | 'gated' | 'builds'>, mode: 'propose' | 'auto' = 'propose'): Effect =>
+  builds ? 'replaces' : !mutating ? 'reads' : mode === 'auto' && !gated ? 'replaces' : 'adds'
+/** The same, as the hints a harness reads to decide whether to ask before a call. */
+export const hintsOf = (effect: Effect) => ({ readOnlyHint: effect === 'reads', ...(effect !== 'reads' && { destructiveHint: effect === 'replaces' }), openWorldHint: false })
 
 const drawn = {
   masters: z.record(MasterId, z.object({ d: PathData.min(1), adv: within(L.advance).describe('Advance width') })).optional()
@@ -285,11 +295,13 @@ export const TOOL_SPECS = {
     description: 'Compile the release: static TTF + WOFF2 per master, variable TTF/WOFF2, latin subsets, fonts.css (@font-face + metric-matched fallback) and specimen.html. An empty canvas releases only what is drawn and lists what is missing. An upright and its italic (two linked projects) go out together as one family.',
     input: z.object({}),
     mutating: false,
+    builds: true,
   },
   run_qa: {
     description: 'OpenType Sanitizer (browsers) + Font Bakery universal on the release binaries (builds first if there is no release of the current revision). Slow (minutes).',
     input: z.object({}),
     mutating: false,
+    builds: true,
   },
   list_history: {
     description: 'Revision history (newest first): rev, author, message, time.',
````

**Rows.** None: no text for agents changes, so there is no audit patch.

**Tasks by model.** From the patches: Sonnet. Hints of the 32 tools before and after, both modes, against the table above, and the standard checks: Haiku. Review (does any tool that says it reads write outside the projects folder?): Opus.

**Risk and way back.** Whoever let "read-only" tools run without asking is now asked before a release, the checks and an export. That is the point, and what can surprise. `run_qa` is not called by the test (minutes): only its hint is held. Way back: revert, after the ones on top.

**Kind.** Waits.

---

# LAb. Agents see the proposals for lettering pieces

**Goal.** An agent can list the proposals for a piece, know which are out of date, look at one, and not believe that two of them add up.

**The defect (F8), reproduced.** After `compose_lettering` made one, `list_proposals` answers "No proposals.", and `render_specimen` with its id answers "not found". No text says that a proposal holds the whole piece.

**Why it needs L1a.** "Out of date" compares the revision a proposal was made on with the one the piece has. On `main` the first is read *after* the drawing, so a save in between is not seen, and an agent would be told that a stale proposal is current. L1a takes it from the piece that was drawn.

**Decision: `list_proposals` grows; no new tool.** A harness with a cached list gets it without doing anything, and "No proposals." stops being false. The agents of the lab have that tool and no `render_lettering`, so the description says "MCP only". The lines of the typeface are the same as before. What follows from a proposal holding the whole piece is said once, **before** the list, because the text of an agent of the lab may be cut at the end.

```
Out of date: the piece has been saved since the revision that proposal was made on. …
demo~L1a2b3c4d [open] agent:test: Style chaos · lettering piece "nasqa", made on rev 1, now at rev 2: out of date
```

**Not in scope.** What accepting an old one does (L1a). The panel (PR 38 of the plan). Which change another agent's proposal held: no tool says it, and the sentence no longer supposes that one does.

**Files.** `apps/mcp/src/lettering-proposals.test.ts`, `AGENTS.md`, `apps/server/src/lettering/specs.ts`, `apps/server/src/lettering/store.ts`, `apps/server/src/lettering/tools.ts`, `apps/server/src/specs.ts`, `apps/server/src/tools.ts`, `docs/copy-audit/decisions/server.json`; and the generated ones.

**Write this test first.**

`apps/mcp/src/lettering-proposals.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/lettering-proposals.test.ts
@@ -0,0 +1,100 @@
+import { afterAll, beforeAll, expect, test } from 'bun:test'
+import { rm } from 'node:fs/promises'
+import { join } from 'node:path'
+import { newComposition } from '@lab/lettering'
+import { startLab, startMcp } from './mcp.fixture'
+
+let lab: Awaited<ReturnType<typeof startLab>>, mcp: Awaited<ReturnType<typeof startMcp>>
+const post = async (path: string, method = 'POST', json: object = {}) => (await fetch(`${lab.url}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })).status
+const compose = async (style: object, more: object = {}, name = 'nasqa') => {
+  const r = await mcp.call('compose_lettering', { name, patch: { style, ...more }, title: `Style ${Object.keys(style)}` })
+  return { ...r, id: r.text.match(/demo~L\w+/)![0] }
+}
+/** The designer saves the piece by hand. */
+const save = async (style: object) => {
+  const piece = await (await fetch(`${lab.url}/api/projects/demo/lettering/nasqa`)).json()
+  expect(await post('/api/projects/demo/lettering/nasqa', 'PUT', { composition: { ...piece, style: { ...piece.style, ...style } } })).toBe(200)
+}
+beforeAll(async () => {
+  lab = await startLab()
+  mcp = await startMcp(lab.url)
+})
+afterAll(async () => {
+  await mcp.stop()
+  await lab.stop()
+  await lab.remove()
+})
+
+test('an agent sees the proposals for a piece, which are out of date, and looks at one', async () => {
+  expect((await mcp.call('list_proposals')).text).toBe('No proposals.')
+  const born = await compose({ grow: 0.2 }, { text: 'ns' }), line = `${born.id} [open] agent:test: Style grow · lettering piece "nasqa", made as a new piece, not saved yet`
+  expect((await mcp.call('list_proposals')).text).toBe(line)
+  expect((await mcp.call('list_proposals', { status: 'accepted' })).text).toBe('No proposals.')
+  expect(JSON.parse((await mcp.call('get_project')).text)).toMatchObject({ openProposals: 0, openLetteringProposals: 1 })
+  expect(await post(`/api/lettering-proposals/${born.id}/accept`)).toBe(200)
+
+  const { id } = await compose({ chaos: 0.4 })
+  expect((await mcp.call('list_proposals', { status: 'open' })).text).toBe(`${id} [open] agent:test: Style chaos · lettering piece "nasqa", made on rev 1, now at rev 1`)
+  await save({ drip: 0.8 })
+  const [note, stale] = (await mcp.call('list_proposals', { status: 'open' })).text.split('\n')
+  expect(stale).toBe(`${id} [open] agent:test: Style chaos · lettering piece "nasqa", made on rev 1, now at rev 2: out of date`)
+  expect(note).toMatch(/^Out of date: .*accepting it would undo what was saved since\. If it is yours, propose the change again and say which one it replaces; if not, tell the designer\.$/)
+
+  expect(await mcp.call('render_lettering', { proposalId: id })).toMatchObject({ isError: false, images: 1 })
+  // the way an agent looks at the others: the refusal says how to look at this one
+  for (const wrong of ['render_specimen', 'run_checks']) expect(await mcp.call(wrong, { proposalId: id })).toEqual({ isError: true, images: 0, text: `[project demo] proposal ${id} is for the lettering piece "nasqa": look at it with render_lettering {"proposalId": "${id}"}` })
+  expect(await post(`/api/lettering-proposals/${id}/reject`)).toBe(200)
+}, 60_000)
+
+test('two proposals for one piece: each answer and the list say that they do not add up', async () => {
+  const one = await compose({ chaos: 0.41 }, { text: 'si' }, 'siempre'), two = await compose({ grow: 0.99 }, { text: 'si' }, 'siempre')
+  expect(one.text).not.toContain('Also open')
+  expect(two.text).toContain(`Also open for this piece: ${one.id}. This one does not include their changes`)
+  const list = (await mcp.call('list_proposals', { status: 'open' })).text
+  expect(list).toContain('Several open for the same piece (siempre)')
+  expect(list).not.toContain(': out of date')
+  expect(await post(`/api/lettering-proposals/${one.id}/accept`)).toBe(200)
+  expect((await mcp.call('list_proposals', { status: 'open' })).text).toMatch(/^Out of date: .*\ndemo~L\w+ \[open\] .*made as a new piece, now at rev 1: out of date$/)
+}, 60_000)
+
+test('an answer names three of the others and counts the rest', async () => {
+  const ids: string[] = []
+  for (const chaos of [0.1, 0.2, 0.3, 0.4]) ids.push((await compose({ chaos }, { text: 'no' }, 'corta')).id)
+  expect((await compose({ chaos: 0.5 }, { text: 'no' }, 'corta')).text).toContain(`Also open for this piece: ${ids.slice(1).join(', ')} and 1 more. This`)
+}, 60_000)
+
+test('one made on another revision than the piece has is out of date, whichever is newer, and does not count as one more to choose from', async () => {
+  const path = join(lab.root, 'demo/lettering/vieja.json'), open = async () => (await mcp.call('list_proposals', { status: 'open' })).text.split('\n').filter((l) => l.includes('"vieja"') || l.includes('(')), piece = newComposition('vieja', 'ns')
+  await compose({ chaos: 0.1 }, { text: 'ns' }, 'vieja')
+  await Bun.write(path, JSON.stringify({ ...piece, rev: 5 }))
+  const { id } = await compose({ chaos: 0.2 }, {}, 'vieja')
+  expect((await mcp.call('list_proposals', { status: 'open' })).text).not.toMatch(/Several open .*vieja/)
+  // an older file put back by hand
+  await Bun.write(path, JSON.stringify({ ...piece, rev: 2 }))
+  expect((await open()).find((l) => l.startsWith(id))).toEndWith('made on rev 5, now at rev 2: out of date')
+  await Bun.write(path, '{"broken"')
+  expect((await open()).find((l) => l.startsWith(id))).toEndWith('made on rev 5')
+}, 60_000)
+
+test('a piece that somebody took away is not called unsaved, nor saved since', async () => {
+  const own = await startLab(), alone = await startMcp(own.url)
+  try {
+    const path = join(own.root, 'demo/lettering/ida.json')
+    await alone.call('compose_lettering', { name: 'ida', patch: { text: 'ns' }, title: 'Uno' })
+    await Bun.write(path, JSON.stringify({ ...newComposition('ida', 'ns'), rev: 3 }))
+    await alone.call('compose_lettering', { name: 'ida', patch: { style: { chaos: 0.2 } }, title: 'Dos' })
+    await rm(path)
+    const [one, two, ...rest] = (await alone.call('list_proposals')).text.split('\n')
+    expect([one, two, rest]).toEqual([expect.stringMatching(/Uno · lettering piece "ida", made as a new piece, not saved yet$/), expect.stringMatching(/Dos · lettering piece "ida", made on rev 3, the piece is not there now$/), []])
+  } finally {
+    await alone.stop()
+    await own.stop()
+    await own.remove()
+  }
+}, 60_000)
+
+test('the tools that propose on a piece say that a proposal holds all of it', async () => {
+  const tools = await mcp.tools(), about = (name: string) => tools.find((t) => t.name === name)!.description
+  for (const name of ['compose_lettering', 'reroll_letter']) expect(about(name)).toMatch(/holds the whole piece/)
+  expect(about('list_proposals')).toMatch(/lettering pieces/)
+})
````

Without the change all 6 fail (`lab-r2-failing.txt`): `Received: "No proposals."`, and answers that do not name the other open proposals.

**The change.**

`AGENTS.md`:

````diff
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -61,6 +61,7 @@ One-off compositions (logotypes, titles such as "nasqa") stored per project in `
 
 - MCP only (not in in-app agent roles): `list_lettering`, `list_commissions` (characters pieces asked for and nobody drew), `compose_lettering`, `reroll_letter`, `render_lettering`, `export_lettering`.
 - `compose_lettering {name, patch}` merges the patch per section (`{"style": {"grow": 0.8}}` keeps the other style knobs); a new composition needs `patch.text`. Like font tools, it creates a lettering proposal unless the mode is `auto`, and returns a preview image: look at it before the next change, and judge against the brief and `propuestas/analisis-espina.md` §8.
+- A lettering proposal holds the whole piece, so proposals for one piece do not add up: put every change in one patch, or say which proposal the new one replaces. `list_proposals` lists them too, with the revision each was made on and the one the piece has now; accepting one that is out of date would undo what was saved since, so propose yours again, and tell the designer about anybody else's. Look at one with `render_lettering {"proposalId": "…"}`.
 - `reroll_letter {name, index}` re-seeds one letter; only its connections to neighbours change. Use it to fix a single weak form instead of changing the global seed. `letters[i].grow` / `letters[i].web` give one organic letter its own growth and web budget (loosen a crowded letter without thinning the rest).
 - Never write SVG paths or composition files by hand; the composition model carries knobs and seeds, never geometry. Caps: text ≤ 40, canvas ≤ 4000 px, a point budget per composition and a time budget per render.
````

`apps/server/src/lettering/specs.ts`:

````diff
--- a/apps/server/src/lettering/specs.ts
+++ b/apps/server/src/lettering/specs.ts
@@ -40,12 +40,12 @@ export const LETTERING_TOOL_SPECS = {
   },
   compose_lettering: {
     description:
-      'Create or change a lettering composition (merged per section over the current one, or over defaults when new — then `text` is required). Lands as a lettering proposal unless the caller runs in auto mode. Returns a rendered preview: look at it before iterating.',
+      'Create or change a lettering composition (merged per section over the current one, or over defaults when new — then `text` is required). Lands as a lettering proposal unless the caller runs in auto mode. Returns a rendered preview: look at it before iterating. The patch goes over the saved piece, not over an open proposal, and a proposal holds the whole piece, not only your change: put every change in one patch, and when a proposal corrects another, say which one it replaces.',
     input: z.object({ name: Name.describe('Composition id, e.g. "nasqa"'), patch: CompositionPatch, ...why }),
     mutating: true,
   },
   reroll_letter: {
-    description: 'Re-seed (and optionally scale/rotate/offset) ONE letter by index; neighbours re-grow only where they connect to it. Same proposal flow as compose_lettering.',
+    description: 'Re-seed (and optionally scale/rotate/offset) ONE letter by index; neighbours re-grow only where they connect to it. Same proposal flow as compose_lettering: it starts from the saved piece, and the proposal holds the whole piece.',
     input: z.object({
       name: Name,
       index: z.int().min(0).max(LIMITS.text - 1).describe('0-based index into the (case-transformed) text, spaces included'),
````

`apps/server/src/lettering/store.ts`:

````diff
--- a/apps/server/src/lettering/store.ts
+++ b/apps/server/src/lettering/store.ts
@@ -126,6 +126,13 @@ export const createLetteringStore = (store: Store, bus?: { emit: (event: string,
     const f = Bun.file(proposalsFile(id))
     return (await f.exists()) ? f.json() : []
   }
+  /** The proposals, and for the open ones the revision their piece has now (0: it is not there). `outdated`: it is not the one the proposal was made on, so accepting would undo what was saved since. */
+  const standing = async (id: string, status?: LetteringProposal['status']): Promise<(LetteringProposal & { rev?: number; outdated?: boolean })[]> => {
+    const all = (await proposals(id)).filter((p) => !status || p.status === status), names = [...new Set(all.filter((p) => p.status === 'open').map((p) => p.name))]
+    // a piece that cannot be read says nothing of its proposals, and hides none
+    const now = new Map(await Promise.all(names.map(async (n) => [n, await find(id, n).then((c) => c?.rev ?? 0, () => undefined)] as const)))
+    return all.map((p) => { const rev = p.status === 'open' ? now.get(p.name) : undefined; return rev === undefined ? p : { ...p, rev, outdated: rev !== p.baseRev } })
+  }
   const mutate = <T>(id: string, fn: (all: LetteringProposal[]) => T) =>
     store.using(id, () => withLock(`${id}:lettering-proposals`, async () => {
       const all = await proposals(id)
@@ -179,7 +186,7 @@ export const createLetteringStore = (store: Store, bus?: { emit: (event: string,
     }))).flat()
   }
 
-  return { get, find, list, usersOf, save, update, history, snapshot, proposals, propose, proposalById, resolve, dir, encargos }
+  return { get, find, list, usersOf, save, update, history, snapshot, proposals, standing, propose, proposalById, resolve, dir, encargos }
 }
 
 export type LetteringStore = ReturnType<typeof createLetteringStore>
````

`apps/server/src/lettering/tools.ts`:

````diff
--- a/apps/server/src/lettering/tools.ts
+++ b/apps/server/src/lettering/tools.ts
@@ -58,7 +58,9 @@ const commit = async (ctx: Ctx, next: Composition, change: (cur: Composition) =>
   }
   const title = titled(next)
   const p = await L.propose(ctx.projectId, { author: ctx.author, title, rationale, composition: next })
-  return { text: `Lettering proposal ${p.id} created ("${title}"); it is saved only when the designer accepts it. Preview attached.`, data: { proposalId: p.id }, images }
+  const rivals = (await L.proposals(ctx.projectId)).filter((x) => x.status === 'open' && x.name === p.name && x.id !== p.id).map((x) => x.id)
+  const note = rivals.length ? ` Also open for this piece: ${rivals.slice(-3).join(', ')}${rivals.length > 3 ? ` and ${rivals.length - 3} more` : ''}. This one does not include their changes, and accepting one puts the others out of date: tell the designer which one to accept.` : ''
+  return { text: `Lettering proposal ${p.id} created ("${title}"); it is saved only when the designer accepts it. Preview attached.${note}`, data: { proposalId: p.id }, images }
 }
 
 const impl: { [N in keyof typeof LETTERING_TOOL_SPECS]: (ctx: Ctx, input: Input<N>) => Promise<ToolResult> } = {
````

`apps/server/src/specs.ts`:

````diff
--- a/apps/server/src/specs.ts
+++ b/apps/server/src/specs.ts
@@ -162,7 +162,7 @@ const drawn = {
 
 export const TOOL_SPECS = {
   get_project: {
-    description: 'Read the project: meta, brief, axes, masters (params per master), instances, glyph edits (drawings summarised: read one with get_outline), kerning, features, glyph list and pending proposals count. On an empty canvas, "glyphs" is what is drawn and "toDraw" the rest.',
+    description: 'Read the project: meta, brief, axes, masters (params per master), instances, glyph edits (drawings summarised: read one with get_outline), kerning, features, glyph list and how many proposals are open (those for lettering pieces are counted apart). On an empty canvas, "glyphs" is what is drawn and "toDraw" the rest.',
     input: z.object({}),
     mutating: false,
   },
@@ -309,7 +309,7 @@ export const TOOL_SPECS = {
     mutating: false,
   },
   list_proposals: {
-    description: 'Proposals for this project and their status (open / accepted / rejected).',
+    description: 'Proposals for this project and their status (open / accepted / rejected), for the typeface and for its lettering pieces. One for a piece says the revision it was made on and the one the piece has now: when they differ it is out of date. Look at it with render_lettering (MCP only).',
     input: z.object({ status: z.enum(['open', 'accepted', 'rejected']).optional() }),
     mutating: false,
   },
````

`apps/server/src/tools.ts`:

````diff
--- a/apps/server/src/tools.ts
+++ b/apps/server/src/tools.ts
@@ -11,6 +11,7 @@ import { parseLocation, type Location } from './preview'
 import { defaultText, missingIn, type RenderRow } from './render'
 import { letteringToolList, runLetteringTool } from './lettering/tools'
 import { isLetteringTool } from './lettering/specs'
+import { letteringOf, type LetteringStore } from './lettering/store'
 import { TOOL_SPECS, type ToolInput, type ToolName, type ToolResult } from './specs'
 
 export type Mode = 'propose' | 'auto'
@@ -36,7 +37,10 @@ const paramsOn = (p: Project, id: string | undefined, params: Partial<Params>):
 
 /** The project as a proposal would leave it. */
 const withProposal = async (lab: Lab, p: Project, id: string) => {
-  const projectId = p.id, prop = await lab.store.proposalById(id)
+  const projectId = p.id, prop = await lab.store.proposalById(id).catch(async (e) => {
+    const piece = await letteringOf(lab).proposalById(id).catch(() => null)
+    throw piece ? badRequest(`proposal ${id} is for the lettering piece "${piece.name}": look at it with render_lettering {"proposalId": "${id}"}`) : e
+  })
   if (prop.projectId !== projectId) throw badRequest(`proposal ${id} belongs to ${prop.projectId}`)
   return prop.patch.restore !== undefined ? checkProject((await lab.store.snapshot(projectId, prop.patch.restore)).project) : applyPatch(p, prop.patch)
 }
@@ -169,12 +173,26 @@ const proposeDrawn = async (ctx: ToolCtx, p: Project, name: string, patch: Propo
   return { text: [res.text, ...notes, seen.text, 'The image shows it in context on every master.'].join('\n'), data: { ...(res.data as object), lint: seen.lint }, images: [png(seen.image)] }
 }
 
+type PieceProposal = Awaited<ReturnType<LetteringStore['standing']>>[number]
+/** Made on a piece that somebody has taken away by hand since. */
+const pieceGone = (x: PieceProposal) => x.rev === 0 && x.baseRev > 0
+const pieceLine = (x: PieceProposal) =>
+  `${x.id} [${x.status}] ${x.author}: ${x.title} · lettering piece "${x.name}", ${x.baseRev ? `made on rev ${x.baseRev}` : 'made as a new piece'}${x.rev === undefined ? '' : pieceGone(x) ? ', the piece is not there now' : `, ${x.rev ? `now at rev ${x.rev}` : 'not saved yet'}${x.outdated ? ': out of date' : ''}`}`
+/** What follows from a proposal holding the whole piece, said once and before the list: the text of an agent of the lab may be cut at the end. */
+const pieceNotes = (pieces: PieceProposal[]) => {
+  const current = pieces.filter((x) => x.status === 'open' && !x.outdated), shared = [...new Set(current.map((x) => x.name))].filter((n) => current.filter((x) => x.name === n).length > 1)
+  return [
+    ...(pieces.some((x) => x.outdated && !pieceGone(x)) ? ['Out of date: the piece has been saved since the revision that proposal was made on. A proposal holds the whole piece, so accepting it would undo what was saved since. If it is yours, propose the change again and say which one it replaces; if not, tell the designer.'] : []),
+    ...(shared.length ? [`Several open for the same piece (${shared.join(', ')}): each holds the whole piece, so accepting one puts the others out of date.`] : []),
+  ]
+}
+
 const impl: Impl = {
   get_project: async ({ lab, projectId }) => {
     const p = await lab.store.get(projectId)
-    const open = (await lab.store.proposals(projectId)).filter((x) => x.status === 'open').length
+    const open = (await lab.store.proposals(projectId)).filter((x) => x.status === 'open').length, pieces = (await letteringOf(lab).proposals(projectId)).filter((x) => x.status === 'open').length
     const glyphs = defsOf(p).filter((d) => !isEmptyDrawing(p, d.name)).map((d) => d.name), have = new Set(glyphs), toDraw = allDefs(p).map((d) => d.name).filter((n) => !have.has(n))
-    const data = { ...p, glyphEdits: withoutPaths(p.glyphEdits), glyphs, ...(toDraw.length && { toDraw }), openProposals: open }
+    const data = { ...p, glyphEdits: withoutPaths(p.glyphEdits), glyphs, ...(toDraw.length && { toDraw }), openProposals: open, ...(pieces && { openLetteringProposals: pieces }) }
     return { text: compact(data), data }
   },
 
@@ -361,8 +379,13 @@ const impl: Impl = {
   },
 
   list_proposals: async ({ lab, projectId }, { status }) => {
-    const all = (await lab.store.proposals(projectId)).filter((x) => !status || x.status === status)
-    return { text: all.map((x) => `${x.id} [${x.status}] ${x.author}: ${x.title}`).join('\n') || 'No proposals.', data: all.map((x) => (x.patch.glyphEdits ? { ...x, patch: { ...x.patch, glyphEdits: withoutPaths(x.patch.glyphEdits) } } : x)) }
+    const all = (await lab.store.proposals(projectId)).filter((x) => !status || x.status === status), pieces = await letteringOf(lab).standing(projectId, status)
+    const lines = [...pieceNotes(pieces), ...all.map((x) => `${x.id} [${x.status}] ${x.author}: ${x.title}`), ...pieces.map(pieceLine)]
+    return {
+      text: lines.join('\n') || 'No proposals.',
+      // one for a piece changes nothing of the typeface: its patch is empty
+      data: [...all.map((x) => (x.patch.glyphEdits ? { ...x, patch: { ...x.patch, glyphEdits: withoutPaths(x.patch.glyphEdits) } } : x)), ...pieces.map(({ composition: _, ...x }) => ({ ...x, kind: 'lettering', patch: {} }))],
+    }
   },
 
   restore: async (ctx, { rev, title, rationale }) => {
````

**Rows.** `LAb-r2-audit.patch`, `server.json`: keys renamed where the text changed, new rows for the new sentences. No rule changes.

**Tasks by model.** From the patches: Sonnet. Standard checks: Haiku. Review of the descriptions as an agent would read them: Opus.

**Risk and way back.** Who reads the `data` of `list_proposals` over HTTP gets entries with `kind: 'lettering'` and an empty `patch`. The dashboard does not use this tool. A piece that cannot be read hides no proposal: its line lacks the "now" part (tested). One piece file is read for each piece with open proposals. Way back: revert, after LAc.

**Kind.** Waits.

---

# LAc. An answer that did not arrive is not a lab that is off

**Goal.** An agent waits for a long call for as long as the lab is at it, and when it has no answer it is told what is known.

**The defect (F3), reproduced.** Bun ends a silent request at 300 s, and `api()` turned any exception into "not reachable". With a call of 330 s: `main` answers after 300 s that the server is not reachable, while the lab works on and its health answers 200.

**Scope.** `apps/mcp/src/lab.ts`, the one way to the lab, with its outcomes as data:

| Outcome | How it is known | What the agent reads |
| --- | --- | --- |
| Answered, well or with an error | A response. The lab's own errors, its 500 too, keep their words and are not sent again | as today |
| Offline | Connection refused: nothing was sent | Ask the designer to start it; do not start a second copy |
| Lost | Any other failure: closed, cut in half, a 5xx that is not JSON (something in between), silence | It may have been done, and what to do for **this** tool |

**Waiting.** No limit on a call. Every 5 s the lab is asked `/api/health`, one check at a time, each with 180 s to answer; the call is given up only after 180 s without an answer from the lab. The error page of something in between is not an answer from the lab. It counts beats, not the clock, so a computer that slept has not been waiting. The longest silence measured while drawing or exporting was 1.7 s. The limits of each job stay the lab's.

**Progress.** For a client that sent a `progressToken`: the seconds since **the tool call** began, told only when they grow, however many requests the call needs and however many go at once.

**Room for jobs with a status.** `Reply` is what callers see; how the answer is waited for is inside `createLabClient`. Tasks, or a lab that answers "accepted, ask for job N", would be one more case inside.

**Files.** `apps/mcp/src/lab.test.ts`, `apps/mcp/src/mcp.fixture.ts`, `apps/mcp/src/waiting.test.ts`, `AGENTS.md`, `README.es.md`, `README.md`, `apps/mcp/src/index.ts`, `apps/mcp/src/lab.ts`, `docs/copy-audit/decisions/mcp.json`; and the generated ones.

**Write this test first.** `waiting.test.ts` through the MCP server; `lab.test.ts` on the client alone, with a beat of 50 ms and a silence of 300 ms.

`apps/mcp/src/lab.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/lab.test.ts
@@ -0,0 +1,59 @@
+import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
+import { createLabClient } from './lab'
+import { startGate, startLab, type Fault } from './mcp.fixture'
+
+let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>
+beforeAll(async () => {
+  lab = await startLab()
+  gate = startGate(lab.url)
+})
+afterAll(async () => {
+  gate.stop()
+  await lab.stop()
+  await lab.remove()
+})
+
+test.each<[Fault, string]>([['none', 'answered'], ['error', 'answered'], ['cut', 'lost'], ['half', 'lost'], ['page', 'lost']])('%s: %s', async (fault, state) => {
+  gate.fault = fault
+  expect((await createLabClient(gate.url)('/api/projects')).state as string).toBe(state)
+}, 30_000)
+
+// the limits themselves, in small: the same client with a beat of 50 ms and a silence of 300 ms
+const small = async (fetch: (req: Request) => Response | Promise<Response>, signal?: AbortSignal) => {
+  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', idleTimeout: 0, fetch })
+  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50, silence: 300 })('/work', {}, { signal })
+  s.stop(true)
+  return r.state
+}
+const after = async (ms: number, r: () => Response = () => Response.json({})) => (await Bun.sleep(ms), r())
+test('a call is waited for as long as the lab is there, however long it is and however slowly it says so', async () => {
+  for (const health of [0, 120]) {
+    let at = 0, most = 0
+    expect(await small(async (req) => {
+      if (!req.url.endsWith('/health')) return after(1200)
+      most = Math.max(most, ++at)
+      const r = await after(health)
+      at--
+      return r
+    })).toBe('answered')
+    // asked one at a time: a lab that is slow to answer is not given more to answer
+    expect(most).toBe(1)
+  }
+})
+test('it is given up when the lab itself goes silent, or only what stands before it answers', async () => {
+  expect(await small(() => after(5000))).toBe('lost')
+  expect(await small((req) => (req.url.endsWith('/health') ? new Response('Bad gateway', { status: 502 }) : after(5000)))).toBe('lost')
+})
+test('it ends when the agent stops waiting', async () => {
+  expect(await small(() => after(5000), AbortSignal.timeout(100))).toBe('lost')
+})
+test('nothing in Bun ends it before: its own limit is off, in every request', async () => {
+  const seen: RequestInit[] = [], fetched = spyOn(globalThis, 'fetch').mockImplementation((async (_: string, init: RequestInit) => (seen.push(init), await Bun.sleep(80), Response.json({}))) as never)
+  try {
+    await createLabClient('http://lab', { beat: 50 })('/work')
+  } finally {
+    fetched.mockRestore()
+  }
+  expect(seen.length).toBeGreaterThanOrEqual(2)
+  for (const init of seen) expect(init).toMatchObject({ timeout: false, keepalive: false })
+})
````

`apps/mcp/src/mcp.fixture.ts`:

````diff
--- a/apps/mcp/src/mcp.fixture.ts
+++ b/apps/mcp/src/mcp.fixture.ts
@@ -66,8 +66,8 @@ export const startMcp = async (url: string, env: Record<string, string> = {}) =>
   }
 }
 
-/** What stands between the MCP server and the lab, and what it does with an answer of the lab (never of its health): `cut` closes without it, `half` in the middle of it, `page` puts its own error page in its place. */
-export type Fault = 'none' | 'cut' | 'half' | 'page'
+/** What stands between the MCP server and the lab, and what it does with an answer of the lab (never of its health): `cut` closes without it, `half` in the middle of it, `page` puts its own error page in its place, `error` the lab's own words for a failure of its own. */
+export type Fault = 'none' | 'cut' | 'half' | 'page' | 'error'
 export const startGate = (to: string) => {
   const gate = { fault: 'none' as Fault, times: Infinity, delay: 0, /** requests received, but for the health of the lab */ sent: 0, url: '', stop: () => server.stop(true) }
   const server = Bun.listen<{ got: Buffer }>({
@@ -89,9 +89,9 @@ export const startGate = (to: string) => {
         if (isCall) await Bun.sleep(gate.delay)
         if (fault !== 'none') gate.times--
         if (fault === 'cut') return void s.end()
-        const page = Buffer.from('<h1>Bad gateway</h1>'), out = fault === 'page' ? page : bytes
+        const out = fault === 'page' ? Buffer.from('<h1>Bad gateway</h1>') : fault === 'error' ? Buffer.from('{"error":"Internal server error (see the server log)"}') : bytes
         const extra = [...r.headers].filter(([k]) => /^(x-|content-type)/i.test(k)).map(([k, v]) => `${k}: ${fault === 'page' && k === 'content-type' ? 'text/html' : v}\r\n`).join('')
-        s.write(Buffer.concat([Buffer.from(`HTTP/1.1 ${fault === 'page' ? 502 : r.status} -\r\n${extra}content-length: ${out.length}\r\nconnection: keep-alive\r\n\r\n`), fault === 'half' ? out.subarray(0, out.length >> 1) : out]))
+        s.write(Buffer.concat([Buffer.from(`HTTP/1.1 ${fault === 'page' ? 502 : fault === 'error' ? 500 : r.status} -\r\n${extra}content-length: ${out.length}\r\nconnection: keep-alive\r\n\r\n`), fault === 'half' ? out.subarray(0, out.length >> 1) : out]))
         if (fault === 'half') s.end()
       },
     },
````

`apps/mcp/src/waiting.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/waiting.test.ts
@@ -0,0 +1,71 @@
+import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
+import { startGate, startLab, startMcp } from './mcp.fixture'
+
+let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Awaited<ReturnType<typeof startMcp>>
+beforeAll(async () => {
+  lab = await startLab()
+  gate = startGate(lab.url)
+  mcp = await startMcp(gate.url)
+})
+afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0 }))
+afterAll(async () => {
+  await mcp.stop()
+  gate.stop()
+  await lab.stop()
+  await lab.remove()
+})
+const brief = (intent: string) => ({ brief: { intent }, rationale: 'test' })
+const proposals = async () => (await lab.store.proposals('demo')).length
+
+describe('an answer that does not arrive', () => {
+  test('the agent reads that the change may have been made, and where to look', async () => {
+    const before = await proposals()
+    gate.fault = 'cut'
+    const r = await mcp.call('set_brief', brief('texto'))
+    expect(await proposals()).toBe(before + 1)
+    expect(r.isError).toBe(true)
+    expect(r.text).toMatch(/^\[project demo\] The answer to set_brief did not arrive.*may have been made.*Look with list_proposals before/)
+    expect(r.text).not.toMatch(/start it|reachable/)
+  }, 30_000)
+  test('in auto mode, where to look is where that tool leaves its change', async () => {
+    const auto = await startMcp(gate.url, { FONTLAB_MODE: 'auto' })
+    gate.fault = 'cut'
+    expect((await auto.call('compose_lettering', { name: 'nasqa', patch: { text: 'ns' } })).text).toContain('Look with list_lettering before')
+    expect((await auto.call('set_brief', brief('texto'))).text).toContain('Look with list_history and list_proposals before')
+    expect((await auto.call('create_project', { family: 'Prueba', start: 'neutra' })).text).toContain('Look with list_projects before')
+    await auto.stop()
+  }, 60_000)
+  test('of a tool that only reads, it says to call it again', async () => {
+    gate.fault = 'cut'
+    expect((await mcp.call('list_history')).text).toMatch(/list_history did not arrive.*changes nothing: call it again/)
+  }, 30_000)
+  test('an error of the lab keeps its own words, also when the fault is its own', async () => {
+    const r = await mcp.call('get_outline', { glyph: 'nope' })
+    expect([r.isError, r.text]).toEqual([true, expect.stringMatching(/nope/)])
+    Object.assign(gate, { fault: 'error', sent: 0 })
+    expect(await mcp.call('list_history')).toMatchObject({ isError: true, text: '[project demo] Internal server error (see the server log)' })
+    expect(gate.sent).toBe(1)
+  })
+  test('without a lab nothing was sent, and the agent asks for it', async () => {
+    const alone = await startMcp('http://127.0.0.1:9')
+    expect((await alone.call('set_brief', brief('texto'))).text).toMatch(/does not answer at http:\/\/127\.0\.0\.1:9\. Ask the designer to start it/)
+    await alone.stop()
+  })
+})
+
+describe('a call that takes long', () => {
+  test('says that it is alive to a client that asked for it, with progress that only grows', async () => {
+    gate.delay = 5_500
+    // list_starts makes a request for the list and one for each drawing, these at the same time
+    const [r] = await Promise.all([mcp.call('list_starts', { draw: ['neutra'] }, { progressToken: 'one' }), mcp.call('list_starts', { draw: await threeStarts() }, { progressToken: 'three' }), mcp.call('list_proposals')])
+    expect(r.isError).toBe(false)
+    const said = mcp.notices.filter((n) => n.method === 'notifications/progress').map((n) => n.params), of = (token: string) => said.filter((p) => p.progressToken === token).map((p) => p.progress as number)
+    for (const values of [of('one'), of('three')]) {
+      expect(values.length).toBeGreaterThanOrEqual(2)
+      expect(values).toEqual([...new Set(values)].sort((a, b) => a - b))
+    }
+    expect(said).toHaveLength(of('one').length + of('three').length)
+    expect(said[0].message).toMatch(/^Waiting for list_starts: \d+ s so far$/)
+  }, 60_000)
+})
+const threeStarts = async () => ((await (await fetch(`${lab.url}/api/starts`)).json()) as { id: string }[]).slice(0, 3).map((s) => s.id)
````

Without the change (`lac-r2-failing.txt`): 5 of 6 of `waiting.test.ts` fail with "Font Lab server is not reachable" or no progress; the sixth holds that the lab's own errors keep their words, and must stay green. `lab.test.ts` has no `./lab` to load. Growing progress was tried apart, by counting per request again: caught.

**The change.**

`AGENTS.md`:

````diff
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -4,7 +4,7 @@ Font Lab is a type-design lab. A human designer owns the font; agents speed up t
 
 ## Connect
 
-1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server is not reachable, ask the user to start it. Don't start a second copy.
+1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server does not answer, ask the user to start it. Don't start a second copy. If it says the answer did not arrive, the lab is there and the change may have been made: look before you call the tool again.
 2. Use the `font-lab` MCP server. Project-level configs are committed for the harnesses that support them, and `bun run mcp:config <harness>` prints the entry for the rest (see README, "Use with your agent harness").
 3. Pick the project by asking: call `list_projects`, then `use_project {"project": "<id>"}`. Every tool also accepts an optional `project`. Never edit `.mcp.json`, `.env` or `projects/` to switch projects.
 4. A new typeface: when the designer asks for one, `list_starts` (pass ids in `draw` to see them in their own word), then `create_project`. It never touches an existing project. The starting points live in `packages/lettering/src/starts.ts`; the gallery, the API and the MCP server all read that list.
````

`README.es.md`:

````diff
--- a/README.es.md
+++ b/README.es.md
@@ -142,7 +142,7 @@ Las entradas MCP ejecutan `bun --cwd=<repo> --no-env-file` con un `FONTLAB_URL`
 | Banner «Sin servidor en :4317» | El API está caído: el dashboard usa el motor local y guarda en el navegador. `bun run dev` y el banner desaparece solo. |
 | `uv: command not found`, o falla la fuente real o el release | Instala [uv](https://docs.astral.sh/uv/) y ejecuta `bun run setup`. |
 | `run_qa` tarda minutos | Font Bakery es lento. Corre en su propio worker, así que el tester sigue respondiendo. |
-| Una herramienta MCP dice «server is not reachable» | Arranca el lab (`bun run dev`) o apunta `FONTLAB_URL` al API. |
+| Una herramienta MCP dice «server does not answer» | Arranca el lab (`bun run dev`) o apunta `FONTLAB_URL` al API. |
 | El harness no muestra `font-lab` | Aprueba el servidor del proyecto, o usa `bun run mcp:config <harness> --write` y reinicia el harness. |
 | El panel Agentes dice «Sin configurar» | No hay proveedor en `.env`. `GET /api/agent/status` dice qué falta. |
````

`README.md`:

````diff
--- a/README.md
+++ b/README.md
@@ -200,7 +200,7 @@ Scripts in `scripts/` run from the repo root and write to `out/`. `proof.ts` mak
 | Dashboard shows "Sin servidor en :4317" | The API is down, so the dashboard falls back to the local engine and browser storage. Start it with `bun run dev` and the banner clears by itself. |
 | `uv: command not found`, or the real font / release fails | Install [uv](https://docs.astral.sh/uv/), then run `bun run setup` (it runs `uv sync` in `pipeline/`). |
 | `run_qa` takes minutes | Font Bakery is slow by design. It runs on its own worker, so the tester stays responsive. Run it once per release candidate. |
-| An MCP tool says "server is not reachable" | Start the lab (`bun run dev`) or point `FONTLAB_URL` at it. |
+| An MCP tool says "server does not answer" | Start the lab (`bun run dev`) or point `FONTLAB_URL` at it. |
 | The harness doesn't list `font-lab` | Approve the project server in the harness, or run `bun run mcp:config <harness> --write` (absolute `bun` path), then restart the harness. |
 | Agents panel says "Sin configurar" | No provider in `.env` (see the providers table). `GET /api/agent/status` says what is missing. |
````

`apps/mcp/src/index.ts`:

````diff
--- a/apps/mcp/src/index.ts
+++ b/apps/mcp/src/index.ts
@@ -6,11 +6,12 @@
  * stdout is the MCP channel: never console.log here.
  */
 import { join, resolve } from 'node:path'
-import { McpServer } from '@modelcontextprotocol/server'
+import { McpServer, type ServerContext } from '@modelcontextprotocol/server'
 import { serveStdio } from '@modelcontextprotocol/server/stdio'
 import { isLoopback, readDotenv } from '../../server/src/config'
 import { LETTERING_TOOL_SPECS } from '../../server/src/lettering/specs'
-import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, effectOf, hintsOf, z, type ToolResult, type ToolSpec } from '../../server/src/specs'
+import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, effectOf, hintsOf, z, type Effect, type ToolResult, type ToolSpec } from '../../server/src/specs'
+import { createLabClient, type Reply } from './lab'
 
 const REPO = resolve(import.meta.dir, '../../..')
 const dotenv = await readDotenv(join(REPO, '.env'))
@@ -37,27 +38,55 @@ const INSTRUCTIONS = `Font Lab: a parametric type design lab. The designer keeps
 - To draw: ${DRAWING_ADVICE.join(' ')}
 - Lettering (one-off logotypes/titles, e.g. "nasqa"): list_lettering, compose_lettering (patch merged per section), reroll_letter, render_lettering, export_lettering. Always look at the returned preview before the next change.
 - Mutating tools ${MODE === 'auto' ? 'apply immediately as new revisions (auto mode), except drawings, retouches and new glyphs, which are always proposals' : 'create proposals; the designer accepts or rejects them in the dashboard'}. Give a rationale that cites what you saw.
+- Some calls take minutes (build_release, run_qa, a drawing). If your client stops waiting for one, it goes on in the lab: look at what it left (list_proposals, list_history, list_projects) before you make it again.
 - Server: ${BASE}.`
 
+const SPECS: Record<string, ToolSpec> = { ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }
 const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], isError })
-const OFFLINE = `Font Lab server is not reachable at ${BASE}. Start it from the lab repo root with \`bun run dev\` (or \`bun run server\`).`
+const OFFLINE = `The Font Lab server does not answer at ${BASE}. Ask the designer to start it, with \`bun run dev\` (or \`bun run server\`) from the root of the lab repo, and call the tool again. Do not start a second copy.`
 
-// a connection of its own for each request: on one used before, Bun's fetch sends the request again by itself when the lab closes it, and a change is made twice
-const ONCE = { keepalive: false } as const
+/** The call of a tool that a request is for. It may need several, some at once: `said`, the last progress told of it, is of the call, because it may only grow. */
+type Asked = { name: string; effect: Effect; ctx: ServerContext; began: number; said: number }
+const asking = (name: string, effect: Effect, ctx: ServerContext): Asked => ({ name, effect, ctx, began: performance.now(), said: 0 })
+/** Where an agent sees whether a change was made. */
+const placesOf = (name: string) =>
+  name === 'create_project' ? 'list_projects' : MODE === 'propose' ? 'list_proposals' : name in LETTERING_TOOL_SPECS ? 'list_lettering' : 'list_history and list_proposals'
+/** The lab was reached and its answer was not: what is known of the call, and what to do. */
+const lost = ({ name, effect }: Asked) =>
+  `The answer to ${name} did not arrive: the connection to the lab was cut, or the lab went silent. ${
+    effect === 'reads' ? 'It changes nothing: call it again.'
+    : SPECS[name]?.builds ? 'Its files may be half made: call it again to have them whole.'
+    : `The change may have been made all the same. Look with ${placesOf(name)} before you call it again: if it is there, do not repeat it.`
+  }`
 
-const api = async <T>(path: string, init?: RequestInit): Promise<{ ok: true; body: T } | { ok: false; error: string }> => {
-  const res = await fetch(`${BASE}${path}`, { ...init, ...ONCE }).catch(() => null)
-  if (!res) return { ok: false, error: OFFLINE }
-  const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as T & { error?: string }
-  return res.ok ? { ok: true, body } : { ok: false, error: body.error ?? `HTTP ${res.status}` }
+const lab = createLabClient(BASE)
+const ask = (path: string, init: RequestInit | undefined, asked: Asked): Promise<Reply> => {
+  const { _meta, signal, notify } = asked.ctx.mcpReq, progressToken = _meta?.progressToken
+  // a client that asked for progress sees that the call is alive; one may also start its time limit again
+  const onBeat = () => {
+    const seconds = Math.round((performance.now() - asked.began) / 1000)
+    if (progressToken === undefined || seconds <= asked.said) return
+    asked.said = seconds
+    void notify({ method: 'notifications/progress', params: { progressToken, progress: seconds, message: `Waiting for ${asked.name}: ${seconds} s so far` } }).catch(() => {})
+  }
+  return lab(path, init, { signal, onBeat })
+}
+
+const api = async <T>(path: string, asked: Asked, init?: RequestInit): Promise<{ ok: true; body: T } | { ok: false; error: string }> => {
+  const r = await ask(path, init, asked)
+  if (r.state !== 'answered') return { ok: false, error: r.state === 'offline' ? OFFLINE : lost(asked) }
+  const ok = r.status < 400
+  try {
+    const body = JSON.parse(new TextDecoder().decode(r.bytes)) as T & { error?: string }
+    return ok ? { ok, body } : { ok, error: body.error ?? `HTTP ${r.status}` }
+  } catch {
+    return { ok: false, error: ok ? lost(asked) : `HTTP ${r.status}` }
+  }
 }
+const post = (body: object): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
 
-const call = async (name: string, projectId: string, input: unknown) => {
-  const r = await api<ToolResult>(`/api/tools/${name}`, {
-    method: 'POST',
-    headers: { 'Content-Type': 'application/json' },
-    body: JSON.stringify({ projectId, input, mode: MODE, author: AUTHOR }),
-  })
+const call = async (asked: Asked, projectId: string, input: unknown) => {
+  const r = await api<ToolResult>(`/api/tools/${asked.name}`, asked, post({ projectId, input, mode: MODE, author: AUTHOR }))
   if (!r.ok) return text(`[project ${projectId}] ${r.error}`, true)
   return {
     content: [{ type: 'text' as const, text: r.body.text }, ...(r.body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
@@ -65,10 +94,9 @@ const call = async (name: string, projectId: string, input: unknown) => {
 }
 
 /** A PNG of the lab as base64, or null when it could not be drawn. */
-const image = async (path: string) => {
-  const res = await fetch(`${BASE}${path}`, ONCE).catch(() => null)
-  const bytes = res?.ok ? await res.arrayBuffer().catch(() => null) : null
-  return bytes && Buffer.from(bytes).toString('base64')
+const image = async (path: string, asked: Asked) => {
+  const r = await ask(path, undefined, asked)
+  return r.state === 'answered' && r.status < 400 ? Buffer.from(r.bytes).toString('base64') : null
 }
 
 type Start = { id: string; use: string; note: string; library: string; axes: { tag: string }[]; masters: string[] }
@@ -80,8 +108,8 @@ const build = () => {
   server.registerTool(
     'list_projects',
     { description: 'List the lab projects (id, family, revision) and mark the active one.', inputSchema: z.object({}), annotations: hintsOf('reads') },
-    async () => {
-      const r = await api<Summary[]>('/api/projects')
+    async (_: object, ctx: ServerContext) => {
+      const r = await api<Summary[]>('/api/projects', asking('list_projects', 'reads', ctx))
       if (!r.ok) return text(r.error, true)
       return text(r.body.map((p) => `${p.id === active ? '* ' : '  '}${p.id} · ${p.family} · rev ${p.rev}`).join('\n') + `\n(* = active project; switch with use_project)`)
     },
@@ -94,10 +122,11 @@ const build = () => {
       inputSchema: z.object({ project: z.string().min(1).describe('Project id from list_projects') }),
       annotations: hintsOf('reads'),
     },
-    async ({ project }: { project: string }) => {
-      const r = await api<{ id: string; rev: number; library?: string; meta: { family: string }; masters: { id: string }[]; axes: { tag: string; min: number; max: number }[] }>(`/api/projects/${encodeURIComponent(project)}`)
+    async ({ project }: { project: string }, ctx: ServerContext) => {
+      const asked = asking('use_project', 'reads', ctx)
+      const r = await api<{ id: string; rev: number; library?: string; meta: { family: string }; masters: { id: string }[]; axes: { tag: string; min: number; max: number }[] }>(`/api/projects/${encodeURIComponent(project)}`, asked)
       if (!r.ok) {
-        const list = await api<Summary[]>('/api/projects')
+        const list = await api<Summary[]>('/api/projects', asked)
         return text(`${r.error}${list.ok ? `\nAvailable projects: ${list.body.map((p) => p.id).join(', ')}` : ''}`, true)
       }
       active = r.body.id
@@ -113,12 +142,12 @@ const build = () => {
       inputSchema: z.object({ draw: z.array(z.string()).max(4).default([]), text: z.string().max(60).optional().describe('Text to draw, e.g. the name the typeface is for') }),
       annotations: hintsOf('reads'),
     },
-    async ({ draw, text: sample }: { draw: string[]; text?: string }) => {
-      const r = await api<Start[]>('/api/starts')
+    async ({ draw, text: sample }: { draw: string[]; text?: string }, ctx: ServerContext) => {
+      const asked = asking('list_starts', 'reads', ctx), r = await api<Start[]>('/api/starts', asked)
       if (!r.ok) return text(r.error, true)
       const unknown = draw.filter((id) => !r.body.some((s) => s.id === id))
       if (unknown.length) return text(`Unknown starting point: ${unknown.join(', ')}. Available: ${r.body.map((s) => s.id).join(', ')}`, true)
-      const drawn = await Promise.all(draw.map((id) => image(`/api/starts/${id}/render.png${sample ? `?text=${encodeURIComponent(sample)}` : ''}`)))
+      const drawn = await Promise.all(draw.map((id) => image(`/api/starts/${id}/render.png${sample ? `?text=${encodeURIComponent(sample)}` : ''}`, asked)))
       const list = r.body.map((s) => `${s.id} · ${s.use} · ${s.note} (library ${s.library}; axes ${s.axes.map((a) => a.tag).join(', ') || 'none'}; masters ${s.masters.join(', ')})`).join('\n')
       const failed = draw.filter((_, i) => !drawn[i])
       return { content: [{ type: 'text' as const, text: `${list}${failed.length ? `\nCould not draw: ${failed.join(', ')}` : ''}` }, ...drawn.flatMap((data) => (data ? [{ type: 'image' as const, data, mimeType: 'image/png' }] : []))] }
@@ -132,27 +161,28 @@ const build = () => {
       inputSchema: z.object({ family: z.string().min(1).describe('Family name'), start: z.string().describe('Starting point id from list_starts'), brief: BriefPatch.optional().describe('What it is for, in the designer\'s words') }),
       annotations: hintsOf('adds'),
     },
-    async (input: { family: string; start: string; brief?: unknown }) => {
-      const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, author: AUTHOR }) })
+    async (input: { family: string; start: string; brief?: unknown }, ctx: ServerContext) => {
+      const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', asking('create_project', 'adds', ctx), post({ ...input, author: AUTHOR }))
       if (!r.ok) return text(r.error, true)
       active = r.body.id
       return text(`Created and active: ${r.body.id} (${r.body.meta.family}, library ${r.body.library ?? 'sans'}). Look at it with render_specimen, then propose changes.`)
     },
   )
 
-  for (const [name, spec] of Object.entries<ToolSpec>({ ...TOOL_SPECS, ...LETTERING_TOOL_SPECS })) {
+  for (const [name, spec] of Object.entries(SPECS)) {
+    const effect = effectOf(spec, MODE)
     server.registerTool(
       name,
       {
         description: spec.mutating ? `${spec.description} (${spec.gated ? 'always a proposal for the designer' : MODE === 'auto' ? 'applies immediately' : 'creates a proposal for the designer'})` : spec.description,
         // loose: an older client may still send `projectId`
         inputSchema: spec.input.extend({ project: z.string().optional().describe('Project id (default: the active project; see list_projects / use_project)') }).loose(),
-        annotations: hintsOf(effectOf(spec, MODE)),
+        annotations: hintsOf(effect),
       },
-      async (args: Record<string, unknown>) => {
+      async (args: Record<string, unknown>, ctx: ServerContext) => {
         const { project, projectId, ...input } = args
         const target = [project, projectId].find((v): v is string => typeof v === 'string' && v.length > 0) ?? active
-        return call(name, target, input)
+        return call(asking(name, effect, ctx), target, input)
       },
     )
   }
````

`apps/mcp/src/lab.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/lab.ts
@@ -0,0 +1,39 @@
+/**
+ * The way to the lab, and what can be said of a call that did not come back. An agent does something different after each outcome:
+ * the lab answered (well or with an error), it was not there and nothing was sent, or it was there and its answer was lost.
+ */
+export type Reply = { state: 'answered'; status: number; type: string; bytes: Uint8Array } | { state: 'offline' | 'lost' }
+export type Waiting = { signal?: AbortSignal; onBeat?: () => void }
+
+/** Every `beat` while a request is at work, the lab is asked whether it is there; it is given up only after `silence` without a word from it. */
+export const createLabClient = (base: string, { beat = 5_000, silence = 180_000 } = {}) => {
+  // keepalive off: on a connection used before, Bun's fetch sends a request again by itself when the lab closes it, a POST too
+  // timeout off: its own is 5 minutes of silence, and a release or its checks can take longer
+  const plain = { keepalive: false, timeout: false } as const
+
+  return async (path: string, init: RequestInit = {}, { signal, onBeat }: Waiting = {}): Promise<Reply> => {
+    const silent = new AbortController(), until = AbortSignal.any([silent.signal, ...(signal ? [signal] : [])])
+    // beats and not the clock: a computer that slept has not been waiting
+    let unheard = 0, asking = false
+    const timer = setInterval(() => {
+      if (++unheard * beat > silence) return silent.abort()
+      onBeat?.()
+      if (asking) return
+      asking = true
+      // one that takes long is an answer too; the error page of something in between is not
+      fetch(`${base}/api/health`, { ...plain, signal: AbortSignal.any([until, AbortSignal.timeout(silence)]) })
+        .then(async (r) => (await r.arrayBuffer(), r.status < 500 && (unheard = 0)), () => {})
+        .finally(() => (asking = false))
+    }, beat)
+    try {
+      const res = await fetch(`${base}${path}`, { ...init, ...plain, signal: until })
+      const type = res.headers.get('content-type') ?? '', bytes = new Uint8Array(await res.arrayBuffer())
+      // a 5xx that is not the lab's own JSON comes from something in between, which knows as little as we do
+      return res.status >= 500 && !type.includes('json') ? { state: 'lost' } : { state: 'answered', status: res.status, type, bytes }
+    } catch (e) {
+      return { state: (e as { code?: string }).code === 'ConnectionRefused' ? 'offline' : 'lost' }
+    } finally {
+      clearInterval(timer)
+    }
+  }
+}
````

**Rows.** `LAc-r2-audit.patch`, `mcp.json`: `mcp.error.offline` now says its settled wording; `mcp.instructions` has one line more; new `mcp.error.lost`, `mcp.error.lost.places`, `mcp.progress.waiting`. No rule changes.

**Tasks by model.** From the patches: Sonnet. Standard checks and a call of more than 300 s: Haiku. Review (any path where "offline" is said and something was sent?): Opus.

**Risk and way back.** A lab whose work hangs while its health answers is waited for until the client gives up: the MCP server cannot tell it from work. A frozen lab costs three minutes per call. Way back: revert, after LAd.

**Kind.** Waits.

---

# LAd. A call sent again is done once

**Goal.** A lost answer does not double the work, and an agent whose client gave up gets the answer by making the same call.

**The defect (F7).** Nothing names a request, so nobody can tell a second one from the same one again.

**The guarantee.** *While one lab runs, requests with the same `Idempotency-Key` are done once, and all get the same answer.* If the first is still at work, the others wait for it. An error is an answer too.

**In the lab** (`calls.ts`, one middleware on `/api/*`):
- Without the header, everything is as today. In the read-only demo the header does nothing: nothing is written there.
- A key belongs to one request: method, path, query and body. Another one with the same key gets 422.
- An answer whose work had ended before it was asked for again carries `Idempotent-Replayed`.
- A body with a key is refused above 16 MB by its `Content-Length`, before it is read.
- Each start of the lab has a name, `X-Lab-Run`. Whoever sends *again* says which start got it first; another start cannot know the key, and refuses with 409 instead of doing it.
- Answers are kept in memory up to 64 MB, the first to finish dropped first; a dropped one answers 409 and its work is not done again. Keys stay for as long as the lab runs.

**In the MCP server** (`lab.ts`, `index.ts`): every tool that does not only read sends a key. A lost answer is asked for again after 0.5, 1, 2 and 4 s; the ones that read, without a key.

**A call made again after giving up.** Only for a call whose answer never arrived, with the same tool, project and arguments, once:

| What the first one came to | What the same call gets |
| --- | --- |
| Still at work | Waits for it, and gets its answer with the word |
| Done, a change or a proposal | Its answer, with the word and the revision when there is one |
| Done, a build, and the typeface and its companion are as they were | Its answer, with the word and the revision |
| Done, a build, and one of them changed; or an export of a piece | It is done anew, with no word. (The letters of a piece may come from anywhere, and exporting is quick) |
| Refused (4xx) | It is made anew: nothing had been done, and the refusal may no longer hold |
| Failed (5xx) | The failure, with the word |
| The lab started again since | "It may have been made; look" |
| The lab is from before the keys | The same sentence, once, and nothing is sent. The next call is new |

`run_qa` answers with the revision and the companion of what it checked, as `build_release` does (`tools.ts`, read from the code); the test uses a lab that only counts, with that shape of answer, because the real checks take minutes.

**Why not on disk.** It would only add the calls cut by a restart, and for those a key is not enough: a journal says that a call began, not that it finished, unless it is written in one step with the project. L0's id of the proposal in the history (below) is the better way to that knowledge.

**What it cannot know.**
1. Whether a call was done, when the lab stopped before answering. It says so.
2. That a call is "the same" if the arguments differ in a letter.
3. That the client gave up, if it did not say so.
4. Anything from before the MCP server itself started again. And two conversations over one MCP server share this memory, as they share the active project.
5. An answer swallowed in between without closing the connection, while the lab lives: it is waited for until the client gives up; the same call then gets it.

**Not in scope.** The dashboard sending keys. Jobs by id. Stopping the work when a call is cancelled.

**Files.** `apps/mcp/src/lab.test.ts`, `apps/mcp/src/mcp.fixture.ts`, `apps/mcp/src/once.test.ts`, `apps/mcp/src/resend.test.ts`, `apps/mcp/src/waiting.test.ts`, `apps/server/src/calls.test.ts`, `AGENTS.md`, `apps/mcp/src/index.ts`, `apps/mcp/src/lab.ts`, `apps/server/src/app.ts`, `apps/server/src/calls.ts`, `apps/server/src/lab.ts`, `docs/copy-audit/decisions/mcp.json`, `docs/copy-audit/decisions/server.json`; and the generated ones.

**Write this test first.** Two files of before change, and nothing they held is dropped. `resend.test.ts`: five requests where there was one, because the MCP server now asks four times more, with a key; still one proposal. `waiting.test.ts`: its sentence for a lost change is now that of a lab without keys, so the gate plays one.

`apps/mcp/src/lab.test.ts`:

````diff
--- a/apps/mcp/src/lab.test.ts
+++ b/apps/mcp/src/lab.test.ts
@@ -15,13 +15,13 @@ afterAll(async () => {
 
 test.each<[Fault, string]>([['none', 'answered'], ['error', 'answered'], ['cut', 'lost'], ['half', 'lost'], ['page', 'lost']])('%s: %s', async (fault, state) => {
   gate.fault = fault
-  expect((await createLabClient(gate.url)('/api/projects')).state as string).toBe(state)
+  expect((await createLabClient(gate.url, { pauses: [10] })('/api/projects')).state as string).toBe(state)
 }, 30_000)
 
 // the limits themselves, in small: the same client with a beat of 50 ms and a silence of 300 ms
 const small = async (fetch: (req: Request) => Response | Promise<Response>, signal?: AbortSignal) => {
   const s = Bun.serve({ port: 0, hostname: '127.0.0.1', idleTimeout: 0, fetch })
-  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50, silence: 300 })('/work', {}, { signal })
+  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50, silence: 300, pauses: [] })('/work', {}, { signal })
   s.stop(true)
   return r.state
 }
@@ -57,3 +57,8 @@ test('nothing in Bun ends it before: its own limit is off, in every request', as
   expect(seen.length).toBeGreaterThanOrEqual(2)
   for (const init of seen) expect(init).toMatchObject({ timeout: false, keepalive: false })
 })
+test('it is said to be offline only when nothing was sent', async () => {
+  const s = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data: (socket) => (socket.end(), void s.stop()) } }), send = createLabClient(`http://127.0.0.1:${s.port}`, { pauses: [50] })
+  expect(await send('/work')).toEqual({ state: 'lost', known: false, gone: true })
+  expect(await send('/work')).toEqual({ state: 'offline' })
+})
````

`apps/mcp/src/mcp.fixture.ts`:

````diff
--- a/apps/mcp/src/mcp.fixture.ts
+++ b/apps/mcp/src/mcp.fixture.ts
@@ -69,7 +69,7 @@ export const startMcp = async (url: string, env: Record<string, string> = {}) =>
 /** What stands between the MCP server and the lab, and what it does with an answer of the lab (never of its health): `cut` closes without it, `half` in the middle of it, `page` puts its own error page in its place, `error` the lab's own words for a failure of its own. */
 export type Fault = 'none' | 'cut' | 'half' | 'page' | 'error'
 export const startGate = (to: string) => {
-  const gate = { fault: 'none' as Fault, times: Infinity, delay: 0, /** requests received, but for the health of the lab */ sent: 0, url: '', stop: () => server.stop(true) }
+  const gate = { fault: 'none' as Fault, times: Infinity, delay: 0, /** what stands behind is a lab from before the keys */ old: false, /** requests received, but for the health of the lab */ sent: 0, url: '', stop: () => server.stop(true) }
   const server = Bun.listen<{ got: Buffer }>({
     hostname: '127.0.0.1', port: 0,
     socket: {
@@ -80,7 +80,7 @@ export const startGate = (to: string) => {
         if (end < 0 || s.data.got.length < end + 4 + size) return
         const [method, path] = head.split(' '), body = s.data.got.subarray(end + 4, end + 4 + size)
         s.data.got = Buffer.alloc(0)
-        const headers = Object.fromEntries(head.split('\r\n').slice(1).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]).filter(([k]) => !/^(host|connection|content-length|accept-encoding)$/i.test(k)))
+        const headers = Object.fromEntries(head.split('\r\n').slice(1).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]).filter(([k]) => !(gate.old ? /^(host|connection|content-length|accept-encoding|idempotency-key|x-lab-run)$/i : /^(host|connection|content-length|accept-encoding)$/i).test(k)))
         const isCall = path !== '/api/health'
         if (isCall) gate.sent++
         const r = await fetch(`${to}${path}`, { method, headers, keepalive: false, ...(size > 0 && { body: new Uint8Array(body) }) }).catch(() => null)
@@ -90,7 +90,7 @@ export const startGate = (to: string) => {
         if (fault !== 'none') gate.times--
         if (fault === 'cut') return void s.end()
         const out = fault === 'page' ? Buffer.from('<h1>Bad gateway</h1>') : fault === 'error' ? Buffer.from('{"error":"Internal server error (see the server log)"}') : bytes
-        const extra = [...r.headers].filter(([k]) => /^(x-|content-type)/i.test(k)).map(([k, v]) => `${k}: ${fault === 'page' && k === 'content-type' ? 'text/html' : v}\r\n`).join('')
+        const extra = [...r.headers].filter(([k]) => (gate.old ? /^content-type/i : /^(x-|idempotent-|content-type)/i).test(k)).map(([k, v]) => `${k}: ${fault === 'page' && k === 'content-type' ? 'text/html' : v}\r\n`).join('')
         s.write(Buffer.concat([Buffer.from(`HTTP/1.1 ${fault === 'page' ? 502 : fault === 'error' ? 500 : r.status} -\r\n${extra}content-length: ${out.length}\r\nconnection: keep-alive\r\n\r\n`), fault === 'half' ? out.subarray(0, out.length >> 1) : out]))
         if (fault === 'half') s.end()
       },
````

`apps/mcp/src/once.test.ts`:

````diff
--- /dev/null
+++ b/apps/mcp/src/once.test.ts
@@ -0,0 +1,171 @@
+import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
+import { startGate, startLab, startMcp } from './mcp.fixture'
+
+type Mcp = Awaited<ReturnType<typeof startMcp>>
+let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Mcp, auto: Mcp
+beforeAll(async () => {
+  lab = await startLab()
+  gate = startGate(lab.url)
+  ;[mcp, auto] = await Promise.all([startMcp(gate.url), startMcp(gate.url, { FONTLAB_MODE: 'auto' })])
+})
+afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0, old: false }))
+afterAll(async () => {
+  await Promise.all([mcp.stop(), auto.stop()])
+  gate.stop()
+  await lab.stop()
+  await lab.remove()
+})
+const brief = (purpose: string) => ({ brief: { purpose }, rationale: 'test' })
+const proposals = async () => (await lab.store.proposals('demo')).length
+/** A call that the client stops waiting for after the lab did its work and before its answer arrives. */
+const giveUp = async (who: Mcp, name: string, args: object = {}, done: () => Promise<boolean> | boolean = () => true) => {
+  gate.delay = 1500
+  void who.call(name, args)
+  await Bun.sleep(400)
+  while (!(await done())) await Bun.sleep(50)
+  who.send({ method: 'notifications/cancelled', params: { requestId: who.lastId(), reason: 'timeout' } })
+  gate.delay = 0
+}
+
+test('an answer lost on the way is asked for again: one proposal, and the answer the lab gave', async () => {
+  Object.assign(gate, { fault: 'cut', times: 2, sent: 0 })
+  const r = await mcp.call('set_brief', brief('a'))
+  expect(r).toMatchObject({ isError: false })
+  expect(r.text).toContain((await lab.store.proposals('demo'))[0].id)
+  expect([await proposals(), gate.sent]).toEqual([1, 3])
+  Object.assign(gate, { fault: 'cut', times: 1 })
+  expect((await mcp.call('create_project', { family: 'Otra', start: 'neutra' })).text).toMatch(/^Created and active: otra /)
+  expect((await lab.store.list()).map((p) => p.id).sort()).toEqual(['demo', 'otra'])
+  await mcp.call('use_project', { project: 'demo' })
+}, 30_000)
+
+test('when every answer is lost, the same call made again is still not done twice, as the agent was told', async () => {
+  const before = await proposals()
+  gate.fault = 'cut'
+  expect((await mcp.call('set_brief', brief('lost'))).text).toMatch(/may have been done.*Call it again with the same arguments: the lab knows this call and does not do it twice\.$/)
+  // one that builds may be done anew, so that is not said of it
+  expect((await mcp.call('export_lettering', { name: 'none' })).text).toMatch(/Its files may be half made: call it again to have them whole\.$/)
+  gate.fault = 'none'
+  expect(await mcp.call('set_brief', brief('lost'))).toMatchObject({ isError: false, text: expect.stringMatching(/^This answers the same call/) })
+  expect(await proposals()).toBe(before + 1)
+}, 30_000)
+
+describe('a call that the client stopped waiting for, made again', () => {
+  test('gets its answer, with a word that it is of before; the one after is new', async () => {
+    const before = await proposals()
+    await giveUp(mcp, 'set_brief', brief('b'))
+    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^This answers the same call from 1 min ago, whose answer did not reach you\. The project may have changed since: call it again if you want it done anew\.\nProposal demo~/)
+    expect(await proposals()).toBe(before + 1)
+    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^Proposal demo~/)
+    expect(await proposals()).toBe(before + 2)
+    // in auto mode there is a revision to name
+    await giveUp(auto, 'set_brief', brief('c'))
+    const { rev } = await lab.store.get('demo')
+    expect((await auto.call('set_brief', brief('c'))).text).toContain(`did not reach you. It is of rev ${rev}. The project may have changed since`)
+  }, 30_000)
+  test('does not get a refusal of before: what it refused may be right by now', async () => {
+    await auto.call('set_features', { extra: 'feature zzzz { sub nope by nada; } zzzz;', rationale: 'test' })
+    const refused = await auto.call('build_release')
+    expect(refused).toMatchObject({ isError: true })
+    await giveUp(auto, 'build_release')
+    // the refusal is the lab's answer by now
+    await Bun.sleep(1000)
+    await auto.call('set_features', { extra: '', rationale: 'test' })
+    expect(await auto.call('build_release')).toMatchObject({ isError: false, text: expect.stringMatching(/^Release built from rev/) })
+  }, 120_000)
+  test('gets a fault of the lab of before with its word', async () => {
+    await giveUp(mcp, 'set_brief', brief('d'))
+    Object.assign(gate, { fault: 'error', times: 1 })
+    expect(await mcp.call('set_brief', brief('d'))).toMatchObject({ isError: true, text: expect.stringMatching(/^\[project demo\] This answers the same call .*\nInternal server error/) })
+  }, 30_000)
+  test('against a lab from before the keys, says once that nobody knows, and sends nothing', async () => {
+    const old = await startMcp(gate.url), before = await proposals()
+    gate.old = true
+    await giveUp(old, 'set_brief', brief('e'))
+    const again = await old.call('set_brief', brief('e'))
+    expect(again).toMatchObject({ isError: true, text: expect.stringMatching(/may have been made all the same\. Look with list_proposals before you call it again/) })
+    expect(await proposals()).toBe(before + 1)
+    expect((await old.call('set_brief', brief('e'))).isError).toBe(false)
+    expect(await proposals()).toBe(before + 2)
+    await old.stop()
+  }, 30_000)
+})
+
+test('what was built before is given back only while the project is as it was then', async () => {
+  // run_qa takes minutes: a lab that only counts, and says when it did what
+  const rev = { demo: 1, cursiva: 1 }
+  let built = 0, slow = true
+  const answers = new Map<string, object>(), seen = new Set<string>()
+  const fake = Bun.serve({
+    port: 0, hostname: '127.0.0.1', idleTimeout: 0,
+    fetch: async (req) => {
+      const { pathname } = new URL(req.url), headers = { 'X-Lab-Run': 'one' }, id = pathname.match(/^\/api\/projects\/(\w+)$/)?.[1] as keyof typeof rev | undefined
+      if (id) return Response.json({ id, rev: rev[id] }, { headers })
+      if (!pathname.startsWith('/api/tools/')) return Response.json({ ok: true }, { headers })
+      const key = req.headers.get('idempotency-key')!, before = seen.has(key)
+      if (!answers.has(key)) answers.set(key, { text: `QA ${++built}`, data: { rev: rev.demo, companion: { id: 'cursiva', rev: rev.cursiva } } })
+      const answer = answers.get(key)!
+      if (slow) await Bun.sleep(700)
+      seen.add(key)
+      return Response.json(answer, { headers: { ...headers, ...(before && { 'Idempotent-Replayed': '1' }) } })
+    },
+  })
+  const own = await startMcp(`http://127.0.0.1:${fake.port}`)
+  const cancelled = async (after: number) => {
+    slow = true
+    void own.call('run_qa')
+    await Bun.sleep(300)
+    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
+    await Bun.sleep(after)
+    slow = false
+  }
+  try {
+    await cancelled(800)
+    expect((await own.call('run_qa')).text).toMatch(/^This answers the same call .* It is of rev 1\. .*\nQA 1$/)
+    await cancelled(800)
+    rev.demo++
+    expect((await own.call('run_qa')).text).toBe('QA 3')
+    await cancelled(800)
+    rev.cursiva++
+    expect((await own.call('run_qa')).text).toBe('QA 5')
+    // the first is still at work: it is waited for, not done beside it
+    await cancelled(0)
+    rev.demo++
+    expect((await own.call('run_qa')).text).toMatch(/It is of rev 2\. .*\nQA 6$/)
+    // the letters of a piece may come from anywhere: it is exported again
+    slow = true
+    void own.call('export_lettering', { name: 'nasqa' })
+    await Bun.sleep(300)
+    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
+    await Bun.sleep(800)
+    slow = false
+    expect((await own.call('export_lettering', { name: 'nasqa' })).text).toBe('QA 8')
+  } finally {
+    await own.stop()
+    fake.stop(true)
+  }
+}, 60_000)
+
+test('a lab that started again cannot know: nothing is done, and the agent is told to look', async () => {
+  const before = await proposals()
+  Object.assign(gate, { fault: 'cut', times: 1 })
+  const asked = mcp.call('set_brief', brief('f'))
+  while (gate.times) await Bun.sleep(10)
+  await lab.stop()
+  lab = await startLab({ root: lab.root, port: lab.port })
+  const r = await asked
+  expect(r.isError).toBe(true)
+  expect(r.text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again: if it is there, do not repeat it\.$/)
+  expect(await proposals()).toBe(before + 1)
+}, 30_000)
+
+test('a lab that is not there any more is said to be off', async () => {
+  const door = startGate(lab.url), own = await startMcp(door.url)
+  await own.call('get_project')
+  Object.assign(door, { fault: 'cut', sent: 0 })
+  const asked = own.call('build_release')
+  while (!door.sent) await Bun.sleep(5)
+  door.stop()
+  expect((await asked).text).toMatch(/Its files may be half made: call it again to have them whole\. The lab is not running now: ask the designer to start it first\.$/)
+  await own.stop()
+}, 60_000)
````

`apps/mcp/src/resend.test.ts`:

````diff
--- a/apps/mcp/src/resend.test.ts
+++ b/apps/mcp/src/resend.test.ts
@@ -15,17 +15,18 @@ afterAll(async () => {
 })
 
 // When the lab closes a connection that was used before, Bun's fetch sends the request again by itself. Bun 1.3.10 (CI) does it to a POST and to a GET;
-// 1.4.5 only to a GET, so there the first test passes without the fix and the second still fails
+// 1.4.5 only to a GET, so there the first test passes without the fix and the second still fails.
+// The MCP server sends a request again too, four times and with a key the lab knows it by; one more is Bun's
 test('a change whose answer is lost is made once', async () => {
   await mcp.call('get_project')
-  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
+  Object.assign(gate, { fault: 'cut', sent: 0 })
   await mcp.call('set_brief', { brief: { purpose: 'signs' }, rationale: 'test' })
-  expect({ proposals: (await lab.store.proposals('demo')).length, requests: gate.sent }).toEqual({ proposals: 1, requests: 1 })
+  expect({ proposals: (await lab.store.proposals('demo')).length, requests: gate.sent }).toEqual({ proposals: 1, requests: 5 })
 }, 30_000)
 test('a read whose answer is lost is asked for once', async () => {
   gate.fault = 'none'
   await mcp.call('list_projects')
-  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
+  Object.assign(gate, { fault: 'cut', sent: 0 })
   await mcp.call('list_projects')
-  expect(gate.sent).toBe(1)
+  expect(gate.sent).toBe(5)
 }, 30_000)
````

`apps/mcp/src/waiting.test.ts`:

````diff
--- a/apps/mcp/src/waiting.test.ts
+++ b/apps/mcp/src/waiting.test.ts
@@ -7,7 +7,7 @@ beforeAll(async () => {
   gate = startGate(lab.url)
   mcp = await startMcp(gate.url)
 })
-afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0 }))
+afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0, old: false }))
 afterAll(async () => {
   await mcp.stop()
   gate.stop()
@@ -20,7 +20,7 @@ const proposals = async () => (await lab.store.proposals('demo')).length
 describe('an answer that does not arrive', () => {
   test('the agent reads that the change may have been made, and where to look', async () => {
     const before = await proposals()
-    gate.fault = 'cut'
+    Object.assign(gate, { fault: 'cut', old: true })
     const r = await mcp.call('set_brief', brief('texto'))
     expect(await proposals()).toBe(before + 1)
     expect(r.isError).toBe(true)
@@ -29,7 +29,7 @@ describe('an answer that does not arrive', () => {
   }, 30_000)
   test('in auto mode, where to look is where that tool leaves its change', async () => {
     const auto = await startMcp(gate.url, { FONTLAB_MODE: 'auto' })
-    gate.fault = 'cut'
+    Object.assign(gate, { fault: 'cut', old: true })
     expect((await auto.call('compose_lettering', { name: 'nasqa', patch: { text: 'ns' } })).text).toContain('Look with list_lettering before')
     expect((await auto.call('set_brief', brief('texto'))).text).toContain('Look with list_history and list_proposals before')
     expect((await auto.call('create_project', { family: 'Prueba', start: 'neutra' })).text).toContain('Look with list_projects before')
````

`apps/server/src/calls.test.ts`:

````diff
--- /dev/null
+++ b/apps/server/src/calls.test.ts
@@ -0,0 +1,83 @@
+import { afterAll, expect, test } from 'bun:test'
+import { mkdtemp, rm } from 'node:fs/promises'
+import { tmpdir } from 'node:os'
+import { join } from 'node:path'
+import { newComposition } from '@lab/lettering'
+import { createApp } from './app'
+import { createLab } from './lab'
+
+const root = await mkdtemp(join(tmpdir(), 'fontlab-calls-')), lab = createLab({ root }), app = createApp(lab)
+await lab.store.create('Lab Sans', 'demo')
+afterAll(async () => {
+  lab.stop()
+  await rm(root, { recursive: true, force: true })
+})
+const send = async (path: string, json: object, headers: Record<string, string> = {}, to = app, method = 'POST') => {
+  const r = await to.request(path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(json) })
+  return { status: r.status, text: await r.text(), type: r.headers.get('content-type'), run: r.headers.get('x-lab-run'), before: r.headers.get('idempotent-replayed') }
+}
+const key = (k: string, run?: string) => ({ 'Idempotency-Key': k, ...(run && { 'X-Lab-Run': run }) })
+const create = (family: string, headers?: Record<string, string>, to = app) => send('/api/projects', { family }, headers, to)
+const count = async () => (await lab.store.list()).length
+
+test('the same key is one request: at the same time, later, and when it was refused', async () => {
+  const before = await count(), both = await Promise.all([create('Una', key('a')), create('Una', key('a'))])
+  expect(both[0].status).toBe(201)
+  expect(both[1]).toEqual(both[0])
+  // the same answer, and a word that its work had ended before
+  expect(await create('Una', key('a'))).toEqual({ ...both[0], before: '1' })
+  expect(await count()).toBe(before + 1)
+  const refused = await create('', key('b'))
+  expect(refused.status).toBe(400)
+  expect(await create('', key('b'))).toEqual({ ...refused, before: '1' })
+})
+test('without a key, or with another, it is another request', async () => {
+  const before = await count()
+  for (const headers of [{}, {}, key('c'), key('d')]) expect((await create('Dos', headers)).status).toBe(201)
+  expect(await count()).toBe(before + 4)
+})
+test('a key does not serve for something else', async () => {
+  expect((await create('Tres', key('e'))).status).toBe(201)
+  expect((await create('Cuatro', key('e'))).status).toBe(422)
+  expect((await create('Tres', key('x'.repeat(201)))).status).toBe(400)
+  // the same body on another route is another request; under another name of this computer, it is the same
+  const input = { projectId: 'demo', input: { name: 'nasqa' } }
+  await send('/api/tools/list_history', input, key('r'))
+  expect((await send('/api/tools/list_proposals', input, key('r'))).status).toBe(422)
+  expect((await send('http://127.0.0.1/api/tools/list_history', input, key('r'))).before).toBe('1')
+})
+test('a lab that started again refuses what was first sent to the one before, and does what was sent to it', async () => {
+  const before = await count(), { run } = await create('', {}), next = createApp({ ...lab, calls: (await import('./calls')).createCalls() })
+  expect(run).toBe(lab.calls.run)
+  const r = await create('Cinco', key('f', run!), next)
+  expect([r.status, JSON.parse(r.text).restarted, await count()]).toEqual([409, true, before])
+  // the lab was reached for the first time by the second try
+  expect((await create('Cinco', key('f', run!))).status).toBe(201)
+})
+test('when an answer is too old to be kept, its work is still not done again, and the newer ones stay', async () => {
+  // an answer is some 2 600 bytes: two fit
+  const before = await count(), small = createApp({ ...lab, calls: (await import('./calls')).createCalls({ room: 6000 }) }), keys = ['g1', 'g2', 'g3', 'g4', 'g5']
+  for (const k of keys) expect((await create(`Seis ${k}`, key(k), small)).status).toBe(201)
+  const again = await Promise.all(keys.map((k) => create(`Seis ${k}`, key(k), small)))
+  expect(again.map((r) => r.status)).toEqual([409, 409, 409, 201, 201])
+  expect(JSON.parse(again[0].text).done).toBe(true)
+  expect(await count()).toBe(before + 5)
+})
+test('a body too large is refused by what it says of itself, before it is read', async () => {
+  let read = false
+  const body = new ReadableStream({ pull: (c) => { read = true; c.enqueue(new TextEncoder().encode('{}')); c.close() } }, { highWaterMark: 0 })
+  const r = await app.fetch(new Request('http://localhost/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': String(17 * 1024 * 1024), ...key('big') }, body }))
+  expect([r.status, ((await r.json()) as { error: string }).error, read]).toEqual([400, 'Request body too large', false])
+})
+test('the read-only demo remembers no key: it has nothing to do twice', async () => {
+  const demo = createApp(lab, { readOnly: true }), input = { projectId: 'demo', input: {} }
+  expect((await send('/api/tools/list_history', input, key('demo'), demo)).before).toBeNull()
+  expect((await send('/api/tools/list_history', input, key('demo'), demo)).before).toBeNull()
+  expect((await create('Una', key('a'), demo)).status).toBe(403)
+})
+test('it holds for every route: one that limits the size of its body too', async () => {
+  const composition = { ...newComposition('nasqa', 'ns'), rev: 0 }, put = () => send('/api/projects/demo/lettering/nasqa', { composition }, key('i'), app, 'PUT')
+  const saved = await put()
+  expect(saved.status).toBe(200)
+  expect(await put()).toEqual({ ...saved, before: '1' })
+})
````

Without the change (`lad-r2-failing.txt`): `once.test.ts` 7 of 9 fail, `calls.test.ts` 6 of 8, `resend.test.ts` 2 of 2, `lab.test.ts` 1 of 10. The ones that pass hold what must stay: without a key nothing changes, a refusal is not repeated, a restart does nothing twice.

**The change.**

`AGENTS.md`:

````diff
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -4,7 +4,7 @@ Font Lab is a type-design lab. A human designer owns the font; agents speed up t
 
 ## Connect
 
-1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server does not answer, ask the user to start it. Don't start a second copy. If it says the answer did not arrive, the lab is there and the change may have been made: look before you call the tool again.
+1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server does not answer, ask the user to start it. Don't start a second copy. If it says the answer did not arrive, the change may have been made: do what the message says before you call the tool again.
 2. Use the `font-lab` MCP server. Project-level configs are committed for the harnesses that support them, and `bun run mcp:config <harness>` prints the entry for the rest (see README, "Use with your agent harness").
 3. Pick the project by asking: call `list_projects`, then `use_project {"project": "<id>"}`. Every tool also accepts an optional `project`. Never edit `.mcp.json`, `.env` or `projects/` to switch projects.
 4. A new typeface: when the designer asks for one, `list_starts` (pass ids in `draw` to see them in their own word), then `create_project`. It never touches an existing project. The starting points live in `packages/lettering/src/starts.ts`; the gallery, the API and the MCP server all read that list.
@@ -93,6 +93,7 @@ Each pull request says how it meets these, with evidence, or says plainly what i
 - Checks before you call work done: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `bun run test` (every test file in parallel; `bun run test <path filter> --jobs=N` narrows it).
 - CI: ubuntu and windows must be green to merge a pull request; macOS runs the same steps on every merge to main. If macOS is red on main, fix it before anything else is merged; "not acquired by Runner" means GitHub had no machine, so rerun it later.
 - The tool contracts live in `apps/server/src/specs.ts` (lettering: `apps/server/src/lettering/specs.ts`) and are shared by the HTTP API, the in-app agent and the MCP server. Change them there, once. `mutating`, `gated` and `builds` say what a call leaves on the disk: the hints a harness reads before it asks for permission, and what the read-only demo lets through, both follow from them (`effectOf`).
+- A request that changes something may carry an `Idempotency-Key`: sent again, it gets the same answer and is done once (`apps/server/src/calls.ts`, in memory while the lab runs). Whoever sends one again adds the `X-Lab-Run` of the first time; the MCP server does both.
 - A new lettering species is its own module plus one entry in `packages/lettering/src/species/index.ts` (how it draws, its forms, its knobs, how it breeds) and one in `species/manifest.ts` (its `source` and document section). A new finish is its kind in `FinishSchema`, an entry in `finishes.ts` and a painter in `render.ts` and `pdf.ts`; TypeScript lists what is missing. Then describe either in `apps/server/src/lettering/specs.ts` for the agents.
 - A species that can be a typeface also registers a glyph library with the engine (`registerLibrary`, see `packages/lettering/src/liquid/library.ts`). The project stores knobs and a seed; `POST /api/projects/from-piece` creates it once the fitness report passes, and Release refuses a family that owes characters. Anything that draws such a project must import it, the drawing process included (`apps/server/src/ir.cli.ts`). `packages/lettering/src/libraries.ts` imports them all. A skin (`registerSkin`, `packages/lettering/src/skins`) is the lighter way in: a finish over any library that the project stores as id, seed and knobs; mark it `static` when its structure changes with the weight. Osario (`packages/lettering/src/osario`) is a library with no pieces behind it: it dresses the engine's skeletons as pierced bone, its knobs are the DNA's own, and it is one of the starting points.
 - What a change makes better or worse has one source, `packages/engine/src/judge.ts`: the Criadero (`verdict`), the dashboard and `run_checks` (`judge`) read the same exam and limits, and the sentences are written there. It compares shapes: say "se parecen más", never that a font reads better. Move a threshold only after `bun scripts/juez.ts` (small random changes; hardly any should raise a notice) and a look at its sheets.
````

`apps/mcp/src/index.ts`:

````diff
--- a/apps/mcp/src/index.ts
+++ b/apps/mcp/src/index.ts
@@ -6,7 +6,7 @@
  * stdout is the MCP channel: never console.log here.
  */
 import { join, resolve } from 'node:path'
-import { McpServer, type ServerContext } from '@modelcontextprotocol/server'
+import { McpServer, type CallToolResult, type ServerContext } from '@modelcontextprotocol/server'
 import { serveStdio } from '@modelcontextprotocol/server/stdio'
 import { isLoopback, readDotenv } from '../../server/src/config'
 import { LETTERING_TOOL_SPECS } from '../../server/src/lettering/specs'
@@ -38,7 +38,7 @@ const INSTRUCTIONS = `Font Lab: a parametric type design lab. The designer keeps
 - To draw: ${DRAWING_ADVICE.join(' ')}
 - Lettering (one-off logotypes/titles, e.g. "nasqa"): list_lettering, compose_lettering (patch merged per section), reroll_letter, render_lettering, export_lettering. Always look at the returned preview before the next change.
 - Mutating tools ${MODE === 'auto' ? 'apply immediately as new revisions (auto mode), except drawings, retouches and new glyphs, which are always proposals' : 'create proposals; the designer accepts or rejects them in the dashboard'}. Give a rationale that cites what you saw.
-- Some calls take minutes (build_release, run_qa, a drawing). If your client stops waiting for one, it goes on in the lab: look at what it left (list_proposals, list_history, list_projects) before you make it again.
+- Some calls take minutes (build_release, run_qa, a drawing). If your client stops waiting for one, it goes on in the lab: make the same call again, with the same arguments, and read how the answer begins.
 - Server: ${BASE}.`
 
 const SPECS: Record<string, ToolSpec> = { ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }
@@ -51,13 +51,17 @@ const asking = (name: string, effect: Effect, ctx: ServerContext): Asked => ({ n
 /** Where an agent sees whether a change was made. */
 const placesOf = (name: string) =>
   name === 'create_project' ? 'list_projects' : MODE === 'propose' ? 'list_proposals' : name in LETTERING_TOOL_SPECS ? 'list_lettering' : 'list_history and list_proposals'
-/** The lab was reached and its answer was not: what is known of the call, and what to do. */
-const lost = ({ name, effect }: Asked) =>
+/** The lab was reached and its answer was not: what is known of the call, and what to do. `known`: the lab has it by its key. `gone`: it is not there any more. */
+const lost = ({ name, effect }: Asked, { known, gone } = { known: false, gone: false }) =>
   `The answer to ${name} did not arrive: the connection to the lab was cut, or the lab went silent. ${
     effect === 'reads' ? 'It changes nothing: call it again.'
     : SPECS[name]?.builds ? 'Its files may be half made: call it again to have them whole.'
+    : known ? 'It may have been done all the same. Call it again with the same arguments: the lab knows this call and does not do it twice.'
     : `The change may have been made all the same. Look with ${placesOf(name)} before you call it again: if it is there, do not repeat it.`
-  }`
+  }${gone ? ' The lab is not running now: ask the designer to start it first.' : ''}`
+/** Said before an answer that was owed. */
+const owed = (minutes: number, rev?: number) =>
+  `This answers the same call from ${Math.max(1, Math.round(minutes))} min ago, whose answer did not reach you.${rev === undefined ? '' : ` It is of rev ${rev}.`} The project may have changed since: call it again if you want it done anew.\n`
 
 const lab = createLabClient(BASE)
 const ask = (path: string, init: RequestInit | undefined, asked: Asked): Promise<Reply> => {
@@ -69,27 +73,47 @@ const ask = (path: string, init: RequestInit | undefined, asked: Asked): Promise
     asked.said = seconds
     void notify({ method: 'notifications/progress', params: { progressToken, progress: seconds, message: `Waiting for ${asked.name}: ${seconds} s so far` } }).catch(() => {})
   }
-  return lab(path, init, { signal, onBeat })
+  return lab(path, init, { signal, onBeat }, !!init && asked.effect !== 'reads')
 }
 
-const api = async <T>(path: string, asked: Asked, init?: RequestInit): Promise<{ ok: true; body: T } | { ok: false; error: string }> => {
+/** `note` goes before the answer; `before`: its work had ended when the call was made again. */
+type Outcome<T> = { ok: true; body: T; note: string; before: boolean } | { ok: false; error: string }
+const api = async <T>(path: string, asked: Asked, init?: RequestInit): Promise<Outcome<T>> => {
   const r = await ask(path, init, asked)
-  if (r.state !== 'answered') return { ok: false, error: r.state === 'offline' ? OFFLINE : lost(asked) }
-  const ok = r.status < 400
+  if (r.state !== 'answered') return { ok: false, error: r.state === 'offline' ? OFFLINE : lost(asked, r) }
+  const { status, since, before } = r
+  let body: T & { error?: string; restarted?: boolean; done?: boolean; data?: { rev?: number } }
   try {
-    const body = JSON.parse(new TextDecoder().decode(r.bytes)) as T & { error?: string }
-    return ok ? { ok, body } : { ok, error: body.error ?? `HTTP ${r.status}` }
+    body = JSON.parse(new TextDecoder().decode(r.bytes))
   } catch {
-    return { ok: false, error: ok ? lost(asked) : `HTTP ${r.status}` }
+    return { ok: false, error: status < 400 ? lost(asked) : `HTTP ${status}` }
   }
+  // the lab started again and cannot know: neither can we
+  if (body.restarted) return { ok: false, error: lost(asked) }
+  // a refusal did nothing, and what it refused may be right by now: it is not given back, the call is made anew
+  if (since !== undefined && status >= 400 && status < 500 && !body.done) return api(path, asked, init)
+  const note = since === undefined || body.done ? '' : owed(since, body.data?.rev)
+  return status < 400 ? { ok: true, body, note, before } : { ok: false, error: note + (body.error ?? `HTTP ${status}`) }
 }
 const post = (body: object): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
 
-const call = async (asked: Asked, projectId: string, input: unknown) => {
+/** Whether what was built then is of the typeface as it is now. Not asked of a piece: it may take its letters from anywhere, and is soon exported again. */
+const stillOf = async (asked: Asked, projectId: string, data: unknown) => {
+  const { rev, companion } = (data ?? {}) as { rev?: number; companion?: { id: string; rev: number } }
+  if (asked.name in LETTERING_TOOL_SPECS) return false
+  const now = await Promise.all([{ id: projectId, rev }, ...(companion ? [companion] : [])].map(async (made) => {
+    const p = await api<{ rev: number }>(`/api/projects/${encodeURIComponent(made.id)}`, asked)
+    return p.ok && p.body.rev === made.rev
+  }))
+  return now.every(Boolean)
+}
+
+const call = async (asked: Asked, projectId: string, input: unknown): Promise<CallToolResult> => {
   const r = await api<ToolResult>(`/api/tools/${asked.name}`, asked, post({ projectId, input, mode: MODE, author: AUTHOR }))
   if (!r.ok) return text(`[project ${projectId}] ${r.error}`, true)
+  if (r.note && r.before && SPECS[asked.name].builds && !(await stillOf(asked, projectId, r.body.data))) return call(asked, projectId, input)
   return {
-    content: [{ type: 'text' as const, text: r.body.text }, ...(r.body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
+    content: [{ type: 'text' as const, text: r.note + r.body.text }, ...(r.body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
   }
 }
 
@@ -165,7 +189,7 @@ const build = () => {
       const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', asking('create_project', 'adds', ctx), post({ ...input, author: AUTHOR }))
       if (!r.ok) return text(r.error, true)
       active = r.body.id
-      return text(`Created and active: ${r.body.id} (${r.body.meta.family}, library ${r.body.library ?? 'sans'}). Look at it with render_specimen, then propose changes.`)
+      return text(`${r.note}Created and active: ${r.body.id} (${r.body.meta.family}, library ${r.body.library ?? 'sans'}). Look at it with render_specimen, then propose changes.`)
     },
   )
````

`apps/mcp/src/lab.ts`:

````diff
--- a/apps/mcp/src/lab.ts
+++ b/apps/mcp/src/lab.ts
@@ -1,18 +1,43 @@
 /**
  * The way to the lab, and what can be said of a call that did not come back. An agent does something different after each outcome:
  * the lab answered (well or with an error), it was not there and nothing was sent, or it was there and its answer was lost.
+ * A lost answer is asked for again. A change carries a key the lab knows it by (apps/server/src/calls.ts), so asking again never does it twice.
  */
-export type Reply = { state: 'answered'; status: number; type: string; bytes: Uint8Array } | { state: 'offline' | 'lost' }
+export type Reply =
+  /** `since`: minutes since the same call was first made, when its answer had not arrived then. `before`: its work had ended when it was made again. */
+  | { state: 'answered'; status: number; type: string; bytes: Uint8Array; since?: number; before: boolean }
+  /** `known`: the lab knows the call by its key, so making it again is safe. `gone`: the lab was not there any more the last time. */
+  | { state: 'lost'; known: boolean; gone: boolean }
+  | { state: 'offline' }
 export type Waiting = { signal?: AbortSignal; onBeat?: () => void }
 
-/** Every `beat` while a request is at work, the lab is asked whether it is there; it is given up only after `silence` without a word from it. */
-export const createLabClient = (base: string, { beat = 5_000, silence = 180_000 } = {}) => {
+/**
+ * Every `beat` while a request is at work, the lab is asked whether it is there; it is given up only after `silence` without a word from it.
+ * `pauses`: before each time a lost answer is asked for again.
+ */
+export const createLabClient = (base: string, { beat = 5_000, silence = 180_000, pauses = [500, 1_000, 2_000, 4_000] } = {}) => {
   // keepalive off: on a connection used before, Bun's fetch sends a request again by itself when the lab closes it, a POST too
   // timeout off: its own is 5 minutes of silence, and a release or its checks can take longer
   const plain = { keepalive: false, timeout: false } as const
+  /** The start of the lab last heard from: with it, a lab that started again does not take an old call for a new one. A lab from before the keys gives none. */
+  let run: string | undefined
+  /** Changes whose answer never arrived, by what they asked: the same call made again is the same call, once. */
+  const unanswered = new Map<string, { key: string; run?: string; at: number }>()
+
+  const hear = async (path: string, init: RequestInit) => {
+    const res = await fetch(`${base}${path}`, { ...init, ...plain }), bytes = new Uint8Array(await res.arrayBuffer())
+    const type = res.headers.get('content-type') ?? ''
+    // a 5xx that is not the lab's own JSON comes from something in between, which knows as little as we do
+    if (res.status >= 500 && !type.includes('json')) return undefined
+    run = res.headers.get('x-lab-run') ?? undefined
+    return { status: res.status, type, bytes, before: res.headers.has('idempotent-replayed') }
+  }
 
-  return async (path: string, init: RequestInit = {}, { signal, onBeat }: Waiting = {}): Promise<Reply> => {
+  /** One request to the lab. `changes`: it leaves something behind, so it must not be done twice. */
+  return async (path: string, init: RequestInit = {}, { signal, onBeat }: Waiting = {}, changes = false): Promise<Reply> => {
     const silent = new AbortController(), until = AbortSignal.any([silent.signal, ...(signal ? [signal] : [])])
+    // one that takes long is an answer too; the error page of something in between is not
+    const health = () => hear('/api/health', { signal: AbortSignal.any([until, AbortSignal.timeout(silence)]) }).then((r) => !!r, () => false)
     // beats and not the clock: a computer that slept has not been waiting
     let unheard = 0, asking = false
     const timer = setInterval(() => {
@@ -20,18 +45,45 @@ export const createLabClient = (base: string, { beat = 5_000, silence = 180_000
       onBeat?.()
       if (asking) return
       asking = true
-      // one that takes long is an answer too; the error page of something in between is not
-      fetch(`${base}/api/health`, { ...plain, signal: AbortSignal.any([until, AbortSignal.timeout(silence)]) })
-        .then(async (r) => (await r.arrayBuffer(), r.status < 500 && (unheard = 0)), () => {})
-        .finally(() => (asking = false))
+      void health().then((there) => {
+        asking = false
+        if (there) unheard = 0
+      })
     }, beat)
+    const print = `${path} ${Bun.hash(String(init.body))}`, earlier = changes ? unanswered.get(print) : undefined
     try {
-      const res = await fetch(`${base}${path}`, { ...init, ...plain, signal: until })
-      const type = res.headers.get('content-type') ?? '', bytes = new Uint8Array(await res.arrayBuffer())
-      // a 5xx that is not the lab's own JSON comes from something in between, which knows as little as we do
-      return res.status >= 500 && !type.includes('json') ? { state: 'lost' } : { state: 'answered', status: res.status, type, bytes }
-    } catch (e) {
-      return { state: (e as { code?: string }).code === 'ConnectionRefused' ? 'offline' : 'lost' }
+      if (changes && !run) await health()
+      const call = earlier ?? { key: crypto.randomUUID(), run, at: performance.now() }
+      const settle = () => void (unanswered.get(print) === call && unanswered.delete(print))
+      // nobody can say whether a lab without keys did it: said once, and not sent
+      if (earlier && !earlier.run) return settle(), { state: 'lost', known: false, gone: false }
+      let sent = !!earlier, gone = false
+      // at once: the agent may make the call again before the request here has ended
+      if (changes) signal?.addEventListener('abort', () => unanswered.set(print, call), { once: true })
+      for (const pause of [0, ...pauses]) {
+        if (pause) await Bun.sleep(pause)
+        try {
+          const headers = { ...(init.headers as Record<string, string>), ...(changes && { 'Idempotency-Key': call.key }), ...(changes && sent && call.run && { 'X-Lab-Run': call.run }) }
+          const r = await hear(path, { ...init, headers, signal: until })
+          if (r) {
+            settle()
+            return { state: 'answered', ...r, ...(earlier && { since: (performance.now() - earlier.at) / 60_000 }) }
+          }
+          gone = false
+        } catch (e) {
+          gone = (e as { code?: string }).code === 'ConnectionRefused'
+          if (gone && !sent) return settle(), { state: 'offline' }
+        }
+        sent = true
+        if (until.aborted || (changes && !call.run)) break
+      }
+      // a lab that is no longer there took what it knew with it
+      const known = changes && !!call.run && !gone
+      if (!signal?.aborted) {
+        if (known) unanswered.set(print, call)
+        else settle()
+      }
+      return { state: 'lost', known, gone }
     } finally {
       clearInterval(timer)
     }
````

`apps/server/src/app.ts`:

````diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -1,5 +1,6 @@
 import { resolve, sep } from 'node:path'
 import { Hono, type Context } from 'hono'
+import { bodyLimit } from 'hono/body-limit'
 import { cors } from 'hono/cors'
 import { streamSSE } from 'hono/streaming'
 import { z } from 'zod'
@@ -38,6 +39,8 @@ const READ_ONLY_TOOLS = new Set(Object.entries<ToolSpec>({ ...TOOL_SPECS, ...LET
 /** Release files (specimen.html embeds the family name) are served same-origin with the dashboard: no script at all. */
 const FILES_CSP = "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'none'; base-uri 'none'"
 const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
+/** The most that a request with a key may carry: all of it is read before its route sees it. The drawings of a whole alphabet fit. */
+const KEYED_BODY = 16 * 1024 * 1024
 /** API requests slower than this are logged. */
 const SLOW_MS = 2000
 /** Request text in a log line: control characters escaped and the length capped, so a request cannot forge lines or send terminal escapes. */
@@ -55,6 +58,7 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     const t0 = performance.now()
     await next()
     const ms = Math.round(performance.now() - t0), { status } = c.res
+    c.header('X-Lab-Run', lab.calls.run)
     if (c.req.path === '/api/events' || (status < 500 && ms <= SLOW_MS)) return
     console[status >= 500 ? 'error' : 'warn'](`[font-lab] ${logSafe(c.req.method)} ${logSafe(new URL(c.req.url).pathname)} ${status} ${ms} ms`)
   })
@@ -77,6 +81,24 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     throw readOnlyError()
   })
 
+  // a request with a key is done once, however many times it is sent (calls.ts). In the read-only demo there is nothing to do twice
+  const keyOf = (c: Context) => (readOnly || SAFE_METHODS.has(c.req.method) ? undefined : c.req.header('idempotency-key'))
+  const small = bodyLimit({ maxSize: KEYED_BODY, onError: () => { throw badRequest('Request body too large') } })
+  app.use('/api/*', (c, next) => (keyOf(c) ? small(c, next) : next()))
+  app.use('/api/*', async (c, next) => {
+    const key = keyOf(c)
+    if (!key) return next()
+    if (key.length > 200) throw badRequest('Idempotency-Key: up to 200 characters')
+    const { pathname, search } = new URL(c.req.url), print = `${c.req.method} ${pathname}${search} ${Bun.hash(await c.req.raw.clone().arrayBuffer())}`
+    let first = false
+    const { status, type, bytes, before } = await lab.calls.once(key, print, c.req.header('x-lab-run'), async () => {
+      first = true
+      await next()
+      return { status: c.res.status, type: c.res.headers.get('content-type') ?? '', bytes: new Uint8Array(await c.res.clone().arrayBuffer()) }
+    })
+    if (!first) return new Response(bytes, { status, headers: { 'Content-Type': type, ...(before && { 'Idempotent-Replayed': '1' }) } })
+  })
+
   app.onError((err, c) => {
     if (err instanceof HttpError) return c.json({ error: err.message, ...err.extra }, err.status)
     console.error(err)
````

`apps/server/src/calls.ts`:

````diff
--- /dev/null
+++ b/apps/server/src/calls.ts
@@ -0,0 +1,48 @@
+import { HttpError } from './errors'
+
+/** What a request got back. */
+export type Answer = { status: number; type: string; bytes: Uint8Array<ArrayBuffer> }
+type Call = { print: string; answer: Promise<Answer>; done?: boolean }
+
+/**
+ * A request that carries a key is done once: sent again, it gets the same answer, or waits for it while the first is still at work.
+ * In memory, for as long as this lab runs: a key is never forgotten, so its work is never done again; the answers are kept up to `room` bytes, the first to finish dropped first.
+ * `run` names this start of the lab. Whoever sends a request again says which start got it first: another one cannot know the key, and refuses instead of doing it.
+ */
+export const createCalls = ({ room = 64 * 1024 * 1024 } = {}) => {
+  const run = crypto.randomUUID(), calls = new Map<string, Call>(), kept = new Map<string, number>()
+  let used = 0
+  const dropped = () => {
+    throw new HttpError(409, 'This was already done, and its answer is no longer kept. Look at the project before you send it again.', { done: true })
+  }
+  const keep = (key: string, size: number) => {
+    kept.set(key, size)
+    used += size
+    for (const [old, its] of kept) {
+      if (used <= room || old === key) return
+      kept.delete(old)
+      used -= its
+      const call = calls.get(old)!
+      call.answer = Promise.resolve().then(dropped)
+      call.answer.catch(() => {})
+    }
+  }
+  /**
+   * `print` tells two requests apart: a key belongs to one. `sentTo` is the `run` that got it first, only when it is sent again.
+   * `before`: the work had ended when this was asked, so what it was done on may have changed since.
+   */
+  const once = async (key: string, print: string, sentTo: string | undefined, work: () => Promise<Answer>): Promise<Answer & { before: boolean }> => {
+    let call = calls.get(key)
+    const before = !!call?.done
+    if (call && call.print !== print) throw new HttpError(422, 'This Idempotency-Key belongs to another request')
+    if (!call) {
+      if (sentTo && sentTo !== run) throw new HttpError(409, 'The lab has started again since this was first sent, so it may have been done before. Look at the project before you send it again.', { restarted: true })
+      const mine: Call = (call = { print, answer: work() })
+      calls.set(key, mine)
+      mine.answer.then((a) => (mine.done = true, keep(key, a.bytes.length)), () => (mine.done = true))
+    }
+    return { ...(await call.answer), before }
+  }
+  return { run, once }
+}
+export type Calls = ReturnType<typeof createCalls>
````

`apps/server/src/lab.ts`:

````diff
--- a/apps/server/src/lab.ts
+++ b/apps/server/src/lab.ts
@@ -1,4 +1,5 @@
 import { createAgents, type Agents } from './agent'
+import { createCalls, type Calls } from './calls'
 import { PORT, PROJECTS_DIR } from './config'
 import { createBus, type Bus } from './events'
 import { restDrawing } from './ir'
@@ -7,7 +8,7 @@ import { createReleaser, type Releaser } from './release'
 import { createStore, type Store } from './store'
 import { createWorker, type Worker } from './worker'
 
-export type Lab = { bus: Bus; store: Store; fast: Worker; batch: Worker; preview: Preview; releaser: Releaser; baseUrl: string; stop: () => void }
+export type Lab = { bus: Bus; store: Store; fast: Worker; batch: Worker; preview: Preview; releaser: Releaser; calls: Calls; baseUrl: string; stop: () => void }
 
 /**
  * Everything the HTTP app, tools and agent share. Two persistent Python workers: `fast` serves interactive
@@ -25,6 +26,7 @@ export const createLab = (opts: { root?: string; baseUrl?: string } = {}): Lab &
     batch,
     preview: createPreview(fast),
     releaser: createReleaser(store, batch),
+    calls: createCalls(),
     baseUrl: opts.baseUrl ?? `http://localhost:${PORT}`,
     stop: () => {
       fast.stop()
````

**Rows.** `LAd-r2-audit.patch`: `mcp.instructions` and `mcp.tool.createProject.result` change key; new `mcp.result.owed`, one more row of `mcp.error.lost`, and five errors of the API, `server.error.key.*`. No rule changes.

**Measured.**

| | |
| --- | --- |
| Time through the MCP server, medians, reads | 1.75 ms on `main`, 1.91 ms (400 `list_history`) |
| The same, changes | 3.35 ms on `main`, 4.73 ms (40 `set_brief`) |
| 1,000 answers of 241 KB | 271 kept, process at 242 MB |
| 100,000 more small ones | process at 488 MB, 6 µs each; 7 µs with 101,000 keys, so nothing walks over them |
| A call of 330 s | `main` gives up at 300 s; here answered at 330 s, 65 progress notices |
| Lab killed in a release, not started again | "… Its files may be half made: call it again to have them whole. The lab is not running now: ask the designer to start it first." |
| The same, started again | The same without the last sentence |
| Lab of `main` behind this MCP server | answer lost: 1 proposal, and where to look. Cancelled and made again: not sent, the sentence once; the one after: sent |

(The killed lab was run before the sentence for builds was reworded; the test holds the wording of now.)

**Tasks by model.** From the patches: Sonnet. Standard checks, and a lab killed in the middle of a release: Haiku. Review (a way to do a call twice, or to give an answer to the wrong call): Opus.

**Risk and way back.** An agent that repeats a cancelled change on purpose gets the first answer and is told; the next is new. Way back: revert; clients that send the header are ignored, as today.

**Kind.** Waits.

---

# Harnesses and labs configured before

| Case | What happens |
| --- | --- |
| Harness configuration | The same: no new variable, tool or parameter; none renamed, none now required |
| Harness with a cached tool list | Works. It keeps the old hints and descriptions until it asks again |
| New MCP server, lab from before | Works, and says what it cannot know (run, above) |
| MCP server from before, new lab | As today (from the code, not run) |
| Client without progress | No notice is sent |

# Where this ends and others begin

**L1a** (`c9b2110`). LAb to LAd are built on it.

**L3a** (`l3a-trash-holds-ids`; asked for at `b599064`, tried again at `cb21500`, where the branch is now). Trial merges, only what is not generated and not the web conflicts between L1a and L3a themselves:

| L3a merged on | Conflicts with LA |
| --- | --- |
| LA0, LAa or LAb | none |
| LAc or LAd | `apps/mcp/src/index.ts`, two places, and `decisions/mcp.json` |

So **the cheapest is L3a before LAc**, at any moment before it, and LAc carries the resolution. If L3a comes after, it carries the same one. The resolution: `available` and `aboutMissing` take `asked` instead of the name, go before `call`, and `use_project` uses `available(asked)`. `LA-index-with-L3a-r2.patch` is what it adds to the `index.ts` of LAd; `LA-decisions-mcp-with-L3a-r2.patch` the same for the rows (the union of both sides). `index.test.ts`, `once.test.ts` and `lab.test.ts` pass on it at `cb21500`; all of `apps/mcp` (45 tests) at `b599064`.

**L0.** Nothing of it is designed here.

| L0 part | Shared lines | The merge |
| --- | --- | --- |
| L0a, L0a2 | `lettering/store.ts`, `store.ts`, `app.ts` | Their `-r2-change` patches apply on LAd without conflict; types clean; `calls` 8, `lettering` 43, `server` 25 and `lettering-proposals` 6 tests pass |
| L0a2, in meaning | A proposal that was applied and never noted (the lab stopped in between) is still "open" on the disk. `standing()` of LAb would call it out of date and tell its author to propose again, though it is in | Whichever lands second: `standing()` asks `appliedIn(history, proposal)` before it says "out of date". One line and one test. **Not built** |
| L0a2, for LAd | With the id of the proposal in the history, "was it done?" can be answered after a restart for accepted proposals | A later step; nothing here blocks it |
| L0c | The line of `/api/health` in `app.ts` gains `notes`; type `Lab` and `createLab` in `lab.ts` gain `notes` beside `calls` | Keep both sides. Not merged by me. LA reads only the status of health, every 5 s while a call waits: the notes must stay cheap, read from memory |

| Others | |
| --- | --- |
| L2b, L2c, L2d | `api()` reads the body of an error once: `kept` would be passed on there. L2d's stop is what could make a cancel stop the work |
| PR 9 (codes) | Its `[code] message` goes in the error branch of `api()`. `restarted` and `done` in the body can become codes |
| PR 38 of the plan (one panel) | Can use `standing()` |
| PR 40, PR 41 (tools in English) | The rows already hold what LAb adds |
| L12 (wrong input refused) | N6, below |

**N6, only checked.** Schemas drop the keys they do not know. `compose_lettering {"patch": {"styl": …}}` in auto saves a new revision equal to the one before; `set_brief {"brief": {"goal": …}}` applies one too; and `set_features` with a misspelt parameter answered well and changed nothing (it fooled a test of mine). It is for L12, for every tool.

# Texts

Every sentence new or changed, as the code says it. The rows hold the final wording, in both languages.

| Id | When | Text |
| --- | --- | --- |
| `mcp.instructions`, new line (LAc) | At the start of a session | Some calls take minutes (build_release, run_qa, a drawing). If your client stops waiting for one, it goes on in the lab: look at what it left (list_proposals, list_history, list_projects) before you make it again. |
| the same (LAd) | | … it goes on in the lab: make the same call again, with the same arguments, and read how the answer begins. |
| `server.tool.listProposals.description` (LAb) | In the tool list | Proposals for this project and their status (open / accepted / rejected), for the typeface and for its lettering pieces. One for a piece says the revision it was made on and the one the piece has now: when they differ it is out of date. Look at it with render_lettering (MCP only). |
| `get_project`, description (LAb) | In the tool list | … glyph list and how many proposals are open (those for lettering pieces are counted apart). … |
| `compose_lettering`, description, added (LAb) | In the tool list | The patch goes over the saved piece, not over an open proposal, and a proposal holds the whole piece, not only your change: put every change in one patch, and when a proposal corrects another, say which one it replaces. |
| `reroll_letter`, description, end (LAb) | In the tool list | Same proposal flow as compose_lettering: it starts from the saved piece, and the proposal holds the whole piece. |
| `server.tool.listProposals.result.piece` (LAb) | A line of the list | {id} [{status}] {author}: {title} · lettering piece "{name}", made on rev {n} / made as a new piece, now at rev {m} / not saved yet / the piece is not there now: out of date |
| (LAb) | Before the list, if one is out of date | Out of date: the piece has been saved since the revision that proposal was made on. A proposal holds the whole piece, so accepting it would undo what was saved since. If it is yours, propose the change again and say which one it replaces; if not, tell the designer. |
| (LAb) | Before the list, if several current ones share a piece | Several open for the same piece ({names}): each holds the whole piece, so accepting one puts the others out of date. |
| (LAb) | After making a proposal, if others are open | Also open for this piece: {last three ids} and {n} more. This one does not include their changes, and accepting one puts the others out of date: tell the designer which one to accept. |
| (LAb) | `render_specimen`, `run_checks` with the id of one for a piece | proposal {id} is for the lettering piece "{name}": look at it with render_lettering {"proposalId": "{id}"} |
| `mcp.error.offline` (LAc) | Connection refused, nothing sent | The Font Lab server does not answer at {url}. Ask the designer to start it, with `bun run dev` (or `bun run server`) from the root of the lab repo, and call the tool again. Do not start a second copy. |
| `mcp.error.lost`, beginning (LAc) | The answer did not arrive | The answer to {tool} did not arrive: the connection to the lab was cut, or the lab went silent. |
| its end (LAc) | The tool only reads | It changes nothing: call it again. |
| (LAc) | It builds | Its files may be half made: call it again to have them whole. |
| (LAc) | It changes something, and nobody can say | The change may have been made all the same. Look with {places} before you call it again: if it is there, do not repeat it. |
| (LAd) | It changes something, and the lab knows the call | It may have been done all the same. Call it again with the same arguments: the lab knows this call and does not do it twice. |
| (LAd) | And the lab was not there the last time | The lab is not running now: ask the designer to start it first. |
| `mcp.error.lost.places` (LAc) | {places} | list_projects / list_proposals / list_lettering / list_history and list_proposals |
| `mcp.progress.waiting` (LAc) | Every 5 s, for who asked | Waiting for {tool}: {n} s so far |
| `mcp.result.owed` (LAd) | Before an answer that was owed | This answers the same call from {n} min ago, whose answer did not reach you. It is of rev {rev}. The project may have changed since: call it again if you want it done anew. |
| `server.error.key.answerGone` (LAd) | 409, `done` | This was already done, and its answer is no longer kept. Look at the project before you send it again. |
| `server.error.key.restarted` (LAd) | 409, `restarted` | The lab has started again since this was first sent, so it may have been done before. Look at the project before you send it again. |
| `server.error.key.otherRequest` (LAd) | 422 | This Idempotency-Key belongs to another request |
| `server.error.key.long` (LAd) | 400 | Idempotency-Key: up to 200 characters |
| `server.error.key.bodyTooLarge` (LAd) | 400, above 16 MB with a key | Request body too large |

"It is of rev {rev}." only when the answer names one. `AGENTS.md`: rule 1 (LAc, "If it says the answer did not arrive, the change may have been made: do what the message says before you call the tool again"), the lettering section (LAb, "accepting one that is out of date would undo what was saved since, so propose yours again, and tell the designer about anybody else's"), and the tool contracts (LAa, LAd). Both READMEs: the row "server does not answer" (LAc).

# Open questions for the owner

1. **`use_project` says it only reads.** *Changed after the attack:* the reason is not the disk; the specification asks whether a tool "modifies its environment", and a client may run read-only tools side by side, so a switch can race with a call that names no project. Recommended: leave the hint, since the other answer is a permission question for each switch, and add to its description "do not call it beside others; or pass project". Not in the patches.
2. **Being asked before a release, the checks and an export (LAa).** Recommended: yes. Unchanged.
3. **64 MB of answers.** Recommended: yes. *Changed:* giving back room no longer walks over every key, and the demo keeps none.
4. **180 s of silence.** Recommended: yes. *Changed:* a slow answer of the lab now counts, so only a lab that says nothing for three minutes is given up.
5. **Should the dashboard send keys too?** Recommended: not here. *Added:* first `X-Lab-Run` must be in `exposeHeaders`, or a page on another origin cannot read it.
6. **New: a stopped call goes on.** In `auto`, a change that the person stopped is still made. Recommended: leave it until L2d can stop a release; a proposal costs nothing, and `auto` was chosen.

# Not run

The whole suite; `scripts/identity.ts` (no engine or pipeline file is touched); Windows and macOS; `run_qa` with a real Font Bakery; a real harness or the SDK's own client; a lab on another computer; a real release over 300 s (a lab that only waits stood in for it); `agent-surface.ts` after each PR by itself (run once, on the five together: 2 min 29 s, 1,279 records where there were 1,265; with its two ports changed for the run); a merge with L0b to L0e.

# A lab that dies with its worker at work

## Second revision: the worker lives as long as its input is open

*After "Attack on the tied worker" (`break-LA.md`) and the Windows runs. It replaces what is below for part 1. Part 2 (the port, the claim) belongs to L0d. The prototype patches are superseded.*

**The rule, in one sentence.** The Python worker, and all that it started, ends when its input closes or it is told to end, whatever it is doing and whatever goes wrong while it ends.

**No flag.** The three scripts that closed the input before reading, and `deco-release.ts`, now ask through `createWorker`, as `ci-build.ts` and `fidelity.ts` already did. There is one client and one behaviour. Feeding the worker by hand with `printf … | python -m fontlab.worker` loses the answers: its first lines say so.

**Confirmed on Windows** (CI, `9a47f06`): the orphan held the port for 12.9 s (`EADDRINUSE`, silence) and wrote 10 more fonts.

### What each file does

| File | What |
| --- | --- |
| `pipeline/fontlab/worker.py` | One thread reads the input, another waits for the end: of the input, or SIGINT, SIGTERM, SIGHUP. It ends the children and then, in a `finally`, the process. The signal handler only puts a number in a queue, so it cannot stop anybody who holds a lock |
| `pipeline/fontlab/qa.py` | Font Bakery runs in a group of its own that is ended whole: `killpg`, or `taskkill /T` with 5 s of limit. Ending never raises. At its own limit too (T3), and then the worker waits for that process alone, not for everybody that has its output |
| `apps/server/src/worker.ts` | `kill()` closes the input and then ends the process. It is the only way a worker is left |
| `scripts/contract.ts`, `slice.ts`, `cubierta.ts`, `deco-release.ts` | Through `createWorker` |

### Every place where the lab leaves a worker (T4)

| When | Path |
| --- | --- |
| A job over its limit | `kill()` |
| It stops talking without ending (`mute`) | `kill()` |
| Writing to it fails | `kill()` |
| Its process ends by itself | `kill()`: **new**. On Windows that process is `uv`, and Python may be alive |
| `rest()`, `stop()`, SIGINT or SIGTERM to the lab | `kill()` |
| The lab is killed, crashes, or `--watch` starts it again | nobody runs anything: the system closes the input |
| L2d's stop button | `kill()`, without changes |

### The four ways of ending

Real lab, real Font Bakery, Linux, in the checks of the demo. ms, median (most); 3 runs before and 5 after.

| How | Python before | Python after | Font Bakery before | Font Bakery after |
| --- | --- | --- | --- | --- |
| Input closed (the lab is killed) | 8,631 (9,613) | 20 (30) | 2,072 (3,691) | 20 (30) |
| SIGINT to all (Ctrl-C) | 209 (214) | 16 (28) | 225 (1,403) | 8 (28) |
| SIGHUP to all (terminal closed) | 13 (18) | 15 (29) | 12 (21) | 12 (17) |
| SIGTERM to the lab alone | 21 (22) | 11 (18) | 1,928 (1,938) | 11 (20) |

In a release, killed at a random moment: before, 3,202 (3,522) ms and 6 (9) fonts more, 3 runs; after, **25 (47) ms and 0 (0) fonts more, 20 runs**. By signal, 20 runs each: 67 ms at most and no font more.

### Two writers in one folder (T7): what is promised

- **This item promises:** once the lab is gone, or has left the worker, its Python stops within one turn of its threads: 67 ms at most in the 100 runs above. After that it writes nothing.
- **It does not promise** anything of a Python that cannot run: a process that was stopped, a machine that sleeps in between. When it wakes it may write for a few ms before it hears the end, and a new lab may have begun by then.
- **What closes it:** a folder name of its own for each run (`build/.next-<id>`), in **L2b**, and `settle` clears the others. Then an old writer has nowhere to write that anybody reads.
- **Not chosen:** a new lab that waits while an old one writes. It cannot know: a folder that is quiet for a second may belong to a stopped process, and a process number may be somebody else's by now.

### Tests

- **`apps/server/src/worker-ends.test.ts`, 22 tests** (new). The real worker, with a job that does not end and a stand-in for Font Bakery that starts another process and lives 100 s. Alone: 3 pass, 19 fail. With the change: 22 pass.
  - T1: seven ways in which ending Font Bakery can go wrong. T2: three signals, not on Windows. T3: a limit of 1 s, also when the group cannot be ended. T4: a job over its limit, `rest()`, and what is in between ending by itself, through `uv`, through a process that passes nothing on, and through one that does not even end.
  - **What Linux cannot tell apart:** Bun 1.3.10 closes the input by itself when the process it started ends. So the explicit close is held only by the process that does not end, and `kill()` where a process ends by itself by no test here (taken out, all pass). Whether Bun does the same on Windows is not known; closing it ourselves does not depend on that.
  - On Windows 19 run. "in the middle of the checks" is the first time that `taskkill` runs anywhere.
- **`gone.test.ts`** (on `lad-lost-answers`): the port can be listened on within 5 s of the kill, and at most 1 font more of 12 is written (0 in 20 runs; one may have been on its way). What was asserted stays.
- **The same fonts:** `identity.ts` the same; 93 fonts of the four scripts and `ci-build.ts demo` equal table by table, but for the times and the checksum in `head`, which change with every build. The checks give the same counts. One Font Bakery message of `cubierta` lists its examples in another order, as it does between two runs without the change.

### Base and order

- **On `main`, `577360d`.** It does not wait for the LA stack. It applies as it is on `l0a-whole-writes`, `l0a2-accept-once`, L1, L2a, L3a, L4b and `lad-lost-answers`: `worker.ts` is the same file in all of them.
- `tied-worker-gone.patch` goes on `lad-lost-answers` once this is merged into it. Alone it fails, as it must.
- **Before L2b and L2d.** L2d's patch applies on top.
- **L0b and L0c** touch the same lines of `worker.ts` and need a merge by hand: where a process ends by itself, `proc = null` is now `kill()`. In L0c, whose `kill` counts, that call must be `kill(true)`, or it counts twice.

**Tasks by model.** 1. Sonnet: a branch from `main`; `tied-worker-tests.patch`, see 19 fail; `tied-worker-change.patch`; `extract.ts`; the pull request, with the table of the four ways and the `[measured]` lines of both systems. 2. Haiku: both `tsc`, `identity.ts`, the four scripts, the whole suite. 3. An Opus who did not write this: review. Targets: `taskkill` in the Windows log; signals while a child is being started; importing C libraries while a thread waits on the input on Windows. 4. Sonnet: `tied-worker-gone.patch` when `main` reaches the LA stack.

**Kind.** Internal: no text and nothing in the API. **Risk.** Low to medium. All that Python does for the lab passes through here, and a worker that ended by mistake would lose a job; it does so only when the lab closes its input or a signal comes. `os._exit` skips Python's own cleaning, so one or two small folders of the checks stay in the system's temporary folder. **Way back.** Revert the change; the scripts can stay as they are.

**Not run anywhere:** Windows (`taskkill`, `uv` ended without telling Python) until CI does; macOS, where `killpg` is the same call but CI only looks at it after the merge; a real Font Bakery past its 10 minutes; closing the console window on Windows.

---

*What follows is the first revision, kept for its reasons.*

*Added after the Windows runs of LAd (`7aa5c58`). An item of its own, not part of LA0 to LAd. A design, with a prototype (`LA-tied-worker-prototype.patch`, on `7aa5c58`) that was run on Linux only.*

**Goal.** Nothing the lab started outlives it: not on its port, not in its folders.

**The defect.** `pipeline/fontlab/worker.py` reads its input only between jobs. When the lab ends hard (killed, a crash, the terminal closed), Python goes on until its job is over, and nobody is left to apply the job's limit (300 s a release, 1,500 s the checks).

| Killed during | Python lives on (Linux, run) | It leaves |
| --- | --- | --- |
| nothing (idle) | 0.1 s | nothing |
| a release of the demo | 3.4 to 4.7 s | goes on writing: 10 more font files in `build/` |
| the checks of the demo | 5 to 10 s, with Font Bakery and what it starts | nothing more |

- **On Windows** the lab's port very likely goes with it. Measured in CI: a child started while a process listens holds that process's port. Read, not measured: the direct children die with the lab, but Python is a child of `uv` and does not. `gone.test.ts` (`LAd-win2-tests.patch`) now measures it: see its line `lab killed while the worker works`.
- **On every system**, a lab started again at once shares `projects/<id>/build` with the orphan. A release there begins by emptying the folder, and the orphan writes files of the same names, from an older revision, among the new ones (read, not reproduced).

## What still holds something after a hard end

| Who | Port (Windows) | Files | With this item |
| --- | --- | --- | --- |
| Drawing process, image process | no: direct children, they end with the lab (CI: refused 46 ms later) | none | the same |
| `uv` | no, a direct child (read) | none | the same |
| Python worker | very likely | `build/` | ends in 20 to 55 ms (run) |
| Font Bakery and what it starts | no: Python passes on only the three standard handles (its documentation) | its temporary folder | ended with the worker |
| `build/` half made | — | stays; `release.json` is written last, so it does not count as a release | the same |
| Temporary folders of the checks | — | today removed at the end of the job | 1 or 2 small ones stay in the system's temporary folder |

## What the designer meets when starting the lab again

`EADDRINUSE`, thrown at `Bun.serve` in `apps/server/src/index.ts`: a trace in the terminal, `Failed to start server. Is port 4317 in use?`. With `bun run server` or `bun run dev` the process does **not** end: `--watch` waits for a file to change (run). The dashboard comes up and finds nobody.

## With L0d (one lab per folder)

- **An orphan is not taken for a second lab.** The claim is a lock of the lab's own process. SQLite does not pass the handle on (read), so the orphan never holds it, and the new lab gets the claim at once.
- **But then it meets the port, and the reverse happens.** L0d takes the claim first and listens after. If listening fails under `--watch`, the process stays alive **with the claim**. Run with a stand-in: a second one got `SQLITE_BUSY` from a process that served nobody. The designer would read "another lab is already using this projects folder", without an address, for a lab that is not there. **L0d needs this whether or not the rest is built:** when listening fails, let go of the claim, say why, and `process.exit(1)`.
- **Wait for the port as for the claim.** A lab that holds the claim and finds the port taken tries again for up to `CLAIM_WAIT` (6 s). This item makes that enough: the orphan ends in well under a second.
- **After the wait,** one sentence instead of the trace. Proposed: `[font-lab] port {port} is taken by another program, not by a lab on this projects folder. Stop it, or start the lab on another port with PORT={other}.` It is true because the claim was free. A read-only lab takes no claim, so it says only that the port is taken.

## The change

| File | What |
| --- | --- |
| `pipeline/fontlab/worker.py` | With `--tied`, a thread reads the input; at its end it ends the checks' processes and the worker (`os._exit`), also in the middle of a job |
| `pipeline/fontlab/qa.py` | Font Bakery runs in a group of its own that can be ended whole (`killpg`; `taskkill /T` on Windows). It and OTS get no input: on Windows a child that inherits an input another thread is reading may hang when it starts (from general knowledge of Windows, not checked) |
| `apps/server/src/worker.ts` | Starts the worker with `--tied`. `kill()` also closes its input: on Windows, ending `uv` for a job over its limit leaves Python alive in the same way (read) |
| `apps/server/src/index.ts` | **On L0d:** wait for the port, the sentence, let go of the claim, exit 1 |

**Why `--tied` and not always.** `scripts/contract.ts`, `slice.ts`, `cubierta.ts` and `deco-release.ts` write their requests, close the input and then read the answers. Without the flag the first version broke `contract.ts` (run: no answer at all).

**Not chosen.**

- A socket that children do not inherit: right, but it belongs to Bun. Worth reporting there.
- Starting Python without `uv`: a direct child would end with the lab on Windows, but not on Linux or macOS, and the lab would have to find the environment by itself.
- Looking for the orphan's process number and ending it: numbers are used again, so it could end somebody else's program.

## The test that fails first

- **`gone.test.ts`, the test that only measures today.** Its measurement becomes an assertion: after the kill, all processes of the lab are over within 5 s and no font was written after that, and the port can be listened on. On Linux today a release of the demo ends in 3.4 to 4.7 s, so the job has to be a longer one, or the limit 2 s. With the prototype (run): 18 ms and 0 fonts.
- **The same during the checks,** waiting for Font Bakery's process; nothing it started is left. Without `killpg` one process was left (run).
- **`worker.test` in `apps/server`:** a worker without the flag answers all that was asked before its input closed.
- **On L0d:** with the port held for 2 s the lab starts; held for good, it says the sentence, exits 1, and the claim is free. Under `--watch` too.

All run on both systems in CI. The first is the proof for Windows.

## Kind, risk and way back

- **First part (worker): internal.** No text, and nothing in the API. The designer sees only that the lab starts again at once.
- **Second part (port): the designer sees a new sentence** in the terminal and a short wait. It goes with L0d and needs a yes to the text.
- **Risk.** Low to medium. A worker that ended by mistake would cut a release: it does so only when its input closes, which only the lab does. `os._exit` skips Python's own cleaning, so a font may be half written in a `build/` that did not count anyway. The path with `taskkill` has not run anywhere.
- **Way back.** Take `--tied` out of `worker.ts`: the worker is then as before.

**Order.** The first part is on its own and can go at any time after LAd (L0c also touches `kill()` in `worker.ts`: a line or two to merge). The second is a change to L0d before it is built.

**Tasks by model.**

1. Sonnet: the tests; see them fail; the first part from the prototype, with `kill()` closing the input. Its pull request shows the measured lines of both systems.
2. Sonnet: the second part, inside L0d's branch, with its row in the audit.
3. Haiku: both `tsc`, `extract.ts --strict`, `scripts/contract.ts` and `scripts/identity.ts` against `main`, the whole suite.
4. An Opus who did not write this: review. Targets: the thread that reads the input beside `fontTools` and `skia-pathops` on Windows; `taskkill` on a process already gone; a release cut in the middle and made again.

**For the owner.** One question, for the second part: the sentence above and up to 6 s of waiting when the port is taken. Recommended: yes.
