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
