# AGENTS.md: how to operate Font Lab

Font Lab is a type-design lab. A human designer owns the font; agents speed up the foundry work around it (art direction, exploration, optical corrections, spacing and kerning, engineering, QA). This file is for any coding agent or harness (Claude Code, Codex, Cursor, Copilot, opencode, Gemini, Devin, DeepSeek Harness…) that drives the lab or edits this repo.

## Connect

1. The lab must be running: `bun run dev` (API on http://127.0.0.1:4317, dashboard on http://localhost:5317). If a tool says the server is not reachable, ask the user to start it. Don't start a second copy.
2. Use the `font-lab` MCP server. Project-level configs are committed for the harnesses that support them, and `bun run mcp:config <harness>` prints the entry for the rest (see README, "Use with your agent harness").
3. Pick the project by asking: call `list_projects`, then `use_project {"project": "<id>"}`. Every tool also accepts an optional `project`. Never edit `.mcp.json`, `.env` or `projects/` to switch projects.
4. A new typeface: when the designer asks for one, `list_starts` (pass ids in `draw` to see them in their own word), then `create_project`. It never touches an existing project. The starting points live in `packages/lettering/src/starts.ts`; the gallery, the API and the MCP server all read that list.

## Hard rules

- **Never draw outlines.** Glyphs come from a parametric engine (skeletons, stroke expansion, per-master params). You shape a font only through the tools: master params, per-glyph deltas (param deltas, skeleton nudges, sidebearings), kerning, metadata, OpenType features and the brief. Don't write Bézier points, SVG paths or glyph files by hand, and don't edit `projects/*/project.json` directly: the server owns revisions and history.
- **Propose, don't overwrite.** Mutating tools create proposals in the default `propose` mode, and the designer accepts or rejects them in the dashboard. Don't switch to `auto` mode, and don't accept or reject proposals unless the designer explicitly asks.
- **Look before you judge.** Never assess letterforms from numbers alone. Render, look at the image, then critique.
- **Small, coherent moves.** Make a few well-argued proposals, not a batch of simultaneous changes. Keep masters coherent along the weight axis. Discrete params (terminal, serif) apply to the whole family.
- **Respect the library.** Not every param applies to every library (sans, deco, elastic, fractura). When `propose_params` warns that a change has no visible effect, drop it.

## The loop

1. **Read:** `get_project` (brief, axes, masters, glyph edits, open proposals), plus `list_proposals` and `list_history` when continuing earlier work.
2. **Look:** `render_specimen` with text that exercises the question (`nnonoo HHOHOO` for rhythm, `nnXnn ooXoo` for one glyph in context, real words for colour), or `generate_variations` for a contact sheet.
3. **Critique:** say what you see: stroke contrast, counters, overshoot, spacing, weight progression across masters. Tie it to the brief.
4. **Propose:** one change per proposal, with a rationale that cites the render.
5. **Verify:** `render_specimen {"proposalId": "…"}` and check the proposal does what you intended. If it doesn't, say so.
6. **Report:** what you looked at, what you saw, the proposal ids, and what the designer should check. Answer in the user's language.

## Roles

The in-app agent gives each role only the tools of its stage. Through MCP you see every tool, so keep to the role you were asked to play.

| Role | Mission | Tools | Designer gate |
|---|---|---|---|
| Art director | Brief → family DNA, judged on n o H O a e | `set_brief`, `propose_params`, `generate_variations` | approves the DNA and the control glyphs |
| Explorer | Variants around the current direction; propose the strongest | `generate_variations`, `propose_params` | picks or crosses |
| Drafter | Per-glyph optical corrections | `set_glyph_edit`, `run_checks` | final corrections |
| Spacer / kerner | Rhythm: sidebearings, modest manual kerning (well under 40 % of the advance) | `solve_spacing`, `set_glyph_edit`, `set_kerning`, `run_checks` | signs off on pairs |
| Engineer | Metadata, OpenType features, release build | `set_meta`, `set_features`, `build_release` | none |
| QA auditor | OTS + Font Bakery; report FAILs first; never change the design | `run_checks`, `build_release`, `run_qa` | decides the release |

Every role also reads with `get_project`, `render_specimen`, `list_history` and `list_proposals`. `restore` brings back an earlier revision, also as a proposal.

## Lettering

One-off compositions (logotypes, titles such as "nasqa") stored per project in `projects/<id>/lettering/<name>.json` with their own history. Letters come from any font project (`source: {"kind":"font","project":"<id>"}`) from the organic brush (`{"kind":"organic"}`: whips, branches, membranes, nests, drips) or from the liquid species (`{"kind":"liquid"}`: all of Latin Core, unicase, knobs in the `liquid` section). Finishes: `mono`, `engrave` (Grabado), `silver` (Plata, airbrushed graphite), `chrome` (Cromo, polished tubes), `liquid` (Cromo líquido, high-key inflated chrome: dark ink on a light background). `silver` and `chrome` are shaded pixel by pixel (`material.ts`), so their SVG and PDF hold that image; `mono` and `engrave` are the vector ones. `layout.mirror: true` mirrors the grown organism about the word's axis (emblems).

- MCP only (not in in-app agent roles): `list_lettering`, `list_commissions` (characters pieces asked for and nobody drew), `compose_lettering`, `reroll_letter`, `render_lettering`, `export_lettering`.
- `compose_lettering {name, patch}` merges the patch per section (`{"style": {"grow": 0.8}}` keeps the other style knobs); a new composition needs `patch.text`. Like font tools, it creates a lettering proposal unless the mode is `auto`, and returns a preview image: look at it before the next change, and judge against the brief and `propuestas/analisis-espina.md` §8.
- `reroll_letter {name, index}` re-seeds one letter; only its connections to neighbours change. Use it to fix a single weak form instead of changing the global seed. `letters[i].grow` / `letters[i].web` give one organic letter its own growth and web budget (loosen a crowded letter without thinning the rest).
- Never write SVG paths or composition files by hand; the composition model carries knobs and seeds, never geometry. Caps: text ≤ 40, canvas ≤ 4000 px, a point budget per composition and a time budget per render.

## QA gates (release)

- OTS PASS on every TTF and WOFF2, and Font Bakery `universal` with 0 FAIL (`run_qa`, which takes minutes). Review WARNs; they don't block.
- Vertical metrics follow Google Fonts practice (typo = hhea ≈ 1.2 em, line gap 0, `USE_TYPO_METRICS`, family-wide usWin).
- Interpolation stays compatible: masters share topology, so prefer param and delta changes that keep it.
- Kerning is class-based and moderate; coverage at least Latin Core with Spanish.
- Report QA results as they are. Never call a release ready while it has a FAIL.

## Editing the repo (coding agents)

- Stack: Bun workspaces + TypeScript (`packages/engine`, `apps/server`, `apps/mcp`, `apps/web`) and a Python pipeline in `pipeline/` (uv, fontTools).
- Checks before you call work done: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `bun run test` (every test file in parallel; `bun run test <path filter> --jobs=N` narrows it).
- CI: ubuntu and windows must be green to merge a pull request; macOS runs the same steps on every merge to main. If macOS is red on main, fix it before anything else is merged; "not acquired by Runner" means GitHub had no machine, so rerun it later.
- The tool contracts live in `apps/server/src/specs.ts` (lettering: `apps/server/src/lettering/specs.ts`) and are shared by the HTTP API, the in-app agent and the MCP server. Change them there, once.
- A new lettering species is its own module plus one entry in `packages/lettering/src/species/index.ts` (how it draws, its forms, its knobs, how it breeds) and one in `species/manifest.ts` (its `source` and document section). A new finish is its kind in `FinishSchema`, an entry in `finishes.ts` and a painter in `render.ts` and `pdf.ts`; TypeScript lists what is missing. Then describe either in `apps/server/src/lettering/specs.ts` for the agents.
- A species that can be a typeface also registers a glyph library with the engine (`registerLibrary`, see `packages/lettering/src/liquid/library.ts`). The project stores knobs and a seed; `POST /api/projects/from-piece` creates it once the fitness report passes, and Release refuses a family that owes characters. Anything that draws such a project must import it, workers included (`apps/server/src/ir.worker.ts`). `packages/lettering/src/libraries.ts` imports them all. Osario (`packages/lettering/src/osario`) is a library with no pieces behind it: it dresses the engine's skeletons as pierced bone, its knobs are the DNA's own, and it is one of the starting points.
- Lettering geometry and rendering live in `packages/lettering` (pure TS, no DOM; design: `docs/superpowers/specs/2026-12-20-lettering-design.md`). Only `engine-adapter.ts` imports `@lab/engine`.
- Secrets live only in the repo's `.env` (see `.env.example`). Never export provider keys globally, and never commit `.env`.
- Generated output (`out/`, `projects/*/build/`) is not versioned.
