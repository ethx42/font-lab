# Font Lab: an agentic type-design lab

English · [Español](README.es.md)

Font Lab is a lab for designing and producing custom fonts: web first, plus TTF for apps and desktop, with maximum compatibility and an author's hand in the design. The designer experiments and decides. Agents (Claude) speed up the foundry work around that: art direction from a brief, exploration, optical corrections, spacing and kerning, engineering, QA and release. Every agent change is a visible, reversible proposal.

Glyphs are not drawn freehand, by people or by the model. They come out of a parametric engine (skeletons, stroke expansion and per-master DNA), so every master stays compatible for interpolation, and the designer and the agents edit the same font: parameters plus per-glyph deltas.

## Prerequisites

- [Bun](https://bun.sh) 1.3 or newer
- [uv](https://docs.astral.sh/uv/) and Python 3.12 or newer (uv installs Python 3.12 if it is missing)
- Optional: [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) for read-only sharing, and [Playwright](https://playwright.dev) for cross-browser checks
- Optional: [Claude Code](https://docs.claude.com/en/docs/claude-code) to drive the lab through MCP

Developed and tested on macOS (Apple Silicon).

## Quick start

```sh
bun run setup   # bun install, then uv sync in pipeline/
bun run dev     # API on http://localhost:4317, dashboard on http://localhost:5317
```

Open http://localhost:5317. The sample projects in `projects/` load right away. If `projects/` is empty, the server creates the `demo` project (Lab Sans) on first start.

Checks:

```sh
bunx tsc -p tsconfig.json     # engine, server, MCP, scripts
bunx tsc -p apps/web          # dashboard
bun test packages apps/server
```

### Configuration

Everything works without configuration. To change defaults, copy `.env.example` to `.env` in the repo root. The server reads `ANTHROPIC_API_KEY` straight from that file and never from the global environment. Bun loads the same file when it starts the API, so `PORT` and the `FONTLAB_*` server variables apply too. See `.env.example` for the full list, including the variables that live elsewhere (`LAB_API` for Vite, the MCP variables in `.mcp.json`).

Security defaults: the API binds to `127.0.0.1` (set `HOST` to expose it), mutating routes require `Content-Type: application/json` and reject foreign `Origin` headers (extra origins via `FONTLAB_CORS`), OpenType `include` statements are refused, and autonomous agent runs (`mode: "auto"`) are disabled unless `FONTLAB_ALLOW_AUTO=1`.

## Architecture

```
packages/engine   Pure TypeScript (browser + Bun): geometry, strokes, params, glyphs, libraries, kerning, checks, FontIR
pipeline/         Python (uv): fontTools (FontBuilder, joint cu2qu, varLib), skia-pathops, OTS, Font Bakery
apps/server       Bun + Hono (:4317): JSON projects, history, proposals, persistent Python worker, preview, release, QA, SSE, in-app agent
apps/web          React + Vite (:5317): dashboard (Tester, Glyphs, Glyph, Rhythm, Variations, Release)
apps/mcp          stdio MCP server: a thin client of the HTTP API with the same tool registry
projects/<id>/    project.json (source of truth), history/<rev>.json, proposals.json, build/ (release output, not versioned)
scripts/          proof sheets and pipeline spikes; output goes to out/ (not versioned)
```

The engine produces a `FontIR`. The worker (`python -m fontlab.worker`, JSON lines over stdin/stdout) compiles it to static and variable TTF/WOFF2, Latin subsets, `fonts.css` and `specimen.html`. The dashboard draws SVG straight from the engine, so sliders respond instantly, and it also loads the real font compiled by the server through `FontFace`.

## Glyph libraries

`Project.library` applies to the whole family:

- **sans** (default): skeleton-based parametric sans. Latin Core / latin-es charset, `wght` axis 300–800 with Light, Regular and Bold masters. This is the `demo` project (Lab Sans).
- **deco**: geometric unicase display system (`decoProject(id, direction)` in the engine).
  - **Prisma**: equilateral triangles and circles, massive stems, cuts at 0° and 45°. Axes `wght` 400–900 and `STEN` 0–100, which goes from solid to **Esténcil** (stencil).
  - **Órbita**: rounded vertices, arc cuts, a more legible unicase (`wght` 400–900).
  - **Sigilo**: sacred-geometry monoline, hairline to medium (`wght` 100–500).
- **elastic**: **Cubierta**, an elastic monoline display face: roofs, a shared floor line and a skyline built with `calt` (plus `ss01`). In a project, weight drives the stroke, and width and cap height drive the box. Vertical metrics come from the ink. The full `wdth × HGHT × ROOF` variable font (27 masters) is built with `bun scripts/cubierta.ts build`.
- **fractura**: **Quebrada**, a display fraktur: broad nib at 40°, curves broken into facets, diamond terminals, compact counters, 13° oblique, `wght` 400–900, and `ss01` "Relieve" (a chiselled groove in every main stroke). Full Spanish coverage (`fracturaProject(id)` in the engine).

`POST /api/projects {family}` creates a sans project. To switch library, `PUT /api/projects/:id` with the project and `library: 'deco' | 'elastic' | 'fractura'`. Example projects for every library ship in `projects/`.

## Working with agents

The roles are the stages of a type foundry. Each one reads the project and looks at renders (`get_project`, `render_specimen`, `list_history`, `list_proposals`) before giving an opinion, and each one only gets the tools of its stage (`apps/server/src/agent.ts`):

| Role | Mission | Own tools | Designer gate |
|---|---|---|---|
| Art director (`art-director`) | Brief → family DNA, judged on n o H O a e | `set_brief`, `propose_params`, `generate_variations` | approves the DNA and control glyphs |
| Explorer (`explorer`) | Variants around the current direction, proposes the best | `generate_variations`, `propose_params` | picks or crosses |
| Drafter (`drafter`) | Per-glyph optical corrections (deltas, nudges, sidebearings) | `set_glyph_edit`, `run_checks` | final corrections |
| Spacer/kerner (`spacer`) | Rhythm: sidebearings and moderate manual kerning | `set_glyph_edit`, `set_kerning`, `run_checks` | signs off model pairs |
| Engineer (`engineer`) | Metadata, OpenType features, release | `set_meta`, `set_features`, `build_release` | none |
| QA auditor (`qa`) | OTS + Font Bakery, reports FAILs first, never changes the design | `run_checks`, `build_release`, `run_qa` | decides the release |

In `propose` mode every change becomes a proposal with its rationale. The designer previews it and accepts or rejects it in the dashboard. Everything lands in the history with its author (`designer` or `agent:<role>`) and can be restored.

There are two surfaces over the same 15 tools: `get_project`, `set_brief`, `propose_params`, `generate_variations`, `set_glyph_edit`, `set_kerning`, `set_meta`, `set_features`, `render_specimen`, `run_checks`, `build_release`, `run_qa`, `list_history`, `list_proposals`, `restore`.

### MCP with Claude Code (no API key)

`.mcp.json` registers the `font-lab` server (`bun apps/mcp/src/index.ts`). Start the lab with `bun run dev`, then open Claude Code in the repo and approve the project MCP server. It is configured through environment variables in `.mcp.json`, not by the model:

| Variable | Purpose |
|---|---|
| `FONTLAB_URL` | lab API (default `http://localhost:4317`) |
| `FONTLAB_PROJECT` | default project (`demo`); every tool also takes `projectId` |
| `FONTLAB_MODE` | `propose` (changes become proposals) or `auto` (applied as new revisions) |
| `FONTLAB_AUTHOR` | author recorded in the history |

### In-app agent (optional)

The agents panel in the dashboard (and `POST /api/agent/run {projectId, goal, role, mode}`) calls the Claude API directly. It needs `ANTHROPIC_API_KEY` in a repo-local `.env`. Do not export the key in your shell profile or through direnv: the server never reads it from there, and a global key also overrides a Claude Code subscription login. Without a key everything else works and the panel explains what is missing. The model defaults to `claude-opus-5-5` (`FONTLAB_MODEL`).

## Release QA and compatibility criteria

- OTS PASS on every binary (TTF and WOFF2) and Font Bakery `universal` with 0 FAIL. Both run from the Release tab, `POST /api/projects/:id/qa` or the `run_qa` tool. WARNs are listed for review; the bar is 0 FAIL.
- Vertical metrics per Google Fonts: typo = hhea ≈ 1.2 em with line gap 0, `USE_TYPO_METRICS`, and usWin = bounding box of the whole family (identical across statics).
- `fsType` 0 for open licenses and 8 for proprietary ones. RIBBI names (1/2) plus typographic names (16/17), Windows platform only.
- No manual hinting: `prep` with smart dropout control, plus `gasp`.
- WOFF2 as the only web format: a variable font with STAT, static fallbacks under `@supports not (font-variation-settings: normal)`, and `latin` subsets.
- CSS with `font-display: swap` and a local fallback (Arial/Helvetica) with `size-adjust` and ascent, descent and line-gap overrides, to avoid layout shift.
- Class-based kerning, values under ~40 % of the advance. Latin Core coverage.
- Cross-browser: WOFF2 files loaded with `FontFace` must reproduce the engine's advances at every master. Verified in Chromium and WebKit with a 0 px difference at 1000 px.

## Scripts

| Command | What it does |
|---|---|
| `bun run setup` | install JS dependencies and the Python pipeline |
| `bun run dev` | API (watch mode) and dashboard together |
| `bun run server` / `bun run web` | each half on its own |
| `bun run mcp` | MCP server over stdio (Claude Code starts it from `.mcp.json`) |
| `bun run share:prep` | the whole lab in read-only mode (see below) |
| `bun run test` / `bun run test:server` | engine tests / server tests |
| `bun run spike` | first parametric spike: n o H O a e in six variants |

Scripts in `scripts/` run from the repo root and write to `out/`:

- `bun scripts/proof.ts`: proof sheets and structural checks for the sans library (`--v=Regular,Black`, `--only=a,b,c`, `zoom '{"weight":165}' a b c`).
- `bun scripts/deco-proof.ts prisma|estencil|orbita|sigilo|board|grid`: deco proposal sheets.
- `bun scripts/deco-release.ts prisma|orbita|sigilo`: compile a deco direction through the pipeline and run QA.
- `bun scripts/cubierta.ts alfabeto|sistema|zoom A M Ñ|check|build`: Cubierta proofs and the full variable release.
- `spike.ts`, `zoom.ts`, `slice.ts`, `contract.ts`: early engine and worker spikes.

## Read-only sharing

`bun run share:prep` starts the lab with `FONTLAB_READONLY=1`. Every mutating route answers 403. Preview, renders and the read-only tools keep working, so visitors can move sliders and type in the tester, but nothing is saved, built or sent to an agent. The dashboard shows a read-only badge.

To share it, open a Cloudflare quick tunnel to the dashboard:

```sh
cloudflared tunnel --url http://localhost:5317
```

Vite accepts `*.trycloudflare.com` hosts and proxies `/api` and `/files` to the API, so one tunnel serves the whole lab.

## Known limitations

- Tested on macOS with Chromium and WebKit only. Firefox and Windows are untested.
- The in-app agent has only been exercised against a mock API in tests, never with a real key. The MCP path with Claude Code is the one in daily use.
- Some glyphs are still weak at the heaviest (Black) weights and need optical corrections.
- Font Bakery reports WARNs (no FAILs) on the shipped projects. Quebrada gets `contour_count`, `overlapping_path_segments`, `interpolation_issues`, `mandatory_avar_table` and `typoascender_exceeds_Agrave`. Lab Sans gets similar ones (`alt_caron`, `math_signs_width`, among others).
- Specimen PNG labels and the CSS fallback metrics read Arial from the usual macOS, Windows and Linux paths. Without it, labels use system fonts and the fallback uses built-in Arial metrics.

## Documentation

- Design: [docs/superpowers/specs/2026-12-20-font-lab-design.md](docs/superpowers/specs/2026-12-20-font-lab-design.md)
- Research report: [reports/Laboratorio tipográfico agéntico.md](<reports/Laboratorio tipográfico agéntico.md>) (Spanish)
- Research notes (professional workflow, enterprise criteria, parametric and agentic AI, open-source toolchain, web compatibility, UX): [research_notes/](<research_notes/Laboratorio tipográfico agéntico/>) (Spanish)
- Proposal sheets, screenshots and sample builds: [propuestas/](propuestas/)
- Stack and installed versions: [.claude/stack.md](.claude/stack.md)
