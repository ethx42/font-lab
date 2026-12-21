# Open-source font production and QA toolchain (state as of 2026-12-20)

Method note: versions and wheel tags were read from the PyPI JSON API (`https://pypi.org/pypi/<pkg>/json`), the npm registry (`https://registry.npmjs.org/<pkg>`), crates.io and GitHub release APIs on 2026-12-20. API surfaces were read from the released wheels and tarballs themselves, not from memory. Items marked **[local test]** were run in a throwaway `uv` environment in a scratch directory (uv 0.12.18, CPython 3.14.4, macOS arm64). Nothing was installed globally.

---

## 1. Python build libraries: fontTools, ufo2ft, fontmake, glyphsLib, babelfont, gftools, statmake (plus fontc)

### Takeaway
fontTools 4.69.1 can build complete static TTF/OTF fonts and variable fonts from scratch in memory. `FontBuilder` covers static fonts, `varLib.build()` takes a `DesignSpaceDocument` whose sources already hold in-memory `TTFont` masters, and feaLib, cu2qu, subset, woff2, removeOverlaps (via skia-pathops) and instancer fill in the rest. ufo2ft, fontmake, glyphsLib and gftools sit above it as the standard UFO/Glyphs to binary pipeline. fontc 2.0.1 (Rust) is Google's replacement compiler, and Google says it is moving to fontc for all Google Fonts builds.

### Cited Findings

**Versions (latest on PyPI/crates.io, 2026-12-20)**
- fontTools 4.69.1, uploaded 2026-11-25. `Requires-Python >=3.11`; classifiers list 3.11 to 3.15. Extras: `woff` (brotli>=1.2.1, zopfli), `pathops` (skia-pathops>=0.5.0), `repacker` (uharfbuzz>=0.45.0), `unicode` (unicodedata2>=18), `lxml`, `interpolatable` (scipy, pycairo), `avar` (scipy, contourpy) — [PyPI fonttools JSON](https://pypi.org/pypi/fonttools/json), [PyPI fonttools 4.69.1](https://pypi.org/project/fonttools/4.69.1/)
- ufo2ft 3.11.0 (2026-11-02); fontmake 3.12.2 (2026-10-09); glyphsLib 6.17.2 (2026-11-04); ufoLib2 0.19.1 (2026-10-13); babelfont 3.2.2 (2026-12-11); gftools 0.10.11 (2026-12-18, a release roughly weekly through Nov–Dec 2026); statmake 2.0.1 (2026-01-02); skia-pathops 0.9.2 (2026-02-16); compreffor 0.6.0; cffsubr 0.4.0 — [PyPI ufo2ft](https://pypi.org/project/ufo2ft/3.11.0/), [PyPI fontmake](https://pypi.org/project/fontmake/3.12.2/), [PyPI glyphsLib](https://pypi.org/project/glyphsLib/6.17.2/), [PyPI babelfont](https://pypi.org/project/babelfont/3.2.2/), [PyPI gftools](https://pypi.org/project/gftools/0.10.11/), [PyPI statmake](https://pypi.org/project/statmake/2.0.1/), [PyPI skia-pathops](https://pypi.org/project/skia-pathops/0.9.2/)
- fontc 2.0.1 is on crates.io (2026-11-09) and on PyPI as a binary wheel (`fontc-2.0.1-py3-none-macosx_10_12_universal2…macosx_11_0_arm64.whl`) — [crates.io fontc](https://crates.io/crates/fontc), [PyPI fontc](https://pypi.org/project/fontc/2.0.1/)

**fontTools.fontBuilder (building a TTF/OTF from scratch)**
- The module calls itself "*experimental*, meaning it still may evolve and change". Setup methods must run in dependency order: `setupGlyphOrder` → `setupCharacterMap` → `setupGlyf` **or** `setupCFF` → `setupHorizontalMetrics` → `setupHorizontalHeader` → `setupNameTable` → `setupOS2` → `addOpenTypeFeatures` → `setupPost` → `save` — [fontBuilder.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/fontBuilder.py)
- `FontBuilder(unitsPerEm=None, font=None, isTTF=True, beyond64k=False)`. Other methods: `setupCFF2`, `setupCFF2Regions`, `setupFvar(axes, instances)`, `setupAvar(axes, mappings=None)` (mappings build an avar version 2 table), `setupGvar`, `setupVerticalMetrics/Header/Origins`, `setupMaxp`, `setupDummyDSIG`, `addOpenTypeFeatures(features, filename=None, tables=None, debug=False)` (feaLib text), `addFeatureVariations(conditionalSubstitutions, featureTag="rvrn")`, `setupCOLR`, `setupCPAL`, `setupStat(axes, locations=None, elidedFallbackName=2)`, `setupNameTable(nameStrings, windows=True, mac=True)` — [fontBuilder.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/fontBuilder.py)
- **[local test]** On Python 3.14 a 4-glyph TTF built with `FontBuilder` + `TTGlyphPen`, kerning added as FEA text (`feature kern { pos A V -80; } kern;`), `removeOverlaps()` run and saved as TTF and as WOFF2 (`font.flavor="woff2"`) worked. The overlapping 3-rectangle "A" merged to 1 contour. uharfbuzz shaping "AV" returned advances `[520, 600]`, so the GPOS kern was applied. `ots-sanitize` returned 0 for both the TTF and the WOFF2 — packages: [PyPI fonttools](https://pypi.org/project/fonttools/4.69.1/), [PyPI uharfbuzz](https://pypi.org/project/uharfbuzz/0.57.0/), [PyPI opentype-sanitizer](https://pypi.org/project/opentype-sanitizer/9.2.0/)

**fontTools.varLib (variable fonts, including in-memory masters)**
- `varLib.build(designspace, master_finder=lambda s: s, exclude=[], optimize=True, colr_layer_reuse=True, drop_implied_oncurves=False)` accepts a `DesignSpaceDocument` object (or a path) and returns `(vf, model, master_ttfs)`. `load_masters()` "ensure[s] that all SourceDescriptor.font attributes have an appropriate TTFont object loaded, or else open[s] TTFont objects from the SourceDescriptor.path". Setting `source.font = <TTFont>` on each source therefore builds a VF entirely in memory. Sources with a `layerName` must have `.font` preloaded — [varLib/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/varLib/__init__.py)
- `varLib.build_many(...)` "always returns a Dict[str, TTFont] keyed by VariableFontDescriptor.name" (designspace 5 with several VFs). A source comment says code that wants STAT data from the designspace should call `build_many()`; plain `build()` only adds a minimal STAT — [varLib/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/varLib/__init__.py)
- varLib builds fvar, avar, STAT, gvar (IUP-optimised when `optimize=True`), HVAR/VVAR, MVAR, BASE, GSUB FeatureVariations, CFF2 and COLR variations (internal `_add_*` functions) — [varLib/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/varLib/__init__.py)
- designspaceLib supports format 5 objects: `DiscreteAxisDescriptor`, `AxisLabelDescriptor`, `LocationLabelDescriptor`, `VariableFontDescriptor`, `RangeAxisSubsetDescriptor`, `ValueAxisSubsetDescriptor`, plus `AxisMappingDescriptor` with `inputLocation`/`outputLocation` ("versionadded 5.1", for avar2) — [designspaceLib/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/designspaceLib/__init__.py)

**Other fontTools modules**
- `varLib.instancer.instantiateVariableFont(varfont, axisLimits, inplace=False, optimize=True, overlap=OverlapMode.KEEP_AND_SET_FLAGS, updateFontNames=False, *, downgradeCFF2=False, static=False)` makes a full (static) or partial instance, depending on whether `axisLimits` pins every axis — [instancer/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/varLib/instancer/__init__.py)
- `ttLib.removeOverlaps.removeOverlaps(font, glyphNames=None, removeHinting=True, ignoreErrors=False, *, removeUnusedSubroutines=True)` works on glyf, CFF and CFF2 and decomposes overlapping components first. Removing overlaps invalidates hinting, so hinting is dropped by default. It needs skia-pathops — [removeOverlaps.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/ttLib/removeOverlaps.py)
- `ttLib.woff2.compress(input_file, output_file, transform_tables=None)` and `decompress(...)` use `brotli` (CPython) or `brotlicffi` (PyPy). Setting `TTFont.flavor = "woff2"` before `save()` gives the same result — [woff2.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/ttLib/woff2.py)
- `cu2qu.ufo.fonts_to_quadratic(...)` / `font_to_quadratic(font, **kwargs)` convert cubic to quadratic outlines with compatible conversion across masters. Default max error is 0.001 em (relative to UPEM) — [cu2qu/ufo.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/cu2qu/ufo.py)
- `feaLib.builder.addOpenTypeFeatures(font, featurefile, tables=None, debug=False)` and `addOpenTypeFeaturesFromString(...)` compile Adobe FEA syntax into GSUB/GPOS/GDEF — [feaLib/builder.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/feaLib/builder.py)
- `fontTools.subset` takes TT or CFF fonts and `--flavor=woff|woff2` sets the output flavour — [subset/__init__.py @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/subset/__init__.py)

**ufo2ft / fontmake / glyphsLib**
- ufo2ft 3.11.0 public API: `compileTTF(ufo)`, `compileOTF(ufo)`, `compileInterpolatableTTFs(ufos)`, `compileInterpolatableTTFsFromDS(ds)`, `compileInterpolatableOTFsFromDS(ds)`, `compileVariableTTF(ds)` (single VF; raises for DS5 with several VFs), `compileVariableTTFs(ds)`, `compileVariableCFF2(ds)`, `compileVariableCFF2s(ds)`. Feature writers: kern, kern2, mark, curs, gdef. Filters include cubicToQuadratic, decomposeComponents, decomposeTransformedComponents, flattenComponents, propagateAnchors, removeOverlaps, reverseContourDirection, skipExportGlyphs, sortContours, transformations, dottedCircle, explodeColorLayerGlyphs — [PyPI ufo2ft 3.11.0](https://pypi.org/project/ufo2ft/3.11.0/), [ufo2ft repo](https://github.com/googlefonts/ufo2ft)
- ufo2ft's designspace compilers take the UFOs from `source.font` and do **not** load from disk. If any `source.font is None` they raise `AttributeError("designspace source '…' is missing required 'font' attribute")`. Callers must preload, e.g. `ds.loadSourceFonts(ufoLib2.Font.open)` (fontmake does this), or assign in-memory ufoLib2/defcon fonts directly — [PyPI ufo2ft 3.11.0](https://pypi.org/project/ufo2ft/3.11.0/) (file `_compilers/baseCompiler.py`, `_pre_compile_designspace`)
- fontmake 3.12.2 depends on glyphsLib>=6.11.6, ufoLib2>=0.18.1, ufo2ft[compreffor]>=3.6.1 and fonttools[lxml,ufo,unicode]>=4.59.2. Extras: `pathops` (skia-pathops), `autohint` (ttfautohint-py>=0.6.0), `json` — [PyPI fontmake](https://pypi.org/project/fontmake/3.12.2/)
- glyphsLib 6.17.2 exposes `to_ufos(...)`, `to_designspace(...)`, `to_glyphs(...)` (round-trip back to .glyphs) and `build_masters(...)` — [PyPI glyphsLib](https://pypi.org/project/glyphsLib/6.17.2/)
- Google Fonts guide: fontmake uses glyphsLib (.glyphs → UFO), ufo2ft (UFO → fontTools objects) and fontTools (binary export) — [GF guide: Build](https://googlefonts.github.io/gf-guide/build.html)

**babelfont, statmake**
- babelfont >3.0 is "a complete rewrite". Read/write support: Glyphs 3 (read+write), Glyphs 2 (partial read), .glyphspackage (read), UFO (read), Designspace (read), FontLab VFJ/VFB (partial read), TTF (partial read, write), OTF (partial read), Glyphr Studio 2 (partial read), FontForge SFD/SFDir (partial read, write), Babelfont native (read+write) — [PyPI babelfont 3.2.2](https://pypi.org/project/babelfont/3.2.2/)
- statmake 2.0.1: "Applies STAT information from a Stylespace to a variable font" — [PyPI statmake](https://pypi.org/project/statmake/2.0.1/)

**gftools (builder recipes, fix-font)**
- `gftools builder` wraps fontmake to produce several formats in one command plus `gftools fix-*` and `gen-stat` post-processing. It accepts `.glyphs`, `.ufo` and `.designspace` directly, or a `config.yaml` (the preferred route). With no config it outputs static OTF, TTF, WOFF2 and variable TTF, with STAT from the GF Axis Registry — [GF guide: Build](https://googlefonts.github.io/gf-guide/build.html)
- In 0.10.11 the builder generates a ninja build file (option `--no-ninja`) and has two recipe providers, `googlefonts` and `noto`. `--experimental-fontc <path>` swaps fontmake for fontc and `--experimental-fontc-strict` builds every static with fontc. Config keys include `sources`, `recipe`, `recipeProvider`, `buildVariable`, `buildStatic`, `buildTTF`, `buildOTF`, `buildWebfont`, `autohintTTF`, `autohintOTF`, `axisOrder`, `stat`, `instances`, `vttSources`, `removeOutlineOverlaps`, `includeSubsets`, `splitItalic`, `buildSmallCap`, `checkCompatibility`, `flattenComponents`, `decomposeTransformedComponents`, `extraFontmakeArgs`, `outputDir`. Builder operations (files in `builder/operations/`) include buildVariable, buildTTF, buildOTF, genStatic, buildStat, buildAvar2, autohint, autohintOTF, buildVTT, compress (WOFF2), fix, hbsubset, instantiateUfo, subspace, remap, rename, paintcompiler — [PyPI gftools 0.10.11](https://pypi.org/project/gftools/0.10.11/) (read from the wheel: `builder/__init__.py`, `builder/schema.py`, `builder/operations/`)
- gftools scripts include `fix-font`, `fix-family`, `fix-hinting`, `fix-nonhinting`, `fix-vertical-metrics`, `fix-weightclass`, `fix-fsselection`, `fix-unwanted-tables`, `gen-stat`, `gen-static`, `gen-avar2`, `qa`, `ots`, `rename-font`, `remap-font`, `ufo-merge` and others. Runtime deps include ttfautohint-py, opentype-sanitizer, brotli, fontmake[json]>=3.3.0, nanoemoji, ninja, pygit2, protobuf>=6.33.0, vttlib, ufomerge — [PyPI gftools 0.10.11](https://pypi.org/project/gftools/0.10.11/)
- GF guide: things the builder still can't do and need an external script are slicing VFs (varLib instancer), WOFF 1 generation, hinting OTF (AFDKO) and subsetting (fontTools subsetter) — [GF guide: Build](https://googlefonts.github.io/gf-guide/build.html)

**fontc**
- fontc "converts source to IR, and then IR to font binary". Inputs: `.designspace`, `.glyphs` and `.fontra`. The stated reasons are speed ("the python compiler is too slow") and Google Fonts' strategy "to get off both Python and C++, consolidating on Rust". Status: "Moving towards using fontc exclusively for all Google Fonts builds". Parity with fontmake is tracked by `fontc_crater` across thousands of fonts. It includes `fea-rs`, a FEA compiler — [googlefonts/fontc](https://github.com/googlefonts/fontc)

### Inferences
- **How the pieces fit together (proposed pipeline for an agent-driven lab):**
  1. *Source of truth:* UFO 3 masters + designspace 5, edited with ufoLib2 by agents or in Fontra by humans (see Q8).
  2. *Fast preview build:* in-process ufo2ft `compileVariableTTF`/`compileTTF` on in-memory UFOs (each designspace `source.font` must be set first), or fontBuilder for generated glyphs. For master TTFonts already in memory, assign `source.font` and call `varLib.build()`. Skip overlap removal and hinting in preview builds.
  3. *Release build:* `gftools builder config.yaml` (fontmake, or fontc via `--experimental-fontc`). This gives VF + statics + WOFF2, STAT, fix-* passes and optional ttfautohint for statics.
  4. *QA gate:* `ots-sanitize` (browser acceptance), then Fontspector `--json` (or Font Bakery) and diffenator3 for regression (see Q2/Q3).
  5. *Web packaging:* `fontTools.subset` with `--flavor=woff2`, or `TTFont.flavor="woff2"`.
- A minimal `FontBuilder` font needs explicit metadata to pass QA. On the local test font Font Bakery flagged code pages, font version, fsSelection, `no_mac_entries` (the `setupNameTable` default `mac=True` writes Mac records), `smart_dropout` (unhinted, no `prep`) and win ascent/descent (see Q2). An agent template should set these from the start.
- statmake is largely redundant for new projects, because designspace 5 axis/location labels plus `varLib.build_many()`/ufo2ft carry the STAT data. This is an inference from the designspaceLib/varLib source above.

### Gaps
- No benchmark numbers for fontc vs fontmake were found in primary sources (the README only says Python is "too slow").
- I did not verify whether gftools' `googlefonts` recipe enables `autohintTTF` by default in 0.10.11. The GF guide says statics are autohinted by default and VFs are unhinted.
- I did not check fontTools 4.6x release notes for 2026 behaviour changes (e.g. what changed in 4.66–4.69).

---

## 2. Font Bakery (and its successor Fontspector): version, profiles, CLI with JSON/Markdown, key checks, severities

### Takeaway
The Google Fonts guide now names **Fontspector** (Rust port of Font Bakery, v1.9.3, single static binary) as "our primary quality assurance testing tool". Font Bakery 1.1.0 (Python, released Oct 2025, no release since) still works and covers the same profiles. For an automated pipeline Fontspector is the better default: one binary, `--json/--ghmarkdown/--html/--csv`, no Python dependency conflicts. Use Font Bakery only for Python-embedded or custom-check use.

### Cited Findings

**Fontspector**
- Latest release `fontspector-v1.9.3` (2026-12-04) with prebuilt `aarch64-apple-darwin`, `x86_64-apple-darwin`, `x86_64-pc-windows-gnu` and `x86_64-unknown-linux-gnu` archives. Also on crates.io (1.9.3) and installable with `cargo-binstall fontspector` — [Fontspector releases](https://github.com/fonttools/fontspector/releases), [crates.io fontspector](https://crates.io/crates/fontspector), [INSTALLATION.md](https://github.com/fonttools/fontspector/blob/main/INSTALLATION.md)
- "Fontspector is our primary quality assurance testing tool. It is a Rust port of Fontbakery, which Google Fonts used previously, and runs the same kind of checks much faster." There is a browser (WASM) version that does not upload fonts — [GF guide: QA](https://googlefonts.github.io/gf-guide/qa.html), [Fontspector web](https://fonttools.github.io/fontspector/)
- CLI flags: `-p/--profile` (default universal), `-L/--list-checks`, `--list-checks-json`, `--configuration` (TOML/JSON), `-c/--checkid`, `-x/--exclude-checkid`, `-e/--error-code-on` (default fail; values skip/pass/info/warn/fail/error), `-l/--loglevel`, `--succinct`, `--skip-network`, `--json FILE`, `--csv FILE`, `--ghmarkdown FILE`, `--html FILE`, `--badges DIR`, `--hotfix` (fix binaries), `--fix-sources`, `--plugins`. Example: `fontspector --html report.html --profile googlefonts *.ttf` — [USING.md](https://github.com/fonttools/fontspector/blob/main/USING.md)
- Built-in profiles are `opentype`, `universal`, `googlefonts`, `iso15008` and `fontwerk`. The Microsoft and Adobe profiles are runtime plugins (`--plugins microsoft.fontspectorplugin --profile microsoft`) that must be built from Rust source. Custom TOML profiles can be passed to `--profile` — [USING.md](https://github.com/fonttools/fontspector/blob/main/USING.md)
- Crates include `fontbakery-bridge` (runs Python Font Bakery checks inside Fontspector; build with `--features python`, run with `--use-python`), `fontspector-py` (a Python module), `fontspector-web` (WASM) and a `duckdb` feature for logging reports to a database — [fontspector README](https://github.com/fonttools/fontspector), [INSTALLATION.md](https://github.com/fonttools/fontspector/blob/main/INSTALLATION.md)
- `gftools qa -f *.ttf -a -o qa` wraps fontspector, diffenator3, diff3proof and an interpolation checker (PDF). Diffenator3 compares two font versions (tables, glyphs, kerning, rendered words) in text/JSON/HTML — [GF guide: QA](https://googlefonts.github.io/gf-guide/qa.html)

**Font Bakery**
- Latest is 1.1.0 (2025-10-02; earlier 1.0.1 2025-07, 1.0.0 2025-05). Pure-Python wheel, `Requires-Python >=3.9`. The README points to "Fontspector (the Rust port of Font Bakery)" and says Google commissioned a maintainer "throughout 2018-2025" — [PyPI fontbakery JSON](https://pypi.org/pypi/fontbakery/json), [fontbakery README](https://github.com/fonttools/fontbakery)
- Profiles shipped in 1.1.0: universal, opentype, googlefonts, adobefonts, fontwerk, fontbureau, fontval, iso15008, microsoft, notofonts, typenetwork. Inclusion chain: `universal` includes `opentype`; `googlefonts` and `adobefonts` include `universal`; `fontwerk` includes `googlefonts` — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`profiles/*.py`)
- Extras: `googlefonts` pulls `protobuf<4,>=3.7.0`, shaperglot, collidoscope, axisregistry, gflanguages, glyphsets and others. `fontwerk` = `fontbakery[googlefonts]` — [PyPI fontbakery JSON](https://pypi.org/pypi/fontbakery/json)
- **[local test]** `fontbakery --list-subcommands` → `check-profile check-adobefonts check-fontbureau check-fontval check-fontwerk check-googlefonts check-iso15008 check-microsoft check-notofonts check-opentype check-typenetwork check-universal`. Running `fontbakery check-universal --json fb.json --ghmarkdown fb.md -l FAIL -n -C Font.ttf` on Python 3.14 wrote both reports. The JSON top level is `{"result": {"PASS": n, "FAIL": n, ...}, "sections": [...]}`; each check record has `key, result, severity, logs[{status, message{code, message}}], rationale, description, documentation, experimental, filename, module, proposal` — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/)
- CLI flags in 1.1.0: `-L/--list-checks`, `--configuration`, `-c/--checkid`, `-x/--exclude-checkid`, `-v`, `-l/--loglevel`, `-m/--loglevel-messages`, `--succinct`, `-F/--full-lists`, `-S/--show-sections`, `-g/--gather-by`, `-o/--order`, `-q`, `-n/--no-progress`, `-C/--no-colors`, `--timeout`, `--skip-network`, `--json`, `--badges`, `--ghmarkdown`, `--html`, `-J/--jobs`, `-j/--auto-jobs`, `-e/--error-code-on` (default FAIL) — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`cli.py`)

**Severity levels**
- Font Bakery status ordering: DEBUG 0, PASS 1, SKIP 2, INFO 3, WARN 4 ("may indicate a problem, but also may be OK"), FAIL 5 ("a problem detected in the font or family"), FATAL 6 ("extremely severe problem, which must be addressed immediately"), ERROR 7 ("something a programmer must fix") — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`status.py`)
- GF guide meanings: ERROR = a problem with the tool, not the font; FATAL = "would break the font-serving infrastructure"; FAIL = must be fixed; WARN = needs human judgement; SKIP = check not applicable; INFO = informational (e.g. file-size impact of hinting). For GF onboarding: "review all the WARN results, and fix all the FAILs" — [GF guide: QA](https://googlefonts.github.io/gf-guide/qa.html)

**Checks relevant to web and compatibility (IDs from the 1.1.0 profiles)**
- `universal` includes: `ots`, `required_tables`, `family/win_ascent_and_descent`, `family/vertical_metrics`, `os2_metrics_match_hhea`, `linegaps`, `mandatory_glyphs`, `whitespace_glyphs`, `whitespace_widths`, `whitespace_ink`, `unreachable_glyphs`, `valid_glyphnames`, `unique_glyphnames`, `gpos_kerning_info`, `gpos7`, `interpolation_issues`, `overlapping_path_segments`, `cmap/format_12`, `control_chars`, `file_size`, `hinting_impact`, `smart_dropout`, `integer_ppem_if_hinted`, `freetype_rasterizer`, `ttx_roundtrip`, `mandatory_avar_table`, `varfont/*` (consistent_axes, bold_wght_coord, duplicate_instance_names, instances_in_order, unsupported_axes, duplexed_axis_reflow), plus UFO/designspace source checks (`ufolint`, `designspace_has_default_master`, `designspace_has_consistent_glyphset`…) — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`profiles/universal.py`)
- `opentype` includes: `opentype/kern_table`, `opentype/unitsperem`, `opentype/fsselection`, `opentype/mac_style`, `opentype/font_version`, `opentype/code_pages`, `opentype/xavgcharwidth`, `opentype/vendor_id`, `opentype/postscript_name`, `opentype/name/*`, `opentype/family_naming_recommendations`, `opentype/fvar/axis_ranges_correct`, `opentype/fvar/regular_coords_correct`, `opentype/layout_valid_{feature,script,language}_tags`, `opentype/loca/maxp_num_glyphs`, `opentype/points_out_of_bounds`, `opentype/cff_call_depth`, `opentype/cff2_call_depth`, `opentype/gdef_*`, `opentype/varfont/*` — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`profiles/opentype.py`)
- The `ots` check runs `ots.sanitize(font.file, check=True, capture_output=True)` and reports `ots-sanitize-error` — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/) (`checks/ots.py`)
- **[local test]** A minimal `FontBuilder` TTF got 10 FAILs under `check-universal`: `opentype/code_pages`, `opentype/font_version`, `opentype/fsselection`, `opentype/monospace`, `opentype/name/match_familyname_fullfont`, `case_mapping`, `family/win_ascent_and_descent`, `no_mac_entries`, `smart_dropout`, `whitespace_glyphs` — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/)

### Inferences
- For the dashboard, Fontspector's documented `--json` report plus `--list-checks-json` (check metadata) look like the natural feed. Font Bakery's JSON (verified locally) gives a per-check `logs[].message.code`, which is stable enough to drive automatic fixes.
- The "web-critical" subset I would gate a release on is `ots`, `required_tables`, the vertical-metrics family of checks, `mandatory_glyphs`, `whitespace_*`, `gpos_kerning_info`, `interpolation_issues`, `opentype/layout_valid_*`, `opentype/fvar/*` and `varfont/*`. This is my judgement from the check names, not a published ranking.
- Use `universal` (not `googlefonts`) for a commercial lab unless the target is Google Fonts. The GF guide says `googlefonts` FAILs can be "only specific to Google Fonts API".

### Gaps
- **The Fontspector binary was not run in this research.** Its JSON report schema was never seen, and whether it matches Font Bakery's (`result` + `sections[].checks[]`) is unverified. The takeaway's recommendation rests on documentation plus the GF guide endorsement, so download `fontspector-1.9.3-aarch64-apple-darwin.tar.gz` and inspect a report before wiring the dashboard.
- No published Font Bakery or Fontspector ranking of "most important checks for the web" was found. The list above is inferred.
- `fontspector-py` is not published on PyPI under `fontspector` (checked 2026-12-20), so how to get the Python module is unclear. It may need building from source.
- Exact check counts per profile were not computed; regex counts over profile files are unreliable.

---

## 3. OpenType Sanitizer (OTS): what it rejects, Python usage, common rejection reasons

### Takeaway
OTS is the C++ library Chromium and Firefox run on every `@font-face` font. It parses, validates and re-serialises ("transcodes") the font, rejects anything structurally invalid, and drops tables it does not know. The `opentype-sanitizer` wheel (9.2.0) bundles a universal2 `ots-sanitize` executable and exposes `ots.sanitize(path, ...)`. Upstream OTS is at 9.3.0 (Aug 2026, with stricter CFF checks), so a local 9.2.0 pass may not exactly match current browsers.

### Cited Findings
- "The C library is integrated into Chromium and Firefox." OTS "parses and serializes OpenType files (OTF, TTF) and WOFF and WOFF2 font files, validating them and sanitizing them as it goes" — [khaledhosny/ots](https://github.com/khaledhosny/ots)
- Design: (1) parse; on failure reject; (2) validate; on failure reject; (3) serialise a new font ("transcoding"). Information OTS "doesn't know or can't parse is dropped from the transcoded font" — [OTS DesignDoc](https://github.com/khaledhosny/ots/blob/main/docs/DesignDoc.md)
- Fatal conditions: overlapping tables in the sfnt directory; table length, offset or alignment errors in the mandatory, glyph (`glyf`, `loca`, `CFF `) and hinting (`cvt `, `fpgm`, `prep`) tables; "a value error which is hard to fix (e.g., values which should be sorted are left unsorted)". Errors in `cvt `/`fpgm`/`prep` "should be treated as fatal". Common fixable value errors (e.g. weight > 900) are rewritten. Optional tables (`VORG`, `gasp`, `hdmx`, `LTSH`, `VDMX`) with non-structural errors are dropped. TrueType bytecode is not validated; CFF charstrings are — [OTS DesignDoc](https://github.com/khaledhosny/ots/blob/main/docs/DesignDoc.md)
- Per the DesignDoc (whose table list is out of date, see the conflict below, so this may be too), only these cmap subtables survive: 3-1-4, 3-10-12, 3-10-13, 3-0-4, 1-0-0, 0-0-4, 0-1-4, 0-3-4, 0-4-12, 0-5-14 (UVS). "All other types of subtables are not supported and do not appear in transcoded fonts" — [OTS DesignDoc](https://github.com/khaledhosny/ots/blob/main/docs/DesignDoc.md)
- **Conflict:** the DesignDoc table lists "All other tables: No" and EBDT/EBLC "No". The current `src/` tree, however, has parsers for `avar`, `cvar`, `fvar`, `gvar`, `hvar`, `mvar`, `vvar`, `stat`, `colr`, `cpal`, `math`, `kern` and Graphite (`feat`, `glat`, `gloc`, `silf`, `sill`). The v9.3.0 notes say "[ots] Accept bitmap-only fonts with EBDT/EBLC". The DesignDoc table is out of date — [OTS src/](https://github.com/khaledhosny/ots/tree/main/src), [OTS v9.3.0 release](https://github.com/khaledhosny/ots/releases/tag/v9.3.0)
- OTS v9.3.0 (2026-08-04) changes: validate CFF hint-operator ordering; reject CFF dicts with duplicate FDSelect; reject BCD numbers with huge exponents; limit COLRv1 paint nesting depth; fix validation bugs in CFF, cmap, layout, variations and Silf parsers; drop empty components from composite glyphs; stop forcing `caretOffset` to 0 in hhea/vhea; new `TABLE_ACTION_SANITIZE_SOFT` — [OTS v9.3.0 release](https://github.com/khaledhosny/ots/releases/tag/v9.3.0)
- Python package `opentype-sanitizer` 9.2.0 (uploaded 2024-11-06), wheels `py2.py3-none-macosx_10_9_universal2`, `…macosx_10_9_x86_64`, `…manylinux_2_17_x86_64`. Its last repo commit is "Update to OTS 9.2.0" (2024-11-06); no 9.3.0 wheel exists — [PyPI opentype-sanitizer JSON](https://pypi.org/pypi/opentype-sanitizer/json), [googlefonts/ots-python](https://github.com/googlefonts/ots-python)
- API: `ots.sanitize(*args, **kwargs)` runs "the embedded ots-sanitize executable with the list of positional arguments" and returns a `CompletedProcess` (`args, returncode, stdout, stderr`). `check=True` raises `ots.CalledProcessError`; `capture_output=True` captures output; other kwargs go to `subprocess.Popen`. CLI: `ots-sanitize path/to/font [dest]` or `python -m ots` — [PyPI opentype-sanitizer 9.2.0](https://pypi.org/project/opentype-sanitizer/9.2.0/) (`ots/__init__.py`), [khaledhosny/ots](https://github.com/khaledhosny/ots)
- **[local test]** `ots.sanitize('--version')` → `ots 9.2.0`; a fontTools-built TTF, its WOFF2 and its ttfautohint-hinted TTF all returned 0. `ots.sanitize(src, dest)` returned 0 and wrote the transcoded font to `dest`. `--help` is not a recognised option (rc 1, "Unrecognized option") — [PyPI opentype-sanitizer](https://pypi.org/project/opentype-sanitizer/9.2.0/)

### Inferences
- In the pipeline, run `ots-sanitize` on every built binary (TTF and WOFF2) as a hard gate. A non-zero return means the browser will reject the font and fall back. Also treat dropped tables as a signal: compare the table list before and after with the `dest` output argument.
- Likely real-world rejection causes, inferred from the fatal rules above and the v9.3 changelog: malformed CFF charstrings or dicts (bad subroutine nesting, hint operator order, FDSelect duplicates), broken offsets or lengths from buggy writers, unsorted arrays (cmap segments, coverage tables), invalid `cvt/fpgm/prep`, and bad hand-edited binaries.
- Since Chrome and Firefox ship newer OTS than 9.2.0, a 9.2.0 pass is necessary but not sufficient. For release QA, add a real-browser smoke test (Playwright loading each WOFF2 via the `FontFace` API and checking `status === 'loaded'`).

### Gaps
- I found no curated, empirical list of the most common OTS rejection messages. This needs collecting from issue trackers or our own corpus.
- The exact OTS version in current Chrome and Firefox builds was not verified.
- Whether OTS passes through or validates `GPOS`/`GSUB` FeatureVariations, avar2 and `VARC`/`glyf1` tables was not verified.

---

## 4. ttfautohint: availability, CLI, Python wrapper, 2026 recommendation for web

### Takeaway
ttfautohint is effectively frozen at 1.8.4 (Aug 2021). It still ships as a self-contained binary inside `ttfautohint-py` 0.6.1 (universal2 macOS), which now runs it as a subprocess. Google Fonts guidance: hint **static** TTFs with the latest ttfautohint, or ship unhinted with gasp 0x000A if results are poor. Do **not** hint variable fonts (the gftools builder default). It works on TrueType outlines only.

### Cited Findings
- "Current version: 1.8.4 (21st August 2021)". Official standalone Mac binary is "currently command line only", built for i386/x86_64. Development is in a public git repo — [ttfautohint home](https://freetype.org/ttfautohint/index.html)
- ttfautohint "takes a TrueType font as the input, removes its bytecode instructions (if any), and returns a new font where all glyphs are bytecode hinted using the information given by FreeType's auto-hinting module". "Only OpenType fonts with TrueType outlines are supported. OpenType fonts with a CFF or CFF2 table … won't work." It replaces `glyf` hints and `cvt`, `prep`, `fpgm`, and sets `gasp` — [ttfautohint docs](https://freetype.org/ttfautohint/doc/ttfautohint.html)
- `ttfautohint-py` 0.6.1 (uploaded 2026-07-15): "As of v0.6, it runs the ttfautohint executable as a subprocess" (earlier versions used ctypes). "The wheels include a precompiled ttfautohint executable", with FreeType and HarfBuzz statically linked. Wheels: `py3-none-macosx_10_9_universal2`, `py3-none-manylinux2014_x86_64` — [PyPI ttfautohint-py](https://pypi.org/project/ttfautohint-py/0.6.1/)
- Python API (`ttfautohint.ttfautohint(**kwargs)`) options: `in_file`/`in_buffer`, `out_file`, `control_file`/`control_buffer`, `reference_file`/`reference_buffer`/`reference_index`, `hinting_range_min=8`, `hinting_range_max=50`, `hinting_limit=200`, `hint_composites=False`, `adjust_subglyphs`, `increase_x_height=14`, `x_height_snapping_exceptions`, `windows_compatibility=False`, `default_script="latn"`, `fallback_script="none"`, `fallback_scaling`, `symbol`, `fallback_stem_width`, `ignore_restrictions`, `family_suffix`, `detailed_info`, `no_info`, `TTFA_info`, `dehint`, `epoch`, plus stem-width-mode options. `ttfautohint.run(args)` passes raw CLI args — [PyPI ttfautohint-py 0.6.1](https://pypi.org/project/ttfautohint-py/0.6.1/) (`ttfautohint/options.py`, `__init__.py`)
- **[local test]** The bundled executable is a universal (x86_64 + arm64) Mach-O reporting `ttfautohint 1.8.4.16-eb64` (a post-1.8.4 git snapshot). No `ttfautohint` console script is installed, so use `python -m ttfautohint` or the Python API. Hinting a test font with no Latin reference glyph failed ("No glyph for a standard character…"), and the wrapper then crashed with `AttributeError: 'NoneType' object has no attribute 'decode'` because it reads stderr that was not captured when `out_file` is a path. With `symbol=True` the hinted TTF gained `cvt `, `fpgm`, `prep`, `gasp` and passed OTS — [PyPI ttfautohint-py](https://pypi.org/project/ttfautohint-py/0.6.1/)
- GF guide, static fonts: "should be hinted using the latest version of ttfautohint. If the results look poor on Windows browsers, it's better to release the fonts unhinted with GASP table set to 'grayscale / symmetric smoothing' (0x000A) across the full PPEM range. ttfautohint often struggles to hint display or handwritten typefaces." Use `gftools fix-hinting` after hinting, `gftools fix-nonhinting` if unhinted — [GF guide: Static fonts](https://googlefonts.github.io/gf-guide/statics.html)
- GF guide, variable fonts: "auto-hinting often results in a worse rendering than no hinting at all. That is why GF recommend to not hint variable fonts in general." New families should be unhinted ("default setting of gftools builder"); use VTT only for special cases. For families already on GF, "If ttfautohint-vf produces bad results, we can release the family unhinted" — [GF guide: Variable fonts](https://googlefonts.github.io/gf-guide/variable.html)
- GF testing guide: compare hinted and unhinted output with `diff3proof --sample-mode waterfall` — [GF guide: Testing](https://googlefonts.github.io/gf-guide/testing.html)
- fontmake exposes ttfautohint through its `autohint` extra (`ttfautohint-py>=0.6.0`); gftools depends on ttfautohint-py directly and has `autohintTTF` config — [PyPI fontmake](https://pypi.org/project/fontmake/3.12.2/), [PyPI gftools](https://pypi.org/project/gftools/0.10.11/)

### Inferences
- 2026 recommendation for a web-focused lab: ship variable WOFF2 unhinted (run `gftools fix-nonhinting`, which adds the gasp/prep setup that `smart_dropout` expects). Offer ttfautohint as an optional step for static text-weight TTFs aimed at Windows. Gate it with a visual A/B (diff3proof waterfall) rather than applying it by default.
- Because ttfautohint needs script reference glyphs (e.g. "o" for latn), agent-generated partial glyph sets will fail unless `symbol=True` or `default_script`/`fallback_script` are set. Wrap the call and catch `TAError`/`AttributeError` (wrapper bug above).

### Gaps
- No primary-source statement was found on whether ttfautohint development continues (beyond the 2021 release and the 1.8.4.16 snapshot inside the wheel).
- The GF "Hinting" page URL (`gf-guide/hinting.html`) could not be fetched; the guidance above comes from the statics, variable and testing pages.

---

## 5. Python 3.14 compatibility on macOS arm64 (and what to pin with uv)

### Takeaway
As of 2026-12-20 every core package has a wheel that installs on CPython 3.14 / macOS arm64. Each is either a cp314 wheel, a stable-ABI (abi3) wheel, or a Python-agnostic binary wheel that bundles an executable. Two separate checks were run:

1. A wheels-only resolve of the full stack, including `fontbakery[googlefonts]`, fontc, babelfont and statmake. It succeeded, and only proves installability.
2. A smoke test of fonttools, skia-pathops, uharfbuzz, brotli, opentype-sanitizer, ttfautohint-py, plain `fontbakery`, ufo2ft, fontmake and gftools 0.10.11, which imported and ran on 3.14.4.

`fontbakery[googlefonts]` (with protobuf 3.20.3 and shaperglot 1.2.1), fontc, babelfont and statmake were resolved but never run on 3.14. Pinning **3.14** is viable for the core stack. The real constraint is not the Python version but that `fontbakery[googlefonts]` and current gftools cannot share one environment because of a protobuf conflict.

### Cited Findings

| Package | Latest | macOS arm64 wheel usable on 3.14 | Source |
|---|---|---|---|
| fonttools | 4.69.1 | `cp314-cp314-macosx_10_15_universal2` (+ `cp314t` free-threaded) and a pure `py3-none-any` | [PyPI](https://pypi.org/pypi/fonttools/json) |
| skia-pathops | 0.9.2 | `cp310-abi3-macosx_10_9_universal2` (stable ABI, so it works on 3.14) | [PyPI](https://pypi.org/pypi/skia-pathops/json) |
| uharfbuzz | 0.57.0 | `cp311-abi3-macosx_10_9_universal2`; `Requires-Python >=3.11` | [PyPI](https://pypi.org/pypi/uharfbuzz/json) |
| brotli | 1.2.1 | `cp314-cp314-macosx_10_15_universal2` | [PyPI](https://pypi.org/pypi/brotli/json) |
| opentype-sanitizer | 9.2.0 | `py2.py3-none-macosx_10_9_universal2` (bundles the `ots-sanitize` executable) | [PyPI](https://pypi.org/pypi/opentype-sanitizer/json) |
| ttfautohint-py | 0.6.1 | `py3-none-macosx_10_9_universal2` (bundles the `ttfautohint` executable) | [PyPI](https://pypi.org/pypi/ttfautohint-py/json) |
| fontbakery | 1.1.0 | pure `py3-none-any`; no Python classifiers declared | [PyPI](https://pypi.org/pypi/fontbakery/json) |
| ufo2ft / fontmake / glyphsLib / gftools / babelfont / statmake / ufoLib2 | see Q1 | pure `py3-none-any` | [PyPI gftools](https://pypi.org/pypi/gftools/json) (classifiers 3.10–3.14) |
| compreffor | 0.6.0 | `cp314-cp314-macosx_10_15_universal2` | [PyPI](https://pypi.org/pypi/compreffor/json) |
| cffsubr | 0.4.0 | `py3-none-macosx_10_9_universal2`; classifiers 3.10–3.14 | [PyPI](https://pypi.org/pypi/cffsubr/json) |
| freetype-py | 2.5.1 (Font Bakery pins `<2.4.0` → 2.3.0) | `py3-none-macosx_10_9_universal2` for both | [PyPI](https://pypi.org/pypi/freetype-py/json) |
| lxml 6.2.1, pillow 13.0.0, unicodedata2 18.0.0, pyclipper 1.4.0, pygit2 1.21.1, scipy 1.18.1, contourpy 1.4.0, cmarkgfm 2025.10.22 | — | cp314 arm64/universal2 wheels | [PyPI lxml](https://pypi.org/pypi/lxml/json), [PyPI pygit2](https://pypi.org/pypi/pygit2/json) |
| protobuf 7.37.1, zopfli 0.4.3 | — | `cp310-abi3` universal2 | [PyPI protobuf](https://pypi.org/pypi/protobuf/json) |
| fontc | 2.0.1 | `py3-none-macosx…universal2…arm64` (Rust binary) | [PyPI](https://pypi.org/pypi/fontc/json) |
| shaperglot (Font Bakery `googlefonts` extra) | 1.2.2 | **No** arm64 wheel for cp312+ and no sdist in 1.2.2 (arm64 only cp310/cp311). 1.2.1 has arm64 cp313 and cp314 wheels plus an sdist | [PyPI](https://pypi.org/pypi/shaperglot/json) |
| pycairo (fontTools `interpolatable` extra, PDF reports) | 1.29.2 | **sdist only**; needs system cairo | [PyPI](https://pypi.org/pypi/pycairo/json) |

- **[local test]** `uv pip compile --python-version 3.14 --python-platform aarch64-apple-darwin --only-binary :all:` over fonttools[woff,unicode,lxml,pathops,repacker], skia-pathops, fontbakery[googlefonts], opentype-sanitizer, ttfautohint-py, brotli, uharfbuzz, ufo2ft[compreffor,cffsubr], fontmake[json,pathops,autohint], glyphsLib, babelfont, gftools, statmake, fontc and ufoLib2 resolved 101 packages. The 3.13 resolution was identical. The resolver backtracked shaperglot to 1.2.1 and **gftools to 0.9.996 and protobuf to 3.20.3**, because `fontbakery[googlefonts]` requires `protobuf<4,>=3.7.0` while gftools 0.10.x requires `protobuf>=6.33.0`. Without the `googlefonts` extra, gftools 0.10.11 and protobuf 7.37.1 resolve — [PyPI fontbakery JSON](https://pypi.org/pypi/fontbakery/json), [PyPI gftools JSON](https://pypi.org/pypi/gftools/json)
- **[local test]** `uv run --python 3.14` with fonttools, skia-pathops, uharfbuzz, brotli, opentype-sanitizer, ttfautohint-py, fontbakery, ufo2ft, fontmake and gftools: all imported on CPython 3.14.4. `ots-sanitize` and `ttfautohint` executables ran, the fontBuilder → removeOverlaps → WOFF2 → OTS → uharfbuzz round trip worked, and `fontbakery check-universal --json` completed (details in Q1/Q2) — packages as above

### Inferences
- Recommended uv setup: `uv python pin 3.14` (3.13 resolves identically, so it is a fallback, not a requirement). `requires-python = ">=3.12,<3.15"`.
- Use two environments or tools:
  1. a **build** project (fonttools[woff,unicode,lxml,pathops,repacker], ufo2ft, fontmake, glyphsLib, gftools 0.10.x, opentype-sanitizer, ttfautohint-py, uharfbuzz, fontc);
  2. **QA** via the Fontspector binary, which needs no Python. If Font Bakery is needed, install plain `fontbakery` (universal profile) or isolate `fontbakery[googlefonts]` with `uvx`/a separate venv.
- Avoid the `interpolatable` extra (pycairo) unless Homebrew cairo is present, or use `gftools qa`/Fontspector's `interpolation_issues` instead.
- Avoid free-threaded 3.14t for this stack. Of the core packages checked, only fontTools publishes `cp314t` macOS wheels; skia-pathops and uharfbuzz ship only regular abi3 wheels. cp314t coverage of the wider dependency tree was not checked.

### Gaps
- Only import-level and smoke tests were run on 3.14. The full test suites of fontbakery 1.1.0, glyphsLib and gftools under 3.14 were not run. `fontbakery[googlefonts]` (protobuf 3.20.3 pure-Python, shaperglot 1.2.1), fontc, babelfont and statmake were resolved but never executed on 3.14.
- Whether uv's backtracking to shaperglot 1.2.1 stays stable as new versions are published was not verified.

---

## 6. Browser-side/JS libraries and which combination can compile a font in-browser for live preview with kerning

### Takeaway
**opentype.js cannot compile kerning.** Its writer emits CFF-flavoured OTF only, and GPOS writing is explicitly "NOT SUPPORTED" (no `kern` writer either). The candidates that can write a kerned font in the browser are (a) **Pyodide** (Python 3.14 in WASM), which bundles fontTools 4.62.1 + brotli, so fontBuilder + feaLib + WOFF2 work in a Web Worker, and (b) **Font Flux JS** (`font-flux-js` 2.11.10), which exports TTF/OTF/WOFF/WOFF2 with GPOS PairPos kerning but is **GPL-3.0-only**. **harfbuzzjs** is the right engine for shaping and measuring the result. **woff2-encoder/wawoff2** handle WOFF2. **fontkit**, **lib-font** and **Typr** are read-oriented.

### Cited Findings

**opentype.js**
- 2.0.2 released 2026-12-12 (2.0.1 2026-12-10; 2.0.0 2026-05-06 after a gap since 1.3.4 in 2021; "1.3.5" on 2026-04-29 was an accidental 2.0.0 prerelease). 2.0.2 adds GSUB context format 2 / chaining formats 1–2 parsing and GPOS Extension (type 9) parsing "so their kerning is applied". 2.0.1 adds a 128 MiB default `maxDecompressedSize` for WOFF — [opentype.js releases](https://github.com/opentypejs/opentype.js/releases), [npm opentype.js](https://registry.npmjs.org/opentype.js)
- 2.0.0 added parsing+writing of fvar, STAT and avar, CFF2 parsing, gvar/cvar parsing, variable-font rendering (gvar, avar, hvar, cvar), COLR/CPAL, SVG table, gasp, cmap formats 13/14, and "GSUB writing support for lookup type 5" — [opentype.js releases](https://github.com/opentypejs/opentype.js/releases)
- README: read/write OTF/TTF/WOFF (glyf and CFF reading), kerning via GPOS or `kern` at **render** time, ligatures (`features` "Currently only ligature features liga and rlig are supported"), TrueType hinting. "Craft a font": `new opentype.Font({familyName, styleName, unitsPerEm, ascender, descender, glyphs})` with `opentype.Glyph({name, unicode, advanceWidth, path})`, then `font.toArrayBuffer()`. WOFF2 input needs external decompression (e.g. wawoff2), because bundling Brotli would make the library ">10×" larger — [opentype.js README](https://github.com/opentypejs/opentype.js)
- Writer (`src/tables/sfnt.mjs` on `master`, read 2026-12-20): always writes `head, hhea, maxp, OS/2, name, cmap, post, CFF , hmtx` (+ `ltag`, `meta` when present). Optional tables written if present: `gsub, cpal, colr, stat, avar, cvar, fvar, gvar, gasp, svg`. No `glyf`/`loca` writer and no `GPOS`/`kern` in the writer list — [sfnt.mjs (master)](https://github.com/opentypejs/opentype.js/blob/master/src/tables/sfnt.mjs)
- `src/tables/gpos.mjs`: "// GPOS Writing … // NOT SUPPORTED"; `subtableMakers` is an empty array — [gpos.mjs (master)](https://github.com/opentypejs/opentype.js/blob/master/src/tables/gpos.mjs)

**Font Flux JS (Glyphr Studio family)**
- npm `font-flux-js` 2.11.10 (2026-12-17; package created 2026-03-26), license **GPL-3.0-only**, deps `pako` + `brotli-wasm`. "Parses OpenType/TrueType fonts into editable JSON and exports imported or authored fonts" — [npm font-flux-js](https://www.npmjs.com/package/font-flux-js), [npm registry JSON](https://registry.npmjs.org/font-flux-js)
- `.export({format: 'sfnt'|'woff'|'woff2'|'cff'|'ttf'|'otf'})`, `.convertOutlines('truetype'|'cff')`, `.validate()`, `.addKerning()`, `.addSubstitution()`. Kerning export writes "individual pairs as GPOS PairPos Format 1 and any kerningClasses[] groups as GPOS PairPos Format 2" by default, with options for kern formats or `gpos+kern` — [Font Flux docs: Creating Kerning](https://www.glyphrstudio.com/fontfluxjs/docs/creating-kerning.html), [npm font-flux-js](https://www.npmjs.com/package/font-flux-js)
- Limits: CFF2 outline edits rejected; "No general outline-delta compiler" for variations; GPOS mark/cursive authoring "remains raw-table work"; TT→CFF conversion is static-only and flattens composites — [Font Flux docs](https://www.glyphrstudio.com/fontfluxjs/docs/), [Creating an OTF](https://www.glyphrstudio.com/fontfluxjs/docs/creating-otf.html)

**harfbuzzjs (shaping + subsetting WASM)**
- npm `harfbuzzjs` 1.6.4 (2026-10-22), MIT. v1 introduced breaking API changes. API: `new hb.Blob(arrayBuffer)` → `new hb.Face(blob)` → `new hb.Font(face)`; `new hb.Buffer(); buffer.addText(...); buffer.guessSegmentProperties(); hb.shape(font, buffer)`; `buffer.getGlyphInfos()/getGlyphPositions()`; `font.glyphToPath(gid)` (SVG path). Compiled with `-DHB_TINY` (some functions removed; instructions for re-enabling) — [harfbuzzjs README](https://github.com/harfbuzz/harfbuzzjs), [npm harfbuzzjs](https://registry.npmjs.org/harfbuzzjs)
- The 1.6.4 package ships `harfbuzz.wasm` (~444 KB) and `harfbuzz-subset.wasm` (~683 KB). The TypeScript typings expose `Blob`, `Face` (axis infos, feature/script/language tags, names, color layers/palettes), `Font`, `Buffer`, `FontFuncs` (custom glyph/kerning callbacks), `DrawFuncs`, `PaintFuncs`, `Variation`, `Feature`. **No subset API** is exposed in the typings or README — [npm harfbuzzjs 1.6.4 tarball](https://www.npmjs.com/package/harfbuzzjs?activeTab=code)
- Subsetting wrappers over hb-subset WASM: `subset-font` 2.10.0 (2026-12-01, BSD-3-Clause, "Create a subset of a TTF/WOFF/WOFF2 font using the wasm build of harfbuzz/hb-subset"); `hb-subset-wasm` 0.5.0 (2026-11-01, MIT, "optimized for Cloudflare Workers") — [npm subset-font](https://www.npmjs.com/package/subset-font), [npm hb-subset-wasm](https://www.npmjs.com/package/hb-subset-wasm)

**WOFF2 in the browser**
- `wawoff2` 2.0.1 (last published 2022-01-19, MIT), from the fontello org; the opentype.js README uses its `Module.decompress` — [npm wawoff2](https://www.npmjs.com/package/wawoff2), [opentype.js README](https://github.com/opentypejs/opentype.js)
- `woff2-encoder` 2.0.0 (2025-01-29; `beta` tag 3.0.0-beta.1), MIT: TypeScript + WASM `compress(buffer) → Promise<Uint8Array>` and `decompress(buffer)`, with a lighter `woff2-encoder/decompress` entry — [npm woff2-encoder](https://www.npmjs.com/package/woff2-encoder)
- No npm package named `woff2-wasm` or `wasm-woff2` exists (registry 404, 2026-12-20) — [npm registry](https://registry.npmjs.org/woff2-wasm)

**Pyodide**
- npm `pyodide` latest is 314.0.8 (2026-11-13). Its lock file lists Python 3.14.2 on emscripten 5.0.3 and **bundles** **fonttools 4.62.1**, **brotli 1.2.0**, lxml 6.1.3 and pyclipper 1.4.0. **Not bundled:** skia-pathops, uharfbuzz, freetype-py, zopfli, ufoLib2, defcon, fontParts, ufo2ft, fontmake, glyphsLib, compreffor, cffsubr, unicodedata2 — [pyodide-lock.json v314.0.8](https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json), [npm pyodide](https://www.npmjs.com/package/pyodide)
- `fontello-cli` 0.6.2 was last published 2020-12-04 — [npm fontello-cli](https://www.npmjs.com/package/fontello-cli)

**Read-oriented libraries**
- fontkit 3.1.1 (2026-12-15, MIT): reads TTF/OTF/WOFF/WOFF2/TTC/DFont; advanced substitution/layout; variation fonts via `font.getVariation(...)`; "Font subsetting support" via `font.createSubset()` … `subset.encode()`. Not a general font writer — [fontkit README](https://github.com/foliojs/fontkit), [npm fontkit](https://registry.npmjs.org/fontkit)
- lib-font 3.0.6 (2026-11-23): "A JS based OpenType font inspector" — [npm lib-font](https://www.npmjs.com/package/lib-font)
- Typr.js: the original npm `typr.js` is 1.0.0 from 2018. A maintained TypeScript fork `@fredli74/typr` 0.3.10 (2026-11-12, MIT) is "TypeScript fork of photopea/Typr.js" — [npm typr.js](https://www.npmjs.com/package/typr.js), [npm @fredli74/typr](https://www.npmjs.com/package/@fredli74/typr)
- `fonteditor-core` 2.6.3 (2025-08-27) exists on npm but was not evaluated — [npm fonteditor-core](https://www.npmjs.com/package/fonteditor-core)

### Inferences
- **Recommended live-preview combination (kerning-correct):**
  - *Option A (simplest, MIT/Apache-clean):* compile on the Python backend with fontTools/ufo2ft (latency not benchmarked). Stream TTF bytes over WebSocket, load with `new FontFace(name, bytes)` + `document.fonts.add()`, and use harfbuzzjs in the browser to shape and measure (e.g. kerning overlays, metrics). This matches the "agents + dashboard" architecture.
  - *Option B (fully client-side, permissive licences):* Pyodide in a Web Worker running `fontTools.fontBuilder` + `feaLib.addOpenTypeFeaturesFromString` for `kern`/`mark`, emitting TTF (or WOFF2 via brotli). Then `FontFace` plus harfbuzzjs. The hard blockers are skia-pathops and uharfbuzz (compiled, not in Pyodide), so there is no overlap removal; preview fonts keep overlaps, which browsers render fine. Pure-Python ufoLib2/ufo2ft might load via micropip (untested, see Gaps). Pyodide download size and start-up cost need measuring.
  - *Option C (pure JS, GPL):* Font Flux JS authoring with `addKerning()` + `export({format:'ttf'})`. Viable only if the dashboard can be GPL-3.0 or Font Flux is kept in a separately distributed component; get legal review.
  - *Not viable for kerning:* opentype.js `toArrayBuffer()` (no GPOS/kern written). opentype.js is still useful for reading and drawing paths.
- Any browser-loaded font passes through the browser's OTS, so the preview loop doubles as a quick sanitizer check: listen for `FontFace.load()` rejection.
- opentype.js writes fvar/gvar alongside CFF outlines, but gvar only applies to TrueType `glyf` outlines, so variable-font writing in opentype.js is likely unusable. This is an inference and was not tested.
- Pyodide's `314.x` version string appears to track the CPython version (it ships Python 3.14.2). This is inferred from the numbers; no announcement was read.
- `fontello-cli` (from the same fontello org as wawoff2) is an icon-font tool, not relevant to text-font compilation. This is inferred from its name and age; its README was not read.

### Gaps
- Neither Pyodide-fontTools nor Font Flux JS was tested end to end in a browser for kerned output.
- The opentype.js writer analysis used the `master` branch on 2026-12-20, not the 2.0.2 tag specifically. The release notes for 2.0.1/2.0.2 mention no GPOS writer, so this is likely the same.
- Payload sizes and start-up times (Pyodide + fontTools, harfbuzz WASM, Font Flux) were not measured.
- `fonteditor-core` capabilities were not evaluated.
- Whether the pure-Python wheels ufoLib2, ufo2ft, glyphsLib and fontmake (and their deps, e.g. `fs`, `attrs`, `cattrs`) install and run in Pyodide via `micropip` was not tested. ufo2ft's compreffor/cffsubr extras (CFF output) certainly won't, being compiled.

---

## 7. Fontra (and Glyphr Studio): architecture, formats, features, automation APIs, variable fonts, license, integration potential

### Takeaway
Fontra is a GPL-3.0 browser-based font editor: a Python server (asyncio, pluggable storage backends) plus a JavaScript client talking JSON over WebSocket. It reads and writes designspace/UFO and its own JSON-based `.fontra` folder format, reads TTF/OTF/TTX, and handles .glyphs via a plugin. It has strong variable-font editing (axes, avar, avar2, per-glyph local axes, live interpolation, kerning, features). Extension points are real: JS editor plugins and Python entry points for backends, project managers, web content and `fontra-workflow` actions. A Python scripting client is still on the roadmap. The best fit is to use it as a human editing surface over the same UFO/designspace source the agents write, or as an architectural reference. Embedding its code in a proprietary product triggers GPL obligations.

### Cited Findings
- Development moved to `github.com/fontra/fontra`; `googlefonts/fontra` is "Archived Google Fonts org copy of fontra repo, moved to @fontra org". License: GNU GPL v3.0. Homepage fontra.xyz — [fontra/fontra](https://github.com/fontra/fontra), [googlefonts/fontra (archived)](https://github.com/googlefonts/fontra)
- Architecture: "Fontra client — runs in the browser, written in JavaScript; Fontra server — runs locally or on a remote machine, written in Python". Roadmap items marked done: "Client/server communication via JSON objects over a WebSocket", "Pluggable client views", "Pluggable read/write storage backends", "Client-agnostic and storage-agnostic server centerpiece", "Asynchronous programming model using async/await" — [fontra/fontra README](https://github.com/fontra/fontra)
- Install: Fontra Pak (self-contained app) for macOS, Windows and Linux x86_64, also as Flatpak. From source: Python ≥3.11, Node ≥24; `fontra --launch filesystem /path/to/folder` serves at `http://localhost:8000/`; `--dev` adds JS auto-bundling — [fontra/fontra README](https://github.com/fontra/fontra)
- I/O (done): read/write .designspace and .ufo with automatic reload on external changes; read .ttf/.otf (including variable) and .ttx; reload on external .fontra/.glyphs/.glyphspackage changes; read .glyphs/.glyphspackage and partial write via `fontra-glyphs`; write .ttf/.otf "Via 'export as' in Fontra Pak". Direct in-place TTF/OTF editing is "not planned" — [fontra/fontra README](https://github.com/fontra/fontra)
- Export as: TrueType, OpenType, Fontra (.fontra), Designspace + UFO, UFO, RCJK. Tips include exporting a CFF2 variable font — [Fontra Docs: Export as](https://docs.fontra.xyz/reference/menu/file/export-as)
- Export pipeline: "FontMake integration (in Fontra Pak)" done; "`fontc` integration" and "Incremental compilation using `fontc`" not yet; "Experimental `glyf1` export (Via fontra-compile)". `fontra-compile` is a "work in progress proof of concept" focused on outlines and variable components, initially glyf-1 only, with CLI `fontra-compile source.designspace out.ttf [--glyph-names A,B,C]` — [fontra/fontra README](https://github.com/fontra/fontra), [fontra/fontra-compile](http://github.com/fontra/fontra-compile)
- Features (done): live text entry with `/glyphname`, proper text shaping, RTL, OpenType features applied, mark/cursive positioning emulation, display and edit kerning, edit OpenType features, edit variation axes, avar and avar-2 visual editing, status field definitions, local (per-glyph) variation axes and sources, variable components, quadratic curves as first-class, remove overlap/boolean ops, multi-window real-time propagation, URL-encoded view state — [fontra/fontra README](https://github.com/fontra/fontra)
- Scripting (not yet done): "A Python scripting library that talks directly to the Fontra server", "JS scripting for in-browser automation", "Python scripting for in-browser automation via WASM/PyOdide" — [fontra/fontra README](https://github.com/fontra/fontra)
- Plugins (docs updated 2026-12-09):
  - **Editor plug-ins (JS):** a folder with `plugin.json` + ES module, loaded by URL (GitHub `owner/repo` via jsDelivr, or a full URL), receiving an `editor` object (`fontController.getGlyph`, `sceneController.editLayersAndRecordChanges(fn)` for undoable edits, `addSidebarPanel`, `addEditTool`, visualization layers). They "cannot import Fontra's own modules", the editor internals "can change", and they load in the glyph editor only.
  - **Server plug-ins (Python entry points):** `fontra.filesystem.backends` (file formats, implementing `ReadableFontBackend`/`WritableFontBackend` from `fontra/core/protocols.py`), `fontra.projectmanagers` (new `fontra <name>` subcommands with routes and auth, e.g. fontra-rcjk, "Fontra Hive"), `fontra.webcontent` (static files), `fontra.workflow.actions` (actions for `fontra-workflow`, e.g. `@registerFilterAction` with `async def processGlyph`).
  — [Fontra Docs: Writing plug-ins](https://docs.fontra.xyz/how-tos/writing-plugins/)
- Backend protocol operations (secondary source, DeepWiki over the archived repo): `getGlyph`, `getFontInfo`, `getAxes`, `getSources`, `getGlyphMap`, `getKerning`, `getFeatures`, `getCustomData`, `getUnitsPerEm`. DesignspaceBackend (UFO/designspace, file watching), FontraBackend (JSON storage, batched delayed writes), OTFBackend (read-only, reconstructs sources from variation tables), WorkflowBackend — [DeepWiki: Fontra font backends (secondary)](https://deepwiki.com/googlefonts/fontra/4.1-font-backends)
- `.fontra` structure (secondary source, DeepWiki describing fontc's parser): a directory with `font-data.json` (UPM, axes), `glyph-info.csv` (`glyphName;codepoint,…`) and `glyphs/*.json` per glyph. fontc's README builds `.fontra` inputs — [DeepWiki: fontc Fontra files (secondary)](https://deepwiki.com/googlefonts/fontc/3.3-fontra-files), [googlefonts/fontc](https://github.com/googlefonts/fontc)
- PyPI's `fontra` (0.5.2) is an **unrelated** project ("Font indexing and querying support like fontconfig", repo NCBM/fontra). The editor is not distributed on PyPI under that name — [PyPI fontra JSON](https://pypi.org/pypi/fontra/json)

**Glyphr Studio**
- Glyphr Studio v2: "web-based font editor, optimized for typeface design beginners or hobbyists". Runs without a back end (HTML/JS/CSS, Vite build). The only external UI library is "FontFlux JS, for importing and exporting OTF files"; boolean ops via bezier-boolean. v2.0.0 released Dec 2023 and became the default in Jan 2024. License **GPL 3.0** — [Glyphr-Studio-2](https://github.com/glyphr-studio/Glyphr-Studio-2)
- babelfont can read Glyphr Studio 2 projects (partial) — [PyPI babelfont](https://pypi.org/project/babelfont/3.2.2/)

### Inferences
- **Integration pattern (low coupling, licence-safe):** run Fontra (Fontra Pak or `fontra --launch filesystem sources/`) as a separate process pointed at the lab's UFO/designspace folder. Fontra reloads on external file changes, so agents writing UFOs via ufoLib2 show up live for human designers and designer edits land back in UFO. The lab dashboard links or iframes into Fontra rather than importing its code. Communicating over files or HTTP with an unmodified GPL program generally does not make the dashboard a derivative work. This needs legal confirmation.
- **Deeper integration options:** a custom `fontra.projectmanagers` plugin (e.g. a "lab" subcommand with auth and lab-specific routes) or `fontra.workflow.actions` for batch transforms. These are Python packages running in Fontra's process, so they are likely GPL-covered when distributed.
- **As reference architecture:** async Python server + JSON/WebSocket + pluggable backends + browser canvas is a proven pattern for the lab's own dashboard. The backend protocol (getGlyph/putGlyph, getKerning, getFeatures…) is a good model for an agent-facing API.
- Glyphr Studio is beginner-oriented and GPL. It is more useful as a reference for a no-backend editor than as an integration target.

### Gaps
- Fontra Pak's current release version and date were not retrieved.
- The `.fontra` format spec was only seen through secondary (DeepWiki) descriptions. fontc 2.0.1's `.fontra` support level (kerning, features) is unverified; the DeepWiki page reporting "no kerning/feature support" may be stale.
- No documentation was found for Fontra's WebSocket RPC protocol as a stable external API. Driving Fontra headlessly from agents would rely on internals.

---

## 8. Source formats for an automated pipeline: UFO 3 + designspace 5 vs .glyphs vs .fontra; Google Fonts recommendations

### Takeaway
Use **UFO 3 masters + designspace 5** as the single source of truth for an agent-driven pipeline. It is the format every open-source compiler (fontmake/ufo2ft, fontc, gftools builder), Fontra (read/write with live reload) and Font Bakery's source checks consume natively. Google Fonts accepts .ufo or .glyphs/.glyphspackage as "true sources" and requires anything else to be converted to UFO in the build. `.glyphs` is fine if designers live in Glyphs (glyphsLib converts both ways). `.fontra` is promising but its compiler support is still partial.

### Cited Findings
- GF onboarding: sources must be "the 'true' sources that are used for active development of the font, rather than an interchange format (for example, a `.ufo` exported only to run the build tools)". Common formats: `.ufo`/`.ufoz`, `.glyphs`/`.glyphspackage`, FontCreator, FontForge, FontLab. "`.glyphspackage` is preferred over `.glyphs` due to it being easier to work with in version control." Any format other than `.glyphs`, `.glyphspackage` and `.ufo` needs a build script that converts to UFO, with the UFOs committed. Fonts are built with fontmake. They must pass the Fontspector `googlefonts` profile — [GF guide: Onboarding](https://googlefonts.github.io/gf-guide/onboarding.html)
- GF build policy: "all Google Fonts projects must be built using a reproducible, libre toolchain. We do not onboard binaries exported from font editors." The builder takes `.glyphs`, `.ufo` and `.designspace` — [GF guide: Build](https://googlefonts.github.io/gf-guide/build.html)
- GF repo layout: `sources/` holds design sources plus `config.yaml` and/or `build.sh` ("allows the fonts to be built in one command"); `fonts/{otf,ttf,webfonts,variable}`; `requirements.txt`; tagged releases — [GF guide: Upstream](https://googlefonts.github.io/gf-guide/upstream.html)
- The GF project template accepts "Glyphs format or UFO/Designspace formats" referenced from `sources/config.yaml` — [googlefonts-project-template](https://github.com/googlefonts/googlefonts-project-template/)
- Older GF guidance: if UFO is the preferred source, "integrate ufoNormalizer into your workflow with 'git hooks' so that the UFOs saved are always in the same order and disk layout". glyphsLib means a UFO export isn't needed alongside .glyphs — [gf-docs Project Checklist](http://googlefonts.github.io/gf-docs/ProjectChecklist/)
- Designspace 5 in fontTools: discrete axes, axis labels and location labels (STAT), several variable fonts per document (`VariableFontDescriptor` + axis subsets), and 5.1 `AxisMappingDescriptor` input/output locations for avar2 — [designspaceLib @4.69.1](https://github.com/fonttools/fonttools/blob/4.69.1/Lib/fontTools/designspaceLib/__init__.py)
- fontc inputs: `.designspace`, `.glyphs`, `.fontra` — [googlefonts/fontc](https://github.com/googlefonts/fontc)
- Fontra reads/writes designspace+UFO and .fontra and reloads on external changes. It reads .glyphs/.glyphspackage and writes them partially (fontra-glyphs) — [fontra/fontra README](https://github.com/fontra/fontra)
- glyphsLib provides `to_designspace`/`to_ufos` and `to_glyphs` for round-tripping — [PyPI glyphsLib](https://pypi.org/project/glyphsLib/6.17.2/)
- Font Bakery's universal profile includes UFO/designspace source checks (`ufolint`, `ufo_required_fields`, `ufo_recommended_fields`, `designspace_has_sources`, `designspace_has_default_master`, `designspace_has_consistent_glyphset`, `designspace_has_consistent_codepoints`, `designspace_has_consistent_groups`) — [PyPI fontbakery 1.1.0](https://pypi.org/project/fontbakery/1.1.0/)

### Inferences
- **Why UFO 3 + designspace 5 for agents:**
  - one `.glif` XML file per glyph and plist metadata give small, reviewable git diffs and safe concurrent edits by several agents on different glyphs;
  - ufoLib2 gives a typed Python object model;
  - in-memory UFOs feed ufo2ft directly (Q1);
  - designspace 5 carries axes, STAT labels, instances, several VFs and avar2 in one document;
  - every compiler and editor in this stack consumes it.
  
  Add ufoNormalizer (or ufoLib2's deterministic writing) as a pre-commit hook.
- **.glyphs/.glyphspackage:** best if human designers work in Glyphs.app. Agents can still edit through glyphsLib, but semantics (smart components, custom parameters) are app-defined and round-trips are lossy at the edges. Prefer `.glyphspackage` for git.
- **.fontra:** a JSON-per-glyph format that is attractive for web tooling. It has no independent spec found, and compiler support is partial (fontc, fontra-compile PoC). Keep it as an editor-side format, not the canonical source, until fontc's support is confirmed.
- Kerning and features in UFO live in `kerning.plist`/`groups.plist`/`features.fea`. ufo2ft's kern/mark feature writers generate GPOS from those plus anchors, so agents should edit groups, kerning and anchors rather than raw FEA where possible.

### Gaps
- No explicit 2026 Google Fonts statement was found ranking UFO vs .glyphs vs .fontra for automated pipelines. GF accepts both UFO and Glyphs and does not mention .fontra.
- Whether fontc 2.0.1 fully supports designspace 5 features (discrete axes, several VFs, avar2) matching fontmake was not verified (see fontc_crater).
