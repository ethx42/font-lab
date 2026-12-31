# Trying to break "Places: whole where a typeface comes in"

Base: `7de3c54`. The prototype was re-done there; its one conflict is the line next to #82 in `projectToIR`. Nothing committed or pushed, `projects/` only read.
**[ran]** = I ran it. **[read]** = I read the code only. Evidence: `places/break/`.

## Verdict

**Build after these changes.** The entrance is the right place, and whole documents come through untouched. Four things have to change in PR 1.

### Required

1. **Complete a master only when the default is surely what it meant.** As designed, the function also completes a master with a mistyped tag, and one whose default is another master's place. Both are refused on `main` today.
   - Bold of a two-master family sent as `{wgth: 800}`: `main` answers 400 and names it. The prototype answers 200, moves Bold from 800 to 400, and then **releases 11 files** **[ran, `release.txt`]**. (That family had no master at its default, so it could not be released before the typo either.)
   - A pair on one place, from the disk: the same document gets two answers. Sent short it is refused; read and sent back it is accepted, and saved with both masters at one place. The release then fails without naming a cause, and nothing says any more which master was short. `main` refuses that save and names the master **[ran, `server-*.txt`]**.
   - Restoring such a revision and repairing to it also go through, and `main` refuses both **[ran]**.
   - **Mend:** `wholePlaces` leaves a master short when it says a tag that is no axis, or when its default is taken. The door then refuses any master still short. The refusal stops being a separate check with an exception for "sent" places: it is what the rule leaves over. I built it (`reduced-rule.patch`): all the cases above answer as `main` does, with the reason; the design's 9 server tests pass, and the 31 of `limits.test.ts` **[ran]**.
   - Rule 1 must then say: *every place is whole, except a master the lab cannot place, which opens as today and is refused when saved.*
2. **Say who completes when an axis is added.** See question 1. Nobody does, inside the page. Put one `addAxis(p, axis)` in the engine, which writes the default in every master and instance, and state in `AGENTS.md` that axes are added only through it. If nobody will call it yet, write the rule and leave the function to whoever builds the control.
3. **Do not give up on the whole document for one missing field.** A file without `instances` opens today. There `wholePlaces` throws, the `catch` hides it, and the short master stays short **[ran]**. Tolerate missing `instances`, and test it. The `catch` stays for what is not a typeface.
4. **Tell the owner that no typeface they have changes.** All 60 saved documents and the 15 starting points are whole, with no stray tag and no two masters at one place **[ran, `scan.txt`]**. The repo's first rule asks for the value in one sentence. It is: "a file edited by hand, or sent by a script, can be saved again". That is the owner's call.

## 1. Is the entrance general?

| Way in | Covered | What is left |
|---|---|---|
| `project.json`: get, lists, companion, release, QA, pieces that use its letters | yes | an unusual shape, see required 3 |
| Revisions: look, restore, an agent's restore, repair, the check of an unsaid base | yes | the colliding pair, see required 1 |
| Bin | yes | the file stays short, rightly |
| `PUT`, preview draft, creation, starting points, italic, from a piece, proposals, automatic mode | yes, by `checkProject` | |
| `/api/starts` and its picture | not covered | they come from code, and are whole |
| Agent tools and MCP | nothing to cover | no tool takes axes or places |
| Page: open, events, 409, browser copy, unsaved work, snapshots | yes, `sanitize` | |
| Page: the point the notices compare with (`ref/`, `abierta/` in `judge.ts`) | **no** | a short copy goes in raw. In my run it gave no false notice **[ran]** |
| Page: undo entries | they hold what was in memory | whole if the project was |
| **Page: an edit that changes axes, masters or instances** | **no** | see below |
| **Page: the answer to a save** | **no** | only its number and mark are taken |
| Scripts that read `project.json`: `ci-build`, `fidelity`, `identity`, `perception`, `spacing`, `recognizer/run`, `criadero-fuentes`, `lettering`, `lettering-liquido` | **no** | the design admits it. `ci-build` and `fidelity` compile and measure fonts, so those two should call the function |

**Adding an axis.** No control or tool does it today **[read]**.
- *By `PUT`:* completed, 200 **[ran]**. `main` refuses it.
- *By hand in the file:* completed on reading.
- *In the page:* nobody completes it. The lab stores the whole form, the page keeps the short one under the mark of the whole one, and nothing is pending. The default master turns from Regular to Light and the stem from 88 to 52, until the page is reloaded **[ran, `page-*.txt`, `engine.txt`]**. **Here PR 1 is worse than `main`:** there the save fails and the page says so.

So the special case is moved for one entrance: whatever builds a document in memory. It is out of reach today, and the first control for axes will meet it.

## 2. "Only adds", "same object", "never writes"

They hold for sound documents. A whole file has the same mark on both versions, and reads never write **[ran]**.

| Case | Result **[ran]** |
|---|---|
| Axis with no default (hand edit) | never the same object, but the same JSON, so the same mark. No loop. The save is refused by the schema, as today |
| `null` in a place | replaced by the default. That is a change, not an addition: say so |
| Text in a place | left alone, refused at the door |
| `-0`, `NaN` in a place, no axes | same object |
| Default outside min–max | written as it is. The schema does not check it either |
| Two axes with one tag | the last default wins |
| An axis taken away and put back later | the old value comes back to life, not the new default. Right, and worth a test |
| Order of the keys | the added axis goes last. The server ignores order when it asks the history; **marks and the page's comparison do not** |

**Who compares marks, for a file that was short:**

| Comparison | What happens |
|---|---|
| Tab with the **old** page, unsaved work | 409 and the band. Choosing "mine" goes in, whole. One request, no loop **[ran]** |
| Tab with the **old** page, nothing unsaved | a false «otra versión» notice and an extra snapshot **[ran]**. *Not in the design* |
| Tab with the **new** page | the 409 is settled alone, with one resend **[ran]**. Better than the design says |
| Unsaved work of a closed window | «Recuperar» opens the band although the lab did not change **[ran]**. *Not in the design* |
| Browser copy, short | recognised as the same **[ran]** |
| Browser copy, and the lab writes the axes in another order | a false notice **[ran]**. *Not in the design* |
| QA | makes the release once more, also when the companion was the short one **[read]** |

None loses work and none loops. All need a short file, and nobody has one, so I ask for no code: only list them in the pull request.

## 3. More traps like "file whole, history short"

- **Same document, two answers** (file against `PUT`): required 1. The only serious one.
- **File shortened by hand, history whole:** `main` refuses agents' changes as another version; the design accepts them **[ran]**. Better.
- **Repair to a short revision:** `main` cannot; the design can **[ran]**. Better.
- **Bin against live:** renaming on the way back keeps the short form in both file and revisions, and both are completed when read **[read]**.
- **Two versions of the lab on one folder:** a short file has another mark in each, so moving a page between them gives one 409. A file saved by the new lab reads the same in the old one, which can save it **[ran, `two-labs.txt`]**.

## 4. The refusal that stays

As designed it is an arbitrary exception, because it depends on how the document arrived and not on what it says. With required 1 it is a check of consistency.

- **Legitimate and refused:** two masters already at one place, sent with a new axis that neither names. The message blames the new axis; the cause is older **[ran]**. Rare.
- **Broken and let through:** the mistyped Bold; a lone display master with `opzs`, put at 12 instead of 72; two whole masters at one place, on `main` too **[ran]**.
- **Is keeping `opzs` right?** Keep a stray tag when the place is otherwise whole: that is a retired axis. A stray tag *plus* a missing axis is a typo, and must be refused. For instances, which `main` lets through, complete, and name the stray tag in the checks.
- **What an agent reads:** 400, in English, `invalid project: master "bold" has no place…`. That is the form of `main`: codes are only for failures of the lab (5xx). When the tag is mistyped, the design's text says "say its place" to someone who did say it. The new text names the tag.

## 5. The stored meaning

- For a **master**, the design is right. `espina`'s script writes every place when it moves the default, so it is no counterexample.
- For an **instance**, it is weaker. It is a name for a point, and "Regular, at the usual size" may well mean the default.
- **The same hand edit has two results.** Default moved from 12 to 40: with no save in between, the short Bold goes to 40; after any save it stays at 12 **[ran]**. An open tab in between gets the band, so nothing is lost silently.
- I would keep the rule. Question 2 must also name instances, and say that it holds from the first save on.

## 6. The cut and the order

- **PR 1 alone does not leave `main` worse** for the compiler: whole places reach it, and a stray tag goes on as today. A stray tag on the default master releases on both **[ran]**. PR 1 already mends the specimen for short files **[read]**, so PR 2 is less urgent than it looks.
- **`mid:prisma` and `mid:espina`: only a record.** I compiled both previews with both versions and the two fonts are identical **[ran]**. The other 34 rows match on `7de3c54` too. The lab always sends every axis of a preview; only the script sends one. Acceptable, with that evidence in the pull request.
- **Open work:**

| Branch | State |
|---|---|
| `coded-errors`, `stop-while-keeping`, `whole-releases`, `erase-together`, `windows-busy`, `trazo-exacto` | **already in `main`**: nothing to conflict with |
| #81 | shares no source file with PR 1 if the prototype's `Canvas.tsx` line stays out. It conflicts with `main` already, in one test and the copy audit |
| #60 `rescate` | touches `gate`, `repair`, `store`, `trash`, `release`, `errors`, `persistence` and `project.ts`. It already has 57 conflicts with `main`, so PR 1 changes little. It has **its own readers** (`projectAt`, `projectPast`): whoever revives it must complete there |
| #31 `limites` | only `AGENTS.md` |
| `release-compares-whole-places` | agree: do not merge, keep its tests |

## 7. Visible and internal

- **PR 1, visible: right.** A person sees a difference only with a short file: it can be saved, takes proposals and comes back from the bin. A script sees 200 where it had 400. With any other typeface, nothing.
- **PR 2, internal: right.** The fonts I compared are the same. A stray tag stops reaching the compiler.

## 8. The questions for the owner

1. **Right, but unfinished.** Add: "none of your typefaces needs it today", and "if the name of the axis is mistyped, the lab does not guess: it says so".
2. **Right.** Add the instances: "a style such as Regular also stays where it was".
3. **Right, and separate once required 1 is in.** Without it, PR 1 creates such pairs, and the notice would have to come in the same change.
4. **Drop it.** #81 leaves nothing visible to decide.

**Missing:** whether to do this now at all. No typeface improves today; it prepares the ground for adding axes, which nobody has asked for yet as far as I found.

## 9. Speed

Largest current project (`espina`), always the same object **[ran]**:

| | Time |
|---|---|
| The pass | 0.5 µs |
| Largest allowed (4 axes, 16 masters, 64 instances) | 5 µs |
| Reading the JSON of that file | 11 µs |
| `store.get`, `main` / prototype | 0.094 / 0.103 ms |
| List of 40 typefaces, `main` / prototype | 5.1 / 3.7 ms |

The last two are noise. No cost worth a change.

## Not checked

A real browser; the whole test suite; Windows and macOS; the second release after an update (read only); the reduced rule on the page and through the compiler; `rescate` with PR 1 applied. The reduced rule is a sketch: its text needs its decision in the copy audit.
