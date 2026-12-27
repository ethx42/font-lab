# L2. A release you can trust: it answers, it keeps the last good files, it can be stopped, and its report is fair

Defects B010, B028, B070, B077, in four pull requests:

| PR | Defect | Kind | Needs |
| --- | --- | --- | --- |
| **L2a** | B077, a release hangs after a download | **Internal**: may be merged once green | nothing |
| **L2b** | B010, a failed release destroys the last one | Changes what the designer sees: **waits** | L2a |
| **L2c** | B070, a check that broke counts as a fault | Changes what the designer sees: **waits** | nothing: it can go at any time, before, between or after the others |
| **L2d** | B028, wait for an export, or stop it | Changes what the designer sees: **waits** | L2a and L2b (stopping is safe only when the previous files stay) |

**Order:** L2a, L2b, L2d. **Way back, in order:** L2d, then L2b, then L2a. L2c can be reverted at any time. Reverting L2b under L2d would leave a stop that destroys the files; reverting L2a under L2b brings back the hang.

The patches `L2a-final.patch` (on `main`, 8f507c2), `L2b-final.patch` (on L2a), `L2c-final.patch` (on `main`) and `L2d-final.patch` (on L2a and L2b) hold everything, tests and settled rows included. Each applies cleanly where it says. When L2c meets the other three, only the two generated files conflict (`docs/copy-audit/inventory.json`, `extraction-summary.json`): run `bun scripts/copy-audit/extract.ts` again. Tried: with all four, `--strict` has no problems and both `tsc` are clean.

**Bun.** Everything here ran on Bun 1.3.10, the version of CI (`.github/workflows/ci.yml`), put first in `PATH` so that child processes use it too. The first test of L2a proves its fix **only** on 1.3.10.

**Results, each PR on its own base.** `bunx tsc -p tsconfig.json` and `bunx tsc -p apps/web` clean; `extract.ts --strict` without problems; `scripts/identity.ts` gives the same file as `main`; the test files touched pass. With all four together, the whole suite (`bun run test`): 897 pass, 0 fail, 74 files.

**Not tried anywhere:** Windows, macOS, Firefox, WebKit, a real Font Bakery ERROR (the answers were written by hand), an antivirus or another program really holding files during the swap (simulated in a test), and the walk of `scripts/copy-audit/walk/`.

---

# L2a. A release answers after a download

**Goal.** Download files and release another typeface, in any order, without starting the lab again.

**The defect (B077): cause found and reproduced.**

- On Linux with Bun 1.3.10 and a real server: a release, a GET of one of its files, a release. The second never answers. The finding says "another typeface"; the **same** typeface hangs too. Releases without a download between them are fine.
- Where it waits: `drawRelease`. The child process draws and writes its whole answer, but the loop `for await (const chunk of p.stdout)` (`apps/server/src/worker.ts:67`) has already ended, so nobody reads it. The job waits for its own limit, 600 s (`DRAW_LIMITS.release`, `apps/server/src/ir.ts:10`), and the jobs behind it queue.
- Why a download does it: the files route answers `new Response(file)` with a `Bun.file` (`apps/server/src/app.ts:273`; the audit cites the start of the route, 265). Hono rewraps the response to add headers, which turns the file into a stream; on 1.3.10 that ends the reading of the child's output. With bytes it does not happen. On 1.4.5 it never happens. Why, inside Bun, was not looked for. The audit saw it on a Mac with the same Bun; not checked there.

**Scope.** (A) The files route sends bytes, not a stream: the cause goes. (B) A process whose output ends **or breaks** is replaced at once: if anything else ever cuts the pipe, the job fails in a moment. (C) In the files route, only a file that is missing, or a folder, is a 404; any other read error is not.

**Not in scope.**
- *Range requests.* Measured on `main` with 1.3.10: `Range` is ignored (200, the whole file, `Transfer-Encoding: chunked`), so there is no 206 to keep, and it stays as it is. On 1.4.5 `main` does answer 206 and 416; with L2a it would answer 200 with the whole file.
- Raising the Bun of CI; taking `fresh` off the states of the walk.

**Files.** `.github/workflows/ci.yml`, `apps/server/src/app.ts`, `apps/server/src/limits.test.ts`, `apps/server/src/server.test.ts`, `apps/server/src/worker.ts`, `docs/copy-audit/decisions/server.json`, `docs/copy-audit/extraction-summary.json`, `docs/copy-audit/inventory.json`

**Depends on.** Nothing. PR 9 also edits `worker.ts` and `app.ts` (errors), in other lines. L1 and L3: no file shared but the decisions and generated files.

**Write this test first.** Four tests.

`apps/server/src/limits.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/limits.test.ts
+++ b/apps/server/src/limits.test.ts
@@ -6,6 +6,7 @@ import { DEFAULT_PARAMS, newProject, type Project } from '@lab/engine'
 import { LIQUID_START, STARTS, fromPiece, newComposition } from '@lab/lettering'
 import { createApp } from './app'
 import type { HttpError } from './errors'
+import { PIPELINE_DIR } from './config'
 import { checkProject } from './gate'
 import { drawIR, renderPng } from './ir'
 import { createLab } from './lab'
@@ -150,6 +151,31 @@ describe('a drawing that does not end', () => {
     expect((await asked[1]).ttf.length).toBeGreaterThan(1000)
     await asked[0]
   })
+  test('a process that stops talking without ending is replaced, and nobody waits for the limit', async () => {
+    // answers until it is told `mute`; then it closes its output and goes on living, which is what the lab sees when it loses the pipe of a process.
+    // in Python, because Bun 1.3.10 does not let a script close its own output; and not the python of .venv, which on Windows is a launcher that keeps the output open
+    const venv = join(PIPELINE_DIR, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
+    const python = Bun.spawnSync([venv, '-c', 'import sys; print(sys._base_executable)']).stdout.toString().trim()
+    const talk = ['import json, os, sys', 'for line in sys.stdin:', '    job = json.loads(line)', "    if job['cmd'] == 'mute': os.close(1)", "    else: os.write(1, (json.dumps({'id': job['id'], 'ok': True, 'result': job['cmd']}) + '\\n').encode())"].join('\n')
+    const w = createWorker('mudo', { cmd: [python, '-u', '-c', talk] }), t0 = performance.now()
+    expect(await w.request('a')).toBe('a')
+    const lost = await w.request('mute', {}, 20_000).catch((e: Error) => e.message)
+    expect([lost, performance.now() - t0 < 10_000]).toEqual([expect.stringContaining('mudo'), true])
+    expect(await w.request('b')).toBe('b')
+    w.stop()
+  }, 40_000)
+  test('an output that breaks counts as one that ends', async () => {
+    const was = Bun.spawn, killed: string[] = []
+    Bun.spawn = (() => ({ stdin: { write: () => {}, flush: () => {} }, stdout: new ReadableStream({ start: (c) => void setTimeout(() => c.error(new Error('broken pipe')), 20) }), exited: new Promise(() => {}), kill: () => killed.push('killed') })) as never
+    try {
+      const w = createWorker('roto', { cmd: ['x'] }), t0 = performance.now()
+      const lost = await w.request('a', {}, 5000).catch((e: Error) => e.message)
+      expect([lost, performance.now() - t0 < 2000, killed]).toEqual([expect.stringContaining('roto'), true, ['killed']])
+      w.stop()
+    } finally {
+      Bun.spawn = was
+    }
+  })
   test('previews, specimens and releases recover', async () => {
     const rows = [{ params: DEFAULT_PARAMS }]
     expect([await drawIR(p, { wght: 400 }, 1).catch((e) => e.status), await renderPng(p, { text: 'n', rows }, 1).catch((e) => e.status), await drawIR(p, undefined, 1).catch((e) => e.status)]).toEqual([503, 503, 503])
```

`apps/server/src/server.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/server.test.ts
+++ b/apps/server/src/server.test.ts
@@ -333,4 +333,31 @@ describe('python worker', () => {
     },
     240_000,
   )
+
+  // Proves the fix only on Bun 1.3.10, the version of CI: there, a file sent as a stream ends the pipe of a drawing process, and the
+  // release after a download waited 600 s. On 1.4.5 it passes without the fix. When CI changes version, see the note beside `bun-version` in ci.yml
+  test(
+    'a release answers after a file of another one is downloaded',
+    async () => {
+      await lab.store.create('Vecina', 'vecina')
+      const first: Release = await (await req('/api/projects/vecina/release', { json: {} })).json()
+      for (const { url } of first.files) expect((await (await req(url)).arrayBuffer()).byteLength).toBeGreaterThan(0)
+      const next = await Promise.race([(async () => (await req('/api/projects/demo/release', { json: {} })).status)(), Bun.sleep(60_000).then(() => 'no answer in 60 s')])
+      expect(next).toBe(200)
+    },
+    240_000,
+  )
+
+  test('a release file that is not there, or is a folder, is a 404; one that cannot be read is not', async () => {
+    const build = join(root, 'demo', 'build'), was = Bun.file
+    await Bun.write(join(build, 'static', 'held.ttf'), 'x')
+    expect([(await req('/files/demo/build/static/no.ttf')).status, (await req('/files/demo/build/static')).status, (await req('/files/demo/build/static/held.ttf')).status]).toEqual([404, 404, 200])
+    Bun.file = ((path: string) => Object.assign(was(path), String(path).endsWith('held.ttf') && { bytes: async () => { throw Object.assign(new Error('held'), { code: 'EBUSY' }) } })) as never
+    try {
+      expect((await req('/files/demo/build/static/held.ttf')).status).toBe(500)
+    } finally {
+      Bun.file = was
+      await rm(join(build, 'static', 'held.ttf'))
+    }
+  })
 })
```

Commands: `bun test apps/server/src/server.test.ts --timeout 60000 -t "after a file of another one|a release file that is not there"` and `bun test apps/server/src/limits.test.ts --timeout 60000 -t "stops talking|output that breaks"`. Seen failing on `main` with 1.3.10:

```
Expected: 200
Received: "no answer in 60 s"
(fail) a release answers after a file of another one is downloaded [68844.47ms]
Expected: 500
Received: 200
(fail) a release file that is not there, or is a folder, is a 404; one that cannot be read is not [11.48ms]
- Expected  - 2   (it waited for the limit: «Tardó más de 20 s…», false)
(fail) a process that stops talking without ending is replaced, and nobody waits for the limit [20063.55ms]
error: broken pipe   (unhandled)
(fail) an output that breaks counts as one that ends [23.41ms]
```

On 1.4.5 the first passes on `main` and the other three fail.

The Python helper of the third test asks the interpreter for `sys._base_executable`, so that on Windows it does not go through the launcher of the virtual environment. **CI on Windows is its first run there.**

**The change.** In B a process that ends by itself also ends its output, and must still give its own error with its code: hence the wait of up to 250 ms for `exited`.

```diff
--- a/.github/workflows/ci.yml
+++ b/.github/workflows/ci.yml
@@ -34,7 +34,11 @@ jobs:
 
       - uses: oven-sh/setup-bun@v2
         with:
-          bun-version: 1.3.10 # local toolchain version; the repo has no packageManager, engines or .bun-version
+          # local toolchain version; the repo has no packageManager, engines or .bun-version
+          # 1.3.10 is the version that proves the test 'a release answers after a file of another one is downloaded' (server.test.ts):
+          # on 1.4.5 it passes without the fix too. To raise it, run that test on the new version with the fix taken out of the files route
+          # in app.ts: if it passes, the test proves nothing any more, so say so in its comment; keep the test and the fix
+          bun-version: 1.3.10
 
       - name: Cache Bun packages
         uses: actions/cache@v6
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -269,8 +269,10 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     const rel = decodeURIComponent(new URL(c.req.url).pathname.split('/build/').slice(1).join('/build/'))
     const full = resolve(base, rel)
     const file = Bun.file(full)
-    if (!full.startsWith(base + sep) || !(await file.exists())) throw notFound('file')
-    return new Response(file, { headers: { 'Content-Type': file.type, 'Cache-Control': 'no-cache', 'Content-Security-Policy': FILES_CSP, 'X-Content-Type-Options': 'nosniff' } })
+    // whole and not as a stream: with one, Bun 1.3.10 stops listening to the processes that draw, and the next release never answers
+    const bytes = full.startsWith(base + sep) && (await file.exists()) ? await file.bytes().catch((e) => { if (e.code !== 'ENOENT') throw e }) : undefined
+    if (!bytes) throw notFound('file')
+    return new Response(bytes, { headers: { 'Content-Type': file.type, 'Cache-Control': 'no-cache', 'Content-Security-Policy': FILES_CSP, 'X-Content-Type-Options': 'nosniff' } })
   })
 
   return app
--- a/apps/server/src/worker.ts
+++ b/apps/server/src/worker.ts
@@ -58,22 +58,37 @@ export const createWorker = (name: string, opts: { cwd?: string; cmd?: string[]
     pump()
   }
 
+  /** Nothing more can be heard from it, though it may be alive: another takes its place now, not when the limit of its job is up. */
+  const mute = async (p: NonNullable<typeof proc>) => {
+    // one that is ending says why with its code
+    if (proc === p && current) await Promise.race([p.exited, Bun.sleep(250)])
+    if (proc !== p) return
+    console.error(`[${name}] output ended: restarting`)
+    fail(new WorkerError(`${name} worker stopped`))
+    kill()
+    if (!stopped) pump()
+  }
+
   const start = () => {
     const p = Bun.spawn(cmd, { cwd: opts.cwd ?? PIPELINE_DIR, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
     proc = p
     void (async () => {
       const dec = new TextDecoder()
       let buf = ''
-      for await (const chunk of p.stdout) {
-        const seen = buf.length
-        buf += dec.decode(chunk, { stream: true })
-        for (let i = buf.indexOf('\n', seen); i >= 0; i = buf.indexOf('\n')) {
-          const line = buf.slice(0, i)
-          buf = buf.slice(i + 1)
-          if (proc === p && line.trim()) onLine(line)
+      try {
+        for await (const chunk of p.stdout) {
+          const seen = buf.length
+          buf += dec.decode(chunk, { stream: true })
+          for (let i = buf.indexOf('\n', seen); i >= 0; i = buf.indexOf('\n')) {
+            const line = buf.slice(0, i)
+            buf = buf.slice(i + 1)
+            if (proc === p && line.trim()) onLine(line)
+          }
         }
+      } finally {
+        await mute(p)
       }
-    })()
+    })().catch((e) => console.error(e))
     void p.exited.then((code) => {
       if (proc !== p) return
       proc = null
```

Must not change: the headers of the route, the 404 for a missing file or a path outside `build/`, the texts of the errors.

**Tasks by model.** The "always" tasks of the plan (test, change, rows: Sonnet), plus:

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Run the four tests on 1.3.10 before and after | Haiku | the commands above | the results |
| Review: can B kill a healthy process? | Opus | the diff of `worker.ts` | findings |

**Rules and decisions.** No text on screen changes. `server:worker.ts:beed361b~3` is a copy of `server.error.worker.stopped`, which the code now says in four places: the notes that said "the three places" say four. `server:worker.ts:ca495813`, a line of the console, is `server.log.worker.outputEnded`, `remove` (it stays in the code, in English). No rule of `rules.ts` changes.

**Acceptance check.** The standard checks. In a throwaway lab on 1.3.10: release, click a file, open another typeface, Tab to «Generar release», Enter: the files appear in seconds.

**Risk and way back.** A file is read whole into memory: tens or hundreds of KB each. Nothing is written differently. Revert the commit (after L2d and L2b).

**Kind.** Internal. All that the designer could notice: a wait that never ended now ends; the browser knows the size of a download; if a drawing process loses its output, the error that exists today comes in a moment, not after minutes.

---

# L2b. A failed release leaves the previous files

**Goal.** The last good export is there until a new one is whole.

**The defect (B010).** Confirmed: `build` (`apps/server/src/release.ts:203`) erases the folder at line 208, before drawing. After a failure `build/` is empty and the page still lists the old files, with links that give 404.

**How it works.**

- The new release is made in `build/.next`, inside `build/` so that git ignores it and the bin takes it along.
- `release.json` says that a release is whole: the first to leave and the last to arrive.
- Order: `settle` (repair and clean) → draw, compile and write in `.next` → `swap` (the old to `.last`, the new to `build/`) → `settle`.
- **If what an earlier swap left cannot be cleared, the release stops before drawing** with its own error (409). The same error if the swap itself is refused. It is not the Trash's `server.error.trash.folderLocked`, which speaks of the folder of the project.
- A failure before the swap erases only `.next`; in the middle of it, the old files go back.
- A crash is repaired at the start of the next release, even if that one then fails.
- **Who says that the files are there: the server.** Its error carries `kept: true` only when, after the repair, `build/release.json` is in its place. The page shows «Los archivos anteriores siguen ahí.» only on that. After a lost connection, a timeout, or a swap whose repair also failed, it says nothing about files.
- The bin: a release caught by a crash in mid-swap travels with its `.last`. `relabel` treats `build/.last/release.json` like `build/release.json`, so that a restore under another id does not bring back the paths of another project.
- Who else reads `build/`: `qa` (same queue per project, so never during a swap; it reads the absolute `paths` of `release.json`, written with the final folder).

**Consequence for the designer:** `build/lettering/`, where the agent's exported pieces go, is no longer erased by a release.

**Known limits.** After a crash in mid-swap, `/files` gives 404 for what had moved, until the next release; and a file that only the new release had can stay in `build/`, listed nowhere, until the next good one. Windows retries a refused move for about 3 s before giving up; not tried there.

**Not in scope.** Keeping more than one release; the other texts of the card (PR 10 on).

**Files.** `apps/server/src/app.ts`, `apps/server/src/release.ts`, `apps/server/src/server.test.ts`, `apps/server/src/trash.test.ts`, `apps/server/src/trash.ts`, `apps/web/src/components/ReleaseJob.tsx`, `apps/web/src/lib/actions.ts`, `apps/web/src/lib/release.test.ts`, `apps/web/src/modes/Release.tsx`, `docs/copy-audit/decisions/server.json`, `docs/copy-audit/decisions/settled.md`, `docs/copy-audit/decisions/web.json`, `docs/copy-audit/extraction-summary.json`, `docs/copy-audit/inventory.json`, `scripts/copy-audit/lib/rules.ts`, `scripts/copy-audit/lib/surfaces.ts`

**Depends on.** L2a. Shared files:
- **L3** edits `apps/server/src/trash.ts` in `trashOf` (`ids`, `describe`, `list`, `erase`, about lines 67-105 of `main`). L2b touches three other places: a constant before `GOING` (about line 17), the word `export` at `move` (line 28), and one line of `relabel` (line 55). Whoever comes second rebases; no function is shared.
- **PR 3** edits `releaseProblem`, `pairProblem` and the first lines of `build`: by hand. **PR 9** edits `onError` of `app.ts`: keep `kept` in both replies.

**Write this test first.** Five tests. `ReleaseError` lives in its own file because a test that imports `modes/Release` also loads the workers that dress letters, which breaks `skin.test.ts` in the same process.

`apps/server/src/server.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/server.test.ts
+++ b/apps/server/src/server.test.ts
@@ -1,11 +1,13 @@
 import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
-import { mkdtemp, rm } from 'node:fs/promises'
+import { existsSync } from 'node:fs'
+import { mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
 import { tmpdir } from 'node:os'
 import { join } from 'node:path'
 import type { FontIR, Project } from '@lab/engine'
 import { createApp } from './app'
+import { HttpError } from './errors'
 import { createLab } from './lab'
-import { fontsCss, specimenHtml, type Release } from './release'
+import { disk, fontsCss, specimenHtml, type Release } from './release'
 import { renderSvg } from './render'
 
 let root: string
@@ -360,4 +362,76 @@ describe('python worker', () => {
       await rm(join(build, 'static', 'held.ttf'))
     }
   })
+
+  test(
+    'a release that fails leaves the files of the one before and says so, and what a crash left half way is put right',
+    async () => {
+      const build = join(root, 'cuidada', 'build'), files = async () => (await readdir(build, { recursive: true })).map((f) => f.replaceAll('\\', '/')).sort()
+      const at = async (path: string) => Bun.hash(await Bun.file(join(build, path)).bytes().catch(() => ''))
+      const p = await lab.store.create('Cuidada', 'cuidada'), release = () => req('/api/projects/cuidada/release', { json: {} })
+      // the compiler refuses these features, after the letters are drawn
+      const broken = await lab.store.save({ ...p, features: { extra: 'feature liga { sub nada' } }, { author: 'designer', message: 'x' })
+      const none = await release()
+      expect([none.status, Object.keys(await none.json()), await files()]).toEqual([400, ['error'], []])
+
+      const good = await lab.store.save({ ...broken, features: { extra: '' } }, { author: 'designer', message: 'x' })
+      const first: Release = await (await release()).json(), font = first.files.find((f) => f.kind === 'ttf')!
+      await Bun.write(join(build, 'lettering', 'nasqa.svg'), '<svg/>')
+      const kept = await files(), was = await at(font.name)
+      expect(kept.filter((f) => f.startsWith('.'))).toEqual([])
+
+      const again = await lab.store.save({ ...good, features: broken.features }, { author: 'designer', message: 'x' })
+      const failed = await release()
+      expect([await files(), await at(font.name), (await req(font.url)).status]).toEqual([kept, was, 200])
+      expect([failed.status, await failed.json()]).toEqual([400, { error: expect.any(String), kept: true }])
+
+      // the lab was closed while the new files were taking the place of the old ones
+      await mkdir(join(build, '.last'))
+      for (const f of ['release.json', 'static', 'fonts.css']) await rename(join(build, f), join(build, '.last', f))
+      await Bun.write(join(build, 'static', 'half.ttf'), 'x')
+      await Bun.write(join(build, '.next', 'web', 'half.woff2'), 'x')
+      expect(await (await release()).json()).toMatchObject({ kept: true })
+      expect([await files(), await at(font.name)]).toEqual([kept, was])
+
+      await lab.store.save({ ...again, features: { extra: '' }, meta: { ...p.meta, family: 'Cuidada Dos' } }, { author: 'designer', message: 'x' })
+      const last: Release = await (await release()).json(), now = await files(), { paths } = await Bun.file(join(build, 'release.json')).json()
+      expect([now.includes(font.name), now.includes('lettering/nasqa.svg'), now.filter((f) => f.startsWith('.'))]).toEqual([false, true, []])
+      expect([last.files.every((f) => now.includes(f.name)), paths.length > 0 && paths.every((f: string) => existsSync(f))]).toEqual([true, true])
+    },
+    240_000,
+  )
+
+  test(
+    'files that another program holds: the release says it at once, and never says that the old ones are there when they are not',
+    async () => {
+      await lab.store.create('Tomada', 'tomada')
+      const build = join(root, 'tomada', 'build'), real = { ...disk }, release = async () => { const r = await req('/api/projects/tomada/release', { json: {} }); return { status: r.status, body: (await r.json()) as { error?: string; kept?: boolean } } }
+      const whole = async () => (await readdir(build)).sort(), locked = async () => { throw new HttpError(409, 'the folder of the project is open') }
+      expect((await release()).status).toBe(200)
+      const kept = await whole()
+      try {
+        // what an earlier swap left cannot be cleared: no minutes of drawing for nothing
+        await Bun.write(join(build, '.last', 'static', 'old.ttf'), 'x')
+        disk.erase = async () => { throw new Error('EBUSY') }
+        const t0 = performance.now(), stuck = await release()
+        expect([stuck.status, stuck.body.error, stuck.body.kept, performance.now() - t0 < 500]).toEqual([409, expect.stringContaining('exportación anterior'), true, true])
+        expect(existsSync(join(build, '.next'))).toBe(false)
+        disk.erase = real.erase
+
+        // one file held in the middle of the swap: the ones that had moved go back
+        disk.move = (from, to) => (from.includes('.next') && from.endsWith('web') ? locked() : real.move(from, to))
+        const half = await release()
+        expect([half.status, half.body.error, half.body.kept, await whole()]).toEqual([409, expect.stringContaining('exportación anterior'), true, kept])
+
+        // and when they cannot go back either, nothing is promised
+        disk.move = (from, to) => (from.endsWith('web') && !to.includes('.last') ? locked() : real.move(from, to))
+        const lost = await release()
+        expect([lost.status, 'kept' in lost.body, existsSync(join(build, 'release.json'))]).toEqual([409, false, false])
+      } finally {
+        Object.assign(disk, real)
+      }
+      expect([(await release()).status, await whole()]).toEqual([200, kept])
+    },
+    240_000,
+  )
 })
```

`apps/server/src/trash.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/trash.test.ts
+++ b/apps/server/src/trash.test.ts
@@ -65,6 +65,20 @@ test('with its id taken it comes back under a free one, and everything inside kn
   expect((await call('GET', '/api/projects/una')).body.rev).toBe(0)
 })
 
+test('a release caught by a crash in the middle of its swap does not come back with the paths of another project', async () => {
+  await lab.store.create('Cruce', 'cruce')
+  const manifest = JSON.stringify({ paths: [at('cruce', 'build', 'static', 'x.ttf')] })
+  await Bun.write(at('cruce', 'build', '.last', 'release.json'), manifest)
+  await Bun.write(at('cruce', 'build', '.last', 'static', 'x.ttf'), 'x')
+  const { entry } = (await call('DELETE', '/api/projects/cruce')).body
+  const other = await lab.store.create('Otro cruce', 'cruce')
+  expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe('cruce-2')
+  // a release that is refused before it draws still puts right what the crash left
+  await lab.store.save({ ...(await lab.store.get('cruce-2')), glyphEdits: { n: { drawing: { kind: 'outline', masters: Object.fromEntries(other.masters.map((m) => [m.id, { d: '', adv: 340 }])) } } } } as Project, { author: 'designer', message: 'x' })
+  const refused = await call('POST', '/api/projects/cruce-2/release', {})
+  expect([refused.status, 'kept' in refused.body, (await readdir(at('cruce-2', 'build'))).sort()]).toEqual([409, false, ['release.cruce.json', 'static']])
+})
+
 test('a restore cut short after the relabel is finished by the next one, under whatever id is free', async () => {
   await lab.store.create('Corta', 'corta')
   await piece('corta', 'a', 'corta')
```

`apps/web/src/lib/release.test.ts` (new file):

```ts
/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { newProject } from '@lab/engine'
import { ReleaseError } from '../components/ReleaseJob'
import { runRelease, useJobs } from './actions'
import { useStore } from './store'

const real = { fetch: globalThis.fetch, timeout: AbortSignal.timeout }
beforeEach(() => {
  useStore.setState({ project: newProject('x', 'X'), server: 'online', readOnly: false, dirty: false })
  useJobs.setState({ qa: { status: 'idle' }, release: { status: 'idle' } })
})
afterEach(() => { globalThis.fetch = real.fetch; AbortSignal.timeout = real.timeout })
const reply = (body: unknown, status = 200) => { globalThis.fetch = (async () => Response.json(body, { status })) as never }
const files = { rev: 3, files: [{ name: 'a.ttf', bytes: 1, kind: 'ttf', url: '/a' }], css: '' }
const shown = () => { const { status, error, kept } = useJobs.getState().release; return [status, renderToStaticMarkup(ReleaseError({ error, kept }))] }
const PROMISE = 'Los archivos anteriores siguen ahí.'

test('the page says that the previous files are there only when the lab says it', async () => {
  reply(files)
  await runRelease()
  reply({ error: 'no', kept: true }, 500)
  await runRelease()
  expect(shown()).toEqual(['error', expect.stringContaining(PROMISE)])
  expect(useJobs.getState().release.result?.files.length).toBe(1)

  reply({ error: 'no' }, 409)
  await runRelease()
  expect(shown()).toEqual(['error', expect.not.stringContaining(PROMISE)])
})

test('an export whose answer is lost, or does not come in time, says nothing of the files', async () => {
  reply(files)
  await runRelease()
  globalThis.fetch = (async () => { throw new TypeError('Failed to fetch') }) as never
  await runRelease()
  expect(shown()).toEqual(['error', expect.not.stringContaining(PROMISE)])

  AbortSignal.timeout = () => AbortSignal.abort(new DOMException('signal timed out', 'TimeoutError'))
  globalThis.fetch = (async (_: string, init: RequestInit) => { throw init.signal!.reason }) as never
  await runRelease()
  expect(shown()).toEqual(['error', expect.not.stringContaining(PROMISE)])
})
```

Commands: `bun test apps/server/src/server.test.ts --timeout 60000 -t "leaves the files of the one before|files that another program holds"`, `bun test apps/server/src/trash.test.ts -t "middle of its swap"`, `bun test apps/web/src/lib/release.test.ts`. Seen failing:

| Test | Where | What it received |
| --- | --- | --- |
| a release that fails leaves the files… | on L2a | `[]` for the 20 files, another hash, 404 for the link |
| the same | first prototype | the error without `kept` |
| files that another program holds… | on L2a | a 200: it erased and went on |
| the same | first prototype | 500 "Internal server error" after 7.8 s of drawing |
| a release caught by a crash… | on L2a | `[".last"]`: nothing was repaired |
| the same | first prototype | `release.json`, with the paths of the other project, instead of `release.cruce.json` |
| the page says… only when the lab says it | first prototype | the sentence, for a 409 without `kept` |
| an export whose answer is lost… | first prototype | the sentence, after "Failed to fetch" |

**The change.**

```diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -77,10 +77,12 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
   })
 
   app.onError((err, c) => {
-    if (err instanceof HttpError) return c.json({ error: err.message, ...err.extra }, err.status)
+    // a release that failed and left the one before whole (release.ts): only the lab knows it, whatever the error was
+    const kept = 'kept' in err && { kept: true }
+    if (err instanceof HttpError) return c.json({ error: err.message, ...err.extra, ...kept }, err.status)
     console.error(err)
     // raw exception text can carry server paths: details stay in the server log
-    return c.json({ error: 'Internal server error (see the server log)' }, 500)
+    return c.json({ error: 'Internal server error (see the server log)', ...kept }, 500)
   })
 
   app.get('/api/health', (c) => c.json({ ok: true, readOnly, preview: lab.fast.busy ? 'busy' : 'idle', batch: lab.batch.busy ? 'busy' : 'idle' }))
--- a/apps/server/src/release.ts
+++ b/apps/server/src/release.ts
@@ -1,11 +1,12 @@
-import { rm } from 'node:fs/promises'
+import { existsSync } from 'node:fs'
+import { mkdir, readdir, rm } from 'node:fs/promises'
 import { join } from 'node:path'
 import { casePartners, isEmptyDrawing, isItalic, isStatic, masterParams, missingChars, owedChars, defsOf, type FontIR, type Project } from '@lab/engine'
 import { findArial } from './config'
 import { HttpError } from './errors'
 import { drawRelease } from './ir'
 import type { Store } from './store'
-import type { Half } from './trash'
+import { LAST, move, type Half } from './trash'
 import type { Worker } from './worker'
 
 export type ReleaseFile = { name: string; bytes: number; kind: string; url: string }
@@ -192,11 +193,42 @@ export const specimenHtml = (p: Project, ir: FontIR, italic?: Project, italicIr
 `
 }
 
+/** Inside build/, so that git ignores it and the bin takes it along: where a release is made. */
+const NEXT = '.next'
+/** It says that a release is whole: the first file to leave and the last to arrive. */
+const DONE = 'release.json'
+/** The two ways of touching the disk that another program can refuse; tests replace them. */
+export const disk = { move, erase: (path: string) => rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) }
+const held = () => new HttpError(409, 'No se pueden reemplazar los archivos de la exportación anterior. Puede que otro programa tenga alguno abierto. Ciérralo y vuelve a intentarlo.')
+const put = (from: string, to: string) => disk.move(from, to).catch((e) => { throw e instanceof HttpError ? held() : e })
+/** What a folder holds of a release. The pieces that export_lettering writes in build/lettering belong to none. */
+const madeBy = async (dir: string) => (await readdir(dir).catch(() => [] as string[])).filter((f) => ![NEXT, LAST, 'lettering'].includes(f))
+
+/** Leaves build/ with one whole release: a swap that did not end gives its place back to the release before. False when something is left over that cannot be erased now. */
+const settle = async (build: string) => {
+  const last = join(build, LAST)
+  if (!existsSync(join(build, DONE)))
+    for (const f of (await madeBy(last)).sort((a, b) => +(a === DONE) - +(b === DONE))) {
+      await disk.erase(join(build, f)).catch(() => { throw held() })
+      await put(join(last, f), join(build, f))
+    }
+  for (const dir of [LAST, NEXT]) await disk.erase(join(build, dir)).catch(() => {})
+  return !existsSync(last) && !existsSync(join(build, NEXT))
+}
+
+/** The release made in build/.next takes the place of the one before. */
+const swap = async (build: string) => {
+  const next = join(build, NEXT), last = join(build, LAST)
+  await mkdir(last)
+  for (const f of (await madeBy(build)).sort((a, b) => +(b === DONE) - +(a === DONE))) await put(join(build, f), join(last, f))
+  for (const f of (await madeBy(next)).sort((a, b) => +(a === DONE) - +(b === DONE))) await put(join(next, f), join(build, f))
+}
+
 let arialMetrics: Promise<FontMetrics | undefined> | undefined
 
 /** Build every release binary, then CSS + specimen, into projects/<id>/build (serialized per project). */
 export const createReleaser = (store: Store, worker: Worker) => {
-  const running = new Map<string, Promise<unknown>>()
+  const running = new Map<string, Promise<unknown>>(), buildDir = (id: string) => join(store.dir(id), 'build')
   const metrics = async (path: string) => (await worker.request<{ fonts: FontMetrics[] }>('metrics', { paths: [path], chars: CHARS })).fonts[0]
 
   /** Both halves of a family go out together, whichever is asked for: `mate` is the other one. */
@@ -204,8 +236,8 @@ export const createReleaser = (store: Store, worker: Worker) => {
     const lead = mate?.half === 'upright' ? mate.project : p, italic = !mate ? undefined : mate.half === 'italic' ? mate.project : p
     const why = releaseProblem(p) ?? (mate && releaseProblem(mate.project)?.replace('Release bloqueado:', `Release bloqueado por la ${mate.half === 'italic' ? 'cursiva' : 'redonda'}:`)) ?? (italic && pairProblem(lead, italic))
     if (why) throw new HttpError(409, why)
-    const outDir = join(store.dir(p.id), 'build')
-    await rm(outDir, { recursive: true, force: true })
+    const home = buildDir(p.id), outDir = join(home, NEXT)
+    await mkdir(outDir, { recursive: true })
     const irOf = async (q: Project) => foldCase(q, await drawRelease(releasable(q)))
     const make = async (ir: FontIR, sibling?: FontIR) => {
       const { files } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, sibling, outDir, subsets: true })
@@ -235,10 +267,26 @@ export const createReleaser = (store: Store, worker: Worker) => {
       rev: p.rev, at: new Date().toISOString(), files, css, specimenUrl: fileUrl(p.id, 'specimen.html'), fallback, missing,
       ...(mate && { companion: { id: mate.project.id, family: mate.project.meta.family, rev: mate.project.rev, half: mate.half } }),
     }
-    await Bun.write(join(outDir, 'release.json'), JSON.stringify({ ...release, paths: raw.map((f) => f.path) }, null, 2))
+    await Bun.write(join(outDir, DONE), JSON.stringify({ ...release, paths: raw.map((f) => join(home, f.name)) }, null, 2))
+    await swap(home)
     return release
   }
 
+  /** Whole or not at all: a build that fails leaves the files of the one before as they were, and its error says so (`kept`) when they are all there. */
+  const replace = async (p: Project, mate?: { project: Project; half: Half }) => {
+    const home = buildDir(p.id)
+    try {
+      // before the minutes of drawing, not after
+      if (!(await settle(home))) throw held()
+      const release = await build(p, mate)
+      await settle(home)
+      return release
+    } catch (e) {
+      await settle(home).catch((x) => console.error(x))
+      throw existsSync(join(home, DONE)) && e instanceof Error ? Object.assign(e, { kept: true }) : e
+    }
+  }
+
   const serial = <T>(id: string, fn: () => Promise<T>): Promise<T> => {
     const run = (running.get(id) ?? Promise.resolve()).catch(() => {}).then(fn)
     running.set(id, run)
@@ -246,7 +294,7 @@ export const createReleaser = (store: Store, worker: Worker) => {
   }
 
   const release = async (p: Project): Promise<Release> => {
-    const mate = await store.companion(p.id), run = () => store.using(p.id, () => serial(p.id, () => build(p, mate ?? undefined)), true)
+    const mate = await store.companion(p.id), run = () => store.using(p.id, () => serial(p.id, () => replace(p, mate ?? undefined)), true)
     return mate ? store.using(mate.project.id, run, true) : run()
   }
 
--- a/apps/server/src/trash.ts
+++ b/apps/server/src/trash.ts
@@ -14,6 +14,8 @@ export const pairAt = async (dir: string): Promise<Pair | null> => {
 }
 export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair }
 
+/** Inside build/: the release that was there, while the new one takes its place (release.ts). */
+export const LAST = '.last'
 /** On its way out: no longer an entry. */
 const GOING = '.borrando'
 const ENTRY = /^([a-z0-9][a-z0-9_-]{0,63})--(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/
@@ -25,7 +27,7 @@ const readEntry = (entry: string) => {
 }
 
 /** Windows refuses to move a folder while an antivirus or an indexer looks into it: wait a little before giving up. */
-const move = async (from: string, to: string) => {
+export const move = async (from: string, to: string) => {
   for (let i = 0; ; i++) {
     try {
       return await rename(from, to)
@@ -52,7 +54,7 @@ const relabel = async (dir: string, was: string[], id: string) => {
   // first, so that a try cut short is known by its id and finished by the next one
   await Bun.write(join(dir, 'project.json'), JSON.stringify({ ...(await jsonAt(join(dir, 'project.json'))), id }, null, 2))
   // its paths lead to the folder of whoever has the old id now: the next release writes another
-  await rename(join(dir, 'build', 'release.json'), join(dir, 'build', `release.${was[0]}.json`)).catch(() => {})
+  for (const at of [join(dir, 'build'), join(dir, 'build', LAST)]) await rename(join(at, 'release.json'), join(at, `release.${was[0]}.json`)).catch(() => {})
   const files = [...(await readdir(join(dir, 'lettering'), { recursive: true }).catch(() => [] as string[])).filter((f) => f.endsWith('.json')).map((f) => join(dir, 'lettering', f)), join(dir, 'proposals.json')]
   for (const f of files) {
     const data = await jsonAt(f)
--- /dev/null
+++ b/apps/web/src/components/ReleaseJob.tsx
@@ -0,0 +1,7 @@
+/** Only the lab knows if the files of the last export are still whole: with no answer from it, nothing is said of them. */
+export const ReleaseError = ({ error, kept }: { error?: string; kept?: boolean }) => (
+  <>
+    <p style={{ color: 'var(--red)', margin: 0 }}>{error}</p>
+    {kept && <p className="muted" style={{ margin: '4px 0 8px' }}>Los archivos anteriores siguen ahí.</p>}
+  </>
+)
--- a/apps/web/src/lib/actions.ts
+++ b/apps/web/src/lib/actions.ts
@@ -1,10 +1,10 @@
 import { create } from 'zustand'
-import { api, type QaResult, type ReleaseResult } from './api'
+import { api, ApiError, type QaResult, type ReleaseResult } from './api'
 import { useStore } from './store'
 import { saveNow, sanitize, expect } from './persistence'
 import { normalizeProposal } from './proposals'
 
-type Job<T> = { status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string }
+type Job<T> = { status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string; /** it failed, and the lab says that the files of the last export are all there */ kept?: boolean }
 
 export const useJobs = create<{ qa: Job<QaResult>; release: Job<ReleaseResult> }>()(() => ({ qa: { status: 'idle' }, release: { status: 'idle' } }))
 
@@ -21,13 +21,13 @@ const run = async <K extends 'qa' | 'release'>(k: K, fn: () => Promise<K extends
   const t0 = performance.now(), project = useStore.getState().project.id
   // another project's answer says nothing of this one
   const last = useJobs.getState()[k].project === project ? useJobs.getState()[k] : {}, current = () => useJobs.getState()[k].project === project
-  useJobs.setState({ [k]: { ...last, project, status: 'running', error: undefined } } as never)
+  useJobs.setState({ [k]: { ...last, project, status: 'running', error: undefined, kept: undefined } } as never)
   try {
     await saveNow()
     const result = await fn()
     if (current()) useJobs.setState({ [k]: { project, status: 'done', result, at: Date.now(), ms: Math.round(performance.now() - t0), rev: result.rev } } as never)
   } catch (e) {
-    if (current()) useJobs.setState({ [k]: { ...useJobs.getState()[k], status: 'error', error: (e as Error).message, at: Date.now() } } as never)
+    if (current()) useJobs.setState({ [k]: { ...useJobs.getState()[k], status: 'error', error: (e as Error).message, kept: e instanceof ApiError && (e.body as { kept?: boolean } | null)?.kept === true, at: Date.now() } } as never)
   }
 }
 
--- a/apps/web/src/modes/Release.tsx
+++ b/apps/web/src/modes/Release.tsx
@@ -6,6 +6,7 @@ import { leftOut } from '../lib/leftout'
 import { filesOf } from '../lib/skin'
 import * as Ic from '../components/Icons'
 import { goToPair, usePair } from '../components/Italic'
+import { ReleaseError } from '../components/ReleaseJob'
 import { Review } from '../components/Review'
 import { loadTrash } from '../components/Trash'
 import { titleOf } from '../lib/pair'
@@ -173,7 +174,7 @@ export default function Release() {
               {fixed && <p className="muted" style={{ margin: rel.result ? '0 0 8px' : 0 }}>{fixed}</p>}
               {rel.status === 'idle' && !fixed && <p className="muted" style={{ margin: 0 }}>Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen.</p>}
               {rel.status === 'running' && <Skeleton rows={5} />}
-              {rel.status === 'error' && <p style={{ color: 'var(--red)', margin: 0 }}>{rel.error}</p>}
+              {rel.status === 'error' && <ReleaseError error={rel.error} kept={rel.kept} />}
               {rel.result && rel.status !== 'running' && (
                 <>
                   <table className="files">
--- a/scripts/copy-audit/lib/rules.ts
+++ b/scripts/copy-audit/lib/rules.ts
@@ -126,6 +126,7 @@ const OWN: Rule[] = [
   [/^call:default#0 < prop:(lead|lines|text)\b/, text('generated-project-data'), /liquid\/style\.ts$/],
   // the release: messages, then what the specimen page and the stylesheet say
   [/^returned < var:(releaseProblem|pairProblem)|^call:replace#1|^var:ALONE/, text('error'), /server\/src\/release\.ts$/],
+  [/^var:(NEXT|LAST)$/, skip('url/path'), /server\/src\/(release|trash)\.ts$/],
   [/./, text('export'), /server\/src\/release\.ts$/, /\/\*/],
   [/./, skip('markup'), /server\/src\/release\.ts$/, /^ checked$/],
   [/./, skip('css-value'), /server\/src\/release\.ts$/, /^[\s;]*(@font-face|\}|src:|font-[\w-]+:|body:has)|, sans-serif$| Fallback$|^\{cssStr/],
--- a/scripts/copy-audit/lib/surfaces.ts
+++ b/scripts/copy-audit/lib/surfaces.ts
@@ -26,6 +26,7 @@ const EXACT: Record<string, string> = {
   'apps/web/src/components/LetterRail.tsx': 'Lettering letter rail',
   'apps/web/src/components/LetteringInspector.tsx': 'Lettering inspector',
   'apps/web/src/components/ParamRow.tsx': 'Inspector parameter row',
+  'apps/web/src/components/ReleaseJob.tsx': 'Release mode',
   'apps/web/src/components/Review.tsx': 'Release review list',
   'apps/web/src/components/SkinSection.tsx': 'Inspector skin section',
   'apps/web/src/components/Starts.tsx': 'New typeface dialog',
```

Must not change: names, bytes and URLs of the files, the fields and paths of `release.json`, the order of the queue per project.

**Tasks by model.** The "always" tasks, plus:

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Stop the server by its pid in the middle of a release, start it, release again | Haiku | a throwaway lab | `build/` before and after |
| Review of `settle` and `swap`: every point where they can stop | Opus | the diff | findings |

**Rules and decisions.** New in `rules.ts`: `NEXT` and `LAST` are paths, not texts. `surfaces.ts`: the new component belongs to "Release mode". Rows, all with their wording in the table at the end: `web:components/ReleaseJob.tsx:15b930ba` and `server:release.ts:0cc5f42d` new; `server:release.ts:398f6118`, `server:specs.ts:a3e144a2`, `web:modes/Release.tsx:a9176b60` and `export.fonts.slow.error` (`settled.md`) lose only the sentence that the fix makes false; the notes of `web:modes/Release.tsx:541d8701` and `d95e4819` lose "Today they are deleted before the new ones are made."

**Acceptance check.** The standard checks. In a browser: release; write `feature liga { sub nada` in the features; Tab to the button, Enter. The error appears and, below it, «Los archivos anteriores siguen ahí.»; the links download. Correct the features and release again: new files, no error; `build/` has no `.next` or `.last`. Then stop the server and press Enter: an error, and no sentence about files. (Run in Chrome on the state with L2d: the failure with its sentence, and a lost answer without it.)

**Risk and way back.** A revert leaves at most a `.next` or `.last` in `build/`, which the old code erases at the next release. An old `release.json` is read the same. During a release the disk holds two.

**Kind.** Changes what the designer sees: files that stay, a new sentence, a new error, and exported pieces that a release no longer erases. Waits.

---

# L2c. A check that broke is not a fault of the font

**Goal.** The number of faults is the number of things to mend in the font, and nothing is called ready while a check could not run.

**The defect (B070).** Confirmed, `apps/web/src/modes/Release.tsx:126`: FAIL + FATAL + ERROR in one sum. **One more case found:** when Font Bakery cannot run at all, `pipeline/fontlab/qa.py:46` sends `error` and empty `counts`; the page then says «sin fallos de Font Bakery» and does not say that the files are not ready. And a check that broke offers «Pedir arreglo al agente», for a font with nothing to mend.

**Scope.** One count, `tallyChecks` in `packages/engine/src/file-checks.ts`, used by the page and by `run_qa`; the summary line; what to do next; the block of a check that broke (its message, no advice, no button, yellow instead of red, «Sin comprobar» instead of «Error»); the answer of `run_qa`; the sentence of `AGENTS.md`.

**Not in scope.** `scripts/ci-build.ts`: CI already fails on ERROR and on a group that did not run. `README.md:158` and `README.es.md:129` say "0 FAIL" too: descriptions for people, left alone. The limit of 300 s of the file checks.

**Files.** `AGENTS.md`, `apps/server/src/server.test.ts`, `apps/server/src/tools.ts`, `apps/web/src/modes/Release.test.tsx`, `apps/web/src/modes/Release.tsx`, `apps/web/src/styles.css`, `docs/copy-audit/decisions/server.json`, `docs/copy-audit/decisions/web.json`, `docs/copy-audit/extraction-summary.json`, `docs/copy-audit/inventory.json`, `packages/engine/src/file-checks.test.ts`, `packages/engine/src/file-checks.ts`, `packages/engine/src/index.ts`

**Depends on.** Nothing. It shares `Release.tsx` with L2b and L2d in other lines, and merges cleanly with them but for the generated files.

**Write this test first.** Five tests.

`apps/server/src/server.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/server.test.ts
+++ b/apps/server/src/server.test.ts
@@ -7,6 +7,7 @@ import { createApp } from './app'
 import { createLab } from './lab'
 import { fontsCss, specimenHtml, type Release } from './release'
 import { renderSvg } from './render'
+import { runTool } from './tools'
 
 let root: string
 let lab: ReturnType<typeof createLab>
@@ -247,6 +248,16 @@ describe('release html', () => {
   })
 })
 
+test('run_qa says that files with a check that could not run are not ready', async () => {
+  const told = async (counts: Record<string, number>, error?: string) => {
+    const releaser = { qa: async () => ({ rev: 0, ots: [{ file: 'a.ttf', pass: true, message: '' }], fontbakery: [{ group: 'static', counts, issues: [], ...(error && { error }) }] }) }
+    return (await runTool({ lab: { ...lab, releaser }, projectId: 'demo' } as never, 'run_qa', {})).text
+  }
+  expect(await told({ PASS: 9 })).not.toContain('not ready')
+  expect(await told({ PASS: 9, ERROR: 2 })).toContain('Checks that could not run: 2.')
+  expect(await told({}, 'Traceback')).toContain('are not ready')
+})
+
 describe('python worker', () => {
   test(
     'preview returns TrueType bytes (0x00010000) and caches by content',
```

`apps/web/src/modes/Release.test.tsx` (new file):

```ts
/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { QaGroup } from '../lib/api'
import { dresser } from '../lib/engine'

// the page brings the workers that dress letters; the tests that run after this one in the same process do without
const { ask } = dresser, { FbGroup } = await import('./Release')
dresser.ask = ask
const row = (status: string) => {
  const g: QaGroup = { group: 'static', profile: 'universal', counts: { [status]: 1 }, issues: [{ id: 'x/kern', status, title: 'A check', messages: ['its message'] }] }
  return renderToStaticMarkup(<FbGroup g={g} qaRole="qa" />)
}

test('a check that broke shows its message and asks nobody to mend the font', () => {
  expect(row('FAIL')).toContain('Pedir arreglo al agente')
  const html = row('ERROR')
  expect(html).toContain('its message')
  for (const no of ['Pedir arreglo al agente', 'class="fix"', '>Error<']) expect(html).not.toContain(no)
})
```

`packages/engine/src/file-checks.test.ts` (new file):

```ts
import { expect, test } from 'bun:test'
import { tallyChecks } from './file-checks'

const of = (...fontbakery: { counts: Record<string, number>; error?: string }[]) => { const { fails, broken, ready } = tallyChecks({ ots: [{ pass: true }], fontbakery }); return { fails, broken, ready } }

test('a check that broke is no fault of the font, and the files are still not ready', () => {
  expect(of({ counts: { PASS: 90, WARN: 2, ERROR: 1 } })).toEqual({ fails: 0, broken: 1, ready: false })
  expect(of({ counts: { FAIL: 2, ERROR: 1 } }, { counts: { FATAL: 1 } })).toEqual({ fails: 3, broken: 1, ready: false })
})
test('Font Bakery that could not run at all counts as a check that broke', () => {
  expect(of({ counts: { PASS: 9 } }, { counts: {}, error: 'Traceback' })).toEqual({ fails: 0, broken: 1, ready: false })
})
test('nothing to fix and nothing broken is ready; a file the sanitizer refuses is not', () => {
  expect(of({ counts: { PASS: 90, WARN: 3 } })).toEqual({ fails: 0, broken: 0, ready: true })
  expect(tallyChecks({ ots: [{ pass: false }], fontbakery: [{ counts: { PASS: 1 } }] })).toMatchObject({ rejected: 1, ready: false })
})
```

Commands: `bun test packages/engine/src/file-checks.test.ts`, `bun test apps/web/src/modes/Release.test.tsx`, `bun test apps/server/src/server.test.ts -t "run_qa says"`. Seen failing with today's code (for the first, `tallyChecks` with the sum of today; for the second, today's `FbGroup`, exported):

```
-   "broken": 1,  "fails": 0,
+   "broken": 0,  "fails": 1,
(fail) a check that broke is no fault of the font, and the files are still not ready
-   "broken": 1,  "ready": false,
+   "broken": 0,  "ready": true,
(fail) Font Bakery that could not run at all counts as a check that broke
Expected to not contain: "Pedir arreglo al agente"
(fail) a check that broke shows its message and asks nobody to mend the font
Expected to contain: "Checks that could not run: 2."
Received: "QA of release rev 0\nOTS: 1/1 pass\nFont Bakery [static] {"PASS":9,"ERROR":2}\n"
(fail) run_qa says that files with a check that could not run are not ready
```

The fifth, "nothing to fix and nothing broken is ready…", passes before and after: it guards the clean case.

**The change.**

```diff
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -66,7 +66,7 @@ One-off compositions (logotypes, titles such as "nasqa") stored per project in `
 
 ## QA gates (release)
 
-- OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL (`run_qa`, which takes minutes). Review WARNs; they don't block.
+- OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL and no check that could not run (ERROR) (`run_qa`, which takes minutes). Review WARNs; they don't block.
 - Vertical metrics follow Google Fonts practice (typo = hhea ≈ 1.2 em, line gap 0, `USE_TYPO_METRICS`, family-wide usWin).
 - Interpolation stays compatible: masters share topology, so prefer param and delta changes that keep it.
 - The variable font gives back what the engine draws: where blending the masters strays, the release adds supports, sources for single letters at the weights they need (`packages/engine/src/supports.ts`). They are never stored, static fonts do not read them, and `compat.path` lists what stays out. `bun scripts/fidelity.ts [start or project]` measures the compiled file.
--- a/apps/server/src/tools.ts
+++ b/apps/server/src/tools.ts
@@ -1,6 +1,6 @@
 import { z } from 'zod'
 import * as engine from '@lab/engine'
-import { PARAM_SPECS, allDefs, contourPoints, defaultMaster, defsOf, isEmptyDrawing, masterParams, paramApplies, paramInapplicable, paramsOf, pathContours, type Drawing, type Params, type Project } from '@lab/engine'
+import { PARAM_SPECS, allDefs, contourPoints, defaultMaster, defsOf, isEmptyDrawing, masterParams, paramApplies, paramInapplicable, paramsOf, pathContours, tallyChecks, type Drawing, type Params, type Project } from '@lab/engine'
 import { completeAlphabet, defOf, masterOf, ownGlyph, proof, readOutline, retouchFrom, shapeFrom } from './draw'
 import { badRequest } from './errors'
 import { checkProject } from './gate'
@@ -346,9 +346,10 @@ const impl: Impl = {
       ots: { file: string; pass: boolean; message: string }[]
       fontbakery: { group: string; counts: Record<string, number>; issues: { id: string; status: string; title: string; file: string; messages: string[] }[]; error?: string }[]
     }
-    const lines = [
+    const { broken } = tallyChecks(r), lines = [
       `QA of release rev ${r.rev}${r.companion ? ` and its ${r.companion.half} "${r.companion.id}" (rev ${r.companion.rev})` : ''}`,
       ...(r.note ? [r.note] : []),
+      ...(broken ? [`Checks that could not run: ${broken}. They say nothing about the font, but files with a check that could not run are not ready.`] : []),
       `OTS: ${r.ots.filter((o) => o.pass).length}/${r.ots.length} pass${r.ots.filter((o) => !o.pass).map((o) => `\n  FAIL ${o.file}: ${o.message}`).join('')}`,
       ...r.fontbakery.map((g) => `Font Bakery [${g.group}] ${g.error ? `error: ${g.error}` : compact(g.counts)}\n${g.issues.slice(0, 25).map((i) => `  ${i.status} ${i.id} (${i.file}): ${i.messages[0] ?? i.title}`).join('\n')}`),
     ]
--- a/apps/web/src/modes/Release.tsx
+++ b/apps/web/src/modes/Release.tsx
@@ -1,4 +1,5 @@
 import { useEffect, useState } from 'react'
+import { tallyChecks } from '@lab/engine'
 import { useStore } from '../lib/store'
 import { api, type QaGroup, type QaIssue } from '../lib/api'
 import { useJob, runQa, runRelease, runAgent, copyText, checkAgent } from '../lib/actions'
@@ -11,7 +12,7 @@ import { loadTrash } from '../components/Trash'
 import { titleOf } from '../lib/pair'
 
 const SEV_ORDER = ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO', 'SKIP', 'PASS']
-const SEV_LABEL: Record<string, string> = { FATAL: 'Fatal', ERROR: 'Error', FAIL: 'Falla', WARN: 'Aviso', INFO: 'Info', SKIP: 'Omitido', PASS: 'Pasa' }
+const SEV_LABEL: Record<string, string> = { FATAL: 'Fatal', ERROR: 'Sin comprobar', FAIL: 'Falla', WARN: 'Aviso', INFO: 'Info', SKIP: 'Omitido', PASS: 'Pasa' }
 
 /** Designer-facing hints for common Font Bakery checks, matched on the check id. */
 const FIXES: [RegExp, string][] = [
@@ -45,7 +46,7 @@ const Counts = ({ counts }: { counts: Record<string, number> }) => (
   </span>
 )
 
-const FbGroup = ({ g, qaRole }: { g: QaGroup; qaRole?: string }) => {
+export const FbGroup = ({ g, qaRole }: { g: QaGroup; qaRole?: string }) => {
   const bySev = SEV_ORDER.map((sev) => [sev, g.issues.filter((i) => i.status === sev)] as const).filter(([, l]) => l.length)
   return (
     <div style={{ marginTop: 12 }}>
@@ -55,7 +56,7 @@ const FbGroup = ({ g, qaRole }: { g: QaGroup; qaRole?: string }) => {
         <div style={{ flex: 1 }} />
         <Counts counts={g.counts ?? {}} />
       </div>
-      {g.error && <p style={{ color: 'var(--red)' }}>{g.error}</p>}
+      {g.error && <p style={{ color: 'var(--yellow)' }}>{g.error}</p>}
       {bySev.map(([sev, list]) => (
         <div key={sev}>
           {list.map((i, k) => {
@@ -68,10 +69,11 @@ const FbGroup = ({ g, qaRole }: { g: QaGroup; qaRole?: string }) => {
                   <span className="muted code" style={{ fontSize: 10 }}>{i.id}</span>
                 </summary>
                 {i.messages?.map((m, j) => <p key={j} className="muted" style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{m}</p>)}
-                <div className="fix">
+                {/* the check broke: there is nothing to mend in the font */}
+                {sev !== 'ERROR' && <div className="fix">
                   {fix ?? 'Sin arreglo conocido en el lab.'}{' '}
                   {qaRole && <button className="btn sm ai" onClick={() => void runAgent(`Arregla el problema de Font Bakery "${i.id}" (${i.title}). Mensajes: ${i.messages?.join(' | ').slice(0, 400)}`, 'propose', qaRole)}>Pedir arreglo al agente</button>}
-                </div>
+                </div>}
               </details>
             )
           })}
@@ -123,7 +125,7 @@ export default function Release() {
     if (online) void checkAgent().then((st) => st?.available && setQaRole(st.roles.find((r) => r.id === 'qa')?.id ?? st.roles[0]?.id))
   }, [online])
   const otsFail = qa.result?.ots.filter((o) => !o.pass) ?? []
-  const fails = (qa.result?.fontbakery ?? []).reduce((n, g) => n + (g.counts?.FAIL ?? 0) + (g.counts?.FATAL ?? 0) + (g.counts?.ERROR ?? 0), 0)
+  const { fails, broken, ready } = tallyChecks(qa.result ?? { ots: [], fontbakery: [] })
   const pair = usePair(), mate = pair?.kind === 'mate' ? pair.mate : undefined, project = useStore((s) => s.project), fixed = filesOf(project, mate)
   const stale = (job: { rev?: number; status: string; result?: { companion?: { id: string; rev: number } } }) =>
     job.status === 'done' && (job.rev !== rev || dirty || job.result?.companion?.id !== mate?.id || job.result?.companion?.rev !== mate?.rev)
@@ -151,9 +153,9 @@ export default function Release() {
                 <div className="check">
                   <span className={`sev ${otsFail.length ? 'fail' : 'pass'}`}>{otsFail.length ? `${otsFail.length} Falla` : 'Pasa'}</span>
                   <strong>OTS</strong>
-                  <span className="muted">{qa.result.ots.length} archivos · {fails ? `${fails} fallos de Font Bakery` : 'sin fallos de Font Bakery'}</span>
+                  <span className="muted">{qa.result.ots.length} archivos · {fails ? `${fails} fallos de Font Bakery` : 'sin fallos de Font Bakery'}{broken ? broken === 1 ? ' · 1 comprobación no se pudo hacer' : ` · ${broken} comprobaciones no se pudieron hacer` : ''}</span>
                 </div>
-                {(fails > 0 || otsFail.length > 0) && <p style={{ margin: '4px 0 0' }}><b>No está listo para publicar.</b> {qa.result.note ?? 'Resuelve los fallos y repite el QA.'}</p>}
+                {!ready && <p style={{ margin: '4px 0 0' }}><b>No está listo para publicar.</b> {qa.result.note ?? (fails || otsFail.length ? 'Resuelve los fallos y repite el QA.' : 'Alguna comprobación no se pudo hacer, y eso no es un problema de la fuente. Repite el QA; si vuelve a pasar, mira su mensaje.')}</p>}
                 {qa.result.note && pair && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => goToPair(pair)}><Ic.Slant /> {pair.label}</button>}
                 {otsFail.map((o) => <pre className="css" key={o.file} style={{ marginTop: 6 }}>{o.file}: {o.message}</pre>)}
                 {qa.result.fontbakery.map((g, i) => <FbGroup key={`${g.group}${i}`} g={g} qaRole={qaRole} />)}
--- a/apps/web/src/styles.css
+++ b/apps/web/src/styles.css
@@ -443,8 +443,8 @@ select.field { padding-right: 4px; }
 .card-h .grow { flex: 1; }
 .card-b { padding: var(--s3); }
 .sev { display: inline-flex; align-items: center; gap: 4px; height: 18px; padding: 0 6px; border-radius: 9px; font-size: 10px; font-weight: 700; }
-.sev.fail, .sev.error, .sev.fatal { background: var(--red-soft); color: var(--red); }
-.sev.warn, .sev.warning { background: var(--yellow-soft); color: var(--yellow); }
+.sev.fail, .sev.fatal { background: var(--red-soft); color: var(--red); }
+.sev.warn, .sev.warning, .sev.error { background: var(--yellow-soft); color: var(--yellow); }
 .sev.info, .sev.skip { background: var(--hover); color: var(--text-2); }
 .sev.pass, .sev.ok { background: var(--cyan-soft); color: var(--cyan); }
 .issue { padding: var(--s2) 0; border-top: 1px solid var(--line); }
--- /dev/null
+++ b/packages/engine/src/file-checks.ts
@@ -0,0 +1,9 @@
+/** The answer of the file checks: OTS by file, Font Bakery by folder. */
+export type FileChecks = { ots: { pass?: boolean }[]; fontbakery: { counts?: Record<string, number>; error?: string }[] }
+
+/** `fails` are faults of the font. `broken`, checks that could not run: they say nothing of the font, and until they do the files are not ready. */
+export const tallyChecks = ({ ots, fontbakery }: FileChecks) => {
+  const count = (status: string) => fontbakery.reduce((n, g) => n + (g.counts?.[status] ?? 0), 0)
+  const rejected = ots.filter((o) => !o.pass).length, fails = count('FAIL') + count('FATAL'), broken = count('ERROR') + fontbakery.filter((g) => g.error).length
+  return { rejected, fails, broken, ready: !rejected && !fails && !broken }
+}
--- a/packages/engine/src/index.ts
+++ b/packages/engine/src/index.ts
@@ -19,6 +19,7 @@ export * from './problems'
 export * from './drawing-lint'
 export * from './kerning'
 export * from './checks'
+export * from './file-checks'
 export { GLYPHS, CHARSETS, type CharsetId, figureFea, withPnum } from './glyphs'
 export * from './styles/deco/presets'
 export * from './styles/fractura/presets'
```

**Tasks by model.** The "always" tasks, plus: review of who else counts results of the file checks (Haiku searches, Opus judges).

**Rules and decisions.** No rule changes. `web:modes/Release.tsx:2c34c63b` becomes `d6bf487d` and `7f2f6a15` becomes `b769866a` (same entries, new keys); `e4ca3d92` and `e91f9d39` are copies of `export.fileChecks.summary`, whose final wording already had the checks that could not run; `79839c5c` and `server:tools.ts:cea0e765` are new.

**Acceptance check.** The standard checks. In a browser, with the answer of `/qa` written by hand (done in Chrome, starting the checks with Enter):

| Answer | What is seen |
| --- | --- |
| 1 ERROR | «1 archivos · sin fallos de Font Bakery · 1 comprobación no se pudo hacer», «No está listo para publicar. Alguna comprobación…», the message of the check, no button for the agent |
| 1 FAIL, 2 ERROR | «1 fallos de Font Bakery · 2 comprobaciones no se pudieron hacer», «Resuelve los fallos y repite el QA.» |
| Font Bakery did not run | as the first, with its error in yellow |
| all pass | as today |

**Risk and way back.** None on disk. Revert, at any time.

**Kind.** Changes what the designer sees. Waits.

---

# L2d. An export can be waited for, or stopped

**Goal.** The page waits for an export as long as the lab works on it, and the designer can stop it.

**The defect (B028).** Confirmed: `api.release` gives up at 180 s (`apps/web/src/lib/api.ts`) while the lab allows 600 s to draw one half and more to compile. The page shows an error for an export that goes on, and nothing can stop it.

**How it works.**

- **The page sets no limit for an export.** Each step has its own in the server, which always answers.
- **Stopping is explicit.** The page chooses an id, sends it as `run` in `POST /api/projects/:id/release`, and stops with `POST /api/projects/:id/release/stop` and the same `run`.
- **A lost request stops nothing**: tab closed, reload, cut connection or a limit of the browser leave the export at work, as today.

| Request | Answer |
| --- | --- |
| `…/release/stop`, a run at work or queued | 200 `{ "stopped": true }` |
| `…/release/stop`, unknown, finished, of another project, or already taking the place of the old files | 200 `{ "stopped": false }`; nothing happens |
| the release that was stopped | 409 `{ "error": "Release stopped", "stopped": true }`, and `"kept": true` if the previous files are whole. The page has already put the card back and does not show it |

- **An agent's `build_release` has no id**, so nothing can stop it, and no agent tool stops anything. The read-only demo refuses the route.
- **How it stops:** the job that draws or compiles ends with its process (`cut`, only for releases; previews keep "only leaves the queue") and the next job starts another. The last moment to stop is just before the swap.
- **One button, in place.** «Generar release» becomes «Detener» and back, so the focus never moves; no timer and no `focus()` is used. The second click of a double click and Enter held down are ignored, or they would undo the first.
- **«Detener» puts the card back at once**, with the files, the error or the emptiness of before. If the project was still being saved, the release is never asked for. If the stop overtakes the release, it is asked again every 300 ms while the release is unanswered. A late answer is ignored.
- A second order while one runs (from the palette) is ignored.

**Another typeface.** «Detener» stops the export of the typeface on screen. One started in another typeface goes on. Back in the first, its button still says «Detener», unless an export was started meanwhile in the second: then the first goes on unseen and cannot be stopped, and the second waits behind it.

**Known limits.** After a reload the export goes on but cannot be stopped. A stop in the last moments, once the new files take their place, does not stop it: the card shows the files of before, whose links lead to the new ones where the names are the same, until the next export (this case was not tried).

**Not in scope.** The file checks: their limit (300 s) stays, and they have no «Detener». If they have to make the release first, that is part of their time, as today.

**Files.** `apps/server/src/app.ts`, `apps/server/src/ir.ts`, `apps/server/src/release.ts`, `apps/server/src/server.test.ts`, `apps/server/src/worker.ts`, `apps/web/src/components/ReleaseJob.tsx`, `apps/web/src/lib/actions.ts`, `apps/web/src/lib/api.ts`, `apps/web/src/lib/release.test.ts`, `apps/web/src/modes/Release.tsx`, `docs/copy-audit/decisions/server.json`, `docs/copy-audit/decisions/settled.md`, `docs/copy-audit/decisions/web.json`, `docs/copy-audit/extraction-summary.json`, `docs/copy-audit/inventory.json`, `scripts/copy-audit/walk/agents.ts`

**Depends on.** L2a and L2b. **L1** also edits `apps/web/src/lib/api.ts`: here `req` (the limit) and `release`. **PR 9** edits `worker.ts` and `app.ts` in other lines.

**Write this test first.** Five tests, and the stop route added to the list of what the read-only demo refuses.

`apps/server/src/server.test.ts` (diff; the context shows the place):

```diff
--- a/apps/server/src/server.test.ts
+++ b/apps/server/src/server.test.ts
@@ -148,7 +148,7 @@ describe('read-only mode', () => {
     const put = await call('/api/projects/demo', 'PUT', { project: p, author: 'designer', message: 'x' })
     expect(put.status).toBe(403)
     expect((await put.json()).error).toContain('Solo lectura')
-    for (const path of ['/api/projects', '/api/projects/from-piece', '/api/projects/demo/restore', '/api/projects/demo/release', '/api/projects/demo/qa', '/api/projects/demo/proposals', '/api/proposals/demo~x/accept', '/api/proposals/demo~x/reject', '/api/agent/run', '/api/agent/runs/r1/stop', '/api/tools/build_release', '/api/tools/run_qa', '/api/tools/set_meta', '/api/projects/demo/lettering/x/export', '/api/lettering-proposals/demo~Lx/accept', '/api/tools/compose_lettering', '/api/tools/reroll_letter', '/api/tools/export_lettering'])
+    for (const path of ['/api/projects', '/api/projects/from-piece', '/api/projects/demo/restore', '/api/projects/demo/release', '/api/projects/demo/release/stop', '/api/projects/demo/qa', '/api/projects/demo/proposals', '/api/proposals/demo~x/accept', '/api/proposals/demo~x/reject', '/api/agent/run', '/api/agent/runs/r1/stop', '/api/tools/build_release', '/api/tools/run_qa', '/api/tools/set_meta', '/api/projects/demo/lettering/x/export', '/api/lettering-proposals/demo~Lx/accept', '/api/tools/compose_lettering', '/api/tools/reroll_letter', '/api/tools/export_lettering'])
       expect([path, (await call(path)).status]).toEqual([path, 403])
     expect((await call('/api/projects/demo/lettering/x', 'PUT', { composition: { schemaVersion: 1, name: 'x', text: 'x' } })).status).toBe(403)
     expect((await call('/api/tools/list_history', 'POST', { projectId: 'demo', input: {} })).status).toBe(200)
@@ -434,4 +434,40 @@ describe('python worker', () => {
     },
     240_000,
   )
+
+  test(
+    'a release stops by the id it was asked for with, drawing or compiling; no other does, and a lost request stops nothing',
+    async () => {
+      await lab.store.create('Parada', 'parada')
+      const build = join(root, 'parada', 'build'), stop = async (run: string, id = 'parada') => (await req(`/api/projects/${id}/release/stop`, { json: { run } })).json()
+      const files = async () => (await readdir(build).catch(() => [] as string[])).filter((f) => !f.startsWith('.')).sort()
+      const until = async (path: string) => { while (!existsSync(join(build, path))) await Bun.sleep(5) }
+
+      // the tab was closed, or the browser gave up: the export goes on
+      const quit = new AbortController(), lost = app.request('/api/projects/parada/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"run":"r0"}', signal: quit.signal })
+      await until('.next')
+      quit.abort()
+      expect((await lost).status).toBe(200)
+      const kept = await files()
+      expect([kept.includes('release.json'), await stop('r0')]).toEqual([true, { stopped: false }])
+
+      for (const [run, sign] of [['r1', '.next'], ['r2', '.next/static']]) {
+        const gone = req('/api/projects/parada/release', { json: { run } })
+        await until(sign)
+        expect([await stop('other'), await stop(run, 'demo')]).toEqual([{ stopped: false }, { stopped: false }])
+        const t0 = performance.now()
+        expect(await stop(run)).toEqual({ stopped: true })
+        const r = await gone
+        // each step has seconds to go from here: the answer comes soon because the work was cut
+        expect([sign, r.status, await r.json(), performance.now() - t0 < 2000]).toEqual([sign, 409, { error: 'Release stopped', stopped: true, kept: true }, true])
+        expect(await files()).toEqual(kept)
+      }
+
+      // the release of an agent has no id to stop it by
+      const agent = req('/api/tools/build_release', { json: { projectId: 'parada', input: {} } })
+      await until('.next')
+      expect([await stop(''), await stop('undefined'), (await agent).status]).toEqual([{ stopped: false }, { stopped: false }, 200])
+    },
+    240_000,
+  )
 })
```

`apps/web/src/lib/release.test.ts` (diff; the context shows the place):

```diff
--- a/apps/web/src/lib/release.test.ts
+++ b/apps/web/src/lib/release.test.ts
@@ -2,16 +2,17 @@
 import { afterEach, beforeEach, expect, test } from 'bun:test'
 import { renderToStaticMarkup } from 'react-dom/server'
 import { newProject } from '@lab/engine'
-import { ReleaseError } from '../components/ReleaseJob'
-import { runRelease, useJobs } from './actions'
+import { ReleaseError, RunButton } from '../components/ReleaseJob'
+import { runRelease, stopRelease, useJobs } from './actions'
+import { api } from './api'
 import { useStore } from './store'
 
-const real = { fetch: globalThis.fetch, timeout: AbortSignal.timeout }
+const real = { fetch: globalThis.fetch, timeout: AbortSignal.timeout, putProject: api.putProject }
 beforeEach(() => {
   useStore.setState({ project: newProject('x', 'X'), server: 'online', readOnly: false, dirty: false })
   useJobs.setState({ qa: { status: 'idle' }, release: { status: 'idle' } })
 })
-afterEach(() => { globalThis.fetch = real.fetch; AbortSignal.timeout = real.timeout })
+afterEach(() => { globalThis.fetch = real.fetch; AbortSignal.timeout = real.timeout; api.putProject = real.putProject })
 const reply = (body: unknown, status = 200) => { globalThis.fetch = (async () => Response.json(body, { status })) as never }
 const files = { rev: 3, files: [{ name: 'a.ttf', bytes: 1, kind: 'ttf', url: '/a' }], css: '' }
 const shown = () => { const { status, error, kept } = useJobs.getState().release; return [status, renderToStaticMarkup(ReleaseError({ error, kept }))] }
@@ -42,3 +43,76 @@ test('an export whose answer is lost, or does not come in time, says nothing of
   await runRelease()
   expect(shown()).toEqual(['error', expect.not.stringContaining(PROMISE)])
 })
+
+/** A lab still at work: the release is answered when told; `stops` holds what each request to stop it is answered, `false` once there are none. */
+const atWork = (...stops: boolean[]) => {
+  const asked: string[] = [], bodies: { run?: string }[] = []
+  let answer: (body: unknown, status?: number) => void = () => {}
+  globalThis.fetch = ((url: string, init: RequestInit) => {
+    asked.push(url.split('/').pop()!)
+    bodies.push(JSON.parse(String(init.body)))
+    if (url.endsWith('/stop')) {
+      const stopped = stops.shift() ?? false
+      if (stopped) answer({ error: 'Release stopped', stopped: true, kept: true }, 409)
+      return Promise.resolve(Response.json({ stopped }))
+    }
+    return new Promise((done, no) => {
+      answer = (body, status = 200) => done(Response.json(body, { status }))
+      init.signal?.aborted ? no(init.signal.reason) : init.signal?.addEventListener('abort', () => no(init.signal!.reason))
+    })
+  }) as never
+  return { asked, bodies, answer: (body: unknown) => answer(body) }
+}
+const job = () => useJobs.getState().release
+
+test('the page waits for an export as long as the lab works on it', async () => {
+  const lab = atWork()
+  // any limit the page sets is over at once
+  AbortSignal.timeout = () => AbortSignal.abort(new DOMException('signal timed out', 'TimeoutError'))
+  const run = runRelease()
+  await Bun.sleep(5)
+  expect([job().status, job().error]).toEqual(['running', undefined])
+  lab.answer(files)
+  await run
+  expect(job().status).toBe('done')
+})
+
+test('stopping an export brings back at once what was there, and stops that run in the lab', async () => {
+  reply(files)
+  await runRelease()
+  const before = job(), lab = atWork(false, true), run = runRelease()
+  await Bun.sleep(5)
+  // asked again from the palette: it is the same export
+  await runRelease()
+  stopRelease()
+  expect(job()).toEqual(before)
+  await run
+  expect(job()).toEqual(before)
+  // the first stop came before the lab knew of the release
+  expect(lab.asked).toEqual(['release', 'stop', 'stop'])
+  expect([typeof lab.bodies[0].run, new Set(lab.bodies.map((b) => b.run)).size]).toEqual(['string', 1])
+})
+
+test('an export stopped while the project is being saved is never asked for', async () => {
+  const lab = atWork(), saved = Promise.withResolvers<never>()
+  api.putProject = () => saved.promise
+  useStore.setState({ dirty: true })
+  const run = runRelease()
+  await Bun.sleep(5)
+  expect(job().status).toBe('running')
+  stopRelease()
+  expect(job().status).toBe('idle')
+  saved.resolve({ ...useStore.getState().project, rev: 1 } as never)
+  await run
+  expect([lab.asked, job().status]).toEqual([[], 'idle'])
+})
+
+test('one button changes from starting the export to stopping it, and is never disabled while it runs', () => {
+  const done: string[] = [], draw = (running: boolean) => RunButton({ running, disabled: true, onRun: () => done.push('run'), onStop: () => done.push('stop'), children: 'Generar release' })
+  const html = (running: boolean) => renderToStaticMarkup(draw(running))
+  expect([html(false).includes('disabled'), html(false).includes('Generar release')]).toEqual([true, true])
+  expect([html(true).includes('disabled'), html(true).includes('Detener'), html(true).includes('Generar release')]).toEqual([false, true, false])
+  // the second click of a double click must not stop what the first began
+  for (const detail of [0, 1, 2]) draw(true).props.onClick({ detail })
+  expect(done).toEqual(['stop', 'stop'])
+})
```

Commands: `bun test apps/web/src/lib/release.test.ts` and `bun test apps/server/src/server.test.ts --timeout 60000 -t "stops by the id"`. Seen failing:

| Test | On what | What it received |
| --- | --- | --- |
| the page waits… | L2b | `"error", "El servidor no respondió en 180 s"` instead of `"running"` |
| stopping an export brings back… | L2b | the card stays running; the test ran out of time (4 s) |
| stopped while the project is being saved | L2b, and a version that waited for the save | `"running"` instead of `"idle"` |
| one button changes… | the button disabled while it runs, as today | `disabled` |
| a release stops by the id… | L2b | there is no route: the answer to `stop` is not `{ stopped }` |
| the same | a version where the lost request stops the export, as in the first design | 409 instead of 200 |
| the same | without `cut` | over 2 s to answer |

**The change.**

```diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -192,7 +192,16 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     })
   })
 
-  app.post('/api/projects/:id/release', async (c) => c.json(await lab.releaser.release(await store.get(c.req.param('id')))))
+  /** `run`, optional: an id chosen by whoever asks, to stop this release by. A request that is lost leaves the release at work. */
+  app.post('/api/projects/:id/release', async (c) => {
+    const { run } = await body<{ run?: unknown }>(c)
+    return c.json(await lab.releaser.release(await store.get(c.req.param('id')), typeof run === 'string' ? run : undefined))
+  })
+  /** Stops that release and no other; `stopped: false` when there is nothing to stop. For the designer: no agent tool reaches it. */
+  app.post('/api/projects/:id/release/stop', async (c) => {
+    const { run } = await body<{ run?: unknown }>(c)
+    return c.json({ stopped: typeof run === 'string' && lab.releaser.stop(c.req.param('id'), run) })
+  })
   app.post('/api/projects/:id/qa', async (c) => c.json(await lab.releaser.qa(await store.get(c.req.param('id')))))
 
   /** PNG via the engine (no compile). Query: text, size, location | locations (a;b;c or JSON array), params (JSON), master, proposal, width. */
--- a/apps/server/src/ir.ts
+++ b/apps/server/src/ir.ts
@@ -13,13 +13,13 @@ export const DRAW_LIMITS = { preview: 90_000, png: 90_000, complete: 120_000, ch
 const cmd = [process.execPath, join(import.meta.dir, 'ir.cli.ts')]
 const lanes = { preview: createWorker('dibujo', { cmd }), png: createWorker('muestra', { cmd }), batch: createWorker('familia', { cmd }) }
 const lane = { preview: lanes.preview, png: lanes.png, complete: lanes.batch, checks: lanes.batch, compare: lanes.batch, spacing: lanes.batch, ir: lanes.batch, release: lanes.batch }
-const draw = <T, K extends keyof DrawJobs = keyof DrawJobs>(job: K, payload: DrawJobs[K], limit: number = DRAW_LIMITS[job], signal?: AbortSignal) => lane[job].request<T>(job, payload, limit, signal)
+const draw = <T, K extends keyof DrawJobs = keyof DrawJobs>(job: K, payload: DrawJobs[K], limit: number = DRAW_LIMITS[job], signal?: AbortSignal, cut = false) => lane[job].request<T>(job, payload, limit, signal, cut)
 
 /** The IR of a project, or of one design location (its process keeps drawn glyphs between jobs). */
 export const drawIR = (project: Project, location?: Record<string, number>, limit?: number, signal?: AbortSignal) =>
   location ? draw<FontIR>('preview', { project, location }, limit, signal) : draw<FontIR>('ir', { project }, limit)
 /** The IR a release compiles: the project's, and the supports that keep its variable font on what the screen shows. */
-export const drawRelease = (project: Project) => draw<FontIR>('release', { project })
+export const drawRelease = (project: Project, stop?: AbortSignal) => draw<FontIR>('release', { project }, undefined, stop, true)
 /** The letters nobody has drawn, in the hand of the ones there are. */
 export const complete = (project: Project, limit?: number) => draw<Completion>('complete', { project }, limit)
 /** The lab checks and the spacing solver kern whole families, so they are drawn away from the server too. */
--- a/apps/server/src/release.ts
+++ b/apps/server/src/release.ts
@@ -226,21 +226,25 @@ const swap = async (build: string) => {
 
 let arialMetrics: Promise<FontMetrics | undefined> | undefined
 
+/** A release asked for with an id can be stopped by it, until its files begin to take the place of the old ones (`late`). */
+type Run = { quit: AbortController; late?: boolean }
+
 /** Build every release binary, then CSS + specimen, into projects/<id>/build (serialized per project). */
 export const createReleaser = (store: Store, worker: Worker) => {
+  const runs = new Map<string, Run>(), runKey = (id: string, run: string) => `${id} ${run}`
   const running = new Map<string, Promise<unknown>>(), buildDir = (id: string) => join(store.dir(id), 'build')
   const metrics = async (path: string) => (await worker.request<{ fonts: FontMetrics[] }>('metrics', { paths: [path], chars: CHARS })).fonts[0]
 
   /** Both halves of a family go out together, whichever is asked for: `mate` is the other one. */
-  const build = async (p: Project, mate?: { project: Project; half: Half }): Promise<Release> => {
+  const build = async (p: Project, mate?: { project: Project; half: Half }, own?: Run): Promise<Release> => {
     const lead = mate?.half === 'upright' ? mate.project : p, italic = !mate ? undefined : mate.half === 'italic' ? mate.project : p
     const why = releaseProblem(p) ?? (mate && releaseProblem(mate.project)?.replace('Release bloqueado:', `Release bloqueado por la ${mate.half === 'italic' ? 'cursiva' : 'redonda'}:`)) ?? (italic && pairProblem(lead, italic))
     if (why) throw new HttpError(409, why)
     const home = buildDir(p.id), outDir = join(home, NEXT)
     await mkdir(outDir, { recursive: true })
-    const irOf = async (q: Project) => foldCase(q, await drawRelease(releasable(q)))
+    const irOf = async (q: Project) => foldCase(q, await drawRelease(releasable(q), own?.quit.signal))
     const make = async (ir: FontIR, sibling?: FontIR) => {
-      const { files } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, sibling, outDir, subsets: true })
+      const { files } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, sibling, outDir, subsets: true }, undefined, own?.quit.signal, true)
       return { ir, raw: files, files: files.map(({ name, bytes, kind }): ReleaseFile => ({ name, bytes, kind, url: fileUrl(p.id, name) })) }
     }
     // the family is the upright's: its name, version and license
@@ -268,21 +272,25 @@ export const createReleaser = (store: Store, worker: Worker) => {
       ...(mate && { companion: { id: mate.project.id, family: mate.project.meta.family, rev: mate.project.rev, half: mate.half } }),
     }
     await Bun.write(join(outDir, DONE), JSON.stringify({ ...release, paths: raw.map((f) => join(home, f.name)) }, null, 2))
+    own?.quit.signal.throwIfAborted()
+    if (own) own.late = true
     await swap(home)
     return release
   }
 
   /** Whole or not at all: a build that fails leaves the files of the one before as they were, and its error says so (`kept`) when they are all there. */
-  const replace = async (p: Project, mate?: { project: Project; half: Half }) => {
+  const replace = async (p: Project, mate?: { project: Project; half: Half }, own?: Run) => {
     const home = buildDir(p.id)
     try {
+      own?.quit.signal.throwIfAborted()
       // before the minutes of drawing, not after
       if (!(await settle(home))) throw held()
-      const release = await build(p, mate)
+      const release = await build(p, mate, own)
       await settle(home)
       return release
-    } catch (e) {
-      await settle(home).catch((x) => console.error(x))
+    } catch (x) {
+      const e = own?.quit.signal.aborted ? new HttpError(409, 'Release stopped', { stopped: true }) : x
+      await settle(home).catch((err) => console.error(err))
       throw existsSync(join(home, DONE)) && e instanceof Error ? Object.assign(e, { kept: true }) : e
     }
   }
@@ -293,9 +301,24 @@ export const createReleaser = (store: Store, worker: Worker) => {
     return run
   }
 
-  const release = async (p: Project): Promise<Release> => {
-    const mate = await store.companion(p.id), run = () => store.using(p.id, () => serial(p.id, () => replace(p, mate ?? undefined)), true)
-    return mate ? store.using(mate.project.id, run, true) : run()
+  /** `run`: the id by which whoever asks can stop it. */
+  const release = async (p: Project, run?: string): Promise<Release> => {
+    const own: Run | undefined = run === undefined ? undefined : { quit: new AbortController() }, key = runKey(p.id, run ?? '')
+    if (own) runs.set(key, own)
+    try {
+      const mate = await store.companion(p.id), go = () => store.using(p.id, () => serial(p.id, () => replace(p, mate ?? undefined, own)), true)
+      return await (mate ? store.using(mate.project.id, go, true) : go())
+    } finally {
+      if (own && runs.get(key) === own) runs.delete(key)
+    }
+  }
+
+  /** False when there is nothing to stop: no such release, one that ended, or one whose files are already taking their place. */
+  const stop = (id: string, run: string) => {
+    const own = runs.get(runKey(id, run))
+    if (!own || own.late) return false
+    own.quit.abort()
+    return true
   }
 
   /** OTS on every release binary (what browsers sanitize is the WOFF2) + Font Bakery on the TTFs (static/ and variable/ are separate families). */
@@ -318,7 +341,7 @@ export const createReleaser = (store: Store, worker: Worker) => {
     })
   }, true)
 
-  return { release, qa }
+  return { release, stop, qa }
 }
 
 export type Releaser = ReturnType<typeof createReleaser>
--- a/apps/server/src/worker.ts
+++ b/apps/server/src/worker.ts
@@ -123,12 +123,13 @@ export const createWorker = (name: string, opts: { cwd?: string; cmd?: string[]
     }
   }
 
-  const enqueue = (request: Omit<Job, 'waiters'>, signal?: AbortSignal) =>
+  const enqueue = (request: Omit<Job, 'waiters'>, signal?: AbortSignal, cut = false) =>
     new Promise<unknown>((resolve, reject) => {
       if (stopped) return reject(new WorkerError(`${name} worker stopped`))
       const job: Job = { ...request, waiters: [{ resolve, reject }] }, abandon = () => {
-        const i = queue.indexOf(job)
-        if (i >= 0) queue.splice(i, 1), reject(new HttpError(503, 'Request abandoned'))
+        const i = queue.indexOf(job), gone = new HttpError(503, 'Request abandoned')
+        if (i >= 0) queue.splice(i, 1), reject(gone)
+        else if (cut && current?.waiters === job.waiters) fail(gone), kill(), pump()
       }
       queue.push(job)
       if (signal?.aborted) return abandon()
@@ -145,8 +146,8 @@ export const createWorker = (name: string, opts: { cwd?: string; cmd?: string[]
 
   return {
     name,
-    /** `signal`: whoever asked is gone; the job leaves the queue, unless it had started. */
-    request: async <T>(cmd: string, payload: unknown = {}, timeout = TIMEOUTS[cmd] ?? 60_000, signal?: AbortSignal) => (await enqueue({ cmd, payload, timeout }, signal)) as T,
+    /** `signal`: whoever asked is gone; the job leaves the queue. One that had started goes on, unless `cut`: then it ends with its process. */
+    request: async <T>(cmd: string, payload: unknown = {}, timeout = TIMEOUTS[cmd] ?? 60_000, signal?: AbortSignal, cut = false) => (await enqueue({ cmd, payload, timeout }, signal, cut)) as T,
     get busy() {
       return !!current || queue.length > 0
     },
--- a/apps/web/src/components/ReleaseJob.tsx
+++ b/apps/web/src/components/ReleaseJob.tsx
@@ -1,3 +1,6 @@
+import type { ReactNode } from 'react'
+import * as Ic from './Icons'
+
 /** Only the lab knows if the files of the last export are still whole: with no answer from it, nothing is said of them. */
 export const ReleaseError = ({ error, kept }: { error?: string; kept?: boolean }) => (
   <>
@@ -5,3 +8,16 @@ export const ReleaseError = ({ error, kept }: { error?: string; kept?: boolean }
     {kept && <p className="muted" style={{ margin: '4px 0 8px' }}>Los archivos anteriores siguen ahí.</p>}
   </>
 )
+
+/** One button that changes in place, so that the focus stays on it from the start of an export to its end. */
+export const RunButton = ({ running, disabled, onRun, onStop, children }: { running: boolean; disabled: boolean; onRun: () => void; onStop: () => void; children: ReactNode }) => (
+  <button
+    className="btn primary"
+    disabled={disabled && !running}
+    // the second click of a double click, or Enter held down, would undo the first
+    onKeyDown={(e) => { if (e.key === 'Enter' && e.repeat) e.preventDefault() }}
+    onClick={(e) => { if (e.detail < 2) (running ? onStop : onRun)() }}
+  >
+    {running ? <><Ic.Pause /> Detener</> : children}
+  </button>
+)
--- a/apps/web/src/lib/actions.ts
+++ b/apps/web/src/lib/actions.ts
@@ -4,7 +4,7 @@ import { useStore } from './store'
 import { saveNow, sanitize, expect } from './persistence'
 import { normalizeProposal } from './proposals'
 
-type Job<T> = { status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string; /** it failed, and the lab says that the files of the last export are all there */ kept?: boolean }
+type Job<T> = { status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string; /** it failed, and the lab says that the files of the last export are all there */ kept?: boolean; /** ends it, while it runs */ stop?: () => void }
 
 export const useJobs = create<{ qa: Job<QaResult>; release: Job<ReleaseResult> }>()(() => ({ qa: { status: 'idle' }, release: { status: 'idle' } }))
 
@@ -16,18 +16,32 @@ export const readOnlyBlocked = (what: string) => {
   return true
 }
 
-const run = async <K extends 'qa' | 'release'>(k: K, fn: () => Promise<K extends 'qa' ? QaResult : ReleaseResult>) => {
+/** `end`: tells the lab to stop what `fn` asked it for; true when it did. */
+const run = async <K extends 'qa' | 'release'>(k: K, fn: () => Promise<K extends 'qa' ? QaResult : ReleaseResult>, end?: () => Promise<boolean>) => {
   if (readOnlyBlocked(k === 'qa' ? 'el QA' : 'el release')) return
   const t0 = performance.now(), project = useStore.getState().project.id
   // another project's answer says nothing of this one
-  const last = useJobs.getState()[k].project === project ? useJobs.getState()[k] : {}, current = () => useJobs.getState()[k].project === project
-  useJobs.setState({ [k]: { ...last, project, status: 'running', error: undefined, kept: undefined } } as never)
+  const last: Partial<Job<unknown>> = useJobs.getState()[k].project === project ? useJobs.getState()[k] : {}, current = () => !stopped && useJobs.getState()[k].project === project
+  // asked twice, from the palette: the first is still at work
+  if (end && last.status === 'running') return
+  let stopped = false, waiting = false
+  /** The screen goes back at once; the lab hears it as soon as it can: a stop that overtakes its release finds nothing yet. */
+  const stop = async () => {
+    stopped = true
+    useJobs.setState({ [k]: { status: 'idle', ...last } } as never)
+    while (waiting && !(await end!().catch(() => false))) await new Promise((done) => setTimeout(done, 300))
+  }
+  useJobs.setState({ [k]: { ...last, project, status: 'running', error: undefined, kept: undefined, ...(end && { stop: () => void stop() }) } } as never)
   try {
     await saveNow()
+    if (stopped) return
+    waiting = true
     const result = await fn()
     if (current()) useJobs.setState({ [k]: { project, status: 'done', result, at: Date.now(), ms: Math.round(performance.now() - t0), rev: result.rev } } as never)
   } catch (e) {
-    if (current()) useJobs.setState({ [k]: { ...useJobs.getState()[k], status: 'error', error: (e as Error).message, kept: e instanceof ApiError && (e.body as { kept?: boolean } | null)?.kept === true, at: Date.now() } } as never)
+    if (current()) useJobs.setState({ [k]: { ...useJobs.getState()[k], stop: undefined, status: 'error', error: (e as Error).message, kept: e instanceof ApiError && (e.body as { kept?: boolean } | null)?.kept === true, at: Date.now() } } as never)
+  } finally {
+    waiting = false
   }
 }
 
@@ -38,7 +52,15 @@ export const useJob = <K extends 'qa' | 'release'>(k: K) => {
 }
 
 export const runQa = () => run('qa', () => api.qa(useStore.getState().project.id))
-export const runRelease = () => run('release', () => api.release(useStore.getState().project.id))
+export const runRelease = () => {
+  const { id } = useStore.getState().project, own = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
+  return run('release', () => api.release(id, own), async () => (await api.stopRelease(id, own)).stopped)
+}
+/** Stops the export of the typeface on screen. */
+export const stopRelease = () => {
+  const { release } = useJobs.getState()
+  if (release.project === useStore.getState().project.id) release.stop?.()
+}
 
 export const copyText = async (text: string, what: string) => {
   try {
--- a/apps/web/src/lib/api.ts
+++ b/apps/web/src/lib/api.ts
@@ -64,14 +64,14 @@ const logged = async <T>(method: string, path: string, attempt: number | undefin
   }
 }
 
-const req = async <T>(path: string, init: RequestInit & { json?: unknown; timeout?: number; attempt?: number } = {}): Promise<T> => {
+const req = async <T>(path: string, init: RequestInit & { json?: unknown; timeout?: number | null; attempt?: number } = {}): Promise<T> => {
   const { json, timeout = 15000, attempt, ...rest } = init
-  const timer = AbortSignal.timeout(timeout)
+  const timer = timeout === null ? undefined : AbortSignal.timeout(timeout), signals = [rest.signal, timer].filter((s) => !!s)
   return logged(rest.method ?? 'GET', path, attempt, async () => {
     try {
       const res = await fetch(BASE + path, {
         ...rest,
-        signal: rest.signal ? AbortSignal.any([rest.signal, timer]) : timer,
+        signal: signals.length ? AbortSignal.any(signals) : undefined,
         headers: { ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...rest.headers },
         body: json !== undefined ? JSON.stringify(json) : rest.body,
       })
@@ -85,7 +85,7 @@ const req = async <T>(path: string, init: RequestInit & { json?: unknown; timeou
       if (!res.ok) throw new ApiError(res.status, body, errMessage(body, `${res.status} ${res.statusText}`))
       return { status: res.status, value: body as T }
     } catch (e) {
-      if (timer.aborted && !rest.signal?.aborted) throw new TimeoutError(`El servidor no respondió en ${Math.round(timeout / 1000)} s`)
+      if (timeout !== null && timer?.aborted && !rest.signal?.aborted) throw new TimeoutError(`El servidor no respondió en ${Math.round(timeout / 1000)} s`)
       throw e
     }
   })
@@ -168,7 +168,9 @@ export const api = {
       return { status: res.status, value: { buf, ms: Number(res.headers.get('x-preview-ms')) || Math.round(performance.now() - t0) } }
     })
   },
-  release: (id: string) => req<ReleaseResult>(`/api/projects/${encodeURIComponent(id)}/release`, { method: 'POST', json: {}, timeout: 180000 }),
+  /** No limit here: each step has its own in the server, which always answers (DRAW_LIMITS and TIMEOUTS, in its ir.ts and worker.ts). `run`: an id of ours, to stop it by. */
+  release: (id: string, run: string) => req<ReleaseResult>(`/api/projects/${encodeURIComponent(id)}/release`, { method: 'POST', json: { run }, timeout: null }),
+  stopRelease: (id: string, run: string) => req<{ stopped: boolean }>(`/api/projects/${encodeURIComponent(id)}/release/stop`, { method: 'POST', json: { run } }),
   qa: async (id: string) => {
     const body = await req<Partial<QaResult>>(`/api/projects/${encodeURIComponent(id)}/qa`, { method: 'POST', json: {}, timeout: 300000 })
     return { ...body, ots: body.ots ?? [], fontbakery: body.fontbakery ?? [] } as QaResult
--- a/apps/web/src/modes/Release.tsx
+++ b/apps/web/src/modes/Release.tsx
@@ -1,12 +1,12 @@
 import { useEffect, useState } from 'react'
 import { useStore } from '../lib/store'
 import { api, type QaGroup, type QaIssue } from '../lib/api'
-import { useJob, runQa, runRelease, runAgent, copyText, checkAgent } from '../lib/actions'
+import { useJob, runQa, runRelease, stopRelease, runAgent, copyText, checkAgent } from '../lib/actions'
 import { leftOut } from '../lib/leftout'
 import { filesOf } from '../lib/skin'
 import * as Ic from '../components/Icons'
 import { goToPair, usePair } from '../components/Italic'
-import { ReleaseError } from '../components/ReleaseJob'
+import { ReleaseError, RunButton } from '../components/ReleaseJob'
 import { Review } from '../components/Review'
 import { loadTrash } from '../components/Trash'
 import { titleOf } from '../lib/pair'
@@ -168,12 +168,12 @@ export default function Release() {
             <div className="card-h">
               <span className="grow">Release web</span>
               {rel.status === 'done' && <span className="muted" style={{ fontWeight: 400 }}>{stale(rel) ? 'Desactualizado · ' : ''}rev {rel.result?.rev ?? rel.rev}</span>}
-              <button className="btn primary" disabled={!online || rel.status === 'running'} onClick={() => void runRelease()}><Ic.Download /> {rel.status === 'done' ? 'Regenerar' : 'Generar release'}</button>
+              <RunButton running={rel.status === 'running'} disabled={!online} onRun={() => void runRelease()} onStop={stopRelease}><Ic.Download /> {rel.status === 'done' ? 'Regenerar' : 'Generar release'}</RunButton>
             </div>
             <div className="card-b">
               {fixed && <p className="muted" style={{ margin: rel.result ? '0 0 8px' : 0 }}>{fixed}</p>}
               {rel.status === 'idle' && !fixed && <p className="muted" style={{ margin: 0 }}>Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen.</p>}
-              {rel.status === 'running' && <Skeleton rows={5} />}
+              {rel.status === 'running' && <><p className="muted" role="status" style={{ marginTop: 0 }}>Preparando los archivos. Puede tardar unos minutos…</p><Skeleton rows={5} /></>}
               {rel.status === 'error' && <ReleaseError error={rel.error} kept={rel.kept} />}
               {rel.result && rel.status !== 'running' && (
                 <>
--- a/scripts/copy-audit/walk/agents.ts
+++ b/scripts/copy-audit/walk/agents.ts
@@ -14,8 +14,10 @@ const raise = (p: any, change: (m: any, i: number) => object) => p.masters.map((
 const agentUp = ({ path }: { path: string }) => (path.startsWith('/api/agent/status') ? { status: 200, body: { available: true, provider: 'walk', model: 'walk-model', roles: ROLES } } : undefined)
 
 const reviewed = async (w: Walk) => { await w.settle(1200); await w.page.waitFor(`document.querySelector('.review') && !document.querySelector('.review .skel')`, { timeout: 90_000 }); await w.settle(400); await unfold(w) }
+/** Its work is over: the button that builds is never disabled, it changes into the one that stops. */
+const idle = (n: number) => `((b) => b?.disabled === false && !b.closest('.card').querySelector('.skel'))(document.querySelectorAll('.card .card-h .btn.primary')[${n}])`
 /** The two buttons of Release: 0 runs the QA, 1 builds. */
-const buttons = (w: Walk) => ({ main: (n: number) => w.click('.card .card-h .btn.primary', n), done: (n: number) => w.page.waitFor(`document.querySelectorAll('.card .card-h .btn.primary')[${n}]?.disabled === false`, { timeout: 100_000 }) })
+const buttons = (w: Walk) => ({ main: (n: number) => w.click('.card .card-h .btn.primary', n), done: (n: number) => w.page.waitFor(idle(n), { timeout: 100_000 }) })
 
 export const agents: State[] = [
   {
@@ -212,7 +214,7 @@ export const agents: State[] = [
   {
     id: 'release-refused', lab: 'samples', fresh: true, description: 'Releases the server refuses: drawings without a contour, an italic with an upright master, a roman with a slanted one; the QA of an italic on its own', how: 'fonts saved with the fault through the API; needs the Python pipeline', timeout: 600_000,
     run: async (w) => {
-      const main = async (id: string, n: number, name: string) => { await w.open({ p: id, m: 'release' }); await w.settle(1500); await listen(w); await w.click('.card .card-h .btn.primary', n); await w.page.waitFor(`document.querySelectorAll('.card .card-h .btn.primary')[${n}]?.disabled === false`, { timeout: 100_000 }); await overheard(w); await w.settle(500); await unfold(w); await w.snap(name) }
+      const main = async (id: string, n: number, name: string) => { await w.open({ p: id, m: 'release' }); await w.settle(1500); await listen(w); await w.click('.card .card-h .btn.primary', n); await w.page.waitFor(idle(n), { timeout: 100_000 }); await overheard(w); await w.settle(500); await unfold(w); await w.snap(name) }
       const nothing = (p: any) => ({ drawing: { kind: 'outline', masters: Object.fromEntries(p.masters.map((m: any) => [m.id, { d: '', adv: 340 }])) } })
       for (const [name, letters] of [['One', 'n'], ['Two', 'no']]) await w.step(name, async () => { const v = await w.project(`Walk Void ${name}`); await w.put(v.id, (p) => ({ ...p, glyphEdits: Object.fromEntries([...letters].map((g) => [g, nothing(p)])) })); await main(v.id, 1, `void-${letters}`) })
       for (const [name, which, slant] of [['Upright', 1, 0], ['Slanted', 0, 9]] as const) await w.step(name, async () => {
```

`scripts/copy-audit/walk/agents.ts` waited for the button to be enabled again. It is now never disabled while it runs, so the walk waits for the card to have no skeleton. The walk was not run.

**Tasks by model.** The "always" tasks, plus:

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Stop at five moments (queued, drawing, compiling, second half of a pair, end) in a throwaway lab | Sonnet | the branch | the card, `build/` and `/api/health` each time |
| Review: who else can lose a job with `cut`? | Opus | the diff | findings |

**Rules and decisions.** No rule changes. New rows: `web:components/ReleaseJob.tsx:ef187497`, `web:modes/Release.tsx:874b1795`, and `server:release.ts:c3df25d4` («Release stopped», `remove`: nobody reads it). In `settled.md`, `export.fonts.slow.error` keeps its message and its "Where" becomes the lost connection; the notes of `541d8701` and `d95e4819` say the same.

**Acceptance check.** The standard checks, and this path, **run in Chrome with the keyboard** on a throwaway lab:

1. Tab to «Generar release» (346 stops from the top: every glyph is one). Enter: the button says «Detener», the sentence appears, the focus stays.
2. Enter: at once «Generar release», focus on it, the card as before. `/api/health` says `"batch":"idle"` a second later.
3. Space: it exports. When it ends by itself the focus is on «Regenerar».
4. Enter, wait 4 s, Enter: the 14 files of before are listed and the first one downloads.
5. Change the weight with a save that takes 4 s; Enter, Enter: «Detener» and back at once; the project is saved, and no release is asked for.
6. Enter, reload the page: the export ends, `release.json` is new.
7. Double click, and Enter held down: it is exporting («Detener»), not stopped.
8. A failure of the features: error, sentence about the files, focus on «Generar release».

**Risk and way back.** Stopping ends a process; the next job starts another. If a browser cuts long requests by itself, the page shows an error and the export goes on, as today. Nothing new is saved. Revert, before L2b.

**Kind.** Changes what the designer sees: a button, a sentence, no more error at 180 s. Waits.

---

# Texts for the designer to approve

"Today" is what `main` shows. "Decided" is the final wording of the audit, which reaches the screen with PR 10 on. A final wording changes only where the fix makes it false, and only in that part.

| PR | `id` | Where | On screen today | Decided by the audit (ES / EN) | After L2: on screen, and final (ES / EN) | Forced by the fix? |
| --- | --- | --- | --- | --- | --- | --- |
| L2b | `export.fonts.kept.note` **new** | under the error of an export | nothing | none | «Los archivos anteriores siguen ahí.» / "The previous files are still there." | No: it says what the fix gives |
| L2b | `export.failed.filesInUse.error` **new** | the error of an export (also reaches agents) | nothing | none | «No se pueden reemplazar los archivos de la exportación anterior. Puede que otro programa tenga alguno abierto. Ciérralo y vuelve a intentarlo.» / "The files of the previous export can’t be replaced. Another program may have one open. Close it and try again." | Yes: a new case |
| L2b | `export.failed.noTtf.error` | the error of an export (also reaches agents) | "release produced no static TTF" | «La exportación falló: no se creó ningún archivo TTF. Los archivos anteriores ya no están. Vuelve a exportar; si se repite, mira el registro del servidor.» / "The export failed: no TTF file was made. The previous files are gone. Export again; if it happens again, look at the server’s log." | On screen: the same as today. Final: without «Los archivos anteriores ya no están.» / "The previous files are gone." | Yes: false now |
| L2b | `export.fonts.description` | the card, before the first export | «Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen.» | «Archivos para instalar (TTF), archivos para webs (WOFF2) y un espécimen. Cada exportación borra los archivos anteriores antes de crear los nuevos.» / "Files to install (TTF), files for websites (WOFF2) and a specimen. Each export deletes the previous files before making the new ones." | On screen: the same as today. Final: only the first sentence of each | Yes: false now |
| L2b, L2d | `export.fonts.slow.error` | the error, when the connection of an export is lost | the browser's own words, such as "Failed to fetch"; at 180 s, «El servidor no respondió en 180 s» | «La exportación tarda más de lo normal y puede que siga en marcha en el laboratorio. Los archivos anteriores ya no están.» / "The export is taking longer than usual and may still be running in the lab. The previous files are gone." | On screen: the browser's words; the message at 180 s goes away with L2d. Final: without the last sentence of each | Yes: false now |
| L2b | `server.tool.buildRelease.description` **(agents)** | description of `build_release` | says nothing of the previous files | includes «Antes se borran los archivos de la exportación anterior, así que, si esta falla, no queda ninguno hasta que vuelvas a exportar.» / "The files of the previous export are removed first, so if this one fails there are none until you export again." | The tool: the same as today. Final: without that sentence | Yes: false now |
| L2c | `export.fileChecks.summary` | summary of the file checks | «{n} archivos · sin fallos de Font Bakery» or «… · {n} fallos de Font Bakery», with the broken checks counted as faults | «… · 1 comprobación no se pudo hacer» or «… · {n} comprobaciones no se pudieron hacer» / "… · 1 check couldn’t run" or "… · {n} checks couldn’t run" | On screen, added to today's line: « · 1 comprobación no se pudo hacer» or « · {n} comprobaciones no se pudieron hacer». Final: unchanged | Yes |
| L2c | `export.fileChecks.status.error` | label of a check that broke | «Error», in red | «Sin comprobar» / "Not checked" | «Sin comprobar», in yellow. Final: unchanged | Yes: "error" reads as a fault of the font |
| L2c | `export.fileChecks.notReady.broken` **new** | after «No está listo para publicar.», when nothing has to be mended | «Resuelve los fallos y repite el QA.» | none | On screen: «Alguna comprobación no se pudo hacer, y eso no es un problema de la fuente. Repite el QA; si vuelve a pasar, mira su mensaje.» Final: «Alguna comprobación no se pudo hacer, y eso no es un problema de la fuente. Vuelve a comprobar los archivos; si se repite, mira su mensaje.» / "A check couldn’t run, and that is not a problem of the font. Check the files again; if it happens again, look at its message." | Yes: there are no faults to solve |
| L2c | «Sin arreglo conocido en el lab.» and «Pedir arreglo al agente» | the detail of a check that broke | both shown | unchanged | not shown for a check that broke; the same as today for a fault | Yes |
| L2c | `server.tool.runQa.result.broken` **new (agents)** | answer of `run_qa` | nothing | none | «Comprobaciones que no se pudieron hacer: {n}. No dicen nada de la fuente, pero unos archivos con una comprobación sin hacer no están listos.» / "Checks that could not run: {n}. They say nothing about the font, but files with a check that could not run are not ready." (the tool speaks English) | Yes |
| L2c | `AGENTS.md`, "QA gates (release)" **(agents)** | instructions | "OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL (`run_qa`, which takes minutes)." | none | "OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL and no check that could not run (ERROR) (`run_qa`, which takes minutes)." | Yes: the gate was silent on them |
| L2d | `export.fonts.stop.action` **new** | the button, while an export runs | «Generar release» or «Regenerar», disabled | none; the words of `agent.stop.action` | «Detener» / "Stop" | Yes |
| L2d | `export.fonts.running.status` **new** | the card, while an export runs | grey bars, no text | none | «Preparando los archivos. Puede tardar unos minutos…» / "Preparing the files. It can take a few minutes…" | No: it tells that there is a wait |

Not for approval, because nobody reads them on screen: "Release stopped" (an answer the page ignores) and "[{name}] output ended: restarting" (the console of the server).

# Open questions

1. **Exported pieces that stay (L2b).** `build/lettering/` survives a release from now on. Recommended: yes; erasing them was a side effect.
2. **The new sentences of the table.** Recommended: as written.
3. **Raise the Bun of CI?** Recommended: not in L2; the comment in `ci.yml` says what to do when it happens.
4. **`fresh` in the states of the walk** (follow-up of B077). Recommended: leave it, and take it off the next time that the walk is run.
