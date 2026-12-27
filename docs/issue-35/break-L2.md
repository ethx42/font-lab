# Findings on design L2

Tried in a clean copy of `main` (8f507c2), Linux, Bun 1.3.10 and 1.4.5, Chromium. Nothing was tried on Windows, macOS, Firefox or WebKit.

No finding shows a loss of the designer's files with the swap as written. The design breaks in what the screen says after a lost reply (L2b), in the keyboard path (L2d), and in tying the life of an export to the life of a browser request (L2d).

## Findings

### 1. «Los archivos anteriores siguen ahí.» can be false — blocker for L2b
- **Evidence.** The line shows for any error while `rel.result` exists. In Chromium with the whole prototype: export, export again, let the server finish, then drop the reply. The card says «Failed to fetch Los archivos anteriores siguen ahí.» with the old list; `build/release.json` had already been replaced.
- On L2b without L2d it needs no accident (read from the code, not run for 180 s): the page still gives up at 180 s (`apps/web/src/lib/api.ts:171`) and the server goes on. The page says that the previous files are there, and later the swap replaces them. If the family name changed, the links of that list give 404.
- **Change.** Only say it when the server answered with an error, that is, when `e instanceof ApiError` and the answer comes from the lab. For a timeout or a lost connection say nothing of the files, or that it is not known whether the export finished. Keep a flag in the job, and add a web test with both cases. The design has no test at all for this line.
- One more false case: a swap that fails and whose repair also fails (Windows, a file held) answers 409 while part of the old files is in `.last` and gives 404.

### 2. The keyboard path of L2d does not work as its acceptance check says — major
- **Evidence.** Chromium, prototype: focus on «Generar release», Enter. The button is disabled, focus falls to `BODY`, and Tab goes to «Crear cursiva…». «Detener» is before the disabled button, so it is reached only with Shift+Tab. The design's check says "Tab to «Detener», Enter".
- **Change.** When the export starts, move the focus to «Detener», or make one button change from «Generar release» to «Detener» in place. When it ends by itself, bring the focus back if it was there.

### 3. «Detener» does nothing visible while the project is being saved — major
- **Evidence.** `run` waits for `saveNow()` before the request, and the signal is not looked at until then. With a save that takes 4 s: 0.6 s after pressing «Detener» the card still says «Preparando los archivos…» and the button is there. When it ends, the focus is on `BODY`: the `setTimeout` had tried to focus a button that was still disabled.
- **Change.** Put the job back at once in `stopRelease` (the late answer is ignored because the signal is aborted), and move the focus from an effect that watches the change of `status`, not from a timer. Add the case to `release.test.ts`: stop while `saveNow` is pending.

### 4. An export now lives only as long as one browser request — major, the designer's decision
- **Evidence.** Reloading at 1.5 s: the server answers 503 and there are no new files. Today it finishes, the files are on the disk, and the file checks use them without exporting again. The design does raise closing the tab (question 1), but the same happens with:
  - a reload, including one made by Vite;
  - a tab that the browser discards;
  - any limit of the browser or of a proxy.
- The last one is the serious one: in a browser that ends a request without an answer, an export longer than that limit could never finish, however often it is tried. Today the server finishes it although the page shows an error. Chromium waited 400 s without trouble. Firefox and WebKit could not be installed here (see Suspicions).
- **Change.** Prefer an explicit stop (`POST /api/projects/:id/release/stop`) and let a lost request go on as today. No run id is needed: the server has one release at a time per project. It must cut only the designer's release, not one of `build_release`. If the signal stays, the question to the designer must say "closing, reloading, or a cut connection stops it", and L2d must first be tried in Firefox and WebKit with an answer that takes over 5 minutes.

### 5. The list of texts for the designer to approve is not complete — major
Question 2 names three sentences. These are also changes of a decided wording, or a decided wording in a new place:

| Id | Old | New | Decided before? |
| --- | --- | --- | --- |
| `export.fonts.description` | "… Each export deletes the previous files before making the new ones." / «Cada exportación borra los archivos anteriores antes de crear los nuevos.» | sentence removed | the note foresees it |
| `export.failed.noTtf.error` | "The previous files are gone." / «Los archivos anteriores ya no están.» | "The previous files are still there." / «Los archivos anteriores siguen ahí.» | the note says to **drop** the sentence, not to invert it |
| `server.tool.buildRelease.description` | "The files of the previous export are removed first, so if this one fails there are none until you export again." | "If it fails, the files of the previous export stay." | the note says that the sentence goes; the new one is not decided |
| `export.fonts.slow.error` | whole message | removed | no; it was a final wording |
| `server.error.trash.folderLocked`, «Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.» | only for the Trash | now also the error of an export, through `move` | **not in the design**. Its final wording, "The folder of “{family}” can’t be moved", makes no sense after an export, and its note lists only the Trash |

The three new sentences:

| Id | English | Spanish (final) | Text in the code |
| --- | --- | --- | --- |
| `export.fonts.kept.note` | The previous files are still there. | Los archivos anteriores siguen ahí. | the same |
| `export.fileChecks.notReady.again` | Check the files again: a check couldn’t run. | Vuelve a comprobar los archivos: alguna comprobación no se pudo hacer. | «Repite el QA: falta alguna comprobación.» |
| `export.fonts.running.status` | Preparing the files. It can take a few minutes… | Preparando los archivos. Puede tardar unos minutos… | the same |

Also new on screen: «Detener» (words decided for `agent.stop.action`), and « · 1 comprobación no se pudo hacer» / « · {n} comprobaciones no se pudieron hacer» (decided, `export.fileChecks.summary`).

- **Change.** List all of them in the approval. Give the swap an error of its own, or a wording decided for the export. The notes of `server.error.worker.stopped` say "the three places": they become four.
- **Rows.** `--strict` on the prototype gives 10 problems (9 rows without a decision, 1 orphan). They are exactly the rows that the design lists. No row is missing.

### 6. L2a: the claim "the headers must not change" is not kept on Bun 1.4.5 — minor
- **Evidence.** `GET` with `Range: bytes=0-9`: `main` on 1.4.5 answers 206 with `accept-ranges` and 10 bytes; with L2a, 200 and the whole file. `main` on 1.3.10 was not measured. A download is the same. HEAD now reads the whole file. Any read error, not only a missing file, becomes 404.
- **Change.** Say it in the design, or slice the bytes for a `Range`. Give a 404 only for `ENOENT` and `EISDIR`.

### 7. The fix of L2a rests on the version of Bun in CI, and nothing says so when it changes — minor
- **Evidence.** The first test passes on `main` with 1.4.5. The second one fails without the fix on both versions, but it covers only part B.
- **Change.** Put the version in the comment of the test and in `ci.yml`, beside `bun-version`: raising it leaves the test without proof.

### 8. A second swap can fail after all the work — minor
- **Evidence.** From the code: `settle` ignores that `.last` could not be erased, the release is drawn and compiled whole, and then `mkdir(last)` fails with `EEXIST`, a bare 500 "Internal server error". The design accepts the failure, not that it comes after minutes and without a reason.
- **Change.** Check right after the first `settle` and stop there with a clear error, or use a new name each time and clean by prefix.

### 9. A crash in mid swap, then the Trash, then a restore under another id leaves the paths of another project — minor
- **Evidence.** Reproduced: `.last/release.json` is not seen by `relabel` (`apps/server/src/trash.ts:55`), which renames only `build/release.json`. The next release that fails brings it back: project `una-2` had `paths` and links of `/una/build/…`, now another typeface.
- **Change.** `relabel` treats `build/.last/release.json` the same way. L3 edits this file: agree who does it.

### 10. L2c takes the broken check out of the sum, but the row still asks to mend the font — minor
- **Evidence.** `FbGroup` shows an `ERROR` like a fault: red, open, «Sin arreglo conocido en el lab.» and «Pedir arreglo al agente», which sends "Arregla el problema de Font Bakery…".
- A check that breaks because of a defect of its own breaks each time, so «Repite el QA» can be advice without an end.
- `run_qa` never says whether a release is ready, and `AGENTS.md:74` speaks only of FAIL. With one ERROR the dashboard and `scripts/ci-build.ts` (which blocks on ERROR) say no, and an agent may say yes.
- **Change.** Do not offer the agent for `ERROR`; add ERROR to the rule of `AGENTS.md` and a line to `run_qa`, or list this as out of scope with its reason.

### 11. No way out of a long file check — minor
- **Evidence.** L2d also removes the 300 s of `qa`, which may export first and has no «Detener». The designer who pressed «Ejecutar QA» waits with no limit and no button.
- Also, `useJobs` keeps one export: after starting one in another typeface, the first cannot be stopped, and the second waits behind it.
- **Change.** Say it to the designer, or keep a stop for the part of `qa` that exports.

### 12. Reverting is only possible in reverse order — minor
L2d edits the lines that L2b adds (`replace`, `swap`, `settle`), and its server test looks for `.next`. L2b cannot be reverted alone once L2d is in. The need for L2b is real: without it a stop would leave `build/` empty. L2a and L2c stand alone. Say so under "way back".

## Suspicions, not proved

- **Test 2 of L2a on Windows CI.** `.venv/Scripts/python.exe` is a launcher that starts the real Python and may keep its own copy of the output open. Then `os.close(1)` in the child does not end the pipe, and the test waits its 20 s and fails. Run it on Windows CI before trusting it, or use the interpreter that `sys._base_executable` names.
- **Windows, swap.** Today a release moves nothing. With L2b it moves folders of files just written, which an antivirus likes to hold. More than about 3 s fails a whole export that today would end well.
- **Windows, test of L2d.** It asks for an answer in under 1 s and an empty `build/` right after killing the process; `erase` retries and then ignores a file still held. It may be unstable there.
- **Firefox and WebKit.** I recall that Firefox ends a request without an answer after 300 s by default, and reports of WebKit doing it earlier. `README.md:209` says the lab is tested with WebKit and not with Firefox. If either is so, finding 4 is a blocker for L2d.
- **Part B of L2a** covers an output that ends, not one that fails with an exception inside the `for await`; that case would still wait for the limit. A `try/finally` covers both.

## Checked and sound

- B077 on `main` with 1.3.10: hangs (60 s, no answer); on 1.4.5 it passes. With A alone it passes; with B alone it is a quick 500, as the design says.
- With A and B on 1.3.10: after a download, events opened and closed, `render.png`, a preview abandoned, and lettering exported and downloaded as PNG, SVG and PDF, the drawing, preview and compile processes all still answered. No other route sends a `Bun.file`.
- Paths outside `build/`, folders and missing files: 404, same as before. Size: the lettering exports tried were 0.2 to 1.2 MB, more than the "hundreds of KB" of the design, and no problem in memory.
- Part B does not loop by itself: each replacement ends one job, and an idle process is started again only by the next job. L2a is internal.
- The test of L2b fails on `main` for the reason given and passes with the change.
- `settle` and `swap`, copied and stopped at each step, and the repair stopped at each step again (1,600 combinations): always the whole old release or the whole new one. The only leftover is the one the design declares.
- `build/lettering/` is erased by a release today, and nothing in the dashboard lists it as part of a release.
- Both halves of a family are written in one swap, in the folder of the one asked for, so one half that fails changes nothing.
- 40 stops spread over an export: answer in under 0.4 s each time, previous files the same, no compiler process left over, and the next export worked.
- `cut` compares the job itself: neither an agent nor a preview can lose its job through it, and `build_release` passes no signal. An agent has no way to stop the designer's export.
- The whole suite on Bun 1.3.10 with the four together: 887 pass, 0 fail. `tsc` clean on both projects.
- PR 3 and PR 9: the design adds no new HTTP error of its own except the reuse in finding 5. The conflicts are by lines, as it says.

## Not checked

Windows, macOS, Firefox, WebKit; each pull request alone against `--strict` and the whole suite; `identity.ts`; a real Font Bakery ERROR; a stop in the second half of a family.
