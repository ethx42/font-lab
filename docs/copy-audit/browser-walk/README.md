# The browser walk

The second proof of the copy audit: a script opens the dashboard in Chrome, goes through a declared list of states and writes down every text and accessible name it shows. The first proof, `../inventory.json`, reads the source. `reconcile.ts` sets one against the other.

## Run it

```
bun install
(cd pipeline && uv sync)                      # release and QA states need it
bun scripts/copy-audit/walk.ts                # every state, about half an hour
bun scripts/copy-audit/walk.ts --only judge,release-*
bun scripts/copy-audit/walk.ts --list
bun scripts/copy-audit/reconcile.ts           # writes reconciliation.json and .md
bun scripts/copy-audit/reconcile.ts --check   # exit 1 while something has no explanation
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

## Limits

- `inventory` and `composition` are strong matches. `fragments` means rows and data one after the other: short rows can add up to a sentence by chance. Those texts are listed under `fromFragments` in `reconciliation.json`.
- A short row removed from the inventory is not always missed, because another row holds the same words. A whole sentence is.
- A row of fewer than six letters counts as seen only when it is shown whole.
- Words drawn as letterforms (the breeding tiles, the specimens on the canvas) are shapes: they are recorded only when the element also has a name.
- Shortcuts are written `⌘` on macOS and `Ctrl` elsewhere. `rendered.json` says which platform it comes from.
- Provider runs, some server failures and some QA results are played by the walk (requests answered in the browser), not produced by a real provider or a real fault.
- `edges.ts` calls the dashboard's own modules in the page (store, drawing, actions) for messages no control brings up on purpose. Those texts are proven to render, not to be reachable by hand.
- A state whose step fails is tried once more in a fresh lab; its records are those of both tries.
- The release and export states start in a lab of their own. After any file of a release is downloaded from the lab, the next release never answers: `GET /files/<id>/build/<file>`, then `POST /api/projects/<id>/release` for another font, hangs every time. Once that is fixed, `fresh` in the list of states can go.
- Clock times become `<time>`, machine paths `<path>`, the address of the lab `<host>`.
