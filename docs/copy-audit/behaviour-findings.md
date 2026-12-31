# Behaviour findings from the copy audit

Defects that are not wording, merged from the audit reports for the implementation plan. Full records are in `behaviour-findings.json`. Every cited line was checked against the code where the record says so; the product was not run for this list. Line numbers are those of this branch.

## Summary

| id | title | kind | severity | code check |
|---|---|---|---|---|
| B001 | Drawing remarks are merged across masters by their Spanish sentence, so two different remarks can collapse into one and translation changes the result. | logic-reads-text | blocks i18n | confirmed in code |
| B002 | The review groups checks by weight by looking for « (WeightName)» at the end of the check title. | logic-reads-text | blocks i18n | confirmed in code |
| B003 | The release error for the other half of a family is made by replacing the words «Release bloqueado:» in an error sentence. | logic-reads-text | blocks i18n | confirmed in code |
| B004 | The Spanish parameter group names are also the identifiers that gather the parameters and name the saved locks. | logic-reads-text | blocks i18n | confirmed in code |
| B005 | The engine composes people's sentences with Spanish grammar functions (article by gender, y/e, «de el» to «del», hand plurals), one of which is already wrong. | logic-reads-text | blocks i18n | confirmed in code |
| B006 | Sentences are saved as data: undo labels, history messages, proposal titles, snapshot names and the description of a font born from a piece. | logic-reads-text | blocks i18n | confirmed in code |
| B067 | The brief of three starting points would match a word search in English that it misses in Spanish, so translating it changes the variations. | logic-reads-text | blocks i18n | confirmed in code |
| B068 | Pasting and drawing are told apart by comparing the word that also goes into the undo label. | logic-reads-text | blocks i18n | confirmed in code |
| B007 | A lettering piece has no browser copy and no leave warning: reload after a failed save, read-only mode or going offline loses the edits, while two texts promise they are safe. | lost-work | high | confirmed in code |
| B008 | «Usar la del servidor» on a piece conflict discards the edits and empties undo, while on a typeface it can be undone. | lost-work | high | confirmed in code |
| B009 | Accepting a lettering proposal does not save first, empties undo and overwrites any newer revision with the whole piece as it was when proposed. | lost-work | high | confirmed in code |
| B010 | Generating a release deletes the previous files before building the new ones, so a failed build leaves none. | lost-work | high | confirmed in code |
| B011 | «Eliminar para siempre» swallows a failed removal and leaves the browser snapshots, which a new typeface with the same id inherits. | text-promises-more-than-code | high | confirmed in code |
| B012 | The id of a deleted typeface can be taken by a new one, so restore returns under another id, pieces point at the newcomer and «uses» reports nobody. | other | high | confirmed in code |
| B013 | A proposal that restores an old revision is shown as «Sin cambios respecto al estado actual» and its preview shows the current design. | text-promises-more-than-code | high | confirmed in code |
| B014 | Rejecting a proposal is one click with no undo and cannot be reopened. | lost-work | high | confirmed in code |
| B015 | When the delete reply is lost, the dialog says «No se pudo eliminar» although the typeface is already in the trash. | text-promises-more-than-code | high | confirmed in code |
| B016 | The spacing canvas traps the keyboard: Tab and Shift+Tab cycle its targets and never leave. | accessibility | high | confirmed in code |
| B017 | Margin bands and kerning handles have no role or name, and the line that reports the target and its value is not announced. | accessibility | high | confirmed in code |
| B018 | «Adelgazamiento en uniones» works backwards: 1 means no thinning, and raising it thickens joins. | label-opposite-to-effect | high | confirmed in code |
| B019 | In Osario the keys web, branch, taper, engrave and hook drive hollowness, horns, needles, barbs and horn curve but keep the generic labels. | label-opposite-to-effect | high | confirmed in code |
| B020 | Tester «Tamaño» does nothing in Cascada and Párrafos and stops at 64 px in Espaciado; «Interlínea» does nothing in Espaciado and is floored at 1.3 in Párrafos, whose caption prints the typed value. | control-without-effect | high | confirmed in code |
| B021 | Proposals live in two places: the agents panel says «Sin propuestas pendientes» beside a pending lettering proposal, and the Criadero sends people to «Propuestas», which a typeface does not have. | text-promises-more-than-code | high | confirmed in code |
| B022 | The seed button is a die and a number: it opens the Criadero, or redraws the whole piece if a letter is chosen, while the key R redraws only that letter. | label-opposite-to-effect | high | confirmed in code |
| B023 | Server and worker error strings are shown to people as they come (English validator output, paths of the document), and agents receive Spanish ones. | other | high | confirmed in code |
| B024 | Dragging the weight slider misses one frame on the production build (late 10.7 %, workP95 19.9 ms; 61 % at 4x CPU); the margin drag also misses at 4x. | performance | high | not checkable from code |
| B025 | Several actions drop work silently: an agent save of the open piece empties undo; breeding from an earlier generation drops later ones; a new litter clears the chosen parents; a second sketch replaces the first; «Limpiar» erases the agent log; all undo steps end on reload or on changing typeface. | lost-work | medium | confirmed; one part not checkable |
| B026 | Deleting a typeface drops its undo steps and pinned comparison even if Deshacer follows, while the dialog says it can be recovered whenever you like. | lost-work | medium | confirmed in code |
| B027 | Only 20 snapshots are kept and the oldest is dropped silently, recovered «Sin guardar» work included; offline work with no matching typeface is only offered in a short toast. | lost-work | medium | confirmed in code |
| B028 | The dashboard gives up on an export at 180 s while the server may work for 600 s. | text-promises-more-than-code | medium | confirmed in code |
| B029 | «Modificado respecto a la última versión guardada» and «Guardado» compare with the value when the typeface was opened, not with the last save. | text-promises-more-than-code | medium | confirmed in code |
| B030 | The «changed» marker and the hint are not properly tied to their slider: the marker is either read before every changed slider's name or not at all, and the hint is not its description. | accessibility | medium | confirmed; one part not checkable |
| B031 | Save state, compile result or error, undo/redo and the end of a slow render are not announced. | accessibility | medium | confirmed in code |
| B032 | The Criadero comparison, the command palette and the shortcut sheet do not take or keep focus; after Tab leaves the palette field, Escape no longer closes it; the sheet has no close button. | accessibility | medium | confirmed in code |
| B033 | The project menu is announced as a menu but takes no focus, ignores arrows and Escape; focus falls to the page after dialogs from it and other actions; the glyph list is hundreds of Tab stops with no arrows or skip link, and Enter only selects. | accessibility | medium | confirmed; one part not checkable |
| B034 | Disabled buttons explain why only in a tooltip that keyboard users cannot reach, busy primary buttons replace their name with an unnamed skeleton, and the palette list has no name. | accessibility | medium | confirmed in code |
| B035 | Single-key shortcuts cannot be turned off (a digit while drawing leaves the editor), toasts with Deshacer vanish in 9 s, secondary text is below 4.5:1, and drawing tools need a pointer. | accessibility | medium | confirmed; one part not checkable |
| B036 | Compiling now and copying the Tester link exist only in the palette, and R, B and digits do different things per mode. | other | medium | confirmed in code |
| B037 | When nothing matches in the command palette, the only entry, and so the default, is «Pedir a un agente». | other | medium | confirmed in code |
| B038 | Licence, vendor ID, author and the «Para qué es» switch that changes the review sit in the last, closed group of another panel; the review names it but offers no way there. | other | medium | confirmed; one part not confirmed |
| B039 | The whole parameter panel stays open in Tester, Release and Criadero while kerning, overall spacing and metadata are folded below it; automatic spacing (solve_spacing) has no control; kerned pairs are nowhere listed. | other | medium | confirmed in code |
| B040 | The dashboard shows «rev N» but has no way to list or restore a revision; only agents can. | other | medium | confirmed in code |
| B041 | Pieces cannot be deleted, renamed or duplicated from the dashboard although dialogs speak of «sus piezas»; creating one is hidden as an option of a select. | other | medium | confirmed in code |
| B042 | Pressed group names mean «may vary» in Variaciones and «stays fixed» in the Criadero, and fixing one letter also freezes weight, terminals, serifs and heights. | label-opposite-to-effect | medium | confirmed in code |
| B043 | «Todos» adds the same difference to every master rather than the same value; the strip under the letter changes what is shown but not the master edited; a kerning pair applies to all masters without saying so. | label-opposite-to-effect | medium | confirmed in code |
| B044 | «Intensidad» (Mono), «Grano» (Mono, Grabado) and «Alcance» (field at 0) do nothing but stay active; «Completar alfabeto…» opens on a finished alphabet. | control-without-effect | medium | confirmed; one part not checkable |
| B045 | A piece name with spaces or accents (capitals are lowercased on input) leaves «Crear» disabled with no message. | other | medium | confirmed; one part not confirmed |
| B046 | The «Faltantes» tooltip says «nunca con fuente de reserva», but with the compiled font the system font fills missing characters. | text-promises-more-than-code | medium | confirmed in code |
| B047 | Proposal diffs print lsb/rsb, «brief.{key}», «features», raw meta keys and «undefined → experimental»; some option values have no label and show as code. | other | medium | confirmed in code |
| B048 | Variations are biased by Spanish and English regular expressions over the designer's brief; other languages and synonyms get no bias and no notice. | logic-reads-text | medium | confirmed in code |
| B049 | Some values are both identifier and visible word: intents and starting-point uses in Spanish, commission status, style names Regular/Italic, default licence, vendor and author strings compared by the code. | logic-reads-text | medium | confirmed in code |
| B050 | Dates, hours, the page language and the exported specimen are fixed to «es». | locale-hard-coded | medium | confirmed in code |
| B051 | Numbers, percentages, units and lists are formatted by hand (toFixed, typed «%», joined with « y »): the same limit reads 1,35 in one place and 1.35 in a toast. | locale-hard-coded | medium | confirmed in code |
| B052 | New typefaces and the Tester sample language default to «es» whatever the person speaks. | locale-hard-coded | medium | confirmed in code |
| B053 | Relative times can read «hace 60 min» or «hace 24 h», and «Hay cambios de las {hour}» receives a date after twelve hours («de las 24 dic»). | other | medium | confirmed in code |
| B054 | solve_spacing with unknown masters answers «Internal server error»; a list that is only partly unknown is silently narrowed. | agent-tool-contract | medium | confirmed in code |
| B055 | set_kerning accepts glyph names that do not exist and set_features accepts include() although its description forbids it; only a later check or the release compiler refuses. | agent-tool-contract | medium | confirmed in code |
| B069 | The messages as decided need data that the code does not pass today. | other | medium | confirmed in code |
| B070 | A check of Font Bakery that breaks is added to the failures of the font. | text-promises-more-than-code | medium | confirmed in code |
| B056 | A non-JSON body answers «projectId is required»; render_lettering's schema does not require name or proposalId; list_commissions ignores an unknown project; a bad family name answers validator output; «not found» names no listing tool; «unknown letters» lists none; restore and compose_lettering report an unknown project confusingly. | agent-tool-contract | low | confirmed in code |
| B057 | Tool results carry only text and images: the data of a tool (proposal rationales, render URLs) is dropped. | agent-tool-contract | low | confirmed in code |
| B058 | The glyph column, the grid and the review count different sets (305/305, 307, 290/351), and «dibujados» includes automatic letters while the completion dialog means drawn by hand. | other | low | confirmed in code |
| B059 | The same notice count filters the list, opens Release or opens the agents panel; which library a typeface uses is never shown although it decides which parameters exist. | other | low | confirmed in code |
| B060 | Duplicated controls: weight reachable five ways, delete twice in the project menu, margins edited in three places, pieces' «Acabado» in two, «Criadero» and the seed button doing the same, «Variaciones» and «Criadero» overlapping. | other | low | confirmed in code |
| B061 | Hard-to-find controls: the single-axis slider has no visible label, the trash entry is absent while empty, the reset button shows only on hover or focus, per-letter knobs hide in a select, the grade buttons' question is screen-reader only, comparing is only in the Tester. | other | low | confirmed in code |
| B062 | The status bar announces 1–7 modes over six tabs, «todos los ajustes» leaves drawing, retouch and note, and «Peso» in the Tester drives the first axis whatever it is. | text-promises-more-than-code | low | confirmed in code |
| B063 | «Corte fino» and «Esténcil» are added into one gap before drawing, and the serif-length hint says «Proporción del asta» although reach depends on stem and x-height and is drawn at 0. | control-without-effect | low | confirmed in code |
| B064 | The sample interface in the Tester adds unnamed or unmarked buttons and navigation, most modes have no heading, letters on the piece stage cannot take focus, and sample words lead many button names. | accessibility | low | confirmed; one part not checkable |
| B065 | The number under a kerning pair was reported to be only the manual part. | other | low | not confirmed |
| B066 | Tracking is entered in per mille in the Tester and in parts of the em in a piece. | other | low | confirmed in code |
| B071 | A script reads an English sentence of the spacing engine to write its sheet. | logic-reads-text | low | confirmed in code |
| B072 | The description of Quebrada says 12° and the typeface starts at 13°. | text-promises-more-than-code | low | confirmed in code |
| B073 | The button that shows the resolved proposals counts all of them, but the list shows only the last 20. | text-promises-more-than-code | low | confirmed in code |
| B074 | Several parameters of the tools have no description, so an agent has to guess them. | agent-tool-contract | low | confirmed in code |
| B075 | Outside a Mac the shortcuts read CtrlZ and ⇧CtrlZ. | other | low | confirmed in code |
| B076 | A value that is not set is shown to people as «undefined». | other | low | confirmed in code |
| B077 | After a file of a release is downloaded, the release of another typeface never answers. | other | high | only observed |

## Claims the code did not bear out

- The number under a kerning pair is the manual part only: not confirmed (its own low finding).
- Capitals leave «Crear» disabled (interface-map flag, P141): not confirmed, the input lowercases them.
- Review lines give no way to the fields (F13): each names the group, none opens it.
- Whether the change marker enters the slider name (F23, P058 against the accessibility reviewer) is not checkable from code.

## Left out as wording

Interface-map findings F01, F05, F09, F10, F14, F15, F17, F18, F21 and F22 (one word with several meanings, several words for one thing), and label flags that only ask for another word, belong to the copy proposals. Flags of kind `no-accessible-name`, `duplicate` and `hidden-or-hard-to-find` are covered above.

## logic-reads-text

### B001 Drawing remarks are merged across masters by their Spanish sentence, so two different remarks can collapse into one and translation changes the result.

- Severity: blocks i18n. Translating the sentences changes which remarks survive; one is already lost today.
- Area: engine
- Evidence: `packages/engine/src/drawing-lint.ts:181`, `packages/engine/src/drawing-lint.ts:184`, `packages/engine/src/drawing-lint.ts:139`, `packages/engine/src/drawing-lint.ts:147`
- Code check: confirmed in code: line 181 compares k.detail === l.detail; line 184 keys remarks without a contour on id + first word, and both flat-end overshoot sentences start with «El».
- Seen by: i18n/findings.md (code); translator reviewer (executed lintContours/lintGlyph: a short I loses its cap-height remark); inventory logicReaders. Not seen in the running product.
- What to do: Merge by {id, kind: flat|curve|stem, edge: baseline|xHeight|capHeight} and build the text afterwards from the code. Add a test with a letter that misses two lines, passing in both languages.

### B002 The review groups checks by weight by looking for « (WeightName)» at the end of the check title.

- Severity: blocks i18n. Any wording or word order without « (Bold)» at the end silently stops the grouping.
- Area: dashboard: Release review
- Evidence: `apps/web/src/components/Review.tsx:37`, `apps/web/src/components/Review.tsx:39`, `apps/web/src/components/Review.tsx:98`, `packages/engine/src/checks.ts:86`, `packages/engine/src/checks.ts:189`, `packages/engine/src/checks.ts:246`, `packages/engine/src/checks.ts:261`
- Code check: confirmed in code: c.title.endsWith(` (${w})`) builds the stem; the title is also part of the React key (line 98). checks.ts:261 already says «en {name}» without brackets and is not grouped.
- Seen by: translator reviewer (verdicts and extra:title-parsed-by-weight); inventory logicReaders. Code only.
- What to do: Give each check a master field and group by id + data; Review.tsx stops reading c.title; keys use id + master.

### B003 The release error for the other half of a family is made by replacing the words «Release bloqueado:» in an error sentence.

- Severity: blocks i18n. Editing or translating the sentence removes the explanation with no failing test.
- Area: server: release
- Evidence: `apps/server/src/release.ts:205`, `apps/server/src/release.ts:54`, `apps/server/src/release.ts:55`, `apps/server/src/release.ts:56`
- Code check: confirmed in code: releaseProblem(mate.project)?.replace('Release bloqueado:', …).
- Seen by: translator reviewer; inventory logicReaders. Code only.
- What to do: Return {code, data, half} from releaseProblem and compose the sentence per language; no string method runs on a sentence.

### B004 The Spanish parameter group names are also the identifiers that gather the parameters and name the saved locks.

- Severity: blocks i18n. A translated or renamed group name empties a panel group or loses a saved lock without an error.
- Area: engine, dashboard: parameters panel, Criadero, Variaciones
- Evidence: `packages/engine/src/params.ts:78`, `apps/web/src/components/Inspector.tsx:13`, `apps/web/src/components/Inspector.tsx:62`, `apps/web/src/components/Inspector.tsx:63`, `packages/engine/src/breed-font.ts:20`, `packages/engine/src/breed-font.ts:24`, `apps/web/src/lib/criadero-fuente.ts:120`, `apps/web/src/components/CommandPalette.tsx:100`
- Code check: confirmed in code: GROUPS literals are repeated in Inspector.tsx and breed-font.ts, locks are `group:${group}`, and the palette compares the group «Glifos» by its label (CommandPalette.tsx:100).
- Seen by: translator reviewer (extra:group-ids); inventory logicReaders. Code only.
- What to do: Introduce neutral group ids first, in a change that alters no text, with a table from old lock ids to new; rename and translate afterwards (proposals P028 to P032 and P117 cannot be done as copy).

### B005 The engine composes people's sentences with Spanish grammar functions (article by gender, y/e, «de el» to «del», hand plurals), one of which is already wrong.

- Severity: blocks i18n. The engine returns finished Spanish sentences with Spanish grammar built in, so there is nothing to translate from.
- Area: engine
- Evidence: `packages/engine/src/judge.ts:224`, `packages/engine/src/judge.ts:225`, `packages/engine/src/judge.ts:226`, `packages/engine/src/judge.ts:267`, `packages/engine/src/judge.ts:319`, `packages/engine/src/accepted.ts:37`, `packages/engine/src/accepted.ts:39`, `packages/engine/src/checks.ts:112`
- Code check: confirmed in code: nameOf/sentence/and are as described; and() tests /^«?i/ only, so «rn» y «hi» comes out where Spanish needs «e»; checks.ts:112 prints «cambia(n)».
- Seen by: translator reviewer (extra:engine-grammar); i18n/findings.md (who owns the sentences). Code only.
- What to do: Engine and lettering return {code, data}; a say(t, note) layer above them composes whole sentences per language (lists through Intl.ListFormat, plurals per language). Also stop lowercasing labels and splicing them after verbs (lib/actions.ts:48, lib/criadero-fuente.ts, modes/Criadero.tsx:90).

### B006 Sentences are saved as data: undo labels, history messages, proposal titles, snapshot names and the description of a font born from a piece.

- Severity: blocks i18n. Text written into projects, history and files keeps the language it was written in; the catalog design has to decide this before it exists.
- Area: dashboard, server, engine: saved data
- Evidence: `apps/web/src/lib/judge.ts:197`, `apps/web/src/lib/judge.ts:199`, `apps/web/src/lib/store.ts:263`, `apps/web/src/lib/store.ts:312`, `apps/server/src/store.ts:114`, `apps/server/src/store.ts:185`, `apps/server/src/tools.ts:370`, `packages/lettering/src/species/project.ts:16`
- Code check: confirmed in code: «Lo quiero así: {check title}», «Instantánea HH:MM», «Cursiva de «…»» and a Spanish description are saved, beside English «Restore rev N».
- Seen by: extraction.md (persisted rows); i18n/findings.md (saved sentences, English written by the browser); translator reviewer. Code only.
- What to do: i18n/findings.md: show old entries as written; new entries keep an English message plus an optional {code, data}. Translator reviewer: save the operation and its data, never a sentence, so the undo button and cards are not in English. A snapshot name saves data, not words.

### B048 Variations are biased by Spanish and English regular expressions over the designer's brief; other languages and synonyms get no bias and no notice.

- Severity: medium. Behaviour of a tool depends on the language somebody writes in.
- Area: server: generate_variations
- Evidence: `apps/server/src/tools.ts:88`, `apps/server/src/tools.ts:108`
- Code check: confirmed in code.
- Seen by: translator reviewer (extra:brief-bias-by-words); inventory logicReaders.
- What to do: Bias from ids (intent, use cases), or say that the brief could not be read. It does not block the catalogs: it reads the designer's words, not ours.

### B049 Some values are both identifier and visible word: intents and starting-point uses in Spanish, commission status, style names Regular/Italic, default licence, vendor and author strings compared by the code.

- Severity: medium. Translating any of these labels would change stored data or comparisons.
- Area: engine, server, dashboard: identifiers shown as text
- Evidence: `apps/server/src/app.ts:120`, `apps/web/src/components/Starts.tsx:73`, `apps/web/src/components/Encargos.tsx:17`, `apps/web/src/components/Review.tsx:23`, `apps/web/src/components/Review.tsx:24`, `packages/engine/src/project.ts:396`, `apps/server/src/release.ts:220`, `pipeline/fontlab/compile.py:36`, `packages/engine/src/checks.ts:231`, `packages/engine/src/checks.ts:325`, `apps/web/src/lib/persistence.ts:342`, `apps/web/src/lib/proposals.ts:26`
- Code check: confirmed in code.
- Seen by: inventory logicReaders; translator reviewer; agent-surface.md (Spanish values agents send or read).
- What to do: Keep the ids as they are on disk and in tool contracts, and give each a label from the catalog. Style names stay English in the font and on screen. Never translate these in place.

### B067 The brief of three starting points would match a word search in English that it misses in Spanish, so translating it changes the variations.

- Severity: blocks i18n. «geométrica» has an accent and does not match /geometr/; “geometric” does. A new typeface from Prisma, Órbita or Sigilo would get squarer, lower-contrast variations just because its brief is in English.
- Area: server: generate_variations
- Evidence: `apps/server/src/tools.ts:93`, `apps/server/src/tools.ts:108`, `packages/engine/src/styles/deco/presets.ts:93`
- Code check: confirmed in code: the twelve patterns were run over the texts of the starting briefs in both wordings; only this keyword changes its result.
- Seen by: settling pass of the decisions, with B048.
- What to do: Bias from ids (the starting point, the intent) and not from the words of a brief that the lab wrote. If the search stays for what the designer writes (B048), decide whether these three should have the bias and compare their variations before and after.

### B068 Pasting and drawing are told apart by comparing the word that also goes into the undo label.

- Severity: blocks i18n. Translating the label of one side only makes a failed paste say that nothing was drawn. One test reads the sentence (limits.test.ts:55), so it has to change with it.
- Area: dashboard: Glyph editor
- Evidence: `apps/web/src/lib/drawing.ts:122`, `apps/web/src/lib/drawing.ts:126`, `apps/web/src/lib/drawing.ts:329`, `apps/web/src/lib/drawing.ts:338`
- Code check: confirmed in code: addPaths compares label === 'pegar' and prints the same label in the undo message.
- Seen by: settling pass of the decisions.
- What to do: Pass an id for the action (paste, draw, shape) and let the message come from it.

### B071 A script reads an English sentence of the spacing engine to write its sheet.

- Severity: low. Only the sheet of a development script; if the sentence changes, the sheet shows the English words and nothing fails.
- Area: scripts
- Evidence: `scripts/spacing.ts:153`, `packages/engine/src/spacing/solve.ts:379`, `packages/engine/src/spacing/solve.ts:388`
- Code check: confirmed in code: it replaces « (other side)» inside limitPair.
- Seen by: settling pass of the decisions.
- What to do: Return the pair and the side as data; both the script and the messages engine.spacing.side.* print them.

## text-promises-more-than-code

### B011 «Eliminar para siempre» swallows a failed removal and leaves the browser snapshots, which a new typeface with the same id inherits.

- Severity: high. The dialog promises the data is erased and cannot be undone; neither is necessarily so.
- Area: server and dashboard: trash
- Evidence: `apps/server/src/trash.ts:97`, `apps/server/src/trash.ts:98`, `apps/web/src/lib/copies.ts:64`, `apps/web/src/components/Trash.tsx:149`, `apps/web/src/components/Trash.tsx:164`
- Code check: confirmed in code: rm(...).catch(() => {}) (a later erase retries the leftovers, but nothing reports it); no client code drops snap/<id>/ on erase.
- Seen by: destructive-actions reviewer (seen running: locked file left a .borrando folder; a recreated typeface showed the old snapshot).
- What to do: Report a failed removal and drop snap/<project>/ in the browser when an entry is erased; recompute the count in the dialog after a partial failure.
- Copy meanwhile: Do not promise «se borra del disco»; say what stays in this browser.

### B013 A proposal that restores an old revision is shown as «Sin cambios respecto al estado actual» and its preview shows the current design.

- Severity: high. The largest change an agent can propose is shown as no change.
- Area: dashboard: proposals
- Evidence: `apps/web/src/lib/proposals.ts:98`, `apps/web/src/lib/proposals.ts:101`, `apps/web/src/components/AgentPanel.tsx:70`, `apps/web/src/components/AgentPanel.tsx:71`, `apps/web/src/lib/proposals.ts:50`
- Code check: confirmed in code: applyPatch ignores patch.restore yet touched is true, so before equals after and changes is [] instead of null.
- Seen by: destructive-actions reviewer (seen running: accepting replaced the whole typeface).
- What to do: Load the target revision, show its differences and preview it.
- Copy meanwhile: Until then show the sentence «Restaura una revisión anterior…» and disable «Ver en lienzo».

### B015 When the delete reply is lost, the dialog says «No se pudo eliminar» although the typeface is already in the trash.

- Severity: high. Text on screen is wrong exactly when the person has to decide whether work is safe.
- Area: dashboard: trash
- Evidence: `apps/web/src/components/Trash.tsx:45`, `apps/web/src/components/Trash.tsx:53`, `apps/web/src/components/Trash.tsx:106`
- Code check: confirmed in code: every non-404 error, a network failure included, is reported as not deleted.
- Seen by: destructive-actions reviewer (seen running; also a raw «Failed to fetch» as the reason).
- What to do: On a network error read the project list and the trash and say which happened; keep «No se pudo eliminar» for a refusal.

### B021 Proposals live in two places: the agents panel says «Sin propuestas pendientes» beside a pending lettering proposal, and the Criadero sends people to «Propuestas», which a typeface does not have.

- Severity: high. Proposals pending a decision are hidden behind a panel that says there are none.
- Area: dashboard: proposals
- Evidence: `apps/web/src/components/AgentPanel.tsx:214`, `apps/web/src/components/LetteringInspector.tsx:54`, `apps/web/src/lib/criadero.ts:265`, `apps/web/src/modes/Criadero.tsx:277`, `apps/web/src/App.tsx:92`
- Code check: confirmed in code: the canvas flag for a typeface proposal also has «Aceptar» and no «Rechazar».
- Seen by: interface-map F02 and flags (disagreement seen in the browser); P123, P158, P159, P162.
- What to do: One place (or a count that includes both) with one name; add «Rechazar» to the flag.
- Copy meanwhile: Name the panel that really holds the proposal («Agentes» for a typeface).

### B028 The dashboard gives up on an export at 180 s while the server may work for 600 s.

- Severity: medium. The page says it is over while the server still works and blocks.
- Area: dashboard and server: release
- Evidence: `apps/web/src/lib/api.ts:171`, `apps/server/src/ir.ts:10`
- Code check: confirmed in code: timeout 180000 against release: 600_000.
- Seen by: destructive-actions reviewer (saw exports that never finished, cause unknown).
- What to do: Same limit on both sides and a way to stop; repeat on an idle machine to see whether the hang is its own defect.

### B029 «Modificado respecto a la última versión guardada» and «Guardado» compare with the value when the typeface was opened, not with the last save.

- Severity: medium. The words name a reference the code does not use.
- Area: dashboard: parameters panel
- Evidence: `apps/web/src/components/ParamRow.tsx:51`, `apps/web/src/components/ParamRow.tsx:83`, `apps/web/src/lib/persistence.ts:56`, `apps/web/src/lib/store.ts:290`
- Code check: confirmed in code: baseline is set only by «Abrir proyecto».
- Seen by: destructive-actions reviewer (seen running); P056, P058.
- What to do: Update the baseline on save, or name it as the value at opening.
- Copy meanwhile: «Modificado desde que la abriste».

### B046 The «Faltantes» tooltip says «nunca con fuente de reserva», but with the compiled font the system font fills missing characters.

- Severity: medium. The interface claims no fallback font while showing one.
- Area: dashboard: Tester
- Evidence: `apps/web/src/modes/Tester.tsx:299`, `apps/web/src/modes/Tester.tsx:267`
- Code check: confirmed in code: line 267 itself says the undrawn characters use the system font.
- Seen by: interface-map flag mode.tester.missing; P108.
- What to do: Make the box/hide choice apply to the compiled font, or limit the promise to the engine.
- Copy meanwhile: Say that with «Fuente real» missing characters use the system font.

### B062 The status bar announces 1–7 modes over six tabs, «todos los ajustes» leaves drawing, retouch and note, and «Peso» in the Tester drives the first axis whatever it is.

- Severity: low. Small statements that do not match the screen.
- Area: dashboard: small mismatches
- Evidence: `apps/web/src/components/Chrome.tsx:74`, `apps/web/src/components/Inspector.tsx:216`, `apps/web/src/modes/Tester.tsx:297`
- Code check: confirmed in code.
- Seen by: interface-map F28 and flags.
- What to do: Name the composition switch for key 7, say what is kept, and label the slider with the axis name.

### B070 A check of Font Bakery that breaks is added to the failures of the font.

- Severity: medium. ERROR means that the check could not run. Counted as a failure, it tells the designer to fix a font that may have nothing wrong.
- Area: dashboard: Export
- Evidence: `apps/web/src/modes/Release.tsx:126`
- Code check: confirmed in code: FAIL, FATAL and ERROR go into one sum.
- Seen by: settling pass of the decisions (L641).
- What to do: Count FAIL and FATAL as failures and ERROR apart, as export.fileChecks.summary does ({fails}, {broken}). A release with a check that did not run is still not ready.

### B072 The description of Quebrada says 12° and the typeface starts at 13°.

- Severity: low. The description is copied into every typeface that starts from it and into the font.
- Area: engine: starting points
- Evidence: `packages/engine/src/styles/fractura/presets.ts:35`, `packages/engine/src/styles/fractura/presets.ts:15`
- Code check: confirmed in code: slant is 13.
- Seen by: settling pass of the decisions.
- What to do: The final wording leaves the angle out (starts.fractura.description), because the sentence would stop being true when the designer moves Slant. Typefaces saved with the old sentence keep it: they are the designer’s files.

### B073 The button that shows the resolved proposals counts all of them, but the list shows only the last 20.

- Severity: low. Older proposals look lost: the number says they are there.
- Area: dashboard: Agents panel
- Evidence: `apps/web/src/components/AgentPanel.tsx:221`, `apps/web/src/components/AgentPanel.tsx:224`
- Code check: confirmed in code.
- Seen by: copy pass of the decisions.
- What to do: Show them all, in steps if they are many. The wording (proposals.resolved.toggle.action) counts all of them and becomes true.

## lost-work

### B007 A lettering piece has no browser copy and no leave warning: reload after a failed save, read-only mode or going offline loses the edits, while two texts promise they are safe.

- Severity: high. Unsaved work disappears with no question and no copy.
- Area: lettering
- Evidence: `apps/web/src/lib/persistence.ts:422`, `apps/web/src/lib/lettering.ts:147`, `apps/web/src/lib/lettering.ts:272`, `apps/web/src/components/Chrome.tsx:52`, `apps/web/src/lib/copies.ts:56`
- Code check: confirmed in code: beforeunload reads only the typeface store; leavePiece returns true when read-only; copies.ts keeps typefaces only; the offline banner says «los cambios se guardan en este navegador».
- Seen by: destructive-actions reviewer (seen in a throwaway lab with saves answering 500; read-only path read in code).
- What to do: Give pieces the same browser copy and beforeunload prompt as typefaces; then the existing texts become true.
- Copy meanwhile: Banner and save error must say that changes to a piece live only in this window.

### B008 «Usar la del servidor» on a piece conflict discards the edits and empties undo, while on a typeface it can be undone.

- Severity: high. Same button, opposite consequence: on a piece the unsaved work cannot be recovered.
- Area: lettering
- Evidence: `apps/web/src/lib/lettering.ts:280`, `apps/web/src/lib/persistence.ts:329`, `apps/web/src/components/Chrome.tsx:28`
- Code check: confirmed in code: lettering.ts:280 sets past: [] and future: [].
- Seen by: destructive-actions reviewer (seen running); first-time-user reviewer (code).
- What to do: Push the choice as an undo step as the typeface store does, and say beside each button what it replaces, with a toast offering Undo.
- Copy meanwhile: Under the piece conflict: taking the server's version discards your changes and cannot be undone.

### B009 Accepting a lettering proposal does not save first, empties undo and overwrites any newer revision with the whole piece as it was when proposed.

- Severity: high. Accepting a proposal destroys unsaved work and newer saves without saying so.
- Area: lettering
- Evidence: `apps/web/src/lib/lettering.ts:299`, `apps/web/src/lib/lettering.ts:301`, `apps/server/src/lettering/store.ts:157`
- Code check: confirmed in code: accept is called with no prior save and then reloads; the store writes prop.composition whole, with no baseRev check.
- Seen by: destructive-actions reviewer (seen running).
- What to do: Save first, keep undo, and warn when the piece moved on since the proposal's base revision.
- Copy meanwhile: Say that accepting replaces the piece and any unsaved change.

### B010 Generating a release deletes the previous files before building the new ones, so a failed build leaves none.

- Severity: high. The last good export is destroyed by a failed one.
- Area: server: release
- Evidence: `apps/server/src/release.ts:207`, `apps/server/src/release.ts:208`, `apps/server/src/release.ts:209`
- Code check: confirmed in code: rm(outDir) runs before drawing and compiling.
- Seen by: destructive-actions reviewer (seen running: a features error left the folder empty).
- What to do: Build into a new folder and swap it in only on success; then the error can say the previous files are still there.
- Copy meanwhile: Say that generating replaces the previous files, which are removed first.

### B014 Rejecting a proposal is one click with no undo and cannot be reopened.

- Severity: high. A click is irreversible and nothing says so.
- Area: dashboard and server: proposals
- Evidence: `apps/server/src/store.ts:238`, `apps/web/src/components/AgentPanel.tsx:81`
- Code check: confirmed in code: only an open proposal can be resolved.
- Seen by: destructive-actions reviewer (seen running).
- What to do: Let a rejected proposal be reopened (a dialog on each rejection would be out of proportion).
- Copy meanwhile: Say at the button or in a toast that rejecting is final.

### B025 Several actions drop work silently: an agent save of the open piece empties undo; breeding from an earlier generation drops later ones; a new litter clears the chosen parents; a second sketch replaces the first; «Limpiar» erases the agent log; all undo steps end on reload or on changing typeface.

- Severity: medium. Work vanishes without a word, in cases where the typeface store would tell or ask.
- Area: dashboard and lettering: undo and history of work
- Evidence: `apps/web/src/lib/lettering.ts:199`, `apps/web/src/lib/criadero.ts:190`, `apps/web/src/lib/criadero.ts:200`, `apps/web/src/lib/sketch.ts:45`, `apps/web/src/components/AgentPanel.tsx:227`
- Code check: confirmed in code: the five cited lines. not checkable from code: loss of undo on reload was not traced.
- Seen by: destructive-actions reviewer (undo on reload seen running; the rest read in code).
- What to do: Toast with Undo for breed and sketch; say who saved the piece and offer to undo; keep undo per typeface or say «hasta que recargues» where «Se puede deshacer» is promised.

### B026 Deleting a typeface drops its undo steps and pinned comparison even if Deshacer follows, while the dialog says it can be recovered whenever you like.

- Severity: medium. Delete and Undo do not give back everything.
- Area: dashboard: trash
- Evidence: `apps/web/src/components/Trash.tsx:43`, `apps/web/src/components/Trash.tsx:46`, `apps/web/src/lib/copies.ts:64`, `apps/web/src/components/Trash.tsx:119`
- Code check: confirmed in code: forget() and dropReferences() run at delete time; restore does not rebuild them.
- Seen by: destructive-actions reviewer (seen running); first-time-user reviewer judged the text complete (read from the inventory only).
- What to do: Keep undo and the pin across delete and restore, or say they are lost.
- Copy meanwhile: «…puedes restaurarla mientras no la elimines para siempre. Los pasos de Deshacer de esta sesión se pierden.»

### B027 Only 20 snapshots are kept and the oldest is dropped silently, recovered «Sin guardar» work included; offline work with no matching typeface is only offered in a short toast.

- Severity: medium. Recovered work can disappear later, unannounced.
- Area: dashboard: snapshots
- Evidence: `apps/web/src/lib/copies.ts:45`, `apps/web/src/lib/store.ts:313`, `apps/web/src/lib/persistence.ts:90`, `apps/web/src/lib/persistence.ts:159`, `apps/web/src/lib/store.ts:307`
- Code check: confirmed in code: toasts last 4.5 s, or 9 s with an action. Since the row of messages at the foot (2026-12): an error lasts 20 s on show, offers and errors that are covered come back, and time does not run while the row is in use.
- Seen by: destructive-actions reviewer (code only).
- What to do: Never drop a «Sin guardar» snapshot by the limit; use a banner that stays until the person chooses for the offline case.

## control-without-effect

### B020 Tester «Tamaño» does nothing in Cascada and Párrafos and stops at 64 px in Espaciado; «Interlínea» does nothing in Espaciado and is floored at 1.3 in Párrafos, whose caption prints the typed value.

- Severity: high. Sliders and number fields stay active and do nothing, or a caption prints a value that is not drawn.
- Area: dashboard: Tester
- Evidence: `apps/web/src/modes/Tester.tsx:67`, `apps/web/src/modes/Tester.tsx:89`, `apps/web/src/modes/Tester.tsx:91`, `apps/web/src/modes/Tester.tsx:92`, `apps/web/src/modes/Tester.tsx:178`, `apps/web/src/modes/Tester.tsx:184`, `apps/web/src/modes/Tester.tsx:192`, `apps/web/src/modes/Tester.tsx:295`, `apps/web/src/modes/Tester.tsx:296`
- Code check: confirmed in code.
- Seen by: interface-map F04 and flags (measured in the browser); P107.
- What to do: P107: disable with a reason (smallest change) or make them work.

### B044 «Intensidad» (Mono), «Grano» (Mono, Grabado) and «Alcance» (field at 0) do nothing but stay active; «Completar alfabeto…» opens on a finished alphabet.

- Severity: medium. Several controls stay active, or an action opens, where nothing can happen.
- Area: lettering inspector and Glyph overview
- Evidence: `apps/web/src/components/LetteringInspector.tsx:150`, `apps/web/src/components/LetteringInspector.tsx:151`, `packages/lettering/src/schema.ts:103`, `apps/web/src/modes/GlyphsGrid.tsx:58`
- Code check: confirmed in code: the rows show for every finish and the button is never disabled. not checkable from code: the effect of «Alcance» at field 0 was not traced.
- Seen by: interface-map flags (Completar seen in the browser); P098, P151.
- What to do: Disable with a reason or hide, as other finishes do.

### B063 «Corte fino» and «Esténcil» are added into one gap before drawing, and the serif-length hint says «Proporción del asta» although reach depends on stem and x-height and is drawn at 0.

- Severity: low. Two sliders look identical, and one hint misdescribes its maths.
- Area: engine: parameters
- Evidence: `packages/engine/src/styles/deco/kit.ts:160`, `packages/engine/src/params.ts:94`, `packages/engine/src/glyphs/shapes.ts:233`, `packages/engine/src/glyphs/serif.ts:32`
- Code check: confirmed in code: the two cut params are summed into one gap; serif reach depends on stem and x-height and keeps 0.3 of its scale at length 0.
- Seen by: type-designer-en reviewer (code); type-designer-es reviewer (hint).
- What to do: Merge the sliders or say the difference (only Esténcil is a variation axis); correct the hint before translation.

## label-opposite-to-effect

### B018 «Adelgazamiento en uniones» works backwards: 1 means no thinning, and raising it thickens joins.

- Severity: high. Words are reversed against the effect on a shape control.
- Area: engine: parameters
- Evidence: `packages/engine/src/params.ts:89`, `packages/engine/src/glyphs/control.ts:15`
- Code check: confirmed in code: the hint does not state the direction; control.ts multiplies the stroke by joinThin.
- Seen by: interface-map F07 (code); type-designer-es reviewer; P045.
- What to do: Keep the saved value. Either invert only what is shown (P045 risk: agents and people then see different numbers) or rename/hint so the direction is stated.
- Copy meanwhile: The hint must say that 1 is no thinning.

### B019 In Osario the keys web, branch, taper, engrave and hook drive hollowness, horns, needles, barbs and horn curve but keep the generic labels.

- Severity: high. Five knob labels describe things that typeface does not have.
- Area: lettering: Osario; parameters panel
- Evidence: `packages/lettering/src/osario/library.ts:105`, `packages/lettering/src/osario/draw.ts:127`, `packages/lettering/src/osario/draw.ts:147`, `packages/lettering/src/osario/draw.ts:181`, `packages/lettering/src/osario/draw.ts:186`, `packages/engine/src/params.ts:104`
- Code check: confirmed in code.
- Seen by: type-designer-en reviewer (code).
- What to do: Let a library register labels and hints for the keys it reuses (the Bone skin already has correct ones); keys untouched. The names are in `names.json` (osario.knob.*). chaos also has another meaning there, the spacing of the vertebrae, and takes the hint of the skin Bone. The table of parameters that agents read (`apps/server/src/agent.ts:56`) prints the general hints for Osario too and needs the same registry.

### B022 The seed button is a die and a number: it opens the Criadero, or redraws the whole piece if a letter is chosen, while the key R redraws only that letter.

- Severity: high. The same control does two different things depending on a hidden state, and has no name.
- Area: lettering: piece bar
- Evidence: `apps/web/src/modes/Lettering.tsx:155`, `apps/web/src/modes/Lettering.tsx:158`, `apps/web/src/modes/Lettering.tsx:336`, `apps/web/src/modes/Lettering.tsx:338`
- Code check: confirmed in code: no aria-label, so the name is the number.
- Seen by: interface-map F08 (browser and code); accessibility reviewer; P145.
- What to do: P145: always redraw and leave the Criadero to its own button (the reviewer's own suggestion); name the button.
- Copy meanwhile: Tooltip already states both; give it an accessible name.

### B042 Pressed group names mean «may vary» in Variaciones and «stays fixed» in the Criadero, and fixing one letter also freezes weight, terminals, serifs and heights.

- Severity: medium. The same five pressed buttons mean opposite things, and one lock freezes much more than it says.
- Area: dashboard: Variaciones and Criadero
- Evidence: `apps/web/src/modes/Variations.tsx:108`, `apps/web/src/modes/Criadero.tsx:245`, `apps/web/src/lib/criadero-fuente.ts:82`, `apps/web/src/lib/criadero-fuente.ts:95`
- Code check: confirmed in code: the freeze is told in the tooltip.
- Seen by: interface-map F11 and flags (browser and code); P117, P118; first-time-user reviewer.
- What to do: Spell out «Puede variar» and «Dejar fijo»; say the letter lock's cost before it is pressed.

### B043 «Todos» adds the same difference to every master rather than the same value; the strip under the letter changes what is shown but not the master edited; a kerning pair applies to all masters without saying so.

- Severity: medium. Which master is changed is unclear while editing.
- Area: dashboard: master picker, letter strip, Ritmo
- Evidence: `apps/web/src/components/Inspector.tsx:324`, `apps/web/src/modes/glyph/Strip.tsx:13`, `apps/web/src/modes/Rhythm.tsx:186`, `apps/web/src/modes/Rhythm.tsx:188`
- Code check: confirmed in code: the strip only sets the location; the margin line does say «todos los masters», the pair line does not.
- Seen by: interface-map flags panel.dna.target and mode.glyph.strip; P060, P090; other-editor-user reviewer.
- What to do: Say «in every master» in the note and in Ritmo; P090 option: the strip moves both (risk: some look at Bold while editing Regular on purpose).

## accessibility

### B016 The spacing canvas traps the keyboard: Tab and Shift+Tab cycle its targets and never leave.

- Severity: high. Keyboard trap (WCAG 2.1.2).
- Area: dashboard: Ritmo
- Evidence: `apps/web/src/modes/Rhythm.tsx:96`, `apps/web/src/modes/Rhythm.tsx:97`, `apps/web/src/modes/Rhythm.tsx:147`
- Code check: confirmed in code: Tab is prevented whenever there are targets; no Escape branch was seen.
- Seen by: accessibility reviewer (seen running: 40 Tab presses).
- What to do: Escape leaves the canvas and Tab then follows the page; say so in its description.

### B017 Margin bands and kerning handles have no role or name, and the line that reports the target and its value is not announced.

- Severity: high. Spacing cannot be done without sight.
- Area: dashboard: Ritmo
- Evidence: `apps/web/src/modes/Rhythm.tsx:164`, `apps/web/src/modes/Rhythm.tsx:173`, `apps/web/src/modes/Rhythm.tsx:184`, `apps/web/src/components/Inspector.tsx:233`
- Code check: confirmed in code: bare SVG rects and groups, a plain <p>; the automatic-kerning buttons «Sí»/«No» sit in an unnamed group.
- Seen by: interface-map F24 (browser and code); accessibility reviewer (seen running); P094.
- What to do: Make targets named controls with a value, announce changes in a live region, and name the Sí/No group.

### B030 The «changed» marker and the hint are not properly tied to their slider: the marker is either read before every changed slider's name or not at all, and the hint is not its description.

- Severity: medium. A screen reader gets a long prefix, or nothing; the reports disagree on which.
- Area: dashboard: parameter rows
- Evidence: `apps/web/src/components/ParamRow.tsx:50`, `apps/web/src/components/ParamRow.tsx:51`, `apps/web/src/components/ParamRow.tsx:102`
- Code check: confirmed in code: the titled dot sits inside the <label> and the hint has no aria-describedby. not checkable from code: which name a browser exposes.
- Seen by: interface-map F23 and P058 (seen in the piece inspector: marker in the name); accessibility reviewer (Chrome tree: not in the name, the change is simply not heard).
- What to do: Take the marker out of the label and expose «changed» and the hint as the slider's description.

### B031 Save state, compile result or error, undo/redo and the end of a slow render are not announced.

- Severity: medium. Saving, compiling and undoing give no audible result.
- Area: dashboard: status bar, top bar, piece bar
- Evidence: `apps/web/src/components/Chrome.tsx:60`, `apps/web/src/components/TopBar.tsx:189`, `apps/web/src/components/TopBar.tsx:190`, `apps/web/src/modes/Lettering.tsx:175`
- Code check: confirmed in code: only the «Compilando» element is live and it is created with its text.
- Seen by: accessibility reviewer (seen running); P009, P018, P156.
- What to do: One permanent role=status region per area, with the subject in every state.

### B032 The Criadero comparison, the command palette and the shortcut sheet do not take or keep focus; after Tab leaves the palette field, Escape no longer closes it; the sheet has no close button.

- Severity: medium. Dialogs and overlays let focus walk behind them.
- Area: dashboard: dialogs
- Evidence: `apps/web/src/modes/Criadero.tsx:88`, `apps/web/src/components/CommandPalette.tsx:120`, `apps/web/src/components/CommandPalette.tsx:135`, `apps/web/src/App.tsx:39`, `apps/web/src/components/Chrome.tsx:161`
- Code check: confirmed in code: role=dialog on plain divs; Escape is handled on the palette input only and global keys stop while it is open.
- Seen by: accessibility reviewer (seen running); P019, P124; interface-map flag on dialog.help.
- What to do: Use a modal dialog that takes and returns focus, with a close button.

### B033 The project menu is announced as a menu but takes no focus, ignores arrows and Escape; focus falls to the page after dialogs from it and other actions; the glyph list is hundreds of Tab stops with no arrows or skip link, and Enter only selects.

- Severity: medium. Keyboard users lose their place or cannot operate the menu.
- Area: dashboard: project menu, focus handling, glyph list
- Evidence: `apps/web/src/components/TopBar.tsx:26`, `apps/web/src/components/TopBar.tsx:39`, `apps/web/src/components/GlyphRail.tsx:50`
- Code check: confirmed in code: the menu closes on an outside mouse press only, and a cell opens on double click. not checkable from code: focus loss and the number of Tab stops.
- Seen by: accessibility reviewer (seen running); interface-map F28, flag menu.project; P022.
- What to do: Menu pattern with focus, arrows and Escape; return focus to the opener; arrow keys inside the list and a skip link.

### B034 Disabled buttons explain why only in a tooltip that keyboard users cannot reach, busy primary buttons replace their name with an unnamed skeleton, and the palette list has no name.

- Severity: medium. Disabled and busy buttons say nothing to a screen reader.
- Area: dashboard: buttons
- Evidence: `apps/web/src/modes/Criadero.tsx:275`, `apps/web/src/modes/Lettering.tsx:75`, `apps/web/src/components/Starts.tsx:81`, `apps/web/src/components/Italic.tsx:100`, `apps/web/src/components/FitnessPanel.tsx:58`, `apps/web/src/components/CommandPalette.tsx:130`
- Code check: confirmed in code.
- Seen by: accessibility reviewer; browser-walk/unnamed-controls.json (seen running).
- What to do: Keep unavailable buttons focusable with a description; keep a name while busy; name the list.

### B035 Single-key shortcuts cannot be turned off (a digit while drawing leaves the editor), toasts with Deshacer vanish in 9 s, secondary text is below 4.5:1, and drawing tools need a pointer.

- Severity: medium. Fails WCAG 2.1.4, 2.2.1 and contrast minimums.
- Area: dashboard: global
- Evidence: `apps/web/src/App.tsx:48`, `apps/web/src/App.tsx:50`, `apps/web/src/lib/store.ts:307`, `apps/web/src/styles.css:28`, `apps/web/src/styles.css:57`
- Code check: confirmed in code: shortcuts and toast timing. not checkable from code: contrast ratios and pointer-only tools. Since the row of messages at the foot (2026-12): the 9 s count only on show and do not run while the pointer or the keyboard is on the row; the rest of this finding was not looked at again.
- Seen by: accessibility reviewer (Lighthouse, seven modes, dark theme); other-editor-user reviewer (P021); interface-map F25.
- What to do: Ignore bare digits while the canvas has focus or add a modifier; allow turning single keys off; pause toasts on focus; raise --text-3; offer keyboard placement or say tools need a pointer.

### B064 The sample interface in the Tester adds unnamed or unmarked buttons and navigation, most modes have no heading, letters on the piece stage cannot take focus, and sample words lead many button names.

- Severity: low. Assistive technology meets unmarked sample controls and foreign text.
- Area: dashboard: structure
- Evidence: `apps/web/src/modes/Tester.tsx:17`, `apps/web/src/modes/Lettering.tsx:301`
- Code check: confirmed in code: the letters on the stage take only pointer events. not checkable from code: unnamed sample controls, headings and button names need the accessibility tree.
- Seen by: interface-map flag mode.tester.section.ui; accessibility reviewer (seen running).
- What to do: Mark the sample as such (inert or aria-hidden), add one heading per mode, start button names with the action.

## agent-tool-contract

### B054 solve_spacing with unknown masters answers «Internal server error»; a list that is only partly unknown is silently narrowed.

- Severity: medium. A wrong argument gets no usable answer.
- Area: MCP tools: solve_spacing
- Evidence: `packages/engine/src/spacing/solve.ts:272`, `packages/engine/src/spacing/solve.ts:273`, `apps/server/src/app.ts:83`
- Code check: confirmed in code: a plain Error becomes a 500.
- Seen by: agent-surface.md (seen through the tools).
- What to do: Throw badRequest listing the master ids, as draw_glyph does, and refuse any unknown id.

### B055 set_kerning accepts glyph names that do not exist and set_features accepts include() although its description forbids it; only a later check or the release compiler refuses.

- Severity: medium. Invalid input becomes a proposal the designer has to deal with.
- Area: MCP tools: set_kerning, set_features
- Evidence: `apps/server/src/tools.ts:250`, `apps/server/src/specs.ts:71`, `apps/server/src/specs.ts:263`, `apps/server/src/tools.ts:306`, `pipeline/fontlab/compile.py:244`
- Code check: confirmed in code: FeaCode is only a length-limited string.
- Seen by: agent-surface.md (seen through the tools).
- What to do: Validate pair names against glyphs and classes and refuse include() at the tool, naming what is wrong.

### B056 A non-JSON body answers «projectId is required»; render_lettering's schema does not require name or proposalId; list_commissions ignores an unknown project; a bad family name answers validator output; «not found» names no listing tool; «unknown letters» lists none; restore and compose_lettering report an unknown project confusingly.

- Severity: low. Errors and schemas send agents the wrong way.
- Area: MCP and HTTP tools: errors and schemas
- Evidence: `apps/server/src/app.ts:21`, `apps/server/src/app.ts:238`, `apps/server/src/lettering/specs.ts:61`, `apps/server/src/lettering/tools.ts:79`, `apps/server/src/lettering/tools.ts:52`, `apps/server/src/app.ts:95`, `apps/server/src/lettering/encargos.ts:15`, `apps/server/src/store.ts:179`
- Code check: confirmed in code.
- Seen by: agent-surface.md (seen through the tools).
- What to do: Say the fix in each error, name the listing tool and valid values, and express «one of name or proposalId» in the description or schema. The error of a tool that the role cannot use should list the tools it can. A timeout (server.error.worker.timeout) tells a person to undo the last change; an agent cannot undo, so it needs a code it can tell apart and a next step of its own.

### B057 Tool results carry only text and images: the data of a tool (proposal rationales, render URLs) is dropped.

- Severity: low. Data the server returns never reaches an MCP agent.
- Area: MCP server
- Evidence: `apps/mcp/src/index.ts:60`
- Code check: confirmed in code: content holds text and images only.
- Seen by: agent-surface.md (protocol notes).
- What to do: Put what the agent needs in the text, or return structuredContent.

### B074 Several parameters of the tools have no description, so an agent has to guess them.

- Severity: low. The inventory has no text for them because there is none.
- Area: MCP and HTTP tools: schemas
- Evidence: `apps/mcp/src/index.ts:110`, `apps/server/src/specs.ts:187`, `apps/server/src/specs.ts:241`, `apps/server/src/specs.ts:272`, `apps/server/src/lettering/specs.ts:50`, `apps/server/src/lettering/specs.ts:61`
- Code check: confirmed in code.
- Seen by: copy pass of the decisions.
- What to do: Describe draw of list_starts, n and text of generate_variations, the fields of set_kerning, locations of render_specimen, name and override of reroll_letter, name and proposalId of render_lettering. They are new messages in English.

## locale-hard-coded

### B050 Dates, hours, the page language and the exported specimen are fixed to «es».

- Severity: medium. An English interface would still print Spanish dates and hours, one of them inside saved data.
- Area: dashboard, server: dates and page language
- Evidence: `apps/server/src/release.ts:163`, `apps/web/index.html:2`, `apps/web/src/components/AgentPanel.tsx:28`, `apps/web/src/components/Trash.tsx:135`, `apps/web/src/lib/judge.ts:201`, `apps/web/src/lib/limits.ts:7`, `apps/web/src/lib/persistence.ts:64`, `apps/web/src/lib/store.ts:312`, `apps/web/src/modes/Release.tsx:32`, `apps/web/src/lib/copies.ts:76`
- Code check: confirmed in code: copies.ts uses «sv» as a trick for an ISO date in a file name and should stay.
- Seen by: extraction-summary.json localeFixes; translator reviewer.
- What to do: One formatter per kind taking the interface language; <html lang> follows it; the specimen takes the typeface's languages with lang on each sample; raw tool output marked lang="en".

### B051 Numbers, percentages, units and lists are formatted by hand (toFixed, typed «%», joined with « y »): the same limit reads 1,35 in one place and 1.35 in a toast.

- Severity: medium. Decimal points in Spanish and two spellings of the same limit.
- Area: dashboard, engine: numbers and units
- Evidence: `apps/web/src/lib/limits.ts:7`, `apps/web/src/lib/store.ts:260`, `apps/web/src/lib/store.ts:263`, `apps/web/src/modes/Tester.tsx:91`, `packages/engine/src/checks.ts:246`, `packages/engine/src/drawing-lint.ts:110`
- Code check: confirmed in code.
- Seen by: extraction.md (limits of localeFixes); translator reviewer (format:* extras).
- What to do: Intl.NumberFormat and Intl.ListFormat for people; agents and files keep plain numbers; seeds, ids and versions are never grouped.

### B052 New typefaces and the Tester sample language default to «es» whatever the person speaks.

- Severity: medium. Every new typeface is born Spanish, which decides coverage checks and sample texts.
- Area: engine and dashboard: defaults
- Evidence: `packages/engine/src/project.ts:91`, `packages/engine/src/styles/deco/presets.ts:93`, `packages/engine/src/styles/fractura/presets.ts:45`, `packages/engine/src/styles/organic/presets.ts:69`, `apps/web/src/lib/store.ts:203`
- Code check: confirmed in code.
- Seen by: extraction-summary.json localeFixes; translator reviewer.
- What to do: Default from the interface language at creation; saved projects unchanged. Owner decision.

## performance

### B024 Dragging the weight slider misses one frame on the production build (late 10.7 %, workP95 19.9 ms; 61 % at 4x CPU); the margin drag also misses at 4x.

- Severity: high. The budget «dragging stays within one frame» is already missed before any change.
- Area: dashboard: weight slider drag
- Evidence: `docs/copy-audit/baseline/baseline.md:205`, `docs/copy-audit/baseline/baseline.md:206`, `docs/copy-audit/baseline/baseline.md:298`, `docs/copy-audit/baseline/baseline.md:299`, `docs/copy-audit/baseline/baseline.md:316`, `docs/copy-audit/baseline/baseline.md:317`
- Code check: not checkable from code: it is a measurement, marked provisional (busy machine, one session), in baseline.md under «preview, drag.slider», «preview-4x, drag.slider» and «preview-4x, drag.margin». That file was still being edited during this pass, so go by the headings if the lines move.
- Seen by: baseline.md (measured in the running product).
- What to do: Measure again on a quiet machine; then profile the slider path. The i18n work must not worsen late/workP95.

## other

### B012 The id of a deleted typeface can be taken by a new one, so restore returns under another id, pieces point at the newcomer and «uses» reports nobody.

- Severity: high. Pieces can silently draw with another family's letters, and the erase warning disappears.
- Area: server: project ids and trash
- Evidence: `apps/server/src/store.ts:70`, `apps/server/src/store.ts:72`, `apps/server/src/trash.ts:88`, `apps/server/src/app.ts:159`, `apps/web/src/components/Trash.tsx:30`
- Code check: confirmed in code: freeId looks only at the projects folder; app.ts:159 answers [] when a live project has the id; the restore toast says only «está de vuelta».
- Seen by: destructive-actions reviewer (seen running).
- What to do: Never hand out an id a trash entry holds (or relink pieces on restore).
- Copy meanwhile: If the id changed, the restore toast must say it came back as a second typeface with the same name.

### B023 Server and worker error strings are shown to people as they come (English validator output, paths of the document), and agents receive Spanish ones.

- Severity: high. People get the other audience's language, and internal wording, in toasts and banners.
- Area: server and dashboard: errors
- Evidence: `apps/web/src/lib/actions.ts:106`, `apps/web/src/lib/actions.ts:118`, `apps/web/src/lib/lettering.ts:106`, `apps/web/src/lib/criadero.ts:267`, `apps/web/src/lib/judge.worker.ts:27`, `apps/web/src/lib/complete.worker.ts:10`, `apps/web/src/lib/fitness.worker.ts:10`, `apps/web/src/lib/font.worker.ts:15`, `apps/web/src/lib/criadero.worker.ts:64`, `apps/web/src/lib/lettering.worker.ts:35`, `apps/server/src/store.ts:241`
- Code check: confirmed in code: e.message is interpolated at each line.
- Seen by: translator reviewer (extra:raw-english-to-people); first-time-user reviewer (route verified, not each message); i18n/findings.md; browser walk saw «Failed to fetch» in toasts and the top bar.
- What to do: Give every HttpError and worker error a code; the dashboard says a sentence per code and prints message only as a detail marked lang="en"; agents keep English.

### B036 Compiling now and copying the Tester link exist only in the palette, and R, B and digits do different things per mode.

- Severity: medium. Actions exist only where nobody looks, or keys change meaning by mode.
- Area: dashboard: palette and shortcuts
- Evidence: `apps/web/src/components/CommandPalette.tsx:70`, `apps/web/src/components/CommandPalette.tsx:71`, `apps/web/src/App.tsx:50`, `apps/web/src/modes/Variations.tsx:88`, `apps/web/src/modes/Variations.tsx:90`
- Code check: confirmed in code.
- Seen by: interface-map F25 and flags command.share/compile (code); P021 (one option: accept as modal).
- What to do: Give share and compile a visible control; decide whether modal keys stay.

### B037 When nothing matches in the command palette, the only entry, and so the default, is «Pedir a un agente».

- Severity: medium. An unmatched search plus Enter launches a paid agent run.
- Area: dashboard: command palette
- Evidence: `apps/web/src/components/CommandPalette.tsx:101`, `apps/web/src/components/CommandPalette.tsx:105`, `apps/web/src/components/CommandPalette.tsx:134`
- Code check: confirmed in code: for queries over 3 characters in a writable lab the agent entry is appended and selection starts at 0.
- Seen by: other-editor-user reviewer, strongest objection (code).
- What to do: Do not preselect the agent entry, or ask before launching.

### B038 Licence, vendor ID, author and the «Para qué es» switch that changes the review sit in the last, closed group of another panel; the review names it but offers no way there.

- Severity: medium. Release asks for data that no line of the review can open.
- Area: dashboard: Release review and parameters panel
- Evidence: `apps/web/src/components/Review.tsx:18`, `apps/web/src/components/Inspector.tsx:276`, `apps/web/src/components/Inspector.tsx:263`
- Code check: confirmed in code (the group is closed and no control opens it); not confirmed: each line's detail does name «Familia y metadatos», so the way there is told in words.
- Seen by: interface-map F13, F06 and flags group.meta (browser); P051, P054, P130; other-editor-user reviewer.
- What to do: Make each review line open and focus its field.

### B039 The whole parameter panel stays open in Tester, Release and Criadero while kerning, overall spacing and metadata are folded below it; automatic spacing (solve_spacing) has no control; kerned pairs are nowhere listed.

- Severity: medium. Controls needed for a task are far below the fold or absent, and irrelevant ones stay open.
- Area: dashboard: layout
- Evidence: `apps/web/src/components/Inspector.tsx:230`, `apps/web/src/components/Inspector.tsx:241`, `packages/engine/src/params.ts:111`, `apps/server/src/specs.ts:244`
- Code check: confirmed in code: Kerning defaultOpen={false}; no web code calls solve_spacing; «Borrar N pares manuales» deletes pairs that are not listed.
- Seen by: interface-map F03, F19 and flags (browser); P071, P095, P122.
- What to do: Open the group of the task in each mode or move spacing/kerning into its mode; list manual pairs. A spacing button is a new feature (P095).

### B040 The dashboard shows «rev N» but has no way to list or restore a revision; only agents can.

- Severity: medium. Revisions are counted on screen and cannot be opened.
- Area: dashboard: history
- Evidence: `apps/web/src/lib/api.ts:158`, `apps/web/src/lib/api.ts:159`
- Code check: confirmed in code: api.history and api.restore are defined and no component calls them.
- Seen by: interface-map F12 (browser and code).
- What to do: A history view, or stop presenting «rev» as something the person can use. New feature, not copy.

### B041 Pieces cannot be deleted, renamed or duplicated from the dashboard although dialogs speak of «sus piezas»; creating one is hidden as an option of a select.

- Severity: medium. Pieces can only accumulate, and nothing says so.
- Area: lettering: piece bar
- Evidence: `apps/web/src/modes/Lettering.tsx:118`, `apps/web/src/modes/Lettering.tsx:120`
- Code check: confirmed in code: the only extra option is the new-piece one; no delete or rename call exists.
- Seen by: interface-map F20 and flag panel.lt.bar.piece; destructive-actions reviewer.
- What to do: Delete with the same trash, or a sentence saying it is not possible yet.

### B045 A piece name with spaces or accents (capitals are lowercased on input) leaves «Crear» disabled with no message.

- Severity: medium. A button is disabled with no word why.
- Area: lettering: new piece
- Evidence: `apps/web/src/modes/Lettering.tsx:73`, `apps/web/src/modes/Lettering.tsx:75`
- Code check: confirmed in code (spaces, accents); not confirmed: the input is lowercased, so capitals cannot disable it.
- Seen by: interface-map flag panel.lt.empty.name; P141; accessibility reviewer.
- What to do: P141: accept any name and derive the id (ids in saved projects do not change), or say the rule.
- Copy meanwhile: State the allowed characters under the field.

### B047 Proposal diffs print lsb/rsb, «brief.{key}», «features», raw meta keys and «undefined → experimental»; some option values have no label and show as code.

- Severity: medium. A diff shows internal keys, raw values and «undefined».
- Area: dashboard: proposal cards and parameters panel
- Evidence: `apps/web/src/lib/proposals.ts:123`, `apps/web/src/lib/proposals.ts:171`, `apps/web/src/lib/proposals.ts:177`, `apps/web/src/components/Inspector.tsx:23`, `apps/web/src/components/Inspector.tsx:81`
- Code check: confirmed in code.
- Seen by: interface-map F16; extraction.md (knob values shown raw); translator reviewer; browser walk rendered «undefined → experimental» on a card.
- What to do: Label every key and option value through the catalog; show «sin definir» for an unset value.

### B053 Relative times can read «hace 60 min» or «hace 24 h», and «Hay cambios de las {hour}» receives a date after twelve hours («de las 24 dic»).

- Severity: medium. The hour sentence breaks and gives impossible values.
- Area: dashboard: relative and absolute times
- Evidence: `apps/web/src/components/AgentPanel.tsx:28`, `apps/web/src/lib/persistence.ts:64`, `apps/web/src/lib/persistence.ts:90`
- Code check: confirmed in code: Math.round before the unit threshold; the date is added to the hour string.
- Seen by: translator reviewer (code).
- What to do: Intl.RelativeTimeFormat with floor, and a sentence that takes date and time separately.

### B058 The glyph column, the grid and the review count different sets (305/305, 307, 290/351), and «dibujados» includes automatic letters while the completion dialog means drawn by hand.

- Severity: low. Counts of the same thing differ between places.
- Area: dashboard: glyph counts
- Evidence: `apps/web/src/components/GlyphRail.tsx:131`, `apps/web/src/modes/GlyphsGrid.tsx:56`, `packages/engine/src/checks.ts:74`, `apps/web/src/components/Complete.tsx:140`
- Code check: confirmed in code: each uses its own set.
- Seen by: interface-map F27 (browser); first-time-user reviewer.
- What to do: One definition per count, named in the label.
- Copy meanwhile: «305 de 305 listas» in the column, «a mano» in the dialog.

### B059 The same notice count filters the list, opens Release or opens the agents panel; which library a typeface uses is never shown although it decides which parameters exist.

- Severity: low. A count that leads to three places, and a notice that names no library.
- Area: dashboard: notices and libraries
- Evidence: `apps/web/src/components/Judge.tsx:100`, `apps/web/src/components/Judge.tsx:101`, `apps/web/src/components/Inspector.tsx:63`, `packages/engine/src/params.ts:139`
- Code check: confirmed in code: no component prints the library name.
- Seen by: interface-map flag rail.notices and F26; P070, P100.
- What to do: P100: always filter the list. Showing the library is a product decision (P070).

### B060 Duplicated controls: weight reachable five ways, delete twice in the project menu, margins edited in three places, pieces' «Acabado» in two, «Criadero» and the seed button doing the same, «Variaciones» and «Criadero» overlapping.

- Severity: low. The same action sits in two to five places.
- Area: dashboard: duplicated controls
- Evidence: `apps/web/src/components/TopBar.tsx:49`, `apps/web/src/components/TopBar.tsx:60`, `apps/web/src/modes/Tester.tsx:297`, `apps/web/src/modes/Lettering.tsx:147`, `apps/web/src/modes/Lettering.tsx:155`
- Code check: confirmed in code for the cited lines.
- Seen by: interface-map flags of kind duplicate, F11.
- What to do: Decide in the information-architecture pass; most are shortcuts and can stay under one name.

### B061 Hard-to-find controls: the single-axis slider has no visible label, the trash entry is absent while empty, the reset button shows only on hover or focus, per-letter knobs hide in a select, the grade buttons' question is screen-reader only, comparing is only in the Tester.

- Severity: low. Controls are easy to miss.
- Area: dashboard: hidden controls
- Evidence: `apps/web/src/components/TopBar.tsx:126`, `apps/web/src/components/TopBar.tsx:63`, `apps/web/src/components/ParamRow.tsx:74`, `apps/web/src/components/Inspector.tsx:186`
- Code check: confirmed in code for the cited lines.
- Seen by: interface-map flags of kind hidden-or-hard-to-find.
- What to do: Decide in the information-architecture pass.

### B065 The number under a kerning pair was reported to be only the manual part.

- Severity: low. Reported by an audit reviewer and not borne out; recorded so nobody acts on it.
- Area: dashboard: Ritmo
- Evidence: `apps/web/src/lib/engine.ts:299`, `apps/web/src/lib/engine.ts:305`, `apps/web/src/modes/Rhythm.tsx:186`
- Code check: not confirmed: engine.ts:299-305 returns automatic plus class plus manual kerning, so the number is the total; no fix is needed.
- Seen by: other-editor-user reviewer (code).
- What to do: Nothing.

### B066 Tracking is entered in per mille in the Tester and in parts of the em in a piece.

- Severity: low. One property, two units, so a value cannot be carried from one place to the other.
- Area: dashboard: Tester and lettering
- Evidence: `apps/web/src/modes/Tester.tsx:298`, `apps/web/src/components/LetteringInspector.tsx:110`
- Code check: confirmed in code.
- Seen by: interface-map F16 area; P109.
- What to do: Use one unit on screen for both; saved values stay as they are.

### B069 The messages as decided need data that the code does not pass today.

- Severity: medium. Until the data arrives those messages cannot be shown as written; the notes of each entry name its placeholders.
- Area: dashboard, server, engine
- Evidence: `apps/web/src/components/Trash.tsx:49`, `apps/web/src/modes/Tester.tsx:267`, `packages/engine/src/drawing-lint.ts:113`, `apps/server/src/trash.ts:34`, `apps/web/src/modes/glyph/Tools.tsx:91`, `apps/web/src/components/ParamRow.tsx:18`, `apps/web/src/components/Inspector.tsx:153`, `packages/engine/src/checks.ts:287`, `packages/engine/src/complete.ts:98`, `packages/engine/src/judge.ts:349`, `apps/server/src/store.ts:90`, `apps/server/src/tools.ts:241`
- Code check: confirmed in code.
- Seen by: the notes of the decisions.
- What to do:
  - Dashboard: one toast when both halves of a family go to the Trash ({both}); the letters that come from another font in the Tester ({letters}); the reason beside the disabled serif option, as its own message; whether a value is compared with the one on opening or with the default (the row of a parameter serves typefaces, pieces and skins); {parameter} and {glyph} in the accessible names of the Parameters panel, and {count} in its resets; {action} after a failed save in the italic dialog; {base} for a composite glyph; {canSaveSvg} for the finishes that need the lab; {source} in the heading of the letters of a piece; {space} in Breeding (typeface or piece); the position of an undrawn letter of a piece; {cause} when restoring from the Trash fails, so that a lost answer is not told as a failure; {what} and {ratio} in the toast of an applied variant; {scope} with the case shifted saved with a changed parameter; {setting} for a changed setting of a skin; {inFont} when starting a letter from scratch; {next} for the theme, in the palette too; {state} of the piece in the status bar; the cause of a failed save as an id, for app.error.cause; {when} of the file checks with its day; {code} for the name of an added glyph and {count} for the letters chosen; when the second half of a family cannot go to the Trash, the toast of the first one still shows; {shift} and {alt} from the formatter wherever {mod} goes.
  - Engine: {side} for a missing extreme point; the place, the master and the count that the judge puts in its sentences today; a notice about a letter with {glyph}, {notice} and how many more; .notdef apart from the spaces; {glyph} in the reasons and sources of a completed alphabet (complete.ts:98), which name a letter; the place of a difference, by size or by master, and whether one or several masters show it (alike, counter, gray); all the names of a list, not the first six, because the list formatter cuts it; the contour as a person counts it, from 1; designer as a field of its own in the advice about the font info; the labels and hints of Bone for Osario (B019).
  - Server: {family} in the errors of the Trash and of a typeface being exported; the trial case of render_specimen; the state of a proposal that could not be accepted; {file} when what is missing is a file; {id} and the list of {skins} when a skin does not exist, in its three places (the refine of specs.ts becomes a function); {proposalId} and {projectId} when a proposal belongs to another project; {axisCount}, and axes and masters as lists, in list_starts; the notices of a drawing, and the reasons why a piece cannot be a typeface yet, one per line; {action} (create or pair) when the other half exists; the reason noSkeleton, with {glyph}, for nudges on a glyph drawn whole; {source} of a piece that is too detailed to draw.
  - Tests that assert the wording of today and have to assert the code and the data: apps/server/src/server.test.ts, compare.test.ts, new-skin.test.ts and limits.test.ts, apps/mcp/src/index.test.ts.

### B075 Outside a Mac the shortcuts read CtrlZ and ⇧CtrlZ.

- Severity: low. The key marks are glued to the letter, which only works with ⌘.
- Area: dashboard: shortcuts
- Evidence: `apps/web/src/components/CommandPalette.tsx:61`, `apps/web/src/components/CommandPalette.tsx:62`, `apps/web/src/modes/glyph/Tools.tsx:108`
- Code check: confirmed in code.
- Seen by: copy pass of the decisions.
- What to do: One formatter for every key: ⌘ ⇧ ⌥ on a Mac; Ctrl, Shift and Alt elsewhere, with a + before the next key. The messages carry {mod}, {shift} and {alt}.

### B076 A value that is not set is shown to people as «undefined».

- Severity: low. It reads as a fault of the lab. The bar also puts the mark in a wrong place.
- Area: dashboard: weight bar and proposals
- Evidence: `apps/web/src/components/TopBar.tsx:141`, `apps/web/src/components/TopBar.tsx:144`, `apps/web/src/lib/proposals.ts:104`, `apps/web/src/lib/proposals.ts:171`, `apps/web/src/components/AgentPanel.tsx:38`
- Code check: confirmed in code: the bar places and names a master or an instance with location[axis.tag], while the filter one line above falls back to the default of the axis; and a proposal that sets a field of the brief for the first time prints the old value with String().
- Seen by: browser walk: «Regular · undefined» and «Master Regular · undefined» in a font whose locations leave an axis out (state font-faults); «undefined → experimental» in a proposal over a typeface without an intent (state proposals).
- What to do: In the bar, use the default of the axis when a location leaves it out, for the place and for the text. In a proposal, say that the field was empty.

### B077 After a file of a release is downloaded, the release of another typeface never answers.

- Severity: high. Downloading and then releasing another typeface is the normal order of work. The screen waits for ever, and the way out seen was to start the lab again.
- Area: server: release and files
- Evidence: `apps/server/src/app.ts:265`, `apps/server/src/release.ts:203`
- Code check: only observed, the cause was not found in the code. The lines cited are the two requests: GET /files/<id>/build/<file>, then POST /api/projects/<id>/release of another typeface.
- Seen by: browser walk, every time it was tried (browser-walk/README.md, "Limits"). The walk gives each release state a lab of its own because of it.
- What to do: Reproduce it with those two requests in a test, find the cause, then fix it. After that, `fresh` can leave the list of states of the walk.
