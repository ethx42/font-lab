# AGENTS.md: how to operate Font Lab

Font Lab is a type-design lab. A human designer owns the font; agents speed up the foundry work around it (art direction, exploration, optical corrections, spacing and kerning, engineering, QA). This file is for any coding agent or harness (Claude Code, Codex, Cursor, Copilot, opencode, Gemini, Devin, DeepSeek Harness…) that drives the lab or edits this repo.

## Connect

1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server does not answer, ask the user to start it. Don't start a second copy. If it says the answer did not arrive, the change may have been made: do what the message says before you call the tool again.
2. Use the `font-lab` MCP server. Project-level configs are committed for the harnesses that support them, and `bun run mcp:config <harness>` prints the entry for the rest (see README, "Use with your agent harness").
3. Pick the project by asking: call `list_projects`, then `use_project {"project": "<id>"}`. Every tool also accepts an optional `project`. Never edit `.mcp.json`, `.env` or `projects/` to switch projects.
4. A new typeface: when the designer asks for one, `list_starts` (pass ids in `draw` to see them in their own word), then `create_project`. It never touches an existing project. The starting points live in `packages/lettering/src/starts.ts`; the gallery, the API and the MCP server all read that list.

## Hard rules

- **Draw only as a proposal.** Glyphs come from a parametric engine (skeletons, stroke expansion, per-master params), and the designer may retouch or draw any letter; the drawing is stored in the font. You may draw too, with `draw_glyph`, `add_glyph`, `complete_alphabet` and the `retouch` of `set_glyph_edit`: these always create a proposal, even in `auto` mode. Try the knobs and the per-glyph deltas first, and never redraw a letter the designer drew unless they ask. Everything else goes through the tools as well: don't write glyph files by hand and don't edit `projects/*/project.json`, because the server owns revisions and history. Lettering pieces never store geometry.
- **Deleting is the designer's.** Projects are deleted, restored and erased for good only from the dashboard (deleting moves them to `projects/_papelera`; only the designer empties it): no tool does it, and you must not call that API or move those folders.
- **So is recovering a damaged file.** When `list_projects`, `list_lettering` or any other tool answers that a typeface or a piece cannot be opened, tell the designer what it says and leave its folder as it is, and the same with a damaged save of a history, whatever its message says of a backup copy: no tool repairs one, and you must not call that API (`…/repair`). One that needs a newer lab, or is not understood, is not repaired at all.
- **Propose, don't overwrite.** Mutating tools create proposals in the default `propose` mode, and the designer accepts or rejects them in the dashboard. `auto` mode only applies changes when the designer started the server with `FONTLAB_ALLOW_AUTO=1`; otherwise it leaves proposals too, and the answer says so. Don't switch to `auto` mode, and don't accept or reject proposals unless the designer explicitly asks.
- **Look before you judge.** Never assess letterforms from numbers alone. Render, look at the image, then critique.
- **Small, coherent moves.** Make a few well-argued proposals, not a batch of simultaneous changes. Keep masters coherent along the weight axis. Discrete params (terminal, serif) apply to the whole family.
- **Respect the library.** Not every param applies to every library (sans, deco, elastic, fractura). When `propose_params` warns that a change has no visible effect, drop it.

## The loop

1. **Read:** `get_project` (brief, axes, masters, glyph edits, open proposals), plus `list_proposals` and `list_history` when continuing earlier work.
2. **Look:** `render_specimen` with text that exercises the question (`nnonoo HHOHOO` for rhythm, `nnXnn ooXoo` for one glyph in context, real words for colour), or `generate_variations` for a contact sheet.
3. **Critique:** say what you see: stroke contrast, counters, overshoot, spacing, weight progression across masters. Tie it to the brief.
4. **Propose:** one change per proposal, with a rationale that cites the render.
5. **Verify:** `render_specimen {"proposalId": "…"}` and check the proposal does what you intended. Then `run_checks {"proposalId": "…"}` lists what it makes worse and better, in the words the designer reads on its card. If either says otherwise than you meant, say so.
6. **Report:** what you looked at, what you saw, the proposal ids, and what the designer should check. Answer in the user's language.

### Drawing a letter

1. `get_outline {glyph}` for the letter or a related one (n for h m u, o for c e d, H for E, O for Q): the path per master, the points with their roles, the lines and the stem, with an image.
2. Draw. Few points, at the extremes, with straight handles there; stems from n or H, curves and overshoot from o or O. Coordinates are font units with y up, the same ones `get_outline` gives.
   - `masters: {id: {d, adv}}` is an outline. The same commands in the same order on every master. With some masters missing, each point of the missing ones moves as the same point of the current letter (or of `like`) does between those masters; when the structure differs the tool refuses and says why.
   - `strokes: [{d, ws?, ends?}]` is a skeleton: the knobs dress it, so every weight comes by itself. Best for a new structure.
3. Look at the image it returns (the letter in context on every master) and read what the proof marks: kinks, missing extremes, crooked handles, crossings, stems and overshoot. Correct and propose again; say which proposal replaces which.
4. `add_glyph` adds alternates (`a.ss01`), ligatures (`f_i`), small caps (`a.sc`) or a new character. The name turns the OpenType feature on.

5. `complete_alphabet` finishes an alphabet once n o H O are drawn: knobs read from them, letters built from their parts, the rest from those knobs. One proposal per group, to accept in any order; it never touches a drawn letter. Look at the sheet and correct the weakest letters one by one.

A letter the font does not have yet (empty canvas) shows as a faint grey guide in the renders, and the text lists it.

## Roles

The in-app agent gives each role only the tools of its stage. Through MCP you see every tool, so keep to the role you were asked to play.

| Role | Mission | Tools | Designer gate |
|---|---|---|---|
| Art director | Brief → family DNA, judged on n o H O a e | `set_brief`, `propose_params`, `generate_variations`, `set_skin`, `run_checks` | approves the DNA and the control glyphs |
| Explorer | Variants around the current direction; propose the strongest | `generate_variations`, `propose_params`, `set_skin`, `run_checks` | picks or crosses |
| Drafter | Per-glyph optical corrections; draws a letter or an alternate when the knobs cannot | `get_outline`, `set_glyph_edit`, `draw_glyph`, `add_glyph`, `complete_alphabet`, `run_checks` | final corrections, every drawing |
| Spacer / kerner | Rhythm: sidebearings, modest manual kerning (well under 40 % of the advance) | `solve_spacing`, `set_glyph_edit`, `set_kerning`, `run_checks` | signs off on pairs |
| Engineer | Metadata, OpenType features, release build | `set_meta`, `set_features`, `build_release` | none |
| QA auditor | OTS + Font Bakery; report FAILs first; never change the design | `run_checks`, `build_release`, `run_qa` | decides the release |

Every role also reads with `get_project`, `render_specimen`, `list_history` and `list_proposals`. `restore` brings back an earlier revision, also as a proposal.

## Lettering

One-off compositions (logotypes, titles such as "nasqa") stored per project in `projects/<id>/lettering/<name>.json` with their own history. Letters come from any font project (`source: {"kind":"font","project":"<id>"}`) from the organic brush (`{"kind":"organic"}`: whips, branches, membranes, nests, drips) or from the liquid species (`{"kind":"liquid"}`: all of Latin Core, unicase, knobs in the `liquid` section). Finishes: `mono`, `engrave` (Grabado), `silver` (Plata, airbrushed graphite), `chrome` (Cromo, polished tubes), `liquid` (Cromo líquido, high-key inflated chrome: dark ink on a light background). `silver` and `chrome` are shaded pixel by pixel (`material.ts`), so their SVG and PDF hold that image; `mono` and `engrave` are the vector ones. `layout.mirror: true` mirrors the grown organism about the word's axis (emblems).

- MCP only (not in in-app agent roles): `list_lettering`, `list_commissions` (characters pieces asked for and nobody drew), `compose_lettering`, `reroll_letter`, `render_lettering`, `export_lettering`.
- `compose_lettering {name, patch}` merges the patch per section (`{"style": {"grow": 0.8}}` keeps the other style knobs); a new composition needs `patch.text`. Like font tools, it creates a lettering proposal unless the mode is `auto` and the lab allows it (`FONTLAB_ALLOW_AUTO=1`), and returns a preview image: look at it before the next change, and judge against the brief and `propuestas/analisis-espina.md` §8.
- A lettering proposal holds the whole piece, so proposals for one piece do not add up: put every change in one patch, or say which proposal the new one replaces. `list_proposals` lists them too, with the revision each was made on and the one the piece has now; accepting one that is out of date would undo what was saved since, so propose yours again, and tell the designer about anybody else's. Look at one with `render_lettering {"proposalId": "…"}`.
- `reroll_letter {name, index}` re-seeds one letter; only its connections to neighbours change. Use it to fix a single weak form instead of changing the global seed. `letters[i].grow` / `letters[i].web` give one organic letter its own growth and web budget (loosen a crowded letter without thinning the rest).
- Never write SVG paths or composition files by hand; the composition model carries knobs and seeds, never geometry. Caps: text ≤ 40, canvas ≤ 4000 px, a point budget per composition and a time budget per render.

## QA gates (release)

- OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL (`run_qa`, which takes minutes). Review WARNs; they don't block.
- Vertical metrics follow Google Fonts practice (typo = hhea ≈ 1.2 em, line gap 0, `USE_TYPO_METRICS`, family-wide usWin).
- Interpolation stays compatible: masters share topology, so prefer param and delta changes that keep it.
- The variable font gives back what the engine draws: where blending the masters strays, the release adds supports, sources for single letters at the weights they need (`packages/engine/src/supports.ts`). They are never stored, static fonts do not read them, and `compat.path` lists what stays out. `bun scripts/fidelity.ts [start or project]` measures the compiled file.
- Kerning is class-based and moderate; coverage at least Latin Core with Spanish. An empty canvas releases only what is drawn (typing the missing case gives the one there is) and lists the rest. `brief.intent: "experimental"` leaves out the legibility and coverage checks, never the ones about the file.
- Report QA results as they are. Never call a release ready while it has a FAIL.

## Done means (every pull request)

Each pull request says how it meets these, with evidence, or says plainly what it does not meet.

1. **Value.** One sentence: what the designer or an agent can do now that they could not, or do better. If there is none, don't build it.
2. **Reliable.** A bug gets a test that fails without its fix. New behaviour is tested at its limits, and on what must be refused. Saved fonts and pieces draw the same: `bun scripts/identity.ts` on main and on the branch, on one machine. Never remove or loosen a test to get green.
3. **Tried by a person's path.** What the designer sees is used in a real browser, start to finish: create, change, undo, reload, a failed save, the keyboard, an empty and a full project, console clean. Every error says in plain Spanish what happened and what to do. No work is ever lost silently.
4. **Good for agents.** What the dashboard can do, a tool can do, unless it is the designer's own decision (accepting, rejecting, deleting). Tools are tried through the MCP server: the description is enough to use them, errors say how to fix the call, and changes arrive as proposals.
5. **Fast.** Measure before and after what the change touches (dragging a point, preview, release). Dragging stays within one frame. A slower number is explained or fixed.
6. **Maintainable.** One source for each rule, no copies between server and dashboard. A new library, skin, species or finish is a module plus its registration, never a special case in the core. No dependency without a reason in the pull request.
7. **Reviewed by someone else.** A fresh subagent that did not write it reviews the diff against this list and tries to break it. Real findings are fixed, and the rest are listed.
8. **Letterforms are looked at.** Sheets at several weights and sizes, judged against the brief. The designer has the last word on quality.

## Editing the repo (coding agents)

- Stack: Bun workspaces + TypeScript (`packages/engine`, `apps/server`, `apps/mcp`, `apps/web`) and a Python pipeline in `pipeline/` (uv, fontTools).
- Checks before you call work done: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `bun run test` (every test file in parallel; `bun run test <path filter> --jobs=N` narrows it). Run `bun run e2e` too (a minute, in a real browser) after touching saving, undo, switching typefaces or pieces, or the release.
- Texts people or agents read have a decision in `docs/copy-audit/decisions/`: after changing one, run `bun scripts/copy-audit/check.ts --decisions` and read its warnings. If "Copy audit" is red on main, fix it before the next merge: the merge after that no longer sees it. (Until PR 10 of the copy plan.)
- CI: ubuntu and windows must be green to merge a pull request; macOS runs the same steps on every merge to main. If macOS is red on main, fix it before anything else is merged; "not acquired by Runner" means GitHub had no machine, so rerun it later.
- The tool contracts live in `apps/server/src/specs.ts` (lettering: `apps/server/src/lettering/specs.ts`) and are shared by the HTTP API, the in-app agent and the MCP server. Change them there, once. `mutating`, `gated` and `builds` say what a call leaves on the disk: the hints a harness reads before it asks for permission, and what the read-only demo lets through, both follow from them (`effectOf`).
- Whether OpenType features compile is asked of the compiler itself, and only in `apps/server/src/features.ts`: a proposal that would leave them broken is refused when it is made and when it is accepted. It is asked of a font without drawings (`hollowIR`), built as a release builds it, variable font included, in a process of its own with a limit of memory: code that goes over it is refused, and that is remembered. Each check has a process that has done no other, because what one leaves behind may make the next one fail (`most` in `worker.ts`). On Windows, where the limit is the system's (`pipeline/fontlab/job.py`), Python says it just before; a lack of memory of the whole computer is a failure of the lab, not a verdict. Time is never a verdict on the code, because it depends on the computer: the answer is then that there was none, nothing is remembered, and the check goes on for the next one who asks. It is asked with no lock held, once per answer, and only of a change that can alter it: `basisOf` says which, and the accept compares it again under the lock. An accept has to answer within the 15 s that the page waits. The designer's own saves and restores are never asked about, and a compiler that does not answer is a failure of the lab, not a verdict.
- A request that changes something may carry an `Idempotency-Key`: sent again, it gets the same answer and is done once, except for a failure of the lab (5xx) that changed nothing, which is tried again (`apps/server/src/calls.ts`, in memory while the lab runs: the last 10,000 keys, and 64 MB of answers). Whoever sends one again adds the `X-Lab-Run` of the first time, so that a lab that cannot know refuses instead of doing it; the MCP server does both.
- An accept that the lab itself does not answer (in time, at all, or only its proxy does) may have been done: `acceptOnce` (`apps/web/src/lib/accepts.ts`), for typefaces and pieces, asks again with the same key and then how the proposal stands, and never says that nothing happened.
- A failure of the lab (5xx) whose words are for the designer is `{error, code, again}`. The codes, and whether the same request sent again can help, are in `packages/lettering/src/refusals.ts` and nowhere else; `HttpError` takes no 5xx without its code, or `null` when nobody is meant to read it, and with a code marked `case` whoever throws it says `again`.
- A blocked release or QA (something in the typeface keeps it from going out) answers `409 {error, code, data}`, never `again`; the codes and their sentences are in `packages/lettering/src/blocked.ts`. A blocked QA also carries `kept`, as other QA answers that fail do.
- A save of the history that cannot be opened or used answers `{error, code: 'save-unopenable', data}` (422, or 404 when its file is missing), and never `trouble`, which is the document's own. The code, its `data` and its sentences are in `packages/lettering/src/saves.ts`, and `openSave` (`apps/server/src/repair.ts`) is the one reader: whoever will use the save says so (`Purpose`), and it is then held to what the door asks (`examine`).
- A new lettering species is its own module plus one entry in `packages/lettering/src/species/index.ts` (how it draws, its forms, its knobs, how it breeds) and one in `species/manifest.ts` (its `source` and document section). A new finish is its kind in `FinishSchema`, an entry in `finishes.ts` and a painter in `render.ts` and `pdf.ts`; TypeScript lists what is missing. Then describe either in `apps/server/src/lettering/specs.ts` for the agents.
- A species that can be a typeface also registers a glyph library with the engine (`registerLibrary`, see `packages/lettering/src/liquid/library.ts`). The project stores knobs and a seed; `POST /api/projects/from-piece` creates it once the fitness report passes, and Release refuses a family that owes characters. Anything that draws such a project must import it, the drawing process included (`apps/server/src/ir.cli.ts`). `packages/lettering/src/libraries.ts` imports them all. A skin (`registerSkin`, `packages/lettering/src/skins`) is the lighter way in: a finish over any library that the project stores as id, seed and knobs; mark it `static` when its structure changes with the weight. Osario (`packages/lettering/src/osario`) is a library with no pieces behind it: it dresses the engine's skeletons as pierced bone, its knobs are the DNA's own, and it is one of the starting points.
- A glyph library signs itself in with `registerLibrary` and says there everything the engine must know of it (`GlyphLibrary` in `packages/engine/src/libraries.ts`); no core file asks for a library by name. Add its typeface to `scripts/ci-fonts.ts`, or CI fails.
- A typeface comes in with the places of its masters and instances whole, every axis said: `wholePlaces` (`packages/engine/src/project.ts`). A new way in calls it, and so does whoever adds an axis to a typeface in memory: the page has no single step that would do it for them. What it completes is not written to the disk by reading, and a file and its history are completed alike, or the next change is refused as made on another version.
- What a change makes better or worse has one source, `packages/engine/src/judge.ts`: the Criadero (`verdict`), the dashboard and `run_checks` (`judge`) read the same exam and limits, and the sentences are written there. It compares shapes: say "se parecen más", never that a font reads better. Move a threshold only after `bun scripts/juez.ts` (small random changes; hardly any should raise a notice) and a look at its sheets.
- The stroke of new sans fonts (`edge: 'exact'`, `packages/engine/src/edges.ts`) has its reasons and its rules in `docs/superpowers/specs/2026-12-26-exact-stroke-design.md`: read it before touching a stroke or a sans letter.
- Lettering geometry and rendering live in `packages/lettering` (pure TS, no DOM; design: `docs/superpowers/specs/2026-12-20-lettering-design.md`). Only `engine-adapter.ts` imports `@lab/engine`.
- Secrets live only in the repo's `.env` (see `.env.example`). Never export provider keys globally, and never commit `.env`.
- Generated output (`out/`, `projects/*/build/`) is not versioned.
