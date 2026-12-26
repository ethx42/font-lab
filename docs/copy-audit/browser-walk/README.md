# The browser walk

The second proof of the copy audit: a script opens the dashboard in Chrome, goes through a declared list of states and writes down every text and accessible name it shows. The first proof, `../inventory.json`, reads the source. `reconcile.ts` sets one against the other.

## Run it

```
bun install
(cd pipeline && uv sync)                      # release and QA states need it
bun scripts/copy-audit/walk.ts                # every state, about an hour
bun scripts/copy-audit/walk.ts --only judge,release-*
bun scripts/copy-audit/walk.ts --list
bun scripts/copy-audit/reconcile.ts           # writes reconciliation.json and .md
bun scripts/copy-audit/reconcile.ts --check   # writes nothing; exit 1 while a reason is missing or left over, or a file is out of date
```

`walk.ts` also takes `--headed`, `--out <dir>` for the files below and `--work <dir>` for the raw records and the screenshots (one per look, named after its state). It starts three throwaway labs of its own on ports 4427, 4447 and 4457 (web on 5427, 5447 and 5457): one with the sample projects, one read-only, one empty. It never touches `projects/`. `--only` replaces those states and rebuilds the files from all the raw records in the work folder. It exits 1 when a step failed, and prints which.

## Files

| File | What it holds |
| --- | --- |
| `rendered.json` | Every distinct text with its channels, places and states, and the project data the walk read from the labs |
| `states.md` | Every state: what it shows and how it is reached |
| `unnamed-controls.json` | Controls the accessibility tree gives without a name |
| `agent-surface.json` | What agents receive through MCP and HTTP, by `agent-surface.ts` |
| `unseen.json` | Reasons given by hand to rows never shown, by key |
| `reconciliation.json`, `reconciliation.md` | Both directions, with totals |

Channels: `text` and `element-text` (a sentence whose element mixes words and values), `attr:*`, `option`, `document-title`, `svg-text`, `canvas`, `dialog`, `css-content`, `ax-name`, `ax-description`, `export:*` (inside the files a person downloads).

## Rerun it in another language

1. Regenerate the inventory for the new source, then run the walk with the interface in that language. States find controls by structure, role and class, so no selector changes. `scripts/copy-audit/walk/labels.ts` is the place for a visible text a state cannot do without; it is empty today.
2. If the language is a setting of the browser or the project, set it where every state begins: `open` in `scripts/copy-audit/walk/driver.ts`.
3. What the walk types and names is English and starts with «Walk» (`walk/fixtures.ts`), so it never counts as text left in Spanish. Sample projects keep their own data: it is in the `data` section of `rendered.json`.
4. The rows of the other language must not be in the inventory of that run: a text left behind then shows as unexplained.
5. `unseen.json` goes by inventory key. If the keys change, its reasons have to be carried over.

## Messages the inventory does not hold

The extractor has a row for a template with no letters of its own only when it goes to a place known to be read and joins its values with a space (`../extraction.md`, “Templates with no letters”). These others stay skipped (rule `no-letters`) and reach a person all the same. The words come from other rows, so no word is lost, but the order, the punctuation and the spacing are a message too, and a language needs to be able to change them (read in the source; the walk saw most of them composed):

| Where | Template | What a person reads |
|---|---|---|
| `apps/web/src/lib/persistence.ts:390`, `:391` | `→ {tool}`, `✕ {tool}: {text}` | steps of an agent, with the tool's inner name |
| `apps/web/src/lib/drawing.ts:75`, `apps/web/src/modes/glyph/Tools.tsx:32`, `apps/web/src/lib/proposals.ts:107` | `{n} {one or many}` | plurals of two forms |
| `apps/web/src/components/Judge.tsx:99` | `{reference}.` | end of the sentence that says what is compared |
| `apps/web/src/components/GlyphRail.tsx:50`, `apps/web/src/modes/GlyphsGrid.tsx:17` | `{title}`, new line, `{notice}` | tooltip of a letter |
| `apps/web/src/modes/Criadero.tsx:130`, `:235` | `{caption} {n}`, `{reason} ×{count}` | name of a child; why children were turned down |
| `apps/web/src/components/TopBar.tsx:130` | `{name} {v}` | spoken value of an axis |
| `packages/engine/src/checks.ts:135` | `{n} {letter or letters}` | plural inside a check |
| `packages/engine/src/checks.ts:35`, `:136`, `:188`, `:205`, `:261`, `:276`, `:310` | lists such as `{name} {value}, …` | detail of a check |
| `packages/engine/src/judge.ts:226`, `:312`, `:350` | `{a} {y or e} {b}`, `: {names}…`, places joined | pieces of the judge's sentences |
| `packages/engine/src/spacing/solve.ts:416` | `{sign}{n} %` | percentage with a space before the sign |
| `packages/engine/src/breed-font.ts:254` | `{knob} {value}` | what a child changes |

Left out of the table: templates that only format values (axis positions, code points, percentages, kerning pairs), inner keys, and texts only an agent reads.

## Limits

- `inventory` and `composition` are strong matches. `fragments` means rows and data one after the other: short rows can add up to a sentence by chance. Those texts are listed under `fromFragments` in `reconciliation.json`. In the recorded walk 345 of the 700 have five words or more; covered with runs of three words from single rows, what is left over is Font Bakery's own messages, glyph names and names the walk gave.
- A short row removed from the inventory is not always missed, because another row holds the same words. A whole sentence is.
- A row of fewer than six letters counts as seen only when it is shown whole.
- A row with no letters, such as `{what}: {why}`, counts as seen when any text has its shape, so for these 31 rows «seen» proves little, and the states listed for them may be wrong. For the same reason such a row can stand in the explanation of a text that is not its own, or be missing from that of a text that is: «Contraste → 0.302 (Regular)» is explained by other rows, not by `web:lib/store.ts:497137d0`. Nothing was unexplained before these rows existed, so they hide no gap in this walk. Looked up by hand in `rendered.json`, these were not found: `web:lib/proposals.ts:3c55a00d`, `server:draw.ts:b20aa7d7`, `server:gate.ts:a286671c`, `server:tools.ts:174f686e`, `server:worker.ts:9e8365bc`, `engine:problems.ts:974b9cdc` and `lettering:breed-organic.ts:d7f1becb`. `server:draw.ts:571d6339` is only in `agent-surface.json`.
- Words drawn as letterforms (the breeding tiles, the specimens on the canvas) are shapes: they are recorded only when the element also has a name.
- Shortcuts are written `⌘` on macOS and `Ctrl` elsewhere. `rendered.json` says which platform it comes from.
- Provider runs, some server failures and some QA results are played by the walk (requests answered in the browser), not produced by a real provider or a real fault.
- `edges.ts` calls the dashboard's own modules in the page (store, drawing, actions) for messages no control brings up on purpose. Those texts are proven to render, not to be reachable by hand.
- A state whose step fails is tried once more in a fresh lab; its records are those of both tries.
- The release and export states start in a lab of their own. After any file of a release is downloaded from the lab, the next release never answers: `GET /files/<id>/build/<file>`, then `POST /api/projects/<id>/release` for another font, hangs every time. Once that is fixed, `fresh` in the list of states can go.
- A picture can show a panel still loading. Its state counts only if the texts of that panel are in `rendered.json`: look for both.
- The recorded walk was made in three parts: states 1 to 72; 73 to 91, after `lettering-sources` went over its time limit and the limit was raised; and `review` once more, after a wait that could pass before the panel was there was fixed.
- Clock times become `<time>`, machine paths `<path>`, the address of the lab `<host>`.
