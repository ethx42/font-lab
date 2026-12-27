# L3. The trash restores what was thrown away, under its own name, and says the truth when a reply is lost

Three pull requests, stacked, in this order:

- **L3a**: an id in the trash is nobody else's, and a piece draws again when its typeface comes back (B012).
- **L3b**: what was erased is erased, what cannot be read is told as that and comes back from its history, and the dialogs promise only what is so (B011, B026, system F2). It starts from L3a's branch.
- **L3c**: a delete, a restore and an erase can be asked again, and the window does so when a reply is lost; no work is lost meanwhile (B015, system F3). It starts from L3b's branch.

All three change what the designer sees, so all three wait for approval; one look at the three together is enough. L3a was built on `main` at `8f507c2`; L3b and L3c were **revised after the system review** and rebuilt on L3a's head `590abce`, with Bun 1.3.10, tests first. The diffs are the ones that passed. The cut works in code: at the end of each pull request the tests, both type checks and `--strict` pass.

**Why three.** L3a is small and stops the worst loss (pieces drawn with another family's letters). L3b empties the browser's copies under an id, which is safe only once an id has one owner. L3c is the riskiest, because it touches the saving of open work and the answers of the server: if it takes longer, the other two do not wait.

**What was decided**

| | Choice | Why |
| --- | --- | --- |
| B012 | Never hand out an id that a restorable typeface in the trash holds. No relinking of pieces | Relinking would rewrite saved pieces of other projects, and nobody can tell which typeface a piece was made with |
| B011 | A failed removal is a 409 with a sentence and `data.state = left`. What is left stays **in the list**, erasable and not restorable, and holds no id | Otherwise "try again" is impossible once the dialog is closed |
| System F2 | `left` means half erased and nothing else. What cannot be read is a **third state**, `unread`: told as that, holds its id, out of «Vaciar papelera», and restored from its newest whole save | A damaged file is not a lost typeface: its history is beside it |
| B026 | **Say** what is lost: undo and the pinned comparison. The pin goes at delete, as today | A pin that stays would reach the next typeface with the id when the erase is done from another browser |
| B015, system F3 | The **server** answers a repeated request with how the first one ended; the window sends the same request again and keeps saving meanwhile. No guessing from lists | Only the server knows. It also serves two windows, a restart, and any client to come |

---

# L3a. An id in the trash is nobody else's

**Goal.** The designer can start a typeface with the name of a deleted one, and the deleted one still comes back under its own id, with the pieces set in its letters drawing again at once.

**The defect (B012), confirmed; the audit's lines hold.** `freeId` (`apps/server/src/store.ts:70`) reads only `projects/`. Delete `una`, create «Una»: the new one is `una`. Then `trash.take` (`apps/server/src/trash.ts:85`) restores the old one as `una-2`; pieces that say `project: "una"` draw with the newcomer; `GET /api/trash/:entry/uses` (`apps/server/src/app.ts:155`) answers `[]`; the toast (`Trash.tsx:30`) says only «está de vuelta».

**A second one, found by the review.** `remote` (`apps/web/src/lib/lettering.ts:343`) keeps the typefaces read for pieces and is never emptied, not even of a failed read. So after «Recuperar» the piece does not draw until the page is reloaded; the opposite too: it goes on drawing with a deleted one, and with an erased one after another takes its id.

**Every place an id is handed out.** All end in `born` (`store.ts:100`) or in `take`, inside the `' create'` lock, so `freeId` is the only place to change:

| Path | Base id |
| --- | --- |
| `POST /api/projects`, also `create_project` of the agents | the slug of the family, or the `id` given |
| `POST /api/projects/from-piece` | the slug of the family |
| `POST /api/projects/:id/italic` | `<id>-italica` |
| Server start with no project (`apps/server/src/index.ts:6`) | `demo`: with `demo` in the trash it is now `demo-2` |
| Restore (`recover`, `store.ts:149`) | the entry's own id |

There is no "duplicate", and renaming a family changes `meta.family`, never the id.

**Entries that exist today.** Nothing saved is renamed or rewritten by the fix itself.

| State left by today's code | What happens after the fix |
| --- | --- |
| The id is free | comes back under it, as today |
| A live project took the id | comes back under a free one, as today, and **the toast now says which and why**. Pieces stay with the live one |
| Two entries with one id | the first restored takes it; the second gets a free id that no project **and no entry** has |
| An entry whose `project.json` cannot be read, or a `.borrando` leftover | holds no id: it cannot come back. L3b shows both |

**The cache of letters.** `forgetFont(id)` drops one id when an event about a typeface arrives; `forgetFontsBut(list)` drops those that left the list, in `syncProjects`. A failed read is never kept. A piece whose typeface is not in the list asks the lab nothing until the list changes; without that, every stroke of a slider would send a request that answers 404. The key of the letters gains `updatedAt`, because a newcomer can have the id **and** the revision of an erased one. The stage and the strip of forms look again when the list changes.

**What the designer sees.**

- Deleting «demo» and creating «demo» gives `demo-2`. **Nothing says why**: the menu shows the id beside the name, no more. Smallest thing that would, not built, for the designer to approve: a toast when the new id is not the one its name gives and the trash holds that one, «La id es demo-2: demo espera en la papelera.» (EN "Its id is demo-2: demo is waiting in the Trash.").
- A lab started empty with `demo` in the trash makes `demo-2`. The MCP server starts on `demo` (`apps/mcp/src/index.ts:30`) unless `FONTLAB_PROJECT` is set, so an agent's first tool answers `[project demo] project "demo" not found`. The error does **not** say what to do. The instructions of the server do name `list_projects` and `use_project`, and `list_projects` shows `demo-2` with no active mark. Today the agent finds a new `demo`. Smallest fix, not built (it is a text for agents): add "Use list_projects, then use_project." to that error in `call`.
- While the typeface is in the trash, the stage keeps the last picture it had, as it does today after a reload. It may be of another piece. Not in scope: an empty state needs its own text.

**Scope.** `freeId`, the toast, the cache. **Not in scope.** Relinking pieces; an id whose typeface was erased for good (open question 1); a typeface that another window or an agent changes while a piece of this window draws with it (stale until reload, as today).

**Files.** `apps/server/src/store.ts`, `trash.ts`, `trash.test.ts`, `italic.test.ts`; `apps/web/src/components/Trash.tsx`, `Trash.test.tsx` (new); `apps/web/src/lib/lettering.ts`, `lettering.test.ts`, `forms.ts`, `persistence.ts`; `docs/copy-audit/decisions/web.json`, and the generated `inventory.json` and `extraction-summary.json`.

**Depends on.** Nothing. Conflicts: see the end.

**Write this test first.** Six new tests. `bun test apps/server/src/trash.test.ts apps/web/src/components/Trash.test.tsx apps/web/src/lib/lettering.test.ts --timeout 60000`.

```diff
--- a/apps/server/src/italic.test.ts
+++ b/apps/server/src/italic.test.ts
@@ -2,7 +2,7 @@ import { afterAll, beforeAll, expect, test } from 'bun:test'
 import { mkdtemp, rm } from 'node:fs/promises'
 import { tmpdir } from 'node:os'
 import { join } from 'node:path'
-import { fracturaProject, isItalic, type Project } from '@lab/engine'
+import { fracturaProject, isItalic, newProject, type Project } from '@lab/engine'
 import { STARTS } from '@lab/lettering'
 import { createApp } from './app'
 import { createLab } from './lab'
@@ -47,7 +47,8 @@ test('the tie outlives a new name, an older revision and another id', async () =
   expect(await mate('romana')).toBe('romana-italica')
   const { entry, pair } = (await call('DELETE', '/api/projects/romana-italica')).body
   expect([pair.half, await mate('romana')]).toEqual(['italic', undefined])
-  await lab.store.create('Intrusa', 'romana-italica')
+  // a lab from before the bin held the ids could give this one away
+  await Bun.write(join(root, 'romana-italica', 'project.json'), JSON.stringify(newProject('romana-italica', 'Intrusa')))
   expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe('romana-italica-2')
   expect([await mate('romana'), await mate('romana-italica-2'), await mate('romana-italica')]).toEqual(['romana-italica-2', 'romana', undefined])
 })
--- a/apps/server/src/trash.test.ts
+++ b/apps/server/src/trash.test.ts
@@ -1,9 +1,9 @@
 import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
 import { existsSync } from 'node:fs'
-import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
+import { cp, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
 import { tmpdir } from 'node:os'
 import { join } from 'node:path'
-import type { Project } from '@lab/engine'
+import { newProject, type Project } from '@lab/engine'
 import { newComposition } from '@lab/lettering'
 import { createAgents } from './agent'
 import { createApp } from './app'
@@ -21,6 +21,8 @@ const call = async (method: string, path: string, json?: unknown, on = app) => {
 }
 const at = (...p: string[]) => join(root, ...p)
 const piece = (id: string, name: string, font: string) => call('PUT', `/api/projects/${id}/lettering/${name}`, { composition: newComposition(name, 'nano', { source: { kind: 'font', project: font } }) })
+/** A project with an id the bin holds, as a lab from before ids were held could make it. */
+const squat = async (id: string, family: string) => { const p = newProject(id, family); await Bun.write(at(id, 'project.json'), JSON.stringify(p)); return p }
 
 beforeAll(async () => {
   root = await mkdtemp(join(tmpdir(), 'fontlab-trash-'))
@@ -49,10 +51,34 @@ test('delete moves everything to the bin, and restore brings it back the same',
   expect((await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).status).toBe(404)
 })
 
+test('the id of a deleted typeface is nobody else\'s while it waits in the bin: the same name, an explicit id, an italic', async () => {
+  const born = await lab.store.create('Marea'), sign = await lab.store.create('Letrero', 'letrero')
+  await piece(sign.id, 'cartel', born.id)
+  const italic = await lab.store.createItalic(born.id)
+  const gone = (await call('DELETE', `/api/projects/${born.id}`)).body, bent = (await call('DELETE', `/api/projects/${italic.id}`)).body
+  const same = (await call('POST', '/api/projects', { family: 'Marea' })).body, asked = (await call('POST', '/api/projects', { family: 'Otra', id: 'marea' })).body, again = await lab.store.createItalic(same.id)
+  expect([same.id, asked.id, again.id]).toEqual(['marea-2', 'marea-3', 'marea-2-italica'])
+  expect((await lab.store.create('Marea', 'marea-italica')).id).toBe('marea-italica-2')
+  // the piece still waits for the first one, and the question before erasing says so
+  expect((await call('GET', `/api/trash/${gone.entry}/uses`)).body.usedBy.map((u: { name: string }) => u.name)).toEqual(['cartel'])
+  expect((await call('GET', '/api/projects/marea-2/uses')).body.usedBy).toEqual([])
+  for (const [entry, id] of [[gone.entry, 'marea'], [bent.entry, 'marea-italica']]) expect((await call('POST', `/api/trash/${entry}/restore`, {})).body.id).toBe(id)
+  expect((await call('GET', '/api/projects/marea/uses')).body.usedBy.map((u: { name: string }) => u.name)).toEqual(['cartel'])
+})
+
+test('two entries of one id, from before ids were held: the first restored takes it, the other a free one no entry holds', async () => {
+  const { entry } = (await call('DELETE', `/api/projects/${(await lab.store.create('Gemela', 'gemela')).id}`)).body as { entry: string }, older = entry.replace('--2', '--1')
+  await cp(at('_papelera', entry), at('_papelera', older), { recursive: true })
+  const third = (await call('DELETE', `/api/projects/${(await lab.store.create('Tercera', 'gemela-2')).id}`)).body
+  const ids = [] as string[]
+  for (const e of [older, entry, third.entry]) ids.push((await call('POST', `/api/trash/${e}/restore`, {})).body.id)
+  expect(ids).toEqual(['gemela', 'gemela-3', 'gemela-2'])
+})
+
 test('with its id taken it comes back under a free one, and everything inside knows', async () => {
   await mkdir(at('una', 'build'), { recursive: true })
   await Bun.write(at('una', 'build', 'release.json'), JSON.stringify({ paths: [at('una', 'build', 'x.ttf')] }))
-  const { entry } = (await call('DELETE', '/api/projects/una')).body, other = await lab.store.create('Otra', 'una')
+  const { entry } = (await call('DELETE', '/api/projects/una')).body, other = await squat('una', 'Otra')
   const back: Project = (await call('POST', `/api/trash/${entry}/restore`, {})).body
   expect([back.id, back.meta.family, (await call('GET', '/api/projects/una')).body]).toEqual(['una-2', 'Una', other])
   expect((await call('GET', '/api/projects/una-2/lettering/rotulo')).body.source.project).toBe('una-2')
@@ -160,10 +186,10 @@ test('uses lists the pieces of other projects set in its letters', async () => {
   expect((await call('GET', '/api/projects/letras/uses')).body).toEqual({ usedBy: [{ project: 'cartel', family: 'Cartel', name: 'titulo', text: 'nano' }] })
   expect((await call('GET', '/api/projects/cartel/uses')).body).toEqual({ usedBy: [] })
   expect((await call('GET', '/api/projects/nadie/uses')).status).toBe(404)
-  // in the bin it still knows them, until another project takes the id
+  // in the bin it still knows them, unless a project took the id before the bin held it
   const { entry } = (await call('DELETE', '/api/projects/letras')).body, uses = async () => (await call('GET', `/api/trash/${entry}/uses`)).body.usedBy.map((u: { name: string }) => u.name)
   expect(await uses()).toEqual(['titulo'])
-  await lab.store.create('Otras letras', 'letras')
+  await squat('letras', 'Otras letras')
   expect(await uses()).toEqual([])
   expect((await call('GET', '/api/trash/letras/uses')).status).toBe(404)
 })
--- /dev/null
+++ b/apps/web/src/components/Trash.test.tsx
@@ -0,0 +1,19 @@
+/// <reference types="bun" />
+import { afterEach, expect, test } from 'bun:test'
+import { newProject } from '@lab/engine'
+import { api } from '../lib/api'
+import { useStore } from '../lib/store'
+import { restore } from './Trash'
+
+const real = { ...api }
+afterEach(() => void Object.assign(api, real))
+
+test('one that comes back under another id says which, and who has its own', async () => {
+  const gone = { entry: 'b--20260101T000000000Z', id: 'b', family: 'Brea', deletedAt: '2026-01-01T00:00:00.000Z' }, says = () => useStore.getState().toasts.at(-1)?.text
+  Object.assign(api, { listProjects: async () => [{ id: useStore.getState().project.id, family: 'x' }], trash: async () => [], untrash: async () => newProject('b-2', 'Brea') })
+  await restore(gone, false)
+  expect(says()).toBe('«Brea» está de vuelta como b-2, porque otra tipografía usa b.')
+  api.untrash = async () => newProject('b', 'Brea')
+  await restore(gone, false)
+  expect(says()).toBe('«Brea» está de vuelta.')
+})
--- a/apps/web/src/lib/lettering.test.ts
+++ b/apps/web/src/lib/lettering.test.ts
@@ -1,9 +1,10 @@
 /// <reference types="bun" />
 import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
 import { compose, fontSource, formPiece, liquidSource, newComposition, parseComposition, shownChars, speciesOf, undrawn, type Composition } from '@lab/lettering'
-import type { Project } from '@lab/engine'
+import { newProject, type Project } from '@lab/engine'
 import { api, ApiError, TimeoutError } from './api'
-import { SAVE_RETRY, catchUpLettering, leavePiece, loadLettering, onLetteringEvent, freeName, missingChars, missingMarks, openComposition, saveLettering, useLettering } from './lettering'
+import { SAVE_RETRY, catchUpLettering, fontsFor, leavePiece, loadLettering, onLetteringEvent, freeName, missingChars, missingMarks, openComposition, saveLettering, useLettering } from './lettering'
+import { syncProjects } from './persistence'
 import { useStore } from './store'
 
 const real = { ...api.lettering, fetch: globalThis.fetch, timeout: AbortSignal.timeout, retry: { ...SAVE_RETRY } }
@@ -311,3 +312,58 @@ test('a gesture on a piece cut short by a change of mode is kept', () => {
   expect([s.gestureStart, s.dirty, s.past.length]).toEqual([null, true, 1])
   useLettering.setState({ comp: null, dirty: false, past: [] })
 })
+
+const born = '2026-01-01T00:00:00.000Z', cartel = newComposition('cartel', 'nano', { source: { kind: 'font', project: 'marea' } }), marea = { ...newProject('marea', 'Marea'), updatedAt: born }
+/** A lab with «Espina» open and «Marea», whose letters the piece uses. */
+const withMarea = async (run: (lab: Map<string, Project>, letters: () => Promise<{ key: string; project: Project } | null>) => Promise<void>) => {
+  const { getProject, listProjects } = api, { project, projects } = useStore.getState(), lab = new Map<string, Project>([['espina', newProject('espina', 'Espina')], ['marea', marea]])
+  Object.assign(api, {
+    listProjects: async () => [...lab].map(([id, p]) => ({ id, family: p.meta.family })),
+    getProject: async (id: string) => { if (!lab.has(id)) throw new ApiError(404, null, '404'); return lab.get(id)! },
+  })
+  try {
+    useStore.setState({ project: lab.get('espina')! })
+    // nothing left of an earlier test
+    lab.delete('marea')
+    await syncProjects()
+    lab.set('marea', marea)
+    await syncProjects()
+    await run(lab, async () => { fontsFor(cartel, () => {}); await sleep(1); return fontsFor(cartel, () => {})?.[0] ?? null })
+  } finally {
+    Object.assign(api, { getProject, listProjects })
+    useStore.setState({ project, projects })
+  }
+}
+
+test('a piece loses the letters of a typeface in the trash, and has them again when it comes back', () => withMarea(async (lab, letters) => {
+  const first = await letters(), { getProject } = api
+  expect(first?.project.meta.family).toBe('Marea')
+  lab.delete('marea')
+  await syncProjects()
+  let reads = 0
+  api.getProject = (id) => (reads++, getProject(id))
+  for (let i = 0; i < 3; i++) expect(await letters()).toBeNull()
+  // it is not in the list: the lab is not asked for it at every stroke
+  expect(reads).toBe(0)
+  lab.set('marea', marea)
+  await syncProjects()
+  expect(await letters()).toEqual(first)
+}))
+
+test('nor does it draw with an erased typeface when another takes its id, at the same revision', () => withMarea(async (lab, letters) => {
+  const first = await letters()
+  lab.delete('marea')
+  await syncProjects()
+  lab.set('marea', { ...newProject('marea', 'Otra'), updatedAt: '2026-02-02T00:00:00.000Z' })
+  await syncProjects()
+  const other = await letters()
+  expect([other?.project.meta.family, other?.key === first?.key]).toEqual(['Otra', false])
+}))
+
+test('a typeface that could not be read once is read again', () => withMarea(async (_, letters) => {
+  const { getProject } = api
+  api.getProject = async () => { throw new ApiError(500, null, '500') }
+  expect(await letters()).toBeNull()
+  api.getProject = getProject
+  expect((await letters())?.project.meta.family).toBe('Marea')
+}))
```

**Seen failing on `main`, all six:**

```
+   "marea",   -   "marea-3",   -   "marea-2-italica",   +   "marea-italica",
(fail) the id of a deleted typeface is nobody else's while it waits in the bin: …
-   "gemela-3",   +   "gemela-2-2",
(fail) two entries of one id, from before ids were held: …
Expected: "«Brea» está de vuelta como b-2, porque otra tipografía usa b."  Received: "«Brea» está de vuelta."
(fail) one that comes back under another id says which, and who has its own
error: expect(received).toBeNull()  Received: { …the letters of the deleted one… }
(fail) a piece loses the letters of a typeface in the trash, and has them again when it comes back
-   "Otra",  -   false,  +   "Marea",  +   true,
(fail) nor does it draw with an erased typeface when another takes its id, at the same revision
Expected: "Marea"  Received: undefined      (run alone, with -t)
(fail) a typeface that could not be read once is read again
```

**Three existing tests set up the defect through the API** and must reach the same state another way: they create a project with an id the trash holds, which can no longer happen. Every expectation stays; only the set-up line changes (`squat` in `trash.test.ts`; the same line written out in `italic.test.ts`).

**The change.**

```diff
--- a/apps/server/src/store.ts
+++ b/apps/server/src/store.ts
@@ -23,6 +23,7 @@ export const createStore = (root: string, bus?: Bus) => {
     locks.set(key, run.catch(() => {}))
     return run
   }
+  const trash = trashOf(root)
   const dir = (id: string) => join(root, id)
   const projectFile = (id: string) => join(dir(id), 'project.json')
 
@@ -67,9 +68,11 @@ export const createStore = (root: string, bus?: Bus) => {
     return p
   }
 
-  const freeId = async (base: string) => {
-    const taken = new Set((await readdir(root).catch(() => [] as string[])))
-    return taken.has(base) ? Array.from({ length: 999 }, (_, i) => `${base.slice(0, 60)}-${i + 2}`).find((x) => !taken.has(x))! : base
+  /** An id nobody has, in the lab or in the bin: a typeface comes back under its own, and the pieces set in its letters wait for it. */
+  const freeId = async (base: string, back = false) => {
+    const here = new Set(await readdir(root).catch(() => [] as string[])), held = await trash.ids()
+    if (!here.has(base) && (back || !held.has(base))) return base
+    return Array.from({ length: 999 }, (_, i) => `${base.slice(0, 60)}-${i + 2}`).find((x) => !here.has(x) && !held.has(x))!
   }
 
   // ---- an upright and its italic: each folder holds the token they share, so the link outlives new names, ids and revisions ----
@@ -125,7 +128,6 @@ export const createStore = (root: string, bus?: Bus) => {
     return { upright: upright.id, italic: italic.id }
   })))
 
-  const trash = trashOf(root)
   /** Move a project to the bin, whole. Never erases. */
   const remove = (id: string) => withLock(' create', async () => {
     await get(id)
@@ -145,9 +147,9 @@ export const createStore = (root: string, bus?: Bus) => {
   })
   /** One at a time with the restores: an entry either comes back or goes. */
   const erase = (entry: string) => withLock(' create', () => trash.erase(entry))
-  /** Bring a project back, with a free id when its own is taken. */
+  /** Bring a project back under its own id; under a free one when a project has it, which happened before the bin held them. */
   const recover = (entry: string) => withLock(' create', async () => {
-    const back = await trash.take(entry, freeId)
+    const back = await trash.take(entry, (id) => freeId(id, true))
     bus?.emit('project:restored', { entry, id: back.id, family: back.family, rev: back.rev })
     return get(back.id)
   })
--- a/apps/server/src/trash.ts
+++ b/apps/server/src/trash.ts
@@ -75,6 +75,8 @@ export const trashOf = (root: string) => {
   }
   const list = async () =>
     (await Promise.all((await readdir(bin).catch(() => [] as string[])).map(describe))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
+  /** The ids waiting here for their typeface to come back. */
+  const ids = async () => new Set((await list()).map((e) => e.id))
   const put = async (id: string): Promise<TrashEntry> => {
     const entry = entryName(id, new Date())
     await mkdir(bin, { recursive: true })
@@ -98,5 +100,5 @@ export const trashOf = (root: string) => {
     for (const f of await readdir(bin)) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {})
     return e
   }
-  return { list, put, take, erase }
+  return { list, ids, put, take, erase }
 }
--- a/apps/web/src/components/Trash.tsx
+++ b/apps/web/src/components/Trash.tsx
@@ -27,7 +27,7 @@ export const restore = async (gone: TrashEntry, reopen: boolean) => {
     if (reopen) await switchProject(id)
     const here = useStore.getState().project.id === id
     if (here) useTrash.setState({ open: false })
-    toast({ text: `«${family}» está de vuelta.`, ...(!here && { action: { label: 'Abrir', run: () => void switchProject(id) } }) })
+    toast({ text: id === gone.id ? `«${family}» está de vuelta.` : `«${family}» está de vuelta como ${id}, porque otra tipografía usa ${gone.id}.`, ...(!here && { action: { label: 'Abrir', run: () => void switchProject(id) } }) })
   } catch (e) {
     void loadTrash()
     if (e instanceof ApiError && e.status === 404) return toast({ text: `«${family}» ya no está en la papelera.` })
--- a/apps/web/src/lib/forms.ts
+++ b/apps/web/src/lib/forms.ts
@@ -1,6 +1,7 @@
 import { useEffect, useMemo, useReducer } from 'react'
 import { formPiece, shownChars, speciesOf, type Composition, type Form, type PlacedLetter } from '@lab/lettering'
 import { fontsFor, type FontData, type FormJob } from './lettering'
+import { useStore } from './store'
 
 export type FormDrawing = { svg: string; pixels?: Blob; box: PlacedLetter['box'] } | { error: string }
 export type FormTile = { form: Form; drawn?: FormDrawing }
@@ -19,9 +20,9 @@ const draw = (comp: Composition, index: number, fonts: FontData[]) =>
 
 /** The forms of one letter, drawn as they arrive; those that come out like an earlier one are left out. */
 export const useForms = (comp: Composition, index: number, live: unknown): FormTile[] => {
-  const [tick, bump] = useReducer((x: number) => x + 1, 0)
+  const [tick, bump] = useReducer((x: number) => x + 1, 0), projects = useStore((s) => s.projects)
   // eslint-disable-next-line react-hooks/exhaustive-deps
-  const fonts = useMemo(() => fontsFor(comp, bump), [comp, live, tick])
+  const fonts = useMemo(() => fontsFor(comp, bump), [comp, live, tick, projects])
   const species = speciesOf(comp), char = shownChars(comp)[index]
   const forms = fonts && char ? species.forms(comp, char, index, fonts.map((f) => f.project)) : []
   const jobs = forms.map((form) => {
--- a/apps/web/src/lib/lettering.ts
+++ b/apps/web/src/lib/lettering.ts
@@ -348,8 +348,15 @@ export const sourceFor = (comp: Composition, onReady: () => void): LetterSource
   return got.some((f) => !f) ? null : species.source(comp, got as LetterSource[])
 }
 
+/** Read again the next time a piece needs it: a deleted typeface may come back, and another may have its id by then. */
+export const forgetFont = (id: string) => void remote.delete(id)
+/** Those that left the list; `projects` as the lab gives it. */
+export const forgetFontsBut = (projects: { id: string }[]) => { for (const id of [...remote.keys()]) if (!projects.some((p) => p.id === id)) forgetFont(id) }
+
 const fetchProject = (id: string, onReady?: () => void) => {
-  const got = api.getProject(id).then((x) => (remote.set(id, x), onReady?.(), x)).catch(() => null)
+  // forgotten while it was on its way: it is not kept. A failure never is
+  const mine = () => remote.get(id) === got
+  const got: Promise<Project | null> = api.getProject(id).then((x) => { if (mine()) remote.set(id, x); onReady?.(); return x }, () => { if (mine()) remote.delete(id); return null })
   remote.set(id, got)
   return got
 }
@@ -361,10 +368,12 @@ export const projectFor = async (id: string): Promise<Project | null> => {
 
 /** The project behind a font source and the key of its letters (null while it loads; `onReady` then fires). */
 const fontProject = (id: string, location: Record<string, number> | undefined, onReady: () => void): { p: Project; key: string } | null => {
-  const { project: live } = useStore.getState()
+  const { project: live, projects } = useStore.getState()
   let p: Project | undefined
   if (live.id === id) p = live
   else {
+    // in the trash, or erased: asked for again when the list changes, not on every stroke
+    if (projects.length && !projects.some((x) => x.id === id)) return null
     const got = remote.get(id)
     if (!got) {
       fetchProject(id, onReady)
@@ -373,7 +382,7 @@ const fontProject = (id: string, location: Record<string, number> | undefined, o
     if (got instanceof Promise) return null
     p = got
   }
-  return { p, key: `${p.id}@${p.rev}@${JSON.stringify(location ?? null)}@${live.id === id ? fingerprint(p) : ''}` }
+  return { p, key: `${p.id}@${p.rev}@${p.updatedAt}@${JSON.stringify(location ?? null)}@${live.id === id ? fingerprint(p) : ''}` }
 }
 
 const fontFor = (id: string, location: Record<string, number> | undefined, onReady: () => void): LetterSource | null => {
@@ -453,9 +462,9 @@ const runStage = () => {
 /** The stage's fast render, drawn in a worker: the cached one for this exact piece, else the last one shown until it arrives
  * (null at first). While a render runs, only the latest piece waits; the ones in between are skipped. */
 export const useStageRender = (comp: Composition, live: unknown): StageRender | null => {
-  const [tick, bump] = useReducer((x: number) => x + 1, 0)
+  const [tick, bump] = useReducer((x: number) => x + 1, 0), projects = useStore((s) => s.projects)
   // eslint-disable-next-line react-hooks/exhaustive-deps
-  const fonts = useMemo(() => fontsFor(comp, bump), [comp, live, tick])
+  const fonts = useMemo(() => fontsFor(comp, bump), [comp, live, tick, projects])
   const key = fonts && `${fonts.map((f) => f.key).join()}#${JSON.stringify({ ...comp, rev: 0, updatedAt: '' })}`
   const hit = key ? stageCache.get(key) : undefined
   const last = useRef<StageRender | null>(null)
--- a/apps/web/src/lib/persistence.ts
+++ b/apps/web/src/lib/persistence.ts
@@ -2,7 +2,7 @@ import { newProject, defaultMaster, type Project } from '@lab/engine'
 import { api, ApiError, connectEvents } from './api'
 import { download, dropLocal, dropPending, dropReferences, keepLocal, keepPending, keepSnapshot, localOf, orphans, signIn, snapshotsOf } from './copies'
 import { letterReason, refusal, wrongLetters } from './limits'
-import { catchUpLettering, onLetteringEvent } from './lettering'
+import { catchUpLettering, forgetFont, forgetFontsBut, onLetteringEvent } from './lettering'
 import { useStore, closeGesture, letGo, ls, type Snapshot, type TesterState, type Mode } from './store'
 import { normalizeProposal } from './proposals'
 
@@ -303,6 +303,7 @@ export const openAnother = async (id: string) => {
 export const syncProjects = async () => {
   const list = await api.listProjects().catch(() => null)
   if (!list) return
+  forgetFontsBut(list)
   S.setState({ projects: list })
   const { id, meta } = S.getState().project
   if (gone.has(id) || list.some((p) => p.id === id)) return
@@ -374,7 +375,7 @@ export const startEvents = () =>
         S.setState({ projects: s.projects.map((p) => (p.id === data.id ? { ...p, rev: Number(data.rev), fixed: data.fixed === true } : p)) })
         return void applyRemote(String(data.id ?? data.projectId), Number(data.rev), String(data.author ?? ''))
       }
-      if (type.startsWith('project:')) return void syncProjects()
+      if (type.startsWith('project:')) return void (forgetFont(pid), syncProjects())
       if (type.startsWith('proposal') || type === 'agent:proposal') return void loadProposals(s.project.id)
       if (type.startsWith('agent:')) {
         if (pid && pid !== s.project.id) return
```

`trash` moves to the top of `createStore` because `freeId` reads it.

**Tasks by model**

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Tests, seen failing | Sonnet | "Write this test first" | the failures |
| The change and the three set-ups | Sonnet | the diffs | the diff |
| Decisions | Sonnet | the table below | `--strict` without problems |
| Standard checks | Haiku | the branch | their output |
| Browser check | Sonnet, then Opus looks | the steps below | screenshots |
| Review: any other way to get an id; any reader of `remote` left with an old copy | Opus | the diff | findings |

**Rules and decisions.** No rule changes. In `web.json`: **new** row `web:components/Trash.tsx:bb2d7405`, a copy of the entry of `…:6ec2488b` (`trash.restored.toast`, whose final wording already has this case); and the five rows of `trash.usedBy.warning` (`030ec455`, `071bd1a7`, `100659a7`, `55ecc471`, `d1712c4e`) lose the sentence that warned of this defect. `--strict` ends with 3,508 rows.

**Acceptance check.** Standard checks. In a browser: create «Marea»; in another typeface compose a piece with its letters; delete «Marea»; create «Marea» again: the menu shows `marea-2`, and the piece does not draw with it. Reload. Open Papelera, Tab to «Recuperar», Enter: «Marea» comes back as `marea` and the piece draws again, **without a reload**. For an old state: with the lab stopped, give a throwaway project the id of a trashed one, start, restore: «está de vuelta como …, porque otra tipografía usa …».

**Risk and way back.** An id gets a number more often: that is the fix. Creating a typeface now reads the `project.json` of every entry of the trash. If one cannot be read at that moment (an antivirus), its id can be given away, and it comes back under another, with the toast that says so. Nothing new is written. Revert the commit; ids already given stay valid.

**Kind.** Changes what the designer sees.

---

# L3b. Erased is erased, what cannot be read is told as that, and the dialogs promise only what is so

**Revised after the system review (F2).**

- `left` was used for two different things. It now means **only** half erased (a `.borrando` folder). An entry whose `project.json` is missing or cannot be read has its own state, `unread`.
- `unread` is not told as lost, is not taken by «Vaciar papelera», and **comes back from its newest whole save** when there is one. The file nobody could read is kept beside the new one, never written over.
- It keeps its id, as in L3a (before this revision, L3b freed it).
- What a refusal carries goes under `data` (`{ error, data: { state } }`), the form of PR 3 and PR 9. It was `left: true` at the top.
- `GET /api/trash` waits for a restore in course, so that a folder on its way is not shown as damaged.
- Everything else of the section is as it was.

**Goal.** The designer can trust that what was erased is gone, from the disk and from this browser, or is told what is left and can try again; and that what is only damaged is not thrown away with the rest.

**The defects.** Confirmed on `main`; the audit's lines hold.

- **B011, server.** `erase` (`trash.ts:94`) renames the entry to `<entry>.borrando` and then calls `rm(…).catch(() => {})` (line 98). The reply is 200 with files left.
- **B011, browser.** No code drops `snap/<id>/` on erase. Two more things leak: `open/<id>/…` (unsaved work of other windows), and `opened`, a map in the memory of `apps/web/src/lib/judge.ts`.
- **B011, dialog.** `Bin` fixes the list on opening, so after a partial failure it still says «Estas 3 tipografías» and «Eliminar las 3».
- **B026.** The dialog says «Puedes recuperarla cuando quieras», but undo goes (opening any typeface empties it) and so does the pin (`dropReferences`), and after an erase nothing can be recovered.
- **System F2.** An entry that cannot be read is invisible, though its history may be whole:

| An entry that cannot be read | With L3a | With L3b |
| --- | --- | --- |
| Its id | held: a new typeface of that name is `x-2` | the same |
| In the trash | not shown. Nobody can tell why the name is taken | shown, with what is wrong and what a restore gives |
| Restore | 404 | from its newest whole save; 409 with a sentence when there is none |
| «Vaciar papelera» | leaves it, silently | leaves it, and says so |
| «Eliminar para siempre…» | 404 | erases it, when it is the one chosen |
| An agent that names it | `project "x" not found`, the projects there are, and L3a's sentence that only the designer deletes or recovers one | the same: true in every state, so **nothing is added for agents** |

**The three states.** One field, `state`, in `TrashEntry`:

| `state` | On the disk | Holds its id | «Recuperar» | In «Vaciar papelera» |
| --- | --- | --- | --- | --- |
| none | a whole typeface | yes | yes | yes |
| `unread`, with `from: { rev, at }` | `project.json` missing, cut short or of something else; a save in `history/` is whole | yes | yes: from that save | no, only one by one |
| `unread`, without `from` | nothing whole | yes | no | no, only one by one |
| `left` | `<entry>.borrando` | no | no | yes |

**Restoring one that cannot be read** (`mend`, in `trash.ts`):

1. The newest file of `history/` that passes `checkProject` is chosen; one cut short is skipped.
2. `project.json` is opened first. Any error other than "it is not there" means that another program holds it, and it may be whole: 409 «Otro programa tiene abierta la carpeta…», nothing touched.
3. The save is written whole to `project.json.tmp`, with `rev` = the **highest** number in `history/`, so that the next save does not write over a damaged one.
4. The unreadable file becomes `project.json.<time>.unreadable`. Then the new one takes its place.
5. The restore goes on as any other.

| Stopped after step | What is there | The same restore again |
| --- | --- | --- |
| 3 | the damaged file and a `.tmp` | writes the `.tmp` again |
| 4, first move | no `project.json`; still `unread` | takes the save again; the kept file stays |
| 4, second move | a whole entry | an ordinary restore |

Without L0 the `.tmp` is not flushed to the disk (a power cut, not a stop of the program, can still lose it: the damaged file and the history remain). The kept file travels with the typeface and Git sees it, as it sees the rest of `projects/`.

**Erasing, step by step.**

1. `move` to `.borrando` fails (a file open inside, on Windows): 409 «Otro programa tiene abierta la carpeta…», as today. The entry is whole.
2. `rm` fails after the move: **409** `{ error, data: { state: 'left' } }`.
3. `GET /api/trash` lists what is left with `state: 'left'`. Restore answers 404 for it, `ids()` ignores it, `uses` answers none, and the trashed half of a pair is not offered back.
4. The same `DELETE` again finishes it: 200 when it ends, 409 while it does not. (404 when nothing is left; L3c makes that 200.) An erase of **any** entry still sweeps every `.borrando`, as today.
5. In the trash such a row shows the name (the id if its file is gone), under it «Ya no se puede recuperar: quedan archivos suyos en el disco.», no «Recuperar», and «Eliminar para siempre…». It counts in «Papelera (n)» and in «Vaciar papelera…».
6. The dialog keeps only what is left: title, sentence, list and button follow the new count. If it was closed, the reasons come in a toast.
7. With an entry erased, or `left`, the browser drops `snap/`, `open/`, `abierta/`, `pieza/`, `local/`, `ref/` and the two old `localStorage` keys of that id, **only if no project and no entry of the trash that holds the id has it** (an `unread` one holds it). If the lists cannot be read, nothing is dropped. That is why the dialog says «si se puede».

`pieza/<project>/<piece>/<window>` is the key that L1b writes in the same store. It is cleared here already, with a test that writes one by hand, so the order in which L1b and L3b are merged does not matter.

**Scope.** The above. **Not in scope.**

- **The id after an erase (MCP N2).** It is free again: a session that was working on the erased typeface goes on, without an error, on a newcomer that takes the id. In `propose` mode it can only leave proposals there. No sentence of this change claims otherwise, and the erase dialog says that the pieces lose its letters. The lasting answer is a permanent id (F13), not designed here. What could be had sooner: L3c keeps a note of each erased entry for 30 days, and one line in `ids()` would make it hold the id meanwhile. Not done: it would give `x-2` to who erases `x` to begin it again (open question 1).
- A **live** project whose `project.json` cannot be read. L0's.
- Browser copies left by erasures made **before** this change, or from another browser. They cannot be told from work worth keeping, so nothing deletes them on a guess. A pin is not among them: it goes at delete.
- Another window that had the typeface open keeps its first state in memory and compares a newcomer of the same id with it, until it is reloaded. As today; `forgetOpened` acts only in the window that erases. A hidden window that hears of the delete only after the erase could also write its snapshot under the free id; not tried.
- Sweeping leftovers when the server starts.

**Files.** `apps/server/src/trash.ts`, `trash.test.ts`, `store.ts`, `app.ts`; `apps/web/src/components/Trash.tsx`, `Trash.test.tsx`; `apps/web/src/lib/api.ts`, `copies.ts`, `judge.ts`, `pair.ts`, `pair.test.ts`; `docs/copy-audit/decisions/web.json`, `server.json`, and the two generated files. Patches: `L3b-r2-move.patch`, then `L3b-r2.patch`.

**Depends on.** L3a (`590abce`). Not on L0; see "Conflicts and order" for what L0 makes simpler.

**First commit: only moves.** `remove`, `Erase` and the title are exported, and the body of the button goes out of the component as `eraseAll` and `eraseAndTell`, so that they can be tested without a page. In that commit `eraseAll` returns `left: []`: today's loop does not say what is left, and `onLeft` is never called. No text, id or key of the inventory changes, only lines and components.

```diff
--- a/apps/web/src/components/Trash.tsx
+++ b/apps/web/src/components/Trash.tsx
@@ -36,7 +36,7 @@ export const restore = async (gone: TrashEntry, reopen: boolean) => {
 }
 
 /** To the trash, with what was not saved yet. False when an unsaved piece asks to stay. */
-const remove = async ({ id, family }: Family) => {
+export const remove = async ({ id, family }: Family) => {
   const here = useStore.getState().project.id === id
   if (here && !(await leavePiece())) return false
   if (here && (await settle()) === 'lost') return false
@@ -134,8 +134,32 @@ const Ask = ({ family }: { family: Family }) => {
 
 const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
 
+/** Off the disk, one after another: what is left to ask about again, and why. */
+export const eraseAll = async (gone: TrashEntry[]): Promise<{ left: TrashEntry[]; says: string[] }> => {
+  const says: string[] = []
+  for (const e of gone) {
+    try {
+      await api.erase(e.entry).catch((x) => { if (!(x instanceof ApiError && x.status === 404)) throw x })
+      useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
+    } catch (x) {
+      says.push(failure(`No se pudo eliminar «${titleOf(e)}»`, x))
+    }
+  }
+  return { left: [], says }
+}
+
+/** The red button of the dialog: what could not be erased is told there, or in a toast once it is closed. */
+export const eraseAndTell = async (gone: TrashEntry[], dialog: { open: () => boolean; onLeft: (left: TrashEntry[]) => void; onDone: () => void; say: (text: string) => void }) => {
+  const { left, says } = await eraseAll(gone)
+  await loadTrash()
+  if (!dialog.open()) return void (says.length && toast({ text: says.join(' '), tone: 'error' }))
+  if (!says.length) return dialog.onDone()
+  if (left.length) dialog.onLeft(left)
+  dialog.say(says.join(' '))
+}
+
 /** The last question before a typeface is gone: which ones, and what goes with them. */
-const Erase = ({ gone, onDone }: { gone: TrashEntry[]; onDone: () => void }) => {
+export const Erase = ({ gone, onLeft, onDone }: { gone: TrashEntry[]; onLeft: (left: TrashEntry[]) => void; onDone: () => void }) => {
   const one = gone.length === 1 ? gone[0] : null, [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), open = useRef(true)
   useEffect(() => { open.current = true; return () => { open.current = false } }, [])
   // one id may have been deleted twice: its pieces are told once
@@ -143,19 +167,7 @@ const Erase = ({ gone, onDone }: { gone: TrashEntry[]; onDone: () => void }) =>
   const run = async () => {
     setBusy(true)
     setError('')
-    const failed: string[] = []
-    for (const e of gone) {
-      try {
-        await api.erase(e.entry).catch((x) => { if (!(x instanceof ApiError && x.status === 404)) throw x })
-        useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
-      } catch (x) {
-        failed.push(failure(`No se pudo eliminar «${titleOf(e)}»`, x))
-      }
-    }
-    await loadTrash()
-    if (!open.current) return void (failed.length && toast({ text: failed.join(' '), tone: 'error' }))
-    if (!failed.length) return onDone()
-    setError(failed.join(' '))
+    await eraseAndTell(gone, { open: () => open.current, onLeft, onDone, say: setError })
     setBusy(false)
   }
   return (
@@ -177,12 +189,14 @@ const Erase = ({ gone, onDone }: { gone: TrashEntry[]; onDone: () => void }) =>
   )
 }
 
+export const eraseTitle = (gone: TrashEntry[]) => (gone.length === 1 ? 'Eliminar para siempre' : 'Vaciar papelera')
+
 const Bin = () => {
   const entries = useTrash((s) => s.entries), [busy, setBusy] = useState<string | null>(null), [gone, setGone] = useState<TrashEntry[] | null>(null)
-  const title = !gone ? 'Papelera' : gone.length === 1 ? 'Eliminar para siempre' : 'Vaciar papelera'
+  const title = !gone ? 'Papelera' : eraseTitle(gone)
   return (
     <Sheet title={title} wide={!gone} onClose={() => useTrash.setState({ open: false })}>
-      {() => gone ? <Erase gone={gone} onDone={() => setGone(null)} /> : (
+      {() => gone ? <Erase gone={gone} onLeft={setGone} onDone={() => setGone(null)} /> : (
         <>
           <div className="trash-body">
             {entries.length ? <ul className="trash-list">{entries.map((e) => (
```

**Write this test first.** At the boundary: HTTP for the server, the functions behind the buttons and the drawn dialogs for the web. The failure of `rm` and the file held by another program are simulated, because no lock or permission fails the same on Linux, on Windows and as root.

```diff
--- a/apps/server/src/trash.test.ts
+++ b/apps/server/src/trash.test.ts
@@ -1,6 +1,7 @@
 import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
 import { existsSync } from 'node:fs'
-import { cp, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
+import * as fsp from 'node:fs/promises'
+import { cp, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
 import { tmpdir } from 'node:os'
 import { join } from 'node:path'
 import { newProject, type Project } from '@lab/engine'
@@ -21,6 +22,7 @@ const call = async (method: string, path: string, json?: unknown, on = app) => {
 }
 const at = (...p: string[]) => join(root, ...p)
 const piece = (id: string, name: string, font: string) => call('PUT', `/api/projects/${id}/lettering/${name}`, { composition: newComposition(name, 'nano', { source: { kind: 'font', project: font } }) })
+const row = async (entry: string) => (await call('GET', '/api/trash')).body.find((e: { entry: string }) => e.entry === entry)
 /** A project with an id the bin holds, as a lab from before ids were held could make it. */
 const squat = async (id: string, family: string) => { const p = newProject(id, family); await Bun.write(at(id, 'project.json'), JSON.stringify(p)); return p }
 
@@ -193,6 +195,92 @@ test('erasing takes one entry off the disk for good, and what an earlier try lef
   expect([gone.status, back.status].sort()).toEqual([200, 404])
 })
 
+test('files that cannot be removed are told and stay in the list, to be erased and not restored, and hold no id', async () => {
+  const { id } = await lab.store.create('Terca', 'terca'), { entry } = (await call('DELETE', `/api/projects/${id}`)).body, path = `/api/trash/${entry}`
+  // what Windows answers while another program has a file open
+  const stuck = spyOn(fsp, 'rm').mockImplementation(async () => { throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }) })
+  try {
+    for (const _ of [1, 2]) {
+      const r = await call('DELETE', path, {})
+      expect([r.status, r.body]).toEqual([409, { error: '«Terca» ya no se puede recuperar, pero parte de sus archivos sigue en el disco. Puede que otro programa los tenga abiertos: ciérralo y vuelve a intentarlo desde la papelera.', data: { state: 'left' } }])
+    }
+  } finally { stuck.mockRestore() }
+  expect(await row(entry)).toMatchObject({ id: 'terca', family: 'Terca', state: 'left' })
+  expect([(await call('POST', `${path}/restore`, {})).status, (await call('GET', `${path}/uses`)).body, (await call('DELETE', `${path}.borrando`, {})).status]).toEqual([404, { usedBy: [] }, 404])
+  expect((await call('POST', '/api/projects', { family: 'Terca' })).body.id).toBe('terca')
+  expect([(await call('DELETE', path, {})).status, existsSync(at('_papelera', `${entry}.borrando`)), await row(entry), (await call('DELETE', path, {})).status]).toEqual([200, false, undefined, 404])
+})
+
+describe('a typeface in the bin whose project.json cannot be read', () => {
+  /** In the bin after two saves, with its files damaged. */
+  const damaged = async (id: string, files: Record<string, string | null>) => {
+    const p = await lab.store.create('Rota', id)
+    for (const designer of ['uno', 'dos']) await lab.store.update(id, (x) => ({ ...x, meta: { ...x.meta, designer } }), { author: 'designer', message: designer })
+    const { entry } = (await call('DELETE', `/api/projects/${id}`)).body, dir = at('_papelera', entry)
+    for (const [f, text] of Object.entries(files)) await (text === null ? rm(join(dir, f)) : Bun.write(join(dir, f), text))
+    return { p, entry, dir, path: `/api/trash/${entry}` }
+  }
+  const back = (path: string) => call('POST', `${path}/restore`, {})
+
+  test('says so, with the save it would come back from, holds its id and its pieces; it is not told as lost', async () => {
+    for (const [i, text] of ['', '{ "id": "ro', '{}', null].entries()) {
+      const { entry, path } = await damaged(`rota${i}`, { 'project.json': text })
+      expect(await row(entry)).toEqual({ entry, id: `rota${i}`, family: 'Rota', rev: 2, deletedAt: expect.any(String), state: 'unread', from: { rev: 2, at: expect.stringMatching(/^20/) } })
+      await lab.store.create('Letrero', `letrero${i}`)
+      await piece(`letrero${i}`, 'cartel', `rota${i}`)
+      expect((await call('GET', `${path}/uses`)).body.usedBy.map((u: { name: string }) => u.name)).toEqual(['cartel'])
+      expect((await lab.store.create('Rota', `rota${i}`)).id).toBe(`rota${i}-2`)
+    }
+  })
+  test('comes back from its newest whole save, and the file nobody could read is kept beside it', async () => {
+    const { path } = await damaged('salva', { 'project.json': '{ "id": "sal' }), r = await back(path)
+    expect([r.status, r.body.id, r.body.rev, r.body.meta.designer]).toEqual([200, 'salva', 2, 'dos'])
+    const kept = (await readdir(at('salva'))).filter((f) => f.startsWith('project.json.'))
+    expect([kept, await Bun.file(at('salva', kept[0])).text()]).toEqual([[expect.stringMatching(/^project\.json\.\d{8}T\d{9}Z\.unreadable$/)], '{ "id": "sal'])
+    expect((await call('PUT', '/api/projects/salva', { project: r.body })).body.rev).toBe(3)
+  })
+  test('with its newest save cut short too, from the one before; the next save does not write over the damaged one', async () => {
+    const { entry, path } = await damaged('media', { 'project.json': '', 'history/2.json': '{ "rev": 2, "pro' })
+    expect((await row(entry)).from.rev).toBe(1)
+    const p: Project = (await back(path)).body
+    expect([p.meta.designer, p.rev]).toEqual(['uno', 2])
+    expect((await call('PUT', '/api/projects/media', { project: p })).body.rev).toBe(3)
+    expect(await Bun.file(at('media', 'history', '2.json')).text()).toBe('{ "rev": 2, "pro')
+  })
+  test('with nothing whole in it, it is refused in words and stays as it was; it can still be erased', async () => {
+    const { entry, dir, path } = await damaged('nada', { 'project.json': '', 'history/0.json': '', 'history/1.json': '{}', 'history/2.json': '[' }), before = (await readdir(dir, { recursive: true })).sort()
+    expect([(await row(entry)).state, (await row(entry)).from]).toEqual(['unread', undefined])
+    const r = await back(path)
+    expect([r.status, r.body]).toEqual([409, { error: 'No se puede recuperar «nada»: no se pueden leer ni su archivo ni su historial. Sigue en la papelera, sin cambios.', data: { state: 'unread' } }])
+    expect((await readdir(dir, { recursive: true })).sort()).toEqual(before)
+    expect([(await call('DELETE', path, {})).status, existsSync(dir)]).toEqual([200, false])
+  })
+  test('one that another program keeps from being read is not taken for damaged', async () => {
+    const { dir, path } = await damaged('ajena', { 'project.json': null })
+    // read as a file it fails, and it is there: what a lock looks like from here
+    await mkdir(join(dir, 'project.json'))
+    const r = await back(path)
+    expect([r.status, r.body.error, await readdir(dir)]).toEqual([409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.', expect.not.arrayContaining(['project.json.tmp'])])
+  })
+  test('a restore stopped at any step of the mending is finished by the next one', async () => {
+    for (const [i, stop] of [
+      async (dir: string) => void (await Bun.write(join(dir, 'project.json.tmp'), '{ "id"')),
+      async (dir: string) => void (await rename(join(dir, 'project.json'), join(dir, 'project.json.20260101T000000000Z.unreadable'))),
+    ].entries()) {
+      const { dir, path } = await damaged(`paso${i}`, { 'project.json': '{ "id"' })
+      await stop(dir)
+      const r = await back(path)
+      expect([r.status, r.body.meta.designer, (await readdir(at(`paso${i}`))).filter((f) => f.startsWith('project.json')).length]).toEqual([200, 'dos', 2])
+    }
+  })
+})
+
+test('the list does not take a typeface on its way back for a damaged one', async () => {
+  const { entry } = (await call('DELETE', `/api/projects/${(await lab.store.create('Paso', 'camino')).id}`)).body
+  const all = await Promise.all([call('POST', `/api/trash/${entry}/restore`, {}), ...Array.from({ length: 20 }, () => call('GET', '/api/trash'))])
+  expect(all.slice(1).flatMap((r) => r.body).filter((e: { entry: string }) => e.entry === entry)).toEqual([])
+})
+
 test('only names the bin wrote are accepted', async () => {
   for (const path of ['/api/trash/..%2Funa/restore', '/api/trash/..%2F..%2Fetc--20260101T000000000Z/restore', '/api/trash/%2e%2e--20260101T000000000Z/restore', '/api/trash/una/restore', '/api/trash/una--20260101T000000000Z/restore', '/api/trash/..%5Cuna--20260101T000000000Z/restore']) expect([path, (await call('POST', path, {})).status, (await call('DELETE', path.replace('/restore', ''), {})).status]).toEqual([path, 404, 404])
   for (const id of ['..%2Funa', '%2e%2e', '_papelera', '_encargos', '..%5Cuna']) expect([id, (await call('DELETE', `/api/projects/${id}`)).status]).toEqual([id, 404])
--- a/apps/web/src/components/Trash.test.tsx
+++ b/apps/web/src/components/Trash.test.tsx
@@ -1,12 +1,182 @@
 /// <reference types="bun" />
-import { afterEach, expect, test } from 'bun:test'
+import { afterEach, beforeEach, expect, test } from 'bun:test'
 import { newProject } from '@lab/engine'
-import { api } from '../lib/api'
+import { renderToStaticMarkup } from 'react-dom/server'
+import { api, ApiError, type TrashEntry } from '../lib/api'
+import { disk, keepPending, keepSnapshot, snapshotsOf } from '../lib/copies'
+import { pinReference, startJudge, useJudge } from '../lib/judge'
+import { openProject } from '../lib/persistence'
 import { useStore } from '../lib/store'
-import { restore } from './Trash'
+import { clearable, Erase, eraseAll, eraseAndTell, eraseTitle, remove, restore, Trash, useTrash } from './Trash'
 
-const real = { ...api }
-afterEach(() => void Object.assign(api, real))
+// a lab of ids and names: what the server holds, and what it answers
+const S = useStore, tick = () => new Promise((r) => setTimeout(r)), real = { api: { ...api }, disk: { ...disk } }, hadLocation = 'location' in globalThis, held = new Map<string, unknown>()
+let here: Map<string, string>, bin: TrashEntry[], asked: string[], judging: () => void
+const entryOf = (id: string, family: string, at = '20260101T000000000Z'): TrashEntry => ({ entry: `${id}--${at}`, id, family, deletedAt: '2026-01-01T00:00:00.000Z' })
+const no = (status: number, body: unknown = null, message = String(status)) => new ApiError(status, body, message)
+const moveOut = (id: string) => {
+  if (!here.has(id)) throw no(404)
+  const e = entryOf(id, here.get(id)!)
+  here.delete(id)
+  bin = [e, ...bin]
+  return e
+}
+/** What a dialog says as it opens: a page without a browser draws from the first state of the stores. */
+const drawn = (state: Partial<ReturnType<typeof useTrash.getState>>) => {
+  const first = useTrash.getInitialState(), was = { ...first }
+  Object.assign(first, state)
+  try { return renderToStaticMarkup(<Trash />).replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ') } finally { Object.assign(first, was) }
+}
+const last = () => S.getState().toasts.at(-1)?.text
+
+beforeEach(async () => {
+  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
+  held.clear()
+  here = new Map([['a', 'Alba'], ['b', 'Brea']])
+  bin = []
+  asked = []
+  Object.assign(disk, {
+    put: async (k: string, v: unknown) => void held.set(k, v), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
+    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)),
+  })
+  Object.assign(api, {
+    listProjects: async () => (asked.push('projects'), [...here].map(([id, family]) => ({ id, family }))),
+    trash: async () => (asked.push('trash'), bin),
+    getProject: async (id: string) => { if (!here.has(id)) throw no(404); return newProject(id, here.get(id)) },
+    proposals: async () => [],
+    deleteProject: async (id: string) => moveOut(id),
+    erase: async (entry: string) => { const e = bin.find((x) => x.entry === entry); if (!e) throw no(404); bin = bin.filter((x) => x !== e); return e },
+    untrash: async (entry: string) => { const e = bin.find((x) => x.entry === entry); if (!e) throw no(404); bin = bin.filter((x) => x !== e); here.set(e.id, e.family); return newProject(e.id, e.family) },
+  })
+  S.setState({ booted: false, server: 'online', readOnly: false, projects: await api.listProjects(), toasts: [], dirty: false, conflict: null, snapshots: [] })
+  judging = startJudge()
+  await openProject('a')
+  S.setState({ booted: true })
+  await tick()
+  asked = []
+})
+afterEach(() => {
+  judging()
+  S.setState({ booted: false })
+  Object.assign(api, real.api)
+  Object.assign(disk, real.disk)
+  if (!hadLocation) delete (globalThis as { location?: unknown }).location
+})
+
+test('erasing takes what this browser kept: a new typeface with the same id begins with nothing', async () => {
+  const old = S.getState().project
+  await pinReference()
+  await keepSnapshot('a', { id: 's1', label: 'x', project: old, at: 1 })
+  await keepPending(old)
+  held.set('snap/a-2/s9', 'of another')
+  // the unsaved copy of a piece, by window
+  held.set('pieza/a/cartel/w1', 'x')
+  held.set('pieza/a-2/cartel/w1', 'x')
+  await remove({ id: 'a', family: 'Alba' })
+  expect(held.has('snap/a/s1')).toBe(true)
+  expect(await eraseAll(bin)).toEqual({ left: [], says: [] })
+  expect([...held.keys()].filter((k) => /\/a(\/|$)/.test(k))).toEqual([])
+  expect([held.has('snap/a-2/s9'), held.has('pieza/a-2/cartel/w1')]).toEqual([true, true])
+  here.set('a', 'Alba nueva')
+  await openProject('a')
+  await tick()
+  expect([await snapshotsOf('a'), useJudge.getState().reference?.pinned, useJudge.getState().reference?.project.meta.family]).toEqual([[], false, 'Alba nueva'])
+})
+
+test('what this browser keeps stays while a typeface or another entry has the id', async () => {
+  held.set('snap/a/s1', 'x')
+  held.set('snap/c/s1', 'x')
+  bin = [entryOf('a', 'Alba vieja'), entryOf('c', 'Cala'), entryOf('c', 'Cala', '20260202T000000000Z')]
+  await eraseAll(bin.slice(0, 2))
+  expect([held.has('snap/a/s1'), held.has('snap/c/s1')]).toEqual([true, true])
+  await eraseAll(bin)
+  expect(held.has('snap/c/s1')).toBe(false)
+})
+
+test('a failed removal is told, and only what is left is asked about again', async () => {
+  const [a, b, c] = bin = [entryOf('x', 'Equis'), entryOf('y', 'Ye'), entryOf('z', 'Zeta')], erase = api.erase
+  held.set('snap/y/s1', 'x')
+  held.set('snap/z/s1', 'x')
+  api.erase = async (entry) => {
+    if (entry === b.entry) { bin = bin.filter((e) => e !== b); throw no(409, { data: { state: 'left' } }, 'quedan archivos') }
+    if (entry === c.entry) throw no(409, null, 'carpeta abierta')
+    return erase(entry)
+  }
+  expect(await eraseAll([a, b, c])).toEqual({ left: [{ ...b, state: 'left' }, c], says: ['quedan archivos', 'carpeta abierta'] })
+  // one can no longer come back; the other can
+  expect([held.has('snap/y/s1'), held.has('snap/z/s1')]).toEqual([false, true])
+})
+
+test('what is left of an erased one holds no copies', async () => {
+  held.set('snap/c/s1', 'x')
+  const [old, whole] = bin = [{ ...entryOf('c', 'Cala'), state: 'left' as const }, entryOf('c', 'Cala', '20260202T000000000Z')]
+  await eraseAll([whole])
+  expect([bin, held.has('snap/c/s1')]).toEqual([[old], false])
+})
+
+test('after a partial failure the dialog counts again; once closed, a toast says it', async () => {
+  const [a, b, c] = bin = [entryOf('x', 'Equis'), entryOf('y', 'Ye'), entryOf('z', 'Zeta')], erase = api.erase
+  api.erase = async (entry) => { if (entry !== a.entry) throw no(409, null, 'carpeta abierta'); return erase(entry) }
+  let left: TrashEntry[] = [], said = '', done = 0, open = true
+  const dialog = { open: () => open, onLeft: (x: TrashEntry[]) => { left = x }, onDone: () => { done++ }, say: (x: string) => { said = x } }
+  await eraseAndTell([a, b, c], dialog)
+  expect([left, said, done, S.getState().toasts.length]).toEqual([[b, c], 'carpeta abierta', 0, 0])
+  const page = (gone: TrashEntry[]) => renderToStaticMarkup(<Erase gone={gone} onLeft={() => {}} onDone={() => {}} />)
+  expect([eraseTitle(left), page(left).includes('Estas 2 tipografías'), page(left).includes('Eliminar las 2 para siempre')]).toEqual(['Vaciar papelera', true, true])
+  expect([eraseTitle([c]), page([c]).includes('Eliminar «Zeta» para siempre'), page([{ ...c, state: 'left' }]).includes('Lo que queda de <b>«Zeta»</b> se borra del disco')]).toEqual(['Eliminar para siempre', true, true])
+  expect(page([b, c].map((e) => ({ ...e, state: 'left' })))).toContain('Lo que queda de estas 2 tipografías')
+  open = false
+  left = []
+  await eraseAndTell([b], dialog)
+  expect([left, done, last(), S.getState().toasts.at(-1)?.tone]).toEqual([[], 0, 'carpeta abierta', 'error'])
+})
+
+test('the trash offers only to erase what cannot come back; the dialogs promise what is so', () => {
+  const page = drawn({ open: true, entries: [{ ...entryOf('x', 'Equis'), state: 'left' }] })
+  expect([page.includes('Ya no se puede recuperar: quedan archivos suyos en el disco.'), page.includes('Eliminar para siempre…'), / Recuperar /.test(page)]).toEqual([true, true, false])
+  expect(drawn({ open: true, entries: [entryOf('x', 'Equis')] })).toMatch(/ Recuperar /)
+  const ask = drawn({ asking: { id: 'a', family: 'Alba' } })
+  expect([ask.includes('cuando quieras'), ask.includes('Puedes recuperarla mientras no la elimines para siempre, pero se pierden los pasos de Deshacer de esta sesión y el punto de comparación que hayas fijado.')]).toEqual([false, true])
+})
+
+test('one that cannot be read is told as that, not as lost: it is offered back when a save of it is whole, and it keeps its copies', async () => {
+  const from = { rev: 7, at: '2026-01-03T12:00:00.000Z' }, page = (e: Partial<TrashEntry>) => drawn({ open: true, entries: [{ ...entryOf('x', 'Equis'), state: 'unread', ...e }] })
+  expect([page({ from }).match(/No se puede leer su archivo, pero sí su historial: si la recuperas, vuelve como estaba en la revisión 7, del 3 ene/)?.length, / Recuperar /.test(page({ from }))]).toEqual([1, true])
+  expect([page({}).includes('No se pueden leer ni su archivo ni su historial. Lo que hay de ella sigue en el disco.'), / Recuperar /.test(page({}))]).toEqual([true, false])
+  for (const p of [page({ from }), page({})]) expect([p.includes('Ya no se puede recuperar'), p.includes('Eliminar para siempre…')]).toEqual([false, true])
+  held.set('snap/x/s1', 'x')
+  bin = [entryOf('x', 'Equis'), { ...entryOf('x', 'Equis', '20260202T000000000Z'), state: 'unread' }]
+  await eraseAll([bin[0]])
+  expect(held.has('snap/x/s1')).toBe(true)
+})
+
+test('emptying the trash leaves out the ones that cannot be read, and says so', () => {
+  const unread = { ...entryOf('x', 'Equis'), state: 'unread' as const }, whole = [entryOf('y', 'Ye'), entryOf('z', 'Zeta')]
+  expect([whole, [unread, whole[0]]].map((entries) => drawn({ open: true, entries }).includes('Vaciar papelera…'))).toEqual([true, false])
+  expect(clearable([unread, ...whole, { ...entryOf('w', 'Uve'), state: 'left' }]).map((e) => e.id)).toEqual(['y', 'z', 'w'])
+  const first = useTrash.getInitialState()
+  first.entries = [unread, ...whole]
+  try {
+    const page = (gone: TrashEntry[]) => renderToStaticMarkup(<Erase gone={gone} onLeft={() => {}} onDone={() => {}} />)
+    expect([page(whole).includes('Eliminar las 2 para siempre'), page(whole).includes('No incluye las que no se pueden leer (1): esas se eliminan una a una.'), page([unread]).includes('No incluye')]).toEqual([true, true, false])
+  } finally { first.entries = [] }
+})
+
+test('one that comes back from its history says so, and as of when', async () => {
+  const [e] = bin = [{ ...entryOf('x', 'Equis'), state: 'unread' as const, from: { rev: 7, at: '2026-01-03T12:00:00.000Z' } }]
+  await restore(e, false)
+  expect(last()).toMatch(/^«Equis» está de vuelta\. Su archivo no se podía leer: vuelve como estaba en la revisión 7, del 3 ene/)
+})
+
+test('the pin goes at delete: erased from another browser, it does not reach the next one with the id', async () => {
+  await pinReference()
+  await remove({ id: 'a', family: 'Alba' })
+  bin = []
+  here.set('a', 'Alba nueva')
+  await openProject('a')
+  await tick()
+  expect(useJudge.getState().reference?.pinned).toBe(false)
+})
 
 test('one that comes back under another id says which, and who has its own', async () => {
   const gone = { entry: 'b--20260101T000000000Z', id: 'b', family: 'Brea', deletedAt: '2026-01-01T00:00:00.000Z' }, says = () => useStore.getState().toasts.at(-1)?.text
--- a/apps/web/src/lib/pair.test.ts
+++ b/apps/web/src/lib/pair.test.ts
@@ -33,3 +33,11 @@ test('the half in the trash is offered first; one of another pair is not', () =>
   const entry = { entry: 'e', id: 'romana-italica', family: 'Romana', deletedAt: '', pair: tied[1].pair }
   expect(pairState(roman, [tied[0]], [{ ...entry, entry: 'x', pair: { id: 'u', half: 'italic' } }, entry])).toMatchObject({ kind: 'create', trashed: { entry: 'e' } })
 })
+
+test('a half of which only files are left is not offered back', () => {
+  const left = { entry: 'e', id: 'romana-italica', family: 'Romana', deletedAt: '', pair: tied[1].pair, state: 'left' as const }
+  expect(pairState(roman, [tied[0]], [left])).toMatchObject({ kind: 'create', trashed: null })
+  // one that cannot be read is, when it can come back from its history
+  expect(pairState(roman, [tied[0]], [{ ...left, state: 'unread' }])).toMatchObject({ trashed: null })
+  expect(pairState(roman, [tied[0]], [{ ...left, state: 'unread', from: { rev: 1, at: '' } }])).toMatchObject({ trashed: { entry: 'e' } })
+})
```

They fail on the first commit (with a one-line `clearable` that returns its argument, so that the file loads): 18 fail, 22 pass.

```
(fail) files that cannot be removed are told and stay in the list, to be erased and not restored, and hold no id
(fail) a typeface in the bin whose project.json cannot be read > says so, with the save it would come back from, holds its id and its pieces; it is not told as lost
(fail) a typeface in the bin whose project.json cannot be read > comes back from its newest whole save, and the file nobody could read is kept beside it
(fail) a typeface in the bin whose project.json cannot be read > with its newest save cut short too, from the one before; the next save does not write over the damaged one
(fail) a typeface in the bin whose project.json cannot be read > with nothing whole in it, it is refused in words and stays as it was; it can still be erased
(fail) a typeface in the bin whose project.json cannot be read > one that another program keeps from being read is not taken for damaged
(fail) a typeface in the bin whose project.json cannot be read > a restore stopped at any step of the mending is finished by the next one
(fail) the list does not take a typeface on its way back for a damaged one
(fail) erasing takes what this browser kept: a new typeface with the same id begins with nothing
(fail) what this browser keeps stays while a typeface or another entry has the id
(fail) a failed removal is told, and only what is left is asked about again
(fail) what is left of an erased one holds no copies
(fail) after a partial failure the dialog counts again; once closed, a toast says it
(fail) the trash offers only to erase what cannot come back; the dialogs promise what is so
(fail) one that cannot be read is told as that, not as lost: it is offered back when a save of it is whole, and it keeps its copies
(fail) emptying the trash leaves out the ones that cannot be read, and says so
(fail) one that comes back from its history says so, and as of when
(fail) a half of which only files are left is not offered back
```

What they say, for example: an erase that left files answers `200` where `409` is expected; an unreadable entry is `undefined` in the list; its restore answers `404`, `trash entry "…" not found`. The test that the pin goes at delete passes before: it holds what must not change.

**The change.**

```diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -151,12 +151,12 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     if (readOnly) throw readOnlyError()
     return c.json(await store.trashed())
   })
-  /** Pieces that would never get its letters back. None when another project has its id now: they draw with that one. */
+  /** Pieces that would never get its letters back. None when another project has its id now: they draw with that one; nor when only files are left of it: they lost them already. */
   app.get('/api/trash/:entry/uses', async (c) => {
     if (readOnly) throw readOnlyError()
     const entry = c.req.param('entry'), gone = (await store.trashed()).find((e) => e.entry === entry)
     if (!gone) throw notFound(`trash entry "${entry}"`)
-    return c.json({ usedBy: (await store.list()).some((p) => p.id === gone.id) ? [] : await letteringOf(lab).usersOf(gone.id) })
+    return c.json({ usedBy: gone.state === 'left' || (await store.list()).some((p) => p.id === gone.id) ? [] : await letteringOf(lab).usersOf(gone.id) })
   })
   /** Erases one deleted project from the disk. For the designer, like the bin itself. */
   app.delete('/api/trash/:entry', async (c) => c.json(await store.erase(c.req.param('entry'))))
--- a/apps/server/src/store.ts
+++ b/apps/server/src/store.ts
@@ -253,7 +253,10 @@ export const createStore = (root: string, bus?: Bus) => {
     return { proposal: resolved, project }
   }))
 
-  return { root, get, list, create, save, update, history, snapshot, restore, proposals, propose, proposalById, applyUndrawn, resolve, dir, using, remove, recover, erase, createItalic, link, companion, trashed: trash.list }
+  /** In turn with what goes in and out: a folder on its way is not taken for one that cannot be read. */
+  const trashed = () => withLock(' create', trash.list)
+
+  return { root, get, list, create, save, update, history, snapshot, restore, proposals, propose, proposalById, applyUndrawn, resolve, dir, using, remove, recover, erase, createItalic, link, companion, trashed }
 }
 
 export type Store = ReturnType<typeof createStore>
--- a/apps/server/src/trash.ts
+++ b/apps/server/src/trash.ts
@@ -1,5 +1,6 @@
-import { mkdir, readdir, rename, rm } from 'node:fs/promises'
+import { mkdir, readdir, readFile, rename, rm } from 'node:fs/promises'
 import { join } from 'node:path'
+import type { Project } from '@lab/engine'
 import { HttpError, notFound } from './errors'
 import { checkProject } from './gate'
 
@@ -12,18 +13,25 @@ export const pairAt = async (dir: string): Promise<Pair | null> => {
   const p = await jsonAt(join(dir, 'pair.json'))
   return typeof p?.id === 'string' && (p.half === 'upright' || p.half === 'italic') ? { id: p.id, half: p.half } : null
 }
-export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair }
+/**
+ * What is in the bin. With no `state`, a whole typeface.
+ * - `unread`: its project.json is not there or cannot be read. Its past may be: `from` is the newest save that is whole, what a restore brings back.
+ * - `left`: files of one half erased. It cannot come back, nor does it hold its id.
+ */
+export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair; state?: 'unread' | 'left'; from?: { rev: number; at: string } }
 
-/** On its way out: no longer an entry. */
+/** On its way out: no longer an entry, only files. */
 const GOING = '.borrando'
 const ENTRY = /^([a-z0-9][a-z0-9_-]{0,63})--(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/
 /** No colons in the time: Windows does not take them in a name. */
-const entryName = (id: string, at: Date) => `${id}--${at.toISOString().replace(/[-:.]/g, '')}`
+const stamp = (at: Date) => at.toISOString().replace(/[-:.]/g, '')
+const entryName = (id: string, at: Date) => `${id}--${stamp(at)}`
 const readEntry = (entry: string) => {
   const m = ENTRY.exec(entry)
   return m && { id: m[1], deletedAt: `${m[2]}-${m[3]}-${m[4]}T${m[5]}:${m[6]}:${m[7]}.${m[8]}Z` }
 }
 
+const folderOpen = () => new HttpError(409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.')
 /** Windows refuses to move a folder while an antivirus or an indexer looks into it: wait a little before giving up. */
 const move = async (from: string, to: string) => {
   for (let i = 0; ; i++) {
@@ -31,13 +39,41 @@ const move = async (from: string, to: string) => {
       return await rename(from, to)
     } catch (e) {
       if (!['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e
-      if (i === 5) throw new HttpError(409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.')
+      if (i === 5) throw folderOpen()
       await Bun.sleep(100 * 2 ** i)
     }
   }
 }
 
 const jsonAt = (path: string) => Bun.file(path).json().catch(() => null)
+/** Null when it is not there, was cut short, or is of something else. */
+const projectAt = async (dir: string): Promise<Project | null> => {
+  const p = await jsonAt(join(dir, 'project.json'))
+  return Array.isArray(p?.masters) ? p : null
+}
+
+/** The revisions a folder has a file for, the newest first. */
+const revsAt = async (dir: string) => (await readdir(join(dir, 'history')).catch(() => [] as string[])).flatMap((f) => (/^\d+\.json$/.test(f) ? parseInt(f) : [])).sort((a, b) => b - a)
+/** The newest save that is whole. */
+const lastSave = async (dir: string): Promise<{ rev: number; at: string; project: Project } | null> => {
+  for (const rev of await revsAt(dir)) {
+    const save = await jsonAt(join(dir, 'history', `${rev}.json`))
+    try {
+      if (save?.project) return { rev, at: save.at ?? save.project.updatedAt, project: checkProject(save.project) }
+    } catch { /* the one before, then */ }
+  }
+  return null
+}
+/** The project of a folder whose own cannot be read, taken from its newest whole save. What was there stays beside it, never written over. */
+const mend = async (dir: string, { project }: { project: Project }) => {
+  const file = join(dir, 'project.json'), next = `${file}.tmp`, missing = (e: unknown) => (e as NodeJS.ErrnoException).code === 'ENOENT'
+  // one that another program keeps from being read may be whole
+  await readFile(file).catch((e) => { if (!missing(e)) throw folderOpen() })
+  // the next save must not take the number of one that is there and cannot be read
+  await Bun.write(next, JSON.stringify({ ...project, rev: (await revsAt(dir))[0] }, null, 2))
+  await move(file, `${file}.${stamp(new Date())}.unreadable`).catch((e) => { if (!missing(e)) throw e })
+  await move(next, file)
+}
 
 /** Everything inside that names its own project takes the new id: the project and its past, its proposals, and the pieces set in its letters. */
 const relabel = async (dir: string, was: string[], id: string) => {
@@ -67,37 +103,51 @@ const relabel = async (dir: string, was: string[], id: string) => {
 /** The folder work of the bin; the store holds the locks. */
 export const trashOf = (root: string) => {
   const bin = join(root, TRASH)
-  const describe = async (entry: string): Promise<TrashEntry | null> => {
-    const at = readEntry(entry), p = at && (await jsonAt(join(bin, entry, 'project.json')))
-    if (!at || !p) return null
-    const pair = await pairAt(join(bin, entry))
-    return { entry, ...at, family: p.meta?.family ?? at.id, rev: p.rev ?? 0, ...(pair && { pair }) }
+  const names = () => readdir(bin).catch(() => [] as string[])
+  const look = async (folder: string): Promise<TrashEntry | null> => {
+    const left = folder.endsWith(GOING), entry = left ? folder.slice(0, -GOING.length) : folder, at = readEntry(entry), dir = join(bin, folder)
+    if (!at) return null
+    const p = await projectAt(dir), save = p || left ? null : await lastSave(dir), pair = await pairAt(dir), known = p ?? save?.project
+    return {
+      entry, ...at, family: known?.meta?.family ?? at.id, rev: known?.rev ?? 0, ...(pair && { pair }),
+      ...(left ? { state: 'left' as const } : !p && { state: 'unread' as const, ...(save && { from: { rev: save.rev, at: save.at } }) }),
+    }
+  }
+  const find = async (entry: string) => {
+    const there = readEntry(entry) ? await names() : [], folder = [entry, `${entry}${GOING}`].find((f) => there.includes(f))
+    return folder ? look(folder) : null
   }
-  const list = async () =>
-    (await Promise.all((await readdir(bin).catch(() => [] as string[])).map(describe))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
+  const list = async () => (await Promise.all((await names()).map(look))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
   /** The ids waiting here for their typeface to come back. From the folder names alone: no file is opened, and what cannot be read keeps its id. */
-  const ids = async () => new Set((await readdir(bin).catch(() => [] as string[])).flatMap((entry) => readEntry(entry)?.id ?? []))
+  const ids = async () => new Set((await names()).flatMap((entry) => readEntry(entry)?.id ?? []))
   const put = async (id: string): Promise<TrashEntry> => {
     const entry = entryName(id, new Date())
     await mkdir(bin, { recursive: true })
     await move(join(root, id), join(bin, entry))
-    return (await describe(entry))!
+    return (await look(entry))!
   }
   /** `free` finds the id it comes back with. */
   const take = async (entry: string, free: (id: string) => Promise<string>) => {
-    const e = await describe(entry)
-    if (!e) throw notFound(`trash entry "${entry}"`)
+    const e = await find(entry)
+    if (!e || e.state === 'left') throw notFound(`trash entry "${entry}"`)
+    if (e.state) {
+      const save = await lastSave(join(bin, entry))
+      if (!save) throw new HttpError(409, `No se puede recuperar «${e.family}»: no se pueden leer ni su archivo ni su historial. Sigue en la papelera, sin cambios.`, { data: { state: e.state } })
+      await mend(join(bin, entry), save)
+    }
     const id = await free(e.id), from = join(bin, entry), inside: string = checkProject(await jsonAt(join(from, 'project.json')), 'not restored').id
     if (id !== e.id || id !== inside) await relabel(from, [e.id, inside], id)
     await move(from, join(root, id))
     return { ...e, id }
   }
-  /** For good. Out of the list in one step, so what cannot be erased whole is still there to restore; what an earlier try left behind goes too. */
-  const erase = async (entry: string) => {
-    const e = await describe(entry)
+  /** For good. Out of the way of a restore in one step, so nothing half erased comes back. What cannot be removed stays in the list as `left`, is told, and goes when asked again or with the next one erased. */
+  const erase = async (entry: string): Promise<TrashEntry> => {
+    const e = await find(entry), going = `${entry}${GOING}`
     if (!e) throw notFound(`trash entry "${entry}"`)
-    await move(join(bin, entry), join(bin, `${entry}${GOING}`))
-    for (const f of await readdir(bin)) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {})
+    if (e.state !== 'left') await move(join(bin, entry), join(bin, going))
+    let left = false
+    for (const f of await names()) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => { left ||= f === going })
+    if (left) throw new HttpError(409, `«${e.family}» ya no se puede recuperar, pero parte de sus archivos sigue en el disco. Puede que otro programa los tenga abiertos: ciérralo y vuelve a intentarlo desde la papelera.`, { data: { state: 'left' } })
     return e
   }
   return { list, ids, put, take, erase }
--- a/apps/web/src/components/Trash.tsx
+++ b/apps/web/src/components/Trash.tsx
@@ -1,7 +1,8 @@
-import { dropReferences } from '../lib/copies'
+import { dropCopies, dropReferences } from '../lib/copies'
 import { useEffect, useRef, useState, type ReactNode } from 'react'
 import { create } from 'zustand'
-import { api, ApiError, type TrashEntry, type Use } from '../lib/api'
+import { api, ApiError, comesBack, dataOf, type TrashEntry, type Use } from '../lib/api'
+import { forgetOpened } from '../lib/judge'
 import { leavePiece, switchProject } from '../lib/lettering'
 import { forget, keep, openAnother, settle, syncProjects } from '../lib/persistence'
 import { mateOf, titleOf } from '../lib/pair'
@@ -18,6 +19,8 @@ const { toast } = useStore.getState(), why = (e: unknown) => (e instanceof Error
 /** A 409 already says in plain Spanish what is in the way. */
 const failure = (what: string, e: unknown) => (e instanceof ApiError && e.status === 409 ? e.message : `${what}: ${why(e)}`)
 
+const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
+
 export const restore = async (gone: TrashEntry, reopen: boolean) => {
   const { entry } = gone, family = titleOf(gone)
   try {
@@ -27,7 +30,8 @@ export const restore = async (gone: TrashEntry, reopen: boolean) => {
     if (reopen) await switchProject(id)
     const here = useStore.getState().project.id === id
     if (here) useTrash.setState({ open: false })
-    toast({ text: id === gone.id ? `«${family}» está de vuelta.` : `«${family}» está de vuelta como ${id}, porque otra tipografía usa ${gone.id}.`, ...(!here && { action: { label: 'Abrir', run: () => void switchProject(id) } }) })
+    const back = id === gone.id ? `«${family}» está de vuelta.` : `«${family}» está de vuelta como ${id}, porque otra tipografía usa ${gone.id}.`
+    toast({ text: gone.from ? `${back} Su archivo no se podía leer: vuelve como estaba en la revisión ${gone.from.rev}, del ${day(gone.from.at)}.` : back, ...(!here && { action: { label: 'Abrir', run: () => void switchProject(id) } }) })
   } catch (e) {
     void loadTrash()
     if (e instanceof ApiError && e.status === 404) return toast({ text: `«${family}» ya no está en la papelera.` })
@@ -116,7 +120,7 @@ const Ask = ({ family }: { family: Family }) => {
               {[{ id: BOTH, label: 'Las dos' }, { id: halves[0].id, label: 'Solo la redonda' }, { id: halves[1].id, label: 'Solo la cursiva' }].map((o) => <button key={o.id} type="button" aria-pressed={picked === o.id} disabled={busy || done.length > 0} onClick={() => setPicked(o.id)}>{o.label}</button>)}
             </div>
           )}
-          <p><b>«{named}»</b> {going.length > 1 ? 'pasan a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarlas' : 'pasa a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarla'} cuando quieras.</p>
+          <p><b>«{named}»</b> {going.length > 1 ? 'pasan a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarlas mientras no las elimines' : 'pasa a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarla mientras no la elimines'} para siempre, pero se pierden los pasos de Deshacer de esta sesión y el punto de comparación que hayas fijado.</p>
           {uses === null ? <span className="skel" style={{ width: 260, height: 10 }} /> : uses === 'unknown' ? <p className="muted">No se pudo comprobar si otras piezas usan sus letras.</p> : uses.length > 0 && <Uses uses={uses} />}
           {halves && going.length === 1 && <p className="muted">Su {going[0].id === halves[0].id ? 'cursiva' : 'redonda'} se queda, y saldrá sola en el release hasta que recuperes esta.</p>}
           {last && <p className="muted">Es la única que tienes: después podrás empezar otra.</p>}
@@ -132,20 +136,29 @@ const Ask = ({ family }: { family: Family }) => {
   )
 }
 
-const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
-
+/** What this browser kept of the erased ones, unless a typeface or another entry has the id. Not sure of it, it stays. */
+const clear = async (ids: string[]) => {
+  const [projects, trash] = await Promise.all([api.listProjects(), api.trash()]), held = new Set([...projects, ...trash.filter((e) => e.state !== 'left')].map((x) => x.id))
+  for (const id of new Set(ids)) if (!held.has(id)) (forgetOpened(id), await dropCopies(id))
+}
 /** Off the disk, one after another: what is left to ask about again, and why. */
 export const eraseAll = async (gone: TrashEntry[]): Promise<{ left: TrashEntry[]; says: string[] }> => {
-  const says: string[] = []
+  const left: TrashEntry[] = [], says: string[] = [], out: string[] = []
   for (const e of gone) {
     try {
       await api.erase(e.entry).catch((x) => { if (!(x instanceof ApiError && x.status === 404)) throw x })
+      out.push(e.id)
       useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
     } catch (x) {
+      // it cannot come back, though files of it are left
+      const rest = dataOf(x)?.state === 'left'
+      if (rest) out.push(e.id)
+      left.push(rest ? { ...e, state: 'left' } : e)
       says.push(failure(`No se pudo eliminar «${titleOf(e)}»`, x))
     }
   }
-  return { left: [], says }
+  if (out.length) await clear(out).catch(() => {})
+  return { left, says: [...new Set(says)] }
 }
 
 /** The red button of the dialog: what could not be erased is told there, or in a toast once it is closed. */
@@ -160,7 +173,7 @@ export const eraseAndTell = async (gone: TrashEntry[], dialog: { open: () => boo
 
 /** The last question before a typeface is gone: which ones, and what goes with them. */
 export const Erase = ({ gone, onLeft, onDone }: { gone: TrashEntry[]; onLeft: (left: TrashEntry[]) => void; onDone: () => void }) => {
-  const one = gone.length === 1 ? gone[0] : null, [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), open = useRef(true)
+  const one = gone.length === 1 ? gone[0] : null, [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), open = useRef(true), apart = useTrash((s) => s.entries.filter((e) => e.state === 'unread').length)
   useEffect(() => { open.current = true; return () => { open.current = false } }, [])
   // one id may have been deleted twice: its pieces are told once
   useEffect(() => void Promise.all([...new Map(gone.map((e) => [e.id, e.entry])).values()].map(api.trashUses)).then((all) => setUses(all.flat()), () => setUses('unknown')), [gone])
@@ -173,9 +186,10 @@ export const Erase = ({ gone, onLeft, onDone }: { gone: TrashEntry[]; onLeft: (l
   return (
     <>
       <div className="trash-body">
-        {one ? <p><b>«{titleOf(one)}»</b> se borra del disco con su historial, sus propuestas y sus piezas. No se puede deshacer.</p> : <>
-          <p>Estas {gone.length} tipografías se borran del disco con su historial, sus propuestas y sus piezas. No se puede deshacer.</p>
+        {one?.state === 'left' ? <p>Lo que queda de <b>«{titleOf(one)}»</b> se borra del disco. No se puede deshacer.</p> : one ? <p><b>«{titleOf(one)}»</b> se borra del disco con su historial, sus propuestas y sus piezas y, si se puede, también con sus instantáneas de este navegador. No se puede deshacer.</p> : <>
+          {gone.every((e) => e.state === 'left') ? <p>Lo que queda de estas {gone.length} tipografías se borra del disco. No se puede deshacer.</p> : <p>Estas {gone.length} tipografías se borran del disco con su historial, sus propuestas y sus piezas y, si se puede, también con sus instantáneas de este navegador. No se puede deshacer.</p>}
           <ul className="trash-list">{gone.map((e) => <li key={e.entry}><b className="grow">{titleOf(e)}</b><span className="muted">{day(e.deletedAt)}</span></li>)}</ul>
+          {apart > 0 && <p className="muted">No incluye las que no se pueden leer ({apart}): esas se eliminan una a una.</p>}
         </>}
         {uses === null ? <span className="skel" style={{ width: 260, height: 10 }} /> : uses === 'unknown' ? <p className="muted">No se pudo comprobar si otras piezas usan sus letras.</p> : uses.length > 0 && <Uses uses={uses} forGood />}
         {error && <p role="alert" className="fit-error">{error}</p>}
@@ -191,9 +205,12 @@ export const Erase = ({ gone, onLeft, onDone }: { gone: TrashEntry[]; onLeft: (l
 
 export const eraseTitle = (gone: TrashEntry[]) => (gone.length === 1 ? 'Eliminar para siempre' : 'Vaciar papelera')
 
+/** What «Vaciar papelera» takes: one that cannot be read goes only when it is the one chosen. */
+export const clearable = (entries: TrashEntry[]) => entries.filter((e) => e.state !== 'unread')
+
 const Bin = () => {
   const entries = useTrash((s) => s.entries), [busy, setBusy] = useState<string | null>(null), [gone, setGone] = useState<TrashEntry[] | null>(null)
-  const title = !gone ? 'Papelera' : eraseTitle(gone)
+  const all = clearable(entries), title = !gone ? 'Papelera' : eraseTitle(gone)
   return (
     <Sheet title={title} wide={!gone} onClose={() => useTrash.setState({ open: false })}>
       {() => gone ? <Erase gone={gone} onLeft={setGone} onDone={() => setGone(null)} /> : (
@@ -201,14 +218,14 @@ const Bin = () => {
           <div className="trash-body">
             {entries.length ? <ul className="trash-list">{entries.map((e) => (
               <li key={e.entry}>
-                <span className="grow" title={titleOf(e)}>{titleOf(e)} <span className="muted code">{e.id}</span></span>
+                <span className="grow" title={titleOf(e)}>{titleOf(e)} <span className="muted code">{e.id}</span>{e.state && <span className="muted" style={{ display: 'block' }}>{e.state === 'left' ? 'Ya no se puede recuperar: quedan archivos suyos en el disco.' : e.from ? `No se puede leer su archivo, pero sí su historial: si la recuperas, vuelve como estaba en la revisión ${e.from.rev}, del ${day(e.from.at)}.` : 'No se pueden leer ni su archivo ni su historial. Lo que hay de ella sigue en el disco.'}</span>}</span>
                 <span className="muted">{day(e.deletedAt)}</span>
-                <button type="button" className="btn sm" disabled={busy !== null} aria-label={`Recuperar «${titleOf(e)}»`} onClick={() => (setBusy(e.entry), void restore(e, false).finally(() => setBusy(null)))}>Recuperar</button>
+                {comesBack(e) && <button type="button" className="btn sm" disabled={busy !== null} aria-label={`Recuperar «${titleOf(e)}»`} onClick={() => (setBusy(e.entry), void restore(e, false).finally(() => setBusy(null)))}>Recuperar</button>}
                 <button type="button" className="btn sm ghost" disabled={busy !== null} aria-label={`Eliminar «${titleOf(e)}» para siempre…`} onClick={() => setGone([e])}>Eliminar para siempre…</button>
               </li>
             ))}</ul> : <p className="muted">No hay nada en la papelera.</p>}
           </div>
-          {entries.length > 1 && <div className="starts-foot"><span className="grow" /><button type="button" className="btn" disabled={busy !== null} onClick={() => setGone(entries)}>Vaciar papelera…</button></div>}
+          {all.length > 1 && <div className="starts-foot"><span className="grow" /><button type="button" className="btn" disabled={busy !== null} onClick={() => setGone(all)}>Vaciar papelera…</button></div>}
         </>
       )}
     </Sheet>
--- a/apps/web/src/lib/api.ts
+++ b/apps/web/src/lib/api.ts
@@ -124,7 +124,11 @@ const normSummary = (x: Record<string, unknown>): ProjectSummary => ({
 
 /** A piece of another project that uses a typeface's letters. */
 export type Use = { project: string; family: string; name: string }
-export type TrashEntry = { entry: string; id: string; family: string; deletedAt: string; pair?: Pair }
+export type TrashEntry = { entry: string; id: string; family: string; deletedAt: string; pair?: Pair; /** `unread`: its file cannot be read, and `from` is the save it would come back from, if there is one. `left`: only files, to be erased */ state?: 'unread' | 'left'; from?: { rev: number; at: string } }
+/** Whether a restore can bring it back. */
+export const comesBack = (e: TrashEntry) => !e.state || !!e.from
+/** What a refusal says beside its sentence. */
+export const dataOf = (e: unknown) => (e instanceof ApiError ? (e.body as { data?: Record<string, unknown> } | null)?.data : undefined)
 
 /** A character pieces asked for and their letters did not draw. */
 export type Encargo = { char: string; pieces: string[]; at: string; status: 'pedido' | 'dibujado' | 'descartado' }
--- a/apps/web/src/lib/copies.ts
+++ b/apps/web/src/lib/copies.ts
@@ -62,6 +62,12 @@ export const localOf = async (id: string) => ((await disk.get(`local/${id}`).cat
 export const dropLocal = (id: string) => (ls.drop(`fontlab:project:${id}`), quiet(disk.drop(`local/${id}`)))
 /** The states a typeface was compared with: they go only once it is really deleted. */
 export const dropReferences = (id: string) => quiet(Promise.all([disk.drop(`ref/${id}`), disk.all(`abierta/${id}/`).then((all) => Promise.all(all.map(([k]) => disk.drop(k))))]))
+/** Everything here under a typeface's id, once it is erased for good and nobody else has the id: the next one to take it begins with nothing. Every kind of key at the top of this file is in one of these lists, and so are the unsaved pieces. */
+export const dropCopies = async (id: string) => {
+  for (const key of [`fontlab:snapshots:${id}`, `fontlab:project:${id}`]) ls.drop(key)
+  const many = await Promise.all([`snap/${id}/`, `open/${id}/`, `abierta/${id}/`, `pieza/${id}/`].map(disk.all))
+  await Promise.all([`local/${id}`, `ref/${id}`, ...many.flat().map(([k]) => k)].map((k) => disk.drop(k)))
+}
 
 export const keepPending = (project: Project) => did(disk.put(`open/${project.id}/${windowId}`, { at: Date.now(), project } satisfies Pending))
 export const dropPending = (id: string, of = windowId) => disk.drop(`open/${id}/${of}`).catch(() => {})
--- a/apps/web/src/lib/judge.ts
+++ b/apps/web/src/lib/judge.ts
@@ -123,6 +123,8 @@ const refer = (reference: Reference) => (J.setState({ reference }), compare())
 const opened = new Map<string, Reference>()
 /** Whether this window opened the font before a reload: then the work since is still the same work. */
 const visit = { get: (id: string) => { try { return Number(sessionStorage.getItem(`fontlab:abierta:${id}`)) || 0 } catch { return 0 } }, set: (id: string, at: number) => { try { sessionStorage.setItem(`fontlab:abierta:${id}`, String(at)) } catch { /* storage blocked */ } } }
+/** Its first state goes with an erased typeface: another may take the id. */
+export const forgetOpened = (id: string) => { opened.delete(id); try { sessionStorage.removeItem(`fontlab:abierta:${id}`) } catch { /* storage blocked */ } }
 const KEEP_MS = 3 * 86_400_000
 const NO_ROOM = 'Este navegador no pudo guardar el punto de comparación: dura lo que esta ventana.'
 /** Moves the point of comparison, and offers the way back: the notices it takes away are not undone with the drawing. */
--- a/apps/web/src/lib/pair.ts
+++ b/apps/web/src/lib/pair.ts
@@ -1,5 +1,5 @@
 import { isItalic, italicProblem, type Project } from '@lab/engine'
-import type { ProjectSummary, TrashEntry } from './api'
+import { comesBack, type ProjectSummary, type TrashEntry } from './api'
 
 /** «Romana» and «Romana cursiva»: the two halves of a family share its name. */
 export const titleOf = (p: Pick<ProjectSummary, 'family' | 'pair' | 'italic'>) => (p.pair?.half === 'italic' || p.italic ? `${p.family} cursiva` : p.family)
@@ -29,7 +29,7 @@ export const pairState = (project: Project, projects: ProjectSummary[], trash: T
   if (mate) return { kind: 'mate', mate, label: mate.pair!.half === 'italic' ? 'Abrir cursiva' : 'Abrir redonda' }
   const own = projects.find((p) => p.id === project.id)?.pair, leans = isItalic(project)
   if (!leans && italicProblem(project)) return null
-  const trashed = (own && trash.find((e) => e.pair?.id === own.id && e.pair.half !== own.half)) ?? null
+  const trashed = (own && trash.find((e) => comesBack(e) && e.pair?.id === own.id && e.pair.half !== own.half)) ?? null
   const options = projects.filter((p) => p.id !== project.id && !!p.italic !== leans && !mateOf(projects, p.id))
   return { kind: leans ? 'join' : 'create', label: leans ? 'Unir con su redonda…' : 'Crear cursiva…', trashed, options }
 }
```

What must not change: `Uses`, `EmptyLab`, `Sheet`, the order in which two halves go, `dropReferences` at delete, and that no agent tool reaches the trash (the test `the read-only demo neither deletes…; no tool reaches it` stays).

**Tasks by model**

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Commit that only moves; tests, seen failing | Sonnet | "Write this test first" | the failures |
| Server, then libraries, then `Trash.tsx` | Sonnet | the diffs | the diff |
| Decisions, then the extractor | Sonnet | the section below | `--strict` without problems |
| Standard checks | Haiku | the branch | their output |
| Browser check | Sonnet, then Opus looks | the steps below | screenshots |
| Review: can a stop, or a file held by another program, make `mend` lose a byte? Is there a way to drop copies of a typeface that can come back? | Opus | the diff, the tables above | findings |

**Rules and decisions.** No rule changes. The screen keeps today's vocabulary («recuperar», «eliminar») until PR 32 to PR 34; the entries hold the final one. The plan says "the final wording never changes in Part 1". L3 goes before Part 1, and it is **an exception to that rule, limited to the wordings that the fix makes false**, and to the false part of each. The wordings are in the table at the end.

| Rows in `web:components/Trash.tsx:` | Entry |
| --- | --- |
| `92276f6a` → `cd758d13`, `a19a6599` → `142dbc35`, `68575de3` → `8b1eb81d` (renamed), `bb090c5d`, `ccbd18e5` | `trash.move.body`, one clause added |
| `0daec73b` → `520c994e`, `496f87c5` → `1321f040` (renamed), `aafdc74b~1` (its entry was in `aafdc74b`) | `trash.erase.body` |
| **new** `aafdc74b`, `f44b4ba5`, `e981f68e`, `f25d3370` | new `trash.erase.leftover.body` |
| **new** `1ef6b357` | new `trash.leftover.hint` |
| **new** `73523dad`, `662387b8` | new `trash.unreadable.hint`, `trash.unreadable.noHistory.hint` |
| **new** `eecb0a98` | new `trash.eraseAll.unreadable.hint` |
| **new** `ede6220a` | new `trash.restored.fromHistory.toast` |
| `50aab517` | `trash.eraseFailed.error`, one case added |

`aafdc74b` is the name «{titleOf}»: the first one in the file is now the one of the leftover, so the old entry moves to `~1`. In `server.json`, **new** `server:trash.ts:9308698d`, `server.error.trash.leftover`, and `server:trash.ts:a916b4c0`, `server.error.trash.unreadable`. `--strict` ends with 3,523 rows (3,512 before).

For **PR 9**: these two 409 need a code each; their data stays as it is, `data.state`. For **PR 10**: `trash.eraseFailed.error` takes `{cause}` = `leftover` when `data.state` is `left`, and shows the reason alone; with `other` it would say "is still in the Trash" of something that can no longer be restored.

**Acceptance check.** Standard checks. In a browser, with a throwaway lab:

1. Delete the open typeface with the keyboard. The dialog says until when it can be recovered, and that undo and the pinned comparison are lost.
2. Take a snapshot, delete, «Eliminar para siempre…», confirm. Start a typeface that gets the same id: it has no snapshots.
3. Cut short the `project.json` of an entry on the disk. The row says that its history can be read, and as of when; «Recuperar» brings it back so, the toast says it, and `project.json.<time>.unreadable` is in its folder.
4. The same, with every file of `history/` cut short too: no «Recuperar», and its own sentence. With two whole ones beside it, «Vaciar papelera…» asks about two and says that one is left out.
5. With three in the trash, make one `DELETE` answer 409: the dialog goes to that one, by name, with its reason, and the button tries again.
6. On Windows, if there is one: open a file of a trashed typeface in a program that locks it, and erase.

**Risk and way back.** *Dropping copies that were worth keeping* is the one irreversible thing here. Three guards: only after the server says it erased, only with both lists read, only if nobody who holds the id is left. *A restore from an older save* gives less than what was deleted when the last save is the damaged one: the row says the revision and its date before, and the toast after. After a revert, an `unread` entry and a `.borrando` leftover are invisible again, as with L3a; what was already mended stays whole. No format changes: `rev` may skip numbers, which it can already do. Revert the two commits.

**Kind.** The first commit is internal. The second **changes what the designer sees**, so it waits for the owner. Nothing changes for agents.

---

# L3c. A delete, a restore and an erase can be asked again, and no work is lost meanwhile

**Revised after the system review (F3).**

- The window no longer works out what happened from lists. **The server answers a repeated request with how the first one ended**, and the window sends the same request again.
- `whereIs`, `cameBack`, `before` and the `trash()` question of an erase are gone, with the sentences «no sabemos si…», «Sigue aquí…» and «Sigue en la papelera…».
- Four expectations of existing tests change from 404 to 200, by that decision; they are listed below.
- What was about work done meanwhile (`leaveGone`, `saveAgain`, `asking`, the last stroke in `openProject`) stays, with its tests.

**Goal.** After a cut, the lab says what became of the request, or that it did not confirm it; pressing again is always safe; and what is drawn meanwhile is safe.

**The defect (B015), confirmed.** `remove` (`Trash.tsx:39`) rethrows everything but a 404, and the dialog says «No se pudo eliminar: Failed to fetch» of a typeface that is in the trash. The same lie exists in `restore` and in the erase. Behind the dev proxy a lost reply is a 500 or 502: `transient` in `persistence.ts:98` already knows that. Also today: work done during a **slow delete that succeeds** is dropped without a word, because the typeface is already in `gone` and `openAnother` clears `dirty`.

**What the server answers.** Every field is new or as before; the bodies of a first request do not change. `data` and `state` are the ones of L3b, so PR 9 only adds a `code`.

| Request | First time | Asked again | If something happened between the two |
| --- | --- | --- | --- |
| `DELETE /api/projects/:id` with `{ key }` | 200 `TrashEntry` | 200, the same `TrashEntry` and `already: true` | brought back: 200 `{ entry, id, state: 'restored', as, already: true }`. Erased: 200 `{ entry, id, state: 'erased', already: true }`. Nothing is moved |
| the same without `key`, or with another one | 200 `TrashEntry` | the id is not in the lab: 200, its newest entry and `already: true` | the id is in the lab: it is a new delete. Not in the lab nor in the trash: 404, as today |
| `POST /api/trash/:entry/restore` | 200 `Project` | 200 `{ id, already: true }`, with the id it came back under | erased: 404, `data.state: 'erased'`. Deleted again since: 409 with a sentence, `data: { state: 'trashed', entry }` |
| `DELETE /api/trash/:entry` | 200 `TrashEntry` | 200 `{ entry, id, state: 'erased', already: true }` | brought back: 404, `data: { state: 'restored', id }`. Deleted again since: 404, `data: { state: 'trashed', entry }`. The other entry is not touched |
| any of the last two, a name the trash never had | 404 | 404 | |

A client may rely on `id` alone after a restore. A repeated request sends no event and stops no run again.

**Why a `key` for the delete.** The other two name an entry, which is unique. An id is not: after an erase, or a restore from another window, the id may be in the lab again, and a delete that is only repeated would take it. The window makes a key per delete and sends the same one until it is answered.

**Where it is noted.** The ruling was "in what comes back". It is noted **beside the entry instead**: `projects/_papelera/<entry>.note.json`, about 100 bytes, `{ key?, became?: { state, id? }, at }`. Three reasons:

- An existing test asserts that a restored folder has exactly the files it had; a record inside would break that promise.
- A file inside would go into a commit of `projects/`, which only ignores `_papelera/` and `*/build`, and into copies made by hand. This one does neither, and no release reads that folder.
- An erase has nothing that comes back, and needs the same record.

It needs no migration: the name matches no entry, so L3a, L3b and `main` ignore it, also after a revert. It is kept 30 days after its last change, longer than a window waits for an answer, and it goes at the next delete, restore or erase after that. While the folder of the entry is there its note stays. If it cannot be written (no space), the console says so and the request goes on: only a repeat would miss it.

**A stop at any step.** The note is written **before** the folder moves, and a folder that is in the trash counts more than its note. So there is no moment in which the move is done and nobody knows.

| Request | Stopped | What is there | The same request again |
| --- | --- | --- | --- |
| Delete | after the note | the typeface in the lab; a stray note | deletes it |
| | after the move | the entry, with its key | 200, that entry, `already` |
| Restore | while mending (L3b) or relabelling | the entry | restores it |
| | after the note, before the move | the entry; its note says "restored" | the entry counts: restores it, under a free id chosen then |
| | after the move | the typeface in the lab, with its note | 200, its id, `already` |
| Erase | after the move to `.borrando`, before the note | `left` | finishes it, 200 |
| | after the note, before or during the removal | `left` | finishes it, 200 |
| | after the removal | only the note | 200, `erased`, `already` |

A stop just after a move also loses the event for the other windows; they read the lists again when they reconnect, as today. Relabelling writes in place until L0: a stop in the middle of one of its writes can cut a file short, as today. L3b then brings `project.json` back.

**Following one that came back.** If its note says "restored as `x`", and there is a later entry of `x`, that is the same typeface, deleted again: while it had the id nobody else could. The search goes on from that entry. It assumes that folders are not moved by hand.

**The cases that were thought through**

| Case | What happens |
| --- | --- |
| Two windows delete the same one | the second gets the same entry, with `already`: both say «está en la papelera» with Deshacer |
| One window restores it while the other waits for its delete | the delete is not repeated: «“X” está de vuelta.», and it stays open |
| Two windows restore | the second gets the id of the first |
| An agent makes a typeface of the same name between the two calls | it gets `x-2`, because the entry holds `x`. The repeat answers with the entry |
| The same after an erase | the newcomer has `x`; the repeat has the key, answers `erased` and touches nothing |
| Restored under another id | `as`, or `id`, is that one, and the toast says why |
| The server restarted | the notes are on the disk |
| No answer, and the button is pressed again later | the same key, unless the list of typefaces was read meanwhile and shows it: then it is a new decision |

**In the window.** Only after a network error, a timeout of 15 s or a status of 500 or more: `insist` sends the same request at least once more, and goes on for the length of a restart (8 s). A 409 keeps its own sentence and is not repeated. An error of the lab itself, with its reason, is told with it, as today.

| Nothing came in all that time | Says |
| --- | --- |
| Delete | «El laboratorio no ha confirmado que “X” esté en la papelera. Vuelve a intentarlo: si ya está, no se repite nada.» |
| Restore | «El laboratorio no ha confirmado que “X” esté de vuelta. Vuelve a intentarlo: si ya lo está, no se repite nada.», with «Reintentar» |
| Erase | «El laboratorio no ha confirmado que “X” se haya eliminado. Vuelve a intentarlo: si ya lo está, no se repite nada.» The others are not asked and stay in the dialog |

**The work done meanwhile.** The dialog can be closed during the wait, so the designer may go on drawing, or open another typeface.

- At the first failure `keep(id)` comes **first**, before asking again: autosave and the browser's copy go on as always.
- The answer is applied to what is open **then**, not to what was open when the button was pressed. If it is still that typeface, `leaveGone` puts what is not saved in a snapshot, «Antes de eliminarse», and only then opens another. `syncProjects` uses the same function, so there is one way to leave a typeface that is gone. If another is open, nothing of it is touched, and Deshacer does not take the designer away from it.
- If this browser cannot keep the snapshot, the typeface stays on screen with the notice that offers «Descargar copia».
- Not deleted, or not confirmed: `saveAgain` saves what is pending at once, without waiting for another stroke.
- A slow delete that succeeds goes through the same `leaveGone`.
- While asking, `syncProjects` leaves that id alone (`asking`). If the lab never answered and the list says later that it is gone, it is told as this window's own: «está en la papelera».
- `openProject` puts a last stroke on a typeface that is gone in a snapshot too; it used to skip it.

**Erasing several.** Only the first failure waits the 8 s; the others are asked once each.

**Agents.** No tool deletes, restores or erases, and none is added. A call that names a typeface in any of these states (in the trash, `unread`, `left`, erased, back under another id) gets L3a's sentences: `project "X" not found`, the projects there are, and that only the designer deletes or recovers one. They are true in all of them, so nothing is repeated here. After a restore under another id, the list in that answer shows the new id.

**Scope.** The above. **Not in scope.** Codes for errors (PR 9). A lost reply to creating a typeface, to `link`, or to a tool of an agent. A window that got no answer, and then `erased`, with the typeface still open: it is told by the sentence of today, «se eliminó desde otra ventana. Está en la papelera.», whose second half is false in that case; the same happens today when one window deletes and erases before the other looks.

**Files.** `apps/server/src/trash.ts`, `trash.test.ts`, `store.ts`, `app.ts`; `apps/web/src/components/Trash.tsx`, `Trash.test.tsx`; `apps/web/src/lib/api.ts`, `persistence.ts`; `scripts/copy-audit/lib/rules.ts`, `scripts/copy-audit/walk/projects.ts`; `docs/copy-audit/decisions/web.json`, `server.json`, and the two generated files. Patch: `L3c-r2.patch`.

**Depends on.** L3b. Not on L0.

**Write this test first.** At the boundary: HTTP against a real folder, with a new server on the same folder for the restarts, and `rename` cut before or after the move for the stops.

**Expectations that change, by the decision above** (none is loosened: each now checks the whole answer):

| Test in `trash.test.ts` | Before | Now |
| --- | --- | --- |
| `delete moves everything to the bin…`, second `DELETE /api/projects/una` | 404, in a loop with the other methods | 200, the same entry and `already`; the other methods stay in the loop |
| the same, second restore | 404 | 200 `{ id: 'una', already: true }` |
| `erasing takes one entry off…`, second erase | 404 | 200; the restore after it stays 404 |
| `files that cannot be removed…` (of L3b), erase after the one that ended | 404 | 200 `{ entry, id, state: 'erased', already: true }` |

```diff
--- a/apps/server/src/trash.test.ts
+++ b/apps/server/src/trash.test.ts
@@ -1,7 +1,7 @@
 import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test'
 import { existsSync } from 'node:fs'
 import * as fsp from 'node:fs/promises'
-import { cp, mkdir, mkdtemp, readdir, rename, rm } from 'node:fs/promises'
+import { cp, mkdir, mkdtemp, readdir, rename, rm, utimes } from 'node:fs/promises'
 import { tmpdir } from 'node:os'
 import { join } from 'node:path'
 import { newProject, type Project } from '@lab/engine'
@@ -44,13 +44,15 @@ test('delete moves everything to the bin, and restore brings it back the same',
   expect([existsSync(at('una')), await files('_papelera', gone.body.entry)]).toEqual([false, before])
   expect((await call('GET', '/api/projects')).body).toEqual([])
   expect((await call('GET', '/api/trash')).body).toEqual([gone.body])
-  for (const [m, path, body] of [['GET', '/api/projects/una'], ['PUT', '/api/projects/una', { project: p }], ['DELETE', '/api/projects/una'], ['POST', '/api/projects/una/release', {}], ['POST', '/api/projects/una/preview', {}], ['POST', '/api/projects/una/proposals', { title: 't', patch: {} }]] as const) expect([path, m, (await call(m, path, body)).status]).toEqual([path, m, 404])
+  for (const [m, path, body] of [['GET', '/api/projects/una'], ['PUT', '/api/projects/una', { project: p }], ['POST', '/api/projects/una/release', {}], ['POST', '/api/projects/una/preview', {}], ['POST', '/api/projects/una/proposals', { title: 't', patch: {} }]] as const) expect([path, m, (await call(m, path, body)).status]).toEqual([path, m, 404])
   expect((await piece('una', 'otro', 'una')).status).toBe(404)
+  // deleted already: it says where it is
+  expect(await call('DELETE', '/api/projects/una')).toEqual({ status: 200, body: { ...gone.body, already: true } })
   expect(existsSync(at('una'))).toBe(false)
   const back = await call('POST', `/api/trash/${gone.body.entry}/restore`, {})
   expect([back.status, back.body, await files('una'), (await call('GET', '/api/trash')).body]).toEqual([200, p, before, []])
   expect(events.filter((e) => /project:(deleted|restored)/.test(e.event))).toEqual([{ event: 'project:deleted', data: gone.body }, { event: 'project:restored', data: { entry: gone.body.entry, id: 'una', family: 'Una', rev: 0 } }])
-  expect((await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).status).toBe(404)
+  expect(await call('POST', `/api/trash/${gone.body.entry}/restore`, {})).toEqual({ status: 200, body: { id: 'una', already: true } })
 })
 
 test('the id of a deleted typeface is nobody else\'s while it waits in the bin: the same name, an explicit id, an italic', async () => {
@@ -189,7 +191,7 @@ test('erasing takes one entry off the disk for good, and what an earlier try lef
   expect((await call('DELETE', `/api/trash/${a}`, {})).body.entry).toBe(a)
   expect([existsSync(at('_papelera', a)), existsSync(at('_papelera', `${a}.borrando`)), existsSync(at('_papelera', left)), existsSync(at('_papelera', 'apuntes.borrando'))]).toEqual([false, false, false, true])
   expect([(await names()).includes(a), (await names()).includes(b)]).toEqual([false, true])
-  expect([(await call('DELETE', `/api/trash/${a}`, {})).status, (await call('POST', `/api/trash/${a}/restore`, {})).status]).toEqual([404, 404])
+  expect([(await call('DELETE', `/api/trash/${a}`, {})).status, (await call('POST', `/api/trash/${a}/restore`, {})).status]).toEqual([200, 404])
   // asked at once, it either comes back or goes
   const [gone, back] = await Promise.all([call('DELETE', `/api/trash/${b}`, {}), call('POST', `/api/trash/${b}/restore`, {})])
   expect([gone.status, back.status].sort()).toEqual([200, 404])
@@ -208,7 +210,7 @@ test('files that cannot be removed are told and stay in the list, to be erased a
   expect(await row(entry)).toMatchObject({ id: 'terca', family: 'Terca', state: 'left' })
   expect([(await call('POST', `${path}/restore`, {})).status, (await call('GET', `${path}/uses`)).body, (await call('DELETE', `${path}.borrando`, {})).status]).toEqual([404, { usedBy: [] }, 404])
   expect((await call('POST', '/api/projects', { family: 'Terca' })).body.id).toBe('terca')
-  expect([(await call('DELETE', path, {})).status, existsSync(at('_papelera', `${entry}.borrando`)), await row(entry), (await call('DELETE', path, {})).status]).toEqual([200, false, undefined, 404])
+  expect([(await call('DELETE', path, {})).status, existsSync(at('_papelera', `${entry}.borrando`)), await row(entry), (await call('DELETE', path, {})).body]).toEqual([200, false, undefined, { entry, id: 'terca', state: 'erased', already: true }])
 })
 
 describe('a typeface in the bin whose project.json cannot be read', () => {
@@ -275,6 +277,136 @@ describe('a typeface in the bin whose project.json cannot be read', () => {
   })
 })
 
+describe('asked again, because the answer never came', () => {
+  const make = async (family: string, id: string) => (await call('POST', '/api/projects', { family, id })).body as Project
+  const send = (id: string, key?: string, on = app) => call('DELETE', `/api/projects/${id}`, key ? { key } : {}, on)
+  const back = (entry: string, on = app) => call('POST', `/api/trash/${entry}/restore`, {}, on), erase = (entry: string) => call('DELETE', `/api/trash/${entry}`, {})
+  const lives = async (id: string) => (await call('GET', `/api/projects/${id}`)).body.meta?.family
+  /** The same folder after the server stopped and started. */
+  const restarted = async (run: (on: typeof app) => Promise<void>) => { const again = createLab({ root }); try { await run(createApp(again)) } finally { again.stop() } }
+
+  test('a delete says where it went, also after a restart and with a newcomer of the same name', async () => {
+    await make('Eco', 'eco')
+    const gone = await send('eco', 'k1')
+    // an agent makes one with the name meanwhile
+    expect((await call('POST', '/api/projects', { family: 'Eco' })).body.id).toBe('eco-2')
+    await restarted(async (on) => { for (const key of ['k1', undefined, 'other window']) expect(await send('eco', key, on)).toEqual({ status: 200, body: { ...gone.body, already: true } }) })
+    expect([await lives('eco-2'), (await send('nadie', 'k1')).status, (await call('DELETE', '/api/projects/eco-2', { key: 7 })).status]).toEqual(['Eco', 404, 400])
+  })
+  test('a delete never takes the one that has the id by then: brought back from another window, or a newcomer after an erase', async () => {
+    await make('Vuelta', 'vuelta')
+    const { entry } = (await send('vuelta', 'k2')).body
+    await back(entry)
+    expect(await send('vuelta', 'k2')).toEqual({ status: 200, body: { entry, id: 'vuelta', state: 'restored', as: 'vuelta', already: true } })
+    expect(await lives('vuelta')).toBe('Vuelta')
+    // a new question is a new decision
+    const second = (await send('vuelta', 'k3')).body
+    expect([second.already, second.entry === entry]).toEqual([undefined, false])
+    await erase(second.entry)
+    await make('Otra', 'vuelta')
+    for (const key of ['k2', 'k3']) expect((await send('vuelta', key)).body).toEqual({ entry: second.entry, id: 'vuelta', state: 'erased', already: true })
+    expect(await lives('vuelta')).toBe('Otra')
+  })
+  test('a restore says the id it came back under, also another one and after a restart, and says it only once to the others', async () => {
+    await make('Doble', 'doble')
+    const { entry } = (await send('doble')).body
+    await squat('doble', 'Intrusa')
+    expect((await back(entry)).body).toMatchObject({ id: 'doble-2', meta: { family: 'Doble' } })
+    const heard = events.length
+    await restarted(async (on) => expect(await back(entry, on)).toEqual({ status: 200, body: { id: 'doble-2', already: true } }))
+    expect([await back(entry), events.length]).toEqual([{ status: 200, body: { id: 'doble-2', already: true } }, heard])
+  })
+  test('brought back and deleted again: the old request undoes nothing, and erases nothing', async () => {
+    await make('Ida', 'ida')
+    const first = (await send('ida')).body.entry
+    await back(first)
+    const second = (await send('ida')).body.entry
+    expect(await back(first)).toEqual({ status: 409, body: { error: '«Ida» ya volvió, y después se eliminó otra vez. Está en la papelera.', data: { state: 'trashed', entry: second } } })
+    expect(await erase(first)).toMatchObject({ status: 404, body: { data: { state: 'trashed', entry: second } } })
+    expect((await row(second)).id).toBe('ida')
+    await back(second)
+    expect([(await back(first)).body, (await erase(first)).body.data]).toEqual([{ id: 'ida', already: true }, { state: 'restored', entry: second, id: 'ida' }])
+    expect(await lives('ida')).toBe('Ida')
+  })
+  test('an erase says it is erased, and a restore of it that there is nothing left; an entry nobody knows is just not found', async () => {
+    await make('Fin', 'fin')
+    const { entry } = (await send('fin')).body
+    expect((await erase(entry)).body.already).toBeUndefined()
+    expect(await erase(entry)).toEqual({ status: 200, body: { entry, id: 'fin', state: 'erased', already: true } })
+    expect(await back(entry)).toMatchObject({ status: 404, body: { data: { state: 'erased' } } })
+    expect((await erase('fin--20260101T000000000Z')).body.data).toBeUndefined()
+  })
+  test('stopped between the note and the move, nothing has happened: the same request does it', async () => {
+    await make('Alto', 'alto')
+    const real = fsp.rename
+    /** The lab dies as it is about to move the folder. */
+    const dies = async (run: () => Promise<{ status: number }>) => {
+      const stop = spyOn(fsp, 'rename').mockImplementation(async (a, b) => { if (!/\.json(\.tmp)?$/.test(String(a))) throw new Error('stopped'); return real(a, b) })
+      const said = spyOn(console, 'error').mockImplementation(() => {})
+      try { expect((await run()).status).toBe(500) } finally { stop.mockRestore(); said.mockRestore() }
+    }
+    await dies(() => send('alto', 'k5'))
+    expect([await lives('alto'), (await call('GET', '/api/trash')).body.filter((e: { id: string }) => e.id === 'alto')]).toEqual(['Alto', []])
+    const { entry, already } = (await send('alto', 'k5')).body
+    expect([already, await lives('alto')]).toEqual([undefined, undefined])
+    await dies(() => back(entry))
+    expect([(await row(entry)).state, (await send('alto', 'k5')).body]).toEqual([undefined, { ...(await row(entry)), already: true }])
+    // the note of the try that stopped does not hide what became of the one that did it
+    await back(entry)
+    expect((await send('alto', 'k5')).body).toMatchObject({ state: 'restored', as: 'alto' })
+    const next = (await send('alto', 'k5b')).body.entry
+    // the id it was going to have may be taken by then
+    await squat('alto', 'Intrusa')
+    expect([(await back(next)).body.id, (await back(next)).body]).toEqual(['alto-2', { id: 'alto-2', already: true }])
+    const again = (await send('alto-2')).body.entry
+    await dies(() => erase(again))
+    expect([(await row(again)).state, (await erase(again)).body.already]).toEqual([undefined, undefined])
+  })
+  test('stopped right after the move, all of it has happened: the same request says so', async () => {
+    await make('Justo', 'justo')
+    const real = fsp.rename
+    /** The lab dies with the folder just moved: nothing after it runs. */
+    const dies = async (run: () => Promise<{ status: number }>) => {
+      let dead = false
+      const stop = spyOn(fsp, 'rename').mockImplementation(async (a, b) => { if (!dead) await real(a, b); if (dead || !/\.json(\.tmp)?$/.test(String(a))) { dead = true; throw new Error('stopped') } })
+      const quiet = [spyOn(console, 'error'), spyOn(console, 'warn')].map((s) => s.mockImplementation(() => {})), rmdir = spyOn(fsp, 'rm').mockImplementation(async () => { throw new Error('stopped') })
+      try { expect((await run()).status).toBe(500) } finally { for (const s of [stop, rmdir, ...quiet]) s.mockRestore() }
+    }
+    await dies(() => send('justo', 'j1'))
+    const { entry, already } = (await send('justo', 'j1')).body
+    expect([already, await lives('justo')]).toEqual([true, undefined])
+    await dies(() => back(entry))
+    expect([(await back(entry)).body, await lives('justo')]).toEqual([{ id: 'justo', already: true }, 'Justo'])
+    const again = (await send('justo', 'j2')).body.entry
+    await dies(() => erase(again))
+    expect([(await row(again)).state, (await erase(again)).status, (await erase(again)).body]).toEqual(['left', 200, { entry: again, id: 'justo', state: 'erased', already: true }])
+  })
+  test('the notes stay in the bin, are nobody\'s entry nor id, and go after a month; those of an entry still there do not', async () => {
+    await make('Nota', 'nota')
+    const { entry } = (await send('nota', 'k6')).body, note = at('_papelera', `${entry}.note.json`)
+    await make('Espera', 'espera')
+    const waits = (await send('espera', 'k7')).body.entry
+    await back(entry)
+    expect([existsSync(note), (await readdir(at('nota'))).sort(), await row(`${entry}.note.json`)]).toEqual([true, ['history', 'project.json'], undefined])
+    const old = new Date(Date.now() - 31 * 86_400_000)
+    for (const e of [entry, waits]) await utimes(at('_papelera', `${e}.note.json`), old, old)
+    const other = (await send((await make('Otra nota', 'otra-nota')).id, 'k8')).body.entry
+    expect([existsSync(note), ...[waits, other].map((e) => existsSync(at('_papelera', `${e}.note.json`)))]).toEqual([false, true, true])
+    expect((await back(entry)).status).toBe(404)
+  })
+  test('a bin that takes no note still deletes, restores and erases', async () => {
+    await make('Lleno', 'lleno')
+    const real = Bun.write, said = spyOn(console, 'warn').mockImplementation(() => {})
+    const full = spyOn(Bun, 'write').mockImplementation(((path: string, ...rest: [string]) => (String(path).includes('.note.json') ? Promise.reject(new Error('ENOSPC')) : real(path, ...rest))) as never)
+    try {
+      const { entry } = (await send('lleno', 'k9')).body
+      expect((await back(entry)).body.id).toBe('lleno')
+      expect((await erase((await send('lleno')).body.entry)).status).toBe(200)
+      expect(said.mock.calls.length).toBeGreaterThan(0)
+    } finally { full.mockRestore(); said.mockRestore() }
+  })
+})
+
 test('the list does not take a typeface on its way back for a damaged one', async () => {
   const { entry } = (await call('DELETE', `/api/projects/${(await lab.store.create('Paso', 'camino')).id}`)).body
   const all = await Promise.all([call('POST', `/api/trash/${entry}/restore`, {}), ...Array.from({ length: 20 }, () => call('GET', '/api/trash'))])
--- a/apps/web/src/components/Trash.test.tsx
+++ b/apps/web/src/components/Trash.test.tsx
@@ -2,16 +2,19 @@
 import { afterEach, beforeEach, expect, test } from 'bun:test'
 import { newProject } from '@lab/engine'
 import { renderToStaticMarkup } from 'react-dom/server'
-import { api, ApiError, type TrashEntry } from '../lib/api'
+import { api, ApiError, TimeoutError, type TrashEntry } from '../lib/api'
 import { disk, keepPending, keepSnapshot, snapshotsOf } from '../lib/copies'
 import { pinReference, startJudge, useJudge } from '../lib/judge'
-import { openProject } from '../lib/persistence'
+import { switchProject } from '../lib/lettering'
+import { openProject, saveNow, syncProjects, unanswered } from '../lib/persistence'
 import { useStore } from '../lib/store'
-import { clearable, Erase, eraseAll, eraseAndTell, eraseTitle, remove, restore, Trash, useTrash } from './Trash'
+import { clearable, Erase, eraseAll, eraseAndTell, eraseTitle, remove, removeAndTell, restore, Trash, useTrash } from './Trash'
 
 // a lab of ids and names: what the server holds, and what it answers
 const S = useStore, tick = () => new Promise((r) => setTimeout(r)), real = { api: { ...api }, disk: { ...disk } }, hadLocation = 'location' in globalThis, held = new Map<string, unknown>()
 let here: Map<string, string>, bin: TrashEntry[], asked: string[], judging: () => void
+/** What the bin remembers: the entry each key made, and what became of those that left (the id, or null for erased). */
+let made: Map<string, TrashEntry>, became: Map<string, string | null>
 const entryOf = (id: string, family: string, at = '20260101T000000000Z'): TrashEntry => ({ entry: `${id}--${at}`, id, family, deletedAt: '2026-01-01T00:00:00.000Z' })
 const no = (status: number, body: unknown = null, message = String(status)) => new ApiError(status, body, message)
 const moveOut = (id: string) => {
@@ -21,6 +24,13 @@ const moveOut = (id: string) => {
   bin = [e, ...bin]
   return e
 }
+/** The wait for a lab that restarts, over at once. */
+const soon = async <T,>(run: () => Promise<T>) => {
+  const now = Date.now
+  let t = now()
+  Date.now = () => (t += 9000)
+  try { return await run() } finally { Date.now = now }
+}
 /** What a dialog says as it opens: a page without a browser draws from the first state of the stores. */
 const drawn = (state: Partial<ReturnType<typeof useTrash.getState>>) => {
   const first = useTrash.getInitialState(), was = { ...first }
@@ -35,6 +45,9 @@ beforeEach(async () => {
   here = new Map([['a', 'Alba'], ['b', 'Brea']])
   bin = []
   asked = []
+  made = new Map()
+  became = new Map()
+  unanswered.clear()
   Object.assign(disk, {
     put: async (k: string, v: unknown) => void held.set(k, v), get: async (k: string) => held.get(k), drop: async (k: string) => void held.delete(k),
     all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)),
@@ -44,9 +57,31 @@ beforeEach(async () => {
     trash: async () => (asked.push('trash'), bin),
     getProject: async (id: string) => { if (!here.has(id)) throw no(404); return newProject(id, here.get(id)) },
     proposals: async () => [],
-    deleteProject: async (id: string) => moveOut(id),
-    erase: async (entry: string) => { const e = bin.find((x) => x.entry === entry); if (!e) throw no(404); bin = bin.filter((x) => x !== e); return e },
-    untrash: async (entry: string) => { const e = bin.find((x) => x.entry === entry); if (!e) throw no(404); bin = bin.filter((x) => x !== e); here.set(e.id, e.family); return newProject(e.id, e.family) },
+    deleteProject: async (id: string, key: string) => {
+      const e = made.get(key) ?? (here.has(id) ? null : bin.find((x) => x.id === id)), as = e && became.get(e.entry)
+      if (e) return as === undefined ? { ...e, already: true } : { entry: e.entry, id, already: true, ...(as === null ? { state: 'erased' } : { state: 'restored', as }) }
+      const gone = moveOut(id)
+      made.set(key, gone)
+      return gone
+    },
+    erase: async (entry: string) => {
+      const e = bin.find((x) => x.entry === entry), as = became.get(entry)
+      if (!e && as === null) return { id: entry, already: true }
+      if (!e) throw no(404, as ? { data: { state: 'restored', id: as } } : null)
+      bin = bin.filter((x) => x !== e)
+      became.set(entry, null)
+      return e
+    },
+    untrash: async (entry: string) => {
+      const e = bin.find((x) => x.entry === entry), as = became.get(entry)
+      if (!e && as) return { id: as, already: true }
+      if (!e) throw no(404)
+      const id = here.has(e.id) ? `${e.id}-2` : e.id
+      bin = bin.filter((x) => x !== e)
+      here.set(id, e.family)
+      became.set(entry, id)
+      return newProject(id, e.family)
+    },
   })
   S.setState({ booted: false, server: 'online', readOnly: false, projects: await api.listProjects(), toasts: [], dirty: false, conflict: null, snapshots: [] })
   judging = startJudge()
@@ -63,6 +98,228 @@ afterEach(() => {
   if (!hadLocation) delete (globalThis as { location?: unknown }).location
 })
 
+const later = () => { let go!: () => void; const p = new Promise<void>((r) => (go = r)); return { p, go } }
+const until = async (done: () => boolean) => { for (const end = Date.now() + 5000; !done() && Date.now() < end; ) await tick() }
+/** The designer goes on drawing. */
+const edit = (mark: string) => S.setState((s) => ({ project: { ...s.project, meta: { ...s.project.meta, designer: mark } }, dirty: true, lastLabel: 'x' }))
+const copies = (mark: string) => [...held].filter(([, v]) => JSON.stringify(v).includes(mark)).map(([k]) => k.split('/').slice(0, 2).join('/'))
+/** Cut after the lab did it, or before it heard: the first `times` answers, or all of them. */
+const cut = (what: 'deleteProject' | 'untrash' | 'erase', lost: Error, { heard = true, times = 1 } = {}) => {
+  const run = api[what] as (...a: string[]) => Promise<unknown>, calls: string[][] = []
+  Object.assign(api, { [what]: async (...a: string[]) => { calls.push(a); if (calls.length > times) return run(...a); if (heard) await run(...a); throw lost } })
+  return calls
+}
+/** A lab that is out while `is` holds, and what it was asked to save. */
+const outage = () => {
+  const out = { is: false }, puts: string[] = [], list = api.listProjects, del = api.deleteProject
+  api.listProjects = async () => { if (out.is) throw offline(); return list() }
+  api.deleteProject = async (id, key) => { if (out.is) throw offline(); return del(id, key) }
+  api.putProject = (async (p: { id: string; meta: { designer: string } }) => { if (!here.has(p.id)) throw no(404); puts.push(`${p.id}:${p.meta.designer}`); return { rev: 1 } }) as never
+  return { out, puts }
+}
+const offline = () => new TypeError('Failed to fetch'), losses = () => [offline(), new TimeoutError('15 s'), no(502, '')]
+const alba = { id: 'a', family: 'Alba' }
+/** The delete is done, its answer is lost, and the lab stays out until told. */
+const cutAndOut = () => {
+  const { out, puts } = outage(), del = api.deleteProject
+  let first = true
+  api.deleteProject = async (id, key) => { if (!first) return del(id, key); first = false; await del(id, key); out.is = true; throw offline() }
+  return { out, puts }
+}
+
+test('a delete whose answer is lost is asked again, and told as any other: it is in the trash, with its way back', async () => {
+  for (const heard of [true, false]) for (const lost of losses()) {
+    here = new Map([['a', 'Alba'], ['b', 'Brea']])
+    bin = []
+    became.clear()
+    await openProject('a')
+    const calls = cut('deleteProject', lost, { heard })
+    expect(await remove(alba)).toBe(true)
+    expect([last(), S.getState().project.id, useTrash.getState().entries.map((e) => e.id)]).toEqual(['«Alba» está en la papelera.', 'b', ['a']])
+    // the same question, not another one
+    expect([calls.length, calls[0][1] === calls[1][1], !!calls[0][1]]).toEqual([2, true, true])
+  }
+  S.getState().toasts.at(-1)!.action!.run()
+  await until(() => here.has('a'))
+  expect([...here.keys()]).toContain('a')
+})
+
+test('no answer at all is told as that, whatever became of it; the typeface can be saved, and the button asks the same again', async () => {
+  for (const heard of [true, false]) {
+    here = new Map([['a', 'Alba'], ['b', 'Brea']])
+    bin = []
+    await openProject('a')
+    const calls = cut('deleteProject', offline(), { heard: false, times: 2 }), first = api.deleteProject
+    if (heard) api.deleteProject = async (id, key) => { if (!made.has(key)) made.set(key, moveOut(id)); return first(id, key) }
+    await expect(soon(() => remove(alba))).rejects.toThrow('El laboratorio no ha confirmado que «Alba» esté en la papelera. Vuelve a intentarlo: si ya está, no se repite nada.')
+    expect(S.getState().project.id).toBe('a')
+    expect(await remove(alba)).toBe(true)
+    expect([last(), S.getState().project.id, new Set(calls.map((c) => c[1])).size, bin.length]).toEqual(['«Alba» está en la papelera.', 'b', 1, 1])
+    api.deleteProject = first
+  }
+})
+
+test('left without an answer, the list says later where it went, and does not blame another window', async () => {
+  api.deleteProject = async (id) => { if (here.has(id)) moveOut(id); throw offline() }
+  await remove(alba).catch(() => {})
+  await syncProjects()
+  expect([S.getState().project.id, last()]).toEqual(['b', '«Alba» está en la papelera.'])
+}, 15_000)
+
+test('once the list says it is here, the button is a new decision; one erased meanwhile takes nothing with it', async () => {
+  const del = api.deleteProject
+  api.deleteProject = async (id, key) => { if (!made.has(key)) await del(id, key); throw offline() }
+  await soon(() => remove(alba)).catch(() => {})
+  await api.untrash(bin[0].entry)
+  await syncProjects()
+  api.deleteProject = del
+  expect(await remove(alba)).toBe(true)
+  expect([here.has('a'), last()]).toEqual([false, '«Alba» está en la papelera.'])
+  for (const state of ['erased', 'left'] as const) {
+    here.set('b', 'Brea')
+    api.deleteProject = (async () => ({ ...entryOf('b', 'Brea'), rev: 1, state, already: true })) as never
+    S.setState({ toasts: [] })
+    await remove({ id: 'b', family: 'Brea' })
+    // no way back is offered
+    expect(S.getState().toasts.some((t) => t.action)).toBe(false)
+  }
+})
+
+test('a refusal, or an error of the lab itself, keeps its own words', async () => {
+  let calls = 0
+  api.deleteProject = async () => { calls++; throw no(409, { error: 'x' }, 'Hay un release en marcha.') }
+  await expect(remove(alba)).rejects.toThrow('Hay un release en marcha.')
+  expect(calls).toBe(1)
+  api.deleteProject = async () => { throw no(500, { error: 'EROFS' }, 'EROFS') }
+  let said = ''
+  await soon(() => removeAndTell([alba], { open: () => true, done: () => {}, close: () => {}, say: (x) => { said = x } }))
+  expect(said).toBe('No se pudo eliminar: EROFS')
+})
+
+test('brought back from another window before the answer came: it is not deleted again, and stays open', async () => {
+  const { puts } = outage(), del = api.deleteProject, go = later()
+  api.deleteProject = async (id, key) => { api.deleteProject = del; const gone = await del(id, key); await api.untrash((gone as TrashEntry).entry); await go.p; throw offline() }
+  const run = remove(alba)
+  await tick()
+  edit('MINE')
+  go.go()
+  expect(await run).toBe(true)
+  await until(() => !S.getState().dirty)
+  expect([last(), here.has('a'), S.getState().project.id, puts]).toEqual(['«Alba» está de vuelta.', true, 'a', ['a:MINE']])
+})
+
+test('drawn on while the lab is asked again, and it went to the trash: the work is in a snapshot', async () => {
+  const { out } = cutAndOut(), run = remove(alba)
+  await until(() => out.is)
+  edit('MINE')
+  // the autosave, and what an event would do
+  await saveNow()
+  await syncProjects()
+  out.is = false
+  expect(await run).toBe(true)
+  expect([copies('MINE'), S.getState().project.id, S.getState().toasts.map((t) => t.text)]).toEqual([['snap/a'], 'b', ['«Alba» está en la papelera.']])
+})
+
+test('while it is asked again, the list does not tell it as the deed of another window', async () => {
+  const del = api.deleteProject, go = later()
+  let calls = 0
+  api.deleteProject = async (id, key) => { if (++calls > 1) { await go.p; return del(id, key) } await del(id, key); throw offline() }
+  const run = remove(alba)
+  await until(() => calls === 2)
+  await syncProjects()
+  expect([S.getState().project.id, last()]).toEqual(['a', undefined])
+  go.go()
+  await run
+  expect(S.getState().toasts.map((t) => t.text)).toEqual(['«Alba» está en la papelera.'])
+})
+
+test('another typeface opened and drawn on meanwhile is left as it is, and saved', async () => {
+  const { out, puts } = cutAndOut(), run = remove(alba)
+  await until(() => out.is)
+  await switchProject('b')
+  edit('OTHER')
+  out.is = false
+  await run
+  expect([S.getState().project.id, S.getState().project.meta.designer, S.getState().dirty]).toEqual(['b', 'OTHER', true])
+  await saveNow()
+  expect(puts).toEqual(['b:OTHER'])
+})
+
+test('a delete that is refused in the end: what was drawn meanwhile is saved without waiting for another stroke', async () => {
+  const { puts } = outage(), go = later()
+  api.deleteProject = async () => { await go.p; throw no(409, null, 'Hay un release en marcha.') }
+  const run = remove(alba).catch(() => 'told')
+  await tick()
+  edit('MINE')
+  // nothing is saved of one on its way to the trash
+  await saveNow()
+  expect(puts).toEqual([])
+  go.go()
+  expect(await run).toBe('told')
+  await until(() => !S.getState().dirty)
+  expect([puts, S.getState().project.id, S.getState().dirty]).toEqual([['a:MINE'], 'a', false])
+})
+
+test('drawn on during a slow delete that arrives: also a snapshot; with no room for it, it stays on screen and is offered', async () => {
+  for (const room of [true, false]) {
+    here = new Map([['a', 'Alba'], ['b', 'Brea']])
+    bin = []
+    held.clear()
+    await openProject('a')
+    const go = later(), put = disk.put
+    api.deleteProject = async (id) => { await go.p; return moveOut(id) }
+    const run = remove(alba)
+    await tick()
+    edit('MINE')
+    if (!room) disk.put = async () => { throw new Error('full') }
+    go.go()
+    await run
+    disk.put = put
+    expect([copies('MINE'), S.getState().project.id, S.getState().unsaved?.why]).toEqual(room ? [['snap/a'], 'b', undefined] : [[], 'a', '«Alba» está en la papelera, y lo último que hiciste solo está aquí.'])
+  }
+})
+
+test('once the dialog is closed, what went wrong is a toast', async () => {
+  api.deleteProject = async () => { throw no(409, null, 'Hay un release en marcha.') }
+  for (const open of [true, false]) {
+    let said = ''
+    await removeAndTell([alba], { open: () => open, done: () => {}, close: () => {}, say: (x) => { said = x } })
+    expect([said, last()]).toEqual(open ? ['Hay un release en marcha.', undefined] : ['', 'Hay un release en marcha.'])
+  }
+})
+
+test('a restore whose answer is lost says the id it came back under, whoever else has its name', async () => {
+  for (const lost of losses()) {
+    here = new Map([['a', 'Alba'], ['b', 'Brea']])
+    // another window made a second «Cala», and this one has not heard
+    const [e] = bin = [entryOf('c', 'Cala')], calls = cut('untrash', lost)
+    here.set('c-9', 'Cala')
+    became.clear()
+    await restore(e, true)
+    expect([last(), S.getState().project.id, calls.length]).toEqual(['«Cala» está de vuelta.', 'c', 2])
+  }
+  const [f] = bin = [entryOf('b', 'Brea vieja')]
+  here.set('b-3', 'Brea vieja')
+  cut('untrash', offline())
+  await restore(f, false)
+  expect([last(), S.getState().toasts.at(-1)?.action?.label]).toEqual(['«Brea vieja» está de vuelta como b-2, porque otra tipografía usa b.', 'Abrir'])
+})
+
+test('a restore with no answer at all says so and offers to ask again; one erased meanwhile is no longer in the trash', async () => {
+  const [e] = bin = [entryOf('c', 'Cala')], untrash = api.untrash
+  api.untrash = async () => { throw offline() }
+  await soon(() => restore(e, true))
+  expect(last()).toBe('El laboratorio no ha confirmado que «Cala» esté de vuelta. Vuelve a intentarlo: si ya lo está, no se repite nada.')
+  api.untrash = untrash
+  const { label, run } = S.getState().toasts.at(-1)!.action!
+  run()
+  await until(() => S.getState().project.id === 'c')
+  expect([label, S.getState().project.id]).toEqual(['Reintentar', 'c'])
+  api.untrash = async () => { throw no(404, { data: { state: 'erased' } }) }
+  await restore(e, false)
+  expect(last()).toBe('«Cala» ya no está en la papelera.')
+})
+
 test('erasing takes what this browser kept: a new typeface with the same id begins with nothing', async () => {
   const old = S.getState().project
   await pinReference()
@@ -131,6 +388,30 @@ test('after a partial failure the dialog counts again; once closed, a toast says
   expect([left, done, last(), S.getState().toasts.at(-1)?.tone]).toEqual([[], 0, 'carpeta abierta', 'error'])
 })
 
+test('an erase whose answer is lost is asked again: already gone is done; with the lab out of reach the rest waits', async () => {
+  const [a, b] = bin = [entryOf('x', 'Equis'), entryOf('y', 'Ye')], calls = cut('erase', offline())
+  expect([await eraseAll([a]), calls.length]).toEqual([{ left: [], says: [] }, 2])
+  const tried: string[] = []
+  api.erase = async (entry) => { tried.push(entry); throw offline() }
+  const out = await soon(() => eraseAll([b, a]))
+  expect([out, [...new Set(tried)]]).toEqual([{ left: [b, a], says: ['El laboratorio no ha confirmado que «Ye» se haya eliminado. Vuelve a intentarlo: si ya lo está, no se repite nada.'] }, [b.entry]])
+})
+
+test('a lab that answers an error every time is told with its reason, and the others are asked too', async () => {
+  const [a, b, c] = bin = [entryOf('x', 'Equis'), entryOf('y', 'Ye'), entryOf('z', 'Zeta')], erase = api.erase, tried: string[] = []
+  api.erase = async (entry) => { tried.push(entry); if (entry === c.entry) return erase(entry); throw no(500, { error: 'EROFS' }, 'EROFS: read-only file system') }
+  const out = await soon(() => eraseAll([a, b, c]))
+  expect(out).toEqual({ left: [a, b], says: ['No se pudo eliminar «Equis»: EROFS: read-only file system', 'No se pudo eliminar «Ye»: EROFS: read-only file system'] })
+  expect([...new Set(tried)]).toEqual([a.entry, b.entry, c.entry])
+})
+
+test('one brought back from another window is not told as erased, and keeps its copies', async () => {
+  const [a] = bin = [entryOf('x', 'Equis')]
+  held.set('snap/x/s1', 'x')
+  await api.untrash(a.entry)
+  expect([await eraseAll([a]), last(), here.has('x'), held.has('snap/x/s1')]).toEqual([{ left: [], says: [] }, '«Equis» ya no está en la papelera.', true, true])
+})
+
 test('the trash offers only to erase what cannot come back; the dialogs promise what is so', () => {
   const page = drawn({ open: true, entries: [{ ...entryOf('x', 'Equis'), state: 'left' }] })
   expect([page.includes('Ya no se puede recuperar: quedan archivos suyos en el disco.'), page.includes('Eliminar para siempre…'), / Recuperar /.test(page)]).toEqual([true, true, false])
```

They fail on L3b. `unanswered` and `removeAndTell` do not exist there; for that run they were added, the second with the body that the button has in L3b. Server: 13 fail, 20 pass; the fourth, `with its id taken…`, fails only because the test before it stops halfway. Web: 15 fail, 13 pass.

```
(fail) delete moves everything to the bin, and restore brings it back the same
(fail) with its id taken it comes back under a free one, and everything inside knows
(fail) erasing takes one entry off the disk for good, and what an earlier try left behind; the others stay
(fail) files that cannot be removed are told and stay in the list, to be erased and not restored, and hold no id
(fail) asked again, because the answer never came > a delete says where it went, also after a restart and with a newcomer of the same name
(fail) asked again, because the answer never came > a delete never takes the one that has the id by then: brought back from another window, or a newcomer after an erase
(fail) asked again, because the answer never came > a restore says the id it came back under, also another one and after a restart, and says it only once to the others
(fail) asked again, because the answer never came > brought back and deleted again: the old request undoes nothing, and erases nothing
(fail) asked again, because the answer never came > an erase says it is erased, and a restore of it that there is nothing left; an entry nobody knows is just not found
(fail) asked again, because the answer never came > stopped between the note and the move, nothing has happened: the same request does it
(fail) asked again, because the answer never came > stopped right after the move, all of it has happened: the same request says so
(fail) asked again, because the answer never came > the notes stay in the bin, are nobody's entry nor id, and go after a month; those of an entry still there do not
(fail) asked again, because the answer never came > a bin that takes no note still deletes, restores and erases
(fail) a delete whose answer is lost is asked again, and told as any other: it is in the trash, with its way back
(fail) no answer at all is told as that, whatever became of it; the typeface can be saved, and the button asks the same again
(fail) left without an answer, the list says later where it went, and does not blame another window
(fail) once the list says it is here, the button is a new decision; one erased meanwhile takes nothing with it
(fail) brought back from another window before the answer came: it is not deleted again, and stays open
(fail) drawn on while the lab is asked again, and it went to the trash: the work is in a snapshot
(fail) while it is asked again, the list does not tell it as the deed of another window
(fail) another typeface opened and drawn on meanwhile is left as it is, and saved
(fail) a delete that is refused in the end: what was drawn meanwhile is saved without waiting for another stroke
(fail) drawn on during a slow delete that arrives: also a snapshot; with no room for it, it stays on screen and is offered
(fail) once the dialog is closed, what went wrong is a toast
(fail) a restore whose answer is lost says the id it came back under, whoever else has its name
(fail) a restore with no answer at all says so and offers to ask again; one erased meanwhile is no longer in the trash
(fail) an erase whose answer is lost is asked again: already gone is done; with the lab out of reach the rest waits
(fail) one brought back from another window is not told as erased, and keeps its copies
```

**The change.**

```diff
--- a/apps/server/src/app.ts
+++ b/apps/server/src/app.ts
@@ -139,10 +139,12 @@ export const createApp = (lab: Lab & { agents: Agents }, opts: { readOnly?: bool
     return c.json(await store.link(c.req.param('id'), other))
   })
 
-  /** To the bin (projects/_papelera), whole. For the designer: no agent tool reaches it. */
+  /** To the bin (projects/_papelera), whole. For the designer: no agent tool reaches it. `key`: made by whoever asks, the same when the same question is sent again. */
   app.delete('/api/projects/:id', async (c) => {
-    const gone = await store.remove(c.req.param('id'))
-    for (const run of lab.agents.list()) if (run.projectId === gone.id && run.status === 'running') lab.agents.stop(run.id)
+    const { key } = await body<{ key?: unknown }>(c)
+    if (key !== undefined && (typeof key !== 'string' || !key || key.length > 80)) throw badRequest('key: a short text')
+    const gone = await store.remove(c.req.param('id'), key)
+    if (!gone.already) for (const run of lab.agents.list()) if (run.projectId === gone.id && run.status === 'running') lab.agents.stop(run.id)
     return c.json(gone)
   })
   /** Pieces of other projects that use its letters: they stay without them if it goes. */
--- a/apps/server/src/store.ts
+++ b/apps/server/src/store.ts
@@ -5,7 +5,7 @@ import type { Bus } from './events'
 import { HttpError, notFound } from './errors'
 import { checkProject } from './gate'
 import { applyPatch, redraws, type Proposal, type ProposalPatch } from './patch'
-import { pairAt, trashOf, type Half, type Pair } from './trash'
+import { pairAt, trashOf, type Deleted, type Half, type Pair } from './trash'
 
 export type HistoryEntry = { rev: number; author: string; message: string; at: string }
 export type Snapshot = HistoryEntry & { project: Project }
@@ -128,8 +128,13 @@ export const createStore = (root: string, bus?: Bus) => {
     return { upright: upright.id, italic: italic.id }
   })))
 
-  /** Move a project to the bin, whole. Never erases. */
-  const remove = (id: string) => withLock(' create', async () => {
+  /**
+   * Move a project to the bin, whole. Never erases.
+   * Safe to ask again: with the same `key` it says how the first call ended, whoever has the id now; of an id that is not in the lab, its newest entry.
+   */
+  const remove = (id: string, key?: string): Promise<Deleted> => withLock(' create', async () => {
+    const absent = !validId(id) || !(await Bun.file(projectFile(id)).exists()), before = validId(id) && (await trash.asked(id, key, absent))
+    if (before) return before
     await get(id)
     for (let jobs = busy.get(id); jobs; jobs = busy.get(id)) {
       if ([...jobs].some((j) => j.long)) throw new HttpError(409, 'Hay un release o una revisión de QA en marcha en este proyecto. Espera a que termine y bórralo después.')
@@ -138,7 +143,7 @@ export const createStore = (root: string, bus?: Bus) => {
     // nothing awaits between the last check and this: no write can slip in
     leaving.add(id)
     try {
-      const gone = await trash.put(id)
+      const gone = await trash.put(id, key)
       bus?.emit('project:deleted', gone)
       return gone
     } finally {
@@ -147,9 +152,10 @@ export const createStore = (root: string, bus?: Bus) => {
   })
   /** One at a time with the restores: an entry either comes back or goes. */
   const erase = (entry: string) => withLock(' create', () => trash.erase(entry))
-  /** Bring a project back under its own id; under a free one when a project has it, which happened before the bin held them. */
-  const recover = (entry: string) => withLock(' create', async () => {
+  /** Bring a project back under its own id; under a free one when a project has it, which happened before the bin held them. Asked again, it only says the id. */
+  const recover = (entry: string): Promise<Project | { id: string; already: true }> => withLock(' create', async () => {
     const back = await trash.take(entry, (id) => freeId(id, true))
+    if (back.already) return back
     bus?.emit('project:restored', { entry, id: back.id, family: back.family, rev: back.rev })
     return get(back.id)
   })
--- a/apps/server/src/trash.ts
+++ b/apps/server/src/trash.ts
@@ -1,7 +1,7 @@
-import { mkdir, readdir, readFile, rename, rm } from 'node:fs/promises'
+import { mkdir, readdir, readFile, rename, rm, stat } from 'node:fs/promises'
 import { join } from 'node:path'
 import type { Project } from '@lab/engine'
-import { HttpError, notFound } from './errors'
+import { HttpError } from './errors'
 import { checkProject } from './gate'
 
 /** Deleted projects, whole, beside the others: no project id starts with an underscore. */
@@ -20,6 +20,21 @@ export const pairAt = async (dir: string): Promise<Pair | null> => {
  */
 export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair; state?: 'unread' | 'left'; from?: { rev: number; at: string } }
 
+/** `already`: an earlier call did it, and this one only says how it ended. */
+export type Already = { already?: true }
+/** What a delete answers: the entry it is in; or, asked again after it left the bin, what became of it (`as`: the id it is back under). */
+export type Deleted = (TrashEntry & Already) | { entry: string; id: string; state: 'restored'; as: string; already: true } | Erased
+export type Erased = { entry: string; id: string; state: 'erased'; already: true }
+
+/**
+ * What an entry leaves beside it, so that a request whose answer was lost can be sent again: the key of the delete that made it, and how it left the bin.
+ * It is a note of the bin, not of the typeface: it goes nowhere with it. It is written before the folder moves, and while the folder is here the folder is what counts.
+ */
+type Note = { key?: string; became?: { state: 'restored'; id: string } | { state: 'erased' }; at: string }
+const NOTE = '.note.json'
+/** Longer than any window stays open with a question unanswered. */
+const NOTE_MS = 30 * 86_400_000
+
 /** On its way out: no longer an entry, only files. */
 const GOING = '.borrando'
 const ENTRY = /^([a-z0-9][a-z0-9_-]{0,63})--(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/
@@ -117,19 +132,79 @@ export const trashOf = (root: string) => {
     const there = readEntry(entry) ? await names() : [], folder = [entry, `${entry}${GOING}`].find((f) => there.includes(f))
     return folder ? look(folder) : null
   }
+  // ---- notes ----
+  const noteAt = async (entry: string): Promise<Note | null> => { const n = await jsonAt(join(bin, `${entry}${NOTE}`)); return typeof n?.at === 'string' ? n : null }
+  /** The deed goes on without it: only a repeated request would miss it. */
+  const note = async (entry: string, what: Omit<Note, 'at'>) => {
+    const file = join(bin, `${entry}${NOTE}`)
+    try {
+      await Bun.write(`${file}.tmp`, JSON.stringify({ ...(await noteAt(entry)), ...what, at: new Date().toISOString() } satisfies Note))
+      await rename(`${file}.tmp`, file)
+    } catch (e) {
+      console.warn(`[font-lab] trash: no note of ${entry}: ${e instanceof Error ? e.message : e}`)
+    }
+  }
+  /** Notes of entries long gone. */
+  const tidy = async () => {
+    const all = await names()
+    for (const f of all) {
+      const entry = f.endsWith(NOTE) && f.slice(0, -NOTE.length)
+      if (!entry || !readEntry(entry) || all.includes(entry) || all.includes(`${entry}${GOING}`)) continue
+      const old = await stat(join(bin, f)).then((s) => Date.now() - s.mtimeMs > NOTE_MS, () => false)
+      if (old) await rm(join(bin, f), { force: true }).catch(() => {})
+    }
+  }
+  /**
+   * Where the typeface that went in as `entry` is now; null when nothing here knows.
+   * One that came back and was deleted again is followed: once back under an id, the next entry of that id is the same typeface, because nobody else can have the id meanwhile.
+   */
+  const trace = async (entry: string): Promise<TrashEntry | Exclude<Deleted, TrashEntry> | null> => {
+    const here = await find(entry)
+    if (here) return here
+    const n = readEntry(entry) && (await noteAt(entry)), { id } = readEntry(entry) ?? { id: '' }
+    if (!n || !n.became) return null
+    if (n.became.state === 'erased') return { entry, id, state: 'erased', already: true }
+    const as = n.became.id, later = new Set((await names()).map((f) => f.replace(/\..*$/, '')).filter((e) => e !== entry && readEntry(e)?.id === as && readEntry(e)!.deletedAt >= n.at))
+    for (const e of [...later].sort()) {
+      const then = await trace(e)
+      if (then) return then
+    }
+    return { entry, id, state: 'restored', as, already: true }
+  }
+  /** What became of a delete asked before: the one with this key, or, for an id nobody has in the lab, its newest entry. */
+  const asked = async (id: string, key: string | undefined, absent: boolean): Promise<Deleted | null> => {
+    const all = await names(), of = (end: string) => all.flatMap((f) => (f.endsWith(end) && readEntry(f.slice(0, f.length - end.length))?.id === id ? f.slice(0, f.length - end.length) : [])).sort().reverse()
+    const newest = absent ? of('')[0] : undefined
+    let was: Awaited<ReturnType<typeof trace>> = null
+    // a try cut short leaves a note with the key and no entry: the one that did it is another
+    if (key) for (const e of of(NOTE)) if (!was && (await noteAt(e))?.key === key) was = await trace(e)
+    was ??= newest ? await look(newest) : null
+    return was && { ...was, already: true }
+  }
+  /** Not in the bin: with what became of it, when that is known. */
+  const gone = (entry: string, now: Awaited<ReturnType<typeof trace>>) => new HttpError(404, `trash entry "${entry}" not found`, now ? { data: { state: now.state ?? 'trashed', ...(now.entry !== entry && { entry: now.entry }), ...('as' in now && { id: now.as }) } } : {})
+
   const list = async () => (await Promise.all((await names()).map(look))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
   /** The ids waiting here for their typeface to come back. From the folder names alone: no file is opened, and what cannot be read keeps its id. */
   const ids = async () => new Set((await names()).flatMap((entry) => readEntry(entry)?.id ?? []))
-  const put = async (id: string): Promise<TrashEntry> => {
+  const put = async (id: string, key?: string): Promise<TrashEntry> => {
     const entry = entryName(id, new Date())
     await mkdir(bin, { recursive: true })
+    if (key) await note(entry, { key })
     await move(join(root, id), join(bin, entry))
+    await tidy()
     return (await look(entry))!
   }
-  /** `free` finds the id it comes back with. */
-  const take = async (entry: string, free: (id: string) => Promise<string>) => {
+  /** `free` finds the id it comes back with. Asked again, it only says the one it got. */
+  const take = async (entry: string, free: (id: string) => Promise<string>): Promise<{ id: string; family: string; rev: number; already?: undefined } | { id: string; already: true }> => {
     const e = await find(entry)
-    if (!e || e.state === 'left') throw notFound(`trash entry "${entry}"`)
+    if (!e || e.state === 'left') {
+      const now = e ?? (await trace(entry))
+      if (now && 'as' in now) return { id: now.as, already: true }
+      // it did come back, and was deleted again since: that is another decision, and this request does not undo it
+      if (now && now.entry !== entry && 'family' in now && now.state !== 'left') throw new HttpError(409, `«${now.family}» ya volvió, y después se eliminó otra vez. Está en la papelera.`, { data: { state: 'trashed', entry: now.entry } })
+      throw gone(entry, now)
+    }
     if (e.state) {
       const save = await lastSave(join(bin, entry))
       if (!save) throw new HttpError(409, `No se puede recuperar «${e.family}»: no se pueden leer ni su archivo ni su historial. Sigue en la papelera, sin cambios.`, { data: { state: e.state } })
@@ -137,18 +212,28 @@ export const trashOf = (root: string) => {
     }
     const id = await free(e.id), from = join(bin, entry), inside: string = checkProject(await jsonAt(join(from, 'project.json')), 'not restored').id
     if (id !== e.id || id !== inside) await relabel(from, [e.id, inside], id)
+    await note(entry, { became: { state: 'restored', id } })
     await move(from, join(root, id))
-    return { ...e, id }
+    await tidy()
+    return { id, family: e.family, rev: e.rev }
   }
   /** For good. Out of the way of a restore in one step, so nothing half erased comes back. What cannot be removed stays in the list as `left`, is told, and goes when asked again or with the next one erased. */
-  const erase = async (entry: string): Promise<TrashEntry> => {
+  const erase = async (entry: string): Promise<TrashEntry | Erased> => {
     const e = await find(entry), going = `${entry}${GOING}`
-    if (!e) throw notFound(`trash entry "${entry}"`)
+    if (!e) {
+      const now = await trace(entry)
+      if (now?.entry === entry && now.state === 'erased') return { entry, id: now.id, state: 'erased', already: true }
+      throw gone(entry, now)
+    }
     if (e.state !== 'left') await move(join(bin, entry), join(bin, going))
     let left = false
-    for (const f of await names()) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => { left ||= f === going })
+    for (const f of await names()) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) {
+      await note(f.slice(0, -GOING.length), { became: { state: 'erased' } })
+      await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => { left ||= f === going })
+    }
+    await tidy()
     if (left) throw new HttpError(409, `«${e.family}» ya no se puede recuperar, pero parte de sus archivos sigue en el disco. Puede que otro programa los tenga abiertos: ciérralo y vuelve a intentarlo desde la papelera.`, { data: { state: 'left' } })
     return e
   }
-  return { list, ids, put, take, erase }
+  return { list, ids, asked, put, take, erase }
 }
--- a/apps/web/src/components/Trash.tsx
+++ b/apps/web/src/components/Trash.tsx
@@ -1,10 +1,10 @@
 import { dropCopies, dropReferences } from '../lib/copies'
 import { useEffect, useRef, useState, type ReactNode } from 'react'
 import { create } from 'zustand'
-import { api, ApiError, comesBack, dataOf, type TrashEntry, type Use } from '../lib/api'
+import { api, ApiError, comesBack, dataOf, type Deleted, type TrashEntry, type Use } from '../lib/api'
 import { forgetOpened } from '../lib/judge'
 import { leavePiece, switchProject } from '../lib/lettering'
-import { forget, keep, openAnother, settle, syncProjects } from '../lib/persistence'
+import { asking, forget, insist, keep, leaveGone, saveAgain, settle, syncProjects, transient, unanswered } from '../lib/persistence'
 import { mateOf, titleOf } from '../lib/pair'
 import { useStore } from '../lib/store'
 
@@ -16,49 +16,96 @@ export const openTrash = () => (useTrash.setState({ open: true }), void loadTras
 export const loadTrash = () => api.trash().then((entries) => useTrash.setState({ entries }), () => {})
 
 const { toast } = useStore.getState(), why = (e: unknown) => (e instanceof Error ? e.message : String(e))
+/** The lab gave no answer, however many times it was asked. Its message is the whole of what there is to say. */
+class Unanswered extends Error {}
 /** A 409 already says in plain Spanish what is in the way. */
-const failure = (what: string, e: unknown) => (e instanceof ApiError && e.status === 409 ? e.message : `${what}: ${why(e)}`)
+const failure = (what: string, e: unknown) => (e instanceof Unanswered || (e instanceof ApiError && e.status === 409) ? e.message : `${what}: ${why(e)}`)
+const missing = (e: unknown) => e instanceof ApiError && e.status === 404
+/** No word from the lab itself: nothing came, or the error of whoever stands in between. An error of its own comes with a reason, and stands as it is. */
+const silent = (e: unknown) => transient(e) && !(e instanceof ApiError && (e.body as { error?: unknown } | null)?.error)
+const isOpen = (id: string) => useStore.getState().project.id === id
 
 const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
 
+const noLonger = (family: string) => `«${family}» ya no está en la papelera.`
+
 export const restore = async (gone: TrashEntry, reopen: boolean) => {
   const { entry } = gone, family = titleOf(gone)
   try {
-    const { id } = await api.untrash(entry)
+    const { id } = await insist(() => api.untrash(entry))
     keep(id)
     await Promise.all([syncProjects(), loadTrash()])
     if (reopen) await switchProject(id)
-    const here = useStore.getState().project.id === id
+    const here = isOpen(id)
     if (here) useTrash.setState({ open: false })
     const back = id === gone.id ? `«${family}» está de vuelta.` : `«${family}» está de vuelta como ${id}, porque otra tipografía usa ${gone.id}.`
     toast({ text: gone.from ? `${back} Su archivo no se podía leer: vuelve como estaba en la revisión ${gone.from.rev}, del ${day(gone.from.at)}.` : back, ...(!here && { action: { label: 'Abrir', run: () => void switchProject(id) } }) })
   } catch (e) {
     void loadTrash()
-    if (e instanceof ApiError && e.status === 404) return toast({ text: `«${family}» ya no está en la papelera.` })
+    if (missing(e)) return toast({ text: noLonger(family) })
+    if (silent(e)) return toast({ text: `El laboratorio no ha confirmado que «${family}» esté de vuelta. Vuelve a intentarlo: si ya lo está, no se repite nada.`, tone: 'error', action: { label: 'Reintentar', run: () => void restore(gone, reopen) } })
     toast({ text: failure(`No se pudo recuperar «${family}»`, e), tone: 'error' })
   }
 }
 
+/** How the delete of a typeface ended; undefined when it was not in the lab, nor known to the trash. */
+const sendToTrash = async ({ id, family }: Family): Promise<Deleted | undefined> => {
+  const key = unanswered.get(id) ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
+  unanswered.set(id, key)
+  try {
+    // nothing says it is gone: what is done meanwhile is kept and saved as always
+    return await insist(() => api.deleteProject(id, key), () => { keep(id); asking.add(id) })
+  } catch (e) {
+    keep(id)
+    if (silent(e)) throw new Unanswered(`El laboratorio no ha confirmado que «${family}» esté en la papelera. Vuelve a intentarlo: si ya está, no se repite nada.`)
+    unanswered.delete(id)
+    if (missing(e)) return undefined
+    throw e
+  } finally {
+    asking.delete(id)
+  }
+}
+
 /** To the trash, with what was not saved yet. False when an unsaved piece asks to stay. */
 export const remove = async ({ id, family }: Family) => {
-  const here = useStore.getState().project.id === id
-  if (here && !(await leavePiece())) return false
-  if (here && (await settle()) === 'lost') return false
+  if (isOpen(id) && !(await leavePiece())) return false
+  if (isOpen(id) && (await settle()) === 'lost') return false
   forget(id)
-  try {
-    const gone = await api.deleteProject(id)
-    dropReferences(id)
-    if (here) await openAnother(id)
-    await Promise.all([syncProjects(), loadTrash()])
-    toast({ text: `«${family}» está en la papelera.`, action: { label: 'Deshacer', run: () => void restore(gone, here) } })
-  } catch (e) {
+  const gone = await sendToTrash({ id, family }).catch((e) => { saveAgain(id); throw e })
+  unanswered.delete(id)
+  if (!gone || gone.state === 'restored' || gone.state === 'erased' || gone.state === 'left') {
+    // someone else took it from there: back to the lab, or off the disk
     keep(id)
-    // someone else deleted it first
-    if (!(e instanceof ApiError && e.status === 404)) throw e
-    await syncProjects()
+    await Promise.all([syncProjects(), loadTrash()])
+    saveAgain(id)
+    if (gone?.state === 'restored') toast({ text: `«${family}» está de vuelta.` })
+    return true
   }
+  // the dialog may have been closed meanwhile, the typeface drawn on, or another one opened
+  const here = isOpen(id)
+  const freed = !here || (await leaveGone(id, `«${family}» está en la papelera, y lo último que hiciste solo está aquí.`))
+  forget(id)
+  dropReferences(id)
+  await Promise.all([syncProjects(), loadTrash()])
+  // still on screen, with the notice that offers a copy
+  if (!freed) return true
+  toast({ text: `«${family}» está en la papelera.`, action: { label: 'Deshacer', run: () => void restore(gone, here) } })
   return true
 }
+/** The red button of the dialog: one after another, and what went wrong is told there, or in a toast once it is closed. */
+export const removeAndTell = async (going: Family[], dialog: { open: () => boolean; done: (id: string) => void; close: () => void; say: (text: string) => void }) => {
+  try {
+    for (const g of going) {
+      if (!(await remove(g))) break
+      dialog.done(g.id)
+    }
+    dialog.close()
+  } catch (e) {
+    const says = failure('No se pudo eliminar', e)
+    if (dialog.open()) dialog.say(says)
+    else toast({ text: says, tone: 'error' })
+  }
+}
 
 export const Sheet = ({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: (close: () => void) => ReactNode }) => {
   const ref = useRef<HTMLDialogElement>(null), close = () => ref.current?.close()
@@ -83,7 +130,8 @@ const Uses = ({ uses, forGood }: { uses: Use[]; forGood?: boolean }) => (
 const BOTH = '*'
 
 const Ask = ({ family }: { family: Family }) => {
-  const [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
+  const [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), open = useRef(true)
+  useEffect(() => { open.current = true; return () => { open.current = false } }, [])
   const projects = useStore((s) => s.projects), [picked, setPicked] = useState(family.both ? BOTH : family.id), [done, setDone] = useState<string[]>([])
   // as it was when asked: with one half gone the question is still about the same family
   const [halves] = useState(() => { const mate = mateOf(projects, family.id), own = projects.find((p) => p.id === family.id); return mate && own ? (own.pair!.half === 'italic' ? [mate, own] : [own, mate]) : null })
@@ -100,16 +148,8 @@ const Ask = ({ family }: { family: Family }) => {
   const run = async (close: () => void) => {
     setBusy(true)
     setError('')
-    try {
-      for (const g of going) {
-        if (!(await remove(g))) break
-        setDone((ids) => [...ids, g.id])
-      }
-      close()
-    } catch (e) {
-      setError(failure('No se pudo eliminar', e))
-      setBusy(false)
-    }
+    await removeAndTell(going, { open: () => open.current, done: (id) => setDone((ids) => [...ids, id]), close, say: setError })
+    setBusy(false)
   }
   return (
     <Sheet title="Eliminar tipografía" onClose={() => useTrash.setState({ asking: null })}>
@@ -144,12 +184,28 @@ const clear = async (ids: string[]) => {
 /** Off the disk, one after another: what is left to ask about again, and why. */
 export const eraseAll = async (gone: TrashEntry[]): Promise<{ left: TrashEntry[]; says: string[] }> => {
   const left: TrashEntry[] = [], says: string[] = [], out: string[] = []
-  for (const e of gone) {
+  // the wait for a lab that restarts is worth it once
+  let waited = false
+  for (const [i, e] of gone.entries()) {
+    const off = () => useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
     try {
-      await api.erase(e.entry).catch((x) => { if (!(x instanceof ApiError && x.status === 404)) throw x })
+      await (waited ? api.erase(e.entry) : insist(() => api.erase(e.entry), () => { waited = true }))
       out.push(e.id)
-      useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
+      off()
     } catch (x) {
+      if (missing(x)) {
+        // brought back from somewhere else, perhaps deleted again since: that one is not touched
+        if (dataOf(x)?.state === 'restored' || dataOf(x)?.state === 'trashed') toast({ text: noLonger(titleOf(e)) })
+        else out.push(e.id)
+        off()
+        continue
+      }
+      if (silent(x)) {
+        // the others are not asked
+        says.push(`El laboratorio no ha confirmado que «${titleOf(e)}» se haya eliminado. Vuelve a intentarlo: si ya lo está, no se repite nada.`)
+        left.push(...gone.slice(i))
+        break
+      }
       // it cannot come back, though files of it are left
       const rest = dataOf(x)?.state === 'left'
       if (rest) out.push(e.id)
--- a/apps/web/src/lib/api.ts
+++ b/apps/web/src/lib/api.ts
@@ -125,6 +125,8 @@ const normSummary = (x: Record<string, unknown>): ProjectSummary => ({
 /** A piece of another project that uses a typeface's letters. */
 export type Use = { project: string; family: string; name: string }
 export type TrashEntry = { entry: string; id: string; family: string; deletedAt: string; pair?: Pair; /** `unread`: its file cannot be read, and `from` is the save it would come back from, if there is one. `left`: only files, to be erased */ state?: 'unread' | 'left'; from?: { rev: number; at: string } }
+/** `already`: an earlier call did it, and this one says how it ended. A delete asked again may find it gone from the trash: back in the lab (`as` its id), or erased. */
+export type Deleted = (TrashEntry & { already?: true }) | { entry: string; id: string; state: 'restored'; as: string; already: true } | { entry: string; id: string; state: 'erased'; already: true }
 /** Whether a restore can bring it back. */
 export const comesBack = (e: TrashEntry) => !e.state || !!e.from
 /** What a refusal says beside its sentence. */
@@ -144,14 +146,15 @@ export const api = {
   createItalic: (id: string) => req<Project>(`/api/projects/${encodeURIComponent(id)}/italic`, { method: 'POST', json: {} }),
   pair: (id: string, other: string) => req<{ upright: string; italic: string }>(`/api/projects/${encodeURIComponent(id)}/pair`, { method: 'POST', json: { with: other } }),
   getProject: async (id: string) => pick<Project>(await req(`/api/projects/${encodeURIComponent(id)}`), 'project'),
-  /** Moves it to the trash; the answer names the entry that brings it back. */
-  deleteProject: (id: string) => req<TrashEntry>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE', json: {} }),
+  /** Moves it to the trash; the answer names the entry that brings it back. Sent again with the same `key`, it only says how the first one ended. */
+  deleteProject: (id: string, key: string) => req<Deleted>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE', json: { key } }),
   projectUses: async (id: string) => (await req<{ usedBy: Use[] }>(`/api/projects/${encodeURIComponent(id)}/uses`)).usedBy,
   trash: () => req<TrashEntry[]>('/api/trash'),
   trashUses: async (entry: string) => (await req<{ usedBy: Use[] }>(`/api/trash/${encodeURIComponent(entry)}/uses`)).usedBy,
-  /** Out of the trash and off the disk: nothing brings it back. */
-  erase: (entry: string) => req<TrashEntry>(`/api/trash/${encodeURIComponent(entry)}`, { method: 'DELETE', json: {} }),
-  untrash: (entry: string) => req<Project>(`/api/trash/${encodeURIComponent(entry)}/restore`, { method: 'POST', json: {} }),
+  /** Out of the trash and off the disk: nothing brings it back. Safe to send again. */
+  erase: (entry: string) => req<{ id: string; already?: true }>(`/api/trash/${encodeURIComponent(entry)}`, { method: 'DELETE', json: {} }),
+  /** Safe to send again: it says the id it came back under. */
+  untrash: (entry: string) => req<{ id: string; already?: true }>(`/api/trash/${encodeURIComponent(entry)}/restore`, { method: 'POST', json: {} }),
   /** Returns the new rev. 409 → ApiError with the server copy in body (when provided). */
   putProject: async (project: Project, message: string) => {
     const body = await req<unknown>(`/api/projects/${encodeURIComponent(project.id)}`, { method: 'PUT', json: { project, author: 'designer', message } })
--- a/apps/web/src/lib/persistence.ts
+++ b/apps/web/src/lib/persistence.ts
@@ -37,6 +37,10 @@ export const forget = (id: string) => {
   if (ls.get('fontlab:lastProject', '') === id) ls.drop('fontlab:lastProject')
 }
 export const keep = (id: string) => void gone.delete(id)
+/** A delete of theirs is being asked again, after an answer that never came: whoever asks tells how it ended, not `syncProjects`. */
+export const asking = new Set<string>()
+/** The keys of the deletes sent from this window that nobody has answered, by id: asked again, it is the same question. */
+export const unanswered = new Map<string, string>()
 
 const adopt = (p: Project) => {
   const project = sanitize(p)
@@ -95,7 +99,7 @@ const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
 /** The dev server restarts on every source change (bun --watch): wait a restart out before falling back to local. */
 const GRACE_MS = 8000
 /** Only a restart is worth waiting for: no response, or the dev proxy's 5xx. A 403 or 409 is an answer. */
-const transient = (err: unknown) => !(err instanceof ApiError) || err.status >= 500
+export const transient = (err: unknown) => !(err instanceof ApiError) || err.status >= 500
 const retrying = async <T>(run: () => Promise<T>): Promise<T> => {
   const until = Date.now() + GRACE_MS
   for (let wait = 300; ; wait = Math.min(wait * 1.6, 2000)) {
@@ -108,10 +112,13 @@ const retrying = async <T>(run: () => Promise<T>): Promise<T> => {
   }
 }
 
+/** For what is safe to send again: when no answer comes, the same request goes out until one does, or for as long as a restart takes. `lost` runs before the second. */
+export const insist = <T>(run: () => Promise<T>, lost?: () => void): Promise<T> => run().catch((e) => { if (!transient(e)) throw e; lost?.(); return retrying(run) })
+
 export const openProject = async (id: string) => {
   const p = await api.getProject(id)
-  // an edit made while it was loading
-  if (S.getState().dirty && !isGone(S.getState().project.id) && (await settle()) === 'lost') return false
+  // an edit made while it was loading, also on one that is in the trash
+  if (S.getState().dirty && (await (isGone(S.getState().project.id) ? stash('Antes de eliminarse') : settle())) === 'lost') return false
   adopt(p)
   void recover(id)
   await loadProposals(id)
@@ -301,27 +308,40 @@ export const openAnother = async (id: string) => {
   await (next ? openProject(next.id).catch(boot) : emptyLab())
 }
 
+/** The open typeface is in the trash: what was not saved goes to a snapshot, and another opens. False, saying `lost`, when it could not be kept: it stays on screen. */
+export const leaveGone = async (id: string, lost: string) => {
+  letGo()
+  // drawn while the copy was being written: that too
+  while (S.getState().project.id === id && S.getState().dirty && S.getState().project !== stashed) {
+    if ((await stash('Antes de eliminarse')) === 'lost') return S.setState({ unsaved: { why: lost, letters: [], kept: false, gone: true } }), false
+    letGo()
+  }
+  if (S.getState().project.id !== id) return true
+  forget(id)
+  await openAnother(id)
+  return true
+}
+/** The open typeface stays after all: what was done while nobody knew is saved. */
+export const saveAgain = (id: string) => { if (S.getState().project.id === id && S.getState().dirty) void (backUp(), saveNow()) }
+
 /** The list again, after typefaces came or went elsewhere. The open one may be among them. */
 export const syncProjects = async () => {
   const list = await api.listProjects().catch(() => null)
   if (!list) return
   forgetFontsBut(list)
   S.setState({ projects: list })
+  // seen here again, or still: to delete it is a new decision
+  for (const p of list) if (!asking.has(p.id)) unanswered.delete(p.id)
   const { id, meta } = S.getState().project
-  if (gone.has(id) || list.some((p) => p.id === id)) return
+  if (gone.has(id) || asking.has(id) || list.some((p) => p.id === id)) return
   if (id === 'local') return void (list[0] && (await openProject(list[0].id)))
   // the list may be older than a typeface just created: only a 404 says it is gone
   const lost = await api.getProject(id).then(() => false, (e) => e instanceof ApiError && e.status === 404)
-  if (!lost || gone.has(id) || S.getState().project.id !== id) return
-  letGo()
-  if (S.getState().dirty && (await stash('Antes de eliminarse')) === 'lost') {
-    S.setState({ unsaved: { why: `«${meta.family}» se eliminó desde otra ventana, y lo último que hiciste solo está aquí.`, letters: [], kept: false, gone: true } })
-    return
-  }
-  forget(id)
+  if (!lost || gone.has(id) || asking.has(id) || S.getState().project.id !== id) return
+  const mine = unanswered.delete(id)
+  if (!(await leaveGone(id, mine ? `«${meta.family}» está en la papelera, y lo último que hiciste solo está aquí.` : `«${meta.family}» se eliminó desde otra ventana, y lo último que hiciste solo está aquí.`))) return
   dropReferences(id)
-  await openAnother(id)
-  S.getState().toast({ text: `«${meta.family}» se eliminó desde otra ventana. Está en la papelera.` })
+  S.getState().toast({ text: mine ? `«${meta.family}» está en la papelera.` : `«${meta.family}» se eliminó desde otra ventana. Está en la papelera.` })
 }
 
 export const resolveConflict = async (choice: 'mine' | 'theirs') => {
--- a/scripts/copy-audit/lib/rules.ts
+++ b/scripts/copy-audit/lib/rules.ts
@@ -151,6 +151,8 @@ const OWN: Rule[] = [
   [/./, skip('markup'), /lettering\/src\/render\.ts$/, /<\/defs>|<fe\w+ /],
   [/^var:name$/, skip('glyph-data'), /osario\/library\.ts$/],
   [/^returned < var:(failure|paramsProblem)$/, text('error'), /web\/src\/components\/Trash\.tsx$|engine\/src\/problems\.ts$/, /^\{\w+\}: \{\w+\}$/],
+  [/^new:Unanswered#0|^call:push#0/, text('error'), /web\/src\/components\/Trash\.tsx$/],
+  [/^call:leaveGone#1/, text('error'), /web\/src\/(components\/Trash\.tsx|lib\/persistence\.ts)$/],
   // joints of a sentence
   [/^returned < var:and$/, text('judge-sentence'), /engine\/src\/judge\.ts$/, /^[ey]$/],
   [/^(call:replace#1|on:replace|returned).*/, text('judge-sentence'), /engine\/src\/(judge|accepted)\.ts$/, /^(del |(el|la) \{\w+\})$/],
--- a/scripts/copy-audit/walk/projects.ts
+++ b/scripts/copy-audit/walk/projects.ts
@@ -161,7 +161,7 @@ export const projects: State[] = [
       await w.intercept()
       for (const n of [0, 1, 2]) { await w.click(erase, n); await w.settle(500); await w.snap(`erase-${n}`); await w.click(CANCEL) }
       await w.click(erase, 0); await w.settle(500)
-      await w.intercept((r) => (erased(r) ? fail(500) : undefined)); await w.click(DANGER); await w.settle(500); await w.snap('erase-refused')
+      await w.intercept((r) => (erased(r) ? fail(500) : undefined)); await w.click(DANGER); await w.settle(9500); await w.snap('erase-refused')
       await w.click(CANCEL); await w.intercept()
       await w.click('dialog.trash .starts-foot .btn'); await w.settle(600); await w.snap('empty-ask')
       await w.intercept((r) => (erased(r) ? 'hold' : undefined)); await w.click(DANGER); await w.press('Escape')
```

**Tasks by model**

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Tests of the server, seen failing; then the server | Sonnet | the diffs, the two tables of answers and stops | the failures, the diff |
| Tests of the web, seen failing; then `persistence.ts`, `Trash.tsx` | Sonnet | the diffs | the failures, the diff |
| Decisions, then the extractor | Sonnet | the section below | `--strict` without problems |
| Standard checks | Haiku | the branch | their output |
| Browser check | Sonnet, then Opus looks | the steps below | screenshots |
| Review: can a repeated request move, restore or erase anything that its first one did not name? | Opus | the diff, the tables | findings |

**Rules and decisions.** Two rules in `rules.ts`, so that the sentences passed to `Unanswered`, `push` and `leaveGone` are rows of `kind` error; `--strict` ends well without them too, so look at the `kind`.

| Row | Entry |
| --- | --- |
| `ffa177d2` and **new** `a7d80c15` | `trash.moveFailed.error`, case `noAnswer` changed |
| `663fc76c` and **new** `98f2d68e` | `trash.restoreFailed.toast`, case `noAnswer` changed |
| `50aab517` and **new** `f4380b84` | `trash.eraseFailed.error`, case `noAnswer` changed |
| **new** `adec7b4f` | `app.retry.action`, which exists |
| **new** `6ec2488b~1` | `trash.restored.toast`, which exists |
| **new** `d9b2d111`, and its row in `web:lib/persistence.ts` | new `app.unsaved.reason.trashedHere` |
| `web:lib/persistence.ts`: **new** `d145d2d5~1`, `e2e18e5a`; the key of `app.unsaved.reason.trashed` | entries that exist |
| **new** `server:trash.ts:a18a34eb` | new `server.error.trash.trashedAgain` |
| `server:trash.ts:00050a2a`, instead of `01823e52` and `01823e52~1` | `server.error.notFound`, same wording |
| **new** `server:app.ts:892f2af7`, `server:trash.ts:ba3ab2f3` | `server.error.invalidInput`; new `server.log.trashNote`, console only |

`--strict` ends with 3,534 rows. For PR 9: one code for the 409, `data` as it is. The states of the walk: only the wait of `erase-refused` changes.

**Acceptance check.** Standard checks. In a browser, with a throwaway lab:

1. In the page, make `fetch` send the `DELETE` of the open typeface, then throw, and fail everything else for some seconds. Delete, close the dialog with Escape, make a change. When the lab is back: another typeface opens, one toast says «está en la papelera». Press Deshacer: the change is among the snapshots, «Antes de eliminarse».
2. Keep the lab stopped for more than 10 s: the sentence of "not confirmed". Start it and press again: one toast, one entry in the trash.
3. The same as 1, but open another typeface during the wait and draw: it stays on screen and is saved.
4. Cut the reply of a restore: «está de vuelta», once, and it opens.
5. Make every `DELETE` of the trash answer 500 with three inside: after about 8 s the dialog names each one, with the reason.

**Risk and way back.** *A slower failure*: with the lab down the dialog waits about 8 s before it speaks, and up to 15 s more after a timeout. *A wrong trail* would tell one typeface as another; it can only happen if folders are moved by hand, or if a note could not be written, and it moves nothing. *New files* in the trash: whoever empties it by hand can delete them. Revert the commit: the notes stay, ignored, and the old window with the new server or the new window with the old server work as before this change (the `key` is ignored, and `id` is in both answers of a restore).

**Kind.** **Changes what the designer sees**: the sentences after a failure, and a snapshot where there was a loss. It waits for the owner. Nothing changes for agents.

---

# What was run

With Bun 1.3.10. **L3a**: as its own section and its checks say.

**L3b and L3c, revised**, on L3a's `590abce` (the patches of L3b were first made on `3490e4f` and made again on `590abce`; the three apply in order on it):

| After | Test files | Both type checks | `extract.ts --strict` |
| --- | --- | --- | --- |
| the commit that only moves | `Trash.test.tsx`: 1 pass | clean | 3,512 rows, no problems |
| L3b | `trash.test.ts`, `Trash.test.tsx`, `pair.test.ts`: 40 pass, 0 fail | clean | 3,523 |
| L3c | the same and `persistence`, `safety`, `lettering`, `criadero`, `judge`: 170 pass, 0 fail | clean | 3,534 |

- The new tests failing before each change: in each section.
- Nineteen changes made on purpose to the code, each caught by at least one test. L3b: the list without the lock, `rev` taken from the save, no look at whether the file is held, the unreadable file removed and not kept. L3c: no key, no trail, no note, the note after the move, a note counting more than its folder, notes never cleaned, notes of a waiting entry cleaned, a new key each time, a key that outlives the list, a leftover told as deleted, `asking` not set, no `saveAgain`, a late answer told as another window's, a repeat that sends its event again. (`asking`, and the note against the folder, were caught by no test at first: two tests were added.) The nineteenth is the oldest note of a key winning over the one that did it: a defect of the first draft, now with its test.
- A real server on a throwaway folder, by HTTP, killed with `kill -9` between a request and its repeat: delete, restore, delete again, the old restore (409), a damaged `project.json` brought back from its save, and an erase twice. The answers are the ones of the table.

**Not covered or not tried.** The whole suite and `identity.ts` with the revised L3b and L3c. A browser: the runs of the first version (work done during the wait, a damaged row, «Vaciar papelera» with one refused) were not done again, and the sentences of this version were seen only in tests. A connection cut in the middle of a real request: only simulated in the window. Windows and macOS. A file really locked by another program: only simulated, and whether Windows fails at the move or at the removal is not known. Power cuts. Copies left in the browser by erasures from before this change, or made from another browser. The code of L1b: only its key is known.

# Conflicts and order

| With | Shared files | Verdict |
| --- | --- | --- |
| **L0** (a draft; not needed by any of the three) | `trash.ts`, `store.ts`, `.gitignore` | one after the other. See below |
| **L1a** | L3a: `lettering.ts`, `lettering.test.ts` (other functions) | parallel; the one merged second rebases |
| **L1b** | L3a: `lettering.ts`, `persistence.ts`; L3b: `copies.ts`; L3c: `persistence.ts` (L1b changes `backUp` and leaving) | L3a and L3b in parallel; L3c and L1b better one after the other. `dropCopies` already clears L1b's key |
| **L2** | L3b, L3c: `trash.ts` (the L2 draft exports `move`, one line that L3 does not touch), `app.ts`, `api.ts` (other lines) | parallel; the one merged second rebases |
| All | `rules.ts`, `decisions/*.json`, `inventory.json`, `extraction-summary.json` | after a rebase, run the extractor; never merge the generated files by hand |
| **PR 9**, **PR 10** | `trash.ts`, `Trash.tsx` and its rows | after L3 |

L3a, L3b and L3c go one after the other.

**What L0 changes, as its draft stands** (`disk.ts`, `repair.ts`, `notes.ts`; it may change):

- `writeWhole` and `writeJson` replace the `.tmp` and `rename` of `mend` and of the notes, and flush them: they then hold against a power cut too. `readJson` replaces the look at the file held by another program.
- `relabel` stops writing in place, so a stop can no longer cut one of its files short.
- `mend` and `lastSave` here and the repair at start of L0 do the same job, one in the trash and one in the lab. Whoever goes second keeps **one** function. The kept file already has the same name in both, `project.json.<time>.unreadable`. They differ in one thing to settle: here `rev` becomes the highest number in `history/`; L0's draft takes the one of the save.
- One server per folder makes the lock true for the whole folder: without it, two servers on the same one can each move an entry, as today.
- L0's `Note` (something the lab tells) and the `Note` of `trash.ts` are different things in different files.

# Open questions for the designer

1. **After an erase the id is free.** A piece that pointed at the erased typeface draws with a newcomer that gets that id, silently, and an agent's session goes on with the newcomer. Recommended: leave it until the permanent id (F13). The alternative at hand is to hold the id for the 30 days of the note of L3c: one line, but whoever erases `x` to begin it again gets `x-2` for a month. No test or check here depends on the answer.
2. **Why the new one is `demo-2`.** Recommended: approve the toast proposed in L3a, as a separate small change; and the sentence for agents with it.
3. **«Vaciar papelera» leaves out the ones that cannot be read, also those with nothing whole inside.** Recommended: yes. They are few, their files may be worth something to someone who can repair them by hand, and each can be erased on its own.
4. **The texts below.**


# Texts for the designer to approve

"On screen" is Spanish today and stays so until PR 32. «—» means that there is no such text. The final wordings are quoted only in the part that changes; `…` stands for the rest, which stays as decided.

| `id` | Where | On screen today | On screen after L3 | Final decided (ES / EN) | Final after L3 (ES / EN) | Forced? |
| --- | --- | --- | --- | --- | --- | --- |
| `trash.restored.toast` | toast after restoring, id taken | «“X” está de vuelta.» | «“X” está de vuelta como {id}, porque otra tipografía usa {id2}.» | «Se restauró “{family}” como {id}, porque otra tipografía usa {oldId}.» / "“{family}” was restored as {id}, because another typeface uses {oldId}." | the same | yes (B012) |
| `trash.usedBy.warning` | dialogs of delete and erase, over the list of pieces | «Una pieza de otro proyecto usa sus letras y se quedará sin ellas mientras esté en la papelera:» | the same | «… no las tendrá hasta que las restaures. **Si antes otra tipografía toma ese nombre, la pieza usará esa.**» / "… won’t have them until you restore them. **If another typeface takes that name first, the piece will use that one.**" (and its plural) | without the sentence in bold | yes: L3a makes it false |
| `trash.move.body` | dialog of delete | «… Puedes recuperarla cuando quieras.» (plural «recuperarlas») | «… Puedes recuperarla mientras no la elimines para siempre, pero se pierden los pasos de Deshacer de esta sesión y el punto de comparación que hayas fijado.» (plural «recuperarlas mientras no las elimines») | «… mientras no la elimines para siempre, pero se pierden los pasos de Deshacer de esta sesión.» / "… until you delete it forever, but the undo steps of this session are lost." | «… pero se pierden los pasos de Deshacer de esta sesión **y el momento que hayas elegido para comparar**.» / "… but the undo steps of this session**, and the moment you chose to compare with,** are lost." | yes (B026): the pin goes too |
| `trash.erase.body` | dialog of erase | «“X” se borra del disco con su historial, sus propuestas y sus piezas. No se puede deshacer.» / «Estas {n} tipografías se borran…» | «“X” se borra del disco con su historial, sus propuestas y sus piezas y, si se puede, también con sus instantáneas de este navegador. No se puede deshacer.» / the same for several | «… Se eliminan de este equipo su historial, sus propuestas y sus piezas. No se puede deshacer. **Las instantáneas guardadas en este navegador no se eliminan.**» / "… Its history, proposals and pieces are deleted from this computer. This can’t be undone. **Snapshots kept in this browser are not deleted.**" | «… Se eliminan de este equipo su historial, sus propuestas y sus piezas **y, si se puede, también sus instantáneas de este navegador**. No se puede deshacer.» / "… are deleted from this computer **and, if possible, its snapshots from this browser too**. This can’t be undone." | taking out the last sentence: yes, its note orders it. Saying «si se puede»: a choice, so that it is true in every case |
| `trash.erase.leftover.body`, **new** | dialog of erase, when only files are left | — | «Lo que queda de “X” se borra del disco. No se puede deshacer.» / «Lo que queda de estas {n} tipografías se borra del disco. No se puede deshacer.» | — | «Lo que queda de “{family}” se elimina de este equipo. No se puede deshacer.» / "What is left of “{family}” is deleted from this computer. This can’t be undone." (and plural) | yes: the other sentence promises a history that may be gone |
| `trash.leftover.hint`, **new** | the row in the trash, under the name, **only** when it is half erased; there is no «Recuperar» | — | «Ya no se puede recuperar: quedan archivos suyos en el disco.» | — | «Ya no se puede restaurar: quedan archivos suyos en el disco.» / "It can’t be restored any more. Some of its files are still on the disk." | yes (B011) |
| `trash.unreadable.hint`, **new** | the row, when its file cannot be read and a save can | — (it was not shown) | «No se puede leer su archivo, pero sí su historial: si la recuperas, vuelve como estaba en la revisión N, del {fecha}.» | — | «No se puede leer su archivo, pero sí su historial: si la restauras, vuelve como estaba en la revisión {revision}, del {when}.» / "Its file can’t be read, but its history can: if you restore it, it comes back as it was at revision {revision}, {when}." | yes (system F2): it says what is wrong, that nothing is lost, and what exactly comes back, before pressing |
| `trash.unreadable.noHistory.hint`, **new** | the same row, with no whole save; there is no «Recuperar» | — | «No se pueden leer ni su archivo ni su historial. Lo que hay de ella sigue en el disco.» | — | the same / "Neither its file nor its history can be read. What there is of it is still on the disk." | yes (system F2): it does not say that it is lost, because nobody knows |
| `trash.eraseAll.unreadable.hint`, **new** | dialog of «Vaciar papelera», when one is left out | — | «No incluye las que no se pueden leer (N): esas se eliminan una a una.» | — | the same / "This does not include the ones that can’t be read (N): those are deleted one by one." | yes (system F2): otherwise something stays and nobody says why |
| `trash.restored.fromHistory.toast`, **new** | toast after that restore, after the usual sentence | — | «“X” está de vuelta. Su archivo no se podía leer: vuelve como estaba en la revisión N, del {fecha}.» | — | «{message} Su archivo no se podía leer: vuelve como estaba en la revisión {revision}, del {when}.» / "{message} Its file couldn’t be read: it comes back as it was at revision {revision}, {when}." | yes (system F2): it may be older than what was deleted |
| `server.error.trash.unreadable`, **new** | toast; only another client or an old list gets here, the row has no button | — (404) | «No se puede recuperar “X”: no se pueden leer ni su archivo ni su historial. Sigue en la papelera, sin cambios.» | — | «No se puede restaurar “{family}”: …» / "“{family}” can’t be restored: neither its file nor its history can be read. It is still in the Trash, unchanged." | yes (system F2) |
| `server.error.trash.leftover`, **new** | dialog of erase, or a toast | — (it said nothing) | «“X” ya no se puede recuperar, pero parte de sus archivos sigue en el disco. Puede que otro programa los tenga abiertos: ciérralo y vuelve a intentarlo desde la papelera.» | — | «“{family}” ya no se puede restaurar, pero parte de sus archivos sigue en el disco. Puede que otro programa los tenga abiertos. Ciérralo y vuelve a intentarlo desde la papelera.» / "“{family}” can no longer be restored, but some of its files are still on the disk. Another program may have them open. Close it and try again from the Trash." | yes (B011) |
| `trash.eraseFailed.error` | dialog of erase, or a toast | «No se pudo eliminar “X”: {error}» | no answer: «El laboratorio no ha confirmado que “X” se haya eliminado. Vuelve a intentarlo: si ya lo está, no se repite nada.»; any other failure, as today, with its reason | `noAnswer`: «El laboratorio no respondió y no sabemos si “{family}” se eliminó. Mira la papelera antes de volver a intentarlo.»; `other`: «“{family}” sigue en la papelera: no se pudo eliminar. {reason}» | `noAnswer`: «El laboratorio no ha confirmado que “{family}” se haya eliminado. Vuelve a intentarlo: si ya lo está, no se repite nada.» / "The lab did not confirm that “{family}” was deleted. Try again: if it already was, nothing is done twice."; **new case** `leftover`: `{reason}` alone (the row above); `other` the same | `leftover`: yes. `noAnswer`: yes, by the system review: there is nothing to look up, trying again is safe |
| `trash.moveFailed.error` | dialog of delete, or a toast | «No se pudo eliminar: Failed to fetch» | no answer: «El laboratorio no ha confirmado que “X” esté en la papelera. Vuelve a intentarlo: si ya está, no se repite nada.»; any other failure, as today: «No se pudo eliminar: {reason}» | `noAnswer`: «El laboratorio no respondió y no sabemos si “{family}” llegó a la papelera. Mira la papelera antes de volver a intentarlo.»; `other`: «No se pudo mover “{family}” a la papelera. {reason}» | `noAnswer`: «El laboratorio no ha confirmado que “{family}” esté en la papelera. Vuelve a intentarlo: si ya está, no se repite nada.» / "The lab did not confirm that “{family}” is in the Trash. Try again: if it is already there, nothing is done twice."; `other` the same | yes (B015, system F3) |
| `trash.restoreFailed.toast` | toast | «No se pudo recuperar “X”: Failed to fetch» | no answer: «El laboratorio no ha confirmado que “X” esté de vuelta. Vuelve a intentarlo: si ya lo está, no se repite nada.», with the button «Reintentar» (`app.retry.action`, which exists); any other failure, as today | `noAnswer`: «El laboratorio no respondió y no sabemos si “{family}” se restauró. Mira la papelera antes de volver a intentarlo.»; `other`: «No se pudo restaurar “{family}”. {reason}» | `noAnswer`: «El laboratorio no ha confirmado que “{family}” se haya restaurado. Vuelve a intentarlo: si ya lo está, no se repite nada.» / "The lab did not confirm that “{family}” was restored. Try again: if it already was, nothing is done twice."; `other` the same | yes (B015, system F3) |
| `server.error.trash.trashedAgain`, **new** | toast, when a restore is asked again, or from an old list, of one that came back and was deleted once more | — (404) | «“X” ya volvió, y después se eliminó otra vez. Está en la papelera.» | — | «“{family}” ya se restauró, y después se eliminó otra vez. Está en la papelera.» / "“{family}” was already restored, and then deleted again. It is in the Trash." | yes (system F3): «ya no está en la papelera» would be false |
| `app.unsaved.reason.trashedHere`, **new** | banner «Sin guardar.», only if the browser cannot keep the snapshot | — (the work was lost) | «“X” está en la papelera, y lo último que hiciste solo está aquí.» | — | «“{family}” está en la papelera, y lo último que hiciste solo está aquí. Descarga una copia antes de cerrar esta ventana.» / "“{family}” is in the Trash, and your latest work is only here. Download a copy before you close this window." | yes: the one that exists says «desde otra ventana» |

**What the first version of this document added and this one does not** (none of them was ever on screen): the new uses of «El laboratorio no respondió y no sabemos si…» in the three actions; «… el laboratorio falló o se cortó la conexión. Sigue aquí: vuelve a intentarlo.»; the same with «Sigue en la papelera.»; «“X” sigue en la papelera: no se pudo eliminar ({reason}).»; «se cortó la conexión» as a use of `app.error.cause`. In the final catalog the three `noAnswer` cases above are the only wordings that go.

**For agents:** no sentence is added, changed or removed by L3b or L3c. No text here speaks of a piece whose typeface left the lab: today it draws nothing and says nothing, and its words are the designer's to decide.
