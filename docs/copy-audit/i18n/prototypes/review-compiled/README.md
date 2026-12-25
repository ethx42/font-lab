# Review prototypes: the typed catalog, compiled

Evidence for `../../review.md`. `plugin.ts` is the idea; the rest measures it. Nothing here belongs to the product.

Work outside the repository. `proto/` is a copy of `docs/copy-audit/i18n/prototypes` after `bun install`; `tools/` holds these files; `study/` and `real/` are copies of `proto/` that link its `node_modules`; `product/` is a copy of the repository's `apps`, `packages`, `node_modules` and root config. `CHROME` is the path of a Chromium binary.

```sh
bun tools/real-catalog.ts <inventory.json> study/shared/catalog.json real/shared/catalog.json
# in shared/emit.ts of study and real, repeat the `hardcoded` block with `m.en` and the folder `hardcoded-en`; then, in each: bun shared/emit.ts
bun tools/bytes.ts real && bun tools/emit-more.ts real && bun tools/bytes2.ts real all   # and the same for study
bun tools/empty.ts                       # the page with no text, for the budget
bun tools/same.ts real                   # every build writes the same sentences, one heading only
bun tools/break.ts && bun tools/break-many.ts
bun tools/edge.ts                        # copy edge/ into study/typed-compiled/ first
bun tools/timing.ts real 20; bun tools/timing-numbers.ts real 20 raw
bun tools/product.ts <inventory.json>    # the real dashboard, bytes only
bun tools/module-scope.ts <inventory.json>
```

`plugin.ts` is a prototype: it finds calls by the name `t` instead of its binding, returns no source map, and recompiles nothing when a catalog changes in watch mode.
