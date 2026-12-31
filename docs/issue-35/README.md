# Notes of the issue #35 work

Working notes for issue #35: for each item the design, the attempt to break it and the owner's text decisions. They are not documentation of the product. Where they differ from the code or the issue, the code and the issue win.

Scripts, logs, screenshots and other patches named in the notes are kept outside the repository. The patches and source files under `trials/` are trials, not reviewed code: do not apply them as they are.

| File | What it holds |
| --- | --- |
| `design-L0.md` | Design of L0: a stop never costs a document |
| `break-L0.md` | Attempt to break the L0 design |
| `owner-L0-texts.md` | L0: questions and interface texts for the owner (Spanish) |
| `design-L0h.md` | Design of L0h: one way in for what the lab says |
| `break-L0h.md` | Attempt to break the L0h design |
| `design-L1.md` | Design of L1: a lettering piece is as safe as a typeface |
| `break-L1.md` | Attempt to break the L1 design |
| `design-L2.md` | Design of L2: a release you can trust |
| `break-L2.md` | Attempt to break the L2 design |
| `design-L3.md` | Design of L3: the trash restores what was thrown away |
| `break-L3.md` | Attempt to break the L3 design |
| `break-L3r.md` | Attempt to break the revised L3b and L3c |
| `design-L4.md` | Design of L4: a field may hold what the document cannot; one undo order |
| `break-L4.md` | Attempts to break L4 and reviews of what was built |
| `owner-L4c-texts.md` | L4c: questions and interface texts about one undo order (Spanish) |
| `design-LA.md` | Design of LA: what an agent is told is true, and a call is done once |
| `break-LA.md` | Attempt to break the LA design |
| `design-audit-infra.md` | Design of the copy audit files: no conflicts, checks that see |
| `break-audit-infra.md` | Attempt to break that design |
| `design-release-codes.md` | Design of the codes of a blocked release; the part for agents is merged (#91), the page's part is not built |
| `break-release-codes.md` | Attempt to break that design |
| `design-page-breaks.md` | Design of the page that breaks: saving lives as long as the tab (#92), then the notice and the search for the lab |
| `break-page-breaks.md` | Attempt to break that design |
| `design-places.md` | Design of whole places (merged, #86 and #89); what it leaves: two whole masters at one place |
| `break-places.md` | Attempt to break that design |
| `review-messages-3.md` | Independent review of #90: what it left as named items |
| `browser-messages-3.md` | Browser pass on #90's mend, with the one difference from `main` |
| `review-page-saves.md` | Independent review of #92: what it left as named items |
| `browser-page-saves.md` | Browser pass on #92 against `main` |
| `trials/release-codes-B1.trial.patch`, `trials/release-codes-B1-door.trial.patch`, `trials/release-codes-B2.trial.patch` | Trial patches of the page's part of the release codes, each on top of the one before, without the generated audit files |
| `trials/page-breaks-B.trial.patch` | Trial patch of the notice of a broken page |
| `trials/l0h2-fixes.trial.patch` | Trial patch of fixes for L0h-2 |
| `trials/l0h4-piece-copy.trial.patch` | Trial patch of the piece copy for L0h-4 |
| `trials/L0h-3-types.trial/` | Trial of the types of L0h-3, with a test (kept as `.txt` so that no runner picks it up) |
