# Font Lab: an agentic type-design lab

English · [Español](README.es.md)

Font Lab is a lab for designing and shipping custom fonts: web first, plus TTF for apps and desktop. The designer decides. Agents do the foundry work around those decisions: art direction from a brief, exploration, optical corrections, spacing and kerning, engineering and QA. Every agent change arrives as a visible, reversible proposal. Glyphs come out of a parametric engine (skeletons, stroke expansion, per-master DNA), so every master stays compatible for interpolation. You can also retouch or draw any letter yourself, and start from an empty canvas. An agent may draw too, but only as a proposal you accept or reject, even in auto mode.

Bring your own agent: any MCP harness (Claude Code, Codex, Cursor/Grok Build, Copilot, opencode, Gemini, Devin, DeepSeek Harness…) can drive the lab. The built-in agent runs on Anthropic, DeepSeek, OpenAI, OpenRouter, Ollama or any OpenAI-compatible server.

![The dashboard: type tester with the real compiled font, glyph rail and the master's DNA sliders](propuestas/ui2/ui2-tester-texto.png)

## Quick start (5 minutes)

You need [Bun](https://bun.sh) 1.5+ (update it the way you installed it: `bun upgrade`, or `brew upgrade bun` with Homebrew) and [uv](https://docs.astral.sh/uv/). uv installs Python 3.12 if it is missing. Developed and tested on macOS (Apple Silicon).

```sh
bun run setup   # bun install, then uv sync in pipeline/
bun run dev     # API on http://127.0.0.1:4317, dashboard on http://localhost:5317
```

1. Open http://localhost:5317. The sample projects in `projects/` load right away. If `projects/` holds no typeface, the server creates `demo` (Lab Sans), or `demo-2` while `demo` is in the trash.
2. Move the DNA sliders. The engine redraws instantly, and the "real font" (compiled by the server) follows.
3. Connect an agent, either way:
   - **Your harness, no key needed.** Open the repo in a harness with a committed config (table below) and approve the `font-lab` server. For any other harness, run `bun run mcp:config <harness>`. Then ask: *"List the projects, use quebrada, look at the specimen and propose more contrast in the Black master."*
   - **The built-in agent.** Copy `.env.example` to `.env`, set one key (for example `DEEPSEEK_API_KEY`), then launch a run from the Agents panel.
4. Review the proposals in the Agents panel. Preview each one on the canvas, then accept or reject it.

Checks: `bunx tsc -p tsconfig.json` · `bunx tsc -p apps/web` · `bun run test`.

## Use with your agent harness

The `font-lab` MCP server (`apps/mcp`) is a thin client of the lab's HTTP API. It exposes the 22 lab tools, the 6 lettering tools (`list_lettering`, `list_commissions`, `compose_lettering`, `reroll_letter`, `render_lettering`, `export_lettering`) plus `list_projects`, `use_project`, `list_starts` and `create_project`, so you switch or start projects by asking instead of editing files. Every tool also takes an optional `project`. The server resolves its own paths, so it runs from any working directory. It finds the API through `FONTLAB_URL` (generated and committed entries set it), or through `PORT` in the repo's `.env`.

The committed project configs use `bun` and a path relative to the repo, so open the harness at the repo root. If your editor can't find `bun` (GUI apps often lack `~/.bun/bin` on their PATH), use `bun run mcp:config <harness> --write`. It installs the entry in your user config with absolute paths, keeps the other servers, and saves a `.bak` of the old file. Without `--write`, the command prints the snippet to stdout. The options are `--project <id>`, `--mode propose|auto` and `--url <api>` (a non-loopback one also needs `--allow-remote`).

| Harness | Project config (committed) | User scope | Status |
|---|---|---|---|
| Claude Code | `.mcp.json` | `bun run mcp:config claude-code` (prints the JSON for `claude mcp add-json`) | in daily use ² |
| VS Code / GitHub Copilot | `.mcp.json` (portable `mcpServers` format) | `bun run mcp:config vscode` | untested |
| Cursor / Grok Build | `.cursor/mcp.json` (`${workspaceFolder}`) | `mcp:config cursor --write` → `~/.cursor/mcp.json` | untested |
| OpenAI Codex | `.codex/config.toml` (trusted projects only) | `mcp:config codex --write` → `~/.codex/config.toml` | untested |
| opencode | `opencode.jsonc` (`mcp.servers`) | `bun run mcp:config opencode` | untested |
| DeepSeek Harness (`dsh`) | `.dsh/font-lab.patch.yml`: run `dsh web --patch .dsh/font-lab.patch.yml` | `mcp:config dsh --write` → `$DSH_HOME/cordis.patch.yml` | untested ¹ |
| Gemini CLI | `.gemini/settings.json` (also loads `AGENTS.md`) | `mcp:config gemini --write` → `~/.gemini/settings.json` | untested |
| Antigravity CLI | `.agents/mcp_config.json` | `mcp:config antigravity --write` → `~/.gemini/config/mcp_config.json` | untested |
| Devin (formerly Windsurf) | `.devin/mcp_config.json` | `mcp:config devin --write` → `~/.config/devin/mcp_config.json` | untested |
| Cline | none (Cline has no project scope) | `mcp:config cline --write` → `~/.cline/data/settings/cline_mcp_settings.json` | untested |
| Claude Desktop | none | `mcp:config claude-desktop --write` | untested |
| Zed | none | `bun run mcp:config zed` (paste it under `context_servers`) | untested |

The MCP server itself is checked over raw stdio (`initialize` → `tools/list` → `list_projects` → `use_project` → `get_project`). The "untested" rows follow each harness's current docs (December 2026) but have not been run. Roo Code shut down in May 2026, so it is not listed.

¹ DeepSeek Harness is a developer preview (`@deepseek-ai/dsh` 0.3.0-rc). The overlay adds a `@deepseek-ai/dsh-mcp-client` row, following that package's README and the `insert` patch syntax of `@deepseek-ai/dsh-mcp-manager`. dsh loads `AGENTS.md` (and `CLAUDE.md`) from the workspace by default. With `deepseek-flash` it also receives the specimen images. Two points are unverified: whether an overlay can `insert` a plain client row (the documented example inserts a manager server row), and whether the relative `args` resolve from the directory you launch `dsh` in. If you also import servers from Claude Code or Codex in dsh's connector UI, keep only one copy, because two entries with the same `serverName` fail to load.

² Claude Code used this server through `.mcp.json` before this change. This version's config is parsed by `claude mcp get font-lab`, and the server passed the stdio session above, but it has not been re-run inside Claude Code yet. Running sessions must reconnect (and re-approve the project server) to see `list_projects` and `use_project`.

**Agent instructions.** [`AGENTS.md`](AGENTS.md) tells any agent how to operate the lab: roles, propose-don't-overwrite, the render → look → critique loop, QA gates, and drawing only as a proposal. Codex, opencode, Copilot, Cursor, Devin, Antigravity, Zed and dsh read it natively. `CLAUDE.md` imports it for Claude Code, and `.gemini/settings.json` adds it for Gemini.

**Server settings** (set in the harness config, never by the model):

| Variable | Purpose |
|---|---|
| `FONTLAB_PROJECT` | project active at session start (default `demo`); `use_project` changes it for the session |
| `FONTLAB_MODE` | `propose` (changes become proposals, the default) or `auto` (applied as new revisions, if the server runs with `FONTLAB_ALLOW_AUTO=1`; otherwise they stay proposals and the answer says so) |
| `FONTLAB_AUTHOR` | author recorded in the history, e.g. `agent:codex` |
| `FONTLAB_URL` | lab API (default `http://127.0.0.1:<PORT from .env, or 4317>`); loopback only unless `FONTLAB_ALLOW_REMOTE=1` |

**DeepSeek models in other harnesses.** DeepSeek documents setups for Claude Code (through its Anthropic-compatible endpoint), Codex and opencode in its [agent integration guides](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code/). Set those variables for one invocation only, never in your shell profile: a global `ANTHROPIC_*` export overrides a Claude subscription login.

## In-app agent providers

The Agents panel (and `POST /api/agent/run {projectId, goal, role, mode}`) runs the role loop on the server. Keys are read only from the repo's `.env`, never from the global environment, and the file is re-read on every run, so you don't restart after adding a key. With several keys present, the first one in table order wins, unless you set `FONTLAB_PROVIDER`.

| Provider | `.env` | Default model | Status |
|---|---|---|---|
| Anthropic | `ANTHROPIC_API_KEY` | `claude-opus-5-5` | mock-tested |
| DeepSeek | `DEEPSEEK_API_KEY` | `deepseek-flash` (tools and images) | mock-tested |
| OpenAI | `OPENAI_API_KEY` | `gpt-6.3-astra` | untested |
| OpenRouter | `OPENROUTER_API_KEY` | `~anthropic/claude-sonnet-latest` (set `FONTLAB_MODEL` for others) | untested |
| Groq | `GROQ_API_KEY` + `FONTLAB_MODEL` | none | untested |
| Mistral | `MISTRAL_API_KEY` + `FONTLAB_MODEL` | none | untested |
| Ollama (local) | `FONTLAB_PROVIDER=ollama` + `FONTLAB_MODEL` | none | untested |
| Any OpenAI-compatible server | `FONTLAB_BASE_URL` + `FONTLAB_MODEL` (+ `FONTLAB_API_KEY`) | none | untested |

- Anthropic uses the Messages API with streaming, adaptive thinking and server-side fallback. Every other provider uses Chat Completions function calling over the same tool registry. Renders go back to the model as images in a user message, because tool messages are text-only. The assistant turn is echoed with its `reasoning_content` (DeepSeek requires it once tools are involved) or `reasoning_details` (OpenRouter).
- Pick a model with tool calling and image input, because the agent judges letterforms from renders. `deepseek-v4-pro` is text-only. With a text-only model, set `FONTLAB_VISION=0` and the agent works blind.
- "mock-tested" means the tests run the full loop against a local mock of the API: the look-first gate, image results, reasoning echo, retries and errors. No provider has been run with a real key yet.
- Without a provider everything else still works, and the panel lists the options above, including the MCP route.

## Architecture

```mermaid
flowchart LR
  subgraph clients[Agents and UI]
    H["MCP harness<br/>Claude Code · Codex · Cursor · dsh …"]
    W["Dashboard<br/>apps/web · React + Vite :5317"]
  end
  M["apps/mcp<br/>stdio MCP server"]
  S["apps/server<br/>Bun + Hono :4317<br/>projects · history · proposals · SSE"]
  A["In-app agent<br/>Anthropic or Chat Completions"]
  E["packages/engine<br/>parametric skeletons → FontIR"]
  P["pipeline/ (Python, uv)<br/>fontTools · varLib · OTS · Font Bakery"]
  F[("projects/ID/<br/>project.json · history · build")]
  H -- tools --> M -- HTTP --> S
  W -- HTTP + SSE --> S
  W -- instant SVG --> E
  S --- A
  S --> E
  S -- JSON lines --> P
  S --> F
```

| Path | Role |
|---|---|
| `packages/engine` | Pure TypeScript (browser + Bun): geometry, strokes, params, glyphs, libraries, kerning, checks, `FontIR` |
| `pipeline/` | Python (uv): fontTools (FontBuilder, joint cu2qu, varLib), skia-pathops, OTS, Font Bakery |
| `apps/server` | Bun + Hono: JSON projects, history, proposals, persistent Python workers, preview, release, QA, SSE, in-app agent |
| `apps/web` | React + Vite dashboard: Tester, Glyphs, Glyph, Rhythm, Variations, Release |
| `apps/mcp` | stdio MCP server over the same tool registry (`apps/server/src/specs.ts`) |
| `projects/<id>/` | `project.json` (source of truth), `history/<rev>.json`, `proposals.json`, `build/` (not versioned) |

The worker (`python -m fontlab.worker`, JSON lines over stdin/stdout) compiles the engine's `FontIR` into static and variable TTF/WOFF2, Latin subsets, `fonts.css` and `specimen.html`. The dashboard draws SVG straight from the engine and also loads the server-compiled font through `FontFace`.

## Glyph libraries

`Project.library` applies to the whole family. Every library ships an example project in `projects/`.

| Quebrada (`fractura`) | Cubierta (`elastic`) |
|---|---|
| ![Quebrada specimen](propuestas/quebrada-muestra.png) | ![Cubierta system](propuestas/cubierta/cubierta-sistema.png) |
| **Deco board (`deco`)** | **Sigilo terminals (`deco`)** |
| ![Deco board: Prisma, Esténcil, Órbita, Sigilo](propuestas/deco/deco-board.png) | ![Sigilo terminals](propuestas/sigilo-terminales.png) |

- **sans** (default): skeleton-based parametric sans, Latin Core / latin-es, `wght` 300–800 (Light, Regular, Bold masters). The `demo` project, Lab Sans.
- **deco**: geometric unicase display system. **Prisma** (triangles and circles, `wght` 400–900 and `STEN` 0–100, from solid to stencil), **Órbita** (rounded vertices, arc cuts) and **Sigilo** (sacred-geometry monoline, `wght` 100–500).
- **elastic**: **Cubierta**, an elastic monoline display face with roofs, a shared floor line and a skyline built with `calt`. The full `wdth × HGHT × ROOF` variable font is built with `bun scripts/cubierta.ts build`.
- **fractura**: **Quebrada**, a display fraktur: broad nib at 40°, faceted curves, diamond terminals, 13° oblique, `wght` 400–900, `ss01` "Relieve". Full Spanish coverage.
- **organic** (in progress): **Espina**, an experimental thorny display face. See [the brief](propuestas/brief-espina.md).

`POST /api/projects {family}` creates a sans project. To switch library, `PUT /api/projects/:id` with the project and `library`.

A script that saves over a typeface or a piece says which document it read: the answer that brought it has its mark in the `X-Document-Mark` header, and it goes back as `basedOn` in the body of the `PUT`, of an accept or of a `restore`. If another document is there by then, the answer is 409 and nothing changes: read it again. With no `basedOn`, the lab compares what is there with its own history, and refuses in the same way when they differ.

## Working with agents

The roles are the stages of a type foundry. Each one reads the project and looks at renders before giving an opinion. In the in-app agent, each role only gets the tools of its stage. [`AGENTS.md`](AGENTS.md) has the full rules.

| Role | Mission | Own tools | Designer gate |
|---|---|---|---|
| Art director (`art-director`) | Brief → family DNA, judged on n o H O a e | `set_brief`, `propose_params`, `generate_variations`, `set_skin` | approves the DNA and control glyphs |
| Explorer (`explorer`) | Variants around the current direction | `generate_variations`, `propose_params`, `set_skin` | picks or crosses |
| Drafter (`drafter`) | Per-glyph optical corrections, and drawings when the knobs cannot give the form | `get_outline`, `set_glyph_edit`, `draw_glyph`, `add_glyph`, `complete_alphabet`, `run_checks` | final corrections, every drawing |
| Spacer/kerner (`spacer`) | Sidebearings and moderate manual kerning | `set_glyph_edit`, `set_kerning`, `run_checks` | signs off on pairs |
| Engineer (`engineer`) | Metadata, OpenType features, release | `set_meta`, `set_features`, `build_release` | none |
| QA auditor (`qa`) | OTS + Font Bakery, reports FAILs first, never changes the design | `run_checks`, `build_release`, `run_qa` | decides the release |

Shared tools: `get_project`, `set_brief`, `propose_params`, `generate_variations`, `list_skins`, `set_skin`, `get_outline`, `draw_glyph`, `add_glyph`, `complete_alphabet`, `set_glyph_edit`, `solve_spacing`, `set_kerning`, `set_meta`, `set_features`, `render_specimen`, `run_checks`, `build_release`, `run_qa`, `list_history`, `list_proposals`, `restore`. MCP only: `list_projects`, `use_project`, `list_starts`, `create_project`. Shape, spacing and kerning proposals are refused until the agent has looked at a render. Everything lands in the history with its author (`designer` or `agent:<role>`) and can be restored.

## Release QA and compatibility criteria

- OTS PASS on every binary (TTF and WOFF2), and Font Bakery `universal` with 0 FAIL, run from the Release tab, `POST /api/projects/:id/qa` or `run_qa`. WARNs are listed for review.
- Vertical metrics per Google Fonts: typo = hhea ≈ 1.2 em with line gap 0, `USE_TYPO_METRICS`, usWin = bounding box of the whole family (identical across statics).
- `fsType` 0 for open licenses and 8 for proprietary ones. RIBBI names (1/2) plus typographic names (16/17), Windows platform only.
- No manual hinting: `prep` with smart dropout control, plus `gasp`.
- WOFF2 as the only web format: a variable font with STAT, static fallbacks under `@supports not (font-variation-settings: normal)`, and `latin` subsets.
- CSS with `font-display: swap` and a metric-matched local fallback (`size-adjust`, ascent, descent and line-gap overrides) to avoid layout shift.
- Class-based kerning under ~40 % of the advance. Latin Core coverage.
- Cross-browser: WOFF2 loaded with `FontFace` must reproduce the engine's advances at every master (verified in Chromium and WebKit, 0 px difference at 1000 px).

## Security defaults

- The API has no auth and binds to `127.0.0.1` (set `HOST` to expose it).
- Mutating routes require `Content-Type: application/json` and reject foreign `Origin` headers. Add extra origins with `FONTLAB_CORS`.
- OpenType `include` statements are refused, and release files are served with a script-free CSP.
- Agents propose by default. Applying changes directly (`mode: "auto"`) needs a server started with `FONTLAB_ALLOW_AUTO=1`. Without it, a tool called over MCP or HTTP leaves a proposal and says so, and the in-app agent leaves proposals too: the dashboard says it beside the button.
- Provider keys are read only from the repo's `.env` (git-ignored), never from the process environment. Each key goes only to its provider's host: `FONTLAB_BASE_URL` (read from `.env` only) selects openai-compatible with `FONTLAB_API_KEY`, and a key needs https off loopback.
- MCP entries run `bun --cwd=<repo> --no-env-file` with an explicit `FONTLAB_URL`, so a `bunfig.toml` or `.env` in the agent's launch directory is never loaded, and the server refuses a non-loopback `FONTLAB_URL` unless `FONTLAB_ALLOW_REMOTE=1`. Regenerate entries installed earlier with `bun run mcp:config <harness> --write`.
- `FONTLAB_READONLY=1` (`bun run share:prep`) answers 403 on every mutating route, for public demos.

## Scripts

| Command | What it does |
|---|---|
| `bun run setup` | install JS dependencies and the Python pipeline |
| `bun run dev` | API (watch mode) and dashboard together |
| `bun run server` / `bun run web` | each half on its own |
| `bun run mcp` | MCP server over stdio (harnesses start it from their config) |
| `bun run mcp:config <harness> [--write]` | print or install the MCP entry for a harness |
| `bun run share:prep` | the whole lab in read-only mode |
| `bun run test` / `bun run test:server` | all tests, in parallel by file / server tests only |

Scripts in `scripts/` run from the repo root and write to `out/`. `proof.ts` makes sans proof sheets, `deco-proof.ts` and `deco-release.ts` cover the deco directions, and `cubierta.ts` produces Cubierta proofs and its variable release.

## Read-only sharing

`bun run share:prep` starts the lab with `FONTLAB_READONLY=1`. Visitors can move sliders and type in the tester, but nothing is saved, built or sent to an agent. To share it, run `cloudflared tunnel --url http://localhost:5317`. Vite accepts `*.trycloudflare.com` hosts and proxies `/api` and `/files`, so one tunnel serves the whole lab.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `EADDRINUSE` on 4317 or 5317 | Another lab (or app) holds the port: `lsof -i :4317`. To move the API, set `PORT=4400` in `.env`, rerun `bun run mcp:config <harness> --write` (MCP entries pin `FONTLAB_URL`; the committed ones say 4317) and start the dashboard with `LAB_API=http://localhost:4400 bun run web`. |
| Dashboard shows "Sin servidor en :4317" | The API is down, so the dashboard falls back to the local engine and browser storage. Start it with `bun run dev` and the banner clears by itself. |
| `uv: command not found`, or the real font / release fails | Install [uv](https://docs.astral.sh/uv/), then run `bun run setup` (it runs `uv sync` in `pipeline/`). |
| `run_qa` takes minutes | Font Bakery is slow by design. It runs on its own worker, so the tester stays responsive. Run it once per release candidate. |
| An MCP tool says "server does not answer" | Start the lab (`bun run dev`) or point `FONTLAB_URL` at it. |
| The harness doesn't list `font-lab` | Approve the project server in the harness, or run `bun run mcp:config <harness> --write` (absolute `bun` path), then restart the harness. |
| Agents panel says "Sin configurar" | No provider in `.env` (see the providers table). `GET /api/agent/status` says what is missing. |

## Known limitations

- Tested on macOS with Chromium and WebKit only. Firefox and Windows are untested.
- No provider of the in-app agent has run with a real key, only against mocks. The Claude Code MCP path is the one in daily use. The other harnesses are configured from their docs but untested.
- DeepSeek Harness is a developer preview, and its config format may change.
- Some glyphs are still weak at the heaviest weights and need optical corrections.
- Font Bakery reports WARNs (no FAILs) on the shipped projects, e.g. `contour_count`, `interpolation_issues` and `mandatory_avar_table` on Quebrada.
- Specimen PNG labels and the CSS fallback metrics read Arial from the usual system paths, and fall back to built-in metrics without it.

## Documentation

- Agent operating guide: [AGENTS.md](AGENTS.md)
- Design: [docs/superpowers/specs/2026-12-20-font-lab-design.md](docs/superpowers/specs/2026-12-20-font-lab-design.md)
- Research report: [reports/Laboratorio tipográfico agéntico.md](<reports/Laboratorio tipográfico agéntico.md>) (Spanish)
- Research notes: [research_notes/](<research_notes/Laboratorio tipográfico agéntico/>) (Spanish)
- Proposal sheets, screenshots and sample builds: [propuestas/](propuestas/)
- Stack, installed versions and the docs behind the provider and harness configs: [.claude/stack.md](.claude/stack.md)
