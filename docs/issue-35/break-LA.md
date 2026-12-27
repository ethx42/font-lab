# Breaking LA (the agents' side)

**Verdict: build after these changes.** LAa needs only small ones. LAb must land after L1a. LAc needs progress that grows. **LAd must not be built as written: one blocker (finding 1).** The design of keys itself holds.

Tried on `main` at `ec07bf2`, Bun 1.3.10 unless said, through the real MCP server over stdio, on copies of the samples. Scripts and logs: (output kept outside the repository). The scripts name worktrees that are now removed: to run one again, apply the stack in a new worktree and set `TREE` (`t6.ts` to `t8.ts` and `mut.ts` also hold fixed paths).

## Findings

### 1. After a cancelled call, the next same call gets an old answer for a project that has changed; an old *failure* comes with no word that it is old. **Blocker (LAd)**

`build_release` and `run_qa` take no arguments, so every call of theirs is "the same call". They are also the slow ones, which a client with a 60 s limit cancels.

`t3.ts`, `auto` mode: a feature that does not compile; `build_release`, cancelled after 150 ms; the feature is fixed; `build_release` again:

```
## fix [13ms] err=false   Applied as rev 3 (auto mode): OpenType features
## build again after the fix [4ms] err=true
   [project demo] OpenType features do not compile: … nope (first found at <features>:1775:20)
## and again [6591ms] err=false   Release built from rev 3: …
```

The agent did the right thing and reads, in 4 ms, that its fix failed. `api()` adds the note (`owed`) only when `ok`.

`t7.ts`, the same with a build that worked, then `set_meta`:

```
## build after a change   This answers the same call from 1 min ago, … It was done once; …
   Release built from rev 1: …
project rev 2 release rev 1
```

The note is there, but does not say that the project has moved on. With `run_qa` this would be a QA result of an earlier revision, read as the result of now (from the code; QA was not run). The memory has no end: it can be hours old, and another conversation on the same MCP process gets it too (both from the code).

**Smallest change.**
- An owed answer that is a refusal (4xx) is not given back. Nothing was done, so forget it and send the call as new.
- An owed 5xx keeps the note.
- For the three tools with `builds`, join the first call only while it runs, or when the project's revision is still the one it was built from. Otherwise do it anew: they are safe to repeat.
- Tests: the two cases above.

Not tried as code.

### 2. Progress goes backwards. **Major (LAc)**

The specification says "The `progress` value **MUST** increase with each notification" (2026-07-28, Progress, "Progress Flow"). Each request to the lab counts from 0 with the same token, and some tools make several. `t4.ts`, with 11.5 s per request:

```
list_starts (three drawn): 5 10 5 5 5 10 10 10
use_project (unknown id):  5 10 5 10
```

With L3a merged, `available` and `newPiece` add more requests after a "not found". A strict client may drop the notices or report an error.

**Smallest change.** One counter for each tool call (its start and its last value kept in `Asked`), and send only when the value grows. Use `performance.now()`: LAd changed it to `Date.now()`, which can go back. Test: `list_starts` with three drawings.

### 3. LAb calls a proposal up to date when it is not, unless L1a is there. **Major (order)**

The design says LAb depends only on LAa. On `main`, `propose` reads the revision after the drawing (F1 of the review). `t8.ts`, with a save during the drawing:

```
demo~L88f76729 [open] agent:brk: RACE · lettering piece "nasqa", made on rev 18, now at rev 18
baseRev 18 made from rev 17
```

An agent reads "not out of date", and accepting it takes the designer's save away. **Change:** LAb depends on L1a (`baseRev: input.composition.rev`). L1a merges on the stack without conflict in the code.

### 4. "Propose the change again and say which one it replaces" is said of the designer's own proposals, and of changes that the agent cannot know. **Major (LAb)**

`t2.ts`, on the sample `demo`, after one save:

```
demo~Ldeeb322f [open] designer: Criadero: generación 3, cría #6 · … made on rev 17, now at rev 18: out of date
Out of date: … Propose the change again and say which one it replaces.
```

It tells an agent to redo a breeding result that the designer chose. For another agent's proposal no tool says what the change was: only its title and an image. The in-app agent reads the same line and has no lettering tool at all.

**Smallest change:** "Accepting it would undo what was saved since. If it is yours, propose the change again and say which one it replaces; if not, tell the designer." The same in `AGENTS.md` ("an open one that is out of date has to be made again").

### 5. The central promise of LAd has no test. **Major (tests)**

17 mutations, each against the test files of its area (`mut.log`). 7 were caught; these 10 were not:

| Mutation | What it breaks |
| --- | --- |
| A lost change is not remembered, so the next call gets a new key (`lab.ts`) | **"the lab knows this call and does not do it twice" becomes false: the work is done twice** |
| "Offline" said after something was sent (`gone && !sent` becomes `gone`) | "nothing was sent" becomes false |
| A 500 of the lab's own counts as lost | The lab's words are hidden; asked five times |
| Key not bound to the route | The same key and body on another tool gets the wrong answer |
| `used` never given back (`calls.ts`) | After 64 MB no answer is kept any more |
| `timeout: false` removed | The 300 s limit, F3 itself, comes back |
| `outdated` only when newer; an unreadable piece counts as rev 0; "Several open" counts outdated ones | LAb's lines |
| `auto` + lettering sent to `list_history` | A false place to look |

**Change:** at least the first six. For the first: five cuts (all tries lost), then the same call: one proposal. For `timeout`, assert the options given to `fetch`; do not wait 300 s.

### 6. The instructions line is false against a lab from before. **Minor (LAd)**

New MCP server, `main` lab, a cancelled `compose_lettering` and the same call: `proposals added 2`, while the instructions say "It is not done twice." An agent cannot know. The MCP server can: the call had no `run`.

**Smallest change:** remember the cancelled call also when `run` is missing, and answer the next same call once with the sentence of LAc ("Look with … before you call it again") without sending it.

Smallest truthful line for all cases: "If your client stops waiting for one, it goes on in the lab: make the same call again, with the same arguments, and read how the answer begins." This also needs finding 1.

### 7. The lab killed in the middle: 8 s, and a sentence that hides that it is off. **Minor (LAc, LAd)**

`t5.ts`: SIGKILL during `build_release` gives, after 7.9 s, "… the connection to the lab was cut, or the lab went silent. Its files may be half made: call it again". The client had just been refused four times (`gone`), so it knows the lab is not there. The next call says so. **Change:** when `gone`, add "The lab is not running now: ask the designer to start it first."

### 8. A health answer slower than 5 s counts as silence. **Minor (LAc)**

Same client with small clocks (beat 50 ms, silence 300 ms, work 1.2 s): health in 40 ms gives `answered`; in 75 ms, `lost`, although the lab answered every time. In real numbers, a lab that needs over 5 s for `/api/health` for 180 s is given up while it works. Unlikely (the author's longest silence is 1.7 s). **Change:** give each check the length of `silence`, and never more than one in flight. Also, any answer counts as life, even a 502 page: require `r.status < 500`.

### 9. "Not saved yet" for a piece that was saved and is gone. **Minor (LAb)**

With the piece's file moved away: `made on rev 17, not saved yet: out of date`, and below "the piece has been saved since". Both false. No route deletes or renames a piece, so only by hand. **Change:** `baseRev > 0` and no piece: "the piece is not there now", outside the "Out of date" note.

### 10. Long lists. **Minor (LAb)**

200 open proposals: `list_proposals` is 21,765 characters, and the 200th `compose_lettering` answer lists every rival id (3,459 characters). The in-app agent's text is cut, and the notes that say what is out of date are at the end. **Change:** notes first; in the answer, the last three ids and "and N more".

### 11. Keys are kept for ever, also in the public read-only demo. **Minor (LAd)**

200,000 keys: +163 MB, and 0.25 ms per call once the room is full (it walks all keys). In a read-only lab, 4,000 reads with a key took the process from 114 to 161 MB. Nothing is written there, so keys serve for nothing. **Change:** skip the middleware when `readOnly`; keep the dropped keys out of the walk (a second map with only the answers).

### 12. The key middleware reads the body before the route's size limit. **Minor (LAd)**

A 100 MB `PUT` of a piece with a key is still refused with 400, but only after the whole body was read; the lab's memory then stood at 433 MB. The key also covers the host as written: the same request to `localhost` and to `127.0.0.1` gives 422. **Change:** refuse by `Content-Length` first; use path and query, not `c.req.url`.

### 13. The recorded agent surface is not regenerated. **Minor**

`bun scripts/copy-audit/agent-surface.ts` runs on the stack: 32 tools, 1,279 records (1,265 before). `agent-surface.json` changes by 138 lines and the `.md` by 8; on `main` alone it changes by 6. The patches do not carry it. PR 23 compares it before and after, so each patch should regenerate it.

### 14. Parts of the hand-over are out of date. **Minor**

- The four patches apply on `8f507c2`. On `ec07bf2` the code applies, and only the two generated files conflict; run `extract.ts` **after** `git add` (new files not yet added give 3 false orphans).
- `LA-index-with-L3a.patch` no longer fits the branch: `l3a-trash-holds-ids` (`381f7e5`) now has `newPiece`, and `aboutMissing` takes `input`. Resolved again the same way: types clean, 29 tests of `apps/mcp` pass. `decisions/mcp.json` conflicts too; the design does not say so.

### 15. Cancelling does not stop the work. **Minor (say it)**

The specification: servers receiving a cancellation **SHOULD** stop processing and free resources, and **MAY** ignore it if the request cannot be cancelled. Going on is allowed, and is what `main` does. The design should say it is a choice. In `auto`, a change that the person stopped is still made.

## Suspicions
- `waiting.test.ts` expects exactly two notices in 11 s: a machine that takes 4 s to answer `list_history` gives three. `once.test.ts` starts a lab again on the same port at once: watch it on Windows.
- A connection that something in between drops without closing (a remote lab behind a NAT) is waited for without end. The design says so (its point 5). LAd could close it: after some minutes, send the same key again beside the first.

## The five open questions

| # | Recommendation | Cost |
| --- | --- | --- |
| 1. `use_project` read-only | Leave it, but not for the reason given. The specification asks whether a tool "modifies its environment", not the disk. A client may run read-only tools side by side, so a switch can race with a call that has no `project`. Say in its description: "do not call it beside others; or pass project" | One sentence. `false` would cost a permission question per switch |
| 2. Asked before a release, checks, export | Yes | One question per tool, for whoever had let read-only tools run |
| 3. 64 MB | Yes. 1,000 answers of 241 KB: 278 kept, process at 230 MB | Finding 11 |
| 4. 180 s | Yes, with finding 8. Given up at 185 s, measured | A frozen lab costs 3 minutes per call |
| 5. Dashboard keys | Not here. Before that, `X-Lab-Run` must be in `exposeHeaders`, or a page on another origin cannot read it | One line, later |

## Split and kind
- Four is right, and the order is right with L1a before LAb.
- All four wait: right. None is internal as cut. `keepalive: false` and `timeout: false` alone change no text and fix the doubled proposal and the 300 s limit. **They could go first as one internal pull request of a few lines**, while the rest waits.

## Claims checked and found true

**Hints.** The tools' effect on the disk, both modes, whole folder compared (`t1.ts`, `t2.ts`): every tool that says it reads left all files as they were; every proposal touched only `proposals.json`; in `auto`, drawings still propose. `build_release` and `export_lettering` write. Not compared: `run_qa`, and `set_skin` and `complete_alphabet`, which refused my arguments. The read-only demo's list is held by `server.test.ts`: two mutations of it were caught. A new tool that says it reads and has no call in the test fails by name; a new *mutating* tool that overwrites in `propose` would not be caught (from the test's code).

**Bun's `fetch`.** Requests received when a reused connection closes:

| | POST | GET |
| --- | --- | --- |
| 1.3.10 | **2** | 2 |
| 1.3.10, `keepalive: false` | 1 | 1 |
| 1.4.5 | 1 | **2** |
| 1.4.5, `keepalive: false` | 1 | 1 |

So the POST is fixed in the machine's default Bun, and not in CI's. Cost of 200 small calls, median: 0.07 ms with, 0.09 to 0.11 ms without. Through MCP, `list_history`: 2.33 ms with `main`'s MCP server, 3.15 ms now (busy machine).

**Waiting.** Two calls at once held 360 s: both answered, each sent once, 73 notices, only for the call with a token, growing, none after the end. Lab frozen 60 s: answered, one proposal. Frozen 200 s: given up at 185 s; the same call again got the answer; one proposal.

**Once.** Three requests at once with one key: one proposal, same answer. Another argument or another tool: 422. After the room is full: refused, not redone. Read-only lab: 403 for a write. A `compose_lettering` in `auto` answered again after the designer saved: the designer's save stays (rev 19). An answer needs the key **and** the same body, and the MCP server's keys are random UUIDs, so one client does not get another's.

**Tests.** They fail on the state before: LAa 2 of 2, LAb 3 of 3, LAc 6 of 10, `once.test.ts` 2 of 3 (as the author says). On the full stack: 30 pass (`apps/mcp`, `calls`), and `server` 25, `limits` 31, `lettering` 26, `drawing` 41, `agent` 3, `agent-chat` 7, `new-skin` 6. After each patch on `ec07bf2`: both `tsc` clean, `--strict` with 0 orphans and 0 rows without a decision.

**Fit.** `l1a-piece-undo` (at `c9b2110`, newer than the brief's `5cc0e67`) on the stack: no conflict outside the generated files; types clean, 73 tests pass, `--strict` clean. L0: its health `notes` are read from memory, so asking every 5 s is cheap; the conflicts are the two that `design-L0.md` lists. Releases as jobs fit inside `createLabClient`, as the author says; finding 1 must be settled first, because a job needs the same answer to "of which revision?".

**Sentences.** The others are true in the states tried. No tool accepts or rejects. No new text in Spanish. Added to every session: 551 characters of descriptions and 215 of instructions, some 200 to 250 tokens (at 4 characters each, with the hints).

**Documentation read.**
- Specification, through Context7: 2026-07-28 (schema `ToolAnnotations`; Progress; Cancellation and Timeouts; changelog; Statelessness) and 2025-11-25 (Progress, Cancellation). The site itself is not reachable from here.
- Annotations are hints, not to be trusted from an untrusted server. Defaults: `readOnlyHint` false, `destructiveHint` true, `idempotentHint` false, `openWorldHint` true. The design's use is right. A wrong `readOnlyHint` costs a write that nobody was asked about.
- SDK 2.6.0, `node_modules/@modelcontextprotocol/server/dist`: the client's default limit is 60 s; `resetTimeoutOnProgress` is `false` by default, and there is no total limit unless set. So **a default SDK client still gives up at 60 s, with or without progress notices**. It then sends `notifications/cancelled`, which is the case of finding 1.
- Tasks: experimental in 2025-11-25, an optional extension in 2026-07-28 (`io.modelcontextprotocol/tasks`), present and marked experimental in the SDK (`dist/ext/tasks`). It needs a client that supports it, so not using it now is right; the design should name it as the protocol's way for long jobs.
- Statelessness (2026-07-28): state across requests **MUST** be referenced by an identifier that the client passes, and a process is not a conversation. Matching "the same call" by its content departs from that, as `active` already does. One more reason to narrow it (finding 1).

## Not attacked
`run_qa` with a real Font Bakery; a real harness or the SDK's own client; a connection of the 2026-07-28 era; Windows and macOS; a lab on another computer; a real release over 300 s (a proxy held the answer); the in-app agent with a provider (its text from the code and the shared `runTool`); the four server test files of L3a on the stack; a trial merge with L0; the whole suite; the Spanish rows word for word.

# Attack on the tied worker

On `9f1d031`, with and without `LA-tied-worker-prototype.patch`, Linux, Bun 1.3.10, Python 3.13, the demo project. "Run" means tried here; "read" means from source. Nothing ran on Windows or macOS. L0d's patch was read; its start was tried with a stand-in of a few lines.

**Verdict: part 1, build after these changes (T1 to T4), and before L2b and L2d. Part 2, build inside L0d after T5 and T6.** The idea holds: stdin is the right tie, and the tie itself worked every time here. The faults are around it.

`LA-tied-worker-review.patch`, in the same folder, is the prototype with T1 to T3 repaired, to show that it can be done (run: the table under T2, a whole QA with the same counts as without it, `contract.ts`, and the 31 tests of `limits.test.ts`). It is for the builder to take or leave, and has no tests of its own.

## Must

**T1. If ending Font Bakery fails, the worker never ends** (run). In `requests()`, `stop_children()` comes before `os._exit(0)` in the same `finally`. If it throws, the reading thread dies, `os._exit` is never reached, and the main thread waits for ever at `lines.get()`: worse than today, where the worker at least ends with its job.
- Reproduced twice, still alive after 6 s: `sys.platform` set to `win32` where there is no `taskkill` (`FileNotFoundError`), and `killpg` made to answer `ProcessLookupError`. The second can come by itself: Font Bakery may end between `poll()` and `killpg()`.
- `taskkill` also has no limit of its own: if it hangs, so does the worker (read).
- Fix: `os._exit` in a `finally` of its own; each child ended in a `try`, `taskkill` with a timeout.

**T2. Ctrl-C and closing the terminal now leave Font Bakery behind** (run). `start_new_session=True` takes it out of the terminal's group, so the signal no longer reaches it; Python dies of the signal before it can end it. Time until each process was over, killed during the checks:

| How the lab ends | Today: Python / Font Bakery | Prototype | Repaired |
| --- | --- | --- | --- |
| Killed | 9.5 s / 2.9 s | 20 / 14 ms | 25 / 25 ms |
| SIGTERM to the lab alone | 16 ms / **2.0 s** | 25 ms / **1.7 s** | 13 / 25 ms |
| Ctrl-C (every process of the terminal's session) | 210 / 252 ms | 21 ms / **1.9 s** | 3 / 15 ms |
| Terminal closed | 31 / 31 ms | 0 ms / **1.8 s** | 13 / 13 ms |

The seconds are those of the demo; Font Bakery's own limit (600 s) dies with Python. Same path as a job over its limit, since `kill()` in `worker.ts` sends SIGTERM. Fix: in a tied worker SIGTERM, SIGINT and SIGHUP do what the end of the input does. The lock must then be reentrant: a handler can stop the thread that holds it.

**T3. The limit of Font Bakery no longer holds** (run). The prototype's `run()` ends only the first process and then calls `communicate()`, which waits for everything that inherited the output. With a limit of 1 s and a grandchild of 100 s it came back after **100 s**; `subprocess.run`, used today, after 1.0 s. Fix: end the whole group, then `wait()`.

**T4. `kill()` must close the input in this same item** (read). The design says so and the prototype does not do it. On Windows `kill()` ends `uv` and not Python, **while the lab goes on**: after a job over its limit, two workers write in the same folder under one healthy lab. With L2d every press of its stop button takes this path (`cut` → `kill()`), so on Windows this would be ordinary, not rare.

**T5. L0d holds its claim after any failure at the start, not only of `listen`** (run, stand-in). Under `--watch`:

| What fails | The process | A second lab |
| --- | --- | --- |
| `listen` | stays | refused, `SQLITE_BUSY` |
| anything thrown between the claim and `listen` | **stays** | **refused** |
| `process.exit(1)`, with or without letting go | ends, and is not started again | gets the claim |
| a crash after it serves | stays, and still serves | right to refuse |

Between them are `createLab`, `store.list()` and the creation of the demo: a full disk or an unreadable folder is enough. Fix: one `try` around everything from the claim to `listen`, that says why and calls `process.exit(1)`. **The exit is what matters**: the system lets go of the lock. No check of process numbers is needed, and none should be added. Restarts by `--watch` got the claim again each time (3 of 3).

**T6. The sentence of part 2 can be false** (read, from L0d's code). "Taken by another program, not by a lab on this projects folder" rests on the free claim, but these hold no claim and may have the port:
- a **read-only lab on this very folder** (`READONLY ? null : claimFolder`);
- a lab from before L0d on this folder;
- a worker from before this item: 12.9 s measured on Windows, over the 6 s;
- any lab, if the folder cannot be locked (`folder.unclaimed`).

Fix: ask `/api/health` on that port. If a lab answers, say "a lab is already running at {address}" and end at once, without 6 s of waiting that cannot help. If anything else answers, or nobody after 6 s: "port {port} is in use by another program", with no word about the folder.

## Should

**T7. Two writers in one folder: true today, and L2b as written keeps the door open.** Lab killed in a release, started again at once, project changed in between, release made again; the outlines of every font compared with a clean release:

| Today | Result (run) |
| --- | --- |
| same files in both, 5 times | clean: the orphan has a head start and the new files win |
| a master removed in between, 3 times | 2 of 3: three fonts of the removed master stay in `build/`, listed nowhere |
| orphan held up 5 s, 4 times | **2 of 4: the release answers 200 with fonts of the old revision**: 9 of 12 in one; in the other the 3 variable files, replaced after the answer |

The 5 s were made by stopping the process; a busy or sleeping machine does the same. No broken font was seen. The next QA passes over such a mix without a word, since `release.json` has the right revision (read).

With `--tied`, 4 of 4 clean; the worker is gone in 2 to 17 ms, and a new release needs seconds before it writes. **Narrowed to almost nothing, not closed.** L2b's `build/.next` is a fixed name, so an orphan would write into the next run's folder. Close it by construction there: a folder name of its own for each run (`.next-<id>`), and `settle` clears the others. That belongs to L2b.

**T8. The scripts.** Leaving them untied is convenient, not right: `contract.ts` killed after 2.5 s left Python for 2 s more (run), and the others queue several jobs in one go, which an orphan works through to the end (read).

| Script | Untied is |
| --- | --- |
| `contract.ts`, `slice.ts`, `cubierta.ts` | needed only because they close the input before they read. Reading as many answers as requests, then closing, needs no flag |
| `deco-release.ts` | not needed: it asks one at a time and closes at the end. The design counts it wrongly among the four |
| `ci-build.ts`, `fidelity.ts` | already tied, through `createWorker` |

The flag is fine for this item. Correct the list, and tie `deco-release.ts`.

## Notes

- **N1. Half-written files.** Closing the input at 40 moments of a release left no empty or short font here (run), though one is possible. `release.json` is written last and `qa` makes the release again without it, so nothing that lists releases takes a half for a whole (read). `/files/<id>/build/…` does serve whatever is there, to whoever has the address. "Its files may be half made: call it again to have them whole" is true: `build` empties the folder first; on Windows that needs the orphan gone, which is one more reason for this item. The whole-or-nothing rule is L2b's.
- **N2. How late the exit is.** 40 cuts: 3 to 15 ms, one of 29 ms. C code that holds the interpreter did not matter in the demo.
- **N3. Does stdin close?** Yes when killed, on SIGTERM and on a `--watch` restart (run), also with both workers alive, 59 ms at most. Task Manager's "End task" on the lab alone closes it too (read: libuv makes the parent's end of the pipe not inheritable). A sleeping machine or a paused debugger does not close it, rightly.
- **N4. Other ties.** `PR_SET_PDEATHSIG`: Linux only, and the parent is `uv`. libuv's job object covers only direct children, by its flag `SILENT_BREAKAWAY_OK`; `uv run` 0.12.18 makes none of its own. Starting `.venv`'s Python directly would work on Windows, as uv's launcher there has a kill-on-close job (read), but not for Font Bakery, nor elsewhere. Strongest on Windows: the lab puts **itself** in a kill-on-close job without breakaway; Bun has no API for it, only `bun:ffi` to `kernel32`. Not for now: it is worth it only if `taskkill` proves unreliable in CI.
- **N5. `--watch` restarts** (run). The job is lost today too: the page's request is cut, and an agent reads after 1 to 2 s that the answer did not arrive and to call again, which is true. The one difference is that the old worker stops. Acceptable: it happens only when the lab's own source is edited. Not looked at: what the dashboard shows.
- **N6.** Each cut QA leaves one or two folders in the system's temporary folder. Harmless.

## Tests

| Finding | Would the designer's tests catch it? | On Windows CI |
| --- | --- | --- |
| T1 | No. Add: `stop_children` that throws, the worker still ends | yes |
| T2 | No, they only kill. Add: SIGTERM, SIGINT and SIGHUP during the checks | no: POSIX signals |
| T3 | No. Add: a limit of 1 s with a grandchild | yes |
| T4 | No. Add: a job over its limit, Python itself over, not only `uv` | yes, and only there does it fail |
| T5 | Only `listen`. Add: a throw in between, under `--watch` | yes |
| T6 | No. Add: a read-only lab on the port | yes |
| T7 | No. Add in L2b: an old writer goes on during a new release | yes |

"The same during the checks" is the test that runs `taskkill` for the first time: it must be in the Windows run before this merges. For the release, assert that fewer than the 12 fonts were written, rather than a time: 5 s passes on Linux today.

## Order

**Part 1 goes first.** It does not need releases as server jobs; L2d needs it, or its stop button leaves Python writing on Windows. Then L2b with a folder for each run, then L2d. Part 2 goes with L0d; T5 is needed there even if nothing else is built.

**For the owner:** only the text of part 2, now two sentences instead of one, and the wait of up to 6 s, only when nothing answers on the port.
