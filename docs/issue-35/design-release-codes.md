# A blocked release says why with a code (PR 3 of the plan, widened by #89)

> **Build from "After the attack", at the end.** It replaces the types, the codes, the patches and the sentences of the first part, which stays for its reasons.

Base: `main` = f9d314f. Nothing in the repository was edited. The design was tried in a scratch clone, and the result is three patches in `release-codes/`: `cut-A.patch`, `cut-B1.patch`, `cut-B2.patch` (each on top of the one before). They are a draft for the builder and the reviewer, not a finished build: "What was run" at the end says what they passed and what nobody has run.

## Decisions in short

1. **Two pull requests.** A: the reply carries `code` and `data`; no word changes, for anybody. B: what the designer reads changes, so it waits for the owner. B has two commits that can be reverted apart: B1, the page says a place reason in Spanish; B2, «El release anterior … sigue intacto» is said only when its files are there.
2. **Shape:** `{ error, code, data }` at the top level of the 409, codes in kebab-case, the style that `FAILURES` already has in `main`. Not the dotted `release.*` of the plan.
3. **One rule for the language:** the server writes the sentence for whoever reads `error` (agents: the reason in English, as today); the page writes its own from `code` and `data`. Both use the same writer, `sayBlock`, and differ only in the function that words the place.
4. **A place problem is a note of the engine,** `PlaceNote`. The engine keeps its English sentence in one function, `sayPlace`; nothing else writes it.
5. **The pair:** the sentence about the earlier release is of the typeface that was asked for, whichever half blocks.

## What was checked first

### 1. The plan's text against `main`

The defect is still there (`replace('Release bloqueado:', …)` in `build`, `release.ts`). These details of PR 3 are out of date:

| The plan says | `main` today | Write instead |
| --- | --- | --- |
| Five cases | A sixth, the place reason, asked first | Six codes, below |
| Codes `release.missing` … | `FAILURES` (from #74) uses `disk-full`, `busy` … in the same field `code` | kebab-case |
| `new HttpError(409, sayProblem(why), why)` | Still right for a 4xx: the third argument is spread at the top level, and `saying` keeps it. For a 5xx the third argument is now `What` | Keep, for 409 only |
| The throw is outside the `try` | It is inside, and the `catch` may add the sentence about the earlier release | The test's place matters, next row |
| The test goes before "an italic alone still goes out" | By then "either half releases the whole family" has made a release, so `error` would end with «El release anterior …» | Put it before "either half releases the whole family" |
| Rule: `/^returned < var:sayProblem\|^var:(head\|ALONE)\b/` | The writer moves to a file of its own | One line for that file, below |
| `rules.ts`: delete the reader | There is a second mention, in the `string-operation` pattern of the Spanish kept | Also change `/^(de el \|Release bloqueado:)$/` to `/^de el $/` |
| Out of scope: B010 | Fixed in #61 | Delete the mention |
| Agents read only the message; the code comes with PR 9 | MCP already gives `{error, code, again}` as `structuredContent` for a 5xx | A gives `{error, code, data}` the same way for a 4xx that has a code; PR 9 only adds more codes |

### 2. The other session's work

- `origin/coded-errors` is merged (#74) and adds nothing to `main`. Its shape is the one used here. It covers 5xx only; no 4xx has a code today, so nothing is duplicated.
- `origin/rescate` (#60, draft, far behind, "to be split") touches `release.ts`, `errors.ts`, `app.ts`, `apps/mcp/src/index.ts` and `rules.ts`. It gives no codes and still has the `replace`. It will conflict in `build`, in few lines. Say so to that session; whoever merges second takes this version of `why` and of the `catch`.
- **No change is needed in** `builds.test.ts`, `stop.test.ts`, `trash.test.ts`, `disk.ts`. Two of its tests set limits on the design, and both were hit while trying it:
  - `stop.test.ts` asserts two failures whole. So `earlier` goes only on a *blocked* release, never on a failed one.
  - `full-disk.test.ts` refuses each call to the disk in turn. So the question "are its files there?" must never throw: see B2.

### 3. The page

`apps/web` reads `error` only (`errMessage` in `lib/api.ts`; `modes/Release.tsx` prints it, in the release card and in the QA card). With A alone nothing changes on the screen. PR 9 excludes the page's words; the plan gives them to PR 20 and PR 26. This design does only the part of that work that #89 made necessary (B1): the one reason that the designer reads in English today.

## Pull request A: codes and data, the same words

**Goal.** The reply says with a code and data what blocks a release and in which half, and no sentence is edited to say it.

**Defect (B003).** `build` replaces words inside the sentence of `releaseProblem`. If that sentence changes, the replacement does nothing and nobody is told. A program can only tell the reasons apart by reading Spanish.

**In scope.** The six reasons of a release (also when QA makes it first), the place note of the engine, MCP's `structuredContent` for them. **Out.** Codes for other 4xx (PR 9), the rest of the engine's problems as notes (PR 23), `agent.ts` (it passes the message on, as today), any wording.

### Types

`packages/engine/src/problems.ts`:

```ts
type Placed = { kind: 'master'; id: string; name: string } | { kind: 'instance'; name: string }
type Named = { id: string; name: string }
type OnAxis = { tag: string; name: string }
export type PlaceNote =
  | { code: 'refused.masterPosition'; data: Placed & { axis: OnAxis } }
  | { code: 'refused.positionUnknownAxis'; data: Placed & { axis: OnAxis; tag: string } }
  | { code: 'refused.positionTaken'; data: Placed & { axis: OnAxis; other: Named } }
export const placesProblem: (p: Project) => PlaceNote | null
export const sayPlace: (note: PlaceNote) => string   // today's English, letter for letter
```

- The codes are the ones already planned in `decisions/engine.json`. They are *inside* `data.reason`, so the two styles never share a field.
- Id **and** name, tag **and** axis name: the English sentence names a master by its id, the page shows its name («Regular 12») everywhere else, and the planned final text wants the name of the axis for people and the tag for agents. With only one of each, that text would need a second change of the data.
- `tag` is the axis it names and does not exist. `other` is the master already standing at the default.
- `projectProblem` (the door) uses `sayPlace` over the same note, so door and release cannot drift.
- `first` becomes generic (`<T, R>`).

`packages/lettering/src/blocked.ts` (new; that package is where `refusals.ts` is, and both the server and the page import it):

```ts
type Of = { half?: 'upright' | 'italic' }
export type Block =
  | { code: 'letters-missing' | 'drawings-empty'; data: Of & { letters: string[] } }
  | { code: 'canvas-empty'; data: Of }
  | { code: 'place-unknown'; data: Of & { reason: PlaceNote } }
  | { code: 'italic-upright' | 'upright-slanted'; data: Record<string, never> }
export const sayBlock: (block: Block, place: (reason: PlaceNote) => string) => string
export type Earlier = { rev: number }
export const intact: (earlier?: Earlier) => string
export const withEarlier: (said: string, earlier?: Earlier) => string
```

- `half` is there only when the *other* half blocks. `letters` holds all of them; only the sentence stops at thirty.
- `sayBlock` is a `switch` with no default: a new code without a sentence does not compile.

`packages/lettering/src/refusals.ts`: `Refusal = { error, code, data }` and `refusalOf(body)`, beside `Failure` and `failureOf`. The two cannot be confused: a failure needs `again`, a refusal needs `data`.

The reply: `409 { error, code, data, earlier? }`. `earlier: { rev }` is the release the last sentence speaks of, so that a program or the page need not read it out of the words. After QA, `kept` is still beside them.

### Changes

- `release.ts`: `releaseProblem` and `pairProblem` return `Block | null`; `inHalf(block, half)` adds the half to the data; `throw new HttpError(409, sayBlock(why, sayPlace), why)`; the `catch` uses `withEarlier`, and adds `earlier` to the extra only when `why`.
- `apps/mcp/src/index.ts`: a 4xx with a code gives `structuredContent: { error, code, data }`. The text does not change, and no advice is added: "the same call may work" is about failures.

### Tests that fail first

| File, name | Asserts | Why it fails on `main` |
| --- | --- | --- |
| `apps/server/src/italic.test.ts`, 'a release stopped by the other half says which half, as data and in words' | The plan's test, moved up, with `code: 'drawings-empty', data: { half: 'italic', letters: ['n'] }`, the whole body | Run on `main`: the sentence matches, `code` and `data` are missing |
| Same file, the test of files that would share a name | `code: 'italic-upright'`, `data: {}` | Same |
| `apps/server/src/places.test.ts`, 'what stops a release is said as data too …' | `place-unknown` with its reason, alone and with `half`; `canvas-empty`; `earlier` | Same |
| `packages/engine/src/places.test.ts`, 'a place nobody knows is said as data …' | The three notes whole, a master and an instance | `placesProblem` returns a string |
| `packages/lettering/src/blocked.test.ts` (new) | Every sentence whole: one letter, 31 letters, each half; no code equal to one of `FAILURES`; the full stop before the last sentence | The file does not exist |
| `apps/mcp/src/codes.test.ts`: **to write** | A blocked `build_release` through MCP gives the three fields, and the text is as before | `structuredContent` is missing. The draft has the change without this test |

Two existing tests of `packages/engine/src/places.test.ts` compare `placesProblem` with the door's text. They now go through `sayPlace`; they assert the same strings.

### Audit

- `rules.ts`: the reader of `replace('Release bloqueado:'` goes; the `string-operation` pattern loses `Release bloqueado:`; the `release.ts` line keeps only `^var:ALONE`; one new line, `[/./, text('error'), /lettering\/src\/blocked\.ts$/]`; `blocked` joins the audience line of `compose|layout|knobs`. Without that line the sentences pass with another kind and nothing complains.
- `server.json` to `lettering.json`: 13 keys move, with their ids and final texts as they are. Seven keep their hash; six change because the opening is now `{head}` or stands alone. `server:release.ts:aae00304` becomes `eeb55ba1` (only the name of a variable). In `engine.json` one key changes: `77019158` becomes `dc75b40e`.
- The plan's extra row with `remove` is not needed: «Release bloqueado:» takes the decision of the old place row (`export.blocked.placeUnknown.error`).
- The inventory stays at 3773 rows. One row, «El release anterior …», stops being marked `persisted`: it was, because it fell in the catch-all for exported files, and it is saved nowhere.
- `unseen.json`: the reason of `e8be64ef` goes, one is written for `lettering:blocked.ts:1a94b87d`, and `aae00304` is renamed.

## Pull request B: what the designer reads (waits for the owner)

### B1. The page says the place reason in Spanish

**Defect.** Since #89 the designer reads «Release bloqueado: master "regular12" has no place on the axis opsz».

**Change.** New `apps/web/src/lib/blocked.ts`: `placeReason(note)`, the Spanish of the three notes, and `blockedText(body)`. `errMessage` in `lib/api.ts` asks `blockedText` first. `blockOf(body)` in `packages/lettering` recognises only the codes it knows: a code of a newer server keeps the server's sentence. The server is not touched, so agents keep the English reason.

Every sentence that changes on the screen (names as an example; the opening is the one of today):

| Before | After |
| --- | --- |
| Release bloqueado: master "regular12" has no place on the axis opsz | Release bloqueado: el master «Regular 12» no tiene posición en el eje opsz. Ponle un número. |
| Release bloqueado: instance "Bold" has no place on the axis opsz | Release bloqueado: la instancia «Bold» no tiene posición en el eje opsz. Ponle un número. |
| Release bloqueado: master "regular12" has no place on the axis opsz, and it names opzs, which is no axis of this typeface | Release bloqueado: el master «Regular 12» no tiene posición en el eje opsz, y nombra opzs, que no es un eje de esta tipografía. Corrige el nombre del eje. |
| Release bloqueado: instance "Bold" has no place on the axis opsz, and it names opzs, which is no axis of this typeface | Release bloqueado: la instancia «Bold» no tiene posición en el eje opsz, y nombra opzs, que no es un eje de esta tipografía. Corrige el nombre del eje. |
| Release bloqueado: master "regular12" has no place on the axis opsz, and at the default it would stand where master "light12" does | Release bloqueado: el master «Regular 12» no tiene posición en el eje opsz, y en el valor por defecto quedaría en el mismo sitio que el master «Light 12». Ponle un número. |

- Each of the five also exists with «Release bloqueado por la cursiva:» and «por la redonda:», and with « El release anterior (rev N) sigue intacto.» after it. Those parts do not change.
- The page has no English version yet. Its final English is already decided in the audit (`engine.draw.refused.*.reason`, "The master “{name}” has no position on the axis {axis}. …") and does not change here.
- The Spanish is the audit's final text, with two differences that keep it like the sentences around it today: «master», not «máster», and the axis by its tag. Both change with the rest of the glossary, not here.
- «You can’t export yet. {reason}» / «Todavía no puedes exportar. {reason}» **does not go in**: the other five sentences still open with «Release bloqueado:», and one alone with another opening would be the special case the owner does not want. All six change together, in PR 20.
- The other five reasons stay letter for letter.

**Tests that fail first.** `apps/web/src/lib/blocked.test.ts` (new): the three sentences whole, with a half and with an earlier release; an answer with no code, with an unknown one, or with `toString` as its code, gives `undefined`. **To write:** one in `apps/web` where the release job ends with a 409 and the card shows the Spanish; the draft only tests the function.

**Audit.** Six new rows (3779 in all), with the decisions of the engine's rows that they translate; the `blocked.ts` rule also names `web/src/lib`; five reasons in `unseen.json` (in the drafts they are in `cut-B2.patch`; move them to B1).

### B2. «El release anterior (rev N) sigue intacto» only when its files are there

**Defect.** The sentence is said after reading only `rev` in `release.json`. With a file of that release deleted by hand it is still said.

**Rule.** It is said when every file in the manifest's `files` is in its place with the size the manifest gives, in `build`, or in `build.prev` in the middle of a change. Otherwise **nothing** is said: no new sentence, no `earlier`. A question that the disk does not let the lab answer counts as "no", and it never throws: it is asked while another reason is being told, and must not take its place.

**Change.** `standing(dir, files)` in `builds.ts`, over the private `whole` that already checks a new release; `earlierOf(id)` in `release.ts`, the only one who builds `Earlier`. It covers the three who say the sentence: a blocked, a failed and a stopped release. It is not in A because it changes what is read, and it also reaches stop and failure.

**On the screen.** Before: «… El release anterior (rev 4) sigue intacto.» After, with a file missing or cut: the same message without that sentence. With the files there, no change.

**Limits.** Size, not content: a file changed by hand with the same size passes. `fonts.css` and `specimen.html` are in `files` too (corrected after the attack), so they are looked at.

**Test that fails first.** `apps/server/src/places.test.ts`, 'the earlier release is said to be there only when its files are': releases, blocks, reads the sentence, deletes one file, and expects the whole body without it. Run without the change: it fails because the sentence and `earlier` are still there. `full-disk.test.ts` guards the "never throws" half: the first draft failed it.

### The pair

A release of a family is stored in the folder of the typeface that was asked for, with both halves inside. So when the other half blocks, «El release anterior (rev N)» is the one of the typeface asked for: the files the designer would download from that page, untouched. That is right as it is, and `rev` is that typeface's number. If the family was last released from the *other* half, nothing is said, as today: that release is in another folder, under another number, and to speak of it would need a new sentence with its name.

## Tasks

| Who | A | B |
| --- | --- | --- |
| Opus | Review of the shape and of `build`; table of all the sentences before and after, 1 and 31 letters, each half, equal | The table above to the owner, before the build; review of `standing` against stop and failure |
| Sonnet | Take the patch, write the MCP test, description | Take the patches, move the five reasons to B1, write the page test, description |
| Haiku | Standard checks: tsc (two projects), audit (`extract --strict`, `reconcile`, `check`), the test files named here | The same |

**Acceptance, A.** Empty a letter of an italic, ask for the release of its upright: the words of today, and `code`, `data.half`, `data.letters` in the reply. `lettering.test.ts`, `builds.test.ts`, `stop.test.ts`, `full-disk.test.ts` pass **unedited**. **B.** Put `opzs` for `opsz` in a master of a copy: the card says it in Spanish, and `build_release` through MCP in English. Delete a file of its release: the last sentence goes.

**Risk and way back.** A: a sentence that changes by accident; the whole-sentence tests are there for that. B2: a lab whose disk hangs now has more calls to wait for when a release is stopped or fails. Nothing is saved in any of them: revert the commit.

## Beside the other two designs

No source file is shared with "Messages 3" (`Chrome.tsx`, `lib/messages.ts`) or "the page that breaks keeps saving" (`persistence.ts`, `main.tsx`), going by the file lists in the request; I have not read those two designs. All three can be built in parallel. What will conflict is the audit: `inventory.json`, `extraction-summary.json`, `reconciliation.*` (generated: run the scripts again after a merge, never merge by hand), and `decisions/web.json`, `unseen.json`, `rules.ts` (by hand, few lines). A does not touch `decisions/web.json`; B1 does.

## What I am unsure of

1. **`refused.*` inside `data.reason`.** They are the names the audit planned, but not the style of `main`. Nobody reads them yet, so A is the last cheap moment to rename them. I kept them so that PR 23 finds what the plan says.
2. **`earlier` beside `data`, not inside.** It is not a reason of the block. But MCP's `structuredContent` then leaves it out; agents still read it in the text.
3. **Names in the note are the document's.** An empty name gives «». The page has the same gap elsewhere.
4. **An older draft (#60)** may land first and move the `catch`.

## What a breaker should attack first

1. `standing` in the stop path: a disk that hangs, or a release being replaced while it is asked (between `build` → `build.prev` and `build.next` → `build`).
2. A manifest that is not what is expected: no `files`, `files: []` (today it counts as whole), a `name` that leaves the folder.
3. `blockOf` with a known code and wrong `data` (`{ code: 'letters-missing', data: {} }`): it trusts the code, and `sayBlock` would throw in the page while it reports an error.
4. Any sentence of A that is not letter for letter the one of `main`.
5. QA of a blocked family: `code`, `data`, `earlier` and `kept` together.

## What was run

In the scratch clone only. The three patches apply in order on f9d314f and give exactly the tree that was tested last.

| State | Passed |
| --- | --- |
| `main` | the plan's test fails as it should (`code` and `data` missing, the sentence right); `full-disk` 13 |
| A, as in its patch | tsc of both projects; audit 0 errors; `blocked` 3, server `places` 45, `lettering` 43, `stop` 54, `codes` 20, MCP `codes` 2, `full-disk` 13 |
| A + B1 | tsc; web `blocked` 2, `limits` 13, `blocked` of the package 3. The audit asked for the five `unseen.json` reasons, which are in the next patch |
| A + B1 + B2 | tsc; audit 0 errors, the one warning that `main` has; `full-disk` 13, `places` 46, `builds` 22, `stop` 54, `italic` 9, `codes` 20, `check.test.ts` 21 |

- The test of B2 was run without its change and fails for the right reason.
- `builds` and `italic` were run on A only in an earlier form of the draft, and engine `places` (32) with B's files beside it, not on A alone. The builder runs them on A.
- **Not run:** the whole suite, a browser, a real compile, the MCP answer of a blocked release from end to end, mutations of the new code.


# After the attack

Everything below was built and run in scratch clones on f9d314f. Patches, in `release-codes/`, each on top of the one before: **`cut-A2.patch`**, `cut-B1-r2.patch`, `cut-B1-door.patch`, `cut-B2-r2.patch`. Each one alone compiles and passes the audit with 0 errors. The older `cut-A`, `cut-B1`, `cut-B2` are dead.

## What changed in the shape, and why

- **No code inside a code.** The ruling asked for one style and gave names for the inner place codes. With one style there was no reason left for two levels: the place's own code is now the code of the answer. `place-unknown` with a `reason` inside is gone. So "an inner code the page does not know" cannot happen, and the door can send the same code and data (B1, second commit).
- **All that the sentence is made from is in `data`,** `earlier` too. MCP then passes it on with no extra field.
- **A code says the reason, not the request.** `place-taken` means the same on a blocked release (409) and on a refused save (400). Who asked knows which it was, and writes the opening.

## Pull request A: ready to build (`cut-A2.patch`)

**Kind:** internal. No sentence changes, on the page or for agents. Agents gain `structuredContent` beside the same text. **Order:** before #60.

### The contract: codes and data

`409 { error, code, data }`, from the release, from the QA that makes a release first, and from `build_release` and `run_qa`.

| `code` | When | `data`, besides the common fields |
| --- | --- | --- |
| `letters-missing` | letters of the set that are not drawn | `letters` |
| `drawings-empty` | drawings with nothing in them | `glyphs` |
| `canvas-empty` | an empty canvas with no letter drawn | none |
| `italic-upright` | the italic has a master with no slant | none |
| `upright-slanted` | the upright has a slanted master | none |
| `place-missing` | a master or an instance has no number for an axis | `kind`, `id`, `name`, `axis` |
| `place-unknown-axis` | the same, and it names an axis that is none | the same, and `stray` |
| `place-taken` | the same, and at the default it would stand on another master | the same, and `other` |

| Field | Type | What it holds |
| --- | --- | --- |
| `letters` | `string[]`, not empty | **characters** (`ñ`), all of them |
| `glyphs` | `string[]`, not empty | **names of glyphs** (`ntilde`), all of them |
| `kind` | `'master' \| 'instance'` | whose place it is |
| `id` | `string`, only with `kind: 'master'` | the id of the master, unique in the typeface |
| `name` | `string` | the name of the master or the instance; two masters may share one |
| `axis` | `{ tag: string, name: string }` | the first axis it has no number for |
| `stray` | `string` | the tag it names and is no axis of this typeface |
| `other` | `{ id: string, name: string }` | the master that already stands at its default |
| `half` (common) | `'upright' \| 'italic'`, optional | the **other** half of the family stops it, and which. Never with `italic-upright` or `upright-slanted` |
| `earlier` (common) | `{ rev: number }`, optional | the release there was, of the typeface asked for |

**Style.** All eight are kebab-case, a thing and then its state, like `disk-full` and `work-failed`. The five of the first draft keep their names: they already were. None is one of `FAILURES`; a test holds that. A failure (5xx) has `again` and no `data`; a refusal has `data` and no `again`.

`place-missing` comes only from a file that holds a text or `null` where the number goes: a number that is simply absent is filled in on reading. Seen in the comparison: from the save door such a file is refused earlier, by the schema, so the door only gives the other two.

### Types

- `packages/engine/src/problems.ts`: `PlaceNote` (the three place codes with their data), `placesProblem(p): PlaceNote | null`, `sayPlace(note): string`, today's English. `projectProblem` still returns a string.
- `packages/lettering/src/blocked.ts` (new): `Earlier`, `Block`, `sayBlock(block, place)`, `withEarlier`, `intact`. A new code without a sentence does not compile. `sayBlock` adds the last sentence itself, from `data.earlier`.
- `packages/lettering/src/refusals.ts`: `Refusal`, `refusalOf(body)`.

### Files

`packages/engine/src/problems.ts`, `packages/lettering/src/{blocked,index,refusals}.ts`, `apps/server/src/release.ts`, `apps/mcp/src/index.ts`; tests below; `scripts/copy-audit/lib/rules.ts`, `decisions/{engine,lettering,server}.json`, `unseen.json`, and the four generated files.

In `release.ts`, the refusal is thrown before the `try`, already with its `earlier`; the `catch` is left for failures. The other half is still looked at only when this one is fine, and a stop reads the manifest once, as on `main`.

### Tests that fail first

| File | Test | Asserts |
| --- | --- | --- |
| `apps/server/src/italic.test.ts` | 'a release stopped by the other half says which half, as data and in words' (new, **before** 'either half releases the whole family') | the whole body: `drawings-empty`, `{ half: 'italic', glyphs: ['n'] }`, the sentence of today |
| same | 'halves whose files would share a name do not go out' | also `italic-upright` and its data |
| `apps/server/src/places.test.ts` | 'what stops a release is said as data too: the place, the half, the glyphs, and the release there was' (new) | whole bodies, from release and from QA, with and without `half` and `earlier` |
| `apps/mcp/src/codes.test.ts` | 'a release that is blocked gives its reason as data beside the same words, and no advice to call again' (new) | the whole answer of `build_release` and `run_qa` through a real MCP process; a refusal with no code stays as it was |
| `packages/engine/src/places.test.ts` | 'a place nobody knows is said as data …' (new); two tests go through `sayPlace` | the three notes whole; the same strings as before |
| `packages/lettering/src/blocked.test.ts` (new) | three tests | every sentence whole, 1 and 31, each half; no code of `FAILURES`; the last sentence |

*Run:* the first four fail on `main` for that reason. The last two do not load there: what they import does not exist.

### Audit

- `rules.ts`: as in the first part. The new line for `blocked.ts` makes **any** text of that file an error; say so in its comment.
- Rows: 3773 before and after. 13 move from `server.json` to `lettering.json`; seven keep their hash. One is renamed in `server.json` (`aae00304` to `eeb55ba1`). In `engine.json` **no key changes**. No final text changes.
- Notes that said "it needs a code first" or named `refused.…` now give the code. The decision ids (`engine.draw.refused.…`) stay.

### The comparison to run

```
cd release-codes
bun compare.ts <checkout of main> > main.json
bun compare.ts <the branch> > change.json
bun compare.ts --diff main.json change.json --table
```

It asks the real routes of each checkout, with a compiler that stands in for the real one: release, QA and the agents' tool, for every code, with and without an earlier release, each half, 1 to 31 letters, a compiler that breaks, and the save door. It compares status and words, prints the table for the description, and ends with 1 if one differs. *Run:* **111 cases, 0 with other words** (table in `a2-table.md`). It does not cover a stopped release (`stop.test.ts` does) or the text of MCP (its new test does).

### Run on A2

tsc of both projects; audit 0 errors, the one old warning; engine `places` 32 and `problems` 4, `blocked` 3, server `places` 45, `italic` 9, `lettering` 43, `builds` 22, `stop` 54, `full-disk` 13, `codes` 20, MCP `codes` 3, `check.test.ts` 21. No failure. The other session's tests are unedited.

## Pull request B1: the page says it in Spanish (visible)

Two commits, so that the owner can take the first without the second.

**First, the release (`cut-B1-r2.patch`).** `blockOf(body)` in `packages/lettering` gives a block only when the code is known **and** its data has all its parts; anything else is `undefined`, and the lab's own sentence stands. One table says what each code needs. The test goes through 20 odd answers: no code, a code of tomorrow, `toString`, missing, empty or wrong data, an unknown `half`, an `earlier` with no number. The page's words are in `apps/web/src/lib/blocked.ts`, used by `run` in `lib/actions.ts`; **`lib/api.ts` is not touched**, so nothing is shared with pull request C of "the page that breaks". Its audit reasons are inside.

**Second, the door (`cut-B1-door.patch`).** My recommendation is to take it. The same function says a place wherever the page meets one.

- *Cost:* `projectFault` in the engine (the door's fault as data, `projectProblem` its words), three lines in `gate.ts`, one parameter in `badRequest`, `placeText` on the page, and its two uses. No new sentence. It touches `explain` in `lib/persistence.ts`; "the page that breaks" changes other functions of that file.
- The words that agents get do not change (same 111 cases, equal).

**A correction to the attack.** It says that saving shows the English sentence, and that «Generar release» would show that one. By the code it does not: `saveNow` keeps the refusal for itself, the page shows a vague Spanish sentence, and the release then goes on with the document on the disk. The English does reach the page in one place: the notice when a proposal cannot be accepted.

### For the owner: the sentences

The opening («Release bloqueado:», or «… por la cursiva:» / «… por la redonda:») and the last sentence («El release anterior (rev N) sigue intacto.») stay as they are. The page has no English yet; that column is the final text the audit keeps for when it does.

| Today | Proposed | Final English |
| --- | --- | --- |
| master "regular12" has no place on the axis opsz | el master «regular12» no tiene posición en el eje opsz. Corrígelo en su archivo, project.json: aquí no se puede cambiar. | The master “regular12” has no position on the axis opsz. Correct it in its file, project.json: it can’t be changed here. |
| instance "Bold" has no place on the axis opsz | la instancia «Bold» no tiene posición en el eje opsz. *(same ending)* | The instance “Bold” has no position on the axis opsz. *(same ending)* |
| master "regular12" has no place on the axis opsz, and it names opzs, which is no axis of this typeface | el master «regular12» no tiene posición en el eje opsz y nombra opzs, que no es un eje de esta tipografía. *(same ending)* | The master “regular12” has no position on the axis opsz, and it names opzs, which is no axis of this typeface. *(same ending)* |
| instance "Bold" has no place on the axis opsz, and it names opzs, which is no axis of this typeface | la instancia «Bold» no tiene posición en el eje opsz y nombra opzs, que no es un eje de esta tipografía. *(same ending)* | The instance “Bold” has no position on the axis opsz, and it names opzs, which is no axis of this typeface. *(same ending)* |
| master "regular12" has no place on the axis opsz, and at the default it would stand where master "light12" does | el master «regular12» no tiene posición en el eje opsz, y en el valor por defecto quedaría en el mismo sitio que el master «light12». *(same ending)* | The master “regular12” has no position on the axis opsz, and at the default it would be in the same place as the master “light12”. *(same ending)* |

With the second commit, two more places change:

| Where | Today | Proposed |
| --- | --- | --- |
| The band when a save does not go in | El laboratorio no aceptó los últimos cambios. | One of the five, alone: «El master «regular12» no tiene posición…» |
| The notice when a proposal is not accepted | No se pudo aceptar: the change does not fit: master "regular12" has no place… | No se pudo aceptar: El master «regular12» no tiene posición… |

**What they ask of the person, and where it can be done.** The audit's endings were «Ponle un número.» and «Corrige el nombre del eje.» They pointed at nothing: no control of the page moves a master or an instance, and no tool of an agent does either. The fault only comes from a file that was edited outside the lab. So all five now end the same way, and name the one place where it can be mended: `project.json`, in the folder of the typeface. Two other ways exist and are not in the sentence, because they are not always there: «Recuperar» in the Tester, if an earlier snapshot was taken, and an agent that restores an earlier revision. The page has no list of revisions.

- If the owner approves, the three final texts in `engine.json` take the new ending (already so in the patch). That is a change of a decided text, and it needs that yes.
- The page names a master by its **id**, not its name: two may share a name, and the id is what is found in the file. The first part said the name; that was worse.

**Tests that fail first.** `apps/web/src/lib/blocked.test.ts` (new, three tests), `apps/web/src/modes/Release.test.tsx` ('a release stopped by a place nobody knows is told in the words of the page …', through `runRelease`); with the door, `apps/server/src/places.test.ts` ('the door says a place that nobody knows as data too …') and `apps/web/src/lib/safety.test.ts` ('a place that nobody knows is named when it keeps a save out').

**Audit.** Seven new rows (3780).

## Pull request B2: "intact" only when it is known (visible)

`cut-B2-r2.patch`. Before: «… El release anterior (rev 4) sigue intacto.» After, when its files are not all there, or it cannot be known in time: the same message without that sentence, and no `earlier`.

- **The rule.** Every file in the manifest's `files`, `fonts.css` and the specimen among them, is there with its size. No list, an empty one, or one that makes no sense is "no".
- **The limit: one second**, for all the files together, asked at once and not in turn. On a disk that works, this takes milliseconds, and 40 ms for each file on a slow one is still far below. A second is short for somebody who has just been told no, and longer would only buy a sentence that nobody asked for. So a blocked, failed or stopped release answers at most one second later than on `main`.
- **What stays as on `main`:** reading `release.json` has no limit. A disk that hangs on that file still holds the answer, as today. A named task, not a regression.
- A stopped answer still carries `release` when the sentence is gone: the field is what the manifest says, the sentence is what was checked.
- **It needs two lines of the other session's `stop.test.ts`:** `stop-test-request.patch`. Its fixture writes a manifest with no files and expects "intact": the case that ruling 9 forbids. *Run:* without them 2 of 54 fail; with them all pass, and no expectation changes. **Please ask that session.** B2 cannot merge before.
- **Tests that fail first,** in `apps/server/src/places.test.ts`, both *run* without the change: 'the release there was is said to be there only when all its files are, and nobody waits to know it' (four bad lists, a disk that never answers for one file, one that refuses it, a file deleted) and 'a release that is stopped answers too when the disk does not say …'.

## Run on B (all three commits)

tsc of both projects; audit 0 errors at each commit; comparison 111, 0 with other words; engine `places` 32, web `blocked` 3, `Release` 3, `safety` 130, `limits` 13, package `blocked` 3, server `places` 48, `builds` 22, `full-disk` 13, `documents` 20, `trash` 30, MCP `codes` 3; `stop` 52 of 54, and 54 with the request.

**Not run:** the whole suite, a browser, a real compile, Windows, mutations. The tests of B were run with its commits together, not one by one.

## Named tasks, not in these pull requests

1. The manifest is read with no limit (above).
2. «faltan 1 letras», «esta letra … Dibújalas», and 31 empty drawings cut at 30 with no «…»: old faults of the sentences, easy to mend with this data.
3. A place written as a text beside a leftover tag is told as "names an axis that is none"; the cure is the number.
