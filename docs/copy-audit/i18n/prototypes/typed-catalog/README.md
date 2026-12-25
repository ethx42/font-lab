# typed-catalog

No dependency. Messages are data in TypeScript: a string, a plural or a choice. `types.ts` reads the variables out of the English text, so the type check covers calls and translations. `format.ts` turns a message into text and knows neither React nor the DOM.

- `src/locales/<language>/<area>.ts` are written by `../shared/emit.ts`; `src/locales/locale-xa.ts` is the made-up language 40 % longer.
- `bun typed-catalog/server.ts` prints the notes of the engine in English, with no build.
- `bun typed-catalog/check-copy.ts typed-catalog/src` looks for hard-coded text and unused messages.

Run: see `../README.md`; `bunx vite typed-catalog`.
