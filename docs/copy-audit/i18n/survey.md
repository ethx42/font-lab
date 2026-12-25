# Survey of approaches

Read on 2026-12-24. Every fact names where it came from:

- **C7**: Context7 `query-docs` (library ID given), which quotes the library's own documentation.
- **Exa**: page fetched or found with Exa.
- **Reg**: npm registry JSON (`https://registry.npmjs.org/<package>`), read with `curl`.
- **Doc**: the library's own page, downloaded and read.
- **Probe**: checked by running it here on TypeScript 7.1.2 (see `measurements.md`).

## Candidates

| | Typed catalog, no dependency | i18next + react-i18next | Paraglide JS | FormatJS / react-intl | Lingui | MessageFormat 2 (`messageformat`) |
|---|---|---|---|---|---|---|
| Version, date (Reg) | ours | 27.2.16, 2026-12-20; 18.0.4, 2026-12-19 | 3.5.1, 2026-12-09 | react-intl 13.0.0 and @formatjs/intl 6.2.3, 2026-12-19; CLI 6.24.8, 2026-12-22 | 6.13.0, 2026-12-11 | 4.1.0, 2026-10-12 |
| Stable releases in 12 months (Reg) | n/a | 104 / 56 | 55 | 59 / 40 / 82 | 24 | 1 |
| Maintenance signals | the lab maintains it | a new major on 2026-11-07 [1]; several security fixes in December [2] | owner changed from inlang to General Translation, which sells translation [3]; no GitHub releases published [4] | several releases a week [5] | monthly releases [6] | 4.0.0 left prerelease on 25 November (the page shows no year) [7] |
| Shape | data (or functions) in TypeScript, a 23-line formatter | dictionary looked up and parsed at run time | compiler: one typed function per message | ICU strings parsed at run time, or precompiled to an AST | macros, compiled catalogs | MF2 strings parsed at run time |
| Missing key | type check | call: type check with typed resources [8]. Translation: `i18next-cli status` [9] | call: type check. Translation: `inlang check` [10] | call: type check once ids are registered [11]. Translation: `formatjs verify --missing-keys` [12] | call: type check once ids are registered [13]. Translation: `compile --strict` [14] | run time |
| Wrong variable | type check | type check at the call (default since 27) [1]; a warning from `lint` in a translation [9] | names: type check. Values: untyped (Probe) | only with a contract written or generated per message [15] (Probe) | not typed from the catalog as far as the pages read say [13] | run time |
| Unhandled plural | type check | `status`; at run time `_other` stands in since 27.1 [16] | `inlang check` [10] | not checked here | the macro asks for `other` [17] | run time |
| Plural, select | `Intl.PluralRules`, choice by a named variable | `count` suffixes, `context` suffixes | variants with selectors [18] | ICU | ICU | `.match` |
| Lazy loading | `import()` | `import()` through a backend or `addResourceBundle` [19] | default output keeps every language; `experimentalPerLocaleBuild` makes one build per language and needs a full reload to switch [20] | `import()` [21] | `import()` [22] | up to the app |
| Outside React | plain functions | `createInstance()` | plain functions, `{ locale }` per call [23] | `createIntl()` [21] | `i18n._`; a runtime macro without build step is experimental [24] | yes |
| Runs under plain `bun` with no build | yes (Probe) | yes (Probe) | only after `paraglide-js compile` (Probe) | yes | macros need a transform; the runtime macro does not [24] | yes |
| Unused, missing, hard-coded text | small scripts of our own | `status --unused`, `status`, `lint` [9] | `inlang check` [10]; an ESLint/Oxlint rule against dynamic access [25] | `formatjs verify` and its linter | `extract`; an ESLint plugin [26] | none found |
| Notes for translators | comments beside the message | comments in TS catalogs; JSON has none | not verified | `description` | `comment` [17] | attributes |
| A third language | one entry file plus its registration, and the area files | same | `locales` in settings plus message files | catalog file | `locales` in the config plus a catalog | up to the app |
| Size of the layer, gzip (Probe) | 0.9 kB | 19.0 kB | 1.8 kB | not measured | not measured | not measured |
| Asks of the build | nothing | nothing | compiler before type check, tests and server | nothing, or a precompile step | a macro transform (native, Babel or SWC) [22] | nothing |

typesafe-i18n and `use-intl` are below, among the dropped.

## Finalists

1. **Typed catalog with no dependency**: required by the brief. Built twice, because the evidence differs: messages as **data** (`'{family} is back'`) and as **functions** (`(v) => ...`).
2. **i18next**: the run-time dictionary, with the largest tool set of its own.
3. **Paraglide JS**: the compiler. Built in both modes, default and per-locale.

They are three different architectures, so what separates them is the approach and not only the brand.

## Dropped, and why

- **FormatJS / react-intl.** The closest call. Its CLI is a native binary and ran here with TypeScript 7.1 (`extract`, `compile --ast`: Probe). It was dropped because its types do not read the ICU string: with `defineMessages` and `MessageArgumentsFromCatalog`, `$t({ id: 'a.vars' })` for `Copied {name} to {place}` compiled with no values at all (Probe). Arguments are checked only against a contract, which an ESLint autofix can write into each message [15]; that adds ESLint to a repository that has no linter. "A wrong variable fails the type check" would then rest on generated annotations. Its bundle and speed were **not measured**. If ICU syntax becomes a requirement (a translation agency, for example), it deserves a prototype.
- **Lingui.** Its Vite plugin has a native macro transform for Vite 8 [22], so the bundle would build. But the server, the MCP process and the tests run TypeScript directly under Bun, where no transform runs; what serves there, the runtime macro, is marked experimental and "may change in a minor release" [24]. Ids come from the source text by default, against "ids say meaning" (explicit ids are possible), and the typed registration covers ids, not values [13]. Not prototyped.
- **MessageFormat 2.** The Unicode syntax is stable and part of CLDR [27], but `Intl.MessageFormat` is still at Stage 1, listed so in the ECMA-402 tracker edited on 2026-11-13 [28]; its champion wrote in 2024 that it was "stuck, and unlikely to advance for some number of years" [29]. The polyfill gives no typed arguments. Watch it, do not build on it now.
- **typesafe-i18n.** The nearest existing library to the typed catalog. One release in 12 months (5.27.1, 2026-02-11, Reg), last push 2026-03-22, 43 open issues (GitHub API); the repository says "Created by Ivan Hofer (1995-2023)" and now lives under another organisation (Exa, https://github.com/ivanhofer/typesafe-i18n). It also asks for a generator.
- **`use-intl`** (4.16.2, 2026-12-10, Reg) was seen in the registry and **not examined**.

## A fact that affects every candidate

- **Spanish has three plural categories**: `one`, `many`, `other`. `many` is used for exact millions. Checked in Bun 1.3.10 and Node 24, and stated by i18next [16]. A check that demands every category would ask for a form that counts in this product may never reach; i18next's linter requires only what whole numbers below one million select [9]. The typed catalog copies that rule: `many` is optional and reads as `other`.
- **typescript-eslint does not run on TypeScript 7 alone.** Parser 8.77.0 declares `typescript >=4.8.4 <6.1.0` (Reg). Support for the native compiler is experimental and still needs TypeScript 6 installed beside it [30]. So a hard-coded-text check should not depend on ESLint with that parser. Oxlint, `i18next-cli lint` (SWC) and TypeScript 7.1's own `typescript/async` API do not have the problem.

## Sources

1. Doc https://www.i18next.com/blog/i18next-27-react-i18next-18 (2026-11-07)
2. Exa https://github.com/i18next/i18next/releases (27.2.13 and 27.2.16)
3. Doc `README.md` of `@inlang/paraglide-js` 3.5.1, as installed. It still says the package "is on v2".
4. Exa https://github.com/generaltranslation/paraglide-js/releases
5. Exa https://github.com/formatjs/formatjs/releases
6. Exa https://github.com/lingui/js-lingui/releases
7. Exa https://github.com/messageformat/messageformat/releases
8. C7 `/websites/i18next`, https://www.i18next.com/typescript/selector-api
9. C7 `/websites/i18next`, https://www.i18next.com/cli/commands/lint, and `/i18next/i18next-cli`, https://github.com/i18next/i18next-cli
10. C7 `/generaltranslation/paraglide-js`, https://github.com/generaltranslation/paraglide-js/blob/main/docs/checking-translations.md
11. C7 `/formatjs/formatjs`, https://github.com/formatjs/formatjs/blob/main/docs/src/docs/react-intl/api.mdx
12. C7 `/formatjs/formatjs`, https://github.com/formatjs/formatjs/blob/main/crates/formatjs_cli/README.md
13. C7 `/lingui/js-lingui`, https://github.com/lingui/js-lingui/blob/main/website/docs/guides/typed-message-ids.md
14. C7 `/lingui/js-lingui`, https://github.com/lingui/js-lingui/blob/main/website/docs/ref/cli.md
15. C7 `/formatjs/formatjs`, https://github.com/formatjs/formatjs/blob/main/docs/src/docs/tooling/linter.mdx and `docs/src/docs/intl.mdx`
16. C7 `/websites/i18next`, https://www.i18next.com/translation-function/plurals
17. C7 `/lingui/js-lingui`, https://github.com/lingui/js-lingui/blob/main/website/docs/ref/macro.mdx
18. C7 `/generaltranslation/paraglide-js`, https://github.com/generaltranslation/paraglide-js/blob/main/docs/variants.md
19. Doc https://www.i18next.com/how-to/add-or-load-translations
20. C7 `/generaltranslation/paraglide-js`, https://github.com/generaltranslation/paraglide-js/blob/main/docs/compiling-messages.md, `docs/build-workflow.md` and `docs/per-locale-build-architecture.md`
21. C7 `/formatjs/formatjs`, https://github.com/formatjs/formatjs/blob/main/docs/src/docs/getting-started/installation.mdx and `message-distribution.mdx`
22. C7 `/lingui/js-lingui`, https://github.com/lingui/js-lingui/blob/main/website/docs/ref/vite-plugin.md
23. C7 `/generaltranslation/paraglide-js`, https://github.com/generaltranslation/paraglide-js/blob/main/docs/basics.md
24. C7 `/lingui/js-lingui`, https://github.com/lingui/js-lingui/blob/main/website/docs/ref/core.md
25. Doc https://github.com/generaltranslation/paraglide-js/blob/main/docs/basics.md, "ESLint and Oxlint"
26. Doc https://github.com/lingui/js-lingui/blob/main/website/docs/ref/eslint-plugin.md
27. Exa https://github.com/unicode-org/message-format-wg
28. Exa https://github.com/tc39/ecma402/wiki/Proposal-and-PR-Progress-Tracking, and https://github.com/tc39/proposal-intl-messageformat
29. Exa https://github.com/tc39/proposal-intl-messageformat/issues/49
30. Exa https://github.com/typescript-eslint/typescript-eslint/pull/12803 (merged 2026-11-10) and https://github.com/typescript-eslint/typescript-eslint/issues/13181
