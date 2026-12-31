# PR #92 browser pass: head 9852e297 against main f9d314f

## Result

The branch is better than `main` where it claims to be, and no difference was found in ordinary use. One narrow case still leaves a piece unsent until a reload (row 3b), on both sides.

## A. What must be better than main

"Blank" means `#root` has no children. "Stopped" means the lab process was stopped and started again (the page gets 502 through the preview proxy). "Aborted" means requests to `/api` were aborted in the browser (the page can say «Local»). No reload unless said.

| # | What was done | Branch | main | Verdict |
|---|---|---|---|---|
| 1a | Typeface edit, lab stopped, page broken after 6 s (status still «Guardando…»), 12 s, lab back | In the lab (API and disk) in 0.5 s; page still blank | Missing after 60 s | better |
| 1b | Same, broken after 45 s, when the page says «No se guarda… Hay una copia en este navegador» | In the lab in 2 s | Missing | better |
| 1c | Same, requests aborted; page says «Local», «Guardado en este navegador» | In the lab in 2.5 s | Missing | better |
| 2a | Piece edited with the lab away, page not yet «Local», switch to Tipografía, lab back (stopped, and aborted) | Sent in 1 to 2.5 s | Same | same |
| 2b | Page says «Local», piece edited, switch to Tipografía, 20 s, lab back | Sent in 2 s without opening the piece | Missing after 60 s (the typeface edit does go) | better |
| 3a | Piece edited with the page «Local», page breaks, 20 s, lab back | Piece and typeface edit both sent | Neither | better |
| 3a' | Piece edited with the lab stopped, page breaks, lab back after about 20 s or 45 s | Sent in 2 s | Missing (run at about 20 s) | better |
| 3b | Piece edited with requests aborted but the line of events still open, so the page never says «Local»; page breaks, 12 s, lab back | **Missing after 60 s.** A reload sends it | Missing (reload not tried) | same; not fixed |
| 4a | A point of `n` held and moved, page breaks, button let go (lab up) | In the lab | In the lab | same |
| 4b | A slider held, page breaks, let go | In the lab | In the lab | same |

About 3b: the piece gives up after its retries (three, 5 s apart). It is sent again only if the page comes back from «Local», or the line of events reopens. Aborting requests leaves that line open, which a lab that really goes away does not do (row 3a'). It would take a lab that refuses saves while its events stay connected. That explanation comes from reading the code; the outcome is what was observed.

## B. Ordinary use (only differences are listed)

No differences. What was seen, identical on both sides:

| # | What was done | Seen on both | Verdict |
|---|---|---|---|
| 5 | Cold open `#p=cubierta&m=glyph&g=a`, a second address, key 2, back, forward, reload, cold open of Espina glyphs | Typeface, mode and letter follow the address; reload keeps the place | same |
| 6 | PUTs counted for one slider drag, one typed figure, one point moved, one piece text | Exactly one each; none on opening or while idle | same |
| 7 | Lab stopped, edit, tab closed, lab up, open again | «Recuperar» offered; pressing it puts the edit in the lab | same |
| 8 | Two tabs of one context, edit in each, then an agent save through the API | The other tab follows; only the editing tab sends; both say «agent actualizó el proyecto (rev 4)» | same |
| 9 | Lab started with `FONTLAB_READONLY=1`, a knob and a piece edit | «Solo lectura · cambios sólo en este navegador»; no non-GET requests; lab unchanged | same |
| 10 | Dev server: touch, add a line, take it back; then one typeface and one piece edit. Branch: `lib/page.ts`, `lib/persistence.ts`, `lib/lettering.ts`, `App.tsx`. main: the last three it has (no `page.ts`) | Every change reloads the whole page; one events connection; one PUT per edit. Nothing doubled | same |
| 11 | Console errors, warnings and page errors in all runs | The same set on both sides after normalising times and bundle names. Page errors are only the provoked ones | same |

## How the page was broken

- First, as a translator does: every text node under `#root` was replaced by a `<font>` holding a copy of the text; then a key or a button that redraws. React threw `removeChild ... not a child of this node`.
- Where the redraw that followed did not remove any wrapped text (rows 1b, 1c, 3a), `removeChild`, `insertBefore` and `appendChild` under `#root` were then made to throw. This is a forced break, not a translator.

## Other conditions

- A and B (except 10) ran on built pages (`vite build`, `vite preview`), one lab and one page per side on their own ports, a fresh copy of the sample projects per scene, Chromium 1280x720.
- Edits were made with real keys and mouse. The agent save was an API write with author `agent`.
- "In the lab" was read through the API and from the JSON file on disk.
- Waits were the page's own. The machine did not noticeably slow them.

## Not produced for real

- No real translator extension and no real network loss.
- "Another tab" is two pages of one browser context.
- Component Fast Refresh without a full reload was not reached: each file saved caused a full reload.

Shots: `page-saves/shots/` (`<scene>-<step>-<head|main>.png`).
