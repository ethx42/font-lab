# Glossary

109 terms, final: 106 from the review and 3 added by the copy pass (`decisions/copy-pass/README.md`). The 106 come from the English study (`glossary/research-en.md`), the Spanish study (`glossary/research-es.md`) and the interface map (`interface-map.md`); seven reviewers tried to refute the draft and `review-log.md` answers them one by one. The 178 changes that follow from the terms are in `proposals.md`, the name and place of every item of the interface in `names.md`, and this same content, with every source, in `glossary.json`.

- **Status.** Every term is final. Nineteen were accepted, at most with a lighter definition; 84 were amended (a word, a definition, a list of forbidden synonyms) and 3 replaced.
- **The reviewers** were models playing points of view, a stress test and not research with users.
- **Two languages.** Each definition is written in its own language and is not a translation of the other; "Pair" says where the draft found that the boundaries differ.
- **Objection.** The strongest one raised against the term, with its answer; the entry of the log has the rest. The 3 terms of the copy pass were objected to afterwards, by a second reader, and are not in the log. Where nobody objected, the strongest attempt that a reviewer made and why it failed.
- **Capitals.** Terms are written as they look in a label. Inside a sentence the Spanish ones, and the English ones that are not the name of a place, go in lower case.
- **Today.** Entries of the inventory that contain the name as a whole word, in any sense, ignoring case. "On screen" counts text for people, "for agents" text for agents. So «color» or «punto» include other uses.
- **Sources.** `glossary/citation-check.md` reopened 315 citations. The review corrected four facts more, and each entry says so. Where the final term is not the one the study recommended, a note says what the sources support.
- **Ids do not change.** Keys of parameters, skins, species and libraries, and folder names such as `_papelera`, live in saved projects. Only what people read changes.

## All terms

| Concept | English | Spanish | Draft said |
|---|---|---|---|
| [The design the person is making: one project of the lab.](#typeface) | Typeface | Tipografía |  |
| [A compiled file: TTF or WOFF2.](#font) | Font | Fuente |  |
| [The set of related styles that share a design and a name.](#family) | Family | Familia tipográfica |  |
| [One member of a family (Light, Bold, Bold Italic).](#style) | Style | Estilo |  |
| [A complete set of drawings at one place of the axes, edited by the parameters.](#master) | Master | Máster (plural: másteres) | máster (plural: másteres) |
| [A named position on the axes, calculated from the masters.](#instance) | Instance | Instancia |  |
| [A dimension the family varies along.](#design-axis) | Axis | Eje | eje (eje de peso, eje de ancho) |
| [The two kinds of file: one with a whole range of styles, or one per style.](#variable-static-font) | Variable font; Static font | Fuente variable; Fuente estática |  |
| [One drawing in the font.](#glyph) | Glyph | Glifo |  |
| [What is typed (character) and the everyday word (letter).](#character-letter) | Character; Letter | Carácter; Letra | carácter / letra / signo |
| [Another drawing for the same character (a.ss01).](#alternate) | Alternate glyph | Glifo alternativo | Alternate / alternativa |
| [One glyph that replaces several (f_i).](#ligature) | Ligature | Ligadura |  |
| [Capitals drawn at small size (a.sc).](#small-caps) | Small caps | Versalitas |  |
| [Behaviour built into the font that an application can turn on.](#opentype-feature) | OpenType feature | Función OpenType |  |
| [The vertical style of a family with an italic.](#upright) | Upright | Redonda |  |
| [The companion of the upright, with its own letter shapes.](#italic) | Italic | Cursiva |  |
| [The four-character foundry code of the font file.](#vendor-id) | Vendor ID | Código de la fundición (Vendor ID) | no English / código de fundición |
| [The position on the weight axis, on the scale where Regular is 400.](#weight) | Weight | Peso |  |
| [The thickness of the vertical strokes of a master, in font units.](#stem-thickness) | Stem thickness | Grosor del asta | grosor de asta |
| [How far thin strokes depart from thick ones.](#contrast) | Contrast | Contraste |  |
| [The angle of the thick and thin parts in round letters.](#stress) | Stress angle | Ángulo de modulación | eje de modulación |
| [The end of a stroke that has no serif.](#terminal) | Terminal | Terminal (el terminal) |  |
| [The small stroke that finishes a main stroke.](#serif) | Serif | Serifa |  |
| [The knob group that holds how strokes end, and today also cuts, stencil, branches, webs, drips and hooks.](#terminals-serifs-group) | Serifs & terminals | Serifas y terminales | Terminals & serifs / Terminales y serifas |
| [The options of the serif parameter.](#serif-kinds) | None; Slab; Bracketed | Sin serifa; Egipcia; Con curva | sin serifa / egipcia / romana, con enlace curvo |
| [White space inside a letter.](#counter) | Counter | Contraforma |  |
| [How open c, e, a and s end.](#aperture) | Aperture | Apertura |  |
| [How far round letters pass the flat ones.](#overshoot) | Overshoot | Rebasamiento |  |
| [How much thicker curved strokes are than straight ones.](#curve-thickness) | Curve compensation | Compensación de curvas | Curve thickness / no Spanish |
| [Height of the flat lowercase.](#x-height) | x-height | Altura de x |  |
| [Height of the flat capitals.](#cap-height) | Cap height | Altura de mayúsculas |  |
| [Drawn height of b, d, h.](#ascender) | Ascender | Ascendentes | Ascender height / ascendente |
| [Drawn depth of g, p, q.](#descender) | Descender | Descendentes | Descender depth / descendente |
| [The line letters stand on.](#baseline) | Baseline | Línea base |  |
| [How narrow or wide the letters are.](#width) | Width | Ancho |  |
| [The knob group for heights and width.](#proportions-group) | Proportions | Proporciones |  |
| [Leaning the upright letters by some degrees.](#slant) | Slant | Inclinación |  |
| [The knob group for thickness, contrast and stress.](#stroke-group) | Thickness & contrast | Grosor y contraste | Stroke / Trazo |
| [The share of the thin stroke that is kept where an arch leaves the stem (1 = no thinning).](#join-thickness) | Join thickness | Grosor en las uniones |  |
| [The full horizontal room of one glyph.](#advance-width) | Advance width | Ancho de avance |  |
| [The heights that the file declares for its lines: ascender, descender and line gap.](#vertical-metrics) | Vertical metrics | Métricas verticales |  |
| [The space on each side of a glyph: the value, and the adjustment added to it.](#sidebearing) | Left sidebearing; Right sidebearing | Espacio lateral izquierdo; Espacio lateral derecho | espacio lateral izquierdo / derecho |
| [The multiplier of every sidebearing, and the activity.](#spacing) | Overall spacing | Espaciado general | Spacing / espaciado |
| [The mode where sidebearings and kerning are edited.](#spacing-mode) | Spacing & kerning | Espaciado y kerning | Espaciado |
| [The correction between two given letters.](#kerning) | Kerning | Kerning |  |
| [One kerned pair.](#kerning-pair) | Kerning pair | Par de kerning |  |
| [Letters that share the same kerning on one side.](#kerning-class) | Kerning class | Clase de kerning | grupo de kerning |
| [Space added equally between all letters of one text.](#tracking) | Tracking | Tracking |  |
| [The edge of a letter and the closed curves it is made of.](#outline) | Outline; Contour | Contorno de la letra; Contorno | contorno |
| [A run of nodes joined by lines or curves, open or closed.](#path) | Path | Trazado | no English |
| [What the designer drags: a point of an outline or of a skeleton.](#point) | Point; Skeleton point | Nodo; Nodo del esqueleto | nodo (del contorno, del esqueleto) |
| [The control that bends the curve.](#handle) | Handle | Manejador |  |
| [A point at the furthest place of a curve.](#extreme-point) | Extreme point | Punto extremo |  |
| [The place where an accent attaches.](#anchor) | Anchor | Ancla |  |
| [A glyph reused inside another.](#component) | Component | Componente |  |
| [The centre line of a stroke, and that line with thickness.](#skeleton-stroke) | Skeleton; Stroke | Esqueleto; Trazo |  |
| [How much of a letter is the designer's own.](#drawing-grade) | Parametric; Retouched; Custom skeleton; Custom outline | Paramétrica; Retocada; Esqueleto propio; Contorno propio | con parámetros / retocada / esqueleto propio / contorno propio |
| [The letter the parameters would give, shown behind an own drawing.](#background-letter) | Parametric letter | Letra paramétrica | Background / letra de referencia |
| [A grey letter standing in for one that is not in the font yet.](#placeholder-letter) | Placeholder | Letra provisional |  |
| [The area where one draws.](#canvas) | Canvas | Lienzo |  |
| [The size and border of a finished piece.](#piece-frame) | Artboard | Tamaño y margen | no Spanish |
| [The mode with the grid of every glyph.](#glyph-overview) | Glyphs | Glifos | Font overview |
| [The mode where one glyph is drawn.](#glyph-editor) | Glyph editor | Editor de glifo |  |
| [The mode where one types a text and sees it set.](#tester) | Tester | Pruebas | Probador |
| [Any live image of the design.](#preview) | Preview | Vista previa |  |
| [A sheet or image made to be checked by eye.](#proof) | Sheet | Hoja | Proof / no Spanish |
| [One text at several sizes.](#waterfall) | Waterfall | Cascada |  |
| [A document that presents the finished typeface.](#specimen) | Specimen | Espécimen |  |
| [Making the font files, and the mode that does it.](#export) | Export | Exportar; la exportación | Exportar |
| [The drawing the browser makes at once, before any file exists.](#live-preview) | Live preview | Vista en vivo | vista rápida |
| [The actual file, shown as applications will show it.](#compiled-font) | Compiled font | Fuente compilada |  |
| [A change that waits for the designer's decision.](#proposal) | Proposal | Propuesta |  |
| [The one place where proposals wait.](#proposals-place) | Proposals | Propuestas |  |
| [A saved state of the project that one can go back to.](#revision) | Revision | Revisión | versión; historial de versiones |
| [Taking back the last edit.](#undo) | Undo | Deshacer |  |
| [Where deleted typefaces wait.](#trash) | Trash | Papelera |  |
| [The ready design a new typeface starts from.](#starting-point) | Starting point | Punto de partida | Template |
| [A saved set of values applied in one step to something that exists.](#preset) | Preset | Valores de partida | no Spanish |
| [Starting without any letter.](#blank-typeface) | Blank typeface | Tipografía vacía | desde cero |
| [A value that shapes every letter of the typeface.](#parameter) | Parameter | Parámetro |  |
| [What one letter adds on top of the parameters.](#adjustment) | Adjustment | Ajuste |  |
| [The place on the axis being looked at.](#axis-position) | Axis position | Posición en el eje | Weight 400 |
| [The switch text / display / experimental, which sets how strict the checks are.](#intended-use) | Intended use | Uso previsto | uso |
| [What the designer is after, in words, for the agents.](#brief) | Brief | Brief | descripción del encargo |
| [The number behind a random result.](#seed) | Seed | Semilla |  |
| [Asking for another random result.](#randomize) | Shuffle | Cambiar al azar | Randomize / otra variante |
| [A temporary copy kept to compare with.](#snapshot) | Snapshot | Instantánea | instantánea; comparar |
| [Going back to the last saved state.](#revert-to-saved) | Revert to saved | Volver a lo guardado |  |
| [Going back to the original value.](#reset-to-default) | Reset to default | Restablecer |  |
| [The mode with a grid of random changes.](#explore-mode) | Explore | Explorar | no Spanish |
| [Making a result yours: apply a variant, skin or finish; accept a proposal.](#apply-accept) | Apply; Accept | Aplicar; Aceptar | no English |
| [The automatic tests of the design and of the files.](#checks) | Checks | Comprobaciones |  |
| [The four levels in which checks report.](#severity-scale) | Blocks export; Worth a look; For your information; OK | Impide exportar; Conviene revisar; Para saber; En orden | error / advertencia / información |
| [Remarks on the points and curves of a drawn letter.](#outline-checks) | Drawing notices | Avisos del dibujo | Outline checks |
| [Each thing the program points out.](#notice) | Notice | Aviso | no English |
| [What a change made worse or better against the comparison point.](#effects-of-change) | Effects of the changes | Efecto de los cambios | Effects of your changes / efecto del cambio: mejora / empeora |
| [The state the effects are measured against.](#comparison-point) | Compared with | Comparado con | comparar con: cuando la abriste / el punto marcado |
| [The workspace for words drawn once, as a picture.](#lettering) | Lettering | Lettering |  |
| [One work of lettering.](#piece) | Piece | Pieza | pieza de lettering |
| [How thick the main strokes of a piece are, relative to its size.](#stroke-thickness-piece) | Stroke thickness | Grosor del trazo |  |
| [How the surface of a piece is rendered.](#finish) | Finish | Acabado |  |
| [The panel with every family-wide parameter, and today also the master picker, the skins, the letter's adjustments, kerning and the metadata.](#parameters-panel) | Parameters | Parámetros |  |
| [A removable treatment that covers every letter and keeps the drawing under it.](#skin) | Skin | Piel |  |
| [What a skin lets the person change, each with its value and its range.](#skin-settings) | Skin settings | Ajustes de la piel |  |
| [The cut that the skin Slices makes, and the piece it leaves.](#skin-slices) | Cut; Slice | Tajo; Rebanada |  |
| [The set of skeletons a typeface is built on (sans, deco, elastic, fractura…); it decides which parameters exist.](#library) | Drawing system (not shown) | Sistema de dibujo (no se muestra) | (hidden) Skeleton set / sistema |
| [The method that draws the letters of a piece: from a font, organic, liquid.](#species) | Letters | Letras | (hidden) Letters from / especie |
| [The view where variants are chosen and crossed by generations.](#criadero) | Breeding | Criadero | Evolve |
| [The words of the Criadero: the set born at once, its members, the chosen ones, the round.](#generation-vocabulary) | Set; Generation; Variant; Parents | Camada; Generación; Variante; Padres | Generation; variants; parents / camada; variante; generación; cruzar; padres |

## Font objects

### typeface

The design the person is making: one project of the lab. Where: Project menu, new-typeface gallery, trash, workspace switch, messages.

- **English: Typeface**. The design of a whole set of letters, figures and signs. It is what you make here.
  - Not this: The file you install: that is a font.
  - Avoid: typography; "font" for the project ("font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction).
  - Sources: [Google Fonts Knowledge, Font](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/font/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [RoboFont glossary](https://robofont.com/documentation/glossary/); 1 more in the JSON. 
- **Spanish: Tipografía**. El diseño de un conjunto de letras, cifras y signos. Es lo que haces aquí.
  - Not this: El archivo que se instala: eso es una fuente.
  - Avoid: fuente (for the design); letra; tipo de letra (as the project name).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/tipografia-serie-de-glifos); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes); 4 more in the JSON. 
- **Objection** (First-time user, high): EN: «A typeface is the design». Of what? It is the first word of the product and its definition is cut short.
- **Answer.** The word stands. The English definition was cut in half and is replaced; «ordenador» leaves the Spanish. [L179]
- **For the translator.** The design as a whole, one style line (upright or italic), not the file and not the craft of typography.
- **Today:** «tipografía» 32 on screen, 2 for agents; «proyecto» 13 on screen, 4 for agents.
- **Pair** (as drafted): Same thing. The general Spanish word also means the study and use of type (FundéuRAE), which the English study gives as the reason never to say "typography" here.
- **Proposals:** P011, P012, P013, P023, P155, P177.

### font

A compiled file: TTF or WOFF2. Where: Top bar compile state, tester, export, "letters from" selector of a piece.

- **English: Font**. The file that installs or loads one typeface, or one style of it.
  - Not this: The design: that is a typeface.
  - Avoid: "font" for the project ("font" for everything is what software menus taught people, and the Google glossary says so while keeping the distinction); typeface.
  - Sources: [Google Fonts Knowledge, Font](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/font/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [RoboFont glossary](https://robofont.com/documentation/glossary/); 1 more in the JSON. 
- **Spanish: Fuente**. El archivo que se instala o se carga en una web para escribir con tu tipografía.
  - Not this: El diseño: eso es la tipografía.
  - Avoid: tipografía (for the file); typeface.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [FundéuRAE](https://www.fundeu.es/consulta/nomenclaturas-de-la-tipografia-24499/); 4 more in the JSON. 
- **Objection** (Type designer (English), low): The term is right, the entry is not: the definition ("a font is a file that lets you use it") has lost what "it" is, and the forbidden list, copied from Typeface, forbids "font".
- **Answer.** The definition had lost its subject and its list of forbidden words forbade the word itself. Both are repaired. [L180]
- **For the translator.** The file. In Spanish «fuente» also means source: never use it for “source”.
- **Today:** «fuente» 63 on screen, 10 for agents.
- **Pair** (as drafted): Same boundary: the file, not the design. In both languages the word also survives in fixed compounds (variable font, fuente variable).
- **Proposals:** P013.

### family

The set of related styles that share a design and a name. Where: Metadata, new-typeface gallery, export.

- **English: Family**. Every style that shares a design and a name, upright and italic included.
  - Not this: One style, or a folder of unrelated typefaces.
  - Avoid: collection; set; "type family" and "font family" side by side.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview). 
- **Spanish: Familia tipográfica** (short: Familia). Todos los estilos que comparten diseño y nombre, con la redonda y la cursiva.
  - Not this: Un estilo suelto ni una carpeta de tipografías distintas.
  - Avoid: colección; grupo; set.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/familia); [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/tipo-de-letra-las-fuentes-tipográficas); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 2 more in the JSON. 
- **Objection** (Translator, medium): Same thing in both, but the English definition is the only one that says the name is shared. The interface field shows one name for a project that is half a family.
- **Answer.** The short Spanish form matches the English and the field on screen, and the entry now says where the italic belongs. [L181]
- **For the translator.** Group of styles sold under one name. Not relatives; the breeding mode uses «Parientes» for something else.
- **Today:** «familia» 24 on screen, 6 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P013, P052.

### style

One member of a family (Light, Bold, Bold Italic). Where: Export, metadata. Today the word is on screen only as the title of a knob group of organic lettering.

- **English: Style**. One named member of a family, for example SemiBold Italic.
  - Not this: A finish, a skin or a random result.
  - Avoid: variant ("variant" (Prototypo, for a member of the family)); variation; cut; "style" for a finish or a skin.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Google Fonts Knowledge, Style](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/style/content.md); [Rival](https://learn.microsoft.com/en-us/typography/opentype/spec/name); 1 more in the JSON. 
- **Spanish: Estilo**. Cada una de las variedades con nombre de una familia: Light, Regular, Bold, Italic. En el oficio también se dice «variante»; aquí esa palabra es solo para los resultados al azar.
  - Not this: Un acabado, una piel ni un resultado al azar.
  - Avoid: variante; corte; modelo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/estilo-word); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 2 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): «Estilo» is right, but the entry does not warn that the trade says «variante» for exactly this, while the product uses «variante» for a random child of the Criadero. A Mexican designer reading «12 variantes» will count styles.
- **Answer.** All three points are right: the definition used a reserved word, translated names that are never translated, and did not warn that the trade says «variante». [L182]
- **For the translator.** Style names are data in English. “Variant”/«variante» is only the random result of Explore and Breeding: do not define style with it.
- **Today:** «estilo» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. The only use on screen today is another sense (a knob group).
- **Proposals:** P147.

### master

A complete set of drawings at one place of the axes, edited by the parameters. Where: Master picker, letter editor, spacing mode, messages.

- **English: Master**. A complete drawing of the typeface at one point of an axis, such as Light, Regular or Bold. The styles in between are calculated.
  - Not this: A style calculated from others: that is an instance.
  - Avoid: source (for this); master font ("Master font" adds nothing); extreme (use it for points); original; "weight" for a master.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 9, masters](https://help.fontlab.com/fontlab/9/articles/creating-and-managing-font-masters/); 4 more in the JSON. 
- **Spanish: Máster (plural: másteres)** (short: Máster). Dibujo completo de la tipografía en un punto de un eje, como Light, Regular o Bold. Los estilos intermedios se calculan.
  - Not this: Un estilo calculado a partir de otros: eso es una instancia.
  - Avoid: master («master/masters» without accent: Tortilla; current in speech, not adapted to Spanish spelling); masters; maestra; fuente principal; patrón; «peso» para un máster; «maestro» como etiqueta.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Words of Type](https://wiki.wordsoftype.com/es/entry/master); 7 more in the JSON. Corrected: «maestro» is not only a translation; a Mexican foundry writes it. «Máster» stays as the word of the Spanish Glyphs tutorials.
- **Objection** (Type designer (Spanish), high): Two errors. The definition puts a master «en un extremo de un eje», but the lab's families have Regular as a drawn master in the middle.
- **Answer.** The Spanish definition was false: the starts have a Regular master in the middle. And «maestro» is not only a translated word; a Mexican foundry writes it. [L183]
- **For the translator.** Noun. Not an expert, not “to master”. Spanish: máster, másteres, with accent, masculine.
- **Today:** «master» 34 on screen, 56 for agents; «masters» 25 on screen, 28 for agents; «maestro» 3 on screen, 0 for agents; «maestros» 2 on screen, 0 for agents; «pesos» 22 on screen, 13 for agents.
- **Pair** (as drafted): Same thing. The Spanish definition places a master at an extreme of an axis; the English one at any point of the design. The product has masters that are not extremes (Regular), so the English boundary fits better.
- **Proposals:** P059, P060, P090.

### instance

A named position on the axes, calculated from the masters. Where: Top bar, command palette, export.

- **English: Instance**. A style calculated at one point of the axes. With a name, it appears in font menus.
  - Not this: A drawing you edit: that is a master.
  - Avoid: variant; variation; preset; interpolated font.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Google Fonts Knowledge, Instance](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/instance/content.md); [FontLab 9, instances](https://help.fontlab.com/fontlab/9/articles/defining-and-generating-instances/); 1 more in the JSON. 
- **Spanish: Instancia**. Estilo que se calcula en un punto concreto de los ejes. Con nombre, aparece en los menús de fuentes.
  - Not this: Un dibujo que se edita: eso es un máster.
  - Avoid: muestra; copia; ejemplar.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Words of Type](https://wiki.wordsoftype.com/es/entry/instancia); 2 more in the JSON. 
- **Objection** (Type designer (English), medium): The concept says "a named position" and the entry excludes "where the preview slider happens to be". OpenType says the opposite: a variation instance is a font face at any position; only a "named instance" has a name.
- **Answer.** «Es lo que se exporta» is false for a variable font and goes. "Named instance" is the exact term where a sentence has to tell it from any other position. [L184]
- **For the translator.** Font term. Not “for instance”, not a server instance.
- **Today:** «instancia» 4 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. The Spanish study adds that it is what gets exported.
- **Proposals:** P008, P017.

### design-axis

A dimension the family varies along. Where: Top bar, tester, messages.

- **English: Axis**. A continuous range of the design, such as light to bold or narrow to wide.
  - Not this: The stress angle of round letters, or a parameter.
  - Avoid: parameter (reserve it for the drawing controls); dimension; slider ("Slider" names the control).
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Google Fonts Knowledge, Axis in variable fonts](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_variable_fonts/content.md); [The other meaning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/axis_in_type_design/content.md); 1 more in the JSON. 
- **Spanish: Eje**. Recorrido continuo entre dos extremos del diseño, como de fina a gruesa o de estrecha a ancha.
  - Not this: El ángulo de modulación de las letras redondas ni un parámetro.
  - Avoid: dimensión; deslizador; parámetro (for an axis).
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Words of Type](https://wiki.wordsoftype.com/es/entry/eje-en-fuentes-variables); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 2 more in the JSON. Gathered for the draft term, eje (eje de peso, eje de ancho). The final term rests on the review: TR.
- **Objection** (Translator, medium): «En el eje de peso vas de la más fina a la más gruesa» describes one axis only; the elastic library has Width, Height and Roof.
- **Answer.** The Spanish described only the weight axis; one library has others. [L185]
- **For the translator.** «eje» also translates “stress” (eje de modulación): always say which axis.
- **Today:** «eje» 17 on screen, 12 for agents.
- **Pair** (as drafted): Same thing. The axis names on screen are still English in Spanish («Weight (wght)»): see the term weight.
- **Proposals:** P016.

### variable-static-font

The two kinds of file: one with a whole range of styles, or one per style. Where: Export, compile state, skins that only make static fonts.

- **English: Variable font; Static font**. A variable font holds a whole range of styles in one file. A static font holds one style.
  - Not this: A setting: both are files that the export makes.
  - Avoid: dynamic font; flexible font; fixed font (reads as fixed-width); normal font.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Google Fonts guide, statics](https://googlefonts.github.io/gf-guide/statics.html); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/). 
- **Spanish: Fuente variable; Fuente estática**. Una fuente variable reúne en un archivo todos los estilos y los intermedios. Una fuente estática contiene un solo estilo.
  - Not this: Un ajuste: las dos son archivos que crea la exportación.
  - Avoid: fuente dinámica; fuente fija; variable font; GX; «variable» sola.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente-variable); [Words of Type](https://wiki.wordsoftype.com/es/entry/fuente-estatica); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); 5 more in the JSON. 
- **Objection** (Translator, none raised; the strongest one tried): The bare adjective, «La variable», reads as a variable of a program.
- **Answer.** So the noun always stays. The rival «fuente fija», which the Spanish-speaking type designer looked for, is not in use. [L186]
- **For the translator.** Never drop the noun: “variable font”, «fuente variable».
- **Today:** «fuente variable» 2 on screen, 0 for agents; «eje variable» 4 on screen, 3 for agents.
- **Pair** (as drafted): Same thing.

### glyph

One drawing in the font. Where: Glyph list, overview, editor, add-glyph dialog, tools of the agents.

- **English: Glyph**. One drawing in the font. One letter can have several.
  - Not this: A character, which is what you type.
  - Avoid: symbol; sign; "character" for a drawing.
  - Sources: [Google Fonts Knowledge, Glyph](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/glyph/content.md); [FontForge glossary](https://fontforge.org/docs/glossary.html). 
- **Spanish: Glifo**. Cada uno de los dibujos que contiene una fuente. Una misma letra puede tener varios: la a normal, la versalita, una alternativa.
  - Not this: Un carácter, que es lo que se teclea.
  - Avoid: pictograma («pictograma»: older Adobe Spanish help. It means a picture sign; a mistranslation to avoid); símbolo; icono.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/glifo-word); [Javier Alcaraz](https://revista925taxco.fad.unam.mx/index.php/2017/08/16/disenar-lo-invisible/); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 6 more in the JSON. 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): Several native texts say «signo» for the same thing.
- **Answer.** That matters for what is typed (see character); for the drawing, the glossaries of the editors draw the same line. [L187]
- **For the translator.** Masculine in Spanish; «letra» is feminine. Every message must keep one of the two through its agreements.
- **Today:** «glifo» 43 on screen, 10 for agents; «glifos» 25 on screen, 7 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P083, P089, P096, P097, P178.

### character-letter

What is typed (character) and the everyday word (letter). Where: Coverage, missing characters, friendly copy.

- **English: Character; Letter**. Character: what you type; a letter, a figure, punctuation or a symbol. Letter: a character of the alphabet. Punctuation and symbols: the rest.
  - Not this: A drawing in the font: that is a glyph.
  - Avoid: "glyph" for what is typed; "sign" as the catch-all for the characters that are neither letters nor figures.
  - Sources: [Google Fonts Knowledge, Glyph](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/glyph/content.md); [FontForge glossary](https://fontforge.org/docs/glossary.html). 
- **Spanish: Carácter; Letra**. Carácter: lo que escribes con el teclado. Letra: un carácter del alfabeto. Puntuación y símbolos: los demás.
  - Not this: Un dibujo de la fuente: eso es un glifo.
  - Avoid: caracter (without accent); tipo; «signo» para el conjunto de lo que no es letra ni cifra.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/caracter-tipografico); [Words of Type](https://wiki.wordsoftype.com/es/entry/letra); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); 3 more in the JSON. Gathered for the draft term, carácter / letra / signo. The final term rests on the review: ES; TR on the missing partner.
- **Objection** (Type designer (Spanish), medium): «Signo» is defined as what is not a letter. In the trade it is the opposite: the general word for any drawn character, letters included.
- **Answer.** Conceded: in the trade «signo» is the general word, letters included, so it cannot mean what is not a letter. [L188]
- **For the translator.** “character” is not a personality. Plural: caracteres, without accent. Instead of sign / «signo», say punctuation / «puntuación», symbols / «símbolos» or characters / «caracteres». The sign of a number (+, −) is a sign.
- **Today:** «carácter» 9 on screen, 2 for agents; «letra» 76 on screen, 35 for agents.
- **Pair** (as drafted): Spanish has a third word, «signo», for what is neither letter nor space; the English study rejects "sign" and "symbol" as names of a drawing. Do not map «signo» to "sign".

### alternate

Another drawing for the same character (a.ss01). Where: Add-glyph dialog, export.

- **English: Alternate glyph** (short: Alternate). Another drawing of the same character that an app can switch to.
  - Not this: A random variant of the design.
  - Avoid: "alternative" as a noun; variant; version of the letter.
  - Sources: [Google Fonts Knowledge, Alternates](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/alternates/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [OpenType features p to t](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt). Gathered for the draft term, Alternate. The final term rests on the review: TR and 1ST.
- **Spanish: Glifo alternativo** (short: Alternativa). Otro dibujo del mismo carácter, que se elige en los programas que lo permiten.
  - Not this: Una variante al azar del diseño.
  - Avoid: variante; alterno; alternate; versión (of a letter).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/alternativa); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); 5 more in the JSON. Gathered for the draft term, alternativa. The final term rests on the review: TR and 1ST.
- **Objection** (Translator, medium): “Alternate” is noun, adjective and verb; «alternativa» also means option.
- **Answer.** The full form carries the noun that both languages need; the definition no longer leans on another term. [L189]
- **For the translator.** Noun here. In lists use the full form; the short form only in a column headed Glyphs.
- **Today:** «alternativa» 2 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. English forbids "alternative" as the noun; the Spanish noun is «alternativa».

### ligature

One glyph that replaces several (f_i). Where: Add-glyph dialog, export.

- **English: Ligature**. One glyph that stands for two or more characters in a row, such as fi.
  - Not this: Two letters brought together by kerning.
  - Avoid: joined letters; combined glyph; composite (which means built from components).
  - Sources: [Google Fonts Knowledge, Ligature](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ligature/content.md); [OpenType features k to o](https://learn.microsoft.com/en-us/typography/opentype/spec/features_ko); [FontForge glossary](https://fontforge.org/docs/glossary.html). 
- **Spanish: Ligadura**. Un solo glifo que sustituye a dos o más letras seguidas, unidas o no, como fi.
  - Not this: Dos letras acercadas con kerning.
  - Avoid: ligatura («ligatura»: a slip in a few FontForge strings); enlace; unión.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ligadura); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 4 more in the JSON. 
- **Objection** (Type designer (Spanish), low): «Une dos o más letras» leaves out ligatures whose letters do not touch. What makes it a ligature is that one glyph stands for several.
- **Answer.** Right: replacing is what makes it a ligature, not touching. [L190]
- **For the translator.** Font term, not a medical or musical one.
- **Today:** «ligadura» 2 on screen, 0 for agents.
- **Pair** (as drafted): Same thing.

### small-caps

Capitals drawn at small size (a.sc). Where: Add-glyph dialog, export.

- **English: Small caps**. Capitals drawn small, to sit beside lowercase letters.
  - Not this: Capitals scaled down.
  - Avoid: mini caps; petite caps (a different, smaller set with its own feature: `recalled`).
  - Sources: [Google Fonts Knowledge, Small caps](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/small_caps/content.md); [OpenType features p to t](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions). 
- **Spanish: Versalitas**. Letras con forma de mayúscula y altura parecida a la de las minúsculas, dibujadas para convivir con ellas.
  - Not this: Mayúsculas reducidas de tamaño.
  - Avoid: small caps; mayúsculas pequeñas; minimayúsculas.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/versalitas); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 4 more in the JSON. 
- **Objection** (Type designer (English), none raised; the strongest one tried): "Small capitals".
- **Answer.** Same meaning, longer. [L191]
- **For the translator.** Always plural in Spanish (versalitas); singular only for one glyph.
- **Today:** «versalita» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing.

### opentype-feature

Behaviour built into the font that an application can turn on. Where: Metadata, export, proposals.

- **English: OpenType feature**. A behavior of the font that an app can turn on, such as ligatures or small caps.
  - Not this: A feature of this program.
  - Avoid: "feature" alone; function; option; effect.
  - Sources: [OpenType common table formats](https://learn.microsoft.com/en-us/typography/opentype/spec/chapter2); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/). 
- **Spanish: Función OpenType**. Comportamiento de la fuente que un programa puede activar, como las ligaduras o las versalitas.
  - Not this: Una función de este programa.
  - Avoid: «función» sola; característica («característica»: FontForge and Microsoft. It is literal and in Spanish also means any trait of the design); feature; prestación («prestación», «atributo»: rarer; not needed).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/funciones-opentype); [Adobe help in Spanish](https://helpx.adobe.com/es/fonts/using/use-open-type-features.html); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes); 4 more in the JSON. 
- **Objection** (Translator, medium): “Feature” alone also names a parameter in the breeding texts («rasgo»). «Función» alone reads as a program function.
- **Answer.** The remark asks for what the entry already recommends: the full form always. [L192]
- **For the translator.** Never shorten to Feature / Función outside a list headed OpenType.
- **Today:** «features» 5 on screen, 8 for agents; «feature» 0 on screen, 2 for agents.
- **Pair** (as drafted): Same thing. The English study forbids "function" and the Spanish one «característica»: the literal rendering is wrong in both directions.
- **Proposals:** P166.

### upright

The vertical style of a family with an italic. Where: Project menu, delete dialog, export card, italic dialog.

- **English: Upright**. The normal style of the family, the one that is not italic.
  - Not this: A letter with round shapes, or a weight.
  - Avoid: "Regular" or "Normal" for the upright ("Regular" is a weight name); "Roman" as a label (roman is the trade synonym and just as correct, but it also names a script, a kind of serif and a start in this product's gallery); Round (a literal rendering of «Redonda»).
  - Sources: [OpenType name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name); [Google Fonts Knowledge, Italic](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/italic/content.md); [Google Fonts Knowledge, Regular and upright](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/regular_upright/content.md); 1 more in the JSON. 
- **Spanish: Redonda**. El estilo normal de la familia, el que no es cursiva. En la ayuda: romana.
  - Not this: Una letra de formas circulares ni un peso.
  - Avoid: recta; normal; mitad; «romana» como etiqueta.
  - Sources: [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/clase-de-letra); [FundéuRAE](https://www.fundeu.es/wp-content/uploads/2013/05/CursivasGuiaFundeu.pdf); [Gràffica](https://graffica.info/italic-vs-cursiva/); 5 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): «Redonda» is correct and is what I would write in Spain. In Mexico and much of Latin America the pair is «romana / itálica», and the entry forbids both without giving the reader a bridge.
- **Answer.** The definition no longer says vertical, since an upright can be slanted, and the bridge for readers in Mexico is in the hint. The start is now «Redondeada» (P042). [L193]
- **For the translator.** Noun and adjective in Spanish, feminine. French “romain” is masculine: every message with upright/italic must use select, never a spliced word.
- **Today:** «redonda» 28 on screen, 8 for agents; «redondo» 3 on screen, 1 for agents.
- **Pair** (as drafted): Same thing. Only the Spanish word collides inside the product (a starting point «Redonda», a stroke end «Redondo»).
- **Proposals:** P042, P134, P173.

### italic

The companion of the upright, with its own letter shapes. Where: Project menu, delete dialog, export card, italic dialog.

- **English: Italic**. The slanted companion of the upright, usually with letter shapes of its own.
  - Not this: The upright slanted by a number: that is an oblique.
  - Avoid: "Cursive" for the italic; oblique; "Italic" for the slant parameter.
  - Sources: [OpenType name table](https://learn.microsoft.com/en-us/typography/opentype/spec/name); [Google Fonts Knowledge, Italic](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/italic/content.md); [Google Fonts Knowledge, Regular and upright](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/regular_upright/content.md); 8 more in the JSON. 
- **Spanish: Cursiva**. La compañera de la redonda, casi siempre inclinada y con dibujo propio.
  - Not this: La redonda inclinada: eso es una oblicua.
  - Avoid: bastardilla; mitad; «itálica» como etiqueta.
  - Sources: [RAE and ASALE](https://www.rae.es/libro-estilo-lengua-española/clase-de-letra); [FundéuRAE](https://www.fundeu.es/wp-content/uploads/2013/05/CursivasGuiaFundeu.pdf); [Gràffica](https://graffica.info/italic-vs-cursiva/); 14 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): The word is right, but the «qué no es» is about the upright («La redonda no es una letra de formas circulares»). A cursive entry has to say that an oblique is not a cursive.
- **Answer.** The definition depended on the entry above it and the exclusion belonged to another entry. Both are rewritten. [L194]
- **For the translator.** The style, not the slant parameter. The word Italic in a style name is data.
- **Today:** «cursiva» 31 on screen, 11 for agents.
- **Pair** (as drafted): Same thing. An italic of this product can also be only slanted letters: both studies then ask for oblique / oblicua.
- **Proposals:** P134, P173.

### vendor-id

The four-character foundry code of the font file. Where: Metadata, checks.

- **English: Vendor ID**. Four characters that identify the foundry inside the font file.
  - Not this: A shop, or the name of the designer.
  - Avoid: Foundry code; Manufacturer.
  - Sources: none. The studies left this side open. The final term rests on the review: Five reviewers; Review.tsx opened (pattern of four characters, not NONE).
- **Spanish: Código de la fundición (Vendor ID)**. Cuatro caracteres que identifican en el archivo a quien hace la fuente.
  - Not this: Una tienda ni el nombre de quien diseña.
  - Avoid: proveedor; vendedor; «Vendor ID» solo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/fundicion-tipografica); [Patens](https://patens.design/es/audit). Gathered for the draft term, código de fundición. The final term rests on the review: Five reviewers; Review.tsx opened (pattern of four characters, not NONE).
- **Objection** (Translator, high): No English term, and the Spanish is not the English of today’s screen: “foundry code” would come back from any translator. Without the partner, the field’s value NONE and its help cannot be matched to the font format.
- **Answer.** The English side existed on screen and was missing here. That it may be left empty is not promised: the check complains about NONE, and changing that is for the plan. [L195]
- **For the translator.** Four-letter code in the OS/2 table of the font. “Vendor” is not a shop. The English name stays in brackets in Spanish, for whoever looks it up.
- **Today:** «vendor id» 3 on screen, 2 for agents.
- **Pair** (as drafted): Cannot be checked: the English study has no entry.
- **Proposals:** P039.

## Anatomy and proportions

### weight

The position on the weight axis, on the scale where Regular is 400. Where: Top bar axis, tester; nowhere else.

- **English: Weight**. How light or bold the whole style looks. On the usual scale, Regular is 400.
  - Not this: The thickness of a stem in units: that is Stem thickness.
  - Avoid: "weight" for a master; "weight" for the stem parameter.
  - Sources: [OpenType, Weight axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wght); [Glyphs, variable fonts](https://glyphsapp.com/learn/creating-a-variable-font); [Rival](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/weight/content.md). 
- **Spanish: Peso**. Lo fina o gruesa que se ve la letra en conjunto. En la escala habitual, Regular es 400.
  - Not this: El grosor de un asta en unidades: eso es «Grosor del asta».
  - Avoid: valor wght («Valor wght»: the four-letter tag is for code and files; keep it in the hint); Weight («Weight (wght)»: English in a Spanish screen); «peso» para un máster; «peso» para el grosor del asta.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 1 more in the JSON. 
- **Objection** (Type designer (Spanish), high): The definition is that of a position on an axis, copied from axis-position. Weight is how dark the letter looks because of its strokes; 400 is only its number.
- **Answer.** Conceded: the Spanish definition was that of the position on an axis, copied. [L196]
- **For the translator.** Not mass, not importance. Only the axis: the thickness of a stem, of a stroke and of a piece have terms of their own.
- **Today:** «peso» 33 on screen, 15 for agents; «pesos» 22 on screen, 13 for agents; «weight» 9 on screen, 16 for agents.
- **Pair** (as drafted): Same thing, and both studies draw the same border: weight is the axis position, thickness is a measure. Both studies also break their own rule by offering "Weight & contrast" / «Peso y contraste» as a fallback for the stroke group.
- **Proposals:** P016, P033.

### stem-thickness

The thickness of the vertical strokes of a master, in font units. Where: Parameters panel, proposals, tools of the agents (weight key).

- **English: Stem thickness**. How thick the vertical strokes are, in font units.
  - Not this: The weight axis, whose number is on another scale.
  - Avoid: "Weight" for the parameter; boldness; stem weight; shaft; pole.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Glyphs, variable fonts](https://glyphsapp.com/learn/creating-a-variable-font); 4 more in the JSON. 
- **Spanish: Grosor del asta**. Lo gruesos que son los trazos verticales, en unidades de la fuente.
  - Not this: El eje de peso, cuyo número va en otra escala.
  - Avoid: peso (for the measure); stem; palo; fuste; bastón («bastón», «fuste»: other names for the stem, not found as labels in the tools opened (`recalled`)).
  - Sources: [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Words of Type](https://wiki.wordsoftype.com/es/entry/asta); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 7 more in the JSON. Corrected: the draft said that no source has the compound. «Grosor del asta» is in Unos Tipos Duros.
- **Objection** (Type designer (Spanish), medium): The draft says the compound has no source. It has, with the article: «grosor del asta».
- **Answer.** The compound does have a Spanish source, with its article; the draft's note was wrong. The definition now defines the thickness and not the stem. [L197]
- **For the translator.** stem = main vertical stroke of a letter; not a plant, not “to stem”.
- **Today:** «peso (asta)» 1 on screen, 1 for agents; «grosor» 20 on screen, 13 for agents.
- **Pair** (as drafted): Same thing. No quotation in the Spanish study has the compound «grosor de asta»; it is built from «asta» and «grosor». The Spanish «asta» can be diagonal (Pepe), the English "stem" is vertical (Monotype); the parameter measures the vertical one.
- **Proposals:** P033.

### contrast

How far thin strokes depart from thick ones. Where: Parameters panel, proposals.

- **English: Contrast**. The difference between the thick and thin parts of a letter.
  - Not this: The difference between two colors or two tones.
  - Avoid: thick/thin ratio; sharpness; stress (that is the angle).
  - Sources: [Google Fonts Knowledge, Contrast](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/contrast/content.md); [Metaflop Modulator](https://www.metaflop.com/modulator). 
- **Spanish: Contraste**. Diferencia entre las partes gruesas y las finas de una letra.
  - Not this: La diferencia entre dos colores o dos tonos.
  - Avoid: grosor; modulación (as a synonym).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contraste); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); 2 more in the JSON. 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): It can be confused with contrast of color.
- **Answer.** The definition says between what; no other contrast is on screen but that of a finish, which carries its noun. [L198]
- **For the translator.** Between thick and thin strokes. Not colour contrast.
- **Today:** «contraste» 14 on screen, 8 for agents.
- **Pair** (as drafted): Same thing. The liquid species calls a comparable amount «Tensión».

### stress

The angle of the thick and thin parts in round letters. Where: Parameters panel, proposals.

- **English: Stress angle** (short: Stress). Where round letters get thin: 0 is vertical; negative, the oblique stress of a broad-nib pen.
  - Not this: A variation axis, or the slant of the letters.
  - Avoid: Axis (axis (Monotype, Google) is common in writing, but the product shows design axes on the same screen); modulation axis ("Modulation axis" was not found in any page read here); slant; "tilt" alone.
  - Sources: [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Google Fonts Knowledge, Contrast](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/contrast/content.md); 2 more in the JSON. 
- **Spanish: Ángulo de modulación** (short: Modulación). Por dónde se afinan las letras redondas: 0, en vertical; negativo, en oblicuo, como con pluma ancha.
  - Not this: Un eje de variación ni la inclinación de las letras.
  - Avoid: estrés («estrés», «tensión»: false friends of "stress"); «eje» para esto; tensión; «ángulo» solo.
  - Sources: [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); [Words of Type](https://wiki.wordsoftype.com/es/entry/eje-en-diseno-de-tipografias); 2 more in the JSON. Gathered for the draft term, eje de modulación. The final term rests on the review: TR, EN and 1ST; P063.
- **Objection** (Translator, medium): “Stress” reads as strain or accent; «eje» clashes with the variation axis. Length: 42 % longer in Spanish.
- **Answer.** «Eje» leaves the label because it already names the variation axis, and the sign is explained. [L199]
- **For the translator.** Angle of the thick–thin distribution. Never translate as tension, accent or emphasis.
- **Today:** «eje de modulación» 1 on screen, 1 for agents.
- **Pair** (as drafted): Same angle, different image: English names the angle, Spanish the axis. "Modulation axis" was not found in any English page and «estrés» is a false friend, so neither may be translated. «Eje» keeps the collision with the variation axis that the map flags.
- **Proposals:** P063.

### terminal

The end of a stroke that has no serif. Where: Parameters panel, letter editor.

- **English: Terminal**. The end of a stroke that has no serif, such as the tips of c.
  - Not this: A serif, or a command line.
  - Avoid: finial; finish; ending; tip.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); [Rival](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/terminal/content.md). 
- **Spanish: Terminal (el terminal)**. La punta de un trazo que no lleva serifa, como las de la c.
  - Not this: Una serifa ni la línea de comandos.
  - Avoid: remate («remate»: Canva (Mexico) pairs it with terminal; Domestika (Spain) uses it for "finial"; one Glyphs tutorial uses it for the end of the a); final; extremo; finial; «la terminal».
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/terminal); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); 6 more in the JSON. 
- **Objection** (Translator, medium): In both languages also a computer terminal, and the text about MCP in the same interface shows a command to run in one.
- **Answer.** The example supplies what was missing. The clash with a computer's terminal is real in one passage only, about agents: there it must say "command line" / «línea de comandos». [L200]
- **For the translator.** End of a stroke. Masculine in Spanish, always: «el terminal». A computer’s is “command line” / «línea de comandos».
- **Today:** «terminal» 6 on screen, 9 for agents; «puntas» 13 on screen, 11 for agents; «cómo termina el trazo» 2 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. Minority counter-uses exist on both sides: Google counts serifed ends as terminals, the RAE style book lists «terminal» as a name of the serif.
- **Proposals:** P029, P042, P069.

### serif

The small stroke that finishes a main stroke. Where: Parameters panel, starting points.

- **English: Serif**. The small stroke that finishes a main stroke.
  - Not this: Any end of a stroke: without a serif, it is a terminal.
  - Avoid: finial; foot.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); 2 more in the JSON. 
- **Spanish: Serifa**. Pequeño trazo que acaba los extremos de las astas.
  - Not this: Cualquier punta de un trazo: sin serifa, es un terminal.
  - Avoid: patín («patín»: Latin America, according to Words of Type; Lo Celso (Argentina) glosses serif with it); gracia («gracia»: understood, less frequent according to the same source); pie; serif (as a noun in labels); «remate» como etiqueta.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/serifa); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [Unos Tipos Duros](https://www.unostiposduros.com/taller-de-tipografia-digital-2-conceptos-basicos/); 9 more in the JSON. 
- **Objection** (Type designer (Spanish), low): «Serifa» is right for one meaning per word. But «remate» is not only traditional: it is the working word in Mexico, Argentina and Spain, so it belongs in the hint and the search, not just among the forbidden.
- **Answer.** «Remate» goes into the search aliases; it is not the label, because half the trade uses it for any stroke ending. [L201]
- **For the translator.** The small stroke at the end of a stem.
- **Today:** «serifa» 16 on screen, 8 for agents; «serifas» 12 on screen, 7 for agents; «remate» 4 on screen, 1 for agents.
- **Pair** (as drafted): Same thing. Spanish evidence is a tie (6 against 6 for «remate» and others); it wins because nobody uses it for a bare stroke end.
- **Proposals:** P029.

### terminals-serifs-group

The knob group that holds how strokes end, and today also cuts, stencil, branches, webs, drips and hooks. Where: Parameters panel, variations, Criadero locks.

- **English: Serifs & terminals**. How strokes end, with a serif or without one.
  - Not this: Cuts, webs or drips: those are in Shape and Ornament.
  - Avoid: Finials; Endings; "Terminals" alone as the heading.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/); [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); 2 more in the JSON. Gathered for the draft term, Terminals & serifs. The final term rests on the review: EN; P029.
- **Spanish: Serifas y terminales**. Cómo acaban los trazos, con serifa o sin ella.
  - Not this: Cortes, telarañas ni goteos: eso está en Forma y en Ornamento.
  - Avoid: Remates («Remates»: for one half of the sources it means serifs only, for the other half it means ends without serif. The group holds both); Finales.
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); [Glyphs](https://glyphsapp.com/es); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); 4 more in the JSON. Gathered for the draft term, Terminales y serifas. The final term rests on the review: EN; P029.
- **Objection** (First-time user, medium): The English definition explains «terminal» by «serif», a second unknown word. Spanish «con qué corte» is unexplained.
- **Answer.** The serif leads because it decides whether the terminal cut acts. The shorter «Terminaciones» has fewer sources. [L202]
- **For the translator.** Heading of a group of parameters. Plural nouns.
- **Today:** «remates» 39 on screen, 27 for agents.
- **Pair** (as drafted): Same two words in both languages.
- **Proposals:** P029, P030.

### serif-kinds

The options of the serif parameter. Where: Parameters panel.

- **English: None; Slab; Bracketed**. The three kinds of serif. Bracketed: a curve joins the serif to the stem; its size is set below, and at 0 there is none.
  - Not this: A genre of typeface or a style of the family.
  - Avoid: "Egyptian" beside "Slab" ("Egyptian" and "Clarendon" are older names for slab, still understood, less descriptive); "Roman" for a serif.
  - Sources: [Google Fonts Knowledge, Slab serif](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/slab_serif_egyptian_clarendon/content.md); [Fonts.com, Anatomy of a character](https://www.myfonts.com/pages/fontscom-learning-fontology-level-1-type-anatomy-anatomy/). 
- **Spanish: Sin serifa; Egipcia; Con curva**. Las tres clases de serifa. «Con curva»: una curva une la serifa al asta; su tamaño se ajusta debajo, y a 0 no hay curva.
  - Not this: Un género de tipografía ni un estilo de la familia.
  - Avoid: slab («slab»: TypeType, in a translated glossary; the Spanish Wikipedia uses it beside «egipcio». English, and the product says «Egipcia» in the start of the same shape); bracket; mecana («mecana»: another trade name for the same class (`recalled`)); serifa cuadrada; «Romana» para una serifa.
  - Sources: [Letrástica](https://www.letrastica.com/es/glosario-typecooker); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [TypeType](https://typetype.org/es/typography-terms/). Gathered for the draft term, sin serifa / egipcia / romana, con enlace curvo. The final term rests on the review: starts.ts:42 opened.
- **Objection** (Type designer (Spanish), high): «Romana» is not a kind of serif. For half the readers it is the upright, and for all of them a genre, a start in the gallery and a script.
- **Answer.** False in one start that explains itself, rather than ambiguous everywhere: "Roman" / «Romana» also names the upright, a genre and one of the starts. (Ruling 9.) [L203]
- **For the translator.** Values of the parameter Serifs. “None” agrees with serifs. “Bracketed” is not “in brackets” (entre paréntesis).
- **Today:** «slab» 3 on screen, 2 for agents; «romana» 8 on screen, 7 for agents; «egipcia» 2 on screen, 2 for agents; «sin serifa» 2 on screen, 1 for agents.
- **Pair** (as drafted): Third option: English names the join (Bracketed), Spanish the class (Romana). Same shapes, different criterion.
- **Proposals:** P041.

### counter

White space inside a letter. Where: Messages, hints of webs, tools of the agents.

- **English: Counter**. The white space inside a letter, closed as in “o” or partly open as in “n”.
  - Not this: The gap between two letters, or something that counts.
  - Avoid: hole; loop (the lower part of a double-storey g); "opening" for the counter.
  - Sources: [Google Fonts Knowledge, Counter](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/counter/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions). 
- **Spanish: Contraforma**. Espacio blanco dentro de una letra, cerrado como en la «o» o abierto como en la «n».
  - Not this: El espacio entre dos letras.
  - Avoid: contador («contador»: FontForge and BirdFont. A mistranslation of "counter"); contrapunzón («contrapunzón»: Alcaraz (Mexico), Kane, Unos Tipos Duros. The punch-cutting tool, extended to the shape); «hueco» para la contraforma; ojo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contraforma); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); 7 more in the JSON. 
- **Objection** (Translator, medium): English says the counter is the space enclosed by the bowl, so “n” has none; Spanish includes the open one of the n. The lab’s judge measures both.
- **Answer.** The English defined the bowl first and left out open counters. Rewritten to the reach of the Spanish. [L204]
- **For the translator.** Not a counter that counts, not a shop counter: the most likely mistranslation of the whole set (contador).
- **Today:** «contraforma» 4 on screen, 4 for agents; «contraformas» 4 on screen, 4 for agents.
- **Pair** (as drafted): Same thing. «Contador» and "counter" are false friends.

### aperture

How open c, e, a and s end. Where: Parameters panel.

- **English: Aperture**. The gap between the stroke ends of partly open letters such as c, e, a and s.
  - Not this: The counter, which is all the white inside.
  - Avoid: opening; hole.
  - Sources: [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions). 
- **Spanish: Apertura**. Lo abierto que queda hacia fuera el blanco de letras como c, e, a y s.
  - Not this: La contraforma, que es el blanco entero.
  - Avoid: abertura; hueco.
- **Objection** (First-time user, high): EN «The aperture is its opening» has a pronoun with nothing before it: it was cut from another sentence and defines nothing. Spanish is empty.
- **Answer.** Conceded: one half was a sentence cut from another and the other was empty. [L205]
- **For the translator.** Not a camera aperture. In Spanish «apertura» is also an opening ceremony: with a value it is clear.
- **Today:** «apertura» 3 on screen, 3 for agents.
- **Pair** (as drafted): Cannot be checked: the Spanish study has no entry; «Apertura» is today's label.

### overshoot

How far round letters pass the flat ones. Where: Parameters panel, proposals, tools of the agents.

- **English: Overshoot**. How far round and pointed letters go past the flat ones, so that they look the same height.
  - Not this: A mistake in the drawing.
  - Avoid: optical compensation; overflow; overhang.
  - Sources: [Google Fonts Knowledge, Overshoot](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/overshoot/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [FontForge glossary](https://fontforge.org/docs/glossary.html); 1 more in the JSON. 
- **Spanish: Rebasamiento**. Lo poco que una letra redonda o en punta sobrepasa la línea para que se vea igual de alta que una recta.
  - Not this: Un error del dibujo.
  - Avoid: overshot; voladizo («voladizo»: TypeType, translated; an architecture term); desborde; compensación óptica («compensación óptica»: the general family of corrections, of which this is one); «overshoot» como etiqueta.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/hinting-postscript-autohinting); [Isopixel](https://isopixel.net/2015/02/22/tipografias-ilusiones-opticas/); [Universitat Politècnica de València](https://riunet.upv.es/server/api/core/bitstreams/2d8b284d-ec49-41a7-bd41-abd67eb84e50/content); 5 more in the JSON. 
- **Objection** (First-time user, medium): The definitions are good, among the best here. The words are not: «overshoot» suggests an error and «rebasamiento» a traffic limit.
- **Answer.** The trade word stays because every manual uses it. "Extra height of round letters" describes only half: they also go below the baseline. [L206]
- **For the translator.** How far round letters pass the line. Not an error.
- **Today:** «overshoot» 1 on screen, 5 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P034, P046.

### curve-thickness

How much thicker curved strokes are than straight ones. Where: Parameters panel.

- **English: Curve compensation**. How much thicker curves are than straight stems, so that both look alike.
  - Not this: Overshoot, which is about height.
  - Avoid: Curve thickness; Optical compensation; Round compensation.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [FontLab manual, Briem, Verticals](https://help.fontlab.com/fontlab/8/tutorials/briem/2-0-basics/briem-2-05-verticals/). Corrected: the draft said that the name has no source and forbade it. It is a heading of the FontLab manual.
- **Spanish: Compensación de curvas**. Cuánto más gruesa es una curva que un asta recta para que las dos se vean iguales.
  - Not this: El rebasamiento, que trata de la altura.
  - Avoid: compensación óptica; grosor de las curvas.
  - Sources: [Unos Tipos Duros, third workshop, describes the need and gives no name](https://www.unostiposduros.com/taller-de-tipografia-digital-3-efectos-opticos/). The Spanish is the label of today and the partner of the English; no source has the compound.
- **Objection** (Type designer (Spanish), medium): The Spanish is empty. The need is well described in Spanish: horizontal extremes of round letters must be thicker than straight stems.
- **Answer.** The entry forbade the attested name for want of a source, and the source exists. [L207]
- **For the translator.** Relative to straight strokes.
- **Today:** «compensación de curvas» 1 on screen, 1 for agents.
- **Pair** (as drafted): Cannot be checked: the Spanish study has no entry.
- **Proposals:** P036, P046.

### x-height

Height of the flat lowercase. Where: Parameters panel, canvas lines.

- **English: x-height**. The height of flat lowercase letters such as x, measured from the baseline.
  - Not this: The height of b, d or h: that is the ascender.
  - Avoid: "X height" or "x height", without the hyphen.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md); [Metaflop Modulator](https://www.metaflop.com/modulator). 
- **Spanish: Altura de x**. Altura de las minúsculas sin lo que sube o baja, medida en la x.
  - Not this: La altura de b, d o h: eso son las ascendentes.
  - Avoid: ojo medio («ojo medio»: Unos Tipos Duros (Spain); the older workshop term); altura equis; x-height.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/altura-de-x); [Glyphs](https://glyphsapp.com/es/learn/font-info-settings-in-glyphs-mini); [Unos Tipos Duros](https://www.unostiposduros.com/taller-de-tipografia-digital-2-conceptos-basicos/); 6 more in the JSON. 
- **Objection** (Translator, medium): The English definition (“is that of a flat lowercase letter”) does not stand alone: “that” has lost its noun.
- **Answer.** The English fragment is completed. [L208]
- **For the translator.** x is the letter x, not a variable: keep it lower case even at the start of a sentence.
- **Today:** «altura de x» 9 on screen, 9 for agents; «altura x» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P061.

### cap-height

Height of the flat capitals. Where: Parameters panel, canvas lines.

- **English: Cap height**. The height of flat capitals such as H, measured from the baseline.
  - Not this: The ascender, which is often a little taller.
  - Avoid: caps height; capital height.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md); [Google Fonts Knowledge, Cap height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/cap_height/content.md); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md); 3 more in the JSON. 
- **Spanish: Altura de mayúsculas**. Altura de las mayúsculas planas, medida en la H.
  - Not this: Las ascendentes, que suelen ser algo más altas.
  - Avoid: altura de versales («altura de versales», «altura de caja alta»: publishing usage, not found in the type tools opened (`recalled`)); altura de capitales; cap height.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/altura-de-mayusculas); [Glyphs](https://glyphsapp.com/es/learn/font-info-settings-in-glyphs-mini); [TypeType](https://typetype.org/es/typography-terms/). 
- **Objection** (Translator, medium): Same broken English (“cap height, of a flat capital”). 10 characters against 20 in Spanish: twice as long. Length: 100 % longer in Spanish.
- **Answer.** The English fragment is completed. [L209]
- **For the translator.** cap = capital letter.
- **Today:** «altura de mayúsculas» 5 on screen, 5 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P061.

### ascender

Drawn height of b, d, h. Where: Parameters panel, canvas lines.

- **English: Ascender**. How far letters such as b, d and h rise above the baseline.
  - Not this: The ascent of the font file, which sets the line spacing.
  - Avoid: ascent; "ascender height" beside "ascender".
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md); [OpenType OS/2](https://learn.microsoft.com/en-us/typography/opentype/spec/os2). Gathered for the draft term, Ascender height. The final term rests on the review: EN, ED, TR and ES; P061.
- **Spanish: Ascendentes**. Hasta dónde suben letras como b, d y h, desde la línea base.
  - Not this: El límite superior del archivo de fuente, que fija el interlineado.
  - Avoid: ascenso («ascenso»: FontForge, for the vertical metric of the font, a different thing); palo alto; ascender.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ascendente); [TypeType](https://typetype.org/es/typography-terms/); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); 2 more in the JSON. Gathered for the draft term, ascendente. The final term rests on the review: EN, ED, TR and ES; P061.
- **Objection** (Type designer (Spanish), medium): The knob is a height, and the definition describes a part of the letter. The note also says the noun is feminine as if settled: Spanish schools write it masculine.
- **Answer.** Both languages now name the measure, with the short label of the editors. The gender is no longer fixed by the entry; the plural avoids it. [L210]
- **For the translator.** Measure, singular in English, about a plural in Spanish: messages must not put a verb straight after it («Ascendentes quedaría…» is wrong today).
- **Today:** «ascendentes» 5 on screen, 4 for agents; «ascendente» 9 on screen, 8 for agents.
- **Pair** (as drafted): Same thing. English labels the measure ("Ascender height"), Spanish the part.
- **Proposals:** P061.

### descender

Drawn depth of g, p, q. Where: Parameters panel, canvas lines.

- **English: Descender**. How far letters such as g and p go below the baseline. The number is negative.
  - Not this: The descent of the font file, which sets the line spacing.
  - Avoid: descent; descender depth.
  - Sources: [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md). Gathered for the draft term, Descender depth. The final term rests on the review: ED, EN and ES; P061.
- **Spanish: Descendentes**. Hasta dónde bajan letras como g y p desde la línea base. El número es negativo.
  - Not this: El límite inferior del archivo de fuente, que fija el interlineado.
  - Avoid: descenso («descenso»: metric, not anatomy); cola (which is another part); descender.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/descendente); [Canva](https://www.canva.com/es_mx/aprende/glosario-ilustrado-con-terminos-tipograficos-importantes/); [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); 1 more in the JSON. Gathered for the draft term, descendente. The final term rests on the review: ED, EN and ES; P061.
- **Objection** (Type designer (Spanish), medium): Same gap as in the ascender, and worse: the stored value is negative, so lowering the slider lengthens the descender. The entry says nothing of it.
- **Answer.** "Depth" goes: with a negative number it is a double negative. [L211]
- **For the translator.** See ascender. Say whether the number is negative.
- **Today:** «descendentes» 4 on screen, 3 for agents; «descendente» 4 on screen, 3 for agents.
- **Pair** (as drafted): Same thing. "Descender depth" is the English study's own wording.
- **Proposals:** P061.

### baseline

The line letters stand on. Where: Canvas lines, layout of a piece.

- **English: Baseline**. The line the letters sit on.
  - Not this: A point to compare changes with.
  - Avoid: base line; "baseline" for a comparison.
  - Sources: [Google Fonts Knowledge, X-height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/x_height/content.md); [Google Fonts Knowledge, Cap height](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/cap_height/content.md); [Google Fonts Knowledge, Ascenders and descenders](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/ascenders_descenders/content.md); 1 more in the JSON. 
- **Spanish: Línea base**. Línea imaginaria sobre la que se apoyan las letras.
  - Not this: Un punto con el que comparar cambios.
  - Avoid: punto de referencia («punto de referencia»: BirdFont; wrong); renglón; baseline.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); 6 more in the JSON. 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): «Línea de base», which Argentina and Glyphs write.
- **Answer.** Both are read without doubt; the shorter one is kept. [L212]
- **For the translator.** Typography. The lab also has a comparison point: do not call that a baseline.
- **Today:** «línea base» 6 on screen, 2 for agents.
- **Pair** (as drafted): Same thing. Both studies refuse the word for the comparison point of the notices.
- **Proposals:** P061, P137.

### width

How narrow or wide the letters are. Where: Parameters panel; not the pixels of a piece nor the advance.

- **English: Width**. How narrow or wide the letters are, from condensed to extended.
  - Not this: The advance width of one glyph, or the width of a piece in pixels.
  - Avoid: stretch (a CSS word that suggests distortion); expansion; "expanded" next to "extended" (choose "extended").
  - Sources: [OpenType, Width axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_wdth); [Google Fonts Knowledge, Width](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/width/content.md). 
- **Spanish: Ancho**. Lo ancha o estrecha que es la letra en relación con su altura.
  - Not this: El ancho de avance de un glifo ni el ancho de una pieza en píxeles.
  - Avoid: anchura («anchura»: Gràffica, Unos Tipos Duros (Spain); correct. «Ancho» is the name of the axis in every source opened); espesor; tamaño.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ancho); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); 2 more in the JSON. 
- **Objection** (Translator, low): Three senses (letters, glyph, image) are split by P062.
- **Answer.** The three senses are told apart by P062. [L213]
- **For the translator.** Of the letters. Use the full form for the glyph (advance width) and for the piece (width in px).
- **Today:** «ancho» 12 on screen, 7 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P062.

### proportions-group

The knob group for heights and width. Where: Parameters panel, variations, Criadero locks.

- **English: Proportions**. The heights and the width that set the frame of the letters.
  - Not this: The thickness of the strokes.
  - Avoid: Metrics; Dimensions.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator). 
- **Spanish: Proporciones**. Las alturas y el ancho de las letras.
  - Not this: El grosor de los trazos.
  - Avoid: Métricas; Medidas.
- **Objection** (Translator, medium): The English definition is that of Width, copied. No Spanish one.
- **Answer.** The definition was that of Width, copied, and the Spanish was empty. [L214]
- **For the translator.** Heading, plural.
- **Today:** «proporciones» 11 on screen, 7 for agents.
- **Pair** (as drafted): Same thing on its face; the Spanish label has no entry of its own.
- **Proposals:** P047.

### slant

Leaning the upright letters by some degrees. Where: Parameters panel, liquid species.

- **English: Slant**. The angle at which the letters lean, with their shapes unchanged. The result is an oblique; for an italic, use “Create italic”.
  - Not this: An italic, or the stress angle.
  - Avoid: "Italic" for the parameter; tilt; inclination; skew (the raw geometric operation).
  - Sources: [OpenType, Slant axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_slnt); [OpenType, Italic axis](https://learn.microsoft.com/en-us/typography/opentype/spec/dvaraxistag_ital); [Prototypo API](https://doc.prototypo.io/); 1 more in the JSON. 
- **Spanish: Inclinación**. Ángulo que las letras se apartan de la vertical, sin cambiar su dibujo. El resultado es una oblicua; para una cursiva, usa «Crear cursiva».
  - Not this: Una cursiva ni el ángulo de modulación.
  - Avoid: itálica (in labels); bastardilla; slant; sesgo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/italica); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); [Glyphs](https://glyphsapp.com/es); 6 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): «Ángulo que se tumba la letra» is not good Spanish and does not say from what. The good part is the note that inclining gives an oblique; «oblicua» then needs its own entry, because the italic entry depends on it too.
- **Answer.** The Spanish sentence was not grammatical and left out the oblique. [L215]
- **For the translator.** Noun here; “to slant” is a verb in one error message.
- **Today:** «inclinación» 6 on screen, 3 for agents.
- **Pair** (as drafted): Same thing. The Spanish definition also covers cursiva and oblicua; English keeps Italic angle for the metadata field.
- **Proposals:** P031, P173.

### stroke-group

The knob group for thickness, contrast and stress. Where: Parameters panel, variations, Criadero locks.

- **English: Thickness & contrast**. How thick the strokes are and how that changes.
  - Not this: The weight axis, or a color.
  - Avoid: Color; Stroke; tone; darkness; "Weight" as this heading.
  - Sources: [Google Fonts Knowledge, Color](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/color/content.md); [Literal use](https://handbook.glyphsapp.com/single-page/); [Literal use](https://help.fontlab.com/fontlab/8/whats-new/whats-new-10-glyphs-fonts/); 2 more in the JSON. Gathered for the draft term, Stroke. The final term rests on the review: Five reviewers refuse or amend.
- **Spanish: Grosor y contraste**. Lo gruesos que son los trazos y cuánto varían.
  - Not this: El eje de peso ni un color.
  - Avoid: Color («Color»: in type it is the grey of a block of text, a result of weight, spacing and leading; to a newcomer it is a colour picker); Trazo; Mancha; Gris («gris tipográfico»: Pepe (Argentina), the clearest name for the texture. «mancha»: Calmagráfica (Spain), the printed area); «Peso» como este título.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/color); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Calmagráfica](https://calmagrafica.es/blog/tipografia/ojo-mancha/); 1 more in the JSON. Gathered for the draft term, Trazo. The final term rests on the review: Five reviewers refuse or amend.
- **Objection** (Type designer (Spanish), high): «Trazo» fails the glossary's own rule of one meaning per word: it is already the skeleton with thickness, a tool and a grade of the letter. In the trade a «trazo» is any part of a letter, so the heading says nothing.
- **Answer.** So that Weight / Peso names only the axis. (Ruling 6.) [L216]
- **For the translator.** Heading over stem thickness, contrast and stress. Two nouns and “&”, as in the other headings of two halves; never Weight.
- **Today:** «color» 15 on screen, 8 for agents.
- **Pair** (as drafted): Same thing. In both languages the word also names the line with thickness (term skeleton-stroke).
- **Proposals:** P028, P065.

### join-thickness

The share of the thin stroke that is kept where an arch leaves the stem (1 = no thinning). Where: Parameters panel, proposals.

- **English: Join thickness**. How thick a stroke stays where it meets a stem. 1 = no thinning; lower keeps joins from looking dark.
  - Not this: An ink trap, or the space between two letters.
  - Avoid: "Thinning" on a scale that runs the other way; Ink trap; Union; Junction.
  - Sources: [Design with FontForge, glossary](http://designwithfontforge.com/en-US/Glossary.html); [Type and Media, Westeinde](http://typemedia2013.com/westeinde.html); [Rival](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); 2 more in the JSON. 
- **Spanish: Grosor en las uniones**. Cuánto conserva un trazo donde entra en un asta. 1 = sin adelgazar; con menos, la unión no se ve oscura.
  - Not this: Una trampa de tinta ni el espacio entre dos letras.
  - Avoid: adelgazamiento (while 1 means none); nudos («nudos»: Unos Tipos Duros, for the dark spots themselves; the product uses «Nudos» for something else); trampa de tinta.
  - Sources: [Eugenio Vega](http://www.eugeniovega.es/asignaturas/digital/digital.pdf); [Federico Lábaque](https://diseniador.com/estudiemos/); [Unos Tipos Duros](https://www.unostiposduros.com/taller-de-tipografia-digital-3-efectos-opticos/); 2 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): The label is honest about the number, but «0,7» still does not say of what. The trade also distinguishes a gradual joining from an abrupt one, and this knob acts on the first.
- **Answer.** Both languages now give the direction of the number. [L217]
- **For the translator.** join = place where two strokes meet; not “unirse”.
- **Today:** «adelgazamiento en uniones» 1 on screen, 1 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P035, P045, P046.

## Spacing

### advance-width

The full horizontal room of one glyph. Where: Letter fields, letter canvas.

- **English: Advance width** (short: Advance). The full horizontal space a glyph takes: the drawing plus the space on its left and right.
  - Not this: The width of the drawing alone.
  - Avoid: "Width" alone for a glyph ("width" (RoboFont); advancement; total width.
  - Sources: [OpenType hmtx](https://learn.microsoft.com/en-us/typography/opentype/spec/hmtx); [Apple hmtx](https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6hmtx.html); [FontForge glossary](https://fontforge.org/docs/glossary.html); 1 more in the JSON. 
- **Spanish: Ancho de avance** (short: Avance). Lo que ocupa un glifo en la línea: el dibujo más el espacio de cada lado. Marca dónde empieza el siguiente.
  - Not this: El ancho del dibujo solo.
  - Avoid: anchura total; set; avance horizontal; advance; «ancho» solo para un glifo.
  - Sources: [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [HT Letterspacer tutorial](https://letterspacer.htfonts.com/tutorial/es.html). 
- **Objection** (Type designer (English), none raised; the strongest one tried): "Set width" and bare "width", as RoboFont says.
- **Answer.** The full form is needed, because Width is a parameter. [L218]
- **For the translator.** «avance» alone is also progress: short form only next to a number.
- **Today:** «avance» 11 on screen, 4 for agents; «ancho y márgenes» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. Spanish rests on one source on each side (medium).
- **Proposals:** P062.

### vertical-metrics

The heights that the file declares for its lines: ascender, descender and line gap. Where: Export of an upright with its italic; checks of the line height.

- **English: Vertical metrics**. The heights a program uses to place lines of text.
  - Not this: Proportions, the sidebearings, or the metrics for vertical writing (the vmtx table).
  - Avoid: "Metrics" alone.
  - Sources: [Google Fonts guide](https://googlefonts.github.io/gf-guide/metrics.html); [Glyphs](https://glyphsapp.com/learn/vertical-metrics); [The collision](https://learn.microsoft.com/en-us/typography/opentype/spec/vmtx).
- **Spanish: Métricas verticales**. Las alturas con las que un programa coloca las líneas de texto.
  - Not this: Las proporciones, los espacios laterales ni las métricas de la escritura vertical (tabla vmtx).
  - Avoid: medidas verticales; «métricas» a secas.
  - Sources: [Glyphs Mini in Spanish](https://glyphsapp.com/es/learn/font-info-settings-in-glyphs-mini); [Estudio 2A](https://estudio2a.ar/apuntes/36-apunte-cuerpo-tipografico/); [The collision](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po).
- **Objection** (Second reader of the copy pass, medium): In the OpenType specification the "Vertical metrics table" is vmtx, for text set vertically, so the exact term already names something else. And Glyphs Mini, in Spanish, puts the cap height and the x-height under «Métricas verticales», which here are proportions.
- **Answer.** The term stands. The lab exports no vertical writing, and for the heights that space the lines Google Fonts and Glyphs use these words, with the same rule as our message: one set for the whole family. The definition says what they do, and vertical writing is now in what it is not.
- **For the translator.** The usual name in the trade. «Métricas» alone stays forbidden.
- **Pair**: Same thing.

### sidebearing

The space on each side of a glyph: the value, and the adjustment added to it. Where: Letter fields, spacing mode, letter canvas, proposals.

- **English: Left sidebearing; Right sidebearing** (short: Left; Right). The space between the drawing and the edge of its advance width. It can be negative.
  - Not this: Kerning, which acts on one pair only.
  - Avoid: margin (margin (RoboFont), friendly but shared with page layout and CSS); padding; side space; LSB; RSB; side bearing.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [Briem, glossary in the FontLab manual](https://help.fontlab.com/fontlab/8/tutorials/briem/7-0-glossary/briem-7-01-glossary/); 2 more in the JSON. 
- **Spanish: Espacio lateral izquierdo; Espacio lateral derecho** (short: Izq.; Der.). Blanco entre el dibujo y el borde de su ancho de avance. Puede ser negativo.
  - Not this: El kerning, que actúa sobre un solo par.
  - Avoid: prosa («prosa»: Unos Tipos Duros and UOC (Spain) use «prosas» for sidebearings, while the RAE, Rivas and Canva use «prosa» for tracking. Unsafe in both senses. Corrected: the citation check found that the RAE uses it for the space built into the font); aproche; flanco; margen; sidebearing; métrica.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/espacios-laterales); [Glyphs](https://glyphsapp.com/es/learn/creating-a-pixel-font-in-glyphs-mini); [Javier Alcaraz](https://revista925taxco.fad.unam.mx/index.php/2017/08/16/disenar-lo-invisible/); 4 more in the JSON. Gathered for the draft term, espacio lateral izquierdo / derecho. The final term rests on the review: ED and TR; P082.
- **Objection** (First-time user, medium): The English definition uses «advance width». The term itself is opaque in English and clear in Spanish («espacio lateral»).
- **Answer.** The short forms are Left and Right, never LSB. What changes one letter is an adjustment and is written beside the value. [L219]
- **For the translator.** Two whole messages, left and right; do not build them from side + noun.
- **Today:** «margen» 12 on screen, 4 for agents; «márgenes» 9 on screen, 2 for agents; «lsb» 6 on screen, 8 for agents; «rsb» 6 on screen, 8 for agents; «izq.» 3 on screen, 2 for agents; «der.» 3 on screen, 2 for agents; «aire» 5 on screen, 2 for agents.
- **Pair** (as drafted): Same thing. English also names the delta (sidebearing adjustment); the Spanish study does so only through «ajuste» (68).
- **Proposals:** P082, P166.

### spacing

The multiplier of every sidebearing, and the activity. Where: Parameters panel, spacing mode.

- **English: Overall spacing**. Multiplies every sidebearing and the word space. 1 = as they are.
  - Not this: Tracking, which only changes the text on screen, or line height.
  - Avoid: "Spacing" alone for this parameter; "Tracking" for this parameter; letter-spacing; "kerning" for this.
  - Sources: [Google Fonts Knowledge, Spacing](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/spacing/content.md); [Google Fonts Knowledge, Tracking](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/tracking_letter_spacing/content.md); [Rival](http://designwithfontforge.com/en-US/Spacing_Metrics_and_Kerning.html). Gathered for the draft term, Spacing. The final term rests on the review: TR and EN; P091.
- **Spanish: Espaciado general**. Multiplica todos los espacios laterales y el espacio entre palabras. 1 = como están.
  - Not this: El tracking, que solo cambia el texto en pantalla, ni la interlínea.
  - Avoid: «Espaciado» solo para este parámetro; interletraje («interletraje»: for some it is kerning, for others tracking. See kerning); métricas; separación.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/espaciado); [Unos Tipos Duros](https://disseny.recursos.uoc.edu/materials/tipografia-avan/es/4-6-5-espaciado/); [Criterion](https://criteriondg.info/wordpress/como-crear-tipografias/); 4 more in the JSON. Gathered for the draft term, espaciado. The final term rests on the review: TR and EN; P091.
- **Objection** (Translator, medium): English: the space itself. Spanish: the act of adjusting it («Ajuste del blanco…»).
- **Answer.** One language defined the space and the other the act. The parameter gets its own name, so that «espaciado» stays the activity. [L220]
- **For the translator.** A parameter of the whole typeface. The activity is «espaciado», in lower case and inside a sentence. Not «interlineado» (line height).
- **Today:** «espaciado» 12 on screen, 4 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P032, P091, P092, P095.

### spacing-mode

The mode where sidebearings and kerning are edited. Where: Mode bar, command palette, shortcuts.

- **English: Spacing & kerning**. Set the space around each letter, then fix the pairs that still look wrong.
  - Not this: Tracking or line height.
  - Avoid: Rhythm; Metrics (includes vertical metrics); "Spacing" alone for the mode.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [Google Fonts Knowledge, Rhythm](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/rhythm/content.md); [Rival](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); 2 more in the JSON. 
- **Spanish: Espaciado y kerning**. Ajusta el blanco a los lados de cada letra y después los pares que sigan viéndose mal.
  - Not this: El tracking ni la interlínea.
  - Avoid: Ritmo (as the label); Métricas; «Espaciado» solo para el modo.
  - Sources: [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); [Unos Tipos Duros](https://disseny.recursos.uoc.edu/materials/tipografia-avan/es/4-6-5-espaciado/); [PampaType](https://blog.pampatype.com/es/rhythm-in-type-design); 2 more in the JSON. Gathered for the draft term, Espaciado. The final term rests on the review: Five reviewers converge; P001.
- **Objection** (Type designer (Spanish), medium): One bare «Espaciado» would name the mode, a parameter and a proof sheet. The trade names the two steps together, in this order.
- **Answer.** Conceded: the Spanish promised half. [L221]
- **For the translator.** Name of a mode and of an agent’s role: both halves in both languages. 17 characters against 19.
- **Today:** «ritmo» 25 on screen, 8 for agents.
- **Pair** (as drafted): English names both tasks, Spanish the first only.
- **Proposals:** P001, P032.

### kerning

The correction between two given letters. Where: Spacing mode, parameters panel, export, agents.

- **English: Kerning**. Adjusts the space between two particular letters, such as T and o.
  - Not this: Space added to every letter.
  - Avoid: "kern" as a noun; pair spacing.
  - Sources: [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [FontForge glossary](https://fontforge.org/docs/glossary.html); 3 more in the JSON. 
- **Spanish: Kerning**. Corrección del espacio entre dos letras concretas que juntas quedan mal, como A y V.
  - Not this: Espacio añadido a todas las letras.
  - Avoid: interletraje («interletraje»: FontForge, BirdFont, Canva. The same word means tracking for the RAE and Words of Type); acoplamiento («acoplamiento»: RAE, Criterion, Rivas, Alcaraz (Spain and Mexico). Correct Spanish, known to readers of the books, not used in the tools opened. Corrected: the Glyphs home page does use it, beside kerning); compensación («compensación»: RAE, as an alternative; too general); kern.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/kerning); [Glyphs](https://glyphsapp.com/es); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 10 more in the JSON. 
- **Objection** (Type designers, both, none raised; the strongest one tried): "Pair spacing" and "letterfit"; «acoplamiento» and «interletraje».
- **Answer.** The English ones do not name the values of a pair, «acoplamiento» is known only from books and «interletraje» is ambiguous; every editor says kerning. [L222]
- **For the translator.** Not translated in Spanish. German „Unterschneidung“ is 15 characters.
- **Today:** «kerning» 28 on screen, 21 for agents; «kerner» 1 on screen, 1 for agents.
- **Pair** (as drafted): Same thing. The map flags it as English on a Spanish screen; the Spanish study keeps it (8 against 6 as counted; 7 after the citation check) because «interletraje» means two opposite things.
- **Proposals:** P049, P050, P165.

### kerning-pair

One kerned pair. Where: Spacing mode, parameters panel.

- **English: Kerning pair**. Two letters, in order, that have a kerning value of their own.
  - Not this: A class, which gives one value to many letters.
  - Avoid: kern; couple.
  - Sources: [RoboFont glossary](https://robofont.com/documentation/glossary/); [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); 5 more in the JSON. 
- **Spanish: Par de kerning** (short: Par). Dos letras seguidas con su propia corrección.
  - Not this: Una clase, que da un valor a muchas letras.
  - Avoid: pareja; conjunto.
  - Sources: [Glyphs](https://glyphsapp.com/es); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 1 more in the JSON. 
- **Objection** (Translator, medium): The English definition is that of kerning, not of the pair.
- **Answer.** The definition was that of kerning, repeated. [L223]
- **For the translator.** The order of the letters matters (AV is not VA): Arabic translators must keep left and right as printed.
- **Today:** «pares» 9 on screen, 6 for agents; «par» 6 on screen, 4 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P050, P093.

### kerning-class

Letters that share the same kerning on one side. Where: Parameters panel («Automático por clases»).

- **English: Kerning class**. Letters with the same edge that share one kerning value, such as A and Á. The two sides of a pair are the first and the second.
  - Not this: A group of parameters.
  - Avoid: kerning group; left class; right class; "class" alone.
  - Sources: [Google Fonts Knowledge, Kerning](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/kerning_kerning_pairs/content.md); [FontLab 8, metrics and kerning](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/); [FontForge glossary](https://fontforge.org/docs/glossary.html); 4 more in the JSON. 
- **Spanish: Clase de kerning**. Letras con el mismo borde que comparten corrección, como A y Á. Los dos lados del par son el primero y el segundo.
  - Not this: Un grupo de parámetros.
  - Avoid: grupo de kerning; grupo; clase izquierda; clase derecha; «clase» sola.
  - Sources: [Glyphs](https://glyphsapp.com/es); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); 1 more in the JSON. Gathered for the draft term, grupo de kerning. The final term rests on the review: ED and EN on the sides.
- **Objection** (Type designer (English), medium): "Class" is defensible (OpenType, FontLab, FontForge) and avoids the parameter groups. The short forms "Left class, Right class" are a trap: FontLab's left class groups glyphs alike on their RIGHT side, while a Glyphs left group is about the glyph's own LEFT side.
- **Answer.** OpenType, FontLab and FontForge say class; in this interface «grupo» already names the groups of parameters, and left and right mean opposite things in two editors. (Ruling 8.) [L224]
- **For the translator.** Always with «de kerning», and only in hints. The sides are first and second, never left and right: Arabic and Hebrew need that.
- **Today:** «clases» 3 on screen, 1 for agents.
- **Pair** (as drafted): Same thing, but the two studies chose opposite words: English "class" over "group", Spanish «grupo» over «clase».
- **Proposals:** P038.

### tracking

Space added equally between all letters of one text. Where: Tester (view only) and piece (stored).

- **English: Tracking**. Adds or removes the same space between all the letters of this text.
  - Not this: Overall spacing, which changes the font.
  - Avoid: Letter spacing; "Spacing" for this slider; kerning.
  - Sources: [Google Fonts Knowledge, Tracking](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/tracking_letter_spacing/content.md); [Monotype terms](https://www.monotype.com/resources/expertise/typography-terms-and-definitions); [Rival](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html); 5 more in the JSON. 
- **Spanish: Tracking**. En las pruebas, separa o junta el texto de muestra sin tocar la fuente. En una pieza, separa o junta sus letras y se guarda con ella.
  - Not this: El espaciado general, que cambia la fuente.
  - Avoid: interletraje; «espaciado» para esto; prosa; kerning.
  - Sources: [Glyphs](https://glyphsapp.com/es); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/kerning); 5 more in the JSON. 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): «Interletraje» and «espacio entre letras».
- **Answer.** The first is ambiguous and the second long. The unit is the real problem, and P109 records it. [L225]
- **For the translator.** Not user tracking or parcel tracking: the note is needed in every language.
- **Today:** «tracking» 2 on screen, 2 for agents.
- **Pair** (as drafted): Same thing. Spanish adds «tracking de la muestra» in the tester; English does the same with a hint. The map flags the word as English; the Spanish study keeps it (5 against 3 as counted; 5 against 2 after the citation check).
- **Proposals:** P102, P109.

## Drawing

### outline

The edge of a letter and the closed curves it is made of. Where: Letter editor, letter fields, tools of the agents.

- **English: Outline; Contour**. Outline: the whole edge of the letter. Contour: each closed line in it; an “o” has two.
  - Not this: The skeleton, which is the line inside the stroke.
  - Avoid: "path" for a contour (path (Glyphs, for open and closed curves)); shape; silhouette; border.
  - Sources: [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/); [FontLab 9, layers](https://help.fontlab.com/fontlab/9/articles/layers-and-masters/); 2 more in the JSON. 
- **Spanish: Contorno de la letra; Contorno**. Contorno de la letra: todo su borde. Contorno: cada línea cerrada; la «o» tiene dos.
  - Not this: El esqueleto, que es la línea de dentro del trazo.
  - Avoid: borde; silueta; outline; perfil (which in Kane is a thin bar).
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/contorno); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 2 more in the JSON. Gathered for the draft term, contorno. The final term rests on the review: TR.
- **Objection** (Translator, medium): English has two terms (outline, the edge; contour, each closed loop), Spanish one. «El contorno se compone de contornos» cannot be written, and a count («1 contorno») and a grade («Contorno propio») share the word.
- **Answer.** The gap is real and a second Spanish noun would be invented. The qualifier settles it: «de la letra» for the whole, a bare count for the parts; the sentence that needs both is written differently. [L226]
- **For the translator.** Noun. “Outline” is not a summary or a border style. For the whole, «contorno de la letra»; a count («2 contornos») is of closed lines.
- **Today:** «contorno» 30 on screen, 13 for agents.
- **Pair** (as drafted): English has two words (the whole, one closed curve); Spanish uses «contorno» for both. Where the difference matters, Spanish has to say it in the sentence.

### path

A run of nodes joined by lines or curves, open or closed. Where: Not needed on screen today; «Trazado» names another thing.

- **English: Path**. A run of points, open or closed. A closed path is a contour.
  - Not this: A folder on a disk, or the layout of a piece.
  - Avoid: "path" for a folder; vector; line.
  - Sources: none. The studies left this side open. The final term rests on the review: ED, EN and TR.
- **Spanish: Trazado**. Sucesión de nodos unidos por líneas o curvas, abierta o cerrada.
  - Not this: Una ruta de carpetas ni la disposición de una pieza.
  - Avoid: ruta («ruta»: some recent Adobe pages; a literal translation of "path"); path; vector; «trazo» para un trazado.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/trazado); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/artwork-essentials/paths-and-shapes.html); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); 3 more in the JSON. 
- **Objection** (First-time user, medium): English is empty. Spanish «sucesión de nodos» needs «nodo».
- **Answer.** The empty English is filled with the editors' word. [L227]
- **For the translator.** Vector path. Not a file path (ruta).
- **Today:** «trazado» 2 on screen, 0 for agents.
- **Pair** (as drafted): Broken pair: Spanish recommends «trazado» for the object; English forbids "path" for a contour and has no entry for the open path.
- **Proposals:** P137.

### point

What the designer drags: a point of an outline or of a skeleton. Where: Letter editor, letter fields, shortcuts, tools of the agents.

- **English: Point; Skeleton point**. What you drag to shape a letter: it fixes the outline or the skeleton.
  - Not this: The dot of the i, or a unit of size.
  - Avoid: node; anchor point (collides with anchors); vertex; tangent.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/); 3 more in the JSON. 
- **Spanish: Nodo; Nodo del esqueleto**. Lo que arrastras para dar forma a la letra: fija el contorno o el esqueleto.
  - Not this: El punto de la i ni la unidad de tamaño.
  - Avoid: punto de ancla («punto de ancla»: Adobe. In type tools an anchor is something else); punto de anclaje; vértice (which is an anatomy term); «punto» para un nodo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/nodo); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); [HT Letterspacer tutorial](https://letterspacer.htfonts.com/tutorial/es.html); 8 more in the JSON. Gathered for the draft term, nodo (del contorno, del esqueleto). The final term rests on the review: P078; EN and ES accept.
- **Objection** (User of another editor, medium): Adopt the Glyphs definition: node, handle, point for both (P078).
- **Answer.** "Node" with "point" for both would copy one editor and leave "point" with two reaches. Handles have their own word. [L228]
- **For the translator.** A point of the outline. Not pt. Those of the skeleton are always «nodos del esqueleto», in full.
- **Today:** «punto» 27 on screen, 6 for agents; «puntos» 20 on screen, 5 for agents; «nodo» 3 on screen, 1 for agents; «nodos» 10 on screen, 5 for agents.
- **Pair** (as drafted): Same object, and both studies ask for one noun with a complement instead of two nouns. English "point" is also the umbrella for handles in Glyphs; Spanish «nodo» never is. "Node" and «punto» are the rivals, each in its own language.
- **Proposals:** P078, P080, P087.

### handle

The control that bends the curve. Where: Letter editor, shortcuts.

- **English: Handle**. Sticks out from a point and sets how the curve bends.
  - Not this: A point of the outline.
  - Avoid: control point; off-curve point; tangent.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [RoboFont, drawing glyphs](https://robofont.com/documentation/tutorials/drawing-glyphs/); [Rival](https://help.fontlab.com/fontlab/9/articles/layers-and-masters/). 
- **Spanish: Manejador**. Sale de un nodo y dirige la curva; su dirección marca la salida y su longitud, cuánto se abomba.
  - Not this: Un nodo del contorno.
  - Avoid: manecilla («manecilla»: not found in any type source opened); asa; palanca; handle; BCP.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/manejador); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 3 more in the JSON. 
- **Objection** (Translator, medium): “Handle” is a verb as well; «Palanca» in the definition is a second image. Length: 50 % longer in Spanish.
- **Answer.** «Tensión» and «palanca» leave the definition. [L229]
- **For the translator.** Noun: control handle of a curve. Not «asa», not “to handle an error”.
- **Today:** «tirador» 2 on screen, 0 for agents; «tiradores» 2 on screen, 0 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P079.

### extreme-point

A point at the furthest place of a curve. Where: Remarks on a drawing, tools of the agents.

- **English: Extreme point**. A point at the topmost, bottommost, leftmost or rightmost place of a curve.
  - Not this: A master at the end of an axis.
  - Avoid: extremity; peak; limit; "extreme" for a master.
  - Sources: [RoboFont, glyph editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); [Rival](https://handbook.glyphsapp.com/single-page/); [Rival](http://designwithfontforge.com/en-US/Glossary.html). 
- **Spanish: Punto extremo**. Nodo situado en el punto más alto, más bajo o más lateral de una curva. Ahí los manejadores van rectos.
  - Not this: Un máster en la punta de un eje.
  - Avoid: extrema; límite; final; «extremo» solo.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/puntos-extremos); [Glyphs](https://glyphsapp.com/es/learn/drawing-good-paths); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): Bare «extremo».
- **Answer.** The full form is required at first mention; "extremum", tried in English, is understood by the same people. [L230]
- **For the translator.** Of a curve. Adjective in English, noun phrase in Spanish.
- **Today:** «extremo» 6 on screen, 5 for agents; «extremos» 4 on screen, 3 for agents.
- **Pair** (as drafted): Same thing.

### anchor

The place where an accent attaches. Where: Not on screen today; engineering and agents.

- **English: Anchor**. A named point where another glyph attaches, such as an accent on a letter.
  - Not this: A point of the outline.
  - Avoid: anchor point ("anchor point" (OpenType GPOS)); pin; hook (a form of terminal, and a knob of the organic letters).
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/); [Rival](https://learn.microsoft.com/en-us/typography/opentype/spec/gpos); 1 more in the JSON. 
- **Spanish: Ancla**. Punto invisible que indica dónde se coloca un acento u otro signo diacrítico.
  - Not this: Un nodo del contorno.
  - Avoid: anclaje («anclaje»: one FontForge string); punto de fijación; anchor.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/ancla); [Glyphs](https://glyphsapp.com/es/learn/diacritics); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), low): «Tilde» is ambiguous: the acute accent in general Spanish, and for many the mark of the ñ. Designers say acento, diacrítico and virgulilla.
- **Answer.** «Tilde» is ambiguous and goes. [L231]
- **For the translator.** «el ancla» but feminine («las anclas», «ancla invisible»): agreement trap. Not a link anchor.
- **Pair** (as drafted): Same thing; in both languages illustration software uses the word for a node.

### component

A glyph reused inside another. Where: Not on screen today; engineering.

- **English: Component**. A glyph used inside another. Change the “a” and every accented “a” follows.
  - Not this: A contour drawn in place.
  - Avoid: part; piece (a lettering piece); symbol; nested glyph.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [UFO, GLIF](https://unifiedfontobject.org/versions/ufo3/glyphs/glif/); [OpenType, TrueType fundamentals](https://learn.microsoft.com/en-us/typography/opentype/spec/ttch01). 
- **Spanish: Componente**. Glifo que se usa dentro de otro. Si cambias la «a», cambian todas las que llevan acento.
  - Not this: Un contorno dibujado en la propia letra.
  - Avoid: referencia («referencia»: FontForge internal name); pieza; símbolo; elemento.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/componente); [Glyphs](https://glyphsapp.com/es/learn/diacritics); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), medium): «Si cambias uno, cambian todos» is misleading: changing the é does not change the e. The base glyph is the one that drags the others.
- **Answer.** The direction was wrong. On screen the idea reads "Base glyph: a" / «Glifo base: a». [L232]
- **For the translator.** Of a glyph; not a software component.
- **Pair** (as drafted): Same thing.

### skeleton-stroke

The centre line of a stroke, and that line with thickness. Where: Letter editor, tools of the agents.

- **English: Skeleton; Stroke**. Skeleton: the line a pen would follow. Stroke: that line with its thickness.
  - Not this: The outline, which is the edge.
  - Avoid: bones; spine (the main curve of the S); axis; wireframe (a display mode in FontLab).
  - Sources: [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Metapolator](https://metapolator.com/home/); [RoboFont, drawing glyphs](https://robofont.com/documentation/tutorials/drawing-glyphs/); 3 more in the JSON. 
- **Spanish: Esqueleto; Trazo**. Esqueleto: la línea central de la letra. Trazo: esa línea con su grosor.
  - Not this: El contorno, que es el borde.
  - Avoid: espina (which is the curve of the S); eje; estructura (alone); stroke.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/esqueleto); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); 2 more in the JSON. 
- **Objection** (Translator, medium): English defines the skeleton, Spanish both. «trazo» here is a line with thickness; in the group it is a heading.
- **Answer.** The clash both reviewers point to disappears once the group is not called Stroke. [L233]
- **For the translator.** Two entries, not one: two keys.
- **Today:** «esqueleto» 13 on screen, 3 for agents; «trazo» 40 on screen, 22 for agents.
- **Pair** (as drafted): Same two things. Stroke / «trazo» is the word the stroke group, a tool and a grade also want.
- **Proposals:** P074.

### drawing-grade

How much of a letter is the designer's own. Where: Letter editor, marks of the glyph list, letter group.

- **English: Parametric; Retouched; Custom skeleton; Custom outline**. How this letter is made: from following the parameters in everything to only the slant and the overall spacing.
  - Not this: A judgement on the drawing.
  - Avoid: "Stroke" and "Outline" alone as grades; Manual; Automatic; Overridden; Knobs; Detached.
  - Sources: [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Rival](https://devvv.prototypo.io/academy/the-breadcrumbs-and-top-bar); [Rival](https://handbook.glyphsapp.com/single-page/); 1 more in the JSON. 
- **Spanish: Paramétrica; Retocada; Esqueleto propio; Contorno propio**. Cómo está hecha esta letra: de seguir los parámetros en todo a seguir solo la inclinación y el espaciado general.
  - Not this: Un juicio sobre el dibujo.
  - Avoid: perillas; «trazo» solo como grado; manual; custom; override.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/esqueleto); [Words of Type](https://wiki.wordsoftype.com/es/entry/contorno); [Diccionario de la lengua española](https://dle.rae.es/retocar); 1 more in the JSON. Gathered for the draft term, con parámetros / retocada / esqueleto propio / contorno propio. The final term rests on the review: ES, TR, EN and 1ST; P072.
- **Objection** (Type designer (Spanish), medium): Four labels, four grammars: a phrase, a participle and two noun phrases. In a bar of four buttons they need one pattern, and «Con parámetros» also describes the third, whose thickness comes from the parameters.
- **Answer.** One pattern in Spanish, and the definition says what still reaches a letter with its own outline. The word "grade" never appears on screen. [L234]
- **For the translator.** State of one letter, not an action. Adjectives agree with “letter” (feminine in Spanish and French, masculine in German).
- **Today:** «perillas» 40 on screen, 19 for agents; «retoque» 10 on screen, 1 for agents; «retocada a mano» 1 on screen, 0 for agents; «trazo propio» 4 on screen, 0 for agents; «contorno propio» 8 on screen, 0 for agents; «con ajustes» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same four steps, same criterion (who made what). Neither study found a source for the set.
- **Proposals:** P072, P073.

### background-letter

The letter the parameters would give, shown behind an own drawing. Where: Letter editor.

- **English: Parametric letter**. The letter your parameters give, in gray behind yours, to compare.
  - Not this: The background image, or a layer you can draw on.
  - Avoid: Background; Guide; Template (template glyph (RoboFont) is the closest thing to the placeholder, but "template" is the word for the gallery); Draft; Reference.
  - Sources: [Background](https://handbook.glyphsapp.com/single-page/). Gathered for the draft term, Background. The final term rests on the review: Glyphs handbook, opened; five reviewers; P075.
- **Spanish: Letra paramétrica**. La que dan tus parámetros, en gris detrás de la tuya, para comparar.
  - Not this: La imagen de fondo ni una capa en la que se dibuja.
  - Avoid: guía (for a letter); fantasma («fantasma», «plantilla»: the first is jargon, the second is taken by layout models (`recalled` for the first)); plantilla; máscara; molde; letra de referencia.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/rulers-grids-guides-crop-marks.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 2 more in the JSON. Gathered for the draft term, letra de referencia. The final term rests on the review: Glyphs handbook, opened; five reviewers; P075.
- **Objection** (Type designer (English), high): In font editors the background is a layer the designer owns: Glyphs has Edit Background, Selection to Background and Swap with Background; FontForge and Fontra have background layers too. Here it is a calculated ghost nobody can put anything in.
- **Answer.** "Background" names an editable layer in two editors, and «referencia» a component in another. [L235]
- **For the translator.** “Parametric” agrees with “letter”. Background is only the image one draws over.
- **Today:** «guía» 13 on screen, 1 for agents.
- **Pair** (as drafted): English names the place (behind), Spanish the use (to compare). "Reference" cannot be the English partner of «Referencia»: the English study gives that word to the comparison point of the notices, and forbids it here.
- **Proposals:** P075.

### placeholder-letter

A grey letter standing in for one that is not in the font yet. Where: Glyph overview, letter editor, tester of an empty typeface.

- **English: Placeholder**. A gray letter that shows what is missing. It is not in the font until you draw it.
  - Not this: The parametric letter behind your drawing.
  - Avoid: Guide; Template (template glyph (RoboFont) is the closest thing to the placeholder, but "template" is the word for the gallery); Draft; Reference.
  - Sources: ; 1 more in the JSON. 
- **Spanish: Letra provisional** (short: Provisional). Letra gris que muestra lo que falta. No está en la fuente hasta que la dibujes.
  - Not this: La letra paramétrica que se ve detrás de tu dibujo.
  - Avoid: guía (for a letter); fantasma («fantasma», «plantilla»: the first is jargon, the second is taken by layout models (`recalled` for the first)); plantilla; máscara; molde.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/rulers-grids-guides-crop-marks.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/linea-base); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 2 more in the JSON. 
- **Objection** (User of another editor, medium): Placeholder is a spacing device in Glyphs, a missing glyph in FontLab 9 (P081).
- **Answer.** The warning that matters is now in the definition. [L236]
- **For the translator.** Not a text placeholder of a form.
- **Today:** «guía» 13 on screen, 1 for agents.
- **Pair** (as drafted): Same thing: shown, not exported. English medium, Spanish medium; neither has a source for the word.
- **Proposals:** P081.

### canvas

The area where one draws. Where: Main area, letter editor, stage of a piece.

- **English: Canvas**. The area where you see and move the letter or the piece.
  - Not this: The size of a finished piece, or a typeface without letters.
  - Avoid: "Canvas" for the size of a piece; "Empty canvas" for a typeface; Stage; Page.
  - Sources: [FontLab 9, Glyph window](https://help.fontlab.com/fontlab/9/articles/glyph-window-anatomy/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/). 
- **Spanish: Lienzo**. Zona donde ves y mueves la letra o la pieza.
  - Not this: El tamaño de una pieza ni una tipografía sin letras.
  - Avoid: canvas; tablero; pizarra; mesa de trabajo («mesa de trabajo»: Adobe, for the page-like frame inside the canvas); «lienzo vacío» para una tipografía.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-pixel-font-in-glyphs-mini); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/15297425105303-Explora-archivos-de-diseño); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/introduction-to-artboards.html). 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): «Mesa de trabajo».
- **Answer.** It is the frame, not the area where one draws. [L237]
- **For the translator.** Not an HTML canvas; not a painting.
- **Today:** «lienzo» 22 on screen, 4 for agents.
- **Pair** (as drafted): Same thing, and both studies restrict it to the drawing area.
- **Proposals:** P014, P087, P138, P157.

### piece-frame

The size and border of a finished piece. Where: Lettering inspector.

- **English: Artboard**. The size and margin of the finished piece.
  - Not this: The canvas, which is where you work.
  - Avoid: "Canvas" for the size of a piece; Page; Frame.
  - Sources: [Artboard](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html). 
- **Spanish: Tamaño y margen**. El tamaño y el margen de la pieza terminada.
  - Not this: El lienzo, que es donde trabajas.
  - Avoid: Formato; «Lienzo» para el tamaño de una pieza; mesa de trabajo.
  - Sources: none. The studies left this side open. The final term rests on the review: ED, 1ST and TR; P138.
- **Objection** (Translator, medium): No Spanish side; P138 says «Formato», which is first a file format.
- **Answer.** «Formato» is first a file format, and here it sits beside the buttons that choose one. [L238]
- **For the translator.** Size and edges of the piece.
- **Today:** «lienzo» 22 on screen, 4 for agents.
- **Pair** (as drafted): No pair: English says Artboard; the Spanish study forbids «mesa de trabajo» and offers «Formato» or «Tamaño y márgenes» only under the alternatives of «lienzo».
- **Proposals:** P138.

## Workflow

### glyph-overview

The mode with the grid of every glyph. Where: Mode bar, palette, shortcuts.

- **English: Glyphs**. Every letter, figure and sign of your typeface at once.
  - Not this: The glyph editor, which opens one; or the glyph list at the side.
  - Avoid: Font overview; "Glyph" as the name of the mode; Character map.
  - Sources: [RoboFont, Font Overview](https://robofont.com/documentation/reference/workspace/font-overview/); [RoboFont, Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); [Fontra, Font overview](https://docs.fontra.xyz/reference/font-overview/workspace/); 3 more in the JSON. Gathered for the draft term, Font overview. The final term rests on the review: EN, ED and TR.
- **Spanish: Glifos**. Todas las letras, cifras y signos de tu tipografía a la vez.
  - Not this: El editor de glifo, que abre uno solo; ni la lista de glifos del costado.
  - Avoid: Vista de fuente («vista de fuente» and «modo edición»: Glyphs. «Vista de la fuente»: FontForge); Vista general; «Glifo» como nombre del modo.
  - Sources: [Glyphs](https://glyphsapp.com/es); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (English), medium): Two editors do say "Font overview", so usage is not the problem. This product's own rule is: Font is the compiled file, Typeface the design.
- **Answer.** An exact pair in plain words. Its neighbor becomes Glyph editor / Editor de glifo, which removes the one-letter likeness that was the real problem; "Overview" alone does not say of what. (Ruling 3.) [L239]
- **For the translator.** Name of a mode, plural noun. The side column is «Lista de glifos» / “Glyph list”.
- **Today:** «glifos» 25 on screen, 7 for agents.
- **Pair** (as drafted): Same place. English changes the name; Spanish keeps «Glifos» because its neighbour changes.
- **Proposals:** P003, P010.

### glyph-editor

The mode where one glyph is drawn. Where: Mode bar, palette, shortcuts.

- **English: Glyph editor** (short: Editor). Opens one glyph to draw or adjust it.
  - Not this: Glyphs, which shows them all.
  - Avoid: "Glyph" as the name of the mode; Draw.
  - Sources: [RoboFont, Font Overview](https://robofont.com/documentation/reference/workspace/font-overview/); [RoboFont, Glyph Editor](https://robofont.com/documentation/reference/workspace/glyph-editor/); [Fontra, Font overview](https://docs.fontra.xyz/reference/font-overview/workspace/); 3 more in the JSON. 
- **Spanish: Editor de glifo** (short: Editor). Abre un glifo para dibujarlo o ajustarlo.
  - Not this: «Glifos», que los enseña todos.
  - Avoid: «Glifo» como nombre del modo; Dibujar.
  - Sources: [Glyphs](https://glyphsapp.com/es); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), low): Long for a tab, and it is singular where the tools say «editor». Next to «Glifos», «Editor» is enough.
- **Answer.** The full name in both languages, by ruling 3; «Editor» is the short form for a narrow tab. [L240]
- **For the translator.** A place, not a person who edits. The short form only where the tab is narrow.
- **Today:** «glifo» 43 on screen, 10 for agents.
- **Pair** (as drafted): Same place.
- **Proposals:** P002.

### tester

The mode where one types a text and sees it set. Where: Mode bar, palette.

- **English: Tester**. Type your own text and see it in your typeface.
  - Not this: The checks of the program, or the sheets inside this mode.
  - Avoid: Playground; Demo; "Test" alone ("test drive" (MyFonts), "Preview Panel" (Glyphs), "Font tester" (TypeType)); "Specimen" for the mode.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/). 
- **Spanish: Pruebas**. Escribe tu propio texto y míralo con tu tipografía.
  - Not this: Las comprobaciones del programa ni las hojas de este modo.
  - Avoid: Tester («Tester»: anglicism, transparent only to people who know foundry sites); Test; Banco de pruebas; «Probador» como etiqueta.
  - Sources: [TypeType](https://typetype.org/es/font-viewer/); [YoFont](https://yofont.com/es/font-tester); [Glyphs](https://glyphsapp.com/es). Gathered for the draft term, Probador. The final term rests on the review: Two sources for each word.
- **Objection** (Type designer (Spanish), medium): A «probador» is the fitting room of a shop, or a person. Type designers do not have one: they make «pruebas».
- **Answer.** «Probador» is first a fitting room, and «pruebas» is the word of the craft, as the Spanish-speaking type designer argued. (Ruling 4.) [L241]
- **For the translator.** A place in the lab, not a person. The pair is by function: “Tester” / «Pruebas». Not «Comprobaciones», which are the checks.
- **Today:** «tester» 4 on screen, 0 for agents.
- **Pair** (as drafted): Same place. English keeps the retail word; Spanish has an equivalent with two sources, neither a Spanish-language foundry (medium).
- **Proposals:** P004, P020.

### preview

Any live image of the design. Where: Flags over the canvas, tester.

- **English: Preview**. How something would look before you accept, apply or export it.
  - Not this: The live preview, which follows your work at all times.
  - Avoid: Mockup; "preview" for the live preview.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/). 
- **Spanish: Vista previa**. Cómo quedaría algo antes de aceptarlo, aplicarlo o exportarlo.
  - Not this: La vista en vivo, que sigue tu trabajo en todo momento.
  - Avoid: vista rápida; previsualización.
  - Sources: [TypeType](https://typetype.org/es/font-viewer/); [YoFont](https://yofont.com/es/font-tester); [Glyphs](https://glyphsapp.com/es). 
- **Objection** (Type designer (Spanish), medium): The definition, the note and the forbidden words are those of the tester, copied. A preview is any live image, and forbidding «Tester» here makes no sense.
- **Answer.** Conceded: the entry carried the definition of the tester. [L242]
- **For the translator.** Noun; “Preview” on a button is a verb: two keys.
- **Today:** «vista previa» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. The Spanish study keeps it apart from «vista rápida» (live-preview).
- **Proposals:** P161.

### proof

A sheet or image made to be checked by eye. Where: Not on screen today; code and agents.

- **English: Sheet**. One arrangement of text made to check one thing by eye, such as spacing or sizes.
  - Not this: The specimen, which shows the finished typeface; or a check of the program.
  - Avoid: "Proof" as a label; Section; Test.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [RoboFont, Proof single glyphs](https://robofont.com/documentation/how-tos/drawbot/proof-glyphs/); 7 more in the JSON. Gathered for the draft term, Proof. The final term rests on the review: ES; P092, P103.
- **Spanish: Hoja**. Texto compuesto de una manera para revisar una cosa a ojo, como el espaciado o los tamaños.
  - Not this: El espécimen, que enseña la tipografía terminada; ni una comprobación del programa.
  - Avoid: «prueba» para una hoja; sección; test.
  - Sources: none. The studies left this side open. The final term rests on the review: ES; P092, P103.
- **Objection** (Type designer (Spanish), medium): The Spanish is empty and the word exists: a designer prints «pruebas». The empty entry is what let «Probador» through.
- **Answer.** The empty side is filled. Ruling 4 gives «Pruebas» to the mode, so what is inside it is a sheet / hoja, in both languages, and one word no longer names both. [L243]
- **For the translator.** One of the views of Tester. Not a page and not a leaf: with its name it reads «Hoja de espaciado».
- **Today:** «prueba» 6 on screen, 0 for agents.
- **Pair** (as drafted): Cannot be checked: the Spanish study has no entry; it mentions «prueba» as a proof or a trial and offers «muestra» for a quick render.
- **Proposals:** P092.

### waterfall

One text at several sizes. Where: Tester sheets.

- **English: Waterfall**. The same text at several sizes, from large to small.
  - Not this: A list of styles.
  - Avoid: Sizes; Ladder.
  - Sources: [MyFonts, webfont test drive](https://www.myfonts.com/a/font/content/webfonts-test-drive-is-here/); [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/). 
- **Spanish: Cascada**. El mismo texto en varios tamaños, de mayor a menor.
  - Not this: Una lista de estilos.
  - Avoid: Tamaños; Escalera.
- **Objection** (First-time user, medium): No definition in either language. From the word: water. It is the same text at several sizes.
- **Answer.** The missing definition is supplied, nearly in the same words by four reviewers. [L244]
- **For the translator.** Not a chart and not a method of project management.
- **Today:** «cascada» 1 on screen, 0 for agents.
- **Pair** (as drafted): Cannot be checked: «Cascada» is today's label, not studied.

### specimen

A document that presents the finished typeface. Where: Export card, tools of the agents.

- **English: Specimen**. A sheet that shows the finished typeface: styles, sizes, alphabet and texts.
  - Not this: A sheet of the tester, made to find faults.
  - Avoid: Brochure; "Specimen" for the tester.
  - Sources: [TypeType, Font tester](https://typetype.org/font-tester/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [RoboFont, Proof single glyphs](https://robofont.com/documentation/how-tos/drawbot/proof-glyphs/); 3 more in the JSON. 
- **Spanish: Espécimen**. Documento que enseña la tipografía terminada: estilos, tamaños, alfabeto y textos.
  - Not this: Una hoja de «Pruebas», hecha para encontrar fallos.
  - Avoid: specimen (without accent); catálogo; póster.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/especimen); [Museo ABC](https://museo.abc.es/wp-content/uploads/2023/09/Taller_tipografi%cc%81a_07_interactivo.pdf); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256). 
- **Objection** (Translator, low): «espécimen» is an insect in a drawer to most readers; the trade uses «muestrario» as well.
- **Answer.** The word is the trade's and three reviewers accept it on P133; «muestrario» can be a search alias. [L245]
- **For the translator.** Sheet that shows a typeface.
- **Today:** «specimen» 5 on screen, 5 for agents.
- **Pair** (as drafted): Same thing in the export card. The agents' tool render_specimen makes what both studies call something else (a proof, «muestra»).
- **Proposals:** P133.

### export

Making the font files, and the mode that does it. Where: Mode bar, export card, palette, messages.

- **English: Export**. Makes the font files and replaces the previous ones.
  - Not this: Compiling, which only updates what you see here.
  - Avoid: Release; Publish; Deploy; Generate (now suggests AI); "Build" outside developer text (build (Google Fonts guide, for scripts)).
  - Sources: [FontLab 9, export](https://help.fontlab.com/fontlab/9/articles/the-export-process/); [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [fontmake](https://github.com/googlefonts/fontmake/blob/main/README.md); 4 more in the JSON. 
- **Spanish: Exportar; la exportación**. Crea los archivos de fuente y reemplaza los anteriores.
  - Not this: Compilar, que solo actualiza lo que ves aquí.
  - Avoid: Release; lanzar; publicar («publicar», «lanzar»: putting a typeface on sale or making it public, which this product does not do); generar; build; «compilar» para exportar.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/exportar); [Glyphs](https://glyphsapp.com/es/learn/creating-a-layered-color-font); [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); 3 more in the JSON. Gathered for the draft term, Exportar. The final term rests on the review: TR and DES; release.ts:208.
- **Objection** (Translator, medium): “Export” is noun and verb in English; Spanish needs «Exportar» (tab, button) and «exportación» (each result).
- **Answer.** The noun and the truth about the previous files are added. [L246]
- **For the translator.** Two keys: command, and thing produced.
- **Today:** «release» 33 on screen, 19 for agents; «publicar» 4 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. English also keeps Release as a noun for a checked, versioned set; the Spanish study has no word for that. The tool stays build_release in both.
- **Proposals:** P005, P132.

### live-preview

The drawing the browser makes at once, before any file exists. Where: Tester, top bar.

- **English: Live preview**. The letters drawn as you work.
  - Not this: The font file, which can differ in small details.
  - Avoid: Engine; Draft; "Preview" alone for this.
  - Sources: [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/). 
- **Spanish: Vista en vivo**. Las letras dibujadas mientras trabajas.
  - Not this: El archivo de fuente, que puede variar en detalles.
  - Avoid: Motor («Motor»: names a part of the program, not what the user is looking at); Motor local; render; vista rápida.
  - Sources: [Letrástica](https://letrastica.com/es/eventos/crea-tu-primera-fuente-variable-con-fontra); [Glyphs](https://glyphsapp.com/es/learn/positioning-with-number-values). Corrected: the draft's «vista rápida» is Apple's Spanish for Quick Look (Apple Support, mac-help/mh14119), so it is out. «Vista en vivo» is this audit's own wording, the partner of the attested English.
- **Objection** (Type designer (Spanish), high): «Vista rápida» is the official Spanish name of a macOS feature that opens a file with the space bar. On a Mac, «Vista rápida» beside «Fuente compilada» promises exactly the wrong thing: seeing the file.
- **Answer.** Conceded: on a Mac «vista rápida» is another thing, and it promises to see the file. [L247]
- **For the translator.** Drawn by the lab’s engine, not the font file.
- **Today:** «motor» 10 on screen, 1 for agents; «motor local» 2 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. English allows "preview" in the name; Spanish avoids «vista previa» because both are previews.
- **Proposals:** P101, P103, P104.

### compiled-font

The actual file, shown as applications will show it. Where: Tester, top bar, palette.

- **English: Compiled font**. The font file itself. It does not follow your changes until it is compiled again.
  - Not this: The export, which writes every file you can deliver.
  - Avoid: Real font (implies that the preview is fake); Final font; Build; Native.
  - Sources: [FontLab 8, test and adjust](https://help.fontlab.com/fontlab/8/whats-new/whats-new-08-test-adjust/); [FontLab 9, export](https://help.fontlab.com/fontlab/9/articles/the-export-process/); [fontmake](https://github.com/googlefonts/fontmake/blob/main/README.md). 
- **Spanish: Fuente compilada**. El archivo de la fuente. No cambia sola: si tocas el diseño, hay que volver a compilarla.
  - Not this: La exportación, que crea todos los archivos para entregar.
  - Avoid: fuente real («Fuente real»: suggests the other one is false); FontFace; fuente final.
  - Sources: [Letrástica](https://letrastica.com/es/eventos/crea-tu-primera-fuente-variable-con-fontra); [Glyphs](https://glyphsapp.com/es/learn/positioning-with-number-values). 
- **Objection** (Type designer (Spanish), medium): The term is fair, but its note is the one of the live preview, so it never says what a compiled font is not.
- **Answer.** The note was that of the live preview. [L248]
- **For the translator.** The state is a whole phrase, «Fuente compilada», so that no adjective is left to agree on its own.
- **Today:** «fuente real» 10 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. The Spanish study calls «compilar» opaque for a designer in the entry on exporting (49) and uses «compilada» here.
- **Proposals:** P018, P101, P104, P108.

### proposal

A change that waits for the designer's decision. Where: Agents panel, Criadero, lettering inspector, tools of the agents.

- **English: Proposal**. A change that waits for your decision. Nothing changes until you accept it. Rejecting it is final.
  - Not this: A variant, which you apply yourself.
  - Avoid: suggestion; request; draft; approve; decline.
  - Sources: [GitHub, reviewing proposed changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request); [Rival](https://support.google.com/docs/answer/6033474?hl=en). 
- **Spanish: Propuesta**. Cambio que espera tu decisión. Nada cambia hasta que la aceptes. Si la rechazas, no se puede recuperar.
  - Not this: Una variante, que aplicas tú.
  - Avoid: sugerencia («sugerencia»: Google Docs; lighter, and it is used for text edits. A valid rival); borrador; solicitud; PR.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es). 
- **Objection** (Destructive actions, medium): The definition should say that rejecting is final while it is so.
- **Answer.** The definition says what is true today; the last sentence goes when rejecting can be undone. [L249]
- **For the translator.** Not a marriage or business proposal; plural is the panel’s name.
- **Today:** «propuesta» 25 on screen, 2 for agents; «propuestas» 18 on screen, 0 for agents.
- **Pair** (as drafted): Same thing; both studies set aside suggestion / «sugerencia» for the same reason.
- **Proposals:** P123, P158, P160, P161, P162, P164.

### proposals-place

The one place where proposals wait. Where: Right panel, both workspaces.

- **English: Proposals**. Where changes wait for your decision.
  - Not this: The agents, who are only one of its sources.
  - Avoid: "Agents" as the title of a list of proposals; Inbox; Suggestions.
  - Sources: [GitHub, reviewing proposed changes](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request); [Rival](https://support.google.com/docs/answer/6033474?hl=en). 
- **Spanish: Propuestas**. Donde esperan los cambios hasta que los aceptas o los rechazas.
  - Not this: Los agentes, que son solo una de sus fuentes.
  - Avoid: Sugerencias; Bandeja; «Agentes» como título de las propuestas.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es). 
- **Objection** (Type designer (Spanish), low): It repeats the definition of one proposal; the place is something else.
- **Answer.** The entry repeated the definition of one proposal. [L250]
- **For the translator.** Panel name.
- **Today:** «agentes» 18 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. The Spanish recommendation is in the study's collision 2, not in entry 51. One place instead of two is a design decision that the studies support only by the name.
- **Proposals:** P123, P158, P159.

### revision

A saved state of the project that one can go back to. Where: Status bar, conflict messages, tools of the agents.

- **English: Revision**. Always with its number: every save is kept as one. Today only an agent can bring one back, as a proposal.
  - Not this: The version of the font, or a check of the design.
  - Avoid: "version" for a saved state (version history (Google Docs, Figma) is the common phrase, but a font already has a "Version" field, and both would appear in one product); checkpoint; backup; snapshot (already the name for an A/B comparison).
  - Sources: [Rival](https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history); [Rival](https://support.google.com/docs/answer/190843?hl=en); [The collision](https://learn.microsoft.com/en-us/typography/opentype/spec/name); 4 more in the JSON. 
- **Spanish: Revisión**. Siempre con su número: cada guardado queda como una. Hoy solo un agente puede recuperar una, como propuesta.
  - Not this: La versión de la fuente ni una comprobación del diseño.
  - Avoid: «versión» para un guardado; commit; copia; instantánea; «revisión» para las comprobaciones.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/190843?co=GENIE.Platform%3DDesktop&hl=es); [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [Apple, for the verb](https://support.apple.com/es-es/guide/mac-help/mh40710/mac). Gathered for the draft term, versión; historial de versiones. The final term rests on the review: ED, ES, TR and DES; project.ts:63; no caller of api.restore in the interface.
- **Objection** (Type designer (Spanish), high): For a type designer «versión» is the number inside the font: 1.000, 2.1. «Guardado · versión 214» beside «Versión 1.000» puts two version numbers of one typeface on one screen.
- **Answer.** «Versión» falls: it is the field of the font. "Revision" is close to fontRevision, so it never stands beside the font's version, and the bar says only Saved. [L251]
- **For the translator.** A saved state with a number. Not a check or a review. Never beside the version of the font. Going back to one is Revert to this revision / Volver a esta revisión; Restore / Restaurar is only for the Trash. Always with "to" and the revision: without it, Revert can mean undoing one change, as in git.
- **Today:** «rev» 21 on screen, 23 for agents; «revisión» 6 on screen, 1 for agents; «revisiones» 1 on screen, 0 for agents; «versión» 15 on screen, 1 for agents.
- **Pair** (as drafted): Not the same choice: English keeps "version" for the font's own number; Spanish gives «versión» to the saved state and forbids «revisión» for it.
- **Proposals:** P009, P040, P105, P157.

### undo

Taking back the last edit. Where: Top bar, shortcuts, messages.

- **English: Undo**. Takes back your last change. It lasts until you reload or open something else.
  - Not this: Going back to a saved revision.
  - Avoid: Revert ("Revert" (goes back to a saved state), "Reset" (returns a control to its default); Cancel; "Go back" for this action.
  - Sources: [Glyphs handbook](https://handbook.glyphsapp.com/single-page/); [Prototypo, breadcrumbs](https://devvv.prototypo.io/academy/the-breadcrumbs-and-top-bar). 
- **Spanish: Deshacer**. Anula tu último cambio. Dura hasta que recargas o abres otra cosa.
  - Not this: Volver a una revisión guardada.
  - Avoid: revertir; volver atrás.
  - Sources: [BirdFont](https://raw.githubusercontent.com/johanmattssonm/birdfont/master/po/es.po); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Adobe help in Spanish](https://helpx.adobe.com/es/fonts/using/use-open-type-features.html). 
- **Objection** (Destructive actions, medium): Missing the limits that surprise: it empties on reload, on changing typeface or piece, and when an agent saves a piece.
- **Answer.** The limit is true and unexpected, so it belongs in the definition. [L252]
- **For the translator.** Verb on a button and noun in the history: two keys in languages such as German (Rückgängig / Rückgängigmachen).
- **Today:** «deshacer» 25 on screen, 3 for agents.
- **Pair** (as drafted): Same thing.

### trash

Where deleted typefaces wait. Where: Project menu, trash dialog, palette.

- **English: Trash**. Typefaces you delete wait here until you restore them or delete them forever.
  - Not this: An undo: it lasts after you close the lab.
  - Avoid: Bin; Recycle Bin (Recycle Bin (Windows)); Archive; Garbage; "Remove" for deleting.
  - Sources: [Apple, Mac User Guide (US)](https://support.apple.com/guide/mac-help/delete-files-and-folders-on-mac-mchlp1093/mac); [Google Drive help (US)](https://support.google.com/drive/answer/2375102?hl=en); [Rival](https://support.apple.com/en-gb/guide/mac-help/mchlp1093/mac); 2 more in the JSON. 
- **Spanish: Papelera**. Aquí esperan las tipografías eliminadas hasta que las restaures o las elimines para siempre.
  - Not this: Un deshacer: sigue ahí después de cerrar el laboratorio.
  - Avoid: basura; trash; archivo.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/drive/answer/2375102?co=GENIE.Platform%3DDesktop&hl=es). 
- **Objection** (Destructive actions, medium): «Puedes restaurarlas hasta que la vacíes» misses that each one can also be erased alone, and that a restored one may come back as another id.
- **Answer.** The Spanish left out that one can be erased alone. [L253]
- **For the translator.** Noun. British English would say Bin: decide American spelling and vocabulary for the whole catalogue (gray, license).
- **Today:** «papelera» 15 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. For the final erase the studies say "Delete forever" and «eliminar definitivamente»; the product says «Eliminar para siempre».
- **Proposals:** P099, P106, P169, P174, P175, P176.

### starting-point

The ready design a new typeface starts from. Where: New-typeface gallery, tools of the agents (list_starts).

- **English: Starting point**. A ready design that you copy and change.
  - Not this: A preset of a piece, or a placeholder letter.
  - Avoid: Template; Base; Theme.
  - Sources: [Prototypo API](https://doc.prototypo.io/); [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html); [Rival sense](https://robofont.com/documentation/reference/workspace/space-center/). Gathered for the draft term, Template. The final term rests on the review: TR and ED.
- **Spanish: Punto de partida**. Diseño hecho que copias y cambias sin tocar el original.
  - Not this: Unos valores de partida ni una letra provisional.
  - Avoid: plantilla («plantilla»: in type it is a layout model for typesetting; FundéuRAE also describes it as a structure with gaps to fill); preset; semilla; molde.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/plantilla); [FundéuRAE](https://www.fundeu.es/consulta/skin/). 
- **Objection** (Translator, medium): Not a pair: “Template” is a file you reuse, «punto de partida» a beginning. P167 titles the gallery with neither.
- **Answer.** The two sides now say the same. The noun is not needed on screen, where the title is a question (P167). [L254]
- **For the translator.** Ready design you begin from. Agents see list_starts.
- **Today:** «puntos de partida» 1 on screen, 0 for agents; «punto de partida» 1 on screen, 1 for agents; «partir de» 5 on screen, 0 for agents.
- **Pair** (as drafted): Opposite choices: English says Template and forbids "starting point" as a name (it is a point of a contour); Spanish says «punto de partida» and forbids «plantilla» (a layout with gaps to fill).
- **Proposals:** P154, P167, P172.

### preset

A saved set of values applied in one step to something that exists. Where: Liquid species.

- **English: Preset**. A group of settings applied in one step.
  - Not this: A starting point, which makes a new typeface.
  - Avoid: Template; Theme; "Starting point" for a preset.
  - Sources: [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html). 
- **Spanish: Valores de partida**. Grupo de valores que se aplica de una vez. En pantalla, el control lleva el mismo nombre.
  - Not this: Un punto de partida, que crea una tipografía nueva.
  - Avoid: preset; preajuste; ajuste.
  - Sources: none. The studies left this side open. The final term rests on the review: ES and TR; P154.
- **Objection** (Translator, medium): No Spanish side; «ajuste» is taken.
- **Answer.** The empty side is filled. It is the wording of the type designer in Spanish: «preajuste» would lean on «ajuste», which is what one letter has. [L255]
- **For the translator.** Group of values applied in one step.
- **Today:** «partir de» 5 on screen, 0 for agents; «puntos de partida» 1 on screen, 0 for agents.
- **Pair** (as drafted): Cannot be checked: the Spanish study forbids «preset» for a starting point and proposes no word for this.
- **Proposals:** P154.

### blank-typeface

Starting without any letter. Where: New-typeface gallery.

- **English: Blank typeface**. No letters yet; gray placeholders show what is missing.
  - Not this: The canvas where you draw.
  - Avoid: Empty canvas; "From scratch" for the typeface itself.
  - Sources: [Blank](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html). 
- **Spanish: Tipografía vacía**. Aún sin letras; las provisionales, en gris, muestran lo que falta.
  - Not this: El lienzo donde se dibuja.
  - Avoid: lienzo vacío («Lienzo vacío», «lienzo en blanco»: a good image, but it gives «lienzo» a second meaning); «desde cero» para la tipografía misma; en blanco («En blanco»: usual for documents; in type the blank is also the space inside and between letters).
- **Objection** (Translator, medium): A noun phrase against an adverb: “Create a {blank typeface}” cannot become «Crear una {desde cero}».
- **Answer.** A noun answers a noun. [L256]
- **For the translator.** Noun phrase, usable inside a sentence. «Desde cero» only as heading.
- **Today:** «lienzo vacío» 1 on screen, 1 for agents; «desde cero» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same choice; English names the thing, Spanish the way of starting. «Desde cero» is today also the heading of its section, so the card would repeat its heading.
- **Proposals:** P168.

### parameter

A value that shapes every letter of the typeface. Where: Parameters panel, messages, tools of the agents (propose_params).

- **English: Parameter**. A value of the design that you can change, such as contrast.
  - Not this: An adjustment, which is for one letter only.
  - Avoid: Knob (Knob reads as hardware, and Fontra uses it for the handle of a slider); Control; Dial; "Setting" for a design parameter; "adjustment" for a family-wide one.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Rival](https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/p/parameter). 
- **Spanish: Parámetro**. Un valor del diseño que puedes cambiar, como el contraste.
  - Not this: Un ajuste, que es de una sola letra.
  - Avoid: perilla («perilla»: for the dictionary a control in much of Latin America but not in Spain, where it is first a small beard. It also names a physical part, not a value); potenciómetro («potenciómetro»: Korg in Spanish; hardware); mando; knob; «ajuste» para toda la familia.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Gràffica](https://graffica.info/nueva-version-prototypo/); [ByFanzine](https://www.byfanzine.com/prototypo/); 6 more in the JSON. 
- **Objection** (Translator, medium): English says “shapes every letter of the typeface”, but skins and pieces have parameters too; Spanish is right («un valor del diseño que puedes cambiar»).
- **Answer.** Skins and pieces have parameters too, so the English is widened. [L257]
- **For the translator.** Masculine in Spanish: «modificado». What a skin has are settings / «ajustes», since the copy pass (see skin-settings).
- **Today:** «perillas» 40 on screen, 19 for agents; «parámetro» 3 on screen, 1 for agents; «ajuste» 6 on screen, 0 for agents.
- **Pair** (as drafted): Same thing. Spanish allows «control» for the slider or button; English forbids "Control" and says Slider.
- **Proposals:** P044, P178.

### adjustment

What one letter adds on top of the parameters. Where: Letter group, glyph list, spacing mode.

- **English: Adjustment**. What one letter adds to or takes from a parameter.
  - Not this: A retouch, which moves points.
  - Avoid: Delta; Override; "Setting" for one letter; "adjustment" for a family-wide change.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Microsoft Style Guide, slider](https://learn.microsoft.com/en-us/style-guide/a-z-word-list-term-collections/s/slider); 3 more in the JSON. 
- **Spanish: Ajuste**. Lo que una letra suma o resta a un parámetro.
  - Not this: Un retoque, que mueve nodos.
  - Avoid: delta; «ajuste» para un valor de toda la familia o de una pieza.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Gràffica](https://graffica.info/nueva-version-prototypo/); [ByFanzine](https://www.byfanzine.com/prototypo/); 6 more in the JSON. 
- **Objection** (Type designer (English), medium): The entry contradicts itself: Adjustment "is not … an adjustment to a single letter", which is precisely what it is. It has no definition and forbids itself with the reasons written for Parameter.
- **Answer.** The entry contradicted itself and is rewritten. [L258]
- **For the translator.** Of one letter. Not settings. In Spanish a skin has «ajustes» too, always named with it.
- **Today:** «ajuste» 6 on screen, 0 for agents; «ajustes» 10 on screen, 2 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P044, P082, P083, P084, P085.

### axis-position

The place on the axis being looked at. Where: Top bar, tester, letter editor.

- **English: Axis position**. Where on the axis you are looking: on screen, the axis and its number, such as Weight, 400. Moving it changes what you see, not the design.
  - Not this: An instance, which has a name.
  - Avoid: wght; Interpolation; "Instance" for an unnamed position.
  - Sources: [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview); [Google Fonts Knowledge, Instance](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/instance/content.md); [Rival](https://docs.fontra.xyz/reference/editor-view/panels/designspace); 3 more in the JSON. Gathered for the draft term, Weight 400. The final term rests on the review: TR and ES; P016.
- **Spanish: Posición en el eje**. El punto del eje que estás viendo: en pantalla, el eje y su número, como «Peso, 400». Moverla cambia lo que ves, no el diseño.
  - Not this: Una instancia, que tiene nombre.
  - Avoid: valor wght («Valor wght»: the four-letter tag is for code and files; keep it in the hint); ubicación; coordenada (in labels); interpolación.
  - Sources: [Glyphs](https://glyphsapp.com/es/learn/creating-a-variable-font); [Glyphs](https://glyphsapp.com/es/learn/switching-shapes); [Fabio Ares](https://papelcosido.fba.unlp.edu.ar/ojs/index.php/proyectual-d/article/view/2226); 1 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): It shares its definition with weight, and its short form is «Peso», which is false on a width or stencil axis.
- **Answer.** The entry gets a name, not a value, and no longer shares a definition with weight. [L259]
- **For the translator.** Build with {axis} {value}; Japanese would put a colon or no space.
- **Today:** «peso» 33 on screen, 15 for agents; «interpolada» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing, and both label the control with the axis name. When the place has no name, English accepts "Interpolated" or "Custom position"; Spanish prefers «Entre instancias» to «Interpolada».
- **Proposals:** P008, P016, P017, P090.

### intended-use

The switch text / display / experimental, which sets how strict the checks are. Where: Metadata, gallery sections.

- **English: Intended use**. Text, Display or Experimental. It decides how strictly legibility and coverage are checked.
  - Not this: The brief, which is written in your own words.
  - Avoid: "Purpose" for this switch; Intent; Genre; Category.
  - Sources: [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/); [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/); [Google Fonts Knowledge, Display](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/display/content.md); 2 more in the JSON. 
- **Spanish: Uso previsto**. Texto, Titulares o Experimental. Decide con qué exigencia se comprueban la lectura y la cobertura.
  - Not this: El brief, que se escribe con tus palabras.
  - Avoid: «Uso» solo; intención; propósito; función («función»: Ares; taken here by the OpenType functions); display («display»: Words of Type gives it in brackets after «titulares»; not needed).
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/bitstream/handle/10915/199271/Documento_completo.pdf-PDFA-6.pdf?sequence=1); [Letrástica](https://www.letrastica.com/es/glosario-typecooker); [Alberto Valencia Ortega](https://revista925taxco.fad.unam.mx/index.php/2020/11/04/apuntes-sobre-seleccion-tipografica/); 2 more in the JSON. Gathered for the draft term, uso. The final term rests on the review: TR, ES and A11; P053.
- **Objection** (Translator, medium): 12 characters against 3, and not the same: «Uso» alone reads as usage or consumption. Length: 300 % longer in English.
- **Answer.** Three reviewers supply the same word. [L260]
- **For the translator.** What the typeface is for.
- **Today:** «para qué es» 4 on screen, 1 for agents.
- **Pair** (as drafted): Same thing, same three values.
- **Proposals:** P053, P054, P171.

### brief

What the designer is after, in words, for the agents. Where: New-typeface gallery, tools of the agents (set_brief).

- **English: Brief**. What you are after, in your own words. The agents read it. On screen, the question “What is this typeface for?”.
  - Not this: The intended use, which is a choice of three.
  - Avoid: "Purpose" for this text; Assignment.
  - Sources: [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/); [Fonts.com, Selecting display type](https://www.myfonts.com/pages/fontscom-learning-fontology-level-2-making-type-choices-selecting-display-type-getting-started/); [Google Fonts Knowledge, Display](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/display/content.md); 2 more in the JSON. 
- **Spanish: Brief**. Lo que buscas, con tus palabras. Lo leen los agentes. En pantalla, la pregunta «¿Para qué es esta tipografía?».
  - Not this: El uso previsto, que se elige entre tres.
  - Avoid: encargo; descripción del encargo.
  - Sources: [Fabio Ares](https://sedici.unlp.edu.ar/bitstream/handle/10915/199271/Documento_completo.pdf-PDFA-6.pdf?sequence=1); [Letrástica](https://www.letrastica.com/es/glosario-typecooker); [Alberto Valencia Ortega](https://revista925taxco.fad.unam.mx/index.php/2020/11/04/apuntes-sobre-seleccion-tipografica/); 2 more in the JSON. Gathered for the draft term, descripción del encargo. The final term rests on the review: ES, high severity; P170.
- **Objection** (Type designer (Spanish), high): «Encargo» means a commission with a client. Many typefaces are the designer's own, and the trade opposes both things.
- **Answer.** Conceded: «encargo» presumes a client. [L261]
- **For the translator.** Noun: description of what is wanted. Only for agents and in Font info; on screen the label is the question.
- **Today:** «para qué es» 4 on screen, 1 for agents.
- **Pair** (as drafted): Same field. «Encargo» also names, today, the characters of a piece nobody has drawn («Encargos»), a clash the Spanish study does not mention.
- **Proposals:** P153, P170.

### seed

The number behind a random result. Where: Skins, pieces, Criadero, variations.

- **English: Seed**. The number that lets you get the same result back.
  - Not this: A measure: a higher seed is not more of anything.
  - Avoid: a bare number as a button; Code.
  - Sources: [Astute Graphics, Randomize](https://docs.astutegraphics.com/action-tags/randomize); [Gwyddion, synthetic surfaces](https://www.gwyddion.net/documentation/user-guide-en/synthetic.html); [Blender manual, Random Value](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/utilities/random_value.html); 1 more in the JSON. 
- **Spanish: Semilla**. Número del que sale un resultado al azar. Con la misma semilla y los mismos valores, sale lo mismo.
  - Not this: Una medida: una semilla más alta no es más de nada.
  - Avoid: seed; código; un número suelto como botón.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/firefly/web/work-with-audio-and-video/work-with-video/about-generate-video.html); [Diccionario de la lengua española](https://dle.rae.es/semilla); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): «Número aleatorio».
- **Answer.** «Semilla» with its number is understood after one use. [L262]
- **For the translator.** Number for chance, not a plant.
- **Today:** «semilla» 25 on screen, 11 for agents.
- **Pair** (as drafted): Same thing; both forbid a bare number.
- **Proposals:** P115, P144, P145.

### randomize

Asking for another random result. Where: Skins, variations, Criadero, a letter of a piece, adhesion text.

- **English: Shuffle**. Draws again by chance and leaves every setting as it is.
  - Not this: Moving the sliders at random: that is Explore.
  - Avoid: Randomize; Reroll (reroll (Material Creator) is alive among game and AI users and opaque to others); Another; New seed; New draw; Regenerate (suggests AI).
  - Sources: [Astute Graphics, Randomize](https://docs.astutegraphics.com/action-tags/randomize). Gathered for the draft term, Randomize. The final term rests on the review: EN against TR, ES and DES.
- **Spanish: Cambiar al azar**. Vuelve a sortear y deja igual todo lo demás.
  - Not this: Mover los deslizadores al azar: eso es «Explorar».
  - Avoid: nueva tirada («nueva tirada»: in printing a tirada is the number of copies of an edition, the first thing a person of this trade will think of); reroll; otra versión («otra versión»: «versión» is a saved state in this product); otra variante; regenerar; relanzar.
  - Sources: [Diccionario de la lengua española](https://dle.rae.es/tirada); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). Gathered for the draft term, otra variante. The final term rests on the review: EN against TR, ES and DES.
- **Objection** (Type designer (Spanish), medium): «Otra variante» is read as another style of the family, or as adding one. What happens is a new random draw that replaces the present one.
- **Answer.** The act keeps every setting and changes only chance; "Randomize" among sliders suggests that the values will move. (Ruling 11.) [L263]
- **For the translator.** Command: draw again with another seed, always with its object. Not a deck of cards.
- **Today:** «nueva tirada» 6 on screen, 0 for agents; «otra versión» 4 on screen, 1 for agents; «otra» 36 on screen, 9 for agents; «otra semilla» 10 on screen, 4 for agents; «nueva semilla» 3 on screen, 2 for agents; «nueva camada» 5 on screen, 0 for agents.
- **Pair** (as drafted): Different grammar: English names the action, Spanish the result. English also uses "More variants" where a grid is refilled; Spanish «otra camada» there.
- **Proposals:** P111, P115, P152.

### snapshot

A temporary copy kept to compare with. Where: Tester, palette.

- **English: Snapshot**. A copy of the design to compare with, kept in this browser. The last 20 stay.
  - Not this: A revision, which is saved in the lab.
  - Avoid: "A/B" as the only label ("A/B" does not say which side is which); Version; Checkpoint; Capture; Screenshot.
  - Sources: [darktable manual, snapshots](https://docs.darktable.org/usermanual/5.8/en/module-reference/utility-modules/darkroom/snapshots/); [Photoshop help, undo and history](https://helpx.adobe.com/in_hi/photoshop/using/undo-history.html); [Compare](https://handbook.glyphsapp.com/single-page/); 2 more in the JSON. 
- **Spanish: Instantánea**. Copia del diseño para comparar, guardada en este navegador. Quedan las 20 últimas.
  - Not this: Una revisión, que se guarda en el laboratorio.
  - Avoid: snapshot; captura («captura»: suggests an image of the screen); foto; copia; versión (for this).
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html); [Adobe help in Spanish](https://helpx.adobe.com/es/photoshop/web/edit-images/retouch/access-history-panel.html); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/360038006754). Gathered for the draft term, instantánea; comparar. The final term rests on the review: DES and TR; store.ts:313 opened.
- **Objection** (Translator, medium): «temporal» against “does not save”: a designer whose unsaved work is “in the snapshots” needs to know it lives in this browser.
- **Answer.** Where it lives and how many there are is what matters to whoever has unsaved work in one. [L264]
- **For the translator.** Not a photo.
- **Today:** «instantánea» 7 on screen, 0 for agents; «a/b» 4 on screen, 0 for agents; «recuperar» 8 on screen, 1 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P105, P106.

### revert-to-saved

Going back to the last saved state. Where: Every parameter row, save banner.

- **English: Revert to saved**. Puts back what was last saved. Only in the notice of a save that failed or conflicts.
  - Not this: Reset to default, or the button that returns one parameter.
  - Avoid: "Reset" for the saved state; "Restore" for the saved state.
  - Sources: [GIMP manual, Revert](https://docs.gimp.org/3.2/en/gimp-file-revert.html); [Photoshop help, undo and history](https://helpx.adobe.com/in_hi/photoshop/using/undo-history.html); [Apple, past versions of documents](https://support.apple.com/guide/mac-help/view-and-restore-past-versions-of-documents-mh40710/mac). 
- **Spanish: Volver a lo guardado**. Recupera lo último guardado. Solo en el aviso de un guardado fallido o en conflicto.
  - Not this: Restablecer ni el botón que devuelve un solo parámetro.
  - Avoid: restablecer (for this); revertir («Revertir»: FontForge and Photoshop on the web. Correct, more technical; in Photoshop on the web it goes to any chosen state); resetear; recargar.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html); [Apple](https://help.apple.com/pages/mac/7.2/es.lproj/tan7f1de6ec5.html); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Translator, medium): 15 against 20 characters, on an icon’s tooltip: fine. The Spanish definition says all changes, the control returns one value.
- **Answer.** Conceded: for a parameter it was false; that button has its own wording in P056. [L265]
- **For the translator.** Say whether it acts on one value or on everything; two keys.
- **Today:** «restablecer» 13 on screen, 8 for agents; «volver a lo último guardado» 2 on screen, 0 for agents; «valor guardado» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P056.

### reset-to-default

Going back to the original value. Where: Skins, pieces.

- **English: Reset to default**. Puts a value of a skin or a piece back to the one it starts with.
  - Not this: Going back to what was saved.
  - Avoid: "Revert" for the default; Clear; "Restore" for the default.
  - Sources: [Reset](https://docs.fontra.xyz/reference/editor-view/panels/designspace); [Reset](https://help.figma.com/hc/en-us/articles/360039150733-Apply-changes-to-instances); [Reset](https://handbook.glyphsapp.com/single-page/). 
- **Spanish: Restablecer**. Devuelve un valor de una piel o de una pieza al que trae de partida.
  - Not this: Volver a lo guardado.
  - Avoid: resetear; reset; reiniciar; limpiar.
  - Sources: [Microsoft help in Spanish](https://support.microsoft.com/es-es/office/foundations-experiences/customize-the-ribbon-in-office); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po). 
- **Objection** (Type designer (Spanish), none raised; the strongest one tried): It was tried where no default exists.
- **Answer.** P057 forbids the word there: only skins and pieces have a default to go back to. [L266]
- **For the translator.** «Restablecer {parámetro}» needs an article: use the form with colon.
- **Today:** «restablecer» 13 on screen, 8 for agents.
- **Pair** (as drafted): Same thing; both reserve the verb for where a default exists.
- **Proposals:** P057.

### explore-mode

The mode with a grid of random changes. Where: Mode bar, palette.

- **English: Explore**. See your typeface with its parameters changed at random, and apply the one you like.
  - Not this: A gallery of other people's fonts.
  - Avoid: Variations; Alternates; Instances; "Styles" for these items.
  - Sources: [FontLab 9, previewing interpolation](https://help.fontlab.com/fontlab/9/articles/previewing-diagnosing-and-fixing-interpo/); [OpenType variations overview](https://learn.microsoft.com/en-us/typography/opentype/spec/otvaroverview). 
- **Spanish: Explorar**. Mira tu tipografía con sus parámetros cambiados al azar y aplica la que te guste.
  - Not this: Una galería de fuentes de otras personas.
  - Avoid: Variaciones; Alternativas; «Estilos» para estos resultados.
  - Sources: none. The studies left this side open. The final term rests on the review: P006.
- **Objection** (First-time user, high): No Spanish name or definition for a whole tab, and «Explore» suggests browsing other people's fonts.
- **Answer.** The empty side is filled as three reviewers propose. [L267]
- **For the translator.** Name of a mode, a verb, like Export. The two agree in form in every language.
- **Today:** «variaciones» 5 on screen, 1 for agents.
- **Pair** (as drafted): Cannot be checked: the Spanish study has no entry for the mode, and mentions «Variaciones» only as a name already taken.
- **Proposals:** P006, P112.

### apply-accept

Making a result yours: apply a variant, skin or finish; accept a proposal. Where: Variations, skins, Criadero, proposals.

- **English: Apply; Accept**. Apply: changes your typeface now. Accept: says yes to a proposal; it is applied and saved.
  - Not this: Keeping a notice as it is: that is “Keep it this way”.
  - Avoid: Adopt; Wear; Dress; "Accept" for a notice.
  - Sources: none. The studies left this side open. The final term rests on the review: DES, TR, EN and 1ST; actions.ts opened.
- **Spanish: Aplicar; Aceptar**. Aplicar: cambia ya tu tipografía. Aceptar: das por buena una propuesta; se aplica y se guarda.
  - Not this: Dejar pasar un aviso: eso es «Lo quiero así».
  - Avoid: adoptar («adoptar», «conservar», «poner»: friendly, but each new verb makes the user ask whether something else happens); poner; usar; confirmar; vestir; «aceptar» para un aviso.
  - Sources: [Google Docs and Drive help in Spanish](https://support.google.com/docs/answer/6033474?co=GENIE.Platform%3DDesktop&hl=es); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/stroke-object.html). 
- **Objection** (Translator, medium): No English side though the pair is trivial.
- **Answer.** The English is written, and saving, which nobody expected, is said. [L268]
- **For the translator.** Accept only for proposals. “Apply” is not “apply for”.
- **Today:** «aplicar» 12 on screen, 3 for agents; «aceptar» 8 on screen, 0 for agents; «poner» 1 on screen, 0 for agents; «adoptar» 1 on screen, 0 for agents; «conservar» 6 on screen, 3 for agents; «vestir con» 1 on screen, 0 for agents.
- **Pair** (as drafted): Partly checkable: English has "Accept, Reject" for proposals; it has no entry on applying.
- **Proposals:** P116.

## Verification

### checks

The automatic tests of the design and of the files. Where: Export mode, palette, tools of the agents (run_checks, run_qa).

- **English: Checks**. What the program looks at by itself in the design and in the files. Always with its object: Design checks, File checks.
  - Not this: The sheets of the tester, which you judge by eye.
  - Avoid: Tests; Review (people do that); Validate; Quality control; QA; Audit.
  - Sources: [Font Bakery](https://github.com/fonttools/fontbakery/blob/main/README.md); [OpenType Sanitizer](https://github.com/khaledhosny/ots/blob/main/README.md); [Google Fonts guide, QA](https://googlefonts.github.io/gf-guide/qa.html); 4 more in the JSON. 
- **Spanish: Comprobaciones**. Lo que el programa revisa solo en el diseño y en los archivos. Siempre con su objeto: del diseño, de los archivos.
  - Not this: Las hojas de «Pruebas», que juzgas tú a ojo.
  - Avoid: QA; tests; pruebas automáticas; validación («validación»: FontForge; suggests an official pass); controles (which are also knobs); revisión.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/indesign/using/kerning-tracking.html); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Tortilla Studio](https://tortilla.studio/es/services/mastering/); 3 more in the JSON. 
- **Objection** (Translator, medium): English covers font files only; Spanish covers files and drawing. The short forms (Design checks, Outline checks) contradict the English definition.
- **Answer.** The English covered only the files. [L269]
- **For the translator.** Noun, plural. “Checks” is a verb form too, and a bank cheque in American spelling.
- **Today:** «revisión» 6 on screen, 1 for agents; «control de calidad» 1 on screen, 0 for agents; «qa» 12 on screen, 5 for agents.
- **Pair** (as drafted): Same thing. English splits it in three (design, outline, file); Spanish in two (all, and those of the file) and calls remarks on a drawing «avisos del dibujo». Spanish evidence is thin: 1 for, 5 for four rival words.
- **Proposals:** P125, P126, P165.

### severity-scale

The four levels in which checks report. Where: Export mode.

- **English: Blocks export; Worth a look; For your information; OK**. Blocks export: fix it first. Worth a look: you can still export. For your information: nothing to do. OK: all is well.
  - Not this: A score of the design.
  - Avoid: Error; Warning; Info; FAIL; WARN.
  - Sources: [Google Fonts guide, QA](https://googlefonts.github.io/gf-guide/qa.html); [Font Bakery, usage](https://fontbakery.readthedocs.io/en/latest/user/USAGE.html); [FontLab 9, Font Audit](https://help.fontlab.com/fontlab/9/articles/font-audit/); 1 more in the JSON. 
- **Spanish: Impide exportar; Conviene revisar; Para saber; En orden**. Impide exportar: arréglalo antes. Conviene revisar: puedes exportar igual. Para saber: no hay que hacer nada. En orden: está bien.
  - Not this: Una nota al diseño.
  - Avoid: error; advertencia; información; correcto; FAIL; WARN; observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message).
  - Sources: [Patens](https://patens.design/es/audit); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Diccionario de la lengua española](https://dle.rae.es/aviso). Gathered for the draft term, error / advertencia / información. The final term rests on the review: ES, 1ST, TR and EN; P127.
- **Objection** (First-time user, high): English has names without definitions. Spanish names alarm more than they inform, and «impide exportar bien» leaves open whether I can export or not.
- **Answer.** The Spanish trio is withdrawn. Counts use a plural form; FAIL and WARN stay in the detail, for whoever looks them up. [L270]
- **For the translator.** One register in both languages.
- **Today:** «impide publicar» 1 on screen, 0 for agents; «conviene revisar» 1 on screen, 0 for agents; «para saber» 1 on screen, 0 for agents; «en orden» 1 on screen, 0 for agents; «fail» 1 on screen, 3 for agents; «warn» 4 on screen, 0 for agents.
- **Pair** (as drafted): Same four levels, different register: English says what to do, Spanish names the severity.
- **Proposals:** P127.

### outline-checks

Remarks on the points and curves of a drawn letter. Where: Letter group, letter editor.

- **English: Drawing notices**. Remarks about the points and curves of this letter. You decide which matter.
  - Not this: The effects of a change, which compare before and after.
  - Avoid: Outline checks; Lint; Observations; To review; Errors.
  - Sources: [FontLab 9, Font Audit](https://help.fontlab.com/fontlab/9/articles/font-audit/); [Rival](https://fontforge.org/docs/ui/dialogs/problems.html). Gathered for the draft term, Outline checks. The final term rests on the review: TR, ES and 1ST; P086.
- **Spanish: Avisos del dibujo**. Lo que el programa señala en los nodos y curvas de esta letra. Tú decides cuáles importan.
  - Not this: El efecto de los cambios, que compara el antes y el después.
  - Avoid: Para revisar; observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message); hallazgo («hallazgo»: Patens, for each result of its audit. Precise and somewhat clinical); lint.
  - Sources: [Patens](https://patens.design/es/audit); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Diccionario de la lengua española](https://dle.rae.es/aviso). 
- **Objection** (Translator, medium): English: tests about points and curves. Spanish: the generic definition of notice, severities included.
- **Answer.** The definition was that of every notice. The name covers skeletons as well as outlines. [L271]
- **For the translator.** Each item is a notice; the group is its plural.
- **Today:** «para revisar» 2 on screen, 0 for agents; «observaciones» 2 on screen, 1 for agents.
- **Pair** (as drafted): English names the tests, Spanish the messages. The Spanish wording is in the confidence note of entry 80.
- **Proposals:** P086.

### notice

Each thing the program points out. Where: Glyph list, letter editor, export mode.

- **English: Notice**. One remark about the drawing or the file.
  - Not this: An error: you can leave it as it is.
  - Avoid: Warning; Alert; Finding; Issue.
  - Sources: none. The studies left this side open. The final term rests on the review: TR, EN and ES.
- **Spanish: Aviso**. Cada cosa que el programa señala en el dibujo o en el archivo.
  - Not this: Un error: puedes dejarlo como está.
  - Avoid: observación («observación», «Para revisar»: today for the notes on a drawing; a third word for the same kind of message); hallazgo («hallazgo»: Patens, for each result of its audit. Precise and somewhat clinical); alerta; notificación («notificación»: suggests a message from the system or from someone).
  - Sources: [Patens](https://patens.design/es/audit); [FontForge](https://raw.githubusercontent.com/fontforge/fontforge/master/po/es.po); [Diccionario de la lengua española](https://dle.rae.es/aviso). 
- **Objection** (Translator, medium): No English side, so 21 messages with «aviso» have no agreed partner. «aviso» is also warning, notification and ad.
- **Answer.** The missing English is supplied, so that every message with «aviso» has its partner. [L272]
- **For the translator.** One remark of the lab. Not a legal notice.
- **Today:** «aviso» 9 on screen, 0 for agents; «avisos» 12 on screen, 0 for agents.
- **Pair** (as drafted): No pair: the English study names the lists (checks, effects), not the single message, and forbids "Warning" for effects.
- **Proposals:** P076, P086, P100.

### effects-of-change

What a change made worse or better against the comparison point. Where: Proposal cards, letter editor, export mode, tools of the agents (run_checks).

- **English: Effects of the changes**. Compares before and after: Worse and Better.
  - Not this: A judgement of quality: it only compares shapes.
  - Avoid: Judge; Verdict; Score; Regression ("regression" is what engineers call a thing that got worse); Effects of your changes.
  - Sources: [Deliberate faults](https://help.fontlab.com/fontlab/9/articles/font-audit/); [Deliberate faults](https://fontforge.org/docs/ui/dialogs/problems.html); 1 more in the JSON. Gathered for the draft term, Effects of your changes. The final term rests on the review: TR; P129.
- **Spanish: Efecto de los cambios**. Compara el antes y el después: Peor y Mejor.
  - Not this: Un juicio de calidad: solo compara formas.
  - Avoid: juez («juez», «veredicto»: only in the code. On screen they would claim an authority that the designer has); veredicto; puntuación; nota; impacto («impacto»: management language); Empeora; Mejora.
- **Objection** (Translator, medium): Plural and “your” in English, singular and impersonal in Spanish; the same card shows an agent’s proposal, where “your” is false.
- **Answer.** "Your" goes because the panel also shows an agent's proposal. [L273]
- **For the translator.** “Worse” is an adjective, «empeora» a verb: as headings over a list use «Peor» / «Mejor».
- **Today:** «empeora» 5 on screen, 0 for agents; «mejora» 3 on screen, 0 for agents; «lo quiero así» 3 on screen, 2 for agents.
- **Pair** (as drafted): Same thing. Neither study found a source; both keep the judge out of the interface. «Lo quiero así» is kept; English says "Keep it this way".
- **Proposals:** P076, P129.

### comparison-point

The state the effects are measured against. Where: Export mode, palette.

- **English: Compared with**. The moment the changes are measured from: when you opened it, or the one you chose.
  - Not this: The baseline of the letters, or a snapshot.
  - Avoid: "Baseline" for this; Benchmark; Pin; Lock (which keeps a trait fixed in the variants).
  - Sources: [Playwright, visual comparisons](https://playwright.dev/docs/test-snapshots); [Rival, same page](https://playwright.dev/docs/test-snapshots); [Rival](https://github.com/googlefonts/diffenator3/blob/main/README.md); 2 more in the JSON. 
- **Spanish: Comparado con**. El momento desde el que se miden los cambios: cuando la abriste o el que elegiste.
  - Not this: La línea base de las letras ni una instantánea.
  - Avoid: «línea base» para esto; fijar (for this); checkpoint; referencia (for this); punto marcado.
  - Sources: [Apple](https://help.apple.com/pages/mac/7.2/es.lproj/tan7f1de6ec5.html); [Figma help in Spanish](https://help.figma.com/hc/es-419/articles/360038006754); [Adobe help in Spanish](https://helpx.adobe.com/mx/photoshop/using/undo-history.html). Gathered for the draft term, comparar con: cuando la abriste / el punto marcado. The final term rests on the review: TR and ES; P128, P131.
- **Objection** (Translator, medium): «Comparar con» is a command, “Compared with” a state; it is followed by a value whose article changes (cuando la abriste / el punto marcado).
- **Answer.** A state and not a command, and no «punto», which here is close to a node. [L274]
- **For the translator.** Label of a state. The button next to it is another key.
- **Today:** «desde que la abriste» 2 on screen, 0 for agents; «desde lo fijado» 1 on screen, 0 for agents; «fijar ahora» 2 on screen, 0 for agents; «soltar» 1 on screen, 0 for agents.
- **Pair** (as drafted): Same thing; both forbid baseline / «línea base». English uses "reference" in text and "Pin"; Spanish forbids «referencia» here (it is the letter behind the drawing) and «fijar» (it locks traits in the Criadero).
- **Proposals:** P105, P117, P128, P131.

## Lettering

### lettering

The workspace for words drawn once, as a picture. Where: Top bar, inspector, tools of the agents (compose_lettering).

- **English: Lettering**. A drawing of one word or phrase, made for one use, such as a logo or a title.
  - Not this: A typeface, which writes any text.
  - Avoid: Composition (Composition in type means setting text, the opposite activity (`recalled`), and in design software it suggests layout); Logo; Artwork; "a lettering" as a countable noun.
  - Sources: [Google Fonts Knowledge, Lettering](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/lettering/content.md); [Type Network, Lettering is not type](https://typenetwork.com/articles/lettering-is-not-type); [Smashing Magazine, type and lettering](https://www.smashingmagazine.com/2013/01/understanding-difference-between-type-and-lettering/); 1 more in the JSON. 
- **Spanish: Lettering**. Palabra o frase dibujada como una pieza única para un uso concreto. Subtítulo: «rotulación: logotipos y títulos».
  - Not this: Una tipografía, que sirve para escribir cualquier texto.
  - Avoid: Composición («Composición»: in type it is typesetting, the opposite of drawing the letters); rótulo («Rótulo»: the sign itself. The UAEM thesis (Mexico) says every rótulo is lettering, but not the reverse); letrismo; «Rotulación» como etiqueta.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/lettering); [Iván Castro in Gràffica](https://graffica.info/revista-graffica-11-ivan-castro/); [Manuel Sesma](https://www.pixartprinting.es/blog/el-retorno-del-lettering/); 12 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): My verdict: «Lettering» is right for the workspace; «Composición» is wrong, because composing is setting type. But the draft overstates the split between Spain and Latin America: Argentine authors equate the two words, so «rotulación» must be visible at first mention everywhere, not only for Spain.
- **Answer.** It is what the trade calls it in Spanish (eight sources against five), «rotulación» reads as sign painting in part of Latin America, and the pair needs no translation. It is a trade loanword like «kerning», which also stays. (Ruling 2.) [L275]
- **For the translator.** Capital only as a heading; masculine in Spanish («el lettering»).
- **Today:** «composición» 9 on screen, 1 for agents; «lettering» 15 on screen, 11 for agents.
- **Pair** (as drafted): Same thing. English has one word; Spanish has two with different reach by country.
- **Proposals:** P007, P135.

### piece

One work of lettering. Where: Lettering workspace, Criadero, fitness dialog.

- **English: Piece**. One word or phrase with its own letters, layout and finish. Outside its workspace: lettering piece.
  - Not this: A component of a glyph.
  - Avoid: Composition (Composition in type means setting text, the opposite activity (`recalled`), and in design software it suggests layout); Artwork; "Lettering" for a single work.
  - Sources: [Google Fonts Knowledge, Lettering](https://github.com/google/fonts/blob/main/cc-by-sa/knowledge/glossary/terms/lettering/content.md); [Type Network, Lettering is not type](https://typenetwork.com/articles/lettering-is-not-type); [Smashing Magazine, type and lettering](https://www.smashingmagazine.com/2013/01/understanding-difference-between-type-and-lettering/); 3 more in the JSON. 
- **Spanish: Pieza**. Una palabra o frase con sus letras, su disposición y su acabado. Fuera de su espacio: pieza de lettering.
  - Not this: Un componente de un glifo.
  - Avoid: composición («Composición»: in type it is typesetting, the opposite of drawing the letters); rótulo («Rótulo»: the sign itself. The UAEM thesis (Mexico) says every rótulo is lettering, but not the reverse); «lettering» para una sola pieza.
  - Sources: [Words of Type](https://wiki.wordsoftype.com/es/entry/lettering); [Iván Castro in Gràffica](https://graffica.info/revista-graffica-11-ivan-castro/); [Manuel Sesma](https://www.pixartprinting.es/blog/el-retorno-del-lettering/); 12 more in the JSON. Gathered for the draft term, pieza de lettering. The final term rests on the review: EN, ES, TR and 1ST.
- **Objection** (Translator, medium): Without its noun it says nothing in either language (a chess piece, a spare part). No English definition.
- **Answer.** The missing definition is supplied; the Spanish one belonged to Lettering. [L276]
- **For the translator.** Short form only once the full form is on the same screen.
- **Today:** «pieza» 35 on screen, 6 for agents; «piezas» 13 on screen, 3 for agents; «composición» 9 on screen, 1 for agents.
- **Pair** (as drafted): Same thing. Neither may be said of a typeface, as the Criadero does today.
- **Proposals:** P121, P135, P139, P140, P141, P157.

### stroke-thickness-piece

How thick the main strokes of a piece are, relative to its size. Where: Lettering inspector.

- **English: Stroke thickness**. How thick the main stroke of a piece is, in proportion to its size. Only in pieces.
  - Not this: Stem thickness, which is a parameter of a typeface.
  - Avoid: Weight; Stroke weight (stroke weight (Figma) is the usual word in drawing software and would bring "weight" back); Boldness.
  - Sources: [Prototypo API](https://doc.prototypo.io/); [FontLab 9, Designing with skeletons](https://help.fontlab.com/fontlab/9/articles/designing-with-skeletons/); [Rival](https://help.figma.com/hc/en-us/articles/360049283914-Apply-and-adjust-stroke-properties); 1 more in the JSON. 
- **Spanish: Grosor del trazo**. Lo grueso que es el trazo principal de una pieza, en proporción a su tamaño. Solo en piezas.
  - Not this: El grosor del asta, que es un parámetro de la tipografía.
  - Avoid: peso (for a piece); ancho del trazo («ancho del trazo»: FontForge and BirdFont, for "Stroke width"; «ancho» already names the width of the letter); espesor.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/using/stroke-object.html); [Words of Type](https://wiki.wordsoftype.com/es/entry/contraste); [Eduardo Pepe](https://tallertipo.wordpress.com/glosario/); 5 more in the JSON. 
- **Objection** (Translator, low): «grosor del trazo» / «grosor de asta» are right to differ. The stroke-group entry would take the same words if my counter there is accepted: keep “main stroke” here.
- **Answer.** The clash foreseen depended on giving the same words to the group, which P028 does not do. [L277]
- **For the translator.** Relative to the size of the piece; no unit.
- **Today:** «peso» 33 on screen, 15 for agents.
- **Pair** (as drafted): Same thing.
- **Proposals:** P146.

### finish

How the surface of a piece is rendered. Where: Lettering bar and inspector, export of a piece.

- **English: Finish**. How the surface of a piece looks: Flat color, Engraved, Silver, Chrome, Liquid chrome.
  - Not this: A skin, which is for a typeface.
  - Avoid: Material (material (Illustrator, Apple Motion) is the main rival in 3D tools); Effect; Texture; Skin; Style; Mono (reads as monospaced or monoline).
  - Sources: [Apple Motion, 3D text finish controls](https://support.apple.com/guide/motion/3d-text-finish-controls-motnfefe3aca/mac); [Autodesk Fusion, materials and appearances](https://help.autodesk.com/cloudhelp/ENU/Fusion-Render/files/RND-MATS-APPEARANCES.htm); [Rival](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html); 1 more in the JSON. 
- **Spanish: Acabado**. Cómo se ve la superficie de una pieza: Color plano, Grabado, Plata, Cromo, Cromo líquido.
  - Not this: Una piel, que es de una tipografía.
  - Avoid: efecto («efecto»: common in general design programs; sounds like an add-on (`recalled`)); textura; material; finish; Mono.
  - Sources: [Autodesk Revit help in Spanish](https://help.autodesk.com/cloudhelp/2026/ESP/Revit-GetStarted/files/GUID-2023B571-DA46-4A37-A566-48A40BB185E4.htm). 
- **Objection** (Translator, medium): “Finish” is first a verb on a button. Its values are nouns in one language and participles in the other (Engraved / Grabado is both).
- **Answer.** The word is a noun wherever it appears; no button uses it as a verb. [L278]
- **For the translator.** Noun: surface treatment. Never “to end”.
- **Today:** «acabado» 8 on screen, 3 for agents; «mono» 3 on screen, 2 for agents; «grabado» 5 on screen, 3 for agents.
- **Pair** (as drafted): Same thing. English renames the option «Mono» to Solid; the Spanish study says «plano» for it in its definition, without a separate recommendation.
- **Proposals:** P037, P142, P143, P151, P156.

## Product names

### parameters-panel

The panel with every family-wide parameter, and today also the master picker, the skins, the letter's adjustments, kerning and the metadata. Where: Right panel of every typeface mode, palette.

- **English: Parameters**. The values that shape every letter at once. Subtitle: “the DNA of your typeface: every letter changes at once”.
  - Not this: The adjustments of one letter, the kerning or the font info.
  - Avoid: "DNA" as a label (DNA is alive as a metaphor but points elsewhere); Settings; Knobs; Properties.
  - Sources: [Metaflop Modulator](https://www.metaflop.com/modulator); [Prototypo, sliders](https://devvv.prototypo.io/academy/making-changes-with-sliders); [Metafont, on Wikipedia](https://en.wikipedia.org/wiki/Metafont); 2 more in the JSON. 
- **Spanish: Parámetros**. Los valores que cambian todas las letras a la vez. Subtítulo: «el ADN de tu tipografía: cambian todas las letras a la vez».
  - Not this: Los ajustes de una letra, el kerning ni la información de la fuente.
  - Avoid: «ADN» como etiqueta; rasgos («rasgos»: also a part of the letter. «carácter»: also a text unit. «propiedades»: usual for a selected object); carácter; propiedades; perillas.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256); [Universitat Politècnica de València](https://riunet.upv.es/server/api/core/bitstreams/2d8b284d-ec49-41a7-bd41-abd67eb84e50/content); 6 more in the JSON. 
- **Objection** (Type designer (Spanish), medium): Best argument against: «ADN» says something «Parámetros» does not, that these traits belong to the whole family and not to one letter, and the draft counts more sources for the metaphor (6) than for the plain word (3). «Parámetros» is also blurred by skins and pieces having theirs.
- **Answer.** A DNA is fixed and hidden, and these are sliders one moves; no reviewer and no tool supports it as a place to click, and the rows are already called parameters. It survives as the subtitle, where the metaphor does its real work: the traits belong to the whole family, and six sources use it that way. (Ruling 1.) [L279]
- **For the translator.** Panel name, plural.
- **Today:** «adn» 5 on screen, 0 for agents.
- **Pair** (as drafted): Same choice in both languages.
- **Proposals:** P027, P071.

### skin

A removable treatment that covers every letter and keeps the drawing under it. Where: Parameters panel, letter editor, palette, tools of the agents (set_skin).

- **English: Skin**. An effect over every letter; your drawing does not change.
  - Not this: A finish, which is for a piece; or the theme of the screen.
  - Avoid: Theme; Texture; Style; Finish; Filter ("filter" (FontLab, Glyphs) suggests a one-off operation).
  - Sources: [FontLab 8, build and assemble](https://help.fontlab.com/fontlab/8/whats-new/whats-new-05-build-assemble/). 
- **Spanish: Piel**. Un efecto sobre todas las letras; tu dibujo no cambia.
  - Not this: Un acabado, que es de una pieza; ni el tema de la pantalla.
  - Avoid: skin; tema («tema»: what FundéuRAE recommends for "skin" in software. Here it would mean the look of the program itself); plantilla («plantilla»: ruled out by the same page); máscara; apariencia; tratamiento.
  - Sources: [FundéuRAE](https://www.fundeu.es/consulta/skin/); [Fabio Ares](https://sedici.unlp.edu.ar/handle/10915/199256). 
- **Objection** (Type designer (Spanish), medium): «Piel» on a letter is not a trade word, and «Hueso como piel» contradicts itself. The definition already uses the better word.
- **Answer.** It is short, it has a card of its own with samples, and it works because the line is always in view. (Ruling 7.) [L280]
- **For the translator.** Software sense: a look applied on top. Verbs: apply / remove. Do not translate as leather or complexion. It covers / «cubre» the letters; not «vestir». Its settings are skin settings / «ajustes de la piel».
- **Today:** «piel» 39 on screen, 12 for agents.
- **Pair** (as drafted): Same thing. Confidence is not: English medium-high with one precedent (FontLab's Skin Filter), Spanish low with none and «Tratamiento» as fallback.
- **Proposals:** P037.

### skin-settings

What a skin lets the person change, each with its value and its range. Where: Skin group, its hints, errors and tools (set_skin, list_skins).

- **English: Skin settings**. The values of one skin. They are lost when the skin is removed or replaced.
  - Not this: A parameter, which belongs to the whole typeface; or an adjustment, which belongs to one letter.
  - Avoid: "Parameters" for a skin; "Values" as their name.
  - Sources: [GIMP manual, filters](https://docs.gimp.org/3.2/en/gimp-filters-common.html); [Rival](https://handbook.glyphsapp.com/filters/hatch-outline/). No source for the settings of a skin, which is the product's own; reason for the choice: "parameter" is the value that belongs to the typeface, and these belong to the skin and go with it.
- **Spanish: Ajustes de la piel**. Los valores de una piel. Se pierden al quitarla o al cambiarla por otra.
  - Not this: Un parámetro, que es de toda la tipografía; ni el ajuste de una letra.
  - Avoid: «parámetros» de una piel; «valores» como nombre.
  - Sources: [Adobe help in Spanish](https://helpx.adobe.com/es/photoshop/using/applying-smart-filters.html); [Rival](https://helpx.adobe.com/es/photoshop/using/layer-effects-styles.html). No source for «ajustes de la piel», which is the product's own; reason for the choice: «parámetro» is the value of the whole typeface, and «ajuste» with its owner beside it cannot be taken for the one of a letter.
- **Objection** (Second reader of the copy pass, high): The glossary itself was against it: the answer in Parameter says that skins have parameters too, and Ajuste forbade that word for a value of a skin. The Glyphs handbook also calls the values of a filter "parameters", and in Spanish «ajuste» is already what one letter has.
- **Answer.** The term stands. The answer in Parameter is older than this ruling, and its note now says so; Ajuste no longer forbids the word for a skin. A parameter belongs to the typeface and stays; these values go with the skin, a few lines below the parameters, so one word for both would hide what is lost on removing it. The clash in Spanish is real, so «ajustes» always goes with «de la piel», or beside the name of the skin.
- **For the translator.** In Spanish always with its skin when a letter’s adjustments could be meant: «los ajustes de la piel». The agents’ field is still knobs.
- **Pair**: Same thing. In English "settings" and "adjustments" are two words; in Spanish both are «ajustes», so the skin has to be named.

### skin-slices

The cut that the skin Slices makes, and the piece it leaves. Where: Skin Slices: labels and hints.

- **English: Cut; Slice**. Cut: the line that divides the letter. Slice: the piece between two cuts, the one that shifts.
  - Not this: A finish, the thin cut of a stencil, or the cut of a terminal.
  - Avoid: "slice" for the cut (the noun is the piece: two cuts leave three slices).
  - Sources: [Merriam-Webster](https://www.merriam-webster.com/dictionary/slice); [Cut and Shake](https://github.com/mekkablue/CutAndShake); [Slice Shift](https://maketext.io/font-maker/slice-shift/).
- **Spanish: Tajo; Rebanada**. Tajo: el corte. Rebanada: el trozo que queda entre dos cortes y se desplaza.
  - Not this: Un acabado ni el corte fino de un esténcil.
  - Avoid: «tajo» para el trozo que se desplaza.
  - Sources: [DLE, tajo](https://dle.rae.es/tajo); [DLE, rebanada](https://dle.rae.es/rebanada).
- **Objection** (Second reader of the copy pass, high): The entry said that "slice" is both the cut and the piece. In English the noun is only the piece. With one word for both, “Number of slices” is a false label: its own hint says that it counts cuts, and two cuts leave three slices.
- **Answer.** Conceded: the English was wrong. It now has two words, as the Spanish does: "cut" and "slice". The Spanish stands, and so does the name of the skin, which is what one sees. The labels “Number of slices” and “Slice angle” have to say cuts.
- **For the translator.** Two words in both languages: the cut, and the piece it leaves. The number and the angle are of the cuts; what shifts is the slice.
- **Pair**: Same thing, now that English has two words. The skin is named after the pieces in English and after the cuts in Spanish.

### library

The set of skeletons a typeface is built on (sans, deco, elastic, fractura…); it decides which parameters exist. Where: Only in refusals today; not shown as a property of the typeface.

- **English: Drawing system (not shown)**. How the letters of a starting point are built. If a refusal must say it: “how your letters are built”.
  - Not this: A collection of fonts.
  - Avoid: "Library" in the interface; Skeleton set; Font library; Collection.
  - Sources: [Illustrator help, contents list](https://helpx.adobe.com/illustrator/desktop/special-effects-styles/create-3d-graphics/3d-materials-panel-options.html); 1 more in the JSON. Gathered for the draft term, (hidden) Skeleton set. The final term rests on the review: EN and TR; P070.
- **Spanish: Sistema de dibujo (no se muestra)**. Cómo se construyen las letras de un punto de partida. Si un mensaje tiene que decirlo: «cómo están construidas tus letras».
  - Not this: Una colección de fuentes.
  - Avoid: biblioteca («biblioteca»: in Adobe and Autodesk Spanish help it is a collection of reusable assets. A user will expect to find saved things there); librería; library; motor.
  - Sources: [Gràffica](https://graffica.info/terminologia-tipografica-y-parametria/); [Adobe help in Spanish](https://helpx.adobe.com/es/illustrator/desktop/get-started/learn-the-basics/creative-cloud-libraries.html); [Autodesk Revit help in Spanish](https://help.autodesk.com/cloudhelp/2026/ESP/Revit-GetStarted/files/GUID-2023B571-DA46-4A37-A566-48A40BB185E4.htm). Gathered for the draft term, sistema. The final term rests on the review: EN and TR; P070.
- **Objection** (Type designer (English), medium): "Skeleton set" is false for part of the set: Prisma and Órbita are built from solid shapes cut apart, not from skeletons, and the liquid letters are drawn elsewhere. The noun would mislead in the one place it shows, a refusal.
- **Answer.** "Skeleton set" is false for the starts built from solid shapes. If a refusal must say it, it says: how your letters are built. [L281]
- **For the translator.** Hidden from people today, visible to agents as “library”.
- **Today:** «biblioteca» 4 on screen, 3 for agents.
- **Pair** (as drafted): Not the same proposal: English says do not show the concept and name the choice; Spanish says show it as «sistema». Both reject library / «biblioteca». Both low on the noun.
- **Proposals:** P043, P070.

### species

The method that draws the letters of a piece: from a font, organic, liquid. Where: Lettering bar. The word is in code, documentation and one generated sample text («LETTERING · ESPECIE LÍQUIDA»), never a label.

- **English: Letters**. The choice of what draws the letters of a piece: From a typeface, Organic, Liquid.
  - Not this: The finish of the piece.
  - Avoid: "Species" in the interface; Generator; Breed (a verb in the variant tool).
  - Sources: [Vocabulary compared](https://cdv.dei.uc.pt/projects/evolutionary-type-design-system); 1 more in the JSON. Gathered for the draft term, (hidden) Letters from. The final term rests on the review: 1ST and TR; P136.
- **Spanish: Letras**. La elección de qué dibuja las letras de una pieza: De una tipografía, Orgánicas, Líquidas.
  - Not this: El acabado de la pieza.
  - Avoid: especie; género («género»: used in type classification; more solemn and no clearer (`recalled`)); species; generador.
- **Objection** (First-time user, medium): Guess ES «especie»: biology or spices. Spanish keeps the word, English hides it.
- **Answer.** Neither species nor «especie» reaches the screen; the options speak. [L282]
- **For the translator.** Not shown. On screen, the source of the letters of a piece: From a typeface, Organic, Liquid.
- **Today:** «especie» 1 on screen, 1 for agents; «fuente de letras» 2 on screen, 1 for agents.
- **Pair** (as drafted): Not the same proposal: English hides the word and labels the control "Letters from"; Spanish keeps «especie», consistent with «Criadero». The Spanish study takes the word as today's label; the map says no control shows it.
- **Proposals:** P136, P147, P148.

### criadero

The view where variants are chosen and crossed by generations. Where: Variations mode, lettering bar.

- **English: Breeding**. Pick the variants you like best; the next generation grows from them.
  - Not this: Explore, which has no parents.
  - Avoid: Evolve; Nursery ("Nursery" suggests plants or children and says nothing about choosing); Hatchery ("Hatchery", "farm" and "kennel" are literal renderings); Breeding ground; Mutate.
  - Sources: [Adea](https://adea.dei.uc.pt/); [Foundry (open-source tool)](https://github.com/jmilinovich/foundry/blob/main/README.md); [CDV Lab, evolutionary system](https://cdv.dei.uc.pt/projects/evolutionary-type-design-system); 2 more in the JSON. Gathered for the draft term, Evolve. The final term rests on the review: TR and ED against EN, ES and A11.
- **Spanish: Criadero**. Eliges las variantes que más te gustan y de ellas nace la siguiente generación.
  - Not this: «Explorar», que no parte de padres.
  - Avoid: breeder; incubadora; generador; evolución.
- **Objection** (First-time user, high): The English definition («Pick the variants you like best; the next generation grows from them») would be a perfect button hint. The Spanish one stacks «genera camadas», «las cruzas» and «nace»: a farm.
- **Answer.** Seven messages put the name after an article or a preposition and none can be written with a verb; "parents" and "generation" need the image. The subtitle carries the meaning in both languages. (Ruling 10.) [L283]
- **For the translator.** Name of a view. In a third language translate the function, “Variants from the ones you pick”, if breeding offends or says nothing. In sentences, always in quotes.
- **Today:** «criadero» 26 on screen, 9 for agents.
- **Pair** (as drafted): Not partners in tone: English drops the animal metaphor, Spanish keeps it as a proper name and forbids «evolución». Each study is low or medium. The metaphor would then live in Spanish only.
- **Proposals:** P112, P113, P121.

### generation-vocabulary

The words of the Criadero: the set born at once, its members, the chosen ones, the round. Where: Criadero.

- **English: Set; Generation; Variant; Parents**. Set: the variants made together. Generation: each round of picking. Variant: one result. Parents: the ones you pick.
  - Not this: Styles of the family.
  - Avoid: Litter; Brood; Batch; Offspring; Children.
  - Sources: [Foundry (open-source tool)](https://github.com/jmilinovich/foundry/blob/main/README.md); [Gráphagos](https://www.graphagos.com/try-it/); [Adea](https://adea.dei.uc.pt/); 1 more in the JSON. Gathered for the draft term, Generation; variants; parents. The final term rests on the review: TR; P114.
- **Spanish: Camada; Generación; Variante; Padres**. Camada: las variantes que nacen juntas. Generación: cada vuelta de elegir. Variante: un resultado. Padres: las que eliges.
  - Not this: Estilos de la familia.
  - Avoid: tirada; cría (as a label); población («población», «individuo», «cromosoma»: the technical words of evolutionary computing. Exact and cold); individuo; batch; lote; ronda.
  - Sources: [Diccionario de la lengua española](https://dle.rae.es/camada); [Genetic algorithms lab book](https://josemagalan.github.io/genetic-algorithms-lab-book/02-ciclo.html); [Diccionario de la lengua española](https://dle.rae.es/generación). Gathered for the draft term, camada; variante; generación; cruzar; padres. The final term rests on the review: TR; P114.
- **Objection** (First-time user, medium): Five Spanish nouns to learn for one act: choose and get more like it. «Padres» for two drawings needs explaining every time.
- **Answer.** English now separates the set from the round. "Round" and «ronda» are plainer but lose the parents, and with them why the next ones look alike. [L284]
- **For the translator.** “Generation” is also the act of generating: here, descent.
- **Today:** «camada» 13 on screen, 0 for agents; «cría» 21 on screen, 6 for agents; «crías» 8 on screen, 2 for agents; «generación» 7 on screen, 4 for agents; «tirada» 10 on screen, 0 for agents; «padre» 11 on screen, 0 for agents.
- **Pair** (as drafted): English has one word, Generation, for the set and the round, and forbids "Litter"; Spanish keeps «camada» for the set and «generación» for the round.
- **Proposals:** P114, P119, P124.

## The name «ADN» / DNA

**Verdict.** No as the title, yes as the subtitle: Parameters / Parámetros, “the DNA of your typeface: every letter changes at once” / «el ADN de tu tipografía: cambian todas las letras a la vez».

**Why.** A DNA is fixed and hidden, and these are sliders one moves; no reviewer and no tool supports it as a place to click, and the rows are already called parameters. It survives as the subtitle, where the metaphor does its real work: the traits belong to the whole family, and six sources use it that way. The decision applies once kerning and font info leave the panel; those moves (P050, P051) are part of it. The owner likes the name: said plainly, the evidence is against it as the title and for it as the subtitle.

**Best argument against the verdict.** It is the trade’s own metaphor in both languages, better attested in Spanish than the word that replaces it, short and memorable; there is only one panel, always open, and the owner likes the name.

**To overrule.** "I want the panel to have a character of its own": then DNA / «ADN» is the title, with "Parameters of the whole typeface" in view under it.

Ruling 1, proposal P027. What follows is the evidence, as the draft gathered it; its names for groups and panels are those of today.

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

## The name of one-off pieces: Rotulación / Lettering / Composición

**Verdict.** Lettering / Lettering, each item a piece / pieza, with «rotulación: logotipos y títulos» in the Spanish subtitle. «Rotulación» is defensible, not wrong, and the fallback; «Composición» is wrong in either case.

**Why.** It is what the trade calls it in Spanish (eight sources against five), «rotulación» reads as sign painting in part of Latin America, and the pair needs no translation. It is a trade loanword like «kerning», which also stays. «Rotulación» is defensible, not wrong, and the right fallback if the owner wants no English in the Spanish interface; «Composición» is wrong in either case, because it means typesetting.

**Best argument against the verdict.** «Rotulación» is the Spanish name of the craft, Castro, Sesma and Museo ABC give it as the equivalent, and the interface is being cleaned of English words that have a Spanish one.

**To overrule.** "The Spanish interface speaks Spanish": then «Rotulación», with the subtitle «logotipos y títulos», and "Lettering" in English.

Ruling 2, proposal P007. What follows is the evidence, as the draft gathered it; its names for groups and panels are those of today.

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
