# Professional type design workflow, idea to shipped font files (as of late 2026)

Scope: Latin-script text and display typefaces from retail and custom foundries. Notes on sources: dated articles and interviews from before 2020 are marked *(older)*. They are still cited because the craft method has not changed, but tooling details may have. Three kinds of undated or maintained sources are **not** tagged:
- Glyphs tutorials, first published 2012–2017 and maintained since
- Tracy's *Letters of Credit* (1986) and the Vargas essay (2007), which are classic method texts
- Hoefler's proofing article (it describes proofs rewritten in 2015)

Read their numbers as long-standing practice. Anonymous or secondary pages are marked *(anon/secondary)* and should not be read as an industry standard.

---

## 1. What are the canonical stages, and what happens in each?

### Takeaway
Practitioners and tools converge on this order: brief/research, then sketching key glyphs, then setting metrics, then drawing and testing a small control set (n o H O plus a test word). After that come spacing, a first full master, more masters and compatibility, expansion of the character set, kerning, OpenType features, vertical metrics and naming, build, hinting, QA/proofing and delivery. In practice it loops: spacing exposes drawing problems, and kerning exposes spacing problems. The 2026 toolchain is Glyphs 4 / FontLab 9 / RoboFont+UFO / Fontra for sources, fontmake (moving to the Rust fontc) plus gftools for builds, fontspector (successor to fontbakery) plus diffenator3 for QA, and ttfautohint or VTT for hinting.

### Cited Findings

**Stage 0: Brief and research**
- At the Monotype Studio, custom type "start[s] with the customer's ideas about tone and voice, as well as a clear picture of where the type will be seen and used". Proposals are shown "in the most likely contexts… mock-ups in their own interface and colors" rather than as black-and-white alphabets *(older, 2019)*. — [Monotype, Carl Crossgrove](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)
- Before expanding, a designer should "sketch out across the whole design space from the beginning". Some details (ink traps, swashes, stencil cuts) work in light weights but fail in the Black, so the weight range or the concept may need to change early. — [TYPE01, Diana Ovezea (2023)](https://type-01.com/5-top-tips-for-optimising-the-typeface-design-workflow/)
- One build guide suggests writing a one-paragraph brief, e.g. "A humanist sans for long-form magazine reading on tablets, 14–18px…", and judging every later decision against it *(anon/secondary)*. — [dnalepoc.com](https://dnalepoc.com/labs/building-a-great-font.html)

**Stage 1: Sketching and the control set**
- Common starter words are "Hamburgefontsiv", "Adhesion", "Rainfrogs" and "Videospan". Each covers round, straight and diagonal letters, a capital, and ascenders/descenders. — [TYPE01, Ovezea](https://type-01.com/5-top-tips-for-optimising-the-typeface-design-workflow/)
- "adhesion" is the set used on the University of Reading MA Typeface Design; "videospan" is used by TypeTogether. — [Design With FontForge, "Creating Your Type's DNA"](https://yellowxz.gitbooks.io/designwithfontforge/content/en-US/Creating_Your_Types_Dna.html)
- More detail is in section 2.

**Stage 2: Metrics and units**
- Pick a UPM (1000 or 2048), then decide cap height, x-height, ascender, descender and overshoot before drawing *(anon/secondary)*. — [dnalepoc.com](https://dnalepoc.com/labs/building-a-great-font.html)
- The Google Fonts worked example uses UPM 1000. — [GF guide, Vertical metrics](https://googlefonts.github.io/gf-guide/metrics.html)

**Stage 3: Drawing (outline quality)**
- Put nodes on extrema, i.e. horizontal or vertical tangents. Exceptions are corners and inflection points (e.g. the spine of an s). Keep the point count as small as possible. — [Ohno Type, "Drawing Vectors for Type & Lettering"](https://ohnotype.co/blog/drawing-vectors)
- A circle's handle length is about 55–56%. In type design most handles fall "from just under 60% to something above 70%". Balanced handles ("Tunnification") avoid a "hang-through" effect when interpolating between different handle distributions. Avoid inflections where you can, because they cause kinks in interpolation. Avoid extremum points that would create shallow curves only a few units deep. Stem hints need extremum points. — [Glyphs, "Drawing good paths"](https://glyphsapp.com/learn/drawing-good-paths)
- FontLab's rules: no kinks (a corner node where a smooth node belongs). Shallow curves, rounded serif tips and shallow tails do not need extrema, because adding them can break PS→TT conversion and interpolation. FontLab will not add extremes if a handle is within 1° of horizontal or vertical, so avoid "almost at extremes". — [FontLab, Rules for Vector Exports](https://help.fontlab.com/fontlab/8/tutorials/calfonts/1.%20Drawing/01a%20Rules%20for%20Vector%20Exports/)
- Note: the brief asked for Ohno's "Drawing Curves"; the Ohno page found is "Drawing Vectors for Type & Lettering".

**Stage 4: Spacing.** Spacing happens alongside drawing, before kerning. See section 3.

**Stage 5: First master, then the other masters and interpolation.** See section 4.
- A retail foundry workflow: "getting the design right and taking the time to make the first two masters… then production, creating all the glyphs and weights according to the first base master… followed by kerning and final production". Marketing images for retailers come before launch. — [Barbot Bernardo, Joana Correia interview (2024)](https://barbotbernardo.com/journal/interview-with-joana-correia-part-2)

**Stage 6: Expanding the character set**
- Build accented letters from components (base + mark), placed by anchors, so a change to e propagates to é è ê ë. — [fonteditors.com *(anon/secondary)*](https://fonteditors.com/how-to-make-a-font/)
- Glyphs auto-aligns components. Composites inherit the base glyph's spacing. Figures do not auto-align by default, so proportional and tabular sets can be made together. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- Google Fonts glyph-set tiers:
  - **GF Latin Kernel** is ASCII, English only.
  - **GF Latin Core** is the minimum for any Latin family, covering about 200 languages.
  - **GF Latin Plus** adds numerators/denominators, inferiors/superiors, extra math, currency, arrows and bullets.
  - **Latin Vietnamese** is an add-on to Core.
  - [GF guide, Requirements](https://googlefonts.github.io/gf-guide/requirements.html)
- Underware Latin Plus has 446 characters and supports over 200 Latin languages. — [Underware](https://underware.nl/latin_plus/info/)

**Stage 7: Kerning.** Kerning comes late. See section 3.

**Stage 8: OpenType features.** See section 5.

**Stage 9: Vertical metrics, naming and style linking**
- Vertical metrics are covered in section 7.
- Naming: name ID 1 (family) and ID 2 (subfamily) form a style-linking group of at most four fonts (RIBBI). Extended families use ID 16 (Typographic Family) and ID 17 (Typographic Subfamily). Name ID 5 must contain "Version x.y". — [Microsoft OpenType spec, name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name)
- Google Fonts publishes a per-style table of ID1/ID2/ID16/ID17, usWeightClass (100–900), fsSelection bits (bit 0 italic, bit 5 bold, bit 6 regular) and head.macStyle for 18 styles. — [GF guide, Static fonts](https://googlefonts.github.io/gf-guide/statics.html)
- Glyphs' recommended style linking:
  - Bold is the Bold of Regular.
  - Italic is the Italic of Regular.
  - Bold Italic is Bold+Italic of Regular.
  - Every other italic is the Italic of its upright.
  - Every other upright is left blank.
  - [Glyphs, Naming](https://glyphsapp.com/learn/naming)

**Stage 10: Build/compile**
- fontmake uses glyphsLib (.glyphs→UFO), ufo2ft and fontTools. — [GF guide, Build](https://googlefonts.github.io/gf-guide/build.html)
- `gftools builder` wraps fontmake plus post-processing. From `.glyphs`/`.ufo`/`.designspace` (or a `config.yaml`) it outputs static OTF, TTF, WOFF2 and variable TTF, and builds STAT from the GF Axis Registry. — [GF guide, Build](https://googlefonts.github.io/gf-guide/build.html)
- fontc is a Rust compiler meant to replace fontmake, for speed and as part of Google Fonts' move off Python/C++. Google Fonts is "moving towards using fontc exclusively for all Google Fonts builds". There is a Glyphs fontc-export-plugin, and parity is tracked by `fontc_crater`. — [googlefonts/fontc](https://github.com/googlefonts/fontc)

**Stage 11: Hinting.** See section 6.

**Stage 12: QA**
- **Fontspector** is Google Fonts' primary QA tool, a Rust port of Fontbakery.
  - Levels: ERROR, FATAL, FAIL, WARN, SKIP, INFO, PASS.
  - Profiles: `opentype`, `universal` (which includes opentype) and `googlefonts` (which includes universal).
  - Reports in Markdown, HTML or JSON. A browser/WASM version exists.
  - [GF guide, QA](https://googlefonts.github.io/gf-guide/qa.html)
- More fontspector profiles: `iso15008` (in-car displays) and `fontwerk` are built in. Microsoft and Adobe profiles load as runtime plugins. Custom TOML profiles are possible, e.g. `fontbureau.toml`. — [fontspector USING.md](https://github.com/fonttools/fontspector/blob/main/USING.md)
- Fontbakery "will continue to exist, but the tool will no longer be updated". Fontspector checks whole families "in a matter of seconds", where Fontbakery could take minutes per font (Fontwerk, Oct 2025). — [Fontwerk](https://fontwerk.com/en/text/fontspector)
- **Diffenator3** compares old and new font versions across tables, glyphs, kerning and rendered words. **diff3proof** produces HTML browser proofs. **`gftools qa`** wraps fontspector, diffenator3, diff3proof and an interpolation checker that outputs a PDF. — [GF guide, QA](https://googlefonts.github.io/gf-guide/qa.html)

**Stage 13: Delivery**
- Klim: desktop OTF, variable fonts as TTF, web WOFF2, app TTF. — [Klim FAQ](https://klim.co.nz/faqs/)
- Sharp Type: desktop OTF and TTF, app TTF/OTF, web WOFF and WOFF2, variable TTF. — [Sharp Type FAQ](https://www.sharptype.co/faq)
- Google Fonts onboards only `.ttf` (TrueType-flavoured). Upstream repos may also hold OTF (CFF) and WOFF2. — [GF guide, Statics](https://googlefonts.github.io/gf-guide/statics.html)
- Variable font filenames follow `FamilyName[axis1,axis2].ttf`. Registered axes go in alphabetical order with wght last. Custom (capitalised) axes go first. Italics ship as `FamilyName-Italic[...].ttf`. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- Fonts are software. Monotype's engineering team takes over after design sign-off. In Crossgrove's words, "Missing the tiniest of technical details can mean all the descenders get clipped, or the Bold doesn't show up… or the font just doesn't appear in font menus". — [Monotype, Crossgrove](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)

**Tool landscape, late 2026**
- **Glyphs 4** was released 27 July 2026 ([announcement](https://glyphsapp.com/news/glyphs-4-create-love-the-process)). Build 4.2 (4206) is dated 2026-11-26 ([changelog](https://updates.glyphsapp.com/Glyphs4.2-4206.html)). New features:
  - star nodes (non-destructive G2 smoothness, including at curve-to-line joins)
  - pen points on stroked open paths
  - interpolation sliders inside Edit view
  - "axis particles", which generate the master grid (e.g. Narrow/Wide × Light/Heavy)
  - the Slanter filter for obliques with contrast and shape correction (it needs stems set in Font Info)
  - a Text Preview window with OpenType feature toggles
  - a `.glyphsicons` format for icon sets
- **FontLab 9** was announced 5 Nov 2026 ([blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)). New features:
  - Stem tool
  - Sigma (non-straight interpolation)
  - bracket layers
  - optical oblique
  - "neural" Auto Space and Auto Kern
  - a Superkerning panel
  - Aidus, an LLM assistant with MCP support
  - open/export of Glyphs 4 and `.glyphspackage`
  - import of what FontLab calls "Open Font Format 2026" data: cubic `glyf` outlines, `VARC` variable components and `avar` v2 mappings. Export of these is not yet supported ([FontLab 9 interchange docs](https://help.fontlab.com/fontlab/9/articles/interchange-and-legacy-formats/)).
- **FontLab interchange notes:** UFO 3 is the broader interchange model compared with UFO 2. A `.designspace` without its referenced UFOs "is not a complete handoff". UFO and `.glyphs` exchange is not lossless relative to native VFC/VFJ. — [FontLab 9 interchange docs](https://help.fontlab.com/fontlab/9/articles/interchange-and-legacy-formats/)
- **Fontra** (browser-based) makes `.fontra` the default new-font format as of 2026.3.5. Version 2026.3.0 added HarfBuzz shaping via harfbuzzjs and a "shaper font" compiled on the fly in WASM from `fontc` code. It also emulates `kern`/`mark`/`mkmk`/`curs` live and checks feature code for errors as you type. — [Fontra changelog](https://fontra.xyz/changelog.html)
- **RoboFont** builds variable fonts from `.designspace` + UFOs with the Batch extension. Helper tools are DesignSpaceEditor, fontTools designspaceLib and Prepolator for compatibility. — [RoboFont, Creating variable fonts](https://robofont.com/documentation/tutorials/creating-variable-fonts/)

### Inferences
- **Pipeline order.** Model the pipeline as a DAG with explicit back-edges: drawing↔spacing, spacing↔kerning, masters↔compatibility. Every source treats these loops as normal (Kobayashi, Famira, Glyphs). Gates should be able to send work back upstream, not only forward.
- **Formats to support.** A realistic agent pipeline should read and write UFO 3 + `.designspace` (the open interchange) and `.glyphs`/`.glyphspackage` (the dominant commercial format, now v4). It should compile with fontmake or fontc via gftools builder and run fontspector + diffenator3 as automated gates.
- **Dashboard lanes.** Natural lanes are Brief → Control set → Metrics → Drawing → Spacing → Masters/Interpolation → Charset → Kerning → Features → Vertical metrics/Naming → Build → Hinting → QA → Delivery. Each lane's status can come from machine-checkable artefacts: glyph coverage against a GF glyphset, compatibility status, fontspector FAIL/WARN counts, kerning pair counts.
- **AI is already in the editors.** FontLab 9's LLM assistant, MCP support and "neural" spacing/kerning mean incumbents ship AI assistance. An agentic lab competes with them or plugs into them, not with a blank market.

### Gaps
- No primary source gave a single authoritative, foundry-wide canonical stage list. The order above is synthesised from multiple practitioners and tool docs.
- Delivery packaging details were not researched: license files, specimen PDFs, versioning conventions beyond name ID 5, webfont subsetting policies.
- No documentation was found for "Open Font Format 2026" beyond FontLab's description. Its relation to ISO/IEC 14496-22 editions or OpenType 1.9.x was not verified.
- RoboFont's current major version and 2026 changes were not checked.

---

## 2. Which glyphs are drawn first and why, and what are the standard design parameters?

### Takeaway
The control set is n, o (lowercase) and H, O (capitals), usually inside a test word (adhesion, hamburgefontsiv, videospan). n carries stem weight, x-height, arch and serif treatment. o carries stress, contrast and round-stroke weight. H and O do the same for caps. Lowercase derivation is well documented: n → h m u r i l; o → c e; n+o → b d p q. Capital derivation (H → straight-stem caps such as E F L I T; O → round caps such as C G Q D) is widely implied but not spelled out in the sources found. The parameters are optical, not fixed: overshoot, thinner horizontals and heavier rounds. Published numbers vary (overshoot "6–20 units", "~3%", "4–7%"), so they are starting points, not rules.

### Cited Findings

**Control characters and derivation**
- n and o "assign the x-height, stroke thickness, and basic proportions of the lowercase". Letters "b/d/g/h/k/l/m/n/p/q/r/u take direct cues from the n and o". Capital H and O "inform the whole group of B/D/E/F/H/J/L/M/N/P/R/T/U". Complicated letters such as s/S come next. Mark Bloom's usual starting set is "Hamburgefonstiv". — [TYPE01, Mark Bloom (2021)](https://type-01.com/5-important-tips-about-type-design-from-mark-bloom/)
- "the h, m and u from the n; the b, d, p and q from n and o together; the c and e from the o" *(anon/secondary)*. — [fonteditors.com](https://fonteditors.com/how-to-make-a-font/)
- After n and o, Design With FontForge suggests these additions and why:
  - **a**: anticipates the terminals of s
  - **d**: tells you about b, p, q
  - **e**: frequent, and the base for c
  - **h**: adds an ascender
  - **i**: tells you about j
  - **s**: hard, so start it early; its terminals inform a, c, f, j, y
  - **v**: informs y, w
  - [Design With FontForge](https://yellowxz.gitbooks.io/designwithfontforge/content/en-US/Creating_Your_Types_Dna.html)
- One practitioner's first set is "i n l h m o I H O", followed by either the distinctive letters (a c e g s) or the bowl letters (b d p q) *(older, 2016)*. — [TypeDrawers](https://typedrawers.com/discussion/1532/which-letters-to-design-first-to-base-others-off-of-it)
- An ex-H&FJ designer starts with "HODBS for the uppercase, and the word adhesion for the lowercase". HOD was used at Hoefler & Frere-Jones *(older, 2016)*. — [Aoife Mooney, Making BioRhyme](http://aoifemooney.github.io/makingbiorhyme/articles/04-Defining-DNA)
- Avoid redundancy in early sketches: with n you don't need m, and b/d/p/q repeat each other. Postpone the double-storey g ("a magical time-eating monster"). — [TYPE01, Ovezea](https://type-01.com/5-top-tips-for-optimising-the-typeface-design-workflow/)
- Libertinus (open-source serif) design guidelines:
  - n defines the serifs, the stem width (79 units lowercase, 85 uppercase), spacing, weight, the x-height (429) and overshoot (~10 units).
  - Letters derived from n: m r h i j l u.
  - o defines stress and min/max round stroke (35/86 units).
  - Letters derived from o: e c and the round parts of b d p q g.
  - "Derived does not simply mean 'copy and paste'."
  - [Libertinus Design Guidelines](https://tug.ctan.org/fonts/libertinus-fonts/documentation/Design-Guidelines.md)
- Uppercase and lowercase can be broken into modular elements:
  - Uppercase: upright stroke, full-height curve, semi-height curve, full and semi diagonals.
  - Lowercase: x-height stem, ascender stem, descender stem, bowl, arch.
  - Shapes are then optically fine-tuned, since pure modularity hurts differentiation.
  - [Mooney](http://aoifemooney.github.io/makingbiorhyme/articles/04-Defining-DNA)

**Overshoot (sources conflict; report as ranges)**
- O overshoots cap height or x-height (or undershoots the baseline) by about 3%. Triangular shapes such as A overshoot by about 5%. The figures come from Peter Karow, *Digital Formats for Typefaces*, p. 26. Overshoot shrinks as point size grows. — [Design With FontForge (PDF)](http://designwithfontforge.com/ebook/design-with-fontforge_en-US.pdf)
- FontLab gives "A typical overshoot is anywhere between 6 and 20" units. Its rules:
  1. Bigger round shapes get larger absolute overshoot (e.g. O 14 vs o 12).
  2. Wider shapes get more, condensed shapes less.
  3. Letters with stems get less.
  4. Open shapes (C) get less than closed ones (O).
  5. For digital text fonts, make all overshoots *exactly* identical, because "even an error of 0.03 units can cause a rounding error for hinting".
  - [FontLab, Setting Your Letter Heights](https://help.fontlab.com/fontlab/8/tutorials/calfonts/3.%20Fitting%20and%20Spacing/03a%20Setting%20Your%20Letter%20Heights/)
- Gunnlaugur Briem: in Times Roman "the letter o is 4% higher than the letter x"; in Courier and Helvetica, 7%. *(My reading, not Briem's wording: this is the o-vs-x height difference, which probably combines top and bottom overshoot, so it is not comparable to per-side figures.)* — [FontLab, Briem, Optical illusions](https://help.fontlab.com/fontlab/8/tutorials/briem/2-0-basics/briem-2-06-illusion/)
- Pointed shapes need more overshoot than round ones. Slow, squarish curves need less than fully round ones. — [Tobias Frere-Jones via Slate (2015)](https://slate.com/human-interest/2015/04/tobias-frere-jones-explains-the-optical-illusion-that-tricks-our-brains-into-perceiving-typeface-letters-are-of-equal-height.html)
- The often-quoted "1–3% of cap/x-height" comes from Wikipedia, relayed second-hand by a blog *(anon/secondary)*. — [Moc Mallen blog](https://www.mocmallen.com/blog/optical-versus-mathematical)
- In one measurement of Liberation Sans, o reaches 1102 against an x-height of 1082: about 20 units, or ~1.8% of x-height *(anon/secondary; measured from the font file)*. — [dnalepoc.com](https://dnalepoc.com/labs/building-a-great-font.html)

**Stem relationships (horizontal vs vertical; round vs straight)**
- "In Helvetica Bold, the stem is 20% wider than the horizontals". The best proportion varies by design. — [FontLab, Briem](https://help.fontlab.com/fontlab/8/tutorials/briem/2-0-basics/briem-2-06-illusion/)
- An unattributed tutorial PDF gives worked numbers:
  - In a low-contrast neo-grotesque, reduce the horizontal by 5–20%. Example: vertical stem 90 → H crossbar 85.
  - Round vertical stems are bolder than straight ones. Example: O stem 96 vs H stem 90.
  - Horizontal/vertical ratios should stay constant across the font.
  - [*Design Fonts From The Blaze!* (PDF on are.na, anon)](https://attachments.are.na/24276767/2b335e51a894fb3360dbe58f1a68d423.pdf?1697878201=)
- A bold o thickens mainly on the outside and partly on the inside, while the hairline "nearly stays the same". The letter gets wider and its counter shrinks. — [Libertinus guidelines](https://tug.ctan.org/fonts/libertinus-fonts/documentation/Design-Guidelines.md)

**Proportions (measured examples, not standards)**
- Measured x-height/em: sans faces (Liberation Sans, FreeSans) ≈ 52–53%; serifs (Liberation Serif, Caladea, FreeSerif) ≈ 45–47%; x/cap 68–80%. Regular sans stems ≈ 17–19% of x-height; Liberation Sans Bold/Regular stem ratio 1.54× *(anon/secondary; small sample of metric-compatible open fonts)*. — [dnalepoc.com](https://dnalepoc.com/labs/building-a-great-font.html)
- x-height "usually ranges somewhere between 60 to 75%" of cap height *(anon)*. — [*Design Fonts From The Blaze!*](https://attachments.are.na/24276767/2b335e51a894fb3360dbe58f1a68d423.pdf?1697878201=)

**Aperture and ink traps**
- Wider apertures help tell a from o and e at small sizes. Humanist sans faces open them; neo-grotesques close them *(anon/secondary)*. — [dnalepoc.com](https://dnalepoc.com/labs/building-a-great-font.html)
- Ink traps can be beautiful in light weights and hard to carry into bold weights, so test them across the design space early. — [TYPE01, Ovezea](https://type-01.com/5-top-tips-for-optimising-the-typeface-design-workflow/)
- FontLab 9 adds "variation-compatible ink traps" as a tool feature. — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)

### Inferences
- **Control-set stage.** An agentic "control set" stage should produce n o H O plus a test word (adhesion / hamburgefontsiv) and gate on test strings (nnn, noon, HHH, HOOH). Downstream glyphs are then generated by derivation rules: copy n → h m u r with edits, o → c e, n+o → b d p q. Each derived glyph keeps a back-reference so a change to n can trigger regeneration or review.
- **Parameter storage.** Store design parameters as named per-master values (stem V/H, round stem, overshoot per zone, x-height, cap height, ascender, descender). The Glyphs Slanter already needs "one vertical and one horizontal stem" in Font Info ([Glyphs 4](https://glyphsapp.com/news/glyphs-4-create-love-the-process)), and hinting depends on them too.
- **Overshoot check.** Following FontLab's rule 5, a cheap automated QA check is that every glyph in the same zone has an identical overshoot value per master.

### Gaps
- No primary quantitative source was found for ink-trap sizing or aperture metrics.
- The capital derivation order (H→I E F L T; O→C G Q D) is widely practised, but these notes only support it indirectly (Bloom's H-group, Mooney's HODBS, Libertinus). No source spells out a full capital derivation tree.
- The x-height and stem ratios come from one anonymous analysis of a few open fonts. A broader survey (e.g. measuring a corpus with fontTools) would be needed before treating them as norms.
- Karow's original text was not consulted directly. The 3%/5% figures are quoted by the FontForge book.

---

## 3. Spacing and kerning methods

### Takeaway
Spacing comes before kerning. Sidebearings are set from the standards: n and o for lowercase, H and O for caps, following Walter Tracy's *Letters of Credit* method. Every other letter is then spaced against them with strings (nnxnn / ooxoo / HHxHH / OOxOO) and linked with metrics keys. Automated aids work from area (HT Letterspacer), from designer-set model pairs (Kern On) or, newest, "neural" auto-space/kern (FontLab 9). Kerning uses left/right groups plus sparse exceptions. Glyphs suggests 500–1500 pairs for a Latin-only font; one commercial UI family reported 1,167 hand-picked pairs. Overkerning is avoided: no more than about 40% of a glyph's width.

### Cited Findings

**Walter Tracy's method (Letters of Credit, pp. 72–73)**
- **Letter groups.** Straight uprights: BDEFHIJKLMNPRU / bdhijklmnpqru. Rounds: CDGOPQ / bcdeopq. Triangular: AVWXY / vwxy. Odd: STZ / afgstz. Fitting is "best done when the letters have been sketched but before they are 'finished'". — [Letters of Credit, scan spread 38 (Art. Lebedev; book pp. 72–73)](https://bibliotekus.artlebedev.ru/books/letters-of-credit/38/)
- **H.**
  1. Start with half the distance between H's stems on each side.
  2. For normal-weight text faces, reduce the side spaces until they look equal to the interior space (the crossbar "acts as a ligament").
  3. Sans-serif H side spaces must be narrower than serif ones.
  4. Test with four copies, HHHH.
  - [LoC scan spread 38](https://bibliotekus.artlebedev.ru/books/letters-of-credit/38/)
- **O.** Place it in HHOHH and adjust, subtracting H's share. Then test HHOOHH, which may also revise H. — [LoC scan spread 38](https://bibliotekus.artlebedev.ru/books/letters-of-credit/38/)
- **n.** Give the left side half the width between the uprights and the right side "slightly less… because the arched corner seems to add to the space", e.g. 10 vs 9 or slightly more (the scan's OCR is garbled here). Test with nnnn. — [LoC scan spread 39](https://bibliotekus.artlebedev.ru/books/letters-of-credit/39/)
- **o.** Test with "nnonn nnonon nnoonn". In sans-serifs this often shows the n is fitted too tightly. — [LoC scan spread 39](https://bibliotekus.artlebedev.ru/books/letters-of-credit/39/)
- **Rule.** "the space between letters should never be greater than the space inside n or m". — [LoC scan spread 39](https://bibliotekus.artlebedev.ru/books/letters-of-credit/39/)
- **Italics.** Italics use the same four standards. Measure at the vertical centre of the letters. — [LoC scan spread 39](https://bibliotekus.artlebedev.ru/books/letters-of-credit/39/)
- **Legend for the per-letter tables.**
  - Caps: a = same as H; b = slightly less than a; c = about half of a; d = minimum space; e = same as O.
  - Lowercase: a = left side of n; b = right side of n; c = slightly more than left of n; d = minimum; e = same as o; f = slightly less than o.
  - Some letters "must be spaced visually, between standards".
  - [Vargas, Reading MA essay (2007), summarising Tracy](https://typeculture.com/wp-content/uploads/2016/02/tc_article_49.pdf)
  - The per-letter assignments are garbled in the OCR available, so only the legend is reported here.
- **Starting values from Karen Cheng's summary of Tracy.** H sidebearing = 25–50% of the width between stems. O sidebearings slightly less than H's. n left sidebearing = 25–50% of the n counter, right side slightly less. o sidebearings smaller than n's. — [Karen Cheng, *Designing Type* (scanned excerpt)](https://design.media-university.de/Cologne/F5_Typo/Designing_Type_Karen_Cheng.pdf)
- **Practice.** Space a letter between H and O pairs, e.g. `HHAHHAOOAOOAHH` and `nnannaooaooann`. — [Society of Fonts, Spacing part 2 *(older, 2018)*](https://www.societyoffonts.com/2018/09/26/spacing-a-font-part-2/)
- **Alternative sequences.** `HHHOOHHH`, `nnnoonnn ooonnooo`, `nnnannn / oooaooo`. — [MyFonts, How to space a typeface](https://www.myfonts.com/a/font/content/how-to-space-a-typeface/)

**Glyphs practice: numbers and metrics keys**
- Start with `noononno`. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- o: equal sidebearings, starting at about one third of its counter width. Go a bit looser for small sizes, a bit tighter for display; looser for flat bowls, tighter for very round ones. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- n: about 1.5× the o's sidebearings, excluding serifs, and nudged right because of the shoulder. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- Space at the intended reading size, using the Preview pane; zooming in makes spacing too tight. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- **Metrics keys.** A sidebearing can reference another glyph or use arithmetic, e.g. `=n`, `=o`, `=|n` (mirrored), `=n+10`, `=o*1.2`. `==` limits the key to one master. Out-of-sync keys show in red, and Update Metrics syncs them. — [Glyphs Handbook, Spacing](https://handbook.glyphsapp.com/spacing/)
- **Typical key mapping.**
  - `=o`: LSB of c d e g q; RSB of b p.
  - `=n`: LSB of b h i k l m p r; RSB of a h m.
  - [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)
- **No kerning yet.** "Try to get as far as possible without kerning", or the kerning has to be redone when spacing changes. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)

**HT Letterspacer (area-based, Huerta Tipográfica)**
- It sets widths and sidebearings from the white area in the glyph box. It does not kern. It stores three parameters per master as custom parameters (`paramArea`, `paramDepth`, `paramOver`):
  - **paramArea**: area between lowercase letters inside the x-height, in hundreds of units. A text font at 1000 UPM "typically uses a value between 200 and 400".
  - **paramDepth**: how far into open counters the measurement reaches, as % of x-height. Typically 10–25.
  - **paramOver**: vertical overshoot of the measurement zone, as % of x-height.
  - **paramFreq** (optional): sampling step, default 5 units.
  - [HT Letterspacer site](https://letterspacer.htfonts.com/)
- Per-category rules (script/category/subcategory/case/name filter/glyph list) scale Area and Depth, e.g. 125% means 25% looser. A rule can set a Reference glyph for the measuring zone (e.g. H for caps), restrict which side it writes (LSB/RSB) and lock Fixed width for tabular figures. — [HTLetterspacer GitHub](https://github.com/huertatipografica/HTLetterspacer)

**Kern On (model-based)**
- Kern On is not fully automatic. The designer sets **model pairs**, "usually… 30–100 models per font (per master)", including zero-value models. Kern On autokerns **Auto** pairs from them. **Independent** pairs are kept untouched. Its core idea is that kerning is "the removal of inconsistencies". — [Kern On manual](https://kern-on.com/manual/)

**FontLab 9.** Auto Space and Auto Kern now use "new neural algorithms". There is also a Superkerning panel and one set of kerning classes for all masters. — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)

**Kerning: groups, exceptions, budgets**
- **Groups.** Each glyph has one left and one right kerning group (e.g. æ: left group a, right group e). The right group of the first glyph pairs with the left group of the second. — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning); [Glyphs Handbook](https://handbook.glyphsapp.com/en/Glyphs%20Handbook.pdf)
- **Exceptions.** Group-to-glyph, glyph-to-group and glyph-to-glyph. Exceptions are typically capitals followed by accented lowercase (e.g. Yö). — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning)
- **Order of work.** lc–lc, UC–lc, UC–UC, punctuation around letters and around figures, punctuation–punctuation. — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning)
- **Discipline.** Keep an unkerned reference pair (nn, HH). Do not kern tabular figures. — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning)
- **Rules of thumb.** "space as precisely as possible, but kern only roughly". Many pairs under 10 units means the spacing needs revisiting. Never kern more than ~40% of a glyph's width, or "T.T" ends up tighter than "TT". — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning)
- **Budget.** "A Latin-only font should have between 500 and 1500 pairs, not more". Cyrillic typically needs much less. This tutorial was first published in 2013; compare with Seifert's stricter 2026 figure below. — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning)
- **GPOS overflow** (64 KB subtable limits): reduce pairs and exceptions, or enable `Use Extension Kerning` (GPOS lookup type 9). — [Glyphs, Kerning](https://glyphsapp.com/learn/kerning); [Glyphs Handbook](https://handbook.glyphsapp.com/en/Glyphs%20Handbook.pdf)
- Georg Seifert on the Glyphs forum (Nov 2026): "A font with 123 glyphs should never have more than 250 pairs, usually less". Kern only "(vertically) unsystematic shapes (e.g. T+o)"; "H is almost never kerned". — [Glyphs forum, Georg Seifert](https://forum.glyphsapp.com/t/need-good-tutorial-to-understand-kerning-groups-and-kerning-pairs/37633)
- TT Interphases (TypeType) used "unified" kerning, one set of pairs and classes for all styles, tuned to the three extreme masters: "1167 unique manually selected pairs" *(older, 2019)*. — [TypeType](https://typetype.org/blog/creation-of-tt-interphases/)
- **Kerning strings** (Famira):
  - every lowercase between every lowercase (`aaabacad…`, then `babbbcbd…`)
  - the same for caps
  - figures with currency, punctuation and math (`11213141…1$1£1€1#1.1,1:1-1+1÷1=1…`)
  - capitalised words (`Aardvark Ablution Acrimonious…`)
  - [Hannes Famira (2024)](https://famira.com/article/letterproef)
- Akira Kobayashi spends "almost the same amount of time" on spacing/kerning as on glyph design *(older, 2015)*. — [Smashing Magazine](https://www.smashingmagazine.com/2015/04/interview-with-akira-kobayashi/)

### Inferences
- **Spacing agent.** Implement Tracy as the deterministic baseline:
  1. Compute n and o (and H, O) counters.
  2. Seed sidebearings: o ≈ ⅓ of its counter; n ≈ 1.5 × o, right side < left.
  3. Assign each glyph side to a Tracy class (straight / round / diagonal-minimum / visual).
  4. Express the result as metrics keys.
  - HT Letterspacer's area/depth/overshoot model is an open, parameterised alternative or check. The designer adjusts on the dashboard with string previews.
- **Kerning gates.** A kerning agent should work group-first and emit exceptions only for collisions. It can enforce hard gates: |kern| ≤ 40% of glyph width; pair count within budget (e.g. 500–1500 for Latin); no kerning on tabular glyphs; GPOS builds without overflow.
- **Kern On as interaction model.** The designer sets 30–100 model pairs and the system propagates them. This fits a human-in-the-loop dashboard well.

### Gaps
- **Miguel Sousa / Adobe spacing method.** Not found. In these sources Sousa appears only as the author of the adhesiontext generator and of a PostScript-hinting talk (Robothon 2012), not as the author of a spacing method.
- **Tracy's per-letter table.** The full assignment for each glyph (e.g. "B: a | e") could not be extracted reliably from the OCR.
- **Flattened pairs.** No source gave typical *flattened* (class-expanded) pair counts for professional fonts.
- **Neural auto-spacing.** FontLab 9's algorithm is not documented beyond marketing copy.

---

## 4. Interpolation: sources, masters, compatibility, axes, avar, STAT

### Takeaway
Multi-style families are drawn as compatible masters: same contours, node counts and types, order, start points, directions, anchors and components. They live in `.glyphs`/`.glyphspackage` or UFO 3 + `.designspace`. The designspace maps user values (wght 100–900, wdth %) to the designer's internal coordinates through axis maps. That mapping compiles to `avar`, which also shapes the interpolation pace. Every variable font also needs `fvar` and a `STAT` table that matches it. Registered axes are wght, wdth, opsz, ital and slnt. Google Fonts adds rules: wght must include 400, no `ital` as a variation axis (two files or `slnt` instead), and fixed named instances.

### Cited Findings

**Compatibility rules**
- Interpolation works on "the x and y coordinates of each and every node, handle, component, and anchor". All masters need the same number of paths, nodes, handles, anchors and components, in the same order, and the same set of anchors. The most common faults are a wrong start point and wrong path direction. — [Glyphs, Multiple Masters part 2](https://glyphsapp.com/learn/multiple-masters-part-2-keeping-your-outlines-compatible)
- **Correct Path Direction** (Cmd-Shift-R) fixes direction, normalises start nodes ("usually… the leftmost node at the bottom") and reorders shapes from bottom-left to top-right. It can run on all masters at once. — [Glyphs Handbook, Outline Compatibility](https://handbook.glyphsapp.com/interpolation/outline-compatibility/)
- **Master Compatibility view** colours segments green (OK), yellow (compatible but an angle differs by >20° between masters, so a node may be missing) or red (incompatible). Exporting instances or variable fonts is impossible while any glyph is incompatible. — [Glyphs Handbook, Outline Compatibility](https://handbook.glyphsapp.com/interpolation/outline-compatibility/)
- **RoboFont's checklist:** the same number of contours, contour order, number of points per contour, starting points and contour directions. RoboFont separates "compatible" from "functioning": a wrong start point or direction is compatible but does not work. — [RoboFont, Preparing for Interpolation](https://robofont.com/documentation/topics/preparing-for-interpolation/)
- Older tools interpolated a line against a curve by assuming the off-curve points sat on the on-curves. "In variable fonts this is not possible". — [RoboFont, Creating variable fonts](https://robofont.com/documentation/tutorials/creating-variable-fonts/)
- "Compatibility is not correct correspondence". Equal counts can still join an outer contour to a counter. FontLab 9's **Matchmaker** shows green/yellow/red status. FontAudit's "Kink in variation" flags smooth joins that turn into corners between masters and has no automatic fix. — [FontLab 9, Interpolation and Compatibility](https://help.fontlab.com/fontlab/9/articles/interpolation-and-compatibility/); [FontLab 9, Diagnosing](https://help.fontlab.com/fontlab/9/articles/previewing-diagnosing-and-fixing-interpo/)
- FontLab "Match Masters" can sort contours, relocate start points and reconcile directions. It "cannot infer that an absent bowl… should be designed a particular way". — [FontLab 9, Making Masters Compatible](https://help.fontlab.com/fontlab/9/articles/making-masters-compatible/)
- In Glyphs, inflections and uneven handle distributions between masters cause kinks and "hang-through". — [Glyphs, Drawing good paths](https://glyphsapp.com/learn/drawing-good-paths)

**Designspace**
- A `.designspace` defines named axes with ranges, sources at locations, named instances and substitution rules. Example: MutatorSans has 4 sources on 2 axes (width, weight), 1 rule (folding the serifs of I at narrow widths) and 1 instance. It deliberately has no Regular source. Tools: DesignSpaceEditor, fontTools `designspaceLib`, Batch, Prepolator. — [RoboFont, Creating variable fonts](https://robofont.com/documentation/tutorials/creating-variable-fonts/)
- **Axis mapping, user → design.** Example: Light 300→30, Regular 400→40, Bold 700→70, written as `<axis tag="wght" … ><map input="300" output="30"/>…`. In Glyphs this is set with the `Axis Mapping` parameter (preferred by GF tools) or `Axis Location`. Since Glyphs 3.2, internal coordinates are treated as design values (output) and external ones as user values (input), so older mappings may need reversing. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **Font origin.** A variable font really has a single master, the "font origin" or default. Other "masters" are deltas. The origin is what non-VF environments display, and GF names the font after it (e.g. "Thin" if the origin is Thin). — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **Master setup in practice (TypeType).**
  1. The extreme styles (Thin, Black) were drawn by a three-person group (two designers plus a technical manager), alongside the basic family.
  2. With three key masters done, two engineers refined six intermediate styles.
  3. Italics/obliques came next.
  4. Kerning, OT features and line spacing ran in parallel.
  - *(older, 2019)* — [TypeType, TT Interphases](https://typetype.org/blog/creation-of-tt-interphases/)
- **Glyphs 4 additions.** "Axis particles" generate the master grid. Interpolation sliders preview instances inside Edit view. — [Glyphs 4](https://glyphsapp.com/news/glyphs-4-create-love-the-process)

**Registered axes (Microsoft OpenType spec)**
- Registered tags: `ital`, `opsz`, `slnt`, `wdth`, `wght`. Foundry-defined tags are allowed. Fonts may support a narrower range than the registered valid range. — [OT Axis Tag Registry](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxisreg); [fvar](https://learn.microsoft.com/en-us/typography/opentype/spec/fvar)
- **`wght`:** valid range 1–1000, comparable to usWeightClass/CSS font-weight. 400 is *required* as Regular. In a variable font, OS/2.usWeightClass must match the default `wght` value in `fvar`. — [OT spec, wght](https://learn.microsoft.com/en-us/typography/opentype/otspec190/dvaraxistag_wght)
- **`ital`:** 0–1, where 0 = Roman (required for Regular) and 1 = italic. It is distinct from `slnt`, and fonts "should rarely use both". — [OT spec, ital](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_ital)
- **`opsz`:** values strictly > 0, in typographic points. A value of 10–16 is recommended for Regular text. Applications may select it automatically. — [OT spec, opsz](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_opsz)
- **`wdth`:** values must be strictly > 0, read as a percentage of the designer's "normal width". 100 is *required* as Regular. In a variable font, OS/2.usWidthClass must correspond to the default `wdth` (map the % to classes 1–9, then round and clamp). Applications may adjust `wdth` automatically to fit text. — [OT spec, wdth](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wdth)
- **`slnt`:** values must be > −90 and < +90, in degrees counter-clockwise, so a right-leaning oblique has a *negative* value (same convention as `post.italicAngle`). 0 is *required* as Regular. In a variable font, `post.italicAngle` must match the default `slnt`. It is distinct from `ital`; rarely use both. — [OT spec, slnt](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_slnt)
- **`wdth` named positions per GF** (relaying the MS spec): UltraCondensed 50, ExtraCondensed 62.5, Condensed 75, SemiCondensed 87.5, Normal 100, SemiExpanded 112.5, Expanded 125, ExtraExpanded 150, UltraExpanded 200. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **`wght` named positions per GF:** Thin 100 … Black 900, ExtraBlack 1000. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **GF `opsz` registry range:** 5–1200. Named sizes such as "Display" are not allowed. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)

**fvar / avar / STAT**
- All variable fonts must include `fvar` and `STAT`. Every `fvar` axis and named instance needs matching STAT axis records and axis values. — [OT spec, fvar](https://learn.microsoft.com/en-us/typography/opentype/spec/fvar)
- **`avar` (v1)** changes the default normalisation, which maps min/default/max to −1/0/1, using per-axis segment maps.
  - Each map must include −1→−1, 0→0 and 1→1.
  - fromCoordinate values must increase.
  - toCoordinate values must not decrease (no retrograde).
  - [OT spec, avar](https://learn.microsoft.com/en-us/typography/opentype/spec/avar)
- **GF on `avar`.** It sets the interpolation "pace" and allows non-linear instances (e.g. a Medium at design 45 instead of 50 gives `<mapping from="0.3333" to="0.1667"/>`). Optical weight differs more between Thin and Medium than between Medium and Black. GF recommends `avar` for weight axes. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **GF STAT conventions.**
  - wght and ital axes go last.
  - Use Format 3 axis values with LinkedValue (Regular 400 → linked 700). Format 2 (ranges) is not recommended.
  - Use the Elidable flag (2) on defaults.
  - Generate with `gftools gen-stat` or the builder.
  - The guide's remark that in 2021 only MS Office for Mac used STAT is dated.
  - [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **GF VF policy.**
  - New families' wght range must include 400.
  - GF does not support `ital` as a variation axis. Ship Roman plus Italic VFs (style-linked via STAT `ital` and name ID 25) or retag as `slnt`.
  - fvar named instances are limited to Thin…Black (+ Italic).
  - Unsupported custom axes must be stripped with `fonttools varLib.instancer`.
  - [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)

### Inferences
- **Compatibility as a hard gate.** Run it on every save: counts, order, start point, direction, anchors, components. Also run a soft "correspondence" check (crossed relation lines, angle deltas >20°, kinks in intermediates), which the dashboard can show as a heatmap per glyph per master.
- **Separate source of truth.** Keep design coordinates (e.g. stem width in units) apart from user coordinates (100–900) and generate `avar` from the mapping. The dashboard should show both and the resulting pace curve.
- **STAT is generated.** Treat STAT as a build artefact derived from the designspace plus an axis registry (gftools gen-stat style), not as hand-edited data.

### Gaps
- **avar version 2.** Only FontLab 9 mentions it, as an import-only "OFF 2026" feature. Its specification status, renderer support and toolchain support (fontTools/fontc) were not researched.
- **`.designspace` format version 5.** Details (discrete axes, variable-font elements, labels) were not consulted in the fontTools docs.
- **Superpolator / Erik van Blokland.** No primary sources on designspace history or theory were fetched. GF links Superpolator's design-space article but it was not read.

---

## 5. OpenType features commonly expected

### Takeaway
A professional Latin text font typically ships these, generated mostly from glyph-name suffixes in Glyphs:
- `ccmp`, `locl`
- figures: `frac`/`numr`/`dnom`, `sups`/`subs`/`sinf`, `ordn`, `lnum`/`onum`/`pnum`/`tnum`, `zero`
- `case`, `smcp`/`c2sc` (if small caps exist)
- `liga`/`dlig`, `calt`, `ss01–ss20`/`cv01–cv99`, `salt`
- positioning: `kern`, `mark`, `mkmk`

The usual `locl` cases are Romanian/Moldovan (ş→ș), Turkish-group dotted i (TRK, AZE, CRT, KAZ, TAT), Catalan punt volat (CAT), Dutch IJ (NLD) and Polish kreska (PLK). Feature order matters: localisation and figure/case substitutions run before ligatures, and positioning runs last.

### Cited Findings
- The registered feature list includes calt, case, ccmp, cv01–cv99, c2sc, dlig, dnom, frac, kern, liga, lnum, locl, mark, mkmk, numr, onum, ordn, pnum, smcp, ss01–ss20, subs, sups, tnum, zero. — [OT spec, Registered features](https://learn.microsoft.com/en-us/typography/opentype/spec/featurelist)
- **Shaping order for standard scripts:** ccmp → liga → clig → dist → kern → mark → mkmk. dist, mark and mkmk are "required", meaning applications cannot suppress them. — [Microsoft, Developing OT fonts for standard scripts](https://learn.microsoft.com/en-us/typography/script-development/standard)
- **A practitioner's feature-code order:**
  1. locl
  2. frac/numr/dnom
  3. sups/subs
  4. lnum/onum/pnum/tnum
  5. ordn
  6. smcp/c2sc
  7. case
  8. alternates (cswh, titl, salt, ss01…)
  9. liga/dlig
  10. aalt
  11. cpsp
  - Order everything so later code need not undo earlier substitutions. — [brew/opentype-feature-intro (GitHub)](https://github.com/brew/opentype-feature-intro)
- **Glyphs auto-generates features from suffixes:**
  - `.sc`/`.smcp`/`.c2sc` → smcp/c2sc
  - `.tf` `.tosf` `.osf` `.lf` → tnum/onum/pnum/lnum
  - `.case` → case
  - `.numr`/`.dnom` + fraction → frac
  - `.sups`, `.subs`/`.sinf`/"inferior"
  - ordn is built when figures + numero + ordfeminine/ordmasculine exist
  - `f_f_i`, `fi`, `fl`… → liga (others → dlig)
  - `.ss01–.ss20` (nameable), `.cv01–.cv99`; salt duplicates ss01 for Adobe Illustrator/Photoshop
  - `.loclXXX` → locl
  - mark/mkmk come from anchors (`top` / `_top`) and are computed at export
  - ccmp swaps in dotless i/j before top marks
  - [Glyphs Handbook, Automatic Feature Generation](https://handbook.glyphsapp.com/automatic-feature-generation/)
- **Romanian/Moldovan.** Draw S/s/T/t with comma below at U+0218–U+021B. Glyphs adds a `locl` for ROM and MOL mapping legacy cedilla code points (U+015E/F, U+0162/3) to the comma forms. — [Glyphs, Localize: Romanian](https://glyphsapp.com/learn/localize-your-font-romanian-and-moldovan)
- **Turkish group.**
  - Needs `idotless`, `dotaccentcomb` and `idotaccent`.
  - `locl` swaps i→idotaccent for TRK, KAZ, TAT, CRT and AZE, so smcp/case keep the dot (`idotaccent.sc`).
  - f_i ligatures must not blur the i/ı distinction.
  - [Glyphs, Localize: Turkish](https://glyphsapp.com/learn/localize-your-font-turkish); [localfonts.eu](https://localfonts.eu/typography-basics/fonts-the-importance-of-localisation/local-features/turkish-feature-locl/)
  - `locl` must come before `liga`. [localfonts.eu](https://localfonts.eu/typography-basics/fonts-the-importance-of-localisation/local-features/turkish-feature-locl/)
- **Catalan punt volat.** Make `periodcentered.loclCAT` (+ `.case` and `.sc`) spaced to centre between l·l / L·L. Do not kern them. Contextual `locl` (or language-agnostic `calt`) handles `sub l periodcentered' l by periodcentered.loclCAT`. Alternatively use legacy Ldot/ldot. Kerning is off by default in MS Word, so the spacing solution is more robust. — [Glyphs, Localize: Catalan](https://glyphsapp.com/learn/localize-your-font-catalan-punt-volat)
- **Dutch IJ.** Use `locl` substitutions for Ĳ/ĳ and the acute forms (Iacute_J / iacute_j). Be careful: spelling habits vary (rules date from 1995), and ij is two separate letters in some words, e.g. "minijurk" and "Beijing". — [TypeDrawers, Language-specific considerations](https://typedrawers.com/discussion/4657/language-specific-considerations-best-practices)
- **Polish and others.** Polish kreska forms are named e.g. `Sacute.loclPLK`, and suffixes combine (`sacute.loclPLK.smcp`). Bulgarian and Serbian Cyrillic forms are also delivered via locl. — [High-Logic FontCreator, Localized forms (2026)](https://www.high-logic.com/font-editor/fontcreator/tutorials/language-specific-latin-support)
- **Google Fonts.**
  - Default ASCII figures should be proportional, with `tnum` provided.
  - The GF API cannot serve discretionary features (smcp, ss##), so these ship as sibling families (e.g. `CormorantSC`).
  - Stylistic sets must be named to match the sibling family; GF points to the Glyphs Stylistic Sets tutorial for how to name them.
  - [GF guide, Requirements](https://googlefonts.github.io/gf-guide/requirements.html)
- In Adobe fonts, № and ordinal glyphs were "generally present only in Pro fonts" *(older, 2005)*. — [Adobe OpenType User Guide](https://blog.typekit.com/wp-content/uploads/2005/10/otguide.pdf)

### Inferences
- **Charset doubles as feature plan.** Because Glyphs/fontmake derive most features from glyph-name suffixes, an agent can plan features by planning the glyph set with correct suffixes. Writing feature code by hand is then mostly limited to `calt`, contextual locl and special cases. The dashboard can show a features × glyph-coverage matrix.

### Gaps
- **Spanish-specific `locl`.** No source covers it, so it is unknown whether Spanish needs any `locl`. Its likely needs (¡ ¿, ª º via `ordn`, `case` punctuation) were not checked against a source.
- **A canonical "expected features" checklist.** No foundry or Google source publishes a definitive minimum list for retail fonts. The list above is assembled from the registry, Glyphs automation and GF requirements.
- **calt usage patterns** (e.g. arrows, case-sensitive contextuals) were not researched in depth.

---

## 6. Hinting today

### Takeaway
macOS ignores TrueType hints ("Apple's renderer"; iOS was not specifically sourced). Windows (DirectWrite, and GDI in some apps such as Excel) still applies them. Hinting matters mainly for Windows on low-to-mid-DPI screens (96–150 dpi) at text sizes. Current practice is y-direction autohinting with ttfautohint for static TTFs, or VTT (its autohinter plus manual edits) for variable fonts and premium work. Display and script fonts usually ship unhinted, with a `gasp` table set to smoothing. Experts disagree on how much hinting still matters. Big foundries and Microsoft still do manual or semi-manual hinting for key fonts.

### Cited Findings
- **TypeDrawers thread, April 2024:**
  - **Thomas Phinney:** manual TT hinting is mostly unnecessary. Almost all of Microsoft's new Aptos family has no glyph-level manual hinting, except the Narrow styles, which are Excel's default, because Excel still uses GDI.
  - **John Hudson:** "We mostly do autohinting these days". y-direction alignment and interpolation can be automated reliably. VTT is used semi-automatically when specific sizes or environments need deltas.
  - **Mike Duggan:** hinting is "Still necessary for devices with 96–120–150 dpi".
  - **Aaron Bell** ranks the options: "Manually corrected hinting > No hinting (GASP set to full blur) > Autohinting > Bad hinting". Autohinting outside Latin is mostly unusable.
  - **Jens Kutilek:** manual hinting for all TrueType fonts he delivers, with custom functions (e.g. a constant x-height at small sizes, overshoot thresholds). "on macOS the hinting is ignored anyway".
  - [TypeDrawers, "manual hinting necessary?"](https://typedrawers.com/discussion/5050/manual-hintig-necessary)
- **Glyphs on what hinting is.**
  - Hinting "does not preserve your shapes, it distorts them" to the pixel grid. It can matter "up to and beyond a size of 80 pixels".
  - It only makes sense for small-size text designs. Display, script, grunge and icon fonts are better unhinted.
  - It needs extremum points and consistent heights, overshoots and stems.
  - ttfautohint is not compatible with Glyphs' variable-font export.
  - Manual TT hints are ignored when Autohint is on.
  - Test on Windows, because macOS largely ignores embedded hints.
  - [Glyphs, TrueType autohinting](https://glyphsapp.com/learn/hinting-truetype-autohinting)
- **Google Fonts, static fonts.** Hint with the latest ttfautohint. If Windows results are poor, release unhinted with `gasp` "grayscale / symmetric smoothing" (0x000A) across all PPEM. Run `gftools fix-hinting` or `gftools fix-nonhinting` afterwards. fontmake does not support manual Glyphs hinting; use VTT and patch the VTT program in via gftools builder (e.g. Montserrat). — [GF guide, Statics](https://googlefonts.github.io/gf-guide/statics.html)
- **Google Fonts, variable fonts.** For upgrades, "If `ttfautohint-vf` produces bad results, we can release the family unhinted". **Conflict:** Glyphs and Behdad Esfahbod (below) say ttfautohint does not support variable fonts. GF's `ttfautohint-vf` reference points to a separate variant, whose status was not verified. — [GF guide, Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- **Toolchain status (2024).** For CFF, psautohint has been deprecated in favour of `otfautohint` (part of AFDKO). For TrueType, ttfautohint "has not been updated to support variable fonts. Auto-hinting variable fonts across the designspace is a Hard Problem". — [Behdad Esfahbod, State of Text Rendering 2024](https://behdad.org/doc/text2024/)
- **VTT for variable fonts (Google guide).**
  - VTT supports variable fonts and has a built-in DirectWrite rasteriser.
  - DirectWrite subpixel positioning means "Hinting is no longer needed to control the font's spacing".
  - y-direction anti-aliasing blurs horizontals at small sizes, and hinting reduces that blur.
  - Recommended `gasp` (Open Sans VF): below 9 ppem, hinting off with symmetric smoothing; at 9 ppem and above, hinting on with symmetric smoothing.
  - [GF, How to hint variable fonts with VTT](https://googlefonts.github.io/how-to-hint-variable-fonts/)
- **FontLab blog (2026).**
  - Apple's renderer has ignored TrueType hints since OS X. Windows DirectWrite reads and applies them.
  - Google Fonts adopted ttfautohint in 2012. It supports 22 scripts and adds hints in one direction only. (The blog's "y-axis — the vertical stems" wording is self-contradictory; Hudson's "y-direction alignment" is the accurate description.)
  - [FontLab blog, Four-stack of screen rendering](https://blog.fontlab.com/2026/02/17/the-four-stack-of-screen-rendering/)
- ttfautohint "fonts look best with DirectWrite ClearType enabled" (the default since Windows 7). — [ttfautohint](https://freetype.org/ttfautohint/)
- Google's glossary: including hinting "is generally recommended; however, because of the ubiquity of hi-res displays, it's less of a concern today". — [Google Fonts Knowledge, Hinting](https://fonts.google.com/knowledge/glossary/hinting)
- **TypeType's production practice.** VTT plus an in-house script that transfers hints between adjacent weights, with errors in 10–30% of cases fixed by hand. This was "almost 5 times" faster. A dedicated hinting specialist was on the team *(older, 2019)*. — [TypeType](https://typetype.org/blog/creation-of-tt-interphases/)

### Inferences
- **Default hinting policy for an agentic pipeline:**
  - static TTF text fonts: ttfautohint, then a Windows render check
  - display/script fonts: unhinted + `gasp` 0x000A
  - variable fonts: either unhinted + smoothing gasp, or a VTT step flagged as "specialist/manual"
  - CFF OTF: otfautohint
- **Proof generation.** Hinting can't be judged on macOS, so the dashboard needs Windows/DirectWrite renders (e.g. screenshots from a Windows VM or browser farm) at 9–20 ppem as proof artefacts.

### Gaps
- **Android/FreeType and iOS.** No source was found on whether Android applies TrueType hints in 2026, and none explicitly confirms iOS behaviour. iOS ignoring hints is assumed from Apple's shared rendering stack, not verified.
- **ttfautohint-vf.** Its status and maturity were not verified.
- **Quantitative data.** No source quantified the share of Windows users on ≤150 dpi screens in 2025–2026.

---

## 7. Vertical metrics (hhea / typo / win) and avoiding clipping

### Takeaway
The current Google Fonts strategy is the de facto reference:
- turn on `USE_TYPO_METRICS` (fsSelection bit 7)
- make typo and hhea identical, with lineGap = 0
- typo/hhea ascender ≥ the tallest Ắ (U+1EAE) in the family
- descender chosen so caps sit centred in the line
- winAscent/winDescent = family yMax / |yMin|, so nothing clips on Windows
- identical values in every master and style, never changed after release
- total line height about 120–130% of UPM

### Cited Findings
- **Google Fonts requirements:**
  - Identical metrics across the family.
  - Set all of typo, hhea and win. The guide maps them to Glyphs (`typoAscender`, `hheaAscender`, `winAscent`…), FontLab and UFO3 (`openTypeOS2TypoAscender`, `openTypeHheaAscender`, `openTypeOS2WinAscent`…).
  - Enable `Use_Typo_Metrics`, which is fsSelection bit 7: `<fsSelection value="00000000 10000000"/>`. It makes Microsoft apps use typo instead of win, so win can be set freely against clipping.
  - winAscent/winDescent = the family's tallest yMax and deepest yMin.
  - hhea = typo.
  - LineGap = 0, because desktop apps add it above the line, browsers split it, and Windows ignores it without the flag.
  - Centre caps: `typoAscender − capHeight = |typoDescender|`.
  - typo/hhea ascender = the tallest `Abreveacute U+1EAE`, using the Black master if needed. `Agrave U+00C0` is the minimum, because some Mac apps such as TextEdit use it for the first-line height.
  - The sum of metrics should be 20–30% greater than UPM, to match InDesign's 120% auto-leading. Example: UPM 1000, ascender 900, descender −300 = 1200.
  - Metrics must not change after onboarding, to avoid regressions.
  - [GF guide, Vertical metrics](https://googlefonts.github.io/gf-guide/metrics.html)
- **GF worked example.** UPM 1000, Ắ yMax 1015, deepest a–z −210 (g Bold), cap height 700, family yMax 1116, yMin −260.
  - Result: typo/hhea ascender 1015, descender −315, lineGap 0; winAscent 1116, winDescent 315. Expected total "around 130% of UPM".
  - **Inconsistency:** the rule says winDescent = |yMin|, which would be 260, but the example uses 315 (matching typoDescender). 315 still covers |−260|, so nothing clips, but it does not follow the stated rule literally.
  - **Tension in the guide:** "20–30% greater than UPM" vs "expected… around 130%" are close but not identical targets.
  - [GF guide, Vertical metrics](https://googlefonts.github.io/gf-guide/metrics.html)
- **CJK variant.** typo ascender = ideoEmBoxTop + (10–20% of em)/2, e.g. 940/−180 at 1000 UPM. hhea = typo, win = bbox, bit 7 set, and BASE plus vhea/vmtx required. — [GF guide, Vertical metrics](https://googlefonts.github.io/gf-guide/metrics.html)
- **Superseded GF guidance (older):** ascender = `(UPM*1.2 − CapsHeight)/2 + CapsHeight`. — [gf-docs VerticalMetrics (old)](http://googlefonts.github.io/gf-docs/VerticalMetrics/)
- **Superseded Latin/CJK proposal (older):** hhea ascender ~1.16×UPM, win = hhea, and "Do not set" bit 7. — [gf-docs issue #86](https://github.com/googlefonts/gf-docs/issues/86)
- **Practitioner explanation.** Setting fsSelection bit 7 "tells browsers on Windows to use the values in OS/2 typo rather than OS/2 win". — [Max Kohler (2022)](https://www.maxkohler.com/posts/2022-02-19-fixing-vertical-metrics/)
- **Why it matters.** Mistakes here cause "all the descenders get clipped". — [Monotype, Crossgrove](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)

### Inferences
- **Deterministic metrics step.** An agent can compute every value from the glyph bounding boxes across all masters:
  - ascender = max(yMax of Ắ, or the planned Vietnamese height)
  - descender = max(|deepest descender|, the cap-centring value)
  - win = family bbox
  - bit 7 on, lineGap 0
  - Write the same values to all masters.
- **Release gates.** Typo == hhea; lineGap == 0; win covers the bbox; values identical across styles; total within 120–130% of UPM.

### Gaps
- **Non-Google strategies.** Commercial foundries' own policies (e.g. those that differ from GF, or legacy Adobe practice of typo = em-box) were not documented in these sources.
- **Clipping tests.** No source was found on testing clipping per app (Word/GDI vs browsers) in 2026.

---

## 8. Proofing practices

### Takeaway
Proofing runs throughout, not only at the end. Three proof types recur:
1. every glyph large enough to mark up
2. spacing strings (each glyph between n/o and H/O controls)
3. text at real sizes in real languages (paragraphs, headlines, multiple point sizes, i.e. waterfalls)

Proofs are often printed and marked up, then re-checked on screen (browser proofs, Windows renders) and diffed against earlier versions. Kerning gets exhaustive pair matrices plus words. Generated, structured proof text has replaced pangrams and lorem ipsum. Current tools are DrawBot, Wordsiv, adhesiontext, Just Another Text Generator, diff3proof, Glyphs 4 Text Preview and FontLab 9 Notepad.

### Cited Findings
- **Ohno Type's three proof components:**
  1. every drawn character, large, with room for notes
  2. paragraphs or headlines at intended sizes
  3. spacing strings with each glyph between n/o or H/O
  - Proofs are printed or exported to PDF for markup. "When there is a spacing error on a control character… The whole house must be rebuilt."
  - "Goldilocks": test an idea too far in both directions, e.g. six paragraphs with tracking from 0 to +20.
  - [Ohno, "Proof It!"](https://ohnotype.co/blog/proof-it)
- **Jonathan Hoefler (proofs rewritten in 2015).**
  - Show each letter between flat and round neighbours, e.g. `nnsnonosoo` for s. "nn", "oo" and "nono" act as controls.
  - Show it at word start, at word end and doubled ("schnapps-words", e.g. smuggle).
  - One sentence per letter, in alphabetical order, so letters are easy to find.
  - Add connective words to mimic real text.
  - [Hoefler, How to Proof a Typeface](https://jonathanhoefler.com/articles/how-to-proof-a-typeface)
- **Hannes Famira (2024).**
  - Open with large pages of non-composite glyphs, with UC, lc and figures on separate pages at the same size.
  - Spacing strings at 10, 12, 14 and 16 pt: `ooonoonnonnn`, then `oaobocodoeo…`/`nanbncndnen…`; caps `HHHOHHOOHOOO`, `HAHBHCHDHEH…`.
  - Real-language paragraphs with a line length of about two alphabets. Avoid Latin filler, because Latin's small, vertical-heavy character set "always looks good".
  - Kerning matrices (see section 3).
  - [Famira, The letter proof](https://famira.com/article/letterproef)
- **Leinster Type (2024).** Each letter has a "sentence" showing it next to flats and rounds and at word ends. Usually "three or four passes of a proof" per section. Kerns in words in Glyphs, across all masters at once. — [Leinster Type](https://www.leinstertype.com/articles/design-and-how-to-proof-a-custom-typeface)
- **Printed specimen sheets** with the whole glyph set, set without leading at 72/36/24/12 pt for display faces and 10/8/6 pt for text faces. "Having everything printed… is always good practice". Use adhesiontext and Just Another Foundry's text generator (which can include kerning pairs) instead of pangrams *(older, 2018)*. — [Society of Fonts](https://www.societyoffonts.com/2018/10/03/testing-specimen-sheets-typographic-color/)
- **Prepared proofs per stage:** big shapes for drawing on (even with white-out), spacing strings viewed from a distance, paragraphs at a range of sizes. Make incremental changes so their effects can be traced. adhesiontext builds words from a partial character set *(older, 2016)*. — [Mooney, Proofing & Testing](http://aoifemooney.github.io/makingbiorhyme/articles/08-Proofing-&-Testing)
- **Generated proof content (ATypI talk, José Solé).** Python + DrawBot + Wordsiv filtering millions of corpus words, for Latin and Arabic. Current generative AI "fails to provide accurate and useable results for this purpose". — [ATypI, José Solé](https://atypi.org/presentation/the-proof-is-in-the-pudding-adaptive-content-in-type-proofs/)
- **Context proofs.** Test in print, on posters and on mobile, and switch roles from designer to user. — [TYPE01, Ovezea](https://type-01.com/5-top-tips-for-optimising-the-typeface-design-workflow/)
- **Custom work.** Present in client mock-ups and real settings. — [Monotype, Crossgrove](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)
- **Screen and regression proofs.** `diff3proof` generates real-word HTML proofs for checking several browsers. `diffenator3` compares versions, including rendered words and kerning. — [GF guide, QA](https://googlefonts.github.io/gf-guide/qa.html)
- **In-app proofing (2026).**
  - Glyphs 4 Text Preview: alignment, line height, tracking, colours and OT feature toggles on the live VF or static family. — [Glyphs 4](https://glyphsapp.com/news/glyphs-4-create-love-the-process)
  - FontLab 9 Notepad: multiple sizes, masters and instances, with PDF specimen export. — [FontLab 9 blog](https://blog.fontlab.com/2026/11/05/fontlab-9/)
  - Glyphs Preview pane at reading size, with blur and flip options. — [Glyphs, Spacing](https://glyphsapp.com/learn/spacing)

### Inferences
- **Proof generator agent.** It should output, per build:
  - (a) glyph overview PDF
  - (b) spacing-string PDF (every glyph × {n,o} or {H,O})
  - (c) waterfall + paragraph pages in target languages, from a corpus (Wordsiv-style), restricted to the current charset
  - (d) kerning matrices
  - (e) diffenator3 diff vs the previous build
  - (f) browser/Windows renders
  - The dashboard should support markup/annotation on (a)–(c) that feeds back as tasks.
- **Proof text source.** Given Solé's finding that generative AI fails at producing proof words, generate them from real corpora with constraints, not from an LLM.

### Gaps
- **The term "waterfall".** No source in these notes uses it explicitly. The multi-size settings (72/36/24/12; 10/12/14/16) are the evidence for the practice.
- **Print vs screen weighting.** No quantitative or survey data on how foundries balance print and screen proofing in 2026.
- **Kerning strings.** André Fuchs' strings and other well-known kerning-string sets were not retrieved.

---

## 9. Typical timelines and team roles

### Takeaway
- A simple single-style display face takes about 2–4 months.
- A 3-style Latin text family takes about 3–6 months; more with italics.
- A large multi-weight, multi-width, multi-script family takes 1–3+ years, often stretched by deliberate breaks.
- Each additional complex script costs at least ~4 months for one designer.

Spacing and kerning can take as long as drawing. Roles in larger studios split into art director / lead designer, type designers (sometimes per script), font engineers (production, features, mastering), a hinting specialist, QA/testing and project management. Small foundries combine these roles.

### Cited Findings
- **Monotype (Carl Crossgrove).**
  - "A simple display typeface could go from concept sketches to final in 3 months, but a big complicated family could take years".
  - Designers keep "several projects simmering at the same time", because time away refreshes the eye.
  - Studio peers review the work at several points.
  - The Monotype Studio had about 60 type designers and font engineers. Engineering handles final files after design approval.
  - *(older, 2019)* — [Monotype](https://www.monotype.com/resources/expertise/carl-crossgrove-monotype-studio)
- **Akira Kobayashi.** A single-weight headline font takes "a couple of months". Projects with more than three variations take "six months to one year". If glyph design takes one month, spacing/kerning takes about another month *(older, 2015)*. — [Smashing Magazine](https://www.smashingmagazine.com/2015/04/interview-with-akira-kobayashi/)
- **Jessica McCarty.** Hand-lettered serif/sans: about 4 months concept to release. Calligraphic scripts: 6–12 months. Two or three projects run in parallel *(older, 2019)*. — [Monotype, Jessica McCarty](https://www.monotype.com/resources/articles/behind-the-font-jessica-mccarty-of-magpie-paper-works)
- **type.today survey (2024), "How long does it take to design a typeface of three styles?":**
  - Jakob Runge (TypeMates): "a Latin-only almost finished font within a month… to let ideas grow, a time span of half a year is necessary".
  - Tom Holloway: "Light, Regular, and Bold would take from 3 to 6 months. Include an italics… notably longer".
  - Vera Evstafieva: "at least one month designing each main style, Basic Latin and Cyrillic".
  - [type.today](https://type.today/en/journal/ttquestions_p4)
- **Satya Rajpurohit (MyFonts, April 2015).** 13 staff, mostly type designers, plus an in-house font technician for OpenType. "One script takes one designer at least four months", so ten scripts took ten people in parallel. Kohinoor took him five years working alone *(older, 2015)*. — [MyFonts Creative Characters](https://www.myfonts.com/pages/newsletters-cc-201504)
- **TypeType, TT Interphases.** An 8-person team:
  - head of project
  - project manager
  - art director (author of the study and base font)
  - senior font designer / technical project manager
  - font designers (monospace author, icons author)
  - technical engineer (programmer and hinting specialist)
  - font designer / technical engineer
  - technical engineer / debug tester
  - Stages: research → base family → extreme masters (2 designers + 1 technical manager) → intermediates (2 engineers) → italics/obliques → kerning + OT features + line spacing → hinting (VTT). Written specifications were handed to engineers. It took "more than one calendar year" *(older, 2019)*. — [TypeType](https://typetype.org/blog/creation-of-tt-interphases/)
- **Commercial Type (2015).** Six people: two principals, staff designers, a "technical specialist" and a "director of licensing". The Guardian custom family was "a two year process". — [Type Project interview](https://typeproject.com/en/interviews/interview20150915/)
- **Joana Correia (2024).** Stages: design the first two masters → production of all glyphs and weights ("This stage takes a long time") → kerning → final production → marketing images for retailers. — [Barbot Bernardo](https://barbotbernardo.com/journal/interview-with-joana-correia-part-2)

### Inferences
- **Dashboard role model.** Map the human roles to agent roles:
  - Art Director (brief, approvals)
  - Lead Designer (control set, master design)
  - Production Designer (charset expansion, intermediates)
  - Spacing/Kerning specialist
  - Font Engineer (features, naming, metrics, build)
  - Hinting specialist
  - QA/Proofing
  - Project Manager (schedule)
- **Timeline estimates.** Defaults could be: control set ~2–4 weeks; first master Latin Core ~1–2 months; each extra master or style ~1 month; spacing/kerning ≈ drawing time; hinting and QA as separate tracks. These are inferred from the sources above, not stated by any single one.
- **"Rest" periods.** Breaks are a deliberate quality practice (Crossgrove), which an agentic pipeline could imitate with scheduled fresh-eye review passes.

### Gaps
- **Recent data.** No 2025–2026 foundry-published stage-by-stage durations were found. Most timeline data predates 2020, except type.today (2024) and Correia (2024).
- **Role ratios.** No data on headcount ratios (designers vs engineers) at mid-size foundries today.
- **Cost or effort per glyph.** No industry figures were found for cost or effort per glyph or per master.
