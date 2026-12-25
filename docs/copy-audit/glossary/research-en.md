# English terms: research

What an English-speaking type designer calls each concept in Font Lab, and which names would mislead them. The Spanish labels in «guillemets» are today's interface; they only locate the concept. The terms were not translated from Spanish.

| Concept | Recommended term | Confidence | Main source | Evidence: uses it / uses a rival |
|---|---|---|---|---|
| **Font objects** | | | | |
| Typeface / font / family | Typeface; Font (file); Family | high | [Google Fonts Knowledge][gf-font] | 3 / 1 ("font face", OpenType) |
| Style | **Style** | high | [Monotype terms][mono] | 2 / 2 ("subfamily", "variant") |
| Master vs source | **Master** | high | [OpenType overview][ot-var] | 5 / 3 (contested: "source" in designspace, which uses both words, RoboFont, Fontra) |
| Instance | Instance; Named instance | high | [OpenType overview][ot-var] | 4 / 0 |
| Design axis | Axis (Weight axis) | high | [OpenType overview][ot-var] | 3 / 0 |
| Variable / static font | Variable font; Static font | high | [OpenType overview][ot-var] | 3 / 0 |
| Glyph / character / letter | Glyph (drawn); Character (typed); Letter (friendly) | high | [Google Fonts Knowledge][gf-glyph] | 3 / 0 |
| Alternate | Alternate; Stylistic set | high | [OpenType features][ot-feat-pt] | 3 / 0 |
| Ligature | Ligature | high | [OpenType features][ot-feat-ko] | 3 / 0 |
| Small caps | Small caps | high | [Google Fonts Knowledge][gf-smallcaps] | 2 / 1 ("small capitals") |
| OpenType feature | OpenType feature (Feature) | high | [OpenType table formats][ot-ch2] | 2 / 0 |
| Outline / contour / path | Outline (whole); Contour (one curve) | high | [OpenType TrueType fundamentals][ot-tt] | 4 / 1 ("path", Glyphs) |
| Point / node; handle | **Point**; Skeleton point; Handle | medium-high | [OpenType TrueType fundamentals][ot-tt] | 3 / 2 ("node", Glyphs and FontLab) |
| Extreme point | **Extreme point** (extremes) | medium-high | [RoboFont glyph editor][rf-ge] | 1 / 2 (contested: "extremum", "extrema") |
| Anchor | Anchor | high | [Glyphs handbook][gl] | 2 / 1 ("anchor point") |
| Component | Component; Composite glyph | high | [Glyphs handbook][gl] | 3 / 0 |
| Skeleton / stroke expansion | Skeleton; Stroke; Expand stroke | high | [FontLab 9 manual][f9-skel] | 4 / 1 ("path" with a "stroke", Glyphs handbook) |
| **Anatomy and proportions** | | | | |
| Knob «Peso (asta)» | **Stem thickness**; keep Weight for the axis | high against "Weight"; medium on the wording | [Glyphs tutorial][gl-var] | 1 / 2 (contested: "stem width", Glyphs and FontLab) |
| Stroke contrast | Contrast | high | [Google Fonts Knowledge][gf-contrast] | 2 / 0 |
| Stress; knob «Eje de modulación» | **Stress angle** (Stress) | high | [Monotype terms][mono] | 3 / 2 ("axis", Google and Monotype) |
| Group «Remates» | **Terminals & serifs** | high | [Monotype terms][mono] | 2 keep them apart / 1 merges them (Google) |
| Bowl / counter / aperture | Bowl; Counter; Aperture | high | [Google Fonts Knowledge][gf-counter] | 2 / 0 |
| Overshoot | Overshoot | high | [Google Fonts Knowledge][gf-overshoot] | 4 / 0 |
| Knob «Compensación de curvas» | **Curve thickness** | medium | no primary source found | 0 / 0 |
| Vertical measures | x-height; Cap height; Ascender; Descender; Baseline | high | [Google Fonts Knowledge][gf-xheight] | 2 / 0 |
| Width / proportion | Width; Proportions (group) | high | [OpenType Width axis][ot-wdth] | 2 / 1 (other sense: advance, Monotype) |
| Slant / italic angle / oblique | **Slant** (knob); Oblique (style); Italic angle (metadata) | high | [OpenType Slant axis][ot-slnt] | 2 / 2 ("slanting", "Italic Angle") |
| Group «Color» | **Stroke**; never "Color" alone | high against "Color"; medium-high on "Stroke" | [Google Fonts Knowledge][gf-color] | 0 use "Stroke" as a heading / 1 uses "color" for darkness, 2 editors use it for hue |
| **Spacing** | | | | |
| Advance width | Advance width (Advance) | high | [OpenType hmtx][ot-hmtx] | 2 / 1 ("width", RoboFont) |
| Sidebearing | **Sidebearing** (LSB, RSB) | high | [Glyphs handbook][gl] | 2 / 2 ("side bearing", "margin") |
| Spacing / tracking | Spacing (built in); Tracking (sample text) | high | [Google Fonts Knowledge][gf-spacing] | 2 / 1 ("letter spacing") |
| Kerning / pair / class | Kerning; Kerning pair; **Kerning class** | high; medium for class | [Google Fonts Knowledge][gf-kerning] | class 4 / 4 (tied: "group" in Glyphs, RoboFont, UFO; Google uses both) |
| Mode «Ritmo» | **Spacing & Kerning** (Spacing) | high | [Glyphs handbook][gl] | 1 / 3 (other names); 0 call it "Rhythm" |
| **Workflow** | | | | |
| Modes «Glifos» and «Glifo» | **Font overview**; **Glyph editor** | high that they must differ | [RoboFont manual][rf-fo] | 2 / 3 (View, Window pairs); 0 use singular against plural |
| Tester / preview / proof / specimen / waterfall | Tester; Preview; Proof; Waterfall | high, except Tester | [RoboFont, Proof glyphs][rf-proof] | Tester 1; Preview 2; Proof 2; Waterfall 2 / 0 |
| Mode «Release» | **Export**; Compile (step); Release (finished set) | medium-high | [FontLab 9 manual][f9-export] | 2 / 3 (contested: "generate", "build"); 0 use "release" as the command |
| QA checks | Checks; **File checks** (section 7) | high | [Font Bakery][fb] | 1 / 0 |
| Proposal | **Proposal**; Accept, Reject | medium-high | [GitHub Docs][gh] | 1 / 1 ("suggestion", Google Docs) |
| History / revision / version | **History; Revision**; Version only for the font | medium-high | [OpenType name table (the collision)][ot-name] | 0 / 2 (contested: "version history") |
| Undo | Undo, Redo | high | [Glyphs handbook][gl] | 2 / 0 |
| Trash | Trash (US English) | high | [Apple Mac User Guide][apple-us] | 2 / 1 ("Recycle Bin"); both of the 2 say "Bin" in the UK |
| Template / starting point / preset | Template; "Start from…"; Preset (saved values); Blank typeface | medium-high | [Prototypo API][pt-api] | 2 / 0; "starting point" is a contour term |
| **Product-specific** | | | | |
| Panel «ADN» | **Parameters** (Design parameters) | high | [Metaflop Modulator][mf] | 2 / 1 ("design axes"); 0 label it "DNA" |
| Skin | Skin | medium-high | [FontLab 8 manual][fl-05] | 1 / 0 |
| Library | Hide it; if needed, Skeleton set | low on the noun | no primary source found | 0 / 0 |
| Species | Hide it: "Letters from"; if needed, Generator | low on the noun | no primary source found | 0 / 0 |
| Finish | **Finish** | medium-high | [Apple Motion guide][motion-finish] | 2 / 2 (contested: "material", Illustrator and Motion) |
| «Criadero» | **Evolve**; generation, parent, variant | medium | [Foundry][foundry] | 2 / 3 (contested: both houses also say "breed"; one says "regenerate") |
| Mode «Variaciones» | **Explore**; variants | high on the collision; medium on the word | [FontLab 9 manual][f9-prev] | 0 / 1 ("Variations" means axis sliders) |
| Workspace «Composición» | **Lettering**; Piece | high | [Type Network][tn] | 4 / 0; 0 use "composition" |
| «Motor» / «Fuente real» | **Live preview** / **Compiled font** | medium-high; high for "compiled" | [FontLab 8 manual][fl-08] | 1 for live preview, 2 for compile / 0 |
| **Second batch** | | | | |
| Upright and italic pair | Upright; Italic | high | [OpenType name table][ot-name] | 3 / 2 ("roman", always beside "upright") |
| Position in the design space | Axis name and value (**Weight 400**); position | high for the label; medium for the noun | [OpenType overview][ot-var] | 2 / 4 (contested: "location" in Fontra, FontLab, designspace; "coordinates" in Glyphs) |
| Stroke thickness of a piece | **Stroke thickness** | medium-high | [FontLab 9 manual][f9-skel] | 2 / 2 (contested: "stroke weight", "stroke width") |
| Thinning at joins | **Join thickness** | high on direction; medium on "join" | [Design with FontForge][dwff-gloss] | join 1 / 2 (contested: "joint"); 0 use the full label |
| Knob, parameter, setting, control | **Parameter**; Slider for the widget | high | [Metaflop Modulator][mf] | 2 / 0; 1 style guide restricts the word |
| Grades of hand drawing | **Parametric; Retouched; Custom skeleton; Custom outline** | medium | no primary source found for the scale | 0 / 3 ("individualize", "override" in two) |
| Guide | **Placeholder; Background** | high against "Guide"; medium on "Placeholder" | [Glyphs handbook][gl] | Background 1, Placeholder 0 / 1 ("template glyph"); 3 use "guide" for a line |
| Intended use, brief | **Intended use** (Text, Display, Experimental); **Brief** | high | [Fonts.com][fontology-d] | 1 / 0; Display 2, Text 1 against Body 1 |
| Seed, another draw | Seed; **Randomize** | high; medium-high | [Astute Graphics][astute] | Seed 4 / 0; Randomize 2 / 1 ("reroll") |
| Generation, litter | **Generation**; variants; parents | high | [Foundry][foundry] | 3 / 0; 0 say "litter" |
| Snapshot, A/B | Snapshot; **Compare** | high | [darktable manual][dt-snap] | Snapshot 2 / 0; Compare 3 / 1 ("before/after") |
| Last saved, revert, reset | **Revert to saved; Reset to default** | high | [GIMP manual][gimp-revert] | Revert 3 / 0; Reset for the default 3 / 0 |
| Reference of the notices | **Compared with…**; reference | high against "Baseline"; medium on the noun | [Playwright][playwright] | 1 / 3 (contested: "baseline", "before" in two) |
| Notices of worse and better | **Effects of your changes; Keep it this way** | medium-high | no primary source found | 0 / 0 |
| Drawing proof, observations | **Outline checks** | medium-high | [FontLab 9 manual][f9-audit] | 1 / 1 ("problems", FontForge) |
| Canvas, empty canvas | Canvas; **Artboard; Blank typeface** | high; medium-high | [FontLab 9 manual][f9-gw] | Canvas 2 / 0; Artboard 1; Blank 1 |
| Tracking as a control | Tracking, same unit in both | high | [Google Fonts Knowledge][gf-tracking] | 2 / 1 ("character spacing") |
| Kinds of serif | None; **Slab; Bracketed** | high | [Google Fonts Knowledge][gf-slab] | Slab 1, Bracketed 1 / 0 |
| **Collisions** | | | | |
| Weight (F01) | **Weight only for the axis** | high | [OpenType Weight axis][ot-wght] | 2 / 1 (Google defines it by the stroke) |
| Place of proposals (F02) | **Proposals**, one place; Agents for chat | high for the title | [GitHub Docs][gh] | 1 / 1 ("suggestions"); 0 name it after the author |
| Pieces (F05) | **Lettering** (workspace), **piece** (one work) | high | [Type Network][tn] | piece 1 / 0 |
| Purpose (F06) | **Intended use** and **Brief** | high | [Fonts.com][fontology-d] | 1 / 0 |
| Checks, QA, review, judge, proof (F17) | **Check** and **Proof**; the rest leave the labels | high; medium-high for the scale | [Google Fonts guide][gfg-qa] | Check 2, Proof 1 / 0 |

## How to read this

- **Marks.** `verified`: the words were read on the linked page on 2026-12-24. `recalled`: general knowledge, not checked. Unmarked sentences are reasoning, or observations about the product. Names listed under "Alternatives seen" without a mark were found by a text search of the pages read for this file; the ones that were not found carry `recalled`. This file has 294 claims marked `verified` and 13 marked `recalled`.
- **Evidence.** The number of independent houses, among the pages cited in the entry, that use the recommended term, and the number that use a rival. Pages from one house count once: OpenType with Apple's TrueType manual; UFO with designspace; the FontForge manual with *Design with FontForge*; Monotype with Fonts.com; all Google Fonts pages; all pages about one editor; Metaflop with Metafont, which it drives; the three University of Coimbra pages (Adea, CDV Lab, the ICCC paper). A house that uses both words counts on both sides. This is a small sample chosen by hand, not a survey.
- **Read through a reader service, not directly:** Fonts.com on MyFonts, *Creating Your Type's DNA*, Metapolator, Fonts.com on display type, the CDV Lab, Material Creator and Capture One pages, and the Photoshop and Illustrator help. The Photoshop page is a regional edition whose body is in English. For Illustrator only the title and the help contents list were visible.
- **Google Fonts Knowledge** was read in its public source files, which the links open. The same text is published on the Google Fonts site.
- **Spelling:** US English (color, center). In UK English "typographic colour" and "Bin" change.
- **Words in bold in the table** mark rows where today's name should change, or where at least as many houses use a rival as use the term, or where the split is close.

## 1. Font objects

### Typeface / font / family
- **Concept:** what the designer makes (the design), what the lab exports (files), and the set of related styles.
- **Recommended:** **Typeface** for the design and for the project; **Font** for a compiled file or one style of it; **Family** for the set of styles.
- **Definition:** A typeface is the design, and a font is a file that lets you use it. A family is a group of fonts that share a design and a name.
- **What it is not:** a font is not the drawing you are editing; a family is not a single weight.
- **Alternatives seen:** "font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction. OpenType uses "font face" and "font resource", which are too technical for a label.
- **Forbidden synonyms:** "typography" for a typeface (it is the practice of using type); "font" for the project; "type family" and "font family" side by side.
- **Sources:**
  - [Google Fonts Knowledge, Font][gf-font]: "a typeface is what you see and a font is what you use". `verified`
  - [Monotype terms][mono]: font is "the physical embodiment", typeface "refers to the design". `verified`
  - [RoboFont glossary][rf-gloss]: a font is "the physical embodiment of a typeface for a particular typographic technology". `verified`
  - [OpenType variations overview][ot-var]: a font family is a set of font resources with "a common family name". `verified`
- **Confidence:** high. "Font" remains right in fixed compounds: font editor, variable font, font info.

### Style
- **Concept:** one member of the family, such as Light, Bold or Bold Italic.
- **Recommended:** **Style**.
- **Definition:** One named variant within a family, for example Semibold Italic.
- **What it is not:** a weight (only one property of a style), an instance (a position on the axes, which may be given a style name), or a visual effect.
- **Alternatives seen:** "subfamily" (OpenType name table, technical); "variant" (Prototypo, for a member of the family); "weight" used loosely for any style (Monotype records this usage).
- **Forbidden synonyms:** "variant", "variation", "cut"; "style" for a finish or a skin.
- **Sources:**
  - [Monotype terms][mono]: "Any given variant in a type family; the equivalent of a single font or typeface." `verified`
  - [Google Fonts Knowledge, Style][gf-style]: gives regular, italic, oblique and small caps as styles. `verified`
  - Rival: [OpenType name table][ot-name]: calls the field "Font Subfamily name". `verified`
  - Rival: [Prototypo, breadcrumbs][pt-crumbs]: "Families, variants, and groups". `verified`
- **Confidence:** high.

### Master (vs source)
- **Concept:** a full drawing of the family at one location of the axes; the others are calculated between masters.
- **Recommended:** **Master**. In running text at first use: "master (a drawn extreme of the family)".
- **Definition:** A complete set of glyphs drawn at one point of the design, such as Light or Bold. Styles between masters are calculated from them.
- **What it is not:** an instance, which is calculated; a layer; "the main file".
- **Alternatives seen:** **source** is a real rival, used by the designspace format, RoboFont and Fontra. It is weaker here for three reasons: in this product "source" already says where a lettering piece takes its letters from; "source file" has a second meaning; and the two editors with the fullest manuals read here (Glyphs, FontLab) say master. "Master font" adds nothing.
- **Forbidden synonyms:** "source" (for this), "master font", "extreme" (use it for points), "original".
- **Sources:**
  - [OpenType variations overview][ot-var]: "A set of source font data that includes complete outline data for a particular font face". `verified`
  - [Glyphs handbook][gl]: "A master is a set of specifically designed and configured glyph outlines and metrics." `verified`
  - [FontLab 9, masters][f9-masters]: "A font master coordinates a design across glyphs". `verified`
  - [Google Fonts Knowledge, Masters][gf-masters]: "a complete set of glyphs designed in one particular style within a type family". `verified`
  - Rival: [designspace XML][ds-xml] has a `<sources>` element, though its own comment reads "define masters here". `verified`
  - Rival: [RoboFont, interpolation][rf-interp] speaks of "interpolating the sources". `verified`
  - Rival: [Fontra, designspace panel][fr-ds] lists "Glyph sources" and a "default source". `verified`
- **Confidence:** high for this product; medium as a prediction, since newer tools lean towards "source". The avoidance of the word "master" on social grounds is a reason sometimes given for "source" (`recalled`); no page read here states it.

### Instance
- **Concept:** a named position on the axes (Regular, Semibold), calculated from the masters.
- **Recommended:** **Instance**; **named instance** when the variable font's record is meant.
- **Definition:** A style calculated at one position on the axes. Naming it makes it appear in font menus.
- **What it is not:** a master (drawn); a copy; the value where the preview slider happens to be.
- **Alternatives seen:** Glyphs lists instances under an "Exports" tab; FontLab separates predefined, dynamic and named instances. "Style" is what the end user sees in a menu.
- **Forbidden synonyms:** "variant", "variation", "preset", "interpolated font".
- **Sources:**
  - [OpenType variations overview][ot-var]: "A font face corresponding to a particular position within the variation space". `verified`
  - [Google Fonts Knowledge, Instance][gf-instance]: "a position on a variable font's axes". `verified`
  - [FontLab 9, instances][f9-inst]: a predefined instance is "a saved location with naming and output properties". `verified`
  - [Glyphs handbook][gl]: the Exports tab "contains the static instances and variable fonts". `verified`
- **Confidence:** high. For the unnamed slider position the product calls «Interpolada», "Interpolated" or "Custom position" is enough.

### Design axis
- **Concept:** a dimension the family varies along; today mostly weight.
- **Recommended:** **Axis**; by name, **Weight axis**, **Width axis**.
- **Definition:** A range along which the design changes continuously, such as from Light to Bold.
- **What it is not:** the axis of contrast in an "o" (see Stress).
- **Alternatives seen:** "axis of variation" and "design-variation axis" (OpenType): exact, too long. "Slider" names the control.
- **Forbidden synonyms:** "parameter" (reserve it for the drawing controls), "dimension", "slider".
- **Sources:**
  - [OpenType variations overview][ot-var]: "A designer-determined variable in a font face design". `verified`
  - [Google Fonts Knowledge, Axis in variable fonts][gf-axis-vf]: "a single aspect of a typeface's design that can be altered by the user". `verified`
  - The other meaning: [Google Fonts Knowledge, Axis in type design][gf-axis-td]: has a second entry, where axis is "the direction of the stroke in a letterform". `verified`
  - [Glyphs, variable fonts][gl-var]: "The design space is a coordinate system defined by axes". `verified`
- **Confidence:** high. The two meanings are why no knob may be called just "Axis".

### Variable font / static font
- **Concept:** the two kinds of file the lab compiles: one with the weight axis inside, or one per style.
- **Recommended:** **Variable font** and **Static font**.
- **Definition:** A variable font holds a whole range of styles in one file. A static font holds one style.
- **What it is not:** "variable" does not describe the project; a project with axes can export both.
- **Alternatives seen:** "OpenType Font Variations" (the technology's formal name); "VF" (jargon); "traditional font".
- **Forbidden synonyms:** "dynamic font", "flexible font", "fixed font" (reads as fixed-width), "normal font".
- **Sources:**
  - [OpenType variations overview][ot-var]: a font resource that "supports multiple font faces in a family along designer-defined axes". `verified`
  - [Google Fonts guide, statics][gfg-static]: "'Static' fonts is a way of saying traditional, non-variable fonts." `verified`
  - [Glyphs handbook][gl]: "static instances and variable fonts". `verified`
- **Confidence:** high.

### Glyph / character / letter
- **Concept:** the drawn shape, the abstract sign it stands for, and the everyday word.
- **Recommended:** **Glyph** for what is drawn and listed; **Character** for what is typed or encoded (coverage, missing characters); **Letter** in friendly text and wherever only letters are meant.
- **Definition:** A glyph is one drawing in the font. A character is what you type; it can have several glyphs, and one glyph can stand for several characters.
- **What it is not:** `a.ss01` is a glyph, not a character; "ñ" missing from the font is a missing character.
- **Alternatives seen:** Monotype's list defines "character" broadly and uses it for shapes; common in print writing, wrong in a font editor.
- **Forbidden synonyms:** "symbol", "sign", "character" for a drawing; "typeface" for a set of glyphs (use "glyph set").
- **Sources:**
  - [Google Fonts Knowledge, Glyph][gf-glyph]: "the character is the abstract concept; the glyph is what we use". `verified`
  - [FontForge glossary][ff-gloss]: "A glyph is an image, often associated with one or several characters." `verified`
  - [RoboFont glossary][rf-gloss]: "something you draw in a font editor". `verified`
- **Confidence:** high.

### Alternate
- **Concept:** a second drawing of a letter, added as `a.ss01`.
- **Recommended:** **Alternate** (noun); **Stylistic set** for `ss01` to `ss20`.
- **Definition:** Another drawing of the same character that the user can switch to.
- **What it is not:** a variant from the exploration mode, which changes the whole family.
- **Alternatives seen:** "stylistic alternative" (inside the OpenType text for `salt`); "alternate character/glyph" (Google).
- **Forbidden synonyms:** "alternative" as a noun, "variant", "version of the letter".
- **Sources:**
  - [Google Fonts Knowledge, Alternates][gf-alternates]: "substitute letterforms that supplement the default character set". `verified`
  - [Monotype terms][mono]: "Different shapes (or glyphs for the same character in a typeface". `verified`
  - [OpenType features p to t][ot-feat-pt]: `salt` replaces "the default forms with the stylistic" alternates; `ssXX` are stylistic sets. `verified`
- **Confidence:** high.

### Ligature
- **Concept:** a joined glyph, added as `f_i`.
- **Recommended:** **Ligature**.
- **Definition:** One glyph that replaces two or more characters in a row, such as fi.
- **What it is not:** a kerned pair, or two letters that merely touch.
- **Alternatives seen:** none in use by an editor or spec read here.
- **Forbidden synonyms:** "joined letters", "combined glyph", "composite" (which means built from components).
- **Sources:**
  - [Google Fonts Knowledge, Ligature][gf-ligature]: "a glyph that combines the shapes of certain sequences of characters". `verified`
  - [OpenType features k to o][ot-feat-ko]: `liga` "Replaces a sequence of glyphs with a single glyph". `verified`
  - [FontForge glossary][ff-gloss]: "A single glyph which is composed of two adjacent glyphs." `verified`
- **Confidence:** high.

### Small caps
- **Concept:** small capitals, added as `a.sc`.
- **Recommended:** **Small caps**.
- **Definition:** Capitals drawn small, to sit beside lowercase letters.
- **What it is not:** capitals scaled down by software.
- **Alternatives seen:** "small capitals" (OpenType). Correct, longer, rarer in interfaces.
- **Forbidden synonyms:** "mini caps", "petite caps" (a different, smaller set with its own feature: `recalled`).
- **Sources:**
  - [Google Fonts Knowledge, Small caps][gf-smallcaps]: "small, uppercase letterforms designed to sit alongside lowercase type". `verified`
  - [OpenType features p to t][ot-feat-pt]: `smcp` "turns glyphs for lowercase characters into small capitals". `verified`
  - [Monotype terms][mono]: heads its entry "Small Caps (SC)". `verified`
- **Confidence:** high.

### OpenType feature
- **Concept:** behavior that the glyph names switch on in the exported font.
- **Recommended:** **OpenType feature**; short **Feature** inside a panel headed "OpenType features".
- **Definition:** A typographic behavior built into the font, such as ligatures or small caps, that an app can turn on or off.
- **What it is not:** a feature of the software.
- **Alternatives seen:** "typographic feature", "layout feature" (OpenType).
- **Forbidden synonyms:** bare "Features" in the main navigation; "function", "option", "effect".
- **Sources:**
  - [OpenType common table formats][ot-ch2]: features "represent typographic effects on glyphs". `verified`
  - [Glyphs handbook][gl]: Font Info has a "Features" section with "Editing Feature Code". `verified`
- **Confidence:** high.

### Contour / outline / path
- **Concept:** the closed curves that bound a letter, and the letter's shape as a whole.
- **Recommended:** **Outline** for the whole shape of a glyph; **Contour** for one closed curve of it.
- **Definition:** The outline is the edge of the letter. It is made of contours: an "o" has two.
- **What it is not:** the skeleton, which is the middle of the stroke and not its edge.
- **Alternatives seen:** **path** (Glyphs, for open and closed curves). It is the general vector-drawing word, but OpenType, UFO, RoboFont and FontLab say contour.
- **Forbidden synonyms:** "path" for a contour, "shape", "silhouette", "border".
- **Sources:**
  - [OpenType, TrueType fundamentals][ot-tt]: "A glyph outline consists of a series of contours." `verified`
  - [UFO, GLIF][ufo-glif]: has `outline` and `contour` elements. `verified`
  - [FontLab 9, layers][f9-layers]: "glyph → layer → element → contour → node and handles". `verified`
  - [RoboFont, glyph editor][rf-ge]: a command to "Add extreme points to all contours." `verified`
  - Rival: [Glyphs handbook][gl]: chapters "Drawing Paths" and "Editing Paths". `verified`
- **Confidence:** high.

### Point / node, on-curve and off-curve, handle
- **Concept:** what the designer drags in the glyph editor.
- **Recommended:** **Point** for any point of an outline; **Skeleton point** for the ones on a skeleton, which are another object and move the whole stroke; **Handle** for the off-curve control; "on-curve point" only where the difference matters.
- **Definition:** Points fix the outline. Handles stick out from a point and set how the curve bends.
- **What it is not:** a point size; an anchor.
- **Alternatives seen:** **node** (Glyphs, FontLab: on-curve only); "BCP" (RoboFont glossary, for Bézier control point); "control point", "anchor point" (illustration software).
- **Forbidden synonyms:** "node" and "point" mixed; "anchor point" (collides with anchors); "vertex"; "tangent".
- **Sources:**
  - [Glyphs handbook][gl]: "node to refer to on-curve points, handle for off-curve points, and point as an umbrella word". `verified`
  - [OpenType, TrueType fundamentals][ot-tt]: points "that are on the curve and those that are off the curve". `verified`
  - [UFO, GLIF][ufo-glif]: point types include `offcurve`; `smooth` applies only when "the point is on-curve". `verified`
  - [RoboFont, drawing glyphs][rf-draw]: "move points and fix handles". `verified`
  - Skeleton: [Metapolator][mp]: a stroke "defined by points along a skeleton path". `verified`
  - Rival: [FontLab 9, layers][f9-layers]: "node and handles". `verified`
  - Rival, for a skeleton: [FontLab 9, Designing with skeletons][f9-skel]: "relatively few skeleton nodes". `verified`
- **Confidence:** high for "handle", medium-high for "point" over "node": both are normal, and mixing them is the real error.

### Extreme point
- **Concept:** what the drawing check reports when one is missing.
- **Recommended:** **Extreme point**; plural **extremes**; tooltip "missing extreme".
- **Definition:** A point at the topmost, bottommost, leftmost or rightmost place of a curve.
- **What it is not:** an extreme master.
- **Alternatives seen:** **extremum / extrema** (Glyphs, FontForge). Correct mathematics, harder to read for a first-time user.
- **Forbidden synonyms:** "extremity", "peak", "limit", "extreme" for a master.
- **Sources:**
  - [RoboFont, glyph editor][rf-ge]: "Add extreme points to all contours." `verified`
  - Rival: [Glyphs handbook][gl]: "good practice to have nodes on extremum points". `verified`
  - Rival: [Design with FontForge, glossary][dwff-gloss]: extrema are "the top-most and bottom-most points of the outline", and the left-most and right-most. `verified`
- **Confidence:** medium-high. "Extrema" is more frequent in the pages read; "extreme point" is attested and plainer.

### Anchor
- **Concept:** the attachment place for accents.
- **Recommended:** **Anchor**.
- **Definition:** A named point on a glyph where another glyph attaches, for example where an accent sits on a letter.
- **What it is not:** a point of the outline. Illustration apps call outline points "anchor points".
- **Alternatives seen:** "anchor point" (OpenType GPOS); "attachment point".
- **Forbidden synonyms:** "anchor point", "pin", "hook" (a form of terminal, and a knob of the organic letters).
- **Sources:**
  - [Glyphs handbook][gl]: anchors "primarily serve as a connecting pivot for automatically aligning components". `verified`
  - [UFO, GLIF][ufo-glif]: `anchor` is "A reference position." `verified`
  - Rival: [OpenType GPOS][ot-gpos]: "every mark glyph has an anchor point". `verified`
  - The other meaning: [Illustrator help, contents list][ai-3d]: "Snap glyph to angles, anchor points, or text area". `verified`
- **Confidence:** high.

### Component
- **Concept:** a glyph reused inside another, such as "a" in "á".
- **Recommended:** **Component**; **composite glyph** for the glyph built from components.
- **Definition:** A glyph used inside another glyph. Change the "a" and every accented "a" follows.
- **What it is not:** a contour copied by hand; an interface component.
- **Alternatives seen:** "reference" (FontForge glossary).
- **Forbidden synonyms:** "part", "piece" (a lettering piece), "symbol", "nested glyph".
- **Sources:**
  - [Glyphs handbook][gl]: "Components are glyphs used as shapes inside other glyphs." `verified`
  - [UFO, GLIF][ufo-glif]: "Insert another glyph as part of the outline." `verified`
  - [OpenType, TrueType fundamentals][ot-tt]: "Composite glyphs can be constructed by combining two or more simpler glyphs." `verified`
- **Confidence:** high.

### Skeleton, stroke, stroke expansion
- **Concept:** the line down the middle of each stroke; the engine gives it thickness.
- **Recommended:** **Skeleton** for the line; **Stroke** for the line with thickness; **Expand stroke** for turning it into an outline.
- **Definition:** The skeleton is the path a pen would follow. The parameters give it thickness, and the outline comes from that.
- **What it is not:** the outline; a loose metaphor for the general structure of a family.
- **Alternatives seen:** "centerline" (used by FontLab to explain skeleton); "open path" with a "stroke" (Glyphs handbook); "stroke element" (Metapolator).
- **Forbidden synonyms:** "bones", "spine" (the main curve of the S), "axis", "wireframe" (a display mode in FontLab).
- **Sources:**
  - [FontLab 9, Designing with skeletons][f9-skel]: "the centerline or guiding path of a stroke-built form". `verified`
  - [Metapolator][mp]: a stroke "defined by points along a skeleton path". `verified`
  - [RoboFont, drawing glyphs][rf-draw]: adds a stroke "to a skeleton". `verified`
  - [Glyphs, monoline tutorial][gl-mono]: "those paths are only the 'skeleton' of a monoline font". `verified`
  - [FontForge, Expand Stroke][ff-stroke]: names the command "Expand Stroke". `verified`
  - Rival: [Glyphs handbook, Strokes][gl-strokes]: "Paths can be expanded to a stroke." `verified`
- **Confidence:** high.

## 2. Anatomy and proportions

### Stem, stem thickness, weight
- **Concept:** the vertical main stroke, and the knob «Peso (asta)», which sets its thickness in font units.
- **Recommended:** **Stem** for the part; **Stem thickness** for the knob; **Weight** only for the axis and the names Light to Black.
- **Definition:** Stem thickness is how thick the vertical strokes are, in font units. Weight is how light or heavy the whole style looks.
- **What it is not:** the knob is measured in units (30 to 190); the weight axis has its own scale (Regular is 400). One label for both would put two numbers under one name on one screen.
- **Alternatives seen:** **stem width** is the commoner phrase in Glyphs and FontLab, but it sits badly beside a knob called "Width"; "thickness" alone (Prototypo); "Parametric Thick Stroke" (the `XOPQ` axis); "pen width" (Metaflop); "Weight (stem)", a literal rendering that keeps the ambiguity.
- **Forbidden synonyms:** "Weight" for the knob, "boldness", "stem weight" next to "weight", "shaft", "pole".
- **Sources:**
  - [Monotype terms][mono]: stem is "Any vertical stroke in a character." `verified`
  - [Fonts.com, Anatomy of a character][fontology]: "A straight vertical stroke". `verified`
  - [Glyphs, variable fonts][gl-var]: "Many designers like to use the stem thickness as value for the weight axis". `verified`
  - [Google Fonts Knowledge, Weight][gf-weight]: "the overall thickness of a typeface's stroke in any given font". `verified`
  - [Prototypo API][pt-api]: `thickness` changes "the thickness of the strokes". `verified`
  - Rival: [Glyphs handbook][gl]: "Frequently used stem widths are defined in" Font Info. `verified`
  - Rival: [FontLab 8, test and adjust][fl-08]: "Batch-adjust stem widths in a master." `verified`
- **Confidence:** high that "Weight" is wrong for the knob; medium between "stem thickness" and "stem width".

### Stroke contrast
- **Concept:** the knob «Contraste» in the parameters panel.
- **Recommended:** **Contrast**, under a heading that says "Stroke"; in running text **stroke contrast**.
- **Definition:** The difference between the thick and thin parts of a letter.
- **What it is not:** color contrast on screen.
- **Alternatives seen:** "modulation" (stroke modulation in Glyphs and FontLab): a fine word for the change along one stroke, not for the amount in a typeface.
- **Forbidden synonyms:** "thick/thin ratio", "sharpness", "stress" (that is the angle).
- **Sources:**
  - [Google Fonts Knowledge, Contrast][gf-contrast]: "the difference between the thick and thin parts of a letterform's stroke". `verified`
  - [Metaflop Modulator][mf]: a "contrast" slider in the group "Shape". `verified`
- **Confidence:** high.

### Stress (axis of contrast)
- **Concept:** the angle of the thickest and thinnest places in round letters; the knob «Eje de modulación», −30 to 30 degrees.
- **Recommended:** **Stress angle**; short **Stress**. Hint: "0 = vertical; tilted = like a broad-nib pen".
- **Definition:** The tilt of the thick and thin parts in round letters such as "o".
- **What it is not:** the slant of the letter; a variable font's axis.
- **Alternatives seen:** **axis** (Monotype, Google) is common in writing, but the product shows design axes on the same screen. "Shading" (Briem's glossary, given the same definition as stress) is rare. "Modulation axis" was not found in any page read here.
- **Forbidden synonyms:** "Axis", "modulation axis", "slant", "tilt" alone.
- **Sources:**
  - [Fonts.com, Anatomy of a character][fontology]: "The direction of thickening in a curved stroke." `verified`
  - [Monotype terms][mono]: stress includes "the position or angle of this thickening in relationship to the vertical axis". `verified`
  - [Google Fonts Knowledge, Contrast][gf-contrast]: contrast "creates the angle of stress within a type design". `verified`
  - [Briem, glossary in the FontLab manual][briem]: "Thickening of a curve." `verified`
  - Rival: [Google Fonts Knowledge, Axis in type design][gf-axis-td]: calls it the axis. `verified`
- **Confidence:** high.

### Terminal / serif / finial
- **Concept:** the group «Remates», which holds terminal shape and cut, serifs, ball terminals, and the stencil and cut knobs.
- **Recommended:** group heading **Terminals & serifs**; knobs **Terminal**, **Terminal cut**, **Serif**, **Ball terminal** (for «Gota», 0.5 teardrop, 1 ball).
- **Definition:** A terminal is how a stroke ends when it has no serif. A serif is the small stroke that finishes a main stroke.
- **What it is not:** a finial is one kind of terminal (curved or tapered), so it cannot name the group.
- **Alternatives seen:** Google uses "terminal" for any stroke end, serifed or not; Monotype, Fonts.com and Design with FontForge exclude serifs. Naming both parts is safe under either definition. "Stroke endings" is clear, but no source uses it as a term.
- **Forbidden synonyms:** "Finials" or "Terminals" alone as the group heading; "finishes" (the rendering material); "ends", "tips", "endings" mixed.
- **Sources:**
  - [Monotype terms][mono]: terminal is "The end (straight or curved) of any stroke that doesn't include a serif." `verified`
  - [Fonts.com, Anatomy of a character][fontology]: "The end of a stroke not terminated with a serif." `verified`
  - [Design with FontForge, glossary][dwff-gloss]: "the serifs are considered different from the terminals". `verified`
  - Rival: [Google Fonts Knowledge, Terminal][gf-terminal]: "any shape a stroke ends with—whether serifed or not". `verified`
  - [Monotype terms][mono]: finial is "The curved or tapered end of a stroke that has no serif." `verified`
- **Confidence:** high. Unresolved: thin cut, stencil, branches, webs, drips and claws sit in this group today and are neither terminals nor serifs; they need another heading.

### Bowl, counter
- **Concept:** parts named in critiques, and the knob «Apertura».
- **Recommended:** **Bowl**, **Counter**; **Aperture** for the opening of c, e, a, s (the knob «Apertura»).
- **Definition:** The bowl is the curved stroke that encloses a space, and the counter is that space. The aperture is its opening.
- **What it is not:** a counter is white, a bowl is black.
- **Alternatives seen:** "counterform" (Google); "eye" for the counter of e.
- **Forbidden synonyms:** "hole", "loop" (the lower part of a double-storey g), "opening" for aperture.
- **Sources:**
  - [Fonts.com, Anatomy of a character][fontology]: a bowl "creates an enclosed space within a character". `verified`
  - [Google Fonts Knowledge, Counter][gf-counter]: "space enclosed inside a letterform"; counters can be closed or open. `verified`
  - [Monotype terms][mono]: aperture is "the opening to the counter space". `verified`
- **Confidence:** high.

### Overshoot
- **Concept:** the knob «Overshoot», in the shape group.
- **Recommended:** **Overshoot**.
- **Definition:** How far round and pointed letters go past the flat ones, so that they look the same height.
- **What it is not:** an error of alignment; the alignment zone that contains it.
- **Alternatives seen:** "undershoot" for the part below the baseline (FontForge). The usual practice of calling both overshoot is simpler.
- **Forbidden synonyms:** "optical compensation" as the name or the hint (the next entry corrects curves too), "overflow", "overhang".
- **Sources:**
  - [Google Fonts Knowledge, Overshoot][gf-overshoot]: "extends above or below the vertical dimensions of flatter glyphs". `verified`
  - [Monotype terms][mono]: "The amount to which a round or pointed letter extends beyond comparable letters". `verified`
  - [FontForge glossary][ff-gloss]: the O "tends to 'overshoot' the cap-height (or x-height)". `verified`
  - [Metaflop Modulator][mf]: an "overshoot" slider under "Optical corrections". `verified`
- **Confidence:** high.

### Curve thickness
- **Concept:** the knob «Compensación de curvas»: curves are drawn 1 to 1.2 times as thick as straight strokes.
- **Recommended:** **Curve thickness**, with the hint "Curves need to be slightly thicker than stems to look equal". For Overshoot, the hint "How far round letters go past the flat ones".
- **Definition:** How much thicker curved strokes are than straight ones.
- **What it is not:** overshoot, which is about height; contrast.
- **Alternatives seen:** "optical corrections" (Metaflop) is the name of a whole group that includes overshoot, so it cannot name one of its members.
- **Forbidden synonyms:** "Curve compensation", "Optical compensation", "Round compensation".
- **Sources:**
  - No primary source found for this parameter's name; reason for the recommendation: it follows the pattern of Stem thickness and says what a higher number does.
  - [Metaflop Modulator][mf]: "overshoot" sits in the group "Optical corrections". `verified`
- **Confidence:** medium.

### x-height, cap height, ascender, descender, baseline
- **Concept:** the vertical knobs of the group «Proporciones».
- **Recommended:** **x-height** (lowercase x even in a label), **Cap height**, **Ascender height**, **Descender depth**, **Baseline**. Short labels: **Ascender**, **Descender**.
- **Definition:** Heights are measured from the baseline, the line the letters sit on: x-height is that of a flat lowercase letter; cap height, of a flat capital. Ascenders rise above the x-height; descenders hang below the baseline.
- **What it is not:** the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
- **Alternatives seen:** "capital height", "midline" and "mean line" (the line, not the height: `recalled`), "Verticals" (Briem, for the group).
- **Forbidden synonyms:** "X height", "caps height", "ascent/descent" (line metrics), "base line".
- **Sources:**
  - [Google Fonts Knowledge, X-height][gf-xheight]: measured from the baseline "not including any ascender or overshoot". `verified`
  - [Google Fonts Knowledge, Cap height][gf-capheight]: "measured from the baseline to the top of flat-topped glyphs". `verified`
  - [Google Fonts Knowledge, Ascenders and descenders][gf-asc]: an ascender "extends above the x-height"; a descender "extends below the baseline". `verified`
  - [Google Fonts Knowledge, Baseline][gf-baseline]: "the invisible line upon which letters rest". `verified`
  - [Metaflop Modulator][mf]: "cap height", "asc. height", "desc. height" and "x-height" under "Proportion". `verified`
  - [OpenType OS/2][ot-os2]: fields `sTypoAscender`, `sxHeight`, `sCapHeight`. `verified`
- **Confidence:** high; "descender depth" is this file's wording, and "Descender" alone is safe.

### Width / proportion
- **Concept:** the width knob and the group «Proporciones» that holds it.
- **Recommended:** knob **Width**; group **Proportions**.
- **Definition:** How narrow or wide the letters are, from condensed to extended.
- **What it is not:** advance width, a number per glyph that includes its side space.
- **Alternatives seen:** Monotype defines "width" as the character plus its side spaces, and RoboFont's "width" is the advance; so "width" alone must never label a glyph's metric.
- **Forbidden synonyms:** "stretch" (a CSS word that suggests distortion), "expansion", "wide" as a noun; "expanded" next to "extended" (choose "extended").
- **Sources:**
  - [OpenType, Width axis][ot-wdth]: "Used to vary width of text from narrower to wider." `verified`
  - [Google Fonts Knowledge, Width][gf-width]: "how much horizontal space is taken up by a typeface's characters". `verified`
  - [Metaflop Modulator][mf]: a group named "Proportion". `verified`
  - Rival sense: [Monotype terms][mono]: "The space occupied by a character plus its left and right side spaces." `verified`
- **Confidence:** high.

### Slant / italic angle / oblique
- **Concept:** the knob «Inclinación», which leans upright letters by some degrees.
- **Recommended:** knob **Slant** (value in degrees); **Oblique** for the resulting style; **Italic** only for an italic whose letters are drawn as such; **Italic angle** for the font's metadata field.
- **Definition:** Slant leans the upright letters, and the result is an oblique. An italic also changes the letter shapes.
- **What it is not:** stress; an italic.
- **Alternatives seen:** "slanting" (Metaflop), "slant" (Prototypo), "Italic Angle" (Glyphs font info, `post.italicAngle`).
- **Forbidden synonyms:** "Italic" for the knob, "tilt", "inclination", "skew" (the raw geometric operation).
- **Sources:**
  - [OpenType, Slant axis][ot-slnt]: "Used to vary between upright and slanted text." `verified`
  - [OpenType, Italic axis][ot-ital]: "The Italic axis is distinct from the Slant axis". `verified`
  - [Google Fonts Knowledge, Oblique][gf-oblique]: obliques "follow the structure of the upright styles, while italics have a different structure". `verified`
  - [FontForge glossary][ff-gloss]: oblique involves "just skewing the letterforms". `verified`
  - [Prototypo API][pt-api]: a `slant` parameter. `verified`
  - Rival: [Metaflop Modulator][mf]: a "slanting" slider. `verified`
  - Rival: [Glyphs handbook][gl]: the font-info metric is "Italic Angle". `verified`
- **Confidence:** high. Two warnings: OpenType's slant scale is counter-clockwise, so a right-leaning font is negative there and positive in this knob; and the knob is filed under «Ritmo» today, although slant is a matter of shape.

### Typographic color, and the group «Color»
- **Concept:** a knob group with stem thickness, contrast and stress (and taper, swell and engraving for some libraries).
- **Recommended:** group heading **Stroke**. Keep "typographic color" for running text, always with the adjective.
- **Definition:** Stroke groups how thick the lines are and how the thickness changes. Typographic color is how dark a block of text looks.
- **What it is not:** hue.
- **Alternatives seen:** "Color" is a true type term, but its glossary entry has to begin by denying the everyday meaning, and in font editors "color" is literal: glyph color, color flags, color fonts. "Weight & contrast" is also clear, if longer.
- **Forbidden synonyms:** "Color" or "Colour" as a heading; "tone", "darkness", "grayness".
- **Sources:**
  - No primary source found for "Stroke" as the heading of this group; reason for the recommendation: the three knobs all describe the stroke.
  - [Google Fonts Knowledge, Color][gf-color]: overall lightness and darkness "rather than literal color in the sense of a palette or swatch". `verified`
  - Literal use: [Glyphs handbook][gl]: "The glyph color is displayed on the left half, the layer color on the right half". `verified`
  - Literal use: [FontLab 8, glyphs and fonts][fl-10]: the name area "shows the color flag applied to the glyph". `verified`
  - [Google Fonts Knowledge, Stroke][gf-stroke]: defines contrast as thin and thick "parts of the stroke". `verified`
- **Confidence:** high that "Color" reads as hue; medium-high for "Stroke" as the replacement.

## 3. Spacing

### Advance width
- **Concept:** the total width of one glyph, shown where its spacing is edited.
- **Recommended:** **Advance width**; short **Advance** where space is tight.
- **Definition:** The full horizontal space a glyph takes: the drawing plus the space on its left and right.
- **What it is not:** the width of the drawing; the family's Width knob.
- **Alternatives seen:** "width" (RoboFont; FontForge notes it as a second name), "set width" (metal and phototype usage: `recalled`).
- **Forbidden synonyms:** "Width" alone for a glyph, "advancement", "total width".
- **Sources:**
  - [OpenType hmtx][ot-hmtx]: the table "provides glyph advance widths and left side bearings". `verified`
  - [Apple hmtx][apple-hmtx]: each entry has "the advance width and left side bearing". `verified`
  - [FontForge glossary][ff-gloss]: "The distance between the start of this glyph and the start of the next glyph." `verified`
  - Rival: [RoboFont, Space Center][rf-sc]: edits "the width, left margin and right margin of each glyph". `verified`
- **Confidence:** high.

### Sidebearing (left, right)
- **Concept:** the space on each side of a glyph, edited in the mode «Ritmo».
- **Recommended:** **Sidebearing**, one word: **Left sidebearing**, **Right sidebearing**; short **LSB**, **RSB** with a tooltip. That is the value. The amount added to one letter on top of the parameters (F21) is the **Left / Right sidebearing adjustment**, shown with its sign ("+5").
- **Definition:** The space between the drawing and the edge of its advance width, on each side. It can be negative.
- **What it is not:** kerning, which concerns one pair.
- **Alternatives seen:** **side bearing**, two words (OpenType, Apple, FontForge); **margin** (RoboFont), friendly but shared with page layout and CSS.
- **Forbidden synonyms:** "margin", "padding", "side space"; mixing the one-word and two-word spellings.
- **Sources:**
  - [Glyphs handbook][gl]: "left and right sidebearings". `verified`
  - [FontLab 8, metrics and kerning][fl-06]: "modify widths, sidebearings and kerning globally or for selected glyphs". `verified`
  - [Briem, glossary in the FontLab manual][briem]: "The distance between either side of a character to the boundaries of the character width." `verified`
  - Rival spelling: [OpenType hmtx][ot-hmtx]: "side bearings". `verified`
  - Rival: [RoboFont, Space Center][rf-sc]: "left margin and right margin". `verified`
- **Confidence:** high on the term; the one-word spelling follows current editors against the specification.

### Spacing / tracking / letter-spacing
- **Concept:** the knob «Espaciado» multiplies every sidebearing in the font; the tester changes the space of a text sample.
- **Recommended:** **Spacing** for the knob and the activity; **Tracking** only for a text sample in the tester.
- **Definition:** Spacing is the space built into every letter. Tracking adds or removes the same amount across a piece of text, without changing the font.
- **What it is not:** kerning.
- **Alternatives seen:** "letter-spacing" (the CSS property for tracking; Design with FontForge also says "letter spacing" for built-in spacing); "fitting" (a FontLab tutorial section is "Fitting and Spacing").
- **Forbidden synonyms:** "Tracking" for the knob, "letter-spacing" anywhere except beside CSS code, "kerning" for either.
- **Sources:**
  - [Google Fonts Knowledge, Spacing][gf-spacing]: "the act of setting the horizontal space around each glyph". `verified`
  - [Glyphs handbook][gl]: "the process of adjusting the sidebearings of glyphs to achieve an even rhythm in a line of text". `verified`
  - [Monotype terms][mono]: tracking adds space "between sequences of characters, as opposed to kerning". `verified`
  - [Google Fonts Knowledge, Tracking][gf-tracking]: "In CSS, this is called `letter-spacing`." `verified`
  - Rival: [Design with FontForge, spacing][dwff-sp]: "Designing a font's letter spacing should be carried out as an integral part". `verified`
- **Confidence:** high.

### Kerning, kerning pair, kerning class
- **Concept:** the pair adjustments edited in the mode «Ritmo».
- **Recommended:** **Kerning**, **Kerning pair**, **Kerning class** (**Left class**, **Right class**).
- **Definition:** Kerning adjusts the space between two particular letters, such as T and o. A kerning class lets similar letters share the same adjustment.
- **What it is not:** spacing; tracking.
- **Alternatives seen:** **kerning group** (Glyphs, RoboFont, UFO) is equally correct. Class is chosen because the product's own documentation says class-based kerning, OpenType compiles to glyph classes, and "group" already names glyph lists and knob sections. On sides: FontLab moved from "1st/2nd class" to "Left/Right class", which means the side of the pair; RoboFont finds left and right ambiguous and prefers "first" and "second".
- **Forbidden synonyms:** "group" and "class" mixed, "kern" as a noun, "pair spacing".
- **Sources:**
  - [RoboFont glossary][rf-gloss]: "The local optimization of whitespace between pairs of glyphs". `verified`
  - [Google Fonts Knowledge, Kerning][gf-kerning]: "Letters with related shapes form a class so they can be kerned as a group". `verified`
  - [FontLab 8, metrics and kerning][fl-06]: "FontLab now uses the terms Left class and Right class". `verified`
  - [FontForge glossary][ff-gloss]: has the entry "Kerning by classes". `verified`
  - [OpenType GPOS][ot-gpos]: "defines a pair as a set of two glyph classes". `verified`
  - Rival: [Glyphs handbook][gl]: "Use kerning groups to kern multiple glyphs by the same amount." `verified`
  - Rival: [RoboFont, kerning][rf-kern]: "Kerning pairs can also be defined using kerning groups". `verified`
  - Rival: [UFO, kerning.plist][ufo-kern]: "The kerning pair members are glyph names or group names." `verified`
- **Confidence:** high for kerning and pair; medium for class over group.

### "Rhythm" as the name of the spacing mode
- **Concept:** the mode «Ritmo», where sidebearings and kerning are edited.
- **Recommended:** **Spacing & Kerning**; short **Spacing**.
- **Definition:** Set the space around each letter, then adjust the pairs that still look wrong.
- **What it is not:** rhythm is the quality you judge there, not the thing you edit.
- **Alternatives seen:** the FontLab page is "Metrics & kerning"; RoboFont has the "Space Center"; FontForge has the "Metrics View". "Rhythm" is a true type term, but in Google's glossary it covers letterforms, tracking, line height and measure, and "vertical rhythm" is a layout idea.
- **Forbidden synonyms:** "Rhythm" as a navigation label; "Metrics" (includes vertical metrics).
- **Sources:**
  - [Glyphs handbook][gl]: the chapter is "Spacing & Kerning"; rhythm appears as the goal, "an even rhythm". `verified`
  - [Google Fonts Knowledge, Rhythm][gf-rhythm]: affected by "almost any typographic parameter imaginable". `verified`
  - Rival: [FontLab 8, metrics and kerning][fl-06]: page title "Metrics & kerning". `verified`
  - Rival: [RoboFont, Space Center][rf-sc]: "previewing text and adjusting the glyph metrics". `verified`
  - Rival: [FontForge, Metrics View][ff-metrics]: "examine how glyphs look together". `verified`
- **Confidence:** high. No page read here names a tool or window "Rhythm". It is welcome in a hint: "Aim for an even rhythm".

## 4. Workflow

### Font overview and glyph editor
- **Concept:** the neighboring modes «Glifos» (the grid of all glyphs) and «Glifo» (drawing one).
- **Recommended:** **Font overview**, short **Overview**; **Glyph editor**, short **Editor**.
- **Definition:** The overview shows every glyph in the font. The editor opens one of them to draw.
- **What it is not:** the tester, which shows text.
- **Alternatives seen:** Font View and Edit View (Glyphs); Font window and Glyph window (FontLab); Font View and Outline Glyph View (FontForge). Every tool read here gives the two places visibly different names; none relies on singular against plural.
- **Forbidden synonyms:** "Glyphs" next to "Glyph" (one letter apart, and "Glyphs" is also the name of a font editor); "Character map"; "Canvas" for the mode.
- **Sources:**
  - [RoboFont, Font Overview][rf-fo]: "displays all glyphs in the font as a grid of cells". `verified`
  - [RoboFont, Glyph Editor][rf-ge]: "where all visual glyph data is created and edited, one glyph at a time". `verified`
  - [Fontra, Font overview][fr-ov]: "Double-clicking glyphs in the overview leads the user to an editor view." `verified`
  - Rival: [Glyphs handbook][gl]: chapters "Font View" and "Edit View". `verified`
  - Rival: [FontForge, Font View][ff-fv]: "a list of all the glyphs available in the given font". `verified`
  - Rival: [FontLab 9, Glyph window][f9-gw]: "combines an editing canvas with controls". `verified`
- **Confidence:** high that the pair must change; medium-high for the exact words.

### Preview / proof / specimen / tester / waterfall
- **Concept:** the mode «Tester», and the images and sheets the lab renders for judging the design.
- **Recommended:** mode **Tester**; **Preview** for any live view; **Proof** for a document or image made to be checked; **Waterfall** for one text at several sizes; **Specimen** only for a sheet that presents a finished typeface.
- **Definition:** In the tester you type your own text and see it in your typeface. A proof is made for finding faults; a specimen, for showing the typeface.
- **What it is not:** a test in the QA sense (see Checks).
- **Alternatives seen:** "test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType). "Type tester" is the fuller form (`recalled`).
- **Forbidden synonyms:** "Playground", "Demo", "Test" alone, "Specimen" for the mode.
- **Sources:**
  - [TypeType, Font tester][tt-tester]: "Enter your text in the font tester". `verified`
  - [Glyphs handbook][gl]: "The Preview Panel displays the Edit View glyphs". `verified`
  - [RoboFont, Proof single glyphs][rf-proof]: "generates a proof of all selected glyphs in the current font". `verified`
  - [Google Fonts guide, QA][gfg-qa]: "HTML proof pages with real words". `verified`
  - [MyFonts, webfont test drive][myf-test]: waterfall mode "is to compare different pt sizes on the same screen". `verified`
  - [FontLab 8, test and adjust][fl-08]: "Print waterfalls or interpolations from Preview panel." `verified`
- **Confidence:** high for preview, proof and waterfall. "Tester" is retail vocabulary rather than an editor's, but designers know it. The definition of specimen is `recalled`.

### Export / build / generate / release / publish
- **Concept:** the mode «Release», which compiles the fonts, runs the checks and offers the files.
- **Recommended:** mode and button **Export** ("Export fonts"); **Compile** for the technical step and its status; **Release** as a noun, only for a set of files that passed the checks and carries a version.
- **Definition:** Export turns your typeface into font files. A release is an export you give out under a version number.
- **What it is not:** publishing; nothing is put online.
- **Alternatives seen:** **generate** (RoboFont, FontForge; also Glyphs for adding glyphs); **build** (Google Fonts guide, for scripts); **release** is the event or the tagged set, and no editor read here uses it as the command.
- **Forbidden synonyms:** "Publish", "Deploy", "Generate" (now suggests AI), "Build" outside developer text, "Download" for the compile step.
- **Sources:**
  - [FontLab 9, export][f9-export]: "Export turns the editable source into a specific deliverable." `verified`
  - [Glyphs handbook][gl]: "File → Export…". `verified`
  - [fontmake][fontmake]: "compiles fonts from various sources". `verified`
  - Rival: [RoboFont, generating fonts][rf-gen]: "can generate fonts in the following binary formats". `verified`
  - Rival: [FontForge, Generate Font dialog][ff-gen]: "This generates font files, both outline and bitmap." `verified`
  - Rival: [Google Fonts guide, build][gfg-build]: chapter "Build the fonts". `verified`
  - [Google Fonts guide, upstream][gfg-up]: "Releases should be tagged". `verified`
- **Confidence:** medium-high. The tool `build_release` keeps its name for agents; that is a second name to accept knowingly or to align later.

### QA checks
- **Concept:** the automatic checks on a design and on the compiled files (OTS, Font Bakery).
- **Recommended:** **Checks** ("Run checks"); **File checks** where the external tools are run. The full set of words and the scale of results are in section 7.
- **Definition:** Automatic tests that look for technical faults in the font files.
- **What it is not:** an opinion about the design; the tester.
- **Alternatives seen:** "audit" (FontLab's FontAudit, which looks at outlines); "validation", "sanitizing" (what OTS does).
- **Forbidden synonyms:** "Tests" next to "Tester", "Review" (people do that), "Validate" as the general word.
- **Sources:**
  - [Font Bakery][fb]: "a command-line tool for checking the quality of font projects", with a "list of checks". `verified`
  - [OpenType Sanitizer][ots]: reads font files, "validating them and sanitizing them as it goes". `verified`
  - [Google Fonts guide, QA][gfg-qa]: Fontspector is "our primary quality assurance testing tool". `verified`
- **Confidence:** high. A fact to know when writing the copy: the same page calls Fontspector a port of Font Bakery, "which Google Fonts used previously". Copy that says "the checks Google Fonts uses" would be out of date.

### Proposal
- **Concept:** a change that an agent, or the designer's own exploration, puts forward; the designer accepts or rejects it.
- **Recommended:** **Proposal**; actions **Accept** and **Reject**; states **Pending**, **Accepted**, **Rejected**.
- **Definition:** A change that waits for your decision. Nothing in your typeface changes until you accept it.
- **What it is not:** advice in words; a saved revision.
- **Alternatives seen:** **suggestion** (Google Docs, with accept and reject) is the best-known model and slightly friendlier, but it also means advice, and the tools and API already say `proposal`. "Change request" can mean a request that somebody else make the change (`recalled`). "Pull request" is for developers.
- **Forbidden synonyms:** "suggestion" for this object, "request", "draft", "approve/decline" mixed with accept/reject.
- **Sources:**
  - [GitHub, reviewing proposed changes][gh]: "proposed changes" in the title and the text; "suggest a specific change to the line". `verified`
  - Rival: [Google Docs, suggest edits][gd-suggest]: "Accept or reject suggestions". `verified`
- **Confidence:** medium-high; it rests mainly on agreement with the product's own tools.

### Revision / version / history
- **Concept:** the saved states of a project, which can be restored.
- **Recommended:** **History** for the list, **Revision** for one saved state ("Revision 42"), **Restore** to bring one back. **Version** only for the font's own version number.
- **Definition:** Every change is saved as a revision. You can go back to any of them.
- **What it is not:** the version written in the font file.
- **Alternatives seen:** **version history** (Google Docs, Figma) is the common phrase, but a font already has a "Version" field, and both would appear in one product.
- **Forbidden synonyms:** "version" for a saved state, "checkpoint", "backup"; "snapshot" (already the name for an A/B comparison).
- **Sources:**
  - No primary source found for "Revision" as the label of a saved state; reason for the recommendation: "version" is already a field of the font, and the product counts revisions today.
  - Rival: [Figma, version history][figma]: "Keep track of changes you've made to your files with version history." `verified`
  - Rival: [Google Docs, version history][gd-version]: "You can create a named version". `verified`
  - The collision: [OpenType name table][ot-name]: ID 5 is "Version string". `verified`
  - The collision, other side: [OpenType head][ot-head]: also has a field called `fontRevision`. `verified`
- **Confidence:** medium-high. `fontRevision` is not something the interface needs to show, so "revision" stays free.

### Undo
- **Concept:** taking back the last edit.
- **Recommended:** **Undo**, **Redo**; with the action named, "Undo: change stem thickness".
- **Definition:** Undo takes back your last change. Redo puts it back.
- **What it is not:** restoring a revision, or rejecting a proposal.
- **Alternatives seen:** "Revert" (goes back to a saved state), "Reset" (returns a control to its default; Prototypo uses it so).
- **Forbidden synonyms:** "Revert", "Cancel", "Go back" for this action.
- **Sources:**
  - [Glyphs handbook][gl]: "every glyph has its own undo history". `verified`
  - [Prototypo, breadcrumbs][pt-crumbs]: "Undo/Redo" in the Edit menu, apart from "Reset All Parameters". `verified`
- **Confidence:** high.

### Trash
- **Concept:** the place deleted projects go to, «Papelera».
- **Recommended:** **Trash**; actions **Move to Trash**, **Restore**, **Delete forever**, **Empty Trash**.
- **Definition:** Deleted typefaces wait here until you restore them or delete them forever.
- **What it is not:** an archive.
- **Alternatives seen:** **Bin** (British English: Apple and Google localize it); **Recycle Bin** (Windows); "Deleted items" (mail programs: `recalled`).
- **Forbidden synonyms:** "Bin" in a US English interface, "Recycle Bin", "Archive", "Garbage"; "Remove" for deleting.
- **Sources:**
  - [Apple, Mac User Guide (US)][apple-us]: "the items aren't deleted until you empty the Trash". `verified`
  - [Google Drive help (US)][drive-us]: "moving it to your Trash". `verified`
  - Rival: [Apple, Mac User Guide (UK)][apple-uk]: "drag the item to the Bin in the Dock". `verified`
  - Rival: [Google Drive help (UK)][drive-uk]: "moving it to your bin". `verified`
  - Rival: [Microsoft Style Guide][ms-bin]: "Recycle Bin on the Windows desktop". `verified`
- **Confidence:** high for US English.

### Template / starting point / preset
- **Concept:** the gallery a new typeface starts from (Neutral, Humanist, Didone, Empty canvas…).
- **Recommended:** **Template** for the item; heading **Start from…**; **Blank typeface** for the empty canvas; **Preset** only for a saved set of knob values applied to something that exists.
- **Definition:** A template is a ready design you start from and change. A preset is a group of settings applied in one step.
- **What it is not:** a master, or the letter shown behind the drawing.
- **Alternatives seen:** **starting point** is natural prose, but in a font editor it is a term: the point where a contour begins. RoboFont uses "template glyphs" for placeholders in missing cells; for those see the entry on guides, section 6.
- **Forbidden synonyms:** "Starting point" as an object's name, "Base", "Seed" (random seed), "Theme"; "Template" for a placeholder letter.
- **Sources:**
  - [Prototypo API][pt-api]: "create typefaces from Prototypo's template and change their shapes". `verified`
  - [Illustrator help, contents list][ai-3d]: "Create documents using blank templates", listed apart from "Create documents using presets". `verified`
  - The collision: [Glyphs handbook][gl]: "The starting point of a closed path is displayed as an arrowhead". `verified`
  - Rival sense: [RoboFont, Space Center][rf-sc]: "Toggle the display of template glyphs". `verified`
- **Confidence:** medium-high.

## 5. Product-specific names

### The panel «ADN» (family-wide parametric controls)
- **Concept:** the side panel with the master picker and the knobs that change every letter of the family.
- **Recommended:** **Parameters**; in full, at first use or as the panel title, **Design parameters**.
- **Definition:** The controls that shape every letter at once: stem thickness, contrast, proportions, terminals.
- **What it is not:** font info (names, version, metrics); design axes; edits to one glyph.
- **How real tools name this place:**

  | Tool | Name | What it holds |
  |---|---|---|
  | [Metaflop Modulator][mf] | "Parameters", in groups Dimension, Proportion, Shape, Optical corrections | the same kind of sliders, the closest match |
  | [Prototypo][pt-sliders] | sliders that each show a "parameter", in tabs Settings, Func, Style, Serifs | the same |
  | [Metafont, on Wikipedia][metafont] | "design parameters (x-height, em width, slant, vertical stroke width, etc.)" | the same, in source files |
  | [Google Fonts Knowledge][gf-paxis] | "parametric axis", adjusts "one singular aspect of a typeface" | the same idea in a finished font |
  | [Glyphs handbook][gl] | "Smart glyph properties"; "Font Info" | per glyph; metadata |
  | [Metapolator][mp] | "font design space" | the whole space, not a panel |
  | [DNAFonts][dnafonts] | "design axes" in a "settings panel" | the same controls under another name |

- **Alternatives seen:** **DNA** is alive as a metaphor but points elsewhere. *Design with FontForge* uses it for the first control letters, and an interview about generated typefaces for the traits that make each one unique. "Design axes" would collide with the weight axis. "Properties" is generic.
- **Forbidden synonyms:** "DNA" as a label, "Font info", "Settings", "Axes", "Knobs" in the interface (fine in internal documents).
- **Sources:**
  - [Metaflop Modulator][mf]: the panel is headed "Parameters". `verified`
  - [Prototypo, sliders][pt-sliders]: "Each slider has a label that shows the parameter that will be updated". `verified`
  - [Metafont, on Wikipedia][metafont]: "a small number of design parameters". `verified`
  - [Design with FontForge, Creating your type's DNA][dwff-dna]: about sets of letters: "Either set has enough DNA to be meaningful". `verified`
  - [PRINT, on The Yourses][print]: "not unlike the building blocks of DNA". `verified`
- **Confidence:** high for "Parameters". In marketing prose "the DNA of your typeface" is understood; as a place to click it is not.

### Skin
- **Concept:** a layer that dresses the letters of any library in another surface or construction, stored as an id, a seed and settings.
- **Recommended:** **Skin**.
- **Definition:** A look you put over your letters. Take it off and the letters are as you drew them.
- **What it is not:** a finish (which renders a lettering piece); a style of the family; an interface theme.
- **Alternatives seen:** "filter" (FontLab, Glyphs) suggests a one-off operation. FontLab's **Skin Filter** is a close precedent that differs in detail: it fits a source glyph's drawing along a contour.
- **Forbidden synonyms:** "Theme", "Texture", "Style", "Effect", "Finish", "Filter".
- **Sources:**
  - [FontLab 8, build and assemble][fl-05]: the segments become "a skeleton onto which FontLab fits the skin content". `verified`
- **Confidence:** medium-high: one editor's precedent, and the metaphor (put on, take off) matches the behavior.

### Library (a set of parametric letter skeletons: sans, deco…)
- **Concept:** the set of skeletons a typeface is drawn from.
- **Recommended:** do not show the concept; name the choice itself (Sans, Deco, Blackletter). If a noun is needed, **Skeleton set**. The refusal «No aplica a esta biblioteca» (F26) becomes "This parameter has no effect on this typeface's letters".
- **Definition:** The basic structure your letters are built on.
- **What it is not:** a collection of fonts or assets.
- **Alternatives seen:** Prototypo folds this idea into "template". "Construction" is already a knob.
- **Forbidden synonyms:** "Library" in the interface, "Font library", "Collection", "Construction".
- **Sources:**
  - No primary source found for a set of parametric skeletons as a named object; reason for the recommendation: "skeleton" is verified above, and "library" means shared assets in design software.
  - [Illustrator help, contents list][ai-3d]: "Create and manage Creative Cloud Libraries", the everyday meaning. `verified`
- **Confidence:** low on the noun, high that "Library" misleads. The word was not found as a label in the web app, so the cost of avoiding it is small.

### Species (a kind of generative letters: organic, liquid)
- **Concept:** the generator that draws the letters of a lettering piece.
- **Recommended:** label the choice **Letters from** and name the options (**Font**, **Organic**, **Liquid**). If a noun is needed, **Generator**.
- **Definition:** The method that draws the letters of a piece.
- **What it is not:** a finish, a skin or a typeface.
- **Alternatives seen:** the generative tools read here speak of population, generation, parents and genome; none calls a kind of letter a "species".
- **Forbidden synonyms:** "Species" in the interface, "Breed" (a verb in the variant tool), "Style", "Type" (hopeless in this field).
- **Sources:**
  - No primary source found; reason for the recommendation: the user chooses where the letters come from, and naming the options needs no metaphor.
  - Vocabulary compared: [CDV Lab, evolutionary system][cdv]: "evolves a population of letterings". `verified`
- **Confidence:** low on "Generator"; medium-high that "Species" should stay in the code.

### Finish (mono, engraving, silver, chrome, liquid chrome)
- **Concept:** the way a lettering piece is rendered.
- **Recommended:** **Finish**; options **Solid** (for «Mono»), **Engraved**, **Silver**, **Chrome**, **Liquid chrome**.
- **Definition:** How the surface of the lettering is rendered.
- **What it is not:** a skin (which changes letter shapes in a typeface); a terminal.
- **Alternatives seen:** **material** (Illustrator, Apple Motion) is the main rival in 3D tools; engraved lines and flat ink are not materials, and "finish" covers all five. "Appearance" (Autodesk) is too general.
- **Forbidden synonyms:** "Material", "Effect", "Texture", "Skin", "Style"; "Mono" (reads as monospaced or monoline).
- **Sources:**
  - [Apple Motion, 3D text finish controls][motion-finish]: "the effect of a reflective finish (such as polish, enamel, and so on)". `verified`
  - [Autodesk Fusion, materials and appearances][autodesk]: "a finish appearance, such as chrome plating, anodizing, or paint". `verified`
  - Rival: [Illustrator, 3D and Materials panel options][ai-3d]: the panel is "3D and Materials". `verified`
  - Rival: [Apple Motion, surface materials][motion-mat]: surface attributes "are called materials"; finish is one layer of them. `verified`
- **Confidence:** medium-high.

### «Criadero» (where variants are bred and selected)
- **Concept:** the view where the designer picks variants and gets a new round descended from them.
- **Recommended:** place **Evolve**; actions **Next generation**, **Cross** (two parents), **More variants** (another draw from the same parents); objects **variant**, **generation**, **parent**.
- **Definition:** Pick the variants you like best; the next generation grows from them.
- **What it is not:** the grid of loose variants it opens from; an automatic optimizer, since you choose.
- **Alternatives seen:** **breed** is a real term in this field, clear as a verb; as the name of a place it is odd, and close to animal husbandry. "Nursery" suggests plants or children and says nothing about choosing. "Hatchery", "farm" and "kennel" are literal renderings.
- **Forbidden synonyms:** "Nursery", "Hatchery", "Breeding ground", "Litter", "offspring/children" mixed with "variant", "Mutate" in the interface, "DNA".
- **Sources:**
  - [Adea][adea]: "Evolve your own glyphs"; a "New Generation" button. `verified`
  - [Foundry (open-source tool)][foundry]: "Evolve a typeface by selection instead of by prompting"; the next generation "is bred from what survived". `verified`
  - [CDV Lab, evolutionary system][cdv]: an "interactive evolutionary system to generate letterings". `verified`
  - Rival: [Parente et al., ICCC 2020][iccc]: a paper from the same laboratory, whose interface lets the user "visualise, select and breed letterings". `verified`
  - Rival: [Gráphagos][graphagos]: the button is "Regenerate", for a "new generation". `verified`
- **Confidence:** medium. These are research and small tools, not established editors, and the houses that say "evolve" also say "breed": the choice rests on how each word reads as the name of a place, not on a majority. The plain fallback is "Variants from your picks".

### «Variaciones» (added: a collision found on the way)
- **Concept:** the mode with a grid of random changes to the current design.
- **Recommended:** mode **Explore**; the items are **variants**.
- **Definition:** See your typeface with its parameters changed at random, and apply the one you like.
- **What it is not:** variation along the axes of a variable font.
- **Alternatives seen:** FontLab's "Variations panel" is the set of axis sliders, so an experienced designer would open "Variations" looking for those.
- **Forbidden synonyms:** "Variations", "Alternates", "Instances", "Styles" for these items.
- **Sources:**
  - [FontLab 9, previewing interpolation][f9-prev]: "Open Window > Panels > Variations", then "move the interpolation point through the displayed axes". `verified`
  - [OpenType variations overview][ot-var]: the technology is "OpenType Font Variations". `verified`
- **Confidence:** high on the collision; medium on "Explore". No primary source found for "Explore" as a mode name; reason for the recommendation: the role that uses the mode is already called Explorer.

### Lettering / composition / piece / logotype / wordmark
- **Concept:** the second workspace, where a word or phrase is drawn once as a picture; «Composición» today.
- **Recommended:** workspace **Lettering**; one work, **Piece** ("New piece", "lettering piece" at first use). The other workspace: **Typeface**.
- **Definition:** Lettering is a drawing of one word or phrase, made for one use. A typeface is a set of letters that work in any order.
- **What it is not:** typography, typesetting, or handwriting.
- **Alternatives seen:** **logotype** and **wordmark** are uses of a piece (a brand's name), not all of it; a film title or a poster word is neither. **Composition** in type means setting text, the opposite activity (`recalled`), and in design software it suggests layout.
- **Forbidden synonyms:** "Composition", "Typography" for either workspace, "Logo", "Artwork", "a lettering" as a countable noun, "hand lettering".
- **Sources:**
  - [Google Fonts Knowledge, Lettering][gf-lettering]: "the art of drawing letters rather than writing them"; "a drawing of a particular word or phrase". `verified`
  - [Type Network, Lettering is not type][tn]: "one-of-a-kind letters that are made (drawn, painted, carved) in situ for a single piece". `verified`
  - [Smashing Magazine, type and lettering][smash]: "a specific combination of letterforms crafted for a single use and purpose". `verified`
  - [Jessica Hische, lettering and fonts][hische]: "essentially illustrations of letters, words, and phrases". `verified`
  - Rivals, narrower: [Google Fonts Knowledge, Logotype][gf-logo]: a logotype, "which can also be known as a wordmark", is a lockup of "the brand's name". `verified`
- **Confidence:** high. The product's tools already say `lettering`.

### Engine preview vs compiled font («Motor» / «Fuente real»)
- **Concept:** the tester switch between the drawing made in the browser and the compiled TTF.
- **Recommended:** toggle **Live preview** / **Compiled font**; status **Compiling…**, **Compiled**, **Out of date**, **Not compiled**.
- **Definition:** The live preview is drawn instantly as you work. The compiled font is the actual font file, as apps will show it.
- **What it is not:** two designs. If they differ, the compiled font is what users get.
- **Alternatives seen:** "generated preview" (FontLab, for the interpolated layer); "binary" (Google's tools), developer language; "exported font", which would blur a test compile with an export.
- **Forbidden synonyms:** "Engine", "Real font" (implies that the preview is fake), "Final font", "Build", "Native".
- **Sources:**
  - [FontLab 8, test and adjust][fl-08]: a preference named "Live preview", where edits are "immediately reflected in the Preview panel". `verified`
  - [FontLab 9, export][f9-export]: a section titled "Compiling Font Binaries". `verified`
  - [fontmake][fontmake]: "compiles fonts from various sources (…) into binaries". `verified`
- **Confidence:** high for "compiled"; medium-high for "live preview".

## 6. Second batch: concepts from the interface map

Numbers such as F01 are the findings of `interface-map.md`.

### Upright and italic pair
- **Concept:** two projects joined as the two halves of one family («Redonda / Cursiva»).
- **Recommended:** **Upright** and **Italic**; for the two together, "upright and italic".
- **Definition:** The upright is the family's normal, straight style. The italic is its companion, with its own letter shapes.
- **What it is not:** two families; a Slant value (see Slant).
- **Alternatives seen:** **roman** is the trade synonym and just as correct, but it also names a script, a kind of serif and a start in this product's gallery. "Regular" is a weight name.
- **Forbidden synonyms:** "Regular" or "Normal" for the upright; "Roman" as a label; "Round" (a literal rendering of «Redonda»); "Cursive" for the italic.
- **Sources:**
  - [OpenType name table][ot-name]: "upright and italic versions of regular, semibold and bold weights". `verified`
  - [Google Fonts Knowledge, Italic][gf-italic]: "italics are a direct contrast to the upright style". `verified`
  - [Google Fonts Knowledge, Regular and upright][gf-regular]: advises "avoiding 'regular' as a label on its own". `verified`
  - Rival, used together with upright: [Monotype terms][mono]: italics "are designed differently from upright or roman versions". `verified`
- **Confidence:** high.

### Position in the design space
- **Concept:** the point of the weight axis being looked at: the slider in the top bar, and «Peso» / «Valor wght» in the Tester.
- **Recommended:** label the control with the axis and show the value: **Weight 400**. In text, **position**. A named position is an **instance**.
- **Definition:** Where you are on the axes right now. Moving it changes what you see, not the design.
- **What it is not:** an instance, which is saved and named; a master, which is drawn; stem thickness, which changes the drawing.
- **Alternatives seen:** **location** (Fontra, FontLab, designspace) is the commoner technical noun, and "axis coordinates" is used by Glyphs. Both are fine in documentation. Neither is needed on a slider that already carries the axis name.
- **Forbidden synonyms:** "Value wght", "wght" alone, "Interpolation", "Instance" for an unnamed position.
- **Sources:**
  - [OpenType variations overview][ot-var]: an instance corresponds to "a particular position within the variation space". `verified`
  - [Google Fonts Knowledge, Instance][gf-instance]: "a position on a variable font's axes". `verified`
  - Rival: [Fontra, designspace panel][fr-ds]: "Slider values indicate the current location at that axis". `verified`
  - Rival: [FontLab 9, previewing interpolation][f9-prev]: "the location currently being calculated". `verified`
  - Rival: [designspace XML][ds-xml]: has a `<location>` element. `verified`
  - Rival: [Glyphs handbook][gl]: "An instance with axis coordinates between masters is interpolated". `verified`
- **Confidence:** high for labelling by axis; medium for "position" over "location" in text, where the count favors "location".

### Stroke thickness of a lettering piece
- **Concept:** the knob «Peso» of a piece: the thickness of its main stroke as a share of the letter size.
- **Recommended:** **Stroke thickness**.
- **Definition:** How thick the main strokes of this piece are, relative to its size.
- **What it is not:** the stem thickness of a typeface, which is in font units and belongs to a master; a weight, since a piece has no Light or Bold.
- **Alternatives seen:** **stroke weight** (Figma) is the usual word in drawing software and would bring "weight" back. **Stroke width** (Glyphs) is exact, but next to the canvas width it reads as a size.
- **Forbidden synonyms:** "Weight", "Stroke weight", "Boldness".
- **Sources:**
  - [Prototypo API][pt-api]: `thickness` changes "the thickness of the strokes". `verified`
  - [FontLab 9, Designing with skeletons][f9-skel]: "you can draw its path and choose a thickness". `verified`
  - Rival: [Figma, stroke properties][fig-stroke]: "a cap half the stroke weight". `verified`
  - Rival: [Glyphs handbook, Strokes][gl-strokes]: "entering a stroke width and height". `verified`
- **Confidence:** medium-high. The sources are split; keeping "weight" for one thing decides it.

### Thinning at joins
- **Concept:** the knob «Adelgazamiento en uniones», how much of the stroke remains where it meets a stem.
- **Recommended:** **Join thickness**, because the value is what is kept (F07): 1 is full thickness, lower is thinner. If the scale is ever inverted, **Join thinning**.
- **Definition:** How thick a stroke stays where it meets a stem. Lower values keep joins from looking dark.
- **What it is not:** an ink trap, which is a notch cut into the corner; contrast.
- **Alternatives seen:** **joint** (Monotype, FontCreator) is the same place and equally correct; "join" is chosen because it is also the verb, and the critiques talk about joins. "Juncture" and "crotch" (Monotype) name the place and the inside angle.
- **Forbidden synonyms:** "Thinning" on a scale that runs the other way, "Ink trap", "Union", "Junction".
- **Sources:**
  - [Design with FontForge, glossary][dwff-gloss]: the middle of the 3 "is considered to be a join rather than a terminal". `verified`
  - [Type and Media, Westeinde][wfl]: strokes "have to be thinned, where they meet at a narrow angle". `verified`
  - Rival: [Monotype terms][mono]: joint is "The spot where a stroke joins a stem." `verified`
  - Rival: [FontCreator, ink traps][fc-trap]: a notch "to keep the joint from becoming too dark". `verified`
  - The other thing: [Google Fonts Knowledge, Ink trap][gf-inktrap]: "an intentional negative space". `verified`
- **Confidence:** high that the label must agree with the number; medium between "join" and "joint". No primary source found for "Join thickness" as a label; reason for the recommendation: it says what a higher number does.

### Knob, parameter, setting, control
- **Concept:** the thing the designer turns, «perilla», «ajuste» or «parámetro» today.
- **Recommended:** **Parameter**, the only word for it. **Slider** only when the physical widget matters ("drag the slider"). **Setting** for options that do not change letters (preview, export). **Adjustment** for what is added to one letter on top of the parameters.
- **Definition:** A parameter is a number that shapes every letter of the typeface, such as stem thickness.
- **What it is not:** an axis; an adjustment to a single letter.
- **Alternatives seen:** Microsoft's style guide warns against "parameter" for a mere characteristic, a fair caution for general software, but the parametric font tools all use it. **Knob** reads as hardware, and Fontra uses it for the handle of a slider.
- **Forbidden synonyms:** "Knob", "Control" and "Dial" in the interface; "Setting" for a design parameter; "adjustment" for a family-wide one.
- **Sources:**
  - [Metaflop Modulator][mf]: the panel is headed "Parameters". `verified`
  - [Prototypo, sliders][pt-sliders]: "Each slider has a label that shows the parameter that will be updated". `verified`
  - [Microsoft Style Guide, slider][ms-slider]: "OK to use slider when you need to describe the UI element". `verified`
  - [Microsoft Style Guide, control][ms-control]: "don't use control to refer to a UI element". `verified`
  - Rival: [Microsoft Style Guide, parameter][ms-parameter]: "Don't use to mean characteristic, element, limit, or boundary." `verified`
  - Rival sense: [Fontra, designspace panel][fr-ds]: "Move the knobs to navigate around the font's designspace". `verified`
- **Confidence:** high. The tools already say `propose_params`, so the interface and the contracts agree. The agents' documentation says "knobs" and should be brought into line later.

### Grades of hand drawing
- **Concept:** how much of a letter is the designer's own: «Perillas», «Retoque», «Trazo», «Contorno».
- **Recommended:** **Parametric**, **Retouched**, **Custom skeleton**, **Custom outline**.
- **Definition:** Parametric letters follow the parameters in everything, and retouched ones follow them with some points moved. With a custom skeleton you draw the centerline and the parameters add thickness; with a custom outline the whole shape is yours.
- **What it is not:** a scale of quality; the Stroke tool, which today shares its name with a grade (F15).
- **Alternatives seen:** "individualize" (Prototypo) for giving letters their own parameters; "override" (Glyphs, Figma) for replacing an inherited value. "Override" is exact for software people and cold for a letter somebody drew.
- **Forbidden synonyms:** "Stroke" and "Outline" alone as grades, "Manual/Automatic", "Overridden", "Knobs", "Detached".
- **Sources:**
  - No primary source found for this scale as a whole; reason for the recommendation: each word says who made what, and "skeleton" and "outline" are the established names of the two things drawn.
  - [FontLab 9, Designing with skeletons][f9-skel]: "you edit the structural path of a letter". `verified`
  - Rival: [Prototypo, breadcrumbs][pt-crumbs]: "Individualize parameters gives you access to the individualization feature". `verified`
  - Rival: [Glyphs handbook][gl]: "override the glyph properties of individual glyphs". `verified`
- **Confidence:** medium-high for the last two, medium for "Retouched" (the word is at home in photography; the tools already say `retouch`).

### Guide (the letter shown in place of, or behind, a drawing)
- **Concept:** a letter made by the parameters, shown faintly when the designer has none yet, or behind the one being drawn.
- **Recommended:** two words for two roles: **Placeholder** for the letter that is not in the font yet, **Background** for the one behind a drawing.
- **Definition:** A placeholder shows where a letter is missing; it is not exported. The background shows the parametric letter behind yours, for comparison.
- **What it is not:** a guide. In every font editor read here a guide is a straight line to align things with.
- **Alternatives seen:** **template glyph** (RoboFont) is the closest thing to the placeholder, but "template" is the word for the gallery. "Ghost" is informal and clear (`recalled`).
- **Forbidden synonyms:** "Guide" and "Guideline" for a letter, "Template", "Draft", "Reference".
- **Sources:**
  - The collision: [Glyphs handbook][gl]: "Global guides are red and visible throughout a master." `verified`
  - The collision: [FontForge, Outline Glyph View][ff-cv]: "a set of guide lines/splines". `verified`
  - The collision: [RoboFont, display options][rf-disp]: "Toggle display of guidelines." `verified`
  - Background: [Glyphs handbook][gl]: useful for "comparing outlines before and after a manipulation". `verified`
  - Rival: [RoboFont, Font Overview][rf-fo]: template glyphs are "not yet included in the font". `verified`
  - No primary source found for "Placeholder" as a glyph's state; reason for the recommendation: it says that something is to come and collides with nothing.
- **Confidence:** high that "Guide" misleads; medium for "Placeholder".

### Intended use, and the brief (purpose)
- **Concept:** the switch reading / display / experimental, which changes how strict the checks are; and the free text for agents. Both are «Para qué es» today (F06).
- **Recommended:** switch **Intended use**: **Text**, **Display**, **Experimental**. The gallery sorts its templates by the same three values, so its headings use the same words: **For text**, **For display**, **Experimental**. Free text: **Brief**, with the prompt "What is this typeface for?".
- **Definition:** Intended use tells the lab how strictly to check legibility and coverage. The brief tells the agents, in your words, what you are after.
- **What it is not:** a classification (sans, serif); an optical size axis.
- **Alternatives seen:** **body** (Google) is the counterpart of display when speaking of optical sizes; "headline type" (Fonts.com) is a synonym of display. "Use case" (Design with FontForge) belongs in prose.
- **Forbidden synonyms:** "Purpose" for both fields, "Reading" as an option (say Text), "Intent", "Genre", "Category".
- **Sources:**
  - [Fonts.com, Selecting display type][fontology-d]: "regardless of the intended use of the original design"; "text type is designed to be legible and readable at small sizes". `verified`
  - [Fonts.com, Selecting display type][fontology-d]: "understanding the design brief will help you select a type design". `verified`
  - [Google Fonts Knowledge, Display][gf-display]: "type intended for large sizes". `verified`
  - Rival: [Google Fonts Knowledge, Body][gf-body]: the body optical size is "the opposite of 'display'". `verified`
- **Confidence:** high for two names and for Text and Display. "Experimental" as a third value is `recalled`: common among designers, not found on an opened page.

### Seed and another draw
- **Concept:** the number behind a random result, and the button that asks for a different one: «Nueva tirada», «Otra versión», «Otra», «Nueva semilla», or a bare number (F08, F18).
- **Recommended:** button **Randomize**, wherever one thing is redrawn at random; **More variants** where a grid is refilled. Number, where it is shown: **Seed**, always with the word.
- **Definition:** Randomize draws the same design again with different chance details. The seed is the number that lets you get the same result back.
- **What it is not:** a change of parameters; the next generation, which descends from chosen parents.
- **Alternatives seen:** **reroll** (Material Creator) is alive among game and AI users and opaque to others; "New" (Gwyddion); "shuffle" (Astute Graphics) suggests reordering.
- **Forbidden synonyms:** a bare number as a button; "Reroll", "Another", "New seed", "New draw" mixed; "Regenerate" (suggests AI).
- **Sources:**
  - [Astute Graphics, Randomize][astute]: "the Randomize button can be clicked to generate a random seed number". `verified`
  - [Gwyddion, synthetic surfaces][gwyddion]: "the same random seed leads to the same surface". `verified`
  - [Blender manual, Random Value][b-seed]: seed "can be used to generate a different set of random values". `verified`
  - Rival: [Material Creator, seed variations][matcreator]: "can reroll all seeds of a graph together". `verified`
- **Confidence:** high for "Seed"; medium-high for "Randomize".

### Generation (litter, offspring)
- **Concept:** one round of variants in the breeding view, «camada»; its members, «crías».
- **Recommended:** **Generation** (numbered: "Generation 3"); members, **variants**; the chosen ones, **parents**.
- **Definition:** A generation is one set of variants. Those you pick become the parents of the next.
- **What it is not:** a version of the typeface; a use of generative AI.
- **Alternatives seen:** **offspring** (CDV Lab), "child" (Foundry), "mutants" and "elites" (Gráphagos) are correct in a paper and odd on a button. "Population" is the technical word for the set.
- **Forbidden synonyms:** "Litter", "Brood", "Batch", "Offspring" and "Children" in the interface.
- **Sources:**
  - [Foundry (open-source tool)][foundry]: "the next generation is bred from what survived". `verified`
  - [Gráphagos][graphagos]: "copied to the next generation as elites". `verified`
  - [Adea][adea]: a "New Generation" button. `verified`
  - Rival: [CDV Lab, evolutionary system][cdv]: "apply the mutation operator to the resulting offspring". `verified`
- **Confidence:** high for "Generation". "Litter" appears on none of the pages read here.

### Snapshot, and comparing two states
- **Concept:** a state of the design kept in the browser to look at beside the current one («Instantánea», «A/B»).
- **Recommended:** **Snapshot** ("Take snapshot"); the act, **Compare** ("Compare with snapshot"); the two sides, **Snapshot** and **Now**.
- **Definition:** A snapshot keeps how the design looks now, so you can compare it later. It does not save or change your typeface.
- **What it is not:** a revision; the reference of the notices.
- **Alternatives seen:** "Before/After" (Capture One) is clear when there are only two states; here the older one can be any of twenty. "A/B" does not say which side is which.
- **Forbidden synonyms:** "A/B" as the only label, "Version", "Checkpoint", "Capture", "Screenshot".
- **Sources:**
  - [darktable manual, snapshots][dt-snap]: "Store development snapshots and compare with the current edit." `verified`
  - [Photoshop help, undo and history][ps-hist]: "make a temporary copy (or snapshot) of any state of the image". `verified`
  - Compare: [Glyphs handbook][gl]: "Compare two font masters by choosing" Edit, Compare Fonts. `verified`
  - Compare: [FontForge, Element menu][ff-elem]: "compare two versions of a font and see what has changed". `verified`
  - Rival: [Capture One, Before/After][c1-ba]: "The 'before' state is shown to the left". `verified`
- **Confidence:** high.

### Last saved state, revert, reset
- **Concept:** the marks that show what a parameter was when last saved, and the actions that go back; «Restablecer» means both today.
- **Recommended:** **Last saved** for the state; **Revert to saved** to go back to it; **Reset to default** for the factory value.
- **Definition:** Revert puts back what you last saved. Reset puts back the value the parameter had before anybody touched it.
- **What it is not:** Undo, which goes one step back; Restore, which brings back an older revision.
- **Alternatives seen:** Figma and Glyphs use "reset" for going back to an inherited or default value, never to the last saved one.
- **Forbidden synonyms:** "Reset" for the saved state; "Revert" for the default; "Clear", "Restore" for either.
- **Sources:**
  - [GIMP manual, Revert][gimp-revert]: "just like it did the last time it was saved". `verified`
  - [Photoshop help, undo and history][ps-hist]: "Revert to the last saved version". `verified`
  - [Apple, past versions of documents][apple-rev]: "choose Last Opened, Last Saved, or Previous Save", under Revert To. `verified`
  - Reset: [Fontra, designspace panel][fr-ds]: "Reset font axes: Click to restore all axes to their default location". `verified`
  - Reset: [Figma, changes to instances][fig-over]: "Figma resets the property to match the main component." `verified`
  - Reset: [Glyphs handbook][gl]: "resets all colors to their default values". `verified`
- **Confidence:** high.

### Reference of the notices
- **Concept:** the state that "worse" and "better" are measured against: the typeface as it was when opened, or as pinned («Fijar ahora»).
- **Recommended:** a full phrase as the label: **Compared with when you opened it** / **Compared with the pinned state**. Noun in text: **reference**. Actions: **Pin current state**, **Unpin**.
- **Definition:** The state your changes are compared with. Pin the current one to start comparing from here.
- **What it is not:** a snapshot, which is for looking; the last saved state.
- **Alternatives seen:** **baseline** is the software-testing word and impossible here: it is the line letters sit on. "Before" (Capture One, Google's comparison tools) is clear but does not say before what.
- **Forbidden synonyms:** "Baseline", "Benchmark", "Since pinned" without its object, "Lock" (which keeps a trait fixed in the variants).
- **Sources:**
  - [Playwright, visual comparisons][playwright]: "Subsequent runs will compare against the reference." `verified`
  - Rival, same page: [Playwright, visual comparisons][playwright]: "the baseline screenshots were generated". `verified`
  - Rival: [Diffenator][diffenator]: "a single font with no 'before' version to diff against". `verified`
  - Rival: [Capture One, Before/After][c1-ba]: "the original photo without editing adjustments applied". `verified`
  - The collision: [Google Fonts Knowledge, Baseline][gf-baseline]: "the invisible line upon which letters rest". `verified`
- **Confidence:** high against "Baseline"; medium for "reference".

### Notices of worse and better (the judge)
- **Concept:** what a change made worse or better, compared with the reference; «Lo quiero así» silences one.
- **Recommended:** heading **Effects of your changes**; items under **Worse** and **Better**; the button **Keep it this way**; the silenced list, **Kept on purpose**.
- **Definition:** Shows what your changes improved and what they harmed. If something is deliberate, keep it and the notice goes away.
- **What it is not:** a check with a pass mark; an opinion on beauty.
- **Alternatives seen:** "regression" is what engineers call a thing that got worse; designers read it as statistics (`recalled`). "Findings" (FontLab) fits a list of faults, not a comparison. "Ignore" would hide a decision that deserves a name.
- **Forbidden synonyms:** "Judge", "Verdict", "Score", "Regression", "Warning", "Ignore", "Dismiss".
- **Sources:**
  - No primary source found for a tool that reports both what improved and what got worse; reason for the recommendation: plain words for a mechanism that is this product's own.
  - Deliberate faults: [FontLab 9, Font Audit][f9-audit]: "a reported condition may be intentional". `verified`
  - Deliberate faults: [FontForge, Find Problems][ff-prob]: "might actually be what you wanted". `verified`
- **Confidence:** medium-high.

### Outline checks (the drawing proof)
- **Concept:** remarks on the drawn outline: kinks, missing extremes, crossings; «Para revisar», «Observaciones».
- **Recommended:** **Outline checks**; each item, a sentence and a link to the point.
- **Definition:** Automatic remarks about the points and curves of this letter. You decide which matter.
- **What it is not:** a proof, which is text set to be looked at; errors that stop the export.
- **Alternatives seen:** "FontAudit" (FontLab, a product name); "Find Problems" (FontForge), blunt for something that may be intentional.
- **Forbidden synonyms:** "Proof", "Lint", "Observations", "To review", "Errors".
- **Sources:**
  - [FontLab 9, Font Audit][f9-audit]: "checks outlines for technical irregularities and questionable curve construction". `verified`
  - Rival: [FontForge, Find Problems][ff-prob]: "help track down some common errors". `verified`
- **Confidence:** medium-high.

### Canvas and blank typeface
- **Concept:** «Lienzo» names the drawing area, a letter's area, the frame of a piece and the empty start.
- **Recommended:** **Canvas** only for the area where you draw; **Artboard** for the frame of a piece, with its size; **Blank typeface** for the empty start.
- **Definition:** The canvas is where you draw. The artboard is the size and edges of the finished piece.
- **What it is not:** the file; the preview.
- **Alternatives seen:** "canvas size" for the frame is usual in bitmap editors (`recalled`) and would keep one word for two things.
- **Forbidden synonyms:** "Canvas" for the frame or for the start, "Empty canvas" for a typeface, "Stage", "Page".
- **Sources:**
  - [FontLab 9, Glyph window][f9-gw]: "the canvas on which you draw, edit, and inspect glyphs". `verified`
  - [Glyphs handbook][gl]: "Click anywhere on the canvas to place a node." `verified`
  - Artboard: [Illustrator help, contents list][ai-3d]: "Resize artboards"; "Export selected artboards". `verified`
  - Blank: [Illustrator help, contents list][ai-3d]: "Create documents using blank templates". `verified`
- **Confidence:** high for "Canvas"; medium-high for the other two.

### Tracking as a control
- **Concept:** the slider «Tracking» in the Tester, which only changes the view, and the one in a piece, which is stored.
- **Recommended:** **Tracking** in both; in the Tester add the hint "This sample only. Your typeface does not change". Show both in the same unit.
- **Definition:** Adds or removes the same space between all the letters of this text.
- **What it is not:** Spacing, which is built into the typeface; kerning.
- **Alternatives seen:** "letter-spacing" (CSS) and "character spacing" (Illustrator's help) say the same to people who do not set type, but they blur the line with the typeface's own Spacing.
- **Forbidden synonyms:** "Spacing" or "Letter spacing" for this slider.
- **Sources:**
  - [Google Fonts Knowledge, Tracking][gf-tracking]: "spacing between glyphs applied to an entire piece of text". `verified`
  - [Monotype terms][mono]: "Adding space between sequences of characters". `verified`
  - Rival: [Illustrator help, contents list][ai-3d]: "Adjust line and character spacing". `verified`
- **Confidence:** high.

### Kinds of serif
- **Concept:** the options of the serif knob; one construction is called both «Slab» and «Egipcia», and «Romana» names a serif and a genre.
- **Recommended:** **None**, **Slab**, **Bracketed**.
- **Definition:** A slab serif is a thick, square-cut bar. A bracketed serif joins the stem with a curve.
- **What it is not:** a style of typeface; those names stay in the gallery.
- **Alternatives seen:** "Egyptian" and "Clarendon" are older names for slab, still understood, less descriptive.
- **Forbidden synonyms:** "Egyptian" beside "Slab"; "Roman" for a serif.
- **Sources:**
  - [Google Fonts Knowledge, Slab serif][gf-slab]: "also called Egyptian, Clarendon, or simply 'slab'". `verified`
  - [Fonts.com, Anatomy of a character][fontology]: "Serifs come in two styles: bracketed and unbracketed." `verified`
- **Confidence:** high.

## 7. Collisions, resolved

### Weight (F01)
- **Concept:** «Peso» means the axis position, the stem thickness, the stroke thickness of a piece and, in the plural, the masters.
- **Recommended:** **Weight** for the axis and nothing else. Stem: **Stem thickness**. Piece: **Stroke thickness**. Masters: **Masters** ("one drawing per master", not "per weight").
- **Definition:** Weight is how light or bold the style is, on the scale where Regular is 400.
- **What it is not:** a measurement of the drawing.
- **Alternatives seen:** Monotype notes that "weight" is loosely used for any style, and Google defines it by the stroke; so the word does stretch in the trade. A tool that shows two numbers at once cannot let it.
- **Forbidden synonyms:** "Weights" for masters: a family can have masters that differ on another axis.
- **Sources:**
  - [OpenType, Weight axis][ot-wght]: the axis "has long been used in conjunction with face names such as" Regular, Light or Bold. `verified`
  - [Glyphs, variable fonts][gl-var]: names two things, one of which often supplies the number for the other: "stem thickness as value for the weight axis". `verified`
  - Rival: [Google Fonts Knowledge, Weight][gf-weight]: "the overall thickness of a typeface's stroke in any given font". `verified`
- **Confidence:** high.

### Where proposals live (F02)
- **Concept:** a typeface's proposals are under «Agentes», a piece's under «Lettering», and a message sends people to «Propuestas», which does not exist.
- **Recommended:** one place titled **Proposals**, for the typeface or piece in view, whoever made them; **Agents** only for talking to agents. Each card says who proposed it.
- **Definition:** Changes waiting for your decision.
- **What it is not:** a chat; a history.
- **Alternatives seen:** Google Docs heads the same task by its object, "suggestions", and GitHub by "proposed changes"; neither names it after the author.
- **Forbidden synonyms:** "Agents" as the title of a list of proposals; "Inbox"; "Suggestions".
- **Sources:**
  - [GitHub, reviewing proposed changes][gh]: "proposed changes". `verified`
  - Rival: [Google Docs, suggest edits][gd-suggest]: "Accept or reject suggestions". `verified`
- **Confidence:** high for the title. One place instead of two is a design decision, supported here only by the name.

### Pieces (F05)
- **Concept:** «Composición», «pieza» and «Lettering» for one thing; «la pieza» also for a typeface.
- **Recommended:** **Lettering** is the workspace, **piece** is one work in it, and a typeface is never a piece. "Composition" disappears. Sources and reasons are in the entry on lettering, section 5.
- **Definition:** A piece is one word or phrase drawn as lettering.
- **What it is not:** a typeface, a proposal, or a component.
- **Alternatives seen:** see section 5.
- **Forbidden synonyms:** "Composition", "Artwork", "Lettering" for a single work.
- **Sources:**
  - [Type Network, Lettering is not type][tn]: letters made "in situ for a single piece". `verified`
- **Confidence:** high.

### Purpose (F06)
- **Concept:** one label for a switch and for a free text.
- **Recommended:** **Intended use** for the switch, **Brief** for the text (entry in section 6). "Purpose" disappears.
- **Definition:** One is a choice that changes the checks; the other is a note to the agents.
- **What it is not:** two ways to say the same thing: changing one does not change the other.
- **Alternatives seen:** see section 6.
- **Forbidden synonyms:** "Purpose", "Intent".
- **Sources:**
  - [Fonts.com, Selecting display type][fontology-d]: has both words: "intended use" and "design brief". `verified`
- **Confidence:** high.

### Checks, QA, review, judge, proof (F17)
- **Concept:** five words for kinds of verification.
- **Recommended:** keep two nouns, **check** and **proof**, plus the heading for effects:

  | Word | Verdict | What it names |
  |---|---|---|
  | Check | keep; the only word for automatic tests | **Design checks** (spacing, coverage, legibility), **Outline checks** (points and curves of a letter), **File checks** (OTS and Font Bakery on the exported files) |
  | Proof | keep, narrower | an image or sheet of text made for looking; never a list of faults |
  | QA | out of labels | fine in documentation and in the name of the agent's role; the label is "File checks" |
  | Review | out as a noun | only the verb, for what a person does: "Review 3 warnings" |
  | Judge | out of the interface | the code name of the comparison; on screen, "Effects of your changes" |

  One scale for all checks: **Blocks export** (Fail), **Worth a look** (Warning), **For your information** (Info), **OK** (Pass). The raw words FAIL and WARN stay in the detailed report.
- **Definition:** A check is a test the lab runs by itself. A proof is something you look at.
- **What it is not:** checks do not say whether the design is good; proofs do not say what is wrong.
- **Alternatives seen:** Google's guide uses all of them with this same division: tools run checks, "proof pages" are looked at, and people review the results.
- **Forbidden synonyms:** "Quality control", "Audit", "Validation", "Test", "Proof" for a list of remarks.
- **Sources:**
  - [Google Fonts guide, QA][gfg-qa]: "review all the WARN results, and fix all the FAILs"; "HTML proof pages with real words". `verified`
  - [Font Bakery, usage][fb-use]: results are "DEBUG, PASS, SKIP, INFO, WARN, FAIL, ERROR". `verified`
  - [FontLab 9, Font Audit][f9-audit]: "Some checks are inappropriate for particular transformed content." `verified`
  - Rival: [Glyphs handbook][gl]: uses "A warning triangle" on a cell for metrics out of step, with no word for the family of tests. `verified`
- **Confidence:** high for check and proof; medium-high for the wording of the scale, which is this file's own.

## 8. Names a first-time user must guess

Would an English speaker who has never seen the product know what it is from the word alone? These answers are judgment, not user testing. The last column can stand in a tooltip.

| Name | Guess from the word alone | Plain-language fallback |
|---|---|---|
| Skin | Partly: "a different look", probably taken for the app's own theme | A look applied on top of your letters. Remove it at any time. |
| Library | No: expects a collection of fonts or assets | The basic letter structure your typeface is built on. |
| Species | No: at best a joke about animals | How the letters of this piece are drawn: from a font, with a brush, or as liquid metal. |
| Finish | Yes, once chrome and silver are in sight | How the surface looks: solid, engraved, silver or chrome. |
| Criadero, as "Evolve" | Partly: expects change over time, not that they do the choosing | Pick the variants you like; the next ones will resemble them. |
| Criadero, rendered as "Hatchery" or "Nursery" | No | The same as above. |
| Starting point | Yes in a sentence, no as an object's name: in a font editor it is a point on a contour | A ready design to start from. You can change everything. |

## Open questions

1. «Remates» holds knobs that are neither terminals nor serifs (thin cut, stencil, branches, webs, drips, claws). Renaming the group does not solve that; it needs regrouping or a third heading.
2. «Ritmo» is also a knob group (slant and spacing). With the mode renamed, slant belongs with the shape knobs.
3. "Release" survives in the tool names. Either the interface says Export and the tools say release, knowingly, or the tools change too.
4. Books named in the brief (Cheng, Bringhurst) were not consulted: no readable copy was opened, so nothing here rests on them.
5. Context7 indexes RoboFont, fontTools, Glyphs, FontForge and the OpenType specification, but not the UFO specification itself. Its answers are summaries, so every citation is to the page behind them.

## Pages that could not be opened

- Adobe type glossary, Adobe Fonts help on typography terms and on OpenType features (403).
- FontLab 7 and 8 glossary pages, the FontLab VI glossary, and a Variations page in the FontLab 7 and 8 manuals (404).
- Several Glyphs tutorials tried by guessed address (404); the handbook was read in full-text form instead.
- Thinking with Type, Typedia (no connection), I Love Typography (blocked by a browser check).
- Apple Human Interface Guidelines, Undo and redo (the page came back empty).
- Monotype's anatomy page and two Microsoft addresses for a font glossary (404).
- Apple Style Guide, letter T (the address opened another letter).
- Prototypo on Kickstarter (403); Prototypo's application and current site (retired); its academy and API pages were read.
- In the second batch: Affinity's snapshots page and current Photoshop and Lightroom addresses (403, or only the contents list), Microsoft's entry on "setting", FontForge on validation and FontCreator on font validation (404), Fonts In Use (server error).
- Illustrator, the older 3D effects and graphic styles pages (403); 3D and Materials: only the title and the help contents list were read on the opened page.

<!-- Link targets. All read on 2026-12-24. -->

[adea]: https://adea.dei.uc.pt/
[ai-3d]: https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html
[apple-hmtx]: https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6hmtx.html
[apple-rev]: https://support.apple.com/guide/mac-help/view-and-restore-past-versions-of-documents-mh40710/mac
[apple-uk]: https://support.apple.com/en-gb/guide/mac-help/mchlp1093/mac
[apple-us]: https://support.apple.com/guide/mac-help/delete-files-and-folders-on-mac-mchlp1093/mac
[astute]: https://docs.astutegraphics.com/action-tags/randomize
[autodesk]: https://help.autodesk.com/cloudhelp/ENU/Fusion-Render/files/RND-MATS-APPEARANCES.htm
[b-seed]: https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/utilities/random_value.html
[briem]: https://help.fontlab.com/fontlab/8/tutorials/briem/7-0-glossary/briem-7-01-glossary/
[c1-ba]: https://support.captureone.com/hc/en-us/articles/360008828758-Comparing-images-with-the-Before-After-feature
[cdv]: https://cdv.dei.uc.pt/projects/evolutionary-type-design-system
[diffenator]: https://github.com/googlefonts/diffenator3/blob/main/README.md
[dnafonts]: https://idanshadi.com/projects/dnafonts/
[drive-uk]: https://support.google.com/drive/answer/2375102?hl=en-GB
[drive-us]: https://support.google.com/drive/answer/2375102?hl=en
[ds-xml]: https://fonttools.readthedocs.io/en/latest/designspaceLib/xml.html
[dt-snap]: https://docs.darktable.org/usermanual/5.8/en/module-reference/utility-modules/darkroom/snapshots/
[dwff-dna]: https://designwithfontforge.com/en-US/Creating_Your_Types_Dna.html
[dwff-gloss]: http://designwithfontforge.com/en-US/Glossary.html
[dwff-sp]: http://designwithfontforge.com/en-US/Spacing_Metrics_and_Kerning.html
[f9-audit]: https://help.fontlab.com/fontlab/9/articles/font-audit/
[f9-export]: https://help.fontlab.com/fontlab/9/articles/the-export-process/
[f9-gw]: https://help.fontlab.com/fontlab/9/articles/glyph-window-anatomy/
[f9-inst]: https://help.fontlab.com/fontlab/9/articles/defining-and-generating-instances/
[f9-layers]: https://help.fontlab.com/fontlab/9/articles/layers-and-masters/
[f9-masters]: https://help.fontlab.com/fontlab/9/articles/creating-and-managing-font-masters/
[f9-prev]: https://help.fontlab.com/fontlab/9/articles/previewing-diagnosing-and-fixing-interpo/
[f9-skel]: https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/
[fb]: https://github.com/fonttools/fontbakery/blob/main/README.md
[fb-use]: https://fontbakery.readthedocs.io/en/latest/user/USAGE.html
[fc-trap]: https://www.high-logic.com/font-editor/fontcreator/tutorials/create-ink-traps
[ff-cv]: https://fontforge.org/docs/ui/mainviews/charview.html
[ff-elem]: https://fontforge.org/docs/ui/menus/elementmenu.html
[ff-fv]: https://fontforge.org/docs/ui/mainviews/fontview.html
[ff-gen]: https://fontforge.org/docs/ui/dialogs/generate.html
[ff-gloss]: https://fontforge.org/docs/glossary.html
[ff-metrics]: https://fontforge.org/docs/ui/mainviews/metricsview.html
[ff-prob]: https://fontforge.org/docs/ui/dialogs/problems.html
[ff-stroke]: https://fontforge.org/docs/techref/stroke.html
[fig-over]: https://help.figma.com/hc/en-us/articles/360039150733-Apply-changes-to-instances
[fig-stroke]: https://help.figma.com/hc/en-us/articles/360049283914-Apply-and-adjust-stroke-properties
[figma]: https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history
[fl-05]: https://help.fontlab.com/fontlab/8/whats-new/whats-new-05-build-assemble/
[fl-06]: https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/
[fl-08]: https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/
[fl-10]: https://help.fontlab.com/fontlab/8/whats-new/whats-new-10-glyphs-fonts/
[fontmake]: https://github.com/googlefonts/fontmake/blob/main/README.md
[fontology]: https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/
[fontology-d]: https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/
[foundry]: https://github.com/jmilinovich/foundry/blob/main/README.md
[fr-ds]: https://docs.fontra.xyz/reference/editor-view/panels/designspace
[fr-ov]: https://docs.fontra.xyz/reference/font-overview/workspace/
[gd-suggest]: https://support.google.com/docs/answer/6033474?hl=en
[gd-version]: https://support.google.com/docs/answer/190843?hl=en
[gf-alternates]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/alternates/content.md
[gf-asc]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md
[gf-axis-td]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_type_design/content.md
[gf-axis-vf]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_variable_fonts/content.md
[gf-baseline]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/baseline/content.md
[gf-body]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/body/content.md
[gf-capheight]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/cap_height/content.md
[gf-color]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/color/content.md
[gf-contrast]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/contrast/content.md
[gf-counter]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/counter/content.md
[gf-display]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/display/content.md
[gf-font]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/font/content.md
[gf-glyph]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/glyph/content.md
[gf-inktrap]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ink_trap/content.md
[gf-instance]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/instance/content.md
[gf-italic]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/italic/content.md
[gf-kerning]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md
[gf-lettering]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/lettering/content.md
[gf-ligature]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ligature/content.md
[gf-logo]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/logo_logomark_logotype/content.md
[gf-masters]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/masters/content.md
[gf-oblique]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/oblique/content.md
[gf-overshoot]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/overshoot/content.md
[gf-paxis]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/parametric_axis/content.md
[gf-regular]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/regular_upright/content.md
[gf-rhythm]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/rhythm/content.md
[gf-slab]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/slab_serif_egyptian_clarendon/content.md
[gf-smallcaps]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/small_caps/content.md
[gf-spacing]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/spacing/content.md
[gf-stroke]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/stroke/content.md
[gf-style]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/style/content.md
[gf-terminal]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/terminal/content.md
[gf-tracking]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/tracking_letter_spacing/content.md
[gf-weight]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/weight/content.md
[gf-width]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/width/content.md
[gf-xheight]: https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md
[gfg-build]: https://googlefonts.github.io/gf-guide/build.html
[gfg-qa]: https://googlefonts.github.io/gf-guide/qa.html
[gfg-static]: https://googlefonts.github.io/gf-guide/statics.html
[gfg-up]: https://googlefonts.github.io/gf-guide/upstream.html
[gh]: https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request
[gimp-revert]: https://docs.gimp.org/3.2/en/gimp-file-revert.html
[gl]: https://handbook.glyphsapp.com/single-page/
[gl-mono]: https://glyphsapp.com/learn/monoline
[gl-strokes]: https://handbook.glyphsapp.com/strokes/
[gl-var]: https://glyphsapp.com/learn/creating-a-variable-font
[graphagos]: https://www.graphagos.com/try-it/
[gwyddion]: https://www.gwyddion.net/documentation/user-guide-en/synthetic.html
[hische]: https://jessicahische.is/semanticizing
[iccc]: https://computationalcreativity.net/iccc20/papers/081-iccc20.pdf
[matcreator]: https://www.bitethebytes.com/docs/material-creator/reference/graph/variations
[metafont]: https://en.wikipedia.org/wiki/Metafont
[mf]: https://www.metaflop.com/modulator
[mono]: https://www.monotype.com/resources/expertise/typography-terms-and-definitions
[motion-finish]: https://support.apple.com/guide/motion/3d-text-finish-controls-motnfefe3aca/mac
[motion-mat]: https://support.apple.com/guide/motion/intro-to-3d-text-surface-materials-motn6ba357f2/mac
[mp]: https://metapolator.com/home/
[ms-bin]: https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/r/recycle-bin
[ms-control]: https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/c/control
[ms-parameter]: https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/p/parameter
[ms-slider]: https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/s/slider
[myf-test]: https://www.myfonts.com/a/font/content/webfonts-test-drive-is-here/
[ot-ch2]: https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2
[ot-feat-ko]: https://learn.microsoft.com/en-us/typography/opentype/spec/features_ko
[ot-feat-pt]: https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt
[ot-gpos]: https://learn.microsoft.com/en-us/typography/opentype/spec/gpos
[ot-head]: https://learn.microsoft.com/en-us/typography/opentype/spec/head
[ot-hmtx]: https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx
[ot-ital]: https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_ital
[ot-name]: https://learn.microsoft.com/en-us/typography/opentype/spec/name
[ot-os2]: https://learn.microsoft.com/en-us/typography/opentype/spec/os2
[ot-slnt]: https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_slnt
[ot-tt]: https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01
[ot-var]: https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview
[ot-wdth]: https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wdth
[ot-wght]: https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wght
[ots]: https://github.com/khaledhosny/ots/blob/main/README.md
[playwright]: https://playwright.dev/docs/test-snapshots
[print]: https://www.printmag.com/type-tuesday/the-yourses-typefaces-unique-as-your-fingerprint/
[ps-hist]: https://helpx.adobe.com/in_hi/photoshop/using/undo-history.html
[pt-api]: https://doc.prototypo.io/
[pt-crumbs]: https://devvv.prototypo.io/academy/the-breadcrumbs-and-top-bar
[pt-sliders]: https://devvv.prototypo.io/academy/making-changes-with-sliders
[rf-disp]: https://robofont.com/documentation/reference/workspace/glyph-editor/display-options/
[rf-draw]: https://robofont.com/documentation/tutorials/drawing-glyphs/
[rf-fo]: https://robofont.com/documentation/reference/workspace/font-overview/
[rf-ge]: https://robofont.com/documentation/reference/workspace/glyph-editor/
[rf-gen]: https://robofont.com/documentation/tutorials/generating-fonts/
[rf-gloss]: https://robofont.com/documentation/glossary/
[rf-interp]: https://robofont.com/documentation/topics/interpolation/
[rf-kern]: https://robofont.com/documentation/topics/kerning/
[rf-proof]: https://robofont.com/documentation/how-tos/drawbot/proof-glyphs/
[rf-sc]: https://robofont.com/documentation/reference/workspace/space-center/
[smash]: https://www.smashingmagazine.com/2013/01/understanding-difference-between-type-and-lettering/
[tn]: https://typenetwork.com/articles/lettering-is-not-type
[tt-tester]: https://typetype.org/font-tester/
[ufo-glif]: https://unifiedfontobject.org/versions/ufo3/glyphs/glif/
[ufo-kern]: https://unifiedfontobject.org/versions/ufo3/kerning.plist/
[wfl]: http://typemedia2013.com/westeinde.html
