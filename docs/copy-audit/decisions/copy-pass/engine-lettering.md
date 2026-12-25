# Copy pass: engine and lettering

Part: every entry of `engine.json` (696) and `lettering.json` (381). All 1,077 were read, with their inventory row. Source was opened for the checks, the judge, the breeding, the drawing remarks, the completion of the alphabet, the parameters, Osario, the skins, the starting points, the spacing and the presets; not for every row. The corrections are in `engine-lettering.patch.json`.

## Counts

194 entries corrected, which are 124 messages. 112 entries (60 messages) change their wording; the rest change only the note, and 69 of those only gain the agent-facing mark.

| Severity | Messages | Entries |
|---|---:|---:|
| high | 32 | 53 |
| medium | 24 | 48 |
| low | 68 | 93 |

| Check (the main one of each correction) | Messages | Entries |
|---|---:|---:|
| 1. Terms | 4 | 8 |
| 2. Truth | 36 | 48 |
| 3. Native writing | 26 | 50 |
| 4. Mechanics | 4 | 16 |
| 5. Id | 0 | 0 |
| 6. Decision | 51 | 69 |
| 7. Errors | 3 | 3 |

A message made of several fragments counts once in Messages, and each of its rows in Entries.

## Patterns

1. **A message that says “n” when the engine read another letter.** The arch is read from “h” or “u” when “n” does not serve (`complete.ts:98`). `engine.draw.complete.source.stemN` and `engine.draw.complete.reason.r.archThin` named “n” in every case. Fourteen messages now take {glyph}.
2. **Tails spliced onto a sentence, and false with one case.** `engine.judge.alike.message` and `engine.judge.gray.message` said “above all in {master}” even when a single master shows the change (`judge.ts:349`). They are now whole sentences, with new keys for {place}, which the notes define.
3. **Osario without labels of its own.** The notes of the five keys (`engine.knob.taper.label`, `engine.knob.web.label`…) said that the library registers its own label and hint, but no entry holds them. The notes now name the messages of the skin Bone, which draws the same thing with the same code: Needles, Horns, Hollowness, Barbs, Horn curve. Their hints were read against `osario/draw.ts` and are true there. `engine.knob.chaos.hint` had the same trouble and no note.
4. **Family for typeface.** `breeding.proposal.scope` said that the whole family changes; `engine.check.compat.discrete.detail` asked for one value across the family. Both speak of the masters of one typeface: the paired italic does not change.
5. **“As it was”, when something does change.** `breeding.proposal.held` said “exactly as they were”, but the spacing of a held letter follows the typeface (`breed-font.ts:9`); `breeding.proposal.untouched` said that adjustments and kerning do not move.
6. **Participles that agree with a glyph of unknown gender.** «“{glyph}” está vacía» in `engine.check.drawing.empty.title`; «hecha» in `engine.check.compat.structure.title`.
7. **Missing nouns.** “Stem of 90” in `engine.draw.notice.stem` (it is a thickness); “(Less)” in `breeding.proposal.lineage.step` (less of what).
8. **Pairs that do different jobs.** `engine.knob.xHeight.hint` gave the limit only in Spanish; `engine.spacing.rationale` named the shapes only in Spanish.
9. **Refusals without a next step.** `engine.draw.refused.contours.reason`, `engine.draw.refused.points.reason`.
10. **The agent-facing mark is missing.** The sentences of the judge (run_checks) and the hints of the parameters (the table in `agent.ts:56`) also reach agents, and their notes did not say it: `engine.judge.evenness.message`, `engine.knob.*.hint`. Rows that change only for this carry severity low and touch the note alone.

## For whoever applies the patch

- The fourteen messages of `engine.draw.complete` need {glyph} from the engine: today the reason is a fixed text.
- `engine.judge.alike.message` and `engine.judge.counter.message` lose the keys `none` and `master` and gain `one`; `engine.judge.gray.message` has `none`, `one` and `other`.
- `engine.draw.notice.cross` and `engine.draw.notice.area`: only the note changes. The engine counts contours from 0, so people need contour + 1.
- The agent in the dashboard gets one table of hints for every library, so in Osario it reads hints that are false there. That is a change of behavior for the plan, not of wording.

## Doubted and not changed

- `engine.check.drawing.lint.title`, “Drawings with errors”: the glossary forbids Errors for the drawing notices, but here it sets the ones that stop an export apart from the rest. Is “errors” allowed for that level?
- `breeding.level.less.label`: Less, Medium, More against Poco, Medio, Mucho. They follow `names.json`, but the Spanish is absolute and the English is relative. Is that meant?
- `engine.check.*`: “letters” counts any glyph, figures and signs included. Is the looser word accepted there?
- `engine.draw.complete.source.turned`, «“{glyph}” girada»: right for a letter and for a figure, the only two that arrive today.
- `lettering.unsafeSvg.error` says that nothing was used but not what to do. Which act can a person repeat there?
- `starts.brief.keyword.geometric`: the English word fires a rule that the Spanish one misses, so new typefaces would vary in another way. The note says it; it needs a decision in the plan.
- `starts.fractura.description` fixes “a 13° slant” in the font info, and it stops being true as soon as the designer moves Slant. Should the figure go?

## names.json

- **Slices / Tajos.** «Tajo» is the cut, not the piece between two cuts, while “slice” is both. The label works; in a sentence the piece needs its own word, so the hints now say «rebanada» for what shifts. A note in the term would keep it.
- **Osario.** The places of the skin Bone exist (`group.piel.hueso.*`), but no place says that the same names are the labels of `taper`, `branch`, `web`, `engrave` and `hook` in Osario. It should be written there.
- No other term or rule looked wrong.
