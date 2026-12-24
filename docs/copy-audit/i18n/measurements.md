# Measurements

Raw numbers: `measurements.json`. Code and commands: `prototypes/README.md`.

## Method

- **Machine:** Apple silicon laptop, with other work running at the same time (load average 5 to 13; 11 to 26 in the comparison with the control). Compare the columns with each other; do not read them as absolute speeds.
- **Versions:** Bun 1.3.10, TypeScript 7.1.2, React 19.3.1, Vite 8.4.6, plugin-react 6.4.0. The product has Vite 8.4.4 and plugin-react 6.3.1: same majors. Library versions are in `survey.md`.
- **Same material for all:** 1,600 messages in English and Spanish: 1,144 plain, 360 with variables, 90 plurals, 6 choices, in 13 areas. One page with 200 labelled controls. The engine stand-in returns codes and data.
- **The text is mostly filler.** Its length and vocabulary come from the product, but the two languages of a filler message are not translations of each other. Sizes are realistic; the language is not.
- **Two controls, both with the texts written in the code and no translation layer.** `hardcoded` is in Spanish, by area and in the engine, as the product is today. `baseline` is in English, in one file. **Neither is an empty app.**
- **Spread** is given as median [lowest to 90th percentile], or lowest to highest where it says so.

## Against the texts written in the code (the control)

This is the comparison that says what a translation layer would cost the product. **`prototypes/hardcoded`** is the same page with the same 1,600 messages in Spanish, as strings and templates in the code of each area and of the engine stand-in, one language, no layer.

**What `baseline` was.** It was never an empty app. In every table further down, `baseline` already holds all 1,600 texts inline, in English, as the table "Bundle" says ("Holds English: yes"). So those tables compared with hard-coded texts too, only in another language and in one file. The two agree here: `inline English` stays within 4 ms of the control. The tables below were made in the first run and are kept as they were.

All the builds in one run, 25 rounds in random order, machine load 11 to 26. **`control again` is the control served a second time**, so its difference is noise.

### Bytes

kB, gzip, with the difference from the control. "Entry" is what loads before anything can run; "first visit" adds the chunk of the language.

| Build | Language | Entry | Difference | First visit | Difference | First visit, raw | First visit, brotli | Texts inside the entry |
|---|---|---|---|---|---|---|---|---|
| control | es | 93.8 | +0.0 (+0 %) | 93.8 | +0.0 (+0 %) | 311.6 | 80.3 | Spanish |
| inline English | en | 96.9 | +3.1 (+3 %) | 96.9 | +3.1 (+3 %) | 306.6 | 84.0 | English |
| typed: chunk, modulepreload | es | 84.8 | -9.0 (-10 %) | 124.5 | +30.7 (+33 %) | 407.3 | 106.4 | none |
| typed: chunk, modulepreload | en | 84.8 | -9.0 (-10 %) | 125.9 | +32.1 (+34 %) | 398.7 | 108.9 | none |
| typed: chunk, early import | es | 84.8 | -9.0 (-10 %) | 124.5 | +30.8 (+33 %) | 407.4 | 106.5 | none |
| typed: chunk, early import | en | 84.8 | -9.0 (-10 %) | 125.9 | +32.2 (+34 %) | 398.7 | 109.0 | none |
| typed: English in the entry | es | 125.8 | +32.0 (+34 %) | 165.6 | +71.8 (+77 %) | 520.2 | 136.2 | English |
| typed: English in the entry | en | 125.8 | +32.0 (+34 %) | 125.8 | +32.0 (+34 %) | 398.7 | 103.2 | English |
| typed-fn: chunk, modulepreload | es | 84.7 | -9.1 (-10 %) | 125.3 | +31.5 (+34 %) | 412.6 | 107.0 | none |
| typed-fn: chunk, modulepreload | en | 84.7 | -9.1 (-10 %) | 126.7 | +32.9 (+35 %) | 403.4 | 109.5 | none |
| i18next: chunk, modulepreload | es | 103.2 | +9.4 (+10 %) | 141.9 | +48.1 (+51 %) | 454.0 | 121.5 | none |
| i18next: chunk, modulepreload | en | 103.2 | +9.4 (+10 %) | 142.7 | +48.9 (+52 %) | 443.2 | 123.4 | none |
| paraglide | es | 140.8 | +47.0 (+50 %) | 140.8 | +47.0 (+50 %) | 493.9 | 115.9 | Spanish and English |
| paraglide | en | 140.8 | +47.0 (+50 %) | 140.8 | +47.0 (+50 %) | 493.9 | 115.9 | Spanish and English |
| paraglide per-locale | es | 106.3 | +12.5 (+13 %) | 106.3 | +12.5 (+13 %) | 373.2 | 90.3 | Spanish |
| paraglide per-locale | en | 109.1 | +15.4 (+16 %) | 109.1 | +15.4 (+16 %) | 364.3 | 93.8 | English |

The percentages belong to this small page. The product's own entry was not measured; there the kB are what carries over, not the percent.

### Start-up

Title: median, and in brackets how much later than the control, with a 95 % bootstrap interval. **Bold** when the interval is wholly above that of `control again`. Milliseconds.

| Build | Language | Loopback, 1x CPU | Loopback, 4x slower CPU | 40 ms and 10 Mbit/s, 1x | 40 ms and 10 Mbit/s, 4x |
|---|---|---|---|---|---|
| control | es | 17 | 44 | 166 | 189 |
| control again | es | 17 (-0, -2 to +1) | 47 (+3, -1 to +6) | 165 (-0, -2 to +2) | 189 (-0, -2 to +3) |
| inline English | en | 18 (+0, -2 to +1) | 43 (-1, -5 to +2) | 170 (**+4, +2 to +6**) | 192 (+3, +0 to +4) |
| typed: chunk, modulepreload | es | 29 (**+12, +9 to +13**) | 96 (**+52, +48 to +57**) | 200 (**+34, +33 to +37**) | 259 (**+70, +67 to +74**) |
| typed: chunk, modulepreload | en | 28 (**+11, +10 to +12**) | 95 (**+51, +47 to +57**) | 200 (**+35, +33 to +37**) | 260 (**+71, +68 to +76**) |
| typed: chunk, early import | es | 22 (**+5, +3 to +7**) | 92 (**+48, +44 to +51**) | 194 (**+29, +27 to +31**) | 235 (**+46, +43 to +48**) |
| typed: chunk, early import | en | 22 (**+5, +3 to +6**) | 92 (**+48, +43 to +51**) | 194 (**+29, +27 to +31**) | 237 (**+48, +44 to +49**) |
| typed: English in the entry | es | 30 (**+12, +11 to +14**) | 102 (**+58, +52 to +62**) | 224 (**+58, +56 to +60**) | 287 (**+97, +94 to +101**) |
| typed: English in the entry | en | 25 (**+8, +6 to +9**) | 76 (**+32, +29 to +37**) | 192 (**+26, +24 to +28**) | 240 (**+50, +49 to +54**) |
| typed: early import, no NumberFormat | es | 17 (+0, -2 to +1) | 72 (**+28, +24 to +32**) | 189 (**+24, +22 to +25**) | 213 (**+24, +21 to +26**) |
| typed: early import, no NumberFormat | en | 17 (-0, -2 to +2) | 72 (**+28, +24 to +30**) | 190 (**+24, +22 to +27**) | 213 (**+24, +22 to +28**) |
| typed-fn: chunk, modulepreload | es | 29 (**+11, +10 to +13**) | 96 (**+52, +48 to +58**) | 201 (**+36, +34 to +38**) | 266 (**+76, +73 to +80**) |
| typed-fn: chunk, modulepreload | en | 30 (**+12, +10 to +14**) | 94 (**+50, +47 to +54**) | 203 (**+38, +36 to +40**) | 268 (**+78, +75 to +83**) |
| i18next: chunk, modulepreload | es | 29 (**+12, +10 to +13**) | 109 (**+65, +60 to +70**) | 211 (**+45, +42 to +48**) | 286 (**+96, +91 to +100**) |
| i18next: chunk, modulepreload | en | 30 (**+12, +10 to +14**) | 108 (**+63, +58 to +69**) | 213 (**+47, +44 to +49**) | 290 (**+100, +97 to +103**) |
| paraglide | es | 30 (**+13, +11 to +17**) | 74 (**+30, +27 to +34**) | 205 (**+40, +36 to +42**) | 244 (**+55, +53 to +59**) |
| paraglide | en | 29 (**+11, +10 to +14**) | 75 (**+31, +28 to +34**) | 204 (**+39, +36 to +41**) | 247 (**+58, +54 to +62**) |
| paraglide per-locale | es | 27 (**+9, +7 to +12**) | 72 (**+28, +23 to +34**) | 182 (**+16, +14 to +19**) | 223 (**+34, +32 to +38**) |
| paraglide per-locale | en | 27 (**+10, +7 to +11**) | 70 (**+26, +23 to +31**) | 185 (**+19, +17 to +21**) | 227 (**+38, +34 to +40**) |

First contentful paint, the same way:

| Build | Language | Loopback, 1x CPU | Loopback, 4x | 40 ms, 1x | 40 ms, 4x |
|---|---|---|---|---|---|
| control | es | 48 | 120 | 196 | 268 |
| control again | es | 48 (+0, -8 to +4) | 120 (+0, -4 to +12) | 196 (+0, -4 to +4) | 268 (+0, -4 to +4) |
| inline English | en | 44 (-4, -8 to +0) | 120 (+0, -8 to +4) | 196 (+0, +0 to +4) | 268 (+0, -8 to +4) |
| typed: chunk, modulepreload | es | 52 (+4, +0 to +12) | 160 (**+40, +32 to +52**) | 220 (**+24, +24 to +32**) | 324 (**+56, +48 to +68**) |
| typed: chunk, modulepreload | en | 52 (+4, +0 to +12) | 156 (**+36, +32 to +48**) | 224 (**+28, +24 to +36**) | 324 (**+56, +48 to +60**) |
| typed: chunk, early import | es | 48 (+0, +0 to +8) | 156 (**+36, +32 to +44**) | 220 (**+24, +20 to +28**) | 316 (**+48, +40 to +52**) |
| typed: chunk, early import | en | 48 (+0, -4 to +4) | 156 (**+36, +32 to +48**) | 220 (**+24, +20 to +28**) | 316 (**+48, +40 to +52**) |
| typed: English in the entry | es | 52 (+4, +4 to +12) | 168 (**+48, +40 to +56**) | 248 (**+52, +48 to +56**) | 352 (**+84, +76 to +92**) |
| typed: English in the entry | en | 48 (+0, +0 to +8) | 152 (**+32, +28 to +44**) | 216 (**+20, +20 to +28**) | 316 (**+48, +44 to +52**) |
| typed: early import, no NumberFormat | es | 44 (-4, -4 to +4) | 140 (+20, +12 to +24) | 216 (**+20, +20 to +24**) | 292 (**+24, +16 to +28**) |
| typed: early import, no NumberFormat | en | 48 (+0, -4 to +4) | 132 (+12, +8 to +20) | 216 (**+20, +16 to +28**) | 292 (**+24, +16 to +28**) |
| typed-fn: chunk, modulepreload | es | 52 (+4, +0 to +8) | 160 (**+40, +32 to +52**) | 228 (**+32, +28 to +36**) | 328 (**+60, +56 to +68**) |
| typed-fn: chunk, modulepreload | en | 52 (+4, +0 to +12) | 156 (**+36, +28 to +44**) | 228 (**+32, +32 to +40**) | 328 (**+60, +52 to +64**) |
| i18next: chunk, modulepreload | es | 52 (+4, +4 to +12) | 176 (**+56, +44 to +64**) | 236 (**+40, +36 to +44**) | 352 (**+84, +76 to +88**) |
| i18next: chunk, modulepreload | en | 52 (+4, +4 to +12) | 168 (**+48, +40 to +56**) | 236 (**+40, +40 to +44**) | 352 (**+84, +80 to +88**) |
| paraglide | es | 56 (+8, +4 to +16) | 156 (**+36, +28 to +44**) | 232 (**+36, +32 to +40**) | 320 (**+52, +48 to +56**) |
| paraglide | en | 52 (+4, +4 to +12) | 148 (**+28, +24 to +36**) | 228 (**+32, +32 to +40**) | 324 (**+56, +52 to +60**) |
| paraglide per-locale | es | 52 (+4, +0 to +8) | 152 (**+32, +24 to +48**) | 208 (**+12, +8 to +16**) | 304 (**+36, +28 to +40**) |
| paraglide per-locale | en | 52 (+4, +0 to +8) | 144 (**+24, +20 to +36**) | 208 (**+12, +12 to +20**) | 304 (**+36, +32 to +40**) |

- **modulepreload:** the script in `<head>` asks for the chunk, and the entry imports it. **Early import:** that script starts the `import()` itself. Both load only the language in use and show no other language.
- **English in the entry** breaks the rule for the reader of Spanish, who downloads both languages, and starts slower for them than either chunk.
- **No `NumberFormat`** is a diagnosis, not a design: numbers are written without separators. With it, the typed catalog starts level with the control on a fast machine and a local server. On a slow CPU or a network it still does not.

### Re-render of 200 controls

ms, 8 pages of 5 rounds of 100. The difference is from the control.

| Build | Language | Median | Difference, 95 % |
|---|---|---|---|
| control | es | 0.056 | +0.000, -0.004 to +0.004 |
| control again | es | 0.056 | +0.001, -0.004 to +0.003 |
| inline English | en | 0.057 | +0.001, -0.003 to +0.003 |
| typed: chunk, modulepreload | es | 0.076 | +0.020, +0.015 to +0.024 |
| typed: chunk, modulepreload | en | 0.073 | +0.017, +0.013 to +0.021 |
| typed: chunk, early import | es | 0.077 | +0.022, +0.016 to +0.025 |
| typed: chunk, early import | en | 0.076 | +0.020, +0.015 to +0.022 |
| typed: English in the entry | es | 0.075 | +0.019, +0.014 to +0.022 |
| typed: English in the entry | en | 0.072 | +0.017, +0.012 to +0.020 |
| typed: early import, no NumberFormat | es | 0.071 | +0.015, +0.009 to +0.018 |
| typed: early import, no NumberFormat | en | 0.071 | +0.015, +0.010 to +0.017 |
| typed-fn: chunk, modulepreload | es | 0.080 | +0.025, +0.020 to +0.028 |
| typed-fn: chunk, modulepreload | en | 0.076 | +0.020, +0.015 to +0.022 |
| i18next: chunk, modulepreload | es | 0.583 | +0.527, +0.518 to +0.531 |
| i18next: chunk, modulepreload | en | 0.567 | +0.511, +0.500 to +0.522 |
| paraglide | es | 0.087 | +0.032, +0.020 to +0.036 |
| paraglide | en | 0.092 | +0.036, +0.029 to +0.040 |
| paraglide per-locale | es | 0.086 | +0.030, +0.020 to +0.034 |
| paraglide per-locale | en | 0.085 | +0.029, +0.020 to +0.037 |

Every layer is measurably slower than text in the code: 0.02 ms for the typed catalog, 0.03 for Paraglide, 0.5 for i18next, for 200 controls. That is 0.1, 0.2 and 3 % of a 16.7 ms frame.

### Verdict

**No finalist is "not worse beyond noise".** In the entry alone, the typed catalog is about 9 kB lighter than today, because the texts leave it. In a first visit all are heavier. The title comes later, beyond noise, for all of them in all four conditions. The first paint is within noise only on the fast machine with a local server, where it moves in steps of 4 ms and spreads more.

## Plural forms that the engines return

`Intl.PluralRules(language).select(n)`, the same in Bun 1.3.10 and in the Chromium and Chrome used here (Headless Chromium 161.0.8219.4, Google Chrome 159.0.8154.113):

| Language | Forms | 0 | 1 | 2 | 1,000,000 | 1.5 |
|---|---|---|---|---|---|---|
| Spanish | one, many, other | other | one | other | many | other |
| English | one, other | other | one | other | other | other |
| Polish | one, few, many, other | many | one | few | many | other |
| Japanese | other | other | other | other | other | other |

Spanish gives `many` also for 2,000,000, and `other` for 1,500,000.

**A missing Spanish `many` can be caught by `tsc`.** The type must ask each language for its own forms: `one`, `many` and `other` in Spanish; `one` and `other` in English. `typed-catalog/src/plurals-per-language.ts` does it with one list, and refuses:

- Spanish without `many`: `error TS2741: Property 'many' is missing in type '{ one: string; other: string; }' but required in type 'PluralIn<"es">'.`
- English with `many`: `error TS2353: Object literal may only specify known properties, and 'many' does not exist in type 'PluralIn<"en">'.`
- Polish without `few`: `error TS2741: Property 'few' is missing in type '{ one: string; many: string; other: string; }' but required in type 'PluralIn<"pl">'.`

What types cannot know is whether the list is right: that comes from `Intl` at run time, so `typed-catalog/check-plurals.ts` compares them. The rest of the prototype still leaves `many` optional; it was measured that way. The price of asking for it is a form in every Spanish plural that is only read at exact millions. It is not always the same words: Spanish says «1.000.000 **de** piezas».

## Bundle, first run

Production build, minified, in kB (1 kB = 1,000 bytes). "Holds Spanish" was checked by searching each file for a sentence that exists only in Spanish.

| Prototype | File | Raw | Gzip | Brotli | Holds English | Holds Spanish |
|---|---|---|---|---|---|---|
| baseline | index.js | 306.6 | 96.3 | 83.6 | yes | no |
| typed-catalog | index.js | 285.8 | 84.8 | 73.4 | no | no |
| typed-catalog | locale-en.js | 112.9 | 41.2 | 35.5 | yes | no |
| typed-catalog | locale-es.js | 121.5 | 39.8 | 33.0 | no | **yes** |
| typed-catalog-fn | format.js | 0.2 | 0.2 | 0.2 | no | no |
| typed-catalog-fn | index.js | 285.6 | 84.7 | 73.3 | no | no |
| typed-catalog-fn | locale-en.js | 117.5 | 41.8 | 36.0 | yes | no |
| typed-catalog-fn | locale-es.js | 126.7 | 40.4 | 33.5 | no | **yes** |
| i18next | index.js | 341.7 | 103.1 | 89.6 | no | no |
| i18next | locale-en.js | 101.5 | 39.5 | 33.8 | yes | no |
| i18next | locale-es.js | 112.3 | 38.7 | 31.9 | no | **yes** |
| paraglide | index.js | 493.9 | 139.2 | 114.9 | yes | **yes** |
| paraglide-per-locale | index.js of the en build | 364.3 | 109.2 | 93.9 | yes | no |
| paraglide-per-locale | index.js of the es build | 373.2 | 106.3 | 90.5 | no | **yes** |

Everything a first visit downloads, gzip, against the baseline (English inline):

| Prototype | English | Spanish |
|---|---|---|
| baseline | 96.3 (+0.0) | not translated |
| typed-catalog | 125.9 (+29.6) | 124.5 (+28.2) |
| typed-catalog-fn | 126.7 (+30.4) | 125.3 (+29.0) |
| i18next | 142.6 (+46.3) | 141.8 (+45.5) |
| paraglide | 139.2 (+42.9) | 139.2 (+42.9) |
| paraglide-per-locale | 109.2 (+12.9) | 106.3 (+10.0) |

The layer alone, measured as the build with six calls less the same build of the baseline:

| Prototype | Raw | Gzip | Brotli |
|---|---|---|---|
| typed-catalog | 2.2 | 0.9 | 0.9 |
| typed-catalog-fn | 2.3 | 0.9 | 0.9 |
| i18next | 59.7 | 19.0 | 17.1 |
| paraglide | 5.0 | 1.8 | 1.7 |

The rest is mostly ids: a catalog looked up by id carries each id in the chunk and again at the call. Cutting every id of the typed catalog to a few characters took a first visit from 125.9 to 107.7 kB gzip, 18.2 less, which is below Paraglide's per-locale build (109.2), where there are no ids to look up.

## Cold start, first run

Headless Chromium 161.0.8219.4, cache off, a new context for each load, 15 loads of each case in random order (the first round left out). "Title" is when the translated heading enters the page; "FCP" is the first contentful paint. Milliseconds.

**Title**

| Build | Language | Loopback, 1x CPU | Loopback, 4x slower CPU | 40 ms and 10 Mbit/s, 1x | 40 ms and 10 Mbit/s, 4x |
|---|---|---|---|---|---|
| baseline | en | 14 [13 to 18] | 42 [38 to 49] | 165 [160 to 168] | 191 [180 to 195] |
| typed-catalog | en | 26 [24 to 27] | 94 [88 to 99] | 198 [194 to 201] | 259 [250 to 264] |
| typed-catalog | es | 27 [24 to 29] | 94 [87 to 105] | 196 [194 to 201] | 259 [249 to 276] |
| typed-catalog-fn | en | 26 [24 to 28] | 100 [87 to 109] | 201 [197 to 204] | 262 [254 to 270] |
| typed-catalog-fn | es | 26 [25 to 30] | 101 [90 to 114] | 198 [193 to 204] | 262 [251 to 271] |
| i18next | en | 26 [24 to 31] | 108 [94 to 114] | 208 [203 to 215] | 279 [269 to 289] |
| i18next | es | 26 [24 to 32] | 109 [101 to 133] | 208 [203 to 214] | 284 [260 to 292] |
| paraglide | en | 26 [24 to 44] | 75 [65 to 84] | 200 [196 to 204] | 243 [235 to 248] |
| paraglide | es | 26 [24 to 31] | 73 [63 to 86] | 200 [194 to 206] | 241 [236 to 250] |
| paraglide-per-locale | en | 24 [22 to 27] | 66 [61 to 73] | 183 [177 to 190] | 224 [219 to 235] |
| paraglide-per-locale | es | 24 [21 to 26] | 69 [61 to 73] | 180 [177 to 186] | 218 [211 to 242] |
| typed-catalog, no preload | en | 28 [25 to 32] | 98 [87 to 108] | 240 [236 to 245] | 289 [282 to 299] |
| typed-catalog, no preload | es | 28 [26 to 30] | 98 [90 to 104] | 238 [230 to 240] | 289 [282 to 295] |
| i18next, no preload | en | 31 [27 to 32] | 110 [97 to 123] | 253 [248 to 256] | 315 [308 to 323] |
| i18next, no preload | es | 31 [28 to 37] | 111 [100 to 132] | 253 [249 to 256] | 311 [304 to 318] |

**FCP**

| Build | Language | Loopback, 1x CPU | Loopback, 4x slower CPU | 40 ms and 10 Mbit/s, 1x | 40 ms and 10 Mbit/s, 4x |
|---|---|---|---|---|---|
| baseline | en | 32 [32 to 44] | 88 [80 to 100] | 184 [180 to 192] | 248 [228 to 252] |
| typed-catalog | en | 48 [40 to 52] | 132 [120 to 140] | 212 [208 to 220] | 296 [284 to 308] |
| typed-catalog | es | 52 [48 to 60] | 152 [140 to 180] | 220 [212 to 224] | 320 [304 to 344] |
| typed-catalog-fn | en | 44 [40 to 48] | 136 [120 to 156] | 216 [212 to 228] | 300 [288 to 312] |
| typed-catalog-fn | es | 48 [44 to 52] | 160 [144 to 180] | 220 [216 to 228] | 324 [304 to 336] |
| i18next | en | 44 [40 to 48] | 144 [124 to 152] | 228 [220 to 236] | 320 [308 to 328] |
| i18next | es | 52 [48 to 56] | 168 [156 to 208] | 232 [224 to 240] | 352 [324 to 360] |
| paraglide | en | 44 [40 to 68] | 128 [100 to 136] | 220 [216 to 232] | 296 [284 to 308] |
| paraglide | es | 48 [44 to 56] | 148 [116 to 160] | 224 [220 to 232] | 316 [304 to 328] |
| paraglide-per-locale | en | 44 [40 to 44] | 112 [96 to 128] | 204 [196 to 212] | 276 [268 to 296] |
| paraglide-per-locale | es | 48 [44 to 52] | 140 [116 to 160] | 204 [200 to 212] | 292 [280 to 328] |
| typed-catalog, no preload | en | 44 [40 to 60] | 140 [120 to 148] | 264 [248 to 268] | 328 [316 to 336] |
| typed-catalog, no preload | es | 52 [44 to 56] | 160 [144 to 172] | 264 [256 to 268] | 348 [340 to 356] |
| i18next, no preload | en | 48 [44 to 52] | 148 [132 to 168] | 268 [264 to 272] | 352 [344 to 360] |
| i18next, no preload | es | 52 [48 to 60] | 172 [156 to 200] | 272 [268 to 280] | 368 [356 to 380] |

**Flash of another language: none seen**, in any build, language or condition. A `MutationObserver` in the page noted every text the heading ever had, with `<html lang>`; each load gave exactly one, in the right language. The page stays empty until the messages arrive. The price is that wait, not a flash.

### Chrome DevTools traces

One trace per case, cold reload, cache ignored, visible page, Chrome 159. **One run each, so they show what loads, not which is faster**: the typed catalog in Spanish at 4x gave 412 ms once, while the repeated runs above put it level with English.

| Build | Language | CPU | LCP, ms | Title, ms | Files |
|---|---|---|---|---|---|
| baseline | en | 1x | 57 | not read | index |
| baseline | en | 4x | 152 | not read | index |
| typed-catalog | en | 1x | 69 | 36.3 | index 73667 B, locale-en 35808 B |
| typed-catalog | en | 4x | 198 | 138.5 | index 73667 B, locale-en 35808 B |
| typed-catalog | es | 4x | 412 | 294.6 | index 73667 B, locale-es 33297 B |
| typed-catalog | es | 1x | 92 | 38.7 | index 73667 B, locale-es 33297 B |
| i18next | en | 1x | 73 | 43.4 | index 89894 B, locale-en 34125 B |
| i18next | en | 4x | 202 | 146.1 | index 89894 B, locale-en 34125 B |
| i18next | es | 4x | 330 | 232 | index 89894 B, locale-es 32189 B |
| i18next | es | 1x | 91 | 42.6 | index 89894 B, locale-es 32189 B |
| paraglide | en | 1x | 85 | 43.5 | index 115231 B |
| paraglide | en | 4x | 188 | 132.2 | index 115231 B |
| paraglide | es | 4x | 214 | 123.8 | index 115231 B |
| paraglide | es | 1x | 89 | 47.5 | index 115231 B |
| paraglide-per-locale | en | 1x | 74 | 41.5 | index 94185 B |
| paraglide-per-locale | en | 4x | 287 | 109.6 | index 94185 B |
| paraglide-per-locale | es | 4x | 229 | 135.6 | index 90778 B |
| paraglide-per-locale | es | 1x | 85 | 39.7 | index 90778 B |

The catalogs loaded only the chunk of the active language. Paraglide's default build always loads one file with both. Layout shift was 0 in all.

### Why every candidate starts later than the baseline

No candidate matched the baseline, so two follow-ups looked for the reason, with the typed catalog. Title in ms, median [lowest to highest], 15 runs.

| English messages come | Language | Loopback, 1x | Loopback, 4x | 40 ms, 1x | 40 ms, 4x |
|---|---|---|---|---|---|
| baseline: text in the code | en | 16 [15 to 17] | 42 [40 to 46] | 166 [161 to 170] | 190 [181 to 193] |
| chunk asked for by the entry, preloaded | en | 27 [25 to 32] | 93 [88 to 100] | 201 [195 to 204] | 259 [255 to 266] |
| chunk asked for by the entry, preloaded | es | 28 [26 to 30] | 93 [86 to 100] | 200 [196 to 204] | 257 [251 to 264] |
| chunk imported by the script in `<head>` | en | 22 [20 to 24] | 90 [74 to 114] | 194 [188 to 197] | 232 [222 to 237] |
| chunk imported by the script in `<head>` | es | 21 [20 to 26] | 90 [82 to 99] | 195 [191 to 197] | 232 [228 to 240] |
| inside the entry; Spanish on demand | en | 25 [22 to 27] | 75 [70 to 80] | 190 [185 to 199] | 238 [234 to 246] |
| inside the entry; Spanish on demand | es | 29 [27 to 32] | 94 [90 to 114] | 222 [219 to 227] | 285 [279 to 293] |

The first `Intl.NumberFormat` of a page costs 4.7 ms, and 20.4 ms with a CPU four times slower (15 new browsers). `Intl.PluralRules` costs 0.1 and 0.5 ms, and a second use of either, almost nothing. The baseline uses no `Intl`. With English inside the entry the gap to the baseline is 9 ms, and 33 ms at 4x; the first formatted number would account for about half of it. That is an inference from two measurements, not a trace. The product may pay that cost already where it calls `toLocaleString('es')`; this was not checked.

### Vite's dev server

The lab runs today with `vite`, not with a build, so this is the start the designer sees. Title in ms, median (lowest to highest), 10 runs, warm server.

| Prototype | English | Spanish | Requests |
|---|---|---|---|
| baseline | 100 (61 to 146) | not translated | 15 |
| typed-catalog | 75 (65 to 97) | 65 (61 to 87) | 31 |
| typed-catalog-fn | 63 (61 to 67) | 66 (62 to 90) | 31 |
| i18next | 73 (66 to 139) | 76 (68 to 147) | 32 |
| paraglide | 78 (70 to 92) | 73 (70 to 85) | 21 |

The prototypes ran one after another here, not in random order, and the baseline came first and shows a wide spread: read these as "the same order", nothing finer. The 13 area files of a catalog are 13 more requests here.

### Changing the language in place

| Prototype | First change, with the download, ms | Later changes, median of 20, ms | Any text left in English (of 201) |
|---|---|---|---|
| typed-catalog | 10.3 | 0.3 | 0 |
| typed-catalog-fn | 12.4 | 0.3 | 0 |
| i18next | 8 | 2.5 | 0 |
| paraglide | 1.4 | 0.3 | 0 |

All four changed without reloading. Paraglide does so here because the prototype overrides `getLocale` and mounts the tree again; its own `setLocale` reloads the page by default, and its per-locale build cannot change in place at all.

## Cost of a call and of a re-render

ns per call in Chromium, median of 15 rounds of 100,000 calls (English). "Two numbers" formats both with `Intl.NumberFormat`. The re-render is 200 controls, each calling the translate function, through `flushSync`: ms, 25 rounds of 50.

| Prototype | Plain | Two variables | Plural | Two numbers | Choice | 200 controls, ms |
|---|---|---|---|---|---|---|
| baseline | 4 | 14 | 6 | 13 | 4 | 0.05 [0.05 to 0.06] |
| typed-catalog | 6 | 39 | 287 | 341 | 10 | 0.06 [0.06 to 0.07] |
| typed-catalog-fn | 6 | 24 | 292 | 326 | 9 | 0.07 [0.06 to 0.08] |
| i18next | 580 | 1162 | 2113 | 9803 | 699 | 0.46 [0.45 to 0.48] |
| paraglide | 15 | 29 | 778 | 859 | 15 | 0.07 [0.07 to 0.08] |
| paraglide-per-locale | 4 | 18 | 769 | 810 | 4 | 0.06 [0.06 to 0.07] |

Under Bun, as the server and the MCP server would run it, ns:

| Prototype | Plain | Two variables | Plural | Two numbers | Choice |
|---|---|---|---|---|---|
| typed-catalog | 1 | 42 | 416 | 487 | 17 |
| typed-catalog-fn | 7 | 29 | 386 | 438 | 6 |
| i18next | 580 | 1471 | 4031 | 22285 | 2145 |
| paraglide | 57 | 168 | 1323 | 1015 | 13 |

Against a 16.7 ms frame, 200 controls take 0.06 ms with a typed catalog and 0.46 ms with i18next: neither would be felt. i18next builds a number format again for each formatted number, about 5 microseconds each. The clock of the browser is coarse, so differences of a few ns mean nothing.

## `tsc`

Wall time of the whole process, 15 runs each in random order. The baseline is the same code without a catalog.

| Prototype | Median, ms | Lowest to highest |
|---|---|---|
| baseline | 134 | 119 to 173 |
| typed-catalog | 220 | 189 to 297 |
| typed-catalog-fn | 181 | 152 to 257 |
| i18next | 383 | 338 to 630 |
| paraglide | 152 | 138 to 178 |

Paraglide also needs its compile step before `tsc`: 0.35 to 0.60 s in three runs, and `inlang check` 1.9 to 2.4 s. i18next was measured with its default typing; its stricter "selector" typing also passed, and was not timed again.

## Type safety: things broken on purpose

Each case changes one thing in a copy, and then runs `tsc`, the library's own check (`i18next-cli status` and `lint`; `inlang check`), and prints what a Spanish reader would see. Texts are cut to fit; they are whole in `measurements.json`.

| Broken | Typed catalog, data | Typed catalog, functions | i18next | Paraglide |
|---|---|---|---|---|
| key deleted in Spanish | tsc fails | tsc fails | own check fails | own check fails |
| key in Spanish that English does not have | tsc fails | tsc fails | **nobody** | own check fails |
| variable renamed in the Spanish message | tsc fails | tsc fails | **warning only** | tsc fails |
| variable left out of the Spanish message | tsc fails | **nobody** | **warning only** | own check fails |
| plural form `other` forgotten in Spanish | tsc fails | tsc fails | own check fails | own check fails |
| plural form `many` (exact millions) absent in Spanish | **nobody** | **nobody** | **nobody** | **nobody** |
| select case forgotten in Spanish | tsc fails | tsc fails | own check fails | own check fails |
| call: wrong variable name | tsc fails | tsc fails | tsc fails | tsc fails |
| call: extra variable | tsc fails | tsc fails | own check fails | tsc fails |
| call: no variables given | tsc fails | tsc fails | tsc fails | tsc fails |
| call: number where text is expected | tsc fails | tsc fails | **nobody** | **nobody** |
| call: text where a number is expected | tsc fails | tsc fails | tsc fails | **nobody** |
| call: object where text is expected | tsc fails | tsc fails | tsc fails | **nobody** |
| call: plural without count | tsc fails | tsc fails | tsc fails | tsc fails |
| call: key that does not exist | tsc fails | tsc fails | tsc fails | tsc fails |

These cases are about Spanish. **In a language with more plural forms the typed catalogs would let a mistake pass:** their type asks for `one` and `other` in every language. A Polish plural without `few` compiled, and would show the `other` form; a Japanese one without `one` did not compile, though Japanese has none. `i18next-cli status` knows the forms of each language: with Polish added as a copy of Spanish, it reported 92 absent.

How to read the cells that say **nobody**:

- **`many` absent** can be caught in the typed catalogs, as "Plural forms that the engines return" shows. It is left out on purpose in these and in i18next's linter: Spanish uses it only for exact millions, and those show the `other` form. In Paraglide, a plural written with `other` instead of the catch-all `*` shows **the id** for 1,000,000, and `inlang check` finds nothing. `other` was the choice of this harness, but it is also how the first plural example of Paraglide's documentation is written (`docs/variants.md`), and it is right for English.
- **Functions, variable left out:** a function may ignore its argument. `prototypes/typed-catalog-fn/check-variables.ts` finds it by calling every message.
- **i18next, number for text:** its inferred type for a value is `string | number`.
- **Paraglide, wrong kinds of value:** its generated type is `NonNullable<unknown>`, so an object reaches the user as `[object Object]`.
- **i18next, extra key in Spanish:** the sentence is dead weight; nobody sees it.

What the errors say, and what the reader would see if nobody looked:

### typed-catalog

- **key deleted in Spanish.** tsc: `src/check.ts(5,14): error TS2322: Type 'true' is not assignable to type '"trash.isBack"'. ⏎ src/locales/es/trash.ts(45,12): error TS2741: Property '"trash.isBack"' is missing in type '{ readonly "trash.alreadyGone": "«{family}» ya no está en la papelera."; readonly "trash.restoreFailed": "No se pudo recuperar «{family}»: {why}"; …`. Reader sees: `throws TypeError: m is not an Object. (evaluating '"by" in m')`
- **key in Spanish that English does not have.** tsc: `src/locales/es/trash.ts(7,3): error TS2353: Object literal may only specify known properties, and '"trash.isBackk"' does not exist in type 'Translation<{ readonly "trash.isBack": "“{family}” is back."; readonly "trash.alreadyGone": "“{family}” is no longer in the trash."; readonly "trash.restoreFailed": "Could not restore “{fami …`. Reader sees: `«Lab Sans» está de vuelta.`
- **variable renamed in the Spanish message.** tsc: `src/check.ts(5,14): error TS2322: Type 'true' is not assignable to type '"trash.isBack"'.`. Reader sees: `«undefined» está de vuelta.`
- **variable left out of the Spanish message.** tsc: `src/check.ts(5,14): error TS2322: Type 'true' is not assignable to type '"trash.isBack"'.`. Reader sees: `La fuente está de vuelta.`
- **plural form `other` forgotten in Spanish.** tsc: `src/check.ts(5,14): error TS2322: Type 'true' is not assignable to type '"trash.usesLetters"'. ⏎ src/locales/es/trash.ts(10,3): error TS2741: Property 'other' is missing in type '{ readonly one: "Una pieza de otro proyecto usa sus letras y se quedará sin ellas"; }' but required in type 'Plural'. ⏎ src/runtime.ts(13,13): error TS …`. Reader sees: `throws TypeError: undefined is not an object (evaluating 's.split')`
- **plural form `many` (exact millions) absent in Spanish.** tsc: passes. Reader sees: `1.000.000 piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **select case forgotten in Spanish.** tsc: `src/check.ts(5,14): error TS2322: Type 'true' is not assignable to type '"trash.erased"'. ⏎ src/locales/es/trash.ts(11,33): error TS2741: Property '"piece"' is missing in type '{ readonly font: "La fuente se ha borrado y no se puede recuperar"; readonly project: "El proyecto se ha borrado y no se puede recuperar"; }' but require …`. Reader sees: `throws TypeError: undefined is not an object (evaluating 's.split')`
- **call: wrong variable name.** tsc: `src/probe.ts(2,48): error TS2561: Object literal may only specify known properties, but 'famly' does not exist in type 'Named<"family">'. Did you mean to write 'family'?`. Reader sees: `«undefined» está de vuelta.`
- **call: extra variable.** tsc: `src/probe.ts(2,61): error TS2353: Object literal may only specify known properties, and 'extra' does not exist in type 'Named<"family">'.`. Reader sees: `«x» está de vuelta.`
- **call: no variables given.** tsc: `src/probe.ts(2,28): error TS2554: Expected 2 arguments, but got 1.`. Reader sees: `«{family}» está de vuelta.`
- **call: number where text is expected.** tsc: `src/probe.ts(2,48): error TS2322: Type 'number' is not assignable to type 'string'.`. Reader sees: `«5» está de vuelta.`
- **call: text where a number is expected.** tsc: `src/probe.ts(2,71): error TS2322: Type 'string' is not assignable to type 'number'.`. Reader sees: `Cobertura x: many/3`
- **call: object where text is expected.** tsc: `src/probe.ts(2,48): error TS2322: Type '{ a: number; }' is not assignable to type 'string'.`. Reader sees: `«[object Object]» está de vuelta.`
- **call: plural without count.** tsc: `src/probe.ts(2,51): error TS2741: Property 'count' is missing in type '{}' but required in type '{ count: number; }'.`. Reader sees: `undefined piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **call: key that does not exist.** tsc: `src/probe.ts(2,30): error TS2345: Argument of type '"trash.nope"' is not assignable to parameter of type '"common.accentBand" \| "common.accents" \| "common.addLinesThe" \| "common.addShiftToggles" \| "common.adhesionText" \| "common.afterTwoStays" \| "common.agentRestoreLeaves" \| ... 1592 more ... \| "trash.windowsRefusesMove"'.`. Reader sees: `throws TypeError: m is not an Object. (evaluating '"by" in m')`

### typed-catalog-fn

- **key deleted in Spanish.** tsc: `src/locales/es/trash.ts(46,3): error TS2741: Property '"trash.isBack"' is missing in type '{ "trash.alreadyGone": (v: { family: string; }) => string; "trash.restoreFailed": (v: { family: string; why: string; }) => string; "trash.moved": (v: { family: string; }) => string; "trash.usesLetters": ...; ... 34 more ...; "trash.outlive …`. Reader sees: `undefined`
- **key in Spanish that English does not have.** tsc: `src/locales/es/trash.ts(8,3): error TS2353: Object literal may only specify known properties, and '"trash.isBackk"' does not exist in type 'Translation<{ "trash.isBack": (v: { family: string; }) => string; "trash.alreadyGone": (v: { family: string; }) => string; "trash.restoreFailed": (v: { family: string; why: string; }) => str …`. Reader sees: `«Lab Sans» está de vuelta.`
- **variable renamed in the Spanish message.** tsc: `src/locales/es/trash.ts(7,32): error TS2339: Property 'familia' does not exist on type '{ family: string; }'.`. Reader sees: `«undefined» está de vuelta.`
- **variable left out of the Spanish message.** tsc: passes. Reader sees: `La fuente está de vuelta.`
- **plural form `other` forgotten in Spanish.** tsc: `src/locales/es/trash.ts(11,47): error TS2741: Property 'other' is missing in type '{ one: string; }' but required in type 'Forms'.`. Reader sees: `undefined`
- **plural form `many` (exact millions) absent in Spanish.** tsc: passes. Reader sees: `1.000.000 piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **select case forgotten in Spanish.** tsc: `src/locales/es/trash.ts(12,39): error TS2741: Property 'piece' is missing in type '{ font: string; project: string; }' but required in type 'Record<"font" \| "piece" \| "project", string>'.`. Reader sees: `undefined`
- **call: wrong variable name.** tsc: `src/probe.ts(2,48): error TS2561: Object literal may only specify known properties, but 'famly' does not exist in type '{ family: string; }'. Did you mean to write 'family'?`. Reader sees: `«undefined» está de vuelta.`
- **call: extra variable.** tsc: `src/probe.ts(2,61): error TS2353: Object literal may only specify known properties, and 'extra' does not exist in type '{ family: string; }'.`. Reader sees: `«x» está de vuelta.`
- **call: no variables given.** tsc: `src/probe.ts(2,28): error TS2554: Expected 2 arguments, but got 1.`. Reader sees: `throws TypeError: undefined is not an object (evaluating 'v.family')`
- **call: number where text is expected.** tsc: `src/probe.ts(2,48): error TS2322: Type 'number' is not assignable to type 'string'.`. Reader sees: `«5» está de vuelta.`
- **call: text where a number is expected.** tsc: `src/probe.ts(2,71): error TS2322: Type 'string' is not assignable to type 'number'.`. Reader sees: `Cobertura x: NaN/3`
- **call: object where text is expected.** tsc: `src/probe.ts(2,48): error TS2322: Type '{ a: number; }' is not assignable to type 'string'.`. Reader sees: `«[object Object]» está de vuelta.`
- **call: plural without count.** tsc: `src/probe.ts(2,51): error TS2741: Property 'count' is missing in type '{}' but required in type '{ count: number; }'.`. Reader sees: `NaN piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **call: key that does not exist.** tsc: `src/probe.ts(2,30): error TS2345: Argument of type '"trash.nope"' is not assignable to parameter of type '"common.accentBand" \| "common.accents" \| "common.addLinesThe" \| "common.addShiftToggles" \| "common.adhesionText" \| "common.afterTwoStays" \| "common.agentRestoreLeaves" \| ... 1592 more ... \| "trash.windowsRefusesMove"'.`. Reader sees: `undefined`

### i18next

- **key deleted in Spanish.** tsc: passes. Own check: `fails: status (1): - es: [100% (1777/1778 keys)  — 1 identical to en, 1 absent / Error: Incomplete translations detected. ⏎ lint (0): ✔ No issues found.`. Reader sees: `trash.isBack`
- **key in Spanish that English does not have.** tsc: passes. Own check: `passes: status (0):  ⏎ lint (0): ✔ No issues found.`. Reader sees: `«Lab Sans» está de vuelta.`
- **variable renamed in the Spanish message.** tsc: passes. Own check: `passes: status (0):  ⏎ lint (0): .cli/es/translation.json /   406: Warning: Placeholder mismatch: "trash.isBack: missing {{family}}, unexpected {{familia}} (compared with "en")" / ⚠ Linter found 1 potential issues.`. Reader sees: `«{{familia}}» está de vuelta.`
- **variable left out of the Spanish message.** tsc: passes. Own check: `passes: status (0):  ⏎ lint (0): .cli/es/translation.json /   406: Warning: Placeholder mismatch: "trash.isBack: missing {{family}} (compared with "en")" / ⚠ Linter found 1 potential issues.`. Reader sees: `La fuente está de vuelta.`
- **plural form `other` forgotten in Spanish.** tsc: passes. Own check: `fails: status (1): - es: [100% (1777/1778 keys)  — 1 identical to en, 1 absent / Error: Incomplete translations detected. ⏎ lint (0): .cli/es/translation.json /   410: Warning: Placeholder mismatch: "trash.usesLetters_one: missing {{count}} (compared with "en")" / ⚠ Linter found 1 potential issues.`. Reader sees: `trash.usesLetters`
- **plural form `many` (exact millions) absent in Spanish.** tsc: passes. Own check: `passes: status (0):  ⏎ lint (0): ✔ No issues found.`. Reader sees: `1.000.000 piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **select case forgotten in Spanish.** tsc: passes. Own check: `fails: status (1): - es: [100% (1777/1778 keys)  — 1 identical to en, 1 absent / Error: Incomplete translations detected. ⏎ lint (0): ✔ No issues found.`. Reader sees: `trash.erased`
- **call: wrong variable name.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["trash.isBack", { famly: "x"; }]' is not assignable to parameter of type '[key: ("trash.isBack" \| "trash.isBack"[]) & { 'pass these arguments as t() options': { family: string \| number; }; }] \| [key: string \| string[], defaultValue: string] \| [key: string \| string[], options:  …`. Own check: `fails: status (0):  ⏎ lint (1): src/probe.ts /   3: Error: Interpolation issue: "Interpolation parameter "family" was not provided" /   3: Error: Interpolation issue: "Parameter "famly" is not used in translation string" / ✖ Linter found 2 potential issues.`. Reader sees: `«{{family}}» está de vuelta.`
- **call: extra variable.** tsc: passes. Own check: `fails: status (0):  ⏎ lint (1): src/probe.ts /   3: Error: Interpolation issue: "Parameter "extra" is not used in translation string" / ✖ Linter found 1 potential issues.`. Reader sees: `«x» está de vuelta.`
- **call: no variables given.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["trash.isBack"]' is not assignable to parameter of type '[key: ("trash.isBack" \| "trash.isBack"[]) & { 'pass these arguments as t() options': { family: string \| number; }; }] \| [key: string \| string[], defaultValue: never] \| [key: string \| string[], options: TOptionsBase & $Di …`. Own check: `fails: status (0):  ⏎ lint (1): src/probe.ts /   3: Error: Interpolation issue: "Interpolation parameter "family" was not provided" / ✖ Linter found 1 potential issues.`. Reader sees: `«{{family}}» está de vuelta.`
- **call: number where text is expected.** tsc: passes. Own check: `passes: status (0):  ⏎ lint (0): ✔ No issues found.`. Reader sees: `«5» está de vuelta.`
- **call: text where a number is expected.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["engine.coverageTarget", { charset: "x"; have: "many"; want: 3; }]' is not assignable to parameter of type '[key: ("engine.coverageTarget" \| "engine.coverageTarget"[]) & { 'pass these arguments as t() options': { charset: string \| number; } & { have: number; } & { want: number …`. Own check: `passes: status (0):  ⏎ lint (0): ✔ No issues found.`. Reader sees: `Cobertura x: NaN/3`
- **call: object where text is expected.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["trash.isBack", { family: { a: 1; }; }]' is not assignable to parameter of type '[key: ("trash.isBack" \| "trash.isBack"[]) & { 'pass these arguments as t() options': { family: string \| number; }; }] \| [key: string \| string[], defaultValue: string] \| [key: string \| string[], op …`. Own check: `passes: status (0):  ⏎ lint (0): ✔ No issues found.`. Reader sees: `«[object Object]» está de vuelta.`
- **call: plural without count.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["trash.usesLetters", {}]' is not assignable to parameter of type '[key: ("trash.usesLetters" \| "trash.usesLetters"[]) & { 'pass these arguments as t() options': { count: number; }; }] \| [key: string \| string[], defaultValue: string] \| [key: string \| string[], options: $Diction …`. Own check: `fails: status (1): - es: [100% (1778/1779 keys)  — 1 identical to en, 1 absent / ⚠ Primary language "en" is missing 1 key(s) that are used in code. / Error: Incomplete translations detected. ⏎ lint (0): ✔ No issues found.`. Reader sees: `trash.usesLetters`
- **call: key that does not exist.** tsc: `src/probe.ts(3,30): error TS2345: Argument of type '["trash.nope"]' is not assignable to parameter of type '[key: "common.accentBand" \| "common.accents" \| "common.addLinesThe" \| "common.addShiftToggles" \| "common.adhesionText" \| "common.afterTwoStays" \| "common.agentRestoreLeaves" \| ... 1786 more ... \| TemplateStringsArray] \| .. …`. Own check: `fails: status (1): - es: [100% (1778/1779 keys)  — 1 identical to en, 1 absent / ⚠ Primary language "en" is missing 1 key(s) that are used in code. / Error: Incomplete translations detected. ⏎ lint (0): ✔ No issues found.`. Reader sees: `trash.nope`

### paraglide

- **key deleted in Spanish.** tsc: passes. Own check: `fails: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-translation (1) ⏎   trash_isBack  es  no translation ⏎  ⏎ 1 finding`. Reader sees: `“Lab Sans” is back.`
- **key in Spanish that English does not have.** tsc: passes. Own check: `fails: Checked project.inlang · 1601 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-translation (1) ⏎   trash_isBackk  en  no translation ⏎  ⏎ unused-message (1)`. Reader sees: `«Lab Sans» está de vuelta.`
- **variable renamed in the Spanish message.** tsc: `src/calls.ts(12,26): error TS2741: Property 'familia' is missing in type '{ family: string; }' but required in type 'Trash_Isback1Inputs'.`. Own check: `fails: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-variable (1) ⏎   trash_isBack  es  missing {family} ⏎  ⏎ unknown-variable (1)`. Reader sees: `«undefined» está de vuelta.`
- **variable left out of the Spanish message.** tsc: passes. Own check: `fails: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-variable (1) ⏎   trash_isBack  es  missing {family} ⏎  ⏎ 1 finding`. Reader sees: `La fuente está de vuelta.`
- **plural form `other` forgotten in Spanish.** tsc: passes. Own check: `fails: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-variant (1) ⏎   trash_usesLetters  es  no form for countPlural=* ⏎  ⏎ 1 finding`. Reader sees: `Una pieza de otro proyecto usa sus letras y se quedará sin ellas`
- **plural form `many` (exact millions) absent in Spanish.** tsc: passes. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `trash_usesLetters`
- **select case forgotten in Spanish.** tsc: passes. Own check: `fails: Checked project.inlang · 1600 messages · locales en, es · 3 source files in src ⏎  ⏎ missing-variant (1) ⏎   trash_erased  es  no form for kind=piece ⏎  ⏎ 1 finding`. Reader sees: `El proyecto se ha borrado y no se puede recuperar`
- **call: wrong variable name.** tsc: `src/probe.ts(2,45): error TS2561: Object literal may only specify known properties, but 'famly' does not exist in type 'Trash_Isback1Inputs'. Did you mean to write 'family'?`. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `«undefined» está de vuelta.`
- **call: extra variable.** tsc: `src/probe.ts(2,58): error TS2353: Object literal may only specify known properties, and 'extra' does not exist in type 'Trash_Isback1Inputs'.`. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `«x» está de vuelta.`
- **call: no variables given.** tsc: `src/probe.ts(2,30): error TS2554: Expected 1-2 arguments, but got 0.`. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `«undefined» está de vuelta.`
- **call: number where text is expected.** tsc: passes. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `«5» está de vuelta.`
- **call: text where a number is expected.** tsc: passes. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `Cobertura x: NaN/3`
- **call: object where text is expected.** tsc: passes. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `«[object Object]» está de vuelta.`
- **call: plural without count.** tsc: `src/probe.ts(2,48): error TS2741: Property 'count' is missing in type '{}' but required in type 'Trash_Usesletters1Inputs'.`. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `NaN piezas de otros proyectos usan sus letras y se quedarán sin ellas`
- **call: key that does not exist.** tsc: `src/probe.ts(2,30): error TS2551: Property 'trash_nope' does not exist on type 'typeof import("paraglide/src/paraglide/messages/_index")'. Did you mean 'trash_none'?`. Own check: `passes: Checked project.inlang · 1600 messages · locales en, es · 4 source files in src ⏎  ⏎ ✔ No findings.`. Reader sees: `throws TypeError: m is not a function. (In 'm(void 0, { locale: "es" })', 'm' is undefined)`

## Finding hard-coded text and unused messages

Six pieces of text were planted in a component (an attribute, text between tags, two inside `{condition ? … : …}`, an `aria-label` in braces, and one passed to a function), and one unused message in the catalog.

| Check | Planted text found, of 6 | Unused message | Remarks |
|---|---|---|---|
| Our script on TypeScript's own parser (`typed-catalog/check-copy.ts`, 35 lines) | 5 | found | exit 1. It misses text passed to a function. Over the dashboard of the lab (80 files) it took 0.2 s and reported 803 places |
| `i18next-cli lint` 1.99.2 | 2 | `status --unused`: 24 false alarms on healthy code | it skipped text inside `<b>` (1 found until the tag was `<p>`). The false alarms are choices whose `context` is not a literal |
| `oxlint` 1.99.0, `react/jsx-no-literals` | 3 | does not look | also reported `className`, `data-id` and `×`; it misses text inside a condition |
| `inlang check` | does not look | found | cannot see messages reached by a dynamic key or a re-export |

Text passed to a function (a notice, an error) can be caught by the type check instead: if `t` returns a branded type `Text` and `toast` accepts only `Text`, `toast('Could not save the font')` fails with `error TS2345: Argument of type 'string' is not assignable to parameter of type 'Text'.` Paraglide's messages already return such a type.

## Not measured

- **The product itself**: its entry in kB, its start, its drag frame and its typing latency. The 200 controls stand in for them; nothing was put into the lab.
- FormatJS and Lingui: neither size nor speed.
- Real translations: sizes come from filler of the right length.
- Other browsers, Windows, and a real slow machine (the 4x CPU is emulated).
- What a DevTools trace says when repeated: one per case.
- Sentences with elements inside (`Viendo una <b>propuesta</b>`): no prototype has one, though the dashboard has up to 35.
- Whether layouts bear text 40 % longer: the made-up language was generated and typed, not shown in the lab.
