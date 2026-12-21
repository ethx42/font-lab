# Stack brief (2026-12-20)

Bun 1.3 workspaces (isolated linker: deps live in `apps/*/node_modules`), TypeScript 7 (`bunx tsc -p tsconfig.json`), Python pipeline via `uv`.

## apps/server — hono 5.0.3
- Runtime adapters left core in v5: `hono/bun` → `@hono/bun` (not installed; `/files` is served with `Bun.file` + traversal guard). `hono/cors`, `hono/streaming` (`streamSSE`, `stream.onAbort`, `stream.sleep`) unchanged.
- `c.body()` wants `Uint8Array<ArrayBuffer>` (wrap resvg's Buffer in `new Uint8Array`).
- Bun.serve `idleTimeout` default 10 s, max 255, `0` disables; per request `server.timeout(req, 0)` (used for SSE, release, QA).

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
