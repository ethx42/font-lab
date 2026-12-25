# Prototypes

Evidence for `../measurements.md`. Nothing here belongs to the product: it is outside the workspaces, the type checks and the tests.

Copy this folder out of the repository, so that its packages do not land here, and then:

```sh
bun install
bun shared/emit.ts                 # writes the catalogs, the 1,600 calls and index.html of every prototype
cd paraglide && bunx paraglide-js compile --project ./project.inlang --outdir ./src/paraglide --emit-ts-declarations && cd ..
bunx tsc -p typed-catalog          # or any other
bunx vite typed-catalog            # opens one of them
```

Measurements (`CHROME` is the path of a Chromium binary; results go to `results/`):

| Command | What |
|---|---|
| `bun shared/size.ts` | builds all of them and weighs every chunk |
| `bun shared/control.ts [runs]` | everything against the control `hardcoded`, in one run |
| `CHROMES="<binary>,<binary>" bun shared/plurals.ts`, `bun typed-catalog/check-plurals.ts` | plural forms that the engines return |
| `bun shared/ids.ts` | how much of the size is ids |
| `bun shared/break.ts [prototype]` | breaks things on purpose and records who notices |
| `bun shared/tsc-time.ts` | wall time of `tsc` |
| `for d in typed-catalog i18next; do NO_PRELOAD=1 OUT=dist-no-preload bunx vite build $d; done`, then `bun shared/measure.ts` | cold start, cost per call, re-render (after `size.ts`) |
| `bun shared/variants.ts` | three ways to load the default language |
| `bun shared/intl-cost.ts` | first use of `Intl` in a page |
| `bun shared/dev.ts` | cold start with Vite's dev server |
| `bun shared/switch.ts` | change of language in place |
| `bun shared/bun-bench.ts` | cost per call under Bun |

`shared/catalog.json` is what all of them translate. `shared/make-catalog.ts <repo root>` made it. The sentences of `seeds.ts` and the plurals are real translations; **the rest is filler of realistic length, and its English and Spanish do not say the same thing**.
