# Web font compatibility, delivery and performance: "maximum compatibility" requirements for a custom font that starts on the web and expands to apps, desktop, email, Office and PDF (status as of December 2026)

Conventions: all caniuse percentages were read in December 2026 (global usage, "supported + partial"). caniuse lists the current Safari line as 27.x. Every source older than 2025 is labeled with its year. The Microsoft OpenType specs ([49], [50]) are OpenType 1.9.1 pages published in 2024 (the OS/2 page was updated March 2025). Numbered links are inline citations. Items tagged "(practice, not sourced)" are common industry practice that no fetched source backs.

---

## 1. Format support: WOFF2, legacy fallbacks, variable fonts, color fonts, Incremental Font Transfer (IFT)

### Takeaway
WOFF2 alone covers about 97.4% of global browser usage, and the remaining gap is IE11 and Opera Mini, which get the system fallback. WOFF, TTF and EOT fallbacks are no longer worth shipping for the web. Variable fonts are just as universal (97.3%), but WebKit bugs with `opsz`, `slnt` and `ital` were reported through 2025. Some WebKit variable-font fixes landed in 2026, and the status in Safari 27 is unverified. COLRv1 is not supported in Safari at all, so a color font needs a COLRv0 fallback. IFT is a W3C Candidate Recommendation Draft and runs only behind a flag in Chrome 159. It is not production-ready in 2026.

### Cited Findings
**WOFF2 and legacy formats**
- WOFF2 global support is 97.36%: Chrome 36+, Edge 14+, Firefox 39+, Safari 12+ (partial in 10–11.1), iOS Safari 10+, Samsung Internet 4+. It is not supported in IE 5.5–11, Opera Mini (all versions) or Android Browser ≤4.4.4 [1](https://caniuse.com/woff2).
- In the 2025 Web Almanac crawl, WOFF2 accounted for about 65% of font requests (65.2% desktop, 65.4% mobile). WOFF had 16.0%/15.8%, TTF 6.7%/6.8%, `application/octet-stream` (wrong MIME type) 6.7%/6.6% and "other" 5.5% [13](https://almanac.httparchive.org/en/2025/fonts).
- **Different counting bases (watch out):** the 2024 Almanac reported WOFF2 "on 81% of desktop and 78% of mobile websites" (its figure caption says "percentage of requests"). The 2025 figure of 65% is a share of font requests. The two years are not directly comparable, and the drop should not be read as a decline [14](https://almanac.httparchive.org/en/2024/fonts); [13](https://almanac.httparchive.org/en/2025/fonts).
- The 2025 Almanac says EOT is "practically extinct", and OTF and SVG fonts "have effectively vanished from the public web". Its advice is to "use WOFF2 for your web fonts, and drop the older formats unless you have a very specific need" [13](https://almanac.httparchive.org/en/2025/fonts).
- web.dev (2022) says WOFF2 "compresses 30% better than WOFF" because it uses Brotli. It quotes Bram Stein in the 2022 Almanac: "Use only WOFF2 and forget about everything else… If you can't, consider not serving any web fonts to those older browsers at all" [41](https://web.dev/articles/font-best-practices).
- At the 10th percentile, WOFF2 files are almost twice the size of TTF files, likely because of WOFF2 dictionary overhead. At the 90th percentile, TTF files are about twice the size of WOFF2 files (2024) [14](https://almanac.httparchive.org/en/2024/fonts).
- Outline formats in 2025: about 92–93% of fonts loaded on the web use TrueType `glyf` outlines and about 7% use CFF. CFF2 appears in 0.01–0.02% of fonts [13](https://almanac.httparchive.org/en/2025/fonts).

**Variable fonts**
- Variable font support is 97.33%: Chrome 66+ (partial in 62–65), Edge 17+, Firefox 62+, Safari 11+, iOS 11+, Samsung 8.2+. There is no support in IE or Opera Mini [2](https://caniuse.com/variable-fonts).
- Adoption: 39.4% of desktop and 41.3% of mobile sites used at least one variable font in 2025, up from about 33% and 34% in 2024. Four families account for almost 60% of variable-font requests: Noto Sans JP, Roboto, Open Sans and Montserrat [13](https://almanac.httparchive.org/en/2025/fonts).
- Axes used: `wght` is adjusted on 57–61% of pages that use variable fonts. The high counts for `FILL`, `opsz` and `GRAD` (35–39% and 27%) are largely an artifact of the Material Symbols icon font. `wdth` is used on about 17% of these pages, `slnt` on 19% (desktop) and 24% (mobile). Animating variable-font axes happens on about 0.3% of all pages [13](https://almanac.httparchive.org/en/2025/fonts).
- **WebKit bug 209565** (opened 2020, still active in 2025 comments) covers several problems. Variable fonts with `slnt` or `ital` axes get a synthesized slant. `font-style: oblique Xdeg` does not correctly flip the sign for `slnt`. `font-style: italic` activates `ital=1` and then adds roughly 20° of synthesized slant on top. A workaround that works in both WebKit and Chromium was not found, and Stephen Nixon (2025) advises "use split-out roman vs italic variable fonts" [35](https://bugs.webkit.org/show_bug.cgi?id=209565).
- **WebKit bug 258944** (2023): Safari ignores an explicit `opsz` value in `font-variation-settings` and behaves as if `auto` optical sizing were forced [36](https://bugs.webkit.org/show_bug.cgi?id=258944). **WebKit bug 283836** (Nov 2024, status NEW): Source Serif 4 renders in WebKit "as if it is not variable at all" for `opsz` and weight, on iOS 16 and 18 and in GNOME Web [37](https://bugs.webkit.org/show_bug.cgi?id=283836).
- A 2023 WebKit fix covered `text-rendering: optimizeLegibility` overriding `opsz` in Core Text [39](https://github.com/WebKit/WebKit/pull/12301). WebKit bug 267358 (Inter with a `slnt` axis not rendering italics on MDN) was marked fixed in June 2026 [38](https://bugs.webkit.org/show_bug.cgi?id=267358).
- MDN says font characteristics set with `font-variation-settings` override the matching basic properties, but "in some browsers, this is currently only true when the `@font-face` declaration includes a `font-weight` range." It also notes that variable fonts need an up-to-date OS: a recent FreeType on Linux, and macOS 10.13 or later [33](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variation-settings).

**Color fonts**
- COLRv1 support is 81.12%: Chrome/Edge 98+, Firefox 107+, Samsung 18+. **Safari is not supported in any version, including 27.4 and the Technology Preview**, and neither is iOS Safari [3](https://caniuse.com/colr-v1).
- COLRv0 support is 97.36%, including Safari 11+. Safari 17.0–17.1 regressed and then fixed it in 17.2 [4](https://caniuse.com/colr).
- `font-palette` support is 96.46% (Chrome 101+, Safari 15.4+, Firefox 107+) [10](https://caniuse.com/css-font-palette).
- Only 0.05–0.06% of websites used a color font in 2025. By requests, the formats were roughly 58–60% SVG, 25% COLRv0, 16% COLRv1, and a few percent CBDT/sbix. Noto Color Emoji appears on about 73% of desktop pages that use a color font. More than 95% of color fonts have zero or one palette [13](https://almanac.httparchive.org/en/2025/fonts).
- The IFT spec gives an example of using font tech keywords to choose a color format, with one URL marked `tech(incremental, color-COLRv1)` and another `tech(incremental, color-COLRv0)` [15](https://www.w3.org/TR/IFT/).

**Incremental Font Transfer (IFT)**
- W3C status: Candidate Recommendation Draft, 13 October 2026. The status section says "There is currently no implementation report. A test suite is under development." [15](https://www.w3.org/TR/IFT/). History: first public WD in September 2021, CR Snapshot on 31 July 2025, CR Drafts on 18 Nov 2025 and 13 Oct 2026 [16](https://www.w3.org/standards/history/IFT/).
- How it works: sites opt in per `@font-face` with `src: url(...) tech(incremental)`, can combine it with `unicode-range`, or can use `@when font-tech(incremental)`. IFT "improves on unicode-range by avoiding damage to layout (kerning, ligatures, etc)" [15](https://www.w3.org/TR/IFT/).
- Chrome: "as of Chrome stable version 159 the experimental IFT client can be enabled via chrome://flags (by enabling the Experimental Web Platform features setting)". Listed limitations: font layout features are not in the build yet (small caps fails), text flashes because there is no caching, shaping and network optimizations are pending, and the dedicated flag is pending (email from Garret Rieger, 10 Dec 2026) [17](https://lists.w3.org/Archives/Public/public-webfonts-wg/2026Dec/0003.html). A dedicated `incremental-font-transfer` flag was committed on 1 Dec 2026 [19](https://github.com/chromium/chromium/commit/68205b0a9d46766ca231c9cc7f4cea944c626a83).
- Chromium tracking issue status: variable axes done, font features in progress, extended-subset cache at the spec stage, multiple IFT fallbacks not started. The feature was moved to "experimental" so it is "good enough to test out as GoogleFonts and Spotify develop IFT encoded fonts" [18](https://issues.chromium.org/issues/498722796).
- Web Fonts WG minutes (27 Oct 2026): Chrome Canary had 5 conformance failures out of roughly 20–40 tests. The conformance test suite was estimated at "couple months". There was an action item to "Ping browsers for standards positions", which implies Mozilla and WebKit had not published positions yet [20](https://www.w3.org/2026/10/27-webfonts-minutes.html).
- Google's Chrome Platform Status entry claims "typical savings of 50% or more compared to the subsetting approach" (vendor claim, read via a mirror) [21](https://chromestatuslite.com/feature/5135917565214720).

### Inferences
- **REQ-FMT-1:** Ship a single `format("woff2")` source per face. Do not ship WOFF, TTF, EOT or SVG for the web. Browsers without WOFF2 (IE11, Opera Mini) get the metric-matched system fallback.
- **REQ-FMT-2:** Build with TrueType (`glyf`) outlines. This matches 93% of the web, works best with ttfautohint and VTT, and is the safer option for Office embedding (see section 7). Avoid CFF2 because almost nothing in the wild uses it.
- **REQ-FMT-3 (conservative default, since the bug status in Safari 27 is unverified):** Publish a variable font, but test it in WebKit. Ship upright and italic as **separate variable files** (each with `wght`, plus `wdth`/`opsz` if used) instead of a single `slnt`/`ital` axis, to avoid WebKit bug 209565. If there is an `opsz` axis, verify Safari rendering at several sizes and document that `opsz` may not be controllable explicitly in Safari.
- **REQ-FMT-4:** Always declare a `font-weight` range in `@font-face` for variable fonts (for example `font-weight: 100 900`).
- **REQ-FMT-5:** A color version must ship COLRv0 as the cross-browser baseline (97.36%). COLRv1 can only be an enhancement until Safari supports it. The plan is to select it with `tech(color-COLRv1)` in `src`, but browser support for that selector was not verified (see Gaps).
- **REQ-FMT-6:** IFT is a watch item for 2027. The pipeline should keep the source and build reproducible so an IFT encoding can be added later. Do not depend on it now.

### Gaps
- The global support level for `tech()` and `format()` keywords inside `src` was not checked on caniuse, so `tech(color-COLRv1)`-based selection is unverified.
- No source shows OpenType-SVG color fonts working across browsers. SVG is not on the core OTS sanitize list (section 2), and the Almanac's 58–60% SVG share is usage, not support. Do not rely on SVG as a color fallback without testing.
- Whether WebKit bugs 209565, 258944 and 283836 still reproduce in Safari 27.x was not verified. A June 2026 WebKit comment says variable-font fixes have landed [38](https://bugs.webkit.org/show_bug.cgi?id=267358).
- No source was found on variable-font bugs in older Android WebView. caniuse marks Android Browser as supported only at the current version (159).
- Whether Safari plans to support COLRv1 (WebKit standards position) was not verified beyond the caniuse table.
- Whether IFT will reach Recommendation, and whether Firefox or Safari will implement it, is unknown.

---

## 2. What OTS (OpenType Sanitizer) does in Chrome and Firefox, and which errors make a web font fail

### Takeaway
Chrome and Firefox run every downloaded font through OTS. OTS parses the font, validates it and re-serializes it. Any table it does not know is dropped, and structural errors reject the whole font, after which the browser silently moves to the next fallback in the font stack. Users see nothing. Developers can see the error only in the console (Firefox prints "downloadable font: rejected by sanitizer"). The required gate is: the font passes `ots-sanitize` and is tested in Chrome and Firefox, not just in a desktop app.

### Cited Findings
- OTS "parses and serializes OpenType files (OTF, TTF) and WOFF and WOFF2 font files, validating them and sanitizing them as it goes. The C library is integrated into Chromium and Firefox." Its stated reason is to keep system font rasterizers, especially closed-source high-privilege ones on Windows, out of the attack surface. It ships a CLI, `ots-sanitize` [22](https://github.com/khaledhosny/ots).
- Design strategy (design doc, undated and partly stale): (1) parse, and reject on failure; (2) validate, and reject on failure; (3) "transcode", which means re-serialize. As a result, "all information in an original font that OTS doesn't know or can't parse is dropped". For mandatory, glyph and hinting tables, length, offset or alignment errors are fatal. Simple, common value errors are fixed (for example a weight above 900). Hard-to-fix errors are fatal (for example unsorted values that should be sorted). For optional tables (`VORG`, `gasp`, `hdmx`, `LTSH`, `VDMX`), structural errors are fatal and other errors drop the table. `cvt`/`fpgm`/`prep` errors are fatal. TrueType bytecode is passed through but not validated [23](https://chromium.googlesource.com/external/github.com/khaledhosny/ots/+/HEAD/docs/DesignDoc.md).
- **Current supported-table list (main branch `ots.cc`).** Required: `maxp, head, OS/2, cmap, hhea, hmtx, name, post`. Optional and sanitized: `loca, glyf, CFF, VDMX, hdmx, gasp, cvt, fpgm, prep, LTSH, VORG, kern, fvar, avar, cvar, gvar, HVAR, MVAR, STAT, VVAR, CFF2, CPAL, COLR, GDEF, GPOS, GSUB, vhea, vmtx, MATH`. Graphite tables are sanitized only if compiled with `OTS_GRAPHITE`. Unlisted tables default to `TABLE_ACTION_DROP`. SVG, sbix and CBDT/CBLC are not on the list. A bitmap-only font is not rejected if the embedder asks for pass-through [24](https://raw.githubusercontent.com/khaledhosny/ots/main/src/ots.cc).
- **Fatal errors found in the code:** missing required table; "misaligned table" (offsets must be 4-byte aligned); "invalid table offset"; "zero-length table"; "overlapping tables"; "excessive (or zero) number of tables" (≥4096); table length >1 GB; decompressed table or file size over the limit; a font with neither `glyf`+`loca` nor `CFF`/`CFF2` nor bitmap tables ("no supported glyph data table(s) present"); "wrong maxp version for glyph data". WOFF2 errors include "Failed to convert WOFF 2.0 font to SFNT" and decompressed-size mismatches [24](https://raw.githubusercontent.com/khaledhosny/ots/main/src/ots.cc); [25](https://raw.githubusercontent.com/mozilla-firefox/firefox/main/gfx/ots/src/ots.cc).
- **Silent fixes and drops:** if a font has both `glyf` and `CFF`, the CFF table is dropped. A wrong `sfntVersion` only triggers a warning and is fixed. An invalid table tag is a warning [25](https://raw.githubusercontent.com/mozilla-firefox/firefox/main/gfx/ots/src/ots.cc).
- **Real cases (older, still illustrative):**
  - A CFF font with an invalid PrivateDict (`/BlueValues` missing an operand) worked locally but was rejected as a web font, with "CFF : failed to parse table" followed by "rejected by sanitizer". Mozilla's position (2014): "Platform font libraries permit all sorts of malformed font data but OTS does not… 'font works but OTS rejects' isn't really a valid bug" [26](https://bugzilla.mozilla.org/show_bug.cgi?id=1061333).
  - (2016) A GSUB `DFLT` script with `LangSysCount` not zero made the GSUB script list fail to parse [27](https://chezsoi.org/lucas/blog/fixing-fonts-that-raise-a-dflt-table-error-in-firefox.html).
  - (2016) WOFF2 files were rejected while the WOFF from the same source passed, because `glyf` entries were not padded to 4 bytes and the reconstructed size did not match. Khaled Hosny noted the spec was later relaxed. In the same thread, OTS stripped a cmap subtable from Bungee Shade and a too-big `kern` table from Open Sans, yet still reported "passing" [28](https://typedrawers.com/discussion/1775/browser-ots-rejections-for-woff2-but-not-woff).
  - (2017) OTS used to strip OpenType Variations tables entirely, which made variable web fonts impossible until OTS learned them. They are now on the sanitize list [29](https://bugzilla.mozilla.org/show_bug.cgi?id=1341085); [24](https://raw.githubusercontent.com/khaledhosny/ots/main/src/ots.cc).
- Firefox shows the failure in the web console as `downloadable font: <table>: <reason> … downloadable font: rejected by sanitizer (font-family: …)` [26](https://bugzilla.mozilla.org/show_bug.cgi?id=1061333); [28](https://typedrawers.com/discussion/1775/browser-ots-rejections-for-woff2-but-not-woff).
- Serving errors are common too: about 6–7% of font files in 2025 were served as `application/octet-stream` [13](https://almanac.httparchive.org/en/2025/fonts).

### Inferences
- **REQ-OTS-1:** CI gate: every shipped binary (TTF and WOFF2) must pass `ots-sanitize` with no failure. The pipeline should also diff the table list before and after sanitizing to catch tables OTS dropped silently.
- **REQ-OTS-2:** Do not depend on non-standard or unsupported tables in web builds (`DSIG`, `morx`, Apple AAT, private tables). They are dropped. Expect SVG/sbix/CBDT color tables to be handled per browser outside core OTS (unverified, see Gaps).
- **REQ-OTS-3:** Keep the 8 required tables well formed. Use 4-byte alignment, no overlapping or zero-length tables, a valid `maxp` version for the outline type, valid cmap subtables (format 4 + 12, plus 14 for variation sequences), and valid GSUB/GPOS script lists.
- **REQ-OTS-4:** Serve with the correct MIME type (`font/woff2`) and CORS headers for cross-origin use (see section 4).
- **REQ-OTS-5:** QA must test in Chrome *and* Firefox with the console open, because a rejected font looks like "the fallback font is showing" and is easy to miss visually.

### Gaps
- Firefox adds its own pass-through allowances (for example for SVG, sbix and CBDT color tables) through the embedder's `GetTableAction` hook. The exact per-browser list could not be verified from the files fetched.
- Chrome's exact console wording for OTS failures was not captured from a primary source.
- The OTS README names only Chromium and Firefox as embedders. Whether Safari uses any sanitizer, and how it rejects malformed fonts, was not researched.
- The numeric values of `OTS_MAX_DECOMPRESSED_TABLE_SIZE` and `OTS_MAX_DECOMPRESSED_FILE_SIZE` live in `ots.h`, which was not fetched.

---

## 3. CSS: `@font-face` descriptors, high-level vs low-level properties, text-box, font-size-adjust, font-synthesis

### Takeaway
The core descriptors (`font-display`, `unicode-range`, `font-synthesis`) are universal at about 97%. `size-adjust` is at 95% (Safari 17+). The metric overrides (`ascent-override`, `descent-override`, `line-gap-override`) reached Safari only in its newest release, 27.3, and stand at 81% globally. That gap is still live: any Safari or iOS user not on 27.3 gets `size-adjust` but no vertical overrides. `font-size-adjust` is at 90.5% (Samsung Internet has none). `text-box-trim`/`text-box-edge` became Baseline in August 2026 (88.3%). Use the high-level properties (`font-weight`, `font-style`, `font-stretch`, `font-optical-sizing`, `font-variant-*`). Use `font-variation-settings` and `font-feature-settings` only for custom axes and features with no high-level property.

### Cited Findings
**font-display**
- Support is 97.35% (Chrome 60+, Safari 11.1+, Firefox 58+) [12](https://caniuse.com/css-font-rendering-controls). MDN Baseline: widely available since January 2020 [30](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display).
- How the values behave: `block` gives "a short block period and an infinite swap period" (FOIT, then swap). `swap` gives "an extremely small block period and an infinite swap period" (FOUT). `fallback` gives an extremely small block period and a short swap period. `optional` gives an extremely small block period and no swap period. `auto` leaves it to the user agent. The timeline runs through block (invisible fallback), swap (visible fallback) and failure (normal fallback). Firefox prefs `gfx.downloadable_fonts.fallback_delay` and `fallback_delay_short` set the durations [30](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display).
- Real-world use in 2025: `swap` 49.6% desktop and 50.1% mobile, `block` about 24.7–24.9% (about 70% of it from icon fonts), `auto` 9.1%/8.5%, `fallback` 5.1%, `optional` about 0.4–0.5% [13](https://almanac.httparchive.org/en/2025/fonts).

**unicode-range**
- Support is 97.53%. Partial support (IE9–11, old Chrome and Safari) means unnecessary ranges get downloaded [9](https://caniuse.com/font-unicode-range).
- `preload` ignores `unicode-range` declarations [41](https://web.dev/articles/font-best-practices).

**Fallback metric descriptors**
- `size-adjust` support is 95.34%: Chrome 92+, Firefox 92+, Safari 17.0+, Samsung 16+ [7](https://caniuse.com/mdn-css_at-rules_font-face_size-adjust).
- `ascent-override` support is 81.26%: Chrome 87+, Firefox 89+, Samsung 14+, **Safari and iOS Safari only from 27.3** [8](https://caniuse.com/mdn-css_at-rules_font-face_ascent-override). (Support for `descent-override` and `line-gap-override` was not fetched separately. They usually ship together with `ascent-override`, but this is unverified.)
- Formulas (Chrome, 2023): `ascent-override = ascent/UPM`, and so on. With `size-adjust`, `size-adjust = avgCharWidth(webfont)/avgCharWidth(fallback)` and `ascent-override = ascent/(UPM*size-adjust)`. Overrides alone "noticeably reduce" font-related layout shifts, and adding `size-adjust` "can effectively eliminate" them. Fixing `line-height` instead is not recommended [42](https://developer.chrome.com/blog/font-fallbacks).

**font-size-adjust**
- Support is 90.54%: Chrome/Edge 127+, Safari 17.0+ (partial in 16.4–16.6), Firefox 118+ (partial earlier). **Samsung Internet, Opera Mobile and UC Browser are not supported** [6](https://caniuse.com/font-size-adjust).

**text-box-trim / text-box-edge**
- Support is 88.3%: Chrome 133+, Edge 132+, Safari 18.2+, Firefox 154+. Samsung Internet, Opera Mobile and UC are not supported [5](https://caniuse.com/css-text-box-trim).
- MDN: "Baseline 2026 Newly available. Since August 2026, this feature works across the latest devices and browser versions." Over-edge values are `text`, `cap` and `ex`. Under-edge values are `text` and `alphabetic`. The common choices are `cap alphabetic` and `ex alphabetic`. The property only applies when `text-box-trim` is set [31](https://developer.mozilla.org/en-US/docs/Web/CSS/text-box-edge).

**font-synthesis**
- Support is 97.27%: Chrome 97+, Safari 9+, Firefox 34+, Samsung 18+ [11](https://caniuse.com/mdn-css_properties_font-synthesis).
- `font-synthesis: none` is one of the WebKit workarounds for synthetic italic on variable fonts. It did not work in WebKit and Chromium at the same time [35](https://bugs.webkit.org/show_bug.cgi?id=209565).

**High-level vs low-level properties**
- MDN on `font-variation-settings`: "a low-level mechanism… You should only use it when no basic properties exist to set those features (e.g., `font-weight`, `font-style`)." Registered axes map to properties: `wght`→`font-weight`, `wdth`→`font-stretch`, `slnt`→`font-style: oblique <angle>`, `ital`→`font-style: italic`, `opsz`→`font-optical-sizing`. Axis tags are case-sensitive, and custom axes are uppercase by convention [33](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variation-settings).
- `font-optical-sizing: auto` is the default. Optical sizing is on by default for fonts with an `opsz` axis (Baseline since March 2020) [32](https://developer.mozilla.org/en-US/docs/Web/CSS/font-optical-sizing). Gecko and Servo only set `opsz` automatically when no other variation source sets it (Servo PR, Nov 2025, citing Gecko) [40](https://github.com/servo/servo/pull/40884).
- MDN on `font-feature-settings`: "Whenever possible, Web authors should instead use the `font-variant` shorthand… or an associated longhand", and it "shouldn't be used to enable small caps" [34](https://developer.mozilla.org/en-US/docs/Web/CSS/font-feature-settings).
- 2025 usage: about 11–12% of pages contain some `font-feature-settings`. Explicit `kern` is on 2.7% and `liga` on 2.5%. `font-variant-*` is used on about 5–6% of pages, and `font-variant-numeric: tabular-nums` on 3.2–3.3%. About 61–62% of distinct font files include at least one OpenType layout table, and more than 99% of font *requests* go to fonts that have them. Within font files: `kern` 44–46%, `liga` about 43%, `locl` about 33%, `frac` about 33%, `tnum`/`pnum` about 20%, `ss01` about 12% [13](https://almanac.httparchive.org/en/2025/fonts).

### Inferences
- **REQ-CSS-1:** The deliverable must include a reference `@font-face` kit: one rule per file with `font-display: swap` (body text) or `optional` (if CLS matters more than brand fidelity), a `font-weight` range for variable fonts, a `font-style: normal|italic` split across two files, and `unicode-range` per subset.
- **REQ-CSS-2:** Expose every intended typographic behavior through registered axes and standard OpenType features (`wght`, `wdth`, `opsz`, `ital`; `tnum`, `lnum`, `onum`, `pnum`, `smcp`, `c2sc`, `frac`, `case`, `locl`, `ss01–ss20`) so CSS users can reach them with high-level properties. Custom axes need documented `font-variation-settings` snippets.
- **REQ-CSS-3:** The font's vertical metrics should support `text-box-edge: cap alphabetic`. That requires accurate `sCapHeight` and `sxHeight` in OS/2 v2 or later, since text-box trimming relies on font-provided metrics.
- **REQ-CSS-4:** Publish ready-made fallback `@font-face` blocks (`size-adjust` plus overrides) for Arial, Helvetica/Helvetica Neue, Segoe UI, Roboto, Times New Roman and Georgia. These fallbacks must stay acceptable with `size-adjust` alone, because Safari and iOS before 27.3 ignore the ascent, descent and line-gap overrides. Pick `size-adjust` values (and the font's own vertical metrics) so that line boxes remain close even without the overrides.
- **REQ-CSS-5:** Ship real bold and italic files so `font-synthesis` never kicks in, and recommend `font-synthesis: none` only where it is verified cross-browser.

### Gaps
- The timing values for `font-display` periods (the spec's suggested block and swap durations) were not fetched.
- `@font-face` `font-style: oblique <angle> <angle>` range syntax support, and the `font-stretch` → `font-width` rename in CSS Fonts 5, were not checked.
- The `font-synthesis` longhands (`-weight`, `-style`, `-small-caps`, `-position`) were not checked individually.
- Support for `descent-override` and `line-gap-override` was not fetched separately.

---

## 4. Performance: Web Almanac data, LCP/CLS impact, budgets, preload, self-hosting, fallback metric matching

### Takeaway
88% of pages used web fonts in 2025. Self-hosting is growing: 72% of sites self-host at least one font and about 34% self-host exclusively. The median font **file** is about 35–39 KB. Google Fonts serves files that are about half the size of typical self-hosted files (median 16 KB vs 39 KB), because it subsets. The main levers are WOFF2, subsetting with `unicode-range`, inlining `@font-face`, preloading only the one or two critical files, and metric-matched fallbacks for CLS. No authoritative published per-file KB budget or measured site-wide LCP/CLS effect was found.

### Cited Findings
**Adoption and hosting (2025 unless stated)**
- 88% of mobile pages request web fonts (87% in 2024) [13](https://almanac.httparchive.org/en/2025/fonts).
- About 72% of sites serve at least one self-hosted font. Exclusive self-hosting is 31.5% desktop and 36.4% mobile (about 34% overall, up from about 30% in 2024). Mixed self-hosting plus a service is 36.1%/31.7%. Google Fonts is on 54% desktop and 47% mobile (57% desktop in 2024). Adobe Fonts is about 3.8% [13](https://almanac.httparchive.org/en/2025/fonts).
- The Almanac attributes the move toward self-hosting to performance and privacy, citing cache partitioning: "since the introduction of cache partitioning, using a shared font CDN is no longer beneficial" (2024) [14](https://almanac.httparchive.org/en/2024/fonts); [13](https://almanac.httparchive.org/en/2025/fonts).
- web.dev (2022) is more cautious. Self-hosting should be faster "on paper", but the difference is "less clear cut". Confirm a CDN and HTTP/2 before switching, and apply subsetting and WOFF2 yourself [41](https://web.dev/articles/font-best-practices).

**File sizes**
- Median font file is about 35–36 KB in 2025, p75 mid-70s KB, p90 115–116 KB. In 2024 the p99 was about 776 KB on desktop and 572 KB on mobile [13](https://almanac.httparchive.org/en/2025/fonts).
- 2024 file size percentiles (all fonts): p10 9–10 KB, p25 18 KB, p50 39 KB, p75 76 KB, p90 116 KB desktop and 112 KB mobile. WOFF2 only: p50 39/37 KB, p90 95 KB [14](https://almanac.httparchive.org/en/2024/fonts).
- WOFF2 Google Fonts vs self-hosted (2024): p10 8 vs 12 KB, p25 11 vs 18, p50 16 vs 39, p75 26 vs 75 KB. "In the 50th percentile and up, self-hosted WOFF2 file sizes are on average double that of what is served by Google Fonts" [14](https://almanac.httparchive.org/en/2024/fonts).
- Self-hosted format mix: 58% WOFF2, 18–19% WOFF, about 6% TTF (2024) [14](https://almanac.httparchive.org/en/2024/fonts). In 2025 it rose to about 74% WOFF2 among self-hosted fonts on mobile, vs about 77% for Google Fonts (Fig. 1.11). The 2024 and 2025 charts may use different counting bases [13](https://almanac.httparchive.org/en/2025/fonts).
- web.dev: Latin fonts usually have 100–1,000 glyphs and CJK fonts can exceed 10,000. Suggested subsetting tools are subfont and glyphhanger, or the Google Fonts `text=` parameter [41](https://web.dev/articles/font-best-practices).

**Loading hints (2025)**
- `preconnect` is used on 18.3% of desktop and 17.7% of mobile pages, `dns-prefetch` on 14.6%/14.7% (declining), `preload` for fonts on 12.0%/11.7% (11.0% in 2024), and `prefetch` on 0.6% [13](https://almanac.httparchive.org/en/2025/fonts).
- web.dev guidance (2022): a `@font-face` rule alone does not trigger a download, only use on the page does. Inline `@font-face` and critical CSS in `<head>`. Do not inline font files (base64). Preconnect to third-party font origins, with `crossorigin` for the file origin, because "font files must be sent over a CORS connection". Be careful with `preload`: it takes bandwidth from other resources, bypasses content negotiation, ignores `unicode-range`, and should load a single format. Preloading is "very effective" when fonts are declared in external stylesheets [41](https://web.dev/articles/font-best-practices).

**LCP and CLS impact**
- Fonts delay text rendering, which delays FCP and sometimes LCP. Swapping fonts causes layout shift (CLS) when the fallback and web font take up different space [41](https://web.dev/articles/font-best-practices).
- Fallback-matching tools: Chrome lists framework tools because `swap`'s "jarring effect… leads to poor CLS scores, especially for text-heavy websites" (2023) [43](https://developer.chrome.com/blog/framework-tools-font-fallback). Capsize's `createFontStack` generates `@font-face` fallbacks with `ascent-override`, `descent-override` and `size-adjust` for each fallback in the stack [44](https://www.npmjs.com/package/@capsizecss/core). fontaine scans `@font-face` rules and emits "Roboto fallback" faces for Segoe UI and Arial with computed overrides. On its own playground (a single demo, not a study), CLS went from 0.24 to 0.054 [45](https://github.com/unjs/fontaine).
- next/font: `adjustFontFallback` defaults to `true` for Google fonts. For local fonts it defaults to `'Arial'`, with `'Times New Roman'` or `false` as alternatives [46](https://github.com/vercel/next.js/blob/canary/docs/01-app/03-api-reference/02-components/font.mdx). The Google loader downloads the files at build time, emits them under `/_next/static/media`, and rewrites `src` URLs, "so no requests are ever sent to Google by the browser" [47](https://github.com/vercel/next.js/blob/canary/packages/font/src/google/loader.ts).

### Inferences
- **REQ-PERF-1 (budget, derived and not from a standard):** For a Latin text face, aim for ≤ the Google Fonts median (about 16–26 KB WOFF2 per style for the core Latin subset, p50–p75). Keep each file under the web p50 of about 35–39 KB, and keep a full multi-axis variable file below the p90 of about 95–116 KB before subsetting. This puts the font in the better half of the web.
- **REQ-PERF-2:** Ship standard subsets (latin, latin-ext, cyrillic, greek, vietnamese, and so on) with matching `unicode-range` values, the same way Google Fonts splits its files.
- **REQ-PERF-3:** Preload at most the 1–2 files that render above-the-fold text, as WOFF2 with `crossorigin`. Do not preload files that `unicode-range` would otherwise skip.
- **REQ-PERF-4:** Self-host by default. The kit must include the correct `Content-Type: font/woff2` (sourced: 6–7% of the web gets this wrong) and CORS headers if served from another origin (sourced: font files require CORS). Also (practice, not sourced): long-lived immutable caching with hashed filenames.
- **REQ-PERF-5:** Ship machine-readable metrics (UPM, ascender, descender, lineGap, capHeight, xHeight, xAvgCharWidth) so Capsize, fontaine and next/font can generate fallbacks. Keep `xAvgCharWidth` per the current OS/2 v3+ definition (average of all non-zero-width glyphs) [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).

### Gaps
- **Median font bytes per page** (as opposed to per file) was not found in the 2024 or 2025 fonts chapter text that was read.
- No measured, population-level number for how much fonts contribute to LCP or CLS was found. The fontaine figure is a single demo.
- No official recommended KB budget per font file was found (web.dev and the Almanac give practices, not numbers). The REQ-PERF-1 budget is derived.
- The Almanac's 2024 claim that third-party fonts rendered faster than first-party fonts (cited by web.dev) was not re-checked against 2025 data.

---

## 5. Rendering across platforms: hinting, rasterizers, vertical metrics, line height, clipping

### Takeaway
macOS and iOS ignore TrueType hints. Windows DirectWrite (all modern browsers and Office) applies them, mostly in the y-direction because subpixel positioning handles spacing. FreeType on Android and Linux mostly ignores horizontal hints. Hinting still makes a visible difference on low-DPI Windows screens, so the safe minimum is good autohinting (ttfautohint or reviewed VTT autohint) plus a tuned `gasp` table. Vertical metrics are the biggest source of cross-platform inconsistency. Follow the Google Fonts rules: `USE_TYPO_METRICS` on, typo = hhea, lineGap = 0, and win = the family's real yMax/yMin to avoid GDI clipping.

### Cited Findings
**Hinting and rasterizers**
- FontLab (Feb 2026): "Apple's renderer has ignored TrueType hints since OS X… On Windows, hints are read and applied. The same font that renders unhinted on macOS renders with its full TrueType instruction set on Windows DirectWrite." ttfautohint "deliberately, only adds hints along the y-axis". Google Fonts adopted ttfautohint in 2012 [58](https://blog.fontlab.com/2026/02/17/the-four-stack-of-screen-rendering/).
- Google Fonts VTT guide (undated): "most modern browsers and common rendering environments, such as Microsoft Office on Windows, now have full support for the latest DirectWrite rendering engine." With subpixel positioning, "hinting is no longer needed to control the font's spacing". DirectWrite adds y-direction antialiasing, which blurs horizontal features at small sizes on low-resolution screens unless hinting aligns them to the grid. Recommended `gasp` for variable fonts: no hinting with symmetric smoothing below 9 ppem, hinting with symmetric smoothing at 9 ppem and above [55](https://googlefonts.github.io/how-to-hint-variable-fonts/).
- Microsoft gasp guidance (undated archived blog): most fonts need 3–4 ranges. Roughly 0–8 ppem unhinted symmetric, 9–17 ppem hinted asymmetric, >17 ppem hinted symmetric, and optionally >100 ppem unhinted symmetric. Switch from asymmetric to symmetric when thin horizontal strokes exceed about 1 px [56](https://learn.microsoft.com/en-us/archive/blogs/fontblog/the-gasp-table).
- TypeDrawers practitioners (2024). John Hudson: "We mostly do autohinting these days." Aaron Bell (who mastered the hinting for Microsoft's Aptos): "Manually corrected hinting > No hinting (GASP set to full blur) > Autohinting > Bad hinting… <150 DPI screens are around and will continue to be around for a long time." Another participant: "If you want to achieve full blur in DirectWrite environments… the font can be un-hinted and the 'gasp' table should be set to enable symmetric smoothing at all sizes." Bell adds that autohinting outside Latin is poor and usually needs redoing by hand [53](https://typedrawers.com/discussion/5050/manual-hintig-necessary).
- ttfautohint docs: hinted output "look[s] best with ClearType enabled". It targets GDI ClearType (rasterizer v36–38) and DirectWrite ClearType (v≥39 with subpixel positioning). FreeType is used on GNU/Linux, Android and ChromeOS [54](https://freetype.org/ttfautohint/doc/ttfautohint.html).
- FreeType's v40 interpreter (2016) "simply ignores all horizontal hinting instructions" [57](https://freetype.org/freetype2/docs/hinting/subpixel-hinting.html).
- OTS keeps but does not validate TrueType bytecode. Errors in `cvt`, `fpgm` or `prep` are fatal, so broken hinting tables can kill a web font [23](https://chromium.googlesource.com/external/github.com/khaledhosny/ots/+/HEAD/docs/DesignDoc.md).

**Vertical metrics**
- The Microsoft OS/2 spec says Windows GDI clips any part of a glyph above `usWinAscent` or below `-usWinDescent`. "If any clipping is unacceptable, then the value should be set greater than or equal to yMax" (and to -yMin for the descent). Using `usWin*` for line spacing "is strongly discouraged". Apps choose `usWin*` or `sTypo*` depending on `USE_TYPO_METRICS` (fsSelection bit 7). A `VDMX` table, if present, overrides win values [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).
- The same spec says that in **variable fonts**, line metrics "should always be set using the sTypoAscender, sTypoDescender and sTypoLineGap values, and the USE_TYPO_METRICS flag… should be set". `hhea` should equal typo, and `usWin*` should define the clipping rectangle. Variable line metrics use MVAR tags `hasc`, `hdsc`, `hlgp`, `hcla`, `hcld` [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).
- Google Fonts requirements (current guide):
  - (1) Do not let the editor calculate metrics automatically.
  - (2) Keep metrics consistent across the whole family.
  - (3) On updates, keep line height visually identical, because word processors reflow documents otherwise.
  - (5) Enable `Use_Typo_Metrics`.
  - (6) Set winAscent/winDescent to the family's tallest yMax and deepest yMin. Overpass issue #33 shows the clipping in MS apps when this is wrong.
  - (7) hhea = typo. "Hhea metrics are used in macOS, while Microsoft uses Typo when Use_Typo_Metrics is enabled."
  - (8) LineGap = 0, because "Most desktop apps will add this leading value above the text line. It will be shared above and under in web browsers and ignored in Windows if Use_Typo_Metrics is disabled."
  - (9) Center caps in the line (`typoAscender − capHeight = |typoDescender|`) to make button padding easier.
  - (10) Set typo/hhea ascender ≥ the tallest Ắ (U+1EAE). macOS TextEdit sets first-line height from the taller of À and the hhea ascender.
  - (11) The sum of metrics should be 120–130% of UPM for Latin, Greek and Cyrillic. Tall scripts such as Devanagari may need more than 130%.

  Vertical metrics cannot change once published on GF [48](https://googlefonts.github.io/gf-guide/metrics.html).
- OTS treats `VDMX` as important "for calculating the correct line spacing, at least on Chromium Windows and Chromium Linux" [23](https://chromium.googlesource.com/external/github.com/khaledhosny/ots/+/HEAD/docs/DesignDoc.md).

### Inferences
- **REQ-RND-1:** TrueType outlines with ttfautohint as the minimum (y-only, GF pipeline), or VTT autohint with manual review for the Latin core. Set a 3–4-range `gasp` table per the Microsoft and GF guidance. Never ship broken or unvalidated `fpgm`/`prep`/`cvt` tables. If budget allows no review at all, prefer unhinted plus `gasp` symmetric smoothing at all sizes over unreviewed or bad hinting (following Bell's ranking).
- **REQ-RND-2:** Vertical metrics checklist, taken verbatim from GF rules 1–11 above. This is the single most important cross-platform requirement, because it governs browser line height, Office line spacing, clipping and `text-box` trimming.
- **REQ-RND-3:** Test matrix: Windows 10/11 at 96 DPI (Chrome, Firefox, Edge, Word and PowerPoint), macOS Retina (Safari, Chrome), iOS Safari, Android Chrome (low- and high-DPI) and Linux Firefox, at 12, 14, 16 and 18 px and in display sizes.

### Gaps
- No primary 2025–2026 source states exactly which metric set (hhea, typo or win) each browser uses on each OS when `USE_TYPO_METRICS` is off. GF only says macOS uses hhea and Microsoft apps use typo when the flag is on.
- Linux desktop rendering differences (fontconfig hinting and LCD filter settings) were not researched.
- No quantitative data was found on the share of users on low-DPI Windows screens in 2026.

---

## 6. Accessibility and legibility requirements for type

### Takeaway
WCAG 2.2 does not set a minimum font size. What it requires is that text survive 200% resize (1.4.4), user overrides of spacing (1.4.12: line height 1.5×, paragraph spacing 2×, letter spacing 0.12×, word spacing 0.16×) and reflow at 320 CSS px (1.4.10). The best large studies show font choice changes reading speed *for individuals* (up to 35% between a person's fastest and slowest font), but there is no font that is faster for everyone. Peer-reviewed studies find no reading benefit from dyslexia-specific fonts. Lexend's evidence is a vendor demo, and no validation study was found for Atkinson Hyperlegible.

### Cited Findings
**WCAG 2.2**
- 1.4.4 Resize Text (AA): "text can be resized without assistive technology up to 200 percent without loss of content or functionality" [59](https://www.w3.org/TR/WCAG22/).
- 1.4.12 Text Spacing (AA): no loss of content or functionality when line height is set to at least 1.5× the font size, paragraph spacing to at least 2×, letter spacing to at least 0.12× and word spacing to at least 0.16×. The values are a baseline, not a ceiling. Users may also switch "to a wider font family". Canvas text counts as images of text. The SC "does not apply to PDF" [60](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html).
- 1.4.8 Visual Presentation (AAA): width ≤80 characters (40 for CJK), text not justified, line spacing at least 1.5 within paragraphs, and resize to 200% without horizontal scrolling. 1.4.10 Reflow (AA): no two-dimensional scrolling at 320 CSS px width. 1.4.3 Contrast: 4.5:1, or 3:1 for "large-scale" text, defined as at least 18 pt or 14 pt bold. 1.4.5: use text, not images of text [59](https://www.w3.org/TR/WCAG22/) (some quotes truncated by the fetch tool).

**Legibility research**
- Wallace et al., ACM TOCHI (2022), crowdsourced, sizes normalized by perception. "Participants' reading speeds… increased by 35% when comparing fastest and slowest fonts without affecting reading comprehension." People read 14% faster in their fastest font than in their most preferred font. **At the population level, font was non-significant**: "there is not a set of consistently faster fonts… across the population". "Neither preference nor familiarity with a font can predict reading speed." EB Garamond and Montserrat tended to speed up readers over 35. For 76% of 352 participants, the fastest-vs-slowest effect size was large (d>0.8) [61](https://dl.acm.org/doi/full/10.1145/3502222).
- Wallace et al., JOV (2020), 386 participants, 16 fonts: 80% believed their preferred font would be their most effective, which was true only 18% of the time. Switching fonts gained 38 WPM on average, and 93 WPM for the top quartile [62](https://jov.arvojournals.org/article.aspx?articleid=2771546). A CHI EA paper (2020) reported an average 117 WPM difference between the worst and best typeface [63](https://doi.org/10.1145/3334480.3382985). JOV (2021) found a speed vs comprehension trade-off that font partly mediates [64](https://doi.org/10.1167/jov.21.9.2249).
- **Dyslexia fonts:**
  - OpenDyslexic: no improvement in reading rate or accuracy versus Arial or Times New Roman, and it performed worse on all measures (n=12, single-subject design, 2017) [65](https://pmc.ncbi.nlm.nih.gov/articles/PMC5629233/).
  - Dyslexie: children with dyslexia (n=170, and a second study with 102 dyslexic and 45 typical readers) did not read faster or more accurately, and most preferred Arial (2017) [66](https://pmc.ncbi.nlm.nih.gov/articles/PMC5934461/).
  - Letterform: "dyslexia-friendly" letterforms had no effect. Extra letter spacing without matching word spacing *slowed* reading (n=128, 2020) [67](https://pmc.ncbi.nlm.nih.gov/articles/PMC7188700/).
  - Dyslexie vs Calibri: no difference for words or passages, but faster letter naming (n=71, 2022) [68](https://pmc.ncbi.nlm.nih.gov/articles/PMC9804695/).
- **Low vision:**
  - Fonts designed for macular degeneration (Eido, Maxular Rx) allowed smaller print but had no advantage over Courier. Spacing was the significant predictor, with wider spacing giving a slower maximum speed but better acuity (2018) [69](https://pmc.ncbi.nlm.nih.gov/articles/PMC6100668/).
  - Legge et al. (PLOS ONE, March 2026): the new font ACT Easy Regular was comparable to Courier on reading acuity and critical print size under normal and simulated low vision. OCR models can approximate human legibility rankings [70](https://pmc.ncbi.nlm.nih.gov/articles/PMC13012447/).
  - Typotheque / Royal Danish Academy (2025): wider letters affected blurry-vision, central-loss and peripheral-loss groups differently [71](https://www.jbe-platform.com/content/journals/10.1075/idj.24012.man).
- **Lexend (vendor claim):** 20 third-graders, one minute per font. Average 110 WCPM for Times New Roman vs 128 for Lexend (+19.8%, p=0.014). "No one setting worked best for all students" [72](https://www.lexend.com/).
- **Atkinson Hyperlegible:** Braille Institute, 2019, designed around letterform distinction (B/8, O/0, 1/I/l, mirrored pairs, open counters). Next (2025) has 7 weights plus a variable version, 370 glyphs per style and 150+ languages. Mono is also available. All are free for commercial use. The page gives adoption figures (40M+ impressions via Google Fonts) but **cites no validation study** [73](https://www.brailleinstitute.org/freefont/).

### Inferences
- **REQ-A11Y-1:** Design and test the font so a paragraph set at WCAG 1.4.12 override values (letter spacing 0.12 em, word spacing 0.16 em, line height 1.5) still reads well. Spacing and kerning should not depend on tight default tracking, and wide sidebearings in a "text" optical size help.
- **REQ-A11Y-2:** Vertical metrics and `winAscent`/`winDescent` must not clip at 200% zoom or at 1.5 line height. Stacked diacritics must fit inside the typo ascender (see GF rule 10).
- **REQ-A11Y-3:** Make letterforms distinct: disambiguate I/l/1, O/0, rn/m and B/8. An `ss` stylistic set or a "hyperlegible" variant is a defensible design choice, based on the Atkinson design rationale rather than outcome data. The evidence on distinct letterforms is mixed: Dyslexie improved letter naming but not word or passage reading [68](https://pmc.ncbi.nlm.nih.gov/articles/PMC9804695/), and "dyslexia-friendly" letterforms had no effect [67](https://pmc.ncbi.nlm.nih.gov/articles/PMC7188700/). Spacing matters separately: in the 2018 macular-degeneration study, spacing (not complexity) predicted performance, with a trade-off where wider spacing meant better acuity but slower maximum speed [69](https://pmc.ncbi.nlm.nih.gov/articles/PMC6100668/). The font must **not** be marketed as "dyslexia-friendly", because peer-reviewed evidence contradicts it.
- **REQ-A11Y-4:** Variable axes (`wdth`, letter spacing via `opsz` or custom axes, `GRAD`) can enable reader-chosen settings, matching the "individuation" finding. This is a product opportunity, not proven efficacy.

### Gaps
- No "Readability Group" study was found that is distinct from the Wallace et al. papers. Whether those papers' co-authors represent Adobe, Google or a "Readability Group" organization was not verified.
- WCAG 3.0's status in December 2026, and whether it introduces font-size or legibility requirements, was not researched.
- No independent peer-reviewed validation was found for Lexend or Atkinson Hyperlegible.

---

## 7. Expansion beyond web: iOS/Android apps, desktop installation and naming, Microsoft Office, email, PDF

### Takeaway
The same master can feed every platform if it ships as TTF or OTF with correct naming (RIBBI style linking on name IDs 1 and 2, the full family on 16 and 17), vertical metrics set per section 5, and `fsType` set to match the license (0 Installable or 8 Editable for broad document use). Apps bundle TTF or OTF. Office embeds fonts only when `fsType` allows it and works best with TrueType-flavored files. Email reaches roughly Apple Mail only: Gmail and classic Outlook for Windows ignore custom fonts, so the fallback stack is the real design. PDF tools honor `fsType` strictly.

### Cited Findings
**iOS / Android apps**
- iOS: add `.ttf` or `.otf` files to the app target and list each file, extension included, under `UIAppFonts` ("Fonts provided by application") in Info.plist. Load the font by its font name (list them with `UIFont.familyNames` and `fontNames(forFamilyName:)`), which "rarely matches the font file name". Use `UIFontMetrics.default.scaledFont(for:)` for Dynamic Type [74](https://developer.apple.com/documentation/uikit/adding-a-custom-font-to-your-app).
- Android: fonts go in `res/font/` as resources (API 26+, or API 16+ through Support Library 26). A `<font-family>` XML maps each file to `android:fontWeight` and `android:fontStyle`, so `TextView` picks the right file automatically [75](https://developer.android.com/develop/ui/views/text-and-emoji/fonts-in-xml).

**Desktop installation, naming and style linking**
- The OpenType `name` table spec says name ID 1 "should be shared among at most four fonts that differ only in weight or style", reflected in OS/2 `fsSelection` bits 0 and 5. Extended families should use name IDs 16 and 17. "Applications that assume a four-style family grouping based on name IDs 1 and 2 are likely to provide a poor user experience with variable fonts." Fonts outside RIBBI put the distinction in the family name (for example "Arial Black" / "Regular") [50](https://learn.microsoft.com/en-us/typography/opentype/spec/name).
- Google Fonts style linking: name ID 2 must be exactly `Regular`, `Italic`, `Bold` or `Bold Italic`. Required values per style: `post.italicAngle` (negative for right-leaning), `fsSelection` bit 6 REGULAR, bit 0 ITALIC, bit 5 BOLD, and `head.macStyle` bits 0 and 1 [51](https://googlefonts.github.io/gf-guide/statics.html).
- Glyphs (2017): style linking enables the B and I buttons and shortcuts in Office, TextEdit and InDesign. "Linked styles will not be displayed in Microsoft Office font menus. Only the Regular is visible." Word also reads WWS names (IDs 21 and 22) [52](https://glyphsapp.com/learn/naming).
- `usWeightClass` uses the same 1–1000 scale as the `wght` axis, though "some legacy platforms could have limitations on supported values" [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).

**fsType (embedding permissions)**
- OS/2 `fsType` bits 0–3 must take exactly one of these values:
  - 0 = Installable (may be embedded and permanently installed)
  - 2 = Restricted License ("must not be modified, embedded or exchanged")
  - 4 = Preview & Print (read-only documents)
  - 8 = Editable (editing and saving allowed)

  Bit 8 (0x0100) means no subsetting before embedding. Bit 9 (0x0200) means bitmap embedding only. Applications "must not embed fonts which are not licensed to permit embedding" and must delete temporarily loaded fonts when the document closes. If several bits are set, "some applications could assume the least-restrictive permission" [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2).
- Adobe (Acrobat SDK guidelines, undated): if multiple bits are set, the least restrictive wins. "Most vendors that allow editable embedding also set the preview and print bit (0x000C)" for compatibility. EPS, PDF and SVG should all follow fsType [88](https://adobe-type-tools.github.io/font-tech-notes/pdfs/AcrobatDC_FontPolicies.pdf). **Conflict:** OpenType 1.9.1 says bits 1–3 are mutually exclusive, that valid values are 0, 2, 4 or 8, and that fonts "should never have more than one of these bits set" [49](https://learn.microsoft.com/en-us/typography/opentype/spec/os2). By that standard, 0x000C is a legacy practice and not valid.

**Microsoft Office**
- Embedding is done in File > Options > Save > "Embed fonts in the file", with options to embed only the characters used or all characters (all characters are best for others editing). Embedding is supported in Word and PowerPoint for Microsoft 365 on Windows and Mac, and in PowerPoint 2021/2024 for Mac. Microsoft's recommendations: "Use OpenType (.OTF) or TrueType (.TTF), if possible. Avoid PostScript fonts." Not all fonts can be embedded because creators set Non-embeddable, Preview/Print, Editable or Installable. Embedded custom fonts are also used by online PDF conversion [76](https://support.microsoft.com/en-us/office/fonts/benefits-of-embedding-custom-fonts).
- Fonts can be embedded only from the Windows and macOS desktop apps, but documents with embedded fonts can be viewed on any platform Office supports [78](https://support.microsoft.com/en-us/office/fonts/use-the-modern-font-picker-in-office). **This supersedes** a 2015 Microsoft post that said embedding was limited to Windows desktop Word, PowerPoint and Publisher [81](https://www.microsoft.com/en-us/copilot/blog/2015/07/06/document-font-embedding-demystified/).
- Cloud fonts are Microsoft-hosted fonts for Microsoft 365 subscribers. They download on demand, need the "Optional connected experiences" setting and `fs.microsoft.com` to be reachable, and are not available in Publisher outside Windows. They are Microsoft's catalog only, not custom fonts (updated March 2025) [77](https://support.microsoft.com/en-us/office/fonts/cloud-fonts-in-office).
- Organization fonts: E3 and E5 tenants can upload fonts to a SharePoint Organization Asset Library so they render in PowerPoint and Word on web, Windows, Mac and mobile. **Warning:** the font catalog and files are stored on a public CDN "accessible to anyone… who are able to extract the URLs". Do not use this for fonts whose license restricts cloud hosting. Sharing with people outside the organization still requires embedding (2024) [79](https://learn.microsoft.com/en-us/sharepoint/support-for-organization-fonts-in-powerpoint-for-the-web).
- (Low confidence) A 2019 Microsoft Q&A answer says Office on Mac "can't embed" PostScript-flavored OpenType (CFF) fonts [80](https://learn.microsoft.com/en-us/answers/questions/4988780/embedding-fonts-in-office-365-on-mac). The current Microsoft article on fonts that can't be saved with a presentation could not be fetched.

**Email**
- Can I Email `@font-face` (data **last tested 19 Dec 2023**): estimated 21.95% full plus 2.44% partial, weighted by client rather than audience [82](https://www.caniemail.com/features/css-at-font-face/). Per client [83](https://raw.githubusercontent.com/hteumeuleu/caniemail/main/_features/css-at-font-face.md):
  - **Supported:** Apple Mail macOS and iOS; Thunderbird; Samsung Email (except with Microsoft accounts); HEY; ProtonMail Android; GMX and WEB.DE iOS.
  - **Not supported:** Gmail on every platform ("Roboto and Google Sans can be used, but only because they're embedded with the webmail's own styles"); Outlook.com (2019 and 2023-12); Outlook for Mac 16.80; Outlook iOS 3.29; Outlook Android; Windows Mail; Yahoo; AOL.
  - **Classic Outlook for Windows 2007–2019:** partial. The declaration is accepted but "distant fonts are ignored", and elements "fall back to Times New Roman" unless `mso-font-alt` or `mso-generic-font-family` is set.
- **Conflict:** an email-developer blog (Oct 2026) says Outlook.com/OWA and the new Chromium-based Outlook for Windows load web fonts, and says sources disagree on WebKit-based Outlook for Mac. Can I Email's 2023 tests say Outlook.com and Outlook Mac 16.80 do not [84](https://email-dev.com/web-fonts-in-email/); [83](https://raw.githubusercontent.com/hteumeuleu/caniemail/main/_features/css-at-font-face.md).
- Market share (Litmus, October 2026, 1.7B opens): Apple 75.84%, Gmail 17.02%, Outlook desktop 3.49%, Yahoo 2.25%, Outlook.com 0.31%. Apple's figure is **inflated by Mail Privacy Protection** background loads, and Litmus says MPP affects about 55–60% of opens [85](https://www.litmus.com/email-client-market-share). The email-dev blog puts Apple Mail at 52–58% of opens [84](https://email-dev.com/web-fonts-in-email/). These are conflicting estimates, so actual reach depends on the audience.

**PDF**
- Acrobat Distiller "follows the font embedding permissions. Fonts with restricted permissions cannot be embedded and will generate errors." If it cannot interpret a font, it substitutes it or converts it to bitmaps, which hurts searchability and editability (2025 docs) [86](https://helpx.adobe.com/acrobat/desktop/create-documents/explore-advanced-conversion-settings/distiller-fonts.html).
- When a font cannot be embedded, Acrobat substitutes Multiple Master fonts (AdobeSerifMM, AdobeSansMM) that stretch to fit. Shapes do not match, and scripts suffer most. Fonts can be embedded fully or as a subset [87](https://helpx.adobe.com/acrobat/desktop/create-documents/explore-advanced-conversion-settings/font-handling-distiller.html).
- Even with `EmbedAllFonts` or `AlwaysEmbed`, "a font may not be embedded if its license doesn't permit embedding". TrueType (Type 42) fonts are always subsetted by Distiller, while OpenType fonts can be embedded fully or subsetted [89](https://developer.adobe.com/acrobat-pdfl-sdk/guides/pdfcreation/pdf-create-usingsettings).

### Inferences
- **REQ-EXP-1 (naming):** Each static instance has name ID 1/2 in RIBBI form (non-RIBBI weights carry the weight in ID 1 with ID 2 = Regular or Italic), the true family and style in IDs 16/17, and consistent `fsSelection`, `macStyle`, `usWeightClass` and `italicAngle` (sourced above). In addition (practice, not sourced): unique full names (ID 4) and PostScript names (ID 6), and a STAT table with named instances in the variable font.
- **REQ-EXP-2 (fsType):** Decide fsType from the license model, using only the valid values 0, 2, 4 or 8. Use 0 (Installable) for open or OFL distribution, 8 (Editable) for commercial licenses that should still work in Office and PDF, and 4 (Preview & Print) only if editing must be blocked. Never ship 2 (Restricted) if Office or PDF use is expected. Never set bit 8 (no subsetting) unless the license requires it, since PDF tools subset TrueType anyway.
- **REQ-EXP-3 (Office):** Ship a TrueType-flavored desktop package (TTF static RIBBI plus extended weights) as the Office-safe build. Offer CFF-OTF only as a secondary option for design apps. Document "Embed fonts in the file → embed all characters" for clients. Warn that SharePoint organization fonts publish files publicly.
- **REQ-EXP-4 (apps):** Ship the same TTF/OTF (static and variable) with documented font names for iOS `UIFont(name:)` and a ready `res/font` XML family for Android. (Practice, not sourced:) test Dynamic Type scaling and Android font scale up to 200%, in the spirit of WCAG 1.4.4.
- **REQ-EXP-5 (email):** Treat email web fonts as a progressive enhancement for Apple Mail only. Deliver a tested fallback stack plus `mso-font-alt` for classic Outlook, and pick fallbacks whose metrics are close. Never set critical text in images (WCAG 1.4.5).
- **REQ-EXP-6 (PDF):** Make sure fsType permits embedding, so PDFs from Word, InDesign and Acrobat embed real outlines instead of substituting or bitmapping. Clean OS/2 and `name` data also avoids "cannot interpret" substitutions.

### Gaps
- The current Microsoft article on fonts that "can't be saved with the presentation" (CFF vs TTF, variable font embedding in Office) could not be fetched. Whether Office embeds variable fonts at all is unverified.
- PDF/A's requirement that all fonts be embedded (ISO 19005) was not fetched from a primary source.
- Variable-font support details in iOS (Core Text) and Android (`fontVariationSettings`, minimum API) for app use were not researched.
- Can I Email's `@font-face` data is from 2023, and the new Outlook for Windows was not in its dataset. Current Outlook.com behavior is disputed between sources.
- Desktop install edge cases (Windows per-user vs all-users install, Font Book caching, duplicate PostScript names) were not researched.
