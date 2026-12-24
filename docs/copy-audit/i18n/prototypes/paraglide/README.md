# paraglide

Paraglide JS 3.5. `src/paraglide` is compiled from `messages/` and must exist before `tsc`, the tests or the server run.

- `bunx vite build paraglide` puts every language in the entry. `PER_LOCALE=1 OUT=dist-per-locale bunx vite build paraglide` makes one build per language.
- `cd paraglide && bunx inlang check --project ./project.inlang` finds missing and unused messages.

Run: see `../README.md`; `bunx vite paraglide`.
