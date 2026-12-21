# UX of professional type design software and type testing tools (as of Dec 2026)

Scope: views, panels, shortcuts, and workflows type designers use; what they praise and complain about; patterns from parametric and web tools; human-AI collaboration patterns. Intended to inform the information architecture and key interactions of a web dashboard where a type designer experiments with and produces fonts assisted by AI agents.

Version context (verified): Glyphs 4 shipped 27 Jul 2026 (4.2 build 4206 on 26 Nov 2026); FontLab 9 shipped 5 Nov 2026; Fontra 2026.10.2 on 30 Oct 2026; Fontra Hive (hosted, collaborative Fontra) launched Oct 2026; Hellbox (proofing app) 1.21 in Jul 2026. Many handbook pages cited below are still the Glyphs 3 handbook, but the Glyphs 4 handbook (Aug 2026) repeats the same shortcuts.

---

## 1. Core views and interactions in Glyphs, FontLab, RoboFont, Fontra and Glyphr Studio

### Takeaway
Every pro editor uses the same three-part model: (1) a **font overview / glyph grid**; (2) a **glyph canvas** that is also a **multi-glyph text line**, with "text mode" for spacing and kerning and "edit mode" for outlines; and (3) **docked inspector panels** (info/metrics, layers/masters, designspace sliders, preview). The 2026 releases move toward **interpolation sliders inside the edit canvas** (Glyphs 4 left sidebar, FontLab 9 Variations widget, Fontra designspace panel), **on-canvas widgets** in place of floating panels, and **live text shaping**. Real-time collaboration and visual history are arriving through Fontra Hive and the Light Table plugin, not through the big desktop apps.

### Cited Findings

#### Glyphs (3.x → 4.x)
- **Two modes in one Edit View**: text mode (Text tool, `T`) inserts and removes glyphs and adjusts spacing and kerning; edit mode is entered by picking another tool, double-clicking a glyph, or pressing `Esc` to edit the glyph after the text cursor. A window holds multiple Edit View tabs: `Cmd-T` opens a new tab, `Cmd-Opt-1` goes to Font View (always the first tab), `Cmd-Opt-2…9` go to the other tabs, `Ctrl-Tab` cycles them, and `Cmd-Opt-Shift-W` reopens a closed tab — [Glyphs Handbook: Edit View](https://handbook.glyphsapp.com/edit-view/)
- **Master switching**: `Cmd-1…Cmd-9` switch to the first nine masters, or click the master icon in the toolbar; the Layers palette changes the master of the selected glyphs — [Glyphs 3 Handbook PDF](https://handbook.glyphsapp.com/en/Glyphs%203%20Handbook.pdf)
- **Background layer**: every layer has a background, shown as a subtle red outline (`Cmd-Shift-B`). `Cmd-B` toggles editing the background (the window darkens slightly), `Cmd-J` copies the selection to the background, `Cmd-Opt-J` adds to it, `Cmd-Ctrl-J` swaps foreground and background, and Path → Assign Background puts another font's outlines behind the glyph for comparison. Filters such as Hatch Outline use the background as a backup so they can work non-destructively — [Glyphs 3 Handbook PDF](https://handbook.glyphsapp.com/en/Glyphs%203%20Handbook.pdf)
- **Nodes**: smooth nodes are round and green, corner nodes square and blue. Double-click a node or press `Return` to toggle; hold `Opt` to keep the outline unchanged. Arrow keys move by 1, `Shift` by 10, `Cmd` by 100. `Opt`+move moves points without their handles, and `Ctrl+Opt` "nudges", adjusting the surrounding handles proportionally. `Tab`/`Shift-Tab` walk through the points of a path. Option-dragging a segment changes handle lengths but keeps their angles — [Handbook: Drawing Paths](https://handbook.glyphsapp.com/drawing-paths/), [Handbook: Editing Paths](https://handbook.glyphsapp.com/editing-paths/)
- **Tool keys**: `V` Select, `P` Draw, `B` Pencil, `F` Primitives, `R` Rotate, `S` Scale, `E` Knife/Erase (`Shift-E` toggles), `T` Text, `H` Hand (or hold Space), `Z` Zoom, `L` Measurement — [Handbook: Editing Paths](https://handbook.glyphsapp.com/editing-paths/), [Handbook: Glyph Display](https://handbook.glyphsapp.com/glyph-display/), [community shortcut list (PDF)](https://forum.glyphsapp.com/uploads/default/original/1X/c2bfe5ad8f2e23954c186d0b729a4ad402f5739d.pdf)
- **Measurement tool (`L`)**: shows every coordinate at once (blue for on-curve, green for off-curve, red for X/Y deltas between nodes). Dragging draws a ruler that reports distances at every intersection with the outlines, on all visible glyphs. Holding `Cmd-Opt-Ctrl` gives the ruler temporarily; `G` while dragging adds a guide — [Handbook: Measuring](https://handbook.glyphsapp.com/measuring/)
- **Metrics keys** (linked sidebearings): type a glyph name into an LSB/RSB/width field, or an expression such as `=n+10`, `=comma/2`, `=|n` (mirror the opposite side), `==m` (local to one master), or `=A@200` (measured 200 units above the baseline). Out-of-sync keys are not updated automatically: they **turn red with an update button** in Edit View and show a **warning triangle** on the cell in Font View. `Cmd-Ctrl-M` updates them, adding `Opt` for all masters — [Handbook: Spacing](https://handbook.glyphsapp.com/spacing/)
- **Kerning modes**: a toggle at the bottom right of the canvas cycles no kerning / kerning / **locked kerning**, which disables the spacing shortcuts so spacing cannot change by accident. Negative kerning shows light blue, positive yellow. The Info box (`Cmd-Shift-I`) shows kern values and kerning groups for the pairs on both sides of the current glyph — [Handbook: Kerning](https://handbook.glyphsapp.com/kerning/)
- **Compatibility indicators**: incompatible glyphs get a red bar above the ascender in Edit View and a red corner in Font View, and there is a built-in "Incompatible masters" Smart Filter. View → Show Master Compatibility (`Cmd-Opt-Ctrl-N`) shows an exploded view of all masters: shapes colour-coded by order, index numbers at start points, lines connecting corresponding points and anchors, and segments coloured green (compatible), yellow (compatible but the angle differs by more than 20°, so a node may be missing), or red (incompatible). Crossing connection lines expose "shapeshifters". `Cmd-Shift-R` (Correct Path Direction) is the first fix to try — [Handbook: Outline Compatibility](https://handbook.glyphsapp.com/interpolation/outline-compatibility/), [Glyphs tutorial: MM part 2](https://glyphsapp.com/learn/multiple-masters-part-2-keeping-your-outlines-compatible)
- **Smart components**: a smart glyph has "properties" (now "glyph axes") with min/max values plus extra layers, and component instances are adjusted with **sliders in the palette** or the Info box. Properties named `Width`/`Height` are driven by resizing the bounding box, and "smart handles" (anchors named after a property) give draggable knobs on the canvas. Values can be extrapolated beyond min/max — [Handbook: Smart Components](https://handbook.glyphsapp.com/components/smart/)
- **Glyphs 4 (27 Jul 2026)**:
  - A **left sidebar in Edit View** with three tabs: a mini font overview (search, filter and navigate without leaving the canvas), a shapes list (reorder, group), and a **Variation tab with axis sliders that preview interpolation, including TT conversion, directly in Edit View**. Edits made at a non-master location "won't stick"; you return to a master via the arrows next to the sliders or the context menu.
  - Smart glyph axes are now set up in that sidebar.
  - Other additions: **star nodes** for non-destructive G2 smoothness (`Shift`-double-click, `Shift-Enter`, original shown as a grey outline); pen points on stroked paths; a Font View "detail mode"; a Text Preview window with OpenType feature toggles and tear-off variable-font sliders; a rewritten Scripting window (`Cmd-Opt-M`) with breakpoints and Ruff/Pyright; a new Plugin Manager with no-restart installs; "particles" that generate master and instance matrices; and duplicate shapes tinted purple.
  - Glyphs **removed the `A` (Annotation) and `I` (TT Instructor) tool shortcuts because most activations were unintentional**.
  - Source: [Glyphs news: Glyphs 4](https://glyphsapp.com/news/glyphs-4-create-love-the-process)
- Glyphs 4.2 (26 Nov 2026): "Palette: peek expansion when hovering header of collapsed section" — [Glyphs release notes 4.2](https://updates.glyphsapp.com/Glyphs4.2-4206.html)
- **Light Table plugin** (Feb 2025, beta), visual version control on Git:
  - Font View marks glyphs added or modified since the last version.
  - Edit View shows when a glyph changed, **overlays past outlines for comparison**, and restores old layers, glyphs or fonts.
  - The palette lists versions, filterable to those that touched the current glyph.
  - "Compare in Font Proofer…" builds a proof of two versions.
  - Missing at launch: networking (push/pull) and merge-conflict resolution.
  - Sources: [Glyphs forum: Light Table](https://forum.glyphsapp.com/t/new-plugin-light-table-visual-version-control-with-git/32761), [Glyphs 3.4 release](https://glyphsapp.com/news/glyphs-3-4-released)

#### FontLab (8.x → 9)
- **Matchmaker tool (`7`)** in FontLab 8:
  - Draws "master relation lines" between corresponding nodes in all visible masters; with "Show intermediates" on, it overlays interpolation steps in per-master colours.
  - `Shift`-click sets a start point and `Alt`-click reverses a contour.
  - A status shows green / yellow / red; to match manually, drag-select section starts (blue) and ends (orange) across masters and press `Enter`.
  - `Shift`-clicking Match Masters forces "strong matching".
  - Variations panel sliders have range indicators and a **Play button that animates the axis**.
  - Source: [FontLab 8: Families & variation](https://help.fontlab.com/fontlab/8/whats-new/whats-new-07-families-variation/)
- **FontLab 8 Preview panel**: modes cycle text / glyph waterfall / text waterfall, plus align, size (fit, 1–3 lines, custom) and invert. "Echo text" mirrors what is in the Glyph window, and typing switches to custom text. It can show all or only the visible masters of the current text — [FontLab 8: Test & adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/)
- **FontLab 8 kerning**: "Lever" precision dragging (the on-screen drag is larger than the resulting kerning change; `Shift`-drag maps 1:1). Kerning classes were renamed "Left/Right class" so RTL scripts make sense, with a preference for "design-side similarity" versus "position in pair" layout — [FontLab 8: Metrics & kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/)
- FontLab 8.3 (Dec 2023): on-canvas **Widgets** (sidebearings, advance width, kerning classes editable on the canvas), **Match Moves** (an edit in one master propagates to the visible masters), and **Glance on hover** (live contour preview on cell hover). FontLab 8.4 (Jun 2024): drag handles to change variable-component axis values, and a kerning preview overlay as a coloured band — [FontLab blog: 8.3 and 8.4](https://blog.fontlab.com/2024/06/05/fontlab-8-updates-2024/)
- **FontLab 9 (5 Nov 2026)**, from [FontLab blog: Introducing FontLab 9](https://blog.fontlab.com/2026/11/05/fontlab-9/):
  - **Stem tool (`6`)**: hovering a stem highlights it with its joins and serifs; click to select, `Shift`-click to add stems across glyphs. Type `90` (absolute), `+5`, `112%` or `+12%`; arrow keys step by 1, and `Shift` jumps to the next standard stem. Edits across a word such as "hamburgefontsiv" count as **one undo step**, and FontLab **reports how many glyphs were edited or rejected**.
  - **Measurement**: a thickness "Rainbow" band along strokes, a Measurements widget, and a tension strip in the Nodes panel to compare curve tension across o/c/e.
  - **Variations widget**: click or drag on the glyph preview to scrub the design location; master samples are marked and clicking one activates that layer. The **Sigma tool** gives non-straight interpolation paths, and **bracket layers** switch construction mid-axis.
  - **Superkerning panel**: Table, Simple preview and Detailed preview views. `;` autokerns the selected rows, `Space` toggles between previews (hold to peek). Multi-row arrow or drag edits move every selected pair by the same delta in **one undo step**. Planned (unkerned) pairs sit alongside stored pairs, and an explicit zero is kept distinct from "no value".
  - **Notepad panel**: a specimen per font, saved inside the font file. Presets include waterfalls, kerning pairs and variation ramps; a passage can follow the current variation location or stay fixed; it exports a vector PDF; and it is scriptable through Python or MCP.
  - **Quick Preview on drag**: the filled glyph shows while dragging, without holding Space. `Cmd+R` Repeat reruns the last command on another glyph. **Paste Special** copies only contours, metrics, anchors and so on. Icon-popup sliders have a nonlinear response. "Focused Menu" simplifies the UI, preferences are searchable, and the visual Lookups editor has a step-by-step HarfBuzz lookup debugger.
  - A **built-in MCP server** lets external scripts and agents automate FontLab.
- FontLab 9 manual: the Variations panel has **Map view** (masters and the preview point on a 2-axis plane) and **List view** (per-axis sliders); the generated `#instance` layer is read-only. Matchmaker statuses are green (direct compatibility), yellow (compatible only through auto-matching) and red; "Green does not certify attractive interpolation", so designers should watch counters, joins and terminals while scrubbing — [FontLab 9 manual: Previewing and diagnosing interpolation](https://help.fontlab.com/fontlab/9/articles/previewing-diagnosing-and-fixing-interpo/), [FontLab 9 manual: Interpolation and compatibility](https://help.fontlab.com/fontlab/9/articles/interpolation-and-compatibility/)

#### RoboFont
- **Font Overview**: Tiles mode (cell size changes with `Cmd+/-` or a slider) and List mode (a sortable attribute table).
  - Cell badges: the mark colour fills the cell background, unsaved glyph names are highlighted, `L` means multiple layers, `N` a note, `X` excluded from export.
  - Toolbar: Font, Features, Font Info, Layers, Space Center, Kern Center, Groups, Sort, Mark, Sets (Smart Sets), Find.
  - Source: [RoboFont: Font Overview](https://robofont.com/documentation/reference/workspace/font-overview/)
- **Glyph Editor**: four tools (Editing, Bezier, Slice, Measurement) mapped to keys 1–4, with more tools available as extensions. Display options toggle each kind of visual data (`Cmd` applies a change to all editors). `Cmd+/-` and Alt+scroll zoom, `Cmd 0` fits, Space+drag pans. Holding `<` previews the glyph (`Alt`+arrows step through glyphs and layers while previewing). `Cmd+(`/`Cmd+)` move to the previous/next glyph, and `J` opens a "Jump to Glyph" type-ahead popup — [RoboFont: Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/), [RoboFont: Glyph View prefs](https://robofont.com/documentation/reference/workspace/preferences-window/glyph-view/)
- **Space Center** (`Opt-Cmd-S`), a dedicated spacing and preview window:
  - Input syntax: `/glyphname`, `/name@layer`, `/?` (current glyph), `/!` (the Font Overview selection), `/:group` (all glyphs in a group), `\n`. Two small fields set **control glyphs** before and after each glyph.
  - Arrow keys change the width / right margin (±1, `Shift` ±10, `Shift+Cmd` ±100), `Opt`+arrows the left margin, `Ctrl+Cmd`+arrows shift the outline.
  - The Space Matrix accepts `=a` and `=e+10-z*10` expressions.
  - Display options: Multi/Single line, **Waterfall**, **Cut Off** (inverts the shapes between baseline and x-height to show countershapes), **Beam** (measures margins at a movable horizontal line), Upside Down, RTL.
  - Previews update instantly below a glyph-count threshold and with a 0.2 s delay above it.
  - Source: [RoboFont: Space Center](https://robofont.com/documentation/reference/workspace/space-center/)
- **Inspector** (`Cmd+I`): collapsible sections for Glyph (name, unicode, width, margins, mark, exclude), Preview, Transform (move, scale, rotate, skew, snap with origin grid and align buttons), Points (table with x/y/smooth), Components, Anchors and Guidelines. Renaming a glyph opens a sheet offering to rename every reference in components, groups and kerning — [RoboFont: Inspector](https://robofont.com/documentation/reference/workspace/inspector/)
- **Window modes and scripting**: Multi Window (default; free-floating windows across screens) versus Single Window mode. The Scripting Window opens with `Opt-Cmd-R` and runs code with `Cmd-R`; there is an Output Window and a pip Package Installer — [RoboFont: Workspace overview](https://robofont.com/documentation/topics/workspace-overview/), [RoboFont: Keyboard shortcuts](https://www.robofont.com/documentation/reference/workspace/keyboard-shortcuts/)

#### Fontra (browser-based, open source)
- "Open-source, browser-based, cross-platform, variable-first font editor", built originally for large CJK projects. It runs locally through Fontra Pak or on a server for "collaboration in real-time between multiple users" — [Fontra Docs: Introduction](https://docs.fontra.xyz/introduction/)
- **Font overview**: glyphs can be grouped by script into collapsible sections (`Alt`-click collapses all). Copying the URL into a new tab opens another view of the same font. The overview options are "a view on the font… does not change anything about the font itself" — [Fontra Docs: Font Overview](https://docs.fontra.xyz/reference/font-overview/workspace/). The browser URL encodes most view settings, and changes propagate across windows in real time — [GitHub fontra/fontra roadmap](https://github.com/fontra/fontra/)
- **Designspace panel**:
  - Font axis sliders (with reset) and glyph axis sliders.
  - A glyph **sources list**: the default source in bold; "virtual sources" in **grey** (double-click, or simply start editing, to create one).
  - Per source: an `on` checkbox to exclude it from interpolation, a **bug icon** for interpolation incompatibility, a **bg toggle** to show that source behind the drawing, and **bars showing each source's influence at the current location**.
  - A pencil icon enables multi-source editing.
  - Non-foreground layers act as free background layers that never break compatibility.
  - Source: [Fontra Docs: Designspace](https://docs.fontra.xyz/reference/editor-view/panels/designspace)
- **Panels**: preview text, find glyph (`Cmd-F`), designspace, reference font (a background font), glyph info (`Cmd-I`), transformation, glyph note, related glyphs and characters — [Fontra Docs: Panels](https://docs.fontra.xyz/reference/editor-view/panels/)
- **Shortcuts**: tools on number keys (1 Pointer, 2 Pen, 3 Knife, 4 Shape, 5 Power ruler, 6 Hand). Holding Space gives a filled preview with the side info hidden plus the hand tool. `Cmd-E` toggles editing all source layers at once, and `Cmd-↑/↓` move to the previous/next source. Shortcuts are customisable and can be exported or imported as JSON to share — [Fontra Docs: Keyboard shortcuts](https://docs.fontra.xyz/reference/editor-view/navigation/keyboard-shortcuts/), [Fontra Docs: Tools](https://docs.fontra.xyz/reference/editor-view/tools/)
- **Changelog highlights** from [Fontra changelog](https://fontra.xyz/changelog.html):
  - 2025: the `/?` placeholder (current glyph) in preview text, for spacing in context; virtual sources.
  - Mar 2026: **HarfBuzz shaping in the browser**. A "shaper font" is compiled on the fly with WebAssembly (fontc parts); `kern`, `mark`, `mkmk` and `curs` are emulated live from the current data. The feature code editor checks errors live, so "two windows side by side" show changes "virtually instantaneously".
  - Apr 2026: a **Shaping debugger** that steps through substitution and positioning.
  - Aug 2026: a UI for authoring designspace rules.
  - Sep 2026: customisable arrow-key nudge values; text size and line height fields.
- Still on the roadmap (not implemented) in core Fontra: "Visualizing the selection of others", "Add review notes / comments", "Suggested edits" — [GitHub fontra/fontra](https://github.com/fontra/fontra/)
- **Fontra Hive** (hosted, launched Oct 2026, announced 15 Dec 2026) — [TypeDrawers: Fontra Hive](https://typedrawers.com/discussion/5802/fontra-hive):
  - Several people draw in the same font with live updates.
  - **Every change is kept per glyph and per font** (who, when, compare, revert); snapshots; **branches with visual conflict management**.
  - **Comments and drawn notes pinned to a glyph** with @mentions, and roles for reviewers and observers.
  - Imports and exports .glyphs, .designspace+UFO and .fontra, with optional GitHub sync.
  - Free tier; €9/month Solo plan.

#### Glyphr Studio v2 (browser, hobbyist-oriented)
- "100% in-browser, no sign-up, $0", aimed at hobbyists and beginners — [Glyphr Studio](https://www.glyphrstudio.com/)
- **Editor layout**: a Panels area (Attributes cards that sync both ways with the canvas, Layers, **Context characters**, Transforms, a **History panel listing the undo queue**, Guides, Character info, **Quality checks** toggles that highlight problems on the canvas), a thin Tools column, and the canvas. View controls: fill/outline toggle, zoom 1:1, zoom to fit, **Live Preview pop-out window**. `Ctrl+Space` toggles a "Distraction Free Preview" — [Glyphr Studio: Editing](https://www.glyphrstudio.com/help/getting-started/editing.html)
- **v2 additions**: multiple open projects with **cross-project actions** (copy glyphs, kern groups and settings between projects), autosave to browser local storage, kern groups, live previews in a pop-out window — [Glyphr Studio blog: v2](https://www.glyphrstudio.com/blog/2023/12/01/version-2-is-here/). The project file (`.gs2`) is JSON and keeps more than the exported font: components, kern groups, context glyphs, guides — [Glyphr Studio: Import/Export](https://www.glyphrstudio.com/help/getting-started/import-export.html)

### Inferences
- The shared IA for the dashboard is **Overview grid → Text/Edit canvas → Inspector + Designspace + Preview**. Copying that mental model keeps pros oriented; the novelty should go into an **agent/proposals panel** and **history**, not into a new navigation model.
- **"View ≠ data"** is a strong convention in Fontra (overview options and URL-encoded view state). A web dashboard can make every view (text string, location, zoom, panel layout) a shareable, restorable URL, which also gives agents a way to point the designer at exactly what they changed.
- **Preview versus commit** is already explicit in Glyphs 4 (interpolated locations cannot be edited) and FontLab (the `#instance` layer is read-only). The same distinction fits agent proposals: show them as non-committal "virtual" states (like Fontra's grey virtual sources) until accepted.
- **Batch edits as one undo step with a report** ("N glyphs edited, M rejected" in FontLab 9's Stem tool) is a good template for agent actions that touch many glyphs.
- **Per-source influence bars** (Fontra) and colour-coded compatibility segments (Glyphs, FontLab) show the field expects interpolation problems to be visible on the canvas, not buried in logs.

### Gaps
- RoboFont's current major version and its 2025–2026 changes were not confirmed; the docs cited are the current docs but are not version-stamped.
- Kerning group editing UIs (Glyphs Kerning window, RoboFont Kern Center, the MetricsMachine pair list) were not examined in detail.
- No authoritative source was found on FontLab 9's full default shortcut list beyond the keys cited (`6` Stem, `7` Matchmaker, `;`/`:` autokern, `Cmd+R` Repeat).

---

## 2. Parametric and web tools: what makes them fast to experiment with

### Takeaway
The web tools are fast because of **zero setup (drag-and-drop a font, no account), instant feedback (live preview with no server round trip), shareable state (URLs), and constrained, labelled controls (sliders with tooltips, reset, numeric override)**. The parametric editors (Prototypo, Metaflop) proved that slider-first exploration works for getting "close to an idea" quickly, but needed a manual-editing escape hatch and glyph-level overrides to go further.

### Cited Findings
- **Prototypo**:
  - Over 30 parameters (thickness, aperture, roundness and others; serifs tuned separately) on four parametric templates by Production Type.
  - **Individualisation** of single glyphs or groups of glyphs.
  - A **Chrome extension to live-preview the font on any website**.
  - Export to Glyphr Studio for refinement.
  - Source: [Prototypo site (archive dev domain)](https://devvv.prototypo.io/)
- **Prototypo sliders UX**:
  - Tabs Settings / Func / Style / Serifs, meant to be worked "from left to right" as steps of a classic design process.
  - Past a limit the slider background turns red ("experimental zone").
  - Click the value to type any number, including beyond the range; hover for a reset button.
  - A `?` tooltip animates the slider's effect on a letter.
  - Parent/child linked sliders (overall aperture → top/bottom aperture).
  - Source: [Prototypo Academy: Making changes with sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders)
- **Prototypo's 2018 core rewrite** added manual editing with modifier-key constraints: hold `A` to lock thickness and change angle, `W` to lock angle and change thickness, `D` to change the distribution of the contour around the skeleton; `Cmd`/`Alt` control off-curves. It also brought component propagation to diacritics, spacing in the glyph view, and import of your own typeface "as a shadow in the background" for comparison — [Prototypo blog: new core](https://devvv.prototypo.io/blog/prototypos-new-core-is-here)
- Prototypo's founders described real-time in-browser recomputation as "the big improvement", and said Metaflop's server round trip on each parameter change "was a bit frustrating" — [TypeThursday interview](https://medium.com/type-thursday/one-year-later-launching-prototypo-18c391a8fc9). The open-source repo's v1.0 roadmap listed "undo/redo history", a "personal library to save and load different fonts", and automatic spacing — [GitHub byte-foundry/prototypo](https://github.com/byte-foundry/prototypo)
- **Metaflop**:
  - Metafont driven by sliders or numeric values.
  - Each change is computed on the server and returned as a webfont, which is why the preview can be slow.
  - An **"anatomy" preview** explains the parameters.
  - Drafts are saved as **shareable URLs**, since there are no accounts.
  - Exports are licensed OFL.
  - Source: [Metaflop FAQ](https://www.metaflop.com/faq). Fast Company described it as a tool that also teaches type terminology by showing each parameter change in real time — [Fast Company](https://www.fastcompany.com/3042575/a-simple-web-app-that-makes-designing-your-own-font-a-cinch/)
- **Font Gauntlet (Dinamo)**: "proof, generate, and animate Variable Fonts", free. The 2021 update added an audio mode (microphone volume drives an axis), offline/PWA use, auto font size, presentation view (UI hidden), a glyphs table, waterfall mode and screenshots. Dinamo built it because "it was difficult to take a quick look at the in-between moments of a Variable-Font-in-progress" — [Dinamo newsletter #6](https://abcdinamo.com/newsletter/the-dinamo-update-issue-6-may-2021). It is used mainly by type designers to proof fonts and also shows axis ranges and tags — [Dinamo: Using VFs on the web](https://abcdinamo.com/news/using-variable-fonts-on-the-web)
- **Font Gauntlet and TypeTrials (PangramPangram)** both open several fonts in tabs, animate axes between two states, **capture an in-between style by copying CSS** (Gauntlet can also save it as a static font file), and test on your own text, a pangram or a random Wikipedia entry. Typo de Beau Regard adds an "art board" designspace with animation keys and a kerning on/auto/off toggle. **Axis-Praxis** (2016, Laurence Penney) was the first VF tester and lays fonts out in blocks with a text hierarchy — [type.today: VF preview tools](https://type.today/en/journal/var_animated_preview)
- **Wakamai Fondue**: "what can my font do?" Drop a font to see its styles, full character set, colour palettes and features, then pick axes and features to get **generated CSS** — [Wakamai Fondue](https://wakamaifondue.com/), [type.today: page making](https://type.today/en/journal/pagemaking)
- **FontDrop!**:
  - Drag and drop; parsed in the browser with opentype.js, nothing sent to a server.
  - Glyph grid with name and Unicode on hover; click a glyph for details including **numeric contour data**.
  - OpenType feature toggle buttons, ligature list, language detection, table data (name, head, hhea, OS/2, fvar…), waterfall and "type yourself".
  - Uses the Adobe Blank fallback so **missing characters render blank** rather than in a fallback font.
  - ProTip: compare two versions by opening them in two browser tabs and flipping between them.
  - Source: [FontDrop! (Typetools)](https://viktornuebel.com/typetools/fontdrop/)
- **Google Fonts** documents a registry of axes with default/min/max/step, e.g. `wght` 1–1000 (default 400), `opsz` 1–1200 (default 14, activated automatically in CSS), `ital` as a 0/1 step — [Google Fonts: Variable fonts](https://fonts.google.com/variablefonts)
- **Figma's variable-font controls** distinguish **binary axes (toggles)** from range axes (sliders), and the optical size axis offers "Set text size automatically" — [Figma: Variable fonts](https://www.figma.com/typography/variable-fonts/). Grilli Type helped Figma beta-test that UI "to ensure… that the user interface is easy to use" — [Grilli Type: Intro to Variable Fonts](https://www.grillitype.com/article/introduction-variable-fonts). Illustrator puts axis sliders behind a "Variable Font" button in the Character panel — [TypeType blog](https://typetype.org/blog/variable-fonts-whats-new-in-them-for-designers/)
- **Foundry and studio testers** typically combine a size slider, editable sample text and large specimen rows (e.g. Nouvelle Noire's "live type tester bar with size slider"; Fontshare's "size slider, sample-text controls") — [Frontend Design Basics examples (secondary)](https://frontenddesignbasics.vercel.app/examples). A studio tester component advertises "real-time sliders… with zero lag", OpenType toggles and specimen export — [Tortilla Type Tester](https://tortilla.studio/projects/web/type-tester/)
- **Inbetween** (research prototype, parametric typeface catalogue):
  - No default start; the user picks between two opposite categories.
  - A **hexagonal grid of neighbouring instances**; hovering reveals neighbours and changes the sample text; three zoom levels add finer intermediate instances.
  - Clicking opens a **slider fine-tuning window**; each instance shows coordinates plus a three-word descriptor.
  - Source: [arXiv: Inbetween](https://arxiv.org/abs/2206.01978)

### Inferences
- The speed recipe to copy: **drop → see everything → move one control → see the result instantly → copy or share the state**. Any agent round trip (seconds) breaks this. Local computation (interpolation, shaping via HarfBuzz/WASM, as Fontra does) should handle anything slider-driven, and agents should be reserved for steps where a short wait is acceptable.
- **"Capture this in-between as an instance"** (Gauntlet/TypeTrials) maps directly to "pin this exploration state as a candidate or master" in the dashboard.
- Prototypo's **red experimental zone**, **tooltip previews of what a parameter does**, and **parent/child sliders** are cheap affordances for showing agent-exposed parameters with guardrails.
- Missing glyphs should be **elided or blanked, not shown in a fallback font** (FontDrop's Adobe Blank, Font Proofer's smart removal), because fallback glyphs ruin early-stage judgement.

### Gaps
- No primary documentation was found for the exact type tester controls on the Grilli Type, Klim, or Dinamo product pages; the secondary sources are thin. Their current UIs should be inspected directly.
- Prototypo's current status (active or defunct) was not confirmed; the site footer reads "© 2009–2018" and the code is on GitHub under MPL 2.0.
- No details were found on Typetools beyond FontDrop.

---

## 3. Proofing UX: waterfalls, paragraph proofs, kerning strings, multilingual proofs, comparisons, overlays, print

### Takeaway
Proofing is a **separate, constantly repeated loop** that designers want automated, live-updating from the source, and template-driven: waterfalls, spacing strings (`HH?HH`, `nn?nn`), kerning matrices, adhesion text limited to drawn glyphs, multilingual diacritic texts, style comparisons and overlays of versions. In 2024–2026 the tooling converged on "**save in the editor → the proof updates by itself**" (Font Proofer, Hellbox, FontLab 9 Notepad, Glyphs 4 Text Preview).

### Cited Findings
- **adhesiontext** (Miguel Sousa, since 2004–05) generates real dummy words using only a given limited character set, in many languages (EN, FR, DE, ES, CA, PT, NL, TR, SL…). It was named after "adhesion", the initial character set of the Reading MA Typeface Design programme — [adhesiontext.com](https://adhesiontext.com/), [Typographica](https://typographica.org/on-typography/adhesion-text-for-testing-type/)
- **Hellbox** (Mac app, 2026), from [Hellbox](https://hellbox.com/):
  - Points at Glyphs, RoboFont or FontLab sources and **rebuilds PDF proofs when you save**.
  - Proof types: waterfalls, glyph sets, columns and rows (with mergeable grid cells), style comparison, simple text, **markup annotation**.
  - Proof text can be linked to an external `.txt`/`.md` file.
  - A **wand generates adhesion text from the drawn glyphs**.
  - The `HH$HH` pattern expands one line per glyph (HHaHH, HHbHH…).
  - Fonts can be mixed within one paragraph by weighted probability, to test roman and italic together.
  - Templates: Hamburgers, Spacing, Pangrams, Kerning ("I Ask Jeff", Kerning Trio), diacritics for 26 languages.
- **Hellbox generated text**:
  - Only glyphs with real outlines count; encoded-but-empty glyphs do not.
  - **Seeded and stable**: new glyphs extend the text instead of re-rolling it, and a dice button re-rolls on demand.
  - A **coverage readout** lists the letters not yet drawn.
  - Text can be filtered by source mark colours (e.g. proof only glyphs marked "done") and by letter position.
  - "Detach" freezes the generated text into editable content.
  - Source: [Hellbox docs: Files & export](https://hellbox.com/docs/files-and-export/). Hellbox's author describes the pain it removes: with adhesiontext, "export the font, visit the site, paste your characters, copy the words, paste them into your proof. Somewhere around the third new letter, you stop bothering" — [Hellbox blog](https://hellbox.com/blog/proof-with-what-youve-drawn/)
- **Font Proofer** (Peter Nowell):
  - Layouts: style comparison rows/columns, glyph grid, waterfall, continuous columns.
  - **One-click update from Glyphs or RoboFont**.
  - **Removes missing and empty glyphs** from strings and paragraphs automatically.
  - No font-caching problems; `.proof` files can be shared and reused for any font.
  - Testimonials: "Wrangling InDesign files can waste numerous hours every week" (Dan Rhatigan); "I couldn't live without this, especially in the early stages" (Fernando Díaz).
  - Source: [Font Proofer](https://fontproofer.com/)
- **drawBotProofing (Adobe, Frank Grießhammer)**, command-line PDF proofs:
  - Commands: `glyph-proof` (grid, gradient, single, **overlay** of superimposed outlines), `glyphset-proof` (the whole glyph set on one page, "good to use with a diffing tool like diff-pdf"), `figure-spacing-proof`, `accent-proof`, `alphabet-proof` (spacing and sample modes per script), `context-proof` (word lists), `text-proof`, `waterfall-proof`, `overlay-font-proof`, `reference-proof` ("How do other fonts deal with this weird glyph?").
  - Source: [GitHub adobe-type-tools/drawBotProofing](https://github.com/adobe-type-tools/drawBotProofing)
- **Kerning string generation in DrawBot** (gist by J. M. Solé): combinatorial sections (UC×UC, LC×LC, UC×LC, PUNCT×UC, NUM×NUM, MATH×NUM, CURR×NUM) wrapped in control letters (`H`, `O`, `n`, `o`, `0`), plus "clasher" sets (top-left/top-right/bottom diacritic collisions) and optional OpenType feature toggles (`case`, `onum`, `ss01`); weights are stacked for comparison — [gist: kern proof generator](https://gist.github.com/jmsole/464c7a01d2de89204f38286fd8519489)
- **Other proofing resources**:
  - Font Goggles (desktop viewer for shaping and variation).
  - Waterfall by Mass-Driver ("generates words of equal length after you drop in a font… early stages").
  - Tim Ahrens's Just Another Test Text Generator.
  - Hoefler&Co Universal proofing text.
  - Wordtips word finder for kerning and ligature words.
  - Sources: [Type Design Resources](https://typedesignresources.com/), [Phinney on Fonts](https://www.thomasphinney.com/type-design-resources/)
- **In-editor proofing**:
  - FontLab 9 **Notepad**: specimens per font with waterfalls, kerning-pair and variation-ramp presets, passages fixed at instances or following the live location, vector PDF export, scriptable — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)
  - Glyphs 4 **Text Preview**: alignment, line height, tracking, colours, OpenType toggles, VF sliders — [Glyphs 4 news](https://glyphsapp.com/news/glyphs-4-create-love-the-process)
  - RoboFont Space Center **Waterfall / Cut Off / Beam** — [RoboFont: Space Center](https://robofont.com/documentation/reference/workspace/space-center/)
- **Version comparison proofs**: Light Table's "Compare in Font Proofer…" builds a proof of a past version against the current one, letting the user choose master or instance, text and layout — [Glyphs forum: Light Table](https://forum.glyphsapp.com/t/new-plugin-light-table-visual-version-control-with-git/32761). Kern On's "Compare to" opens a tab with the most significant kerning changes between files — [Kern On manual](https://kern-on.com/manual/)
- **A practitioner's kerning loop**: review metrics proofs → review kerning proofs → kern in MetricsMachine → import into Glyphs → review kerning proofs → change → repeat — [TypeDrawers: kerning process in Glyphs](https://typedrawers.com/discussion/2735/what-does-your-kerning-process-look-like-when-using-glyphs)
- Interviewees in the 2025 industry survey describe kerning as "a good QA moment" and "an opportunity to run the final checks" — [Savoie et al., industry survey](https://www.journals.uc.edu/index.php/vl/article/download/8868/7089)

### Inferences
- Proofs should be a **first-class view of the dashboard** (not an export step): templated sections (waterfall, spacing strings, kerning matrix, adhesion text, diacritics per language, style comparison), **live-bound to the working source**, with **coverage-aware text generation** (only drawn glyphs) and **seeded stability** so the text does not jump between iterations.
- **Overlay and diff of versions** (outline overlay, side-by-side, glyph-set page diff) is the natural review surface for agent changes: "what did the agent change?" equals "proof the current version against the previous one".
- Proof annotation (Hellbox markup) together with pinned glyph comments (Fontra Hive) suggests letting the designer **mark up a proof and hand the markup to an agent as instructions**.

### Gaps
- No details were found on DrawBot's interactive proofing UI beyond the CLI tools above, or on Glyphs' Mini Proofer plugin.
- No sources were gathered on print-proofing workflows (paper sizes, marking conventions); only Hellbox's "markup annotation" was seen.

---

## 4. What type designers complain about

### Takeaway
Most complaints are about **collaboration and versioning** (Git merges of font sources lose data, diffs are unreadable to designers, undo history disappears on close), **round-tripping between editors**, **interpolation problems that are hard to see or diagnose**, **slow proof/QA loops** (export, cache, InDesign), and **UI legibility and discoverability**. Newer complaints concern **AI tools that ship font data to servers**.

### Cited Findings
- **Git and file formats**:
  - Merging a branch with KernOn-generated kerning into another branch **silently lost kerning and groups** (`ATA AVA`) in a single-file `.glyphs` source. Switching to `.glyphspackage` (one file per glyph) made "git diffs MUCH more sane" — [Glyphs forum: git merge deleting kerning](https://forum.glyphsapp.com/t/git-merge-between-branches-keeps-deleting-a-bunch-of-kerning-and-groups/23426)
  - ".glyphs contains a lot of 'unnecessary meta' that causes merge conflicts… UFO is a mess with the number of files" — [TypeDrawers: Workflow and Versioning](https://typedrawers.com/discussion/3535/workflow-and-versioning)
- **Collaboration overhead**: "require[s] designers who are at least somewhat competent in git (good luck!)" and "one person who admins the git". Georg Seifert: everyone needs a good Git client and "it is super important that everyone reads through the full diff". Users ask for per-master locks so collaborators cannot touch a master — [Glyphs forum: How to collaborate](https://forum.glyphsapp.com/t/how-to-collaborate-with-glyphs/26400)
- **Visual history wishes**:
  - Undo/redo history disappears on close, so users proposed "snapshots" with branches and a tree diagram.
  - Jeremy Tribby: "What would be really nice is a tool built on top of git that looks at version history of individual .glyph files… and renders images of them as they change over time".
  - Source: [Glyphs forum: undo history idea](https://forum.glyphsapp.com/t/stupid-idea-source-with-all-undo-s-redo-s-history/24734)
  - Light Table users asked for **anchors in version comparisons** and for persistent draft commit notes, and could not resolve merge conflicts visually ("my design partner cannot [read the text diff]") — [Glyphs forum: Light Table](https://forum.glyphsapp.com/t/new-plugin-light-table-visual-version-control-with-git/32761)
- **Round-tripping**: "fontlab 8, fontra, and glyphsLib all fail on my glyphs 3 files for different reasons". FontLab's .glyphs import "garbles" layer and master names in italics. Several designers keep final builds outside the editor (FontMake, Tiro Builder) — [TypeDrawers: multiple editors](https://typedrawers.com/discussion/4938/using-mutiple-editors-when-working-on-a-font-family)
- **Interpolation pain**:
  - Hours spent manually removing unwanted tangent points from interpolated weights in FontLab 5, and identical components "swapped, seemingly at random" — [TypeDrawers: FL5 tangents](https://typedrawers.com/discussion/2994/interpolation-in-fl5-adds-unwanted-tangents)
  - Mismatched contour order breaking ©, with Match Masters re-scrambling it even when locked; John Hudson: "Don't use match masters? I always manually manage the contour ordering" — [TypeDrawers: VF mismatching outlines](https://typedrawers.com/discussion/4638/variable-font-mismatching-glyph-outlines)
  - John Hudson on FontLab 7: the option to visualise interpolation steps exists "but… the UI has not revealed its secrets to me today" — [TypeDrawers: Synchronizing masters FL7](https://typedrawers.com/discussion/3676/synchronizing-masters-fl7)
  - FontLab's own manual warns that matching counts do not guarantee correct correspondence (an outer contour can blend into a counter) — [FontLab 9 manual](https://help.fontlab.com/fontlab/9/articles/interpolation-and-compatibility/)
- **Linters produce false positives**: the RedArrow author: "RedArrow points at possible errors; it is perfectly normal that you may choose to ignore some of them. I haven't yet found a way to reliably discern real errors from 'errors' made by the designer on purpose" — [Glyphs forum: RedArrow](https://forum.glyphsapp.com/t/inflection-points-and-inflection-warnings-red-arrows/7437)
- **QA loop**: font engineering relies on scripts (mekkablue Component/Path Problem Finder, Kink Finder, Find Near Vertical Misses) and on running exported fonts through **Fontspector** ("1000× as fast" as Fontbakery, same interface, less complete) or Fontbakery. A typical checklist covers character set, anchors, kerning consistency ("orphaned" or missing kerning), roman/italic consistency, interpolation (export a VF and check it), metadata and hinting — [Glyphs forum: font engineering checklist](https://forum.glyphsapp.com/t/font-engineering-checklist-for-small-foundries/35769)
- **Proof loop friction**: InDesign wrangling "can waste numerous hours every week"; font caching; manually deleting missing characters — [Font Proofer](https://fontproofer.com/); the adhesiontext copy-paste loop — [Hellbox blog](https://hellbox.com/blog/proof-with-what-youve-drawn/)
- **UI legibility and philosophy**:
  - Nick Shinn and Thomas Phinney on FontLab 8: content "floats around, seemingly untethered"; grey icons are "harder to read… It 'looks nicer,' but at a real cost" — [TypeDrawers: FontLab workspace](https://typedrawers.com/discussion/5198/fontlab-wants-to-know-how-is-your-workspace)
  - "One person's stream-lined UI is another person's 'Where the heck are the controls?'" (on Glyphs) — [TypeDrawers](https://typedrawers.com/discussion/4938/using-mutiple-editors-when-working-on-a-font-family)
  - "Fontlab 7… too cluttered" versus Glyphs "control… too limited" — [TypeDrawers: FontLab vs Glyphs](https://typedrawers.com/discussion/4022/fontlab-vs-glyphs/p2)
- **Precision and destructiveness**: Ray Larabie dislikes non-destructive transformations and floating-point coordinates ("I constantly need to 'apply rounding'… an unapplied skew transformation"), wants "direct control over every point and handle", and notes that flattening loses smart corners in FontLab 8 — [TypeDrawers: non-destructive transforms](https://typedrawers.com/discussion/5245/who-likes-non-destructive-transformations-and-floating-point-coordinates)
- **Accidental tool activation**: Glyphs 4 dropped the `A` and `I` tool shortcuts because "most activations… have been unintentional" — [Glyphs 4 news](https://glyphsapp.com/news/glyphs-4-create-love-the-process)
- **Free and open tools**: FontForge is "dated", with a hard-to-update codebase and no full variable or colour font support; Fontra is "good choice for teams and people doing variable fonts. But still needs some features" (Jul 2025, before Fontra's 2026 OpenType work). Wishes include curve tension (Tunni lines) and a transform/align panel — [TypeDrawers: best free font editor](https://typedrawers.com/discussion/5400/which-is-the-best-free-font-editor)
- **Specialised gaps**: Tiro Typeworks on math fonts: the "biggest problem" is the lack of "live feedback of cut-in kerning editing for arbitrary shaped sequences" — [typo.social / Tiro Typeworks](https://typo.social/@TiroTypeworks/114621718916631124)
- **AI tool privacy**: a 2026 ML spacing/kerning plugin for Glyphs was criticised because it **sends outlines and metrics to the vendor's server, keeps them**, and writes a credit line and generation ID into the font's name ID 10. Its terms forbid confidential or client work, which a commenter noted is "most of the professional work" — [Glyphs forum: Måns AI Tools](https://forum.glyphsapp.com/t/mans-ai-tools-spacing-kerning-variable-font-anchors/37535)

### Inferences
- The biggest open opportunity is **designer-readable history and collaboration**: visual per-glyph timelines, visual diffs including anchors, kerning and metrics, branches with visual merge, and pinned comments. Fontra Hive is the first product attempting all of this (Dec 2026), which validates demand.
- **Lint results need "intentional, ignore" states** that persist, because designers deliberately break rules. Agent-run QA should report findings as dismissible, explainable items, not hard errors.
- **Keep the canvas exact**: integer coordinates by default, explicit "apply" for non-destructive operations, and a visible indicator of pending transforms. Agents should never leave floating-point or unapplied transformations behind silently.
- **Local-first and data-provenance guarantees** are a precondition for professional trust in AI features; FontLab 9 runs neural spacing and kerning locally for this reason (see Q5).

### Gaps
- Bluesky and Twitter/X discussions could not be searched systematically; only one Mastodon (typo.social) thread was found. Social-media sentiment is therefore under-sampled.
- No quantitative data (e.g. survey percentages) was found on which friction points are most common, except the AI survey in Q5.

---

## 5. Human-AI collaboration UX patterns relevant to type design

### Takeaway
Professionals accept AI as an **assistant for repetitive or technical work** (kerning above all, then spacing starting points, OpenType features, QA, proof text, scripting) **only with transparency, confirmation and undo**, and strongly resist automation of the creative core (sketching, drafting the basic alphabet, marking proofs). The best existing pattern is **Kern On**: the designer sets a few "model" decisions, the system generalises, shows its **confidence range and which models drive each value**, flags contradictions and asks targeted questions. FontLab 9's **Aidus** (Nov 2026) is the first mainstream LLM agent in a font editor; its UX is tool-call transparency, per-change confirmation, old→new values and native undo. Research prototypes add **galleries and grids, single-slider latent exploration, breeding, and history with retraction**.

### Cited Findings
- **2025 industry survey** (Savoie, Bernau, Daly, Haefliger, Baez-Lugo) — [Visible Language: Automation and AI in the Type Design Process](https://www.journals.uc.edu/index.php/vl/article/download/8868/7089):
  - **Usage**: 31% use AI tools; only 19% have witnessed a "convincing" AI deployment for type design. AI is used mainly for adjacent tasks: code, documentation, **proofing strings**, admin.
  - **Resistance**: only 9% are "very or extremely likely" to entrust drafting the basic alphabet to AI.
  - **Kerning** is the top candidate (44 respondents), "provided that human oversight and decision making remain"; Tal Leming's ML kerning aims to be "an assistant, not a black box".
  - Spacing was mentioned 13 times as an enjoyable task *not* to delegate.
  - **Concerns**: training-data IP, energy, opacity ("black box"). A small group uses AI as a "brainstorming companion" to "explore different directions faster".
  - The authors recommend "assistive tools that are transparent and encourage human decision-making".
- **Kern On** (Tim Ahrens), from the [Kern On manual](https://kern-on.com/manual/):
  - Not fully automatic: "you set a number of model pairs and say, 'Now go on and finish my work'"; typically 30–100 models per master, including zero-value models.
  - Pair types: **Model** (designer), **Auto** (inferred), **Independent** (manual, preserved "no questions asked").
  - A slider shows the **range where a value is consistent**. The number of tick marks shows how "tight the grip" is, i.e. uncertainty, and **labels under the slider name the models defining the boundaries**, so the user sees which decisions drive an auto value.
  - **Hold `Ctrl` to preview what happens if a model is removed**; cutting the value (`Cmd-X`) shows the impact on every pair in the tab.
  - Contradicting models are "parked" as Independent with a notice; **"Try again" raises the priority of the designer's choice**; warnings flag near-inconsistencies.
  - "Model suggestions" ask about under-defined or sensitive pairs, and users may skip them.
  - "Compare to" shows the most significant changes against another version.
- Tim Ahrens on suggestions: originally they never stopped, but "some users would continue to follow suggestions forever", so a threshold was added. He is considering "showing a whole text… instead of presenting the suggestions one after the other" — [Kern On forum](https://kern-on.com/forum4/viewtopic.php?t=3928)
- A designer on Kern On: "it doesn't make decisions for me. It asks for my views on specific kerning pairs… I can always choose to opt-out, modify, or refine my choices, even be inconsistent" — [Beyond Bézier: The Robot](https://beyondbezier.ch/the-robot)
- **FontLab 9 Aidus** (beta, bring your own key: OpenRouter default, OpenAI, Anthropic, Gemini, etc.; key stored in the OS keychain), from [FontLab blog: FontLab 9](https://blog.fontlab.com/2026/11/05/fontlab-9/):
  - Chat answers questions about the open font through FontLab tools ("What is current kerning for Vo?"). For edits, "**each step lists the tools it called and reports the old and new values**".
  - "**Before a tool changes the font, Chat asks for confirmation** unless you have suppressed that warning for the tool. Supported native font edits can be undone." Python runs only after an explicit request.
  - **Smart Filters**: a natural-language description is compiled once into a saved, inspectable rule, then runs locally without the model; FontLab warns to "check the expected matches before applying a batch action".
  - **Smart Content**: saved natural-language text commands re-run locally.
  - **Glyph generation**: "glyphname = description" in New Glyph sends rendered examples of the font to an image model and traces the result into contours, then applies Auto Space. It is a "starting point for drawing", and **separate generations per master may not interpolate**.
  - **Neural spacing and kerning run locally** ("values to review; it does not decide that the alphabet is finished").
  - A built-in **MCP server** lets external agents drive the app.
- Dalton Maag (Zeynep Akay) is exploring AI for "repetitive tasks… building kern tables, writing OpenType features, and diagnosing font issues", while designers remain wary of giving up creative control — [The Verge](https://www.theverge.com/ai-artificial-intelligence/688637/typography-fonts-ai)
- Florian Pircher (Glyphs): "AI fails miserably with vector data… could help with spacing and kerning, but through the detour of rasterization" — [Glyphs forum: AI in type design](https://forum.glyphsapp.com/t/exploring-the-role-of-ai-in-typeface-design-with-glyphs/33343). Simon Cozens (Jun 2026) describes diffusion-based font generators as "still pretty darned blurry" and "super slow" — [State of AI Font Generation](https://simoncozens.github.io/state-of-ai-font-generation/)
- **Blaze Type × Monotype**: the AI extrapolates a full alphabet from a few vector glyphs (no text prompt), and "it really felt like a student". Flaws: slack curves, x-height errors, inconsistent serifs, "isolated stylistic choices that break the overall coherence". "Accidents" were reusable as alternates — [Blaze Type blog](https://blazetype.eu/blog/designing-fonts-with-ai/)
- **FontCraft (CHI 2025)**: a **single slider** explores a 1-D latent subspace chosen by preferential Bayesian optimisation. Buttons: **Reset**, **Update** (submit preference), **Update All** (propagate the style to all characters). A **History area** lets users revert to any earlier output and **retract earlier preferences**. A character collection grid allows zooming in to inspect defects — [ACM CHI 2025: FontCraft](https://acm-stag.literatumonline.com/doi/full/10.1145/3706598.3713863)
- **Interactive evolutionary lettering (ICCC 2020)**: the population is shown as a **grid**. Selecting several individuals breeds them (crossover + mutation), selecting one mutates it, selecting none re-uses the last selection, and vectors can be exported at any moment for refinement — [ICCC 2020](https://computationalcreativity.net/iccc20/papers/081-iccc20.pdf)
- **SpaceSheets**: a spreadsheet whose cells hold latent font vectors and formulas (interpolation, attribute vectors). "Interpolation was found to be the most intuitive" operation; low-level transforms through latent space "resulted in distorted reconstructions", sometimes "serendipitous" — [ICCC 2019: SpaceSheet](https://computationalcreativity.net/iccc2019/papers/iccc19-paper-29.pdf)
- **Design Adjectives (UIST 2020)**: users create and edit "design adjectives", ML models of intent learned from a few examples, which steer **gallery-based exploration** of high-dimensional spaces including fonts — [ACM UIST 2020](https://dl.acm.org/doi/10.1145/3379337.3415866)
- **History infrastructure that agents could write to**: Fontra Hive keeps every change per glyph (who, when), with snapshots, branches, visual merge, and pinned comments with reviewer roles — [TypeDrawers: Fontra Hive](https://typedrawers.com/discussion/5802/fontra-hive); Light Table offers outline comparison and restore per glyph — [Glyphs forum](https://forum.glyphsapp.com/t/new-plugin-light-table-visual-version-control-with-git/32761)

### Inferences
- **Make proposals objects, not edits.** Each agent action should produce a proposal (a branch or snapshot) with: the tools called, the glyphs and masters affected, **old → new values**, an overlay or diff view, and accept / reject / partially accept per glyph. Committing the whole proposal should be **one undo step** (FontLab 9 Superkerning and Stem tool precedent).
- **Use the Kern On loop as the agent paradigm for any rule-learnable task** (spacing, kerning, anchors, stem consistency): the designer sets **models** (locked decisions), the agent fills in **auto** values, shows **confidence** (range/ticks) and **attribution** ("driven by models X, Y"), asks **targeted questions** where uncertain, surfaces **contradictions** rather than silently overriding, and treats repeated designer insistence as higher priority. Designer-locked values ("Independent") must never be touched.
- **Exploration UIs**: a **variation grid** (breeding/mutation of selected candidates), a **single "direction" slider** between the current state and a proposal (FontCraft), and **interpolation as the primary latent operation** (SpaceSheets). Every exploration state needs history with the ability to retract choices.
- **Per-master consistency is the AI failure mode to design around**: FontLab warns that generated glyphs per master may not interpolate. Agent outputs should be checked automatically for compatibility and shown with compatibility indicators before being offered.
- **Trust prerequisites**: local or explicit data flows, no silent metadata injection (contrast with the criticised plugin), confirmations that can be turned off per tool (Aidus), and natural-language requests compiled into **inspectable, re-runnable rules** (Aidus Smart Filters) rather than opaque one-off actions.
- **Protect the "creative core"**: survey respondents enjoy drawing, spacing and marking proofs. The dashboard should frame agents as producing *material to judge and edit* (drafts, alternates, proof texts, QA reports), not finished decisions.

### Gaps
- No usability studies were found of LLM agents inside font editors (Aidus is in beta, released Nov 2026), and no user reception data yet.
- No source describes a shipped "accept/reject per glyph" diff UI for AI changes in a font tool; the closest are Light Table (restore per glyph) and Fontra Hive (branch merge), neither AI-specific.

---

## 6. Keyboard-first patterns: command palettes, shared shortcut conventions, zoom and pan

### Takeaway
There is a de facto cross-editor convention: **Space = temporary hand tool / filled preview, `Cmd +/-` zoom, `Cmd 0` fit, Alt+scroll or pinch zoom, arrows nudge by 1 / `Shift` 10 / `Cmd` 100, double-click or `Return` toggles smooth/corner, single-key tools, `/glyphname` and `/?` in text strings, and modifier+arrow combinations for sidebearings and kerning**. The spacing and kerning modifiers differ between apps (Glyphs uses `Ctrl`/`Cmd`+arrows; RoboFont's Space Center uses plain/`Opt`+arrows). No editor offers a dedicated `Cmd-K`-style command palette; the nearest equivalents are type-ahead glyph jumps (RoboFont `J`, Fontra `Cmd-F`), FontLab 9's "Repeat", and natural-language commands in Aidus.

### Cited Findings
- **Pan and zoom**:
  - **Glyphs**: pinch, `Opt`+scroll, Zoom tool `Z`, `Cmd-Space` temporary zoom, `Cmd +/-`, `Cmd-0` zoom to active layer, `Cmd-Opt-0` actual size; two-finger pan, `H` or hold Space for the hand. In text mode Space types a space, so press `Cmd-Space` and then release `Cmd` — [Glyphs Handbook: Glyph Display](https://handbook.glyphsapp.com/glyph-display/). Holding Space also previews the current glyph — [community shortcut list](https://forum.glyphsapp.com/uploads/default/original/1X/c2bfe5ad8f2e23954c186d0b729a4ad402f5739d.pdf)
  - **RoboFont**: `Cmd +/-` or `Alt`+scroll (`Shift` for speed), `Space+Cmd+mouse` animated zoom, `Cmd 0` fit, Space+drag to pan, hold `<` to preview — [RoboFont: Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/)
  - **Fontra**: `Cmd +/-`, `Cmd 0` fit to selection, pinch, two-finger scroll; Space = filled preview + hand — [Fontra: Navigation](https://docs.fontra.xyz/reference/editor-view/navigation/), [Fontra: Keyboard shortcuts](https://docs.fontra.xyz/reference/editor-view/navigation/keyboard-shortcuts/)
  - **Glyphr Studio**: Space or the middle mouse button pans; `Ctrl+Space` gives a distraction-free preview — [Glyphr Studio: Editing](https://www.glyphrstudio.com/help/getting-started/editing.html)
  - **FontLab 9**: pinch or `Alt`+wheel in Notepad; "Quick Preview on drag" removes the need to hold Space — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)
- **Tool selection**:
  - Glyphs uses letters (V, P, B, F, R, S, E, T, H, Z, L) — [Glyphs Handbook: Editing Paths](https://handbook.glyphsapp.com/editing-paths/).
  - RoboFont maps its tools to 1–4 — [RoboFont: Glyph View prefs](https://robofont.com/documentation/reference/workspace/preferences-window/glyph-view/).
  - Fontra uses 1–6 — [Fontra: Tools](https://docs.fontra.xyz/reference/editor-view/tools/).
  - FontLab uses numbers for some tools (`6` Stem, `7` Matchmaker), and repeating `6` cycles the Stem subtools — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/), [FontLab 8: Families & variation](https://help.fontlab.com/fontlab/8/whats-new/whats-new-07-families-variation/).
  - All four allow custom shortcuts; Fontra exports and imports them as JSON — [Fontra: Keyboard shortcuts](https://docs.fontra.xyz/reference/editor-view/navigation/keyboard-shortcuts/).
- **Nudging**:
  - Glyphs: arrows ±1, `Shift` ±10, `Cmd` ±100; `Opt` moves nodes without handles; `Ctrl+Opt` nudges with proportional handles — [Glyphs Handbook: Editing Paths](https://handbook.glyphsapp.com/editing-paths/)
  - Glyphs Info box: up/down arrows change values (`Shift` ×10, `Shift+Cmd` ×100) — [Glyphs Handbook: Spacing](https://handbook.glyphsapp.com/spacing/)
  - Fontra made nudge values customisable in Sep 2026 — [Fontra changelog](https://fontra.xyz/changelog.html)
- **Spacing shortcuts**:
  - **Glyphs** (Text tool): `Ctrl+←/→` change the LSB and `Cmd+←/→` the RSB ("Control is on the left, Command on the right"); `Shift` = 10; `Cmd+Ctrl+←/→` shift the outline inside its width. `Ctrl`+arrow conflicts with macOS Mission Control — [Glyphs Handbook: Spacing](https://handbook.glyphsapp.com/spacing/)
  - **RoboFont** Space Center: `←/→` change the width / right margin, `Opt+←/→` the left margin, `Ctrl+Cmd` shift the outlines; `Opt`+arrows jump between fields in the Space Matrix, `Tab` to the next field — [RoboFont: Space Center](https://robofont.com/documentation/reference/workspace/space-center/)
- **Kerning shortcuts**:
  - **Glyphs**: `Opt+Ctrl+←/→` kern with the left neighbour, `Cmd+Opt+←/→` with the right neighbour, `Shift` = 10. "Locked kerning" mode disables the spacing keys — [Glyphs Handbook: Kerning](https://handbook.glyphsapp.com/kerning/)
  - **FontLab 9**: `;` autokerns with the pair model and `:` with the alternate model in the Glyph window's Kerning mode; Superkerning uses arrows and drag for multi-row deltas and `Space` to toggle previews — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)
- **Text-string addressing**: `/glyphname`, `/?` (current glyph), `/!` (selection), `/:group`, `@layer` in RoboFont — [RoboFont: Space Center](https://robofont.com/documentation/reference/workspace/space-center/). Fontra supports `/glyphname` and `/?` — [GitHub fontra/fontra](https://github.com/fontra/fontra/), [Fontra changelog](https://fontra.xyz/changelog.html). In Glyphs, `Esc` toggles between typing text and editing the current glyph — [Glyphs 4 Handbook PDF](https://handbook.glyphsapp.com/en/Glyphs%20Handbook.pdf)
- **Master and source switching**: `Cmd-1…9` in Glyphs — [Glyphs 3 Handbook PDF](https://handbook.glyphsapp.com/en/Glyphs%203%20Handbook.pdf); `Cmd-↑/↓` and `Cmd-E` (edit all sources) in Fontra — [Fontra: Keyboard shortcuts](https://docs.fontra.xyz/reference/editor-view/navigation/keyboard-shortcuts/)
- **Navigation and glyph jumps**: RoboFont `J` (type-ahead popup), `Cmd+(`/`)` for previous/next glyph — [RoboFont: Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); Fontra `Cmd-F` find glyph — [Fontra: Panels](https://docs.fontra.xyz/reference/editor-view/panels/); the Glyphs 4 left sidebar offers a searchable mini overview inside Edit View — [Glyphs 4 news](https://glyphsapp.com/news/glyphs-4-create-love-the-process)
- **Command-like features**: FontLab 9 `Edit > Repeat` (`Cmd+R`) re-runs the last command on a new selection, and the menu names the command; "Focused Menu"; searchable preferences — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/). Glyphs 4's Script menu lists the three most recent scripts, and "the ⌘⇧R shortcut still triggers the most recent one" — [Glyphs 4 news](https://glyphsapp.com/news/glyphs-4-create-love-the-process). **Conflict:** the Glyphs Handbook assigns `Cmd-Shift-R` to Path → Correct Path Direction — [Handbook: Outline Compatibility](https://handbook.glyphsapp.com/interpolation/outline-compatibility/) — so the blog's shortcut may be inaccurate or may have been remapped in Glyphs 4.
- **Panel and keyboard hygiene**: RoboFont's Space Matrix supports full keyboard navigation (`Tab`, `Opt`+arrows) — [RoboFont: Space Center](https://robofont.com/documentation/reference/workspace/space-center/); Glyphs removed shortcuts that fired accidentally — [Glyphs 4 news](https://glyphsapp.com/news/glyphs-4-create-love-the-process)

### Inferences
- For a **web** dashboard, keep the cross-editor muscle memory: Space for hand/preview, `Cmd/Ctrl +/-/0`, arrows with ×10/×100 modifiers, `Return`/double-click to toggle node type, number or letter tool keys, `/name` and `/?` in text strings. Offer a **Glyphs-compatible spacing/kerning keymap** as the default, because Glyphs is the most widely referenced, and allow a RoboFont preset. Browser and OS conflicts must be checked (e.g. `Cmd+←/→` is browser back/forward on some platforms, `Ctrl+←/→` is Mission Control on macOS). Exportable JSON keymaps (Fontra) make presets portable.
- A **command palette (`Cmd-K`)** would be new in this domain. It can unify glyph jump (RoboFont `J`), commands, scripts, and **natural-language agent requests** (Aidus-style) in one entry point, plus "repeat last command / last agent action on this selection" (FontLab `Cmd+R`).
- A **locked mode** (Glyphs' locked kerning) generalises well: modes that disable certain keys, and agents, so that work in one domain (e.g. kerning) cannot accidentally change another (spacing, outlines).

### Gaps
- No evidence was found of a `Cmd-K` command palette in any of the five editors (macOS Help-menu search exists in native apps, but no source covering it was gathered). This should be treated as "not found" rather than "confirmed absent".
- The complete default shortcut tables for FontLab 8/9 and Glyphs 4 were not retrieved; only the subsets cited above are verified.
- How browser-based editors (Fontra, Glyphr Studio) resolve conflicts with browser shortcuts was not documented in the sources found.
