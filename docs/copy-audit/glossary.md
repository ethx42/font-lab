# Glossary (draft)

106 terms, joined from the English study (`glossary/research-en.md`), the Spanish study (`glossary/research-es.md`) and the interface map (`interface-map.md`). It decides nothing that is contested: it is written to be refuted. The 178 changes it leads to are in `proposals.md`. The same content, with every source, is in `glossary.json`.

- **Status.** 73 `agreed` (both studies and the map point the same way), 29 `contested`, 4 `product-name` (no trade equivalent). A concept that only one study covers is `contested`, never `agreed`: nobody has checked its partner.
- **Two languages.** Each definition is the one its study wrote. Neither is a translation of the other; "Pair" says where the boundaries differ.
- **Today.** Entries of the inventory that contain the name as a whole word, in any sense, ignoring case. "On screen" counts text for people, "for agents" text for agents; text both read is in both counts. So «color» or «punto» include other uses.
- **Citation check.** `glossary/citation-check.md` reopened 315 citations of the two studies. Citations it did not find are dropped or their link corrected, and counts are redone. Confidence is lowered where the support for the recommendation shrinks for that reason; the study's own rating is kept beside it. It covers the citations of the main contested decisions and a sample of the rest: a source it did not reach says "not independently checked". John Kane's book is cited without a link: read counts that include it one lower.
- **Ids do not change.** Keys of parameters, skins, species and libraries, and folder names such as `_papelera`, live in saved projects. Only what people read changes.

## All terms

| Concept | English | Spanish | Status |
|---|---|---|---|
| [The design the person is making: one project of the lab.](#typeface) | Typeface | tipografía | agreed |
| [A compiled file: TTF or WOFF2.](#font) | Font | fuente | agreed |
| [The set of related styles that share a design and a name.](#family) | Family | familia tipográfica | agreed |
| [One member of a family (Light, Bold, Bold Italic).](#style) | Style | estilo | agreed |
| [A complete set of drawings at one place of the axes, edited by the parameters.](#master) | Master | máster (plural: másteres) | agreed |
| [A named position on the axes, calculated from the masters.](#instance) | Instance | instancia | agreed |
| [A dimension the family varies along.](#design-axis) | Axis | eje (eje de peso, eje de ancho) | agreed |
| [The two kinds of file: one with a whole range of styles, or one per style.](#variable-static-font) | Variable font; Static font | fuente variable / fuente estática | agreed |
| [One drawing in the font.](#glyph) | Glyph | glifo | agreed |
| [What is typed (character) and the everyday word (letter).](#character-letter) | Character; Letter | carácter / letra / signo | agreed |
| [Another drawing for the same character (a.ss01).](#alternate) | Alternate | alternativa | agreed |
| [One glyph that replaces several (f_i).](#ligature) | Ligature | ligadura | agreed |
| [Capitals drawn at small size (a.sc).](#small-caps) | Small caps | versalitas | agreed |
| [Behaviour built into the font that an application can turn on.](#opentype-feature) | OpenType feature | función OpenType | agreed |
| [The vertical style of a family with an italic.](#upright) | Upright | redonda | agreed |
| [The companion of the upright, with its own letter shapes.](#italic) | Italic | cursiva | agreed |
| [The four-character foundry code of the font file.](#vendor-id) | open | código de fundición | contested |
| [The position on the weight axis, on the scale where Regular is 400.](#weight) | Weight | Peso | agreed |
| [The thickness of the vertical strokes of a master, in font units.](#stem-thickness) | Stem thickness | grosor de asta | agreed |
| [How far thin strokes depart from thick ones.](#contrast) | Contrast | contraste | agreed |
| [The angle of the thick and thin parts in round letters.](#stress) | Stress angle | eje de modulación | agreed |
| [The end of a stroke that has no serif.](#terminal) | Terminal | terminal | agreed |
| [The small stroke that finishes a main stroke.](#serif) | Serif | serifa | agreed |
| [The knob group that holds how strokes end, and today also cuts, stencil, branches, webs, drips and hooks.](#terminals-serifs-group) | Terminals & serifs | Terminales y serifas | contested |
| [The options of the serif parameter.](#serif-kinds) | None; Slab; Bracketed | sin serifa / egipcia / romana, con enlace curvo | contested |
| [White space inside a letter.](#counter) | Counter | contraforma | agreed |
| [How open c, e, a and s end.](#aperture) | Aperture | Apertura | contested |
| [How far round letters pass the flat ones.](#overshoot) | Overshoot | rebasamiento | contested |
| [How much thicker curved strokes are than straight ones.](#curve-thickness) | Curve thickness | open | contested |
| [Height of the flat lowercase.](#x-height) | x-height | altura de x | agreed |
| [Height of the flat capitals.](#cap-height) | Cap height | altura de mayúsculas | agreed |
| [Drawn height of b, d, h.](#ascender) | Ascender height | ascendente | agreed |
| [Drawn depth of g, p, q.](#descender) | Descender depth | descendente | agreed |
| [The line letters stand on.](#baseline) | Baseline | línea base | agreed |
| [How narrow or wide the letters are.](#width) | Width | ancho | agreed |
| [The knob group for heights and width.](#proportions-group) | Proportions | Proporciones | contested |
| [Leaning the upright letters by some degrees.](#slant) | Slant | inclinación | agreed |
| [The knob group for thickness, contrast and stress.](#stroke-group) | Stroke | Trazo | contested |
| [The share of the thin stroke that is kept where an arch leaves the stem (1 = no thinning).](#join-thickness) | Join thickness | grosor en las uniones | contested |
| [The full horizontal room of one glyph.](#advance-width) | Advance width | ancho de avance | agreed |
| [The space on each side of a glyph: the value, and the adjustment added to it.](#sidebearing) | Left sidebearing; Right sidebearing | espacio lateral izquierdo / derecho | agreed |
| [The multiplier of every sidebearing, and the activity.](#spacing) | Spacing | espaciado | agreed |
| [The mode where sidebearings and kerning are edited.](#spacing-mode) | Spacing & Kerning | Espaciado | contested |
| [The correction between two given letters.](#kerning) | Kerning | kerning | agreed |
| [One kerned pair.](#kerning-pair) | Kerning pair | par de kerning | agreed |
| [Letters that share the same kerning on one side.](#kerning-class) | Kerning class | grupo de kerning | contested |
| [Space added equally between all letters of one text.](#tracking) | Tracking | tracking | agreed |
| [The edge of a letter and the closed curves it is made of.](#outline) | Outline; Contour | contorno | agreed |
| [A run of nodes joined by lines or curves, open or closed.](#path) | open | trazado | contested |
| [What the designer drags: a point of an outline or of a skeleton.](#point) | Point; Skeleton point | nodo (del contorno, del esqueleto) | agreed |
| [The control that bends the curve.](#handle) | Handle | manejador | agreed |
| [A point at the furthest place of a curve.](#extreme-point) | Extreme point | punto extremo | agreed |
| [The place where an accent attaches.](#anchor) | Anchor | ancla | agreed |
| [A glyph reused inside another.](#component) | Component | componente | agreed |
| [The centre line of a stroke, and that line with thickness.](#skeleton-stroke) | Skeleton; Stroke | esqueleto / trazo | agreed |
| [How much of a letter is the designer's own.](#drawing-grade) | Parametric; Retouched; Custom skeleton; Custom outline | con parámetros / retocada / esqueleto propio / contorno propio | agreed |
| [The letter the parameters would give, shown behind an own drawing.](#background-letter) | Background | letra de referencia | contested |
| [A grey letter standing in for one that is not in the font yet.](#placeholder-letter) | Placeholder | letra provisional | agreed |
| [The area where one draws.](#canvas) | Canvas | lienzo | agreed |
| [The size and border of a finished piece.](#piece-frame) | Artboard | open | contested |
| [The mode with the grid of every glyph.](#glyph-overview) | Font overview | Glifos | contested |
| [The mode where one glyph is drawn.](#glyph-editor) | Glyph editor | Editor de glifo | agreed |
| [The mode where one types a text and sees it set.](#tester) | Tester | Probador | agreed |
| [Any live image of the design.](#preview) | Preview | vista previa | agreed |
| [A sheet or image made to be checked by eye.](#proof) | Proof | open | contested |
| [One text at several sizes.](#waterfall) | Waterfall | Cascada | contested |
| [A document that presents the finished typeface.](#specimen) | Specimen | espécimen | agreed |
| [Making the font files, and the mode that does it.](#export) | Export | Exportar | agreed |
| [The drawing the browser makes at once, before any file exists.](#live-preview) | Live preview | vista rápida | contested |
| [The actual file, shown as applications will show it.](#compiled-font) | Compiled font | fuente compilada | agreed |
| [A change that waits for the designer's decision.](#proposal) | Proposal | propuesta | agreed |
| [The one place where proposals wait.](#proposals-place) | Proposals | Propuestas | agreed |
| [A saved state of the project that can be restored.](#revision) | Revision | versión; historial de versiones | contested |
| [Taking back the last edit.](#undo) | Undo | deshacer | agreed |
| [Where deleted typefaces wait.](#trash) | Trash | papelera | agreed |
| [The ready design a new typeface starts from.](#starting-point) | Template | punto de partida | contested |
| [A saved set of values applied in one step to something that exists.](#preset) | Preset | open | contested |
| [Starting without any letter.](#blank-typeface) | Blank typeface | desde cero | agreed |
| [A value that shapes every letter of the typeface.](#parameter) | Parameter | parámetro | agreed |
| [What one letter adds on top of the parameters.](#adjustment) | Adjustment | ajuste | agreed |
| [The place on the axis being looked at.](#axis-position) | Weight 400 | posición en el eje | agreed |
| [The switch text / display / experimental, which sets how strict the checks are.](#intended-use) | Intended use | uso | agreed |
| [What the designer is after, in words, for the agents.](#brief) | Brief | descripción del encargo | agreed |
| [The number behind a random result.](#seed) | Seed | semilla | agreed |
| [Asking for another random result.](#randomize) | Randomize | otra variante | contested |
| [A temporary copy kept to compare with.](#snapshot) | Snapshot | instantánea; comparar | agreed |
| [Going back to the last saved state.](#revert-to-saved) | Revert to saved | volver a lo guardado | agreed |
| [Going back to the original value.](#reset-to-default) | Reset to default | restablecer | agreed |
| [The mode with a grid of random changes.](#explore-mode) | Explore | open | contested |
| [Making a result yours: apply a variant, skin or finish; accept a proposal.](#apply-accept) | open | aplicar; aceptar | contested |
| [The automatic tests of the design and of the files.](#checks) | Checks | comprobaciones | agreed |
| [The four levels in which checks report.](#severity-scale) | Blocks export; Worth a look; For your information; OK | error / advertencia / información | contested |
| [Remarks on the points and curves of a drawn letter.](#outline-checks) | Outline checks | avisos del dibujo | agreed |
| [Each thing the program points out.](#notice) | open | aviso | contested |
| [What a change made worse or better against the comparison point.](#effects-of-change) | Effects of your changes | efecto del cambio: mejora / empeora | agreed |
| [The state the effects are measured against.](#comparison-point) | Compared with… | comparar con: cuando la abriste / el punto marcado | agreed |
| [The workspace for words drawn once, as a picture.](#lettering) | Lettering | Lettering | contested |
| [One work of lettering.](#piece) | Piece | pieza de lettering | agreed |
| [How thick the main strokes of a piece are, relative to its size.](#stroke-thickness-piece) | Stroke thickness | grosor del trazo | agreed |
| [How the surface of a piece is rendered.](#finish) | Finish | acabado | agreed |
| [The panel with every family-wide parameter, and today also the master picker, the skins, the letter's adjustments, kerning and the metadata.](#parameters-panel) | Parameters | Parámetros | contested |
| [A removable treatment that dresses every letter and keeps the drawing under it.](#skin) | Skin | piel | product-name |
| [The set of skeletons a typeface is built on (sans, deco, elastic, fractura…); it decides which parameters exist.](#library) | (hidden) Skeleton set | sistema | product-name |
| [The method that draws the letters of a piece: from a font, organic, liquid.](#species) | (hidden) Letters from | especie | product-name |
| [The view where variants are chosen and crossed by generations.](#criadero) | Evolve | Criadero | product-name |
| [The words of the Criadero: the set born at once, its members, the chosen ones, the round.](#generation-vocabulary) | Generation; variants; parents | camada; variante; generación; cruzar; padres | contested |

## Font objects

### typeface

The design the person is making: one project of the lab. **agreed**, both studies. Where: Project menu, new-typeface gallery, trash, workspace switch, messages.

- **English: Typeface**. A typeface is the design
  - Not this: a font is not the drawing you are editing; a family is not a single weight.
  - Avoid: "typography" for a typeface (it is the practice of using type); "font" for the project ("font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction); "type family" and "font family" side by side.
  - Sources: [Google Fonts Knowledge, Font](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/font/content.md) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); [RoboFont glossary](https://robofont.com/documentation/glossary/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: tipografía**. El diseño de un conjunto de letras, cifras y signos que comparten una misma forma de estar dibujados. Es lo que diseñas aquí.
  - Not this: No es el archivo que instalas en el ordenador: eso es una fuente.
  - Avoid: fuente (for the design); letra; font; tipo de letra (as the project name).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/tipografia-serie-de-glifos); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed. Count: 5 for, 0 clear rivals (3 as counted). The three rivals use the word themselves; the error runs in favour of the recommendation.
- **Today:** «tipografía» 32 on screen, 2 for agents (`apps/web/src/components/CommandPalette.tsx:82`); «proyecto» 13 on screen, 4 for agents (`apps/web/src/components/AgentPanel.tsx:117`).
- **Pair:** Same thing. The general Spanish word also means the study and use of type (FundéuRAE), which the English study gives as the reason never to say "typography" here.
- **Proposals:** P011, P012, P013, P023, P155, P177.

### font

A compiled file: TTF or WOFF2. **agreed**, both studies. Where: Top bar compile state, tester, export, "letters from" selector of a piece.

- **English: Font**. a font is a file that lets you use it.
  - Not this: a font is not the drawing you are editing; a family is not a single weight.
  - Avoid: "typography" for a typeface (it is the practice of using type); "font" for the project ("font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction); "type family" and "font family" side by side.
  - Sources: [Google Fonts Knowledge, Font](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/font/content.md) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); [RoboFont glossary](https://robofont.com/documentation/glossary/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: fuente**. El archivo que se instala o se carga en una web para escribir con tu tipografía.
  - Not this: No es el diseño ni toda la familia: una familia estática reparte sus estilos en varias fuentes; una fuente variable los reúne en un archivo.
  - Avoid: font («font»: Pepe gives it in brackets after fuente; an unneeded anglicism); tipografía (for the file); typeface.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [FundéuRAE](https://www.fundeu.es/consulta/nomenclaturas-de-la-tipografia-24499/); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed.
- **Today:** «fuente» 63 on screen, 10 for agents (`packages/lettering/src/species/index.ts:120`).
- **Pair:** Same boundary: the file, not the design. In both languages the word also survives in fixed compounds (variable font, fuente variable).
- **Proposals:** P013.

### family

The set of related styles that share a design and a name. **agreed**, both studies. Where: Metadata, new-typeface gallery, export.

- **English: Family**. A family is a group of fonts that share a design and a name.
  - Not this: a font is not the drawing you are editing; a family is not a single weight.
  - Avoid: "typography" for a typeface (it is the practice of using type); "font" for the project ("font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction); "type family" and "font family" side by side.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: familia tipográfica** (short: familia). Conjunto de estilos que comparten un mismo diseño: por ejemplo, fina, regular y negrita, con sus cursivas.
  - Not this: No es una sola fuente ni una categoría como «con serifa».
  - Avoid: colección; grupo; set.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/familia) (not independently checked); [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/tipo-de-letra-las-fuentes-tipográficas) (not independently checked); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «familia» 24 on screen, 6 for agents (`apps/web/src/components/Inspector.tsx:249`).
- **Pair:** Same thing.
- **Proposals:** P013, P052.

### style

One member of a family (Light, Bold, Bold Italic). **agreed**, both studies. Where: Export, metadata. Today the word is on screen only as the title of a knob group of organic lettering.

- **English: Style**. One named variant within a family, for example Semibold Italic.
  - Not this: a weight (only one property of a style), an instance (a position on the axes, which may be given a style name), or a visual effect.
  - Avoid: variant ("variant" (Prototypo, for a member of the family)); variation; cut; "style" for a finish or a skin.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); [Google Fonts Knowledge, Style](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/style/content.md) (not independently checked); [OpenType name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: estilo**. Cada una de las variantes de una familia: fina, regular, negrita, cursiva…
  - Not this: No es el aspecto general del diseño ni un acabado gráfico.
  - Avoid: variable (noun); corte; face; modelo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/estilo-word) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «estilo» 1 on screen, 0 for agents (`packages/lettering/src/species/index.ts:45`).
- **Pair:** Same thing. The only use on screen today is another sense (a knob group).
- **Proposals:** P147.

### master

A complete set of drawings at one place of the axes, edited by the parameters. **agreed**, both studies. Where: Master picker, letter editor, spacing mode, messages.

- **English: Master**. A complete set of glyphs drawn at one point of the design, such as Light or Bold. Styles between masters are calculated from them.
  - Not this: an instance, which is calculated; a layer; "the main file".
  - Avoid: source (for this); master font ("Master font" adds nothing); extreme (use it for points); original.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 9, masters](https://help.fontlab.com/fontlab/9/articles/creating-and-managing-font-masters/); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed.
- **Spanish: máster (plural: másteres)** (short: máster). Dibujo completo de la tipografía en un extremo de un eje, por ejemplo la más fina o la más gruesa. Los estilos intermedios se calculan a partir de los másteres.
  - Not this: No es un estilo que se entrega ni una copia de seguridad.
  - Avoid: maestro («maestro», «maestros base»: TypeType ES (a translated foundry blog)); maestra; master («master/masters» without accent: Tortilla; current in speech, not adapted to Spanish spelling); masters; fuente principal; patrón.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Words of Type](https://wiki.wordsoftype.com/es/entry/master); 6 more in the JSON.
  - Confidence: high. Citation check: 9 confirmed.
- **Today:** «master» 34 on screen, 56 for agents (`apps/web/src/components/Inspector.tsx:310`); «masters» 25 on screen, 28 for agents (`apps/web/src/components/Inspector.tsx:318`); «maestro» 3 on screen, 0 for agents (`packages/lettering/src/species/fitness.ts:109`); «maestros» 2 on screen, 0 for agents (`apps/web/src/modes/glyph/Tools.tsx:117`); «pesos» 22 on screen, 13 for agents (`apps/web/src/lib/skin.ts:34`).
- **Pair:** Same thing. The Spanish definition places a master at an extreme of an axis; the English one at any point of the design. The product has masters that are not extremes (Regular), so the English boundary fits better.
- **Proposals:** P059, P060, P090.

### instance

A named position on the axes, calculated from the masters. **agreed**, both studies. Where: Top bar, command palette, export.

- **English: Instance**. A style calculated at one position on the axes. Naming it makes it appear in font menus.
  - Not this: a master (drawn); a copy; the value where the preview slider happens to be.
  - Avoid: variant; variation; preset; interpolated font.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked); [Google Fonts Knowledge, Instance](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/instance/content.md) (not independently checked); [FontLab 9, instances](https://help.fontlab.com/fontlab/9/articles/defining-and-generating-instances/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: instancia**. Estilo que se calcula en un punto concreto de los ejes, sin dibujarlo aparte. Es lo que se exporta.
  - Not this: No es un máster: nadie lo ha dibujado, sale de mezclar los másteres.
  - Avoid: muestra; copia; ejemplar.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); [Words of Type](https://wiki.wordsoftype.com/es/entry/instancia) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «instancia» 4 on screen, 0 for agents (`apps/web/src/components/CommandPalette.tsx:76`).
- **Pair:** Same thing. The Spanish study adds that it is what gets exported.
- **Proposals:** P008, P017.

### design-axis

A dimension the family varies along. **agreed**, both studies. Where: Top bar, tester, messages.

- **English: Axis** (short: Weight axis). A range along which the design changes continuously, such as from Light to Bold.
  - Not this: the axis of contrast in an "o" (see Stress).
  - Avoid: parameter (reserve it for the drawing controls); dimension; slider ("Slider" names the control).
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked); [Google Fonts Knowledge, Axis in variable fonts](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_variable_fonts/content.md) (not independently checked); [The other meaning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_type_design/content.md) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: eje (eje de peso, eje de ancho)** (short: eje). Recorrido continuo entre dos extremos del diseño. En el eje de peso vas de la más fina a la más gruesa.
  - Not this: No es el eje de modulación, que es la inclinación del grosor dentro de una letra.
  - Avoid: dimensión; deslizador; parámetro (for an axis).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); [Words of Type](https://wiki.wordsoftype.com/es/entry/eje-en-fuentes-variables) (not independently checked); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «eje» 17 on screen, 12 for agents (`packages/engine/src/params.ts:85`).
- **Pair:** Same thing. The axis names on screen are still English in Spanish («Weight (wght)»): see the term weight.
- **Proposals:** P016.

### variable-static-font

The two kinds of file: one with a whole range of styles, or one per style. **agreed**, both studies. Where: Export, compile state, skins that only make static fonts.

- **English: Variable font; Static font**. A variable font holds a whole range of styles in one file. A static font holds one style.
  - Not this: "variable" does not describe the project; a project with axes can export both.
  - Avoid: dynamic font; flexible font; fixed font (reads as fixed-width); normal font.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked); [Google Fonts guide, statics](https://googlefonts.github.io/gf-guide/statics.html) (not independently checked); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: fuente variable / fuente estática** (short: variable / estática). Una fuente variable reúne en un archivo todos los estilos y los intermedios. Una fuente estática contiene un solo estilo.
  - Not this: Variable no significa inacabada ni aleatoria; estática no significa antigua.
  - Avoid: fuente dinámica; fuente fija; variable font; GX.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente-variable) (not independently checked); [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente-estatica) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); 5 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «fuente variable» 2 on screen, 0 for agents (`apps/web/src/lib/skin.ts:24`); «eje variable» 4 on screen, 3 for agents (`apps/web/src/components/CommandPalette.tsx:77`).
- **Pair:** Same thing.

### glyph

One drawing in the font. **agreed**, both studies. Where: Glyph list, overview, editor, add-glyph dialog, tools of the agents.

- **English: Glyph**. A glyph is one drawing in the font.
  - Not this: `a.ss01` is a glyph, not a character; "ñ" missing from the font is a missing character.
  - Avoid: symbol; sign; "character" for a drawing; "typeface" for a set of glyphs (use "glyph set").
  - Sources: [Google Fonts Knowledge, Glyph](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/glyph/content.md) (not independently checked); [FontForge glossary](https://fontforge.org/docs/glossary.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: glifo**. Cada uno de los dibujos que contiene una fuente. Una misma letra puede tener varios glifos: la a normal, la versalita, una alternativa.
  - Not this: No es el carácter, que es la unidad de texto que escribes.
  - Avoid: pictograma («pictograma»: older Adobe Spanish help. It means a picture sign; a mistranslation to avoid); símbolo; icono.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/glifo-word) (not independently checked); [Javier Alcaraz](https://revista925taxco.fad.unam.mx/index.php/2017/08/16/disenar-lo-invisible/) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 6 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 8 not independently checked.
- **Today:** «glifo» 43 on screen, 10 for agents (`apps/web/src/lib/store.ts:13`); «glifos» 25 on screen, 7 for agents (`apps/web/src/components/CommandPalette.tsx:90`).
- **Pair:** Same thing.
- **Proposals:** P083, P089, P096, P097, P178.

### character-letter

What is typed (character) and the everyday word (letter). **agreed**, both studies. Where: Coverage, missing characters, friendly copy.

- **English: Character; Letter**. A character is what you type; it can have several glyphs, and one glyph can stand for several characters.
  - Not this: `a.ss01` is a glyph, not a character; "ñ" missing from the font is a missing character.
  - Avoid: symbol; sign; "character" for a drawing; "typeface" for a set of glyphs (use "glyph set").
  - Sources: [Google Fonts Knowledge, Glyph](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/glyph/content.md) (not independently checked); [FontForge glossary](https://fontforge.org/docs/glossary.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: carácter / letra / signo** (short: carácter, letra, signo). Carácter: la unidad que escribes con el teclado. Letra: un carácter del alfabeto. Signo: puntuación, cifra u otro carácter que no es letra.
  - Not this: Ninguno de los tres es el dibujo concreto: eso es el glifo.
  - Avoid: caracter (without accent); tipo; símbolo (for letters).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/caracter-tipografico) (not independently checked); [Words of Type](https://wiki.wordsoftype.com/es/entry/letra) (not independently checked); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «carácter» 9 on screen, 2 for agents (`apps/web/src/components/AddGlyph.tsx:55`); «letra» 76 on screen, 35 for agents (`apps/web/src/components/Complete.tsx:81`).
- **Pair:** Spanish has a third word, «signo», for what is neither letter nor space; the English study rejects "sign" and "symbol" as names of a drawing. Do not map «signo» to "sign".

### alternate

Another drawing for the same character (a.ss01). **agreed**, both studies. Where: Add-glyph dialog, export.

- **English: Alternate**. Another drawing of the same character that the user can switch to.
  - Not this: a variant from the exploration mode, which changes the whole family.
  - Avoid: "alternative" as a noun; variant; version of the letter.
  - Sources: [Google Fonts Knowledge, Alternates](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/alternates/content.md) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [OpenType features p to t](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 2 not independently checked.
- **Spanish: alternativa**. Otro dibujo para el mismo carácter, que se activa con una función OpenType.
  - Not this: No es una variación de toda la familia ni un estilo.
  - Avoid: variante; alterno; alternate; versión (of a letter).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/alternativa) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); 5 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 7 not independently checked.
- **Today:** «alternativa» 2 on screen, 0 for agents (`apps/web/src/components/AddGlyph.tsx:58`).
- **Pair:** Same thing. English forbids "alternative" as the noun; the Spanish noun is «alternativa».

### ligature

One glyph that replaces several (f_i). **agreed**, both studies. Where: Add-glyph dialog, export.

- **English: Ligature**. One glyph that replaces two or more characters in a row, such as fi.
  - Not this: a kerned pair, or two letters that merely touch.
  - Avoid: joined letters; combined glyph; composite (which means built from components).
  - Sources: [Google Fonts Knowledge, Ligature](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ligature/content.md) (not independently checked); [OpenType features k to o](https://learn.microsoft.com/en-us/typography/opentype/spec/features_ko) (not independently checked); [FontForge glossary](https://fontforge.org/docs/glossary.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: ligadura**. Un solo glifo que une dos o más letras que suelen ir juntas, como fi.
  - Not this: No es el kerning ni el enlace natural de una letra caligráfica.
  - Avoid: ligatura («ligatura»: a slip in a few FontForge strings); enlace; unión.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ligadura) (not independently checked); John Kane (Spanish edition, Gustavo Gili): a character formed by combining two or more letters (no link); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); 4 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «ligadura» 2 on screen, 0 for agents (`apps/web/src/components/AddGlyph.tsx:58`).
- **Pair:** Same thing.

### small-caps

Capitals drawn at small size (a.sc). **agreed**, both studies. Where: Add-glyph dialog, export.

- **English: Small caps**. Capitals drawn small, to sit beside lowercase letters.
  - Not this: capitals scaled down by software.
  - Avoid: mini caps; petite caps (a different, smaller set with its own feature: `recalled`).
  - Sources: [Google Fonts Knowledge, Small caps](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/small_caps/content.md) (not independently checked); [OpenType features p to t](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: versalitas**. Letras con forma de mayúscula y altura parecida a la de las minúsculas, dibujadas para convivir con ellas.
  - Not this: No son mayúsculas reducidas automáticamente.
  - Avoid: small caps; mayúsculas pequeñas; minimayúsculas.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/versalitas) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); John Kane (Spanish edition, Gustavo Gili): warns against artificially generated ones (no link); 4 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «versalita» 1 on screen, 0 for agents (`apps/web/src/components/AddGlyph.tsx:58`).
- **Pair:** Same thing.

### opentype-feature

Behaviour built into the font that an application can turn on. **agreed**, both studies. Where: Metadata, export, proposals.

- **English: OpenType feature** (short: Feature). A typographic behavior built into the font, such as ligatures or small caps, that an app can turn on or off.
  - Not this: a feature of the software.
  - Avoid: bare "Features" in the main navigation; function; option; effect.
  - Sources: [OpenType common table formats](https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 1 not independently checked.
- **Spanish: función OpenType** (short: función). Comportamiento incorporado en la fuente que el programa puede activar: ligaduras, versalitas, alternativas…
  - Not this: No es una característica del diseño ni una herramienta de este programa.
  - Avoid: característica («característica»: FontForge and Microsoft. It is literal and in Spanish also means any trait of the design); feature; prestación («prestación», «atributo»: rarer; not needed).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/funciones-opentype) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/fonts/using/use-open-type-features.html) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes) (not independently checked); 4 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «features» 5 on screen, 8 for agents (`apps/web/src/lib/proposals.ts:177`); «feature» 0 on screen, 2 for agents (`apps/server/src/specs.ts:263`).
- **Pair:** Same thing. The English study forbids "function" and the Spanish one «característica»: the literal rendering is wrong in both directions.
- **Proposals:** P166.

### upright

The vertical style of a family with an italic. **agreed**, both studies. Where: Project menu, delete dialog, export card, italic dialog.

- **English: Upright**. The upright is the family's normal, straight style.
  - Not this: two families; a Slant value (see Slant).
  - Avoid: "Regular" or "Normal" for the upright ("Regular" is a weight name); "Roman" as a label (roman is the trade synonym and just as correct, but it also names a script, a kind of serif and a start in this product's gallery); Round (a literal rendering of «Redonda»); "Cursive" for the italic.
  - Sources: [OpenType name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name) (not independently checked); [Google Fonts Knowledge, Italic](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/italic/content.md) (not independently checked); [Google Fonts Knowledge, Regular and upright](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/regular_upright/content.md); 1 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: redonda** (short: Redonda). Redonda: la letra vertical, la forma básica de la familia.
  - Not this: La redonda no es una letra de formas circulares ni un punto de partida.
  - Avoid: romana (for the upright); recta; normal; itálica (in labels); mitad.
  - Sources: [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/clase-de-letra) (not independently checked); [FundéuRAE](https://www.fundeu.es/wp-content/uploads/2013/05/CursivasGuiaFundeu.pdf) (not independently checked); [Gràffica](https://graffica.info/italic-vs-cursiva/) (not independently checked); 5 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 7 not independently checked.
- **Today:** «redonda» 28 on screen, 8 for agents (`apps/web/src/components/Italic.tsx:55`); «redondo» 3 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:23`).
- **Pair:** Same thing. Only the Spanish word collides inside the product (a starting point «Redonda», a stroke end «Redondo»).
- **Proposals:** P042, P134, P173.

### italic

The companion of the upright, with its own letter shapes. **agreed**, both studies. Where: Project menu, delete dialog, export card, italic dialog.

- **English: Italic**. The italic is its companion, with its own letter shapes.
  - Not this: two families; a Slant value (see Slant).
  - Avoid: "Regular" or "Normal" for the upright ("Regular" is a weight name); "Roman" as a label (roman is the trade synonym and just as correct, but it also names a script, a kind of serif and a start in this product's gallery); Round (a literal rendering of «Redonda»); "Cursive" for the italic; "Italic" for the knob; tilt; inclination; skew (the raw geometric operation).
  - Sources: [OpenType name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name) (not independently checked); [Google Fonts Knowledge, Italic](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/italic/content.md) (not independently checked); [Google Fonts Knowledge, Regular and upright](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/regular_upright/content.md); 8 more in the JSON.
  - Confidence: high. Citation check: 2 confirmed; 9 not independently checked.
- **Spanish: cursiva** (short: Cursiva). Cursiva: su compañera inclinada, con dibujo propio.
  - Not this: La redonda no es una letra de formas circulares ni un punto de partida.
  - Avoid: romana (for the upright); recta; normal; itálica (in labels); mitad; bastardilla; slant; sesgo.
  - Sources: [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/clase-de-letra) (not independently checked); [FundéuRAE](https://www.fundeu.es/wp-content/uploads/2013/05/CursivasGuiaFundeu.pdf) (not independently checked); [Gràffica](https://graffica.info/italic-vs-cursiva/) (not independently checked); 14 more in the JSON.
  - Confidence: high. Citation check: 2 confirmed; 14 not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «cursiva» 31 on screen, 11 for agents (`apps/web/src/components/Italic.tsx:55`).
- **Pair:** Same thing. An italic of this product can also be only slanted letters: both studies then ask for oblique / oblicua.
- **Proposals:** P134, P173.

### vendor-id

The four-character foundry code of the font file. **contested**, Spanish study only. Where: Metadata, checks.

- **English:** no term. No entry in the English study.
- **Spanish: código de fundición**. Cuatro caracteres que identifican en el archivo a quien publica la fuente.
  - Not this: No es el nombre de la fundición ni una licencia.
  - Avoid: Vendor ID (as the label); proveedor; vendedor.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fundicion-tipografica) (not independently checked); [Patens](https://patens.design/es/audit) (not independently checked).
  - Confidence: low. Citation check: sources not independently checked.
- **Today:** «vendor id» 3 on screen, 2 for agents (`apps/web/src/components/Inspector.tsx:249`).
- **Pair:** Cannot be checked: the English study has no entry.
- **Contested:** One study only. The English study is silent, and the Spanish term is low confidence with no primary source.
  - «Código de fundición», with «Vendor ID» in the hint: Spanish study 87: «fundición» is the trade word and the code is short and fixed; low confidence.
  - Keep «Vendor ID»: The name in the font format, untranslated in the one Spanish tool found (Patens); the map flags it as English and as jargon with no hint.
- **Proposals:** P039.

## Anatomy and proportions

### weight

The position on the weight axis, on the scale where Regular is 400. **agreed**, both studies. Where: Top bar axis, tester; nowhere else.

- **English: Weight**. Weight is how light or bold the style is, on the scale where Regular is 400.
  - Not this: a measurement of the drawing.
  - Avoid: "Weights" for masters: a family can have masters that differ on another axis.
  - Sources: [OpenType, Weight axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wght); [Glyphs, variable fonts](https://glyphsapp.com/learn/creating-a-variable-font); [Google Fonts Knowledge, Weight](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/weight/content.md).
  - Confidence: high. Citation check: 3 confirmed.
- **Spanish: Peso** (short: Peso, with its number). El punto del eje que estás viendo: por ejemplo, peso 400. Si coincide con una instancia, aparece su nombre; si no, es un estilo intermedio.
  - Not this: No es el grosor del asta en unidades ni crea una instancia.
  - Avoid: valor wght («Valor wght»: the four-letter tag is for code and files; keep it in the hint); Weight («Weight (wght)»: English in a Spanish screen); ubicación; coordenada (in labels).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes) (not independently checked); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «peso» 33 on screen, 15 for agents (`apps/web/src/modes/Tester.tsx:297`); «pesos» 22 on screen, 13 for agents (`apps/web/src/lib/skin.ts:34`); «weight» 9 on screen, 16 for agents (`packages/engine/src/project.ts:92`).
- **Pair:** Same thing, and both studies draw the same border: weight is the axis position, thickness is a measure. Both studies also break their own rule by offering "Weight & contrast" / «Peso y contraste» as a fallback for the stroke group.
- **Proposals:** P016, P033.

### stem-thickness

The thickness of the vertical strokes of a master, in font units. **agreed**, both studies. Where: Parameters panel, proposals, tools of the agents (weight key).

- **English: Stem thickness**. Stem thickness is how thick the vertical strokes are, in font units. Weight is how light or heavy the whole style looks.
  - Not this: the knob is measured in units (30 to 190); the weight axis has its own scale (Regular is 400). One label for both would put two numbers under one name on one screen.
  - Avoid: "Weight" for the knob ("Weight (stem)", a literal rendering that keeps the ambiguity); boldness; "stem weight" next to "weight"; shaft; pole.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Glyphs, variable fonts](https://glyphsapp.com/learn/creating-a-variable-font); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed. The exact compound rests on one Glyphs tutorial, which also says "stem width"; the handbook says "stem widths" and Prototypo "thickness" without "stem".
- **Spanish: grosor de asta**. Asta: trazo principal de la letra, casi siempre vertical. Su grosor, medido en unidades, es lo que más decide el peso.
  - Not this: El grosor de asta es una medida del dibujo; el peso es el resultado, y da nombre a estilos y eje.
  - Avoid: peso (for the measure); stem; palo; fuste; bastón («bastón», «fuste»: other names for the stem, not found as labels in the tools opened (`recalled`)).
  - Sources: [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Words of Type](https://wiki.wordsoftype.com/es/entry/asta); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 6 more in the JSON.
  - Confidence: low (the study said high). Citation check: 8 confirmed. Count: 0 for the compound «grosor de asta»; 7 checkable for «asta» (8 as counted, one of them without a link). No primary source for the compound; reason: the sources give «asta» (Pepe, Words of Type, FontForge, Glyphs) and «grosor» (Words of Type, on weight) separately, and Glyphs writes «ancho del asta». The checker saw close forms on pages not cited for it («grosor del asta» once in the Glyphs variable-font tutorial, «grosores de asta» in TypeType, translated, «grosor de las astas» in Lábaque). The study rated it high.
- **Today:** «peso (asta)» 1 on screen, 1 for agents (`packages/engine/src/params.ts:83`); «grosor» 20 on screen, 13 for agents (`packages/lettering/src/skins/eco.ts:13`).
- **Pair:** Same thing. No quotation in the Spanish study has the compound «grosor de asta»; it is built from «asta» and «grosor». The Spanish «asta» can be diagonal (Pepe), the English "stem" is vertical (Monotype); the parameter measures the vertical one.
- **Proposals:** P033.

### contrast

How far thin strokes depart from thick ones. **agreed**, both studies. Where: Parameters panel, proposals.

- **English: Contrast** (short: Contrast). The difference between the thick and thin parts of a letter.
  - Not this: color contrast on screen.
  - Avoid: thick/thin ratio; sharpness; stress (that is the angle).
  - Sources: [Google Fonts Knowledge, Contrast](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/contrast/content.md) (not independently checked); [Metaflop Modulator](https://www.metaflop.com/modulator) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: contraste**. Diferencia entre las partes gruesas y las finas de una letra.
  - Not this: No es el contraste de color entre texto y fondo.
  - Avoid: grosor; modulación (as a synonym).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contraste) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «contraste» 14 on screen, 8 for agents (`packages/engine/src/params.ts:84`).
- **Pair:** Same thing. The liquid species calls a comparable amount «Tensión».

### stress

The angle of the thick and thin parts in round letters. **agreed**, both studies. Where: Parameters panel, proposals.

- **English: Stress angle** (short: Stress). The tilt of the thick and thin parts in round letters such as "o".
  - Not this: the slant of the letter; a variable font's axis.
  - Avoid: Axis (axis (Monotype, Google) is common in writing, but the product shows design axes on the same screen); modulation axis ("Modulation axis" was not found in any page read here); slant; "tilt" alone.
  - Sources: [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); [Google Fonts Knowledge, Contrast](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/contrast/content.md) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Spanish: eje de modulación** (short: modulación). Inclinación con la que se reparten las partes gruesas y finas, como si la letra se escribiera con una pluma en ángulo.
  - Not this: No es el contraste (cuánto cambia el grosor) ni un eje de la fuente variable.
  - Avoid: estrés («estrés», «tensión»: false friends of "stress"); eje (alone); ángulo (alone).
  - Sources: [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); John Kane (Spanish edition, Gustavo Gili): the orientation shown by the thin stroke in round forms (no link); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «eje de modulación» 1 on screen, 1 for agents (`packages/engine/src/params.ts:85`).
- **Pair:** Same angle, different image: English names the angle, Spanish the axis. "Modulation axis" was not found in any English page and «estrés» is a false friend, so neither may be translated. «Eje» keeps the collision with the variation axis that the map flags.
- **Proposals:** P063.

### terminal

The end of a stroke that has no serif. **agreed**, both studies. Where: Parameters panel, letter editor.

- **English: Terminal**. A terminal is how a stroke ends when it has no serif.
  - Not this: a finial is one kind of terminal (curved or tapered), so it cannot name the group.
  - Avoid: "Finials" or "Terminals" alone as the group heading; finishes (the rendering material); ends; tips; "endings" mixed.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); [Google Fonts Knowledge, Terminal](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/terminal/content.md).
  - Confidence: high. Citation check: 3 confirmed.
- **Spanish: terminal**. Forma en que acaba un trazo que no lleva serifa: recto, en ángulo, redondo o en gota.
  - Not this: No es la serifa. En inglés y en español es la misma palabra; en femenino («la terminal») suena a otra cosa: usa «el terminal».
  - Avoid: remate («remate»: Canva (Mexico) pairs it with terminal; Domestika (Spain) uses it for "finial"; one Glyphs tutorial uses it for the end of the a); final; extremo; finial.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/terminal); John Kane (Spanish edition, Gustavo Gili): “La terminación de un trazo que no tiene remate” (no link); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 6 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed; 1 partly; 1 confirmed at this address. Count: 5 checkable for, 2 rivals (6 and 3 as counted). Domestika is not a rival: it has the headword «Terminal (remate). Final de un trazo sin serifa.» The Ares link was wrong and is replaced by his other text. Confidence kept: the margin does not shrink.
- **Today:** «terminal» 6 on screen, 9 for agents (`packages/engine/src/params.ts:91`); «puntas» 13 on screen, 11 for agents (`packages/lettering/src/liquid/style.ts:46`); «cómo termina el trazo» 2 on screen, 0 for agents (`apps/web/src/modes/glyph/Tools.tsx:90`).
- **Pair:** Same thing. Minority counter-uses exist on both sides: Google counts serifed ends as terminals, the RAE style book lists «terminal» as a name of the serif.
- **Proposals:** P029, P042, P069.

### serif

The small stroke that finishes a main stroke. **agreed**, both studies. Where: Parameters panel, starting points.

- **English: Serif**. A serif is the small stroke that finishes a main stroke.
  - Not this: a finial is one kind of terminal (curved or tapered), so it cannot name the group.
  - Avoid: "Finials" or "Terminals" alone as the group heading; finishes (the rendering material); ends; tips; "endings" mixed.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed.
- **Spanish: serifa**. Pequeño trazo que remata los extremos de las astas. Una letra sin serifas se llama también «de palo seco».
  - Not this: No es cualquier final de trazo: si no hay pie añadido, es un terminal.
  - Avoid: remate («remate»: Unos Tipos Duros and Kane/Gustavo Gili (Spain), FontForge. Traditional and correct, but others use it for the bare stroke end); patín («patín»: Latin America, according to Words of Type; Lo Celso (Argentina) glosses serif with it); gracia («gracia»: understood, less frequent according to the same source); pie; serif (as a noun in labels).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/serifa); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [Unos Tipos Duros](https://www.unostiposduros.com/taller-de-tipografia-digital-2-conceptos-basicos/); 9 more in the JSON.
  - Confidence: medium. Citation check: 11 confirmed. Count: 6 for, 5 checkable rivals (6 as counted). Thin margin. The RAE also writes «patines o serifas»; Vega and UPV use both words and each is counted on one side only.
- **Today:** «serifa» 16 on screen, 8 for agents (`apps/web/src/modes/glyph/Tools.tsx:31`); «serifas» 12 on screen, 7 for agents (`packages/engine/src/params.ts:93`); «remate» 4 on screen, 1 for agents (`packages/engine/src/checks.ts:265`).
- **Pair:** Same thing. Spanish evidence is a tie (6 against 6 for «remate» and others); it wins because nobody uses it for a bare stroke end.
- **Proposals:** P029.

### terminals-serifs-group

The knob group that holds how strokes end, and today also cuts, stencil, branches, webs, drips and hooks. **contested**, both studies. Where: Parameters panel, variations, Criadero locks.

- **English: Terminals & serifs**. A terminal is how a stroke ends when it has no serif. A serif is the small stroke that finishes a main stroke.
  - Not this: a finial is one kind of terminal (curved or tapered), so it cannot name the group.
  - Avoid: "Finials" or "Terminals" alone as the group heading; finishes (the rendering material); ends; tips; "endings" mixed.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed.
- **Spanish: Terminales y serifas**. Cómo acaban los trazos: con o sin serifa, y con qué corte.
  - Not this: No incluye el grosor ni el contraste de los trazos.
  - Avoid: Remates («Remates»: for one half of the sources it means serifs only, for the other half it means ends without serif. The group holds both); Finales.
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); [Glyphs](https://glyphsapp.com/es); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); 4 more in the JSON.
  - Confidence: medium. Citation check: 6 confirmed. Count: 2 for, 3 checkable rivals (4 as counted). No source has the pair as a title.
- **Today:** «remates» 39 on screen, 27 for agents (`apps/web/src/components/Inspector.tsx:13`).
- **Pair:** Same two words in both languages.
- **Contested:** Both studies agree on the name, but neither name covers what the group holds: the English study leaves the cuts, stencil, branches, webs, drips and claws unresolved, and the map flags four of them as in the wrong group. The name is only right after a split.
  - Rename and split: Terminals & serifs / Terminales y serifas, with the rest in another group: English study (high on the words, "Unresolved" on the contents); Spanish 28 (medium, 2 for, 4 rival); map F09.
  - Rename only: Cheaper; leaves Stencil under a heading that denies it.
  - «Terminaciones» as a short Spanish form: Spanish 28: Glyphs home and Ares; no English counterpart studied.
  - Keep «Remates»: Current and short; means the serif for some sources and the bare end for others.
- **Proposals:** P029, P030.

### serif-kinds

The options of the serif parameter. **contested**, both studies. Where: Parameters panel.

- **English: None; Slab; Bracketed**. A slab serif is a thick, square-cut bar. A bracketed serif joins the stem with a curve.
  - Not this: a style of typeface; those names stay in the gallery.
  - Avoid: "Egyptian" beside "Slab" ("Egyptian" and "Clarendon" are older names for slab, still understood, less descriptive); "Roman" for a serif.
  - Sources: [Google Fonts Knowledge, Slab serif](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/slab_serif_egyptian_clarendon/content.md) (not independently checked); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: sin serifa / egipcia / romana, con enlace curvo** (short: Sin serifa, Egipcia, Romana). Egipcia: serifa recta y gruesa, unida al asta en ángulo. Romana: serifa unida al asta con una curva.
  - Not this: No es la clasificación de la tipografía, que depende de más rasgos.
  - Avoid: slab («slab»: TypeType, in a translated glossary; the Spanish Wikipedia uses it beside «egipcio». English, and the product says «Egipcia» in the start of the same shape); bracket; mecana («mecana»: another trade name for the same class (`recalled`)); serifa cuadrada.
  - Sources: [Letrástica](https://www.letrastica.com/es/glosario-typecooker) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [TypeType](https://typetype.org/es/typography-terms/) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «slab» 3 on screen, 2 for agents (`apps/web/src/components/Inspector.tsx:23`); «romana» 8 on screen, 7 for agents (`apps/web/src/components/Inspector.tsx:23`); «egipcia» 2 on screen, 2 for agents (`packages/lettering/src/starts.ts:40`); «sin serifa» 2 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:23`).
- **Pair:** Third option: English names the join (Bracketed), Spanish the class (Romana). Same shapes, different criterion.
- **Contested:** The Spanish study recommends «Romana» but says no source uses it for a serif shape and that it also means the upright. English forbids "Roman" for a serif.
  - «Egipcia» / «Romana»: Spanish 84, medium; Letrástica attaches «egipcio» to the serif itself.
  - «Egipcia» / «Curva»: The fallback the Spanish study itself gives, because of the clash.
  - Keep «Slab» / «Romana»: TypeType uses «slab»; the starting points already say «Egipcia».
- **Proposals:** P041.

### counter

White space inside a letter. **agreed**, both studies. Where: Messages, hints of webs, tools of the agents.

- **English: Counter**. The bowl is the curved stroke that encloses a space, and the counter is that space.
  - Not this: a counter is white, a bowl is black.
  - Avoid: hole; loop (the lower part of a double-storey g); "opening" for aperture.
  - Sources: [Google Fonts Knowledge, Counter](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/counter/content.md) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: contraforma**. Espacio blanco dentro de una letra, cerrado como en la o o abierto como en la n.
  - Not this: No es el espacio entre letras.
  - Avoid: contador («contador»: FontForge and BirdFont. A mistranslation of "counter"); contrapunzón («contrapunzón»: Alcaraz (Mexico), Kane, Unos Tipos Duros. The punch-cutting tool, extended to the shape); hueco; ojo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contraforma) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths) (not independently checked); 7 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «contraforma» 4 on screen, 4 for agents (`packages/engine/src/complete/parts.ts:91`); «contraformas» 4 on screen, 4 for agents (`packages/engine/src/checks.ts:261`).
- **Pair:** Same thing. «Contador» and "counter" are false friends.

### aperture

How open c, e, a and s end. **contested**, English study only. Where: Parameters panel.

- **English: Aperture**. The aperture is its opening.
  - Not this: a counter is white, a bowl is black.
  - Avoid: hole; loop (the lower part of a double-storey g); "opening" for aperture.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish:** «Apertura». No entry in the Spanish study; this is today's label.
- **Today:** «apertura» 3 on screen, 3 for agents (`packages/engine/src/params.ts:87`).
- **Pair:** Cannot be checked: the Spanish study has no entry; «Apertura» is today's label.
- **Contested:** One study only: the Spanish label rests on current use, not on a source.
  - Aperture / «Apertura» (kept): English: Monotype, "the opening to the counter space". Spanish: today's label; no entry in the study.

### overshoot

How far round letters pass the flat ones. **contested**, both studies. Where: Parameters panel, proposals, tools of the agents.

- **English: Overshoot**. How far round and pointed letters go past the flat ones, so that they look the same height.
  - Not this: an error of alignment; the alignment zone that contains it.
  - Avoid: "optical compensation" as the name or the hint (the next entry corrects curves too); overflow; overhang.
  - Sources: [Google Fonts Knowledge, Overshoot](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/overshoot/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [FontForge glossary](https://fontforge.org/docs/glossary.html); 1 more in the JSON.
  - Confidence: high. Citation check: 4 confirmed.
- **Spanish: rebasamiento**. Lo poco que una letra redonda o en punta sobrepasa la línea para que se vea igual de alta que una recta.
  - Not this: No es un error de alineación ni la altura de la letra. En inglés: overshoot.
  - Avoid: overshoot (as the label); overshot; voladizo («voladizo»: TypeType, translated; an architecture term); desborde; compensación óptica («compensación óptica»: the general family of corrections, of which this is one).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/hinting-postscript-autohinting); [Isopixel](https://isopixel.net/2015/02/22/tipografias-ilusiones-opticas/); [Universitat Politècnica de València](https://riunet.upv.es/server/api/core/bitstreams/2d8b284d-ec49-41a7-bd41-abd67eb84e50/content); 5 more in the JSON.
  - Confidence: low (the study said medium). Citation check: 8 confirmed. Count: 1 clean for (Glyphs), 4 rivals (4 and 4 as counted). UPV's own word is «overshoot» («rebasamiento» once, as a gloss); Isopixel and MyFonts are adapted or translated texts. The study rated it medium.
- **Today:** «overshoot» 1 on screen, 5 for agents (`packages/engine/src/params.ts:88`).
- **Pair:** Same thing.
- **Contested:** Only the Spanish label is in doubt. The study counted 4 against 4; the citation check leaves one clean source for «rebasamiento» (Glyphs), because UPV's own word is «overshoot» and Isopixel and MyFonts are translated or adapted texts.
  - «Rebasamiento», with «overshoot» in the hint: Spanish 30: the word of the Glyphs tutorials, and understandable at sight; the other sources are translations or gloss it. Confidence lowered to low.
  - Keep «Overshoot»: Words of Type headword, HT Letterspacer, UOC, and UPV's own word: designers in Spain and Argentina say it; the map flags it as English in a Spanish screen.
  - «Rebase»: Words of Type gives it in brackets, Isopixel uses it; also a Git operation.
- **Proposals:** P034, P046.

### curve-thickness

How much thicker curved strokes are than straight ones. **contested**, English study only. Where: Parameters panel.

- **English: Curve thickness**. How much thicker curved strokes are than straight ones.
  - Not this: overshoot, which is about height; contrast.
  - Avoid: Curve compensation; Optical compensation; Round compensation.
  - Sources: No primary source found for this parameter's name; reason for the recommendation: it follows the pattern of Stem thickness and says what a higher number does; [Metaflop Modulator](https://www.metaflop.com/modulator) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Spanish:** no term. No entry in the Spanish study.
- **Today:** «compensación de curvas» 1 on screen, 1 for agents (`packages/engine/src/params.ts:90`).
- **Pair:** Cannot be checked: the Spanish study has no entry.
- **Contested:** One study only, and it found no primary source either (medium). The map flags the current label as jargon and as too close to the hint of Overshoot.
  - Curve thickness; Spanish to be decided: English study, reasoning by pattern with Stem thickness.
  - Keep «Compensación de curvas»: No source on either side; its meaning is only in the hint.
- **Proposals:** P036, P046.

### x-height

Height of the flat lowercase. **agreed**, both studies. Where: Parameters panel, canvas lines.

- **English: x-height**. x-height is that of a flat lowercase letter
  - Not this: the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
  - Avoid: X height; caps height; ascent/descent (line metrics); base line.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md) (not independently checked); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md) (not independently checked); [Metaflop Modulator](https://www.metaflop.com/modulator) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: altura de x**. Altura de las minúsculas sin contar lo que sube o baja, medida en la x.
  - Not this: No es el cuerpo de la letra ni la altura de las mayúsculas.
  - Avoid: ojo medio («ojo medio»: Unos Tipos Duros (Spain); the older workshop term); altura equis; x-height.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/altura-de-x) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/font-info-settings-in-glyphs-mini) (not independently checked); John Kane (Spanish edition, Gustavo Gili): “Altura de x” (no link); 6 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «altura de x» 9 on screen, 9 for agents (`packages/engine/src/params.ts:78`); «altura x» 1 on screen, 0 for agents (`apps/web/src/modes/glyph/Canvas.tsx:322`).
- **Pair:** Same thing.
- **Proposals:** P061.

### cap-height

Height of the flat capitals. **agreed**, both studies. Where: Parameters panel, canvas lines.

- **English: Cap height**. cap height, of a flat capital.
  - Not this: the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
  - Avoid: X height; caps height; ascent/descent (line metrics); base line.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md) (not independently checked); [Google Fonts Knowledge, Cap height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/cap_height/content.md) (not independently checked); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. The sources are those of a shared entry; none names this term in its quotation.
- **Spanish: altura de mayúsculas**. Altura de las mayúsculas de cabeza plana, como la H.
  - Not this: No es la altura de las ascendentes, que suele ser algo mayor.
  - Avoid: altura de versales («altura de versales», «altura de caja alta»: publishing usage, not found in the type tools opened (`recalled`)); altura de capitales; cap height.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/altura-de-mayusculas) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/font-info-settings-in-glyphs-mini) (not independently checked); [TypeType](https://typetype.org/es/typography-terms/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «altura de mayúsculas» 5 on screen, 5 for agents (`packages/engine/src/params.ts:79`).
- **Pair:** Same thing.
- **Proposals:** P061.

### ascender

Drawn height of b, d, h. **agreed**, both studies. Where: Parameters panel, canvas lines.

- **English: Ascender height** (short: Ascender). Ascenders rise above the x-height
  - Not this: the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
  - Avoid: X height; caps height; ascent/descent (line metrics); base line.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md) (not independently checked); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md) (not independently checked); [OpenType OS/2](https://learn.microsoft.com/en-us/typography/opentype/spec/os2) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: ascendente** (short: ascendentes). Parte de letras como b, d o h que sube por encima de la altura de x.
  - Not this: No es la mayúscula ni la altura total de la línea.
  - Avoid: ascenso («ascenso»: FontForge, for the vertical metric of the font, a different thing); palo alto; ascender.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ascendente) (not independently checked); John Kane (Spanish edition, Gustavo Gili): the part of the stem above the mean line (no link); [TypeType](https://typetype.org/es/typography-terms/) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «ascendentes» 5 on screen, 4 for agents (`packages/engine/src/params.ts:80`); «ascendente» 9 on screen, 8 for agents (`apps/web/src/modes/glyph/Canvas.tsx:322`).
- **Pair:** Same thing. English labels the measure ("Ascender height"), Spanish the part.
- **Proposals:** P061.

### descender

Drawn depth of g, p, q. **agreed**, both studies. Where: Parameters panel, canvas lines.

- **English: Descender depth** (short: Descender). descenders hang below the baseline.
  - Not this: the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
  - Avoid: X height; caps height; ascent/descent (line metrics); base line.
  - Sources: [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: descendente** (short: descendentes). Parte de letras como g, p o q que baja de la línea base.
  - Not this: No es el rebasamiento de las redondas, que es mínimo.
  - Avoid: descenso («descenso»: metric, not anatomy); cola (which is another part); descender.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/descendente) (not independently checked); John Kane (Spanish edition, Gustavo Gili): the part of a lowercase letter below the baseline (no link); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «descendentes» 4 on screen, 3 for agents (`packages/engine/src/params.ts:81`); «descendente» 4 on screen, 3 for agents (`apps/web/src/modes/glyph/Canvas.tsx:322`).
- **Pair:** Same thing. "Descender depth" is the English study's own wording.
- **Proposals:** P061.

### baseline

The line letters stand on. **agreed**, both studies. Where: Canvas lines, layout of a piece.

- **English: Baseline**. the baseline, the line the letters sit on
  - Not this: the ascender knob is the drawn height of b, d, h, not the font's line metrics (`sTypoAscender`), which release settings control.
  - Avoid: X height; caps height; ascent/descent (line metrics); base line.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md) (not independently checked); [Google Fonts Knowledge, Cap height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/cap_height/content.md) (not independently checked); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: línea base**. Línea imaginaria sobre la que se apoyan las letras.
  - Not this: No es un renglón con grosor ni una guía que se imprima.
  - Avoid: punto de referencia («punto de referencia»: BirdFont; wrong); renglón; baseline.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths) (not independently checked); 6 more in the JSON.
  - Confidence: medium. Citation check: sources not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «línea base» 6 on screen, 2 for agents (`apps/web/src/components/LetteringInspector.tsx:101`).
- **Pair:** Same thing. Both studies refuse the word for the comparison point of the notices.
- **Proposals:** P061, P137.

### width

How narrow or wide the letters are. **agreed**, both studies. Where: Parameters panel; not the pixels of a piece nor the advance.

- **English: Width**. How narrow or wide the letters are, from condensed to extended.
  - Not this: advance width, a number per glyph that includes its side space.
  - Avoid: stretch (a CSS word that suggests distortion); expansion; "wide" as a noun; "expanded" next to "extended" (choose "extended").
  - Sources: [OpenType, Width axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wdth); [Google Fonts Knowledge, Width](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/width/content.md) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 1 not independently checked.
- **Spanish: ancho**. Lo ancha o estrecha que es la letra en relación con su altura.
  - Not this: No es el ancho de avance, que incluye los espacios laterales.
  - Avoid: anchura («anchura»: Gràffica, Unos Tipos Duros (Spain); correct. «Ancho» is the name of the axis in every source opened); espesor; tamaño.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ancho) (not independently checked); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «ancho» 12 on screen, 7 for agents (`apps/web/src/components/LetteringInspector.tsx:172`).
- **Pair:** Same thing.
- **Proposals:** P062.

### proportions-group

The knob group for heights and width. **contested**, English study only. Where: Parameters panel, variations, Criadero locks.

- **English: Proportions**. How narrow or wide the letters are, from condensed to extended.
  - Not this: advance width, a number per glyph that includes its side space.
  - Avoid: stretch (a CSS word that suggests distortion); expansion; "wide" as a noun; "expanded" next to "extended" (choose "extended").
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish:** «Proporciones». No entry in the Spanish study; this is today's label.
- **Today:** «proporciones» 11 on screen, 7 for agents (`apps/web/src/components/Inspector.tsx:13`).
- **Pair:** Same thing on its face; the Spanish label has no entry of its own.
- **Contested:** One study only: the Spanish study mentions «proporción: good for the group» in entry 36 and uses the name in its definitions, without an entry.
  - Proportions / «Proporciones» (kept): English study, with Metaflop as precedent ("Proportion"); Spanish 36, in passing.
- **Proposals:** P047.

### slant

Leaning the upright letters by some degrees. **agreed**, both studies. Where: Parameters panel, liquid species.

- **English: Slant**. Slant leans the upright letters, and the result is an oblique. An italic also changes the letter shapes.
  - Not this: stress; an italic.
  - Avoid: "Italic" for the knob; tilt; inclination; skew (the raw geometric operation).
  - Sources: [OpenType, Slant axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_slnt) (not independently checked); [OpenType, Italic axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_ital) (not independently checked); [Prototypo API](https://doc.prototypo.io/); 1 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: inclinación**. Inclinación: ángulo que se tumba la letra.
  - Not this: Inclinar no crea una cursiva: crea una oblicua.
  - Avoid: itálica (in labels); bastardilla; slant; sesgo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/italica); John Kane (Spanish edition, Gustavo Gili): sets out the difference between a true italic and an oblique (no link); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); 6 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 7 not independently checked. John Kane is counted without a link: read that count one lower. Confidence kept.
- **Today:** «inclinación» 6 on screen, 3 for agents (`packages/engine/src/params.ts:110`).
- **Pair:** Same thing. The Spanish definition also covers cursiva and oblicua; English keeps Italic angle for the metadata field.
- **Proposals:** P031, P173.

### stroke-group

The knob group for thickness, contrast and stress. **contested**, both studies. Where: Parameters panel, variations, Criadero locks.

- **English: Stroke**. Stroke groups how thick the lines are and how the thickness changes. Typographic color is how dark a block of text looks.
  - Not this: hue.
  - Avoid: "Color" or "Colour" as a heading ("Color" is a true type term, but its glossary entry has to begin by denying the everyday meaning, and in font editors "color" is literal: glyph color, color flags, color fonts); tone; darkness; grayness.
  - Sources: No primary source found for "Stroke" as the heading of this group; reason for the recommendation: the three knobs all describe the stroke; [Google Fonts Knowledge, Color](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/color/content.md); [Literal use](https://handbook.glyphsapp.com/single-page/); 2 more in the JSON.
  - Confidence: high. Citation check: 4 confirmed.
- **Spanish: Trazo**. El grosor del trazo y cómo cambia: asta, contraste y modulación.
  - Not this: No es el color tipográfico, que es el gris que forma un texto, ni un color de pantalla.
  - Avoid: Color («Color»: in type it is the grey of a block of text, a result of weight, spacing and leading; to a newcomer it is a colour picker); Mancha; Gris («gris tipográfico»: Pepe (Argentina), the clearest name for the texture. «mancha»: Calmagráfica (Spain), the printed area).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/color); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Calmagráfica](https://calmagrafica.es/blog/tipografia/ojo-mancha/); 1 more in the JSON.
  - Confidence: low (the study said medium). Citation check: 4 confirmed. Count: 0 for, 0 rivals. The reason given loses a source: Calmagráfica never says «color» (it says «mancha» and «grises»), so two sources, not three, say that color names the texture of a text. The study rated it medium.
- **Today:** «color» 15 on screen, 8 for agents (`apps/web/src/components/Inspector.tsx:13`).
- **Pair:** Same thing. In both languages the word also names the line with thickness (term skeleton-stroke).
- **Contested:** Both studies propose the same replacement and neither found a source for it. The word is already a tool, a grade and a stroke of the skeleton (F15), so the rename adds a meaning to an overloaded word unless the others move first.
  - Stroke / «Trazo»: English medium-high; Spanish lowered to low; 0 sources for the heading in either.
  - Weight & contrast / «Peso y contraste»: Fallback named by both studies; breaks the rule both set, that weight is only the axis.
  - Keep «Color»: A true trade term for the grey of a text; two Spanish sources (Words of Type, Pepe; the study's third, Calmagráfica, never says «color») and Google agree that it names a result, and the piece inspector has real colours.
- **Proposals:** P028, P065.

### join-thickness

The share of the thin stroke that is kept where an arch leaves the stem (1 = no thinning). **contested**, both studies. Where: Parameters panel, proposals.

- **English: Join thickness**. How thick a stroke stays where it meets a stem. Lower values keep joins from looking dark.
  - Not this: an ink trap, which is a notch cut into the corner; contrast.
  - Avoid: "Thinning" on a scale that runs the other way; Ink trap; Union; Junction.
  - Sources: [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html) (not independently checked); [Type and Media, Westeinde](http://typemedia2013.com/westeinde.html) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Spanish: grosor en las uniones** (short: Uniones). Qué parte del trazo se conserva donde una curva entra en un asta. Con 1 no se adelgaza; con menos, la unión se aclara.
  - Not this: No es una trampa de tinta, que es un corte en la esquina.
  - Avoid: adelgazamiento (while 1 means none); nudos («nudos»: Unos Tipos Duros, for the dark spots themselves; the product uses «Nudos» for something else); trampa de tinta.
  - Sources: [Eugenio Vega](http://www.eugeniovega.es/asignaturas/digital/digital.pdf) (not independently checked); [Federico Lábaque](https://diseniador.com/estudiemos/) (not independently checked); [Unos Tipos Duros](https://www.unostiposduros.com/taller-de-tipografia-digital-3-efectos-opticos/); 2 more in the JSON.
  - Confidence: medium. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «adelgazamiento en uniones» 1 on screen, 1 for agents (`packages/engine/src/params.ts:89`).
- **Pair:** Same thing.
- **Contested:** Both studies agree that the word and the number disagree; the choice is which one to turn round.
  - Rename: Join thickness / «Grosor en las uniones»: Both studies; no source for the label. Saved values keep their meaning.
  - Invert the value: Join thinning / «Adelgazamiento en las uniones»: The trade's verb (Vega, Lábaque, Westeinde). Changes what every saved value means: it touches stored projects and is not copy.
- **Proposals:** P035, P045, P046.

## Spacing

### advance-width

The full horizontal room of one glyph. **agreed**, both studies. Where: Letter fields, letter canvas.

- **English: Advance width** (short: Advance). The full horizontal space a glyph takes: the drawing plus the space on its left and right.
  - Not this: the width of the drawing; the family's Width knob.
  - Avoid: "Width" alone for a glyph ("width" (RoboFont); advancement; total width.
  - Sources: [OpenType hmtx](https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx) (not independently checked); [Apple hmtx](https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6hmtx.html) (not independently checked); [FontForge glossary](https://fontforge.org/docs/glossary.html) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: ancho de avance** (short: avance). Lo que ocupa un glifo en la línea: el dibujo más el espacio de cada lado. Marca dónde empieza el siguiente.
  - Not this: No es el ancho del dibujo.
  - Avoid: anchura total; set; avance horizontal; advance.
  - Sources: [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [HT Letterspacer tutorial](https://letterspacer.htfonts.com/tutorial/es.html) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «avance» 11 on screen, 4 for agents (`apps/web/src/components/LetterFields.tsx:66`); «ancho y márgenes» 1 on screen, 0 for agents (`apps/web/src/components/LetterFields.tsx:65`).
- **Pair:** Same thing. Spanish rests on one source on each side (medium).
- **Proposals:** P062.

### sidebearing

The space on each side of a glyph: the value, and the adjustment added to it. **agreed**, both studies. Where: Letter fields, spacing mode, letter canvas, proposals.

- **English: Left sidebearing; Right sidebearing** (short: LSB, RSB). The space between the drawing and the edge of its advance width, on each side. It can be negative.
  - Not this: kerning, which concerns one pair.
  - Avoid: margin (margin (RoboFont), friendly but shared with page layout and CSS); padding; side space; mixing the one-word and two-word spellings.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [Briem, glossary in the FontLab manual](https://help.fontlab.com/fontlab/8/tutorials/briem/7-0-glossary/briem-7-01-glossary/); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed.
- **Spanish: espacio lateral izquierdo / derecho** (short: espacios laterales). Espacio en blanco a cada lado del dibujo de una letra. Forma parte del glifo y se repite siempre.
  - Not this: No es el kerning, que solo actúa entre dos letras concretas.
  - Avoid: prosa («prosa»: Unos Tipos Duros and UOC (Spain) use «prosas» for sidebearings, while the RAE, Rivas and Canva use «prosa» for tracking. Unsafe in both senses. Corrected: the citation check found that the RAE uses it for the space built into the font); aproche; flanco; margen; sidebearing; métrica.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/espacios-laterales); [Glyphs](https://glyphsapp.com/es/learn/creating-a-pixel-font-in-glyphs-mini); [Javier Alcaraz](https://revista925taxco.fad.unam.mx/index.php/2017/08/16/disenar-lo-invisible/); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed. Count: 4 for, 3 rivals (unchanged). The reason against «prosa» misreports the RAE, which uses it for the space the designer builds into the font: the sidebearing sense. Canva and Rivas do use it for tracking.
- **Today:** «margen» 12 on screen, 4 for agents (`apps/web/src/components/LetteringInspector.tsx:174`); «márgenes» 9 on screen, 2 for agents (`apps/web/src/modes/GlyphsGrid.tsx:70`); «lsb» 6 on screen, 8 for agents (`apps/web/src/components/Inspector.tsx:139`); «rsb» 6 on screen, 8 for agents (`apps/web/src/components/Inspector.tsx:139`); «izq.» 3 on screen, 2 for agents (`apps/web/src/components/LetterFields.tsx:67`); «der.» 3 on screen, 2 for agents (`apps/web/src/components/LetterFields.tsx:68`); «aire» 5 on screen, 2 for agents (`packages/lettering/src/skins/eco.ts:12`).
- **Pair:** Same thing. English also names the delta (sidebearing adjustment); the Spanish study does so only through «ajuste» (68).
- **Proposals:** P082, P166.

### spacing

The multiplier of every sidebearing, and the activity. **agreed**, both studies. Where: Parameters panel, spacing mode.

- **English: Spacing**. Spacing is the space built into every letter.
  - Not this: kerning.
  - Avoid: "Tracking" for the knob; "letter-spacing" anywhere except beside CSS code ("letter-spacing" (the CSS property for tracking); "kerning" for either.
  - Sources: [Google Fonts Knowledge, Spacing](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/spacing/content.md) (not independently checked); [Google Fonts Knowledge, Tracking](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/tracking_letter_spacing/content.md) (not independently checked); [Design with FontForge, spacing](http://designwithfontforge.com/en-US/Spacing_Metrics_and_Kerning.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: espaciado**. Ajuste del blanco que lleva cada letra a los lados para que las palabras tengan un gris regular.
  - Not this: No es el tracking, que lo decide quien compone un texto, ni el interlineado.
  - Avoid: interletraje («interletraje»: for some it is kerning, for others tracking. See kerning); métricas; separación.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/espaciado) (not independently checked); [Unos Tipos Duros](https://disseny.recursos.uoc.edu/materials/tipografia-avan/es/4-6-5-espaciado/); [Criterion](https://criteriondg.info/wordpress/como-crear-tipografias/) (not independently checked); 4 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 6 not independently checked.
- **Today:** «espaciado» 12 on screen, 4 for agents (`apps/web/src/modes/Tester.tsx:18`).
- **Pair:** Same thing.
- **Proposals:** P032, P091, P092, P095.

### spacing-mode

The mode where sidebearings and kerning are edited. **contested**, both studies. Where: Mode bar, command palette, shortcuts.

- **English: Spacing & Kerning** (short: Spacing). Set the space around each letter, then adjust the pairs that still look wrong.
  - Not this: rhythm is the quality you judge there, not the thing you edit.
  - Avoid: "Rhythm" as a navigation label ("Rhythm" is a true type term, but in Google's glossary it covers letterforms, tracking, line height and measure, and "vertical rhythm" is a layout idea); Metrics (includes vertical metrics).
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [Google Fonts Knowledge, Rhythm](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/rhythm/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed.
- **Spanish: Espaciado**. Aquí ajustas el blanco de cada letra y el kerning de los pares.
  - Not this: No es el sitio para probar textos ni para exportar.
  - Avoid: Ritmo (as the label); Métricas; Kerning (alone).
  - Sources: [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); [Unos Tipos Duros](https://disseny.recursos.uoc.edu/materials/tipografia-avan/es/4-6-5-espaciado/); [PampaType](https://blog.pampatype.com/es/rhythm-in-type-design); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed.
- **Today:** «ritmo» 25 on screen, 8 for agents (`apps/web/src/components/Inspector.tsx:13`).
- **Pair:** English names both tasks, Spanish the first only.
- **Contested:** Both studies reject Rhythm / «Ritmo». They differ on the label: the bare Spanish word would be the third «Espaciado» on screen, after the parameter and the tester sheet.
  - Spacing & Kerning / «Espaciado y kerning»: English high (Glyphs chapter); in Spanish the form BirdFont uses, listed as "exact, if it fits"; already the accessible name of the canvas.
  - Spacing / «Espaciado»: English short form; Spanish 45, high.
  - Keep «Ritmo»: Shorter and a real word of the trade for the result; no source uses it for a tool or a panel.
- **Proposals:** P001, P032.

### kerning

The correction between two given letters. **agreed**, both studies. Where: Spacing mode, parameters panel, export, agents.

- **English: Kerning**. Kerning adjusts the space between two particular letters, such as T and o.
  - Not this: spacing; tracking.
  - Avoid: "group" and "class" mixed; "kern" as a noun; pair spacing.
  - Sources: [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [FontForge glossary](https://fontforge.org/docs/glossary.html); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed. Google Fonts, counted for "group" too, names the thing a "class".
- **Spanish: kerning**. Corrección del espacio entre dos letras concretas que juntas quedan mal, como A y V.
  - Not this: No es el espaciado general ni el tracking.
  - Avoid: interletraje («interletraje»: FontForge, BirdFont, Canva. The same word means tracking for the RAE and Words of Type); acoplamiento («acoplamiento»: RAE, Criterion, Rivas, Alcaraz (Spain and Mexico). Correct Spanish, known to readers of the books, not used in the tools opened. Corrected: the Glyphs home page does use it, beside kerning); compensación («compensación»: RAE, as an alternative; too general); kern.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/kerning); [Glyphs](https://glyphsapp.com/es); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 10 more in the JSON.
  - Confidence: medium (the study said high). Citation check: 13 confirmed. Count: 7 for, 6 rivals (8 as counted). Unos Tipos Duros never says «kerning». «Acoplamiento» does appear in a tool: the Glyphs home page has «asistente de acoplamiento (kerning)». The study rated it high.
- **Today:** «kerning» 28 on screen, 21 for agents (`apps/web/src/components/AgentPanel.tsx:35`); «kerner» 1 on screen, 1 for agents (`apps/web/src/components/AgentPanel.tsx:18`).
- **Pair:** Same thing. The map flags it as English on a Spanish screen; the Spanish study keeps it (8 against 6 as counted; 7 after the citation check) because «interletraje» means two opposite things.
- **Proposals:** P049, P050, P165.

### kerning-pair

One kerned pair. **agreed**, both studies. Where: Spacing mode, parameters panel.

- **English: Kerning pair**. Kerning adjusts the space between two particular letters, such as T and o.
  - Not this: spacing; tracking.
  - Avoid: "group" and "class" mixed; "kern" as a noun; pair spacing.
  - Sources: [RoboFont glossary](https://robofont.com/documentation/glossary/); [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); 5 more in the JSON.
  - Confidence: high. Citation check: 8 confirmed. Google Fonts, counted for "group" too, names the thing a "class".
- **Spanish: par de kerning** (short: par). Par: dos letras con su corrección.
  - Not this: Un grupo de kerning no es una categoría de letras ni un estilo.
  - Avoid: clase («clase de interletraje»: FontForge and BirdFont, from "kerning class". «Clase» is programming language; the product says «Automático por clases»); pareja; conjunto.
  - Sources: [Glyphs](https://glyphsapp.com/es) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); 1 more in the JSON.
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «pares» 9 on screen, 6 for agents (`apps/web/src/components/Chrome.tsx:77`); «par» 6 on screen, 4 for agents (`packages/engine/src/checks.ts:135`).
- **Pair:** Same thing.
- **Proposals:** P050, P093.

### kerning-class

Letters that share the same kerning on one side. **contested**, both studies. Where: Parameters panel («Automático por clases»).

- **English: Kerning class** (short: Left class, Right class). A kerning class lets similar letters share the same adjustment.
  - Not this: spacing; tracking.
  - Avoid: "group" and "class" mixed; "kern" as a noun; pair spacing.
  - Sources: [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [FontForge glossary](https://fontforge.org/docs/glossary.html); 4 more in the JSON.
  - Confidence: high. Citation check: 7 confirmed. Google Fonts, counted for "group" too, names the thing a "class".
- **Spanish: grupo de kerning** (short: grupo). Grupo: letras que por un lado tienen la misma forma y comparten corrección, como la A y la Á.
  - Not this: Un grupo de kerning no es una categoría de letras ni un estilo.
  - Avoid: clase («clase de interletraje»: FontForge and BirdFont, from "kerning class". «Clase» is programming language; the product says «Automático por clases»); pareja; conjunto.
  - Sources: [Glyphs](https://glyphsapp.com/es) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); 1 more in the JSON.
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «clases» 3 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:232`).
- **Pair:** Same thing, but the two studies chose opposite words: English "class" over "group", Spanish «grupo» over «clase».
- **Contested:** Both words exist in both languages. English chose class because "group" already names knob sections and glyph lists here; that reason holds for «grupo» in Spanish too, and the Spanish study did not weigh it.
  - Class / «Grupo»: What each study recommends; English tied 4 to 4, Spanish 2 to 2, both medium.
  - Class / «Clase»: One word across languages and with the documentation of the product; FontForge and BirdFont; the current label.
  - Group / «Grupo»: Glyphs in both languages, RoboFont, UFO; collides with knob groups.
- **Proposals:** P038.

### tracking

Space added equally between all letters of one text. **agreed**, both studies. Where: Tester (view only) and piece (stored).

- **English: Tracking**. Adds or removes the same space between all the letters of this text.
  - Not this: Spacing, which is built into the typeface; kerning.
  - Avoid: "Spacing" or "Letter spacing" for this slider; "Tracking" for the knob; "letter-spacing" anywhere except beside CSS code ("letter-spacing" (the CSS property for tracking); "kerning" for either.
  - Sources: [Google Fonts Knowledge, Tracking](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/tracking_letter_spacing/content.md) (not independently checked); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions) (not independently checked); [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked); 5 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 7 not independently checked.
- **Spanish: tracking** (short: Tracking). En el probador: separa o junta el texto de muestra, sin tocar la fuente. En una pieza: separa o junta sus letras y se guarda con ella.
  - Not this: No es el parámetro «Espaciado», que cambia los espacios laterales de todas las letras.
  - Avoid: interletraje; espaciado (for this); prosa; kerning.
  - Sources: [Glyphs](https://glyphsapp.com/es); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/kerning); 5 more in the JSON.
  - Confidence: medium. Citation check: 8 confirmed. Count: 5 for, 2 rivals (3 as counted). Museo ABC speaks of letter spacing in a font, not of tracking. The RAE does not use «prosa» for tracking; it says tracking is usually rendered as «interletraje».
- **Today:** «tracking» 2 on screen, 2 for agents (`apps/web/src/components/LetteringInspector.tsx:110`).
- **Pair:** Same thing. Spanish adds «tracking de la muestra» in the tester; English does the same with a hint. The map flags the word as English; the Spanish study keeps it (5 against 3 as counted; 5 against 2 after the citation check).
- **Proposals:** P102, P109.

## Drawing

### outline

The edge of a letter and the closed curves it is made of. **agreed**, both studies. Where: Letter editor, letter fields, tools of the agents.

- **English: Outline; Contour**. The outline is the edge of the letter. It is made of contours: an "o" has two.
  - Not this: the skeleton, which is the middle of the stroke and not its edge.
  - Avoid: "path" for a contour (path (Glyphs, for open and closed curves)); shape; silhouette; border.
  - Sources: [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01) (not independently checked); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/) (not independently checked); [FontLab 9, layers](https://help.fontlab.com/fontlab/9/articles/layers-and-masters/) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: contorno**. Línea cerrada que limita la forma de un glifo. Lo que queda dentro se rellena.
  - Not this: No es el trazo ni el esqueleto, que van por el centro de la forma.
  - Avoid: borde; silueta; outline; perfil (which in Kane is a thin bar).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contorno) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «contorno» 30 on screen, 13 for agents (`apps/web/src/lib/drawing.ts:142`).
- **Pair:** English has two words (the whole, one closed curve); Spanish uses «contorno» for both. Where the difference matters, Spanish has to say it in the sentence.

### path

A run of nodes joined by lines or curves, open or closed. **contested**, Spanish study only. Where: Not needed on screen today; «Trazado» names another thing.

- **English:** no term. No entry in the English study.
- **Spanish: trazado**. Sucesión de nodos unidos por líneas o curvas, abierta o cerrada.
  - Not this: No es el trazo, que es la línea con grosor, ni la acción de dibujar.
  - Avoid: ruta («ruta»: some recent Adobe pages; a literal translation of "path"); trazo (for a path); path; vector.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/trazado) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/artwork-essentials/paths-and-shapes.html) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «trazado» 2 on screen, 0 for agents (`apps/web/src/components/LetteringInspector.tsx:99`).
- **Pair:** Broken pair: Spanish recommends «trazado» for the object; English forbids "path" for a contour and has no entry for the open path.
- **Contested:** One study only. The two languages divide the ground differently.
  - Reserve «trazado» for the path; no English label until one is needed: Spanish 16, high; English entry on outlines.
- **Proposals:** P137.

### point

What the designer drags: a point of an outline or of a skeleton. **agreed**, both studies. Where: Letter editor, letter fields, shortcuts, tools of the agents.

- **English: Point; Skeleton point**. Points fix the outline. Handles stick out from a point and set how the curve bends.
  - Not this: a point size; an anchor.
  - Avoid: "node" and "point" mixed (node (Glyphs, FontLab: on-curve only)); anchor point (collides with anchors); vertex; tangent.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 5 not independently checked.
- **Spanish: nodo (del contorno, del esqueleto)** (short: nodo). Punto por el que pasa el trazado. Al moverlo cambia la forma.
  - Not this: No es un ancla ni un punto de control.
  - Avoid: punto de ancla («punto de ancla»: Adobe. In type tools an anchor is something else); punto de anclaje; vértice (which is an anatomy term); punto (as the label of one of the two).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/nodo) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); [HT Letterspacer tutorial](https://letterspacer.htfonts.com/tutorial/es.html) (not independently checked); 8 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 10 not independently checked.
- **Today:** «punto» 27 on screen, 6 for agents (`apps/web/src/components/LetterFields.tsx:49`); «puntos» 20 on screen, 5 for agents (`apps/web/src/modes/glyph/Tools.tsx:77`); «nodo» 3 on screen, 1 for agents (`apps/web/src/modes/glyph/Tools.tsx:122`); «nodos» 10 on screen, 5 for agents (`apps/web/src/modes/glyph/Tools.tsx:122`).
- **Pair:** Same object, and both studies ask for one noun with a complement instead of two nouns. English "point" is also the umbrella for handles in Glyphs; Spanish «nodo» never is. "Node" and «punto» are the rivals, each in its own language.
- **Proposals:** P078, P080, P087.

### handle

The control that bends the curve. **agreed**, both studies. Where: Letter editor, shortcuts.

- **English: Handle**. Handles stick out from a point and set how the curve bends.
  - Not this: a point size; an anchor.
  - Avoid: "node" and "point" mixed (node (Glyphs, FontLab: on-curve only)); anchor point (collides with anchors); vertex; tangent.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [RoboFont, drawing glyphs](https://robofont.com/documentation/tutorials/drawing-glyphs/) (not independently checked); [FontLab 9, layers](https://help.fontlab.com/fontlab/9/articles/layers-and-masters/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: manejador**. Palanca que sale de un nodo y dirige la curva: su dirección marca la salida y su longitud, la tensión.
  - Not this: No es un nodo: la curva no pasa por él.
  - Avoid: manecilla («manecilla»: not found in any type source opened); asa; palanca; handle; BCP.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/manejador) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 5 not independently checked.
- **Today:** «tirador» 2 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:76`); «tiradores» 2 on screen, 0 for agents (`apps/web/src/modes/glyph/Tools.tsx:79`).
- **Pair:** Same thing.
- **Proposals:** P079.

### extreme-point

A point at the furthest place of a curve. **agreed**, both studies. Where: Remarks on a drawing, tools of the agents.

- **English: Extreme point** (short: extremes). A point at the topmost, bottommost, leftmost or rightmost place of a curve.
  - Not this: an extreme master.
  - Avoid: extremity; peak; limit; "extreme" for a master.
  - Sources: [RoboFont, glyph editor](https://robofont.com/documentation/reference/workspace/glyph-editor/) (not independently checked); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html).
  - Confidence: medium-high. Citation check: 1 confirmed; 2 not independently checked.
- **Spanish: punto extremo** (short: extremo). Nodo situado en el punto más alto, más bajo o más lateral de una curva. Ahí los manejadores van rectos.
  - Not this: No es el final de un trazo: eso es el terminal.
  - Avoid: extrema; límite; final.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/puntos-extremos) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «extremo» 6 on screen, 5 for agents (`apps/web/src/lib/drawing.ts:302`); «extremos» 4 on screen, 3 for agents (`packages/lettering/src/schema.ts:95`).
- **Pair:** Same thing.

### anchor

The place where an accent attaches. **agreed**, both studies. Where: Not on screen today; engineering and agents.

- **English: Anchor**. A named point on a glyph where another glyph attaches, for example where an accent sits on a letter.
  - Not this: a point of the outline. Illustration apps call outline points "anchor points".
  - Avoid: anchor point ("anchor point" (OpenType GPOS)); pin; hook (a form of terminal, and a knob of the organic letters).
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/) (not independently checked); [OpenType GPOS](https://learn.microsoft.com/en-us/typography/opentype/spec/gpos) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: ancla**. Punto invisible que indica dónde se coloca una tilde u otra marca sobre la letra.
  - Not this: No es un nodo del contorno.
  - Avoid: anclaje («anclaje»: one FontForge string); punto de fijación; anchor.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ancla) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/diacritics) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** no name for it in the product's texts.
- **Pair:** Same thing; in both languages illustration software uses the word for a node.

### component

A glyph reused inside another. **agreed**, both studies. Where: Not on screen today; engineering.

- **English: Component**. A glyph used inside another glyph. Change the "a" and every accented "a" follows.
  - Not this: a contour copied by hand; an interface component.
  - Avoid: part; piece (a lettering piece); symbol; nested glyph.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/) (not independently checked); [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: componente**. Glifo que se reutiliza dentro de otro: la é lleva la e y el acento como componentes. Si cambias uno, cambian todos.
  - Not this: No es una copia pegada ni una parte anatómica de la letra.
  - Avoid: referencia («referencia»: FontForge internal name); pieza; símbolo; elemento.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/componente); [Glyphs](https://glyphsapp.com/es/learn/diacritics) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 2 not independently checked.
- **Today:** no name for it in the product's texts.
- **Pair:** Same thing.

### skeleton-stroke

The centre line of a stroke, and that line with thickness. **agreed**, both studies. Where: Letter editor, tools of the agents.

- **English: Skeleton; Stroke**. The skeleton is the path a pen would follow. The parameters give it thickness, and the outline comes from that.
  - Not this: the outline; a loose metaphor for the general structure of a family.
  - Avoid: bones; spine (the main curve of the S); axis; wireframe (a display mode in FontLab).
  - Sources: [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Metapolator](https://metapolator.com/home/) (not independently checked); [RoboFont, drawing glyphs](https://robofont.com/documentation/tutorials/drawing-glyphs/) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 5 not independently checked.
- **Spanish: esqueleto / trazo** (short: esqueleto, trazo). El esqueleto es la línea central de la letra. El trazo es esa línea con grosor.
  - Not this: El esqueleto no es el contorno; el trazo no es el trazado.
  - Avoid: espina (which is the curve of the S); eje; estructura (alone); stroke.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/esqueleto) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 partly; 3 not independently checked. One paraphrase corrected: Ares dresses the line with ductus, calligraphic logic and style; the sentence does not mention weight.
- **Today:** «esqueleto» 13 on screen, 3 for agents (`apps/web/src/modes/glyph/Grades.tsx:26`); «trazo» 40 on screen, 22 for agents (`apps/web/src/lib/drawing.ts:16`).
- **Pair:** Same two things. Stroke / «trazo» is the word the stroke group, a tool and a grade also want.
- **Proposals:** P074.

### drawing-grade

How much of a letter is the designer's own. **agreed**, both studies. Where: Letter editor, marks of the glyph list, letter group.

- **English: Parametric; Retouched; Custom skeleton; Custom outline**. Parametric letters follow the parameters in everything, and retouched ones follow them with some points moved. With a custom skeleton you draw the centerline and the parameters add thickness; with a custom outline the whole shape is yours.
  - Not this: a scale of quality; the Stroke tool, which today shares its name with a grade (F15).
  - Avoid: "Stroke" and "Outline" alone as grades; Manual/Automatic; Overridden; Knobs; Detached.
  - Sources: No primary source found for this scale as a whole; reason for the recommendation: each word says who made what, and "skeleton" and "outline" are the established names of the two things drawn; [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Prototypo, breadcrumbs](https://devvv.prototypo.io/academy/the-breadcrumbs-and-top-bar) (not independently checked); 1 more in the JSON.
  - Confidence: medium-high. Citation check: 1 confirmed; 2 not independently checked.
- **Spanish: con parámetros / retocada / esqueleto propio / contorno propio** (short: Con parámetros, Retocada, Esqueleto propio, Contorno propio). Con parámetros: la letra sale entera de los valores de la familia. Retocada: la misma, con puntos movidos a mano. Esqueleto propio: has dibujado su línea central y los parámetros le dan el grosor. Contorno propio: has dibujado la forma final.
  - Not this: No es una escala de calidad ni de avance: una letra con parámetros puede ser la definitiva.
  - Avoid: perillas; trazo (for the skeleton); manual; custom; override.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/esqueleto) (not independently checked); [Words of Type](https://wiki.wordsoftype.com/es/entry/contorno) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/retocar) (not independently checked); 1 more in the JSON.
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «perillas» 40 on screen, 19 for agents (`apps/web/src/lib/drawing.ts:139`); «retoque» 10 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:134`); «retocada a mano» 1 on screen, 0 for agents (`apps/web/src/components/GlyphRail.tsx:37`); «trazo propio» 4 on screen, 0 for agents (`apps/web/src/components/GlyphRail.tsx:37`); «contorno propio» 8 on screen, 0 for agents (`apps/web/src/components/GlyphRail.tsx:37`); «con ajustes» 1 on screen, 0 for agents (`apps/web/src/components/GlyphRail.tsx:37`).
- **Pair:** Same four steps, same criterion (who made what). Neither study found a source for the set.
- **Proposals:** P072, P073.

### background-letter

The letter the parameters would give, shown behind an own drawing. **contested**, both studies. Where: Letter editor.

- **English: Background**. The background shows the parametric letter behind yours, for comparison.
  - Not this: a guide. In every font editor read here a guide is a straight line to align things with.
  - Avoid: "Guide" and "Guideline" for a letter; Template (template glyph (RoboFont) is the closest thing to the placeholder, but "template" is the word for the gallery); Draft; Reference.
  - Sources: [Background](https://handbook.glyphsapp.com/single-page/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: letra de referencia** (short: Referencia). Referencia: la letra que saldría de los parámetros, en gris detrás de tu dibujo para comparar.
  - Not this: No es una línea guía: no sirve para alinear.
  - Avoid: guía (for a letter); fantasma («fantasma», «plantilla»: the first is jargon, the second is taken by layout models (`recalled` for the first)); plantilla; máscara; molde.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/rulers-grids-guides-crop-marks.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); 2 more in the JSON.
  - Confidence: medium. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «guía» 13 on screen, 1 for agents (`apps/web/src/modes/glyph/Grades.tsx:26`).
- **Pair:** English names the place (behind), Spanish the use (to compare). "Reference" cannot be the English partner of «Referencia»: the English study gives that word to the comparison point of the notices, and forbids it here.
- **Contested:** Both agree that guide / «guía» misleads and that two roles need two words. The words chosen are false partners.
  - Background / «Referencia»: English: Glyphs. Spanish 70: medium, no source for the positive term.
  - Background / «Fondo»: FontForge in Spanish, "right for the layer, vague for the letter"; the tool «Boceto de fondo» already uses it for an image.
- **Proposals:** P075.

### placeholder-letter

A grey letter standing in for one that is not in the font yet. **agreed**, both studies. Where: Glyph overview, letter editor, tester of an empty typeface.

- **English: Placeholder**. A placeholder shows where a letter is missing; it is not exported.
  - Not this: a guide. In every font editor read here a guide is a straight line to align things with.
  - Avoid: "Guide" and "Guideline" for a letter; Template (template glyph (RoboFont) is the closest thing to the placeholder, but "template" is the word for the gallery); Draft; Reference.
  - Sources: No primary source found for "Placeholder" as a glyph's state; reason for the recommendation: it says that something is to come and collides with nothing.
  - Confidence: high. Citation check: no source with a link to check.
- **Spanish: letra provisional** (short: Provisional). Provisional: la que ocupa el sitio de una letra que aún no has dibujado; no se exporta.
  - Not this: No es una línea guía: no sirve para alinear.
  - Avoid: guía (for a letter); fantasma («fantasma», «plantilla»: the first is jargon, the second is taken by layout models (`recalled` for the first)); plantilla; máscara; molde.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/rulers-grids-guides-crop-marks.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base) (not independently checked); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/) (not independently checked); 2 more in the JSON.
  - Confidence: medium. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «guía» 13 on screen, 1 for agents (`apps/web/src/modes/glyph/Grades.tsx:26`).
- **Pair:** Same thing: shown, not exported. English medium, Spanish medium; neither has a source for the word.
- **Proposals:** P081.

### canvas

The area where one draws. **agreed**, both studies. Where: Main area, letter editor, stage of a piece.

- **English: Canvas**. The canvas is where you draw.
  - Not this: the file; the preview.
  - Avoid: "Canvas" for the frame or for the start ("canvas size" for the frame is usual in bitmap editors (`recalled`) and would keep one word for two things); "Empty canvas" for a typeface; Stage; Page.
  - Sources: [FontLab 9, Glyph window](https://help.fontlab.com/fontlab/9/articles/glyph-window-anatomy/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/).
  - Confidence: high. Citation check: 2 confirmed.
- **Spanish: lienzo**. Zona donde ves y mueves la letra o la pieza.
  - Not this: No es el tamaño de la imagen que se exporta ni una tipografía sin letras.
  - Avoid: canvas; tablero; pizarra; mesa de trabajo («mesa de trabajo»: Adobe, for the page-like frame inside the canvas).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-pixel-font-in-glyphs-mini) (not independently checked); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/15297425105303-Explora-archivos-de-diseño) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/introduction-to-artboards.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «lienzo» 22 on screen, 4 for agents (`apps/web/src/lib/proposals.ts:176`).
- **Pair:** Same thing, and both studies restrict it to the drawing area.
- **Proposals:** P014, P087, P138, P157.

### piece-frame

The size and border of a finished piece. **contested**, English study only. Where: Lettering inspector.

- **English: Artboard**. The artboard is the size and edges of the finished piece.
  - Not this: the file; the preview.
  - Avoid: "Canvas" for the frame or for the start ("canvas size" for the frame is usual in bitmap editors (`recalled`) and would keep one word for two things); "Empty canvas" for a typeface; Stage; Page.
  - Sources: [Artboard](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish:** no term. No entry in the Spanish study.
- **Today:** «lienzo» 22 on screen, 4 for agents (`apps/web/src/lib/proposals.ts:176`).
- **Pair:** No pair: English says Artboard; the Spanish study forbids «mesa de trabajo» and offers «Formato» or «Tamaño y márgenes» only under the alternatives of «lienzo».
- **Contested:** English borrows the frame of illustration software; Spanish avoids its equivalent and names the measures.
  - Artboard / «Formato»: English medium-high (Illustrator help); Spanish 81, in passing.
  - Artboard / «Tamaño y márgenes»: Spanish 81, in passing; brings back «margen», forbidden for sidebearings.
  - Keep «Lienzo»: Fourth referent of the word (F22).
- **Proposals:** P138.

## Workflow

### glyph-overview

The mode with the grid of every glyph. **contested**, both studies. Where: Mode bar, palette, shortcuts.

- **English: Font overview** (short: Overview). The overview shows every glyph in the font.
  - Not this: the tester, which shows text.
  - Avoid: "Glyphs" next to "Glyph" (one letter apart, and "Glyphs" is also the name of a font editor); Character map; "Canvas" for the mode.
  - Sources: [RoboFont, Font Overview](https://robofont.com/documentation/reference/workspace/font-overview/); [RoboFont, Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); [Fontra, Font overview](https://docs.fontra.xyz/reference/font-overview/workspace/); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed.
- **Spanish: Glifos**. Glifos: todos los de la tipografía a la vez.
  - Not this: El editor no cambia la familia entera: solo el glifo abierto.
  - Avoid: Glifo (as a mode name); Vista de fuente («vista de fuente» and «modo edición»: Glyphs. «Vista de la fuente»: FontForge); Lienzo.
  - Sources: [Glyphs](https://glyphsapp.com/es); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po).
  - Confidence: medium. Citation check: 2 confirmed. Neither source uses «Editor de glifo»; the pair is the study's own, as it says.
- **Today:** «glifos» 25 on screen, 7 for agents (`apps/web/src/components/CommandPalette.tsx:90`).
- **Pair:** Same place. English changes the name; Spanish keeps «Glifos» because its neighbour changes.
- **Contested:** English forbids "Glyphs" beside "Glyph" and as the name of an editor on the market; the Spanish study keeps «Glifos» and does not address that the left column has the same name.
  - Overview / «Glifos»: Each study's recommendation: English high that the pair must differ, medium-high on the words; Spanish medium.
  - Glyphs / «Glifos», with the editor renamed: Removes the one-letter difference too; keeps the clash with the column and with Glyphs, the editor.
- **Proposals:** P003, P010.

### glyph-editor

The mode where one glyph is drawn. **agreed**, both studies. Where: Mode bar, palette, shortcuts.

- **English: Glyph editor** (short: Editor). The editor opens one of them to draw.
  - Not this: the tester, which shows text.
  - Avoid: "Glyphs" next to "Glyph" (one letter apart, and "Glyphs" is also the name of a font editor); Character map; "Canvas" for the mode.
  - Sources: [RoboFont, Font Overview](https://robofont.com/documentation/reference/workspace/font-overview/); [RoboFont, Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); [Fontra, Font overview](https://docs.fontra.xyz/reference/font-overview/workspace/); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed.
- **Spanish: Editor de glifo** (short: Editor). Editor de glifo: uno solo, con sus nodos y manejadores.
  - Not this: El editor no cambia la familia entera: solo el glifo abierto.
  - Avoid: Glifo (as a mode name); Vista de fuente («vista de fuente» and «modo edición»: Glyphs. «Vista de la fuente»: FontForge); Lienzo.
  - Sources: [Glyphs](https://glyphsapp.com/es); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po).
  - Confidence: medium. Citation check: 2 confirmed. Neither source uses «Editor de glifo»; the pair is the study's own, as it says.
- **Today:** «glifo» 43 on screen, 10 for agents (`apps/web/src/lib/store.ts:13`).
- **Pair:** Same place.
- **Proposals:** P002.

### tester

The mode where one types a text and sees it set. **agreed**, both studies. Where: Mode bar, palette.

- **English: Tester**. In the tester you type your own text and see it in your typeface.
  - Not this: a test in the QA sense (see Checks).
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/).
  - Confidence: high. Citation check: 1 confirmed.
- **Spanish: Probador**. Escribe tu propio texto y mira cómo funciona la tipografía a varios tamaños.
  - Not this: No cambia el dibujo de las letras.
  - Avoid: Tester («Tester»: anglicism, transparent only to people who know foundry sites); Test; Banco de pruebas.
  - Sources: [TypeType](https://typetype.org/es/font-viewer/); [YoFont](https://yofont.com/es/font-tester); [Glyphs](https://glyphsapp.com/es).
  - Confidence: medium. Citation check: 3 confirmed.
- **Today:** «tester» 4 on screen, 0 for agents (`apps/web/src/lib/store.ts:11`).
- **Pair:** Same place. English keeps the retail word; Spanish has an equivalent with two sources, neither a Spanish-language foundry (medium).
- **Proposals:** P004, P020.

### preview

Any live image of the design. **agreed**, both studies. Where: Flags over the canvas, tester.

- **English: Preview**. In the tester you type your own text and see it in your typeface. A proof is made for finding faults; a specimen, for showing the typeface.
  - Not this: a test in the QA sense (see Checks).
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/).
  - Confidence: high. Citation check: 2 confirmed.
- **Spanish: vista previa**. Escribe tu propio texto y mira cómo funciona la tipografía a varios tamaños.
  - Not this: No cambia el dibujo de las letras.
  - Avoid: Tester («Tester»: anglicism, transparent only to people who know foundry sites); Test; Banco de pruebas.
  - Sources: [TypeType](https://typetype.org/es/font-viewer/); [YoFont](https://yofont.com/es/font-tester); [Glyphs](https://glyphsapp.com/es).
  - Confidence: medium. Citation check: 3 confirmed.
- **Today:** «vista previa» 1 on screen, 0 for agents (`apps/web/src/App.tsx:90`).
- **Pair:** Same thing. The Spanish study keeps it apart from «vista rápida» (live-preview).
- **Proposals:** P161.

### proof

A sheet or image made to be checked by eye. **contested**, English study only. Where: Not on screen today; code and agents.

- **English: Proof**. A proof is made for finding faults
  - Not this: a test in the QA sense (see Checks).
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode; Quality control; Audit; Validation; Test; "Proof" for a list of remarks.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [RoboFont, Proof single glyphs](https://robofont.com/documentation/how-tos/drawbot/proof-glyphs/); 7 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed; 4 not independently checked.
- **Spanish:** no term. No entry in the Spanish study.
- **Today:** «prueba» 6 on screen, 0 for agents (`apps/web/src/modes/Tester.tsx:286`).
- **Pair:** Cannot be checked: the Spanish study has no entry; it mentions «prueba» as a proof or a trial and offers «muestra» for a quick render.
- **Contested:** One study only.
  - Proof; Spanish undecided between «prueba» and «muestra»: English high (RoboFont, Google guide); Spanish 47 and 48, in passing.
- **Proposals:** P092.

### waterfall

One text at several sizes. **contested**, English study only. Where: Tester sheets.

- **English: Waterfall**. 
  - Not this: a test in the QA sense (see Checks).
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode.
  - Sources: [MyFonts, webfont test drive](https://www.myfonts.com/a/font/content/webfonts-test-drive-is-here/); [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/).
  - Confidence: high. Citation check: 2 confirmed. The study has no separate definition for this term.
- **Spanish:** «Cascada». No entry in the Spanish study; this is today's label.
- **Today:** «cascada» 1 on screen, 0 for agents (`apps/web/src/modes/Tester.tsx:15`).
- **Pair:** Cannot be checked: «Cascada» is today's label, not studied.
- **Contested:** One study only.
  - Waterfall / «Cascada» (kept): English high (MyFonts, FontLab); no Spanish entry.

### specimen

A document that presents the finished typeface. **agreed**, both studies. Where: Export card, tools of the agents.

- **English: Specimen**. a specimen, for showing the typeface.
  - Not this: a test in the QA sense (see Checks).
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [RoboFont, Proof single glyphs](https://robofont.com/documentation/how-tos/drawbot/proof-glyphs/); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed. The sources are those of a shared entry; none names this term in its quotation.
- **Spanish: espécimen**. Documento que enseña la tipografía terminada: estilos, tamaños, alfabeto y textos.
  - Not this: No es una prueba de trabajo ni el probador.
  - Avoid: specimen (without accent); catálogo; póster.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/especimen) (not independently checked); [Museo ABC](https://museo.abc.es/wp-content/uploads/2023/09/Taller_tipografi%cc%81a_07_interactivo.pdf); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 2 not independently checked.
- **Today:** «specimen» 5 on screen, 5 for agents (`apps/web/src/modes/Release.tsx:193`).
- **Pair:** Same thing in the export card. The agents' tool render_specimen makes what both studies call something else (a proof, «muestra»).
- **Proposals:** P133.

### export

Making the font files, and the mode that does it. **agreed**, both studies. Where: Mode bar, export card, palette, messages.

- **English: Export** (short: Export fonts). Export turns your typeface into font files. A release is an export you give out under a version number.
  - Not this: publishing; nothing is put online.
  - Avoid: Publish; Deploy; Generate (now suggests AI); "Build" outside developer text (build (Google Fonts guide, for scripts)); "Download" for the compile step.
  - Sources: [FontLab 9, export](https://help.fontlab.com/fontlab/9/articles/the-export-process/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [fontmake](https://github.com/googlefonts/fontmake/blob/main/README.md); 4 more in the JSON.
  - Confidence: medium-high. Citation check: 7 confirmed.
- **Spanish: Exportar**. Crea los archivos de fuente que se instalan o se envían.
  - Not this: No los publica en ningún sitio ni cambia el diseño.
  - Avoid: Release; compilar («compilar»: Glyphs, only for feature code; right for the internal step, opaque for a designer); lanzar; publicar («publicar», «lanzar»: putting a typeface on sale or making it public, which this product does not do); build.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/exportar); [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font); [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed. Count: 5 for, 1 rival (2 as counted). The rival claim for UPV was not found.
- **Today:** «release» 33 on screen, 19 for agents (`apps/web/src/lib/store.ts:16`); «publicar» 4 on screen, 0 for agents (`apps/web/src/components/Review.tsx:110`).
- **Pair:** Same thing. English also keeps Release as a noun for a checked, versioned set; the Spanish study has no word for that. The tool stays build_release in both.
- **Proposals:** P005, P132.

### live-preview

The drawing the browser makes at once, before any file exists. **contested**, both studies. Where: Tester, top bar.

- **English: Live preview**. The live preview is drawn instantly as you work.
  - Not this: two designs. If they differ, the compiled font is what users get.
  - Avoid: Engine; Real font (implies that the preview is fake); Final font; Build; Native.
  - Sources: [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/).
  - Confidence: high. Citation check: 1 confirmed. The sources attest the parts ("Live preview", "Compiling"), not the pair of labels.
- **Spanish: vista rápida**. Vista rápida: las letras dibujadas al momento mientras trabajas.
  - Not this: La vista rápida no es otra tipografía: es la misma, sin pasar por el archivo.
  - Avoid: Motor («Motor»: names a part of the program, not what the user is looking at); Motor local; Fuente real («Fuente real»: suggests the other one is false); render; FontFace.
  - Sources: [Letrástica](https://letrastica.com/es/eventos/crea-tu-primera-fuente-variable-con-fontra); [Glyphs](https://glyphsapp.com/es/learn/positioning-with-number-values).
  - Confidence: low. Citation check: 2 confirmed. Only the verb «compilar» is attested, not the pair.
- **Today:** «motor» 10 on screen, 1 for agents (`apps/web/src/components/TopBar.tsx:188`); «motor local» 2 on screen, 0 for agents (`apps/web/src/components/TopBar.tsx:188`).
- **Pair:** Same thing. English allows "preview" in the name; Spanish avoids «vista previa» because both are previews.
- **Contested:** Both agree to drop «Motor». The Spanish label is low confidence and has no source as a pair.
  - Live preview / «Vista rápida»: English medium-high (a FontLab preference); Spanish 63, low.
  - Live preview / «Vista previa»: Glyphs in Spanish; blurs the difference with the compiled font.
  - Keep «Motor»: Names a part of the program (both studies, F14).
- **Proposals:** P101, P103, P104.

### compiled-font

The actual file, shown as applications will show it. **agreed**, both studies. Where: Tester, top bar, palette.

- **English: Compiled font**. The compiled font is the actual font file, as apps will show it.
  - Not this: two designs. If they differ, the compiled font is what users get.
  - Avoid: Engine; Real font (implies that the preview is fake); Final font; Build; Native.
  - Sources: [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/); [FontLab 9, export](https://help.fontlab.com/fontlab/9/articles/the-export-process/); [fontmake](https://github.com/googlefonts/fontmake/blob/main/README.md).
  - Confidence: high. Citation check: 3 confirmed. The sources attest the parts ("Live preview", "Compiling"), not the pair of labels.
- **Spanish: fuente compilada**. Fuente compilada: el archivo de verdad, el mismo que vas a exportar.
  - Not this: La vista rápida no es otra tipografía: es la misma, sin pasar por el archivo.
  - Avoid: Motor («Motor»: names a part of the program, not what the user is looking at); Motor local; Fuente real («Fuente real»: suggests the other one is false); render; FontFace.
  - Sources: [Letrástica](https://letrastica.com/es/eventos/crea-tu-primera-fuente-variable-con-fontra); [Glyphs](https://glyphsapp.com/es/learn/positioning-with-number-values).
  - Confidence: low. Citation check: 2 confirmed. Only the verb «compilar» is attested, not the pair.
- **Today:** «fuente real» 10 on screen, 0 for agents (`apps/web/src/components/TopBar.tsx:191`).
- **Pair:** Same thing. The Spanish study calls «compilar» opaque for a designer in the entry on exporting (49) and uses «compilada» here.
- **Proposals:** P018, P101, P104, P108.

### proposal

A change that waits for the designer's decision. **agreed**, both studies. Where: Agents panel, Criadero, lettering inspector, tools of the agents.

- **English: Proposal**. A change that waits for your decision. Nothing in your typeface changes until you accept it.
  - Not this: advice in words; a saved revision.
  - Avoid: "suggestion" for this object (suggestion (Google Docs, with accept and reject) is the best-known model and slightly friendlier, but it also means advice, and the tools and API already say `proposal`); request; draft; "approve/decline" mixed with accept/reject.
  - Sources: [GitHub, reviewing proposed changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) (not independently checked); [Google Docs, suggest edits](https://support.google.com/docs/answer/6033474?hl=en) (not independently checked).
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish: propuesta**. Cambio preparado que todavía no se ha aplicado. Tú lo aceptas o lo rechazas.
  - Not this: No es un cambio hecho ni un borrador perdido.
  - Avoid: sugerencia («sugerencia»: Google Docs; lighter, and it is used for text edits. A valid rival); borrador; solicitud; PR.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «propuesta» 25 on screen, 2 for agents (`apps/web/src/components/LetteringInspector.tsx:38`); «propuestas» 18 on screen, 0 for agents (`apps/web/src/components/CommandPalette.tsx:68`).
- **Pair:** Same thing; both studies set aside suggestion / «sugerencia» for the same reason.
- **Proposals:** P123, P158, P160, P161, P162, P164.

### proposals-place

The one place where proposals wait. **agreed**, both studies. Where: Right panel, both workspaces.

- **English: Proposals**. Changes waiting for your decision.
  - Not this: a chat; a history.
  - Avoid: "Agents" as the title of a list of proposals; Inbox; Suggestions.
  - Sources: [GitHub, reviewing proposed changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request) (not independently checked); [Google Docs, suggest edits](https://support.google.com/docs/answer/6033474?hl=en) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: Propuestas**. Cambio preparado que todavía no se ha aplicado. Tú lo aceptas o lo rechazas.
  - Not this: No es un cambio hecho ni un borrador perdido.
  - Avoid: sugerencia («sugerencia»: Google Docs; lighter, and it is used for text edits. A valid rival); borrador; solicitud; PR.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «agentes» 18 on screen, 0 for agents (`apps/web/src/components/AgentPanel.tsx:170`).
- **Pair:** Same thing. The Spanish recommendation is in the study's collision 2, not in entry 51. One place instead of two is a design decision that the studies support only by the name.
- **Proposals:** P123, P158, P159.

### revision

A saved state of the project that can be restored. **contested**, both studies. Where: Status bar, conflict messages, tools of the agents.

- **English: Revision** (short: History). Every change is saved as a revision. You can go back to any of them.
  - Not this: the version written in the font file.
  - Avoid: "version" for a saved state (version history (Google Docs, Figma) is the common phrase, but a font already has a "Version" field, and both would appear in one product); checkpoint; backup; snapshot (already the name for an A/B comparison).
  - Sources: No primary source found for "Revision" as the label of a saved state; reason for the recommendation: "version" is already a field of the font, and the product counts revisions today; [Figma, version history](https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history) (not independently checked); [Google Docs, version history](https://support.google.com/docs/answer/190843?hl=en); 2 more in the JSON.
  - Confidence: medium-high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: versión; historial de versiones** (short: historial, versión). Versión: el estado guardado de la tipografía en un momento. Historial: la lista de versiones, para volver a una anterior.
  - Not this: Volver a una versión no borra las posteriores del historial.
  - Avoid: revisión (for a state); commit; snapshot; copia.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/190843?co=GENIE.Platform%3DDesktop&hl=es) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «rev» 21 on screen, 23 for agents (`apps/web/src/components/LetteringInspector.tsx:36`); «revisión» 6 on screen, 1 for agents (`apps/web/src/components/Review.tsx:110`); «revisiones» 1 on screen, 0 for agents (`apps/web/src/components/AgentPanel.tsx:195`); «versión» 15 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:249`).
- **Pair:** Not the same choice: English keeps "version" for the font's own number; Spanish gives «versión» to the saved state and forbids «revisión» for it.
- **Contested:** Each study avoids a collision the other accepts. Spanish «revisión» is also reviewing; «Versión» is also a metadata field of the font (map, group.meta.version), which the Spanish study does not mention.
  - Revision / «Versión»: Each study's recommendation: English medium-high with 0 sources for and 2 against; Spanish high with 2 for and 0 against.
  - Revision / «Revisión»: Keeps the metadata field unique in both languages; «revisión» also names reviewing and, today, the checks card.
  - Version / «Versión», with the field called font version: Most familiar (Google Docs, Figma); two versions in one product.
- **Proposals:** P009, P040, P105, P157.

### undo

Taking back the last edit. **agreed**, both studies. Where: Top bar, shortcuts, messages.

- **English: Undo**. Undo takes back your last change. Redo puts it back.
  - Not this: restoring a revision, or rejecting a proposal.
  - Avoid: Revert ("Revert" (goes back to a saved state), "Reset" (returns a control to its default); Cancel; "Go back" for this action.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/) (not independently checked); [Prototypo, breadcrumbs](https://devvv.prototypo.io/academy/the-breadcrumbs-and-top-bar) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: deshacer**. Anula el último cambio.
  - Not this: No es restaurar una versión, que recupera un estado completo.
  - Avoid: revertir; volver atrás.
  - Sources: [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/fonts/using/use-open-type-features.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «deshacer» 25 on screen, 3 for agents (`apps/web/src/components/CommandPalette.tsx:61`).
- **Pair:** Same thing.

### trash

Where deleted typefaces wait. **agreed**, both studies. Where: Project menu, trash dialog, palette.

- **English: Trash**. Deleted typefaces wait here until you restore them or delete them forever.
  - Not this: an archive.
  - Avoid: "Bin" in a US English interface (Bin (British English: Apple and Google localize it)); Recycle Bin (Recycle Bin (Windows)); Archive; Garbage; "Remove" for deleting.
  - Sources: [Apple, Mac User Guide (US)](https://support.apple.com/guide/mac-help/delete-files-and-folders-on-mac-mchlp1093/mac) (not independently checked); [Google Drive help (US)](https://support.google.com/drive/answer/2375102?hl=en) (not independently checked); [Apple, Mac User Guide (UK)](https://support.apple.com/en-gb/guide/mac-help/mchlp1093/mac) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Spanish: papelera**. Lugar al que van las tipografías eliminadas. Puedes restaurarlas hasta que la vacíes.
  - Not this: No ha borrado nada de forma definitiva.
  - Avoid: basura; trash; archivo.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/drive/answer/2375102?co=GENIE.Platform%3DDesktop&hl=es) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «papelera» 15 on screen, 0 for agents (`apps/web/src/components/Trash.tsx:182`).
- **Pair:** Same thing. For the final erase the studies say "Delete forever" and «eliminar definitivamente»; the product says «Eliminar para siempre».
- **Proposals:** P099, P106, P169, P174, P175, P176.

### starting-point

The ready design a new typeface starts from. **contested**, both studies. Where: New-typeface gallery, tools of the agents (list_starts).

- **English: Template** (short: Start from…). A template is a ready design you start from and change. A preset is a group of settings applied in one step.
  - Not this: a master, or the letter shown behind the drawing.
  - Avoid: "Starting point" as an object's name (starting point is natural prose, but in a font editor it is a term: the point where a contour begins); Base; Seed (random seed); Theme; "Template" for a placeholder letter.
  - Sources: [Prototypo API](https://doc.prototypo.io/) (not independently checked); [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked); [RoboFont, Space Center](https://robofont.com/documentation/reference/workspace/space-center/) (not independently checked).
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish: punto de partida**. Tipografía base con la que empiezas. La copias y la cambias entera sin tocar la original.
  - Not this: No es una plantilla que haya que rellenar ni una fuente terminada.
  - Avoid: plantilla («plantilla»: in type it is a layout model for typesetting; FundéuRAE also describes it as a structure with gaps to fill); preset; semilla; molde.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/plantilla); [FundéuRAE](https://www.fundeu.es/consulta/skin/) (not independently checked).
  - Confidence: medium. Citation check: 1 confirmed; 1 not independently checked.
- **Today:** «puntos de partida» 1 on screen, 0 for agents (`apps/web/src/components/LetteringInspector.tsx:133`); «punto de partida» 1 on screen, 1 for agents (`packages/lettering/src/liquid/style.ts:63`); «partir de» 5 on screen, 0 for agents (`apps/web/src/components/LetteringInspector.tsx:132`).
- **Pair:** Opposite choices: English says Template and forbids "starting point" as a name (it is a point of a contour); Spanish says «punto de partida» and forbids «plantilla» (a layout with gaps to fill).
- **Contested:** Each word is taken in its own language, so the asymmetry may be right. Neither is on screen as the name of the object today: the gallery asks «¿De qué parte tu tipografía?», and «Puntos de partida» names the presets of the liquid species.
  - Template / «Punto de partida»: Each study: English medium-high, Spanish medium with no source for the positive term.
  - Avoid the noun: "Start from…" / «¿De qué parte tu tipografía?»: Works in both; the English study recommends the heading, the product has the Spanish one.
- **Proposals:** P154, P167, P172.

### preset

A saved set of values applied in one step to something that exists. **contested**, English study only. Where: Liquid species.

- **English: Preset**. A preset is a group of settings applied in one step.
  - Not this: a master, or the letter shown behind the drawing.
  - Avoid: "Starting point" as an object's name (starting point is natural prose, but in a font editor it is a term: the point where a contour begins); Base; Seed (random seed); Theme; "Template" for a placeholder letter.
  - Sources: [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked).
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish:** no term. No entry in the Spanish study.
- **Today:** «partir de» 5 on screen, 0 for agents (`apps/web/src/components/LetteringInspector.tsx:132`); «puntos de partida» 1 on screen, 0 for agents (`apps/web/src/components/LetteringInspector.tsx:133`).
- **Pair:** Cannot be checked: the Spanish study forbids «preset» for a starting point and proposes no word for this.
- **Contested:** One study only.
  - Preset; Spanish open: English medium-high (Illustrator help lists templates and presets apart).
- **Proposals:** P154.

### blank-typeface

Starting without any letter. **agreed**, both studies. Where: New-typeface gallery.

- **English: Blank typeface**. 
  - Not this: the file; the preview.
  - Avoid: "Canvas" for the frame or for the start ("canvas size" for the frame is usual in bitmap editors (`recalled`) and would keep one word for two things); "Empty canvas" for a typeface; Stage; Page.
  - Sources: [Blank](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked. The study has no separate definition for this term.
- **Spanish: desde cero**. Empiezas sin letras y las dibujas tú. Mientras tanto ves letras provisionales.
  - Not this: No es el punto de partida más sencillo: es el que pide más trabajo.
  - Avoid: lienzo vacío («Lienzo vacío», «lienzo en blanco»: a good image, but it gives «lienzo» a second meaning); en blanco («En blanco»: usual for documents; in type the blank is also the space inside and between letters); vacío; nuevo.
  - Sources: No primary source; reason for the recommendation: it is the ordinary Spanish expression, and the dialog already uses it as the heading of that section.
  - Confidence: medium. Citation check: no source with a link to check.
- **Today:** «lienzo vacío» 1 on screen, 1 for agents (`packages/lettering/src/starts.ts:36`); «desde cero» 1 on screen, 0 for agents (`apps/web/src/components/Starts.tsx:11`).
- **Pair:** Same choice; English names the thing, Spanish the way of starting. «Desde cero» is today also the heading of its section, so the card would repeat its heading.
- **Proposals:** P168.

### parameter

A value that shapes every letter of the typeface. **agreed**, both studies. Where: Parameters panel, messages, tools of the agents (propose_params).

- **English: Parameter**. A parameter is a number that shapes every letter of the typeface, such as stem thickness.
  - Not this: an axis; an adjustment to a single letter.
  - Avoid: Knob (Knob reads as hardware, and Fontra uses it for the handle of a slider); "Control" and "Dial" in the interface; "Setting" for a design parameter; "adjustment" for a family-wide one.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Microsoft Style Guide, parameter](https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/p/parameter).
  - Confidence: high. Citation check: 3 confirmed.
- **Spanish: parámetro**. Parámetro: un valor del diseño que puedes cambiar, como el contraste.
  - Not this: Un parámetro no es un eje: los ejes viajan con la fuente; los parámetros solo existen aquí.
  - Avoid: perilla («perilla»: for the dictionary a control in much of Latin America but not in Spain, where it is first a small beard. It also names a physical part, not a value); potenciómetro («potenciómetro»: Korg in Spanish; hardware); mando; knob; ADN (for one value).
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Gràffica](https://graffica.info/nueva-version-prototypo/); [ByFanzine](https://www.byfanzine.com/prototypo/); 6 more in the JSON.
  - Confidence: high. Citation check: 8 confirmed; 1 confirmed at this address. Count: 5 for, 0 rivals (unchanged). The Ares link was wrong and is replaced by his other text, where the word is.
- **Today:** «perillas» 40 on screen, 19 for agents (`apps/web/src/lib/drawing.ts:139`); «parámetro» 3 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:191`); «ajuste» 6 on screen, 0 for agents (`apps/web/src/components/Inspector.tsx:134`).
- **Pair:** Same thing. Spanish allows «control» for the slider or button; English forbids "Control" and says Slider.
- **Proposals:** P044, P178.

### adjustment

What one letter adds on top of the parameters. **agreed**, both studies. Where: Letter group, glyph list, spacing mode.

- **English: Adjustment**. 
  - Not this: an axis; an adjustment to a single letter.
  - Avoid: Knob (Knob reads as hardware, and Fontra uses it for the handle of a slider); "Control" and "Dial" in the interface; "Setting" for a design parameter; "adjustment" for a family-wide one.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Microsoft Style Guide, slider](https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/s/slider); 3 more in the JSON.
  - Confidence: high. Citation check: 6 confirmed. The study has no separate definition for this term. The sources are those of a shared entry; none names this term in its quotation.
- **Spanish: ajuste**. Ajuste: lo que una letra se aparta de los parámetros de la familia.
  - Not this: Un parámetro no es un eje: los ejes viajan con la fuente; los parámetros solo existen aquí.
  - Avoid: perilla («perilla»: for the dictionary a control in much of Latin America but not in Spain, where it is first a small beard. It also names a physical part, not a value); potenciómetro («potenciómetro»: Korg in Spanish; hardware); mando; knob; ADN (for one value).
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Gràffica](https://graffica.info/nueva-version-prototypo/); [ByFanzine](https://www.byfanzine.com/prototypo/); 6 more in the JSON.
  - Confidence: high. Citation check: 8 confirmed; 1 confirmed at this address. Count: 5 for, 0 rivals (unchanged). The Ares link was wrong and is replaced by his other text, where the word is.
- **Today:** «ajuste» 6 on screen, 0 for agents (`apps/web/src/components/Inspector.tsx:134`); «ajustes» 10 on screen, 2 for agents (`apps/web/src/components/GlyphRail.tsx:37`).
- **Pair:** Same thing.
- **Proposals:** P044, P082, P083, P084, P085.

### axis-position

The place on the axis being looked at. **agreed**, both studies. Where: Top bar, tester, letter editor.

- **English: Weight 400** (short: position). Where you are on the axes right now. Moving it changes what you see, not the design.
  - Not this: an instance, which is saved and named; a master, which is drawn; stem thickness, which changes the drawing.
  - Avoid: Value wght; "wght" alone; Interpolation; "Instance" for an unnamed position.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked); [Google Fonts Knowledge, Instance](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/instance/content.md) (not independently checked); [Fontra, designspace panel](https://docs.fontra.xyz/reference/editor-view/panels/designspace) (not independently checked); 3 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: posición en el eje** (short: Peso, with its number). El punto del eje que estás viendo: por ejemplo, peso 400. Si coincide con una instancia, aparece su nombre; si no, es un estilo intermedio.
  - Not this: No es el grosor del asta en unidades ni crea una instancia.
  - Avoid: valor wght («Valor wght»: the four-letter tag is for code and files; keep it in the hint); Weight («Weight (wght)»: English in a Spanish screen); ubicación; coordenada (in labels).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font) (not independently checked); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes) (not independently checked); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «peso» 33 on screen, 15 for agents (`apps/web/src/modes/Tester.tsx:297`); «interpolada» 1 on screen, 0 for agents (`apps/web/src/components/TopBar.tsx:179`).
- **Pair:** Same thing, and both label the control with the axis name. When the place has no name, English accepts "Interpolated" or "Custom position"; Spanish prefers «Entre instancias» to «Interpolada».
- **Proposals:** P008, P016, P017, P090.

### intended-use

The switch text / display / experimental, which sets how strict the checks are. **agreed**, both studies. Where: Metadata, gallery sections.

- **English: Intended use** (short: Text, Display, Experimental). Intended use tells the lab how strictly to check legibility and coverage.
  - Not this: a classification (sans, serif); an optical size axis.
  - Avoid: "Purpose" for both fields; "Reading" as an option (say Text); Intent; Genre; Category; Purpose.
  - Sources: [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/) (not independently checked); [Google Fonts Knowledge, Display](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/display/content.md) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: uso** (short: Texto, Titulares, Experimental). Uso: dónde va a trabajar la tipografía. Decide con qué exigencia se comprueba.
  - Not this: El uso no es el género de la letra (con serifa, sin serifa) ni su estilo.
  - Avoid: Para qué es (for the free text); intención; propósito; función («función»: Ares; taken here by the OpenType functions); display («display»: Words of Type gives it in brackets after «titulares»; not needed).
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/bitstream/handle/10915/199271/Documento_completo.pdf-PDFA-6.pdf?sequence=1) (not independently checked); [Letrástica](https://www.letrastica.com/es/glosario-typecooker) (not independently checked); [Alberto Valencia Ortega](https://revista925taxco.fad.unam.mx/index.php/2020/11/04/apuntes-sobre-seleccion-tipografica/); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «para qué es» 4 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:263`).
- **Pair:** Same thing, same three values.
- **Proposals:** P053, P054, P171.

### brief

What the designer is after, in words, for the agents. **agreed**, both studies. Where: New-typeface gallery, tools of the agents (set_brief).

- **English: Brief**. The brief tells the agents, in your words, what you are after.
  - Not this: a classification (sans, serif); an optical size axis.
  - Avoid: "Purpose" for both fields; "Reading" as an option (say Text); Intent; Genre; Category; Purpose.
  - Sources: [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/) (not independently checked); [Google Fonts Knowledge, Display](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/display/content.md) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: descripción del encargo**. Descripción del encargo: lo que buscas, contado con tus palabras; la leen los agentes.
  - Not this: El uso no es el género de la letra (con serifa, sin serifa) ni su estilo.
  - Avoid: Para qué es (for the free text); intención; propósito; función («función»: Ares; taken here by the OpenType functions); display («display»: Words of Type gives it in brackets after «titulares»; not needed).
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/bitstream/handle/10915/199271/Documento_completo.pdf-PDFA-6.pdf?sequence=1) (not independently checked); [Letrástica](https://www.letrastica.com/es/glosario-typecooker) (not independently checked); [Alberto Valencia Ortega](https://revista925taxco.fad.unam.mx/index.php/2020/11/04/apuntes-sobre-seleccion-tipografica/); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Today:** «para qué es» 4 on screen, 1 for agents (`apps/web/src/components/Inspector.tsx:263`).
- **Pair:** Same field. «Encargo» also names, today, the characters of a piece nobody has drawn («Encargos»), a clash the Spanish study does not mention.
- **Proposals:** P153, P170.

### seed

The number behind a random result. **agreed**, both studies. Where: Skins, pieces, Criadero, variations.

- **English: Seed**. The seed is the number that lets you get the same result back.
  - Not this: a change of parameters; the next generation, which descends from chosen parents.
  - Avoid: a bare number as a button; Reroll (reroll (Material Creator) is alive among game and AI users and opaque to others); Another; New seed; "New draw" mixed; Regenerate (suggests AI).
  - Sources: [Astute Graphics, Randomize](https://docs.astutegraphics.com/action-tags/randomize) (not independently checked); [Gwyddion, synthetic surfaces](https://www.gwyddion.net/documentation/user-guide-en/synthetic.html) (not independently checked); [Blender manual, Random Value](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/utilities/random_value.html) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 3 not independently checked.
- **Spanish: semilla**. Número del que sale un resultado al azar. Con la misma semilla y los mismos valores, sale lo mismo.
  - Not this: No es el punto de partida de la tipografía.
  - Avoid: seed; número (alone); código.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/firefly/web/work-with-audio-and-video/work-with-video/about-generate-video.html) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/semilla) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «semilla» 25 on screen, 11 for agents (`apps/web/src/components/LetteringInspector.tsx:38`).
- **Pair:** Same thing; both forbid a bare number.
- **Proposals:** P115, P144, P145.

### randomize

Asking for another random result. **contested**, both studies. Where: Skins, variations, Criadero, a letter of a piece, adhesion text.

- **English: Randomize** (short: More variants). Randomize draws the same design again with different chance details.
  - Not this: a change of parameters; the next generation, which descends from chosen parents.
  - Avoid: a bare number as a button; Reroll (reroll (Material Creator) is alive among game and AI users and opaque to others); Another; New seed; "New draw" mixed; Regenerate (suggests AI).
  - Sources: [Astute Graphics, Randomize](https://docs.astutegraphics.com/action-tags/randomize) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: otra variante** (short: Otra variante). Vuelve a generar con otra semilla y deja igual todo lo demás.
  - Not this: No guarda una versión ni cambia los parámetros que has fijado.
  - Avoid: nueva tirada («nueva tirada»: in printing a tirada is the number of copies of an edition, the first thing a person of this trade will think of); reroll; otra versión («otra versión»: «versión» is a saved state in this product); regenerar; relanzar.
  - Sources: [Diccionario de la lengua española](https://dle.rae.es/tirada) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po).
  - Confidence: low. Citation check: 1 confirmed; 1 not independently checked.
- **Today:** «nueva tirada» 6 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:78`); «otra versión» 4 on screen, 1 for agents (`apps/web/src/components/CommandPalette.tsx:79`); «otra» 36 on screen, 9 for agents (`apps/web/src/components/LetteringInspector.tsx:38`); «otra semilla» 10 on screen, 4 for agents (`apps/web/src/components/LetteringInspector.tsx:38`); «nueva semilla» 3 on screen, 2 for agents (`apps/web/src/modes/Lettering.tsx:156`); «nueva camada» 5 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:81`).
- **Pair:** Different grammar: English names the action, Spanish the result. English also uses "More variants" where a grid is refilled; Spanish «otra camada» there.
- **Contested:** Both drop the current wordings. The Spanish label is low confidence with no source, and «Otra variante» does not fit where one letter or one skin is redrawn in place.
  - Randomize / «Otra variante»: English medium-high (Astute Graphics); Spanish 73, low.
  - Randomize / «Al azar»: FontForge translates "Randomize" so; the Spanish study accepts it as a complement («Otra al azar»).
- **Proposals:** P111, P115, P152.

### snapshot

A temporary copy kept to compare with. **agreed**, both studies. Where: Tester, palette.

- **English: Snapshot** (short: Compare). A snapshot keeps how the design looks now, so you can compare it later. It does not save or change your typeface.
  - Not this: a revision; the reference of the notices.
  - Avoid: "A/B" as the only label ("A/B" does not say which side is which); Version; Checkpoint; Capture; Screenshot.
  - Sources: [darktable manual, snapshots](https://docs.darktable.org/usermanual/5.8/en/module-reference/utility-modules/darkroom/snapshots/) (not independently checked); [Photoshop help, undo and history](https://helpx.adobe.com/in_hi/photoshop/using/undo-history.html) (not independently checked); [Compare](https://handbook.glyphsapp.com/single-page/) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 1 confirmed; 4 not independently checked.
- **Spanish: instantánea; comparar** (short: Instantánea, Comparar). Instantánea: copia temporal de cómo está ahora la tipografía, para ponerla al lado de lo que hagas después.
  - Not this: No es una versión guardada: no entra en el historial y puede perderse.
  - Avoid: snapshot; captura («captura»: suggests an image of the screen); foto; copia; versión (for this).
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/photoshop/web/edit-images/retouch/access-history-panel.html) (not independently checked); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/360038006754) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «instantánea» 7 on screen, 0 for agents (`apps/web/src/lib/store.ts:312`); «a/b» 4 on screen, 0 for agents (`apps/web/src/modes/Tester.tsx:272`); «recuperar» 8 on screen, 1 for agents (`apps/web/src/components/Trash.tsx:192`).
- **Pair:** Same thing.
- **Proposals:** P105, P106.

### revert-to-saved

Going back to the last saved state. **agreed**, both studies. Where: Every parameter row, save banner.

- **English: Revert to saved**. Revert puts back what you last saved.
  - Not this: Undo, which goes one step back; Restore, which brings back an older revision.
  - Avoid: "Reset" for the saved state; "Revert" for the default; Clear; "Restore" for either.
  - Sources: [GIMP manual, Revert](https://docs.gimp.org/3.2/en/gimp-file-revert.html) (not independently checked); [Photoshop help, undo and history](https://helpx.adobe.com/in_hi/photoshop/using/undo-history.html) (not independently checked); [Apple, past versions of documents](https://support.apple.com/guide/mac-help/view-and-restore-past-versions-of-documents-mh40710/mac) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: volver a lo guardado**. Descarta los cambios que no has guardado y recupera el último estado guardado.
  - Not this: No es deshacer un paso ni poner el valor de fábrica.
  - Avoid: restablecer (for this); revertir («Revertir»: FontForge and Photoshop on the web. Correct, more technical; in Photoshop on the web it goes to any chosen state); resetear; recargar.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html); [Apple](https://help.apple.com/pages/mac/7.2/es.lproj/tan7f1de6ec5.html) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: high. Citation check: 1 confirmed; 2 not independently checked.
- **Today:** «restablecer» 13 on screen, 8 for agents (`apps/web/src/components/Chrome.tsx:80`); «volver a lo último guardado» 2 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:43`); «valor guardado» 1 on screen, 0 for agents (`apps/web/src/components/Inspector.tsx:335`).
- **Pair:** Same thing.
- **Proposals:** P056.

### reset-to-default

Going back to the original value. **agreed**, both studies. Where: Skins, pieces.

- **English: Reset to default**. Reset puts back the value the parameter had before anybody touched it.
  - Not this: Undo, which goes one step back; Restore, which brings back an older revision.
  - Avoid: "Reset" for the saved state; "Revert" for the default; Clear; "Restore" for either.
  - Sources: [Reset](https://docs.fontra.xyz/reference/editor-view/panels/designspace) (not independently checked); [Reset](https://help.figma.com/hc/en-us/articles/360039150733-Apply-changes-to-instances) (not independently checked); [Reset](https://handbook.glyphsapp.com/single-page/) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: restablecer**. Devuelve un valor al que tenía de origen.
  - Not this: No recupera lo último guardado.
  - Avoid: resetear; reset; reiniciar; limpiar.
  - Sources: [Microsoft help in Spanish](https://support.microsoft.com/es-es/office/foundations-experiences/customize-the-ribbon-in-office) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Today:** «restablecer» 13 on screen, 8 for agents (`apps/web/src/components/Chrome.tsx:80`).
- **Pair:** Same thing; both reserve the verb for where a default exists.
- **Proposals:** P057.

### explore-mode

The mode with a grid of random changes. **contested**, English study only. Where: Mode bar, palette.

- **English: Explore** (short: variants). See your typeface with its parameters changed at random, and apply the one you like.
  - Not this: variation along the axes of a variable font.
  - Avoid: Variations; Alternates; Instances; "Styles" for these items.
  - Sources: [FontLab 9, previewing interpolation](https://help.fontlab.com/fontlab/9/articles/previewing-diagnosing-and-fixing-interpo/) (not independently checked); [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview) (not independently checked).
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish:** no term. No entry in the Spanish study.
- **Today:** «variaciones» 5 on screen, 1 for agents (`apps/web/src/lib/store.ts:15`).
- **Pair:** Cannot be checked: the Spanish study has no entry for the mode, and mentions «Variaciones» only as a name already taken.
- **Contested:** English: "Variations" means axis sliders in FontLab (high on the collision, medium on Explore, no source for it as a mode name). Spanish: no opinion. The map adds that the mode and the Criadero do one job (F11).
  - Explore; Spanish open: English study; the agent role is already Explorer / «Explorador».
  - Merge with the Criadero under one name: Map F11; then this label disappears.
  - Keep «Variaciones»: Not challenged by the Spanish study.
- **Proposals:** P006, P112.

### apply-accept

Making a result yours: apply a variant, skin or finish; accept a proposal. **contested**, Spanish study only. Where: Variations, skins, Criadero, proposals.

- **English:** no term. No entry in the English study.
- **Spanish: aplicar; aceptar** (short: Aplicar, Aceptar). Aplicar: cambia ya tu tipografía con lo que has elegido. Aceptar: das por buena una propuesta que esperaba tu decisión.
  - Not this: Ninguna de las dos exporta ni guarda una versión con nombre.
  - Avoid: adoptar («adoptar», «conservar», «poner»: friendly, but each new verb makes the user ask whether something else happens); poner; usar; confirmar.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/stroke-object.html) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «aplicar» 12 on screen, 3 for agents (`apps/web/src/modes/Criadero.tsx:275`); «aceptar» 8 on screen, 0 for agents (`apps/web/src/App.tsx:92`); «poner» 1 on screen, 0 for agents (`apps/web/src/components/SkinSection.tsx:53`); «adoptar» 1 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:152`); «conservar» 6 on screen, 3 for agents (`apps/web/src/modes/glyph/Tools.tsx:70`); «vestir con» 1 on screen, 0 for agents (`apps/web/src/components/CommandPalette.tsx:77`).
- **Pair:** Partly checkable: English has "Accept, Reject" for proposals; it has no entry on applying.
- **Contested:** One study only for the pair of verbs; the Spanish count (1) is for «aceptar» alone.
  - «Aplicar» and «Aceptar»: Spanish 86, medium. English for the first verb is open; Accept is in the English entry on proposals.
  - Keep «Poner» / «Quitar» for the skin: Friendly pair that fits the image of a skin; a third verb for the same act.
- **Proposals:** P116.

## Verification

### checks

The automatic tests of the design and of the files. **agreed**, both studies. Where: Export mode, palette, tools of the agents (run_checks, run_qa).

- **English: Checks** (short: Design checks, Outline checks, File checks). Automatic tests that look for technical faults in the font files.
  - Not this: an opinion about the design; the tester.
  - Avoid: "Tests" next to "Tester"; Review (people do that); "Validate" as the general word; Quality control; Audit; Validation; Test; "Proof" for a list of remarks.
  - Sources: [Font Bakery](https://github.com/fonttools/fontbakery/blob/main/README.md); [OpenType Sanitizer](https://github.com/khaledhosny/ots/blob/main/README.md); [Google Fonts guide, QA](https://googlefonts.github.io/gf-guide/qa.html); 4 more in the JSON.
  - Confidence: high. Citation check: 3 confirmed; 4 not independently checked.
- **Spanish: comprobaciones** (short: Comprobaciones del archivo). Pruebas automáticas que avisan de errores del archivo y de puntos dudosos del dibujo.
  - Not this: No es una opinión sobre la calidad del diseño.
  - Avoid: QA; tests; validación («validación»: FontForge; suggests an official pass); controles (which are also knobs).
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Tortilla Studio](https://tortilla.studio/es/services/mastering/) (not independently checked); 3 more in the JSON.
  - Confidence: medium. Citation check: 1 confirmed; 5 not independently checked.
- **Today:** «revisión» 6 on screen, 1 for agents (`apps/web/src/components/Review.tsx:110`); «control de calidad» 1 on screen, 0 for agents (`apps/web/src/modes/Release.tsx:141`); «qa» 12 on screen, 5 for agents (`apps/web/src/components/AgentPanel.tsx:20`).
- **Pair:** Same thing. English splits it in three (design, outline, file); Spanish in two (all, and those of the file) and calls remarks on a drawing «avisos del dibujo». Spanish evidence is thin: 1 for, 5 for four rival words.
- **Proposals:** P125, P126, P165.

### severity-scale

The four levels in which checks report. **contested**, both studies. Where: Export mode.

- **English: Blocks export; Worth a look; For your information; OK**. 
  - Not this: checks do not say whether the design is good; proofs do not say what is wrong.
  - Avoid: Quality control; Audit; Validation; Test; "Proof" for a list of remarks.
  - Sources: [Google Fonts guide, QA](https://googlefonts.github.io/gf-guide/qa.html) (not independently checked); [Font Bakery, usage](https://fontbakery.readthedocs.io/en/latest/user/USAGE.html) (not independently checked); [FontLab 9, Font Audit](https://help.fontlab.com/fontlab/9/articles/font-audit/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked. The study has no separate definition for this term. The sources are those of a shared entry; none names this term in its quotation.
- **Spanish: error / advertencia / información** (short: Errores, Advertencias, Información, Correcto). Mensaje que señala algo del dibujo o del archivo. Error: impide exportar bien. Advertencia: conviene mirarlo. Información: solo para que lo sepas.
  - Not this: No es una orden: puedes dejarlo como está si es lo que quieres, salvo los errores del archivo.
  - Avoid: observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message); hallazgo («hallazgo»: Patens, for each result of its audit. Precise and somewhat clinical); alerta; FAIL; WARN; notificación («notificación»: suggests a message from the system or from someone).
  - Sources: [Patens](https://patens.design/es/audit) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/aviso) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «impide publicar» 1 on screen, 0 for agents (`apps/web/src/components/Review.tsx:113`); «conviene revisar» 1 on screen, 0 for agents (`apps/web/src/components/Review.tsx:115`); «para saber» 1 on screen, 0 for agents (`apps/web/src/components/Review.tsx:118`); «en orden» 1 on screen, 0 for agents (`apps/web/src/components/Review.tsx:119`); «fail» 1 on screen, 3 for agents (`packages/engine/src/styles/organic/presets.ts:71`); «warn» 4 on screen, 0 for agents (`apps/web/src/lib/api.ts:56`).
- **Pair:** Same four levels, different register: English says what to do, Spanish names the severity.
- **Contested:** Opposite styles. The English phrases are close to the Spanish ones on screen today, which the Spanish study replaces.
  - Blocks export… / «Impide exportar», «Conviene revisar»…: English medium-high, own wording; Spanish: today's phrases, with the verb changed.
  - Error, Warning… / «Errores», «Advertencias»…: Spanish 80, medium (FontForge for «Advertencia»); English gives Fail, Warning, Info, Pass as the names of the levels.
- **Proposals:** P127.

### outline-checks

Remarks on the points and curves of a drawn letter. **agreed**, both studies. Where: Letter group, letter editor.

- **English: Outline checks**. Automatic remarks about the points and curves of this letter. You decide which matter.
  - Not this: a proof, which is text set to be looked at; errors that stop the export.
  - Avoid: Proof; Lint; Observations; To review; Errors.
  - Sources: [FontLab 9, Font Audit](https://help.fontlab.com/fontlab/9/articles/font-audit/); [FontForge, Find Problems](https://fontforge.org/docs/ui/dialogs/problems.html) (not independently checked).
  - Confidence: medium-high. Citation check: 1 confirmed; 1 not independently checked.
- **Spanish: avisos del dibujo** (short: aviso). Mensaje que señala algo del dibujo o del archivo. Error: impide exportar bien. Advertencia: conviene mirarlo. Información: solo para que lo sepas.
  - Not this: No es una orden: puedes dejarlo como está si es lo que quieres, salvo los errores del archivo.
  - Avoid: observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message); hallazgo («hallazgo»: Patens, for each result of its audit. Precise and somewhat clinical); alerta; FAIL; WARN; notificación («notificación»: suggests a message from the system or from someone).
  - Sources: [Patens](https://patens.design/es/audit) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/aviso) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «para revisar» 2 on screen, 0 for agents (`apps/web/src/components/DrawingNotes.tsx:19`); «observaciones» 2 on screen, 1 for agents (`apps/web/src/components/DrawingNotes.tsx:19`).
- **Pair:** English names the tests, Spanish the messages. The Spanish wording is in the confidence note of entry 80.
- **Proposals:** P086.

### notice

Each thing the program points out. **contested**, Spanish study only. Where: Glyph list, letter editor, export mode.

- **English:** no term. No entry in the English study.
- **Spanish: aviso**. Mensaje que señala algo del dibujo o del archivo. Error: impide exportar bien. Advertencia: conviene mirarlo. Información: solo para que lo sepas.
  - Not this: No es una orden: puedes dejarlo como está si es lo que quieres, salvo los errores del archivo.
  - Avoid: observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message); hallazgo («hallazgo»: Patens, for each result of its audit. Precise and somewhat clinical); alerta; FAIL; WARN; notificación («notificación»: suggests a message from the system or from someone).
  - Sources: [Patens](https://patens.design/es/audit) (not independently checked); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/aviso) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «aviso» 9 on screen, 0 for agents (`apps/web/src/components/FitnessPanel.tsx:10`); «avisos» 12 on screen, 0 for agents (`apps/web/src/components/Review.tsx:110`).
- **Pair:** No pair: the English study names the lists (checks, effects), not the single message, and forbids "Warning" for effects.
- **Contested:** One study only.
  - «Aviso»; English open: Spanish 80, medium, 0 sources for and 2 rivals.
- **Proposals:** P076, P086, P100.

### effects-of-change

What a change made worse or better against the comparison point. **agreed**, both studies. Where: Proposal cards, letter editor, export mode, tools of the agents (run_checks).

- **English: Effects of your changes** (short: Worse, Better). Shows what your changes improved and what they harmed. If something is deliberate, keep it and the notice goes away.
  - Not this: a check with a pass mark; an opinion on beauty.
  - Avoid: Judge; Verdict; Score; Regression ("regression" is what engineers call a thing that got worse); Warning; Ignore ("Ignore" would hide a decision that deserves a name); Dismiss.
  - Sources: No primary source found for a tool that reports both what improved and what got worse; reason for the recommendation: plain words for a mechanism that is this product's own; [Deliberate faults](https://help.fontlab.com/fontlab/9/articles/font-audit/) (not independently checked); [Deliberate faults](https://fontforge.org/docs/ui/dialogs/problems.html) (not independently checked).
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish: efecto del cambio: mejora / empeora** (short: Mejora, Empeora). Compara la tipografía antes y después de un cambio y dice qué letras se parecen más entre sí, qué ritmo se rompe y qué se corrige.
  - Not this: No es una nota de calidad ni un veredicto: compara formas, no gustos.
  - Avoid: juez («juez», «veredicto»: only in the code. On screen they would claim an authority that the designer has); veredicto; puntuación; nota; impacto («impacto»: management language).
  - Sources: No primary source; reason: none of the tools read compares two states of a design. «Mejora» and «empeora» are the plainest pair, and as verbs they agree with a subject: «Empeora: b y h se parecen más».
  - Confidence: low. Citation check: no source with a link to check.
- **Today:** «empeora» 5 on screen, 0 for agents (`apps/web/src/components/Judge.tsx:118`); «mejora» 3 on screen, 0 for agents (`apps/web/src/components/Judge.tsx:118`); «lo quiero así» 3 on screen, 2 for agents (`apps/web/src/components/Judge.tsx:79`).
- **Pair:** Same thing. Neither study found a source; both keep the judge out of the interface. «Lo quiero así» is kept; English says "Keep it this way".
- **Proposals:** P076, P129.

### comparison-point

The state the effects are measured against. **agreed**, both studies. Where: Export mode, palette.

- **English: Compared with…** (short: reference). The state your changes are compared with. Pin the current one to start comparing from here.
  - Not this: a snapshot, which is for looking; the last saved state.
  - Avoid: Baseline (baseline is the software-testing word and impossible here: it is the line letters sit on); Benchmark; "Since pinned" without its object; Lock (which keeps a trait fixed in the variants).
  - Sources: [Playwright, visual comparisons](https://playwright.dev/docs/test-snapshots); [Diffenator](https://github.com/googlefonts/diffenator3/blob/main/README.md) (not independently checked); 2 more in the JSON.
  - Confidence: high. Citation check: 2 confirmed; 3 not independently checked.
- **Spanish: comparar con: cuando la abriste / el punto marcado** (short: Comparar con). Estado de la tipografía con el que se comparan tus cambios para decir qué mejora y qué empeora.
  - Not this: No es una versión guardada ni una instantánea para mirar.
  - Avoid: línea base (for this); fijar (for this); checkpoint; referencia (for this).
  - Sources: [Apple](https://help.apple.com/pages/mac/7.2/es.lproj/tan7f1de6ec5.html) (not independently checked); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/360038006754) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html) (not independently checked).
  - Confidence: low. Citation check: sources not independently checked.
- **Today:** «desde que la abriste» 2 on screen, 0 for agents (`apps/web/src/lib/judge.ts:203`); «desde lo fijado» 1 on screen, 0 for agents (`apps/web/src/lib/judge.ts:203`); «fijar ahora» 2 on screen, 0 for agents (`apps/web/src/components/CommandPalette.tsx:65`); «soltar» 1 on screen, 0 for agents (`apps/web/src/components/Judge.tsx:51`).
- **Pair:** Same thing; both forbid baseline / «línea base». English uses "reference" in text and "Pin"; Spanish forbids «referencia» here (it is the letter behind the drawing) and «fijar» (it locks traits in the Criadero).
- **Proposals:** P105, P117, P128, P131.

## Lettering

### lettering

The workspace for words drawn once, as a picture. **contested**, both studies. Where: Top bar, inspector, tools of the agents (compose_lettering).

- **English: Lettering**. Lettering is a drawing of one word or phrase, made for one use. A typeface is a set of letters that work in any order.
  - Not this: typography, typesetting, or handwriting.
  - Avoid: Composition (Composition in type means setting text, the opposite activity (`recalled`), and in design software it suggests layout); "Typography" for either workspace; Logo; Artwork; "a lettering" as a countable noun; hand lettering.
  - Sources: [Google Fonts Knowledge, Lettering](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/lettering/content.md); [Type Network, Lettering is not type](https://typenetwork.com/articles/lettering-is-not-type); [Smashing Magazine, type and lettering](https://www.smashingmagazine.com/2013/01/understanding-difference-between-type-and-lettering/); 1 more in the JSON.
  - Confidence: high. Citation check: 4 confirmed.
- **Spanish: Lettering** (short: Lettering). Palabra o frase dibujada como una pieza única para un uso concreto: un logotipo, un título, un cartel.
  - Not this: No es una fuente: no puedes escribir otros textos con ella. Tampoco es componer un texto.
  - Avoid: Composición («Composición»: in type it is typesetting, the opposite of drawing the letters); rótulo («Rótulo»: the sign itself. The UAEM thesis (Mexico) says every rótulo is lettering, but not the reverse); logotipo (as the general name); letrismo; rotulado («rotulado», «letrismo»: Espinoza (Argentina) rejects the first and proposes the second, which did not spread in the sources opened).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/lettering); [Iván Castro in Gràffica](https://graffica.info/revista-graffica-11-ivan-castro/); [Manuel Sesma](https://www.pixartprinting.es/blog/el-retorno-del-lettering/); 12 more in the JSON.
  - Confidence: high. Citation check: 15 confirmed. Count: 8 for, 5 rivals (unchanged). Vega never says «lettering», so he cannot equate it with «rotulación»; Castro, Sesma and Museo ABC do. Mexico and Colombia rest on one page each. Cátedra González, counted for Lettering, defines it as «una composición».
- **Today:** «composición» 9 on screen, 1 for agents (`apps/web/src/lib/store.ts:17`); «lettering» 15 on screen, 11 for agents (`apps/web/src/components/LetteringInspector.tsx:35`).
- **Pair:** Same thing. English has one word; Spanish has two with different reach by country.
- **Contested:** Both studies recommend Lettering and reject Composition / «Composición». The Spanish study calls «Rotulación» "a sensible choice", equal for Spain only; the owner finds it sensible. See the section on this name.
  - Lettering / «Lettering»: English high (4, 0 rivals); Spanish 62, high (8 for, 5 rival).
  - Lettering / «Rotulación»: Equated with lettering by Castro, Sesma and Museo ABC in Spain (Vega says only «rotulación»); sign painting in Mexico and Colombia; "putting signs" in the dictionary.
  - Composition / «Composición»: Today's name; in type it means typesetting (Pepe); Cátedra González, though, defines lettering itself as «una composición».
- **Proposals:** P007, P135.

### piece

One work of lettering. **agreed**, both studies. Where: Lettering workspace, Criadero, fitness dialog.

- **English: Piece** (short: lettering piece). 
  - Not this: typography, typesetting, or handwriting.
  - Avoid: Composition (Composition in type means setting text, the opposite activity (`recalled`), and in design software it suggests layout); "Typography" for either workspace; Logo; Artwork; "a lettering" as a countable noun; hand lettering; "Lettering" for a single work.
  - Sources: [Google Fonts Knowledge, Lettering](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/lettering/content.md); [Type Network, Lettering is not type](https://typenetwork.com/articles/lettering-is-not-type); [Smashing Magazine, type and lettering](https://www.smashingmagazine.com/2013/01/understanding-difference-between-type-and-lettering/); 3 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed; 1 not independently checked. The study has no separate definition for this term.
- **Spanish: pieza de lettering** (short: pieza). Palabra o frase dibujada como una pieza única para un uso concreto: un logotipo, un título, un cartel.
  - Not this: No es una fuente: no puedes escribir otros textos con ella. Tampoco es componer un texto.
  - Avoid: Composición («Composición»: in type it is typesetting, the opposite of drawing the letters); rótulo («Rótulo»: the sign itself. The UAEM thesis (Mexico) says every rótulo is lettering, but not the reverse); logotipo (as the general name); letrismo; rotulado («rotulado», «letrismo»: Espinoza (Argentina) rejects the first and proposes the second, which did not spread in the sources opened).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/lettering); [Iván Castro in Gràffica](https://graffica.info/revista-graffica-11-ivan-castro/); [Manuel Sesma](https://www.pixartprinting.es/blog/el-retorno-del-lettering/); 12 more in the JSON.
  - Confidence: high. Citation check: 15 confirmed. Count: 8 for, 5 rivals (unchanged). Vega never says «lettering», so he cannot equate it with «rotulación»; Castro, Sesma and Museo ABC do. Mexico and Colombia rest on one page each. Cátedra González, counted for Lettering, defines it as «una composición».
- **Today:** «pieza» 35 on screen, 6 for agents (`apps/web/src/modes/Lettering.tsx:69`); «piezas» 13 on screen, 3 for agents (`apps/web/src/components/Complete.tsx:43`); «composición» 9 on screen, 1 for agents (`apps/web/src/lib/store.ts:17`).
- **Pair:** Same thing. Neither may be said of a typeface, as the Criadero does today.
- **Proposals:** P121, P135, P139, P140, P141, P157.

### stroke-thickness-piece

How thick the main strokes of a piece are, relative to its size. **agreed**, both studies. Where: Lettering inspector.

- **English: Stroke thickness**. How thick the main strokes of this piece are, relative to its size.
  - Not this: the stem thickness of a typeface, which is in font units and belongs to a master; a weight, since a piece has no Light or Bold.
  - Avoid: Weight; Stroke weight (stroke weight (Figma) is the usual word in drawing software and would bring "weight" back); Boldness.
  - Sources: [Prototypo API](https://doc.prototypo.io/); [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Figma, stroke properties](https://help.figma.com/hc/en-us/articles/360049283914-Apply-and-adjust-stroke-properties); 1 more in the JSON.
  - Confidence: medium-high. Citation check: 4 confirmed.
- **Spanish: grosor del trazo** (short: Grosor). Lo gruesa que es la línea con que se dibujan las letras de la pieza.
  - Not this: No es un estilo de la familia ni la posición en el eje de peso.
  - Avoid: peso (for a piece); ancho del trazo («ancho del trazo»: FontForge and BirdFont, for "Stroke width"; «ancho» already names the width of the letter); espesor.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/stroke-object.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/contraste); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 5 more in the JSON.
  - Confidence: high. Citation check: 8 confirmed.
- **Today:** «peso» 33 on screen, 15 for agents (`apps/web/src/modes/Tester.tsx:297`).
- **Pair:** Same thing.
- **Proposals:** P146.

### finish

How the surface of a piece is rendered. **agreed**, both studies. Where: Lettering bar and inspector, export of a piece.

- **English: Finish** (short: Solid, Engraved, Silver, Chrome, Liquid chrome). How the surface of the lettering is rendered.
  - Not this: a skin (which changes letter shapes in a typeface); a terminal.
  - Avoid: Material (material (Illustrator, Apple Motion) is the main rival in 3D tools); Effect; Texture; Skin; Style; Mono (reads as monospaced or monoline).
  - Sources: [Apple Motion, 3D text finish controls](https://support.apple.com/guide/motion/3d-text-finish-controls-motnfefe3aca/mac) (not independently checked); [Autodesk Fusion, materials and appearances](https://help.autodesk.com/cloudhelp/ENU/Fusion-Render/files/RND-MATS-APPEARANCES.htm) (not independently checked); [Illustrator, 3D and Materials panel options](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html) (not independently checked); 1 more in the JSON.
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish: acabado** (short: acabado). Aspecto de la superficie de la pieza: plano, grabado, plata, cromo.
  - Not this: No cambia la forma de las letras.
  - Avoid: efecto («efecto»: common in general design programs; sounds like an add-on (`recalled`)); textura; material; finish.
  - Sources: [Autodesk Revit help in Spanish](https://help.autodesk.com/cloudhelp/2026/ESP/Revit-GetStarted/files/GUID-2023B571-DA46-4A37-A566-48A40BB185E4.htm).
  - Confidence: medium. Citation check: 1 confirmed.
- **Today:** «acabado» 8 on screen, 3 for agents (`apps/web/src/modes/Lettering.tsx:147`); «mono» 3 on screen, 2 for agents (`packages/lettering/src/finishes.ts:18`); «grabado» 5 on screen, 3 for agents (`packages/engine/src/params.ts:107`).
- **Pair:** Same thing. English renames the option «Mono» to Solid; the Spanish study says «plano» for it in its definition, without a separate recommendation.
- **Proposals:** P037, P142, P143, P151, P156.

## Product names

### parameters-panel

The panel with every family-wide parameter, and today also the master picker, the skins, the letter's adjustments, kerning and the metadata. **contested**, both studies. Where: Right panel of every typeface mode, palette.

- **English: Parameters** (short: Design parameters). The controls that shape every letter at once: stem thickness, contrast, proportions, terminals.
  - Not this: font info (names, version, metrics); design axes; edits to one glyph.
  - Avoid: "DNA" as a label (DNA is alive as a metaphor but points elsewhere); Font info; Settings; Axes; "Knobs" in the interface (fine in internal documents).
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Metafont, on Wikipedia](https://en.wikipedia.org/wiki/Metafont); 2 more in the JSON.
  - Confidence: high. Citation check: 5 confirmed. One table row, DNAFonts, is worded more strongly than its page: the settings panel "carries the type system" and the design axes sit beside the glyphs. "DNA" is there only the product name.
- **Spanish: Parámetros**. Los valores que definen toda la tipografía: proporciones, trazo, forma, terminales. Al mover uno cambian todas las letras.
  - Not this: No es el ajuste de una letra suelta.
  - Avoid: ADN (as the only label); rasgos («rasgos»: also a part of the letter. «carácter»: also a text unit. «propiedades»: usual for a selected object); carácter; propiedades; DNA.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); [Universitat Politècnica de València](https://riunet.upv.es/server/api/core/bitstreams/2d8b284d-ec49-41a7-bd41-abd67eb84e50/content); 6 more in the JSON.
  - Confidence: low (the study said medium). Citation check: 9 confirmed. Count: 3 for, 6 that use «ADN» as a metaphor (4 and 6 as counted). The Glyphs home page has no «parámetro». UPV and Ares use both words but are counted only for «parámetros»; Mazzitelli uses both and is counted only for «ADN». The study rated it medium.
- **Today:** «adn» 5 on screen, 0 for agents (`apps/web/src/components/CommandPalette.tsx:74`).
- **Pair:** Same choice in both languages.
- **Contested:** Both studies put Parameters / «Parámetros» on the label; the Spanish one adds that keeping «ADN» with a subtitle is defensible, the English one forbids "DNA" as a label. The owner likes the name. See the section on this name.
  - Parameters / «Parámetros»: English high; Spanish 3 sources (4 as counted), lowered to low.
  - Plain label, with ADN as subtitle or section name: Spanish 56: «Parámetros: el ADN de tu tipografía». English: understood in prose, not as a place to click.
  - DNA / «ADN»: Trade metaphor for shared traits: 6 Spanish sources for the word, none for controls.
- **Tooltip:** English: No fallback in the study's table; its definition reads: "The controls that shape every letter at once: stem thickness, contrast, proportions, terminals." Spanish: «Parámetros: el ADN de tu tipografía» (subtitle, entry 56).
- **Proposals:** P027, P071.

### skin

A removable treatment that dresses every letter and keeps the drawing under it. **product-name**, both studies. Where: Parameters panel, letter editor, palette, tools of the agents (set_skin).

- **English: Skin**. A look you put over your letters. Take it off and the letters are as you drew them.
  - Not this: a finish (which renders a lettering piece); a style of the family; an interface theme.
  - Avoid: Theme; Texture; Style; Effect; Finish; Filter ("filter" (FontLab, Glyphs) suggests a one-off operation).
  - Sources: [FontLab 8, build and assemble](https://help.fontlab.com/fontlab/8/whats-new/whats-new-05-build-assemble/) (not independently checked).
  - Confidence: medium-high. Citation check: sources not independently checked.
- **Spanish: piel**. Tratamiento que viste todas las letras de la tipografía sin cambiar su estructura. Se pone, se ajusta y se quita.
  - Not this: No es el tema claro u oscuro del programa ni un estilo de la familia.
  - Avoid: skin; tema («tema»: what FundéuRAE recommends for "skin" in software. Here it would mean the look of the program itself); plantilla («plantilla»: ruled out by the same page); máscara; apariencia.
  - Sources: [FundéuRAE](https://www.fundeu.es/consulta/skin/) (not independently checked); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256) (not independently checked).
  - Confidence: low. Citation check: sources not independently checked.
- **Today:** «piel» 39 on screen, 12 for agents (`apps/web/src/components/CommandPalette.tsx:77`).
- **Pair:** Same thing. Confidence is not: English medium-high with one precedent (FontLab's Skin Filter), Spanish low with none and «Tratamiento» as fallback.
- **Tooltip:** English: A look applied on top of your letters. Remove it at any time. Spanish: «Un tratamiento que viste todas las letras: hueso, espinas, cortes… No cambia los parámetros de debajo.»
- **Proposals:** P037.

### library

The set of skeletons a typeface is built on (sans, deco, elastic, fractura…); it decides which parameters exist. **product-name**, both studies. Where: Only in refusals today; not shown as a property of the typeface.

- **English: (hidden) Skeleton set**. The basic structure your letters are built on.
  - Not this: a collection of fonts or assets.
  - Avoid: "Library" in the interface; Font library; Collection; Construction ("Construction" is already a knob).
  - Sources: No primary source found for a set of parametric skeletons as a named object; reason for the recommendation: "skeleton" is verified above, and "library" means shared assets in design software; [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html).
  - Confidence: low. Citation check: 1 confirmed.
- **Spanish: sistema**. Manera de construir las letras: qué esqueleto usan y cómo se les da grosor. Decide qué parámetros tienes.
  - Not this: No es una colección de archivos ni una carpeta de recursos.
  - Avoid: biblioteca («biblioteca»: in Adobe and Autodesk Spanish help it is a collection of reusable assets. A user will expect to find saved things there); librería; motor; library.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/) (not independently checked); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/desktop/get-started/learn-the-basics/creative-cloud-libraries.html) (not independently checked); [Autodesk Revit help in Spanish](https://help.autodesk.com/cloudhelp/2026/ESP/Revit-GetStarted/files/GUID-2023B571-DA46-4A37-A566-48A40BB185E4.htm) (not independently checked).
  - Confidence: low. Citation check: sources not independently checked.
- **Today:** «biblioteca» 4 on screen, 3 for agents (`packages/engine/src/params.ts:139`).
- **Pair:** Not the same proposal: English says do not show the concept and name the choice; Spanish says show it as «sistema». Both reject library / «biblioteca». Both low on the noun.
- **Tooltip:** English: The basic letter structure your typeface is built on. Spanish: «Cómo se construyen las letras. De esto depende qué parámetros tienes.»
- **Proposals:** P043, P070.

### species

The method that draws the letters of a piece: from a font, organic, liquid. **product-name**, both studies. Where: Lettering bar. The word is in code, documentation and one generated sample text («LETTERING · ESPECIE LÍQUIDA»), never a label.

- **English: (hidden) Letters from** (short: Generator). The method that draws the letters of a piece.
  - Not this: a finish, a skin or a typeface.
  - Avoid: "Species" in the interface; Breed (a verb in the variant tool); Style; Type (hopeless in this field).
  - Sources: No primary source found; reason for the recommendation: the user chooses where the letters come from, and naming the options needs no metaphor; [Vocabulary compared](https://cdv.dei.uc.pt/projects/evolutionary-type-design-system) (not independently checked).
  - Confidence: low. Citation check: sources not independently checked.
- **Spanish: especie**. Forma de dibujar las letras de una pieza: orgánica, líquida… Cada una tiene sus propios controles.
  - Not this: No es un acabado: el acabado cambia la superficie; la especie, el dibujo.
  - Avoid: estilo («estilo»: taken by the members of a family); género («género»: used in type classification; more solemn and no clearer (`recalled`)); species; tipo.
  - Sources: No primary source; reason for the recommendation: the word is short, consistent with «Criadero», and does not collide with any trade term. It needs a one-line explanation wherever it appears.
  - Confidence: low. Citation check: no source with a link to check.
- **Today:** «especie» 1 on screen, 1 for agents (`packages/lettering/src/liquid/style.ts:13`); «fuente de letras» 2 on screen, 1 for agents (`apps/web/src/modes/Lettering.tsx:141`).
- **Pair:** Not the same proposal: English hides the word and labels the control "Letters from"; Spanish keeps «especie», consistent with «Criadero». The Spanish study takes the word as today's label; the map says no control shows it.
- **Tooltip:** English: How the letters of this piece are drawn: from a font, with a brush, or as liquid metal. Spanish: «Tipo de dibujo de la pieza: orgánico, líquido o con las letras de una fuente.»
- **Proposals:** P136, P147, P148.

### criadero

The view where variants are chosen and crossed by generations. **product-name**, both studies. Where: Variations mode, lettering bar.

- **English: Evolve**. Pick the variants you like best; the next generation grows from them.
  - Not this: the grid of loose variants it opens from; an automatic optimizer, since you choose.
  - Avoid: Nursery ("Nursery" suggests plants or children and says nothing about choosing); Hatchery ("Hatchery", "farm" and "kennel" are literal renderings); Breeding ground; Litter; "offspring/children" mixed with "variant"; "Mutate" in the interface; DNA.
  - Sources: [Adea](https://adea.dei.uc.pt/) (not independently checked); [Foundry (open-source tool)](https://github.com/jmilinovich/foundry/blob/main/README.md); [CDV Lab, evolutionary system](https://cdv.dei.uc.pt/projects/evolutionary-type-design-system) (not independently checked); 2 more in the JSON.
  - Confidence: medium. Citation check: 1 confirmed; 4 not independently checked.
- **Spanish: Criadero**. Genera camadas de variantes: eliges las que te gustan, las cruzas y nace la siguiente.
  - Not this: No sustituye a tu decisión ni cambia la tipografía hasta que aplicas una variante o aceptas la propuesta.
  - Avoid: breeder; incubadora; generador; evolución.
  - Sources: No primary source; reason for the recommendation: it is a proper name of the product, it fits «camada», «cría» and «cruzar», and no trade term exists to replace it. Always show it with a subtitle: «cruza y elige variantes». In plain Spanish the word means a farm or nursery, so it may surprise.
  - Confidence: low. Citation check: no source with a link to check.
- **Today:** «criadero» 26 on screen, 9 for agents (`apps/web/src/components/LetteringInspector.tsx:38`).
- **Pair:** Not partners in tone: English drops the animal metaphor, Spanish keeps it as a proper name and forbids «evolución». Each study is low or medium. The metaphor would then live in Spanish only.
- **Tooltip:** English: Pick the variants you like; the next ones will resemble them. Spanish: «Genera variantes, elige las que te gusten y crúzalas.»
- **Proposals:** P112, P113, P121.

### generation-vocabulary

The words of the Criadero: the set born at once, its members, the chosen ones, the round. **contested**, both studies. Where: Criadero.

- **English: Generation; variants; parents**. A generation is one set of variants. Those you pick become the parents of the next.
  - Not this: a version of the typeface; a use of generative AI.
  - Avoid: Litter; Brood; Batch; "Offspring" and "Children" in the interface (offspring (CDV Lab), "child" (Foundry), "mutants" and "elites" (Gráphagos) are correct in a paper and odd on a button).
  - Sources: [Foundry (open-source tool)](https://github.com/jmilinovich/foundry/blob/main/README.md) (not independently checked); [Gráphagos](https://www.graphagos.com/try-it/) (not independently checked); [Adea](https://adea.dei.uc.pt/) (not independently checked); 1 more in the JSON.
  - Confidence: high. Citation check: sources not independently checked.
- **Spanish: camada; variante; generación; cruzar; padres** (short: camada, variante, generación). Camada: el grupo de variantes que nacen a la vez. Variante: cada una de ellas. Generación: cada vuelta de elegir y cruzar. Padres: las dos variantes que se cruzan.
  - Not this: Una generación no es una versión guardada.
  - Avoid: tirada; cría (as a label); población («población», «individuo», «cromosoma»: the technical words of evolutionary computing. Exact and cold); individuo; batch; lote.
  - Sources: [Diccionario de la lengua española](https://dle.rae.es/camada) (not independently checked); [Genetic algorithms lab book](https://josemagalan.github.io/genetic-algorithms-lab-book/02-ciclo.html) (not independently checked); [Diccionario de la lengua española](https://dle.rae.es/generación) (not independently checked).
  - Confidence: medium. Citation check: sources not independently checked.
- **Today:** «camada» 13 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:81`); «cría» 21 on screen, 6 for agents (`apps/web/src/modes/Criadero.tsx:97`); «crías» 8 on screen, 2 for agents (`apps/web/src/components/LetteringInspector.tsx:38`); «generación» 7 on screen, 4 for agents (`apps/web/src/modes/Criadero.tsx:261`); «tirada» 10 on screen, 0 for agents (`apps/web/src/components/Chrome.tsx:78`); «padre» 11 on screen, 0 for agents (`apps/web/src/modes/Criadero.tsx:300`).
- **Pair:** English has one word, Generation, for the set and the round, and forbids "Litter"; Spanish keeps «camada» for the set and «generación» for the round.
- **Contested:** The studies agree on variant / «variante» and parents / «padres», and that «tirada» and «cría» go. They differ on the set.
  - Generation / «Camada» and «Generación»: English high; Spanish 74, medium: «camada» lasts as long as «Criadero» does.
  - Generation / «Generación» only: One word in both; the Spanish study warns that it also names AI output.
- **Proposals:** P114, P119, P124.

## The name «ADN» / DNA

**What the panel holds** (`panel.dna`, map). The master picker (`panel.dna.target`); the parameter groups Proporciones, Color, Forma, Remates and Ritmo; the skin (`group.piel`); the adjustments of the selected letter (`group.glyph`); kerning; and family and metadata, down to licence and vendor code. It is open in every typeface mode.

**1. Does it apply to what the panel does?**
- Yes: the five groups set what every letter shares. `AGENTS.md` uses the word so ("family DNA, judged on n o H O a e"), and the trade does too: Ares calls n, o, v the signs that hold «el "ADN" de una fuente tipográfica», and Design with FontForge writes "Creating your type's DNA" about the control letters.
- No: in all those sources DNA is what the letters share, never a set of controls. The panel also holds the skin, one letter's exceptions, pairs and a licence. "Parameters" does not cover those either: the question changes if metadata and kerning move out (F13, F19).

**2. Is it coherent with the vocabulary around it?**
- Yes: it belongs with Criadero, camada, cría, species.
- No: the same values are called «perillas», «parámetro», «ajuste» and «rasgo» on screen (map, `panel.dna`), and no text links them to «ADN». The Criadero vocabulary is itself contested, and the English study drops it.

**3. Does it add something a plain term does not?**
- Yes: it says why these values matter, that they make the family recognisable. "Parameters" says only that they can be moved.
- No: that is a sentence, not a label. The English study: "the DNA of your typeface" is understood in prose; "as a place to click it is not".

**4. Does it survive in both languages?**
- Spanish: 6 sources use «ADN» for shared family traits (Lábaque, Indivisa, Mazzitelli, Monotype, Gràffica, TipoType), from Argentina, Mexico, Uruguay and Spain, against 3 for «parámetros» (Gràffica, Ares, UPV) once the citation check removes Glyphs. The two counts are not clean: Ares, UPV and Mazzitelli use both words, and the study counts the first two only for «parámetros» and the third only for «ADN». None of them uses «ADN» for controls.
- English: understood (Design with FontForge, PRINT), but Metaflop, Prototypo and Metafont call the controls parameters, no tool opened labels them DNA, and DNAFonts has it only as a product name.

**Best case for keeping it.** It is the trade's own metaphor in both languages, better attested in Spanish than the word that would replace it, two to one. It names what a type designer works on, a family's character, and not the mechanism; it is short, memorable and the same in both languages. The panel is always open and there is only one: nobody has to find it by its name. A plain word that also fails to cover skins and kerning buys little, and the owner likes it.

**Best case against.** A label is read by someone looking for a control, and nobody in the trade looks for controls under DNA: the evidence for the word is evidence for another sense. It is the fifth name for one thing. A newcomer learns nothing from it, and it hides best what is hardest to find, a licence field in the last group. The two studies, done apart, reached the same plain word.

**Options**
- **Keep it as the label:** «ADN» / DNA. Costs nothing; the other names for the parameters still have to be reduced to one.
- **Plain label, ADN beside it:** «Parámetros», subtitle «el ADN de tu tipografía» / Parameters, "the DNA of your typeface"; or ADN as the name of the section with the five groups only, where it would be exact. Spanish study: defensible. English study: right in prose; it forbids it only as a label.
- **Drop it:** «Parámetros» / Parameters, with no mention.

How much the owner's preference weighs is not something the evidence settles. Proposal P027.

## The name of one-off pieces: Rotulación / Lettering / Composición

**What it names.** The second workspace, where a word or phrase is drawn once, as a picture. Today the tab says «Composición», the messages and tools say "lettering", and each work is a «composición» or a «pieza» (F05). «Rotulación» appears nowhere in the product.

**The Spanish evidence.** 8 sources use «lettering» and 5 count for a rival (study entry 62).
- **Spain:** Castro («El lettering o rotulación»), Sesma («lettering —o rotulación, en castellano—») and Museo ABC treat them as one thing. Words of Type also gives «(o Rotulación)» under its headword «Lettering». Vega uses only «rotulación»; the study counts him among those who equate the two, and the citation check found that he never says «lettering».
- **Mexico:** a UAEM thesis: «todos los rótulos son obras de lettering, pero no todos los trabajos de lettering son rótulos». One source.
- **Colombia:** Universidad de los Andes: «La rotulación popular» is hand sign painting, though the page also writes «rotulación o lettering». One source.
- **Argentina:** Espinoza rejects «rotulado» as Iberian and proposes «letrismo», which did not spread in the sources opened.
- **Dictionary:** «Acción y efecto de rotular», that is, putting signs.
- **«Composición»:** Pepe defines it as arranging text. Cátedra González, on the other hand, defines lettering itself as «una composición», «la acción de componer con letras».

**The English evidence.** "Lettering" has 4 sources and no rival; "Composition" has none, and the study forbids it. There is no second English word to match «rotulación» against «lettering».

| Spanish | English counterpart | Do they match? |
|---|---|---|
| Lettering | Lettering | Yes, the same word and the same thing. |
| Rotulación | Lettering | In Spain. Elsewhere the Spanish leans to sign painting, a narrower thing. "Sign painting" would be wrong for the product. |
| Composición | Composition | As words, yes; both name typesetting or layout first. |
| Pieza (each work) | Piece | Yes, under any of the three. |

**The four questions.**

| | Rotulación | Lettering | Composición |
|---|---|---|---|
| Applies to what the workspace does? | Yes in Spain; elsewhere it suggests street signs | Yes, by definition: drawn once, for one use | Half: a piece is composed, but its letters are drawn |
| Coherent with what is around it? | Pairs well with «Tipografía»; tools and messages say "lettering" | Same word as tools and messages; one more English word while «Tester» and «Release» leave (F16) | Collides with «pieza» and «lettering» on screen today |
| Adds something? | A Spanish word with a long craft behind it | The commonest word in the Spanish sources, 8 against 5 | Only that it is already there |
| Survives in both languages? | One language; English stays Lettering | Both | Both, with the wrong sense in both |

**Best case for «Rotulación».** It is the Spanish name of the craft, and those who define lettering in Spain give it as the equivalent. The interface is being cleaned of English words that have a Spanish one; this one does. The evidence against is one page from Mexico, one from Colombia and a general dictionary, and two of those three connect it with lettering. A subtitle settles the doubt, and the owner finds it sensible.

**Best case against «Rotulación».** The product speaks to Spanish readers everywhere, and the two Latin American sources on the word lead to painted signs. A title or an emblem in liquid chrome is not a sign. It would add a fourth name, unless every message changes with it, and separate the interface from the tools.

**Best case for «Lettering».** Most used in the Spanish sources (8 against 5), the same in both languages, already in the tools, clear on both sides of the Atlantic. Kerning and tracking also stay in English for the same reason: use.

**Best case against «Lettering».** It is an English word with a Spanish equivalent, in an interface where the map flags such words. To someone outside design it says nothing. Sesma calls «rotulación» the word «en castellano», and Castro and Museo ABC give it as the equivalent.

**Best case for «Composición».** It is there; changing it costs work and habit. One teacher does define lettering as composing with letters, and the workspace does arrange letters, baseline and canvas.

**Best case against «Composición».** Both studies reject it: in type it is setting text, the opposite activity.

**Options**
- **Lettering / «Lettering»**, with «Lettering (rotulación)» at first mention, as the Spanish study suggests.
- **Lettering / «Rotulación»**, with "lettering" in the hint. The study calls it equally good if the product were only for Spain.
- **Composition / «Composición»**, unchanged.

In all three, each work can be a Piece / «pieza», which both studies support. Proposal P007.
