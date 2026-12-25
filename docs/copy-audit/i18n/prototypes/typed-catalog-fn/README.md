# typed-catalog-fn

The same idea with messages as functions: `(v: { family: string }) => `…``. TypeScript checks them without any type of ours, except that a translation may leave a variable out; `bun typed-catalog-fn/check-variables.ts` looks for that.

Run: see `../README.md`; `bunx vite typed-catalog-fn`.
