# hardcoded

The control: what the product is today. The same page and the same 1,600 messages, in Spanish only, written as strings and templates in the code of each area (`src/areas/`) and in the engine stand-in (`src/engine/`). No catalog and no translation layer. `src/i18n.ts` only has that name because the shared page imports it.

The page shows the same 200 controls as the others. `../shared/emit.ts` writes `src/areas` and `src/engine/texts.ts`, which are kept here because they are the point of this prototype, and `src/calls.ts`, which is not.

`bun hardcoded/server.ts` prints what an engine that writes its own sentences returns.

Run: see `../README.md`; `bunx vite hardcoded`. Compare with the others: `bun shared/control.ts`.
