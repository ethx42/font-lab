# Copy pass: server, MCP and pipeline

Part: the 546 entries of `server.json` (482), `mcp.json` (38) and `pipeline.json` (26). All 546 were read with their inventory row, beside the source of the tools, the prompts and the errors. The corrections are in `server-mcp-pipeline.patch.json`.

## Counts

86 entries corrected, which are 52 messages (every row of a message carries the same correction).

| Severity | Messages | Entries |
|---|---:|---:|
| high | 6 | 9 |
| medium | 31 | 47 |
| low | 15 | 30 |

| Check (the main one of each correction) | Entries |
|---|---:|
| 1. Terms | 13 |
| 2. Truth | 10 |
| 3. Native writing | 26 |
| 4. Mechanics | 13 |
| 5. Id | 4 |
| 6. Decision | 3 |
| 7. Errors and destructive texts | 17 |

Checked by script, with the patch applied: every message parses as ICU, every plural and select has `other`, English and Spanish have the same placeholders, and no id has two texts.

## Patterns

1. **Errors that say what happened and not what to do.** `agent.run.declined.error`, `lettering.name.invalid.error` (it refused a name without giving the format).
2. **Rules the agent cannot know, or that are not so.** `server.error.lookFirst` did not say that the look counts only from the next turn, so an agent that renders and proposes in one turn is refused again; `server.tool.lettering.commissions.description` did not say that it covers the whole lab, whatever `project` is sent.
3. **Forbidden terms left inside long messages.** “halves”/«mitades» in `export.blocked.companion.error`; “signs”/«signos» in `server.tool.lettering.liquid.description` (and in `.source.description`); “family-wide” in `server.prompt.system` against the ruling of L474.
4. **A list inside a sentence in the singular.** `mcp.tool.listStarts.error.unknown` (“There is no starting point a and b”), `server.error.spacingGroup.unknown`, `server.error.skin.unknownSetting`.
5. **One meaning with several ids.** Unknown skin: `server.error.skinUnknown`, `server.error.skin.unknownId` and `server.error.skin.unknown`; proposal of another typeface: `server.error.proposal.otherTypeface` and `server.error.proposalOtherProject`.
6. **Texts that are saved and did not ask for English.** `server.tool.title.description`, `server.tool.param.rationale`.

## For whoever applies the patch

- `server.error.skin.unknown` replaces two ids, and in those two places the code has to pass {id} and {skins}. `server.error.proposalOtherProject` replaces `server.error.proposal.otherTypeface`, with {proposalId} and {projectId}. The notes are in the patch. One of the places is a `refine` of the skin schema in `specs.ts`: its message is fixed today and has to become a function that receives the value.
- `mcp.tool.listStarts.result.item` takes a new placeholder, {axisCount}.
- No corrected id is used by `web.json`, `engine.json` or `lettering.json`.
- `server.tool.proof.notices` keeps {remarks} but without the list format: its remarks go one per line, as its note already said.

## Doubts, not changed

- `server.tool.runChecks.result.intro`: “the font as it is now (rev {rev})” breaks two rules, but it is kept word for word as the final wording of L771. Should it follow the rules (“the typeface as it is now (revision {rev})”)?
- `server.tool.listHistory.result.entry` keeps “rev” as the name of a field, while `mcp.tool.listProjects.result.item` now says revision. Is the exception wanted?
- `server.error.pair.taken` has no next step. The right one depends on where it happens: open the italic there is, when creating one; choose another typeface, when pairing. Two messages?
- `server.error.worker.timeout` tells everyone to undo the last change, and an agent cannot undo. Does it need a text for agents?
- `server.error.toolNotForRole` could list the tools of the role, and `server.error.notFound` the tool that lists the ids (B056). Both need data that the code does not pass.
- `server.tool.result.noEffect.adjustments`: nudges also have no effect on a glyph that is drawn whole, and then the reason is not the library. A third branch?
- `lettering.render.tooDetailed.error` advises lowering “Growth” or “Web density”, which liquid letters do not have.
- `lettering.save.tooLarge.error` has no next step. Which one is right: shorter text, fewer changes per letter?
- `lettering.fitness.notYet.error` joins whole sentences with the list format. One per line?
- Spanish for agents says «el diseñador» in the MCP server and the tools and «quien diseña» in the prompts and the lettering tools. One of the two?
- Parameters with no description, so with no entry: `draw` of list_starts, `name` and `override` of reroll_letter, `n` and `text` of generate_variations, `locations` of render_specimen, the fields of set_kerning, `name` and `proposalId` of render_lettering. An agent has to guess them. Should they get one?
- Outside this part: `lettering.edition.second.hint` says «signos» where the English says punctuation.

## `names.json`

- **Restore.** The English says “Restore revision {rev}” for a revision and “Restore” for the Trash, while the Spanish keeps them apart («Volver a la revisión», «Restaurar»). `web.json` says “goes back to revision” in `proposals.preview.unavailable`. No rule covers the English word for revisions; it needs one. “Restore” is also the name of the tool, so it may stay.
- **Sign.** The term forbids “sign”/«signo» for what is not a letter and gives no name for the group. “Punctuation”/«Puntuación» is what the web uses; it leaves out currency and mathematical characters.
- No term looks wrong; the two above lack a rule.
