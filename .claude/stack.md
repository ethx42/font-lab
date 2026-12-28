# Stack brief (2026-12-20)

stack-fingerprint: e86b12bf2cf5
updated: 2026-12-28

Bun 1.5 workspaces (isolated linker: deps live in `apps/*/node_modules`), TypeScript 7 (`bunx tsc -p tsconfig.json`), Python pipeline via `uv`.

## apps/server — hono 5.0.3
- Runtime adapters left core in v5: `hono/bun` → `@hono/bun` (not installed; `/files` is served with `Bun.file` + traversal guard). `hono/cors`, `hono/streaming` (`streamSSE`, `stream.onAbort`, `stream.sleep`) unchanged.
- `c.body()` wants `Uint8Array<ArrayBuffer>` (wrap resvg's Buffer in `new Uint8Array`).
- Bun.serve `idleTimeout` default 10 s, max 255, `0` disables; per request `server.timeout(req, 0)` (used for SSE, release, QA).

## apps/web — React 19.3, Zustand 5, Vite 8 (verified 2026-12-21, perf-pestanas)
- Zustand reads through `useSyncExternalStore`: a store update is always rendered as a blocking update, even inside `startTransition` (react.dev, useSyncExternalStore caveats). To keep a heavy subtree off the input path, read the store value through `useDeferredValue` (the canvas does this for `mode`); the background render is time-sliced but a single component's render stays atomic.
- Anything that costs more than a few ms per component (whole-font builds, organic glyphs ≈ 8 ms each, lettering compose) goes to a module worker: `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })` (font.worker, lettering.worker, criadero.worker). Results land in content-keyed caches so later renders stay synchronous.
- Measure tab switches in dev mode (what the designer runs): React dev builds fill `fiber.actualDuration` when a DevTools hook exists before React loads.

## @anthropic-ai/sdk 1.23.0 (in-app agent)
- Manual streaming loop on `client.beta.messages.stream(...).finalMessage()`; model `claude-opus-5-5` (env `FONTLAB_MODEL`).
- Opus 5.5: `thinking: {type: 'adaptive', display: 'summarized'}`, set `output_config.effort` explicitly (default is medium), forced `tool_choice` 400s, `fallbacks: 'default'` + beta `server-side-fallback-2026-07-01`, top-level `cache_control: {type: 'ephemeral'}`.
- Client tools use `eager_input_streaming: true`, so inputs are validated with the zod specs before running; tool results may carry image blocks.
- Key: read from repo `.env` only (`config.anthropicKey`), passed as `apiKey` explicitly.

## @modelcontextprotocol/server 2.6.0 (apps/mcp) — v2 split of the old `@modelcontextprotocol/sdk`
- `import { McpServer } from '@modelcontextprotocol/server'`, `import { serveStdio } from '@modelcontextprotocol/server/stdio'`; `serveStdio(() => server)` takes a factory.
- `registerTool(name, { description, inputSchema: z.object(...), annotations }, cb)`; raw-shape `inputSchema` is deprecated. Image results: `{ type: 'image', data: base64, mimeType }`.

## zod 4.6
- `z.toJSONSchema()` (strip `$schema` for Anthropic tools), `z.prettifyError()`, `z.int()`, `z.partialRecord()` (a `z.record(z.enum(...))` is exhaustive in v4).

- Own registries (verified on 4.6.7): `z.registry<Meta>()` + `.add(schema, meta)` is keyed by schema instance and stays out of `z.toJSONSchema()`; `.meta()` / `z.globalRegistry` leak `title` etc. into it. The lettering sliders use an own registry (`packages/lettering/src/knobs.ts`). `ZodNumber.minValue/maxValue` give the range; unwrap `ZodDefault`/`ZodOptional` first.

## @resvg/resvg-js 2.6
- `new Resvg(svg, { font: { loadSystemFonts: false, fontFiles: [arial] } }).render().asPng()`.
- `RenderedImage.pixels` is a getter that copies the whole RGBA buffer on every read: take `const px = img.pixels` once before a pixel loop (verified 2026-12-21, a per-pixel read hung for minutes).
- Its lighting filters (`feDiffuseLighting`/`feSpecularLighting`) can panic (`lighting.rs` size assertion, process abort; it depends on the window) when the root `viewBox` crops a document whose filter region is the full canvas in user space: crop a raster of the whole render instead (nested `<svg viewBox>` around an `<image>`).

## In-app agent providers (apps/server/src/agent.ts, config.ts) — verified 2026-12-20
- Non-Anthropic providers: plain `fetch` to `${baseUrl}/chat/completions` (no SDK), non-streaming, Bun `timeout` = socket idle (default 5 min, set 10 min).
- Tool messages are text-only in Chat Completions ("For tool messages, only type `text` is supported", developers.openai.com/api/reference … chat/completions/create) → renders go in a following `user` message as `image_url` data URLs.
- DeepSeek (Context7 `/websites/api-docs_deepseek`): base `https://api.deepseek.com`; models `deepseek-flash` (V4.1 Flash, image input, tools) and `deepseek-v4-pro` (text only); `deepseek-chat`/`deepseek-reasoner` retired 2026-07-24. Thinking on by default; with `tools`, `reasoning_content` of every prior assistant turn MUST be sent back or the API 400s. Also serves an Anthropic-compatible API.
- OpenRouter (Context7 `/websites/openrouter_ai`): base `https://openrouter.ai/api/v1`; send the assistant turn back unmodified (`reasoning` / `reasoning_details`); rolling aliases like `~anthropic/claude-sonnet-latest`.
- OpenAI: recommended model `gpt-6.3-astra` (developers.openai.com models page). Don't send `max_tokens` (provider defaults) or `strict` tools (optional fields).
- Keys only from the repo `.env` file (Bun also autoloads it into process.env, indistinguishable from a global export, so never read keys from process.env).

## MCP harness configs (apps/mcp, scripts/mcp-config.ts) — docs fetched 2026-12-20
- Claude Code `.mcp.json` `mcpServers` (code.claude.com/docs/en/mcp); reads AGENTS.md only when no CLAUDE.md exists (v2.1.277+, code.claude.com/docs/en/memory) → CLAUDE.md = `@AGENTS.md`.
- VS Code/Copilot: portable root `.mcp.json` `mcpServers`, `type: "stdio"` required, cwd defaults to the workspace folder; `.vscode/mcp.json` (`servers`) deprecated, removed Feb 2027 (code.visualstudio.com/docs/copilot/reference/mcp-configuration).
- Cursor = Grok Build: `.cursor/mcp.json` / `~/.cursor/mcp.json`, `mcpServers`, `${workspaceFolder}` = folder holding `.cursor/` (docs.grok.com/build/agents-window/mcp).
- Codex: `[mcp_servers.<n>]` in `~/.codex/config.toml` or `.codex/config.toml` (trusted projects only); fields command/args/env/env_vars/cwd/enabled (learn.chatgpt.com/docs/extend/mcp).
- opencode: `mcp.servers.<n>` `{type:"local", command:[...], cwd, environment}` (V2 shape; opencode.ai/docs/mcp-servers).
- Devin (ex-Windsurf): `.devin/mcp_config.json`, `~/.config/devin/mcp_config.json`, `mcpServers` (docs.devin.ai/cli/extensibility/mcp/configuration).
- Antigravity CLI (Gemini CLI successor for non-enterprise): `.agents/mcp_config.json`, `~/.gemini/config/mcp_config.json`, `mcpServers` with cwd (antigravity.google/docs/cli/mcp). Gemini CLI `.gemini/settings.json` + `context.fileName` for AGENTS.md (geminicli.com docs, via research agent).
- Cline: user file only `~/.cline/data/settings/cline_mcp_settings.json`; Claude Desktop `claude_desktop_config.json` (absolute paths); Zed `context_servers` (research agent, unverified by hand). Roo Code shut down 2026-05-15.
- DeepSeek Harness (`@deepseek-ai/dsh` 0.3.0-rc.4, npm, github.com/deepseek-ai/deepseek-harness): config is YAML cordis patch layers — `$DSH_HOME/profiles/<p>/cordis.patch.yml`, home layer `$DSH_HOME/cordis.patch.yml` (DSH_HOME default `~/.dsh`), `--patch <file>` overlays; add rows with `- insert: [...]`. MCP row: `name: '@deepseek-ai/dsh-mcp-client'`, `config: {serverName, transport: stdio, command, args, env, cwd}` (package READMEs of dsh-mcp-client / dsh-mcp-manager 0.3.0-rc.4). Instruction files: AGENTS.md + CLAUDE.md per directory (dsh-agent-instructions `DEFAULT_INSTRUCTION_FILE_CANDIDATES`). Images in MCP results reach the model when it accepts images.

## fontTools varLib, partial sources (pipeline/fontlab/compile.py), read in the installed package 2026-12-22
- A source may lack glyphs or tables: `_add_gvar`, `_get_advance_metrics` and `Merger.mergeTables` take a missing one as `None` and use `VariationModel.getSubModel`. So a support is a `TTFont` with a few letters in `glyf` and `hmtx`, and `GPOS` only when it corrects kerning. No OS/2, hhea or post: `_add_MVAR` skips it.
- `GPOS` is not partial inside: every source with one needs the same pairs. A support gives the pairs it does not correct their interpolated value (`getMasterScalars`), whose delta is zero.
- `uharfbuzz` shapes characters, never glyph ids: `measure.py` gives each glyph a private character in a copy.

## CI: GitHub Actions (.github/workflows/ci.yml), verified 2026-12-22
- Pull requests run ubuntu and windows, and both must be green to merge. macOS runs the same steps on every push to main and on `workflow_dispatch`, because on 2026-12-22 `macos-latest` (macos-26-arm64) was cancelled after 15 minutes without a machine again and again ("The job was not acquired by Runner of type hosted", with a notice about arm64 capacity); `macos-15` and `macos-26` got none in 11 minutes, `macos-15-intel` none in 5. macOS red on main is fixed before anything else is merged; "not acquired by Runner" is not a code failure and is rerun later.
- Matrix by event through `fromJSON`, `fail-fast: false`, `defaults.run.shell: bash` (Windows' default pwsh only fails a step on its last command's exit code), one command per step.
- `actions/checkout@v7` (7.0.1), `actions/cache@v6` (6.1.0), `actions/upload-artifact@v7` (7.0.2): floating major tags exist and point at the latest release (`gh api repos/<r>/commits/<tag>`).
- `oven-sh/setup-bun@v2` (2.2.0, Node 24 runtime). Inputs `bun-version` / `bun-version-file` (`package.json`, `.bun-version`, `.tool-versions`); with neither it reads package.json, else `latest`. `packageManager` in package.json (`bun@1.5.0`) is the one place that says the version: CI reads it with `bun-version-file: package.json`, and the server compares it with its own Bun when it starts (`oldBun` in config.ts). Bun itself checks neither it nor `engines`. It caches only the Bun binary, and only for a pinned version. Packages: `actions/cache` on `~/.bun/install/cache` (or `BUN_INSTALL_CACHE_DIR`) keyed on `bun.lock`. `bun ci` = `bun install --frozen-lockfile`. Context7 `/oven-sh/setup-bun`, `/oven-sh/bun`.
- `astral-sh/setup-uv`: no floating `v10` tag (404). Pin by SHA as its README does: `@36300bab3f61b84e19f32b6bd26b7897f3c7e951 # v10.4.2`. `python-version` only sets `UV_PYTHON` (uv finds or downloads it, so no setup-python). `enable-cache`, `cache-dependency-glob` (relative to `working-directory`, default the repo root). `version: 0.12.18` pins the local toolchain's uv (lock `revision = 3`). Context7 `/astral-sh/setup-uv`.
- `bun run` scripts use Bun Shell on Windows (bunfig `run.shell` defaults to `"bun"` there), so `FOO=1 bun …` and `cd x && y` in package.json work cross-platform (Context7 `/oven-sh/bun`, runtime/environment-variables).
- `bun test` emits GitHub annotations by itself. `--timeout` changes only the default (5 s); a per-test timeout argument wins over it (checked locally). CI runs `bun run test`.
- Parallel tests: `scripts/test.ts` (`bun run test [path filter…] [--jobs=N]`) keeps a pool of `bun test --timeout 60000 ./<file>` processes, one per file, as many as cores, the known slow files first. On hosted runners (4 vCPU) sharing the CPU makes each test 2 to 3 times slower than alone, so an explicit timeout needs that margin; the summary lists the ten slowest. Measured 2026-12-22, two samples per setting: on ubuntu 2, 3 and 4 processes take about the same (4 vCPU are 2 physical cores), on windows 2 is slower than 3 or 4, and the CPU model weighs more than the setting (windows with 4: about 135 s on an EPYC 9V45, 170 to 230 s in other runs). More speed there needs less work or more machines.
- Seen on Windows with Bun 1.3.10: `text.match(new RegExp(`…${x}…`))` called per file gave the count of an earlier file from about the 27th file on, in 7 of about 20 full runs, with intact input. With one literal `matchAll` it did not happen in 8 runs. Cause not isolated; `scripts/test.ts` fails a file whose counts do not add up.
- From Bun 1.3.10 to 1.5.0 (2026-12-28; notes at bun.com/1.4, bun.com/1.5 and bun.com/blog/bun-v1.4.x): the optimizer of 1.3.10 gives wrong results on x64, and no release note names that fault, only JIT fixes in general (1.4.1, 1.4.3, 1.4.4). `fetch()` codes are now errno names (`ConnectionRefused` is `ECONNREFUSED`, or `ENOTFOUND` for a name that does not resolve; `FailedToOpenSocket` is `EHOSTUNREACH` and the like) and a connection that was never made has `syscall` `connect` or `getaddrinfo`: `neverMet` in apps/mcp/src/lab.ts. A recursive `rm` that is refused inside says `ENOTEMPTY` of the folder it was asked for, not `EACCES` (`erase` in disk.ts looks for what refused). `Bun.serve` is in development mode only with `--watch` or `--hot`. In `bun test`, `.resolves`, `.rejects` and `toThrow()` on an async function need `await`, and `advanceTimersByTime()` no longer runs promise callbacks between timers. Compressed bytes differ, their contents do not. `bun.lock` needed no change (`bun install --frozen-lockfile` passes on both).
- Still needed on 1.5.0, each tried without it: `keepalive: false` in the MCP client (a GET is still sent again), the turn of the loop after each read (disk.ts), and the agent variables that scripts/test.ts takes out. Not tried on Windows: scripts/test-preload.ts, the literal pattern of scripts/test.ts.
- `jest.useFakeTimers()` + `jest.advanceTimersByTime()` do drive `setTimeout` on 1.3.10 and 1.5.0 (checked in `events.test.ts`), although the dates-and-times page says timers are not affected. Prefer them, or waiting for the state itself, to fixed pauses: pauses of 40 to 90 ms failed on busy Windows runners.
- Triggers: `push` only on main, `pull_request`, `workflow_dispatch`. A pull request has one group and a new push cancels its previous run; a push to main has its own group per commit, because a group keeps only one waiting run.
- Headless build: `bun scripts/ci-build.ts [id …] [--libraries] [--except=id] [--fontbakery]` drives `createWorker` (`build_release`, then `qa`). `qa` with `paths: []` runs OTS only, because Font Bakery groups come from `paths`; `without` leaves checks out of a group (`-x`).
- Windows gotchas, fixed by reasoning (unproven until the first Windows run): Python reads a stdin pipe in the ANSI code page (worker.py reconfigures it to UTF-8); an open `TTFont(lazy=True)` locks the file against `rm` (use `with`); `new URL(..., import.meta.url).pathname` gives `/D:/…` (use `join(import.meta.dir, …)`).
