# Review log

The seven reviewers are models playing points of view: this is a stress test of the draft, not research with users. "Conceded" means that the objection holds on its evidence, not that a person was observed.

Seven reviewers, working apart, gave 2867 verdicts on 1531 targets; 1727 of them object. This log answers every objection. It has one entry for each of the 178 proposals and the 106 glossary terms, one for each objection of high or medium severity on anything else (those that repeat an objection to a proposal are answered there), and 8 entries for the low ones, grouped by pattern. The same content is in `review-log.json`, and the verdicts by target in `review/consolidated.json`.

| Decision | Proposals | Terms | Messages, labels and behavior | Total |
|---|---|---|---|---|
| accepted as proposed | 38 | 19 | 0 | 57 |
| amended | 105 | 84 | 364 | 553 |
| replaced | 15 | 3 | 0 | 18 |
| withdrawn | 2 | 0 | 0 | 2 |
| recorded for the plan | 18 | 0 | 199 | 217 |

The files in `decisions/` carry the final wording, text by text. Where a sentence of this log joined several messages, it is split there. The entries marked **Settled** were corrected when the decisions were made one whole: their wording was not true to the code, two entries disagreed, or the name in `names.md` won. [decisions/settled.md](decisions/settled.md) has the list.

Every entry is decided: 23 by the orchestrator, in twelve rulings, and the rest by the clerk. The final wording is also in `glossary.md` (terms), `proposals.md` (the 178 changes) and `names.md` (every item of the interface).

## The twelve rulings

The review left twelve ties. The orchestrator ruled on them; each entry they touch gives the reason, the strongest argument against and the sentence that overrules it, and [review/ties.md](review/ties.md) has the options and the evidence. Number 12 is also a question for the owner.

| | Question | Decision | Entries |
|---|---|---|---|
| 1 | The panel of family-wide parameters | Parameters / Parámetros; subtitle: the DNA of your typeface: every letter changes at once / el ADN de tu tipografía: cambian todas las letras a la vez | L027, L279 |
| 2 | The name of one-off pieces | Lettering; subtitle: logos and titles drawn as one piece / rotulación: logotipos y títulos | L007, L275 |
| 3 | The grid of all glyphs | Glyphs / Glifos | L002, L003, L239, L240 |
| 4 | The mode for trying text | Tester / Pruebas | L004, L092, L103, L241, L243 |
| 5 | A position on the axis that has no name | Unnamed / Sin nombre | L008 |
| 6 | The heading over thickness, contrast and stress | Thickness & contrast / Grosor y contraste | L028, L216 |
| 7 | The Spanish for Skin | Skin / Piel; line: an effect over every letter; your drawing does not change / un efecto sobre todas las letras; tu dibujo no cambia | L037, L280 |
| 8 | Kerning class or kerning group | Automatic kerning / Kerning automático | L038, L224 |
| 9 | The third kind of serif | None; Slab; Bracketed / Sin serifa; Egipcia; Con curva | L041, L203 |
| 10 | The breeding view | Breeding / Criadero; subtitle: variants from the ones you pick / variantes a partir de las que eliges | L112, L113, L283 |
| 11 | A new random draw | Shuffle / Cambiar al azar | L115, L263 |
| 12 | The language of the starting brief and of the default caption | English, for both / En inglés, los dos | L798, L799 |

## What changes most on the screen

1. The bar says «Guardado» / Saved with no number, and "version" is left to the font's own field (P009, P040).
2. Font info / Información de la fuente becomes a place of its own, neither a parameter nor part of the export (P051, P052).
3. Kerning goes to Spacing & kerning / Espaciado y kerning, which names both halves in both languages (P001, P050).
4. The groups of parameters are Proportions, Thickness & contrast, Shape, Optical corrections, Serifs & terminals, and a new Ornament / Ornamento (P028 to P032, P046).
5. The button of a parameter says what it does: back to the value it had on opening (P056).
6. The scale of a letter reads Parametric, Retouched, Custom skeleton, Custom outline / Paramétrica, Retocada, Esqueleto propio, Contorno propio (P072).
7. The gray letter is the parametric letter, and "background" is left to the image (P075, P077).
8. Vista en vivo / Live preview replaces «vista rápida», which on a Mac is Quick Look (P101).
9. The severities keep today's Spanish phrases: Impide exportar, Conviene revisar, Para saber, En orden (P127).
10. Every message about loss tells the truth of today's code: files that an export replaces, undo that a piece loses, a rejection that is final (P132, P161, P162 and the entries on pieces and trash).
11. The panel is Parameters / Parámetros, and the DNA is its subtitle (P027). The mode for trying text is Tester / Pruebas (P004), the grid is Glyphs / Glifos and its neighbor Glyph editor / Editor de glifo (P002, P003).

## Disputed facts

Checked on the sources themselves or in the code of this branch.

| Question | Found |
|---|---|
| Does «grosor del asta» have a Spanish source? | Yes: Unos Tipos Duros, third workshop. The draft said no. |
| Does anybody who writes in Spanish say «maestro»? | Yes: Parangone, Mexico. «Máster» still wins as the word of the Spanish Glyphs tutorials. |
| Does "Curve compensation" have a source? | Yes: a heading in the FontLab manual. The change is withdrawn. |
| Is «Vista rápida» taken? | Yes: it is Apple's Spanish for Quick Look. |
| Is the background of other editors a guide or a layer? | An editable layer in Glyphs. |
| Is "version" free for the saved state? | No: it is a field of the project and is written in the font. |
| Are the names of groups only labels? | No: they are the ids of saved locks. |
| Do the parameters mean the same in every typeface? | No: Osario reads five of them as other things. |
| Is a serif with a bracket always bracketed? | No: the start Didona sets it at 0. |
| Does the reset of a parameter go back to the saved value? | No: to the value on opening. |
| Does the preview of a proposal that restores a revision show it? | No: it shows the present design. |
| Can a rejected proposal be recovered? | No. |
| Do the previous files survive a failed export? | No, once the build has begun. A refusal by validation deletes nothing. |
| Does erasing hide a failure of the disk? | Yes; a later erase tries again. |

Not checked here, and taken from the reviewer who tried it: that a lettering piece has no copy in the browser, that snapshots survive the erasing of their typeface, and what a screen reader says of the changed marker (P058), where a finding of the map and the reviewer disagree.

## One name, one thing

| Word | What it named | Now |
|---|---|---|
| «Espaciado» / Spacing | mode, group, slider, sheet | Espaciado y kerning (mode); Espaciado general (slider); Hoja de espaciado (sheet); no group |
| «Trazo» / Stroke | group, tool, grade, line | the line of a skeleton and the tool that draws it; «grosor del trazo» only in pieces |
| «Peso» / Weight | axis, stem, group | the axis only |
| «Versión» | field, saved state, random result, final image | the field of the font only |
| «Variante» / Variant | random result, style | the random results only |
| «Referencia», background | ghost letter, image | letra paramétrica; imagen de fondo |
| «Prueba» / Proof | mode, sheet, automatic test | Pruebas is the mode; what is inside it is a sheet / hoja; automatic tests are «comprobaciones» |
| «Uso» and «¿Para qué es?» | switch and free text | Uso previsto (switch); the question (brief) |
| Contrast in a liquid piece | letters, finish | Contrast (letters); Finish contrast / Contraste del acabado |
| «Fusión» | letters, finish | Fusión de las letras; Fusión del acabado |
| «Irregularidad» | two sliders were proposed | the parameter (P068); in liquid pieces, Diferencia entre letras |
| Compare | snapshot, starting point | A/B con la instantánea; Comparar desde ahora |
| «Color» | group, fill | the fill only |
| «Hueco» | inside of a letter, space between letters, gap of a skin | contraforma for the inside of a letter; «espacio» between letters; Separación in the skin; «hueco» only for a contour that cuts the ink |
| «Ajuste» | what one letter changes, values of a skin, preset | what one letter changes; the others are «valores» |
| «Corte» / Cut | end of a stroke, gap, skin | Corte de terminal; Ancho del corte; the skin is Slices / Tajos |

Words with two senses that stay, told apart by their object: *checks* (of the design, of the files), *letters* (of the piece, to draw), *contour* (of the letter, one closed line).

## The last pass over the whole set

After the rulings a script listed every label used for more than one thing, every forbidden synonym in a final text and every placeholder that differs between the languages. What it found:

| Found | Resolved |
|---|---|
| Ruling 4 gives «Pruebas» to the mode, while the sheets and the image an agent looks at were also «prueba» / "proof". | Sheet / hoja for what is inside the mode, image / imagen for what agents read. No final text says proof. |
| Ruling 3 says «Editor de glifo»; P002 had decided the short «Editor». | The tab and the term take the full name in both languages; «Editor» is only the short form for a narrow tab. |
| P003, P112 and the messages on moving between modes assumed Overview. | Glyphs / Glifos everywhere. |
| The side column and the grid were both «Glifos». | Glyph list / Lista de glifos for the column; Letters of the piece / Letras de la pieza in Lettering. |
| «Espaciado» named a mode, a group, a slider and a sheet. | Espaciado y kerning (mode), Espaciado general (parameter), Hoja de espaciado (sheet; short «Espaciado» only as an option under Hoja). The group is gone. |
| "Spacing & Kerning" and "Spacing & kerning" were both in use. | Sentence case, like every other label. |
| «Peso» / weight still named a master, a stem and a thickness. | Peso / Weight is the axis. Máster / master, Grosor del asta / Stem thickness and Grosor del trazo / Stroke thickness are the others. |
| «Hueco» named the inside of a letter, a gap and a skin value. | Contraforma for the inside of a letter; Separación for the skin; «hueco» stays only for a contour that cuts the ink. |
| «Ajuste» named a value of one letter, of a skin, of a piece and a setting. | Ajuste is only what one letter changes; the rest are valores / settings. |
| "Accept" and «aceptar» were used for notices and for failures of the lab. | Accept only for a proposal; Keep it this way / Lo quiero así for a notice; "could not save" / «no pudo guardar» for a failure. |
| «Poner», «vestir», «adoptar» and «aplicar» were one act. | Aplicar / Apply. |
| «Unir» was the act on a family and what strokes do. | Emparejar / Pair for upright and italic. |
| "Revision {rev}" was still in the texts on the saved state. | Saved / Guardado; the number is in the hint, as Revision / Revisión. |
| "Revert to saved" was offered on a parameter, where it goes back to the value on opening. | "{parameter}: back to {value}, as when you opened it"; Revert to saved only in the notice of a failed save. |
| "Reset" was on parameters, letters and moved points as well as on skins and pieces. | Reset to default / Restablecer only where a default exists (skins, pieces); Remove all adjustments and Reset moved points for the others. |
| "Engine" and «motor» reached the designer. | Live preview / Vista en vivo. The word stays only in a note for developers. |
| The state of the server said «En vivo» beside the Vista en vivo. | Connected / Conectado and three more states, new wording of this pass. |
| «Simetría» / "Symmetry" named the mirror of the whole piece and the pairing of its branches; "Claws" and "Sharpened ends" were one value. | Mirror / Espejo for the piece, Paired branches / Ramas en pareja; Sharpened ends / Puntas afiladas. |
| «La terminal» and «el terminal» were both in the texts. | El terminal, masculine; a computer's is «la línea de comandos». |
| Vendor ID was "Foundry code" in some texts. | Vendor ID / Código de la fundición (Vendor ID). |
| Severities had two sets of names. | Blocks export, Worth a look, For your information, OK / Impide exportar, Conviene revisar, Para saber, En orden. |
| The third heading of the review was "Kept this way" in one entry and "You want it this way" in another; the button beside it is another thing. | Heading Kept this way / Lo quieres así; button Keep it this way / Lo quiero así. |
| Osario reads five parameters as other things, and the draft gave them the general names. | In Osario they are Hollowness, Horns, Needles, Barbs, Horn curve / Calado, Cuernos, Agujas, Barbas, Curva del cuerno. Same ids. |
| Placeholders had different names in each language ({parámetro} and {parameter}). | One English name in both languages, in every final text. |
| English texts quoted with « » and Spanish texts with “ ”. | “ ” in English and « » in Spanish, also around a letter or a family. |
| Lists of forbidden words were copied between terms: Font forbade "font", and Curve compensation its own attested name. | Each term has its own list, and a script checks that no term forbids itself. |
| Terms studied together shared one definition or one "what it is not". | Each of the 106 has its own, in each language. |
| "Keep the placeholder" was «Conservar la guía», «la letra provisional» and «la provisional». | Conservar la provisional; the full «letra provisional» at first mention. |
| A new random set was "New set" and "Another set at random" for the same button. | Another set at random / Otra camada al azar (same parents, other seed); New set from your picks / Nueva camada con tus elegidas (new parents). |
| Density, Length, Hook, Randomness and Angle were bare names in several skins. | Each value names its thing: Spike density, Spike length, Slice angle, Horn curve… / Densidad de las púas, Largo de las púas, Ángulo de los tajos, Curva del cuerno… |
| Seven buttons had an accessible name that did not contain the words on the button, which our own rule asks for: Use theirs, Try again, Ask an agent to fix it, Breeding, Restore it, Move to Trash, Adjust in “{glyph}” only. | The accessible name now begins with those words and adds the object after a colon: Use theirs: what the lab has / Usar lo suyo: lo que tiene el laboratorio. |
| The note under the master picker said "You are editing the {master} master" and the decision on the picker (P059) said "Your changes apply to {master}". | One sentence: Your changes apply to {master}, at {position}. / Tus cambios se aplican a {master}, en {position}. |
| Serifs counted as unchanged although two of its options change: Slab and Romana. | Renamed: Egipcia and Con curva. |

Repetitions that stay, and why, are in `names.md`.

## How to read an entry

Number · `target` · today → final (English / Spanish). An entry can add a hint, a subtitle, an accessible name or a place, also final. Two entries may share a target when they decide different things about it; the numbers tell them apart. Then each objection with its reviewer and severity, the answer, and the decision with what it rests on. Text in braces is a placeholder. The areas of messages were assigned from the file each comes from, so a few may sit under a neighbor.


## Top bar, modes and navigation


### Proposals

#### L001 · `P001` · Ritmo → Spacing &amp; kerning / Espaciado y kerning

- Type designer (Spanish), medium: The direction is right, the Spanish is short by half: kerning is done here and the word disappears. The draft's own risk says so.
- Type designer (English), medium: The English is right: "Spacing & Kerning" is a chapter of the Glyphs handbook and FontLab says "Metrics & kerning". The Spanish names half of the mode, and the half it hides is the one that is already hard to find (P093).
- First-time user, medium: Guess from the word. EN «Spacing & Kerning»: the space between letters, plus a word I do not know. ES «Espaciado»: line spacing, as in a word processor, or the space of the whole text. It really edits the sides of each letter and the gap of particular pairs. Right direction, since «Ritmo» suggested music or animation, but bare «Espaciado» names a different control I already know.
- User of another editor, medium: English is right: it is the title of the chapter in the Glyphs handbook. The Spanish is not its partner: it hides half the mode, and leaves the word «kerning» unfindable. With the proposed Spanish labels, a search for «kerning» in the command palette matches no command, and what is left as the only result is «Pedir a un agente: kerning», which Enter runs.
- Translator, medium: The tab says kerning in English and hides it in Spanish. Two readers with two interfaces get two promises. Length: 89 % longer in English.
- Accessibility, high: In Spanish the mode, the sheet of the tester, the group of the panel (P032) and its slider would all be «Espaciado»: in Tester one hears «Espaciado 4», «Espaciado», «Espaciado», «Espaciado valor», «Espaciado». The English pair says kerning and the Spanish hides it.
- User of another editor, medium (on `mode.rhythm`): (See P001.) The mode does both jobs in both languages.
- **Answer.** Conceded. Bare «Espaciado» would name the mode, a group, a slider and a proof sheet, and it hides half of what the mode does; the English already names both halves.
- **Decision: amended**. Basis: Six reviewers converge on the same words; Glyphs handbook chapter title; the canvas already exposes «Espaciado y kerning» (F03, F22).

#### L002 · `P002` · Glifo → Glyph editor / Editor de glifo

- Type designer (Spanish), low: The pair must differ, agreed. «Editor de glifo» is the longest tab and no colleague says it.
- First-time user, medium: Guess. EN «Glyph editor»: an editor of ancient symbols. ES «Editor de glifo»: the same, Mayan writing. It really opens one letter to draw it. «Editor» helps; «glyph» is the one word on the tab I do not know, and it is the tab I most need.
- Translator, medium: 15 characters in a bar of seven tabs whose average today is 7. «Editor de glifo» is a place, the other tabs are contents.
- Short form: Editor / Editor
- **Answer.** The two neighbours must differ and that holds. With ruling 3 the grid is Glyphs / «Glifos», so the editor takes its full name in both languages, and bare «Editor» is only its short form where the tab is narrow. "Draw" / «Dibujar» would be false for the parametric letters that are only adjusted here, and "Glyph" / «Glifo» brings back the one-letter difference (F10).
- **Decision: accepted as proposed**, after ruling 3. Basis: F10; ruling 3.

#### L003 · `P003` · Glifos → Glyphs / Glifos

- Type designer (English), medium: Attested in RoboFont and Fontra, but here Font means the compiled file and the thing on screen is a Typeface. The tab would be the first exception to the glossary's first rule.
- First-time user, high: Guess. EN «Font overview»: a page of facts about the font (name, licence, size). ES «Glifos»: symbols that are not letters. It really is the grid of every character. EN misleads towards metadata; ES keeps the word a newcomer cannot read, and keeps it also on the left column. In the first hour I would open several tabs to find «all my letters».
- User of another editor, low: «Font Overview» is RoboFont's own name, so I would find it. Two faults: the glossary reserves Font for the compiled file and forbids it for the design, so this tab breaks the draft's own rule; and in Spanish «Glifos» stays one word away from the column «Lista de glifos» next to it, which holds the same things.
- Translator, medium: Not a pair (see glyph-overview): “Font overview” back-translates as «Vista general de la fuente», «Glifos» as “Glyphs”. Length: 117 % longer in English.
- **Answer.** "Font overview" is dropped by everyone who tested it against the glossary: Font is the compiled file here. What remained open was whether the two languages must be literal partners. Settled by ruling 3 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 3. Basis: Glossary rule font = file; RoboFont and Fontra say "font overview".
- Reason: An exact pair in plain words. Its neighbor becomes Glyph editor / Editor de glifo, which removes the one-letter likeness that was the real problem; "Overview" alone does not say of what.
- Strongest argument against: "Glyphs" is also the name of a rival program, and in both languages the tab stands one word away from the side column, Glyph list / Lista de glifos, which holds the same letters.
- To overrule: "Overview": then Overview / «Glifos», a pair by function and not by word.

#### L004 · `P004` · Tester → Tester / Pruebas

- Type designer (Spanish), medium: See the term tester: a «probador» is a fitting room. The craft makes «pruebas», and the mode is full of proof sheets.
- First-time user, medium: Guess. EN «Tester»: a person or a cosmetics sample; close enough. ES «Probador»: the fitting room of a clothes shop. It really lets me type text in my typeface. A verb says it with no metaphor.
- Translator, low: «Probador» is first a fitting room; still, 8 characters, one word, attested. Tried «Prueba» (also evidence) and «Textos» (says less).
- **Answer.** «Probador» does mean fitting room first. It also has two sources and leaves «prueba» free for each sheet inside the mode; «Pruebas» is the better trade word but would name the mode and its sheets. Settled by ruling 4 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 4. Basis: glossary term tester; proof term.
- Reason: «Probador» is first a fitting room, and «pruebas» is the word of the craft, as the Spanish-speaking type designer argued.
- Strongest argument against: «Pruebas» is a common word in the plural, close in sense to «Comprobaciones», and it is not the literal partner of "Tester"; «Probador» has two sources for exactly this use.
- To overrule: «Probador»: then the sheets can be «pruebas» again.

#### L005 · `P005` · Release → Export / Exportar

- First-time user, medium: Guess, both languages: a button that saves a file at once. It is a mode that first lists what is wrong with the typeface. «Export» is far better than «Release», but as a newcomer I would avoid the tab until the end and so never find the list of problems.
- Translator, medium: Spanish needs two words where English has one: tab «Exportar», result «la exportación». About ten sentences of the inventory put the name after an article («el release», «En Release»).
- Destructive actions, medium: «Exportar» is the right verb, and it raises the stakes: in every editor exporting adds files where you choose; here it deletes the previous set first, and leaves none if it fails.
- Hint: Makes the font files and replaces the previous ones / Crea los archivos de fuente y reemplaza los anteriores
- Noun: the export / la exportación
- **Answer.** The verb stands. Two objections are right: Spanish needs a noun for the result, and the previous files are deleted before the new ones are built (release.ts:208), so the button's hint must say "Replaces the previous files" / «Reemplaza los archivos anteriores». "Check & export" is refused: the checks have their own card and two verbs make a longer tab than any other.
- **Decision: amended**. Basis: release.ts:208 opened; five reviewers accept the verb.

#### L006 · `P006` · Variaciones → Explore / Explorar

- Type designer (Spanish), low: There is no Spanish proposal. «Explorar» works and avoids both the axis and the «variantes» of a family.
- Type designer (English), low: Explore holds in English. With no Spanish the two languages cannot be compared, and the items inside are called variants, so the partner is within reach.
- First-time user, high: Guess. EN «Explore»: a feed of typefaces by other people. ES: undecided, so there is nothing to judge or translate. It really shows random changes to MY typeface, which I can apply. The dangerous part is unsaid: something here can change my design.
- User of another editor, medium: Dropping «Variations» is right: FontLab has a Variations panel with the axis sliders. But the Spanish is left empty, so the mode has no name in the language it ships in today.
- Translator, medium: No Spanish, and a verb among nouns: “Go to: Explore” reads as two commands.
- Accessibility, low: The Spanish half is empty. As a button name «Variaciones» says a result, «Explore» an action: a listener of each language gets a different idea.
- **Answer.** The missing Spanish is supplied and four reviewers give the same word. "Variations" / «Variaciones» is refused because it names the axis sliders in FontLab and the technology in OpenType. A verb among nouns is no fault: Export is one too. The dangerous part, that applying changes the design, belongs on the Apply button, not in the tab.
- **Decision: amended**. Basis: Convergence of A11, ED, EN and ES; FontLab Variations panel (research).

#### L007 · `P007` · Composición → Lettering / Lettering

- Type designer (Spanish), medium: My verdict: accept «Lettering» for the tab, on condition that «rotulación» is seen once on the screen. Best argument against: the interface is being cleaned of English and Spanish has a word that Argentina and Spain both equate with it; for signs it may even be the more exact. What decides it for me is the reader who draws logotypes and never painted a sign.
- First-time user, high: Guess. EN «Lettering»: letters, so the same thing as «Typeface» beside it. ES «Lettering»: an English word I may link to hand-drawn notebooks. It really makes one word as a picture, for a logo or a title. Neither tab says why I would leave the other. First hour: I make a logo as a whole typeface, or never find this workspace.
- First-time user, high (on `topbar.workspace.piece`): Case 2. ES «Rotulación»: shop signs, vans, road signs; at least it says «a text made to be seen». ES «Lettering»: notebooks with pretty letters, or nothing. ES «Composición»: a music piece, a school essay or a collage; it is the only one that made me guess «put things together». EN «Lettering»: letters, so the same as Typeface. EN «Composition»: an essay or a photo. None says «one word, as a picture». Of the three, «Rotulación» fits least badly in Spanish by itself and «Lettering» is the only possible one in English, and both need the example that today is only in the empty screen: «(logotipos, títulos)». First hour: a person who needs a logo starts a 300-character typeface.
- Subtitle: logos and titles drawn as one piece / rotulación: logotipos y títulos
- **Answer.** «Composición» falls: in the trade it is typesetting. Between «Lettering» and the owner's «Rotulación» the evidence leans to the first and did not settle it. Settled by ruling 2 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 2. Basis: glossary term lettering (8 sources, 5 for rivals); owner's preference weighed.
- Reason: It is what the trade calls it in Spanish (eight sources against five), «rotulación» reads as sign painting in part of Latin America, and the pair needs no translation. It is a trade loanword like «kerning», which also stays. «Rotulación» is defensible, not wrong, and the right fallback if the owner wants no English in the Spanish interface; «Composición» is wrong in either case, because it means typesetting.
- Strongest argument against: The interface is being cleaned of English, Spanish has a word that everybody can read, and to whoever is new «lettering» is a notebook craft or nothing.
- To overrule: "The Spanish interface speaks Spanish": then «Rotulación», with the subtitle «logotipos y títulos», and "Lettering" in English.

#### L008 · `P008` · Instancia → Unnamed / Sin nombre

- Type designer (Spanish), medium: «Interpolada» is precisely the word of the trade for a style that nobody drew. «Entre instancias» replaces a term everyone knows with one that is false past the last instance.
- Type designer (English), low: "Interpolated" does not separate this position from its neighbours: named instances between masters are interpolated too. What is special is that it has no name.
- First-time user, low: Guess. EN «Interpolated»: a mathematical term. ES «Entre instancias»: between occurrences of something. It means the thickness shown is not one of the named ones. Neither word helps, and the Spanish is untrue past the last one, as the draft admits.
- User of another editor, medium: «Interpolated» does not separate the two cases: in Glyphs the named instances are themselves the interpolated ones («interpolated instances»). The word would label the unnamed position with a property the named ones share. The Spanish already says it right.
- Translator, medium: “Interpolated” is a calculation, «Entre instancias» a place, untrue past the last one. A feminine «Interpolada» needs a noun that is not on screen.
- Accessibility, low: The select would be announced «Instancia, Entre instancias», which repeats the word; the value matters more.
- **Answer.** Both proposed words fail a test: named instances are interpolated too, and «Entre instancias» is false beyond the last one. "Unnamed" is true at every position. The type designer in Spanish defends today's «Interpolada». Settled by ruling 5 (ties.md).
- **Decision: replaced**, by the orchestrator, ruling 5. Basis: Glyphs calls named instances interpolated; the draft's own risk line.
- Reason: It is true at every position, also past the last instance, and the number beside it says where one is.
- Strongest argument against: It says what the position lacks and not what it is: a designer looks for "interpolated" / «interpolada», the word of the trade for what lies between masters.
- To overrule: "A designer must recognize it at once": Interpolated / Interpolada, knowing that it is inexact.

#### L009 · `P009` · Guardado · rev {N} / Cambios sin guardar → Saved / Guardado

- Type designer (Spanish), high: See the term revision. «Versión» is the number in the font, and foundries announce it as such. The status bar is the worst place for a second one.
- Type designer (English), low: English fine. Spanish «versión 12» beside a field «Versión 1.000» invites the very confusion the English avoids.
- User of another editor, high: Both words already mean the version of the font. The metadata field is «Versión 1.000», and in Glyphs the Version field is written to the font as fontRevision. «Guardado · versión 1» at the foot and «Versión 1.000» in the metadata would be two numbers under one word on one screen, and I would believe that the counter goes into the file.
- Translator, medium: «Guardado · versión 12» and «Versión: 1.000» will stand on the same export screen (rows of ReviewCard and ReleaseCard): two numbers with one name. English keeps Revision and Version apart; Spanish must too.
- Accessibility, medium: The words are better, but the text is not in a live region: saving, saved, unsaved and failed are silent in the bar whatever they are called.
- Destructive actions, high: A number is a promise of a door. No screen opens, compares or restores a revision, so «versión {N}» tells the designer that there is a way back that only an agent can walk. «versión» also collides with the Versión field of the font (P040).
- Accessibility, high (on `statusbar.saved`): «Cambios sin guardar», «Guardando…», «Guardado», «Error al guardar» change in plain text. Watched a change being saved: nothing in a live region.
- Accessibility, high (on `statusbar.saved`): Save state is never announced. A change went from «Cambios sin guardar» to «Guardado · rev 2» with nothing in a live region. A failed save does raise a banner with role alert.
- Checked: version is a field of the project with default 1.000, shown in the inspector and in the review; the Glyphs handbook says it is written as fontRevision. No screen calls the function that restores a revision.
- Hint: Revision {revision} / Revisión {revision}
- **Answer.** Conceded. «Versión» is already the metadata field written into the font, and a number in the bar promises a way back that no screen offers: api.restore exists in the client and nothing in the interface calls it. The bar says the state only; the save counter keeps one noun, revision / revisión, in hints and history.
- **Decision: replaced**. Basis: project.ts:63, Inspector.tsx:249 and Review.tsx:25 (version is a field); api.ts:159 has no caller in the interface; Glyphs handbook, Font: version is written as fontRevision.

#### L010 · `P010` · Glifos → Glyph list; Letters of the piece / Lista de glifos; Letras de la pieza

- Type designer (Spanish), low: The name is right for the typeface only; the same column holds the letters of a piece.
- First-time user, low: Guess: a list of symbols. It is the column of letters, and the search in it says «glifo» too. It is on screen from the first second, so it teaches the word or loses me.
- Accessibility, medium: Right for the landmark. For the button that shows it, the name must also say when the column holds the letters of a piece, and the state (expanded or not) is missing.
- Accessibility, medium (on `web:components/TopBar.tsx:72d49efa`): The name has both states and the button exposes neither (no expanded or pressed). The tooltip gives another name.
- Accessibility, medium (on `topbar.left`): Name with two actions, no expanded state, and a tooltip with another name («Panel de glifos»). Snapshot: button "Mostrar u ocultar la columna izquierda", no state.
- Accessibility, medium (on `rail`): Landmark «Glifos», mode «Glifos». 316 stops between the bar and the canvas, with no way to jump and no arrows.
- **Answer.** The column needs two names because it holds two things. The button that shows it must take the name of what is inside and expose whether it is open. "Characters" is refused: the column also lists alternates and ligatures, which are not characters.
- **Decision: amended**. Basis: A11 and ES converge; interface-map topbar.left.

#### L011 · `P011` · Espacio de trabajo → Workspace / Espacio de trabajo

- User of another editor, low: FontLab uses Workspace for a saved arrangement of panels (Window &gt; Workspaces). As a name heard only by assistive technology it does little harm, but it should not be printed.
- Translator, low: 9 against 18 characters, but it is an accessible name only. Length: 100 % longer in Spanish.
- **Answer.** It is only an accessible name, so its length and FontLab's other use of "workspace" do no harm; it must not be printed on screen.
- **Decision: accepted as proposed**. Basis: Four accept; accessible name only.

#### L012 · `P012` · Tipografía → Typeface / Tipografía

- First-time user, low: Guess. EN «Typeface»: a font; good. ES «Tipografía»: the fonts, or the subject. Alone it works; beside «Lettering» the difference is invisible, because both are «letters».
- Translator, low: Beside «Lettering», «Tipografía» reads as the craft.
- **Answer.** The ambiguity with the discipline is real and disappears beside its neighbour once Lettering carries a subtitle (P007).
- **Decision: accepted as proposed**. Basis: Both studies; four accept.

#### L013 · `P013` · {the family name} → Typeface; Family; Font / Tipografía; Familia; Fuente

- Type designer (English), medium: The three-way split is right, but it leaves an upright and its italic as two typefaces. In the trade they are one family, usually one typeface with two styles. A menu that lists one line per family and calls each half a typeface will read as a mistake.
- First-time user, medium: Three nouns are correct, but office software taught me one: font. If a message says «typeface», the next «family» and the next «font», I think they are three objects and look for the other two.
- Translator, medium: The three pairs are right, but the project holds one half of a family: with {family} in sentences such as «“Lab Sans” ya tiene cursiva» the noun changes from line to line. Length: 50 % longer in Spanish.
- Use: Typeface: the design. Family: the line in the menu, upright and italic together. Font: the file. / Tipografía: el diseño. Familia: la línea del menú, redonda y cursiva juntas. Fuente: el archivo.
- **Answer.** The three-way split stands. The objection about italics is right: one family with an upright and an italic must not be counted as two typefaces, so its halves are called upright and italic. Merging the three nouns into "font" would lose the difference between the design and the file, which this product lives on.
- **Decision: amended**. Basis: EN and TR converge; F09.

#### L014 · `P014` · Modos del lienzo → Modes / Modos

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Seven accept.

#### L015 · `P015` · [top bar, no visible name] → (no wording: behavior or note)

- Type designer (Spanish), low: «Barra principal; Estado; Guardado»: the third reads as «saved» even when nothing is.
- Translator, medium: “Saving” is a gerund (in progress), «Guardado» a participle (done): opposite states for a screen reader. Length: 88 % longer in Spanish.
- Accessibility, medium: Header and footer are already landmarks (banner, contentinfo) and need no name. Calling the footer «Estado» promises a status that is never announced: it is plain text. «Guardado» for a banner that appears when saving fails says the opposite.
- Use: No names for the header and the footer; the save text is a status region; the failure banner is an alert. / La cabecera y el pie van sin nombre; el texto de guardado es una región de estado; el aviso de fallo es una alerta.
- **Answer.** Conceded. The landmarks already have roles; «Estado» and «Guardado» would promise something false or never announced.
- **Decision: replaced**. Basis: A11 walked it in the browser; TR and ES saw the same contradiction.

#### L016 · `P016` · {Weight (wght)} → {axis}, {value} / {axis}, {value}

- Translator, medium: The value needs a number format and, in other languages, another order: one message, not name + space + value.
- Accessibility, medium: The number is the value of the slider, not its name: «Weight 400, 400». A name that changes while one drags is announced again and again.
- User of another editor, medium (on `topbar.axis.slider`): (See P016, P017.) The place is good: FontLab too keeps axis sliders with a play button at hand, in its Variations panel. What I would miss is the word preview: at the top, beside the project name, it looks like a setting of the font.
- Accessibility, medium (on `web:components/TopBar.tsx:ecc91043`): The main slider is announced «Weight (wght)»: an English word and a file tag, said to a Spanish listener. The tester calls the same axis «Peso».
- Accessibility, medium (on `web:components/TopBar.tsx:d96e4e8d`): «Valor wght» cannot be pronounced or understood without knowing OpenType tags.
- Accessibility, medium (on `topbar.axis`): Four names for one axis: «Animar eje», «Weight (wght)», «Instancia», «Valor wght»; the first word heard on the main slider is English.
- Hint: Axis {tag} / Eje {tag}
- Example: Weight, 400, Regular / Peso, 400, Regular
- **Answer.** The number is the value of the control and not part of its name; put in the name it would be read twice and announced at every step. The name and the number still sit side by side on screen, formatted by locale.
- **Decision: amended**. Basis: A11 and TR converge; owner's constraint: stored axis names do not change.

#### L017 · `P017` · Instancia → (no wording: behavior or note)

- Type designer (Spanish), low: One position, yes. But moving weight beside the text is the most frequent test in the tester, so the slider there must stay, linked.
- Type designer (English), low: One position, one control is right in theory. In the tester the weight slider is part of reading: size, leading, weight and tracking are tried together, and the bar above also changes what is edited.
- User of another editor, high: It merges two things my tools keep apart. The master buttons choose what I edit; the instance list and the slider choose what I preview. In Glyphs the first is in the toolbar (Cmd-1…9) and the second in the Preview area. If «the others are removed or linked» includes the master buttons, the difference between editing Bold and looking at 700 disappears.
- Translator, low: No wording problem; «Un solo control de eje» is a description, not a label.
- Accessibility, medium: Fewer repeats is right by ear: five controls for one position. But the one left must be a real slider plus a number field, and Tab must reach it before the sheet.
- User of another editor, medium (on `topbar.axis.instance`): (See P017.) Not a duplicate to remove: choosing an instance to preview is a pop-up in Glyphs, beside the preview. Keep it joined to the slider.
- Use: One position to look at (axis and instance, the same in the top bar and in Tester) and one picker of the master to edit. / Una sola posición para ver (eje e instancia, la misma en la barra superior y en «Pruebas») y un selector del máster que editas.
- Place: Top bar and Tester (the position); Parameters panel (the master to edit)
- **Answer.** The merge went one step too far. Seeing a position and choosing what to edit are two things in every editor, and moving weight beside the text is the commonest test, so the tester keeps its slider, linked.
- **Decision: amended**. Basis: ED (Glyphs separates them), EN and ES converge.

#### L018 · `P018` · Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local → Font compiled; Font out of date; Compiling the font…; Couldn’t compile the font; Font not compiled; Live preview only / Fuente compilada; Fuente desactualizada; Compilando la fuente…; No se pudo compilar la fuente; Fuente sin compilar; Solo vista en vivo

- Type designer (Spanish), low: «Compilando» is honest, but «Desactualizada» alone does not say what.
- Type designer (English), low: Good words, incomplete set: today there are six states and three are named. "Compile error" is the one that must not be left to the translator.
- First-time user, medium: Guess. EN «Compiled»: a programmer's word. ES «Fuente compilada»: the same. It says whether what I see is the real file. «Out of date» alarms me: out of date compared with what, and is my work lost?
- Translator, medium: “Compiled” against «Fuente compilada»: the English label drops the noun that makes «Desactualizada» feminine. Length: 100 % longer in Spanish.
- Accessibility, medium: «Compiled» has no subject when heard alone, and only «Compilando» is in a live region (which appears with its text, so it may not be read); the result, out of date or error, is silent.
- Accessibility, medium (on `web:components/TopBar.tsx:8be6c7dd`): Why there is no compiled font, on a text without role.
- Accessibility, medium (on `web:components/TopBar.tsx:83f70d5a`): Jargon («FontFace») and an internal family name, on a text without role.
- Accessibility, medium (on `topbar.compile`): Text without role; only «Compilando» is live, and it is created with its text. The result and the error are silent.
- Accessibility, medium (on `topbar.compile`): «Compilando» is live but the element is created with its text, which many readers skip; «Desactualizada», «Error de compilación» and «Fuente real» are not live. Whether «Compilando» is read has to be tried with a real screen reader.
- **Answer.** All six states get words, each with its noun so that it makes sense alone. "Preview matches the font file" is friendlier but false while the letters shown come from the live preview. The result must reach a status region that exists before its text.
- **Decision: amended**. Basis: EN counted six states; A11, ES and TR on the missing noun.

#### L019 · `P019` · Atajos de teclado → Keyboard shortcuts / Atajos de teclado

- Accessibility, medium: A visible button helps, but the dialog it opens never takes focus, has no close button and lets Tab walk behind it.
- Accessibility, medium (on `dialog.help`): Dialog without focus, without a close button and without being modal: a reader is never taken to it.
- Accessibility, medium (on `dialog.help`): The sheet of shortcuts opens without taking focus, has no close button and lets Tab walk behind it. Escape does close it.
- Place: A button in the status bar or the project menu; a title and a close button in the dialog
- **Answer.** The wording stands. That the dialog never takes focus and is not modal is a defect: the plan must give it focus on opening, a close button and focus back on closing.
- **Decision: accepted as proposed**. Basis: Six accept; A11 for the defect.

#### L020 · `P020` · Copiar enlace del estado del tester → Copy link to this view / Copiar enlace a esta vista

- Translator, medium: «Copiar enlace» says nothing of which link once it is outside the tester. Length: 44 % longer in Spanish.
- Accessibility, low: In a list of commands «Copiar enlace» does not say to what; today's long label did.
- Place: Tester bar
- **Answer.** Conceded: in the palette, among other commands, "Copy link" does not say to what. «Prueba» is kept for proof sheets, so the object is the view.
- **Decision: amended**. Basis: A11 and TR converge.

#### L021 · `P021` · 1 – 7 → (no wording: behavior or note)

- User of another editor, medium: «Accept it as modal» is too easy. In FontLab the bare keys 1 to 5 are drawing tools (1 is the Contour tool): pressing 1 while drawing would throw me out of the editor into the Tester. In Glyphs a digit with Cmd changes the master.
- User of another editor, medium (on `shortcut.modes`): Bare 1 to 5 are tools in FontLab (1 Contour, 2 Eraser, 3 Knife, 4 Guides, 5 Rapid); Cmd-1…9 are masters in Glyphs and Cmd-1…4 tools in RoboFont. One stray digit in the editor changes the whole screen, and I have no key for the thing digits do in Glyphs: change master.
- Accessibility, medium (on `shortcuts`): Single letters, digits and signs act anywhere outside a field (1–7, R, B, C, V, P, O, [, ], ?, /), and cannot be turned off or changed (WCAG 2.1.4). Someone who dictates changes mode or redraws a piece.
- **Answer.** The plan must stop a stray digit or letter from changing mode while a tool or the canvas is in use, and let single-key shortcuts be turned off. Until then the sheet of shortcuts must say that they act anywhere outside a text field.
- **Decision: recorded for the plan**. Basis: WCAG 2.1.4 (A11); FontLab uses 1 to 5 for tools (ED).

#### L022 · `P022` · {the family name} → (no wording: behavior or note)

- Accessibility, medium (on `menu.project`): Name is only the family; the menu is not named; Escape does not close it; arrows do not move. Inside, rows read «Quebrada quebrada»: family and internal id glued together.
- Accessibility, medium (on `menu.project`): Focus is lost to the page body when a dialog opened from the project menu is closed (new typeface, delete, italic, trash), because the menu item no longer exists. Also after closing the palette with Escape. One starts again from the first of some 400 stops. «Añadir glifo» and «Completar alfabeto» do it right.
- Accessibility, medium (on `menu.project.open`): It is announced as a menu but does not behave as one: focus does not enter, arrows do nothing, Escape does not close.
- **Answer.** Confirmed by two reviewers. The plan must close the menu with Escape, move through it with the arrows or stop announcing it as a menu, and return focus to its button.
- **Decision: recorded for the plan**. Basis: A11 tried it in the browser.

#### L023 · `P023` · {the family name} → {family} / {family}

- Accessibility, low: The name «Lab Sans» does not say it is a chooser; only the description does.
- Accessible name: {family}, switch typeface / {family}, cambiar de tipografía
- **Answer.** The visible label stands; the accessible name adds what the button does and still begins with the visible text.
- **Decision: accepted as proposed**. Basis: A11, low severity.

#### L024 · `P024` · Eliminar «{familia}»… → (no wording: behavior or note)

- Translator, low: No wording beyond the ellipsis, which both languages use for “opens a dialog”.
- Use: One entry for each action. / Una entrada por acción.
- Place: The menu; the row keeps its icon
- **Answer.** The only remark concerns the ellipsis, which both languages use before a dialog.
- **Decision: accepted as proposed**. Basis: Six accept.

#### L025 · `P025` · Paleta de comandos → Command palette; Commands, glyphs, modes… / Paleta de comandos; Comandos, glifos, modos…

- Accessibility, medium: The dialog is well named. The button that opens it reads «Comandos, glifos, modos…» and is called «Abrir paleta de comandos»: Label in Name fails in every mode and the proposal does not mention it.
- Accessibility, medium (on `web:components/TopBar.tsx:75176807`): The visible label is «Comandos, glifos, modos…» and the name has none of those words: the only Label in Name failure Lighthouse reports, in all seven modes. Speaking what one reads does not work.
- Accessibility, medium (on `topbar.palette`): Visible label not in the name, in all seven modes (Lighthouse: label-content-name-mismatch).
- Use: First the dialog, then the button, seen and heard. / Primero el diálogo, después el botón, igual a la vista y al oído.
- **Answer.** The dialog's name stands. The button that opens it has a name without any of its visible words, so speaking what one reads does nothing.
- **Decision: amended**. Basis: WCAG 2.5.3; reported in all modes (A11).

#### L026 · `P026` · Atajos de teclado → Keyboard shortcuts / Atajos de teclado

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.


### Labels, messages and behavior

#### L311 · `web:components/Chrome.tsx:7a7b93d2` · El servidor tiene una versión más nueva (rev {rev}) que no incluye tus últimos cambios. → {author} saved while you were editing: {n} differences. Use theirs (discards your last changes; you can undo it) / Keep mine (replaces theirs) / {author} guardó mientras editabas: {n} diferencias. Usar lo suyo (descarta tus últimos cambios; se puede deshacer) / Conservar lo mío (reemplaza lo suyo)

- Also: `web:components/Chrome.tsx:37d76c7f`
- First-time user, high: Conflict between two saved versions (5 texts; the verdict is for the pattern). «El servidor tiene una versión más nueva (rev 12)… 3 diferencias con tu copia», with «Usar la del servidor» and «Mantener la mía». I must choose at once and nobody tells me what I give up. «Servidor», «rev» and «copia» do not help. First hour: with an assistant working beside me this can be my first decision, and nobody learns it by practice, because practice costs work. In the code, «mine» saves over the other version and «theirs» replaces mine, which can be undone in a typeface; in a piece the undo list is emptied (lettering.ts:280), so it cannot be undone.
- First-time user, high (on `web:components/Chrome.tsx:37d76c7f`): Conflict buttons (4 buttons). Neither says what it replaces. «La del servidor» is a machine's, so I would press «Mantener la mía» (the highlighted one) and save over a colleague's or an agent's work without knowing. First hour: one wrong click here costs more than any unknown word.
- **Answer.** Conceded: «el servidor» hides a person or an agent, and the highlighted button can wipe their work. Same wording as in the conflict notice of DES.
- **Decision: amended**. Basis: 1ST and DES converge.

#### L313 · `web:components/Chrome.tsx:781f47f7` · Sin guardar. → Not saved: the lab could not save your last change to “{glyph}”. There is a copy in this browser. Undo only “{glyph}” / Sin guardar: el laboratorio no pudo guardar tu último cambio en «{glyph}». Hay una copia en este navegador. Deshacer solo «{glyph}»

- First-time user, medium: A change that the lab does not save (12 texts; the verdict is for the pattern). «No se guarda. El laboratorio no aceptó el último cambio de «a»». I understand which letter; not why, nor whether the rest is safe. «Volver a lo guardado» throws away work, and only its tooltip says that it can be undone.
- **Answer.** Conceded: it must say that a copy exists and how to go on.
- **Decision: amended**. Basis: 1ST.

#### L314 · `web:components/Chrome.tsx:b2775ed4` · Sin servidor en :4317. Trabajas con el motor local; los cambios se guardan en este navegador. Fuente real, QA, release y agentes necesitan el servidor ( → The lab is not connected. Changes to the typeface are kept in this browser; changes to a piece are not, so don’t close it. You can’t export or use the agents until it is back. / El laboratorio no está conectado. Los cambios de la tipografía se guardan en este navegador; los de una pieza, no: no la cierres. Hasta que vuelva no podrás exportar ni usar los agentes.

- Destructive actions, high: The offline banner promises «los cambios se guardan en este navegador». True for a typeface, false for a lettering piece, which has no browser copy at all.
- First-time user, high: Working without the server (3 texts; the verdict is for the pattern). «Sin servidor en :4317. Trabajas con el motor local… Fuente real, QA, release y agentes necesitan el servidor (bun run dev)». A port, an engine and a command. The one sentence I need, that my changes are kept, is in the middle.
- **Answer.** Conceded: the promise is true for a typeface only. The plan must keep a browser copy of pieces too. Until then the notice must say so, and port numbers and commands leave it. That pieces have no copy was tried by the reviewer; the code read here shows a guard on closing for typefaces alone.
- **Decision: recorded for the plan**. Basis: persistence.ts:424 opened; DES and 1ST.

#### L345 · `web:components/Chrome.tsx:07a27532` · Volver a lo último guardado → Revert to saved / Discards the changes that are not saved; you can undo it until you reload / {count, plural, one {Undo only “{glyph}”} other {Undo only those # letters}} / Volver a lo guardado / Descarta los cambios sin guardar; se puede deshacer hasta que recargues / {count, plural, one {Deshacer solo «{glyph}»} other {Deshacer solo esas # letras}}

- First-time user, medium: Going back after a refused save (4 buttons). «Volver a lo último guardado» throws away everything since then; its comfort («Se puede deshacer») is only in a tooltip. «Deshacer solo «a»» is very good.
- Hint: Discards the changes that are not saved; you can undo it / Descarta los cambios sin guardar; se puede deshacer
- **Answer.** Conceded: "back to the last saved" is a loss and must read as one.
- **Decision: amended**. Basis: 1ST; term revert-to-saved.
- **Settled.** Undo ends on reload (B025), and the hint says so. Messages: `app.revertToSaved.action`, `app.revertToSaved.hint`, `app.revertLetters.action`.

#### L353 · `modebar.compose` · Componer con esta fuente → New piece with this typeface / Nueva pieza con esta tipografía

- First-time user, medium: «Componer con esta fuente» stands alone at the right of the tabs. Guess: write a text. It opens the other workspace and starts a logo.
- **Answer.** Conceded: «Componer» reads as typesetting. The noun is that of the workspace it opens.
- **Decision: amended**. Basis: 1ST and TR converge; P139.

#### L354 · `shortcut.left` · ⌘B → (no wording: behavior or note)

- Also: `shortcut.tools`, `shortcut.rhythm`
- User of another editor, medium: In Glyphs Cmd-B toggles the background layer, so as this reviewer I would press it by reflex; in FontLab 7 it breaks a contour. Here it hides a column. It loses nothing, but with P075 as drafted there would be a «Background» and a Cmd-B that has nothing to do with it.
- User of another editor, medium (on `shortcut.tools`): V, P and O match (Glyphs select and draw, FontLab pen and ellipse). R is the Rotate tool in Glyphs and Quick Rotate in FontLab, whose rectangle is I; Glyphs has F for both shapes. B is FontLab's Brush, close to a stroke with thickness. R in this editor draws a rectangle where I expected to turn the selection, and there is no rotate at all.
- User of another editor, high (on `shortcut.rhythm`): Option-arrow means two things. In RoboFont's Space Center it changes the left margin by 1; in Glyphs Control-arrow and Command-arrow change left and right sidebearings, and Option joins them for kerning. Here Option-arrow leaves the glyph for another one: I would press it to tighten the left side and find myself spacing a different letter, whose value the next plain arrow then changes.
- **Answer.** Conceded: a key that means another thing in the reader's own editor does harm, and most of all on spacing. The map of keys is behavior: the plan must review it as a whole, with P021. The names do not depend on it.
- **Decision: recorded for the plan**. Basis: ED on three editors.

#### L355 · `command.mode` · Ir a {modo} → Go to: Spacing &amp; kerning (aliases: metrics, sidebearings) / Ir a: Espaciado y kerning (alias: métricas, márgenes)

- User of another editor, medium: I search nouns: metrics, kerning, preview, font info. The palette matches only the visible label and its subtitle, so every mode name must be the term of the editors or carry it as a subtitle.
- **Answer.** Conceded: each command carries the words of other editors as search aliases, not as labels.
- **Decision: amended**. Basis: ED.

#### L361 · `web:components/Chrome.tsx:4b0816bb` · Cerrar → Close message: {text} / Cerrar el mensaje: {text}

- Also: `toasts`
- Accessibility, medium: Every message brings a button named only «Cerrar». With two messages up there are two identical buttons, and none says what it closes.
- Accessibility, medium (on `toasts`): A live region, which is right, but its buttons are «Cerrar» for all, and the message goes away in 4.5 s (9 s with a button): with some 400 stops in the page «Deshacer» can hardly be reached by Tab in time.
- **Answer.** Conceded: several equal «Cerrar» cannot be told apart, so each one says which message it closes.
- **Decision: amended**. Basis: A11 in the browser.

#### L366 · `web:components/TopBar.tsx:5e50202e` · Abrir «{family}», {0} → {half, select, italic {Italic, “{family}”} other {Upright, “{family}”}} / {half, select, italic {Cursiva, «{family}»} other {Redonda, «{family}»}}

- Accessibility, medium: The visible label is only «Redonda» or «Cursiva»; the name writes it in lower case after the family, which passes, but the row before it opens the same thing with the family name alone.
- **Answer.** It passes, as the reviewer says, but the visible word opens the name so that saying it works.
- **Decision: amended**. Basis: WCAG 2.5.3.
- **Settled.** The words in view come first and the family goes in quotation marks; names.md had the family first and now says this. Messages: `projects.menu.half.accessibleName`.

#### L367 · `web:components/TopBar.tsx:ef187497` · Detener → Stop axis animation / Detener la animación del eje

- Accessibility, medium: Icon-only toggle: «Detener» does not say what stops, and it is also the button that stops an agent.
- **Answer.** Conceded: two buttons on the page say only «Detener», and one stops an agent.
- **Decision: amended**. Basis: A11.
- **Settled.** The words of names.md; a label drops the article, like the ones beside it. Messages: `app.axis.stop.label`.

#### L369 · `web:App.tsx:65f1c87d` · Solo lectura — demo pública → Read-only: you can’t accept proposals / Read-only: you can’t convert it / You need the lab to convert it / Read-only: the piece won’t be saved / Pick a single variant to apply it / Solo lectura: no puedes aceptar propuestas / Solo lectura: no se puede convertir / Hace falta el laboratorio para convertirla / Solo lectura: la pieza no se guardará / Elige una sola variante para aplicarla

- Also: `web:components/FitnessPanel.tsx:60d9d7ca`, `web:components/FitnessPanel.tsx:86518786`, `web:modes/Lettering.tsx:e2c60c0c`, `panel.criadero.apply`
- Accessibility, medium: The reason why «Aceptar» is disabled lives only in the tooltip of a disabled button, which the keyboard cannot reach.
- Accessibility, medium (on `web:components/FitnessPanel.tsx:60d9d7ca`): Reason of a disabled button, unreachable.
- Accessibility, medium (on `web:components/FitnessPanel.tsx:86518786`): Same.
- Accessibility, medium (on `web:modes/Lettering.tsx:e2c60c0c`): Reason of a disabled «Crear», unreachable.
- Accessibility, medium (on `panel.criadero.apply`): Disabled buttons explain why only in their tooltip: «Aplicar» and «Proponer» («Elige una sola…»), «Aceptar» («Solo lectura»), «Convertir en tipografía…». A disabled button never takes focus, so nobody using a keyboard hears it.
- **Answer.** Conceded: a disabled button cannot take focus, so its tooltip reaches nobody who uses the keyboard. The plan must show the reason as text beside the button, or keep the button focusable and explain on use.
- **Decision: recorded for the plan**. Basis: A11; WCAG 2.1.1.

#### L370 · `web:components/Chrome.tsx:e9a28320` · Recibiendo cambios en vivo (SSE) → Changes made elsewhere appear here at once / Los cambios hechos en otro sitio aparecen aquí al momento

- Accessibility, medium: Protocol acronym on a text without role. The state it explains (live or not) has no other accessible form than «En vivo».
- **Answer.** Conceded: the acronym of a protocol tells a designer nothing.
- **Decision: amended**. Basis: A11.

#### L371 · `web:components/Chrome.tsx:300f7b04` · Sin canal de eventos → Changes made elsewhere won’t appear until you reopen the typeface / Los cambios hechos en otro sitio no aparecerán hasta que vuelvas a abrir la tipografía

- Accessibility, medium: «Sin canal de eventos» is the only place that says that other people's changes will not arrive, and it is not reachable by keyboard.
- **Answer.** Conceded, and it must be text in view, since it changes what the screen can be trusted for.
- **Decision: amended**. Basis: A11.

#### L379 · `web:components/TopBar.tsx:31e4711a` · {name} · {location} → Masters at {list}; instances at {list} / Másteres en {list}; instancias en {list}

- Also: `web:components/TopBar.tsx:21396d0a`, `topbar.axis.marks`
- Accessibility, medium: Where the instances are on the axis: only on ticks of 1 px. Not lost, because the select lists the names, but the numbers are.
- Accessibility, medium (on `web:components/TopBar.tsx:21396d0a`): Where the masters are is nowhere else in the top bar.
- Accessibility, medium (on `topbar.axis.marks`): Masters and instances are 1 px ticks with a title: no list of where the masters are.
- Translator, medium: English word order changes.
- **Answer.** Conceded: marks one pixel wide carry positions that are nowhere else. The plan must list them in the description of the slider or in the menu of instances. The translator’s placeholders and plural forms apply to this text.
- **Decision: recorded for the plan**. Basis: A11.

#### L380 · `web:components/TopBar.tsx:308fcc2f` · Servidor en modo solo lectura: puedes experimentar, pero nada se guarda ni se ejecuta en el servidor. → Read-only: you can try things, but nothing is saved in the lab / Solo lectura: puedes probar, pero nada se guarda en el laboratorio

- Accessibility, medium: The only explanation of «Solo lectura», on a text the keyboard does not reach. It should be readable once.
- **Answer.** Conceded: it must be readable text. For pieces it says more (see the objection on read-only mode).
- **Decision: amended**. Basis: A11; DES.

#### L387 · `statusbar.hints` · 1–7 modos · ⌘K comandos · … → (no wording: behavior or note)

- Accessibility, medium: One line of keys, loose text at the very end of the page: the help of the canvas in use is the last thing heard. Its symbols are read one by one.
- **Answer.** Conceded: the help of the canvas in use should be tied to it. The plan must make it the description of each mode's canvas.
- **Decision: recorded for the plan**. Basis: A11.

#### L393 · `dialog.palette` · Paleta de comandos → Search for a command; Results / Buscar un comando; Resultados

- Accessibility, medium: The field is named by its placeholder and the list has no name. Once Tab leaves the field, focus goes to the page behind and Escape no longer closes.
- Accessibility, medium: Not modal: Tab goes to the page behind, and from there Escape does not close it, because the global key handler stops while the palette is open.
- **Answer.** Conceded: the palette lets focus leave and then Escape does nothing. The plan must make it modal, name its list and close always on Escape.
- **Decision: recorded for the plan**. Basis: A11 tried it.

#### L394 · `topbar.undo` · Deshacer → Undone: {action} / Deshecho: {action}

- Accessibility, medium: Undo and redo are silent: after ⌘Z no message, no status. One does not know what was undone.
- **Answer.** Conceded: undoing in silence leaves one guessing. The plan must announce it, with the label built from codes.
- **Decision: recorded for the plan**. Basis: A11.

#### L400 · `toasts` · [toasts, no visible name] → (no wording: behavior or note)

- Accessibility, medium: The message that offers «Deshacer» lasts nine seconds and the others 4.5; its buttons are at the end of the page. Too short to be reached (WCAG 2.2.1). ⌘Z does cover most cases.
- **Answer.** Conceded. The plan must keep a message with a button until it is closed or used, and return focus sensibly. Until then the text must not be the only way: ⌘Z works in both cases.
- **Decision: recorded for the plan**. Basis: WCAG 2.2.1; A11 measured 4.5 and 9 s.

#### L403 · `topbar.palette` · Comandos, glifos, modos… → (no wording: behavior or note)

- Accessibility, medium: Contrast: the grey of secondary text gives 3.3 to 3.8 to 1 on its backgrounds and 4.5 is required. It fails in every mode, from 9 to 54 elements, among them the save state, the count and the glyph names at 9 px. Seen with the dark theme only.
- **Answer.** Conceded: 3.3 to 3.8 to 1 where 4.5 is needed. It is a color and not a word: the plan must raise the secondary gray.
- **Decision: recorded for the plan**. Basis: A11 measured it; WCAG 1.4.3.

#### L411 · `web:components/Chrome.tsx:29e736d7, web:components/Chrome.tsx:7a7b93d2, web:components/Chrome.tsx:37d76c7f, web:components/Chrome.tsx:fd3c9984` · {author} guardó la rev {rev} mientras editabas. / El servidor tiene una versión más nueva (rev {rev}) que no incluye tus últimos cambios. / Usar la del servidor / Mantener la mía → {author} saved while you were editing: {n} differences. Use theirs (discards your last changes; you can undo it) / Keep mine (replaces theirs) / {author} guardó mientras editabas: {n} diferencias. Usar lo suyo (descarta tus últimos cambios; se puede deshacer) / Conservar lo mío (reemplaza lo suyo)

- Destructive actions, high: Action: resolve a conflict on a typeface. The banner is good at who and how much («{author} guardó la rev N… 1 diferencia con tu copia»), silent on the price of each button. «Usar la del servidor» discards your last changes and «Mantener la mía» replaces what the other person saved, for everybody; that one is the coloured button, in the same words that sound harmless. Undo does work after the first (530 came back with Cmd Z), and nobody says so. No toast after either.
- **Answer.** Conceded: each button must carry its price, and on a typeface both can be undone.
- **Decision: amended**. Basis: DES.

#### L426 · `web:components/TopBar.tsx:c4b9fbb9` · Deshacer: {undoLabel} ({MOD}Z) → Undo: {action}. Undo lasts until you reload or open something else. / Deshacer: {action}. Se puede deshacer hasta que recargues o abras otra cosa.

- Destructive actions, medium: Many messages lean on «Se puede deshacer» or a 9 s toast. The undo button is truthful about the next step, but nothing says that all steps vanish on reload or on changing typeface.
- **Answer.** Conceded: the limit of undo goes to the hint of the button, once, and not to every message.
- **Decision: amended**. Basis: DES; term undo.

#### L428 · `web:App.tsx:8dd61888` · Vista previa de la propuesta: {title} / sin título → {hasTitle, select, yes {Preview of the proposal: {title}} other {Preview of an untitled proposal}} / {hasTitle, select, yes {Vista previa de la propuesta: {title}} other {Vista previa de una propuesta sin título}}

- Translator, high: «sin título» is dropped where a title goes, so it reads as if the proposal were called that. The title itself is saved English (see persisted:proposal), so the message mixes languages unless the title is built from a code.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L443 · `web:components/Chrome.tsx:7a7b93d2` · El servidor tiene una versión más nueva (rev {rev}) que no incluye tus últimos cambios. / {author} guardó la rev {rev} mientras editabas. / Un agente / {0} {n} diferencia{1} con tu copia. (and 1 more) → {reason, select, newer {The lab has a newer revision ({rev}) without your latest changes.} agent {An agent saved revision {rev} while you were editing.} other {{author} saved revision {rev} while you were editing.}} {count, plural, one {It differs from your copy in # place.} other {It differs from your copy in # places.}} / {reason, select, newer {El laboratorio tiene una revisión más nueva ({rev}), sin tus últimos cambios.} agent {Un agente guardó la revisión {rev} mientras editabas.} other {{author} guardó la revisión {rev} mientras editabas.}} {count, plural, one {Hay # diferencia con tu copia.} other {Hay # diferencias con tu copia.}}

- Translator, high: Five rows glued: a clause, a default author («Un agente») that needs its own verb gender in Polish or Arabic, and a lone «s». Best split in two keys: who saved, and how many differences.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L411, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L444 · `web:components/Chrome.tsx:8cb2228d` · Deshacer solo {0} / «{letters}» / esas {length} letras → {count, plural, one {Undo only “{glyph}”} other {Undo only those # letters}} / {count, plural, one {Deshacer solo «{glyph}»} other {Deshacer solo esas # letras}}

- Translator, medium: «esas» points to letters named in a banner beside the button: say so in the note.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L445 · `web:components/Chrome.tsx:b2775ed4` · Sin servidor en :4317. Trabajas con el motor local; los cambios se guardan en este navegador. Fuente real, QA, release y agentes necesitan el servidor ( / bun run dev / ). → No lab on port 4317. You are working with the live preview, and changes are kept in this browser. Compiling, file checks, export and agents need the lab (&lt;code&gt;bun run dev&lt;/code&gt;). / Sin conexión con el laboratorio en el puerto 4317. Trabajas con la vista en vivo y los cambios se guardan en este navegador. Para compilar la fuente, comprobar los archivos, exportar y usar agentes hace falta el laboratorio (&lt;code&gt;bun run dev&lt;/code&gt;).

- Translator, medium: The list of nouns «Fuente real, QA, release y agentes necesitan» repeats four labels that are being renamed.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements. Where it overlaps with entry L314, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L446 · `web:components/Chrome.tsx:5358e511` · 1–7 modos · {MOD}K comandos · / buscar glifo · Instantánea para comparar A/B / V mover · P pluma · B trazo · doble clic en un punto: esquina o curva · ⇧ recto · ⌥ rompe el tirador · Espacio+arrastrar mueve el lienzo · {MOD}0 encajar / Clic elige letra · arrastra mueve · R camada de variantes (con letra elegida: otra semilla) · ⇧R una semilla al azar · ←/→/↑/↓ ajustar (⇧ ×10) · [ ] letra · ⌫ r / Cl → {items, list, separator · } ; each item: &lt;kbd&gt;{keys}&lt;/kbd&gt; {action}, e.g. &lt;kbd&gt;{mod}K&lt;/kbd&gt; commands / {items, list, separator · } ; each item: &lt;kbd&gt;{keys}&lt;/kbd&gt; {action}, e.g. &lt;kbd&gt;{mod}K&lt;/kbd&gt; comandos

- Translator, medium: Up to fourteen shortcut–action pairs in one string per row: actions change part of speech inside it (noun «modos», infinitive, indicative «Clic elige letra», conditional). In a language 40 % longer the status bar overflows. One entry per pair, all as imperative/infinitive actions, shared with the shortcuts sheet, and drop the last ones when there is no room. «Espacio» is the key, «⇧» stays, and the digits 1–7 are data.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L447 · `web:components/Chrome.tsx:9b515510` · {name} · rev {rev} → {piece} · Saved / {piece} · Guardada

- Translator, medium: «rev» is an abbreviation of an English word in a Spanish line; P009 fixes «rev» but with «versión», which is the font’s own number: «revisión».
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it. The names in it follow P009.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L448 · `web:components/Chrome.tsx:edecf91b` · Error al guardar: {saveError} → Could not save: {reason} / No se pudo guardar: {reason}

- Translator, high: {saveError} is another sentence, sometimes the browser’s or the server’s English. Pass a code; show the raw text as a detail.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L449 · `web:components/CommandPalette.tsx:10fe76c6` · Ir a {label} → Go to: {mode} / Ir a: {mode}

- Translator, medium: {mode} is a translated label. «Ir a Exportar», «Ir a Glifos» only work without an article; French and Portuguese need one (à la, aux), German a case. The colon isolates the label. Same for every «verb + label» command below.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L450 · `web:components/CommandPalette.tsx:3eadf448` · Ajustar la piel {label} → Adjust skin: {skin} / Ajustar la piel: {skin}

- Translator, medium: {skin} is a translatable name.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L451 · `web:components/CommandPalette.tsx:51441dd6` · Vestir con {label}… → Apply skin: {skin}… / Aplicar la piel: {skin}…

- Translator, medium: «Vestir con» is the seventh word for one action (P116).
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P116.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L452 · `web:components/CommandPalette.tsx:9555ffd7` · ↑ / ↓ → &lt;kbd&gt;↑&lt;/kbd&gt; &lt;kbd&gt;↓&lt;/kbd&gt; to select / &lt;kbd&gt;↑&lt;/kbd&gt; &lt;kbd&gt;↓&lt;/kbd&gt; elegir

- Translator, medium: The key and its verb are glued by position; English needs “to”.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L453 · `web:components/CommandPalette.tsx:687ebe22` · ↵ → &lt;kbd&gt;↵&lt;/kbd&gt; to run / &lt;kbd&gt;↵&lt;/kbd&gt; ejecutar

- Translator, medium: Today `↵`: one sentence is cut at each element, so its order cannot change; a shortcut is mixed with the words.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L454 · `web:components/CommandPalette.tsx:abb761d9` · esc / cerrar → &lt;kbd&gt;Esc&lt;/kbd&gt; to close / &lt;kbd&gt;Esc&lt;/kbd&gt; cerrar

- Translator, medium: «cerrar» is written apart here and «Cerrar» is a button elsewhere: infinitive after a key against a command.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L532 · `web:components/TopBar.tsx:079f3de1` · {toFixed} MB / {Math} KB / {n} B / {toFixed} KB → {bytes, fileSize} / {bytes, fileSize}

- Translator, medium: Two hand-made formatters with different thresholds (TopBar 0 decimals for kB, Release 1 decimal below 10 KB), decimal point in Spanish, «KB» for 1024. One Intl.NumberFormat(locale, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 1 }): «12,3 kB» / “12.3 kB”.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L533 · `web:components/TopBar.tsx:5e50202e` · Abrir «{family}», {0} / redonda / cursiva → {half, select, italic {Open the italic of “{family}”} other {Open the upright of “{family}”}} / {half, select, italic {Abrir la cursiva de «{family}»} other {Abrir la redonda de «{family}»}}

- Translator, medium: Built from `Abrir «{family}», {0}` + `redonda` + `cursiva`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish; the agreement depends on a noun that sits in another row.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case. Where it overlaps with entry L366, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L534 · `web:components/TopBar.tsx:f007d728` · Eliminar «{titleOf}»… → Move “{typeface}” to Trash… / Mover «{typeface}» a la papelera…

- Translator, medium: P174.
- **Answer.** The wording follows the decision on P174, with the three dots because a dialog opens.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L535 · `web:components/TopBar.tsx:d96e4e8d` · Valor {tag} → {axis}, value / {axis}, valor

- Translator, medium: Prints the tag (wght) and not the name.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The words of names.md: the axis first, as its label is in view. Messages: `app.axis.value.accessibleName`.

#### L536 · `web:components/TopBar.tsx:83f70d5a` · Fuente real cargada como FontFace ({family}) → Compiled font / Fuente compilada

- Translator, medium: A technical name in a tooltip for people: drop it (P018).
- **Answer.** Conceded: the technical name leaves the hint; the label is that of P018.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L537 · `web:components/TopBar.tsx:36472cc7` · Desactualizada / Fuente real / {0} · {fmtBytes} · {ms} ms → {state, select, stale {Font out of date} other {Font compiled}} / {state, select, stale {Fuente desactualizada} other {Fuente compilada}}

- Translator, medium: «Desactualizada» agrees with «fuente», absent; size and time are data for the hint.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L538 · `web:components/TopBar.tsx:b7bad6aa` · {0} ({MOD}B) / Letras de la pieza / Panel de glifos → {mode, select, lettering {Letters of the piece ({mod}B)} other {Glyph list ({mod}B)}} / {mode, select, lettering {Letras de la pieza ({mod}B)} other {Lista de glifos ({mod}B)}}

- Translator, medium: Built from `{0} ({MOD}B)` + `Letras de la pieza` + `Panel de glifos`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish; a shortcut is mixed with the words.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L539 · `web:components/TopBar.tsx:c4b9fbb9` · Deshacer: {undoLabel} ({MOD}Z) / Rehacer: {redoLabel} (⇧{MOD}Z) → Undo: {action} ({mod}Z) / Redo: {action} (⇧{mod}Z) / Deshacer: {action} ({mod}Z) / Rehacer: {action} (⇧{mod}Z)

- Translator, medium: {action} is a saved label built elsewhere, in infinitive, noun or «n: mover puntos». In an English interface half would stay Spanish. The label must be a code said in the reader’s language, always as a noun phrase or infinitive (state which).
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the shortcut is typed for one system; one formatter prints it. Where it overlaps with entry L426, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L783 · `web:components/CommandPalette.tsx:685f60b5` · Glifos / Proporciones / Color / Forma (and 2 more) → {group, select, proportions {Proportions} stroke {Thickness &amp; contrast} shape {Shape} optical {Optical corrections} terminals {Serifs &amp; terminals} ornament {Ornament} other {Overall spacing}} / {group, select, proportions {Proporciones} stroke {Grosor y contraste} shape {Forma} optical {Correcciones ópticas} terminals {Serifas y terminales} ornament {Ornamento} other {Espaciado general}}

- Translator, high: The heading is the identifier. Five files filter ParamSpec by these exact words, breed-font.ts finds the lock with GROUPS.indexOf, and the lock ids «group:Color» are kept. Translate or rename one copy and a group empties without an error. Give ParamSpec.group a neutral id, keep a table from old lock ids to new, and only then rename (P028, P029, P030, P031, P032, P117).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it. The names in it follow P028, P029, P030, P031, P032, P117.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.


## Parameters panel


### Proposals

#### L027 · `P027` · ADN → Parameters / Parámetros

- Type designer (Spanish), medium: My verdict: «Parámetros», with «el ADN de tu tipografía» as a subtitle. Best argument against: «ADN» marks that these values are of the family and not of a letter, designers do speak so of shared traits, and it is the word the owner likes; with P050 and P051 undone the new name is even less true than the old, because kerning and metadata are not parameters. It holds if those moves are made.
- Type designer (English), medium: Parameters is what parametric tools print; DNA is said of a design, not of a panel. But today Skin, Kerning, Family and metadata and the glyph's own adjustments sit under the title. Renamed alone, it goes from vague to false.
- First-time user, medium: Guess. EN «Parameters»: technical settings, probably not for me. ES «Parámetros»: the same. It really is the main place where I shape every letter. Better than «ADN», which says nothing about sliders, but it is cold, and nothing says that a change touches ALL letters, the fact that surprises most.
- User of another editor, high: DNA has to go: none of my tools has it and I would skip the panel as decoration. But bare «Parameters» is taken. In Glyphs «Custom Parameters» (Spanish: «Parámetros personalizados») are key-value settings of the font, master or instance in Font Info: glyphOrder, vendorID, filters run at export. While this panel also holds Vendor ID, version and licence, I would read it as exactly that. The draft's own citation check notes the other sense and the proposal does not answer it. For the draft: Prototypo calls the values behind its sliders parameters.
- Translator, medium: The pair is exact, but «Parámetros» will also be the word for the knobs of a skin and of a piece, so “Parameters of the skin” sits in a panel that excludes them.
- First-time user, high (on `panel.dna`): Case 1. ES «ADN»: a newcomer thinks of biology, or of «lo esencial»; nothing says sliders. EN «DNA»: the same, and in English no tool uses it for controls according to the draft. What each word tells me: ADN / DNA = «something deep, do not touch»; Parámetros / Parameters = «technical settings»; neither = «this changes every letter». The cost in the first hour: I look for «thickness» in the menus and tabs, because the panel that has it is titled with a metaphor, and when I move a slider I do not expect all letters to change. «They will learn it»: they will, once, but the title is the only text that could have warned them.
- User of another editor, high (on `panel.dna`): (See P027, P051.) As placed today I would never find masters, metadata or kerning in a panel called DNA; with bare Parameters I would misread it as custom parameters.
- Accessibility, medium (on `web:components/Inspector.tsx:a0fad4f8`): «Inspector de ADN» spells a role and an acronym that the glossary retires; as a landmark it does not say that parameters live here.
- Accessibility, medium (on `panel.dna`): Landmark «Inspector de ADN», text «ADN», no heading. 49 stops in Tester.
- Subtitle: the DNA of your typeface: every letter changes at once / el ADN de tu tipografía: cambian todas las letras a la vez
- Place: Top of the side panel, with its subtitle in view; kerning and font info have left it
- **Answer.** Nobody defends DNA as the only name; several miss what it says, that these traits belong to the whole family. The plain name is true only once kerning and font info leave the panel (P050, P051). Settled by ruling 1 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 1. Basis: Metaflop heads the same panel "Parameters"; owner's preference kept as subtitle.
- Reason: A DNA is fixed and hidden, and these are sliders one moves; no reviewer and no tool supports it as a place to click, and the rows are already called parameters. It survives as the subtitle, where the metaphor does its real work: the traits belong to the whole family, and six sources use it that way. The decision applies once kerning and font info leave the panel; those moves (P050, P051) are part of it. The owner likes the name: said plainly, the evidence is against it as the title and for it as the subtitle.
- Strongest argument against: «ADN» says in three letters what the plain word does not say at all, six sources in the study use the metaphor for shared traits, and the owner likes it; until kerning and font info move, «Parámetros» is as inexact as «ADN».
- To overrule: "I want the panel to have a character of its own": then DNA / «ADN» is the title, with "Parameters of the whole typeface" in view under it.

#### L028 · `P028` · Color → Thickness &amp; contrast / Grosor y contraste

- Type designer (Spanish), high: Do not swap an ambiguous word for one that is worse placed. «Color» is at least a trade term; «Trazo» already names a tool, a grade and a stroke here, and any part of a letter in the trade. The listed fallback has a precedent.
- Type designer (English), medium: "Stroke" is a tool, a line with thickness and a CSS property, never a heading for weight, contrast and stress; the draft found no source. The order of the craft gives the heading: proportions, then weight and contrast. A heading has no number, so it does not collide with the axis. "Color" is a good word lost, but the piece inspector has real colours.
- First-time user, medium: Guess. EN «Stroke»: the outline colour or border, as in drawing programs. ES «Trazo»: a line I draw. It holds thickness and contrast. «Color» was worse (I looked for ink), but «Stroke» sends me to borders and is also a tool two centimetres away.
- User of another editor, medium: «Stroke» trades one wrong word for another. In FontLab the Stroke panel belongs to the drawing tools (Pencil, Pen, Rapid), and in the lab itself Stroke / «Trazo» stays as the name of a tool (P074). The group holds stem, contrast and stress for the whole family; Glyphs calls the first of these Stems, in the Masters tab.
- Translator, medium: The group is an identifier (Inspector.tsx, criadero-fuente.ts, variations.ts, Variations.tsx, breed-font.ts): translating the text empties the group and loses saved locks. And Stroke/Trazo already names a tool and a grade.
- Accessibility, medium: In the letter editor «Trazo» would be the group button of the panel and the tool of the toolbar (P074), both buttons and both on one page. The English pair repeats it: «Stroke» and «Stroke».
- User of another editor, medium (on `group.color`): (See P028.) «Color» is a fill in FontLab and a label in Glyphs; «Stroke» is a tool. Neither says stems.
- **Answer.** Conceded that "Stroke" / «Trazo» is worse than «Color»: it is a tool and has no source as a heading. What was open is Weight against Thickness. Settled by ruling 6 (ties.md).
- **Decision: replaced**, by the orchestrator, ruling 6. Basis: Six reviewers reject the proposal; F01 (four meanings of «Peso»).
- Reason: So that Weight / Peso names only the axis.
- Strongest argument against: The craft says weight and contrast, in that order after proportions, and both type designers looked for that heading.
- To overrule: "A heading has no number, nobody will confuse them": Weight &amp; contrast / Peso y contraste.

#### L029 · `P029` · Remates → Serifs &amp; terminals / Serifas y terminales

- Type designer (Spanish), low: Clear, but long, and the case against «Remates» is weaker than stated: a Mexican glossary uses it as the umbrella for ends with and without serif.
- Type designer (English), low: Accurate only after P030. Serifs should lead: with roman serifs Terminal cut is switched off, so the serif choice comes first in the work and in the panel.
- First-time user, medium: Guess. EN «Terminals»: computer consoles or airports. ES «Terminales»: the same. «Serifs» I may have met. The group decides how strokes end.
- Translator, medium: Same identifier problem. 7 → 20 characters in the row of lock buttons, where five groups share one line: 186 % longer.
- **Answer.** The serif choice governs whether the terminal cut acts at all, so it leads. «Remates» and «Terminaciones» are shorter, but the first means serif to half the trade. The heading becomes accurate only with P030, and the group's stored id must stay: it is a lock id.
- **Decision: amended**. Basis: EN; params.ts:91-95; breed-font.ts:20-24.

#### L030 · `P030` · Corte fino → Cut width; Stencil; Ornament / Ancho del corte; Esténcil; Ornamento

- Type designer (Spanish), medium: The split is right and the destination needs a name. Cuts and stencil are how the letter is built; branches, webs, drips and hooks are ornament.
- Type designer (English), medium: Two different things are thrown into one "construction and ornament" group. Cuts and stencil are construction, as in any stencil face. Branches, webs, drips and hooks are growth and exist only in the organic family. Also, Thin cut and Stencil are added together into one gap: moving either gives the same drawing.
- First-time user, low: I cannot judge a group with no name. As a newcomer I would accept anything called «Decoration» for webs, drips and cuts; «Construction» tells me nothing.
- User of another editor, medium: Right to take them out of the serif group, but «construction and ornament» is still two things, and the place is left open. As this reviewer I would look for cuts, webs and drips where effects on outlines live (the Filter menu in Glyphs), not under Shape. Cuts and stencil change how the letter is built; webs, branches and drips are added on top.
- Translator, medium: No wording to judge; whatever the name is, it needs a lock id and a rule for old locks.
- Accessibility, low: No name to judge. By ear the group is what says where one is, so it cannot stay open.
- Checked in the code: the names of groups are also the ids of saved locks.
- Use: Cut width and Stencil go to Shape. Ornament is a new group: whips, engraved lines, branches, webs, drips, hooks. / «Ancho del corte» y «Esténcil» pasan a Forma. Ornamento es un grupo nuevo: látigos, líneas grabadas, ramas, telarañas, goteo, ganchos.
- Place: Shape, and a new group Ornament
- **Answer.** The open place is closed with the split that two reviewers give. A group called Construction would repeat the parameter Construction, and Growth would repeat the parameter Growth. Moving a knob changes what a saved lock on its group covers, so the plan must migrate or widen old locks.
- **Decision: amended**. Basis: ED and ES converge; identifiers opened at breed-font.ts:20-24 and variations.ts:6.

#### L031 · `P031` · Inclinación → Slant / Inclinación

- User of another editor, medium: Out of spacing, yes; into Shape, no. In Glyphs the angle is the last of the master metrics, in one list with ascender, cap height, x-height and descender. That list is the lab's «Proportions» group. Shape holds squareness and aperture, where I would not look for an angle. (The rationale also overstates: Glyphs says the italic angle affects the sidebearing calculation, so it is not unrelated to spacing.)
- User of another editor, medium (on `group.ritmo.knob.slant`): (See P031.) With the vertical metrics, where Glyphs has the italic angle.
- Place: Shape
- **Answer.** Placing it with the vertical metrics copies one editor's master settings, where it is a number and not a trait. Under the heading Proportions, heights and width, a lean would be as odd as under spacing.
- **Decision: accepted as proposed**. Basis: Five accept Shape; one precedent for the alternative (Glyphs).

#### L032 · `P032` · Ritmo → (no wording: behavior or note)

- Type designer (Spanish), medium: A group «Espaciado» with a single parameter «Espaciado» is not a group. In the order of the craft spacing comes after the shapes are settled, in its own mode.
- Type designer (English), low: It conflicts with P091: if the parameter moves to the spacing mode there is no group left to name; if it stays, a heading over one row of the same name is noise.
- First-time user, low: Guess ES «Espaciado»: between lines. It widens or narrows the gap between all letters. It would also be the third «Espaciado», and the mode is another.
- User of another editor, medium: After the moves the group would hold one slider called Spacing inside a group called Spacing, beside a mode called Spacing & Kerning, and P091 moves that slider to the mode anyway. A group of one that I would open only to find it repeated.
- Translator, medium: Same word for a mode, a group and its only parameter, all three reachable from the palette as «Ir a: Espaciado».
- Accessibility, medium: With the slant gone the group «Espaciado» holds one slider «Espaciado»: heard twice in a row, three times with its number field.
- User of another editor, medium (on `group.ritmo`): (See P032.) Dissolve it.
- Use: The group disappears. / El grupo desaparece.
- Place: Its slant goes to Shape (P031) and its overall spacing to Spacing &amp; kerning (P091)
- **Answer.** Conceded: a heading over a single row of the same name says nothing, and the row leaves anyway. The stored group id stays for old locks.
- **Decision: replaced**. Basis: ED, EN, ES and A11 converge.

#### L033 · `P033` · Peso (asta) → Stem thickness / Grosor del asta

- Type designer (Spanish), medium: The change is right. Write it with the article, as the sources do, and correct the note that the compound is in no source.
- Type designer (English), medium: "Stem thickness" is right for the parameter. But the proposal also covers the first ring of the Echo skin and the width field of selected points in the editor. Neither is a stem.
- User of another editor, low: Stem is right, and it is what Glyphs calls it. The measure there is «stem widths», and the makers' Spanish tutorial says «ancho del asta». Thickness / «grosor» is understandable and avoids a clash with Width, so this is polish: let the hint carry the trade form.
- Type designer (English), medium (on `group.color.knob.weight`): Meaning unclear from the label. «Peso (asta)» puts two weights on one screen: 88 here, 400 on the axis.
- Checked: «disminuir el grosor del asta» stands in the third workshop of Unos Tipos Duros; the Spanish Glyphs tutorial writes «el ancho del asta». The draft said there was no source.
- **Answer.** The change is right and the draft's note was wrong: the compound is attested, with the article. The other two fields it covered are not stems: in the Echo skin, Ring thickness / «Grosor del anillo»; for the chosen points, Thickness at these points / «Grosor en estos nodos».
- **Decision: amended**. Basis: Unos Tipos Duros, workshop part 3, opened: «disminuir el grosor del asta».

#### L034 · `P034` · Overshoot → Overshoot / Rebasamiento

- Type designer (Spanish), low: Good word, but schools teach the English one. A bare «Rebasamiento» sends some to the manual.
- Type designer (Spanish), medium (on `engine:params.ts:2e325794`): «Compensación óptica de curvas» is the hint of the overshoot and almost the label of the next knob, «Compensación de curvas».
- Hint: How far round letters go past the flat ones, so that they look the same height / Cuánto sobresalen las redondas para que parezcan igual de altas (overshoot)
- **Answer.** The word stands and the hint carries the English that schools teach.
- **Decision: amended**. Basis: ES, low severity; four accept.

#### L035 · `P035` · Adelgazamiento en uniones → Join thickness / Grosor en las uniones

- Type designer (Spanish), medium: Right diagnosis. The label needs its unit, or raising it is still a riddle.
- Translator, low: 14 against 21 characters (50 % longer) on a slider row, shorter than today’s 25. Length: 50 % longer in Spanish.
- Type designer (Spanish), medium (on `engine:params.ts:065ab917`): The hint says why but not in which direction: 1 means no thinning.
- Type designer (English), medium (on `group.forma.knob.joinThin`): Meaning unclear from the label. Today's label runs against its scale.
- Hint: 1 = no thinning; lower = lighter joins / 1 = sin adelgazar; menos = unión más clara
- **Answer.** The label stands; the objection that the number stays a riddle is met by the hint. A percentage would be clearer still but changes the display of the value: recorded.
- **Decision: amended**. Basis: F07; ES.

#### L036 · `P036` · Compensación de curvas → Curve compensation / Compensación de curvas

- Type designer (Spanish), medium: No Spanish is given, and there is a plain one.
- Type designer (English), medium: It replaces an attested term by an invented one. Briem's notes in the FontLab manual head this very subject "Curve compensation". "Curve thickness 1.06" next to "Stem thickness 88" looks like a measure and is a ratio.
- Translator, medium: No Spanish.
- Accessibility, low: Spanish is empty, and the two listeners would get different ideas.
- Checked: the FontLab manual heads a passage on this subject "Curve compensation" (Briem, Verticals). The draft said there was no source.
- Hint: How much thicker curves are than straight stems / Cuánto más gruesas son las curvas que las astas rectas
- **Answer.** Withdrawn. The name that the draft forbids is the heading of exactly this subject in the FontLab manual, and "Curve thickness 1.06" would read as a measure beside "Stem thickness 88". The real fault was the hint of Overshoot, which repeated this name; P034 repairs it.
- **Decision: withdrawn**. Basis: help.fontlab.com, Briem, Verticals, opened: heading "Curve compensation".

#### L037 · `P037` · Piel → Skin / Piel

- Type designer (Spanish), medium: «Piel» is not trade Spanish and fails with «Hueso». The definition of the draft itself calls it a «tratamiento».
- First-time user, medium: Guess. EN «Skin»: a look I can swap, as in games; right. ES «Piel»: human skin or leather, and one option is «Hueso», a bone that is a skin. The thumbnails save it; in a menu, a toast or the palette («Otra versión de la piel») there are none.
- User of another editor, low: My tools call non-destructive treatments of all outlines Filters. Skin is a fair product name, but nothing beside it says so; I would look for Filters and not find it.
- Translator, medium: True pair as nouns; the trouble is in the sentences: “{skin} skin” against «piel {skin}», and values that are nouns of another material (Hueso, Espinas).
- Line in view: an effect over every letter; your drawing does not change / un efecto sobre todas las letras; tu dibujo no cambia
- **Answer.** English is settled. In Spanish «piel» is a product name with no trade use and jars with «Hueso»; «tratamiento» is exact and dull. Settled by ruling 7 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 7. Basis: glossary term skin; ES refutes, two others ask for the explaining line.
- Reason: It is short, it has a card of its own with samples, and it works because the line is always in view.
- Strongest argument against: «Piel» has no use in the trade, and «la piel Hueso» contradicts itself; «tratamiento» says what it is.
- To overrule: "I don't want invented words": «Tratamiento», which also fits «el tratamiento Hueso».

#### L038 · `P038` · Automático por clases: Sí / No → Automatic kerning: On, Off / Kerning automático: Sí, No

- Type designer (Spanish), low: «Automático por grupos» does not say groups of what, two groups below «Proporciones».
- Type designer (English), low: "Automatic, by class" is not how anyone labels a switch, and "Yes / No" hangs from nothing.
- User of another editor, medium: Three problems. My two main references say group (Glyphs, RoboFont), and only FontLab says class; the draft picks class in English and «grupo» in Spanish, so one feature has two models. «By class» promises classes I can open: nothing in the interface lists them or shows which class a letter is in. And On/Off here changes the font, while the kerning switch I know (the icon in Edit View) only changes the preview.
- Translator, medium: Class against group: the pair is broken on purpose and «grupo» already names three things here.
- Accessibility, high: The two buttons are exposed as «Sí» and «No» with no group: the new label stays as unrelated a text as the old one.
- Accessibility, high (on `group.kerning.auto`): Exposed as two buttons «Sí» and «No», with no group: the words «Automático por clases» are loose text.
- Hint: Similar letters share a value, by kerning class; it changes the exported font / Las letras parecidas comparten valor, por clases de kerning; cambia la fuente exportada
- **Answer.** The label is settled: it must name the switch, and class or group belongs in the hint. Which of the two words was a tie. The two buttons must become one switch with this name. Settled by ruling 8 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 8. Basis: A11, ED and EN converge on the label; F24.
- Reason: OpenType, FontLab and FontForge say class; in this interface «grupo» already names the groups of parameters, and left and right mean opposite things in two editors.
- Strongest argument against: Glyphs and RoboFont say group, and that is what most readers who come from another editor will look for.
- To overrule: "Our readers come from Glyphs": kerning group / grupo de kerning in both languages, never «grupo» alone.

#### L039 · `P039` · Vendor ID → Vendor ID / Código de la fundición (Vendor ID)

- Type designer (Spanish), medium: See vendor-id: unheard of, without article, and «fundición» is «fundidora» in Mexico.
- User of another editor, low: I know the field only as vendor ID (vendorID in Glyphs). «Código de fundición» alone would make me hesitate, and other tools and the file checks print the English.
- Translator, medium: «Código de fundición» cannot be searched for in any documentation. Length: 111 % longer in Spanish.
- **Answer.** Conceded by five reviewers in the same words: the English field name must stay in view because every document and tool prints it.
- **Decision: amended**. Basis: ED, TR, ES and EN converge; the file checks print Vendor ID.

#### L040 · `P040` · Versión → Version / Versión

- Type designer (Spanish), low: Right word for this field, and the reason why the saved state cannot use it. Fix it whatever P009 decides.
- Translator, low: Fine if P009 leaves the word to it.
- **Answer.** With P009 the word belongs to this field alone, so «Versión de la fuente» is not needed.
- **Decision: accepted as proposed**. Basis: project.ts:63; P009.

#### L041 · `P041` · Serifas → None; Slab; Bracketed / Sin serifa; Egipcia; Con curva

- Type designer (Spanish), high: «Egipcia» yes, «Romana» no. See serif-kinds: the trade names the join, not the genre.
- Type designer (English), medium: "Bracketed" fails at the bracket's own zero: Didona, one of the starts, uses this option with no bracket. The option means "roman construction", and the bracket has its own knob below.
- First-time user, medium: Guess. EN «Slab»: a stone; «Bracketed»: text in brackets. ES «Egipcia»: hieroglyphs; «Romana»: Roman numerals or the city. None tells me what the letter will look like.
- Translator, medium: “Bracketed” and «Romana» are different things, and the three Spanish values mix a prepositional phrase with two feminine adjectives. Length: 150 % longer in Spanish.
- Type designer (English), medium (on `group.remates.knob.serif`): Meaning unclear from the label. The code value "bracket" names a feature the option may not have.
- Checked in the code: the start Didona uses this option with the bracket at 0.
- Hint: Bracketed: a curve joins the serif to the stem. Its size is set below; at 0 there is no curve, as in a Didone. / Con curva: una curva (apófige) une la serifa al asta. Su tamaño se ajusta debajo; a 0 no hay curva, como en una didona.
- **Answer.** Both names fail somewhere: "Bracketed" at the bracket's own zero, which the Didona start uses, and "Roman" / «Romana» by naming the upright, a genre and a start. Settled by ruling 9 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 9. Basis: starts.ts:42 and params.ts:113 opened.
- Reason: False in one start that explains itself, rather than ambiguous everywhere: "Roman" / «Romana» also names the upright, a genre and one of the starts.
- Strongest argument against: The curve can be 0, and in the start Didona it is: there the option says a thing that the letters do not have.
- To overrule: "The option is the whole roman construction, not its join": Roman / Romana.

#### L042 · `P042` · Redonda / Cursiva → Rounded sans; Round / Redondeada; Redondo

- Type designer (Spanish), medium: The Spanish is missing. For the start, the usual description is a sans with round ends; for the terminal, masculine «Redondo» is attested.
- Translator, medium: Spanish must change the start, too: «Redonda» is the upright. Adjective for a terminal is feminine.
- Accessibility, medium: Spanish is empty and it is there that it sounds alike: «Redonda» (half), «Redonda» (start), «Redondo» (terminal).
- Use: First the starting point, then the option of Terminal. / Primero el punto de partida, después la opción de «Terminal».
- **Answer.** The missing Spanish is supplied so that «Redonda» is left to the upright alone. «Redondo» is masculine because the option describes «el terminal».
- **Decision: amended**. Basis: A11, TR and ES converge on the need; Spanish study 64.

#### L043 · `P043` · Construcción → Has no effect on the letters of this typeface / No cambia las letras de esta tipografía

- Type designer (Spanish), low: No Spanish. The message should say what does not happen.
- Translator, medium: No Spanish; and it needs the parameter’s name to stand alone in a toast.
- Accessibility, medium: Spanish is empty. And the reason is loose text under a disabled slider: it must be its description.
- **Answer.** The Spanish is supplied. The sentence must be the description of the disabled slider, and name the parameter when it appears alone in a toast.
- **Decision: amended**. Basis: A11, TR and ES converge.

#### L044 · `P044` · ADN → Parameter; Adjustment (one letter) / Parámetro; ajuste (una letra)

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Six accept.

#### L045 · `P045` · Adelgazamiento en uniones → (no wording: behavior or note)

- Objections: none.
- Use: Same names in every place; the hints change with the typeface. / Los mismos nombres en todas partes; las ayudas cambian con la tipografía.
- **Answer.** The note stands: the stored value does not change; if the scale is ever turned round, only its display may be.
- **Decision: accepted as proposed**. Basis: Owner's constraint: saved data does not change.

#### L046 · `P046` · Forma → Optical corrections / Correcciones ópticas

- Type designer (Spanish), medium: The group is right: it is a chapter of every manual. The Spanish heading exists and the draft leaves it empty.
- Translator, medium: No Spanish; one more group, so one more lock id.
- Accessibility, low: Spanish is empty.
- Place: A group of its own, after Shape
- **Answer.** Three reviewers supply the same Spanish. A new group needs a new lock id, and saved locks on Shape must keep covering these parameters.
- **Decision: amended**. Basis: A11, TR and ES converge; Metaflop has the group.

#### L047 · `P047` · Proporciones → Proportions / Proporciones

- User of another editor, low: I would look for Metrics, the heading over exactly these values in the Masters tab of Glyphs. Proportions is understandable because width is there too.
- **Answer.** Metrics is what Glyphs heads vertical values with, but this group also holds width.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L048 · `P048` · Forma → Shape / Forma

- First-time user, low: «Shape» / «Forma» fits everything in this panel, so it does not tell me what is inside: roundness, openness, joins.
- Translator, low: «Forma» is also a form of a letter in the piece (P152: «Formas de n»).
- **Answer.** The word is broad, and becomes less so once optical corrections and ornament have their own groups. For one letter the word is «formas», always with the letter.
- **Decision: accepted as proposed**. Basis: Four accept; Metaflop.

#### L049 · `P049` · Kerning → Kerning / Kerning

- First-time user, medium: Guess: none. «Kerning» is a word I have never met, in either language, and the group is closed with «0 manuales» beside it.
- Hint: The gap between two given letters / El espacio entre dos letras concretas
- **Answer.** The loanword stands; a newcomer needs it explained once, in the hint.
- **Decision: amended**. Basis: Six accept; 1ST.

#### L050 · `P050` · Kerning → Kerning / Kerning

- Objections: none.
- Place: The side panel of Spacing &amp; kerning, with the list of manual pairs
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Six accept.

#### L051 · `P051` · Familia y metadatos → Font info / Información de la fuente

- Type designer (Spanish), medium: Metadata must leave the panel, but not hide in export. The name, the author and the licence are filled at the start and looked up at any time; editors use a font-information window.
- Type designer (English), medium: Out of the parameters: yes. Into Export: no. Glyphs and RoboFont keep these fields in Font Info, opened at any time from the font itself; the family name is typed on the first day, not at export.
- User of another editor, medium: I would not look for the family name, designer, version or licence in Export. The three editors hold them in Font Info, a place of its own opened from the font overview or the File menu: Glyphs (File &gt; Font Info, or the Info button top left), FontLab (File &gt; Font Info, or the i icon in the Font window), RoboFont (Font Info button in the Font Overview toolbar). Export reads that data; it does not own it. The family field also renames the project, which nobody would do in an export screen.
- Translator, low: Rows 764 to 785 name the panel in five sentences: all follow this move.
- User of another editor, medium (on `group.meta`): (See P051.) Not in Export: in Font info, opened from the project menu and the overview.
- User of another editor, medium (on `group.meta`): Place my tools have and the lab does not name: Font Info with tabs for font, masters, instances and features. Its parts here are in four places (parameters panel, top bar, palette, agents only), so a search for it fails.
- Place: A place of its own, opened from the typeface menu; each pending line in Export links to its field
- **Answer.** Out of the parameters, yes; into Export, no. The three editors keep these fields in Font Info, and the family name is typed on the first day. Export reads the data and links to it.
- **Decision: replaced**. Basis: Glyphs handbook, Font, opened: File &gt; Font Info; ED, EN and ES converge.

#### L052 · `P052` · Familia y metadatos → Font info / Información de la fuente

- Type designer (Spanish), low: «Metadatos» is an engineer's word; the Spanish of the tools speaks of information of the font.
- Type designer (English), medium: "Metadata" is an engineer's word and "Family and metadata" a list. Every editor I opened calls this Font Info. The draft lists it only as an alternative, with no reason against.
- First-time user, low: Guess: «metadata» is a word from privacy news. It holds name, author and licence. I know those three words.
- User of another editor, medium: The proposal says neither study proposes a name; the tools do, unanimously: Font Info in Glyphs, FontLab and RoboFont, «Información de la fuente» in Spanish Glyphs. It is the first thing I would type in the palette, and it finds nothing. The data goes into the files, so «font» obeys the glossary.
- **Answer.** The tools do agree on a name, contrary to what the proposal said, and the data goes into the file, so "font" obeys the glossary.
- **Decision: replaced**. Basis: Glyphs in Spanish, opened: «Archivo &gt; Información de la fuente»; ED, EN, ES.

#### L053 · `P053` · Para qué es: Texto / Titulares / Experimental → Intended use: Text, Display, Experimental / Uso previsto: Texto, Titulares, Experimental

- Type designer (Spanish), low: Good split. «Uso» alone is thin, as the draft admits.
- First-time user, medium: Guess. ES «Uso»: usage statistics or instructions. EN «Intended use» is clear. «Display» means a screen to me: I would choose it for an app. The question «¿Para qué es?» was the clearest label of the interface; keep it for the switch.
- Translator, medium: «Uso» is not the pair of “Intended use”; the values are nouns in Spanish (Texto, Titulares) and mixed in English. «Titulares» for Display leaves out logos and posters. Length: 80 % longer in English.
- Accessibility, low: «Uso» alone, as the name of a group, is too bare; the English is not.
- **Answer.** The split stands and «Uso» alone falls. The newcomer's «¿Para qué es?» is kept for the free text (P170): the same question over both fields is the fault being repaired (F06).
- **Decision: amended**. Basis: A11, TR and ES converge.

#### L054 · `P054` · Para qué es: Texto / Titulares / Experimental → Intended use / Uso previsto

- Type designer (Spanish), medium: Text or display is the first decision of the brief: it governs x-height, contrast and spacing. Putting it in export teaches the wrong order and lets someone change it to silence a warning.
- Type designer (English), medium: Text or display is the first decision of a typeface: it sets x-height, spacing and contrast. At the export mode it would be found when the drawing is done. The draft's own risk line says so.
- Translator, low: Same label as P053. Length: 300 % longer in English.
- Place: In Font info, beside the brief, and when a typeface is created; Export only shows it, with a link
- **Answer.** Conceded: text or display is the first decision of a typeface, and a switch beside the checks invites silencing them. What it changes still needs to be seen in Export, so it is shown there.
- **Decision: amended**. Basis: EN and ES converge.

#### L055 · `P055` · Diseño → Designer / Autoría

- Type designer (Spanish), low: The Spanish is empty. «Diseñador» alone leaves out half the colleagues.
- Translator, medium: No Spanish; the field takes a person or a studio, so gender must be avoided.
- Accessibility, low: Spanish is empty. The review prints «Diseño: sin autor» for a field called «Diseño».
- **Answer.** Three reviewers supply a Spanish that takes a person or a studio and no gender. The pending line reads «Autoría: falta».
- **Decision: amended**. Basis: A11, TR and ES converge.

#### L056 · `P056` · Restablecer {perilla} → {parameter}: back to {value}, as when you opened it / {parameter}: volver a {value}, como al abrirla

- Translator, medium: The label carries {parameter}: «Volver a lo guardado {perilla}» does not parse.
- Accessibility, medium: The panel has one of these buttons per changed parameter: the name must keep which one. «Volver a lo guardado» alone would be repeated in every row.
- Destructive actions, high: The premise is wrong: this button does not return to what is saved. «Volver a lo guardado» would fix the lie into the visible label. In my lab it would have undone a change already saved.
- Destructive actions, high (on `web:components/ParamRow.tsx:1d3af036, web:components/ParamRow.tsx:71850922, web:components/ParamRow.tsx:c338691b, web:components/Inspector.tsx:5999d717, web:components/Inspector.tsx:810a5a58`): Action: reset a parameter. The dot says «Modificado respecto a la última versión guardada», the tick «Guardado: 500», the button «Volver a 500 (guardado)», the footer «Restablecer vuelve al valor guardado». All four are false: with 503 already saved as rev 17, they still offered 500. The value is the one the typeface had when it was opened (or last replaced from outside). A person who trusts the word presses it to drop the last try and also throws away the value saved before it.
- Checked in the code: the baseline is set only on opening a project; saving does not move it.
- **Answer.** The premise was false. The value restored is the one the typeface had on opening: the baseline is set only when a project is opened, so after a save the button undoes saved work. The copy must say what it does today; whether it should return to the saved value is a product decision for the plan.
- **Decision: replaced**. Basis: persistence.ts:56 (asBaseline), store.ts:266-290, ParamRow.tsx opened.

#### L057 · `P057` · Restablecer {perilla} → Reset to default / Restablecer

- Type designer (English), low: It targets the same control as P056 (group.any.reset). For a parameter the button returns to the saved value, so "Reset to default" would be false there; it is true in skins and pieces.
- Accessibility, low: Same: today's aria-label says which parameter and must not lose it.
- Destructive actions, low: Fine for skins and pieces. In the parameter rows «Restablecer» must not survive beside it, because there it returns to the opening value.
- Use: Skins and pieces only. / Solo en pieles y piezas.
- **Answer.** Right where a default exists. In the parameter rows it must not survive, because there it means the opening value (P056).
- **Decision: amended**. Basis: DES and EN converge.

#### L058 · `P058` · Modificado respecto a la última versión guardada → Changed since you opened it (it was {value}) / Cambiado desde que la abriste (era {value})

- Accessibility, medium: The premise does not hold in the browser: in Chrome's tree the changed slider is named «Altura de x», and the marker is the description of an empty, unrelated element. So the fault is the contrary: that it has changed is never heard on the slider. The long name comes from the snapshot tool, which computes names itself.
- Destructive actions, medium: Announcing it better is right; the sentence itself is false and should not be exposed as it is.
- Accessibility, medium (on `web:components/ParamRow.tsx:c338691b`): Sits on an empty dot. In the browser's tree the slider is «Altura de x» and nothing else: that it has changed is never heard on the control.
- Accessibility, medium (on `web:components/ParamRow.tsx:71850922`): The saved value is on a tick inside the track, out of reach: only a mouse gets it.
- Accessibility, medium (on `group.any.modified`): The marker, the saved value and the proposed value are on empty elements inside the track: the changed slider is just «Altura de x, 521». The hint of a parameter is the title of its label, not a description of the slider.
- Checked in the code: an empty element with a title sits inside the label. Not tried with a screen reader here; the reviewer did not hear it in Chrome, against finding F23.
- Place: The description of the slider
- **Answer.** Two corrections. The reviewer did not hear the marker in the slider's name in Chrome, and the code shows an empty titled element inside the label, so tools may compute it either way: the premise is not established. And the sentence is false: it compares with the opening state, not the last save. The plan must expose this text as a description. Not tried here with a screen reader.
- **Decision: recorded for the plan**. Basis: ParamRow.tsx label opened; A11 in Chrome; persistence.ts:56.

#### L059 · `P059` · Master a editar: {Light} {Regular} {Bold} Todos → Master to edit / Máster que editas

- First-time user, high: Guess. EN «Master to edit»: the original or the main copy. ES «Máster que editas»: a postgraduate degree, or the only good copy. The picker shows Light, Regular, Bold. I would think it changes what I SEE; it decides which thickness my changes are written to. The only message, «Editando el master Regular en wght 400», says it with the two words I do not know. First hour: I adjust Regular, export, and find Light and Bold unchanged.
- Translator, medium: “Master to edit” is a future choice, «Máster que editas» the present state. And the values collide: in a new project the master Bold sits at 800 and the instance Bold at 700.
- Accessibility, medium: The group is well named, but the strip under the canvas has buttons with the same three names and no group. Both need one.
- User of another editor, medium (on `panel.dna.target`): The most used control of a multiple-master font is inside a side panel, under its title. In Glyphs master buttons are in the window toolbar with Cmd-1…9; when the panel is about parameters I do not expect it to decide which master I draw in.
- Accessibility, medium (on `web:components/Inspector.tsx:0421e0fe`): «Master» is English inside a Spanish voice; the glossary has «máster». The row of weights in the editor has buttons with the same three names and no group name to separate them.
- Accessibility, high (on `panel.dna.target`): In the letter editor there are two rows of toggles «Light, Regular, Bold»: here they choose what is edited, under the canvas what is seen.
- Line in view: Your changes apply to {master} / Tus cambios se aplican a {master}
- **Answer.** The trade word stays. The newcomer's risk is real, that Light and Bold are believed changed too, and is met by a visible sentence. "Being edited" adds nothing to "to edit", since the picker changes on a click.
- **Decision: amended**. Basis: 1ST for the risk; ED, EN and ES accept the name.

#### L060 · `P060` · Master a editar: {Light} {Regular} {Bold} Todos → All / Todos

- Accessibility, medium (on `web:components/Inspector.tsx:795fc5f8`): «Todos» is heard as «same value for all»; that it adds the same amount is only here, with «delta» and «masters».
- Hint: Adds the same amount to every master / Suma lo mismo en cada máster
- Place: In view, under the picker
- **Answer.** Both remarks ask for what the note says. "Delta" goes.
- **Decision: accepted as proposed**. Basis: Inspector.tsx:324 opened.

#### L061 · `P061` · Altura de x → x-height; Cap height; Ascender; Descender; Baseline / Altura de x; Altura de mayúsculas; Ascendentes; Descendentes; Línea base

- Type designer (English), low: Good set, but the glossary says "Ascender height" and "Descender depth". Two forms of a name are what this proposal means to end.
- Translator, medium: English mixes measures and parts (Ascender, Descender); Spanish has two parts in the plural. Over a drawing the 20 characters of «Altura de mayúsculas» collide. Length: 100 % longer in Spanish.
- Hint: Descender: negative; a lower number reaches further down / Descendentes: en negativo; con un número menor bajan más
- **Answer.** Panel and canvas take the same words, those of the editors. "Descender depth −210" would be a double negative; that the value is a height or a depth goes to the hint.
- **Decision: amended**. Basis: EN and ED converge; field names of the editors.

#### L062 · `P062` · Ancho → Width; Advance width; Width in px / Ancho; Ancho de avance; Ancho en px

- Accessibility, medium (on `web:components/LetterFields.tsx:ad82dd67`): Whether a width is shared by every weight changes the result, and it is said only on a group's tooltip.
- Use: Letters; glyph; piece. / Letras; glifo; pieza.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L063 · `P063` · Eje de modulación → Stress angle / Ángulo de modulación

- Type designer (English), low: Label right, sign unexplained: negative is the traditional oblique stress, positive the reversed one. In the blackletter it turns the pen at a third of the value.
- Translator, medium: “Stress angle” names an angle, «Eje de modulación» an axis: the value in degrees fits the first only. Length: 42 % longer in Spanish.
- Type designer (English), medium (on `group.color.knob.stress`): Meaning unclear from the label. The sign is never explained, and in the blackletter library this turns the pen, at a third of the value.
- Hint: 0 = vertical; negative = the oblique stress of a broad-nib pen / 0 = vertical; negativo = oblicuo, como con pluma ancha
- **Answer.** The value is in degrees, and «eje» is already the variation axis in the top bar: one word for two things. «Modulación», the attested part, stays.
- **Decision: amended**. Basis: TR; one-name rule; params.ts:85.

#### L064 · `P064` · Construcción → Construction: Solid shapes, Single line; Web style: By counter, Classic / Construcción: Formas macizas, Una línea; Tipo de telaraña: Según la contraforma, Clásica

- Type designer (Spanish), medium: The Spanish is «por decidir». The hints already have the words.
- Type designer (English), medium: Left open, these four print code to a designer: solid, line, grown, classic. "Solid" must not also be the finish of P143.
- Translator, medium: No wording. Each value agrees with its own parameter’s gender.
- Accessibility, medium: Without words there is nothing to judge, and today the buttons are heard as «solid», «line», «grown» in a Spanish voice.
- Type designer (English), medium (on `group.forma.knob.construction`): Meaning unclear from the label. Options print as "solid" and "line"; the hint explains them by the names of three starts.
- Type designer (English), medium (on `group.remates.knob.webs`): Meaning unclear from the label. One letter apart from the key above and printed as raw code values.
- **Answer.** The open words are supplied from what the hints already say. "Solid" alone is avoided because it was also proposed for a finish.
- **Decision: amended**. Basis: EN and ES; params.ts:96 and 108; saved values unchanged.

#### L065 · `P065` · Látigo → Whip length; Engraved lines; Swollen joins / Largo de los látigos; Líneas grabadas; Uniones hinchadas

- Type designer (Spanish), low: Látigo and Grabado leave, agreed. «Nudo» does not: it swells joins and narrows the waist, which is contrast of thickness.
- Type designer (English), medium: Whips and engraving do not belong with weight; agreed. Swell does: its hint is a contrast between swollen joins and thin waists. English was left open.
- User of another editor, low: Leaving «Color» is right. «Terminals, or the group for ornament» is two places, and the English is open. The engraving lines are cut into the outline, like the Hatch Outline filter in Glyphs: an effect, so with ornament. Whips lengthen stroke ends, so with terminals.
- Translator, medium: No English.
- Accessibility, low: The English is open; the Spanish names are distinct by ear.
- Type designer (Spanish), medium (on `engine:params.ts:1748b712`): «Nudo» is the dark spot that designers remove at joins. Here it is a wanted swelling with a narrow waist.
- Type designer (English), medium (on `group.color.knob.taper`): Meaning unclear from the label. The key says taper, the label says whip, and in the bone typeface it is the length of the needles.
- Type designer (English), high (on `group.color.knob.engrave`): Meaning unclear from the label. In the bone typeface the same key controls fine barbs, so the label is false there. It also shares its word with a finish.
- Place: Ornament; Swollen joins stays
- **Answer.** Whips and engraving leave. «Nudo» stays where it is, since its hint calls it a contrast between swollen joins and thin waists, and changes its name: in the trade a «nudo» is the dark spot one removes at a join, and here the swelling is wanted.
- **Decision: amended**. Basis: EN and ES converge; params.ts:102 opened.

#### L066 · `P066` · Garra → Hook curl; Sharpened ends / Curva del gancho; Puntas afiladas

- Type designer (English), medium: English open. The merge also ignores that in the bone typeface the same key bends the horns, not hooks. "Claws" sharpens ends and is another thing.
- Translator, medium: No English; «Gancho»/«Garras» differ in Spanish by an image.
- Accessibility, low: The English is open. In Spanish «Gancho» and «Garras» in one skin are distinct.
- Type designer (English), medium (on `group.remates.knob.hook`): Meaning unclear from the label. «Garra» (claw) is another control in the Thorns skin; here it is a curve. In bone, the curve of the horns.
- Checked in the code: Osario reads the same keys for other things (hook bends the horns).
- **Answer.** The label must say curve, because the slider bends and does not add hooks. In Osario the same key bends the horns: its label there is Horn curve / «Curva del cuerno» (see the entry on Osario).
- **Decision: amended**. Basis: params.ts:106; osario/draw.ts opened.

#### L067 · `P067` · Nido → Web density; Web style / Densidad de la telaraña; Tipo de telaraña

- Type designer (Spanish), low: One name for one thing, yes. Parentheses in a slider label are awkward.
- Type designer (English), high: One label for this key cannot be right. In the organic library it is the density of webs; in Osario, one of the starting points, the same key sets how hollow the bone is. "Web density" would name something that typeface does not have. The skin that uses the same drawing already calls it «Calado».
- Translator, medium: No English; web is also the internet and a web of tissue between strokes, which the code calls web.
- Accessibility, low: The English is open.
- Type designer (English), high (on `group.remates.knob.web`): Meaning unclear from the label. In the bone typeface it sets how hollow the bone is; there are no webs.
- Checked in the code: Osario reads web as how hollow the bone is.
- **Answer.** Conceded that one label cannot be right for the key everywhere: in Osario it is how hollow the bone is. Labels must be registered by library.
- **Decision: amended**. Basis: osario/draw.ts (open = 0.36 + 0.34 · web) and skins/hueso.ts (web: k.calado) opened.

#### L068 · `P068` · Caos → Irregularity / Irregularidad

- Type designer (Spanish), low: «Azar» is chance; this knob is how irregular the result is. A third name, «Pulso», does the same in Facetas and is not counted.
- Type designer (English), low: English open. "Chaos" is a mood; the hint describes irregular angles, lengths and curves.
- Translator, medium: No English; «Azar» also begins labels of actions («otra variante al azar»).
- Accessibility, low: With a skin on there would be two sliders «Azar» in one panel, that of the shape and that of the skin.
- **Answer.** «Azar» would name a slider and an action, and with a skin on there would be two. The hint describes irregular angles, lengths and curves.
- **Decision: amended**. Basis: TR, EN and ES converge.

#### L069 · `P069` · Corte de terminal → Terminal cut; Cut width; Slices; Broken curves; Terminal shape; Inline / Corte de terminal; Ancho del corte; Tajos; Curvas quebradas; Forma del terminal; Surco

- Type designer (Spanish), medium: Not all are low. «Corte de terminal» is an angle and «Corte fino» is the thickness of a cut: the labels say neither. «Fractura» is the name of a blackletter genre used for how broken a curve is. Gota and Surco are good.
- Type designer (English), low: "Terminal cut" is right. "Ball terminal" names only one end of its knob: 0 is a pen cut, 0.5 a teardrop, 1 a ball.
- Translator, medium: English for two of six; «Gota» → “Ball terminal” is a different shape: the drop is a teardrop terminal.
- Accessibility, low: Four begin with «Corte»: the distinguishing word is last. The English is open.
- Type designer (English), medium (on `group.forma.knob.fracture`): Meaning unclear from the label. «Fractura» can be read as Fraktur, a different blackletter from the two the hint names.
- Type designer (English), medium (on `group.remates.knob.ball`): Meaning unclear from the label. «Gota» and "Ball" each name one point of a range.
- Hint: Terminal shape: 0 = pen cut, 0.5 = teardrop, 1 = ball / Forma del terminal: 0 = corte de pluma, 0,5 = lágrima, 1 = bola
- **Answer.** «Fractura» stays only as the name of a start. "Terminal angle" is refused: the value runs from 0 to 1. "Ball" and «Gota» each name one point of the range and are not a pair, so the label names the range and the hint its three stops. The skin leaves the word cut, which already has two parameters.
- **Decision: amended**. Basis: EN, ES and TR; params.ts:92, 97, 99, 115.

#### L070 · `P070` · ADN → (no wording: behavior or note)

- Objections: none.
- Use: Never shown. / No se muestra nunca.
- **Answer.** No reviewer asked to show it, and four found each proposed noun misleading. The refusal explains itself without it (P043).
- **Decision: accepted as proposed**. Basis: EN, ES, TR and 1ST on the term library.

#### L071 · `P071` · ADN → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed by all. The plan should open the group the task needs in each mode; with P050 and P051 done the panel is already shorter.
- **Decision: recorded for the plan**. Basis: F19; A11 counted 49 stops.


### Labels, messages and behavior

#### L285 · `group.remates.knob.serifLength` · Largo de serifa → Serif length. Hint: how far serifs reach beyond the stem; 0 is short, not none / Largo de la serifa. Ayuda: cuánto salen del asta; 0 es corta, no ninguna

- Also: `engine:params.ts:94cff351`
- Type designer (English), medium: Meaning unclear from the label. The hint «Proporción del asta» is wrong: the reach mixes stem thickness and x-height, and 0 still leaves a serif. Prototypo calls it serif width and explains it as length.
- Type designer (English), medium: The hint says «Proporción del asta». The reach is computed from stem thickness and x-height together, scaled from 0.3 to 1.6; at 0 a serif is still drawn. Translated as "proportion of the stem" it would be a false statement in two languages.
- Type designer (Spanish), medium (on `engine:params.ts:94cff351`): «Proporción del asta» is a riddle: the hint of the serif length does not say that 1 is as long as the stem is thick.
- **Answer.** Conceded: the hint was wrong; the reach mixes stem and x-height, and 0 still leaves a serif. "In stem thicknesses" would be wrong too.
- **Decision: amended**. Basis: EN read the engine; ES on the wording.

#### L286 · `engine:params.ts:1ac9fc09` · Unión de serifa → Serif bracket. Hint: 0 = square join, 1 = wide curve / Curva de la serifa. Ayuda: apófige; 0 = en ángulo, 1 = curva amplia

- Type designer (Spanish), high: «Unión de serifa» does not say that the slider is the curve. In Spanish it has a name.
- **Answer.** Conceded: «Unión de serifa» does not say that the slider is the curve.
- **Decision: amended**. Basis: ES; params.ts:113.

#### L297 · `engine:params.ts:5047de09` · La romana tiene sus propios remates → With bracketed serifs this has no effect: the serif already ends the stroke / Con las serifas «Con curva» no actúa: la serifa ya acaba el trazo

- Type designer (Spanish), medium: «La romana tiene sus propios remates» falls if «Romana» leaves the serif options and «remates» the vocabulary.
- **Answer.** Conceded: it follows the names decided for the serifs.
- **Decision: amended**. Basis: ES; P041.

#### L298 · `group.remates.knob.cutWidth` · Corte fino → Cut width; Stencil. Hint on both: they add up; only Stencil is a variation axis / Ancho del corte; Esténcil. Ayuda en ambos: se suman; solo «Esténcil» es un eje de la variable

- Also: `group.remates.knob.stencil`
- Type designer (English), medium: Meaning unclear from the label. Cut and Stencil are summed into one gap, so two sliders move the same thing. Only Stencil is an axis.
- Type designer (English), medium (on `group.remates.knob.stencil`): Meaning unclear from the label. Same effect as Cut width; see it.
- Type designer (English), medium: Cut width and Stencil are added into a single gap before anything is drawn. A designer will hunt for the difference between two sliders that have none on screen; only the second is a variation axis.
- **Answer.** Conceded: two sliders for one gap must say that they add up. Joining them is for the plan.
- **Decision: amended**. Basis: styles/deco/kit.ts:160 opened: cutWidth + stencil.

#### L299 · `group.remates.knob.branch` · Ramas → Branch length / Largo de las ramas

- Type designer (English), medium: Meaning unclear from the label. In the bone typeface this key is the number and length of horns.
- **Answer.** Conceded: a noun alone does not say what of the branches changes.
- **Decision: amended**. Basis: EN.

#### L302 · `group.remates.knob.web` · Nido → In Osario: Hollowness; Horns; Needles; Barbs; Horn curve / En Osario: Calado; Cuernos; Agujas; Barbas; Curva del cuerno

- Type designer (English), high: Parameter labels belong to the key, but five keys mean something else in the Osario typeface: web is how hollow the bone is, branch the horns, taper the needles, engrave the barbs, hook the curve of the horns. The panel of that typeface therefore shows «Nido», «Ramas», «Látigo», «Grabado» and «Garra» for things it does not have, and any translation will copy the error. No proposal covers it.
- **Answer.** Conceded, and high: a label belongs to its key, and in this typeface the keys do other things. The plan must let each library register its labels, as it does its shapes.
- **Decision: recorded for the plan**. Basis: osario/library.ts, osario/draw.ts and skins/hueso.ts opened.

#### L338 · `engine:params.ts:5fe5d7a2` · No aplica a esta biblioteca → Works only when the letters have serifs. / Has no effect on the letters of this typeface. / Solo actúa si las letras tienen serifas. / No cambia las letras de esta tipografía.

- First-time user, medium: Controls that do nothing here (7 texts; the verdict is for the pattern). «No aplica a esta biblioteca», «En deco sólo actúa con terminal redondo (Órbita)», «monolínea (Sigilo)»: names of internals. I see a dead slider and an excuse. «Sólo con serifas» is the clear one.
- **Answer.** Conceded: internal names leave; the condition is said with the name of the control.
- **Decision: amended**. Basis: 1ST; P043.

#### L339 · `web:lib/limits.ts:3ca2797e` · tendría {n} {what} y el máximo es {n2} → The lab can’t draw the letters with these values. Undo the last parameter you moved. / {what, select, strokes {“{glyph}” would have {count, plural, one {# stroke} other {# strokes}}; the maximum is {max, number}.} contours {“{glyph}” would have {count, plural, one {# contour} other {# contours}}; the maximum is {max, number}.} points {“{glyph}” would have {count, plural, one {# point} other {# points}}; the maximum is {max, number}.} other {The path of “{glyph}” would have {count, plural, one {# character} other {# characters}}; the maximum is {max, number}.}} / El laboratorio no puede dibujar las letras con esos valores. Deshaz el último parámetro que moviste. / {what, select, strokes {«{glyph}» tendría {count, plural, one {# trazo} other {# trazos}}; el máximo es {max, number}.} contours {«{glyph}» tendría {count, plural, one {# contorno} other {# contornos}}; el máximo es {max, number}.} points {«{glyph}» tendría {count, plural, one {# nodo} other {# nodos}}; el máximo es {max, number}.} other {El trazado de «{glyph}» tendría {count, plural, one {# carácter} many {# de caracteres} other {# caracteres}}; el máximo es {max, number}.}}

- First-time user, medium: Changes beyond the limits (11 texts; the verdict is for the pattern). «{label} quedaría en 210 en Bold, y va de 20 a 200» is clear. «no se puede dibujar con esas perillas» does not say which control. «tendría un avance de…» no.
- **Answer.** Conceded: when the lab does not know which value fails, the last one moved is the best advice.
- **Decision: amended**. Basis: 1ST.
- **Settled.** The sentence was for a parameter. The row cited is a drawing over a limit, and says which. Messages: `parameters.refused.unknown.reason`, `glyphEditor.refused.tooMany.reason`.

#### L365 · `web:components/ParamRow.tsx:6626f1c3` · {label} valor → {parameter}, exact value / {parameter}, valor exacto

- Also: `web:modes/Tester.tsx:6626f1c3`, `group.any.value`
- Accessibility, medium: «Altura de x valor» is not a Spanish phrase, and it puts two stops with nearly the same name on each parameter (the panel has 49 stops in Tester).
- Accessibility, medium (on `web:modes/Tester.tsx:6626f1c3`): «Tamaño valor»: same broken phrase as in the panel.
- Accessibility, medium (on `group.any.value`): «Altura de x valor», and so on: a number field beside each slider with a broken phrase, and twice the stops.
- Translator, medium: «{label} valor» is English word order in Spanish.
- **Answer.** Conceded: «Altura de x valor» is not a phrase in Spanish. One pattern serves every number field beside a slider. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: A11; ParamRow.tsx opened.

#### L377 · `web:components/ParamRow.tsx:e78fbe3e` · Propuesta: {fmtNum} → Proposed: {value} / Propuesto: {value}

- Accessibility, medium: Same with the value an agent proposes, which is what one has to judge.
- **Answer.** Conceded: the value an agent proposes is exactly what has to be judged. The plan must add it to the slider's description.
- **Decision: recorded for the plan**. Basis: A11.
- **Settled.** «Propuesto», the value, and not «Propuesta», the noun of the low-severity entry. Messages: `parameters.value.proposed.hint`.

#### L389 · `group.piel` · Piel → Neutral; Facets; Variant 2: Aperture 0.36 / Neutra; Facetas; Variante 2: Apertura 0,36

- Also: `dialog.starts.neutra`
- Accessibility, medium: The cards are «nao Facetas», «nao Cortes»: the sample word first. The group is «Piel sin piel».
- Accessibility, medium (on `dialog.starts.neutra`): Wherever a button holds a drawn sample, the sample word is the start of its name: «Hamburgo Neutra…», «nao Facetas», «Hamburgefonstiv Apertura 0.36…». A list navigated by first letters is all H.
- **Answer.** Conceded: a drawn sample must be hidden from the name, which begins with what tells one card from another.
- **Decision: amended**. Basis: A11.

#### L402 · `group.any.modified` · Modificado respecto a la última versión guardada → (no wording: behavior or note)

- Accessibility, medium: The hint of each parameter appears on screen when its slider takes focus, which is good, but nothing ties it to the slider (no aria-describedby): it is the title of the label and loose text after the control, so it is not heard on focus. The same goes for the reason of an inactive slider.
- **Answer.** Conceded: the hint is the best help there is and is not tied to its control. The plan must make it the description.
- **Decision: recorded for the plan**. Basis: A11.

#### L416 · `web:components/Inspector.tsx:a38a5e31` · Borrar {manual} pares manuales → Remove {n} manual pairs. After: {n} kerning pairs removed. Undo / Quitar {n} pares manuales. Después: Se quitaron {n} pares de kerning. Deshacer

- Destructive actions, medium: Action: «Borrar {N} pares manuales». It clears the whole table of hand-set pairs in one click with no toast, while removing one drawing does show one. With one pair it reads «Borrar 1 pares manuales».
- Translator, medium: «Borrar 1 pares manuales».
- **Answer.** Conceded: it clears every pair at once and says nothing. The words match P099, and «1 pares» needs its plural. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: DES; P099.

#### L420 · `web:components/SkinSection.tsx:0dcd9cfb, web:components/SkinSection.tsx:c19f7a84, web:lib/skin.ts:570be2e6, web:lib/skin.ts:c27b872b` · Quitar la piel / Poner {skinLabel} / Piel quitada. Las letras quedan como las dibujaste. / Piel {skinLabel} puesta. Tus letras siguen igual por debajo. → Skin removed, with its settings. Your letters are as you drew them. Undo / Piel quitada, con sus valores. Tus letras están como las dibujaste. Deshacer

- Destructive actions, medium: Actions: take a skin off, or put on another. The toasts reassure about the letters («Las letras quedan como las dibujaste») and omit what is lost: the settings and the seed of the previous skin. Putting the same one on again starts from zero. Undo works.
- **Answer.** Conceded: what is lost is the settings and the seed, and the message speaks only of what stays.
- **Decision: amended**. Basis: DES.

#### L472 · `web:components/Inspector.tsx:c8a1d97d` · A «{drawn}» solo le llegan / Inclinación / y / Espaciado (and 1 more) → “{glyph}” has a custom outline: only &lt;b&gt;{slant}&lt;/b&gt; and &lt;b&gt;{spacing}&lt;/b&gt; change it. The other parameters act on the rest of the typeface. / «{glyph}» tiene contorno propio: solo la cambian &lt;b&gt;{slant}&lt;/b&gt; y &lt;b&gt;{spacing}&lt;/b&gt;. Los demás parámetros actúan sobre el resto de la tipografía.

- Translator, high: Two knob labels are typed again by hand inside a sentence: when P031/P032 rename or move them, this one stays behind. Take them from the parameter’s own key.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P031, P032.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L473 · `web:components/Inspector.tsx:f6b4f2ee` · {changed} modificado{0} / s → {count, plural, one {# parameter changed} other {# parameters changed}} / {count, plural, one {# parámetro modificado} other {# parámetros modificados}}

- Translator, high: A lone «s» as a plural.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L474 · `web:components/Inspector.tsx:7f416106` · {hint} Afecta a toda la familia. → Applies to the whole typeface, in every master. / Se aplica a toda la tipografía, en todos los másteres.

- Translator, medium: Two sentences: keep two keys and let the layout place them.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The paired italic does not change, so “the whole family” was false. Messages: `parameters.param.allMasters.hint`.

#### L475 · `web:components/Inspector.tsx:5999d717` · Volver a {fmtNum} (guardado) → {parameter}: back to {value}, as when you opened it / {parameter}: volver a {value}, como al abrirla

- Translator, medium: «Volver a {n}» changes to «al» / “to the”; the bracket then reads «guardado» without a noun. P056.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it. The names in it follow P056.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L476 · `web:components/Inspector.tsx:f554a325` · Editar {glyph} → Edit {glyph} / Editar {glyph}

- Translator, medium: Saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L477 · `web:components/Inspector.tsx:f1b85554` · {count} ajuste{0} / s → {count, plural, one {# adjustment} other {# adjustments}} / {count, plural, one {# ajuste} other {# ajustes}}

- Translator, medium: Built from `{count} ajuste{0}` + `s`: the plural is decided in code for two forms only.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L478 · `web:components/Inspector.tsx:c749b6d0` · Compuesto de / : hereda su contorno{0}. Los márgenes son propios. / y sus ajustes → {adjusted, select, yes {Built from &lt;list&gt;{parts, list}&lt;/list&gt;: it takes their outline and their adjustments. Its sidebearings are its own.} other {Built from &lt;list&gt;{parts, list}&lt;/list&gt;: it takes their outline. Its sidebearings are its own.}} / {adjusted, select, yes {Se compone de &lt;list&gt;{parts, list}&lt;/list&gt;: hereda su contorno y sus ajustes. Los espacios laterales son propios.} other {Se compone de &lt;list&gt;{parts, list}&lt;/list&gt;: hereda su contorno. Los espacios laterales son propios.}}

- Translator, medium: «su» hides one or several parts: English must choose “its” or “their”.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L479 · `web:components/Inspector.tsx:88c25739` · {glyph}: restablecer {k} / {glyph}: quitar Δ {label} / {glyph}: añadir Δ {k} → {side, select, left {“{glyph}”: adjustment of the left sidebearing removed} other {“{glyph}”: adjustment of the right sidebearing removed}} / “{glyph}”: adjustment of {parameter} removed / “{glyph}”: adjustment of {parameter} added / {side, select, left {«{glyph}»: ajuste del espacio lateral izquierdo quitado} other {«{glyph}»: ajuste del espacio lateral derecho quitado}} / «{glyph}»: ajuste de {parameter} quitado / «{glyph}»: ajuste de {parameter} añadido

- Translator, medium: Three saved labels with a knob in them; two of them print the raw key ({k}: “xHeight”) and one the label. Three separate messages, with the parameter’s id saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The row cited removes the adjustment of a sidebearing; it does not go back to the value on opening. Messages: `parameters.glyph.sidebearingAdjustmentRemoved.history`, `parameters.glyph.adjustmentRemoved.history`, `parameters.glyph.adjustmentAdded.history`.

#### L480 · `web:components/Inspector.tsx:07d3a126` · {label} Δ → Adjustment of {parameter} / Ajuste de {parameter}

- Translator, medium: «Δ» is not a word a screen reader says well. As visible text, keep «{parameter} ±».
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L481 · `web:components/Inspector.tsx:b39ef199` · Delta sólo para «{glyph}» sobre el ADN del master. {hint} → A difference for “{glyph}” only, added to the master’s value. / Diferencia solo para «{glyph}», sumada al valor del máster.

- Translator, medium: {hint} is a sentence of its own: another key. «Delta» and «ADN» go with P027 and P044.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message. The names in it follow P027, P044.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L482 · `web:components/Inspector.tsx:ac760f19` · {glyph}: {label} Δ {fmtNum} → {glyph}: {parameter} {delta} / {glyph}: {parameter} {delta}

- Translator, medium: Saved with a label and a formatted number; save parameter id and number. Print the sign with Intl (signDisplay: 'always').
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L483 · `web:components/Inspector.tsx:cb895a52` · {length} nodo{0} movido{1} / s → {count, plural, one {# point moved} other {# points moved}} / {count, plural, one {# nodo movido} other {# nodos movidos}}

- Translator, high: Two suffixes «s» for one count: noun and participle.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L484 · `web:components/Inspector.tsx:04fd18ba` · {glyph}: restablecer nodos / {name}: restablecer nodos → “{glyph}”: moved points reset / «{glyph}»: nodos devueltos a su sitio

- Translator, medium: «restablecer nodos» says neither what is lost (P080). Written in two files.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role. The names in it follow P080.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L485 · `web:components/Inspector.tsx:4dc7e1bf` · {glyph}: nota → {glyph}: note / {glyph}: nota

- Translator, medium: Noun here; “note” could be read as a verb: translator’s note.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L486 · `web:components/Inspector.tsx:342329f6` · {glyph}: quitar todos los ajustes / Quitar todos los ajustes de {glyph} → Remove all adjustments of “{glyph}” / Quitar todos los ajustes de «{glyph}»

- Translator, medium: One action, two wordings; the first is saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L487 · `web:components/Inspector.tsx:2b1c050a` · {manual} manual{0} / es → {count, plural, one {# manual pair} other {# manual pairs}} / {count, plural, one {# par manual} other {# pares manuales}}

- Translator, high: «{n} manual{es}»: an adjective made plural by a suffix, and without its noun. English “manual” alone is a book.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L488 · `web:components/Inspector.tsx:f5eed802` · Fuerza de kerning {v} → Strength of automatic kerning: {value} / Fuerza del kerning automático: {value}

- Translator, medium: toFixed(2): decimal point in Spanish, saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The name of the control in names.md: Strength of automatic kerning. Messages: `spacing.kerning.strengthChanged.history`.

#### L489 · `web:components/Inspector.tsx:987fead4` · Para qué es: {INTENT} → Intended use: {intent, select, texto {Text} titular {Display} other {Experimental}} / Uso previsto: {intent, select, texto {Texto} titular {Titulares} other {Experimental}}

- Translator, medium: Saves the translated name of an option.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The keys are the ids that projects save: texto, titular, experimental (B049). Messages: `fontInfo.intendedUseChanged.history`.

#### L490 · `web:components/Inspector.tsx:e252c1a9` · Los cambios se aplican como / el mismo delta / en todos los masters (valores mostrados: {name}). → Changes are added &lt;b&gt;equally&lt;/b&gt; to every master. The values shown are those of {master}. / Los cambios se suman &lt;b&gt;por igual&lt;/b&gt; en todos los másteres. Los valores que ves son los de {master}.

- Translator, medium: Built from `Los cambios se aplican como` + `el mismo delta` + `en todos los masters (valores mostrados: {name}).`: one sentence is cut at each element, so its order cannot change; pieces are joined in the order of Spanish.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L491 · `web:components/Inspector.tsx:f131b59f` · Editando el master / en {where} → {hasPosition, select, yes {Your changes apply to &lt;b&gt;{master}&lt;/b&gt;, at {position}.} other {Your changes apply to &lt;b&gt;{master}&lt;/b&gt;.}} / {hasPosition, select, yes {Tus cambios se aplican a &lt;b&gt;{master}&lt;/b&gt;, en {position}.} other {Tus cambios se aplican a &lt;b&gt;{master}&lt;/b&gt;.}}

- Translator, medium: English puts the name before “master”: impossible with today’s pieces («Editando el master» + name + «en …»).
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** Superseded by the consistency pass: the note says what your changes apply to. Messages: `parameters.masterPicker.one.note`.

#### L492 · `web:components/Inspector.tsx:fff0d7c4` · Ves {where}{0}; editas el master / ({name}) / interpolado / . → {atMaster, select, yes {You are looking at {place} ({shown}) but editing the &lt;b&gt;{master}&lt;/b&gt; master.} other {You are looking at {place}, calculated between masters, but editing the &lt;b&gt;{master}&lt;/b&gt; master.}} / {atMaster, select, yes {Ves {place} ({shown}), pero editas el máster &lt;b&gt;{master}&lt;/b&gt;.} other {Ves {place}, una posición calculada entre másteres, pero editas el máster &lt;b&gt;{master}&lt;/b&gt;.}}

- Translator, medium: «interpolado» agrees with nothing in the sentence; the lone «.» is a row.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the order of the words is fixed by the code.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L493 · `web:components/Inspector.tsx:843437b3` · {length} masters → {count, plural, one {# master} other {# masters}} / {count, plural, one {# máster} other {# másteres}}

- Translator, medium: «1 masters» for a family with one weight; and the Spanish plural is «másteres» (glossary: master).
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L515 · `web:components/ParamRow.tsx:59b2271b` · (experimental) → {value} (experimental) / {value} (experimental)

- Translator, medium: Leading space. This “experimental” is a zone of a range, the other two are a use of the typeface and a gallery section: three grammatical roles, three keys.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L529 · `web:components/SkinSection.tsx:641ce0ea` · Piel: {label} → Skin: {parameter} / Piel: {parameter}

- Translator, medium: Saved label with a translated knob name. Looks the same as skin.ts:46, where the value is a skin: two meanings.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L530 · `web:components/SkinSection.tsx:d37d1719` · Volver a {default}, el valor de la piel → Reset to {value}, the skin’s own value / Volver a {value}, el valor de la piel

- Translator, medium: Raw number: decimal point.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L531 · `web:components/SkinSection.tsx:c19f7a84` · Poner {skinLabel} → Apply the {skin} skin / Aplicar la piel {skin}

- Translator, medium: «Poner Hueso» (P116). In Spanish the noun must come before the name; in English after.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P116. Where it overlaps with entry L420, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L580 · `web:lib/limits.ts:3ca2797e` · tendría {n} {what} y el máximo es {n2} → {what, select, strokes {“{glyph}” would have {count, number} strokes; the maximum is {max, number}.} contours {“{glyph}” would have {count, number} contours; the maximum is {max, number}.} points {“{glyph}” would have {count, number} points; the maximum is {max, number}.} other {The path of “{glyph}” would have {count, number} characters; the maximum is {max, number}.}} / {what, select, strokes {«{glyph}» tendría {count, number} trazos; el máximo es {max, number}.} contours {«{glyph}» tendría {count, number} contornos; el máximo es {max, number}.} points {«{glyph}» tendría {count, number} nodos; el máximo es {max, number}.} other {El trazado de «{glyph}» tendría {count, number} caracteres; el máximo es {max, number}.}}

- Translator, high: tooMany(…, 'contornos') passes a Spanish plural noun as an argument, from two files.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L339, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L581 · `web:lib/limits.ts:4cf9188c` · tendría un punto a más de {n} unidades / tendría un avance de {n}, y va de 0 a {n2} / tendría un margen de {n}, y llega hasta ±{n2} → “{glyph}” would have a point more than {max, number} units away. / “{glyph}” would have an advance width of {value, number}; it goes from 0 to {max, number}. / “{glyph}” would have a sidebearing of {value, number}; it goes up to ±{max, number}. / «{glyph}» tendría un nodo a más de {max, number} unidades. / «{glyph}» tendría un ancho de avance de {value, number}; va de 0 a {max, number}. / «{glyph}» tendría un espacio lateral de {value, number}; llega hasta ±{max, number}.

- Translator, medium: Predicates without subject, see limits.ts:23.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L582 · `web:lib/limits.ts:f13786b4` · {label} quedaría en {n} en {name}, y va de {n2} a {n3}. / {label} va de {range} a {range2}: se queda en el extremo. → {parameter}: {value, number} is out of range in {master} ({min, number} to {max, number}). / {parameter} goes from {min, number} to {max, number}: it stays at the limit. / {parameter}: {value, number} queda fuera del rango en {master} (de {min, number} a {max, number}). / {parameter} va de {min, number} a {max, number}: se queda en el límite.

- Translator, medium: «Ascendentes quedaría», «Serifas va de»: singular verb after plural labels, wrong in Spanish today. And one of them writes 1,35 and the other 1.35.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L583 · `web:lib/limits.ts:da016ead` · Con su ajuste propio, «{name}» no se podría dibujar: {label} se saldría de su rango en {name2}. → “{glyph}” could not be drawn in {master}: its adjustment takes this parameter out of range: {parameter}. / «{glyph}» no se podría dibujar en {master}: su ajuste deja este parámetro fuera de rango: {parameter}.

- Translator, medium: «Ascendentes se saldría de su rango».
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L602 · `web:lib/skin.ts:bf47cf69` · {names} y {names2} / Sin fuente variable: sale una fuente por peso ({list}). / No se hizo: {why} → No variable font: one font per master comes out ({masters, list}). / The change was not made. {reason} / Sin fuente variable: sale una por máster ({masters, list}). / No se hizo el cambio. {reason}

- Translator, medium: List by hand with « y » and no «e» («Light y Italic»); «No se hizo» has no subject and stands before any reason.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L604 · `web:lib/skin.ts:3deff97a` · Crece del esqueleto, así que los puntos que muevas a mano no se ven con ella{0}. / . Ahora mismo: {list} → It grows from the skeleton, so points you move by hand do not show under it. {hasLetters, select, yes {Right now this affects {glyphs, list}.} other {}} / Crece del esqueleto, así que los nodos que muevas a mano no se ven con ella. {hasLetters, select, yes {Ahora mismo afecta a {glyphs, list}.} other {}}

- Translator, medium: «. Ahora mismo: » starts with the full stop of the sentence before.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L605 · `web:lib/skin.ts:9223b212` · cursiva / redonda / Con la piel {skinLabel} / Su {other} lleva una piel que dibuja cada peso a su manera, y las dos salen como una sola familia. Por eso (and 2 more) → {cause, select, ownSkin {The {skin} skin draws each master in its own way.} mateItalic {The skin of its italic draws each master in its own way.} other {The skin of its upright draws each master in its own way.}} So the export has one TTF and one WOFF2 per master ({masters, list}), with their Latin subsets, and no variable font. {both, select, yes {The same goes for the other half of the family.} other {}} The styles in between are shown here but are not in the files. / {cause, select, ownSkin {La piel {skin} dibuja cada máster a su manera.} mateItalic {La piel de su cursiva dibuja cada máster a su manera.} other {La piel de su redonda dibuja cada máster a su manera.}} Por eso se exportan un TTF y un WOFF2 por máster ({masters, list}), con sus subconjuntos latinos, y ninguna fuente variable. {both, select, yes {Vale también para la otra mitad de la familia.} other {}} Los estilos intermedios se ven aquí, pero no salen en los archivos.

- Translator, high: {why} is either a phrase («Con la piel X») or two sentences that end in «Por eso»; the main clause goes on after it. Six rows, no order but the Spanish one.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L606 · `web:lib/skin.ts:5ee5753f` · Piel: {skinLabel} → Skin: {skin} / Piel: {skin}

- Translator, medium: Saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L607 · `web:lib/skin.ts:c27b872b` · Piel {skinLabel} puesta. Tus letras siguen igual por debajo. → Skin applied: {skin}. Your letters are unchanged underneath. / Piel aplicada: {skin}. Tus letras siguen igual por debajo.

- Translator, medium: Today `Piel {skinLabel} puesta. Tus letras siguen igual p`: the agreement depends on a noun that sits in another row; a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L420, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L727 · `engine:skin.ts:6ecadb19` · la piel falló ({message}) → The skin could not be drawn. / La piel no se pudo dibujar.

- Translator, medium: {message} is a JavaScript error: a detail, never inside the sentence. Lower case because it is spliced.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L784 · `engine:params.ts:b9c7b42d` · flat / round / none / slab (and 5 more) → Flat, Round; None, Slab, Bracketed; Solid shapes, Single line; By counter, Classic / Plano, Redondo; Sin serifa, Egipcia, Con curva; Formas macizas, Una línea; Según la contraforma, Clásica

- Translator, medium: Saved option values: they stay, and get labels. Each label agrees in gender with its own parameter (terminal recta, serifa egipcia), so a shared key “round” for the terminal and the start would be wrong. P041, P042, P064.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown. The names in it follow P041, P042, P064.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.


## Letter editor


### Proposals

#### L072 · `P072` · Cuánto decides tú de esta letra → Parametric; Retouched; Custom skeleton; Custom outline / Paramétrica; Retocada; Esqueleto propio; Contorno propio

- Type designer (Spanish), low: Agreed except the first, which breaks the pattern and is the longest.
- First-time user, medium: Guess. «Parametric / Con parámetros», «Custom skeleton / Esqueleto propio»: bones. The four steps go from «the lab draws it» to «I draw it». The names describe the machinery, not what I gain or lose.
- Translator, high: The four Spanish labels add up to 53 characters against 28 today (Perillas, Retoque, Trazo, Contorno): 89 % longer, far past a 40 % allowance. «Con parámetros» does not stand beside «Retocada».
- **Answer.** «Con parámetros» breaks the pattern and also describes the third step. The adjectives agree with «letra». Dropping «propio» would lose the point of the scale, whose the drawing is; "Automatic" would hide that the designer sets the parameters.
- **Decision: amended**. Basis: ES and TR converge on the first label.

#### L073 · `P073` · Cuánto decides tú de esta letra → How this letter is made / Cómo está hecha esta letra

- Type designer (Spanish), low: «Origen del dibujo» is cold and wrong: a retouched letter does not have another origin. Today's question is better Spanish and says who decides.
- First-time user, low: «How this letter is drawn» is good English. «Origen del dibujo» sounds like where the file came from.
- Translator, medium: A clause in English and a noun phrase in Spanish; «Origen del dibujo» can be read as who drew it. Length: 41 % longer in English.
- Accessibility, medium (on `web:modes/glyph/Grades.tsx:4cb8a86a`): The question is good and only assistive technology hears it, but it talks about the person, not the letter. Its four options are nouns that do not answer it.
- Accessibility, medium (on `mode.glyph.grade`): Four nouns that do not answer the name of the group; «Trazo» again in the toolbar.
- Place: Over the four buttons
- **Answer.** The question must be seen and its answers must fit it. «Origen del dibujo» falls: a retouched letter has no other origin. "Drawn" is kept for what is drawn by hand.
- **Decision: amended**. Basis: TR; ES and 1ST refuse the Spanish; P097.

#### L074 · `P074` · Trazo → Stroke / Trazo

- Type designer (Spanish), medium: Right only if P028 is refused. With a group called «Trazo» the clash is back the same day.
- User of another editor, low: FontLab users will press B and expect the Brush, which also gives thickness to a drawn line, so key and idea match. The name Stroke is fine only if the group of P028 does not take it too.
- Translator, medium: Fine as a pair; not beside P028 with the same word.
- Accessibility, low: Good only if the group of P028 is not «Trazo».
- **Answer.** The condition four reviewers set is met: no group and no grade takes the word (P028, P072).
- **Decision: accepted as proposed**. Basis: EN accepts; P028 decided against "Stroke".

#### L075 · `P075` · [view bar, no visible name] → Show parametric letter / Ver la letra paramétrica

- Type designer (Spanish), low: «Guía» must go. «Referencia» does not say what of.
- Type designer (English), high: "Background" is a layer one can edit, fill and swap in Glyphs, and a kind of layer in FontForge and Fontra. This is a read-only drawing made from the parameters. A designer will press it to find the outline they put there, and it is not possible to put one. The product also has a sketch image behind the letter.
- First-time user, low: Guess EN «Background»: a background colour. ES «Referencia»: a bibliographic one. It is the automatic letter in grey behind mine.
- User of another editor, high: A familiar name for a different thing. In Glyphs every layer has a Background: an editable layer I enter with Cmd-B, send outlines to with Cmd-J and swap with the foreground. The lab's ghost is read-only, computed from the parameters, and Cmd-B here hides a column. As this reviewer I would press the shortcut, try to paste into it, and believe my reference is lost. The draft cites that same page only for its use in comparing.
- Translator, medium: Not a pair; the risk column admits it.
- Accessibility, low: A toggle «Referencia» alone could be the comparison point.
- Checked: the Glyphs handbook describes a background that is edited, filled and swapped with the foreground.
- **Answer.** Conceded. In Glyphs the background is a layer the designer enters, fills and swaps; here it is a calculated ghost where nothing can be put. The label names what appears.
- **Decision: replaced**. Basis: handbook.glyphsapp.com/background, opened: Edit Background (Cmd-B), Selection to Background (Cmd-J), Swap; ED, EN, TR, ES and 1ST converge.

#### L076 · `P076` · Avisos de «{x}» → Effects of the changes on “{glyph}” / Efecto de los cambios en «{glyph}»

- Type designer (Spanish), low: Better than «Avisos», but «efecto en a» may be read as a graphic effect.
- Translator, medium: “your changes” against «el cambio»; the same panel shows an agent’s proposal. {x} is «n», or a list.
- **Answer.** "Your" is false when the panel shows an agent's proposal, and an unquoted one-letter name reads as a word.
- **Decision: amended**. Basis: TR; P129.

#### L077 · `P077` · Herramientas → Select; Pen; Rectangle; Ellipse; Background image / Selección; Pluma; Rectángulo; Elipse; Imagen de fondo

- Type designer (English), low: The first tool selects and drags points, handles and segments; "Move" hides selecting, its main use. The rest are usual names.
- User of another editor, medium: Three of the five I know: Pen, Rectangle, Ellipse. «Move» is not one: V is the Select tool in Glyphs, and in RoboFont the Editing Tool; it selects first. «Sketch» misleads: next to drawing tools I expect a freehand pencil (and FontLab has a Sketchboard), while it only places an image to trace.
- Translator, medium: «Mover» is a verb among nouns; “Sketch” is one word, «Boceto de fondo» three. Length: 150 % longer in Spanish.
- User of another editor, medium (on `mode.glyph.sketch`): (See P077.) It adjusts an image: opacity and remove.
- **Answer.** The first tool selects before it moves, and "Sketch" beside a pen promises a pencil while it only places an image. With P075 «fondo» is free for the image. The Spanish keeps nouns throughout.
- **Decision: amended**. Basis: ED and EN converge; TR on the pattern.

#### L078 · `P078` · Puntos elegidos → Point; Skeleton point / Nodo; nodo del esqueleto

- User of another editor, medium: In Glyphs node is the on-curve point, handle the off-curve one, and point the umbrella for both; FontLab also says node. RoboFont says point. English «Point» is therefore correct but wider than what the lab means, and Spanish «Nodo» is narrower: the pair does not name the same set. If handles can be among the «selected points», point is right and «nodo» is wrong there.
- Translator, medium: After the merge the sentences that count both kinds need the full name; «{N} nodos» of the skeleton and of the outline appear in one editor.
- Accessibility, medium: Right in the bar. The canvas itself says «elige un punto» in its name and «Primer punto» in its contents, and the proposal lists neither.
- **Answer.** The pair is kept: handles have their own word in both languages (P079), so "point" here never covers them. The canvas's own name and messages must follow.
- **Decision: accepted as proposed**. Basis: EN and ES accept; both studies.

#### L079 · `P079` · Mover → Handle / Manejador

- Type designer (English), low: Handle is right, but the target is the tool «Mover». Read literally, the Move tool would be renamed Handle.
- Place: The tool's hint and the messages; the tool itself is Select (P077)
- **Answer.** Right word. The proposal listed the tool Move as its item, which must not be renamed Handle.
- **Decision: amended**. Basis: EN; four accept.

#### L080 · `P080` · {N} nodos → Reset {n} moved points / Devolver {n} nodos a su sitio

- Type designer (Spanish), high: «Quitar 3 nodos movidos» says that three nodes will be deleted from the letter. What it does is put them back. In an editor where nodes can be deleted this is a dangerous sentence.
- Type designer (English), high: In an outline editor "Remove 3 moved points" means that three points will be deleted. The button deletes none: it clears their displacement and the points go back to where the parameters put them.
- User of another editor, high: «Remove 3 moved points» says that three points will be deleted from the outline. In my tools removing or deleting a node changes the path. Here the nodes stay and go back to where the parameters put them.
- Translator, medium: Hand-made plural, and 7 → 22 characters in the view bar.
- Destructive actions, low: Better than a bare count. The reason given is inexact: it removes moved points, not a retouch, which is another thing in this editor.
- **Answer.** Conceded: in an outline editor "Remove 3 moved points" announces a deletion. The points stay and go back to where the parameters put them. Needs a plural form.
- **Decision: replaced**. Basis: ED, EN and ES converge independently.

#### L081 · `P081` · Guía → Placeholder / Letra provisional

- User of another editor, medium: The research says the word «collides with nothing» and that no primary source has it. Both are wrong. In Glyphs Edit &gt; Add Placeholder inserts a stand-in that mirrors the current glyph in the text, a tool for spacing. FontLab 9 does speak of «missing-glyph placeholders». So the word is defensible, but alone it is ambiguous to a Glyphs user, above all in the spacing text.
- Translator, low: Noun against adjective; both stand alone.
- Accessibility, low: «Provisional» is an adjective without noun when heard alone.
- Hint: Not in the font until you draw it / No está en la fuente hasta que la dibujes
- **Answer.** The Spanish needs its noun. The Glyphs command of the same name does exist, so the claim that the word collides with nothing is wrong; the hint tells them apart.
- **Decision: amended**. Basis: A11 and ES; ED for the correction.

#### L082 · `P082` · Izq. → Left; Right / Izq.; Der.

- Translator, high: «Espacio lateral izquierdo» is 25 characters where the row has «Izq.» (4). “Left / Right sidebearing” shares its noun across a slash: two messages.
- Accessibility, high: If the field keeps showing «Izq.» and is named «Espacio lateral izquierdo», the visible label is not in the name (WCAG 2.5.3): dictation of «Izq.» finds nothing. In English «Left» is inside «Left sidebearing» and passes.
- User of another editor, high (on `group.glyph.lsb`): (See P082.) A label «Left sidebearing» with a 0 in the field tells a Glyphs, FontLab or RoboFont user that the letter has no side space. In those tools the field holds the value. Here it holds a difference and the real 67 is in small grey type elsewhere. The word adjustment must be in the visible label, with the resulting value beside it.
- Accessibility, medium (on `web:components/LetterFields.tsx:1132d020`): The field shows «Izq.», an abbreviation read letter by letter or as «izq»; the meaning is only here, and a third noun: «aire».
- Accessibility, medium (on `web:components/LetterFields.tsx:522af6a5`): Same with «Der.».
- Accessibility, medium (on `group.glyph`): «Izq.», «Der.», «Margen izquierdo Δ», «X», «Y»: abbreviations and a Greek letter. Coordinates are read as «X, 67».
- Line in view: Left sidebearing {value} · adjustment {adjustment} / Espacio lateral izquierdo {value} · ajuste {adjustment}
- Accessible name: Left sidebearing; Right sidebearing / Izq., espacio lateral izquierdo; Der., espacio lateral derecho
- **Answer.** The row has room for four characters, so the short form stays visible, and the name starts with it so that dictation finds it. The value and the difference are shown together: a lone 0 tells users of other editors that there is no side space.
- **Decision: amended**. Basis: A11 (WCAG 2.5.3), TR on length, ED on value against difference.

#### L083 · `P083` · Glifo {n} → Glyph {glyph} / Glifo {glyph}

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L084 · `P084` · Quitar todos los ajustes de {n} → Remove all adjustments of “{glyph}”; Remove the parameter adjustments of “{glyph}” / Quitar todos los ajustes de «{glyph}»; Quitar los ajustes de parámetros de «{glyph}»

- Type designer (Spanish), low: «Quitar los ajustes de parámetros» is a tautology once «ajuste» means just that.
- Type designer (English), medium: The new label is true only for a letter with its own drawing. For a parametric letter the button also clears the sidebearing adjustments and the moved points, so "parameter adjustments" would hide part of what is lost.
- Translator, low: 37 characters; a tooltip, so it fits.
- Destructive actions, medium: Too narrow for a letter that is not drawn: there it also clears the side adjustments and the moved points, so spacing set by hand goes under a label about parameters. Exact only for a drawn letter.
- Destructive actions, medium (on `web:components/Inspector.tsx:fb9e22f6`): Action: «Quitar todos los ajustes de {glyph}». Not all, and not the same for every letter: a letter made by the parameters loses parameters, side adjustments and moved points; a drawn one loses only the parameters. Drawing, retouch and note always stay. No toast; undoable.
- Use: First a parametric letter, then a drawn one. / Primero una letra paramétrica, después una dibujada.
- **Answer.** Conceded: the proposed label is true only for a letter with its own drawing. For the others it would hide that side spaces and moved points go too. Hint: the drawing, the retouch and the note stay.
- **Decision: amended**. Basis: DES and EN converge.

#### L085 · `P085` · Añadir ajuste de parámetro… → Adjust in “{glyph}” only / Ajustar solo en «{glyph}»

- Type designer (English), low: Right place: from the parameter. "Adjust only in n" reads as "do nothing but adjust".
- Translator, medium: “Adjust only in n” / «Ajustar solo en n»: a one-letter name without quotes reads as a word (a, y, o in Spanish).
- Accessibility, medium: One of these per parameter: «Ajustar solo en n» would be repeated some twenty times.
- Accessible name: Adjust in “{glyph}” only: {parameter} / Ajustar solo en «{glyph}»: {parameter}
- Place: The row of each parameter
- **Answer.** Right place. The quotes keep «a», «y» and «o» from reading as words, the English order stops "only" from governing the verb, and the name says which of twenty rows it is.
- **Decision: amended**. Basis: A11, TR and EN.

#### L086 · `P086` · Para revisar → Drawing notices / Avisos del dibujo

- First-time user, low: «Outline checks» needs «outline». «Avisos del dibujo» is clear at once: the Spanish is better than the English.
- Translator, medium: Not a pair: “checks” are tests, «avisos» messages. The empty state then differs: “No checks” / «No hay avisos».
- **Answer.** The Spanish is right and the English was not its pair: each line is a notice. "Drawing" and not "outline", because a skeleton is judged too.
- **Decision: amended**. Basis: TR; glossary term notice.

#### L087 · `P087` · Lienzo de {n} → Canvas, “{glyph}”; Start drawing “{glyph}”; Selected points / Lienzo de «{glyph}»; Empezar a dibujar «{glyph}»; Nodos elegidos

- Translator, medium: “Selected points” / «Nodos elegidos» are fine; “Start x” / «Empezar x» reads as «x begins». Length: 117 % longer in Spanish.
- Accessibility, medium: «Canvas» would drop the letter in English while Spanish keeps it, and today's name carries a paragraph of instructions that the proposal does not touch.
- Accessibility, medium (on `web:modes/glyph/Canvas.tsx:8e012fd8`): A paragraph of instructions read every time the canvas takes focus. The name should be the first three; the rest is a description.
- Accessibility, medium (on `mode.glyph.canvas`): Named, with role application, and the keyboard reaches the points. But the point in hand is not announced with its number or place, margins cannot be moved from here, and the name is a paragraph.
- **Answer.** Both languages keep the letter. The paragraph of keys leaves the name and becomes its description.
- **Decision: amended**. Basis: A11 and TR converge.

#### L088 · `P088` · Invertir → Reverse direction / Invertir el sentido

- Type designer (Spanish), low: The trade says direction of the path, and here it matters: it decides what is filled.
- User of another editor, low: The command I would look for is Reverse Contours (Glyphs, Path menu) or Reverse Contour (FontLab). «Reverse direction» is close; naming the object makes it findable.
- Hint: Of the contour / Del contorno
- **Answer.** The label stands; the hint adds the object that makes it findable and says the effect: ink becomes a hole.
- **Decision: amended**. Basis: Three accept; ED and ES, low severity.

#### L089 · `P089` · [ → Previous glyph; Next glyph / Glifo anterior; Glifo siguiente

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L090 · `P090` · {Light} {Regular} {Bold} → Master in view / Máster que ves

- User of another editor, high: It should not stay a note. In Glyphs, clicking a master switches what I edit. Here I can click Bold in the strip, see Bold, move «Stem thickness» and change Regular, because the picker at the right did not move. The label of the strip («Ver en Bold») is only a tooltip.
- Accessibility, high: Needs names, not only a note: «Light, Regular, Bold» twice on one page, both pressed or not, one set edits and the other looks.
- Accessibility, high (on `web:modes/glyph/Strip.tsx:5b0e7c30`): The strip is «Light, Regular, Bold», like the buttons that choose the master to edit. That these only look is said here and nowhere else.
- Accessibility, high (on `mode.glyph.strip`): Second row of «Light, Regular, Bold», without a group name; that it only changes the view is in the tooltip.
- **Answer.** A note is not enough: Bold can be on screen while Regular changes. The plan must move both, or show the difference where the change is made. Until then the strip is a named group that forms a pair with "Master to edit".
- **Decision: recorded for the plan**. Basis: A11 and ED, high severity.


### Labels, messages and behavior

#### L322 · `engine:drawing-lint.ts:e6fa611d` · El contorno {contour} se cruza a sí mismo en {n0},{n02}. → {side, select, top {This curve has no point at its highest place (x {x, number}, y {y, number}). Add one there.} bottom {This curve has no point at its lowest place (x {x, number}, y {y, number}). Add one there.} left {This curve has no point at its leftmost place (x {x, number}, y {y, number}). Add one there.} other {This curve has no point at its rightmost place (x {x, number}, y {y, number}). Add one there.}} / Contour {contour} crosses itself at x {x, number}, y {y, number}. / {side, select, top {A esta curva le falta un nodo en lo más alto (x {x, number}, y {y, number}). Añádelo ahí.} bottom {A esta curva le falta un nodo en lo más bajo (x {x, number}, y {y, number}). Añádelo ahí.} left {A esta curva le falta un nodo en su extremo izquierdo (x {x, number}, y {y, number}). Añádelo ahí.} other {A esta curva le falta un nodo en su extremo derecho (x {x, number}, y {y, number}). Añádelo ahí.}} / El contorno {contour} se cruza a sí mismo en x {x, number}, y {y, number}.

- First-time user, medium: Remarks on the drawing (22 texts; the verdict is for the pattern). «Falta un punto en el extremo horizontal de la curva, en 120,430». I do not know where 120,430 is, nor why it matters. The remarks do not say whether I may ignore them.
- **Answer.** Conceded: coordinates are of use only to whoever measures. They go to the detail and a button takes one there.
- **Decision: amended**. Basis: 1ST.
- **Settled.** The sentence was for a missing extreme point. The row cited is a contour that crosses itself. Messages: `engine.draw.notice.extrema`, `engine.draw.notice.cross`.

#### L323 · `web:lib/drawing.ts:c294cc39` · Dibujas en {name}, el peso maestro más cercano. Los intermedios salen solos. → You are drawing the {master} master. Check the other masters afterwards. / Estás dibujando el máster {master}. Después revisa los demás másteres.

- First-time user, medium: Where the drawing goes (2 texts; the verdict is for the pattern). «Dibujas en Regular, el peso maestro más cercano. Los intermedios salen solos.» I would believe that Bold is done too. «retoque en pausa» is not explained anywhere I have been.
- **Answer.** Conceded: it must say what happens to the other masters, with their names.
- **Decision: amended**. Basis: 1ST; P059.

#### L324 · `web:lib/drawing.ts:7067a409` · «{name}» tiene ahora contorno propio: las perillas de forma ya no la cambian. → “{glyph}” is now your own drawing: only Slant and Overall spacing still change it. Undo / «{glyph}» ya es dibujo tuyo: solo la cambian «Inclinación» y «Espaciado general». Deshacer

- First-time user, medium: Changing how a letter is drawn (11 texts; the verdict is for the pattern). «tiene ahora contorno propio: las perillas de forma ya no la cambian» is honest: it says what I lose. «perillas», «contorno propio», «esqueleto» are not mine. «se quita su contorno» deletes work, and undo is not mentioned.
- Translator, medium: «la» agrees with «letra», «glyph» is masculine: write «ya no le afectan».
- **Answer.** Conceded in the wording; the honesty of today's sentence stays. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: 1ST; P072.

#### L359 · `mode.glyph.base` · Toma su cuerpo de {a} → Base glyph: {glyph} / Glifo base: {glyph}

- User of another editor, medium: «Toma su cuerpo de a» is how the lab says that aacute uses a as a component. It is a link I follow every day and I would not recognise it: «cuerpo» is also type size.
- **Answer.** Conceded: «cuerpo» is type size.
- **Decision: amended**. Basis: ED; term component.

#### L360 · `mode.glyph.hud.weights` · Otros pesos → Other masters / Otros másteres

- User of another editor, medium: «Otros pesos» shows the other masters behind. No proposal renames it, although P059 forbids weights for masters. In Glyphs they are the master layers.
- **Answer.** Conceded: they are masters.
- **Decision: amended**. Basis: ED; P059.

#### L373 · `web:components/DrawnLetters.tsx:783a1116` · Ver «{n}» en el lienzo → See “{n}” on the canvas / Ver «{n}» en el lienzo

- Accessibility, medium: The action of a cell whose name is a letter and a comparison.
- **Answer.** Conceded: the action enters the name of the cell.
- **Decision: amended**. Basis: A11.

#### L375 · `web:components/LetterFields.tsx:8ae7be30` · Cambian en todos los pesos → Adds the same amount in every master / Only in this master / Suma lo mismo en todos los másteres / Solo en este máster

- Also: `web:components/LetterFields.tsx:49af7415`
- Accessibility, medium: Same; and beside the row above, «valen» and «cambian» are easy to confuse by ear.
- Accessibility, medium (on `web:components/LetterFields.tsx:49af7415`): Same.
- **Answer.** Conceded: whether a value belongs to one weight or to all changes the result and must be seen, once, beside the group. The masters are named as masters.
- **Decision: amended**. Basis: A11; P059.
- **Settled.** Each master gets the same amount added; the values are not the same. Messages: `parameters.glyph.metrics.all.note`, `parameters.glyph.metrics.one.note`.

#### L385 · `web:modes/glyph/Tools.tsx:edbbdbb5` · Cuánto aprieta la pluma aquí: 1 es el grosor de las perillas. También se arrastra en el lienzo → 1 = the thickness the parameters give / 1 = el grosor que dan los parámetros

- Accessibility, medium: What the number means is only here, on the wrapper, with «perillas».
- **Answer.** Conceded, with the words of the glossary.
- **Decision: amended**. Basis: A11.

#### L386 · `web:modes/glyph/Tools.tsx:d5876692` · El trazo empieza por el otro lado → The stroke starts at the other end / Reverses the contour: ink becomes a hole / El trazo empieza por el otro extremo / Invierte el sentido del contorno: la tinta pasa a ser hueco

- Also: `web:modes/glyph/Tools.tsx:6c301e9d`
- Accessibility, medium: «Invertir» does two things depending on the drawing; which one is only here.
- Accessibility, medium (on `web:modes/glyph/Tools.tsx:6c301e9d`): Same: with a contour it can turn ink into a hole.
- **Answer.** Conceded: one button does two things, so each case has its own description under the same name (P088).
- **Decision: amended**. Basis: A11; P088.

#### L390 · `mode.glyph.start` · Empezar {x} → Draw the outline; Draw the skeleton; Keep the placeholder / Dibujar el contorno; Dibujar el esqueleto; Conservar la provisional

- Accessibility, medium: «Con trazos» and «Conservar la guía» need their tooltips.
- **Answer.** Conceded: three options that need a tooltip need better labels.
- **Decision: amended**. Basis: A11.

#### L398 · `mode.glyph.canvas.point` · [points, handles and nodes on the canvas, no visible name] → Point {n} of {total}, {kind}, x {x}, y {y} / Nodo {n} de {total}, {kind}, x {x}, y {y}

- Accessibility, medium: Points can be chosen, stepped and moved by keyboard, which is rare and good. But stepping announces nothing: neither which point nor where; X and Y change in fields elsewhere. While a point is chosen Tab stays in the canvas until Escape, and the name does not say it.
- **Answer.** Conceded: points can be moved by keyboard and not heard. The plan must announce the point in hand.
- **Decision: recorded for the plan**. Basis: A11.

#### L399 · `mode.glyph.tool.pluma` · Pluma → Needs a mouse, trackpad or pen / Necesita ratón, panel táctil o lápiz

- Accessibility, medium: Pen, stroke, rectangle and ellipse need a pointer: no key places a point. The tools take focus and a pressed state as if they could be used.
- **Answer.** Conceded. Until a key places a point, the description of the four tools must say so.
- **Decision: recorded for the plan**. Basis: A11.

#### L418 · `web:lib/drawing.ts:23ffd485` · «{name}» queda sin dibujar. → “{glyph}” has no drawing now: you removed its last contour. / “{glyph}” has no drawing now: you removed its last stroke. / «{glyph}» se queda sin dibujo: quitaste su último contorno. / «{glyph}» se queda sin dibujo: quitaste su último trazo.

- Destructive actions, medium: The toast «{name}» queda sin dibujar. comes after the last stroke or contour was deleted. It states the result, not the loss, unlike its sisters.
- **Answer.** Conceded: the message must say the loss, like the others of its kind.
- **Decision: amended**. Basis: DES.
- **Settled.** Two rows: a stroke and a contour. Messages: `glyphEditor.empty.lastContour.toast`, `glyphEditor.empty.lastStroke.toast`.

#### L419 · `web:modes/glyph/Tools.tsx:be78bcf6` · Quitar → Remove the background image. This can’t be undone. / Quitar la imagen de fondo. No se puede deshacer.

- Destructive actions, medium: Action: remove the background sketch. «Quitar», beside «Listo», deletes the image from the browser at once: no toast, no undo («Nada que deshacer»). It looks like «put the tool away». Dropping another image replaces the first in the same silence.
- **Answer.** Conceded: «Quitar» beside «Listo» looks like putting a tool away, and the image goes with no way back. The plan must add undo. The verb stays Remove, with its object, by the rule of P099; the reviewer's bare «Eliminar» would break it.
- **Decision: recorded for the plan**. Basis: DES tried it; P099.

#### L465 · `web:components/DrawingNotes.tsx:a02fcbc6` · Solo en {masters}. → {detail} Only in {masters, list}. / {detail} Solo en {masters, list}.

- Translator, medium: Starts with a space to be glued after a remark; the names are joined by hand.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L466 · `web:components/DrawnLetters.tsx:879c71b9` · y {0} letras más → and {count, plural, one {# more letter} other {# more letters}} / y {count, plural, one {# letra más} other {# letras más}}

- Translator, medium: «y 1 letras más» when exactly one is hidden.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L469 · `web:components/FormStrip.tsx:d9828429` · {label}: letra {0} → Letter {position}: {form} / Letra {position}: {form}

- Translator, medium: Saved label with a translated form or knob name in it.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L503 · `web:components/LetterFields.tsx:c88a90c1` · Punto / {length} puntos → {count, plural, one {Point} other {# points}} / {count, plural, one {Nodo} other {# nodos}}

- Translator, medium: P078.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms. The names in it follow P078.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L566 · `web:lib/drawing.ts:192f02ac` · Sin trazos propios, «{name}» vuelve a las perillas. → With no strokes of its own, “{glyph}” follows the parameters again. / Sin trazos propios, «{glyph}» vuelve a seguir los parámetros.

- Translator, medium: Today `Sin trazos propios, «{name}» vuelve a las perillas`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: one sentence, with «parámetros» and never «perillas».
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L567 · `web:lib/drawing.ts:68f185d6` · «{name}» {why}. / quedaría con un ajuste que el laboratorio no puede dibujar → “{glyph}” has an adjustment the lab cannot draw. / «{glyph}» tiene un ajuste que el laboratorio no puede dibujar.

- Translator, high: «{name}» + {why}. The predicate is chosen elsewhere: a translator sees «quedaría con un ajuste…» with no subject. Default: «“{glyph}” tiene un ajuste que el laboratorio no puede dibujar.» / ““{glyph}” has an adjustment the lab cannot draw.”
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L568 · `web:lib/drawing.ts:3de1ac6a` · se quita su contorno ({letters}, uno por peso) / dibujo / dibujos / se {0} (and 5 more) → {lost, select, outline {“{glyph}” goes back to the parameters. Its outline, drawn in {count, plural, one {# master} other {# masters}}, is removed.} strokes {“{glyph}” goes back to the parameters. {count, plural, one {Its stroke is removed.} other {Its # strokes are removed.}}} other {“{glyph}” goes back to the parameters. {count, plural, one {# moved point is removed.} other {# moved points are removed.}}}} / {lost, select, outline {«{glyph}» vuelve a los parámetros. Se quita su contorno, dibujado en {count, plural, one {# máster} other {# másteres}}.} strokes {«{glyph}» vuelve a los parámetros. {count, plural, one {Se quita su trazo.} other {Se quitan sus # trazos.}}} other {«{glyph}» vuelve a los parámetros. {count, plural, one {Se quita # nodo retocado.} other {Se quitan # nodos retocados.}}}}

- Translator, high: Ten rows; the verb is cut in half: «se » + «quita su trazo» / «quitan sus 3 trazos», with nouns passed as arguments («dibujo», «dibujos»). It then goes in the middle of two other sentences (drawing.ts:160 and drawing.ts:172). Subject after the verb and passive «se» do not exist in English, German or Japanese.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L569 · `web:lib/drawing.ts:7305ab78` · {name}: conservar / {name}: mover nodo / grosor ×{v} / margen izquierdo (and 4 more) → {glyph}: keep the placeholder / {glyph}: move a skeleton point / {glyph}: thickness ×{factor} / {glyph}: left sidebearing / {glyph}: right sidebearing / {glyph}: advance width / {glyph}: conservar la provisional / {glyph}: mover un nodo del esqueleto / {glyph}: grosor ×{factor} / {glyph}: espacio lateral izquierdo / {glyph}: espacio lateral derecho / {glyph}: ancho de avance

- Translator, high: Undo labels built as glyph + «: » + a verb or a noun, and saved. The same margin is «margen izquierdo» here and «margen izq.» in Ritmo, so one history shows both.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The point moved is one of the skeleton, and the message says so. Messages: `glyphEditor.edit.keepPlaceholder`, `glyphEditor.edit.moveSkeletonPoint`, `glyphEditor.edit.thickness`, `glyphEditor.edit.leftSidebearing`, `glyphEditor.edit.rightSidebearing`, `glyphEditor.edit.advanceWidth`.

#### L570 · `web:lib/drawing.ts:72b18e58` · «{name}» tiene contorno propio, igual a como se veía{0}. / con sus trazos → {from, select, strokes {“{glyph}” now has a custom outline, the same as its strokes gave.} other {“{glyph}” now has a custom outline, just as it looked.}} / {from, select, strokes {«{glyph}» tiene ahora contorno propio, igual al que daban sus trazos.} other {«{glyph}» tiene ahora contorno propio, igual a como se veía.}}

- Translator, medium: Built from `«{name}» tiene contorno propio, igual a como se ve` + `con sus trazos`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish; pieces are joined in the order of Spanish.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L571 · `web:lib/drawing.ts:40d06182` · «{name}» tiene trazos propios, sacados de las perillas: {gone}. → “{glyph}” now has strokes of its own, taken from the parameters. What was drawn before was removed. / «{glyph}» tiene ahora trazos propios, sacados de los parámetros. Se quitó lo que tenía dibujado.

- Translator, medium: {gone} is the clause of drawing.ts:145–drawing.ts:147. Say what is lost with the same select, as a second sentence.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L572 · `web:lib/drawing.ts:1856c0a9` · seguir un trazo / dibujar → {glyph}: continue a stroke / {glyph}: draw / {glyph}: seguir un trazo / {glyph}: dibujar

- Translator, medium: «dibujar» without object while its siblings say «dibujar un trazo».
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L573 · `web:lib/drawing.ts:dfbe07ca` · El avance llega hasta {advance}. / Los márgenes llegan hasta {side}. → The advance width goes up to {max}. / Sidebearings go up to {max}. / El ancho de avance llega hasta {max}. / Los espacios laterales llegan hasta {max}.

- Translator, medium: Numbers unformatted here (5000) and with a separator in limits.ts.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L655 · `web:modes/glyph/Canvas.tsx:8e012fd8` · Lienzo de {name}. ↵ elige un punto, Tab pasa al siguiente, las flechas lo mueven. → Canvas, “{glyph}”. ↵ selects a point, Tab goes to the next one, and the arrow keys move it. / Lienzo de «{glyph}». ↵ elige un nodo, Tab pasa al siguiente y las flechas lo mueven.

- Translator, medium: «flechas» are keys here and arrows elsewhere.
- **Answer.** Conceded: the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L656 · `web:modes/glyph/Grades.tsx:08a0c112` · {why}. / Con la piel {skinLabel} este retoque no se ve: / crece del esqueleto. → This retouch does not show under the {skin} skin, because the skin grows from the skeleton. / Este retoque no se ve con la piel {skin}, porque crece del esqueleto.

- Translator, medium: «Con la piel X este retoque no se ve:» + cause + «.»; and «{why}.» adds a full stop to any reason.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L657 · `web:modes/glyph/Grades.tsx:2eb61c67` · Empieza de cero: {0} sobre la guía. / dibuja el esqueleto / dibuja el contorno → {mode, select, skeleton {Start from scratch: draw the skeleton over the placeholder letter.} other {Start from scratch: draw the outline over the placeholder letter.}} / {mode, select, skeleton {Empieza de cero: dibuja el esqueleto sobre la letra provisional.} other {Empieza de cero: dibuja el contorno sobre la letra provisional.}}

- Translator, medium: Built from `Empieza de cero: {0} sobre la guía.` + `dibuja el esqueleto` + `dibuja el contorno`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L658 · `web:modes/glyph/Grades.tsx:c7035c1c` · «{name}» está sin dibujar. La silueta es la guía que dan las perillas. → “{glyph}” is not drawn yet. The gray letter is the placeholder the parameters give. / «{glyph}» está sin dibujar. La letra gris es la letra provisional que dan los parámetros.

- Translator, medium: Today `«{name}» está sin dibujar. La silueta es la guía q`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: the silhouette is the placeholder of the glossary, not a guide.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L659 · `web:modes/glyph/Grades.tsx:3d26f8f5` · Retoque en pausa. / El remate o la serifa cambió los puntos de esta letra; vuelve solo si vuelves a la forma anterior. → &lt;b&gt;Retouch on hold.&lt;/b&gt; The terminal or serif changed, and with it the points of this letter. The retouch comes back by itself if you return to the earlier shape. / &lt;b&gt;Retoque en pausa.&lt;/b&gt; Cambió el terminal o la serifa y, con ese cambio, los nodos de esta letra. El retoque vuelve solo si recuperas la forma anterior.

- Translator, medium: «vuelve solo si vuelves»: «solo» is “by itself” or “only if”: ambiguous since the accent was dropped. A translator will pick “only”.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L660 · `web:modes/glyph/Tools.tsx:9e81c98a` · Empezar {name} → Start drawing “{glyph}” / Empezar a dibujar «{glyph}»

- Translator, medium: «Empezar n» can read as “n begins”.
- **Answer.** The label is that of P087, which names the act: start drawing.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L661 · `web:modes/glyph/Tools.tsx:f4c4ee6e` · punto / puntos → {count, plural, one {# point} other {# points}} / {count, plural, one {# nodo} other {# nodos}}

- Translator, medium: Built from `punto` + `puntos`: the plural is decided in code for two forms only; a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L662 · `web:modes/glyph/Tools.tsx:cc3f57b1` · nodo / nodos → {count, plural, one {Reset # moved point} other {Reset # moved points}} / {count, plural, one {Devolver # nodo a su sitio} other {Devolver # nodos a su sitio}}

- Translator, high: The button says «3 nodos» and deletes them (P080). After P078, «puntos» (Tools.tsx:77) and «nodos» (Tools.tsx:122) become one word for two things: “points” selected and skeleton points moved.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P078, P080.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L663 · `web:modes/glyph/Tools.tsx:6eb93463` · (elige antes una serifa en Remates) → Choose a serif in “{group}” first / Elige antes una serifa en «{group}»

- Translator, medium: Leading space and brackets; the group’s name is typed («Remates», P029).
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P029.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L664 · `web:modes/glyph/Tools.tsx:1200f206` · {0}% → {zoom, percent} / {zoom, percent}

- Translator, medium: One decimal with a point («87.5%»).
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L665 · `web:modes/glyph/Tools.tsx:1507c8ce` · Ver la letra con la piel {label}, como sale en la fuente. Lo que se edita es siempre la letra sin piel → Show the letter with the {skin} skin, as it comes out in the font. You always edit the letter without the skin. / Ver la letra con la piel {skin}, como sale en la fuente. Siempre se edita la letra sin piel.

- Translator, medium: Today `Ver la letra con la piel {label}, como sale en la `: a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** This wording stands over that of the low-severity entries: it says that you always edit the letter without the skin. Messages: `glyphEditor.view.skin.description`.

#### L720 · `engine:drawing-lint.ts:e6fa611d` · El contorno {contour} se cruza a sí mismo en {n0},{n02}. / El contorno {contour} no encierra nada. → Contour {contour} crosses itself at x {x, number}, y {y, number}. / Contour {contour} encloses nothing. / El contorno {contour} se cruza a sí mismo en x {x, number}, y {y, number}. / El contorno {contour} no encierra nada.

- Translator, medium: «en 120,45» reads as a decimal in Spanish: name the axes. The same for every coordinate below. The text of the detail is used as an identity in drawing-lint.ts:181.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L322, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L721 · `engine:drawing-lint.ts:fafdddf9` · Unión casi suave en {n0},{n02}: se quiebra {turn}°. / Falta un punto en el extremo {0} de la curva, en {n0},{n02}. / horizontal / vertical → Almost smooth join at x {x, number}, y {y, number}: it bends by {turn, number}°. / {axis, select, horizontal {A horizontal extreme point is missing at x {x, number}, y {y, number}.} other {A vertical extreme point is missing at x {x, number}, y {y, number}.}} / Unión casi suave en x {x, number}, y {y, number}: se quiebra {turn, number}°. / {axis, select, horizontal {Falta un punto extremo horizontal en x {x, number}, y {y, number}.} other {Falta un punto extremo vertical en x {x, number}, y {y, number}.}}

- Translator, medium: toFixed(1).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L722 · `engine:drawing-lint.ts:e38a7848` · {0} casi {1} hacia {n0},{n02}: se desvía {Math}. / Recta / Manejador / horizontal (and 1 more) → {what, select, line {{axis, select, horizontal {Almost horizontal line near x {x, number}, y {y, number}: off by {offset, number} units.} other {Almost vertical line near x {x, number}, y {y, number}: off by {offset, number} units.}}} other {{axis, select, horizontal {Almost horizontal handle near x {x, number}, y {y, number}: off by {offset, number} units.} other {Almost vertical handle near x {x, number}, y {y, number}: off by {offset, number} units.}}}} / {what, select, line {{axis, select, horizontal {Recta casi horizontal cerca de x {x, number}, y {y, number}: se desvía {offset, number} unidades.} other {Recta casi vertical cerca de x {x, number}, y {y, number}: se desvía {offset, number} unidades.}}} other {{axis, select, horizontal {Manejador casi horizontal cerca de x {x, number}, y {y, number}: se desvía {offset, number} unidades.} other {Manejador casi vertical cerca de x {x, number}, y {y, number}: se desvía {offset, number} unidades.}}}}

- Translator, high: «Recta casi horizontal», «Manejador casi horizontal»: French and German must agree the adjective with each noun, so the four sentences are written out.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** «Recta», the term for a straight segment, and the unit is named. Messages: `engine.draw.notice.axis`.

#### L723 · `engine:drawing-lint.ts:58e847bc` · {what} de {join}; en la {letter} mide {n0}. / y → {kind, select, stem {Stem of {values, list}; in “{letter}” it is {reference, number}.} other {Side of {values, list}; in “{letter}” it is {reference, number}.}} / {kind, select, stem {Asta de {values, list}; en «{letter}» mide {reference, number}.} other {Lado de {values, list}; en «{letter}» mide {reference, number}.}}

- Translator, high: The first word of this sentence («Asta», «Lado») is the key that merges remarks across masters (drawing-lint.ts:184): translation changes which remarks are merged.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L724 · `engine:drawing-lint.ts:6b8bd963` · El extremo recto queda en {n0}; {name} está en {n02}. / La curva llega a {n0}; la {names} llega a {n02}. → {edge, select, baseline {The flat end is at {value, number}; the baseline is at {target, number}.} xHeight {The flat end is at {value, number}; x-height is at {target, number}.} ascender {The flat end is at {value, number}; the ascender is at {target, number}.} other {The flat end is at {value, number}; cap height is at {target, number}.}} / The curve reaches {value, number}; the one in “{letter}” reaches {target, number}. / {edge, select, baseline {El extremo recto queda en {value, number}; la línea base está en {target, number}.} xHeight {El extremo recto queda en {value, number}; la altura de x está en {target, number}.} ascender {El extremo recto queda en {value, number}; las ascendentes llegan a {target, number}.} other {El extremo recto queda en {value, number}; la altura de mayúsculas está en {target, number}.}} / La curva llega a {value, number}; la de «{letter}» llega a {target, number}.

- Translator, high: A bug today, and worse after translation: remarks without a contour are merged by the first word of their text. Both flat ends start with «El», so of two remarks on one letter only one survives. Run: lintContours on an I that misses both lines returns two remarks, lintGlyph returns one, and the cap-height one is lost. In English “The flat end” and “The curve” share “The”, so curves would vanish too. The merge key must be id + kind + edge.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The ascender was missing, and the letter compared is o or O by its case, not by the edge. Messages: `engine.draw.notice.overshoot.flat`, `engine.draw.notice.overshoot.curve`.

#### L725 · `engine:drawing-lint.ts:e0183b0b` · El dibujo va de {n0} a {n02} y la línea de {n03} a {n04}: puede recortarse. → The drawing runs from {bottom, number} to {top, number} and the line from {lineBottom, number} to {lineTop, number}: it may be clipped. / El dibujo va de {bottom, number} a {top, number} y la línea de {lineBottom, number} a {lineTop, number}: puede recortarse.

- Translator, medium: «la línea» is the line of text: note (not a stroke).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L750 · `server:tools.ts:03db43d5` · Brief: {describeChange} / DNA {master}: {describeChange} / Dibujo de {glyph} / Glifo propio {name} (and 7 more) → {op, select, brief {Brief} parameters {Parameters, {master}} drawing {Drawing of “{glyph}”} added {Added glyph “{glyph}”} kerning {Kerning} meta {Font info} other {Skin: {skin}}} / Complete the alphabet: {group} / Remove the skin / OpenType features / {action, select, clear {Remove the adjustments of “{glyph}”} other {Adjustments of “{glyph}”}} / {op, select, brief {Brief} parameters {Parámetros, {master}} drawing {Dibujo de «{glyph}»} added {Glifo añadido «{glyph}»} kerning {Kerning} meta {Información de la fuente} other {Piel: {skin}}} / Completar el alfabeto: {group} / Quitar la piel / Funciones OpenType / {action, select, clear {Quitar los ajustes de «{glyph}»} other {Ajustes de «{glyph}»}}

- Translator, high: Titles of saved proposals in two languages: “DNA bold: stem 96→104”, «Dibujo de a», «Piel: Hueso (seed 4)», “Kerning: 12 pairs auto true”. They become the history message when accepted. Save { op, target, changes: [{ key, from, to }] }: the card already draws the diff, so the title need not repeat it.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** Four saved titles were missing. Messages: `proposals.title.change`, `proposals.title.alphabetCompleted`, `proposals.title.skinRemoved`, `proposals.title.openTypeFeatures`, `proposals.title.glyphAdjusted`.

#### L770 · `server:tools.ts:5b965c9c` · Nothing to complete: every letter asked for is drawn or already in the font. / Dry run, nothing proposed. It would be {length} proposals: {groups}. / {label} ({length}) / {length} proposals, to accept or reject one by one in any order: {proposals}. (and 2 more) → {count, plural, one {# proposal} other {# proposals}}, to accept or reject one by one in any order: {proposals, list}.

- Wording: Text for agents, English only.
- Translator, medium: “1 proposals”; and {label} is the Spanish label of the group («Minúsculas») inside the English line.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L771 · `server:tools.ts:8828f7ca` · Proposal {proposalId} against the font as it is now (rev {rev}). / Lab checks could not run, so nothing is known about this {0}: {1} / proposal / font → Proposal {proposalId} against the font as it is now (rev {rev}).

- Wording: Text for agents, English only.
- Translator, medium: Around this English line come the Spanish sentences of the judge and the checks (f.text, c.title): run_checks answers in two languages. The judge must hand over codes.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L772 · `server:tools.ts:42ebd476` · rev {rev} · {author} · {at} · {message} → rev {rev} · {author} · {at} · {message}

- Wording: Text for agents, English only.
- Translator, medium: {message} is the saved history sentence, Spanish for everything the designer did («n: mover puntos»): an English agent reads Spanish history. With { op, … } saved, list_history prints English and the screen Spanish.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.


## Spacing mode


### Proposals

#### L091 · `P091` · Espaciado → Overall spacing / Espaciado general

- Translator, medium: See P032: the parameter needs a name of its own.
- Type designer (Spanish), medium (on `engine:params.ts:7211ee08`): The hint says «márgenes laterales», the third name of the sidebearing, and that the value multiplies them all is not said.
- Hint: Multiplies every sidebearing; 1 = as they are / Multiplica todos los espacios laterales; 1 = como están
- Place: Spacing &amp; kerning, beside sidebearings and pairs
- **Answer.** The move stands. The parameter needs a name of its own so that it is not the mode's.
- **Decision: amended**. Basis: A11, ED, TR and ES converge (on P032).

#### L092 · `P092` · Espaciado → Spacing sheet / Hoja de espaciado

- Type designer (Spanish), low: «Muestra» is a sample for someone else. The sheet is a proof.
- First-time user, medium: In Spanish «Muestra de espaciado» and «Espaciado» still read as one control. The sheet shows and does nothing; the newcomer looks for the slider.
- Translator, medium: “Proof” has no Spanish entry and becomes «muestra», which is also “sample” (P110). Length: 54 % longer in Spanish.
- Short form: Spacing / Espaciado
- **Answer.** «Muestra» is a sample for somebody else; what is checked by eye is a «prueba». With the qualifier it is told apart from the slider and the mode. By ruling 4 it is a sheet / hoja.
- **Decision: amended**, after ruling 4. Basis: ES; glossary term proof.

#### L093 · `P093` · [kerning handle under each pair: a number or a dot, no visible name] → Kerning pairs / Pares de kerning

- User of another editor, medium (on `mode.rhythm.kern`): (See P093.) The value should be readable at the pair. Glyphs colours kerned gaps (blue negative, yellow positive); here a gap at zero gives no sign that it can be edited.
- Place: A list of pairs in Spacing &amp; kerning
- **Answer.** Accepted by all. The list is also the only accessible way to kern.
- **Decision: accepted as proposed**. Basis: Five accept; A11 tried it by ear.

#### L094 · `P094` · [margin bands of each letter, no visible name] → Left sidebearing of “{glyph}”, {value}; Kerning of “{first}” and “{second}”, {value} / Espacio lateral izquierdo de «{glyph}», {value}; Kerning de «{first}» y «{second}», {value}

- Accessibility, high: Right, and short: the canvas also traps the keyboard, and the line that tells the target is not live. Names for the targets are given here.
- Accessibility, high (on `web:modes/Rhythm.tsx:ad62c6cd`): It is the name of a generic box without role, so many readers skip it; it has instructions instead of a name, and what they promise is a trap: Tab never leaves it. The real targets inside have no name.
- Accessibility, high (on `mode.rhythm.canvas`): Generic element without role; its targets are nameless shapes; the line that says which target is active is an ordinary paragraph; and the keyboard cannot leave.
- Accessibility, high (on `mode.rhythm.canvas`): Keyboard trap (WCAG 2.1.2). From the size slider Tab enters the canvas and never leaves: 40 Tabs, Shift+Tab, and Escape followed by Tab all stay. The panel, the metadata and the status bar are behind it. Only a global shortcut (a mode digit, ⌘K) gets a keyboard user out, and nothing says so.
- Accessibility, high (on `mode.rhythm.readout`): Moving to another target and changing its value is silent: the line «n: margen izquierdo Δ 0…» is an ordinary paragraph. Spacing by ear is impossible even inside the trap.
- Checked in the code: the canvas takes every Tab and moves among its targets.
- **Answer.** Wider than the note says. The canvas also traps Tab, and moving to another target is silent. The plan must let Tab leave, give each target a role and this name, and announce the target and its value.
- **Decision: recorded for the plan**. Basis: Rhythm.tsx:96-100 opened: Tab always calls preventDefault and cycles.

#### L095 · `P095` · Ritmo → (no wording: behavior or note)

- User of another editor, low: Autospacing is a command I look for: FontLab does it with one key or Font &gt; Metrics &gt; Auto Space. Its absence should be named, not only noted.
- **Answer.** Its absence is named: other editors have an automatic spacing command. New feature, not copy.
- **Decision: recorded for the plan**. Basis: ED (FontLab Auto Space); F03.


### Glossary terms

#### L218 · `advance-width` · {'name': 'avance', 'onScreen': 11, 'seenByAgents': 4, 'examples': ['apps/web/src/components/LetterFields.tsx:66', 'apps/web/src/lib/drawing.ts:308', 'packages/engine/src/checks.ts:169']}, {'name': 'ancho y márgenes', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetterFields.tsx:65']} → Advance width: The full horizontal space a glyph takes: the drawing plus the space on its left and right. / Ancho de avance: Lo que ocupa un glifo en la línea: el dibujo más el espacio de cada lado. Marca dónde empieza el siguiente.

- Objections: none.
- Short form: Advance / Avance
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L219 · `sidebearing` · {'name': 'margen', 'onScreen': 12, 'seenByAgents': 4, 'examples': ['apps/web/src/components/LetteringInspector.tsx:174', 'apps/web/src/components/Inspector.tsx:143', 'apps/web/src/components/Inspector.tsx:143']}, {'name': 'márgenes', 'onScreen': 9, 'seenByAgents': 2, 'examples': ['apps/web/src/modes/GlyphsGrid.tsx:70', 'apps/web/src/components/Chrome.tsx:77', 'apps/web/src/components/LetterFields. → Left sidebearing; Right sidebearing: The space between the drawing and the edge of its advance width. It can be negative. / Espacio lateral izquierdo; Espacio lateral derecho: Blanco entre el dibujo y el borde de su ancho de avance. Puede ser negativo.

- First-time user, medium: The English definition uses «advance width». The term itself is opaque in English and clear in Spanish («espacio lateral»).
- User of another editor, medium: Right word in both languages, but one term covers the value and the adjustment. My fields always hold the value. Give the adjustment its own entry.
- Translator, medium: «Se repite siempre» is unclear in Spanish. LSB/RSB have no Spanish partner: the short form must be Izq./Der. with the full name in the hint, not «EI/ED».
- Short form: Left; Right / Izq.; Der.
- **Answer.** The short forms are Left and Right, never LSB. What changes one letter is an adjustment and is written beside the value.
- **Decision: amended**. Basis: ED and TR; P082.

#### L220 · `spacing` · {'name': 'espaciado', 'onScreen': 12, 'seenByAgents': 4, 'examples': ['apps/web/src/modes/Tester.tsx:18', 'packages/engine/src/params.ts:111', 'apps/web/src/modes/Rhythm.tsx:140']} → Overall spacing: Multiplies every sidebearing and the word space. 1 = as they are. / Espaciado general: Multiplica todos los espacios laterales y el espacio entre palabras. 1 = como están.

- Type designer (English), low: The definition gives the activity but not the control, which is a multiplier (0.6 to 1.6) of every sidebearing, word space included.
- First-time user, low: Spanish: «un gris regular». Grey? Nothing here is grey.
- Translator, medium: English: the space itself. Spanish: the act of adjusting it («Ajuste del blanco…»).
- **Answer.** One language defined the space and the other the act. The parameter gets its own name, so that «espaciado» stays the activity.
- **Decision: amended**. Basis: TR and EN; P091.

#### L221 · `spacing-mode` · {'name': 'ritmo', 'onScreen': 25, 'seenByAgents': 8, 'examples': ['apps/web/src/components/Inspector.tsx:13', 'apps/web/src/lib/criadero-fuente.ts:18', 'apps/web/src/lib/store.ts:14']} → Spacing &amp; kerning: Set the space around each letter, then fix the pairs that still look wrong. / Espaciado y kerning: Ajusta el blanco a los lados de cada letra y después los pares que sigan viéndose mal.

- Type designer (Spanish), medium: One bare «Espaciado» would name the mode, a parameter and a proof sheet. The trade names the two steps together, in this order.
- Type designer (English), medium: The English is right and is a chapter title in Glyphs. The pair is not: Spanish names half of what the mode does, so a term would mean different things in the two languages.
- First-time user, medium: The English definition is excellent plain speech. The Spanish one uses «blanco» and «kerning de los pares» with no explanation.
- User of another editor, medium: Spanish must name kerning too (P001).
- Translator, medium: The English name announces kerning, the Spanish one does not: the same tab promises two different things. Length: 89 % longer in English.
- **Answer.** Conceded: the Spanish promised half.
- **Decision: amended**. Basis: Five reviewers converge; P001.

#### L222 · `kerning` · {'name': 'kerning', 'onScreen': 28, 'seenByAgents': 21, 'examples': ['apps/web/src/components/AgentPanel.tsx:35', 'apps/web/src/lib/proposals.ts:168', 'apps/web/src/lib/proposals.ts:167']}, {'name': 'kerner', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['apps/web/src/components/AgentPanel.tsx:18']} → Kerning: Adjusts the space between two particular letters, such as T and o. / Kerning: Corrección del espacio entre dos letras concretas que juntas quedan mal, como A y V.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L223 · `kerning-pair` · {'name': 'pares', 'onScreen': 9, 'seenByAgents': 6, 'examples': ['apps/web/src/components/Chrome.tsx:77', 'apps/web/src/components/Inspector.tsx:241', 'packages/engine/src/checks.ts:135']}, {'name': 'par', 'onScreen': 6, 'seenByAgents': 4, 'examples': ['packages/engine/src/checks.ts:135', 'packages/engine/src/checks.ts:78', 'packages/lettering/src/species/fitness.ts:104']} → Kerning pair: Two letters, in order, that have a kerning value of their own. / Par de kerning: Dos letras seguidas con su propia corrección.

- Type designer (Spanish), low: The «qué no es» talks about groups, not pairs.
- Type designer (English), low: The definition is the one for Kerning; a pair is a thing, not an act.
- First-time user, low: The English definition is that of kerning, repeated.
- Translator, medium: The English definition is that of kerning, not of the pair.
- Short form: Kerning pair / Par
- **Answer.** The definition was that of kerning, repeated.
- **Decision: amended**. Basis: Four reviewers.

#### L224 · `kerning-class` · {'name': 'clases', 'onScreen': 3, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:232', 'packages/engine/src/checks.ts:184', 'apps/web/src/modes/Rhythm.tsx:186']} → Kerning class: Letters with the same edge that share one kerning value, such as A and Á. The two sides of a pair are the first and the second. / Clase de kerning: Letras con el mismo borde que comparten corrección, como A y Á. Los dos lados del par son el primero y el segundo.

- Type designer (Spanish), low: «Grupo» is fine, but the interface also has groups of parameters and Glyphs users distinguish left and right groups. Alone it is too thin. The note «clase es lenguaje de programación» is unfair: it is what the font format says.
- Type designer (English), medium: "Class" is defensible (OpenType, FontLab, FontForge) and avoids the parameter groups. The short forms "Left class, Right class" are a trap: FontLab's left class groups glyphs alike on their RIGHT side, while a Glyphs left group is about the glyph's own LEFT side. RoboFont documents the ambiguity and advises first and second. Spanish says «grupo», the word of the rival tradition: the two languages should say the same thing.
- First-time user, medium: «Class» suggests school; «grupo de kerning» is better. The definition of a class needs kerning first.
- User of another editor, medium: Glyphs and RoboFont say group; FontLab says class. The term forbids mixing the two words and then mixes them across languages. In addition «Left class» depends on the tool: FontLab names it by position in the pair, Glyphs by side of the glyph, so the first letter of a pair belongs to a «left class» in FontLab and to a right group in Glyphs.
- Translator, medium: «grupo» is also a group of parameters, a group of figures and the lock groups. English says class, the button says «Automático por grupos».
- **Answer.** Mixing the two words across languages is the only choice nobody can defend. Sides are first and second, since left and right mean opposite things in two editors. Settled by ruling 8 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 8. Basis: ED and EN on the sides.
- Reason: OpenType, FontLab and FontForge say class; in this interface «grupo» already names the groups of parameters, and left and right mean opposite things in two editors.
- Strongest argument against: Glyphs and RoboFont say group, and that is what most readers who come from another editor will look for.
- To overrule: "Our readers come from Glyphs": kerning group / grupo de kerning in both languages, never «grupo» alone.

#### L225 · `tracking` · {'name': 'tracking', 'onScreen': 2, 'seenByAgents': 2, 'examples': ['apps/web/src/components/LetteringInspector.tsx:110', 'apps/web/src/modes/Tester.tsx:298']} → Tracking: Adds or removes the same space between all the letters of this text. / Tracking: En las pruebas, separa o junta el texto de muestra sin tocar la fuente. En una pieza, separa o junta sus letras y se guarda con ella.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.


### Labels, messages and behavior

#### L357 · `mode.rhythm.readout` · {n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters. → Kerning of “{a}” and “{b}”: {n}, in every master / Kerning de «{a}» y «{b}»: {n}, en todos los másteres

- User of another editor, high: Spacing and kerning here have one value for every master. In my tools both belong to the master («Font Masters hold your drawings, metrics and kerning»). With Regular lit in the picker I would believe that I am kerning Regular. The line for sidebearings says that it affects all masters; the line for a kerning pair does not.
- **Answer.** Conceded: every other editor keeps these values by master, so it must be said where they are edited.
- **Decision: amended**. Basis: ED, high severity.

#### L358 · `mode.rhythm.kern` · [kerning handle under each pair: a number or a dot, no visible name] → {total} (automatic) / {total} ({manual} by hand) / {total} (automático) / {total} ({manual} a mano)

- User of another editor, medium: The number under the pair is the manual part only; the pair's kerning is that plus the automatic value. In every kerning table the number is the kerning. A pair at −40 automatic shows just a dot, as if it had none.
- **Answer.** Conceded: a number called kerning must be the kerning. The plan must show the total and say which part is by hand.
- **Decision: recorded for the plan**. Basis: ED.

#### L643 · `web:modes/Rhythm.tsx:d1b6b9b1` · Par {pair}: kerning manual {valueOf} (total {Math}). Se suma al automático por clases. → Pair {first} · {second}: manual kerning {value}, added to the automatic value ({total} in all). Affects every master. / Par {first} · {second}: kerning manual {value}, que se suma al automático (en total, {total}). Afecta a todos los másteres.

- Translator, medium: Today `Par {pair}: kerning manual {valueOf} (total {Math}`: the number, date or unit is formatted by hand.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The sides of a kerning pair are first and second, never left and right. Messages: `spacing.readout.pair`.

#### L644 · `web:modes/Rhythm.tsx:2f9cc4cf` · {name}: {0} Δ {valueOf} sobre el espaciado paramétrico. Afecta a todos los masters. / margen izquierdo / margen derecho → {side, select, left {“{glyph}”: {delta} on the left sidebearing, on top of what the parameters give. Affects every master.} other {“{glyph}”: {delta} on the right sidebearing, on top of what the parameters give. Affects every master.}} / {side, select, left {«{glyph}»: {delta} en el espacio lateral izquierdo, sobre el que dan los parámetros. Afecta a todos los másteres.} other {«{glyph}»: {delta} en el espacio lateral derecho, sobre el que dan los parámetros. Afecta a todos los másteres.}}

- Translator, high: Side as a spliced noun; in German the adjective declines (linke/linken).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The glyph in quotation marks. Messages: `spacing.readout.sidebearing`.

#### L775 · `engine:spacing/solve.ts:db382060` · {limitPair} (other side) → (no wording: behavior or note)

- Wording: Text for agents, English only.
- Translator, medium: A marker for agents (“other side”) added to a pair of letters: save { pair, side }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L776 · `engine:spacing/solve.ts:3c2655d0` · Spacing · {0} / tabular figures (centring in the cell) / proportional figures (pnum) / figures (and 3 more) → {band, select, tabular {Spacing: tabular figures} proportional {Spacing: proportional figures} figures {Spacing: figures} lower {Spacing: lowercase, {shape}} other {Spacing: capitals, {shape}}} / {band, select, tabular {Espaciado: cifras tabulares} proportional {Espaciado: cifras proporcionales} figures {Espaciado: cifras} lower {Espaciado: minúsculas, {shape}} other {Espaciado: mayúsculas, {shape}}}

- Translator, medium: A saved proposal title, in English, shown on the card of a Spanish interface: today’s live example of what the owner’s rule produces. {shape} is one more word from a table (TITLES).
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** This title stands over the example of L793. Messages: `engine.spacing.group.title`.

#### L777 · `engine:spacing/solve.ts:fa5c37e3` · {char} sits in a fixed cell: its ink moves {sgn} u (lsb {sgn}, rsb {sgn2}; the advance stays) / (balanced white needs {sgn} u; cut back where {limitPair} would come too close) / . White left / right vs the control pair, raw → after: {perMaster}. / {master} {Math} / {Math2} u vs {Math3} u, {pct} / {pct2} → {0} / {1} (and 6 more) → {side, select, cell {“{char}”: the drawing moves {delta, plural, one {{delta, number, ::sign-always} unit} other {{delta, number, ::sign-always} units}} inside its fixed cell. White measured: {measures}.} left {“{char}”, left sidebearing: {delta, plural, one {{delta, number, ::sign-always} unit} other {{delta, number, ::sign-always} units}}. White measured: {measures}.} other {“{char}”, right sidebearing: {delta, plural, one {{delta, number, ::sign-always} unit} other {{delta, number, ::sign-always} units}}. White measured: {measures}.}} / Balancing the white would take {needed, plural, one {{needed, number, ::sign-always} unit} other {{needed, number, ::sign-always} units}}. It moves less so that the pair “{pair}” does not end up too close, even with automatic kerning. / Still too close after the change: {pairs, list, quoted}. / This side follows the other one, which the pair “{pair}” limits. / {side, select, cell {«{char}»: el dibujo se mueve {delta, plural, one {{delta, number, ::sign-always} unidad} other {{delta, number, ::sign-always} unidades}} dentro de su casilla fija. Blanco medido: {measures}.} left {«{char}», espacio lateral izquierdo: {delta, plural, one {{delta, number, ::sign-always} unidad} other {{delta, number, ::sign-always} unidades}}. Blanco medido: {measures}.} other {«{char}», espacio lateral derecho: {delta, plural, one {{delta, number, ::sign-always} unidad} other {{delta, number, ::sign-always} unidades}}. Blanco medido: {measures}.}} / Equilibrar el blanco pediría {needed, plural, one {{needed, number, ::sign-always} unidad} other {{needed, number, ::sign-always} unidades}}. Se mueve menos para que el par «{pair}» no quede demasiado junto, incluso con el kerning automático. / Siguen demasiado juntos tras el cambio: {pairs, list, quoted}. / Este lado sigue al otro, al que limita el par «{pair}».

- Translator, high: Twenty fragments build one saved rationale full of notation (“|a lsb +4 u … -6 % → 1 %, z 2.3, residual”). It is unreadable for a person in either language, and untranslatable. Save the measurements as a table { char, side, delta, perMaster: [{ master, white, target, dev, after }] }; the card shows one sentence and the table; the agent gets the notation. {side} must be a select, not a word.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** Left and right are whole branches, and the two facts it dropped are messages of their own: the move that was cut back and the pairs still too close. Messages: `engine.spacing.side.moved`, `engine.spacing.side.cutBack`, `engine.spacing.side.clashes`, `engine.spacing.side.follows`.

#### L778 · `engine:spacing/solve.ts:316edd9e` · White equilibrium (perceived white at {ppem} ppem, reading distance{0}): each side moved toward {1}, one delta for all masters. / , letter body without ornament / the white its kind gets in professionally spaced fonts (calibration {id}: {follow} sides like their own control n o / H O{0}; other sides the band's control pai / and (and 5 more) → {calibrated, select, yes {Each side moves toward the white its kind of letter has in professionally spaced fonts. One adjustment for all masters.} other {Each side moves toward the white of the control letters. One adjustment for all masters.}} / {calibrated, select, yes {Cada lado se acerca al blanco que tienen las letras de su forma (rectas, redondas, diagonales) en fuentes con espaciado profesional. Un solo valor para todos los másteres.} other {Cada lado se acerca al blanco de las letras de control. Un solo valor para todos los másteres.}}

- Translator, high: Saved English paragraph with nested options (reading distance, calibration id, offsets joined with “ and ”). Save { calibration, ppem, offsets }. «Las letras compuestas siguen a su base: {glyphs, list}.» / “Composites follow their base: {glyphs, list}.” is a key of its own.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** This wording stands over the example of L794. Messages: `engine.spacing.rationale`.

#### L779 · `engine:spacing/solve.ts:9172bc3f` · Control spread (the dead band, below which nothing moves): {ctxs}. / {id} ±{Math} u / Not voting (controls blind or noisier than {0} %): {skipped}. → Differences too small to correct: {spreads, list}. / Not counted, too unreliable: {masters, list}. / Diferencias demasiado pequeñas para corregirlas: {spreads, list}. / No cuentan, por poco fiables: {masters, list}.

- Translator, medium: Saved English; “0.3 %” built by hand.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.


## Glyph overview


### Proposals

#### L096 · `P096` · Añadir glifo → Add glyph… / Añadir glifo…

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L097 · `P097` · {305/305} dibujados → {done} of {total} glyphs ready; {count} glyphs; Coverage of Latin Core: {done} of {total} / {done} de {total} glifos listos; {count} glifos; Cobertura de Latin Core: {done} de {total}

- First-time user, medium: One count that answers «how much is left?» is right. But «dibujados / drawn» counts letters the lab made by itself, while «Completar alfabeto» uses «dibujar» for by hand: 305 of 305 drawn, and then «dibuja al menos una».
- Translator, medium: Three counts without plural forms: «1 glifos», «1 de 1 dibujados». Total comes first in Japanese.
- **Answer.** "Drawn" would count letters that the lab made while the alphabet dialog uses the same word for drawing by hand, and the two texts would contradict each other. Each count needs a plural form.
- **Decision: amended**. Basis: 1ST; Complete.tsx uses «dibujar» for by hand; TR.

#### L098 · `P098` · Completar alfabeto… → (no wording: behavior or note)

- First-time user, medium (on `web:components/Complete.tsx:8e445b33`): The words, beyond the behaviour noted in P098: «dibujar» names two things. The column says «305/305 dibujados», counting automatic letters, and this dialog says «las letras que dibujes… Dibuja al menos una», meaning by hand (Complete.tsx:133, drawnNames). Read together they contradict each other (dialog.complete.png), and I would think my letters were lost.
- **Answer.** Agreed. The plan must disable the entry when nothing is missing, and say so.
- **Decision: recorded for the plan**. Basis: A11 and TR accept.

#### L099 · `P099` · Quitar «{x}» → Move to Trash; Delete forever; Remove; Clear; Delete / Mover a la papelera; Eliminar para siempre; Quitar; Vaciar; Borrar

- Translator, low: Three to three, same boundaries. «Quitar» also takes off a skin: remove.
- Destructive actions, medium: Good families of verbs, missing the distinction that matters: whether there is a way back. Reserve «Eliminar para siempre» for the final one, «Mover a la papelera» for the reversible one, and never use bare «Eliminar» on a button.
- Use: A typeface; a typeface in the Trash; something from a set; a list or a field; points of a drawing. / Una tipografía; una tipografía de la papelera; algo de un conjunto; una lista o un campo; nodos de un dibujo.
- **Answer.** The families of verbs stand. Bare Delete / «Eliminar» on a button does not: it is the word used both for what can be undone and for what cannot.
- **Decision: amended**. Basis: DES; F20.

#### L100 · `P100` · [triangle and number] {N} / Sin comparar → Show only letters with notices / Mostrar solo las letras con aviso

- Accessibility, medium: The names already differ, but as «7 con aviso. Ver solo esas»: the name flips with the pressed state.
- Accessibility, medium (on `web:components/Judge.tsx:7a3d10d8`): «7 con aviso. Ver solo esas» never says seven what, and the name changes together with the pressed state, so the toggle is announced twice over and in opposite senses.
- Accessibility, medium (on `web:components/Judge.tsx:f1c165f1`): Half of a name that flips with the state of a pressed toggle: «Ver todas las letras, pulsado» says the opposite of what is on screen. Keep one constant name.
- Accessibility, medium (on `web:components/Judge.tsx:68c097c9~1`): «esas» has no antecedent for somebody who hears the button alone.
- Accessibility, medium (on `rail.notices`): «7 con aviso. Ver solo esas» flips with its pressed state. See the rows of the inventory.
- **Answer.** One constant name: today's flips with the pressed state and is announced in opposite senses. That the same mark opens three places is for the plan: always filter.
- **Decision: amended**. Basis: A11 on five entries.


### Labels, messages and behavior

#### L383 · `web:modes/GlyphsGrid.tsx:e89c5491` · Las letras tenues son la guía: no salen en la fuente → Placeholders are not in the font / Las letras provisionales no están en la fuente

- Accessibility, medium: That the faint letters are not in the font is said to the eye by grey and to nobody else unless one hears «sin dibujar».
- **Answer.** Conceded: gray cannot be the only sign.
- **Decision: amended**. Basis: A11; WCAG 1.4.1.

#### L388 · `rail.cell` · {glifo} → {character name}, {glyph name} / {nombre del carácter}, {nombre del glifo}

- Accessibility, medium: Names are production names: «uni0394», «periodcentered», «zero.pnum»; the ten «.pnum» have no description at all. The character itself is only drawn.
- **Answer.** Conceded: a production name such as “uni0394” says nothing by ear. The character goes first.
- **Decision: amended**. Basis: A11.

#### L395 · `mode.glyphs.cells` · {glifo} {avance} → (no wording: behavior or note)

- Accessibility, medium: Opening a letter from the grid with Enter, closing the left column with ⌘B while in it, closing the agents panel, and opening the Criadero all leave focus on the page body.
- **Answer.** Conceded. The plan must send focus to what opens, and back to what opened it.
- **Decision: recorded for the plan**. Basis: A11 tried it.

#### L396 · `rail` · Glifos → Skip to canvas / Saltar al lienzo

- Accessibility, high: There are 316 stops in the list of glyphs, before the canvas, in every mode; the grid adds 307 more (702 in the page). No skip link and no arrow keys inside. ⌘B hides the list, but only the tooltip and the help say it.
- **Answer.** Conceded: more than 300 stops before the canvas. The plan must add the link and make the list one stop with arrows inside.
- **Decision: recorded for the plan**. Basis: A11 counted them; WCAG 2.4.1.

#### L397 · `rail.cell` · {glifo} → Open “{glyph}” in the glyph editor / Abrir «{glyph}» en el editor de glifo

- Accessibility, medium: From the list, opening a letter in the editor is a double click; Enter only selects it. The way by keyboard (select, then 3) is not said.
- **Answer.** Conceded: the way by keyboard exists and is not said.
- **Decision: amended**. Basis: A11.

#### L417 · `web:modes/GlyphsGrid.tsx:e7f79268, web:modes/GlyphsGrid.tsx:c4a12d95` · Quitar el glifo {name} / «{name}» ya no está en la fuente. → “{glyph}” is no longer in the typeface, and neither is its drawing. Undo / «{glyph}» ya no está en la tipografía, ni su dibujo. Deshacer

- Destructive actions, medium: Action: remove a glyph that you added. «{X}» ya no está en la fuente. + Deshacer is good, but its drawing and adjustments go too, in every weight, and the text does not say it. Its hand-set kerning pairs are left behind in the table, also unsaid.
- **Answer.** Conceded: the drawing goes too, and it should be said.
- **Decision: amended**. Basis: DES.

#### L621 · `web:modes/GlyphsGrid.tsx:d01085ec` · {names}: conservar / Conservar {length} letras → {count, plural, one {Keep “{glyph}”} other {Keep # letters}} / {count, plural, one {Conservar «{glyph}»} other {Conservar # letras}}

- Translator, medium: Singular «n: conservar», plural «Conservar 3 letras»: two orders for one action. Saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the order of the words is fixed by the code; the plural is made by hand; the message carries its plural forms.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L622 · `web:modes/GlyphsGrid.tsx:b6b786b1` · {name}: dejar sin dibujar → Leave “{glyph}” undrawn / Dejar «{glyph}» sin dibujar

- Translator, medium: Today `{name}: dejar sin dibujar`: the sentence is saved, in the language of the moment.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L623 · `web:modes/GlyphsGrid.tsx:e7f79268` · Quitar el glifo {name} / Quitar «{glyph}» → Remove the glyph “{glyph}” / Quitar el glifo «{glyph}»

- Translator, medium: Built from `Quitar el glifo {name}` + `Quitar «{glyph}»`: the sentence is saved, in the language of the moment; the same message is written more than once.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role. Where it overlaps with entry L417, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L624 · `web:modes/GlyphsGrid.tsx:846f19e0` · {length} glifos en el juego de caracteres → {count, plural, one {# glyph} other {# glyphs}} / {count, plural, one {# glifo} other {# glifos}}

- Translator, medium: Today `{length} glifos en el juego de caracteres`: the plural is decided in code for two forms only.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The count alone, as in names.md; the character set is named beside it. Messages: `glyphs.count.status`.

#### L625 · `web:modes/GlyphsGrid.tsx:fae6a6ed` · avance {Math} · izq {Math2} · der {Math3} / avance {Math} · {Math2} | {Math3} → &lt;b&gt;{glyph}&lt;/b&gt; · advance width {advance} · left {left} · right {right} / &lt;b&gt;{glyph}&lt;/b&gt; · ancho de avance {advance} · izq. {left} · der. {right}

- Translator, medium: «avance 580 · izq 40 · der 38» and «avance 580 · 40 | 38»: two notations of one reading; «izq», «der» without a full stop here and with it elsewhere. On screen: short labels with their own keys (Izq. / Der., L / R).
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The short readout of names.md, with the glyph. Messages: `glyphs.readout`.

## Tester


### Proposals

#### L101 · `P101` · Render → Live preview; Compiled font / Vista en vivo; Fuente compilada

- Type designer (Spanish), high: See live-preview: «Vista rápida» is Quick Look on every Mac in Spanish, that is, opening the file.
- First-time user, medium: Guess. «Compiled font / Fuente compilada»: a programmer's word again. The question I have is «will it look like this when I use it?».
- Translator, medium: “live” is not «rápida». The status sentences built on «Motor» all change.
- Accessibility, medium (on `web:modes/Tester.tsx:7b02d7f7`): Explains the two options on the wrapper, with «SVG», «TTF» and «FontFace»; the options are never described themselves.
- Checked: Apple’s guide for Mac in Spanish is titled «Ver y editar archivos con Vista Rápida del Mac».
- **Answer.** Conceded for Spanish. «Vista Rápida» is Apple's name for the feature that opens a file with the space bar, the opposite of this choice. «Dibujo en vivo» is refused because «dibujo» is what the designer draws by hand.
- **Decision: amended**. Basis: support.apple.com/es-es, opened: «Ver y editar archivos con Vista Rápida del Mac»; TR.

#### L102 · `P102` · Tracking → Tracking / Tracking

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L103 · `P103` · Render → Font shown; Sheet / Fuente que ves; Hoja

- Type designer (English), low: The glossary defines Proof and then the sheets of the tester are called "Sheet", a word found nowhere else. In a studio these are proofs: text, waterfall, paragraphs, interface, spacing. P092 already says "Spacing proof".
- Translator, medium: “Preview with” is a verb or a noun plus a preposition that governs the option; «Ver con» governs «fuente compilada» without article. In Polish the option would need the instrumental. Length: 71 % longer in English.
- Accessibility, medium: «Ver con» and «Preview with» are half phrases as names of a group, and give «Preview with, Live preview».
- Accessibility, medium (on `web:modes/Tester.tsx:b2e402b4`): «Render» is English and does not say that it chooses which font is seen.
- Accessibility, medium (on `mode.tester`): Five sheets and three engines as toggles in two groups, «Sección del tester» and «Render»; «Espaciado» is also a slider, a group and soon the mode.
- **Answer.** "Preview with" is half a phrase and doubles with its option "Live preview". The sheets are proofs, a word the glossary already defines and P092 uses. By ruling 4 what is chosen here is a sheet / hoja.
- **Decision: amended**, after ruling 4. Basis: A11 and TR on the first; EN on the second.

#### L104 · `P104` · Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor → Some letters come from another font: {letters} / Algunas letras son de otra fuente: {letters}

- Type designer (English), medium: One indicator is right, but the merged line also carries "with substitutions" and "the compiled font does not cover this section". A designer judging a letter must know that it comes from another font; if the merge drops that, a fallback glyph gets reviewed as one's own.
- Accessibility, low: The text that is removed is the only live region of the bar: the switch must announce when the font shown is not the chosen one.
- Accessibility, medium (on `web:modes/Tester.tsx:d8865584`): That some letters on screen are not from this font is a warning, and lives in the tooltip of a text.
- Use: One indicator, in the switch, announced. / Un solo indicador, en el conmutador, que se anuncia.
- **Answer.** The merge must not lose the warning: a designer could judge a system letter as their own.
- **Decision: amended**. Basis: EN and A11.

#### L105 · `P105` · A/B → A/B with the snapshot; Take snapshot / A/B con la instantánea; Hacer una instantánea

- First-time user, low: «Compare» is clear. «Snapshot» with a camera still says «save a picture of the screen»: I would look for the file.
- Translator, medium: “Take snapshot” is a command, «Instantánea» a noun.
- Accessibility, medium: «Comparar (A/B)» repairs the mismatch. «Instantánea» stays a noun for a button that saves; the English has the verb.
- Destructive actions, low: «Instantánea» sounds like a safety copy and is weaker: browser only, 20 at most, oldest dropped silently.
- Accessibility, medium (on `web:modes/Tester.tsx:3d80ab07`): The visible label is «A/B» and is not in the name.
- Accessibility, medium (on `mode.tester.compare`): Visible «A/B», name «Comparar con instantánea». «Instantánea» is a noun on a button that saves, and pressing it announces only «A/B con motor».
- Checked in the code: 20 snapshots for each typeface, in the browser.
- Hint: Kept in this browser, the last 20 / Se guarda en este navegador, las 20 últimas
- **Answer.** The label now says which side is which, and keeps "A/B" in the name. "Compare" is left to the comparison point (P128): one verb for the two would confuse the two ways of keeping a moment. The hint states the limit.
- **Decision: amended**. Basis: store.ts:313 opened (20); A11, DES and TR.

#### L106 · `P106` · Recuperar → Go back to the snapshot / Volver a la instantánea

- Type designer (English), low: "Go back to the snapshot" may be read as looking at it. It overwrites the current state.
- Translator, low: The label takes the name after it: «Volver a la instantánea «{name}»».
- **Answer.** "Restore" is kept for the trash, so it cannot serve here. That it replaces the present state goes to the hint, with undo.
- **Decision: accepted as proposed**. Basis: Four accept; P175.

#### L107 · `P107` · Tamaño → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed. The plan must disable each control where it does nothing, with its reason, and correct the caption that prints a wrong number.
- **Decision: recorded for the plan**. Basis: A11 and TR accept; F04.

#### L108 · `P108` · Faltantes → Some letters come from another font: {letters} / Algunas letras son de otra fuente: {letters}

- Objections: none.
- **Answer.** Agreed. Until the substitution is fixed the text must stop promising that no other font is used.
- **Decision: recorded for the plan**. Basis: A11 and TR accept.

#### L109 · `P109` · Tracking → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed. Convert the display to one unit; the stored value stays.
- **Decision: recorded for the plan**. Basis: Owner's constraint on saved data.

#### L110 · `P110` · Escribe para probar… (/nombre inserta un glifo) → Sample text / Texto de muestra

- Type designer (Spanish), low: In this mode one tests; «muestra» suggests a specimen.
- Translator, medium: “presets in one language”: which? The sample texts must follow the languages of the typeface, not the interface.
- Accessibility, low: How to insert a glyph (/nombre) is only in the placeholder: it should be a description.
- **Answer.** The label stands; «texto de prueba» would sit among sheets called «prueba». The ready texts follow the languages of the typeface, not that of the interface.
- **Decision: amended**. Basis: TR; ED and EN accept.

#### L111 · `P111` · Nueva tirada → Other words / Otras palabras

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Four accept.


### Labels, messages and behavior

#### L384 · `web:modes/Tester.tsx:e4844457` · Caracteres sin dibujar: caja punteada u omitidos (nunca con fuente de reserva) → Show characters without a drawing / In the live preview, on: a dashed box stands in for them; off: they are skipped. With the compiled font, the system font fills in. / Mostrar los caracteres sin dibujar / En la vista en vivo, si lo activas, en su lugar sale una caja punteada; si no, se omiten. Con la fuente compilada, los pone la fuente del sistema.

- Accessibility, medium: The box is «Faltantes»; what ticking does is only here, on the wrapper.
- **Answer.** Conceded: the box is named by what ticking it does.
- **Decision: amended**. Basis: A11.
- **Settled.** The row cited is the description, which says what replaces them. Messages: `tester.undrawn.label`, `tester.undrawn.description`.

#### L645 · `web:modes/Tester.tsx:9e77b8d1` · {px} px · {lineHeight} → {px} px · line height {leading, number} / {px} px · interlínea {leading, number}

- Translator, medium: The second number has no name; toFixed(2) prints 1.35 in Spanish.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L646 · `web:modes/Tester.tsx:343e67b5` · Motor: titulares y botones a {tag} {strongLoc}, texto a {loc}. Los caracteres sin dibujar se omiten. → Live preview: headlines and buttons at {axis} {strong}, text at {axis} {body}. Undrawn characters are not shown. / Vista en vivo: titulares y botones en {axis} {strong}, texto en {axis} {body}. Los caracteres sin dibujar no se muestran.

- Translator, medium: Tag for a name.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L647 · `web:modes/Tester.tsx:3b671df0` · Texto de adhesión / sólo con los {length} caracteres dibujados → &lt;b&gt;Text from what is drawn&lt;/b&gt; {count, plural, one {only the one drawn character} other {only the # drawn characters}} / &lt;b&gt;Texto con lo que hay dibujado&lt;/b&gt; {count, plural, one {solo con el carácter dibujado} other {solo con los # caracteres dibujados}}

- Translator, medium: «adhesión» comes from the test word “adhesion”: in Spanish it means glue or support. «sólo» here, «solo» elsewhere.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L648 · `web:modes/Tester.tsx:cd596691` · A · {label} → A · {snapshot} / A · {snapshot}

- Translator, medium: The snapshot’s name is a stored sentence (store.ts:312).
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.


## Variations and Criadero


### Proposals

#### L112 · `P112` · Variaciones → Explore / Explorar

- Type designer (Spanish), low: No name is given. The overlap is real; one vocabulary is the minimum.
- First-time user, high: Two tools for one job, and the merge has no name in either language. As a newcomer I cannot tell why «Variaciones» contains a button «Criadero» that shows more variations, nor what I lose by staying out of it.
- Use: Breeding is inside Explore. / El Criadero está dentro de «Explorar».
- Place: Explore stays a mode; Breeding opens from it and, for a piece, from the bar of the piece
- **Answer.** One vocabulary for both now (P114, P116, P117); merging the tools is product work for the plan. The names follow P006 and P113.
- **Decision: amended**, after ruling 10. Basis: ES; five accept the need.

#### L113 · `P113` · Criadero → Breeding / Criadero

- First-time user, high: Guess. EN «Evolve»: upgrade to a newer version, or something automatic that changes my work. ES «Criadero»: a dog breeder or a fish farm; nothing links it to letters. It really shows nine variants, I pick, and new ones come from my pick. First hour: the best tool for someone who cannot draw stays shut, because its name looks like a joke or a risk. «They will learn it» needs them to click first.
- User of another editor, low: Neither «Evolve» nor «Criadero» is a word I would search for, and nothing in the editors helps. With «Explore» beside it, the two verbs do not say which contains the other.
- Translator, high: Place against verb: 7 rows put an article before the Spanish name («en el Criadero», «del Criadero»); “in the Evolve” is not English. The rest of the vocabulary has one image in Spanish and another in English.
- Subtitle: variants from the ones you pick / variantes a partir de las que eliges
- **Answer.** "Evolve" breaks the sentences that say "in the Criadero" and leaves parents and generations without an image. The newcomer refuses the image itself. Settled by ruling 10 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 10. Basis: TR on seven messages with an article; EN accepts Evolve.
- Reason: Seven messages put the name after an article or a preposition and none can be written with a verb; "parents" and "generation" need the image. The subtitle carries the meaning in both languages.
- Strongest argument against: Accessibility and both type designers preferred "Evolve": it names what happens to the design, while "Breeding" is farm work and needs its subtitle to be understood.
- To overrule: "In English I don't want animals": Evolve, with "starting variants" for parents.

#### L114 · `P114` · Nueva camada ↵ → Set; Generation; Variant; Parents / Camada; Generación; Variante; Padres

- Type designer (Spanish), low: «Variante» for each child is what designers call the styles of a family.
- First-time user, medium: «Variante» is clear. «Camada» is a litter of puppies, «padres» are people, «generation» is fine. Mixed, they make me translate every sentence. Nothing here needs an animal.
- Translator, medium: Spanish has set and round, English one word for both (see glossary).
- Accessibility, medium: «Variante 2» is better than «Cría 2», but nine numbered variants are still equal by ear.
- Accessibility, medium (on `web:modes/Criadero.tsx:04a85191`): The tiles are «Cría 2», «Cría 3»: a number and no difference at all, although the description could say what changed (the plain grid of Variaciones does say it).
- Accessibility, medium (on `web:modes/Criadero.tsx:33951d26`): «Ampliar la 2 junto a su padre»: «la» without a noun.
- Accessibility, medium (on `mode.variations.tile`): «Hamburgefonstiv Apertura 0.36 Cuadratura 0.36…»: the only place that says what changes, and it is excellent, after the sample word repeated in every tile.
- Accessibility, medium (on `panel.criadero.tile`): «Cría 2» … «Cría 9»: no difference by ear, and each read with the same description of mouse gestures.
- Use: Set: those made together. Generation: the round. / Camada: las que nacen juntas. Generación: la vuelta.
- **Answer.** English must separate the set from the round as Spanish does, or "another set of the same generation" cannot be said. Each variant's name also says what changed: "Variant 2: Aperture 0.36".
- **Decision: amended**. Basis: TR and A11; the grid of Variaciones already lists the changes.

#### L115 · `P115` · Otra versión → Shuffle the skin; Shuffle this letter; Shuffle the piece / Cambiar la piel al azar; Cambiar esta letra al azar; Cambiar la pieza al azar

- Type designer (Spanish), medium: «Otra variante» of a skin sounds like adding a style. The act is chance and it replaces.
- Type designer (English), medium: "Randomize" among sliders promises new values. The act keeps every setting and draws the chance part again. For a designer with a tuned skin the wrong word is a deterrent.
- First-time user, low: «Randomize» is clear and a little frightening: does it scramble my design? «Otra variante» does not say that chance decides.
- Translator, medium: Command against noun phrase; and «otra» agrees with variante where the thing redrawn is a skin, a letter, a word. Length: 44 % longer in Spanish.
- Accessibility, low: «Otra variante» for the skin, a letter and a piece: without object they are equal.
- Destructive actions, low: «Otra variante» sounds additive and it replaces: the seed you liked is gone but for undo.
- Accessibility, medium (on `web:components/SkinSection.tsx:ee534476`): The button is «Otra versión»; what changes is only here, with «tirada».
- Hint: keeps your settings / conserva los valores
- Use: In a grid of variants the same act is “Another set at random”. / En una cuadrícula de variantes, lo mismo se llama «Otra camada al azar».
- Place: In the Skin group, in the letter group of a piece, and in the bar of the piece
- **Answer.** «Otra variante» falls for everyone: it sounds as if it adds one, and it replaces. Randomize or Shuffle was open. Settled by ruling 11 (ties.md).
- **Decision: replaced**, by the orchestrator, ruling 11. Basis: Seven objections; DES, TR on «Cambiar al azar».
- Reason: The act keeps every setting and changes only chance; "Randomize" among sliders suggests that the values will move.
- Strongest argument against: "Randomize" is the usual word of such tools, and four of the reviewers wrote it.
- To overrule: "I prefer the usual word": Randomize, with the same hint. The Spanish does not change.

#### L116 · `P116` · Poner {piel} → Apply; Accept / Aplicar; Aceptar

- Destructive actions, low: «Aplicar» for a skin is right if it says what it replaces when one is already on.
- Use: Accept, only for a proposal. / «Aceptar», solo para una propuesta.
- **Answer.** The two verbs stand. When a skin is already on, the button says what goes: "Replace {old} with {new}" / «Cambiar {anterior} por {nueva}».
- **Decision: amended**. Basis: Five accept; DES.

#### L117 · `P117` · Proporciones / Color / Forma / Remates / Ritmo → What may change; What stays fixed / Lo que puede cambiar; Lo que se queda fijo

- Translator, high: A label that ends in a colon and governs its options: «Puede variar: Proporciones» is singular verb, plural option; English “May change” hides it. And the options are identifiers.
- Accessibility, high: The group name is heard once, on entering. Then «Color, pulsado» means the opposite in each tool.
- Accessibility, high (on `web:modes/Criadero.tsx:af4f6e4d`): A group «Fijar» of pressed buttons «H», «a», «m». Each button is read alone as a letter; the sense of «pressed» is the opposite of the same buttons in Variaciones.
- Accessibility, medium (on `web:modes/Variations.tsx:b6c494d7`): The group says the sense of the buttons, but it is read only on entering: afterwards one hears «Color, pulsado».
- Accessibility, high (on `mode.variations.groups`): Toggles «Color», «Forma»… pressed means «may change»; in the Criadero the same names pressed mean «stays fixed».
- Checked in the code: the names of groups are also the ids of saved locks.
- Accessible name: {group} may change; Keep {group} fixed / {group} puede cambiar; Dejar fijo: {group}
- **Answer.** The labels are needed in each button because the group is heard once. They do not cure the opposite meaning of "pressed": the plan must give both tools one sense. The option texts need ids apart from their labels.
- **Decision: amended**. Basis: A11 and TR; criadero-fuente.ts:18 and variations.ts:6 opened.

#### L118 · `P118` · Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras} → Keeping “{char}” fixed also keeps its thickness, serifs, terminals and heights / Al dejar fija la «{char}» también se quedan su grosor, sus serifas y terminales y sus alturas

- First-time user, medium: If I fix one letter and the thickness of everything freezes, I conclude that the tool is broken. A tooltip is not enough; it must be said at the click.
- Place: At the click
- **Answer.** It must be said at the click, not in a tooltip.
- **Decision: recorded for the plan**. Basis: 1ST.

#### L119 · `P119` · Variación → Amount of change; Variant; Light drift / Cuánto cambian; Variante; Giro de la luz

- Type designer (Spanish), low: The finish is «por decidir». The knob turns the light along the word.
- Type designer (English), low: The finish slider was left open: it turns the reflections along the word.
- First-time user, low: «Amount of change» / «Cuánto cambian» are clear. The third use has no name yet.
- Translator, medium: «Cuánto cambian» is a clause with a hidden plural subject; as a slider name it is odd in a sentence.
- Type designer (English), medium (on `group.lt.acabado.variation`): Meaning unclear from the label. Third meaning of variation in the product.
- **Answer.** The open third use is supplied by two reviewers. «Cantidad de cambio» is stiffer and says no more.
- **Decision: amended**. Basis: EN and ES converge.

#### L120 · `P120` · Interpolar → Blend / Mezclar

- Translator, low: Verbs in both; the panel title needs the noun («Mezcla de 1 y 2»).
- **Answer.** The noun for the panel's title is "Blend of {a} and {b}" / «Mezcla de {a} y {b}».
- **Decision: accepted as proposed**. Basis: Four accept.

#### L121 · `P121` · Criadero → the typeface; the piece / la tipografía; la pieza

- Translator, medium: Shared messages need a select, not a spliced noun: la pieza / la tipografía are both feminine, le caractère / la pièce are not. Length: 62 % longer in Spanish.
- Use: A whole sentence for each. / Una frase entera para cada una.
- **Answer.** Right; the shared text needs a choice inside a whole message, not a spliced noun.
- **Decision: amended**. Basis: TR.

#### L122 · `P122` · Criadero → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed. The panel of the typeface must behave as the inspector of the piece does while breeding.
- **Decision: recorded for the plan**. Basis: A11 and TR accept.

#### L123 · `P123` · Proponer → Create a proposal / Crear una propuesta

- Translator, low: Colon doing the work of a sentence.
- Accessibility, medium: The new text is right but would stay on a disabled button until one is picked: then the reason is out of reach.
- Destructive actions, low: Right only when both kinds of proposal are in one place; those of a piece wait in the inspector of the piece.
- Accessibility, medium (on `web:modes/Criadero.tsx:5898c0e1`): Sends to a place «Propuestas» that no landmark has when it is a typeface. And while the button is disabled, its reason cannot be reached.
- Line in view: Nothing changes until you accept it. / Nada cambia hasta que la aceptes.
- **Answer.** The text no longer depends on a place that does not exist yet under that name. While the button is disabled its reason must be in view.
- **Decision: replaced**. Basis: DES; F02.

#### L124 · `P124` · Cría #{n} junto a su padre → {beside, select, typeface {Variant {number} beside the current typeface} piece {Variant {number} beside the current piece} other {Variant {number} beside its parent}} / {beside, select, typeface {Variante {number} junto a la tipografía actual} piece {Variante {number} junto a la pieza actual} other {Variante {number} junto a su padre}}

- Translator, medium: «#{n}» and “beside its parent”: with the current typeface as parent the sentence is false (Criadero.tsx:88).
- Accessibility, medium: Announced as modal, but focus stays behind it. And the visible title «#2 junto a actual» must be the same text.
- Accessibility, medium (on `web:modes/Criadero.tsx:07ff8e57`): The dialog is announced «Cría #2 junto a su padre» and shows «#2 junto a actual»; «#» is read as «almohadilla».
- Accessibility, medium (on `web:modes/Criadero.tsx:f65bc2b7`): The button is «Viendo: #2», a state; the action is only here.
- Accessibility, high (on `dialog.criadero.compare`): Announced as modal, focus never enters and Tab walks the controls behind it. Name «Cría #2 junto a su padre», title «#2 junto a actual»; the button «Viendo: #2» is a state.
- Accessibility, high (on `dialog.criadero.compare`): Declared modal, but focus stays on the page behind and Tab reaches «Color» of the bar underneath: for a reader that hides what is outside a modal, the page goes empty.
- **Answer.** With the current design as parent today's sentence is false, so there are two messages. The visible title and the name must be the same text, without «#».
- **Decision: amended**. Basis: TR and A11.
- **Settled.** A third case was missing: the first generation of a piece stands beside the piece, not beside a typeface. Messages: `breeding.compare.title`.

### Labels, messages and behavior

#### L305 · `engine:breed.ts:0b940a0a` · a litter needs one or two parents → The lab couldn’t use this drawing of “{glyph}” and nothing changed. Undo your last change to the letter and try again. / Something failed inside the lab. Try again; if it happens again, download a copy. / El laboratorio no pudo usar este dibujo de «{glyph}» y no ha cambiado nada. Deshaz el último cambio en la letra e inténtalo de nuevo. / Algo falló dentro del laboratorio. Inténtalo de nuevo; si se repite, descarga una copia.

- Also: `web:lib/judge.ts:9a4b1d1e`
- First-time user, high: Drawing and validation refusals written for agents (79 texts; the verdict is for the pattern). «masters differ in structure, so weights cannot interpolate», «stroke {i} must be exactly one subpath». Correct for an agent. The inventory marks them `both`, and any that reaches a toast is unreadable: I do not know which letter, whether it was saved, or what to do. I verified the route by which server messages reach the screen, not that each of these does.
- First-time user, high (on `web:lib/judge.ts:9a4b1d1e`): Internal server errors (66 texts; the verdict is for the pattern). «Origin not allowed», «body must be {project, author, message}», «rev conflict: you sent rev 4», «no master at the default location», «the worker did not start». Nothing says what happened to my work.
- **Answer.** Conceded: these sentences are for agents and must stay as they are for them. A person gets one sentence that says what was kept and what to do. It must not promise that the work is safe unless the lab knows it.
- **Decision: recorded for the plan**. Basis: 1ST; TR on codes.

#### L315 · `web:lib/criadero.ts:6efb5407` · Esa ya es la pieza actual. → This is already your current design. / Applied. / Proposal created: nothing has changed yet. / Este ya es tu diseño actual. / Aplicada. / Propuesta creada: todavía no ha cambiado nada.

- First-time user, medium: After choosing a variant (3 texts; the verdict is for the pattern). «Esa ya es la pieza actual» while I work on a typeface: what piece? «Acéptala o recházala en Propuestas»: there is no place with that name today.
- **Answer.** Conceded: a typeface is not a piece, and the place is named only once it exists (P123).
- **Decision: amended**. Basis: 1ST; P121, P123.

#### L348 · `web:modes/Criadero.tsx:cdc6f9a2` · Las dos → New set from your picks &lt;kbd&gt;↵&lt;/kbd&gt; / Another set at random, from the same parents / Create a proposal / Side by side / Nueva camada con tus elegidas &lt;kbd&gt;↵&lt;/kbd&gt; / Otra camada al azar, de los mismos padres / Crear una propuesta / Las dos juntas

- First-time user, medium: Choosing a variant (7 buttons). «Aplicar» is clear. «Nueva camada» and «Nueva tirada» side by side: both give me new ones, and only one uses what I picked.
- **Answer.** Conceded: only one of the two uses the choice, and the labels must show it.
- **Decision: amended**. Basis: 1ST; P114, P115.
- **Settled.** The row cited is the view with both variants; the wording was for the buttons of the breeding. Messages: `breeding.breed.action`, `breeding.shuffle.name`, `breeding.propose.action`, `breeding.compare.sideBySide.label`.

#### L350 · `web:modes/Criadero.tsx:f7411fea` · Clic elige · ⇧clic añade un segundo padre · doble clic cría de esta · espacio la amplía junto a su padre → Pick the ones you like and create a new set. Keys: 1 to 9 pick, ⇧ adds a parent, ↵ creates. / Elige las que te gusten y crea una camada nueva. Teclas: del 1 al 9 eligen, ⇧ añade un padre, ↵ crea.

- Also: `web:modes/Criadero.tsx:b77922a3`
- Accessibility, medium: Four mouse gestures and a key, read on each of nine tiles.
- First-time user, medium (on `web:modes/Criadero.tsx:b77922a3`): Three lines of instructions over the grid (mode.criadero.png), with «cruzarlas», «junto a su padre», «las dudosas no salen». The first clause would be enough.
- **Answer.** Conceded: one short instruction, once for the whole group and not on every tile. The first line is the one that serves a newcomer.
- **Decision: amended**. Basis: A11 and 1ST converge.

#### L351 · `web:lib/criadero-fuente.ts:05ee1e68` · genes dormidos → Some changes don’t show with these terminals. / Hay cambios que no se ven con estos terminales.

- First-time user, medium: «genes dormidos»: the metaphor at its worst. No proposal mentions it (checked against P112–P124).
- **Answer.** Conceded: a private metaphor in a message.
- **Decision: amended**. Basis: 1ST.

#### L368 · `web:modes/Criadero.tsx:4f58415a` · Ocultar → Hide this tip / Ocultar esta ayuda

- Accessibility, medium: Icon button named «Ocultar» without object.
- **Answer.** Conceded: a verb without its object.
- **Decision: amended**. Basis: A11.

#### L381 · `web:modes/Criadero.tsx:08210e9f` · Generación 0: la pieza actual y sus crías → {space, select, piece {Generation 0: the current piece and its variants} other {Generation 0: the current typeface and its variants}} / Generation {number}, from generation {previous} / {space, select, piece {Generación 0: la pieza actual y sus variantes} other {Generación 0: la tipografía actual y sus variantes}} / Generación {number}, a partir de la {previous}

- Also: `web:modes/Criadero.tsx:65bba754`, `panel.criadero`
- Accessibility, medium: The button is «G0»; it is read «ge cero» and only the tooltip explains it.
- Accessibility, medium (on `web:modes/Criadero.tsx:65bba754`): Same; «de G{0} {from}» is code said aloud.
- Accessibility, medium (on `panel.criadero`): A mode that takes the page: opening it leaves focus on the body. Its note is a status, which works. «G0», «Atrás» and «Nueva camada ↵» need their tooltips.
- Translator, medium (on `web:modes/Criadero.tsx:65bba754`): «de G1 #3 × #4».
- **Answer.** Conceded: «G0» is code said aloud. The short form may stay on screen with this name. That opening the panel leaves focus behind is for the plan. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: A11.
- **Settled.** In Lettering the first generation is a piece. Messages: `breeding.generation.first.hint`, `breeding.generation.hint`.

#### L382 · `web:modes/Criadero.tsx:8f180c32` · Cambia la pieza por la elegida en un solo paso: «Deshacer» en el aviso, o ⌘Z, la devuelve con esta camada → {space, select, piece {Changes your piece to the variant you picked. You can undo it.} other {Changes your typeface to the variant you picked. You can undo it.}} / {space, select, piece {Cambia tu pieza por la variante elegida. Se puede deshacer.} other {Cambia tu tipografía por la variante elegida. Se puede deshacer.}}

- Accessibility, medium: Said of a typeface it speaks of «la pieza», and tells to look for «Deshacer» in a message that lasts nine seconds.
- **Answer.** Conceded: the sentence speaks of a piece while a typeface is open, and sends to a message that disappears.
- **Decision: amended**. Basis: A11; P121.
- **Settled.** The view serves a typeface and a piece. Messages: `breeding.apply.button.hint`.

#### L424 · `web:modes/Criadero.tsx:b7934c93, web:modes/Criadero.tsx:0d011e18` · Nueva camada / Otra camada de los mismos padres (R) → Create a new set from here? The generations after this one will be discarded. / ¿Crear una camada nueva desde aquí? Se descartarán las generaciones posteriores.

- Destructive actions, medium: Breeding from an earlier generation drops the later ones without a word, and a new random litter clears the chosen parents. Sessions live in memory, the last eight. The designer may lose a branch that took many choices.
- **Answer.** Conceded: branches of choices are lost without a word. The plan must keep them or ask first.
- **Decision: recorded for the plan**. Basis: DES.

#### L557 · `web:lib/criadero-fuente.ts:d1309533` · Fijar una letra también congela el peso, los remates, las serifas y las alturas sobre las que se apoya: la letra los lleva consigo. / Fijar «{label}»: su forma pasa igual a todas las crías, en todos los pesos (su espaciado sigue a la familia). {FREEZES} → Keep “{char}” as it is: its shape passes unchanged to every variant, in every master, and its spacing follows the family. / Keeping “{char}” fixed also keeps its thickness, serifs, terminals and heights. / Dejar «{char}» como está: su forma pasa igual a todas las variantes, en todos los másteres, y su espaciado sigue a la familia. / Al dejar fija la «{char}» también se quedan su grosor, sus serifas y terminales y sus alturas.

- Translator, medium: Two keys; the second is a constant glued into the first.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L558 · `web:lib/criadero-fuente.ts:59af5743` · Refinar: cada rasgo se mueve hasta {menos} diferencias visibles; remates y serifas quietos / Parientes: hasta {media} diferencias visibles; a veces cambia un remate o la serifa / Otra dirección: hasta {mas} diferencias visibles; remates y serifas cambian más a menudo → Refine: each parameter changes by up to {steps} visible steps; serifs and terminals stay. / Relatives: up to {steps} visible steps; now and then a serif or a terminal changes. / New direction: up to {steps} visible steps; serifs and terminals change more often. / Refinar: cada parámetro cambia hasta {steps} pasos visibles; serifas y terminales no cambian. / Parientes: hasta {steps} pasos visibles; a veces cambia una serifa o un terminal. / Otra dirección: hasta {steps} pasos visibles; serifas y terminales cambian más a menudo.

- Translator, medium: «Refinar» is a verb, «Parientes» a noun, «Otra dirección» a phrase: three grammatical roles for one set of options.
- **Answer.** Conceded: three options of one set take one grammatical form.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L559 · `web:lib/criadero-fuente.ts:855153ef` · Fijar {g}: {groupTip} quedan como en la elegida. → {group}: stays fixed. Includes {parameters, list}. / {group}: no cambia. Incluye {parameters, list}.

- Translator, high: «Fijar Remates: terminal, serifas… quedan como en la elegida»: labels lowercased in code (wrong in German: „ausstrich“), plural verb fixed even with one item, and the group name is an identifier.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L560 · `web:lib/criadero-fuente.ts:ffc29e5a` · Cada cría: {name} (palabra y control){0}; las dudosas no salen. / y la palabra en {ends} / wght {wght} / y → {hasMore, select, yes {Each variant shows the word and the control letters in {master}, and the word in {masters, list}. Doubtful ones are left out.} other {Each variant shows the word and the control letters in {master}. Doubtful ones are left out.}} / {hasMore, select, yes {Cada variante muestra la palabra y las letras de control en {master}, y la palabra en {masters, list}. Las dudosas no aparecen.} other {Cada variante muestra la palabra y las letras de control en {master}. Las dudosas no aparecen.}}

- Translator, medium: List joined with « y ».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L561 · `web:lib/criadero-fuente.ts:f915d09d` · Lleva cambios de {asleep} que esta cría no usa (sus remates o serifas no los leen). No se ven en la cría ni van en la propuesta; una cría posterior que cambie d → It carries changes to {parameters, list} that this variant does not use: they do not show and are not in the proposal. A later variant with another terminal or serif may bring them out. / Lleva cambios de {parameters, list} que esta variante no usa: no se ven ni van en la propuesta. Una variante posterior con otro terminal u otra serifa puede activarlos.

- Translator, medium: The parenthesis talks of code («no los leen»).
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L563 · `web:lib/criadero.ts:929dfe2b` · Criadero {steps} / G{generation} {picks} / #{0} → Breeding: {steps} / Criadero: {steps}

- Translator, medium: «Criadero G0 #3 → G1 #4»: the abbreviation G, # and × are data notation; the mode’s name in front is not, and it is saved. Save { op: 'evolve.apply', steps } and say it when shown.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L564 · `web:lib/criadero.ts:45039690` · {label}: aplicada a la pieza. → {action} was applied to the piece. / {action} se aplicó a la pieza.

- Translator, medium: «Criadero G0 #3: aplicada»: a feminine participle after a masculine name; and «la pieza» for a typeface (P121).
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P121.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L565 · `web:lib/criadero.ts:53c63e10` · Propuesta {id} creada. Acéptala o recházala en Propuestas. → Proposal {id} was created. Decide in “{panel}”. / Se creó la propuesta {id}. Decide en «{panel}».

- Translator, medium: «Acéptala o recházala en Propuestas» names a panel now called «Agentes».
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L610 · `web:modes/Criadero.tsx:07ff8e57` · Cría #{n} junto a su padre / #{n} junto a {parentLabel} / Cría / Ampliar la {n} junto a su padre → Variant {n} beside its parent / Variant {n} beside the current typeface / Variante {n} junto a su padre / Variante {n} junto a la tipografía actual

- Translator, medium: «#3 junto a actual», «#3 junto a padre a»: parentLabel.toLowerCase() makes a label into a noun without article. «Ampliar la 3» has no noun.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L611 · `web:modes/Criadero.tsx:89d2eabf` · Viendo: {parentLabel} / Viendo: #{n} → Showing: {what} / Viendo: {what}

- Translator, medium: {what} is «Padre A» or «#3».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L612 · `web:modes/Criadero.tsx:76e7c79b` · casi iguales ×{near} → {count, plural, one {# nearly the same} other {# nearly the same}} / {count, plural, one {# casi igual} other {# casi iguales}}

- Translator, medium: Glued with « · » and «×» to reasons that come from the breed (r.reason).
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L613 · `web:modes/Criadero.tsx:64344ea8` · No se pudo criar esta camada: {error} → Could not make this set of variants. / No se pudo crear esta camada.

- Translator, medium: «criar» works only with the image of the Criadero.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L614 · `web:modes/Criadero.tsx:b728b2e6` · Camada corta, sin relleno: {why}. Prueba otra tirada u otra variación. / no hay más crías → {hasReasons, select, yes {Fewer variants came out: {reasons, list}. Try another set or another amount of change.} other {Fewer variants came out: there are no more different ones. Try another set or another amount of change.}} / {hasReasons, select, yes {Salieron menos variantes: {reasons, list}. Prueba otra camada u otra cantidad de cambio.} other {Salieron menos variantes: no hay más distintas. Prueba otra camada u otra cantidad de cambio.}}

- Translator, medium: Built from `Camada corta, sin relleno: {why}. Prueba otra tira` + `no hay más crías`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish; pieces are joined in the order of Spanish.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L615 · `web:modes/Criadero.tsx:3a4f271c` · {n} elegida: ↵ cría una nueva camada de ella{0}. / , o aplícala a la pieza (se puede deshacer) / , o guárdala como propuesta → {canApply, select, yes {Variant {n} selected. Press ↵ to grow a new set from it, or apply it (you can undo it).} other {Variant {n} selected. Press ↵ to grow a new set from it, or save it as a proposal.}} / {canApply, select, yes {Elegiste la variante {n}. Pulsa ↵ para sacar de ella una camada nueva, o aplícala (se puede deshacer).} other {Elegiste la variante {n}. Pulsa ↵ para sacar de ella una camada nueva, o guárdala como propuesta.}}

- Translator, medium: «#3 elegida»: feminine participle for a number.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L616 · `web:modes/Criadero.tsx:c24bd4ac` · {n} × {n2}: ↵ cruza las dos en una nueva camada. → Variants {a} and {b} selected. Press ↵ to cross them in a new set. / Elegiste las variantes {a} y {b}. Pulsa ↵ para cruzarlas en una camada nueva.

- Translator, medium: Today `{n} × {n2}: ↵ cruza las dos en una nueva camada.`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: one sentence with the names of the variants (P114).
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L617 · `web:modes/Criadero.tsx:fe30da1a` · Elige una sola para guardarla / Sin servidor: no se puede proponer / Solo lectura / Elige una sola para aplicarla → Pick a single variant to create a proposal / You can’t create a proposal while the lab is not connected / Read-only / Pick a single variant to apply it / Elige una sola variante para crear una propuesta / Sin conexión con el laboratorio no se puede crear una propuesta / Solo lectura / Elige una sola variante para aplicarla

- Translator, medium: Whole sentences: the plural mark is a false alarm (the count chooses a reason). «una sola» has no noun.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L618 · `web:modes/Criadero.tsx:f007316c` · Variación / ↵ → Amount of change / New set &lt;kbd&gt;↵&lt;/kbd&gt; / Cuánto cambian / Nueva camada &lt;kbd&gt;↵&lt;/kbd&gt;

- Translator, medium: Label and group name are the same word twice; P119.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements; the same message is written in several places; it becomes one key for each role. The names in it follow P119.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L619 · `web:modes/Criadero.tsx:dab64a67` · Guardada como propuesta → Saved as proposal &lt;b&gt;{id}&lt;/b&gt; / Guardada como propuesta &lt;b&gt;{id}&lt;/b&gt;

- Translator, medium: The id sits in another element; «Guardada» agrees with a variant that is not named.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L620 · `web:modes/Criadero.tsx:06d94594` · AB / Padre A / Padre → {parents, plural, one {Parent} other {Parent {letter}}} / {parents, plural, one {Padre} other {Padre {letter}}}

- Translator, medium: «Padre» and «Padre A» are written twice; the B exists only as the second character of the string 'AB'.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L649 · `web:modes/Variations.tsx:be52121e` · {label}. {0}Z para deshacer. / ⌘ → {action}. {mod}Z to undo. / {action}. {mod}Z para deshacer.

- Translator, medium: ⌘ typed; {label} is a saved label ending in no full stop.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L650 · `web:modes/Variations.tsx:97a20716` · semilla {seed}{0} / · cruce → {crossed, select, yes {Seed {seed}, cross of two} other {Seed {seed}}} / {crossed, select, yes {Semilla {seed}, cruce de dos} other {Semilla {seed}}}

- Translator, medium: «· cruce»: noun, or «cruza»? (homograph family cruce/cross/crossing: also a contour that crosses itself).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L651 · `web:modes/Variations.tsx:340006a7` · 1 elegida. / 2 elegidas. → {count, plural, one {# selected} other {# selected}} / {count, plural, one {# elegida} other {# elegidas}}

- Translator, medium: The count is typed in the text: «1 elegida.», «2 elegidas.».
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L652 · `web:modes/Variations.tsx:91b7626e` · Interpolación 1 → 2 / clic para aplicar un paso → &lt;b&gt;Blend of 1 and 2&lt;/b&gt; Click to apply a step / &lt;b&gt;Mezcla de 1 y 2&lt;/b&gt; Haz clic para aplicar un paso

- Translator, medium: P120. «paso»: step, not pass.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements. The names in it follow P120.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L653 · `web:modes/Variations.tsx:dbe96154` · Aplicar interpolación {Math}% → Apply blend at {ratio, percent} / Aplicar mezcla al {ratio, percent}

- Translator, medium: Intl gives «40 %» with a space in Spanish, “40%” in English; the code writes «40%» always.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L654 · `web:modes/Variations.tsx:a9666630` · {born} Para probar otra versión, cambia la pieza y vuelve a convertirla. → {born} / To try another result, change the piece and convert it again. / {born} / Para probar otro resultado, cambia la pieza y vuelve a convertirla.

- Translator, medium: {born} is the saved description «Tipografía nacida de la pieza…» shown in the interface: see persisted:born.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L679 · `engine:breed-font.ts:1f5b1abe` · G{generation} {picks} ({LEVEL_NAME}) / #{0} / G{generation} {picks} ({LEVEL_LABEL}) / G{generation} {picks} (σ {sigma}) → generation {generation}, {count, plural, one {variant {variants, list}} other {variants {variants, list}}} ({level}) / generación {generation}, {count, plural, one {variante {variants, list}} other {variantes {variants, list}}} ({level})

- Translator, medium: The step of a lineage, written in four breeders. {level} is a translated word (Menos, Media, Más) or «σ 0.4», saved inside a rationale. Save { generation, picks, level | sigma } and format when shown.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** People read this line, so the steps are said in words, the same as in the undo label. G, # and × stay only on the short button. Messages: `breeding.proposal.lineage.step`.

#### L680 · `engine:breed-font.ts:c0b2cee4` · Criadero: generación {generation}, cría #{0} → Breeding: generation {generation}, variant {number} / Criadero: generación {generation}, variante {number}

- Translator, high: The title of a saved proposal, written in four files, with the mode’s name in it. By the owner’s rule it will be English on disk: a Spanish card headed “Evolve: generation 3…” beside a mode called Criadero. Save { code: 'evolve.pick', data: { generation, number } } plus the English text.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L681 · `engine:breed-font.ts:612fb420` · Elegida en el Criadero por selección, sin escribir números: {steps}. / Elegida en el Criadero por selección, sin escribir números: {path}. / Elegida en el Criadero por selección, sin escribir números: {steps}. Solo cambia la CPPN (influencia {cppn}, genoma de {length} pesos); el resto de la pieza que → Picked in “Breeding”, without typing any numbers: {steps}. / Elegida en «Criadero», sin escribir números: {steps}.

- Translator, high: Four copies; «Elegida» agrees with «variante», which is not there. The fourth adds the CPPN sentence: a second key: «Solo cambian las corrientes del crecimiento (influencia {amount, number}); el resto de la pieza queda igual.» / “Only the growth currents change (strength {amount, number}); the rest of the piece stays the same.”
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L682 · `engine:breed-font.ts:18e42bac` · Cambia la familia entera a la vez: lo mismo en cada master, y el peso en proporción a cada uno ({name}: {changed}). / nada → {hasChanges, select, yes {It changes the whole family at once: the same amount in every master, and stem thickness in proportion to each ({master}: {changes}).} other {No parameter of {master} changes.}} / {hasChanges, select, yes {Cambia la familia entera a la vez: lo mismo en cada máster, y el grosor del asta en proporción a cada uno ({master}: {changes}).} other {No cambia ningún parámetro de {master}.}}

- Translator, high: «nada» in the slot makes «Cambia la familia entera… (Regular: nada)», which contradicts itself. {changes} is a list of parameter names with numbers: save it as data.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L683 · `engine:breed-font.ts:70b1e8b6` · Letras fijadas, idénticas a como estaban al fijarlas: {held} (llevan un delta por glifo que deshace el cambio). → Letters kept fixed, exactly as they were: {glyphs, list}. Each has an adjustment that undoes the change. / Letras que se quedan fijas, idénticas a como estaban: {glyphs, list}. Llevan un ajuste propio que deshace el cambio.

- Translator, medium: “held” is one letter or many; «delta por glifo» is a term of the code.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L684 · `engine:breed-font.ts:ac6bfb5c` · Quietos: {still}. → No changes in: {groups, list}. / Sin cambios en: {groups, list}.

- Translator, medium: «Quietos» is masculine plural for a list that holds «Forma» and «Proporciones»; and the items are the group identifiers.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.


## Export mode


### Proposals

#### L125 · `P125` · Revisión → Design checks / Comprobaciones del diseño

- Type designer (Spanish), medium: «Comprobaciones» and «Comprobaciones del archivo» are not a pair: the first contains the second. The English does distinguish them.
- First-time user, medium: Guess. EN «Design checks»: clear. ES bare «Comprobaciones»: of what? The other card is «Comprobaciones del archivo», so I cannot tell which I need.
- User of another editor, medium: English is fine. The Spanish is only «Comprobaciones» beside a card called «Comprobaciones del archivo»: one looks like the parent of the other. In FontLab, FontAudit covers outlines only, so the object must be named.
- Translator, medium: “Design checks” names what, «Comprobaciones» names all of them, including P126’s.
- Accessibility, medium: «Comprobaciones» and «Comprobaciones del archivo» (P126): the first is the beginning of the second. The English pair is distinct.
- User of another editor, medium (on `card.review`): (See P125.) Name the object in Spanish too.
- Accessibility, medium (on `card.review`): Its count is a status and its levels are headings: the best card. But the other titles are loose text, and each line starts with a sign «›».
- **Answer.** Conceded: «Comprobaciones» alone contains «Comprobaciones de los archivos».
- **Decision: amended**. Basis: Five reviewers give the same words.

#### L126 · `P126` · Control de calidad → File checks / Comprobaciones de los archivos

- Translator, medium: “File” singular in Spanish for four files. Length: 136 % longer in Spanish.
- **Answer.** The plural is exact, since each export makes several files. OTS and Font Bakery stay named in the detail.
- **Decision: amended**. Basis: TR; release.ts builds several files.

#### L127 · `P127` · Impide publicar → Blocks export; Worth a look; For your information; OK / Impide exportar; Conviene revisar; Para saber; En orden

- Type designer (Spanish), medium: See severity-scale. Today's phrases are natural Spanish and say what to do. A designer does not commit an «error» by drawing a short descender.
- Type designer (English), low: "Worth a look / For your information / OK": three registers. Keep the tool's level in the detail.
- First-time user, high: English tells me what to do; Spanish becomes «Errores / Advertencias». A missing licence address filed under «Advertencias» sounds like damage, and a missing letter under «Errores» like a crash. Today's «Impide publicar» and «Conviene revisar» are the clearest texts on this screen; the proposal makes Spanish worse than today.
- Translator, medium: See severity-scale: consequence against class. Length: 300 % longer in Spanish.
- Accessibility, low: The heading is heard «7 Conviene revisar»; keep a sentence, not a number glued to a noun.
- Accessibility, medium (on `web:components/Review.tsx:80473df6`): The level of severity as a tooltip of a mark; the heading says it, each line does not.
- **Answer.** The Spanish change is withdrawn: today's phrases say what to do, and «Errores» would accuse a deliberate drawing. Only «publicar» becomes «exportar». The tool's own FAIL and WARN stay in the detail.
- **Decision: replaced**. Basis: 1ST, ES, TR and EN converge.

#### L128 · `P128` · Fijar ahora → Compare from now on; Compare with when you opened it / Comparar desde ahora; Comparar con cuando la abriste

- Type designer (Spanish), medium: «Marcar este punto» in a program full of points will be read as selecting a node.
- First-time user, medium: Guess. EN «Pin current state»: keep it on top. ES «Marcar este punto»: a point of a drawing, and there are points everywhere. It starts the comparison again from now, and does not save. The word most like «save my work» must deny it.
- Translator, medium: “Pin” / «Marcar» and “state” / «punto» differ, and «punto» is a dot. Value after preposition: two whole messages.
- Accessibility, medium: «Marcar este punto» in a program full of points; heard alone it is about drawing.
- First-time user, medium (on `web:components/Judge.tsx:d59568df`): Comparison point (3 buttons). «Fijar ahora»: fix what is broken? pin? save? «Soltar» what? Beside «Desde que la abriste (12:10)» in grey, it is a riddle.
- Accessibility, medium (on `web:components/Judge.tsx:eb99e208`): Explains the reference of every notice on an element the keyboard does not reach.
- Accessibility, medium (on `web:components/Judge.tsx:96a8d160`): The button is «Soltar»: without the tooltip nothing says that it lets go of a comparison.
- Accessibility, medium (on `web:components/Judge.tsx:94c0238a`): The button is «Fijar ahora»; eighteen words of tooltip carry the whole meaning.
- Accessibility, medium (on `card.review.pin`): «Fijar ahora» and «Soltar» do not say what; the whole meaning is in their tooltips.
- **Answer.** «Marcar este punto» in a program full of points reads as choosing a node, and "pin" says neither what nor why. The verb says what the button does. A note adds that it does not save.
- **Decision: replaced**. Basis: A11 and 1ST give the same words; ES and TR on «punto».

#### L129 · `P129` · Revisión → Effects of the changes; Worse; Better / Efecto de los cambios; Peor; Mejor

- Translator, medium: “Worse” adjective, «Empeora» verb.
- **Answer.** The split stands. The headings take one grammar, and "your" leaves for the reason given in P076.
- **Decision: amended**. Basis: TR; five accept the split.

#### L130 · `P130` · Conviene revisar → Go to “{field}” / Ir a «{field}»

- Accessibility, medium: Three or more buttons «Ir al campo» in a list: the textbook repeated link.
- Place: A link in each pending line, to Font info
- **Answer.** Three buttons with the same words cannot be told apart in a list.
- **Decision: amended**. Basis: A11.

#### L131 · `P131` · Fijar ahora → Compared with: when you opened it; Compared with: {time} / Comparado con: cuando la abriste; Comparado con: {time}

- Translator, medium: State against command (Compared / Comparar).
- Place: Where the effects of the changes are shown
- **Answer.** A state, not a command; the command is P128.
- **Decision: amended**. Basis: TR; four accept the place.

#### L132 · `P132` · Release web → Font files; Export fonts / Archivos de fuente; Exportar fuentes

- Destructive actions, medium: Same objection as P005: «Exportar fuentes» on a card that replaces the last set without saying it.
- User of another editor, medium (on `command.release`): Typing «exportar» today returns no command. The rename fixes it.
- Accessibility, medium (on `card.release`): The buttons say their action; the titles of the cards are not headings. Results and progress were not run here.
- Destructive actions, high (on `web:modes/Release.tsx:541d8701, web:modes/Release.tsx:d95e4819, web:modes/Release.tsx:43d9e92d, web:components/CommandPalette.tsx:4542dbf9`): Action: generate the release again. The previous files are deleted before the new ones are made, and no text says so. With a mistake in the features, the build failed and the folder was left empty: a file that answered 200 answered 404 afterwards. After a reload the button says «Generar release», as if there were none, while the old files are on disk. «Si no hay release, se genera antes» also hides that the check replaces one of an older revision.
- Checked in the code: the previous folder is deleted before the new fonts are drawn. A refusal by validation comes earlier and deletes nothing.
- Hint: Replaces the files of {date} / Reemplaza los archivos del {date}
- **Answer.** The names stand. The hint tells the truth of today's code. The plan must build the new set before removing the old one.
- **Decision: amended**. Basis: release.ts:208 opened; DES.

#### L133 · `P133` · Abrir specimen → Open specimen / Abrir espécimen

- Translator, low: «espécimen» with accent; plural especímenes moves it.
- **Answer.** The accent and the plural «especímenes» are noted for the catalog.
- **Decision: accepted as proposed**. Basis: Four accept.

#### L134 · `P134` · Redonda y cursiva → Upright and italic / Redonda y cursiva

- Type designer (Spanish), low: One pair has to win and this one is right, but a Mexican designer says «romana e itálica» and has no bridge.
- First-time user, medium: Guess. «Upright»: a piano or honest. «Redonda»: round letters, and a start called «Redonda» IS round. Only «italic / cursiva» is known, from office programs.
- Hint: En otros programas: romana e itálica
- **Answer.** The pair stands; the hint gives readers in Mexico their words. "Normal" would name the Regular weight.
- **Decision: amended**. Basis: ES; four accept.


### Labels, messages and behavior

#### L318 · `web:components/Judge.tsx:b8f028de` · No se pudo comparar: no sabemos si algo empeoró. → From now on, changes are compared with how it is now, also when you open it again. This doesn’t save anything. / Couldn’t compare: we don’t know if anything got worse. / Desde ahora los cambios se comparan con cómo está en este momento, también cuando vuelvas a abrirla. Esto no guarda nada. / No se pudo comparar: no sabemos si algo empeoró.

- First-time user, medium: Point of comparison for the notices (7 texts; the verdict is for the pattern). «Fijado: los avisos comparan desde ahora» / «Suelto». «Fijado» sounds like saved. «dura lo que esta ventana» is a nice phrase but not an action.
- **Answer.** Conceded: «Fijado» sounds like saved.
- **Decision: amended**. Basis: 1ST; P128.
- **Settled.** The wording was for the button that sets the comparison. The row cited is the failed comparison and keeps its text. Messages: `review.reference.pin.hint`, `review.effects.failed.status`.

#### L319 · `engine:accepted.ts:ba75c50e` · {sentence}, con otro gris que las demás. → {count, plural, one {“{glyph}” looks darker or lighter than the rest.} other {# lowercase letters look darker or lighter than the rest.}} / Some letters look darker than others. / {count, plural, one {«{glyph}» se ve más oscura o más clara que las demás.} other {# minúsculas se ven más oscuras o más claras que las demás.}} / Unas letras se ven más oscuras que otras.

- First-time user, high: The «grey» of the text (14 texts; the verdict is for the pattern). «El gris del texto, desigual», «con otro gris que las demás», «color desigual». Nothing on my screen is grey or has colour. I would look for a colour setting. The sentence that says «queda más oscura que las demás» is the clear one.
- Translator, medium: Built from `{sentence}, con otro gris que las demás.` + `{n} minúsculas, con otro gris que las demás.`: the plural is decided in code for two forms only; the agreement depends on a noun that sits in another row.
- **Answer.** Conceded for the headline. «Gris» is the trade's word for the texture of text and stays in the detail, explained. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: 1ST; EN on typographic color.
- **Settled.** A notice kept this way does not record the direction, so “darker” alone could be false. Messages: `engine.judge.wanted.tone`, `engine.judge.wanted.uneven`.

#### L320 · `engine:accepted.ts:6042a5c9` · {and}, casi con el mismo grosor. → {count, plural, one {{pair, list} are almost the same thickness.} other {# pairs of masters are almost the same thickness.}} / {count, plural, one {“{glyph}” is built differently from one master to another, so the styles in between can’t be made} other {# letters are built differently from one master to another, so the styles in between can’t be made}} / {count, plural, one {{pair, list}, casi con el mismo grosor.} other {# parejas de másteres, casi con el mismo grosor.}} / {count, plural, one {«{glyph}» está hecha de forma distinta en cada máster y no se pueden crear los estilos intermedios} other {# letras están hechas de forma distinta en cada máster y no se pueden crear los estilos intermedios}}

- Also: `engine:checks.ts:46d551da`
- First-time user, high: Weights that stop combining (8 texts; the verdict is for the pattern). «Los pesos dejan de interpolar»: two unknown words, and it is serious. «casi con el mismo grosor» is clear.
- First-time user, high (on `engine:checks.ts:46d551da`): Versions that do not fit together (9 texts; the verdict is for the pattern). «{discrete} cambia(n) la topología», «Masters incompatibles para interpolar», «Distinto número de contornos/segmentos». Every noun is unknown.
- **Answer.** Conceded: it blocks the export and nobody outside the trade would understand it. The names of the masters stay as on screen.
- **Decision: amended**. Basis: 1ST; TR on style names.
- **Settled.** The sentence was for masters built differently. The row cited is about two masters of almost the same thickness. Messages: `engine.judge.wanted.step`, `engine.check.compat.structure.title`.

#### L321 · `engine:judge.ts:4ea62af8` · alturas imposibles → {count, plural, one {# with heights in the wrong order} other {# with heights in the wrong order}} / {change, select, worse {Lowercase letters are as tall as the capitals. Lower x-height.} other {Lowercase letters are lower than the capitals again.}} / {change, select, worse {Letters such as b and d are lower than the capitals. Raise Ascender.} other {Letters such as b and d are no longer lower than the capitals.}} / Lowercase letters are as tall as the capitals ({masters, list}) / Letters such as b and d are lower than the capitals ({masters, list}) / {count, plural, one {# con alturas en un orden imposible} other {# con alturas en un orden imposible}} / {change, select, worse {Las minúsculas son tan altas como las mayúsculas. Baja «Altura de x».} other {Las minúsculas vuelven a ser más bajas que las mayúsculas.}} / {change, select, worse {Letras como la b y la d quedan más bajas que las mayúsculas. Sube «Ascendentes».} other {Letras como la b y la d ya no quedan más bajas que las mayúsculas.}} / Las minúsculas son tan altas como las mayúsculas ({masters, list}) / Letras como la b y la d quedan más bajas que las mayúsculas ({masters, list})

- Also: `engine:checks.ts:c417b9f7`
- First-time user, medium: Heights that no longer fit (7 texts; the verdict is for the pattern). «La altura de x alcanza a las mayúsculas», «Las descendentes suben de la línea». I can guess half. No sentence says which control to move.
- First-time user, medium (on `engine:checks.ts:c417b9f7`): Heights in the wrong order (7 texts; the verdict is for the pattern). «ascender 700 &lt; capHeight 710», «Descendente no negativo». Code in English and maths signs. The advice under it is good.
- **Answer.** Conceded: code names and signs leave; the sentence says which control to move.
- **Decision: amended**. Basis: 1ST; P061.
- **Settled.** The control to move is named where there is one; a variant left out has none. Messages: `engine.judge.leftOut.heights`, `engine.judge.heights.xHeight.message`, `engine.judge.heights.ascender.message`, `engine.check.metrics.xheight.title`, `engine.check.metrics.ascender.title`.

#### L328 · `engine:checks.ts:46c9db4a` · Por dibujar: {length} letras o cifras básicas → {n} characters are missing. You can export, but they won’t be in the font. See which / Faltan {n} caracteres. Puedes exportar, pero no estarán en la fuente. Ver cuáles

- First-time user, medium: Missing characters (13 texts; the verdict is for the pattern). «Cobertura latin-core: 290/351», «alfanuméricos ASCII sin glifo», «Mapeo de caja incompleto», «Completa el set o cambia el charset». The question I have: can I write my language with this?
- **Answer.** Conceded, with the plural form and a way to see which.
- **Decision: amended**. Basis: 1ST; P097.

#### L329 · `engine:checks.ts:afb4b9a1` · Riesgo de recorte en la variable → Some programs may cut off the top or bottom of {n} letters, for example {glyph}. / Algunos programas pueden cortar por arriba o por abajo {n} letras, por ejemplo {glyph}.

- First-time user, high: Letters that may be cut off (8 texts; the verdict is for the pattern). «Riesgo de recorte en la variable», «exceden win/hhea del master por defecto (950/−250)». It is the second line of the first review I open, for 28 letters, and I understand only «riesgo».
- **Answer.** Conceded: the consequence goes first; the names of the font's tables, to the detail.
- **Decision: amended**. Basis: 1ST.

#### L330 · `engine:checks.ts:e10cfb9a` · La variable no se ha comparado con la pantalla → {has, select, letters {{letters, plural, one {Between masters, # letter comes out differently in the variable font} other {Between masters, # letters come out differently in the variable font}}} pairs {{pairs, plural, one {Between masters, # kerning pair comes out differently in the variable font} other {Between masters, # kerning pairs come out differently in the variable font}}} other {Between masters, some letters ({letters}) and kerning pairs ({pairs}) come out differently in the variable font}} / The variable font has not been compared with the screen / {has, select, letters {{letters, plural, one {Entre másteres, # letra no sale en la fuente variable como en pantalla} other {Entre másteres, # letras no salen en la fuente variable como en pantalla}}} pairs {{pairs, plural, one {Entre másteres, # par de kerning no sale en la fuente variable como en pantalla} other {Entre másteres, # pares de kerning no salen en la fuente variable como en pantalla}}} other {Entre másteres, hay letras ({letters}) y pares de kerning ({pairs}) que no salen en la fuente variable como en pantalla}} / La fuente variable no se ha comparado con la pantalla

- First-time user, high: Exported file different from the screen (18 texts; the verdict is for the pattern). «La variable no se ha comparado con la pantalla», «Entre masters, 3 letras no salen en la variable como en pantalla». This matters a lot: what I export is not what I see. The title hides it.
- **Answer.** Conceded: what matters is where the file differs and where it does not.
- **Decision: amended**. Basis: 1ST.
- **Settled.** The sentence was for a difference that was found. The row cited says that nothing has been compared. Messages: `engine.check.compat.path.title`, `engine.check.compat.path.unknown.title`.

#### L331 · `engine:checks.ts:d6a999d8` · Coordenadas no numéricas (NaN/∞) → {count, plural, one {The drawing of “{glyph}” is damaged} other {The drawings of # letters are damaged}} / {state, select, blank {{count, plural, one {“{glyph}” is empty: it won’t be in the font} other {# letters are empty: they won’t be in the font}}} other {{count, plural, one {“{glyph}” is empty: you can’t export until you draw it or remove its drawing} other {# letters are empty: you can’t export until you draw them or remove their drawings}}}} / {count, plural, one {El dibujo de «{glyph}» está dañado} other {Los dibujos de # letras están dañados}} / {state, select, blank {{count, plural, one {«{glyph}» está vacía: no saldrá en la fuente} other {# letras están vacías: no saldrán en la fuente}}} other {{count, plural, one {«{glyph}» está vacía: no puedes exportar hasta que la dibujes o quites su dibujo} other {# letras están vacías: no puedes exportar hasta que las dibujes o quites sus dibujos}}}}

- First-time user, medium: Damaged or empty drawings (15 texts; the verdict is for the pattern). «Coordenadas no numéricas (NaN/∞)», «Un delta o nudge produce geometría inválida; revierte…», «Contornos de área cero». «Sin ningún contorno: a. No saldrán en la fuente» is close to clear.
- **Answer.** Conceded: NaN and "geometry" tell nothing to do.
- **Decision: amended**. Basis: 1ST.
- **Settled.** Two checks, two messages. Messages: `engine.check.geometry.nan.title`, `engine.check.drawing.empty.title`.

#### L332 · `engine:checks.ts:b6eef289` · Márgenes laterales negativos → “{glyph}” reaches into the next letter (negative sidebearing). That is normal in f and j; elsewhere, check that they don’t touch. / «{glyph}» se mete en el espacio de la letra vecina (espacio lateral negativo). En la f y la j es normal; en las demás, mira que no se toquen.

- First-time user, medium: Negative side space (3 texts; the verdict is for the pattern). «Márgenes laterales negativos. Válido en f/j o diagonales, sospechoso en el resto. Ajusta lsb/rsb del glifo en el modo Ritmo.» Can it be ignored? «Suspicious» and codes.
- **Answer.** Conceded, with the term for whoever looks it up.
- **Decision: amended**. Basis: 1ST; P082.

#### L333 · `engine:checks.ts:f4e05941` · Kerning manual con glifos o clases inexistentes → Kerning over {limit, number, percent} of the advance width ({masters, list}) / The space around one of the two letters is usually wrong: correct its sidebearings first, or reduce the pair. / Manual kerning uses glyphs or kerning classes that do not exist / Kerning de más del {limit, number, percent} del ancho de avance ({masters, list}) / Suele fallar el espacio alrededor de una de las dos letras: corrige primero sus espacios laterales, o reduce el par. / Hay kerning manual con glifos o clases de kerning que no existen

- First-time user, medium: Kerning checks (14 texts; the verdict is for the pattern). «Kerning &gt; 40% del avance», «Lados kerneados contra un asta de su caja (H/n)», «Riesgo de overflow en GPOS». I have not touched any of it and I am told it is wrong.
- **Answer.** Conceded: the likely cause serves better than the percentage.
- **Decision: amended**. Basis: 1ST.
- **Settled.** The sentence was for pairs that are too large. The row cited is about glyphs or kerning classes that do not exist. Messages: `engine.check.kerning.max.title`, `engine.check.kerning.max.fix`, `engine.check.kerning.unknown.title`.

#### L334 · `engine:checks.ts:3711d8a8` · Apertura cerrada ({name}) → c, e, a and s close up at small sizes. Raise Aperture. / c, e, a y s se cierran en tamaños pequeños. Sube «Apertura».

- First-time user, medium: Small openings (7 texts; the verdict is for the pattern). «Apertura cerrada», «Contraforma/asta: 0.8 (&lt; 1.0)», «{n} contornos y {m} tramos». «c, e, a, s se cierran en tamaños pequeños» is the good sentence, hidden after a code word.
- **Answer.** Conceded: the last line of today's text is the good one and goes first.
- **Decision: amended**. Basis: 1ST.

#### L335 · `engine:checks.ts:3deabd70` · Retoques en pausa: {list} → Your retouches to “{glyph}” are kept, but don’t show because the letter changed underneath. They come back if you undo {parameter}. / Tus retoques de «{glyph}» se conservan, pero no se ven porque la letra cambió por debajo. Vuelven si deshaces {parameter}.

- First-time user, medium: Paused retouches (6 texts; the verdict is for the pattern). «Retoques en pausa»: my work is on hold? «No se ha borrado nada» is what I need and it comes last.
- **Answer.** Conceded: that nothing was deleted goes first.
- **Decision: amended**. Basis: 1ST.

#### L336 · `engine:checks.ts:27d910d9` · Letras sin piel: {length} → This skin doesn’t work on “{glyph}”: too much detail. It is exported without the skin. / Esta piel no funciona en «{glyph}»: tiene demasiado detalle. Se exporta sin piel.

- First-time user, medium: Letters a skin cannot dress (18 texts; the verdict is for the pattern). «más de {edges} tramos de contorno», «un esqueleto demasiado largo para el hueso» sounds like a joke. «Salen como están dibujadas» is the useful part. «una fuente por peso, sin eje variable» means nothing to me.
- **Answer.** Conceded: the limits are internal; what one needs is which letters stay out and what will come out.
- **Decision: amended**. Basis: 1ST.

#### L340 · `server:release.ts:e8be64ef` · Release bloqueado: faltan {length} letras por dibujar ({owed}{0}) → {count, plural, =0 {You can’t export yet: no letter is drawn. Draw at least one.} one {You can’t export yet: # letter is missing ({glyphs, list, quoted}). Draw it or use “Complete the alphabet”.} other {You can’t export yet: # letters are missing ({glyphs, list, quoted}). Draw them or use “Complete the alphabet”.}} / You can’t export yet: a master of the upright is slanted, so its files would be named like the italic’s. Set its “Slant” to 0. / {count, plural, =0 {Todavía no puedes exportar: no hay ninguna letra dibujada. Dibuja al menos una.} one {Todavía no puedes exportar: falta # letra ({glyphs, list, quoted}). Dibújala o usa «Completar el alfabeto».} other {Todavía no puedes exportar: faltan # letras ({glyphs, list, quoted}). Dibújalas o usa «Completar el alfabeto».}} / Todavía no puedes exportar: un máster de la redonda está inclinado, y sus archivos se llamarían como los de la cursiva. Pon su «Inclinación» a 0.

- First-time user, high: Export blocked (12 texts; the verdict is for the pattern). «Release bloqueado: la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos.» I came to download my font. «release», «redonda», «master» and an internal «ital_axis» stand between me and it.
- **Answer.** Conceded: «Release bloqueado» leaves with the noun, and the cause names what to do.
- **Decision: amended**. Basis: 1ST; P005, P178.
- **Settled.** “You can’t export yet” / «Todavía no puedes exportar» opens every reason that blocks the export (L736 to L738). Messages: `export.blocked.lettersMissing.error`, `export.blocked.uprightSlanted.error`.

#### L341 · `web:modes/Release.tsx:da88ee63` · A esta cursiva le falta su redonda. Publícalas juntas y el fallo desaparece. → {hasUrl, select, yes {License: {license}} other {License: {license}. Its URL is missing.}} / {hasDesigner, select, yes {Designer: {designer}} other {Designer: missing}} / {field, select, name {Name it in “{panel}”.} license {Choose a license and add its URL in “{panel}”. You can export without it.} vendor {Enter your Vendor ID, four characters, in “{panel}”.} version {Write the version as 1.000 in “{panel}”.} other {Add the designer in “{panel}”. You can export without it, but your name won’t be in the file.}} / This italic was exported without its upright. Pair them and export them together, and this problem goes away. / {hasUrl, select, yes {Licencia: {license}} other {Licencia: {license}. Falta su URL.}} / {hasDesigner, select, yes {Autoría: {designer}} other {Autoría: falta}} / {field, select, name {Ponle nombre en «{panel}».} license {Elige una licencia y pon su URL en «{panel}». Puedes exportar sin ella.} vendor {Pon tu código de la fundición (Vendor ID), cuatro caracteres, en «{panel}».} version {Escribe la versión con el formato 1.000 en «{panel}».} other {Pon la autoría en «{panel}». Puedes exportar sin ella, pero tu nombre no estará en el archivo.}} / Esta cursiva se exportó sin su redonda. Emparéjalas y expórtalas juntas, y el problema desaparece.

- Also: `web:components/Review.tsx:ffb4822d`
- First-time user, medium: What to do after a failed file check (11 texts; the verdict is for the pattern). Good intent: each says where to go. But «Familia y metadatos» is a closed group in another panel, «space y nbspace (mismo avance)», «pide al Espaciador una pasada de kerning» need the whole vocabulary.
- First-time user, medium (on `web:components/Review.tsx:ffb4822d`): List of facts before exporting (23 texts; the verdict is for the pattern). «Vendor ID: NONE», «Diseño: sin autor», «Licencia: All rights reserved (falta URL)» are listed as pending beside real faults. May I export without them? Nothing says so.
- **Answer.** Conceded: one thing to do per line, with a link to the field, and a clear word on whether one can export without it.
- **Decision: amended**. Basis: 1ST; P130, P127.
- **Settled.** The sentences were for the license and the designer. The first row cited is about an italic exported alone. Messages: `engine.check.license.title`, `engine.check.designer.title`, `engine.check.fontInfo.fix`, `export.fileChecks.fix.italicAlone`.

#### L346 · `web:modes/Release.tsx:1abc12f5` · Pedir arreglo al agente → Export fonts / Check the files / Copy the CSS for a website / Ask an agent to fix it / Exportar fuentes / Comprobar los archivos / Copiar el CSS para una web / Pedir a un agente que lo arregle

- First-time user, high: Export screen buttons (6 buttons). I want «download my font» and no button says it. «QA» and «release» are office slang; two white buttons of equal weight, and I do not know which goes first.
- **Answer.** Conceded: every button says what one gets.
- **Decision: amended**. Basis: 1ST; P126, P132.

#### L352 · `web:modes/Release.tsx:43d9e92d` · OTS (el sanitizador que usan Chrome y Firefox) y Font Bakery (perfil universal) sobre los TTF del release. Si no hay release, se genera antes. → Files to install (TTF), files for websites (WOFF2) and a specimen. Each export deletes the previous files before making the new ones. / Checks that the files work in browsers and in font programs, with OTS and Font Bakery. If the current design is not exported yet, it exports it first, and that replaces the previous files. / Archivos para instalar (TTF), archivos para webs (WOFF2) y un espécimen. Cada exportación borra los archivos anteriores antes de crear los nuevos. / Comprueba que los archivos funcionan en navegadores y programas, con OTS y Font Bakery. Si el diseño actual aún no está exportado, lo exporta antes, y eso reemplaza los archivos anteriores.

- First-time user, high: The two cards I need to get my font say «OTS (el sanitizador que usan Chrome y Firefox) y Font Bakery (perfil universal) sobre los TTF del release» and «Variable WOFF2, estáticos TTF/WOFF2 por instancia, subconjuntos, fonts.css con fallback métrico y un specimen» (mode.release.png). I cannot tell which file to install on my computer.
- **Answer.** Conceded: the use first, the format after.
- **Decision: amended**. Basis: 1ST.
- **Settled.** Two rows; each says also what is replaced or deleted. Messages: `export.fonts.description`, `export.fileChecks.description`.

#### L362 · `web:components/Judge.tsx:7fb4a166` · Con aviso: {says} → {glyph}, with a notice / {glyph}, con aviso

- Accessibility, medium: The mark sits before the letter in the button, so the list reads «Con aviso: La E y la F se parecen más a 16 px en Regular. E»: fifteen words before knowing which letter it is.
- Translator, medium: {says} is a whole judge sentence: needs its code, not its text.
- **Answer.** Right: the letter goes first in the name and the notices follow as its description. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: A11.

#### L363 · `web:components/Judge.tsx:65753d8a` · Comparando con la fuente de ahora → Comparing with the typeface as it is now… / Comparando con la tipografía como está ahora…

- Accessibility, medium: It names a busy generic box, not a live region, so the wait is silent.
- **Answer.** Conceded: a wait that is not announced is a silent one. The text goes into a status region.
- **Decision: recorded for the plan**. Basis: A11.
- **Settled.** For a proposal the comparison is with the typeface as it is now, not as it was. Messages: `review.effects.comparing.status`.

#### L374 · `web:components/Judge.tsx:a503bb18` · No se pudo comparar con cómo estaba: no sabemos si algo empeoró. Clic para reintentar → Couldn’t compare. Try again / No se pudo comparar. Reintentar

- Accessibility, medium: «Sin comparar» is a state used as a button name; that it retries is only here, and speaks of a click.
- **Answer.** Conceded: a state cannot be the name of the button that retries.
- **Decision: amended**. Basis: A11.

#### L378 · `web:components/Review.tsx:e07a6880` · Abrir «{n}» → Go to “{glyph}” / Ir a «{glyph}»

- Accessibility, medium: The chip is a letter; the action is only here.
- **Answer.** Conceded: the chip needs its verb.
- **Decision: amended**. Basis: A11.
- **Settled.** “Go to” / «Ir a», the verb of names.md for every notice that leads to a letter or a field. Messages: `review.goToGlyph.action`.

#### L391 · `card.review.want` · Lo quiero así → Keep it this way: {notice} / Lo quiero así: {notice}

- Accessibility, medium: One «Lo quiero así» per notice.
- **Answer.** Conceded: one identical button for each notice.
- **Decision: amended**. Basis: A11.

#### L423 · `web:modes/Release.tsx:541d8701, web:modes/Release.tsx:d95e4819` · Regenerar / Generar release → The export is taking longer than usual and may still be running in the lab. The previous files are gone. / La exportación tarda más de lo normal y puede que siga en marcha en el laboratorio. Los archivos anteriores ya no están.

- Destructive actions, medium: A slow export tells half the truth: «El servidor no respondió en 180 s». By code, the page gives up at 180 s while the server keeps working for up to 600 s; meanwhile other exports wait behind it, deleting the typeface is refused, and the previous files are already gone. The text suggests that it is over and nothing happened.
- **Answer.** Conceded: the page gives up at 180 s and the server goes on for up to 600. The plan must ask the server for the state.
- **Decision: recorded for the plan**. Basis: api.ts:171 and ir.ts:10 opened.
- **Settled.** This message has no row in the inventory: today a slow export shows the general message of a call that took too long (app.error.timeout). The rows cited are the button “Export fonts”. It is among the new messages in decisions/settled.md.

#### L498 · `web:components/Judge.tsx:5b4fc4b5` · Deja de avisar{0}. Queda en Release, por si cambias de idea; vuelve solo si empeora / de {length} casos a la vez, no solo de esta letra → {count, plural, =1 {Stops this notice.} other {Stops the notice for all # cases, not only this letter.}} It stays listed in Export in case you change your mind, and comes back if things get worse. / {count, plural, =1 {Deja de avisar.} other {Deja de avisar de los # casos, no solo de esta letra.}} Queda anotado en Exportar por si cambias de idea, y el aviso vuelve si la cosa empeora.

- Translator, medium: «Deja de avisar» can be an order to the reader or what the button does: ambiguous without context, note needed. The mode’s name is typed in the sentence (P005).
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. The names in it follow P005.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L499 · `web:components/Judge.tsx:eb99e208` · Los avisos comparan la fuente con cómo estaba entonces. {sayReference} → Notices compare the typeface with how it was then. / Los avisos comparan la tipografía con cómo estaba entonces.

- Translator, medium: «entonces» points to the sentence glued after it (judge.ts:203/judge.ts:203): put the date inside, «con cómo estaba {when}».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L500 · `web:components/Judge.tsx:b4e404ee` · {text}{since} Ver en {0} / Release / la propuesta / {length} avisos de la familia. Ver en {0} → {place, select, export {{count, plural, one {# notice about the family. See it in Export.} other {# notices about the family. See them in Export.}}} other {{count, plural, one {# notice about the family. See it in the proposal.} other {# notices about the family. See them in the proposal.}}}} / {place, select, export {{count, plural, one {# aviso de la familia. Ver en Exportar.} other {# avisos de la familia. Ver en Exportar.}}} other {{count, plural, one {# aviso de la familia. Ver en la propuesta.} other {# avisos de la familia. Ver en la propuesta.}}}}

- Translator, medium: «1 avisos de la familia». A mode name (no article) and «la propuesta» (article) share one slot. The tooltip (Judge.tsx:100) glues a judge sentence and a date: three keys, one after another.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L501 · `web:components/Judge.tsx:52feb7ad` · {0} {1}.{since} {2} / Una letra empeoró / {n} letras empeoraron / con los cambios (and 3 more) → {about, select, work {{count, plural, one {Your changes made one letter worse.} other {Your changes made # letters worse.}}} other {{count, plural, one {The proposal makes one letter worse.} other {The proposal makes # letters worse.}}}} / {about, select, work {{count, plural, one {Una letra empeoró con tus cambios.} other {# letras empeoraron con tus cambios.}}} other {{count, plural, one {Una letra empeora con la propuesta.} other {# letras empeoran con la propuesta.}}}}

- Translator, high: Seven rows in one tooltip, 2 × 2 × 2 combinations fixed by the code; the past tense is wrong for a proposal that has not happened. The date (sayReference) and the action («Ver solo esas») are keys of their own.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L502 · `web:components/Judge.tsx:7a3d10d8` · {n} con aviso. {0} / Ver todas las letras / Ver solo esas → Show only letters with notices, {count} / Mostrar solo las letras con aviso, {count}

- Translator, medium: «1 con aviso. Ver solo esas». And a toggle with aria-pressed must keep one name: use «Solo letras con aviso ({count})».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** A button with a pressed state keeps one name, as P100 says. Messages: `glyphs.notices.filter.name`.

#### L516 · `web:components/Review.tsx:ffb4822d` · en «Familia y metadatos», en el inspector. / Ponle nombre {inPanel} / Elige licencia y pon su URL {inPanel} / Cuatro letras que te identifican como autor, {inPanel} (and 2 more) → {field, select, name {Name it in “{panel}”.} license {Choose a license and add its URL in “{panel}”.} vendor {Enter your Vendor ID, four characters, in “{panel}”.} version {Write the version as 1.000 in “{panel}”.} other {Add the designer in “{panel}”.}} / {field, select, name {Ponle nombre en «{panel}».} license {Elige una licencia y pon su URL en «{panel}».} vendor {Pon tu código de la fundición (Vendor ID), cuatro caracteres, en «{panel}».} version {Escribe la versión con el formato 1.000 en «{panel}».} other {Pon la autoría en «{panel}».}}

- Translator, high: One clause ends five sentences, full stop included, and spells out the name of a panel that P051/P052 move. Write five sentences and take {panel} from the panel’s own key; or a button «Ir al campo» (P130) and no place at all.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message. The names in it follow P051, P052, P130. Where it overlaps with entry L341, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L517 · `web:components/Review.tsx:ac7372af` · Letras: {inked} de {length}. Sale lo que hay dibujado o conservado → Letters: {inked} of {total}. What is drawn or kept is exported. / Letras: {inked} de {total}. Sale lo que está dibujado o conservado.

- Translator, medium: Today `Letras: {inked} de {length}. Sale lo que hay dibuj`: the agreement depends on a noun that sits in another row; pieces are joined in the order of Spanish.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L518 · `web:components/Review.tsx:4d051b47` · Glifos: {length} de {total} del juego «{charset}» → Glyphs: {count} of {total} in the “{charset}” set / Glifos: {count} de {total} del juego «{charset}»

- Translator, medium: {charset} prints an id (latin-core): show its name.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L519 · `web:components/Review.tsx:85c77fc7` · Familia: {family} / sin nombre → {hasName, select, yes {Family: {family}} other {The family has no name}} / {hasName, select, yes {Familia: {family}} other {La familia no tiene nombre}}

- Translator, medium: Placeholder words in a value slot.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L520 · `web:components/Review.tsx:743aa3b1` · Licencia: {license}{0} / (falta URL) → {hasUrl, select, yes {License: {license}} other {License: {license}. Its URL is missing.}} / {hasUrl, select, yes {Licencia: {license}} other {Licencia: {license}. Falta su URL.}}

- Translator, medium: {license} can be the stored default «All rights reserved», which the code compares: show a translation, keep the data.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L521 · `web:components/Review.tsx:b63058dd` · Vendor ID: {vendor} → Vendor ID: {code} / Código de la fundición (Vendor ID): {code}

- Translator, medium: The default NONE prints as a word: it reads as English inside a Spanish line, and in English it reads “none”. Say «sin definir» / “not set”.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L522 · `web:components/Review.tsx:88ab07aa` · Piel {skinLabel}: viste todas las letras → The {skin} skin covers every letter / La piel {skin} viste todas las letras

- Translator, medium: «Piel X: viste» lets the colon do the work of the subject.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L523 · `web:components/Review.tsx:b1f26cd5` · Diseño: {designer} / sin autor → {hasDesigner, select, yes {Designer: {designer}} other {Designer: missing}} / {hasDesigner, select, yes {Autoría: {designer}} other {Autoría: falta}}

- Translator, medium: «Diseño: sin autor» (P055).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message. The names in it follow P055.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L524 · `web:components/Review.tsx:7bbf271d` · y {0} más → and {count} more / y {count} más

- Translator, medium: Without a noun (letters, cases, pieces); one of the chains is a list and its join belongs to Intl.ListFormat, with this as last item.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L525 · `web:components/Review.tsx:34279e69` · Ver los {length} → Show all {count} cases / Ver los {count} casos

- Translator, medium: «los» needs its noun.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L526 · `web:components/Review.tsx:94078cac` · letra / letras → {count, plural, one {# letter} other {# letters}} / {count, plural, one {# letra} other {# letras}}

- Translator, medium: The number stands outside and the word inside: the translator cannot reorder them.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L527 · `web:components/Review.tsx:4b7fe335` · {length} por revisar → {count, plural, one {# thing to look at} other {# things to look at}} / {count, plural, one {# aviso por revisar} other {# avisos por revisar}}

- Translator, medium: «por revisar» has no noun.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L528 · `web:components/Review.tsx:e98daedf` · Un aviso que aceptaste no aparece ahora / {length} avisos que aceptaste no aparecen ahora / {0}. Si vuelve{1}, no se dirá. / n → {count, plural, one {One notice you marked “Keep it this way” is not showing now. If it comes back, you will not be told.} other {# notices you marked “Keep it this way” are not showing now. If they come back, you will not be told.}} / {count, plural, one {Ahora no sale un aviso que marcaste «Lo quiero así». Si vuelve, no se mostrará.} other {Ahora no salen # avisos que marcaste «Lo quiero así». Si vuelven, no se mostrarán.}}

- Translator, high: Four rows; «vuelve» + «n» builds a Spanish verb out of a letter.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L574 · `web:lib/judge.ts:8206741b` · {length} a la vez → {count, plural, one {# case} other {# cases}} / {count, plural, one {# caso} other {# casos}}

- Translator, high: «8 a la vez» fills a slot meant for letters («o/c») or a check’s title. See judge.ts:197.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L575 · `web:lib/judge.ts:96066a8a` · Lo quiero así: {short} / Volver a avisar: {short} → Keep it this way: {notice} / Notify me again: {notice} / Lo quiero así: {notice} / Volver a avisar: {notice}

- Translator, high: The saved label embeds a whole translated check title («Lo quiero así: Apertura cerrada (Bold)»). Save { op: 'notice.keep', check | finding id, letters }.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** “Notify me again”, as the button in names.md. Messages: `review.edit.kept`, `review.edit.notifyAgain`.

#### L576 · `web:lib/judge.ts:be2774ef` · Desde lo fijado ({hour}) / Desde que la abriste ({hour}) → Compared with: {time} / Compared with: when you opened it / Comparado con: {time} / Comparado con: cuando la abriste

- Translator, medium: «Desde lo fijado (24 dic, 01:05)»; the date must be formatted per locale. «la» = la fuente, unnamed.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The short form of names.md: the control shows it beside its two buttons. Messages: `review.reference.chosen.label`, `review.reference.opened.label`.

#### L634 · `web:modes/Release.tsx:92da0537` · Arregla el problema de Font Bakery "{id}" ({title}). Mensajes: {messages} → Fix the Font Bakery problem “{id}” ({title}). Messages: {messages}

- Wording: Text for agents, English only.
- Translator, medium: A prompt for the agent: by the owner’s rule it is English, but the panel shows it back as the run’s goal (persistence.ts:389). Show «Arreglar {id}» to the person.
- **Answer.** Conceded: the text for the agent is English by the owner's rule and the person sees a title of their own. The plan must keep the two apart.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L635 · `web:modes/Release.tsx:165764e2` · Una sola caja. / Esta letra no está dibujada, pero su pareja sí / Estas letras no están dibujadas, pero su pareja sí / {0}: al escribir {twins}{1} (and 2 more) → &lt;b&gt;One case is missing.&lt;/b&gt; {count, plural, one {This letter is not drawn, so its partner is typed instead: {examples, list}.} other {These # letters are not drawn, so their partners are typed instead: {examples, list}.}} / &lt;b&gt;Falta una de las dos cajas.&lt;/b&gt; {count, plural, one {Esta letra no está dibujada y en su lugar sale su pareja: {examples, list}.} other {Estas # letras no están dibujadas y en su lugar salen sus parejas: {examples, list}.}}

- Translator, high: «caja» is case (upper/lower), box and packaging: translator’s note. The example «a» sale «A» is itself a sentence: «{typed}» → «{shown}».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L636 · `web:modes/Release.tsx:8f5cdf54` · Falta 1 carácter / Faltan {length} caracteres / {0} por dibujar. No están en los archivos. → {count, plural, one {# character is still undrawn. It is not in the files.} other {# characters are still undrawn. They are not in the files.}} / {count, plural, one {Falta # carácter por dibujar. No está en los archivos.} other {Faltan # caracteres por dibujar. No están en los archivos.}}

- Translator, medium: «Falta 1 carácter… No están».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L637 · `web:modes/Release.tsx:f81b6677` · Sale junto a «{titleOf}» en un solo paquete: un fonts.css y las mismas métricas verticales. El nombre, la versión y la licencia son los de la redonda. → It is exported with “{typeface}” in one package, with one fonts.css and the same vertical metrics. Name, version and license are the upright’s. / Se exporta junto a «{typeface}» en un solo paquete, con un fonts.css y las mismas medidas verticales. El nombre, la versión y la licencia son los de la redonda.

- Translator, medium: Today `Sale junto a «{titleOf}» en un solo paquete: un fo`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: one sentence, and «sale» becomes «se exporta».
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L638 · `web:modes/Release.tsx:82fba57d` · QA y release compilan en el servidor. Arráncalo con / bun run dev / ; mientras tanto la revisión sí funciona. → Compiling and file checks need the lab to be connected. Start it with &lt;code&gt;bun run dev&lt;/code&gt;. Design checks work in the meantime. / Para compilar y comprobar los archivos hace falta conexión con el laboratorio. Arráncalo con &lt;code&gt;bun run dev&lt;/code&gt;. Mientras tanto, las comprobaciones del diseño sí funcionan.

- Translator, medium: Built from `QA y release compilan en el servidor. Arráncalo co` + `bun run dev` + `; mientras tanto la revisión sí funciona.`: one sentence is cut at each element, so its order cannot change.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L639 · `web:modes/Release.tsx:d33ae011` · Desactualizado · / {0}{ago} · {Math} s → {stale, select, yes {Out of date · {when, time}} other {{when, time}}} / {stale, select, yes {Desactualizado · {when, time}} other {{when, time}}}

- Translator, medium: «Desactualizado · » carries its separator; the masculine refers to an unnamed «informe».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L640 · `web:modes/Release.tsx:de3ecbe9` · {length} Falla → {count, plural, one {# file fails} other {# files fail}} / {count, plural, one {# archivo falla} other {# archivos fallan}}

- Translator, high: «2 Falla». The same word labels a severity (SEV_LABEL.FAIL: «3 Falla»).
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L641 · `web:modes/Release.tsx:2c34c63b` · {length} archivos · {0} / {fails} fallos de Font Bakery / sin fallos de Font Bakery → {files, plural, one {# file} other {# files}} · {fails, plural, =0 {Font Bakery found nothing to fix} one {Font Bakery found # problem to fix} other {Font Bakery found # problems to fix}}{broken, plural, =0 {} one { · # check could not run} other { · # checks could not run}} / {files, plural, one {# archivo} other {# archivos}} · {fails, plural, =0 {Font Bakery no encontró nada que arreglar} one {Font Bakery encontró # problema que arreglar} other {Font Bakery encontró # problemas que arreglar}}{broken, plural, =0 {} one { · # comprobación no se pudo hacer} other { · # comprobaciones no se pudieron hacer}}

- Translator, medium: «1 fallos de Font Bakery» in the most common near-miss.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** A check of Font Bakery that broke (ERROR) says nothing of the font, so it is counted apart. Today the code adds it to the failures. Messages: `export.fileChecks.summary`.

#### L642 · `web:modes/Release.tsx:d33ae011~1` · Desactualizado · / {0}rev {rev} → {stale, select, yes {Out of date · Revision {rev}} other {Revision {rev}}} / {stale, select, yes {Desactualizado · revisión {rev}} other {Revisión {rev}}}

- Translator, medium: Built from `Desactualizado ·` + `{0}rev {rev}`: pieces are joined in the order of Spanish.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L666 · `engine:judge.ts:609e289a` · «{t}» / el {t} / la {t} / e (and 7 more) → {change, select, more {{pair, list} look more alike} other {{pair, list} look less alike}}{place, select, none {.} size {, above all at {size} px.} master {, above all in {master}.} other {, above all at {size} px in {master}.}} / {change, select, more {{pair, list} se parecen más} other {{pair, list} se parecen menos}}{place, select, none {.} size {, sobre todo a {size} px.} master {, sobre todo en {master}.} other {, sobre todo a {size} px en {master}.}}

- Translator, high: nameOf() chooses «el»/«la» by testing for a digit, and() chooses y/e with a regular expression that misses «hi», and sentence() capitalises the first letter. All three are Spanish grammar inside packages/engine. Pass the two letters as a list: quoting them removes article, gender and capital, and the list formatter chooses «y» or «e». It must format the bare names and add the quotes to each element afterwards (formatToParts): run in bun, that gives «rn» e «hi»; formatting the names already quoted gives «rn» y «hi», which is wrong. The engine returns { code: 'pair.alike', data: { pair, change, size, master } }.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L667 · `engine:judge.ts:9b390298` · El hueco {replace} se {0}{where}. / de {nameOf} / del / cierra (and 1 more) → {change, select, closes {The counter of “{glyph}” is closing up} other {The counter of “{glyph}” is opening up}}{place, select, none {.} size {, above all at {size} px.} master {, above all in {master}.} other {, above all at {size} px in {master}.}} / {change, select, closes {La contraforma de «{glyph}» se cierra} other {La contraforma de «{glyph}» se abre}}{place, select, none {.} size {, sobre todo a {size} px.} master {, sobre todo en {master}.} other {, sobre todo a {size} px en {master}.}}

- Translator, high: `.replace('de el ', 'del ')` repairs a contraction with string surgery. {where} is written here only to save room: it is the same select as in the pair message and must be inside this one. The glossary says «contraforma»; «hueco» is a second word for it.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** {where} was a piece of a sentence; the place is now a select inside the message. Messages: `engine.judge.counter.message`.

#### L668 · `engine:judge.ts:130f644f` · {sentence} {0}{where}. / queda más oscura que las demás / queda más clara que las demás / se acerca al gris de las demás → {change, select, darker {“{glyph}” looks darker than the other letters} lighter {“{glyph}” looks lighter than the other letters} other {“{glyph}” is closer in gray to the other letters}}{place, select, none {.} other {, above all in {master}.}} / {change, select, darker {«{glyph}» queda más oscura que las demás letras} lighter {«{glyph}» queda más clara que las demás letras} other {«{glyph}» se acerca al gris de las demás letras}}{place, select, none {.} other {, sobre todo en {master}.}}

- Translator, high: «oscura», «clara», «las demás» are feminine for letra even when nameOf() has just produced «el 3»: «El 3 queda más oscura que las demás» is wrong today. In English “lighter” is also weight: translator’s note (lightness of gray, not Light).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The code gives the master, so the message says it. Messages: `engine.judge.gray.message`.

#### L669 · `engine:judge.ts:f73ed9ea` · {gone}{which}. / {back}{which}. → {change, select, worse {Broken outlines: {glyphs, list, quoted}{more, plural, =0 {} one { and # more} other { and # more}}.} other {Outlines no longer broken: {glyphs, list, quoted}{more, plural, =0 {} one { and # more} other { and # more}}.}} / {change, select, worse {Contornos rotos: {glyphs, list, quoted}{more, plural, =0 {} one { y # más} other { y # más}}.} other {Contornos que ya no están rotos: {glyphs, list, quoted}{more, plural, =0 {} one { y # más} other { y # más}}.}}

- Translator, high: {gone}/{back} come from the BROKEN table (judge.ts:296 to judge.ts:302) as clauses, and which() appends a list with its own preposition. One key per problem, each a whole sentence with {glyphs, list}, two versions: it appears, it is solved.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** This comparison does not look at outlines that cross; it looks at damaged letters. Messages: `engine.judge.brokenOutline.message`.

#### L670 · `engine:judge.ts:4ddaa7e2` · Se queda{0} sin dibujo: {lost}{1}. / n / … / Recupera{0} su dibujo: {found}{1}. → {change, select, lost {{count, plural, one {Loses its drawing: {glyphs, list}.} other {Lose their drawing: {glyphs, list}.}}} other {{count, plural, one {Gets its drawing back: {glyphs, list}.} other {Get their drawing back: {glyphs, list}.}}}} / {change, select, lost {{count, plural, one {Se queda sin dibujo: {glyphs, list}.} other {Se quedan sin dibujo: {glyphs, list}.}}} other {{count, plural, one {Recupera su dibujo: {glyphs, list}.} other {Recuperan su dibujo: {glyphs, list}.}}}}

- Translator, high: A letter «n» is glued to «Se queda» and «Recupera» to make a plural; the cut at six is a «…» added in code.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L671 · `engine:judge.ts:4084a4e2` · {names} quedan casi con el mismo grosor. / {names} se distinguen mejor por su grosor. → {change, select, closer {{pair, list} are now almost the same thickness.} other {{pair, list} are now easier to tell apart by thickness.}} / {change, select, closer {{pair, list} quedan casi con el mismo grosor.} other {{pair, list} se distinguen mejor por su grosor.}}

- Translator, medium: {names} arrives joined by a Spanish «y», wrong before «Italic»; pass the two master names as a list («Light» e «Italic»).
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L672 · `engine:judge.ts:d79fe07f` · {length} pares de letras se parecen {0} / más / menos → {change, select, more {{count, plural, one {# pair of letters looks more alike} other {# pairs of letters look more alike}}} other {{count, plural, one {# pair of letters looks less alike} other {# pairs of letters look less alike}}}} / {change, select, more {{count, plural, one {# par de letras se parece más} other {# pares de letras se parecen más}}} other {{count, plural, one {# par de letras se parece menos} other {# pares de letras se parecen menos}}}}

- Translator, medium: Only called with many, so there is no singular today; it still needs one, and Polish needs three forms.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L673 · `engine:judge.ts:e575fdef` · Se {0} los huecos de {length} letras / cierran / abren → {change, select, closes {{count, plural, one {The counter of # letter is closing up} other {The counters of # letters are closing up}}} other {{count, plural, one {The counter of # letter is opening up} other {The counters of # letters are opening up}}}} / {change, select, closes {{count, plural, one {Se cierra la contraforma de # letra} other {Se cierran las contraformas de # letras}}} other {{count, plural, one {Se abre la contraforma de # letra} other {Se abren las contraformas de # letras}}}}

- Translator, medium: The verb is cut out of «Se … los huecos».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L674 · `engine:judge.ts:ca49db23` · {length} minúsculas {0} gris de las demás / se apartan del / se acercan al → {change, select, worse {{count, plural, one {# lowercase letter stands out in gray} other {# lowercase letters stand out in gray}}} other {{count, plural, one {# lowercase letter blends in better} other {# lowercase letters blend in better}}}} / {change, select, worse {{count, plural, one {# minúscula se aparta del gris de las demás} other {# minúsculas se apartan del gris de las demás}}} other {{count, plural, one {# minúscula se acerca al gris de las demás} other {# minúsculas se acercan al gris de las demás}}}}

- Translator, medium: The spliced piece carries its contraction («se apartan del» / «se acercan al»).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L675 · `engine:judge.ts:6464a055` · {what}. {0}: {names}. / Las que más / Sobre todo → {change, select, worse {Most of all: {names, list, quoted}.} other {Mainly: {names, list, quoted}.}} / {change, select, worse {Donde más se nota: {names, list, quoted}.} other {Sobre todo: {names, list, quoted}.}}

- Translator, medium: «Las que más» needs the feminine subject of another string; «Sobre todo» is also the tail of judge.ts:349. Make it a separate sentence: «Se nota más en {names, list}.» / “Most visible in {names, list}.” serves both.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** «Las que más» did not agree with «pares de letras». Messages: `engine.judge.many.most`.

#### L676 · `engine:accepted.ts:a0b573ac` · {sentence} se parecen. / {n} pares de letras se parecen. → {count, plural, one {{pair, list} look alike.} other {# pairs of letters look alike.}} / {count, plural, one {{pair, list} se parecen.} other {# pares de letras se parecen.}}

- Translator, medium: WANTED is a table of function pairs (one, many) over nameOf(): the same Spanish grammar a second time. The letters come quoted.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L677 · `engine:accepted.ts:a723c1c1` · El hueco {replace}, cerrado. / de {nameOf} / del / {n} huecos, cerrados. → {count, plural, one {The counter of “{glyph}” is closed.} other {# counters are closed.}} / {count, plural, one {La contraforma de «{glyph}», cerrada.} other {# contraformas, cerradas.}}

- Translator, high: The «de el»/«del» patch again, copied from judge.ts.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L678 · `engine:accepted.ts:6042a5c9` · {and}, casi con el mismo grosor. / {n} parejas de pesos, casi con el mismo grosor. → {count, plural, one {{pair, list} are almost the same thickness.} other {# pairs of masters are almost the same thickness.}} / {count, plural, one {{pair, list}, casi con el mismo grosor.} other {# parejas de másteres, casi con el mismo grosor.}}

- Translator, medium: Built from `{and}, casi con el mismo grosor.` + `{n} parejas de pesos, casi con el mismo grosor.`: the plural is decided in code for two forms only; pieces are joined in the order of Spanish.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L320, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L693 · `engine:checks.ts:46c9db4a` · Por dibujar: {length} letras o cifras básicas / {list}. La fuente sale solo con lo que hay dibujado. → {count, plural, one {Not drawn yet: # basic letter or figure} other {Not drawn yet: # basic letters or figures}} / {glyphs, list}. The font comes out with only what is drawn. / {count, plural, one {Por dibujar: # letra o cifra básica} other {Por dibujar: # letras o cifras básicas}} / {glyphs, list}. La fuente sale solo con lo que hay dibujado.

- Translator, high: «1 letras». The title is a React key, is parsed by Review.tsx and is copied into saved undo labels (judge.ts:197): all three must use the id of the check.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L328, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L694 · `engine:checks.ts:2eb54df6` · Faltan letras o cifras básicas / {length} alfanuméricos ASCII sin glifo: {list} → Basic letters or figures are missing / {count, plural, one {No glyph: # letter or figure ({glyphs, list}).} other {No glyph: # letters or figures ({glyphs, list}).}} / Faltan letras o cifras básicas / {count, plural, one {Sin glifo: # letra o cifra ({glyphs, list}).} other {Sin glifo: # letras o cifras ({glyphs, list}).}}

- Translator, high: «alfanuméricos ASCII».
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L695 · `engine:checks.ts:204f6738` · Cobertura {charset}: {0}/{length} / Sin glifo: {list} / El release exige Latin Core / Charset actual: {charset}. → {charset} coverage: {done} of {total} / No glyph: {codes, list}. / Draw the ones you need; the rest will not be in the font. / Cobertura de {charset}: {done} de {total} / Sin glifo: {codes, list}. / Dibuja los que necesites; los demás no estarán en la fuente.

- Translator, medium: {charset} is an id (latin-core); 305/305 needs words for a screen reader.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The export does not need Latin Core: it is a recommended minimum, so that sentence goes. Messages: `engine.check.coverage.target.title`, `engine.check.coverage.target.detail`, `engine.check.coverage.target.fix`.

#### L696 · `engine:checks.ts:6a4c1ded` · Mapeo de caja incompleto / Letras sin su par mayúscula/minúscula (rompe text-transform): {list} → Uppercase and lowercase do not match up / Letters without their partner in the other case: {glyphs, list}. Text that changes case on a page would break. / Mayúsculas y minúsculas incompletas / Letras sin su pareja en la otra caja: {glyphs, list}. El texto que cambia de caja en una página quedaría mal.

- Translator, medium: «Mapeo de caja» is a calque; «caja» needs a note (case).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L697 · `engine:checks.ts:c417b9f7` · Ascendente &lt; altura de mayúsculas ({name}) / ascender {Math} &lt; capHeight {Math2}. / Altura de x ≥ mayúsculas ({name}) / xHeight {Math} ≥ capHeight {Math2}. (and 2 more) → {rule, select, ascender {Ascenders do not reach cap height ({master})} xHeight {x-height reaches cap height ({master})} other {Descenders do not go below the baseline ({master})}} / {measure}: {value, number}; cap height: {capHeight, number}. / {rule, select, ascender {Las ascendentes no llegan a la altura de mayúsculas ({master})} xHeight {La altura de x alcanza las mayúsculas ({master})} other {Las descendentes no bajan de la línea base ({master})}} / {measure}: {value, number}; altura de mayúsculas: {capHeight, number}.

- Translator, high: Review.tsx cuts « (Bold)» off the end of the title with endsWith and rebuilds the sentence: put {master} anywhere else (Japanese: at the start) and the grouping by weight stops working. {master} must be a field of the check. The details print raw keys (ascender, capHeight).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L321, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L698 · `engine:checks.ts:afb4b9a1` · Riesgo de recorte en la variable / Glifos de otros masters exceden win/hhea del master por defecto ({winAsc}/{0}): {list} / Interlineado por defecto {lh} em (objetivo ≈ 1.2) / win/hhea = {winAsc}/{0}.{1} (and 1 more) → Clipping risk in the variable font / Other masters have glyphs beyond the limits of the default master ({top, number} and {bottom, number}): {glyphs, list}. / Default line spacing: {value, number} em ({target, number} is usual) / {hasTall, select, yes {Limits: {top, number} and {bottom, number}. Beyond them: {glyphs, list}.} other {Limits: {top, number} and {bottom, number}.}} / Riesgo de recorte en la fuente variable / En otros másteres hay glifos que pasan de los límites del máster por defecto ({top, number} y {bottom, number}): {glyphs, list}. / Interlineado por defecto: {value, number} em (lo normal es {target, number}) / {hasTall, select, yes {Límites: {top, number} y {bottom, number}. Los pasan: {glyphs, list}.} other {Límites: {top, number} y {bottom, number}.}}

- Translator, medium: toFixed(2) and a typed 1.2: «1,20 em» in Spanish. “win/hhea” and «asc/desc» are table names.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L329, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L699 · `engine:checks.ts:98be7885` · Parámetros discretos distintos entre masters / {discrete} cambia(n) la topología; deben ser iguales en toda la familia. → Some parameters must be the same in every master / {count, plural, one {{parameters, list} changes the structure of the letters, so it must be the same across the family.} other {{parameters, list} change the structure of the letters, so they must be the same across the family.}} / Hay parámetros que deben ser iguales en todos los másteres / {count, plural, one {{parameters, list} cambia la estructura de las letras: tiene que ser igual en toda la familia.} other {{parameters, list} cambian la estructura de las letras: tienen que ser iguales en toda la familia.}}

- Translator, high: «cambia(n)», then «deben ser iguales» for one item. {discrete} prints raw keys.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L700 · `engine:checks.ts:db752402` · Masters incompatibles para interpolar / Distinto número de contornos/segmentos o tipos de segmento: {list} → The masters are not compatible / They differ in number of contours or segments, or in segment type: {glyphs, list}. / Los másteres no son compatibles entre sí / Tienen distinto número de contornos o de tramos, o tramos de distinto tipo: {glyphs, list}.

- Translator, medium: Built from `Masters incompatibles para interpolar` + `Distinto número de contornos/segmentos o tipos de `: code reads this text.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L701 · `engine:checks.ts:e10cfb9a` · La variable no se ha comparado con la pantalla / Con {length} ejes{0} no se comprueba si los pesos intermedios salen como aquí, y pueden apartarse mucho. / y sin un master en cada esquina → The variable font has not been compared with the screen / {corners, select, missing {With {axes} axes and no master at every corner, the styles in between are not checked against what you see here. They may differ a lot.} other {With {axes} axes, the styles in between are not checked against what you see here. They may differ a lot.}} / La fuente variable no se ha comparado con la pantalla / {corners, select, missing {Con {axes} ejes y sin un máster en cada esquina, no se comprueba si los estilos intermedios salen como aquí. Pueden apartarse mucho.} other {Con {axes} ejes no se comprueba si los estilos intermedios salen como aquí. Pueden apartarse mucho.}}

- Translator, high: «La variable» without its noun reads as a variable of a program.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L330, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L702 · `engine:checks.ts:94078cac` · letra / letras / {length} {0} de kerning / par (and 5 more) → {has, select, letters {{letters, plural, one {Between masters, # letter comes out differently in the variable font} other {Between masters, # letters come out differently in the variable font}}} pairs {{pairs, plural, one {Between masters, # kerning pair comes out differently in the variable font} other {Between masters, # kerning pairs come out differently in the variable font}}} other {Between masters, some letters ({letters}) and kerning pairs ({pairs}) come out differently in the variable font}} / {has, select, letters {{letters, plural, one {Entre másteres, # letra no sale en la fuente variable como en pantalla} other {Entre másteres, # letras no salen en la fuente variable como en pantalla}}} pairs {{pairs, plural, one {Entre másteres, # par de kerning no sale en la fuente variable como en pantalla} other {Entre másteres, # pares de kerning no salen en la fuente variable como en pantalla}}} other {Entre másteres, hay letras ({letters}) y pares de kerning ({pairs}) que no salen en la fuente variable como en pantalla}}

- Translator, high: Nine rows; the verb agrees with strayed.length and the noun with two other counts, all by hand. With both counts, a sentence with the numbers in brackets avoids two plurals in one message.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L703 · `engine:checks.ts:c28f0903` · {list}. Lo que más se aparta: {name}, {0} en {where}.{1} Los estilos estáticos no cambian. / {Math} unidades / cambia de estructura / Corregir todo haría el archivo demasiado grande. → {worst, select, structure {{glyphs, list}. The furthest off is {name}: its structure changes at {place}.} other {{glyphs, list}. The furthest off is {name}: {units, number} units at {place}.}} {tooLarge, select, yes {Fixing it all would make the file too large.} other {}} Static fonts do not change. / {worst, select, structure {{glyphs, list}. La que más se aparta es {name}: cambia de estructura en {place}.} other {{glyphs, list}. La que más se aparta es {name}: {units, number} unidades en {place}.}} {tooLarge, select, yes {Corregirlo todo haría el archivo demasiado grande.} other {}} Las fuentes estáticas no cambian.

- Translator, medium: A number with a unit, or a verb phrase, in one slot: «Lo que más se aparta: a, cambia de estructura en wght 550».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L704 · `engine:checks.ts:d6a999d8` · Coordenadas no numéricas (NaN/∞) / Contornos de área cero / Segmentos menores a 1 unidad / Pueden desaparecer al cuantizar a enteros y romper la compatibilidad: {list} → Some coordinates are not numbers / Some contours have no area / Some segments are shorter than 1 unit / They may vanish when coordinates are rounded and break compatibility: {glyphs, list}. / Hay coordenadas que no son números / Hay contornos sin área / Hay tramos de menos de 1 unidad / Pueden desaparecer al redondear las coordenadas y romper la compatibilidad: {glyphs, list}.

- Translator, medium: Accepted notices are keyed by check id (accepted.ts), so these titles may be renamed; only the undo label that quotes them (judge.ts:197) keeps the old wording.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it. Where it overlaps with entry L331, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L705 · `engine:checks.ts:b6eef289` · Márgenes laterales negativos / Válido en f/j o diagonales, sospechoso en el resto: {list} / Avance nulo o negativo / Cifras no tabulares ({name}) (and 4 more) → Negative sidebearings / Normal in f, j and diagonals; worth a look in the rest: {glyphs, list}. / Zero or negative advance width / Figures do not have the same width ({master}) / Advance widths: {figures, list}. / Manual kerning uses glyphs or classes that do not exist / Ignored when compiling: {pairs, list}. / Espacios laterales negativos / Es normal en f, j y diagonales; en el resto, conviene mirarlo: {glyphs, list}. / Ancho de avance nulo o negativo / Las cifras no tienen el mismo ancho ({master}) / Anchos de avance: {figures, list}. / Hay kerning manual con glifos o clases que no existen / Se ignoran al compilar: {pairs, list}.

- Translator, medium: Glossary: espacio lateral, ancho de avance. «zero=580» is code notation; use «{name} {value, number}».
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L332, L333, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L706 · `engine:checks.ts:abcc51d8` · Kerning &gt; 40% del avance ({name}) → Kerning over {limit, percent} of the advance width ({master}) / Kerning de más del {limit, percent} del ancho de avance ({master})

- Translator, high: «&gt; 40%»: Spanish writes «40 %», and the sign &gt; is read aloud as “mayor que”. The title ends in the master’s name, which Review.tsx parses.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L707 · `engine:checks.ts:aa414f32` · {l} der. {value} / {r} izq. {value} / El kerning compensa espaciado / Lados kerneados contra un asta de su caja (H/n): {list} → Kerning is making up for the spacing / Sides kerned against a straight stem (H, n): {sides, list}. (each side: {glyph}, right side: {value, number}) / El kerning está corrigiendo el espaciado / Lados con kerning contra un asta recta (H, n): {sides, list}. (cada lado: {glyph}, lado derecho: {value, number})

- Translator, medium: «A der. -40»: abbreviation, hyphen for a minus sign, and «asta de su caja» can be read as the stem of its box.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L708 · `engine:checks.ts:f86f0d17` · {max} pares de kerning / Por master: {built}; excepciones: {exceptions}.{0} / Riesgo de overflow en GPOS. → {count, plural, one {# kerning pair} other {# kerning pairs}} / {risk, select, yes {Per master: {perMaster, list}; exceptions: {exceptions, number}. The kerning table may exceed its limit.} other {Per master: {perMaster, list}; exceptions: {exceptions, number}.}} / {count, plural, one {# par de kerning} other {# pares de kerning}} / {risk, select, yes {Por máster: {perMaster, list}; excepciones: {exceptions, number}. La tabla de kerning puede pasar de su límite.} other {Por máster: {perMaster, list}; excepciones: {exceptions, number}.}}

- Translator, medium: Built from `{max} pares de kerning` + `Por master: {built}; excepciones: {exceptions}.{0}` + `Riesgo de overflow en GPOS.`: the plural is decided in code for two forms only; pieces are joined in the order of Spanish; code reads this text.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** {exceptions} is a count, not a list. Messages: `engine.check.kerning.count.title`, `engine.check.kerning.count.detail`.

#### L709 · `engine:checks.ts:3db2d215` · I / l / 1 se confunden / Mismo número de contornos y caja casi igual: {similar}. / {a}≈{b} / O y 0 se confunden (and 1 more) → I, l and 1 look alike / Same contours and almost the same size: {pairs, list}. / O and 0 look alike / The 0 is {ratio, percent} of the width of the O and has no mark. / I, l y 1 se confunden / Tienen los mismos contornos y casi el mismo tamaño: {pairs, list}. / La O y el 0 se confunden / El 0 mide el {ratio, percent} del ancho de la O y no lleva marca.

- Translator, medium: «I≈l» is notation. The list of examples belongs to Latin: another script needs other letters.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L710 · `engine:checks.ts:0fa4cf56` · Relación x/H {r} fuera de 0.66–0.78 ({name}) / Apertura cerrada ({name}) / aperture {aperture}: c, e, a, s se cierran en tamaños pequeños. → x-height is {ratio, percent} of cap height; {min, percent} to {max, percent} is usual ({master}) / Closed aperture ({master}) / Aperture {value, number}: c, e, a and s close up at small sizes. / La altura de x es el {ratio, percent} de las mayúsculas; lo habitual es entre {min, percent} y {max, percent} ({master}) / Apertura cerrada ({master}) / Apertura {value, number}: c, e, a y s se cierran en tamaños pequeños.

- Translator, high: «Relación x/H 0.81 fuera de 0.66–0.78 (Bold)»: three decimal points inside a title that logic reads.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L334, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L711 · `engine:checks.ts:57f442d4` · Contraformas cerradas en {name} / Contraforma/asta: {tight} (&lt; 1.0). → Counters almost closed in {master} / They are narrower than the stem: {glyphs, list}. / Contraformas casi cerradas en {master} / Son más estrechas que el asta: {glyphs, list}.

- Translator, medium: This one says «en {name}» and the others «({name})»: Review.tsx groups the others and not this one. An example of language read by logic.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L712 · `engine:checks.ts:5e164afc` · {length} contornos y {length2} tramos / Retoques en pausa: {list} / {name}: se retocó con {count} y ahora tiene {count2} ({0}) / la letra se redibujó (and 2 more) → {count, plural, one {Your retouches to “{glyph}” are kept, but don’t show because the letter changed underneath} other {Your retouches to # letters are kept, but don’t show because the letters changed underneath}} / {cause, select, redrawn {“{glyph}” was drawn again after you retouched it.} parameters {The structure of “{glyph}” changed after you retouched it. The parameters that can cause it are now {parameters, list}.} other {The structure of “{glyph}” changed after you retouched it.}} / {count, plural, one {Tus retoques de «{glyph}» se conservan, pero no se ven porque la letra cambió por debajo} other {Tus retoques de # letras se conservan, pero no se ven porque las letras cambiaron por debajo}} / {cause, select, redrawn {«{glyph}» se volvió a dibujar después de que la retocaras.} parameters {La estructura de «{glyph}» cambió después de que la retocaras. Los parámetros que pueden causarlo están ahora así: {parameters, list}.} other {La estructura de «{glyph}» cambió después de que la retocaras.}}

- Translator, high: {knobs} is a noun in lower case with the raw option after it: «cambió con remate flat, serifa slab». {before} and {after} are two counts each («1 contornos y 12 tramos»): drop the segments and give «{count, plural, one {# contorno} other {# contornos}}», or say only that the structure changed.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message. Where it overlaps with entry L335, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The engine does not know which parameter changed; it gives the ones that can cause it. Messages: `engine.check.retouch.asleep.title`, `engine.check.retouch.asleep.detail`.

#### L713 · `engine:checks.ts:e4bac062` · Dibujos vacíos / Sin ningún contorno: {list}. No saldrán en la fuente. → Empty drawings / No contours at all: {glyphs, list}. They will not be in the font. / Dibujos vacíos / Sin ningún contorno: {glyphs, list}. No saldrán en la fuente.

- Translator, medium: Built from `Dibujos vacíos` + `Sin ningún contorno: {list}. No saldrán en la fuen`: code reads this text.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L714 · `engine:checks.ts:4755a7da` · … (+{0} letras) / Dibujos con errores: {list} / Dibujos con observaciones: {list} → Drawings with errors: {glyphs, list} / Drawings with notices: {glyphs, list} / {glyphs, list} and {more, plural, one {# more letter} other {# more letters}} / Dibujos con errores: {glyphs, list} / Dibujos con avisos: {glyphs, list} / {glyphs, list} y {more, plural, one {# letra más} other {# letras más}}

- Translator, medium: « … (+1 letras)». A title that holds the list changes with every edit, so nothing can be matched by title.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L715 · `engine:checks.ts:015406b2` · Glifos propios con un nombre que no sirve / {list}: repetido, ya usado por el juego o mal formado. No entran en la fuente. / Glifos propios que nadie puede escribir / {list}: falta la letra de la que salen, y no tienen carácter propio. (and 2 more) → Added glyphs with a name that will not work / {glyphs, list}: the name is repeated, already in the typeface or malformed. They are left out of the font. / Added glyphs nobody can type / {glyphs, list}: the letter they come from is missing and they have no character of their own. / {count, plural, one {# added glyph not drawn} other {# added glyphs not drawn}} / {glyphs, list}. They stay out of the font until they are drawn. / Glifos añadidos con un nombre que no vale / {glyphs, list}: el nombre está repetido, ya existe en la fuente o está mal formado. No entran en la fuente. / Glifos añadidos que nadie puede teclear / {glyphs, list}: falta la letra de la que salen y no tienen carácter propio. / {count, plural, one {# glifo añadido sin dibujar} other {# glifos añadidos sin dibujar}} / {glyphs, list}. No entran en la fuente hasta que tengan dibujo.

- Translator, medium: «repetido» singular, «entran» plural.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L716 · `engine:checks.ts:27d910d9` · Letras sin piel: {length} / {list}: {join}. Salen como están dibujadas. → {count, plural, one {This skin doesn’t work on “{glyph}”: it is exported without the skin} other {This skin doesn’t work on # letters: they are exported without the skin}} / {glyphs, list, quoted}. They come out as they are drawn. Reason: {reasons, list}. / {count, plural, one {Esta piel no funciona en «{glyph}»: se exporta sin piel} other {Esta piel no funciona en # letras: se exportan sin piel}} / {glyphs, list, quoted}. Salen como están dibujadas. Motivo: {reasons, list}.

- Translator, medium: {join} concatenates sentences written by each skin (edge.ts:45, espinas.ts:98, hueso.ts:17): they need codes.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L336, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The reasons are those of L728 and L729, each a whole sentence. Messages: `engine.check.skin.undressed.title`, `engine.check.skin.undressed.detail`.

#### L717 · `engine:checks.ts:77a721af` · Piel {label}: una fuente por peso / Dibuja cada peso a su manera, así que la fuente sale en {masters}, sin eje variable. Los pesos intermedios se ven aquí pero no salen en los archivos. → {skin} skin: one font per master / It draws each master in its own way, so there is one font per master ({masters, list}) and no variable font. The styles in between are shown here but are not in the files. / Piel {skin}: una fuente por máster / Dibuja cada máster a su manera, así que se exporta una fuente por máster ({masters, list}) y ninguna variable. Los estilos intermedios se ven aquí, pero no salen en los archivos.

- Translator, medium: The same fact is written in skin.ts (skin.ts:31–skin.ts:34) with other words: one message.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L736 · `server:release.ts:e8be64ef` · Release bloqueado: faltan {length} letras por dibujar ({owed}{0}) / … / Release bloqueado: el lienzo está vacío. Dibuja al menos una letra. → {count, plural, =0 {You can’t export yet: no letter is drawn. Draw at least one.} one {You can’t export yet: # letter is missing ({glyphs, list, quoted}). Draw it or use “Complete the alphabet”.} other {You can’t export yet: # letters are missing ({glyphs, list, quoted}). Draw them or use “Complete the alphabet”.}} / {count, plural, =0 {Todavía no puedes exportar: no hay ninguna letra dibujada. Dibuja al menos una.} one {Todavía no puedes exportar: falta # letra ({glyphs, list, quoted}). Dibújala o usa «Completar el alfabeto».} other {Todavía no puedes exportar: faltan # letras ({glyphs, list, quoted}). Dibújalas o usa «Completar el alfabeto».}}

- Translator, high: «faltan 1 letras». The prefix «Release bloqueado:» is read by release.ts:205. See release.ts:205.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L340, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The opening of L340. Messages: `export.blocked.lettersMissing.error`.

#### L737 · `server:release.ts:aeb7aa31` · Release bloqueado: {0} el dibujo vacío: {empty}. Dibújalas o quita su dibujo. / esta letra tiene / estas letras tienen → {count, plural, one {You can’t export yet: this letter has an empty drawing: {glyphs, list, quoted}. Draw it or remove its drawing.} other {You can’t export yet: these letters have empty drawings: {glyphs, list, quoted}. Draw them or remove their drawings.}} / {count, plural, one {Todavía no puedes exportar: esta letra tiene el dibujo vacío: {glyphs, list, quoted}. Dibújala o quita su dibujo.} other {Todavía no puedes exportar: estas letras tienen el dibujo vacío: {glyphs, list, quoted}. Dibújalas o quita sus dibujos.}}

- Translator, medium: The singular was made for the subject only: «esta letra tiene… Dibújalas».
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The opening of L340. Messages: `export.blocked.emptyDrawing.error`.

#### L738 · `server:release.ts:e5f525a1` · Release bloqueado: la cursiva tiene algún master sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus masters. / Release bloqueado: la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos. → You can’t export yet: the italic has a master with no slant, so its files would be named like the upright’s. Slant all its masters. / You can’t export yet: a master of the upright is slanted, so its files would be named like the italic’s. Set its “Slant” to 0. / Todavía no puedes exportar: la cursiva tiene algún máster sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus másteres. / Todavía no puedes exportar: un máster de la redonda está inclinado, y sus archivos se llamarían como los de la cursiva. Pon su «Inclinación» a 0.

- Translator, medium: «algún máster inclinado… Ponlos rectos»: singular, then plural.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The opening of L340. Messages: `export.blocked.italicUpright.error`, `export.blocked.uprightSlanted.error`.

#### L739 · `server:release.ts:97c67ace` · Release bloqueado por la {0}: / cursiva / redonda → {half, select, italic {Both halves are exported together, and the italic is not ready. {reason}} other {Both halves are exported together, and the upright is not ready. {reason}}} / {half, select, italic {Las dos mitades se exportan juntas y la cursiva no está lista. {reason}} other {Las dos mitades se exportan juntas y la redonda no está lista. {reason}}}

- Translator, high: `.replace('Release bloqueado:', …)` edits an error message by its Spanish text: change one letter of it, or translate it, and the mate’s error loses its explanation without a failing test. Throw { code, data, half }; {reason} is then a message of its own, chosen by code.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** {reason} already opens with “You can’t export yet”, so this message does not say it twice. Messages: `export.blocked.companion.error`.

#### L752 · `server:release.ts:04675773` · Hamburgefonstiv — Diseño tipográfico / {esc} — specimen / v{esc} · {esc2} · {length} glyphs · rev {rev} / Font Lab (and 2 more) → {family}: specimen / Version {version} · {designer} · {count, plural, one {# character} other {# characters}} / Hamburgefonstiv — Diseño tipográfico / {family}: espécimen / Versión {version} · {designer} · {count, plural, one {# carácter} other {# caracteres}} / Hamburgefonstiv — Diseño tipográfico

- Translator, medium: The specimen page is declared lang="es" and mixes both languages in headings and in one paragraph (Spanish and English sentences run together, so hyphenation and speech are wrong for half of it). It is a file given to third parties: choose its language when exporting, by the typeface’s languages, and mark each sample text with its own lang.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The code counts the characters of the font, not its glyphs. Messages: `export.specimen.title`, `export.specimen.summary`, `export.specimen.sample.line`.

## Lettering


### Proposals

#### L135 · `P135` · Lettering → Piece / Pieza

- Translator, low: «Pieza» alone, see piece.
- Accessibility, low: Landmark «Pieza» and select «Pieza» (P139) on one screen.
- Accessibility, medium (on `web:components/LetteringInspector.tsx:195fc85a`): The landmark says «Inspector de lettering», the panel shows «Lettering», the tab says «Composición»: three names on one screen and one of them is a role.
- Accessible name: Piece parameters / Parámetros de la pieza
- **Answer.** The title stands. The region needs the longer name because a select on the same screen is also called Piece.
- **Decision: amended**. Basis: A11; four accept.

#### L136 · `P136` · Orgánico (pincel) / Líquida / {tipografías} → Letters: From a typeface, Organic, Liquid / Letras: De una tipografía, Orgánicas, Líquidas

- Type designer (Spanish), low: The colon and options work, but «Letras de: Líquida» is broken Spanish because of the gender and the missing noun.
- First-time user, low: «Letters from: Organic» reads as food. «Letras de: Líquida» is broken Spanish. The idea is right.
- Translator, medium: “Letters from: Font” against «Letras de:»: “from” governs the option; adjectives (Orgánico, Líquida) do not follow «de».
- Accessibility, medium (on `web:modes/Lettering.tsx:9659d8d2~1`): The options are «Orgánico (pincel)», «Líquida» and families; the first two are not fonts.
- **Answer.** «Letras de: Líquida» is broken Spanish. The options are now whole phrases that agree with «letras». "Font" is avoided as an option because the source is a project, not a file.
- **Decision: amended**. Basis: ES, TR and 1ST; glossary rule font = file.

#### L137 · `P137` · Trazado → Layout / Disposición

- Type designer (Spanish), medium: A group «Línea base» whose first control is «Línea base» and which also holds tracking, case, first letter and mirror. The group lays out the word.
- Type designer (English), medium: English open. The group sets baseline shape, tracking, first-letter size, case and mirroring: in lettering that is the layout of the word.
- First-time user, low: Guess ES «Línea base»: unknown. The group arranges the word: straight, arc, spacing, mirror. English has no proposal.
- User of another editor, medium: «Línea base» cannot be the group: its first control is already called «Línea base» (Recta / Arco / Diagonal), and the group also holds tracking, first letter, case and mirror. To me the baseline is the metric at 0. The English is empty. Dropping «Trazado» is right: it is the Path menu of Spanish Glyphs.
- Translator, medium: No English; a group and its first control with one name.
- Accessibility, medium: The first control of the group is another group, «Línea base»: heard twice. The English is open.
- User of another editor, medium (on `group.lt.trazado`): (See P137.) Layout, not baseline.
- **Answer.** Conceded: the group cannot take the name of its first control.
- **Decision: replaced**. Basis: Six reviewers give the same Spanish, five the same English.

#### L138 · `P138` · Lienzo → Artboard / Tamaño y margen

- First-time user, low: Guess. EN «Artboard»: I know it from drawing programs, others will not. ES «Formato»: file format, next to SVG, PNG and PDF buttons. It is the size and margin of the image.
- User of another editor, medium: Artboard is clear. «Formato» is not its partner: a few centimetres away the piece exports SVG, PNG and PDF, and there «formato» is the file format, as in the export dialogs I use.
- Translator, medium: «Formato» is first a file format, and the same mode exports SVG, PDF and PNG.
- User of another editor, medium (on `group.lt.lienzo`): (See P138.) «Formato» is a file format beside SVG, PNG, PDF.
- **Answer.** «Formato» sits a few centimeters from the buttons that export SVG, PNG and PDF. «Tamaño del lienzo» would bring back «lienzo», kept for the drawing area.
- **Decision: amended**. Basis: ED, 1ST and TR on the clash.

#### L139 · `P139` · {nombre} / + Nueva… → Piece; New piece / Pieza; Nueva pieza

- Translator, low: Fine once the panel says «Pieza de lettering».
- **Answer.** Inside the Lettering workspace the noun is enough; outside it, "lettering piece" / «pieza de lettering».
- **Decision: accepted as proposed**. Basis: Five accept; term piece.

#### L140 · `P140` · {nombre} / + Nueva… → New piece / Nueva pieza

- Accessibility, medium (on `web:modes/Lettering.tsx:7275e7a5`): A select that also creates: passing over «+ Nueva…» with the arrows can change the screen. Its name is that of the workspace.
- Accessibility, medium (on `panel.lt.bar`): «Composición» for a select that also creates; «SVG», «PNG», «PDF» without a verb; the bar has no name.
- Place: A button beside the select
- **Answer.** Accepted by all; a select that creates something also fires while one moves through it by keyboard.
- **Decision: accepted as proposed**. Basis: A11 tried it.

#### L141 · `P141` · Nombre de la composición → Use lowercase letters, digits and hyphens, without accents or spaces / Usa minúsculas, cifras y guiones, sin acentos ni espacios

- Accessibility, medium (on `panel.lt.empty`): Name and text have labels; that «Crear» is disabled because of a capital or a space is said nowhere.
- Place: Beside the field
- **Answer.** Agreed. Until any name is accepted and the id derived from it, the rule must be in view and tied to the field.
- **Decision: recorded for the plan**. Basis: A11 and TR accept.

#### L142 · `P142` · Mono / Grabado / Plata / Cromo / Cromo líquido → Finish / Acabado

- User of another editor, medium: The proposal keeps the name and leaves the split. In the inspector-based editors I know, what I choose and what adjusts it are in the same panel.
- Translator, low: “Finish” on a control can be read as “end”.
- Place: Chosen and adjusted in the inspector
- **Answer.** The name stands and the split must end: choice and settings together.
- **Decision: amended**. Basis: ED; four accept.

#### L143 · `P143` · Mono / Grabado / Plata / Cromo / Cromo líquido → Flat color / Color plano

- Type designer (Spanish), low: The Spanish is empty. The draft's own definition of finish already says «plano».
- Type designer (English), low: "Mono" does mislead. But "Solid" is also an option of the Construction parameter, and Silver and Chrome are solid too. What this finish is: one flat colour.
- First-time user, low: Guess EN «Solid»: not hollow; acceptable. Spanish has no proposal and «Mono» is a monkey.
- Translator, medium: No Spanish.
- Accessibility, low: Spanish is empty, and «Mono» in Spanish is an animal.
- **Answer.** "Solid" is also what the letters of the parameter Construction are, and Silver and Chrome are solid as well. The finish is one flat color. The id mono stays.
- **Decision: amended**. Basis: EN and 1ST; TR and ES give «plano».

#### L144 · `P144` · {semilla} → Breed variants (seed {seed}); Shuffle the piece (seed {seed}) / Criar variantes (semilla {seed}); Cambiar la pieza al azar (semilla {seed})

- First-time user, medium: Guess: «Seed 11» / «Semilla 11» says gardening. A bare number was worse, but the noun does not say that a click redraws my piece.
- Accessibility, high: «Semilla 11» is still a noun: a button must say what it does. And it does two things.
- Accessibility, high (on `web:modes/Lettering.tsx:c6701968`): It is the description of a button whose name is «11». Two meanings depending on whether a letter is chosen.
- Accessibility, high (on `web:modes/Lettering.tsx:a387fe9e`): Same button: name «11» and over twenty words with three gestures.
- Accessibility, high (on `panel.lt.bar.seed`): The button is exposed as «11». Two effects according to whether a letter is chosen, and no announcement of which.
- Use: Two buttons, each with one effect; neither changes when a letter is chosen. / Dos botones, cada uno con un solo efecto; ninguno cambia al elegir una letra.
- Place: In the bar of the piece: two buttons instead of a number
- **Answer.** A button must say what it does, and this one does two things, so today it needs two names. The seed stays in view as a detail.
- **Decision: amended**. Basis: A11 and 1ST; F08.

#### L145 · `P145` · {semilla} → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed. The plan must make two buttons, one for each effect, and stop the result from depending on whether a letter is chosen.
- **Decision: recorded for the plan**. Basis: A11, ED and TR accept; F08.

#### L146 · `P146` · Peso → Stroke thickness / Grosor del trazo

- Translator, low: 16 characters in both languages, 4 before.
- Type designer (English), medium (on `group.lt.estilo.weight`): Meaning unclear from the label. Weight here is a fraction, 0.09; show 9%.
- **Answer.** Its rivals moved: the field for chosen points is "Thickness at these points" (P033), so the words name one thing.
- **Decision: accepted as proposed**. Basis: Five accept.

#### L147 · `P147` · Estilo → Organic letters; Liquid letters / Letras orgánicas; Letras líquidas

- Translator, medium: The heading becomes an adjective without noun («Orgánico», «Líquida»).
- **Answer.** The heading needs its noun.
- **Decision: amended**. Basis: TR; five accept.

#### L148 · `P148` · Líquida → Organic; Liquid / Orgánicas; Líquidas

- Type designer (Spanish), low: «Orgánico» and «Líquida» in one list limp in Spanish.
- First-time user, low: «Orgánico» beside «Líquida»: two genders in one list. Neither word shows roots and spider webs.
- Translator, medium: Different genders for two options of one switch: one agrees with estilo, the other with especie.
- Accessibility, low: The two do not agree with each other in Spanish («Orgánico», «Líquida») when read as options of «Letras de».
- **Answer.** Two genders in one list limp. The plural agrees with «letras», the label above (P136).
- **Decision: amended**. Basis: TR, A11 and ES.

#### L149 · `P149` · Espejo: Libre / Simétrico → Growth of this letter; Growth of the piece; Mirror: Off, On; Paired branches / Crecimiento de esta letra; Crecimiento de la pieza; Espejo: No, Sí; Ramas en pareja

- Type designer (English), low: Scope is a real need, but no wording was given, and "symmetry" is still two things: the word mirrored (Mirror) and branches in pairs.
- Translator, medium: Scope as a suffix will be glued («Simetría» + « · esta letra»).
- Accessibility, medium (on `web:components/LetteringInspector.tsx:6b693aba`): Explanation with a brand word («Emblema», «organismo») on a generic box: never heard on «Libre» and «Simétrico».
- **Answer.** The scope is written as whole labels, and the two symmetries get two names, since one mirrors the word and the other pairs branches.
- **Decision: amended**. Basis: EN and TR.

#### L150 · `P150` · Capitular → First letter size / Tamaño de la primera letra

- Translator, medium: 9 → 26 characters on a knob, almost three times. Length: 53 % longer in Spanish.
- **Answer.** «Inicial» alone reads as "at the start" as much as "first letter"; the knob is a size.
- **Decision: accepted as proposed**. Basis: Three accept.

#### L151 · `P151` · Intensidad → (no wording: behavior or note)

- Objections: none.
- **Answer.** Agreed. Hide or disable each control where the finish does not use it, and say why.
- **Decision: recorded for the plan**. Basis: A11 and TR accept.

#### L152 · `P152` · Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa} → Forms of “{char}”; Shuffle this letter / Formas de «{char}»; Cambiar esta letra al azar

- Type designer (English), low: "Forms of n" is good. "Randomize" on one letter has the fault of P115.
- Translator, medium: «Forma» of a letter and group «Forma». Length: 44 % longer in Spanish.
- Accessibility, medium (on `web:components/LetteringInspector.tsx:3c748d3e`): The button is «Otra»: what other thing is only here, as «semilla».
- Accessibility, medium (on `group.lt.letter`): «Otra» without a noun.
- **Answer.** The first half stands. The second follows P115 and says its object.
- **Decision: amended**. Basis: EN and TR; P115.

#### L153 · `P153` · Encargos: {letra} → Letters to draw / Letras por dibujar

- Type designer (English), low: "Missing letters" is also the tester's switch and the coverage report, which speak of characters absent from a font. These are letters a piece asks for and nobody has drawn.
- Translator, medium: “Missing” is a fault, «por dibujar» a task; not the same tone, same set.
- Accessibility, low: Good group name; each button inside must have its verb, which now lives in tooltips.
- Accessibility, medium (on `web:components/Encargos.tsx:3ac1f369`): «Encargos» alone says nothing about letters without a drawing, and the glossary already uses «encargo» for the brief.
- Accessibility, medium (on `web:components/Encargos.tsx:76d1304d`): Who asks for the letter and what the click does, in a tooltip only.
- Accessibility, medium (on `web:components/Encargos.tsx:d51e20c7`): «Clic: descartar» is the only name of the action; it speaks of the mouse.
- Accessibility, medium (on `web:components/Encargos.tsx:f6b09bc6`): State and opposite action in one tooltip; the state should be a pressed state.
- **Answer.** "Missing letters" is also what the tester and the coverage report say of characters absent from a font.
- **Decision: amended**. Basis: EN and TR converge.

#### L154 · `P154` · Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida → Presets / Partir de

- Type designer (Spanish), low: The Spanish is empty and the visible words are already good.
- First-time user, low: English «Presets» is understood; Spanish has no proposal.
- Translator, medium: No Spanish. The names agree with líquida (Equilibrada, Fundida) and others are nouns (Hilo, Mercurio).
- Accessibility, low: Spanish is empty.
- **Answer.** The Spanish on screen today is right and stays. It is a verb phrase and never a noun for the gallery, whose title is a question (P167).
- **Decision: amended**. Basis: ES; EN accepts.

#### L155 · `P155` · Convertir en tipografía… → Convert to typeface…; Can it be a typeface? / Convertir en tipografía…; ¿Puede ser una tipografía?

- Accessibility, medium (on `web:components/FitnessPanel.tsx:cc5f42be`): The dialog is announced as «Aptitud como tipografía» while its visible title is the question «¿Puede ser una tipografía?»: what is heard and what is read are different windows.
- Accessibility, medium (on `dialog.fitness`): Not opened here (its button is disabled for the organic piece). The walk gives another name than its title, and a button without a name while it works.
- **Answer.** Accepted by all. The dialog's name must be its visible title.
- **Decision: accepted as proposed**. Basis: Seven accept.

#### L156 · `P156` · {461} ms → Final image ready / Imagen final lista

- Type designer (Spanish), low: «Versión final» is what a foundry calls the release. Here it is an image.
- Translator, medium: «Versión final lista»: a fourth sense of versión.
- Accessibility, medium (on `web:modes/Lettering.tsx:c156e265`): «Plata» or «Plata: error» is the state of the final image; its explanation names a library.
- Accessibility, medium (on `panel.lt.bar.heavy`): «306 ms» and «Plata: error» are texts without role: the end and the failure of the final render are silent.
- Use: The time of the last draw is removed. / Se quita el tiempo del último dibujo.
- **Answer.** «Versión» is taken by the font's field, and what is ready is an image. It must be a status that is announced.
- **Decision: amended**. Basis: ES and TR; P009.

#### L157 · `P157` · [stage of the piece, no visible name] → Piece “{piece}”; Letters of the piece / Pieza «{piece}»; Letras de la pieza

- Accessibility, medium: «Lienzo» inside the main region «Lienzo», with a second canvas in the editor.
- **Answer.** The stage takes the name of the piece: "Canvas" would be the third on the page.
- **Decision: amended**. Basis: A11; three accept.


### Glossary terms

#### L275 · `lettering` · {'name': 'composición', 'onScreen': 9, 'seenByAgents': 1, 'examples': ['apps/web/src/lib/store.ts:17', 'apps/web/src/components/TopBar.tsx:213', 'apps/web/src/modes/Lettering.tsx:121']}, {'name': 'lettering', 'onScreen': 15, 'seenByAgents': 11, 'examples': ['apps/web/src/components/LetteringInspector.tsx:35', 'apps/web/src/components/LetteringInspector.tsx:32', 'apps/web/src/components/Chrome.tsx: → Lettering: A drawing of one word or phrase, made for one use, such as a logo or a title. / Lettering: Palabra o frase dibujada como una pieza única para un uso concreto. Subtítulo: «rotulación: logotipos y títulos».

- Type designer (Spanish), medium: My verdict: «Lettering» is right for the workspace; «Composición» is wrong, because composing is setting type. But the draft overstates the split between Spain and Latin America: Argentine authors equate the two words, so «rotulación» must be visible at first mention everywhere, not only for Spain. Best argument against: the audit removes Tester, Release and Overshoot for being English and then brings in a new English tab, when a Spanish word with a tradition exists and is understood on both sides of the Atlantic.
- First-time user, medium: The definition is very good; the word is not enough without it. As a label it means «letters» in English and a craft fashion in Spanish.
- **Answer.** Settled by ruling 2 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 2. Basis: 8 sources, 5 for its rivals; the owner prefers «Rotulación».
- Reason: It is what the trade calls it in Spanish (eight sources against five), «rotulación» reads as sign painting in part of Latin America, and the pair needs no translation. It is a trade loanword like «kerning», which also stays. «Rotulación» is defensible, not wrong, and the right fallback if the owner wants no English in the Spanish interface; «Composición» is wrong in either case, because it means typesetting.
- Strongest argument against: The interface is being cleaned of English, Spanish has a word that everybody can read, and to whoever is new «lettering» is a notebook craft or nothing.
- To overrule: "The Spanish interface speaks Spanish": then «Rotulación», with the subtitle «logotipos y títulos», and "Lettering" in English.

#### L276 · `piece` · {'name': 'pieza', 'onScreen': 35, 'seenByAgents': 6, 'examples': ['apps/web/src/modes/Lettering.tsx:69', 'apps/web/src/components/LetterRail.tsx:13', 'apps/web/src/components/LetterRail.tsx:18']}, {'name': 'piezas', 'onScreen': 13, 'seenByAgents': 3, 'examples': ['apps/web/src/components/Complete.tsx:43', 'apps/web/src/components/TopBar.tsx:213', 'packages/engine/src/complete/complete.ts:120']}, { → Piece: One word or phrase with its own letters, layout and finish. Outside its workspace: lettering piece. / Pieza: Una palabra o frase con sus letras, su disposición y su acabado. Fuera de su espacio: pieza de lettering.

- Type designer (Spanish), low: The word is good and neutral. The definition is that of the workspace; «pieza» needs to say that it is saved and editable.
- Type designer (English), low: My verdict is "piece", and "lettering piece" out of context; a lettering artist says it. Best argument against: alone on a button it says nothing, and it can be read as a part of a glyph. The entry lacks a definition.
- First-time user, low: English has no definition; Spanish copies «lettering».
- Translator, medium: Without its noun it says nothing in either language (a chess piece, a spare part). No English definition. Length: 260 % longer in Spanish.
- **Answer.** The missing definition is supplied; the Spanish one belonged to Lettering.
- **Decision: amended**. Basis: EN, ES, TR and 1ST.

#### L277 · `stroke-thickness-piece` · {'name': 'peso', 'onScreen': 33, 'seenByAgents': 15, 'examples': ['apps/web/src/modes/Tester.tsx:297', 'packages/lettering/src/breed-organic.ts:181', 'packages/lettering/src/schema.ts:94']} → Stroke thickness: How thick the main stroke of a piece is, in proportion to its size. Only in pieces. / Grosor del trazo: Lo grueso que es el trazo principal de una pieza, en proporción a su tamaño. Solo en piezas.

- Translator, low: «grosor del trazo» / «grosor de asta» are right to differ. The stroke-group entry would take the same words if my counter there is accepted: keep “main stroke” here.
- **Answer.** The clash foreseen depended on giving the same words to the group, which P028 does not do.
- **Decision: accepted as proposed**. Basis: TR, low severity; P146.

#### L278 · `finish` · {'name': 'acabado', 'onScreen': 8, 'seenByAgents': 3, 'examples': ['apps/web/src/modes/Lettering.tsx:147', 'apps/web/src/components/LetteringInspector.tsx:149', 'apps/web/src/modes/Lettering.tsx:182']}, {'name': 'mono', 'onScreen': 3, 'seenByAgents': 2, 'examples': ['packages/lettering/src/finishes.ts:18', 'apps/web/src/modes/Lettering.tsx:182', 'apps/web/src/components/LetteringInspector.tsx:150' → Finish: How the surface of a piece looks: Flat color, Engraved, Silver, Chrome, Liquid chrome. / Acabado: Cómo se ve la superficie de una pieza: Color plano, Grabado, Plata, Cromo, Cromo líquido.

- Translator, medium: “Finish” is first a verb on a button. Its values are nouns in one language and participles in the other (Engraved / Grabado is both).
- **Answer.** The word is a noun wherever it appears; no button uses it as a verb.
- **Decision: accepted as proposed**. Basis: TR; four accept P142.


### Labels, messages and behavior

#### L287 · `group.lt.liquida.tension` · Tensión → Contrast / Contraste

- Also: `lettering:liquid/style.ts:5fe9221a`
- Type designer (English), medium: Meaning unclear from the label. Its own hint begins «Contraste:». In curve drawing, tension is how full a curve is, another thing.
- Type designer (English), medium: Tension in curve drawing is the fullness of a curve. This is contrast, and its hint opens with that word.
- Type designer (Spanish), high (on `lettering:liquid/style.ts:5fe9221a`): The label is «Tensión» and its own hint opens with the right word: «Contraste». In Spanish «tensión» is the pull of a curve.
- **Answer.** Conceded: its own hint opens with the right word. It is the same idea as in the typeface parameters, so sharing the name is not a collision.
- **Decision: amended**. Basis: style.ts opened; EN and ES converge.

#### L288 · `lettering:liquid/style.ts:7c90c017` · Extensión → Width / Ancho

- Type designer (Spanish), medium: «Extensión» stretches the letters sideways: that is width. For type people «extensión» is also the character set.
- **Answer.** Conceded: «extensión» is also the character set.
- **Decision: amended**. Basis: ES; term width.

#### L289 · `group.lt.liquida.entries` · Entradas → Swashes. Hint: on the first letter and the last / Florituras. Ayuda: en la primera letra y en la última

- Also: `lettering:liquid/style.ts:d1358d79`
- Type designer (English), medium: Meaning unclear from the label. "Entries" would be read as records; swash is the term.
- Type designer (Spanish), medium (on `lettering:liquid/style.ts:d1358d79`): «Entradas» controls the entry and also the exit, and the hint calls them «rúbrica», which is a signature flourish.
- **Answer.** Conceded: "entries" are records, and a «rúbrica» is a signature. EN offers «Rúbricas» and ES «Florituras»; the second is the native reviewer's and avoids the signature.
- **Decision: amended**. Basis: EN and ES.

#### L290 · `group.lt.liquida.rhythm` · Ritmo → Difference between letters / Diferencia entre letras

- Also: `lettering:liquid/style.ts:bf58155b`
- Type designer (English), medium: Meaning unclear from the label. In type, rhythm is evenness; here a higher value makes the word more uneven, the opposite.
- Type designer (English), medium: Rhythm in type is regularity; the glossary says so of the mode («an even rhythm»). This slider makes neighbours differ, so more Rhythm gives a less even word. P032 touches the item only for sharing a name.
- Type designer (Spanish), high (on `lettering:liquid/style.ts:bf58155b`): «Ritmo» here raises how much letters differ. In the trade good rhythm is regularity, so the slider works backwards from its name.
- **Answer.** Conceded: the slider works against its name. «Irregularidad» is taken by another parameter (P068) and "variation" by OpenType, so the name says what grows.
- **Decision: amended**. Basis: EN and ES converge on the fault; P068.

#### L291 · `lettering:liquid/style.ts:4943f899` · Fusión → Letter fusion; Finish fusion / Fusión de las letras; Fusión del acabado

- Type designer (Spanish), medium: Two knobs «Fusión» exist, one of the letters and one of the finish, with nearly the same hint.
- **Answer.** Conceded: two sliders with one name on one screen.
- **Decision: amended**. Basis: ES.

#### L292 · `lettering:schema.ts:4b0eaf1e` · Enlace → Type of link: bridge to claw / Tipo de enlace: de puente a garra

- Type designer (Spanish), medium: «Enlace» goes from bridge to claw: it is a kind, not an amount. Raising it does not link more.
- **Answer.** Conceded: it chooses a kind; more is not more link.
- **Decision: amended**. Basis: ES.

#### L293 · `group.lt.estilo.field` · Campo → Clear counters; Reach / Despejar las contraformas; Distancia

- Also: `lettering:schema.ts:9c034704`
- Type designer (English), medium: Meaning unclear from the label. Field is the mechanism; the effect is open counters.
- Type designer (Spanish), medium (on `lettering:schema.ts:9c034704`): «Campo» and «Alcance» say nothing alone. The first is a push of the counters on what grows.
- **Answer.** Conceded: the label names a mechanism; what one sees is clear counters.
- **Decision: amended**. Basis: EN and ES.

#### L294 · `group.lt.estilo.silk` · Seda → Web variety. Hint: 0 = the same web everywhere; higher = each its own, older and more torn / Variedad de las telarañas. Ayuda: 0 = todas iguales; más = cada una distinta, más vieja y más rota

- Also: `lettering:schema.ts:96764a95`
- Type designer (English), medium: Meaning unclear from the label. Silk says neither variety nor age, the two things it changes.
- Type designer (Spanish), medium (on `lettering:schema.ts:96764a95`): «Seda» hides two effects, the shape of the web and its age.
- **Answer.** Both are right that «Seda» says neither effect. "Variety" leaves out the age and «desgaste» the variety, so the label takes the first and the hint the second.
- **Decision: amended**. Basis: EN and ES.

#### L295 · `lettering:skins/eco.ts:27b1da9d` · Caída → Ring evenness. Hint: 1 = all alike / Igualdad de los anillos. Ayuda: 1 = todos iguales

- Type designer (Spanish), medium: «Caída» with 1 = no fall: the same reversed number as the joins. F07 has a twin here that the draft does not list.
- **Answer.** Conceded: the same reversed number as in the joins.
- **Decision: amended**. Basis: ES; F07.

#### L296 · `lettering:skins/facetas.ts:90bed20c` · Filo → Facet shape / Forma de las facetas

- Type designer (Spanish), medium: «Filo» suggests sharpness; it decides the figure of the cut, from a rhombus to a square.
- **Answer.** Conceded: it sets a figure, not sharpness.
- **Decision: amended**. Basis: ES.

#### L300 · `group.lt.estilo.noise` · Ruido → Natural tremor / 0 = regular waves; 1 = irregular / Temblor natural / 0 = ondas regulares; 1 = irregulares

- Type designer (English), medium: Meaning unclear from the label. It sets the kind of tremor, not its amount; Noise promises amount.
- **Answer.** Conceded: "noise" promises an amount and this is a kind.
- **Decision: amended**. Basis: EN.
- **Settled.** Natural tremor stands over the wording of the low-severity entries. Messages: `lettering.organic.tremor.label`, `lettering.organic.tremor.hint`.

#### L301 · `group.lt.acabado.intensity` · Intensidad → By finish: Line density / Finish contrast / Shine / Black reflections / Según el acabado: Densidad de las líneas / Contraste del acabado / Brillo / Reflejos negros

- Type designer (English), medium: Meaning unclear from the label. One label for four effects and, in one finish, none.
- **Answer.** Conceded: one label for four effects. The plan must register the label with each finish and hide it where it does nothing.
- **Decision: recorded for the plan**. Basis: EN; P151.

#### L304 · `lettering:schema.ts:1763e592` · colour must be #rrggbb → Use up to {n} characters. / That name is already in use: choose another. / Write the color like this: #ff8800. / Escribe como mucho {n} caracteres. / Ese nombre ya existe: elige otro. / Escribe el color así: #ff8800.

- First-time user, medium: Limits on names, texts and colours, in English (15 texts; the verdict is for the pattern). «colour must be #rrggbb», «at most {text} characters», «repeated names»: rules without saying what I typed wrong, and in English inside a Spanish screen.
- **Answer.** Conceded: limits need words for people. The English text stays in the contract with the agents and the interface builds its own from the code.
- **Decision: recorded for the plan**. Basis: 1ST; owner's rule: agents receive English.

#### L307 · `server:lettering/raster.ts:142a6e20` · Render exceeded the {0} s budget: lower the canvas, width or growth → This piece has too much detail to draw. Lower Growth or Web density, or use a shorter word. / Esta pieza tiene demasiado detalle para dibujarla. Baja «Crecimiento» o «Densidad de la telaraña», o usa una palabra más corta.

- First-time user, medium: Pieces too complex, in English (4 texts; the verdict is for the pattern). «lower grow or web»: the controls on screen are «Crecimiento» and «Telaraña». The advice is good and I cannot find what it names.
- Translator, medium: Shown on the stage of the piece in English.
- **Answer.** Conceded: the advice must use the names on the screen. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: 1ST.

#### L312 · `web:modes/Lettering.tsx:7541f2c7, web:modes/Lettering.tsx:37d76c7f, web:modes/Lettering.tsx:fd3c9984` · El servidor tiene la rev {rev} de “{name}”, que no incluye tus últimos cambios. / Usar la del servidor / Mantener la mía → “{name}” was changed elsewhere while you were editing (revision {n}). If you use that one, you lose your unsaved changes and can’t undo it. / «{name}» se cambió en otro sitio mientras la editabas (revisión {n}). Si usas esa, pierdes tus cambios sin guardar y no se puede deshacer.

- Also: `web:modes/Lettering.tsx:7541f2c7`
- Destructive actions, high: Same two buttons on a lettering piece, opposite consequence. After «Usar la del servidor» the unsaved text was gone, undo went from 2 to 0 steps and Cmd Z did nothing; no message. Someone who learnt on a typeface that this can be undone loses work here with the same label.
- First-time user, high (on `web:modes/Lettering.tsx:7541f2c7`): The same conflict in a piece (1 texts; the verdict is for the pattern). «El servidor tiene la rev {rev} de “{name}”, que no incluye tus últimos cambios.» The button «Usar la del servidor» drops my changes, and here ⌘Z does not bring them back: the choice clears the undo list (apps/web/src/lib/lettering.ts:280). Nothing warns me. In the typeface the same words can be undone.
- Translator, medium (on `web:modes/Lettering.tsx:7541f2c7`): English quotes in Spanish.
- **Answer.** Conceded: the same button that can be undone on a typeface empties undo on a piece. The plan must keep an undo step. Until then the text says the loss. The translator’s placeholders and plural forms apply to this text.
- **Decision: recorded for the plan**. Basis: lettering.ts:280 opened; DES and 1ST converge.

#### L316 · `web:lib/criadero-lettering.ts:57e37f56` · La propuesta era para «{piece}», pero ahora está abierta otra pieza: no se ha creado. Vuelve a «{piece}» y guárdala otra vez. → Your typeface changed meanwhile, so nothing was applied. Here is a new set, made from how it is now. / Your typeface changed meanwhile, so no proposal was created. Here is a new set, made from how it is now. / The proposal was for “{piece}”, but another piece is open now, so it was not created. Open “{piece}” and save it again. / Tu tipografía cambió mientras tanto y no se aplicó nada. Aquí tienes una camada nueva, hecha a partir de cómo está ahora. / Tu tipografía cambió mientras tanto y no se creó ninguna propuesta. Aquí tienes una camada nueva, hecha a partir de cómo está ahora. / La propuesta era para «{piece}», pero ahora hay otra pieza abierta, así que no se creó. Abre «{piece}» y guárdala otra vez.

- First-time user, medium: A variant that could not be applied (8 texts; the verdict is for the pattern). The «what happened» is good. «La cría era para…», «mientras criabas: la camada se rehace» needs the animal vocabulary. «guárdalos» does not say where.
- **Answer.** Conceded in part: the sentence loses the animal words; «camada» stays, because it is the name of the set.
- **Decision: amended**. Basis: 1ST; P114.
- **Settled.** The wording belonged to other rows of the same pattern. The row cited is about another piece being open; when the typeface changed, applying and proposing each have their own message. Messages: `breeding.apply.stale.error`, `breeding.propose.stale.error`, `breeding.propose.otherPiece.error`.

#### L317 · `web:lib/criadero-lettering.ts:3d530343` · La pieza cambió después de aplicar «{label}»: deshazlo con ⌘Z en el lienzo. → Not undone: you made other changes afterwards. {shortcut} undoes those first, then “{action}”. / No se ha deshecho: después hiciste otros cambios. {shortcut} deshace primero esos y luego «{action}».

- First-time user, high: Undo that does not undo (2 texts; the verdict is for the pattern). «La fuente cambió después de aplicar «{label}»: deshazlo con ⌘Z.» I pressed Undo, nothing was undone, and ⌘Z will first undo my LATER change, not this one (criadero-fuente.ts:149-154 compares the last history entry). The text does not say so.
- Translator, medium (on `web:lib/criadero-fuente.ts:6e5758e8`): ⌘ is typed in the text: wrong on Windows and Linux, which other strings solve with {MOD}.
- **Answer.** Conceded: ⌘Z will first undo other things, and that must be said. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: 1ST.

#### L337 · `web:modes/Lettering.tsx:f4a030e6` · PNG y PDF necesitan el servidor → {canSaveSvg, select, yes {PNG and PDF need the lab to be connected. You can save an SVG.} other {PNG and PDF need the lab to be connected. Connect it and try again.}} / {canSaveSvg, select, yes {Para guardar en PNG o PDF hace falta conexión con el laboratorio. Puedes guardar un SVG.} other {Para guardar en PNG o PDF hace falta conexión con el laboratorio. Conéctalo e inténtalo de nuevo.}}

- First-time user, medium: Exporting a piece (4 texts; the verdict is for the pattern). «PNG y PDF necesitan el servidor», «Fuente aún no cargada», «local». I press PDF and am told about a server.
- **Answer.** Conceded: a button that cannot work must say so before the click, and offer what does.
- **Decision: amended**. Basis: 1ST.
- **Settled.** With Silver and Chrome the SVG also needs the lab. Messages: `lettering.export.offline.error`.

#### L364 · `web:components/LetteringInspector.tsx:29ce2309~1` · Caja → Letter case / Mayúsculas y minúsculas

- Accessibility, medium: «Caja» is trade jargon and in Spanish also a box; heard alone nothing says capitals.
- **Answer.** Conceded: «Caja» is jargon and says box first.
- **Decision: amended**. Basis: A11.

#### L376 · `web:components/LetterRail.tsx:9eefbf7d` · {ch} · letra {0} → {char}, letter {n} / {char}, letra {n}

- Also: `panel.lt.rail.letter`
- Accessibility, high: The buttons of «nasqa» are «n, a, s, q, a»: the two «a» have the same name and only the tooltip numbers them.
- Accessibility, high (on `panel.lt.rail.letter`): In «nasqa» two buttons are «a»; the position is only in the description.
- **Answer.** Conceded: in “nasqa” two buttons have the same name.
- **Decision: amended**. Basis: A11.

#### L412 · `web:lib/lettering.ts:8e146be7, web:lib/lettering.ts:877534ab, web:components/LetteringInspector.tsx:e62b0709` · No se pudo guardar{0}: {why}. Los cambios siguen sin guardar; pulsa Guardar para reintentar. / No se pudo guardar: {why}. Reintentando… / sin guardar → Couldn’t save the piece: {reason}. Your changes exist only in this window: don’t close or reload it. Try again / No se pudo guardar la pieza: {reason}. Tus cambios solo están en esta ventana: no la cierres ni la recargues. Reintentar

- Destructive actions, high: Action: close or reload with an unsaved piece. «Los cambios siguen sin guardar; pulsa Guardar para reintentar» and «Reintentando…» suggest that waiting is safe. Reloading asked nothing and the edit was gone afterwards, without a word. The typeface does ask in the same case.
- **Answer.** Conceded: "press Save to try again" suggests that waiting is safe, and closing asks nothing. The plan must warn before closing.
- **Decision: recorded for the plan**. Basis: DES reproduced it.

#### L415 · `web:lib/lettering.ts:18f07d54, web:modes/Lettering.tsx:8f9f7399, web:components/LetteringInspector.tsx:8f9f7399` · Propuesta de lettering aceptada. / Aceptar → Accepting replaces the whole piece, with anything you changed after this proposal. You can’t undo it. / Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta. No se puede deshacer.

- Destructive actions, high: Action: accept a proposal on a piece. «Propuesta de lettering aceptada.» hides three losses: the unsaved edit was discarded (text «horas» became «nasqa»), all undo steps went, and a newer revision saved by somebody else was overwritten, because the proposal writes the whole piece as it was when it was made. The same verb on a typeface saves first and can be undone.
- **Answer.** Conceded: accepting on a piece drops unsaved edits and undo. The plan must save first and leave one undo step, as on a typeface (P158).
- **Decision: recorded for the plan**. Basis: lettering.ts:299-306 opened.

#### L422 · `panel.lt.bar.piece` · {nombre} / + Nueva… → (no wording: behavior or note)

- Destructive actions, medium: Pieces cannot be deleted or renamed from the lab. The dialog of a typeface speaks of «sus piezas», so somebody will look for how to delete one and find no answer.
- **Answer.** Conceded: a missing function, not copy. The plan should decide on removing and renaming pieces; until then no text should suggest that it can be done.
- **Decision: recorded for the plan**. Basis: DES.

#### L427 · `panel.lt.bar.piece` · {nombre} / + Nueva… → {author} updated “{piece}”. Your undo steps are gone. / {author} actualizó «{piece}». Ya no puedes deshacer los pasos anteriores.

- Destructive actions, medium: When an agent saves a piece you have open, the new state comes in and the undo steps go without a message; a typeface does show who and offers Deshacer.
- **Answer.** Conceded: a typeface tells who changed it and a piece does not. The plan must bring both to the same behavior.
- **Decision: recorded for the plan**. Basis: DES.

#### L467 · `web:components/Encargos.tsx:76d1304d` · Lo piden: {pieces}. {0} / Clic: descartar / Descartado. Clic: volver a pedir → {status, select, asked {Used in {pieces, list, quoted}. Click to dismiss it.} other {Used in {pieces, list, quoted}. Dismissed; click to ask for it again.}} / {status, select, asked {En {pieces, list, quoted}. Haz clic para descartarla.} other {En {pieces, list, quoted}. Está descartada; haz clic para volver a pedirla.}}

- Translator, medium: «Lo piden» agrees with a character, «Descartado» with the order: the gender follows a noun that is not in the string. P153 calls them «Letras por dibujar», feminine: all of these change.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message. The names in it follow P153.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** A dismissed letter stays in the list, so «quitarla de la lista» was false. Messages: `lettering.lettersToDraw.letter.description`.

#### L468 · `web:components/FitnessPanel.tsx:6e2456b9` · Crea un proyecto nuevo con estas letras. La pieza no cambia.{0} / Release queda bloqueado hasta dibujar las {owed} que faltan. → Creates a new typeface from these letters. The piece does not change. {count, plural, =0 {} one {You cannot export it until you draw the missing letter.} other {You cannot export it until you draw the # missing letters.}} / Crea una tipografía nueva con estas letras. La pieza no cambia. {count, plural, =0 {} one {No podrás exportarla hasta dibujar la letra que falta.} other {No podrás exportarla hasta dibujar las # letras que faltan.}}

- Translator, medium: «las 1 que faltan».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L504 · `web:components/LetteringInspector.tsx:eff2c496` · {name} · {0} / guardando… / sin guardar / rev {saved} → {state, select, saving {{piece} · Saving…} dirty {{piece} · Not saved} other {{piece} · Saved}} / {state, select, saving {{piece} · Guardando…} dirty {{piece} · Sin guardar} other {{piece} · Guardada}}

- Translator, medium: «sin guardar» is invariable by luck; “unsaved” in French agrees with the piece.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message. Where it overlaps with entry L412, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L505 · `web:components/LetteringInspector.tsx:fefcaf95` · Viendo una / propuesta / ; los controles se activan al salir. → You are looking at a &lt;b&gt;proposal&lt;/b&gt;. The controls come back when you leave it. / Estás viendo una &lt;b&gt;propuesta&lt;/b&gt;. Los controles vuelven cuando salgas.

- Translator, medium: The article «una» fixes a gender for a noun in another row.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L506 · `web:components/LetteringInspector.tsx:72bc7068` · En el / Criadero / : eliges crías en el lienzo; los controles vuelven al salir. Lo que guardes aparece aquí como propuesta. → &lt;b&gt;Breeding&lt;/b&gt; mode: pick variants on the canvas. The controls come back when you leave, and whatever you save appears here as a proposal. / Modo &lt;b&gt;Criadero&lt;/b&gt;: elige variantes en el lienzo. Los controles vuelven al salir, y lo que guardes aparece aquí como propuesta.

- Translator, medium: «En el» + name: “Evolve” is a verb and takes no article.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L507 · `web:components/LetteringInspector.tsx:2b178191` · Clic en una letra para elegirla, arrastra para moverla. / R / otra semilla, / C (and 1 more) → Click a letter to select it, and drag it to move it. &lt;kbd&gt;R&lt;/kbd&gt; shuffles it; &lt;kbd&gt;C&lt;/kbd&gt; opens “Breeding”. / Haz clic en una letra para elegirla y arrástrala para moverla. &lt;kbd&gt;R&lt;/kbd&gt; la cambia al azar; &lt;kbd&gt;C&lt;/kbd&gt; abre «Criadero».

- Translator, medium: Telegraphic pieces («R» «otra semilla,») with no verb to translate.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements; the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L508 · `web:components/LetteringInspector.tsx:c9428f2d` · Restablecer {label} → Reset: {parameter} / Restablecer: {parameter}

- Translator, medium: Verb + translated label without an article, in four files, three of them saved. «Restablecer Ancho»: Spanish needs «el ancho». The colon form is grammatical in every language. When it goes back to the saved value the verb is «Volver a lo guardado: {parameter}» / “Revert to saved: {parameter}” (P056).
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role. The names in it follow P056.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L509 · `web:components/LetteringInspector.tsx:ab31a660` · Línea base: {label} → Baseline: {shape} / Línea base: {shape}

- Translator, medium: Saves the name of an option.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L510 · `web:components/LetteringInspector.tsx:0adc3083` · {title}: edición nueva → {section}: switch to the new edition / {section}: pasar a la edición nueva

- Translator, medium: «edición» also means “editing” here (command palette group «Edición»): note needed.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L511 · `web:components/LetteringInspector.tsx:41543b19` · Letra {0} · “{ch}” → Letter {position} · “{char}” / Letra {position} · «{char}»

- Translator, medium: English quotes in a Spanish string; everywhere else it is «».
- **Answer.** Conceded: each language brings its own quotation marks, inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L512 · `web:components/LetteringInspector.tsx:3ce2702a` · Semilla {seed} / global → {own, select, yes {Seed {seed}} other {The piece’s seed}} / {own, select, yes {Semilla {seed}} other {La semilla de la pieza}}

- Translator, medium: «Semilla global»: a word in the place of a number, and in English it goes before the noun.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L513 · `web:components/LetteringInspector.tsx:d8721cb6` · Otra semilla: letra {0} → Letter {position}: shuffled / Letra {position}: cambiada al azar

- Translator, medium: Two copies, saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L514 · `web:components/LetteringInspector.tsx:feeedb94` · Restablecer letra {0} → Letter {position}: adjustments removed / Letra {position}: ajustes quitados

- Translator, medium: Two copies, saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L562 · `web:lib/criadero-lettering.ts:57e37f56` · La propuesta era para «{piece}», pero ahora está abierta otra pieza: no se ha creado. Vuelve a «{piece}» y guárdala otra vez. / La cría era para «{piece}», pero ahora está abierta otra pieza: no se ha aplicado. → The proposal was for “{piece}”, but another piece is open now, so it was not created. Open “{piece}” and save it again. / The variant was for “{piece}”, but another piece is open now, so it was not applied. / La propuesta era para «{piece}», pero ahora hay otra pieza abierta, así que no se creó. Abre «{piece}» y guárdala otra vez. / La variante era para «{piece}», pero ahora hay otra pieza abierta, así que no se aplicó.

- Translator, medium: Built from `La propuesta era para «{piece}», pero ahora está a` + `La cría era para «{piece}», pero ahora está abiert`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: it is one sentence and is kept as one. Where it overlaps with entry L316, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L577 · `web:lib/lettering.ts:ae9ef189` · Deshacer: {label} / Rehacer: {label} → Undid: {action} / Redid: {action} / Se deshizo: {action} / Se rehízo: {action}

- Translator, medium: Written twice (store.ts, lettering.ts), and saved: a history line that reads «Deshacer: Restablecer Ancho». Save { op: 'undo', of: &lt;code&gt; }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** One answer with L788: a line of the history tells what happened. “Undo” is only the button. Messages: `history.undone`, `history.redone`.

#### L578 · `web:lib/lettering.ts:a1bb01cc` · el servidor tardó demasiado / no hay conexión con el servidor / el servidor falló ({o}) / el servidor lo rechazó ({o}): {errText} (and 6 more) → {cause, select, timeout {The lab took too long.} network {There is no connection to the lab.} server {Something failed in the lab.} other {The lab refused it.}} / Couldn’t save the piece. {reason} Trying again… Your changes exist only in this window: don’t close or reload it. / {attempts, plural, one {Couldn’t save the piece.} other {Couldn’t save the piece after # attempts.}} {reason} Your changes exist only in this window: don’t close or reload it. Press “Save” to try again. / Couldn’t load the lettering. {reason} / Couldn’t open the typeface. {reason} / Couldn’t open “{piece}”. {reason} / {cause, select, timeout {El laboratorio tardó demasiado.} network {No hay conexión con el laboratorio.} server {Algo falló en el laboratorio.} other {El laboratorio lo rechazó.}} / No se pudo guardar la pieza. {reason} Reintentando… Tus cambios solo están en esta ventana: no la cierres ni la recargues. / {attempts, plural, one {No se pudo guardar la pieza.} other {No se pudo guardar la pieza tras # intentos.}} {reason} Tus cambios solo están en esta ventana: no la cierres ni la recargues. Pulsa «Guardar» para reintentar. / No se pudo cargar el lettering. {reason} / No se pudo abrir la tipografía. {reason} / No se pudo abrir «{piece}». {reason}

- Translator, high: A lowercase clause is spliced after a colon in five sentences; «lo rechazó» has a pronoun with no antecedent once spliced into «No se pudo abrir el proyecto». Two sentences side by side, what failed and why, need no agreement.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L412, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** No status codes in an error: they go in the detail. Messages: `app.error.cause`, `lettering.save.retrying.error`, `lettering.save.failed.error`, `lettering.loadFailed.error`, `projects.openFailed.toast`, `lettering.openFailed.error`.

#### L579 · `web:lib/lettering.ts:86f905e6` · {String} propone lettering: {String2} / Un agente → {hasAuthor, select, yes {{author} proposes a lettering change: {title}} other {An agent proposes a lettering change: {title}}} / {hasAuthor, select, yes {{author} propone un cambio en el lettering: {title}} other {Un agente propone un cambio en el lettering: {title}}}

- Translator, medium: {author} prints an id (agent:mcp).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L626 · `web:modes/Lettering.tsx:c9342d13` · Componer con {family} → New piece with “{family}” / Nueva pieza con «{family}»

- Translator, medium: «Componer» (P139); in Spanish it is also «to typeset».
- **Answer.** Conceded: «componer» is typesetting. The wording is that of the other button for the same act.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** A family named in a sentence goes in quotation marks. Messages: `lettering.new.fromTypeface.title`.

#### L627 · `web:modes/Lettering.tsx:da3b47e9` · Acabado {label} → Finish: {finish} / Acabado: {finish}

- Translator, medium: “Finish” is also a verb (“Finish Silver”). Colon and note.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L628 · `web:modes/Lettering.tsx:1ddf8c10` · {finishLabel} (navegador) / {finishLabel}: error → {state, select, ready {Final image ready} drawing {Drawing the final image…} live {Live preview of the {finish} finish} other {Couldn’t draw the final image}} / {state, select, ready {Imagen final lista} drawing {Dibujando la imagen final…} live {Vista en vivo del acabado {finish}} other {No se pudo dibujar la imagen final}}

- Translator, medium: «Plata (navegador)» states a place for a state.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** One message for the four states of the final image, as in names.md. Messages: `lettering.finalImage.status`.

#### L629 · `web:modes/Lettering.tsx:306d02e3` · {char} · letra {0} (arrastra para mover, R para otra semilla) → {char}, letter {position}. Drag it to move it; &lt;kbd&gt;R&lt;/kbd&gt; shuffles it. / {char}, letra {position}. Arrástrala para moverla; &lt;kbd&gt;R&lt;/kbd&gt; la cambia al azar.

- Translator, medium: Today `{char} · letra {0} (arrastra para mover, R para ot`: a shortcut is mixed with the words.
- **Answer.** Conceded: the shortcut is typed for one system; one formatter prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L630 · `web:modes/Lettering.tsx:0f9ceb70` · {char}: encargada, aún sin dibujo. No se exporta. → “{char}” has no drawing yet. It is not exported. / «{char}» no tiene dibujo todavía. No se exporta.

- Translator, medium: «encargada»: gender of «letra» for a character.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L631 · `web:modes/Lettering.tsx:602a8cf6` · Mover letra {0} → Letter {position}: move / Letra {position}: mover

- Translator, medium: «Mover letra 3» here and «Restablecer letra 3», «Letra 3: Peso» there.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L632 · `web:modes/Lettering.tsx:418b8a55` · Propuesta de lettering de {author}: {title} / un agente / sin título → {hasAuthor, select, yes {Preview of the proposal by {author}: {title}} other {Preview of the proposal: {title}}} / {hasAuthor, select, yes {Vista previa de la propuesta de {author}: {title}} other {Vista previa de la propuesta: {title}}}

- Translator, medium: Two fallbacks spliced in one sentence. If the title is missing, use «Propuesta sin título» as a message of its own.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L633 · `web:modes/Lettering.tsx:4f410372` · Sin dibujo todavía: / · No aparecen en la pieza ni al exportarla. → {count, plural, one {This letter has no drawing: {letters, list, quoted}. It is not in the piece or in its export.} other {These letters have no drawing: {letters, list, quoted}. They are not in the piece or in its export.}} / {count, plural, one {Esta letra no tiene dibujo: {letters, list, quoted}. No aparece en la pieza ni al exportarla.} other {Estas letras no tienen dibujo: {letters, list, quoted}. No aparecen en la pieza ni al exportarla.}}

- Translator, medium: The verb «aparecen» has its subject between the two rows, and is plural for one letter.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** Each letter in quotation marks. Messages: `lettering.undrawnLetters.status`.

#### L685 · `lettering:breed-liquid.ts:3f7c6e4e` · Mandos: {moved}. / sin cambios → {hasChanges, select, yes {Parameters: {changes, list}.} other {The parameters do not change.}} / {hasChanges, select, yes {Parámetros: {changes, list}.} other {Los parámetros no cambian.}}

- Translator, medium: «Mandos» is a third word for parameter (P044). {changes} holds labels and numbers: save keys and values.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. The names in it follow P044.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L686 · `lettering:breed-liquid.ts:17b11883` · Semilla {seed}→{seed2}. → Seed: was {from}, now {to}. / Semilla: antes {from}, ahora {to}.

- Translator, medium: An arrow inside a sentence.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L687 · `lettering:breed-liquid.ts:fdb653c6` · Letras con otra semilla o variante: {letters}. → Letters with another seed or form: {letters, list}. / Letras con otra semilla o forma: {letters, list}.

- Translator, medium: «variante» is what P114 calls the whole candidate: here it is a form of the letter.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role. The names in it follow P114.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L688 · `lettering:breed-organic.ts:e940fe9b` · Espejo {0}. / activado / desactivado → {on, select, yes {Mirror: On.} other {Mirror: Off.}} / {on, select, yes {Espejo: Sí.} other {Espejo: No.}}

- Translator, medium: «activado» agrees with «Espejo»: with «Simetría» (the label elsewhere) the pair breaks.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L689 · `lettering:breed-organic.ts:2edc8e53` · Corrientes del crecimiento {0}. / a {amount} / apagadas → {on, select, yes {Growth currents: {amount, number}.} other {Growth currents off.}} / {on, select, yes {Corrientes del crecimiento: {amount, number}.} other {Corrientes del crecimiento apagadas.}}

- Translator, medium: A preposition and a number, or a participle, in one slot.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L690 · `lettering:species/breeding.ts:cc06ab16` · Fijar la letra {0} ({ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra → Keep letter {position} (“{char}”) fixed: its form passes unchanged to every variant, and with it the word’s seed. / Dejar fija la letra {position} («{char}»): su forma pasa igual a todas las variantes, y con ella la semilla de la palabra.

- Translator, medium: Same text twice in one file.
- **Answer.** Conceded: the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L691 · `lettering:species/breeding.ts:de7aa339` · El pincel no dibuja ninguna letra de «{text}»: no hay nada que criar. / Líquida no dibuja ninguna letra de «{text}»: no hay nada que criar. → {species, select, organic {The organic letters include none of the characters in “{text}”, so there are no variants to make.} other {The liquid letters include none of the characters in “{text}”, so there are no variants to make.}} / {species, select, organic {Las letras orgánicas no incluyen ninguna de «{text}», así que no hay variantes posibles.} other {Las letras líquidas no incluyen ninguna de «{text}», así que no hay variantes posibles.}}

- Translator, medium: «nada que criar» depends on the breeding image, which English drops (P113).
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the same message is written in several places; it becomes one key for each role. The names in it follow P113.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L692 · `lettering:species/breeding.ts:81a7c9c2` · Mandos ±{Math} % · {letters} letras de media{0} / · semilla nueva {Math} % → {newSeed, select, yes {Parameters ±{amount, percent} · {letters} letters on average · new seed {seed, percent}} other {Parameters ±{amount, percent} · {letters} letters on average}} / {newSeed, select, yes {Parámetros ±{amount, percent} · {letters} letras de media · semilla nueva {seed, percent}} other {Parámetros ±{amount, percent} · {letters} letras de media}}

- Translator, medium: «1 letras de media»; average may be 1.5, whose plural category is not that of 1.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L728 · `lettering:skins/edge.ts:5d33e0bc` · más de {edges} tramos de contorno / más de {crossings} cruces / más de {thorns} púas → {count, plural, other {It has more than # contour segments.}} / It has more than {max, number} crossings. / It has more than {max, number} spikes. / {count, plural, other {Tiene más de # tramos de contorno.}} / Tiene más de {max, number} cruces. / Tiene más de {max, number} púas.

- Translator, medium: Noun phrases joined with « ; » in checks.ts:310. «cruces» is also crosses.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** Whole sentences, listed as reasons in L716. Messages: `engine.draw.undressed.segments.reason`, `engine.draw.undressed.crossings.reason`, `engine.draw.undressed.spikes.reason`.

#### L729 · `lettering:skins/hueso.ts:0b8c5811` · en {heavy} casi cierra los blancos de a, e y g / y / Con estas letras, {why}. / , y → {problem, select, flat {It does not suit these letters: it evens out thick and thin strokes.} heavy {In {masters, list} it nearly closes the counters of “a”, “e” and “g”.} other {It does not suit these letters: it evens out thick and thin strokes, and in {masters, list} it nearly closes the counters of “a”, “e” and “g”.}} / {problem, select, flat {Con estas letras no queda bien: iguala los trazos gruesos y los finos.} heavy {En {masters, list} casi cierra las contraformas de la «a», la «e» y la «g».} other {Con estas letras no queda bien: iguala los trazos gruesos y los finos, y en {masters, list} casi cierra las contraformas de la «a», la «e» y la «g».}}

- Translator, medium: Joined with «, y » between whole clauses and « y » between names, neither of which becomes «e» («Light y Italic»). Each reason must be a sentence with a code.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** There are three cases: it can also happen both ways at once. Messages: `parameters.skin.bone.caution`.

#### L730 · `lettering:species/fitness.ts:8dd7a633` · Sin tinta al aislarlas: {empty} / El ojo se cierra a {TEXT_PX} px: {blind} / Un trazo tan fino que a {TEXT_PX} px se pierde: {thin}. Bien para titulares. / Cada letra se sostiene sola y sus ojos siguen abiertos a {TEXT_PX} px. → No ink on their own: {letters, list} / The counter closes up at {size} px: {letters, list} / A stroke so thin that it is lost at {size} px: {letters, list}. Fine for headlines. / Every letter stands on its own and its counters stay open at {size} px. / Sin tinta por separado: {letters, list} / La contraforma se cierra a {size} px: {letters, list} / Un trazo tan fino que se pierde a {size} px: {letters, list}. Vale para titulares. / Cada letra se sostiene sola y sus contraformas siguen abiertas a {size} px.

- Translator, medium: «ojo» (eye) is right in the trade and opaque outside; the glossary says contraforma. Only «falla» details are joined with spaces in app.ts:98.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L731 · `lettering:species/fitness.ts:41847b13` · Faltan caracteres básicos: {basic} / {covered} de {total} de Latin Core. Por dibujar: {missing}{0} / … / Latin Core completo: {total} caracteres. → Basic characters are missing: {letters, list} / {done} of {total} Latin Core characters. Still to draw: {letters, list} / Latin Core complete: {total} characters. / Faltan caracteres básicos: {letters, list} / {done} de {total} caracteres de Latin Core. Por dibujar: {letters, list} / Latin Core completo: {total} caracteres.

- Translator, medium: «…» is glued when there are more than 40: the list formatter must say how many are left.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L732 · `lettering:species/fitness.ts:593d695f` · El lector las toma por la misma letra: {same} / Se distinguen, pero se parecen: {close} → A person reading could take them for the same letter: {pairs, list} / They can be told apart, but look alike: {pairs, list} / Quien lee las tomaría por la misma letra: {pairs, list} / Se distinguen, pero se parecen: {pairs, list}

- Translator, medium: «El lector» is the machine that measures and also a person who reads: a translator cannot know. Note, or «La medición las toma…».
- **Answer.** Conceded: «el lector» was the machine that measures. The sentence speaks of a person, as the result is meant.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L733 · `lettering:species/forms.ts:3dd1dd30` · Esqueleto {0}, brote {1} / Brote {0} / Forma {0} → {sprout, select, none {Skeleton {skeleton}} other {Skeleton {skeleton}, sprout {sprout}}} / Sprout {sprout} / Form {form} / {sprout, select, none {Esqueleto {skeleton}} other {Esqueleto {skeleton}, brote {sprout}}} / Brote {sprout} / Forma {form}

- Translator, medium: The plural mark is a false alarm (it chooses a pattern). «Brote» is shoot, outbreak and bud: note.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L734 · `lettering:species/project.ts:37531462` · Tipografía nacida de la pieza «{name}» ({label}, semilla {seed}). → Typeface made from the piece “{piece}” ({species}, seed {seed}). / Tipografía nacida de la pieza «{piece}» ({species}, semilla {seed}).

- Translator, high: Saved as the description, which also goes into the font file, and shown as {born} in Variations.tsx:148. In English on disk it would show an English sentence in the Spanish interface. Save { from: 'piece', piece, species, seed } and leave the description to the designer.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L751 · `server:lettering/tools.ts:48a220d4` · Compose "{text}" / Reroll letter {index} ("{0}") → New piece “{text}” / Letter {position} (“{char}”): shuffled / Nueva pieza «{text}» / Letra {position} («{char}»): cambiada al azar

- Translator, medium: English saved titles shown to a Spanish reader; {index} counts from 0 and the interface counts from 1.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L766 · `server:lettering/encargos.ts:a511543b` · unknown letters "{id}" / pedido / dibujado → {status, select, asked {To draw} discarded {Dismissed} other {Drawn}} / “{id}” is not a source of letters. Use liquid, organic or font-'&lt;'project id&gt;. / {status, select, asked {Por dibujar} discarded {Descartada} other {Dibujada}} / «{id}» no es un origen de letras. Usa liquid, organic o font-'&lt;'id del proyecto&gt;.

- Translator, medium: «pedido» and «dibujado» are Spanish ids in the data and in the tool’s contract (list_commissions): they stay on disk; print a label.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The status descartado would have been read as “Drawn”. Messages: `lettering.commission.status.label`, `server.error.lettersUnknown`.

#### L767 · `server:lettering/store.ts:c8a14135` · invalid composition name "{name}" / invalid project id "{base}" / composition "{name}" does not exist yet: patch.text is required to create it / index {index} is past the end of "{text}" (and 1 more) → “{name}” will not work as a name. / «{name}» no vale como nombre.

- Translator, medium: English for agents. store.ts:58 and store.ts:102 can be met by a person who names a piece: code + data.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L768 · `server:lettering/store.ts:8570ebf0` · rev conflict: you sent rev {rev}, current is {have} / rev conflict: you sent rev {rev}, current is {rev2} → There is a newer revision ({current}) than the one you sent ({sent}). / Hay una revisión más nueva ({current}) que la que envías ({sent}).

- Translator, high: The conflict every designer with an agent will meet, as “rev conflict: you sent rev 4, current is 5”. In two files. Code: 'revision-conflict'.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L769 · `server:lettering/store.ts:1cdb66a3` · proposal already {status} → {status, select, accepted {That proposal was already accepted.} other {That proposal was already rejected.}} / {status, select, accepted {Esa propuesta ya se aceptó.} other {Esa propuesta ya se rechazó.}}

- Translator, medium: {status} is an id used as an English participle; in Spanish it would read «ya accepted».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** One answer with L303. Messages: `proposals.alreadyResolved.error`.

#### L780 · `lettering:compose.ts:b52cc13b` · composition too complex ({points} points, max {MAX_POINTS}): lower grow or web, or shorten the text / liquid lettering too complex ({points} points, max {MAX_LIQUID_POINTS}): shorten the text → The piece is too complex ({points, number} points; the maximum is {max, number}). Lower the growth or shorten the text. / The piece is too complex ({points, number} points; the maximum is {max, number}). Shorten the text. / La pieza es demasiado compleja ({points, number} nodos; el máximo es {max, number}). Baja el crecimiento o acorta el texto. / La pieza es demasiado compleja ({points, number} nodos; el máximo es {max, number}). Acorta el texto.

- Translator, medium: English shown on the stage; two wordings. Note: «puntos» here are computed points, not «nodos».
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** Liquid letters have no growth to lower. Messages: `lettering.tooComplex.growth.error`, `lettering.tooComplex.liquid.error`.

#### L781 · `lettering:schema.ts:34a03c1f` · at most {text} characters → The text can have at most {max, number} characters. / El texto admite {max, number} caracteres como máximo.

- Translator, medium: Zod message shown raw in English.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L787 · `lettering:starts.ts:83d99590` · propio / texto / titular → {use, select, propio {From scratch} texto {For text} titular {For display} other {Experimental}} / {use, select, propio {Desde cero} texto {Para texto} titular {Para titulares} other {Experimentales}}

- Translator, medium: Spanish ids («texto», «titular», «propio») that group the gallery: keep them as data or rename once, and label them. They reach agents raw in list_starts.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The keys are the ids that the code uses: propio, texto, titular (B049). Messages: `starts.use.label`.

## Proposals and agents


### Proposals

#### L158 · `P158` · Agentes → Proposals / Propuestas

- Destructive actions, high: One panel before one behaviour is dangerous: accepting on a typeface saves first and can be undone; accepting on a piece discards unsaved work and all undo. Side by side, the same button would have two prices.
- Checked in the code: on a typeface accepting saves first and leaves one undo step; on a piece it reloads and empties undo.
- Place: One panel for the typeface or the piece in view, with the author on each card
- **Answer.** Name and place are right; the order matters. Accepting on a typeface saves first and can be undone, and accepting on a piece reloads it and empties undo. The plan must make both behave alike before putting them side by side. Until then each place says where the other is.
- **Decision: recorded for the plan**. Basis: lettering.ts:299-306 and actions.ts:95-107 opened; DES, high severity.

#### L159 · `P159` · Agentes → Agents / Agentes

- First-time user, medium: Guess. EN «Agents»: people or estate agents. ES «Agentes»: police or sales. It is an AI assistant. The word appears twice on the first screen and its panel opens on a list of keys.
- Line in view: AI assistants that propose changes / Asistentes de IA que proponen cambios
- **Answer.** The word is the product's and that of the tools; a line explains it to whoever meets it on the first screen.
- **Decision: amended**. Basis: 1ST; five accept.

#### L160 · `P160` · Propuesta: {título} → Proposal: {title} / Propuesta: {title}

- Translator, medium: {título} is saved English by the owner’s rule: «Propuesta: Brief: use…». Two colons and two languages.
- Accessibility, medium: The card has a title, its buttons do not: «Ver en lienzo, Rechazar, Aceptar» repeated in each.
- Destructive actions, low: The word is right. The titles that agents and the server write are not in the language of the interface («Restore rev 0»).
- Accessibility, high (on `web:components/LetteringInspector.tsx:2b004c12`): Icon-only button. In a list of proposals each one has «Rechazar» with no title, and the action has no confirmation.
- Accessibility, high (on `web:components/LetteringInspector.tsx:8f9f7399`): Same: with two proposals there are two identical «Aceptar», and accepting changes the piece.
- Accessibility, medium (on `web:components/LetteringInspector.tsx:a571cc49`): In a list of proposals this name repeats on each.
- Accessibility, high (on `group.lt.propuestas`): Icon buttons «Rechazar» and «Aceptar» and «Ver en el lienzo», equal in every proposal; the name of the proposal is loose text.
- Accessibility, medium (on `panel.agents.card`): One «Ver en lienzo», «Rechazar», «Aceptar» per card, without its title. From source and the browser walk: none was pending here.
- Destructive actions, high (on `web:components/LetteringInspector.tsx:2b004c12, web:modes/Lettering.tsx:2b004c12`): Reject and accept of a piece's proposals in the inspector are two bare icons, a cross and a tick side by side, without a tooltip. A cross on a card reads as close or hide; here it rejects for good.
- Accessible name: Accept “{title}”; Reject “{title}” / Aceptar «{title}»; Rechazar «{title}»
- **Answer.** Buttons repeat the title so that each card's can be told apart. Titles made by the lab must be said from a code: "Go back to revision {n}" / «Volver a la revisión {n}» instead of the stored «Restore rev 0».
- **Decision: amended**. Basis: A11; tools.ts:370 opened.

#### L161 · `P161` · Vista previa de la propuesta: {título} → Preview of the proposal: {title} / Vista previa de la propuesta: {title}

- Translator, medium: The same embedded title.
- Destructive actions, high: For a restore proposal the canvas shows the current design under «Vista previa de la propuesta». The better the label, the stronger the false reassurance.
- Destructive actions, high (on `web:components/AgentPanel.tsx:a71d6fea, web:components/AgentPanel.tsx:6b1fb898, web:components/AgentPanel.tsx:c68e05de`): Action: accept a proposal that restores an old revision. The card says «Sin cambios respecto al estado actual.» and offers «Ver en lienzo», which shows today's design. Accepting then replaced the whole typeface: x-height 420 to 520, weight 60 to 52; in another try even the library changed. The sentence written for this case («Restaura una revisión anterior…») never appears. This is the largest change an agent can propose, announced as none.
- Checked in the code: the preview applies every field of a patch but the one that restores a revision.
- Line in view: For one that restores a revision: This proposal can't be previewed: it goes back to revision {revision} and replaces the whole typeface. / Si recupera una revisión: Esta propuesta no se puede ver antes: vuelve a la revisión {revision} y reemplaza toda la tipografía.
- **Answer.** Conceded. The client applies every field of a patch but restore, so the canvas shows the current design under the title of a preview, and the card says that nothing changes.
- **Decision: amended**. Basis: apps/web/src/lib/proposals.ts applyPatch opened: no branch for restore; DES.

#### L162 · `P162` · Aceptar → Accept; Close preview / Aceptar; Cerrar la vista previa

- Accessibility, medium: Right, with the title in the name: «Aceptar» and «Rechazar» exist also in the panel at the same time.
- Destructive actions, high: It adds a second, faster place for the only final action of the family that has no question, no toast and no undo, on a flag without the reasons or the list of changes.
- Accessibility, medium (on `flag.proposal`): Announced when it appears; its buttons are «Salir (esc)» and «Aceptar», the second also in the panel.
- Destructive actions, high (on `web:components/AgentPanel.tsx:2b004c12, web:components/AgentPanel.tsx:1d237f6e, web:lib/actions.ts:62fbb321, web:lib/actions.ts:a2c2a654`): Action: reject a proposal. One click, no question, no toast, no undo, and final: accepting it later answers «proposal already rejected». The card disappears at once into «Ver resueltas (1)», which has no actions. Nothing in the button or after it says that it cannot be taken back.
- Checked in the code: rejecting closes the proposal and it cannot be accepted later; there is no message.
- Accessible name: Accept “{title}”; Close preview / Aceptar «{title}»; Cerrar la vista previa
- Use: No Reject on the flag for now. / Por ahora, sin «Rechazar» en el aviso.
- Place: The card in the panel keeps Reject
- **Answer.** Six reviewers want both answers together and one is right about today: rejecting is final, silent and cannot be undone. The plan must add a message with Undo, and then put Reject beside Accept.
- **Decision: recorded for the plan**. Basis: actions.ts:109-117 and store.ts:236-238 opened: a resolved proposal answers 409.

#### L163 · `P163` · Agentes → Agents / Agentes

- Accessibility, medium (on `web:components/AgentPanel.tsx:9930c695`): The collapsed column is a landmark «Agentes» whose only content is a button «Agentes»; the top bar has a second button with the same name and the same description.
- Accessibility, medium (on `topbar.agents`): Same name and description as the tab at the edge: two on every page. With proposals waiting, the count is added as a loose number.
- Use: One button. / Un solo botón.
- **Answer.** Accepted by all.
- **Decision: accepted as proposed**. Basis: Six accept.

#### L164 · `P164` · Proponer / Autónomo → Propose; Apply without asking / Proponer; Aplicar sin preguntar

- Type designer (Spanish), low: In a type program «escribir» is typing a text.
- Type designer (English), low: "Write directly" is the language of files. The product's own pair is propose against apply.
- Translator, medium: “Write directly” / «Escribir sin preguntar»: 22 characters in a switch, and “write” about letters reads as typing. Length: 57 % longer in Spanish.
- Destructive actions, medium: «Escribir sin preguntar» promises more than it does: drawings still ask. It also needs its way back in sight.
- Accessibility, medium (on `web:components/AgentPanel.tsx:2c0cfe33`): The consequence of letting an agent write is only in a tooltip; a person who does not read descriptions never learns it.
- Destructive actions, medium (on `web:components/AgentPanel.tsx:2c0cfe33, web:components/AgentPanel.tsx:89f9fa43, web:components/AgentPanel.tsx:6ae1c778`): «Autónomo: Aplica cambios directamente como nuevas revisiones» is only a tooltip, and incomplete: drawings still arrive as proposals, and the revisions it mentions cannot be opened from the lab.
- Checked in the code: what changes a drawing is always a proposal, also in this mode, which is off unless the server allows it.
- Line in view: New drawings still wait for you. / Los dibujos nuevos siguen esperando tu decisión.
- **Answer.** "Write" is about typing in a type program. The pair propose and apply is the product's own, and the note is true: drawings are always proposals.
- **Decision: amended**. Basis: specs in agent.ts:92 and tools.ts:66-72 opened; DES, EN, ES and TR.

#### L165 · `P165` · Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA → Art direction; Exploration; Drawing; Spacing &amp; kerning; Engineering; Checks / Dirección de arte; Exploración; Dibujo; Espaciado y kerning; Ingeniería; Comprobaciones

- Type designer (Spanish), low: The Spanish is empty. Naming the task avoids the English and the gender.
- First-time user, low: «Spacer / kerner» and «QA auditor» stay unreadable. The select asks who should do the work, and I do not know the trades.
- Translator, medium: No Spanish. Role names carry gender (Ingeniero, Dibujante, Auditor).
- Accessibility, low: Spanish is empty; «Kerner» and «QA» are heard as nonsense.
- **Answer.** Naming the task avoids the English, the gender and "QA". Role ids do not change.
- **Decision: amended**. Basis: TR and ES converge.

#### L166 · `P166` · Propuesta: {título} → Left sidebearing {from} → {to}; OpenType features / Espacio lateral izquierdo {from} → {to}; Funciones OpenType

- Translator, medium: The arrow between two numbers has no words for a screen reader and points the wrong way in Arabic.
- Accessible name: Left sidebearing: was {from}, now {to} / Espacio lateral izquierdo: antes {from}, ahora {to}
- **Answer.** Full names on screen, words for the arrow in what is heard. The contract with agents keeps its codes.
- **Decision: amended**. Basis: TR; four accept.


### Labels, messages and behavior

#### L310 · `web:components/AgentPanel.tsx:0f81b203` · Sin propuestas pendientes → No proposals. When an agent suggests a change, it waits here. Nothing changes until you accept it. / No hay propuestas. Cuando un agente sugiera un cambio, esperará aquí. Nada cambia hasta que lo aceptes.

- First-time user, medium: No pending proposals (2 texts; the verdict is for the pattern). «integrado o tu harness por MCP… con su diff». Three unknown words in the text that should explain what a proposal is.
- **Answer.** Conceded: the text that explains proposals uses three words that need explaining.
- **Decision: amended**. Basis: 1ST.

#### L347 · `web:components/AgentPanel.tsx:88541077` · Copiar → Propose / Apply without asking / Start / Clear activity / Proponer / Aplicar sin preguntar / Empezar / Vaciar la actividad

- First-time user, medium: Running the assistant (6 buttons). «Autónomo» hides that it changes my typeface without asking. «Lanzar» throws something. «Limpiar» clears what?
- **Answer.** Conceded, with the pair decided in P164.
- **Decision: amended**. Basis: 1ST; P164.
- **Settled.** “Clear activity” / «Vaciar la actividad», as in names.md: it names what is emptied. Messages: `agent.applyMode.propose.label`, `agent.applyMode.auto.label`, `agent.run.action`, `agent.activity.clear.action`.

#### L356 · `command.ask` · Pedir a un agente: «{texto}» → No matching command. Ask an agent: “{text}”… / Ningún comando coincide. Pedir a un agente: «{text}»…

- User of another editor, high: When nothing matches, this is the only and therefore selected result, and Enter launches an agent run with my word as the task. A Glyphs user who types «font info», «kerning», «métricas» or «exportar» hits exactly that, because none of them matches a command today. A failed search must not start work.
- **Answer.** Conceded: a failed search must not start an agent. The plan must leave that entry unselected.
- **Decision: recorded for the plan**. Basis: ED tried it, high severity.

#### L392 · `panel.agents.state` · Trabajando / Sin servidor / Solo lectura / Sin configurar / Listo → The agent has finished / El agente ha terminado

- Accessibility, medium: «Trabajando», «Listo» are plain text: from the source, no live region tells when an agent ends.
- **Answer.** Conceded: an agent may take minutes and nobody is told when it ends. The plan must announce it once.
- **Decision: recorded for the plan**. Basis: A11.

#### L414 · `web:components/AgentPanel.tsx:8f9f7399` · Aceptar → “{title}” is now in your typeface and saved. Undo / «{title}» ya está en tu tipografía, y guardada. Deshacer

- Destructive actions, medium: Action: accept a proposal on a typeface. It saves and makes one undo step, both good, but there is no message at all; the card vanishes and only the undo tooltip knows. Undo dies on reload, so the way back is short and unsaid. Failures repeat server English («No se pudo aceptar: proposal already …»).
- **Answer.** Conceded: accepting changes and saves the typeface without a word.
- **Decision: amended**. Basis: actions.ts:95-107 opened.

#### L425 · `web:components/AgentPanel.tsx:dc1b35a3, web:lib/persistence.ts:297ee07a` · Los agentes y las propuestas no se pueden lanzar ni resolver en este servidor. Puedes ver las propuestas en el lienzo. / Solo lectura — demo pública: tus cambios se quedan en este navegador. → Read-only: changes to the typeface stay in this browser. Changes to a piece are lost when you leave it. / Solo lectura: los cambios de la tipografía se quedan en este navegador. Los de una pieza se pierden al salir de ella.

- Destructive actions, medium: Read-only mode promises «tus cambios se quedan en este navegador». Pieces are not kept: changing to another one drops the edits, because the guard lets you go when nothing can be saved.
- **Answer.** Conceded: the promise covers typefaces, not pieces.
- **Decision: amended**. Basis: DES.

#### L432 · `web:components/AgentPanel.tsx:74f5642b` · hace {Math} min / hace {Math} h → {when, relativeTime} / {when, relativeTime}

- Translator, medium: Relative time by hand: «hace» goes before in Spanish, “ago” after in English, and the unit is abbreviated in code. Use Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' }); it covers «ahora» too («hace 5 min», “5 min ago”). Math.round also yields «hace 60 min».
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L433 · `web:components/AgentPanel.tsx:213edd25` · → → {label}: was {from}, now {to} (accessible text; on screen, {from} → {to}) / {label}: antes {from}, ahora {to} (texto accesible; en pantalla, {from} → {to})

- Translator, medium: The arrow between two values is layout, but it carries the meaning “from … to”: a screen reader gets two bare numbers, and in Arabic the arrow must mirror. Four copies of one row.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the order of the words is fixed by the code.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L434 · `web:components/AgentPanel.tsx:38495f4b` · y {0} cambios más → and {count, plural, one {# more change} other {# more changes}} / y {count, plural, one {# cambio más} other {# cambios más}}

- Translator, medium: Shown when there are more than 8, so the ninth reads «y 1 cambios más»: wrong in Spanish today, at the most common count. The inventory has no plural mark on it.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L435 · `web:components/AgentPanel.tsx:a2dd0994` · Añade / una / clave al / .env (and 1 more) → Add &lt;link&gt;a key&lt;/link&gt; to the repo’s &lt;code&gt;.env&lt;/code&gt; file (no restart needed): / Añade &lt;link&gt;una clave&lt;/link&gt; al &lt;code&gt;.env&lt;/code&gt; del repositorio (no hace falta reiniciar):

- Translator, medium: Five pieces, and one ends in the contraction «al», whose noun is in the next piece.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L436 · `web:components/AgentPanel.tsx:c8ff002b` · Modelo local: / FONTLAB_PROVIDER=ollama / y / FONTLAB_MODEL (and 5 more) → Local model: set &lt;code&gt;FONTLAB_PROVIDER=ollama&lt;/code&gt; and &lt;code&gt;FONTLAB_MODEL&lt;/code&gt;. Another OpenAI-compatible server: set &lt;code&gt;FONTLAB_BASE_URL&lt;/code&gt;. See &lt;code&gt;.env.example&lt;/code&gt; for details. / Modelo local: &lt;code&gt;FONTLAB_PROVIDER=ollama&lt;/code&gt; y &lt;code&gt;FONTLAB_MODEL&lt;/code&gt;. Otro servidor compatible con OpenAI: &lt;code&gt;FONTLAB_BASE_URL&lt;/code&gt;. Los detalles están en &lt;code&gt;.env.example&lt;/code&gt;.

- Translator, medium: Nine rows, two of them a lone full stop and «y».
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L437 · `web:components/AgentPanel.tsx:26c70759` · Después / O sin clave / {0}: usa tu propio agente por MCP (Claude Code, Codex, Cursor, Copilot, opencode, DeepSeek Harness…). El repo ya incluye la configuración de proyecto de varios; → {reason, select, offline {Then use your own agent through MCP} other {Or, without a key, use your own agent through MCP}} (Claude Code, Codex, Cursor, Copilot, opencode, DeepSeek Harness…). The repo already includes the setup for several of them. For the others, this command prints yours with absolute paths: / {reason, select, offline {Después: usa tu propio agente por MCP} other {O sin clave: usa tu propio agente por MCP}} (Claude Code, Codex, Cursor, Copilot, opencode, DeepSeek Harness…). El repositorio ya incluye la configuración de varios. Para los demás, este comando escribe la tuya con rutas absolutas:

- Translator, medium: The opening words decide the syntax of what follows (English “Then use…” has no colon). «la tuya» hangs from «configuración» one sentence back.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L438 · `web:components/AgentPanel.tsx:6e210e85` · Sus propuestas llegan aquí. Pide, por ejemplo: «Usa el proyecto {id}, mira el specimen y propón más contraste en Bold». → Its proposals arrive here. Ask, for example: “Use project {projectId}, look at the specimen and propose more contrast in Bold.” / Sus propuestas llegan aquí. Pide, por ejemplo: «Usa el proyecto {projectId}, mira el espécimen y propón más contraste en Bold».

- Translator, medium: «Sus» has no owner once the sentence is read alone («your agent’s» or “their”?): note for the translator. “Bold” is a stored master name and stays. English puts the full stop inside the quotes, so the quotes must live in the message.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** «espécimen», the term of the glossary for that image. Messages: `agent.setup.mcp.example`.

#### L439 · `web:components/AgentPanel.tsx:5186867a` · Agentes y propuestas ({MOD}J) → Agents and proposals ({mod}J) / Agentes y propuestas ({mod}J)

- Translator, medium: The same tooltip is written in two files. One key.
- **Answer.** Conceded: the shortcut is typed for one system; one formatter prints it; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L440 · `web:components/AgentPanel.tsx:82ce8471` · {MOD}↵ para lanzar{0} → {hasModel, select, yes {{mod}↵ to start · {provider} · {model}} other {{mod}↵ to start}} / {hasModel, select, yes {{mod}↵ para empezar · {provider} · {model}} other {{mod}↵ para empezar}}

- Translator, medium: «lanzar» needs an object in other languages (German: „Agent starten“): say «para lanzar el agente» in the translator’s note.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L441 · `web:components/AgentPanel.tsx:0f81b203` · Sin propuestas pendientes / Las propuestas de los agentes (integrado o tu harness por MCP) llegan aquí con su diff. Puedes verlas en el lienzo antes de aceptar. → &lt;b&gt;No proposals waiting&lt;/b&gt; / Proposals from agents, built in or your own through MCP, arrive here with a list of what they change. You can see them on the canvas before you accept. / &lt;b&gt;Sin propuestas pendientes&lt;/b&gt; / Las propuestas de los agentes, el integrado o el tuyo por MCP, llegan aquí con la lista de lo que cambian. Puedes verlas en el lienzo antes de aceptar.

- Translator, medium: Title and body are two whole sentences: two keys, no glue. «harness» and «diff» are words of the code.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements. Where it overlaps with entry L310, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L442 · `web:components/AgentPanel.tsx:4f58415a` · Ocultar / Ver / {0} resueltas ({length}) → {shown, select, yes {{count, plural, one {Hide # resolved proposal} other {Hide # resolved proposals}}} other {{count, plural, one {Show # resolved proposal} other {Show # resolved proposals}}}} / {shown, select, yes {{count, plural, one {Ocultar # propuesta resuelta} other {Ocultar # propuestas resueltas}}} other {{count, plural, one {Ver # propuesta resuelta} other {Ver # propuestas resueltas}}}}

- Translator, medium: «Ocultar resueltas (3)»: an adjective without its noun, whose gender a translator cannot guess.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L551 · `web:lib/actions.ts:31e70db1` · Solo lectura — demo pública: {what} no está disponible. → {action, select, checks {File checks are off in this public demo.} export {Export is off in this public demo.} agent {Agents are off in this public demo.} accept {Accepting proposals is off in this public demo.} other {Rejecting proposals is off in this public demo.}} / {action, select, checks {En esta demostración pública no se pueden comprobar los archivos.} export {En esta demostración pública no se puede exportar.} agent {En esta demostración pública no se pueden usar agentes.} accept {En esta demostración pública no se pueden aceptar propuestas.} other {En esta demostración pública no se pueden rechazar propuestas.}}

- Translator, medium: {what} is «el QA», «el release», «el agente», or an infinitive phrase «aceptar propuestas»: noun with article and verb in one slot.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L552 · `web:lib/actions.ts:9e7fd798` · {what} copiado al portapapeles. / No se pudo copiar {what}. → {what, select, link {Link copied.} css {CSS copied.} other {Command copied.}} / {what, select, link {Could not copy the link.} css {Could not copy the CSS.} other {Could not copy the command.}} / {what, select, link {Enlace copiado.} css {CSS copiado.} other {Comando copiado.}} / {what, select, link {No se pudo copiar el enlace.} css {No se pudo copiar el CSS.} other {No se pudo copiar el comando.}}

- Translator, high: «copiado» agrees with a passed noun, and toLowerCase() turns «CSS» into «css» and lowercases German nouns. The article is missing: «No se pudo copiar enlace».
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L303, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L553 · `web:lib/actions.ts:18a9c324` · Aceptar: {title} / propuesta → {hasTitle, select, yes {Accept: {title}} other {Accept a proposal}} / {hasTitle, select, yes {Aceptar: {title}} other {Aceptar una propuesta}}

- Translator, medium: Built from `Aceptar: {title}` + `propuesta`: a word or clause is chosen in code and spliced into the sentence, so its article and agreement are fixed for Spanish; the sentence is saved, in the language of the moment.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L554 · `web:lib/actions.ts:c5ef2861` · No se pudo aceptar: {message} / No se pudo rechazar: {message} → Could not accept the proposal: {reason} / Could not reject the proposal: {reason} / No se pudo aceptar la propuesta: {reason} / No se pudo rechazar la propuesta: {reason}

- Translator, medium: The reason is the server’s sentence.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L594 · `web:lib/proposals.ts:682234c8` · {one}s → {count, plural, one {# stroke} other {# strokes}} / {count, plural, one {# moved point} other {# moved points}} / {count, plural, one {# trazo} other {# trazos}} / {count, plural, one {# nodo movido} other {# nodos movidos}}

- Translator, high: `${one}s` writes the plural of any noun by adding «s». It works for the three nouns used today and for no other language; it even fails on «máster».
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L595 · `web:lib/proposals.ts:07669b1f` · sin {0}: vuelve a las perillas / contorno propio / trazo propio / (cambia) (and 6 more) → {drawing, select, removed {Back to the parameters: its drawing is lost} outlineNew {Custom outline} outlineChanged {Custom outline, changed} strokesNew {{count, plural, one {Custom skeleton with # stroke} other {Custom skeleton with # strokes}}} strokesChanged {{count, plural, one {Custom skeleton with # stroke, changed} other {Custom skeleton with # strokes, changed}}} other {{count, plural, one {# moved point} other {# moved points}}}} / Moved points: was {from}, now {to} / {drawing, select, removed {Vuelve a los parámetros: pierde lo que tenía dibujado} outlineNew {Contorno propio} outlineChanged {Contorno propio, con cambios} strokesNew {{count, plural, one {Esqueleto propio de # trazo} other {Esqueleto propio de # trazos}}} strokesChanged {{count, plural, one {Esqueleto propio de # trazo, con cambios} other {Esqueleto propio de # trazos, con cambios}}} other {{count, plural, one {# nodo retocado} other {# nodos retocados}}}} / Nodos movidos: antes {from}, ahora {to}

- Translator, high: «trazo propio (cambia), 3 trazos»; «sin » + «contorno propio». Fragments are then joined with « · ».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L596 · `web:lib/proposals.ts:bc8dd45a` · lsb {fmt} → {fmt2} / rsb {fmt} → {fmt2} → Left sidebearing: {from} → {to} / Right sidebearing: {from} → {to} / Espacio lateral izquierdo: {from} → {to} / Espacio lateral derecho: {from} → {to}

- Translator, medium: P166: codes lsb and rsb.
- **Answer.** Conceded: codes for agents do not reach people (P166).
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L597 · `web:lib/proposals.ts:a885cffa` · {label} Δ {fmt} → {fmt2} → {parameter} adjustment: {from} → {to} / Ajuste de {parameter}: {from} → {to}

- Translator, medium: Today `{label} Δ {fmt} → {fmt2}`: a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L598 · `web:lib/proposals.ts:489550c4` · {name}: versión → {skin}: variant / {skin}: variante

- Translator, medium: What changes is the seed: «versión» is the third meaning of the word.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L599 · `web:lib/proposals.ts:fb29d042` · brief.{k} → {field, select, purpose {What the typeface is for} intent {Intended use} useCases {Uses} personality {Keywords} languages {Languages} references {References} constraints {Constraints} other {Brief}} / {field, select, purpose {Para qué es la tipografía} intent {Uso previsto} useCases {Usos} personality {Palabras clave} languages {Idiomas} references {Referencias} constraints {Restricciones} other {Brief}}

- Translator, medium: Prints a path of the document, «brief.intent». Same for c.key of meta («licenseUrl»), which has no inventory row.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The cases are the real fields of the brief, all of them. Messages: `proposals.change.brief.label`.

#### L600 · `web:lib/proposals.ts:2d1b0054` · letra conservada / letras conservadas → {count, plural, one {# letter kept} other {# letters kept}} / {count, plural, one {# letra conservada} other {# letras conservadas}}

- Translator, medium: Built from `letra conservada` + `letras conservadas`: the plural is decided in code for two forms only; the agreement depends on a noun that sits in another row.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L754 · `server:agent.ts:5f6dfb60` · {name} API {status}: {String} / {name} API returned no message / Anthropic API {status}: {message} → {provider} did not answer properly. / {provider} no respondió bien.

- Translator, medium: {message} is the provider’s own English and is shown in the run panel: keep it as a detail with lang="en".
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The code has no status at hand for every failure, and an error carries no codes: the number goes in the detail. Messages: `agent.provider.badAnswer.error`.

#### L755 · `server:agent.ts:19cb3463` · Tool {name} is not available to the {role} role. → Tool {tool} is not available to the {role} role. / La herramienta {tool} no está disponible para el rol {role}.

- Wording: Text for agents, English only.
- Translator, medium: Agent-only by nature; if the run panel prints it, use the role’s label.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish was missing. Messages: `server.error.toolNotForRole`.

#### L756 · `server:agent.ts:196460b9` · The model declined ({category}). / policy → The model declined ({category}). / El modelo se negó a responder ({category}).

- Translator, medium: “policy” is a default word in a slot of a sentence shown to people.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L757 · `server:agent.ts:65a3d1ce` · Stopped after {MAX_TURNS} turns. → {count, plural, one {The agent stopped after # turn.} other {The agent stopped after # turns.}} / {count, plural, one {El agente se detuvo tras # turno.} other {El agente se detuvo tras # turnos.}}

- Translator, medium: Written twice; shown to people.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L758 · `server:agent.ts:0b694109` · {error} Everything else works, and any MCP harness (Claude Code, Codex, Cursor, opencode…) can drive the lab without a key. → {reason} Everything else works, and any agent over MCP can use the lab without a key. / {reason} Todo lo demás funciona, y cualquier agente por MCP puede usar el laboratorio sin clave.

- Translator, medium: {reason} is one of the sentences of config.ts: keep them as two messages side by side, not one inside the other.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L759 · `server:agent.ts:c539ba9d` · agent run "{id}" not found / starting point "{req}" / trash entry "{entry}" / master "{id}" (and 7 more) → {what, select, project {There is no project “{id}”.} revision {“{id}” has no revision {rev}.} proposal {There is no proposal “{id}”.} piece {There is no piece “{id}”.} start {There is no starting point “{id}”.} trash {“{id}” is not in the Trash.} run {There is no run “{id}”.} file {That file does not exist. Export again to create it.} other {There is no master “{id}”.}} / {what, select, project {No existe el proyecto «{id}».} revision {«{id}» no tiene la revisión {rev}.} proposal {No existe la propuesta «{id}».} piece {No existe la pieza «{id}».} start {No existe el punto de partida «{id}».} trash {«{id}» no está en la papelera.} run {No existe la ejecución «{id}».} file {Ese archivo no existe. Vuelve a exportar para crearlo.} other {No existe el máster «{id}».}}

- Translator, high: `${what} not found` with a noun and an id passed from ten places. English does not notice; Spanish must choose «encontrado / encontrada», German the article. The interface shows it raw. Throw { code: 'not-found', kind, id }.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** “Project” stays: the text answers a call that sends a project id. A case for files was missing. Messages: `server.error.notFound`.

## New typeface, italic and trash


### Proposals

#### L167 · `P167` · ¿De qué parte tu tipografía? → What does your typeface start from? / ¿De qué parte tu tipografía?

- Translator, medium: A noun phrase cut short against a question. Length: 155 % longer in Spanish.
- Accessibility, medium: «Start from…» is half a phrase as a dialog title, and the proposal misses that the dialog is announced as «Nueva tipografía», not by its title.
- Accessibility, medium (on `web:components/Starts.tsx:f014a548`): The dialog is announced «Nueva tipografía» and shows «¿De qué parte tu tipografía?». Use the visible title as its name (aria-labelledby).
- Accessibility, medium (on `dialog.starts`): Name «Nueva tipografía», title another. Cards read «Hamburgo Neutra Sans limpia…»: the sample word first in each, and the start buried in a paragraph.
- **Answer.** A half phrase does not serve as the title of a dialog, and the question pairs with the Spanish. The dialog must be announced by it.
- **Decision: amended**. Basis: A11 and TR give the same words.

#### L168 · `P168` · Lienzo vacío → Blank typeface / Tipografía vacía

- Type designer (Spanish), low: «Desde cero» is what one says, but it is already the heading of that section.
- Translator, medium: Noun against adverb; and the section above already says «Desde cero».
- **Answer.** The section already says «Desde cero», so the card says what one gets, as in English.
- **Decision: amended**. Basis: TR and ES; the draft's own risk.

#### L169 · `P169` · Eliminar para siempre… → Delete forever / Eliminar para siempre

- Accessibility, medium: Good words, but the button is named «Eliminar «X» para siempre…» around the visible label: keep the label whole.
- Destructive actions, low: «Para siempre» is plainer than «definitivamente» and already in the product; the change gains nothing. The action, though, must earn either: files may stay and snapshots do.
- Accessibility, medium (on `web:components/Trash.tsx:24de869e`): The visible label is «Eliminar para siempre…» and the name splits it with the family, so the label is not inside the name in one piece (WCAG 2.5.3).
- Accessibility, medium (on `dialog.trash`): Empty here. From source, each row has unique names; «Eliminar para siempre…» does not keep its visible label whole. Focus is lost on closing.
- **Answer.** The Spanish change is withdrawn: «para siempre» is plainer, is already on screen and is the exact pair of "forever". The visible label must stay whole inside the name: "Delete forever “{family}”" / «Eliminar para siempre «{family}»».
- **Decision: withdrawn**. Basis: DES; A11 on the name; the draft admits a small gain.

#### L170 · `P170` · ¿Para qué es? (opcional; guía a los agentes) → What is this typeface for? / ¿Para qué es esta tipografía?

- Type designer (Spanish), high: See brief: «encargo» leaves out the designer who works on an idea of their own, and it sits near «Encargos» in the pieces. The present question is warmer and complete.
- First-time user, medium: Guess. EN «Brief»: short, or underwear. ES «Descripción del encargo»: an order from a client; nobody commissioned me. It is a sentence that AI assistants read.
- Translator, medium: 5 against 23 characters. Length: 360 % longer in Spanish.
- Accessibility, medium (on `web:components/Starts.tsx:fdd29156`): Question fragment, and the same words name a different control in the metadata. The placeholder explains it and disappears on typing.
- Noun: brief / brief
- **Answer.** Conceded: «encargo» leaves out whoever works on an idea of their own. The question stays with the free text; the switch is now «Uso previsto» (P053).
- **Decision: amended**. Basis: ES, high severity; F06.

#### L171 · `P171` · Desde cero / Para leer / Para titulares / Experimentales → For text; For display; Experimental / Para texto; Para titulares; Experimentales

- First-time user, low: «For display» again means screens to me; «Para leer» is warmer and clearer than «Para texto».
- Translator, low: Three labels with “For” / «Para» and one adjective; «Experimentales» agrees with tipografías.
- **Answer.** «Para leer» is warmer, but the sections sort by the values of the switch, and saying them in other words was the fault.
- **Decision: accepted as proposed**. Basis: Three accept; F06.

#### L172 · `P172` · Osario → Neutral sans; Humanist sans; Rounded sans; Slab serif; Old-style serif; Didone; Condensed sans; Blackletter; Prisma; Órbita; Sigilo; Espina; Osario / Neutra; Humanista; Redondeada; Egipcia; Romana; Didona; Condensada; Fractura; Prisma; Órbita; Sigilo; Espina; Osario

- Type designer (Spanish), low: Leave the proper names of the starts; it is the options and parameters that must give way: «Romana» as a serif (P041) and «Fractura» as a slider (P069).
- Type designer (English), high: English is left open as if these were proper names. Several are classes with an English name every type designer uses, and left in Spanish they will say nothing: Egipcia, Romana, Didona, Condensada, Humanista, Redonda. Fractura is a blackletter.
- Translator, medium: Names of starts are common words in Spanish (Osario, Fractura, Sigilo): proper names or meanings?
- Type designer (English), medium (on `dialog.starts.romana`): P172 leaves the English of the starts open. The start with bracketed serifs, oblique stress and book proportions is an old-style serif; "Roman" alone would mean the upright to an English reader.
- Use: The last five are names and do not change. / Los cinco últimos son nombres y no cambian. Solo «Redonda» pasa a «Redondeada».
- **Answer.** Conceded: most are classes with an English name that every type designer uses. In Spanish it is the parameters and options that give way. Ids stay.
- **Decision: amended**. Basis: EN, high severity; ES.

#### L173 · `P173` · Crear cursiva / Unir con su redonda → Create italic; Pair with its upright / Crear cursiva; Emparejar con su redonda

- Type designer (English), low: "Join" is the glossary's word for where strokes meet. Two halves of a family are paired or linked.
- First-time user, medium: «Create italic» is clear. «Join with its upright» / «Unir con su redonda» is not: I read «merge into one» and fear losing both.
- User of another editor, medium: Create italic and Slant are separate here, as they should be. But in Glyphs an italic starts from the same angle field, so I would go to Slant first and stop there with an oblique. The proposal only says each should mention the other: make it a condition.
- First-time user, medium (on `web:components/Italic.tsx:3833f209`): Create or join an italic (2 buttons). «Crear cursiva» is clear. «Unir» sounds like merging two files into one.
- **Answer.** "Join" is where strokes meet, and «Unir» suggests that two become one. The dialog and Slant must each mention the other: Slant gives an oblique, not an italic.
- **Decision: amended**. Basis: EN and 1ST; ED on the cross-reference.

#### L174 · `P174` · Eliminar tipografía → Move “{family}” to Trash / Mover «{family}» a la papelera

- Accessibility, low: Good. The button now has the family in it and must not lose it.
- Destructive actions, medium: Right verb. The risk noted (it may hide the effect on pieces) is real, so the button may soften only if the notice about pieces stays above it, in every case, the taken id included.
- First-time user, medium (on `web:components/Trash.tsx:c1360712`): Delete button of the dialog (1 buttons). Red and with the name, good; but this one can be undone and the other «Eliminar» cannot. The paragraph says «Puedes recuperarla cuando quieras», which I may skip.
- Accessibility, medium (on `web:components/Trash.tsx:469f28aa`): Dialog title says «Eliminar» for something that can be restored.
- Accessibility, medium (on `dialog.delete`): Real modal, its consequences are an alert, the button has the family. On closing, focus goes to the body.
- Destructive actions, medium (on `web:components/Trash.tsx:a19a6599, web:components/Trash.tsx:92276f6a, web:components/Trash.tsx:c1360712, web:components/Trash.tsx:469f28aa`): Action: delete a typeface. Today: «{X}» pasa a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarla cuando quieras. The folder part is true: I deleted and restored one and the two folders were identical. What it leaves out: the undo steps and the pinned comparison point are gone even after pressing Deshacer in the toast (undo 1 to 0, pin true to false; the browser snapshot stayed). «Cuando quieras» also stops being true once anybody erases the entry. The button says Eliminar while the text says papelera.
- **Answer.** The button keeps the family. The softer verb is safe only while the notice about pieces stays above it.
- **Decision: amended**. Basis: A11 and DES; five accept.

#### L175 · `P175` · Papelera → Trash; Restore / Papelera; Restaurar

- Destructive actions, medium: «Restaurar» suggests everything as it was: false when the id was taken, and undo and the comparison point never return.
- Destructive actions, high (on `web:components/Trash.tsx:6ec2488b, web:components/Trash.tsx:78d7c1e2, web:components/Trash.tsx:663fc76c`): Action: restore from the trash. «{family}» está de vuelta. says the same when it came back under another id, as a second typeface with the same name. The menu then shows two «Quebrada» told apart only by a small quebrada / quebrada-2, and links, pieces and agents that used the old id now reach the other one.
- Checked in the code: a typeface whose id is taken comes back under a new one, and the message does not say it.
- Line in view: “{family}” is back as {id}, because another typeface uses {oldId} / «{family}» está de vuelta como {id}, porque otra tipografía usa {oldId}
- **Answer.** The words stand. "Restore" is not always "as it was": when the id is taken it comes back under another, and today's toast says nothing of it.
- **Decision: amended**. Basis: Trash.tsx restore and trash.ts take opened; DES.

#### L176 · `P176` · Papelera → Trash / Papelera

- Objections: none.
- Place: Always in the project menu, with its count
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Seven accept.

#### L177 · `P177` · No hay ninguna tipografía → No typefaces yet / No hay ninguna tipografía

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: Six accept.

#### L178 · `P178` · Completar alfabeto → Complete the alphabet; Add glyph / Completar el alfabeto; Añadir glifo

- First-time user, medium: «Complete alphabet» is clear until I open it on a finished alphabet, which tells me to draw a letter first (all are there). «Add glyph»: a symbol? I wanted «€».
- Translator, medium: «Completar alfabeto» drops the article Spanish needs; “Complete alphabet” reads as adjective + noun (a complete alphabet).
- **Answer.** The article is needed in Spanish, and in English it stops "complete" from reading as an adjective. "Add character" is false for alternates and ligatures; the field shows examples, among them €.
- **Decision: amended**. Basis: TR; three accept.


### Labels, messages and behavior

#### L309 · `web:components/AddGlyph.tsx:175b5f06` · El nombre empieza por letra y usa letras y cifras; tras el punto va una terminación conocida: ss01 a ss20, sc, salt, swsh, init, fina, alt. → Type the character you want. For an alternate, use a name such as a.ss01. / Escribe el carácter que quieres. Para una alternativa, usa un nombre como a.ss01.

- First-time user, medium: Naming a new glyph (4 texts; the verdict is for the pattern). The first text lists codes: «una terminación conocida: ss01 a ss20, sc, salt, swsh, init, fina, alt». I only wanted «€». The other three are clear, except «juego de caracteres».
- **Answer.** Conceded: the common case goes first and the list of codes to the help.
- **Decision: amended**. Basis: 1ST.

#### L326 · `engine:italic.ts:3ef6d6ef` · La cursiva se deriva de las familias dibujadas con el motor de letras. Esta usa otra biblioteca, sin formas cursivas. → This typeface can’t make an italic by itself. You can lean its letters with Slant, which gives an oblique. / Esta tipografía no puede crear una cursiva por sí sola. Puedes inclinar sus letras con «Inclinación», que da una oblicua.

- First-time user, medium: No italic for this typeface (2 texts; the verdict is for the pattern). «Esta usa otra biblioteca, sin formas cursivas». A library? It says why but not what I can do.
- **Answer.** Conceded: a refusal must offer something, and the internal noun is not shown (P070).
- **Decision: amended**. Basis: 1ST; P070, P173.

#### L327 · `web:components/Italic.tsx:5c1372e8` · Hay cambios sin guardar en esta tipografía. Resuélvelos y vuelve a intentarlo. → {action, select, create {The latest changes to this typeface could not be saved, so the italic was not created. Save them, then try again.} pair {The latest changes to this typeface could not be saved, so the two were not paired. Save them, then try again.} other {The latest changes to this typeface could not be saved, so nothing was restored. Save them, then try again.}} / {action, select, create {No se pudo guardar lo último de esta tipografía, así que la cursiva no se creó. Guárdalo y vuelve a intentarlo.} pair {No se pudo guardar lo último de esta tipografía, así que no se emparejaron. Guárdalo y vuelve a intentarlo.} other {No se pudo guardar lo último de esta tipografía, así que no se restauró nada. Guárdalo y vuelve a intentarlo.}}

- First-time user, medium: Unsaved changes before the italic (1 texts; the verdict is for the pattern). «Hay cambios sin guardar en esta tipografía. Resuélvelos y vuelve a intentarlo.» Solve how? Save them or throw them away?
- **Answer.** Conceded: «resuélvelos» does not say how.
- **Decision: amended**. Basis: 1ST.
- **Settled.** It appears after a failed save, for three actions, so “save them first” was not true and each action is named. Messages: `projects.italic.unsaved.error`.

#### L344 · `web:components/Complete.tsx:f757793e` · Quitar todas → Select all / Select none / Elegir todas / No elegir ninguna

- First-time user, medium: Fill in the alphabet (4 buttons). «Quitar todas» beside a grid of letters looks like «delete all letters»; it only unticks them.
- **Answer.** Conceded: beside a grid of letters, «Quitar todas» reads as deleting them.
- **Decision: amended**. Basis: 1ST; P099.
- **Settled.** The words of names.md, in use for the same control: the letters are chosen, not marked. Messages: `glyphs.complete.selectAll.button`, `glyphs.complete.selectNone.button`.

#### L349 · `web:components/Trash.tsx:5a6b0f3f` · No se pudo comprobar si otras piezas usan sus letras. → We couldn’t check whether any piece uses these letters. If one does, it will lose them. / No hemos podido comprobar si alguna pieza usa estas letras. Si alguna las usa, se quedará sin ellas.

- First-time user, medium: «No se pudo comprobar si otras piezas usan sus letras.» In grey, just before I erase for good. It does not say what could happen.
- **Answer.** Conceded: it must say what could be lost.
- **Decision: amended**. Basis: 1ST.

#### L372 · `web:components/Complete.tsx:bc6bdfd0` · Dibujar «{n}» → Draw “{n}” / “{n}”, already drawn / Dibujar «{n}» / «{n}», ya dibujada

- Also: `web:components/Complete.tsx:72a99690`, `dialog.complete`
- Accessibility, medium: The button is called «n» and what it does is only here.
- Accessibility, medium (on `web:components/Complete.tsx:72a99690`): That the letter is already drawn is only in the tooltip, on a button called «n».
- Accessibility, medium (on `dialog.complete`): Real modal, and focus returns to its button. «n», «o», «H», «O» are buttons named by a letter; what they do is a tooltip.
- **Answer.** Conceded: a button named «n» does not say what it does. The tooltip's sentence becomes the name.
- **Decision: amended**. Basis: A11.

#### L401 · `dialog.starts.create` · Crear «{nombre}» → Creating “{family}”… / Creando «{family}»…

- Accessibility, medium: While they work, three buttons lose their name: create (new typeface), create or join (italic) and convert (fitness). The list of the palette has never had one.
- **Answer.** Conceded: a working button must keep a name.
- **Decision: recorded for the plan**. Basis: A11.

#### L404 · `web:components/Trash.tsx:030ec455` · mientras esté en la papelera → A piece in another typeface uses its letters and won’t have them until you restore it. If another typeface takes its name first, the piece will use that one. / Una pieza de otra tipografía usa sus letras y no las tendrá hasta que la restaures. Si antes otra tipografía toma su nombre, la pieza usará esa.

- Destructive actions, high: Today: «Una pieza de otro proyecto usa sus letras y se quedará sin ellas mientras esté en la papelera». «Mientras» promises that restoring brings the letters back. It does not when another typeface has taken the id meanwhile: the original returns as demo-2, the piece keeps pointing at demo, and draws with the letters of the impostor.
- **Answer.** Conceded: «mientras» promises that restoring brings the letters back, and it does not when another typeface has taken the id.
- **Decision: amended**. Basis: DES; trash.ts and Trash.tsx opened.

#### L405 · `web:components/Trash.tsx:cd8228db, web:components/Trash.tsx:870238e0` · Qué eliminar / Su {0} se queda, y saldrá sola en el release hasta que recuperes esta. → “{family}”, upright and italic, is in the Trash. / Its italic stays, and is exported on its own until you restore this one. / «{family}», redonda y cursiva, está en la papelera. / Su cursiva se queda y se exporta sola hasta que restaures esta.

- Destructive actions, medium: Action: delete one half of a pair. The choice Las dos / Solo la redonda / Solo la cursiva is clear and the default (both) is the widest one; nobody is told that it is the default because the pair is a family. «Su cursiva se queda, y saldrá sola en el release hasta que recuperes esta» is correct but written as jargon. With both chosen, the result arrives as two toasts with two Deshacer, so undoing «the deletion» takes two clicks and one click leaves half a family.
- **Answer.** Conceded: the consequence for the half that stays is not said, and one action deserves one message.
- **Decision: amended**. Basis: DES.

#### L406 · `web:components/Trash.tsx:50aab517, web:components/Trash.tsx:ffa177d2` · No se pudo eliminar «{titleOf}» / No se pudo eliminar → {cause, select, noAnswer {No answer from the lab, so we can’t tell whether “{family}” was moved. Look in the Trash before you try again.} other {Couldn’t move “{family}” to the Trash. {reason}}} / {cause, select, noAnswer {No answer from the lab, so we can’t tell whether “{family}” was deleted. Look in the Trash before you try again.} other {“{family}” is still in the Trash: it couldn’t be deleted. {reason}}} / {cause, select, noAnswer {El laboratorio no respondió y no sabemos si «{family}» llegó a la papelera. Mírala antes de volver a intentarlo.} other {No se pudo mover «{family}» a la papelera. {reason}}} / {cause, select, noAnswer {El laboratorio no respondió y no sabemos si «{family}» se eliminó. Mira la papelera antes de volver a intentarlo.} other {«{family}» sigue en la papelera: no se pudo eliminar. {reason}}}

- Destructive actions, high: Failure message of delete: «No se pudo eliminar: Failed to fetch». When the reply is lost after the server has moved the folder, the text says it could not delete while the typeface is already in the trash; the dialog stays open offering Eliminar again, and a toast behind it says that it «se eliminó desde otra ventana». Three statements, two false. The reason is also raw browser English.
- Translator, medium (on `web:components/Trash.tsx:50aab517`): Today `No se pudo eliminar «{titleOf}»`: pieces are joined in the order of Spanish.
- **Answer.** Conceded: when the answer is lost, the lab cannot claim that nothing happened. The translator’s placeholders and plural forms apply to this text.
- **Decision: amended**. Basis: DES reproduced it.
- **Settled.** The wording fitted only the move without an answer. Moving and deleting each have their message, with the cause. Messages: `trash.moveFailed.error`, `trash.eraseFailed.error`.

#### L407 · `web:components/Trash.tsx:0daec73b, web:components/Trash.tsx:24de869e, web:components/Trash.tsx:c2623866, web:components/Trash.tsx:8fb25386` · se borra del disco con su historial, sus propuestas y sus piezas. No se puede deshacer. / Eliminar «{titleOf}» para siempre… / Eliminar para siempre… / Eliminar para siempre → Delete “{family}” forever? Its history, proposals and pieces are deleted from this computer. This can’t be undone. / ¿Eliminar «{family}» para siempre? Se borran de este equipo su historial, sus propuestas y sus piezas. No se puede deshacer.

- Destructive actions, high: Action: erase one for good. «se borra del disco con su historial, sus propuestas y sus piezas. No se puede deshacer». Two false parts. (1) If the removal fails, the server swallows the error: the entry leaves the list and the files stay on disk with the suffix .borrando, never shown again. (2) The browser snapshots survive: a new typeface with the same name is born with «Instantánea 13:14» of the erased one, whole design included. Whoever erases for confidentiality is told something untrue; whoever erases by mistake is told there is no way back when one exists.
- Translator, medium (on `web:components/Trash.tsx:aafdc74b`): Built from `«{titleOf}»` + `se borra del disco con su historial, sus propuesta` + `Estas {length} tipografías se borran del disco con`: the plural is decided in code for two forms only; one sentence is cut at each element, so its order cannot change; pieces are joined in the order of Spanish.
- **Answer.** Conceded: if the disk refuses, the server hides the error and the text still says it is gone. The plan must report the failure. Correction: a later erase does retry what was left behind. The text says what is deleted and where. That snapshots survive in the browser is the reviewer's test, not checked here. The translator’s placeholders and plural forms apply to this text.
- **Decision: recorded for the plan**. Basis: trash.ts erase opened.

#### L408 · `web:components/Trash.tsx:da0939c2, web:components/Trash.tsx:496f87c5, web:components/Trash.tsx:39c6eeea, web:components/Trash.tsx:a4c57758` · Vaciar papelera / Estas {length} tipografías se borran del disco con su historial, sus propuestas y sus piezas. No se puede deshacer. / Eliminar las {length} para siempre / Vaciar papelera… → {n} typefaces were deleted forever. “{family}” is still in the Trash: its folder could not be deleted. / Se eliminaron {n} tipografías para siempre. «{family}» sigue en la papelera: no se pudo borrar su carpeta.

- Destructive actions, high: Action: empty the trash. The count and the list are good before the click. After a half failure they lie: with 5 entries, 4 left the trash and 1 was refused, and the dialog still said «Estas 5 tipografías se borran del disco…», listed the five and offered «Eliminar las 5 para siempre». The only new thing was a line, «Otro programa tiene abierta la carpeta del proyecto…», without the name of the typeface. Nothing said that four were already gone, irreversibly. Someone who then cancels believes that the five are safe.
- **Answer.** Conceded: after a half failure the dialog still counts the original list. The plan must count again and say which one stayed.
- **Decision: recorded for the plan**. Basis: Trash.tsx opened (gone is kept).

#### L409 · `server:trash.ts:40b75433` · Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo. → The folder of “{family}” can’t be moved. Another program may have it open. Close it and try again. / No se puede mover la carpeta de «{family}». Puede que otro programa la tenga abierta. Ciérralo y vuelve a intentarlo.

- Destructive actions, medium: The refusal «Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.» does not say which project (it matters when emptying several) and states one cause as a fact: my refusal came from a locked folder, with no program open.
- **Answer.** Conceded: it must say which one, and offer the cause as a possibility.
- **Decision: amended**. Basis: DES.

#### L421 · `web:components/Trash.tsx:030ec455, web:components/Trash.tsx:d1712c4e` · mientras esté en la papelera / para siempre → A piece was made with these letters: “{piece}”, in {project}. It now uses another typeface with the same name. / Una pieza se hizo con estas letras: «{piece}», en {project}. Ahora usa otra tipografía con el mismo nombre.

- Destructive actions, high: When another typeface has the id of the deleted one, the lab answers that no piece uses it, so erasing for good shows no warning although the piece was drawn with it.
- **Answer.** Conceded, and serious: when the id is taken the server answers that no piece is affected, so the dialog warns of nothing. The plan must look for pieces drawn with the old typeface. No copy can repair a warning that does not appear.
- **Decision: recorded for the plan**. Basis: app.ts, /api/trash/:entry/uses, opened: returns an empty list.

#### L429 · `web:components/AddGlyph.tsx:7311f7c5` · Añadir el glifo {typed} → Add glyph {glyph} / Añadir el glifo {glyph}

- Translator, medium: Undo label that becomes the saved history message.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L430 · `web:components/AddGlyph.tsx:b7e152c6` · Carácter / opcional: el que se teclea → Character &lt;small&gt;optional: the one you type&lt;/small&gt; / Carácter &lt;small&gt;opcional: el que se teclea&lt;/small&gt;

- Translator, medium: Label and gloss are two rows of one label element. «el que» agrees with the masculine «carácter», so the second row cannot be translated without the first. Two entries are fine if the gloss is a note of its own: «Opcional. Es lo que se teclea.» / “Optional. What people type.”
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L431 · `web:components/AddGlyph.tsx:c2410539` · El nombre dice cuándo aparece: / a.ss01 / es una alternativa de la a, / f_i (and 3 more) → The name says when the glyph appears: &lt;code&gt;a.ss01&lt;/code&gt; is an alternate of a, &lt;code&gt;f_i&lt;/code&gt; is the f–i ligature, &lt;code&gt;a.sc&lt;/code&gt; is a small cap. / El nombre dice cuándo aparece: &lt;code&gt;a.ss01&lt;/code&gt; es una alternativa de la a; &lt;code&gt;f_i&lt;/code&gt;, la ligadura de f e i; &lt;code&gt;a.sc&lt;/code&gt;, una versalita.

- Translator, medium: Seven rows for one sentence; the verb «es» is elided in the second and third clause and the conjunction «e» is written for this very i, so no piece can be translated alone.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L455 · `web:components/Complete.tsx:da48f3c1` · {n} ✓ → {glyph}: drawn (on screen, {glyph} ✓) / {glyph}: dibujada (en pantalla, {glyph} ✓)

- Translator, medium: A tick alone is read as “check mark”; give it words.
- **Answer.** Conceded: a sign alone is read as "check mark".
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L456 · `web:components/Complete.tsx:5a76e821` · 1 letra / {n} letras → {count, plural, one {# letter} other {# letters}} / {count, plural, one {# letra} other {# letras}}

- Translator, medium: A noun phrase made to be inserted in four other sentences (Complete.tsx:84, Complete.tsx:85, Complete.tsx:118, Complete.tsx:118). As a direct object it needs another case in Polish or German. Put the plural inside each sentence and delete this one.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L457 · `web:components/Complete.tsx:aaf72375` · Completar el alfabeto: {letters} → Complete the alphabet ({count, plural, one {# letter} other {# letters}}) / Completar el alfabeto ({count, plural, one {# letra} other {# letras}})

- Translator, medium: Saved as the history message.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L458 · `web:components/Complete.tsx:e4c711aa` · {0}. Las que tienen dibujo propio no cambiaron. / {letters} más en la fuente / {letters} al día → {kind, select, added {{count, plural, one {Added # letter to the typeface.} other {Added # letters to the typeface.}}} other {{count, plural, one {Updated # letter.} other {Updated # letters.}}}} Letters with a drawing of their own did not change. / {kind, select, added {{count, plural, one {Se añadió # letra a la tipografía.} other {Se añadieron # letras a la tipografía.}}} other {{count, plural, one {Se actualizó # letra.} other {Se actualizaron # letras.}}}} Las que tienen dibujo propio no cambiaron.

- Translator, high: «3 letras al día» has no verb to carry the agreement.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L459 · `web:components/Complete.tsx:c39ed792` · Con dibujo propio / no cambian → &lt;b&gt;With their own drawing&lt;/b&gt; · unchanged / &lt;b&gt;Con dibujo propio&lt;/b&gt; · no cambian

- Translator, medium: Heading and gloss: the verb «cambian» has its subject in the other row.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L460 · `web:components/Complete.tsx:c147a067` · {length} de {length2} / {drawn} de {total} / {0} de {length} / {done} de {total} → {done} of {total} / {done} de {total}

- Translator, medium: Five copies, with placeholders {length}/{length2} or {0}. One key «progress.ofTotal», with a gloss for screen readers. In Japanese the total comes first: named placeholders allow it.
- **Answer.** Conceded: the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L461 · `web:components/Complete.tsx:9c9200fc` · {count} de partes · {count2} de perillas{0}.{1} / · {0} ya están en la fuente y solo se ajustan / También ajusta las perillas de la familia a tus letras. → {parts, plural, one {# letter built from parts} other {# letters built from parts}}, {fromParameters, plural, one {# built from the parameters} other {# built from the parameters}}.{existing, plural, =0 {} one { # is already in the typeface and is only adjusted.} other { # are already in the typeface and are only adjusted.}}{movesParameters, select, yes { It also fits the family’s parameters to your letters.} other {}} / {parts, plural, one {# letra hecha con partes} other {# letras hechas con partes}}, {fromParameters, plural, one {# hecha con los parámetros} other {# hechas con los parámetros}}.{existing, plural, =0 {} one { # ya está en la tipografía y solo se ajusta.} other { # ya están en la tipografía y solo se ajustan.}}{movesParameters, select, yes { También ajusta los parámetros de la familia a tus letras.} other {}}

- Translator, high: «{n} de partes» does not say what is counted; with 1, «1 ya están». Better as three keys, each a whole sentence.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish did not agree with a count of 1. Messages: `glyphs.complete.summary`.

#### L462 · `web:components/Complete.tsx:a37d7932` · Añadir {letters} → Add {count, plural, one {# letter} other {# letters}} / Añadir {count, plural, one {# letra} other {# letras}}

- Translator, medium: Today `Añadir {letters}`: a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L463 · `web:components/Complete.tsx:8dc03d0e` · Aplicar a {letters} → Apply to {count, plural, one {# letter} other {# letters}} / Aplicar a {count, plural, one {# letra} other {# letras}}

- Translator, medium: Today `Aplicar a {letters}`: a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L464 · `web:components/Complete.tsx:eef7f64a` · No se pudo completar: {error} → Could not complete the alphabet: {reason} / No se pudo completar el alfabeto: {reason}

- Translator, medium: {error} comes from a worker as free text: needs a code.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L494 · `web:components/Italic.tsx:7bbf271d` · y {0} más → {letters, list} and {count} more / {letters, list} y {count} más

- Translator, medium: Leading space, glued after a list joined by hand.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L495 · `web:components/Italic.tsx:9223b212` · cursiva / redonda → (no wording: behavior or note)

- Wording: Data, notation or a fragment that disappears into the messages named in the objection.
- Translator, high: A bare noun stored to be spliced into Italic.tsx:85/Italic.tsx:85 and others. «cursiva» and «redonda» are both feminine, so Spanish hides the problem; French “italique” / “romain” are not, and German changes the article (die Kursive / der Aufrechte).
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L496 · `web:components/Italic.tsx:d806616f` · Nace como otra tipografía, unida a «{family}»: podrás retocarla por su cuenta y las dos saldrán juntas en el release. {0}La redonda no cambia. / Lleva la misma piel, {skinLabel}, y podrás cambiársela. → It starts as a typeface of its own, paired with “{family}”. You can refine it separately, and both are exported together. {hasSkin, select, yes {It wears the same skin ({skin}), which you can change.} other {}} The upright does not change. / Nace como otra tipografía, emparejada con «{family}». Podrás retocarla por su cuenta y las dos se exportarán juntas. {hasSkin, select, yes {Lleva la misma piel ({skin}), que podrás cambiar.} other {}} La redonda no cambia.

- Translator, medium: Built from `Nace como otra tipografía, unida a «{family}»: pod` + `Lleva la misma piel, {skinLabel}, y podrás cambiár`: pieces are joined in the order of Spanish; a translatable name or a sentence from elsewhere enters the slot, and nothing says its gender or case.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L497 · `web:components/Italic.tsx:d389cb8e` · Su {half} está en la papelera. {0} / Si creas otra, la de la papelera quedará suelta. → {half, select, italic {Its italic is in the Trash. If you create another one, that one will be left without its pair.} other {Its upright is in the Trash.}} / {half, select, italic {Su cursiva está en la papelera. Si creas otra, esa quedará sin pareja.} other {Su redonda está en la papelera.}}

- Translator, medium: The second sentence only exists when the half is the italic, so the select can hold it whole.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L540 · `web:components/Trash.tsx:6ec2488b` · «{family}» está de vuelta. → “{typeface}” was restored. / Se restauró «{typeface}».

- Translator, medium: P175. «de vuelta» avoids the gender well; the impersonal form does too.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case. The names in it follow P175.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L541 · `web:components/Trash.tsx:663fc76c` · No se pudo recuperar «{family}» → Could not restore “{typeface}”. {reason} / No se pudo restaurar «{typeface}». {reason}

- Translator, medium: failure() glues a cause after it.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L542 · `web:components/Trash.tsx:55ecc471` · Una pieza de otro proyecto usa sus letras y se quedará sin ellas / {length} piezas de otros proyectos usan sus letras y se quedarán sin ellas / para siempre / mientras esté en la papelera (and 1 more) → {scope, select, forever {{count, plural, one {A piece in another typeface uses its letters and will lose them forever:} other {# pieces in other typefaces use its letters and will lose them forever:}}} other {{count, plural, one {A piece in another typeface uses its letters and will be without them until you restore them:} other {# pieces in other typefaces use its letters and will be without them until you restore them:}}}} / {scope, select, forever {{count, plural, one {Una pieza de otra tipografía usa sus letras y las perderá para siempre:} other {# piezas de otras tipografías usan sus letras y las perderán para siempre:}}} other {{count, plural, one {Una pieza de otra tipografía usa sus letras y se quedará sin ellas hasta que las restaures:} other {# piezas de otras tipografías usan sus letras y se quedarán sin ellas hasta que las restaures:}}}}

- Translator, high: «mientras esté» has a singular subject that is never named (the typeface), and the code uses it when two typefaces go: it should be «estén». In English “it” could be the piece. «hasta que las restaures» / “until you restore them” speaks of the letters and fits one typeface or two.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L404, L421, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L543 · `web:components/Trash.tsx:556698d0` · «{name}» / en {family} → “{piece}” in {family} / «{piece}» en {family}

- Translator, medium: Built from `«{name}»` + `en {family}`: one sentence is cut at each element, so its order cannot change; pieces are joined in the order of Spanish.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L544 · `web:components/Trash.tsx:bb090c5d` · {family}, redonda y cursiva → {family}, upright and italic / {family}, redonda y cursiva

- Translator, medium: A phrase spliced into Trash.tsx:119 and Trash.tsx:128, inside quotes: «“Lab Sans, redonda y cursiva”».
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L545 · `web:components/Trash.tsx:ccbd18e5` · «{named}» / pasan a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarlas / pasa a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarla / {0} cuando quieras. → {both, select, yes {&lt;b&gt;“{family}”&lt;/b&gt;, upright and italic, will move to the Trash with their history, proposals and pieces. You can restore them at any time.} other {&lt;b&gt;“{family}”&lt;/b&gt; will move to the Trash with its history, proposals and pieces. You can restore it at any time.}} / {both, select, yes {&lt;b&gt;«{family}»&lt;/b&gt;, redonda y cursiva, pasan a la papelera con su historial, sus propuestas y sus piezas. Se pueden restaurar cuando quieras.} other {&lt;b&gt;«{family}»&lt;/b&gt; pasa a la papelera con su historial, sus propuestas y sus piezas. Se puede restaurar cuando quieras.}}

- Translator, high: «recuperarla / recuperarlas»: the pronoun encodes gender and number of a noun that is not there. «Se puede restaurar» needs neither.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L546 · `web:components/Trash.tsx:870238e0` · Su {0} se queda, y saldrá sola en el release hasta que recuperes esta. / cursiva / redonda → {staying, select, italic {Its italic stays, and will be exported alone until you restore the upright.} other {Its upright stays, and will be exported alone until you restore the italic.}} / {staying, select, italic {Su cursiva se queda y se exportará sola hasta que restaures la redonda.} other {Su redonda se queda y se exportará sola hasta que restaures la cursiva.}}

- Translator, medium: «sola» and «esta» agree with a spliced noun.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case. Where it overlaps with entry L405, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L547 · `web:components/Trash.tsx:c1360712` · Eliminar «{named}» → {both, select, yes {Move “{family}”, upright and italic, to Trash} other {Move “{family}” to Trash}} / {both, select, yes {Mover «{family}», redonda y cursiva, a la papelera} other {Mover «{family}» a la papelera}}

- Translator, medium: A button that carries «{family}, redonda y cursiva» grows without limit: the name is already in the text above.
- **Answer.** Refused in part: the name of what is moved must stay in reach. The button is short on screen and carries the family in its accessible name, as P174 decides.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The button names the typeface, in view and in its accessible name, as in names.md. Messages: `trash.move.confirm.label`.

#### L548 · `web:components/Trash.tsx:82eb17e2` · Eliminar «{titleOf}» para siempre / Eliminar las {length} para siempre → {count, plural, one {Delete “{family}” forever} other {Delete all # forever}} / {count, plural, one {Eliminar «{family}» para siempre} other {Eliminar las # para siempre}}

- Translator, medium: The article «las» stands for a noun that is not in the button.
- **Answer.** Conceded: the plural is made by hand; the message carries its plural forms; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case. Where it overlaps with entry L408, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The button names the typeface, as in names.md. Messages: `trash.erase.confirm.label`.

#### L549 · `web:components/Trash.tsx:8fb25386` · Eliminar para siempre / Vaciar papelera → {count, plural, one {Delete forever} other {Empty Trash}} / {count, plural, one {Eliminar para siempre} other {Vaciar papelera}}

- Translator, medium: A count chooses the action: with one typeface in the bin, «Vaciar papelera» opens a dialog called otherwise. Two keys chosen by the action, not by the number.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the plural is made by hand; the message carries its plural forms. Where it overlaps with entry L407, L408, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L550 · `web:components/Trash.tsx:78d7c1e2` · Recuperar «{titleOf}» → Restore “{typeface}” / Restaurar «{typeface}»

- Translator, medium: Today `Recuperar «{titleOf}»`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded: one sentence, one readable placeholder, with the verb of P175.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L718 · `engine:complete/complete.ts:e0b13976` · falta dibujar {what} / la {n} → {glyphs, list} must be drawn first. / Falta dibujar {glyphs, list}.

- Translator, medium: `la ${n}` gives «la nine» and «la H»: an article plus a glyph name. These reasons also reach the agent inside an English sentence (draw.ts:277).
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L719 · `engine:complete/complete.ts:78742974` · la {twin} lleva remates y de cabeza quedarían al revés / la {0} de cabeza / 9 / 6 → “{glyph}” turned upside down / “{glyph}” has serifs, and they would end up upside down. / «{glyph}» girada / «{glyph}» lleva serifas, y giradas quedarían al revés.

- Translator, medium: «la 9 de cabeza»: the article fits only by thinking «la letra»; «de cabeza» is Mexican usage and idiomatic elsewhere («head first»).
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.


## Whole interface: language, saving and messages


### Glossary terms

#### L179 · `typeface` · {'name': 'tipografía', 'onScreen': 32, 'seenByAgents': 2, 'examples': ['apps/web/src/components/CommandPalette.tsx:82', 'apps/web/src/components/CommandPalette.tsx:84', 'apps/web/src/components/FitnessPanel.tsx:74']}, {'name': 'proyecto', 'onScreen': 13, 'seenByAgents': 4, 'examples': ['apps/web/src/components/AgentPanel.tsx:117', 'apps/web/src/components/AgentPanel.tsx:114', 'apps/web/src/compone → Typeface: The design of a whole set of letters, figures and signs. It is what you make here. / Tipografía: El diseño de un conjunto de letras, cifras y signos. Es lo que haces aquí.

- Type designer (Spanish), low: The term is right. The «qué no es» says «el archivo que instalas en el ordenador»: «ordenador» is Spain only, and the lab's readers are also Latin American. It also forbids «tipo de letra» only as a project name, which is fine.
- First-time user, high: EN: «A typeface is the design». Of what? It is the first word of the product and its definition is cut short. The Spanish one is complete.
- Translator, low: «tipografía» is also the discipline and, for many, any font. Safe with a determiner («esta tipografía»); as a bare label it needs the note.
- **Answer.** The word stands. The English definition was cut in half and is replaced; «ordenador» leaves the Spanish.
- **Decision: amended**. Basis: Three reviewers on the text, none on the word.

#### L180 · `font` · {'name': 'fuente', 'onScreen': 63, 'seenByAgents': 10, 'examples': ['packages/lettering/src/species/index.ts:120', 'apps/web/src/components/TopBar.tsx:191', 'apps/web/src/modes/Tester.tsx:268']} → Font: The file that installs or loads one typeface, or one style of it. / Fuente: El archivo que se instala o se carga en una web para escribir con tu tipografía.

- Type designer (English), low: The term is right, the entry is not: the definition ("a font is a file that lets you use it") has lost what "it" is, and the forbidden list, copied from Typeface, forbids "font".
- **Answer.** The definition had lost its subject and its list of forbidden words forbade the word itself. Both are repaired.
- **Decision: amended**. Basis: EN; OpenType usage in the study.

#### L181 · `family` · {'name': 'familia', 'onScreen': 24, 'seenByAgents': 6, 'examples': ['apps/web/src/components/Inspector.tsx:249', 'apps/web/src/components/Complete.tsx:116', 'apps/web/src/lib/skin.ts:34']} → Family: Every style that shares a design and a name, upright and italic included. / Familia tipográfica: Todos los estilos que comparten diseño y nombre, con la redonda y la cursiva.

- Type designer (English), low: "Family" is right. But the product counts an upright and its italic as two typefaces (P013, risk) while the trade counts them as one family and usually one typeface. The entry must say which the interface follows.
- Translator, medium: Same thing in both, but the English definition is the only one that says the name is shared. The interface field shows one name for a project that is half a family. Length: 217 % longer in Spanish.
- Short form: Family / Familia
- **Answer.** The short Spanish form matches the English and the field on screen, and the entry now says where the italic belongs.
- **Decision: amended**. Basis: TR and EN; P013.

#### L182 · `style` · {'name': 'estilo', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['packages/lettering/src/species/index.ts:45']} → Style: One named member of a family, for example SemiBold Italic. / Estilo: Cada una de las variedades con nombre de una familia: Light, Regular, Bold, Italic. En el oficio también se dice «variante»; aquí esa palabra es solo para los resultados al azar.

- Type designer (Spanish), medium: «Estilo» is right, but the entry does not warn that the trade says «variante» for exactly this, while the product uses «variante» for a random child of the Criadero. A Mexican designer reading «12 variantes» will count styles.
- Type designer (English), low: The definition says "One named variant" and the same entry forbids "variant", which the product reserves for the exploration grid.
- Translator, medium: Spanish examples translate the style names («fina, regular, negrita») while the screen and the files say Light, Regular, Bold (P016: names are never translated). A reader looks for «negrita» and does not find it.
- **Answer.** All three points are right: the definition used a reserved word, translated names that are never translated, and did not warn that the trade says «variante».
- **Decision: amended**. Basis: TR, EN and ES.

#### L183 · `master` · {'name': 'master', 'onScreen': 34, 'seenByAgents': 56, 'examples': ['apps/web/src/components/Inspector.tsx:310', 'apps/web/src/components/CommandPalette.tsx:75', 'apps/web/src/components/Inspector.tsx:311']}, {'name': 'masters', 'onScreen': 25, 'seenByAgents': 28, 'examples': ['apps/web/src/components/Inspector.tsx:318', 'apps/web/src/lib/store.ts:262', 'apps/web/src/components/DrawingNotes.tsx:16 → Master: A complete drawing of the typeface at one point of an axis, such as Light, Regular or Bold. The styles in between are calculated. / Máster (plural: másteres): Dibujo completo de la tipografía en un punto de un eje, como Light, Regular o Bold. Los estilos intermedios se calculan.

- Type designer (Spanish), high: Two errors. The definition puts a master «en un extremo de un eje», but the lab's families have Regular as a drawn master in the middle. And «maestro» is dismissed as the word of a translated foundry blog, which is not so: a native Mexican process article uses it throughout. «Máster» still wins on the Spanish of the tools.
- Type designer (English), low: The term survives. I tried "source": Fontra and RoboFont prefer it, but OpenType defines "Master" and Glyphs and FontLab say master, and here "source" already means where a piece takes its letters. The definition does not fit the product: most masters here are sets of parameter values, not drawings.
- First-time user, medium: Spanish uses «extremo de un eje»; English uses «one point of the design» and «styles». I need the consequence, not the theory.
- Translator, high: The two definitions have different boundaries, and the Spanish one is false here: it says a master sits «en un extremo de un eje», but the default project has a Regular master in the middle of the axis (lintGlyph on a new project lists light, regular, bold).
- Checked: Parangone (Mexico) writes «extremos maestros» and «los 4 maestros» in a text of its own. The Spanish Glyphs tutorial writes «másteres».
- Short form: Master / Máster
- **Answer.** The Spanish definition was false: the starts have a Regular master in the middle. And «maestro» is not only a translated word; a Mexican foundry writes it. «Máster» still wins as the word of the Spanish Glyphs tutorials.
- **Decision: amended**. Basis: parangone.com/2021/03/19/galeana, opened: «extremos maestros», «los 4 maestros»; Spanish Glyphs tutorial, opened: «Configurar los másteres».

#### L184 · `instance` · {'name': 'instancia', 'onScreen': 4, 'seenByAgents': 0, 'examples': ['apps/web/src/components/CommandPalette.tsx:76', 'apps/web/src/components/TopBar.tsx:160', 'apps/web/src/modes/Tester.tsx:166']} → Instance: A style calculated at one point of the axes. With a name, it appears in font menus. / Instancia: Estilo que se calcula en un punto concreto de los ejes. Con nombre, aparece en los menús de fuentes.

- Type designer (Spanish), low: «Es lo que se exporta» is only true of static fonts. A variable font carries the masters, and the instances are names on the axis.
- Type designer (English), medium: The concept says "a named position" and the entry excludes "where the preview slider happens to be". OpenType says the opposite: a variation instance is a font face at any position; only a "named instance" has a name. A variable-font designer will catch this.
- First-time user, medium: «Position on the axes» / «punto concreto de los ejes»: axes are maths to me.
- Translator, medium: Spanish adds «Es lo que se exporta», which is untrue when the export is one variable font or one static font per master (static skins). English adds the font menu.
- **Answer.** «Es lo que se exporta» is false for a variable font and goes. "Named instance" is the exact term where a sentence has to tell it from any other position.
- **Decision: amended**. Basis: TR, ES and EN on the OpenType definition.

#### L185 · `design-axis` · {'name': 'eje', 'onScreen': 17, 'seenByAgents': 12, 'examples': ['packages/engine/src/params.ts:85', 'apps/web/src/components/TopBar.tsx:118', 'apps/web/src/components/TopBar.tsx:118']} → Axis: A continuous range of the design, such as light to bold or narrow to wide. / Eje: Recorrido continuo entre dos extremos del diseño, como de fina a gruesa o de estrecha a ancha.

- Translator, medium: «En el eje de peso vas de la más fina a la más gruesa» describes one axis only; the elastic library has Width, Height and Roof.
- **Answer.** The Spanish described only the weight axis; one library has others.
- **Decision: amended**. Basis: TR.

#### L186 · `variable-static-font` · {'name': 'fuente variable', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/lib/skin.ts:24', 'apps/web/src/lib/skin.ts:34']}, {'name': 'eje variable', 'onScreen': 4, 'seenByAgents': 3, 'examples': ['apps/web/src/components/CommandPalette.tsx:77', 'packages/lettering/src/skins/espinas.ts:85', 'packages/lettering/src/skins/facetas.ts:13']} → Variable font; Static font: A variable font holds a whole range of styles in one file. A static font holds one style. / Fuente variable; Fuente estática: Una fuente variable reúne en un archivo todos los estilos y los intermedios. Una fuente estática contiene un solo estilo.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L187 · `glyph` · {'name': 'glifo', 'onScreen': 43, 'seenByAgents': 10, 'examples': ['apps/web/src/lib/store.ts:13', 'apps/web/src/components/AddGlyph.tsx:52', 'apps/web/src/components/AgentPanel.tsx:36']}, {'name': 'glifos', 'onScreen': 25, 'seenByAgents': 7, 'examples': ['apps/web/src/components/CommandPalette.tsx:90', 'apps/web/src/lib/store.ts:12', 'apps/web/src/lib/proposals.ts:174']} → Glyph: One drawing in the font. One letter can have several. / Glifo: Cada uno de los dibujos que contiene una fuente. Una misma letra puede tener varios: la a normal, la versalita, una alternativa.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L188 · `character-letter` · {'name': 'carácter', 'onScreen': 9, 'seenByAgents': 2, 'examples': ['apps/web/src/components/AddGlyph.tsx:55', 'apps/web/src/modes/Release.tsx:91', 'apps/web/src/components/AddGlyph.tsx:26']}, {'name': 'letra', 'onScreen': 76, 'seenByAgents': 35, 'examples': ['apps/web/src/components/Complete.tsx:81', 'apps/web/src/lib/proposals.ts:175', 'apps/web/src/components/FormStrip.tsx:28']} → Character; Letter: Character: what you type; a letter, a figure or a sign. Letter: a character of the alphabet. Punctuation and symbols: the rest. / Carácter; Letra: Carácter: lo que escribes con el teclado. Letra: un carácter del alfabeto. Puntuación y símbolos: los demás.

- Type designer (Spanish), medium: «Signo» is defined as what is not a letter. In the trade it is the opposite: the general word for any drawn character, letters included. A designer will read «faltan 12 signos» as twelve glyphs of any kind.
- First-time user, low: English explains «character» with «glyph», the harder word.
- Translator, medium: English has two terms, Spanish three («signo»). Fine, but «signo» then needs an English partner or it will be translated as “sign”.
- **Answer.** Conceded: in the trade «signo» is the general word, letters included, so it cannot mean what is not a letter.
- **Decision: amended**. Basis: ES; TR on the missing partner.

#### L189 · `alternate` · {'name': 'alternativa', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/AddGlyph.tsx:58', 'apps/web/src/components/GlyphRail.tsx:128']} → Alternate glyph: Another drawing of the same character that an app can switch to. / Glifo alternativo: Otro dibujo del mismo carácter, que se elige en los programas que lo permiten.

- First-time user, low: Spanish «se activa con una función OpenType» explains one unknown with another.
- Translator, medium: “Alternate” is noun, adjective and verb; «alternativa» also means option.
- Short form: Alternate / Alternativa
- **Answer.** The full form carries the noun that both languages need; the definition no longer leans on another term.
- **Decision: amended**. Basis: TR and 1ST.

#### L190 · `ligature` · {'name': 'ligadura', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/AddGlyph.tsx:58', 'apps/web/src/components/GlyphRail.tsx:128']} → Ligature: One glyph that stands for two or more characters in a row, such as fi. / Ligadura: Un solo glifo que sustituye a dos o más letras seguidas, unidas o no, como fi.

- Type designer (Spanish), low: «Une dos o más letras» leaves out ligatures whose letters do not touch. What makes it a ligature is that one glyph stands for several.
- **Answer.** Right: replacing is what makes it a ligature, not touching.
- **Decision: amended**. Basis: ES.

#### L191 · `small-caps` · {'name': 'versalita', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/AddGlyph.tsx:58']} → Small caps: Capitals drawn small, to sit beside lowercase letters. / Versalitas: Letras con forma de mayúscula y altura parecida a la de las minúsculas, dibujadas para convivir con ellas.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L192 · `opentype-feature` · {'name': 'features', 'onScreen': 5, 'seenByAgents': 8, 'examples': ['apps/web/src/lib/proposals.ts:177', 'apps/server/src/tools.ts:306', 'pipeline/fontlab/compile.py:251']}, {'name': 'feature', 'onScreen': 0, 'seenByAgents': 2, 'examples': ['apps/server/src/specs.ts:263', 'apps/server/src/specs.ts:208']} → OpenType feature: A behavior of the font that an app can turn on, such as ligatures or small caps. / Función OpenType: Comportamiento de la fuente que un programa puede activar, como las ligaduras o las versalitas.

- User of another editor, low: Absence: the agents can set features and I cannot see them. My editors have a Features tab or editor. The add-glyph dialog explains suffixes, which is the only hint.
- Translator, medium: “Feature” alone also names a parameter in the breeding texts («rasgo»). «Función» alone reads as a program function.
- **Answer.** The remark asks for what the entry already recommends: the full form always.
- **Decision: accepted as proposed**. Basis: TR.

#### L193 · `upright` · {'name': 'redonda', 'onScreen': 28, 'seenByAgents': 8, 'examples': ['apps/web/src/components/Italic.tsx:55', 'apps/web/src/lib/skin.ts:31', 'apps/web/src/components/Italic.tsx:87']}, {'name': 'redondo', 'onScreen': 3, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:23', 'apps/web/src/modes/glyph/Tools.tsx:31', 'packages/engine/src/params.ts:141']} → Upright: The normal style of the family, the one that is not italic. / Redonda: El estilo normal de la familia, el que no es cursiva. En la ayuda: romana.

- Type designer (Spanish), medium: «Redonda» is correct and is what I would write in Spain. In Mexico and much of Latin America the pair is «romana / itálica», and the entry forbids both without giving the reader a bridge. In a product full of round letters, «Redonda» alone is misread first as a shape.
- Translator, medium: A start is also called «Redonda» (P042). The Spanish definition says «la letra vertical», a feature that a slanted upright does not have.
- **Answer.** The definition no longer says vertical, since an upright can be slanted, and the bridge for readers in Mexico is in the hint. The start is now «Redondeada» (P042).
- **Decision: amended**. Basis: TR and ES; P134.

#### L194 · `italic` · {'name': 'cursiva', 'onScreen': 31, 'seenByAgents': 11, 'examples': ['apps/web/src/components/Italic.tsx:55', 'apps/web/src/lib/skin.ts:31', 'apps/web/src/lib/pair.ts:29']} → Italic: The slanted companion of the upright, usually with letter shapes of its own. / Cursiva: La compañera de la redonda, casi siempre inclinada y con dibujo propio.

- Type designer (Spanish), medium: The word is right, but the «qué no es» is about the upright («La redonda no es una letra de formas circulares»). A cursive entry has to say that an oblique is not a cursive. «Itálica» needs to be a search alias, since it is the daily word in Mexico.
- Type designer (English), low: Right term, orphaned definition: "The italic is its companion" needs the Upright entry above it.
- First-time user, low: The English definition is the second half of a sentence: «its companion» of what?
- Translator, low: «su compañera inclinada» leaves out upright italics; tiny.
- **Answer.** The definition depended on the entry above it and the exclusion belonged to another entry. Both are rewritten.
- **Decision: amended**. Basis: 1ST, EN, TR and ES.

#### L195 · `vendor-id` · {'name': 'vendor id', 'onScreen': 3, 'seenByAgents': 2, 'examples': ['apps/web/src/components/Inspector.tsx:249', 'apps/web/src/components/Review.tsx:24', 'apps/web/src/modes/Release.tsx:20']} → Vendor ID: Four characters that identify the foundry inside the font file. / Código de la fundición (Vendor ID): Cuatro caracteres que identifican en el archivo a quien hace la fuente.

- Type designer (Spanish), medium: No designer has heard «código de fundición»; without the article it also reads as a metal-casting code. And «fundición» is not the word everywhere: a Mexican colleague writes «fundidora». People who fill this field learnt it as Vendor ID, so the English has to stay in sight, not only in the documentation.
- Type designer (English), medium: There is no English entry for a label that is on screen. It is an OpenType field and must be fixed before translation, or it becomes "Foundry code" on the way back from Spanish.
- First-time user, medium: No English term or definition. The Spanish definition says «publica la fuente», but not what to do if I am nobody: the review complains about «NONE».
- User of another editor, low: Leave the English field name visible in both languages.
- Translator, high: No English term, and the Spanish is not the English of today’s screen: “foundry code” would come back from any translator. Without the partner, the field’s value NONE and its help cannot be matched to the font format.
- Checked in the code: the review asks for four capitals or digits and does not accept NONE.
- **Answer.** The English side existed on screen and was missing here. That it may be left empty is not promised: the check complains about NONE, and changing that is for the plan.
- **Decision: amended**. Basis: Five reviewers; Review.tsx opened (pattern of four characters, not NONE).

#### L196 · `weight` · {'name': 'peso', 'onScreen': 33, 'seenByAgents': 15, 'examples': ['apps/web/src/modes/Tester.tsx:297', 'packages/lettering/src/breed-organic.ts:181', 'packages/lettering/src/schema.ts:94']}, {'name': 'pesos', 'onScreen': 22, 'seenByAgents': 13, 'examples': ['apps/web/src/lib/skin.ts:34', 'apps/web/src/modes/glyph/Tools.tsx:117', 'apps/web/src/components/LetterFields.tsx:65']}, {'name': 'weight', ' → Weight: How light or bold the whole style looks. On the usual scale, Regular is 400. / Peso: Lo fina o gruesa que se ve la letra en conjunto. En la escala habitual, Regular es 400.

- Type designer (Spanish), high: The definition is that of a position on an axis, copied from axis-position. Weight is how dark the letter looks because of its strokes; 400 is only its number.
- First-time user, low: Spanish: «si coincide con una instancia» and «punto del eje».
- Translator, high: The two sides define different things. English: how light or bold a style is. Spanish: «El punto del eje que estás viendo», which is the definition of axis-position word for word. Length: 50 % longer in English.
- **Answer.** Conceded: the Spanish definition was that of the position on an axis, copied.
- **Decision: amended**. Basis: TR and ES, high severity.

#### L197 · `stem-thickness` · {'name': 'peso (asta)', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/engine/src/params.ts:83']}, {'name': 'grosor', 'onScreen': 20, 'seenByAgents': 13, 'examples': ['packages/lettering/src/skins/eco.ts:13', 'apps/web/src/modes/glyph/Tools.tsx:39', 'apps/web/src/modes/glyph/Points.tsx:51']} → Stem thickness: How thick the vertical strokes are, in font units. / Grosor del asta: Lo gruesos que son los trazos verticales, en unidades de la fuente.

- Type designer (Spanish), medium: The draft says the compound has no source. It has, with the article: «grosor del asta». Without the article it is telegraphic. The draft lists «fuste» only from memory; a Mexican type glossary does use it. My own confidence in this label is higher than the draft's.
- First-time user, medium: «Font units» / «medido en unidades»: units of what? I would type 2 and get a hair.
- User of another editor, low: Trade form in the hint: stem width / «ancho del asta».
- Translator, medium: The Spanish definition defines «asta», not the thickness. «asta» is also flagpole and horn (there is a skin with horns, «cuernos»).
- Checked: «disminuir el grosor del asta» stands in the third workshop of Unos Tipos Duros; the Spanish Glyphs tutorial writes «el ancho del asta». The draft said there was no source.
- **Answer.** The compound does have a Spanish source, with its article; the draft's note was wrong. The definition now defines the thickness and not the stem.
- **Decision: amended**. Basis: Unos Tipos Duros, opened: «disminuir el grosor del asta».

#### L198 · `contrast` · {'name': 'contraste', 'onScreen': 14, 'seenByAgents': 8, 'examples': ['packages/engine/src/params.ts:84', 'apps/web/src/components/AgentPanel.tsx:117', 'apps/web/src/modes/Tester.tsx:100']} → Contrast: The difference between the thick and thin parts of a letter. / Contraste: Diferencia entre las partes gruesas y las finas de una letra.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L199 · `stress` · {'name': 'eje de modulación', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/engine/src/params.ts:85']} → Stress angle: Where round letters get thin: 0 is vertical; negative, the oblique stress of a broad-nib pen. / Ángulo de modulación: Por dónde se afinan las letras redondas: 0, en vertical; negativo, en oblicuo, como con pluma ancha.

- Type designer (English), low: "Stress angle" is right; the label alone does not tell which way is which. In the engine a negative value gives the traditional left-leaning axis (thin at about 11 and 5 o'clock), a positive one the reverse, and today's hint says only that inclined is humanist.
- First-time user, low: «Tilt of the thick and thin parts» asks me to see something I never noticed; «eje de modulación» suggests radio.
- Translator, medium: “Stress” reads as strain or accent; «eje» clashes with the variation axis. Length: 42 % longer in Spanish.
- Short form: Stress / Modulación
- **Answer.** «Eje» leaves the label because it already names the variation axis, and the sign is explained.
- **Decision: amended**. Basis: TR, EN and 1ST; P063.

#### L200 · `terminal` · {'name': 'terminal', 'onScreen': 6, 'seenByAgents': 9, 'examples': ['packages/engine/src/params.ts:91', 'packages/engine/src/params.ts:92', 'packages/engine/src/checks.ts:110']}, {'name': 'puntas', 'onScreen': 13, 'seenByAgents': 11, 'examples': ['packages/lettering/src/liquid/style.ts:46', 'packages/lettering/src/liquid/style.ts:46', 'packages/lettering/src/skins/hueso.ts:24']}, {'name': 'cómo te → Terminal: The end of a stroke that has no serif, such as the tips of c. / Terminal (el terminal): La punta de un trazo que no lleva serifa, como las de la c.

- First-time user, low: Defined only by the absence of a serif, in both languages.
- Translator, medium: In both languages also a computer terminal, and the text about MCP in the same interface shows a command to run in one.
- **Answer.** The example supplies what was missing. The clash with a computer's terminal is real in one passage only, about agents: there it must say "command line" / «línea de comandos».
- **Decision: amended**. Basis: 1ST and TR.

#### L201 · `serif` · {'name': 'serifa', 'onScreen': 16, 'seenByAgents': 8, 'examples': ['apps/web/src/modes/glyph/Tools.tsx:31', 'packages/engine/src/checks.ts:265', 'apps/web/src/components/Inspector.tsx:23']}, {'name': 'serifas', 'onScreen': 12, 'seenByAgents': 7, 'examples': ['packages/engine/src/params.ts:93', 'apps/web/src/lib/criadero-fuente.ts:117', 'apps/web/src/lib/criadero-fuente.ts:115']}, {'name': 'remate' → Serif: The small stroke that finishes a main stroke. / Serifa: Pequeño trazo que acaba los extremos de las astas.

- Type designer (Spanish), low: «Serifa» is right for one meaning per word. But «remate» is not only traditional: it is the working word in Mexico, Argentina and Spain, so it belongs in the hint and the search, not just among the forbidden.
- Translator, low: «Una letra sin serifas se llama también “de palo seco”» is extra information that English lacks.
- **Answer.** «Remate» goes into the search aliases; it is not the label, because half the trade uses it for any stroke ending.
- **Decision: amended**. Basis: ES.

#### L202 · `terminals-serifs-group` · {'name': 'remates', 'onScreen': 39, 'seenByAgents': 27, 'examples': ['apps/web/src/components/Inspector.tsx:13', 'apps/web/src/lib/criadero-fuente.ts:18', 'apps/web/src/lib/variations.ts:6']} → Serifs &amp; terminals: How strokes end, with a serif or without one. / Serifas y terminales: Cómo acaban los trazos, con serifa o sin ella.

- Type designer (Spanish), low: The title is clear but long. Two sources use an umbrella word, and the draft does not count them. Against my own shorter wish: Letrástica heads both serifs and bare ends with «Tipo de remate», so today's «Remates» is less wrong than the draft says.
- Type designer (English), low: A correct heading for eight of its parameters and false for the rest while cuts, stencil and webs stay in it. In the panel the serif choice governs whether Terminal cut works at all, so it should come first.
- First-time user, medium: The English definition explains «terminal» by «serif», a second unknown word. Spanish «con qué corte» is unexplained.
- Translator, medium: 20 characters where «Remates» had 7; a third language gets to 30 (German „Strichenden & Serifen“ 21). The “&” does not exist in Spanish and is written «y»: fine.
- **Answer.** The serif leads because it decides whether the terminal cut acts. The shorter «Terminaciones» has fewer sources.
- **Decision: amended**. Basis: EN; P029.

#### L203 · `serif-kinds` · {'name': 'slab', 'onScreen': 3, 'seenByAgents': 2, 'examples': ['apps/web/src/components/Inspector.tsx:23', 'packages/engine/src/params.ts:93', 'packages/engine/src/params.ts:93']}, {'name': 'romana', 'onScreen': 8, 'seenByAgents': 7, 'examples': ['apps/web/src/components/Inspector.tsx:23', 'packages/lettering/src/starts.ts:41', 'packages/engine/src/params.ts:146']}, {'name': 'egipcia', 'onScreen' → None; Slab; Bracketed: The three kinds of serif. Bracketed: a curve joins the serif to the stem; its size is set below, and at 0 there is none. / Sin serifa; Egipcia; Con curva: Las tres clases de serifa. «Con curva»: una curva une la serifa al asta; su tamaño se ajusta debajo, y a 0 no hay curva.

- Type designer (Spanish), high: «Romana» is not a kind of serif. For half the readers it is the upright, and for all of them a genre, a start in the gallery and a script. The trade has a name for the curve that joins serif and stem: apófige. The option should name the curve.
- Type designer (English), medium: "Bracketed" is untrue at one end of its own range. The option is a whole roman construction (thin tips, beaks, ball terminals) and a separate knob sets the bracket from 0; at 0, the setting for a Didone, the serif has no bracket. The interface would show "Serifs: Bracketed" over an unbracketed serif.
- First-time user, medium: «Joins the stem with a curve»: stem is not explained; «egipcia» and «romana» suggest history, not shape.
- Translator, medium: «Romana» is not the pair of “Bracketed”: romana is a class of typeface (and the upright in some catalogues), bracketed is the curved join. And the adjectives hang from «serifa» in Spanish and from nothing in English.
- Checked in the code: the start Didona uses this option with the bracket at 0.
- **Answer.** Every candidate for the third option is false somewhere. Settled by ruling 9 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 9. Basis: starts.ts:42 opened.
- Reason: False in one start that explains itself, rather than ambiguous everywhere: "Roman" / «Romana» also names the upright, a genre and one of the starts.
- Strongest argument against: The curve can be 0, and in the start Didona it is: there the option says a thing that the letters do not have.
- To overrule: "The option is the whole roman construction, not its join": Roman / Romana.

#### L204 · `counter` · {'name': 'contraforma', 'onScreen': 4, 'seenByAgents': 4, 'examples': ['packages/engine/src/complete/parts.ts:91', 'packages/engine/src/checks.ts:261', 'packages/engine/src/complete/recipes.ts:256']}, {'name': 'contraformas', 'onScreen': 4, 'seenByAgents': 4, 'examples': ['packages/engine/src/checks.ts:261', 'packages/engine/src/judge.ts:124', 'packages/engine/src/params.ts:104']} → Counter: The white space inside a letter, closed as in “o” or partly open as in “n”. / Contraforma: Espacio blanco dentro de una letra, cerrado como en la «o» o abierto como en la «n».

- Type designer (English), low: Term right. The definition is about the bowl first and reaches the counter last, because it is a shared paragraph.
- Type designer (English), medium: A data fault in the glossary: terms that were studied together carry the whole paragraph of the group. 50 terms in 20 groups share a word-for-word "what it is not", often about a neighbour (Baseline: "the ascender knob is the drawn height of b, d, h"; Adjustment: "not an adjustment to a single letter"). 5 terms with an English name have no English definition. If the glossary feeds tooltips or a translator, these go out as they are.
- First-time user, low: The English definition opens with «bowl» and defines it instead of the counter.
- Translator, medium: English says the counter is the space enclosed by the bowl, so “n” has none; Spanish includes the open one of the n. The lab’s judge measures both. Length: 57 % longer in Spanish.
- **Answer.** The English defined the bowl first and left out open counters. Rewritten to the reach of the Spanish.
- **Decision: amended**. Basis: EN, TR and 1ST.

#### L205 · `aperture` · {'name': 'apertura', 'onScreen': 3, 'seenByAgents': 3, 'examples': ['packages/engine/src/params.ts:87', 'packages/engine/src/checks.ts:248', 'packages/engine/src/checks.ts:248']} → Aperture: The gap between the stroke ends of partly open letters such as c, e, a and s. / Apertura: Lo abierto que queda hacia fuera el blanco de letras como c, e, a y s.

- Type designer (Spanish), medium: The entry has no definition and no «qué no es». «Apertura» is usable, though the Cuenca thesis writes «abertura», and today's hint already says «Aberturas»: label and hint disagree.
- Type designer (English), medium: "The aperture is its opening": whose? In the shared paragraph "it" was the counter; alone, the definition says nothing, and it would be published as a tooltip.
- First-time user, high: EN «The aperture is its opening» has a pronoun with nothing before it: it was cut from another sentence and defines nothing. Spanish is empty.
- Translator, medium: English definition starts in the middle of another (“its opening”) and there is no Spanish one.
- **Answer.** Conceded: one half was a sentence cut from another and the other was empty.
- **Decision: amended**. Basis: Four reviewers.

#### L206 · `overshoot` · {'name': 'overshoot', 'onScreen': 1, 'seenByAgents': 5, 'examples': ['packages/engine/src/params.ts:88']} → Overshoot: How far round and pointed letters go past the flat ones, so that they look the same height. / Rebasamiento: Lo poco que una letra redonda o en punta sobrepasa la línea para que se vea igual de alta que una recta.

- Type designer (Spanish), low: «Rebasamiento» is understandable at sight and I would keep it, but it rests on more than one source and on fewer than a settled word. Schools in Spain teach the English word, and Mexican blogs also say «rebase». «Compensación óptica» must not be the hint, since it is the family name.
- First-time user, medium: The definitions are good, among the best here. The words are not: «overshoot» suggests an error and «rebasamiento» a traffic limit.
- **Answer.** The trade word stays because every manual uses it. "Extra height of round letters" describes only half: they also go below the baseline.
- **Decision: amended**. Basis: ES; four accept; 1ST praises the definition.

#### L207 · `curve-thickness` · {'name': 'compensación de curvas', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/engine/src/params.ts:90']} → Curve compensation: How much thicker curves are than straight stems, so that both look alike. / Compensación de curvas: Cuánto más gruesa es una curva que un asta recta para que las dos se vean iguales.

- Type designer (Spanish), medium: The Spanish is empty. The need is well described in Spanish: horizontal extremes of round letters must be thicker than straight stems.
- Type designer (English), medium: The entry says it found no primary source and forbids "Curve compensation". The FontLab manual, which this study cites elsewhere, has a section headed exactly "Curve compensation" about exactly this quantity. The recommended name is also worse: the value is a multiplier from 1.00 to 1.20, and "Curve thickness 1.06" beside "Stem thickness 88" reads as a second measure in units.
- First-time user, medium: The English is clear. There is no Spanish at all.
- Translator, medium: No Spanish. The pattern of its neighbours gives it.
- Checked: the FontLab manual heads a passage on this subject "Curve compensation" (Briem, Verticals). The draft said there was no source.
- **Answer.** The entry forbade the attested name for want of a source, and the source exists.
- **Decision: replaced**. Basis: help.fontlab.com, Briem, Verticals, opened; P036.

#### L208 · `x-height` · {'name': 'altura de x', 'onScreen': 9, 'seenByAgents': 9, 'examples': ['packages/engine/src/params.ts:78', 'packages/engine/src/drawing-lint.ts:152', 'packages/engine/src/checks.ts:246']}, {'name': 'altura x', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/glyph/Canvas.tsx:322']} → x-height: The height of flat lowercase letters such as x, measured from the baseline. / Altura de x: Altura de las minúsculas sin lo que sube o baja, medida en la x.

- Type designer (English), low: Term and hyphen right; the definition is a fragment ("x-height is that of a flat lowercase letter").
- First-time user, low: The English definition is a fragment («that of a flat lowercase letter»).
- Translator, medium: The English definition (“is that of a flat lowercase letter”) does not stand alone: “that” has lost its noun.
- **Answer.** The English fragment is completed.
- **Decision: amended**. Basis: Three reviewers.

#### L209 · `cap-height` · {'name': 'altura de mayúsculas', 'onScreen': 5, 'seenByAgents': 5, 'examples': ['packages/engine/src/params.ts:79', 'packages/engine/src/drawing-lint.ts:153', 'packages/engine/src/checks.ts:86']} → Cap height: The height of flat capitals such as H, measured from the baseline. / Altura de mayúsculas: Altura de las mayúsculas planas, medida en la H.

- Type designer (English), low: Term right; the definition begins in mid-sentence.
- First-time user, low: The English definition starts with a comma's leftovers: «cap height, of a flat capital».
- Translator, medium: Same broken English (“cap height, of a flat capital”). 10 characters against 20 in Spanish: twice as long. Length: 100 % longer in Spanish.
- **Answer.** The English fragment is completed.
- **Decision: amended**. Basis: Three reviewers.

#### L210 · `ascender` · {'name': 'ascendentes', 'onScreen': 5, 'seenByAgents': 4, 'examples': ['packages/engine/src/params.ts:80', 'packages/engine/src/judge.ts:298', 'packages/engine/src/judge.ts:298']}, {'name': 'ascendente', 'onScreen': 9, 'seenByAgents': 8, 'examples': ['apps/web/src/modes/glyph/Canvas.tsx:322', 'packages/engine/src/drawing-lint.ts:152', 'packages/engine/src/checks.ts:102']} → Ascender: How far letters such as b, d and h rise above the baseline. / Ascendentes: Hasta dónde suben letras como b, d y h, desde la línea base.

- Type designer (Spanish), medium: The knob is a height, and the definition describes a part of the letter. The note also says the noun is feminine as if settled: Spanish schools write it masculine.
- Type designer (English), low: The glossary recommends "Ascender height", P061 says "Ascender" and the canvas line needs the short form. Editors label the field "Ascender".
- User of another editor, low: «Ascender height» and «Descender depth» are longer than the labels I read (Ascender, Descender). The definition by depth is fine, but the number is negative on screen: «Descender −210» is the familiar form.
- Translator, medium: English is a measure (Ascender height), Spanish is the part of the letter. On the knob both must be the measure. Length: 50 % longer in English.
- **Answer.** Both languages now name the measure, with the short label of the editors. The gender is no longer fixed by the entry; the plural avoids it.
- **Decision: amended**. Basis: EN, ED, TR and ES; P061.

#### L211 · `descender` · {'name': 'descendentes', 'onScreen': 4, 'seenByAgents': 3, 'examples': ['packages/engine/src/params.ts:81', 'packages/engine/src/judge.ts:300', 'packages/engine/src/judge.ts:300']}, {'name': 'descendente', 'onScreen': 4, 'seenByAgents': 3, 'examples': ['apps/web/src/modes/glyph/Canvas.tsx:322', 'packages/engine/src/checks.ts:102', 'packages/engine/src/checks.ts:88']} → Descender: How far letters such as g and p go below the baseline. The number is negative. / Descendentes: Hasta dónde bajan letras como g y p desde la línea base. El número es negativo.

- Type designer (Spanish), medium: Same gap as in the ascender, and worse: the stored value is negative, so lowering the slider lengthens the descender. The entry says nothing of it.
- Type designer (English), low: A depth of −210 is a contradiction in terms: the parameter is negative. No page I opened labels it so.
- First-time user, low: English fragment, and it uses «baseline» before explaining it.
- User of another editor, low: Same as ascender: «depth −210» is a double negative.
- Translator, medium: The same mismatch; “depth” gives a positive number, «descendentes» a negative one.
- **Answer.** "Depth" goes: with a negative number it is a double negative.
- **Decision: amended**. Basis: ED, EN and ES; P061.

#### L212 · `baseline` · {'name': 'línea base', 'onScreen': 6, 'seenByAgents': 2, 'examples': ['apps/web/src/components/LetteringInspector.tsx:101', 'apps/web/src/modes/glyph/Canvas.tsx:322', 'apps/web/src/components/LetteringInspector.tsx:102']} → Baseline: The line the letters sit on. / Línea base: Línea imaginaria sobre la que se apoyan las letras.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L213 · `width` · {'name': 'ancho', 'onScreen': 12, 'seenByAgents': 7, 'examples': ['apps/web/src/components/LetteringInspector.tsx:172', 'packages/engine/src/params.ts:82', 'apps/web/src/modes/glyph/Grades.tsx:43']} → Width: How narrow or wide the letters are, from condensed to extended. / Ancho: Lo ancha o estrecha que es la letra en relación con su altura.

- Translator, low: Three senses (letters, glyph, image) are split by P062.
- **Answer.** The three senses are told apart by P062.
- **Decision: accepted as proposed**. Basis: TR, low severity.

#### L214 · `proportions-group` · {'name': 'proporciones', 'onScreen': 11, 'seenByAgents': 7, 'examples': ['apps/web/src/components/Inspector.tsx:13', 'apps/web/src/lib/criadero-fuente.ts:18', 'apps/web/src/lib/variations.ts:6']} → Proportions: The heights and the width that set the frame of the letters. / Proporciones: Las alturas y el ancho de las letras.

- Type designer (Spanish), low: The Spanish definition is missing although the heading is the best attested of all the groups.
- Type designer (English), low: The heading is right (Metaflop heads the same measures "Proportion"), but its definition is the one for Width.
- First-time user, low: The English definition is that of «width», copied: it leaves out the heights. Spanish is empty.
- Translator, medium: The English definition is that of Width, copied. No Spanish one.
- **Answer.** The definition was that of Width, copied, and the Spanish was empty.
- **Decision: amended**. Basis: Four reviewers.

#### L215 · `slant` · {'name': 'inclinación', 'onScreen': 6, 'seenByAgents': 3, 'examples': ['packages/engine/src/params.ts:110', 'packages/lettering/src/liquid/style.ts:47', 'apps/web/src/components/Inspector.tsx:61']} → Slant: The angle at which the letters lean, with their shapes unchanged. The result is an oblique; for an italic, use “Create italic”. / Inclinación: Ángulo que las letras se apartan de la vertical, sin cambiar su dibujo. El resultado es una oblicua; para una cursiva, usa «Crear cursiva».

- Type designer (Spanish), medium: «Ángulo que se tumba la letra» is not good Spanish and does not say from what. The good part is the note that inclining gives an oblique; «oblicua» then needs its own entry, because the italic entry depends on it too.
- First-time user, low: «Oblique» is a new word used to explain an easy one.
- User of another editor, low: Name fine and same in Glyphs; place it with the metrics (P031). The metric for italics is called Italic Angle there.
- Translator, medium: The Spanish definition is ungrammatical («ángulo que se tumba la letra») and leaves out that it is not an italic. Length: 120 % longer in Spanish.
- **Answer.** The Spanish sentence was not grammatical and left out the oblique.
- **Decision: amended**. Basis: TR, ES and 1ST; P173.

#### L216 · `stroke-group` · {'name': 'color', 'onScreen': 15, 'seenByAgents': 8, 'examples': ['apps/web/src/components/Inspector.tsx:13', 'apps/web/src/lib/criadero-fuente.ts:18', 'apps/web/src/lib/variations.ts:6']} → Thickness &amp; contrast: How thick the strokes are and how that changes. / Grosor y contraste: Lo gruesos que son los trazos y cuánto varían.

- Type designer (Spanish), high: «Trazo» fails the glossary's own rule of one meaning per word: it is already the skeleton with thickness, a tool and a grade of the letter. In the trade a «trazo» is any part of a letter, so the heading says nothing. «Peso y contraste» is what a designer looks for second, after proportions, and it is an attested heading.
- Type designer (English), medium: A stroke in this product is a tool, a line with thickness and, until P072, a grade. The draft admits no source heads a group this way. What a type designer looks for is weight and contrast. The draft withholds that because the axis owns "Weight", but a heading carries no number, so it cannot put two numbers under one name.
- First-time user, medium: Spanish explains the group with «asta, contraste y modulación», three unknown words. English spends its second sentence on «typographic color», which would no longer be on screen.
- User of another editor, medium: See P028.
- Translator, medium: “Stroke” / «Trazo» will head a group, name a drawing tool, a grade, and count strokes in messages. In Spanish «Trazo» is also what comes out of the tool. A translator into German needs Strich, Strichstärke and Kontur for the three.
- **Answer.** Conceded that Stroke cannot head it. Settled by ruling 6 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 6. Basis: Five reviewers refuse or amend.
- Reason: So that Weight / Peso names only the axis.
- Strongest argument against: The craft says weight and contrast, in that order after proportions, and both type designers looked for that heading.
- To overrule: "A heading has no number, nobody will confuse them": Weight &amp; contrast / Peso y contraste.

#### L217 · `join-thickness` · {'name': 'adelgazamiento en uniones', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/engine/src/params.ts:89']} → Join thickness: How thick a stroke stays where it meets a stem. 1 = no thinning; lower keeps joins from looking dark. / Grosor en las uniones: Cuánto conserva un trazo donde entra en un asta. 1 = sin adelgazar; con menos, la unión no se ve oscura.

- Type designer (Spanish), medium: The label is honest about the number, but «0,7» still does not say of what. The trade also distinguishes a gradual joining from an abrupt one, and this knob acts on the first.
- First-time user, low: «Stem» and «asta» are unexplained, and «la unión se aclara» sounds like colour.
- Translator, medium: The scale runs against the reader («Con 1 no se adelgaza; con menos, la unión se aclara»): the help text must state the direction in both, and only Spanish gives the number. Length: 50 % longer in Spanish.
- **Answer.** Both languages now give the direction of the number.
- **Decision: amended**. Basis: TR and ES; P035.

#### L226 · `outline` · {'name': 'contorno', 'onScreen': 30, 'seenByAgents': 13, 'examples': ['apps/web/src/lib/drawing.ts:142', 'apps/web/src/components/GlyphRail.tsx:37', 'apps/web/src/components/Inspector.tsx:134']} → Outline; Contour: Outline: the whole edge of the letter. Contour: each closed line in it; an “o” has two. / Contorno de la letra; Contorno: Contorno de la letra: todo su borde. Contorno: cada línea cerrada; la «o» tiene dos.

- Translator, medium: English has two terms (outline, the edge; contour, each closed loop), Spanish one. «El contorno se compone de contornos» cannot be written, and a count («1 contorno») and a grade («Contorno propio») share the word.
- **Answer.** The gap is real and a second Spanish noun would be invented. The qualifier settles it: «de la letra» for the whole, a bare count for the parts; the sentence that needs both is written differently.
- **Decision: amended**. Basis: TR.

#### L227 · `path` · {'name': 'trazado', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetteringInspector.tsx:99', 'apps/web/src/lib/limits.ts:18']} → Path: A run of points, open or closed. A closed path is a contour. / Trazado: Sucesión de nodos unidos por líneas o curvas, abierta o cerrada.

- Type designer (English), low: English has no entry, though the editor lets you draw an open skeleton line, for which "contour" (closed) is wrong. Glyphs says path for open and closed.
- First-time user, medium: English is empty. Spanish «sucesión de nodos» needs «nodo».
- User of another editor, low: Path is the Glyphs word and «Trazado» the title of its Spanish menu. English is left open.
- Translator, medium: No English side. The error for too long a path (limits.ts) needs it.
- **Answer.** The empty English is filled with the editors' word.
- **Decision: amended**. Basis: ED, EN and TR.

#### L228 · `point` · {'name': 'punto', 'onScreen': 27, 'seenByAgents': 6, 'examples': ['apps/web/src/components/LetterFields.tsx:49', 'apps/web/src/lib/proposals.ts:118', 'apps/web/src/modes/glyph/Tools.tsx:77']}, {'name': 'puntos', 'onScreen': 20, 'seenByAgents': 5, 'examples': ['apps/web/src/modes/glyph/Tools.tsx:77', 'apps/web/src/components/LetterFields.tsx:49', 'apps/web/src/lib/drawing.ts:147']}, {'name': 'nodo' → Point; Skeleton point: What you drag to shape a letter: it fixes the outline or the skeleton. / Nodo; Nodo del esqueleto: Lo que arrastras para dar forma a la letra: fija el contorno o el esqueleto.

- User of another editor, medium: Adopt the Glyphs definition: node, handle, point for both (P078).
- Translator, medium: Spanish «nodo» for both; English “point” and “skeleton point”. English “point” is also the typographic unit and a decimal sign, and «punto» in Spanish is a dot (the dot of the i), a unit and a full stop. Messages with coordinates say «Falta un punto en el extremo».
- **Answer.** "Node" with "point" for both would copy one editor and leave "point" with two reaches. Handles have their own word.
- **Decision: accepted as proposed**. Basis: P078; EN and ES accept.

#### L229 · `handle` · {'name': 'tirador', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Chrome.tsx:76', 'apps/web/src/components/Chrome.tsx:156']}, {'name': 'tiradores', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/glyph/Tools.tsx:79', 'apps/web/src/lib/drawing.ts:14']} → Handle: Sticks out from a point and sets how the curve bends. / Manejador: Sale de un nodo y dirige la curva; su dirección marca la salida y su longitud, cuánto se abomba.

- Type designer (Spanish), low: The word is right. The definition uses «tensión», which is also a knob of the liquid letters with another meaning.
- First-time user, low: Spanish ends with «la tensión», unexplained.
- Translator, medium: “Handle” is a verb as well; «Palanca» in the definition is a second image. Length: 50 % longer in Spanish.
- **Answer.** «Tensión» and «palanca» leave the definition.
- **Decision: amended**. Basis: ES, TR and 1ST.

#### L230 · `extreme-point` · {'name': 'extremo', 'onScreen': 6, 'seenByAgents': 5, 'examples': ['apps/web/src/lib/drawing.ts:302', 'packages/engine/src/drawing-lint.ts:147', 'apps/web/src/lib/store.ts:260']}, {'name': 'extremos', 'onScreen': 4, 'seenByAgents': 3, 'examples': ['packages/lettering/src/schema.ts:95', 'packages/engine/src/complete/recipes.ts:240', 'packages/engine/src/params.ts:101']} → Extreme point: A point at the topmost, bottommost, leftmost or rightmost place of a curve. / Punto extremo: Nodo situado en el punto más alto, más bajo o más lateral de una curva. Ahí los manejadores van rectos.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L231 · `anchor` → Anchor: A named point where another glyph attaches, such as an accent on a letter. / Ancla: Punto invisible que indica dónde se coloca un acento u otro signo diacrítico.

- Type designer (Spanish), low: «Tilde» is ambiguous: the acute accent in general Spanish, and for many the mark of the ñ. Designers say acento, diacrítico and virgulilla.
- User of another editor, low: Absence: no anchors on the canvas or anywhere else, and accents are placed by the engine. All three editors show them; say in the glyph editor that accents attach by themselves.
- **Answer.** «Tilde» is ambiguous and goes.
- **Decision: amended**. Basis: ES.

#### L232 · `component` → Component: A glyph used inside another. Change the “a” and every accented “a” follows. / Componente: Glifo que se usa dentro de otro. Si cambias la «a», cambian todas las que llevan acento.

- Type designer (Spanish), medium: «Si cambias uno, cambian todos» is misleading: changing the é does not change the e. The base glyph is the one that drags the others.
- User of another editor, low: Same term as in all editors, but the lab shows the idea under another name («Toma su cuerpo de a») and the glossary says «not on screen».
- Translator, medium: «Si cambias uno, cambian todos» is wrong about direction: changing the é does not change the e.
- **Answer.** The direction was wrong. On screen the idea reads "Base glyph: a" / «Glifo base: a».
- **Decision: amended**. Basis: TR and ES; ED.

#### L233 · `skeleton-stroke` · {'name': 'esqueleto', 'onScreen': 13, 'seenByAgents': 3, 'examples': ['apps/web/src/modes/glyph/Grades.tsx:26', 'apps/web/src/modes/glyph/Grades.tsx:16', 'packages/lettering/src/species/forms.ts:23']}, {'name': 'trazo', 'onScreen': 40, 'seenByAgents': 22, 'examples': ['apps/web/src/lib/drawing.ts:16', 'apps/web/src/lib/drawing.ts:141', 'apps/web/src/lib/proposals.ts:114']} → Skeleton; Stroke: Skeleton: the line a pen would follow. Stroke: that line with its thickness. / Esqueleto; Trazo: Esqueleto: la línea central de la letra. Trazo: esa línea con su grosor.

- User of another editor, low: Fine for the drawing; do not also use Stroke for the family group.
- Translator, medium: English defines the skeleton, Spanish both. «trazo» here is a line with thickness; in the group it is a heading.
- **Answer.** The clash both reviewers point to disappears once the group is not called Stroke.
- **Decision: accepted as proposed**. Basis: P028, P074.

#### L234 · `drawing-grade` · {'name': 'perillas', 'onScreen': 40, 'seenByAgents': 19, 'examples': ['apps/web/src/lib/drawing.ts:139', 'apps/web/src/components/Complete.tsx:43', 'apps/web/src/lib/proposals.ts:112']}, {'name': 'retoque', 'onScreen': 10, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:134', 'apps/web/src/lib/drawing.ts:140', 'apps/web/src/lib/proposals.ts:118']}, {'name': 'retocada a mano' → Parametric; Retouched; Custom skeleton; Custom outline: How this letter is made: from following the parameters in everything to only the slant and the overall spacing. / Paramétrica; Retocada; Esqueleto propio; Contorno propio: Cómo está hecha esta letra: de seguir los parámetros en todo a seguir solo la inclinación y el espaciado general.

- Type designer (Spanish), medium: Four labels, four grammars: a phrase, a participle and two noun phrases. In a bar of four buttons they need one pattern, and «Con parámetros» also describes the third, whose thickness comes from the parameters.
- Type designer (English), medium: The four labels work. Two faults: "the whole shape is yours" hides that Slant and Spacing still change a custom outline; and the concept must never surface as "grade", which in type is an axis that changes stroke thickness without changing width.
- First-time user, medium: Four definitions in one tooltip, resting on «parameters», «skeleton» and «centerline». I need to know what I lose at each step.
- Translator, medium: Four labels with three grammars in Spanish: prepositional phrase, feminine participle, masculine noun phrases. «Retocada» agrees with letra; if the subject is a glyph it is wrong. English: two adjectives and two noun phrases.
- **Answer.** One pattern in Spanish, and the definition says what still reaches a letter with its own outline. The word "grade" never appears on screen.
- **Decision: amended**. Basis: ES, TR, EN and 1ST; P072.

#### L235 · `background-letter` · {'name': 'guía', 'onScreen': 13, 'seenByAgents': 1, 'examples': ['apps/web/src/modes/glyph/Grades.tsx:26', 'apps/web/src/modes/glyph/Grades.tsx:26', 'apps/web/src/modes/glyph/Tools.tsx:116']} → Parametric letter: The letter your parameters give, in gray behind yours, to compare. / Letra paramétrica: La que dan tus parámetros, en gris detrás de la tuya, para comparar.

- Type designer (Spanish), medium: «Referencia» does not say which letter is behind mine, and in FontForge in Spanish it is a component. The entry forbids that very word for components, so it knows the clash. It also shares its note with the placeholder.
- Type designer (English), high: In font editors the background is a layer the designer owns: Glyphs has Edit Background, Selection to Background and Swap with Background; FontForge and Fontra have background layers too. Here it is a calculated ghost nobody can put anything in. A designer would look for the drawing they stored. The editor also has a sketch image placed behind the letter, the other thing "background" means.
- First-time user, low: The definition uses «parametric letter» / «letra que saldría de los parámetros». The words themselves send me to a colour and to a citation.
- User of another editor, high: Background is an editable layer in Glyphs (P075).
- Translator, medium: Not a pair: Background says where it is, Referencia what it is for. “Background” would be back-translated as «Fondo», which exists in the piece and is a colour. Length: 90 % longer in Spanish.
- Checked: the Glyphs handbook describes a background that is edited, filled and swapped with the foreground.
- **Answer.** "Background" names an editable layer in two editors, and «referencia» a component in another.
- **Decision: replaced**. Basis: Glyphs handbook, opened; five reviewers; P075.

#### L236 · `placeholder-letter` · {'name': 'guía', 'onScreen': 13, 'seenByAgents': 1, 'examples': ['apps/web/src/modes/glyph/Grades.tsx:26', 'apps/web/src/modes/glyph/Grades.tsx:26', 'apps/web/src/modes/glyph/Tools.tsx:116']} → Placeholder: A gray letter that shows what is missing. It is not in the font until you draw it. / Letra provisional: Letra gris que muestra lo que falta. No está en la fuente hasta que la dibujes.

- Type designer (Spanish), low: The word works. The note is shared and says it is not a guide, when the useful warning is that it is not part of the font.
- User of another editor, medium: Placeholder is a spacing device in Glyphs, a missing glyph in FontLab 9 (P081).
- Translator, low: Noun in English, adjective in Spanish; «provisional» agrees with both genders in Spanish. Length: 55 % longer in Spanish.
- Short form: Placeholder / Provisional
- **Answer.** The warning that matters is now in the definition.
- **Decision: amended**. Basis: ES and ED; P081.

#### L237 · `canvas` · {'name': 'lienzo', 'onScreen': 22, 'seenByAgents': 4, 'examples': ['apps/web/src/lib/proposals.ts:176', 'apps/web/src/components/LetteringInspector.tsx:38', 'apps/web/src/components/AgentPanel.tsx:210']} → Canvas: The area where you see and move the letter or the piece. / Lienzo: Zona donde ves y mueves la letra o la pieza.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L238 · `piece-frame` · {'name': 'lienzo', 'onScreen': 22, 'seenByAgents': 4, 'examples': ['apps/web/src/lib/proposals.ts:176', 'apps/web/src/components/LetteringInspector.tsx:38', 'apps/web/src/components/AgentPanel.tsx:210']} → Artboard: The size and margin of the finished piece. / Tamaño y margen: El tamaño y el margen de la pieza terminada.

- Type designer (Spanish), low: The Spanish is empty. The group holds width, height and margin of an image.
- First-time user, low: Spanish is empty. The English definition is clear, the word less so.
- User of another editor, low: Spanish still open; not «Formato» (P138).
- Translator, medium: No Spanish side; P138 says «Formato», which is first a file format.
- **Answer.** «Formato» is first a file format, and here it sits beside the buttons that choose one.
- **Decision: amended**. Basis: ED, 1ST and TR; P138.

#### L239 · `glyph-overview` · {'name': 'glifos', 'onScreen': 25, 'seenByAgents': 7, 'examples': ['apps/web/src/components/CommandPalette.tsx:90', 'apps/web/src/lib/store.ts:12', 'apps/web/src/lib/proposals.ts:174']} → Glyphs: Every letter, figure and sign of your typeface at once. / Glifos: Todas las letras, cifras y signos de tu tipografía a la vez.

- Type designer (Spanish), low: The note describes the editor, not the overview.
- Type designer (English), medium: Two editors do say "Font overview", so usage is not the problem. This product's own rule is: Font is the compiled file, Typeface the design. The second tab would break it.
- First-time user, medium: Definitions rest on «glyph». Spanish «todos los de la tipografía a la vez» has no noun: all the what?
- User of another editor, low: See P003.
- Translator, medium: Not a pair: “Font overview” names the font, «Glifos» the contents. Same counter as P003. Length: 117 % longer in English.
- **Answer.** "Font" leaves the label by the product's own rule. Settled by ruling 3 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 3. Basis: EN, ED and TR.
- Reason: An exact pair in plain words. Its neighbor becomes Glyph editor / Editor de glifo, which removes the one-letter likeness that was the real problem; "Overview" alone does not say of what.
- Strongest argument against: "Glyphs" is also the name of a rival program, and in both languages the tab stands one word away from the side column, Glyph list / Lista de glifos, which holds the same letters.
- To overrule: "Overview": then Overview / «Glifos», a pair by function and not by word.

#### L240 · `glyph-editor` · {'name': 'glifo', 'onScreen': 43, 'seenByAgents': 10, 'examples': ['apps/web/src/lib/store.ts:13', 'apps/web/src/components/AddGlyph.tsx:52', 'apps/web/src/components/AgentPanel.tsx:36']} → Glyph editor: Opens one glyph to draw or adjust it. / Editor de glifo: Abre un glifo para dibujarlo o ajustarlo.

- Type designer (Spanish), low: Long for a tab, and it is singular where the tools say «editor». Next to «Glifos», «Editor» is enough.
- Short form: Editor / Editor
- **Answer.** The full name in both languages, by ruling 3; «Editor» is the short form for a narrow tab.
- **Decision: amended**, after ruling 3. Basis: ES; P002.

#### L241 · `tester` · {'name': 'tester', 'onScreen': 4, 'seenByAgents': 0, 'examples': ['apps/web/src/lib/store.ts:11', 'apps/web/src/components/CommandPalette.tsx:70', 'apps/web/src/modes/Tester.tsx:255']} → Tester: Type your own text and see it in your typeface. / Pruebas: Escribe tu propio texto y míralo con tu tipografía.

- Type designer (Spanish), medium: A «probador» is the fitting room of a shop, or a person. Type designers do not have one: they make «pruebas». The two sources are neither Spanish-language foundries nor about a mode of an editor.
- Translator, low: «Probador» first says fitting room, and is also a person who tests, as “tester” is.
- **Answer.** Settled by ruling 4 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 4. Basis: Two sources for each word.
- Reason: «Probador» is first a fitting room, and «pruebas» is the word of the craft, as the Spanish-speaking type designer argued.
- Strongest argument against: «Pruebas» is a common word in the plural, close in sense to «Comprobaciones», and it is not the literal partner of "Tester"; «Probador» has two sources for exactly this use.
- To overrule: «Probador»: then the sheets can be «pruebas» again.

#### L242 · `preview` · {'name': 'vista previa', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/App.tsx:90']} → Preview: How something would look before you accept, apply or export it. / Vista previa: Cómo quedaría algo antes de aceptarlo, aplicarlo o exportarlo.

- Type designer (Spanish), medium: The definition, the note and the forbidden words are those of the tester, copied. A preview is any live image, and forbidding «Tester» here makes no sense.
- Type designer (English), low: The definition is the Tester's plus the Proof's; nothing says what a preview is.
- First-time user, low: English repeats the tester, the proof and the specimen; Spanish repeats the tester. Neither defines a preview.
- Translator, medium: Both languages give this entry the definition of the tester. A translator who trusts it will call the tester a preview. Length: 71 % longer in Spanish.
- **Answer.** Conceded: the entry carried the definition of the tester.
- **Decision: amended**. Basis: TR, ES, EN and 1ST.

#### L243 · `proof` · {'name': 'prueba', 'onScreen': 6, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/Tester.tsx:286', 'apps/web/src/modes/Criadero.tsx:236', 'apps/web/src/components/GlyphRail.tsx:149']} → Sheet: One arrangement of text made to check one thing by eye, such as spacing or sizes. / Hoja: Texto compuesto de una manera para revisar una cosa a ojo, como el espaciado o los tamaños.

- Type designer (Spanish), medium: The Spanish is empty and the word exists: a designer prints «pruebas». The empty entry is what let «Probador» through.
- First-time user, low: To a newcomer a proof is evidence. The definition is a fragment cut from another entry, and Spanish is empty.
- Translator, medium: No Spanish side, and «prueba» is also a test and evidence.
- **Answer.** The empty side is filled. Ruling 4 gives «Pruebas» to the mode, so what is inside it is a sheet / hoja, in both languages, and one word no longer names both.
- **Decision: replaced**, after ruling 4. Basis: ES; P092, P103.

#### L244 · `waterfall` · {'name': 'cascada', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/Tester.tsx:15']} → Waterfall: The same text at several sizes, from large to small. / Cascada: El mismo texto en varios tamaños, de mayor a menor.

- Type designer (Spanish), low: No definition. «Cascada» is a calque that people who use foundry sites understand; others need the explanation.
- Type designer (English), low: The entry has no definition and claims no source, yet a type editor names the same display.
- First-time user, medium: No definition in either language. From the word: water. It is the same text at several sizes.
- Translator, medium: No definition in either. The word is an image that not every language shares (German „Wasserfall“ is used, Japanese would describe it).
- **Answer.** The missing definition is supplied, nearly in the same words by four reviewers.
- **Decision: amended**. Basis: 1ST, TR, EN and ES.

#### L245 · `specimen` · {'name': 'specimen', 'onScreen': 5, 'seenByAgents': 5, 'examples': ['apps/web/src/modes/Release.tsx:193', 'apps/web/src/components/AgentPanel.tsx:117', 'apps/server/src/release.ts:164']} → Specimen: A sheet that shows the finished typeface: styles, sizes, alphabet and texts. / Espécimen: Documento que enseña la tipografía terminada: estilos, tamaños, alfabeto y textos.

- Translator, low: «espécimen» is an insect in a drawer to most readers; the trade uses «muestrario» as well.
- **Answer.** The word is the trade's and three reviewers accept it on P133; «muestrario» can be a search alias.
- **Decision: accepted as proposed**. Basis: TR, low severity.

#### L246 · `export` · {'name': 'release', 'onScreen': 33, 'seenByAgents': 19, 'examples': ['apps/web/src/lib/store.ts:16', 'apps/web/src/components/FitnessPanel.tsx:10', 'apps/web/src/modes/Release.tsx:168']}, {'name': 'publicar', 'onScreen': 4, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Review.tsx:110', 'apps/web/src/components/Review.tsx:113', 'apps/web/src/modes/Release.tsx:156']} → Export: Makes the font files and replaces the previous ones. / Exportar; la exportación: Crea los archivos de fuente y reemplaza los anteriores.

- Translator, medium: “Export” is noun and verb in English; Spanish needs «Exportar» (tab, button) and «exportación» (each result).
- Destructive actions, low: Add that each export replaces the last one.
- **Answer.** The noun and the truth about the previous files are added.
- **Decision: amended**. Basis: TR and DES; release.ts:208.

#### L247 · `live-preview` · {'name': 'motor', 'onScreen': 10, 'seenByAgents': 1, 'examples': ['apps/web/src/components/TopBar.tsx:188', 'apps/web/src/modes/Tester.tsx:268', 'apps/web/src/modes/Tester.tsx:268']}, {'name': 'motor local', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/TopBar.tsx:188', 'apps/web/src/components/Chrome.tsx:52']} → Live preview: The letters drawn as you work. / Vista en vivo: Las letras dibujadas mientras trabajas.

- Type designer (Spanish), high: «Vista rápida» is the official Spanish name of a macOS feature that opens a file with the space bar. On a Mac, «Vista rápida» beside «Fuente compilada» promises exactly the wrong thing: seeing the file.
- Translator, medium: «rápida» says fast, “live” says as you work: near, not the same. It also breaks the pair with vista previa / preview.
- Checked: Apple’s guide for Mac in Spanish is titled «Ver y editar archivos con Vista Rápida del Mac».
- **Answer.** Conceded: on a Mac «vista rápida» is another thing, and it promises to see the file.
- **Decision: amended**. Basis: support.apple.com/es-es, opened; P101.

#### L248 · `compiled-font` · {'name': 'fuente real', 'onScreen': 10, 'seenByAgents': 0, 'examples': ['apps/web/src/components/TopBar.tsx:191', 'apps/web/src/modes/Tester.tsx:268', 'apps/web/src/components/CommandPalette.tsx:71']} → Compiled font: The font file itself. It does not follow your changes until it is compiled again. / Fuente compilada: El archivo de la fuente. No cambia sola: si tocas el diseño, hay que volver a compilarla.

- Type designer (Spanish), medium: The term is fair, but its note is the one of the live preview, so it never says what a compiled font is not.
- **Answer.** The note was that of the live preview.
- **Decision: amended**. Basis: ES.

#### L249 · `proposal` · {'name': 'propuesta', 'onScreen': 25, 'seenByAgents': 2, 'examples': ['apps/web/src/components/LetteringInspector.tsx:38', 'apps/web/src/lib/proposals.ts:27', 'apps/web/src/modes/Criadero.tsx:134']}, {'name': 'propuestas', 'onScreen': 18, 'seenByAgents': 0, 'examples': ['apps/web/src/components/CommandPalette.tsx:68', 'apps/web/src/components/AgentPanel.tsx:210', 'apps/web/src/components/AgentPane → Proposal: A change that waits for your decision. Nothing changes until you accept it. Rejecting it is final. / Propuesta: Cambio que espera tu decisión. Nada cambia hasta que la aceptes. Si la rechazas, no se puede recuperar.

- Destructive actions, medium: The definition should say that rejecting is final while it is so.
- **Answer.** The definition says what is true today; the last sentence goes when rejecting can be undone.
- **Decision: amended**. Basis: DES; store.ts resolve opened.

#### L250 · `proposals-place` · {'name': 'agentes', 'onScreen': 18, 'seenByAgents': 0, 'examples': ['apps/web/src/components/AgentPanel.tsx:170', 'apps/web/src/components/CommandPalette.tsx:68', 'apps/web/src/components/CommandPalette.tsx:68']} → Proposals: Where changes wait for your decision. / Propuestas: Donde esperan los cambios hasta que los aceptas o los rechazas.

- Type designer (Spanish), low: It repeats the definition of one proposal; the place is something else.
- Translator, low: The Spanish definition is that of one proposal, in the singular.
- **Answer.** The entry repeated the definition of one proposal.
- **Decision: amended**. Basis: TR and ES.

#### L251 · `revision` · {'name': 'rev', 'onScreen': 21, 'seenByAgents': 23, 'examples': ['apps/web/src/components/LetteringInspector.tsx:36', 'apps/web/src/lib/api.ts:61', 'apps/web/src/modes/Release.tsx:169']}, {'name': 'revisión', 'onScreen': 6, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Review.tsx:110', 'apps/web/src/components/Review.tsx:121', 'apps/web/src/lib/persistence.ts:230']}, {'name': 'revisione → Revision: Always with its number: every save is kept as one. Today only an agent can bring one back, as a proposal. / Revisión: Siempre con su número: cada guardado queda como una. Hoy solo un agente puede recuperar una, como propuesta.

- Type designer (Spanish), high: For a type designer «versión» is the number inside the font: 1.000, 2.1. «Guardado · versión 214» beside «Versión 1.000» puts two version numbers of one typeface on one screen. The evidence for «versión» comes from office tools, where files have no version field.
- Type designer (English), medium: English "Revision" is clear and leaves Version to the font. But it is less free than the entry says: OpenType stores the font's version number as fontRevision, and Glyphs says so to users. The larger fault is the pair: English reserves "version" for the font while Spanish gives «versión» to the saved state, so one word swaps sides between languages.
- First-time user, low: Spanish «versión» is clear; English «revision» reads as studying or a review. Both definitions are clear.
- User of another editor, high: Glyphs writes the Version field as fontRevision: both words mean the font version (P009).
- Translator, medium: In Spanish «versión» is this, the metadata field and, today, another draw (P009, P040, P115): one word, three facts, two of them on screen as numbers («versión 12», «Versión 1.000»). «revisión» was the word of a card that P125 frees.
- Destructive actions, high: “Every change is saved as a revision. You can go back to any of them.” and «la lista de versiones, para volver a una anterior»: the designer cannot. No list, no way back; only an agent can propose it, and its card says that nothing changes.
- Checked: version is a field of the project with default 1.000, shown in the inspector and in the review; the Glyphs handbook says it is written as fontRevision. No screen calls the function that restores a revision.
- **Answer.** «Versión» falls: it is the field of the font. "Revision" is close to fontRevision, so it never stands beside the font's version, and the bar says only Saved. The promise of going back was false on screen.
- **Decision: amended**. Basis: ED, ES, TR and DES; project.ts:63; no caller of api.restore in the interface.

#### L252 · `undo` · {'name': 'deshacer', 'onScreen': 25, 'seenByAgents': 3, 'examples': ['apps/web/src/components/CommandPalette.tsx:61', 'apps/web/src/components/Chrome.tsx:80', 'apps/web/src/components/Trash.tsx:49']} → Undo: Takes back your last change. It lasts until you reload or open something else. / Deshacer: Anula tu último cambio. Dura hasta que recargas o abres otra cosa.

- Destructive actions, medium: Missing the limits that surprise: it empties on reload, on changing typeface or piece, and when an agent saves a piece.
- **Answer.** The limit is true and unexpected, so it belongs in the definition.
- **Decision: amended**. Basis: DES.

#### L253 · `trash` · {'name': 'papelera', 'onScreen': 15, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Trash.tsx:182', 'apps/web/src/components/CommandPalette.tsx:85', 'apps/web/src/components/Trash.tsx:182']} → Trash: Typefaces you delete wait here until you restore them or delete them forever. / Papelera: Aquí esperan las tipografías eliminadas hasta que las restaures o las elimines para siempre.

- Translator, low: «hasta que la vacíes» against “or delete them forever”: fine. Length: 60 % longer in Spanish.
- Destructive actions, medium: «Puedes restaurarlas hasta que la vacíes» misses that each one can also be erased alone, and that a restored one may come back as another id.
- **Answer.** The Spanish left out that one can be erased alone.
- **Decision: amended**. Basis: DES.

#### L254 · `starting-point` · {'name': 'puntos de partida', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetteringInspector.tsx:133']}, {'name': 'punto de partida', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/lettering/src/liquid/style.ts:63']}, {'name': 'partir de', 'onScreen': 5, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetteringInspector.tsx:132', 'apps/web/src/modes/G → Starting point: A ready design that you copy and change. / Punto de partida: Diseño hecho que copias y cambias sin tocar el original.

- User of another editor, low: Template is a missing glyph's cell in RoboFont. Keep the noun out, as P167 does.
- Translator, medium: Not a pair: “Template” is a file you reuse, «punto de partida» a beginning. P167 titles the gallery with neither. Length: 100 % longer in Spanish.
- **Answer.** The two sides now say the same. The noun is not needed on screen, where the title is a question (P167).
- **Decision: amended**. Basis: TR and ED.

#### L255 · `preset` · {'name': 'partir de', 'onScreen': 5, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetteringInspector.tsx:132', 'apps/web/src/modes/GlyphsGrid.tsx:58', 'apps/web/src/components/CommandPalette.tsx:80']}, {'name': 'puntos de partida', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/LetteringInspector.tsx:133']} → Preset: A group of settings applied in one step. / Valores de partida: Grupo de valores que se aplica de una vez. En pantalla: «Partir de».

- Type designer (Spanish), low: The Spanish is empty. «Ajustes predefinidos» would clash with «ajuste», reserved for one letter.
- First-time user, low: English is clear; Spanish is empty.
- Translator, medium: No Spanish side; «ajuste» is taken.
- **Answer.** The empty side is filled. It is the wording of the type designer in Spanish: «preajuste» would lean on «ajuste», which is what one letter has.
- **Decision: amended**. Basis: ES and TR; P154.

#### L256 · `blank-typeface` · {'name': 'lienzo vacío', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/lettering/src/starts.ts:36']}, {'name': 'desde cero', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Starts.tsx:11']} → Blank typeface: No letters yet; gray placeholders show what is missing. / Tipografía vacía: Aún sin letras; las provisionales, en gris, muestran lo que falta.

- Type designer (English), low: No English definition, and the exclusions are those of Canvas.
- First-time user, low: English has no definition.
- Translator, medium: A noun phrase against an adverb: “Create a {blank typeface}” cannot become «Crear una {desde cero}».
- **Answer.** A noun answers a noun.
- **Decision: amended**. Basis: TR; P168.

#### L257 · `parameter` · {'name': 'perillas', 'onScreen': 40, 'seenByAgents': 19, 'examples': ['apps/web/src/lib/drawing.ts:139', 'apps/web/src/components/Complete.tsx:43', 'apps/web/src/lib/proposals.ts:112']}, {'name': 'parámetro', 'onScreen': 3, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:191', 'apps/web/src/components/Inspector.tsx:186', 'apps/web/src/components/Inspector.tsx:56']}, {'name': → Parameter: A value of the design that you can change, such as contrast. / Parámetro: Un valor del diseño que puedes cambiar, como el contraste.

- Translator, medium: English says “shapes every letter of the typeface”, but skins and pieces have parameters too; Spanish is right («un valor del diseño que puedes cambiar»).
- **Answer.** Skins and pieces have parameters too, so the English is widened.
- **Decision: amended**. Basis: TR.

#### L258 · `adjustment` · {'name': 'ajuste', 'onScreen': 6, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Inspector.tsx:134', 'apps/web/src/components/Inspector.tsx:191', 'apps/web/src/components/Inspector.tsx:186']}, {'name': 'ajustes', 'onScreen': 10, 'seenByAgents': 2, 'examples': ['apps/web/src/components/GlyphRail.tsx:37', 'apps/web/src/components/Inspector.tsx:134', 'apps/web/src/components/Italic.tsx:38'] → Adjustment: What one letter adds to or takes from a parameter. / Ajuste: Lo que una letra suma o resta a un parámetro.

- Type designer (Spanish), low: The note explains what a parameter is not. The likely confusion is with retouching points by hand.
- Type designer (English), medium: The entry contradicts itself: Adjustment "is not … an adjustment to a single letter", which is precisely what it is. It has no definition and forbids itself with the reasons written for Parameter.
- First-time user, low: English has no definition; Spanish «se aparta de los parámetros de la familia» is abstract.
- Translator, medium: No English definition. Length: 67 % longer in English.
- **Answer.** The entry contradicted itself and is rewritten.
- **Decision: amended**. Basis: EN, TR, ES and 1ST.

#### L259 · `axis-position` · {'name': 'peso', 'onScreen': 33, 'seenByAgents': 15, 'examples': ['apps/web/src/modes/Tester.tsx:297', 'packages/lettering/src/breed-organic.ts:181', 'packages/lettering/src/schema.ts:94']}, {'name': 'interpolada', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/TopBar.tsx:179']} → Axis position: Where on the axis you are looking: on screen, the axis and its number, such as Weight, 400. Moving it changes what you see, not the design. / Posición en el eje: El punto del eje que estás viendo: en pantalla, el eje y su número, como «Peso, 400». Moverla cambia lo que ves, no el diseño.

- Type designer (Spanish), medium: It shares its definition with weight, and its short form is «Peso», which is false on a width or stencil axis.
- First-time user, low: «Where you are on the axes» / «si coincide con una instancia» use two technical words; «changes what you see, not the design» is the good part.
- Translator, medium: The label is a value, not a name («Weight 400»). Spanish repeats the entry of weight.
- **Answer.** The entry gets a name, not a value, and no longer shares a definition with weight.
- **Decision: amended**. Basis: TR and ES; P016.

#### L260 · `intended-use` · {'name': 'para qué es', 'onScreen': 4, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:263', 'apps/web/src/components/Starts.tsx:80', 'apps/web/src/components/Inspector.tsx:265']} → Intended use: Text, Display or Experimental. It decides how strictly legibility and coverage are checked. / Uso previsto: Texto, Titulares o Experimental. Decide con qué exigencia se comprueban la lectura y la cobertura.

- Type designer (Spanish), low: The concept and the values are right. «Uso» alone may be read as instructions or licence of use.
- Translator, medium: 12 characters against 3, and not the same: «Uso» alone reads as usage or consumption. Length: 300 % longer in English.
- **Answer.** Three reviewers supply the same word.
- **Decision: amended**. Basis: TR, ES and A11; P053.

#### L261 · `brief` · {'name': 'para qué es', 'onScreen': 4, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Inspector.tsx:263', 'apps/web/src/components/Starts.tsx:80', 'apps/web/src/components/Inspector.tsx:265']} → Brief: What you are after, in your own words. The agents read it. On screen, the question “What is this typeface for?”. / Brief: Lo que buscas, con tus palabras. Lo leen los agentes. En pantalla, la pregunta «¿Para qué es esta tipografía?».

- Type designer (Spanish), high: «Encargo» means a commission with a client. Many typefaces are the designer's own, and the trade opposes both things. The field would tell half its users that it is not for them. Its note is also the one of the use switch.
- Translator, medium: 5 characters against 23; as a heading it is clear, inside sentences heavy. “Brief” is an adjective, too. Length: 360 % longer in Spanish.
- **Answer.** Conceded: «encargo» presumes a client.
- **Decision: amended**. Basis: ES, high severity; P170.

#### L262 · `seed` · {'name': 'semilla', 'onScreen': 25, 'seenByAgents': 11, 'examples': ['apps/web/src/components/LetteringInspector.tsx:38', 'apps/web/src/components/LetteringInspector.tsx:236', 'apps/web/src/modes/Variations.tsx:112']} → Seed: The number that lets you get the same result back. / Semilla: Número del que sale un resultado al azar. Con la misma semilla y los mismos valores, sale lo mismo.

- Objections: none.
- **Answer.** No reviewer objected.
- **Decision: accepted as proposed**. Basis: No objection; both studies.

#### L263 · `randomize` · {'name': 'nueva tirada', 'onScreen': 6, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Chrome.tsx:78', 'apps/web/src/modes/Criadero.tsx:271', 'apps/web/src/modes/Tester.tsx:190']}, {'name': 'otra versión', 'onScreen': 4, 'seenByAgents': 1, 'examples': ['apps/web/src/components/CommandPalette.tsx:79', 'apps/web/src/components/SkinSection.tsx:59', 'apps/web/src/lib/skin.ts:53']}, {'name':  → Shuffle: Draws again by chance and leaves every setting as it is. / Cambiar al azar: Vuelve a sortear y deja igual todo lo demás.

- Type designer (Spanish), medium: «Otra variante» is read as another style of the family, or as adding one. What happens is a new random draw that replaces the present one.
- Type designer (English), medium: In a panel full of sliders "Randomize" says the values will jump. Here the parameters stay and only the chance part is drawn again, as the entry itself defines. A designer would fear for the settings.
- First-time user, low: «Generar con otra semilla» uses an unexplained «semilla». English «different chance details» is clear.
- Translator, medium: A verb against a noun phrase that is also the name of each candidate in the Criadero. On a button «Otra variante» sounds as if it adds one; in the history «Otra variante» says nothing about what changed. Length: 44 % longer in Spanish.
- **Answer.** «Otra variante» is dropped by all. Settled by ruling 11 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 11. Basis: EN against TR, ES and DES.
- Reason: The act keeps every setting and changes only chance; "Randomize" among sliders suggests that the values will move.
- Strongest argument against: "Randomize" is the usual word of such tools, and four of the reviewers wrote it.
- To overrule: "I prefer the usual word": Randomize, with the same hint. The Spanish does not change.

#### L264 · `snapshot` · {'name': 'instantánea', 'onScreen': 7, 'seenByAgents': 0, 'examples': ['apps/web/src/lib/store.ts:312', 'apps/web/src/components/CommandPalette.tsx:64', 'apps/web/src/components/Chrome.tsx:74']}, {'name': 'a/b', 'onScreen': 4, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/Tester.tsx:272', 'apps/web/src/modes/Tester.tsx:268', 'apps/web/src/components/CommandPalette.tsx:64']}, {'name': 'recupe → Snapshot: A copy of the design to compare with, kept in this browser. The last 20 stay. / Instantánea: Copia del diseño para comparar, guardada en este navegador. Quedan las 20 últimas.

- Translator, medium: «temporal» against “does not save”: a designer whose unsaved work is “in the snapshots” needs to know it lives in this browser.
- Destructive actions, low: Say where it lives and that it is limited; today it is also where recovered work ends.
- **Answer.** Where it lives and how many there are is what matters to whoever has unsaved work in one.
- **Decision: amended**. Basis: DES and TR; store.ts:313 opened.

#### L265 · `revert-to-saved` · {'name': 'restablecer', 'onScreen': 13, 'seenByAgents': 8, 'examples': ['apps/web/src/components/Chrome.tsx:80', 'apps/web/src/components/Inspector.tsx:200', 'apps/web/src/components/ParamRow.tsx:74']}, {'name': 'volver a lo último guardado', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Chrome.tsx:43', 'apps/web/src/lib/persistence.ts:261']}, {'name': 'valor guardado', ' → Revert to saved: Puts back what was last saved. Only in the notice of a save that failed or conflicts. / Volver a lo guardado: Recupera lo último guardado. Solo en el aviso de un guardado fallido o en conflicto.

- Translator, medium: 15 against 20 characters, on an icon’s tooltip: fine. The Spanish definition says all changes, the control returns one value.
- Destructive actions, medium: The definition is right for the banner and false for the parameter rows, which the term is meant to name.
- Checked in the code: the baseline is set only on opening a project; saving does not move it.
- **Answer.** Conceded: for a parameter it was false; that button has its own wording in P056.
- **Decision: amended**. Basis: persistence.ts:56 opened; DES.

#### L266 · `reset-to-default` · {'name': 'restablecer', 'onScreen': 13, 'seenByAgents': 8, 'examples': ['apps/web/src/components/Chrome.tsx:80', 'apps/web/src/components/Inspector.tsx:200', 'apps/web/src/components/ParamRow.tsx:74']} → Reset to default: Puts a value of a skin or a piece back to the one it starts with. / Restablecer: Devuelve un valor de una piel o de una pieza al que trae de partida.

- Objections: none.
- **Answer.** No reviewer objected to the term; P057 sets where it may appear.
- **Decision: accepted as proposed**. Basis: P057.

#### L267 · `explore-mode` · {'name': 'variaciones', 'onScreen': 5, 'seenByAgents': 1, 'examples': ['apps/web/src/lib/store.ts:15', 'apps/web/src/modes/Variations.tsx:101', 'apps/web/src/components/TopBar.tsx:212']} → Explore: See your typeface with its parameters changed at random, and apply the one you like. / Explorar: Mira tu tipografía con sus parámetros cambiados al azar y aplica la que te guste.

- Type designer (Spanish), low: The Spanish is empty. As this reviewer I would keep «Variaciones» rather than invent, though it also suggests variable fonts; «Explorar» says the act.
- First-time user, high: No Spanish name or definition for a whole tab, and «Explore» suggests browsing other people's fonts.
- User of another editor, medium: Spanish missing (P006).
- Translator, medium: No Spanish side; an English verb among tabs that are nouns.
- **Answer.** The empty side is filled as three reviewers propose.
- **Decision: amended**. Basis: P006.

#### L268 · `apply-accept` · {'name': 'aplicar', 'onScreen': 12, 'seenByAgents': 3, 'examples': ['apps/web/src/modes/Criadero.tsx:275', 'apps/web/src/modes/Variations.tsx:119', 'apps/web/src/components/Complete.tsx:118']}, {'name': 'aceptar', 'onScreen': 8, 'seenByAgents': 0, 'examples': ['apps/web/src/App.tsx:92', 'apps/web/src/components/AgentPanel.tsx:82', 'apps/web/src/modes/Lettering.tsx:384']}, {'name': 'poner', 'onScre → Apply; Accept: Apply: changes your typeface now. Accept: says yes to a proposal; it is applied and saved. / Aplicar; Aceptar: Aplicar: cambia ya tu tipografía. Aceptar: das por buena una propuesta; se aplica y se guarda.

- Type designer (English), low: English has no entry although the act has seven names on screen today.
- First-time user, low: The Spanish pair is exemplary. English is empty.
- Translator, medium: No English side though the pair is trivial.
- Destructive actions, low: «Aceptar: das por buena una propuesta» omits that it saves at once, and that on a piece it replaces everything.
- **Answer.** The English is written, and saving, which nobody expected, is said.
- **Decision: amended**. Basis: DES, TR, EN and 1ST; actions.ts opened.

#### L269 · `checks` · {'name': 'revisión', 'onScreen': 6, 'seenByAgents': 1, 'examples': ['apps/web/src/components/Review.tsx:110', 'apps/web/src/components/Review.tsx:121', 'apps/web/src/lib/persistence.ts:230']}, {'name': 'control de calidad', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/modes/Release.tsx:141']}, {'name': 'qa', 'onScreen': 12, 'seenByAgents': 5, 'examples': ['apps/web/src/components/A → Checks: What the program looks at by itself in the design and in the files. Always with its object: Design checks, File checks. / Comprobaciones: Lo que el programa revisa solo en el diseño y en los archivos. Siempre con su objeto: del diseño, de los archivos.

- Translator, medium: English covers font files only; Spanish covers files and drawing. The short forms (Design checks, Outline checks) contradict the English definition. Length: 133 % longer in Spanish.
- **Answer.** The English covered only the files.
- **Decision: amended**. Basis: TR; P125, P126.

#### L270 · `severity-scale` · {'name': 'impide publicar', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Review.tsx:113']}, {'name': 'conviene revisar', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Review.tsx:115']}, {'name': 'para saber', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Review.tsx:118']}, {'name': 'en orden', 'onScreen': 1, 'seenByAgen → Blocks export; Worth a look; For your information; OK: Blocks export: fix it first. Worth a look: you can still export. For your information: nothing to do. OK: all is well. / Impide exportar; Conviene revisar; Para saber; En orden: Impide exportar: arréglalo antes. Conviene revisar: puedes exportar igual. Para saber: no hay que hacer nada. En orden: está bien.

- Type designer (Spanish), medium: The four phrases of today are better Spanish for a designer than the compiler's trio. «Error» on a deliberate drawing decision is wrong in tone and often in fact. The English keeps phrases, so the two languages would stop matching. The definition also describes notices, not the scale.
- Type designer (English), low: Three registers in one list: a consequence, an invitation and an abbreviation spelt out. Production people know FAIL, WARN, INFO and PASS from Font Bakery and will search for them.
- First-time user, high: English has names without definitions. Spanish names alarm more than they inform, and «impide exportar bien» leaves open whether I can export or not.
- Translator, medium: Not pairs: “Blocks export” is a consequence, «Errores» a class; “Worth a look” advice, «Advertencias» a warning. As headings with counts, Spanish plurals («1 Errores») break.
- **Answer.** The Spanish trio is withdrawn. Counts use a plural form; FAIL and WARN stay in the detail, for whoever looks them up.
- **Decision: amended**. Basis: ES, 1ST, TR and EN; P127.

#### L271 · `outline-checks` · {'name': 'para revisar', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/DrawingNotes.tsx:19', 'apps/web/src/components/DrawingNotes.tsx:18']}, {'name': 'observaciones', 'onScreen': 2, 'seenByAgents': 1, 'examples': ['apps/web/src/components/DrawingNotes.tsx:19', 'packages/engine/src/checks.ts:289']} → Drawing notices: Remarks about the points and curves of this letter. You decide which matter. / Avisos del dibujo: Lo que el programa señala en los nodos y curvas de esta letra. Tú decides cuáles importan.

- Type designer (Spanish), low: The definition is that of any notice, file included. It must speak of the drawing only.
- First-time user, low: The Spanish definition is that of the severity scale, not of these remarks.
- Translator, medium: English: tests about points and curves. Spanish: the generic definition of notice, severities included.
- **Answer.** The definition was that of every notice. The name covers skeletons as well as outlines.
- **Decision: amended**. Basis: TR, ES and 1ST; P086.

#### L272 · `notice` · {'name': 'aviso', 'onScreen': 9, 'seenByAgents': 0, 'examples': ['apps/web/src/components/FitnessPanel.tsx:10', 'apps/web/src/modes/Release.tsx:14', 'apps/web/src/components/Review.tsx:117']}, {'name': 'avisos', 'onScreen': 12, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Review.tsx:110', 'apps/web/src/components/CommandPalette.tsx:65', 'apps/web/src/components/Review.tsx:117']} → Notice: One remark about the drawing or the file. / Aviso: Cada cosa que el programa señala en el dibujo o en el archivo.

- Type designer (Spanish), low: The definition shared with two other entries tries to define the levels too.
- Type designer (English), low: No English for the single message, though «avisos» is counted in the glyph list and on the canvas.
- First-time user, low: English is empty; the Spanish definition is that of the severity scale, repeated.
- Translator, medium: No English side, so 21 messages with «aviso» have no agreed partner. «aviso» is also warning, notification and ad.
- **Answer.** The missing English is supplied, so that every message with «aviso» has its partner.
- **Decision: amended**. Basis: TR, EN and ES.

#### L273 · `effects-of-change` · {'name': 'empeora', 'onScreen': 5, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Judge.tsx:118', 'apps/web/src/components/Judge.tsx:114', 'apps/web/src/components/Judge.tsx:112']}, {'name': 'mejora', 'onScreen': 3, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Judge.tsx:118', 'apps/web/src/components/Judge.tsx:114', 'apps/web/src/components/CommandPalette.tsx:65']}, {'name':  → Effects of the changes: Compares before and after: Worse and Better. / Efecto de los cambios: Compara el antes y el después: Peor y Mejor.

- First-time user, low: Spanish «qué ritmo se rompe» has no meaning for me.
- Translator, medium: Plural and “your” in English, singular and impersonal in Spanish; the same card shows an agent’s proposal, where “your” is false.
- **Answer.** "Your" goes because the panel also shows an agent's proposal.
- **Decision: amended**. Basis: TR; P129.

#### L274 · `comparison-point` · {'name': 'desde que la abriste', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/lib/judge.ts:203', 'apps/web/src/lib/judge.ts:139']}, {'name': 'desde lo fijado', 'onScreen': 1, 'seenByAgents': 0, 'examples': ['apps/web/src/lib/judge.ts:203']}, {'name': 'fijar ahora', 'onScreen': 2, 'seenByAgents': 0, 'examples': ['apps/web/src/components/CommandPalette.tsx:65', 'apps/web/src/componen → Compared with: The moment the changes are measured from: when you opened it, or the one you chose. / Comparado con: El momento desde el que se miden los cambios: cuando la abriste o el que elegiste.

- Type designer (Spanish), low: «El punto marcado» in a type editor is a node that is selected. The draft reserves «nodo» for that, but every colleague also says punto.
- Translator, medium: «Comparar con» is a command, “Compared with” a state; it is followed by a value whose article changes (cuando la abriste / el punto marcado).
- **Answer.** A state and not a command, and no «punto», which here is close to a node.
- **Decision: amended**. Basis: TR and ES; P128, P131.

#### L279 · `parameters-panel` · {'name': 'adn', 'onScreen': 5, 'seenByAgents': 0, 'examples': ['apps/web/src/components/CommandPalette.tsx:74', 'apps/web/src/components/CommandPalette.tsx:75', 'apps/web/src/components/Inspector.tsx:317']} → Parameters: The values that shape every letter at once. Subtitle: “the DNA of your typeface: every letter changes at once”. / Parámetros: Los valores que cambian todas las letras a la vez. Subtítulo: «el ADN de tu tipografía: cambian todas las letras a la vez».

- Type designer (Spanish), medium: My verdict: «Parámetros», because a designer reads it as the values that govern the face. Best argument against: «ADN» says something «Parámetros» does not, that these traits belong to the whole family and not to one letter, and the draft counts more sources for the metaphor (6) than for the plain word (3). «Parámetros» is also blurred by skins and pieces having theirs. So keep «el ADN de tu tipografía» as a subtitle; and the name is only true once kerning and metadata leave the panel.
- Type designer (English), medium: My verdict: Parameters, not DNA. Metaflop heads the same panel "Parameters", and designers do speak of a typeface's DNA but of its control letters, not of a place to click. Best argument against me: as it stands the panel also holds skins, kerning, metadata and the letter's own adjustments, so "Parameters" is false for half of it, whereas DNA is vague enough to cover them. The name is right only after P050 and P051.
- First-time user, medium: The definitions say «every letter at once» / «cambian todas las letras»: exactly what the label omits. They also list «stem thickness» and «terminals» unexplained.
- User of another editor, high: Custom parameters (P027). In the laid-out case: I would not find «ADN», I would find «Design parameters».
- **Answer.** Settled by ruling 1 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 1. Basis: Metaflop; owner's preference.
- Reason: A DNA is fixed and hidden, and these are sliders one moves; no reviewer and no tool supports it as a place to click, and the rows are already called parameters. It survives as the subtitle, where the metaphor does its real work: the traits belong to the whole family, and six sources use it that way. The decision applies once kerning and font info leave the panel; those moves (P050, P051) are part of it. The owner likes the name: said plainly, the evidence is against it as the title and for it as the subtitle.
- Strongest argument against: «ADN» says in three letters what the plain word does not say at all, six sources in the study use the metaphor for shared traits, and the owner likes it; until kerning and font info move, «Parámetros» is as inexact as «ADN».
- To overrule: "I want the panel to have a character of its own": then DNA / «ADN» is the title, with "Parameters of the whole typeface" in view under it.

#### L280 · `skin` · {'name': 'piel', 'onScreen': 39, 'seenByAgents': 12, 'examples': ['apps/web/src/components/CommandPalette.tsx:77', 'apps/web/src/components/CommandPalette.tsx:78', 'apps/web/src/components/CommandPalette.tsx:79']} → Skin: An effect over every letter; your drawing does not change. / Piel: Un efecto sobre todas las letras; tu dibujo no cambia.

- Type designer (Spanish), medium: «Piel» on a letter is not a trade word, and «Hueso como piel» contradicts itself. The definition already uses the better word. «Tratamiento» is dull but says it.
- User of another editor, low: Filters is the word I would look for (P037).
- Translator, medium: «viste», «se pone y se quita» belong to clothes; «piel» to a body. Names with it: «Piel Hueso» is skin bone. English “skin” is a common software word, «piel» is not.
- **Answer.** The clothing words leave the definition. Settled by ruling 7 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 7. Basis: ES against the others.
- Reason: It is short, it has a card of its own with samples, and it works because the line is always in view.
- Strongest argument against: «Piel» has no use in the trade, and «la piel Hueso» contradicts itself; «tratamiento» says what it is.
- To overrule: "I don't want invented words": «Tratamiento», which also fits «el tratamiento Hueso».

#### L281 · `library` · {'name': 'biblioteca', 'onScreen': 4, 'seenByAgents': 3, 'examples': ['packages/engine/src/params.ts:139', 'packages/engine/src/complete/complete.ts:149', 'apps/web/src/lib/criadero-fuente.ts:85']} → Drawing system (not shown): How the letters of a starting point are built. If a refusal must say it: “how your letters are built”. / Sistema de dibujo (no se muestra): Cómo se construyen las letras de un punto de partida. Si un mensaje tiene que decirlo: «cómo están construidas tus letras».

- Type designer (Spanish), low: «Sistema» suggests the operating system or a writing system. If the word is ever shown, designers speak of how a letter is built.
- Type designer (English), medium: "Skeleton set" is false for part of the set: Prisma and Órbita are built from solid shapes cut apart, not from skeletons, and the liquid letters are drawn elsewhere. The noun would mislead in the one place it shows, a refusal.
- First-time user, medium: Guess: «library» is where fonts are stored; «sistema» is the operating system; «skeleton set» is anatomy. Hiding the noun is right in both languages; Spanish wants to show it.
- Translator, medium: Not a pair: “Skeleton set” is a collection, «sistema» a method. And «biblioteca», the literal word in the code, is a third. Length: 71 % longer in English.
- **Answer.** "Skeleton set" is false for the starts built from solid shapes. If a refusal must say it, it says: how your letters are built.
- **Decision: amended**. Basis: EN and TR; P070.

#### L282 · `species` · {'name': 'especie', 'onScreen': 1, 'seenByAgents': 1, 'examples': ['packages/lettering/src/liquid/style.ts:13']}, {'name': 'fuente de letras', 'onScreen': 2, 'seenByAgents': 1, 'examples': ['apps/web/src/modes/Lettering.tsx:141', 'apps/web/src/modes/Lettering.tsx:140']} → Letters: The choice of what draws the letters of a piece: From a typeface, Organic, Liquid. / Letras: La elección de qué dibuja las letras de una pieza: De una tipografía, Orgánicas, Líquidas.

- First-time user, medium: Guess ES «especie»: biology or spices. Spanish keeps the word, English hides it. A newcomer needs neither: name the options.
- Translator, medium: “Letters from” is a label of a control, «especie» a noun: they cannot stand in the same sentence. Length: 71 % longer in English.
- **Answer.** Neither species nor «especie» reaches the screen; the options speak.
- **Decision: amended**. Basis: 1ST and TR; P136.

#### L283 · `criadero` · {'name': 'criadero', 'onScreen': 26, 'seenByAgents': 9, 'examples': ['apps/web/src/components/LetteringInspector.tsx:38', 'apps/web/src/modes/Criadero.tsx:252', 'apps/web/src/components/LetteringInspector.tsx:38']} → Breeding: Pick the variants you like best; the next generation grows from them. / Criadero: Eliges las variantes que más te gustan y de ellas nace la siguiente generación.

- First-time user, high: The English definition («Pick the variants you like best; the next generation grows from them») would be a perfect button hint. The Spanish one stacks «genera camadas», «las cruzas» and «nace»: a farm. Two images in two languages for one tool.
- User of another editor, low: Neither word says variants (P113).
- Translator, medium: A place against a verb: «en el Criadero» / “in Evolve”. No sentence with the name survives (7 messages carry an article before it), and the vocabulary around it (camada, padres, criar) has its image in one language only.
- **Answer.** Settled by ruling 10 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 10. Basis: TR and ED against EN, ES and A11.
- Reason: Seven messages put the name after an article or a preposition and none can be written with a verb; "parents" and "generation" need the image. The subtitle carries the meaning in both languages.
- Strongest argument against: Accessibility and both type designers preferred "Evolve": it names what happens to the design, while "Breeding" is farm work and needs its subtitle to be understood.
- To overrule: "In English I don't want animals": Evolve, with "starting variants" for parents.

#### L284 · `generation-vocabulary` · {'name': 'camada', 'onScreen': 13, 'seenByAgents': 0, 'examples': ['apps/web/src/components/Chrome.tsx:81', 'apps/web/src/components/Chrome.tsx:80', 'apps/web/src/modes/Criadero.tsx:273']}, {'name': 'cría', 'onScreen': 21, 'seenByAgents': 6, 'examples': ['apps/web/src/modes/Criadero.tsx:97', 'apps/web/src/modes/Criadero.tsx:130', 'apps/web/src/modes/Criadero.tsx:88']}, {'name': 'crías', 'onScreen' → Set; Generation; Variant; Parents: Set: the variants made together. Generation: each round of picking. Variant: one result. Parents: the ones you pick. / Camada; Generación; Variante; Padres: Camada: las variantes que nacen juntas. Generación: cada vuelta de elegir. Variante: un resultado. Padres: las que eliges.

- Type designer (Spanish), low: Coherent image, one weak link: «variante» is a style for many designers. Beside a family of styles, say «cría» is not better either; what helps is always saying of what.
- First-time user, medium: Five Spanish nouns to learn for one act: choose and get more like it. «Padres» for two drawings needs explaining every time.
- User of another editor, low: «Generation» sits near «Generate», which in RoboFont means producing the font file and in Glyphs creating missing glyphs. Add the noun.
- Translator, medium: Spanish separates camada (the set) from generación (the round); English uses generation for both, so «otra camada de la misma generación» has no English.
- **Answer.** English now separates the set from the round. "Round" and «ronda» are plainer but lose the parents, and with them why the next ones look alike.
- **Decision: amended**. Basis: TR; P114.


### Labels, messages and behavior

#### L303 · `server:patch.ts:063510af` · unknown master "{id}" (have: {masters}) → {status, select, accepted {That proposal was already accepted.} other {That proposal was already rejected.}} / This proposal no longer fits: your typeface has changed since. Reject it or ask for another. / Couldn’t accept the proposal. {reason} / {status, select, accepted {Esa propuesta ya se aceptó.} other {Esa propuesta ya se rechazó.}} / Esta propuesta ya no encaja: tu tipografía ha cambiado desde entonces. Recházala o pide otra. / No se pudo aceptar la propuesta. {reason}

- Also: `server:store.ts:44cc6d24`, `web:lib/actions.ts:9e7fd798`
- First-time user, high: Refusals while accepting a proposal, in English (12 texts; the verdict is for the pattern). «No se pudo aceptar: proposal already accepted»: half Spanish, half program. actions.ts:106 and :118 paste the server's message into the toast, and Trash.tsx does the same for everything except a 409. I do not know whether my typeface changed. First hour: my first «Aceptar» that fails teaches me not to trust the button, and I accept again or redo the change by hand.
- First-time user, medium (on `server:store.ts:44cc6d24`): Proposal that no longer fits (1 texts; the verdict is for the pattern). «La propuesta ya no encaja en el proyecto, que cambió desde entonces: {message}» is good until the English message is pasted at the end.
- First-time user, high (on `web:lib/actions.ts:9e7fd798`): Accept and reject failures, copied to clipboard (7 texts; the verdict is for the pattern). «No se pudo aceptar: {message}» pastes what the server says, mostly English (apps/web/src/lib/actions.ts:106 and :118). Copy toasts are clear.
- Translator, medium (on `server:store.ts:44cc6d24`): {message} is English from another file, spliced at the end of a Spanish sentence, and goes to people and agents: code + data.
- **Answer.** Conceded: the server's sentence is pasted into the message as it comes. The plan must send a code and data, and the interface say its own sentence. The translator’s placeholders and plural forms apply to this text.
- **Decision: recorded for the plan**. Basis: actions.ts opened; 1ST, DES and TR converge.
- **Settled.** One answer with L769: the reason is said when the code knows it (accepted or rejected, or no longer fits), and the message around it takes that reason. Messages: `proposals.alreadyResolved.error`, `server.error.proposal.outdated`, `proposals.acceptFailed.toast`.

#### L306 · `server:config.ts:f71444a8` · No agent provider configured: add one key to this repo's .env ({Object}), or set FONTLAB_PROVIDER=ollama / FONTLAB_BASE_URL for a local or other OpenAI-compatible server. Everything else works without a key, and any MCP harness can drive the lab. → No agent is connected. The lab works without one. How to connect it / No hay ningún agente conectado. El laboratorio funciona sin él. Cómo conectarlo

- Also: `web:components/AgentPanel.tsx:65ab454b`
- First-time user, high: Setting up or running the AI agent (26 texts; the verdict is for the pattern). «No agent provider configured: add one key to this repo's .env…», «FONTLAB_ALLOW_AUTO=1», «Tool input truncated at max_tokens». A key, a repo and an .env are three unknown things, and I did not ask for them. The panel shows it open on the first screens. Good part: «Everything else works without a key»; it must come first.
- First-time user, high (on `web:components/AgentPanel.tsx:65ab454b`): On many first screens a quarter of the window is a card with six key names, «.env», «MCP» and a command (panel.agents.png). It is the most technical text of the lab and the most visible one. P159 keeps the panel for «setting them up» and does not touch this text.
- **Answer.** Conceded: the most technical text is on the first screen. The steps move behind a link; whoever connects an agent still needs them.
- **Decision: amended**. Basis: 1ST.

#### L308 · `server:ir.ts:9398c1c2` · dibujo → This took more than {n} s and was stopped. The lab is still running. If it happens again, undo your last change. / Esto tardó más de {n} s y se detuvo. El laboratorio sigue en marcha. Si se repite, deshaz el último cambio.

- First-time user, medium: The lab took too long (8 texts; the verdict is for the pattern). «se detuvo (batch); el laboratorio sigue en marcha. Si se repite, deshaz…» is a good sentence with a code name in the middle, and «de parámetros o de glifo» is not needed.
- **Answer.** Conceded: the name of the internal step goes.
- **Decision: amended**. Basis: 1ST.

#### L325 · `server:app.ts:11980694` · Todavía no: {checks} → The counter of “{glyph}” closes at small sizes. Lower Contrast. / {n} basic letters are missing. You can create the typeface now and draw them later. / La contraforma de «{glyph}» se cierra en tamaños pequeños. Baja «Contraste». / Faltan {n} letras básicas. Puedes crear la tipografía ya y dibujarlas después.

- First-time user, medium: Can this piece be a typeface? (26 texts; the verdict is for the pattern). The title is a good question and the answers mix both worlds: «El ojo se cierra a 16 px» (whose eye?), «Latin Core», «OTS y Font Bakery», «Quedan encargados; Release espera». «Ningún par de letras se confunde» is perfect.
- **Answer.** Conceded: «ojo» and internal names leave.
- **Decision: amended**. Basis: 1ST; term counter.

#### L342 · `web:lib/persistence.ts:df3eb6e5, web:lib/persistence.ts:bc1584ef, web:lib/persistence.ts:57673eec` · Hay cambios de las {hour} que no llegaron a guardarse. Están en las instantáneas del Tester. / Sin guardar, {hour} / Lo último de «{family}» no se pudo guardar en el laboratorio. Está en sus instantáneas, en este navegador. → Some changes were never saved ({when, dateTime}). They are among this browser’s snapshots, which keep only the last 20. / Recover them / Hay cambios que no llegaron a guardarse ({when, dateTime}). Están entre las instantáneas de este navegador, que solo guarda las 20 últimas. / Recuperarlos

- Also: `web:lib/persistence.ts:df3eb6e5`
- Destructive actions, medium: «Hay cambios de las {hour} que no llegaron a guardarse. Están en las instantáneas del Tester.» is true today, not for long: only 20 snapshots are kept per typeface and the oldest is dropped without a word, recovered work included. They also live in this browser only.
- First-time user, medium (on `web:lib/persistence.ts:df3eb6e5`): Work done offline, and typefaces deleted elsewhere (12 texts; the verdict is for the pattern). «Están en las instantáneas del Tester», «Conflicto de revisión». «Descárgalo si quieres conservarlo» is good. «solo está en esta ventana» needs «no la cierres».
- Translator, high (on `web:lib/persistence.ts:df3eb6e5`): After twelve hours the variable becomes «24 dic, 14:32» and the sentence reads «Hay cambios de las 24 dic, 14:32»; at one o’clock it reads «de las 01:05» for «de la 01:05». The article depends on the value: bracket it.
- **Answer.** Conceded: snapshots are capped at 20 and drop the oldest, so recovered work can vanish. The plan must keep recovered work apart and offer it. The translator’s placeholders and plural forms apply to this text.
- **Decision: recorded for the plan**. Basis: store.ts:313 and copies.ts opened.
- **Settled.** “Recover them” / «Recuperarlos» stays: the glossary replaces that verb only for the Trash, and here nothing was deleted, it was never saved. Messages: `tester.snapshot.unsavedFound.toast`, `tester.snapshot.unsavedFound.action`.

#### L343 · `web:lib/api.ts:3d6ec53a` · Compilación falló ({status}) → Couldn’t compile the font. Your typeface has not changed. Try again. / No se pudo compilar la fuente. Tu tipografía no ha cambiado. Inténtalo de nuevo.

- First-time user, medium: Compiling or drawing failed (2 texts; the verdict is for the pattern). «Compilación falló (500)», «Render falló (503)»: a verb with no article and a number.
- **Answer.** Conceded: a verb with its article, and what happened to the work.
- **Decision: amended**. Basis: 1ST; TR.

#### L410 · `server:store.ts:e4316065` · Hay un release o una revisión de QA en marcha en este proyecto. Espera a que termine y bórralo después. → You can’t move “{family}” to the Trash yet: its fonts are being exported or checked. Try again when it finishes. / Todavía no puedes mover «{family}» a la papelera: se están exportando o comprobando sus fuentes. Inténtalo cuando termine.

- Destructive actions, medium: Refusing to delete during a release is right, the words are not: «bórralo después» uses a third verb for the button Eliminar, and «Espera a que termine» can be long. A release that got stuck in my lab blocked deletion for minutes with no way to cancel it.
- **Answer.** Conceded: «bórralo» is a third verb for one action.
- **Decision: amended**. Basis: store.ts:133 opened; P099.

#### L413 · `web:lib/persistence.ts:2271883b` · Lo que hiciste sin conexión no pertenece a ninguna tipografía del laboratorio. Descárgalo si quieres conservarlo. → What you made offline doesn’t belong to any typeface in the lab. Create a typeface with it / Download it / Discard it / Lo que hiciste sin conexión no pertenece a ninguna tipografía del laboratorio. Crear una tipografía con ello / Descargarlo / Descartarlo

- Destructive actions, high: Action: reconnect after working offline with no matching typeface. «Lo que hiciste sin conexión no pertenece a ninguna tipografía del laboratorio. Descárgalo si quieres conservarlo.» is a 9 second toast that reads as an ultimatum: miss it and it is lost. In fact a snapshot was put aside, but under an id that no screen opens, so neither the threat nor the safety is told.
- **Answer.** Conceded: the only offer to save work cannot live in a message that disappears. The plan must keep it until answered.
- **Decision: recorded for the plan**. Basis: DES.

#### L470 · `web:components/GlyphRail.tsx:b1d858b1` · {drawn}/{total} dibujados → {done} of {total} glyphs ready / {done} de {total} glifos listos

- Translator, medium: «dibujados» is masculine for glyphs; LetterRail.tsx:20 counts letters. The participle must sit with its noun.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L471 · `web:components/GlyphRail.tsx:926beaa3` · Sin resultados / Prueba con un carácter, un nombre como «aacute» o un código como «00E1». → &lt;b&gt;No results&lt;/b&gt; / Try a character, a name such as “aacute” or a code such as “00E1”. / &lt;b&gt;Sin resultados&lt;/b&gt; / Prueba con un carácter, un nombre como «aacute» o un código como «00E1».

- Translator, medium: Two whole sentences: two keys.
- **Answer.** Conceded: the sentence is cut by the markup; it becomes one message with named elements.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L555 · `web:lib/api.ts:e1359b78` · El servidor no respondió en {Math} s → The lab did not answer within {seconds} s / El laboratorio no respondió en {seconds} s

- Translator, medium: Today `El servidor no respondió en {Math} s`: the number, date or unit is formatted by hand.
- **Answer.** Conceded: the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L556 · `web:lib/api.ts:3d6ec53a` · Compilación falló ({status}) / Render falló ({status}) → Couldn’t compile the font. Your typeface has not changed. Try again. / Couldn’t draw the final image. The piece has not changed. Try again. / No se pudo compilar la fuente. Tu tipografía no ha cambiado. Inténtalo de nuevo. / No se pudo dibujar la imagen final. La pieza no ha cambiado. Inténtalo de nuevo.

- Translator, medium: «Compilación falló», «Render falló»: English syntax without the article.
- **Answer.** Conceded: the verb takes its article. The number of the error goes to the detail. Where it overlaps with entry L343, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The second call draws the final image of a piece, not a specimen; no codes in an error. Messages: `app.compile.failed.error`, `lettering.render.failed.error`.

#### L584 · `web:lib/pair.ts:54294ffc` · {family} cursiva → {family} Italic / {family}, cursiva

- Translator, medium: A name for people: if the family is «Lab Sans», the file says “Lab Sans Italic” and the screen «Lab Sans cursiva». Show the same name in both, or mark it as a description.
- **Answer.** Conceded: the order of the words is fixed by the code; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L585 · `web:lib/persistence.ts:5c727d4a` · Recuperar «{label}» → Go back to the snapshot “{snapshot}” / Volver a la instantánea «{snapshot}»

- Translator, medium: Same row twice in one line; saved; P106.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role. The names in it follow P106.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L586 · `web:lib/persistence.ts:bc1584ef` · Sin guardar, {hour} / Instantánea {toLocaleTimeString} → Not saved, {when, dateTime} / Snapshot, {when, time} / Sin guardar, {when, dateTime} / Instantánea de las {when, time}

- Translator, high: A formatted date is stored inside a name: after a language change «24 dic, 01:05» stays. The snapshot already stores `at`: keep a kind (auto, unsaved, named) and format it when shown.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it. Where it overlaps with entry L342, the sentence decided there prevails and this one gives the structure.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L587 · `web:lib/persistence.ts:c3910b5c` · El laboratorio no aceptó el último cambio de «{changed}». / El laboratorio no aceptó los últimos cambios{0}. / ({changed}{0}) / «{n}» (and 1 more) → {count, plural, =0 {The lab did not save the latest changes.} one {The lab did not save the latest change to {glyphs, list}.} other {The lab did not save the latest changes to {glyphs, list}.}} / {count, plural, =0 {El laboratorio no guardó los últimos cambios.} one {El laboratorio no guardó el último cambio de {glyphs, list}.} other {El laboratorio no guardó los últimos cambios de {glyphs, list}.}}

- Translator, high: The quotes «» are added in a loop in code, and so is the ellipsis. The quoting of each item belongs to the message (“{glyph}” pattern), the cut («y 3 más») to one shared list formatter.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the plural is made by hand; the message carries its plural forms.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L588 · `web:lib/persistence.ts:551473ce` · Volver a lo guardado: {letters} → Revert to saved: {glyphs, list} / Volver a lo guardado: {glyphs, list}

- Translator, medium: Today `Volver a lo guardado: {letters}`: the sentence is saved, in the language of the moment.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L589 · `web:lib/persistence.ts:aa47d2b1` · No se puede dejar «{family}»: lo último no está guardado ni en el laboratorio ni en este navegador. / Lo último de «{family}» no se pudo guardar en el laboratorio. Está en sus instantáneas, en este navegador. → “{family}” cannot be closed: your latest work is not saved in the lab or in this browser. / Your latest work on “{family}” could not be saved in the lab. It is in its snapshots, in this browser. / No se puede cerrar «{family}»: lo último que hiciste no está guardado ni en el laboratorio ni en este navegador. / Lo último que hiciste en «{family}» no se pudo guardar en el laboratorio. Está en sus instantáneas, en este navegador.

- Translator, medium: «dejar» is ambiguous (leave, let).
- **Answer.** Conceded: «dejar» is ambiguous. Where it overlaps with entry L342, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L590 · `web:lib/persistence.ts:6153a527` · Usar versión del servidor (rev {rev}) → Use the lab’s saved revision ({revision}) / Usar la revisión guardada en el laboratorio ({revision})

- Translator, medium: Today `Usar versión del servidor (rev {rev})`: it is one sentence and it can stay one; the wording changes with the glossary, and the placeholder needs a readable name.
- **Answer.** Conceded; with the noun of P009.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L591 · `web:lib/persistence.ts:0406fea9` · Cambio remoto ({author}) / agente → {hasAuthor, select, yes {Change by {author}} other {Change by an agent}} / {hasAuthor, select, yes {Cambio de {author}} other {Cambio de un agente}}

- Translator, medium: «Cambio remoto (agente)».
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; a word is spliced in that another language would inflect; the choice moves inside the message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L592 · `web:lib/persistence.ts:81f7e272` · {author} actualizó el proyecto (rev {rev}). / Un agente → {hasAuthor, select, yes {{author} updated the typeface (revision {rev}).} other {An agent updated the typeface (revision {rev}).}} / {hasAuthor, select, yes {{author} actualizó la tipografía (revisión {rev}).} other {Un agente actualizó la tipografía (revisión {rev}).}}

- Translator, medium: In Polish or Arabic the past tense carries the gender of {author}: «Proyecto actualizado por {author}» / “Project updated by {author}” avoids it.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L593 · `web:lib/persistence.ts:7cbc8028` · {String} empezó: {String2} / agente → Agent started, {role}: {goal} / Agente en marcha, {role}: {goal}

- Translator, medium: {role} is an id (art-director) or the word «agente»: use the role’s name.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L601 · `web:lib/sketch.ts:eb0b9312` · No se pudo guardar el boceto en este navegador: {0} → Could not save the background image in this browser. / No se pudo guardar la imagen de fondo en este navegador.

- Translator, medium: The value is the browser’s own English error: put it under a detail.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L603 · `web:lib/store.ts:00de2288` · No se hizo → The change was not made. / No se hizo el cambio.

- Translator, medium: Written twice in store.ts; its neighbours pass «No se pegó», «No se dibujó» into the same slot.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L608 · `web:lib/store.ts:fac82f09` · Kerning {pair} {0}{Math} / + → Kerning {left} · {right}: {value} / Kerning {left} · {right}: {value}

- Translator, medium: Sign added by hand; the separator is «·» here and « · » elsewhere. Saved.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the number, date or unit is written by hand; the locale prints it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L609 · `web:lib/texts.ts:bbf68c0d` · el la los las un una que de en con por para como cuando donde mano nene ano noche hola sueño papel letra forma texto tinta negro blanco ritmo espacio fuente di → (no wording: behavior or note)

- Wording: Data, notation or a fragment that disappears into the messages named in the objection.
- Translator, medium: Spanish and English words mixed in one list: pick by the typeface’s languages, not the interface’s.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L726 · `engine:project.ts:41cbe121` · {name} Italic → {name} Italic / {name} Italic

- Translator, medium: A name that goes into the file: it stays English by the OpenType name table (Italic). The interface shows «cursiva» apart; see pair.ts:5.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The value is the name of a style, not of a family. Messages: `engine.style.italicOf.name`.

#### L735 · `engine:styles/elastic/features.ts:f8d74e54` · featureNames { name "Encadenado"; }; / featureNames { name "Relieve"; }; / featureNames { name "Simetr\00eda"; }; / featureNames { name "Ligaduras ramificadas"; }; → Interlocking / Relief / Symmetry / Branching ligatures / Encadenado / Relieve / Simetría / Ligaduras ramificadas

- Translator, medium: Feature names compiled into the fonts, read in other people’s applications. featureNames takes one name per language: write both, name 3 1 0x409 "Relief"; name 3 1 0xC0A "Relieve"; English first, as fallback.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L740 · `server:store.ts:ae60d245` · «{family}» ya tiene {0}. / cursiva / redonda → {half, select, italic {“{family}” already has an italic.} other {“{family}” already has an upright.}} / {half, select, italic {«{family}» ya tiene cursiva.} other {«{family}» ya tiene redonda.}}

- Translator, medium: English needs “an”, French «une italique» / «un romain».
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L741 · `server:store.ts:a889144d` · Cursiva de «{family}» (rev {rev}) → Italic created from “{family}” (revision {rev}) / Cursiva creada a partir de «{family}» (revisión {rev})

- Translator, high: Saved history message. Save { op: 'create-italic', from, rev }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L742 · `server:store.ts:95699476` · Restore rev {rev} → Restore revision {rev} / Volver a la revisión {rev}

- Translator, high: Saved, and English today among Spanish messages. Save { op: 'restore', rev }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; the same message is written in several places; it becomes one key for each role.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L743 · `server:patch.ts:f066b242` · la propuesta ajusta la piel «{label}», que ya no está puesta → The proposal adjusts the “{skin}” skin, which is no longer applied. / La propuesta ajusta la piel «{skin}», que ya no está aplicada.

- Translator, medium: Lower case because it is spliced into store.ts:241.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L744 · `server:worker.ts:9b0a6872` · Tardó más de {0} s y se detuvo ({name}); el laboratorio sigue en marcha. Si se repite, deshaz el último cambio de parámetros o de glifo. → It took more than {seconds} s and was stopped ({worker}). The lab is still running. If it happens again, undo your last change. / Tardó más de {seconds} s y se detuvo ({worker}). El laboratorio sigue en marcha. Si se repite, deshaz el último cambio.

- Translator, medium: «Tardó» has no subject; {worker} is a process name.
- **Answer.** Conceded: an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the number, date or unit is written by hand; the locale prints it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L745 · `server:app.ts:11980694` · Todavía no: {checks} → It cannot be a typeface yet: {reasons, list} / Todavía no puede ser una tipografía: {reasons, list}

- Translator, medium: Joins whole sentences with spaces after a colon.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message. Where it overlaps with entry L325, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L746 · `server:app.ts:b6edd731` · Nacida de la pieza «{name}» → Created from the piece “{piece}” / Creada a partir de la pieza «{piece}»

- Translator, medium: Saved; «Nacida» agrees with an absent noun. Save { op: 'create', from: 'piece', piece }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L747 · `server:app.ts:2dd93fcb` · Empieza en {label} → Created from {start} / Creada a partir de {start}

- Translator, medium: «Empieza en Neutra»: {start} is a translated label. Save { op: 'create', start: id }.
- **Answer.** Conceded: the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L748 · `server:draw.ts:33a3442f` · Faltan letras clave: {lacking}. Lo que sale de ellas queda en las perillas; dibújalas y repite para que siga su trazo. → Key letters are missing: {lacking}. What comes from them stays on the parameters; draw them and run this again so they follow their strokes. / Faltan letras clave: {lacking}. Lo que sale de ellas queda en los parámetros; dibújalas y repite para que siga su trazo.

- Wording: Text for agents, English only.
- Translator, medium: The only Spanish line inside an English tool result (draw.ts:274), and {why} brings more Spanish in draw.ts:276 and draw.ts:277.
- **Answer.** Conceded: a tool's answer is English throughout, by the owner's rule.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish was missing. Messages: `server.tool.completeAlphabet.keyLettersMissing`.

#### L749 · `server:draw.ts:441efc12` · From parts ({length}): {made}. / {name} ({from}: {why}) / From the knobs ({length}), {why}: {ls}. → {count, plural, =0 {From parts: none.} other {From parts (#): {letters}.}} / From the parameters ({count}), {reason}: {letters}. / {count, plural, =0 {Con partes: ninguna.} other {Con partes (#): {letters}.}} / De los parámetros ({count}), {reason}: {letters}.

- Wording: Text for agents, English only.
- Translator, medium: The frame is English and {why} is a Spanish clause from complete.ts: “From the knobs (12), falta dibujar la H: …”. A reason code solves it.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish was missing. Messages: `server.tool.completeAlphabet.fromParts`, `server.tool.completeAlphabet.fromParameters`.

#### L753 · `server:index.ts:bb5821bc` · Font Lab server on http://{hostname}:{port}{0} / (solo lectura: FONTLAB_READONLY=1) → {readOnly, select, yes {Font Lab server on http://{hostname}:{port} (read-only: FONTLAB_READONLY=1)} other {Font Lab server on http://{hostname}:{port}}} / {readOnly, select, yes {Servidor de Font Lab en http://{hostname}:{port} (solo lectura: FONTLAB_READONLY=1)} other {Servidor de Font Lab en http://{hostname}:{port}}}

- Wording: Data, notation or a fragment that disappears into the messages named in the objection.
- Translator, medium: A Spanish tail on an English log line.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish was missing. Messages: `server.log.started`.

#### L760 · `server:app.ts:e06d5331` · agent:claude / agent:{role} / agent:mcp / agent:claude-code (and 1 more) → {author, select, designer {You} agent {Agent ({role})} other {Agent over MCP}} / {author, select, designer {Tú} agent {Agente ({role})} other {Agente por MCP}}

- Translator, medium: Ids of authors, compared by code and saved: right as data. They are also printed (“agent:mcp guardó la rev 7”, Chrome.tsx:24, LetteringInspector.tsx:63, lettering.ts:323, persistence.ts:354): show a label, never the id. {role} is the role’s name.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L761 · `server:app.ts:5bb17b64` · family: {z} / brief: {z} / species.style: {z} / invalid composition: {message} (and 3 more) → {field, select, family {That name will not work for a family.} brief {The brief cannot be saved like this.} other {A value is not valid: {path}.}} / {field, select, family {Ese nombre no vale para una familia.} brief {El brief no se puede guardar así.} other {Hay un dato que no vale: {path}.}}

- Translator, medium: `family: ${z.prettifyError()}`: a field name, a colon and Zod’s multi-line English with arrows, shown to a Spanish reader who typed a bad family name. Agents may keep Zod’s text; the response needs { code: 'invalid-input', issues } so the interface can write its own.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L762 · `server:app.ts:b168f6dc` · start: "{from}" is not one of {STARTS} / Unknown FONTLAB_PROVIDER "{requested}" (use {Object}). / unknown master "{id}" (have: {masters}) / unknown master {unknown} (have: {masters}) (and 7 more) → “{value}” will not work here. Possible values: {options, list}. / «{value}» no vale aquí. Valores posibles: {options, list}.

- Translator, medium: Fifteen ways to say “not one of these”. For agents the English is right and useful; for people, one code { kind, value, options }. The default “none” (tools.ts:259) in the place of a list needs a version without a list.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L303, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L763 · `server:config.ts:f71444a8` · No agent provider configured: add one key to this repo's .env ({Object}), or set FONTLAB_PROVIDER=ollama / FONTLAB_BASE_URL for a local or other OpenAI-compatib / FONTLAB_BASE_URL is not a valid URL: "{customUrl}". / FONTLAB_BASE_URL ({origin}) does not match the {name} host ({presetOrigin}). For another server, remove FONTLAB_PROVIDER (or set it to openai-compatible) and pu / In-app agent unavail → The agent’s key is missing: add {variable} to the repo’s &lt;code&gt;.env&lt;/code&gt; file. / Falta la clave del agente: añade {variable} al &lt;code&gt;.env&lt;/code&gt; del repositorio.

- Translator, medium: Whole English sentences, well built, but shown in the Agents panel of a Spanish interface (AgentPanel prints the provider’s error). Give each a code; the example shows 1928.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it. Where it overlaps with entry L306, the sentence decided there prevails and this one gives the structure.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L764 · `server:draw.ts:812f015c` · glyph "{name}" is not in this typeface (get_project lists its glyphs; add_glyph adds one) / follows the drawing of its base "{drawnBase}"; its marks come from the knobs / "{name}" is not a letter to draw / "{name}" already exists: change it with draw_glyph (and 8 more) → “{glyph}” is not in this typeface. / «{glyph}» no está en esta tipografía.

- Translator, medium: English for agents: whole sentences with quoted values, no grammar in code. Some reach the interface when a proposal is accepted (patch.ts:80, problems.ts:60): they need a code, and the example is that one.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L765 · `server:draw.ts:9906dbdb` · Marked on the proof ({length}): / ERROR / … and {0} more → {more, plural, =0 {Drawing notices ({count}): {remarks, list}} other {Drawing notices ({count}): {remarks, list} … and # more}} / {more, plural, =0 {Avisos del dibujo ({count}): {remarks, list}} other {Avisos del dibujo ({count}): {remarks, list} … y # más}}

- Wording: Text for agents, English only.
- Translator, medium: The frame is English and each remark is the Spanish text of drawing-lint.ts (drawing-lint.ts:105 to drawing-lint.ts:163). With the owner’s rule the remark must be English here and Spanish in the editor at the same moment: only { code, data } allows it.
- **Answer.** Conceded: the sentence is assembled from pieces, so no translator can move a word; it becomes one message.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.
- **Settled.** The Spanish was missing, and so was how many more there are. Messages: `server.tool.proof.notices`.

#### L773 · `server:worker.ts:fda9942b` · {name} worker exited with code {code} / {name} worker write failed: {e} / {name} worker stopped → A lab process stopped ({worker}). Try again. / Se detuvo un proceso del laboratorio ({worker}). Vuelve a intentarlo.

- Translator, medium: Three copies of “worker stopped”, shown raw when compiling fails.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it; the same message is written in several places; it becomes one key for each role.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L774 · `engine:problems.ts:aad7ee77` · {what} is {shown}, out of range ({r} to {r2}) / species.seed is {shown}, not a whole number from 0 to {0} / takes {k} to {shown} (delta {shown2}), out of range ({range} to {range2}) / a path has more than {path} characters (and 8 more) → {code, select, points {“{glyph}” has more than {max, number} points in {master}.} contours {“{glyph}” has more than {max, number} contours.} range {{parameter} of “{glyph}” is out of range ({min, number} to {max, number}).} other {“{glyph}” cannot be saved like this.}} / {code, select, points {«{glyph}» tiene más de {max, number} nodos en {master}.} contours {«{glyph}» tiene más de {max, number} contornos.} range {{parameter} de «{glyph}» queda fuera de su rango ({min, number} a {max, number}).} other {«{glyph}» no se puede guardar así.}}

- Translator, high: problems.ts builds English like judge.ts builds Spanish: “own glyph "a.ss01"” + “the advance on "bold"” + “is 9000, out of range (0 to 5000)” + “ on master …”, three levels deep. The noun phrase {what} (“the advance on…”, “the knob k of the skin”) sits as a subject, so no language with gender or case can follow it. It is shown to people when a proposal or a save is refused. One code per limit.
- **Answer.** Conceded: a word is spliced in that another language would inflect; the choice moves inside the message; the sentence is assembled from pieces, so no translator can move a word; it becomes one message; the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L782 · `pipeline:pipeline/fontlab/compile.py:72f30f87` · OpenType features do not compile: {0} / unknown cmd {cmd} / {__name__}: {e} → The OpenType features could not be compiled. / Las funciones OpenType no se pueden compilar.

- Translator, medium: fontTools’ English message is a detail; “syntax error” is a default word in a slot.
- **Answer.** Conceded: the value put in is itself a translated name; it arrives as an id and is printed as the catalog has it.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L785 · `engine:project.ts:2216470a` · experimental / NONE / All rights reserved / ui (and 3 more) → {license, select, reserved {All rights reserved} other {{license}}}; {vendor, select, none {Not set} other {{vendor}}} / {license, select, reserved {Todos los derechos reservados} other {{license}}}; {vendor, select, none {Sin definir} other {{vendor}}}

- Translator, medium: Names of styles go into the font’s name table and are read by logic: keep Regular, Bold, Italic everywhere, also on screen. “All rights reserved” and “NONE” are defaults that the code compares: keep the data, show a label. «experimental» is an id of intended use and also a label: two things.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L786 · `engine:styles/deco/presets.ts:05e5c43c` · Display / titulares / geométrica / art déco / constructivista (and 7 more) → (no wording: behavior or note)

- Wording: Text for agents, English only.
- Translator, medium: Seed text of the brief: it is copied into the project and from then on belongs to the designer. By the owner’s rule it would be English, and a Spanish designer would open a brief in English beside a family name and notes in Spanish. Treat it as the designer’s content: write it once, in the interface language, when the project is created. The keywords are feminine adjectives agreeing with «tipografía», read by BRIEF_BIAS regular expressions in Spanish and English only (tools.ts): a third language gets no bias at all, silently. Let the bias read ids, not words.
- **Answer.** Conceded: the code decides by reading this text, so it needs an id before anybody translates it; the sentence is saved in the project, so it would stay in the language of whoever saved it: a code and its data are saved, and the sentence is said when shown; an article or an adjective agrees with a value that changes; the wording avoids it or chooses by case.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L788 · `saved:undo-and-redo` → Undid: {action} / Redid: {action} / Se deshizo: {action} / Se rehízo: {action}

- Translator, high: The label of the last action becomes the message of the saved revision (persistence.ts:206), so the history says «Deshacer: Restablecer Ancho»: a name of a command, not a fact about the revision, in the language of whoever pressed the key.
- **Answer.** Conceded: the label of an action is not a line of history. The plan must save a code with its data and say it when shown.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** One answer with L577. Messages: `history.undone`, `history.redone`.

#### L789 · `saved:snapshots-and-offline-work` → Went back to the snapshot of {when, dateTime} / Work done offline / Edit / Se volvió a la instantánea del {when, dateTime} / Trabajo sin conexión / Edición

- Translator, high: A sentence that quotes a snapshot, whose own name may hold a formatted hour: two frozen texts, one in the other. «Edición del diseñador» says nothing; it is what is saved when the label is empty.
- **Answer.** Conceded: two frozen texts, one inside the other. The plan must save the time and the kind.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L790 · `saved:accepted-notices` → Kept this way: {notice} / Lo quieres así: {notice}

- Translator, high: The project itself is right: `accepted` is keyed by the id of the check or finding (accepted.ts). The history is not: «Lo quiero así: Apertura cerrada (Bold)» copies a translated title with a number or a master in it.
- **Answer.** Conceded: the history copies a translated title. The plan must save the id of the check.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L791 · `saved:edit-labels-of-the-dashboard` → {op, select, set {{parameter}: {from, number} to {to, number}} movePoints {Moved points of “{glyph}”} other {Edit}} / {op, select, set {{parameter}: de {from, number} a {to, number}} movePoints {Nodos de «{glyph}» movidos} other {Edición}}

- Translator, high: Every undo label is also the history message. They are infinitives, nouns or «n: mover puntos», with knob, option and skin names inside. Under the owner’s rule they turn into English, and then the undo button, which reads the same string, shows English in a Spanish interface: «Deshacer: Reset Width».
- **Answer.** Conceded: labels of undo end in the history. The plan must save the operation with its data; agents read it in English, people in their language.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L792 · `saved:creation-and-restore` → {op, select, start {Created from {start}} piece {Created from the piece “{piece}”} italic {Italic created from “{family}” (revision {rev})} other {Went back to revision {rev}}} / {op, select, start {Creada a partir de {start}} piece {Creada a partir de la pieza «{piece}»} italic {Cursiva creada a partir de «{family}» (revisión {rev})} other {Se volvió a la revisión {rev}}}

- Translator, high: Six messages in two languages today («Empieza en Neutra», “Created”, “Restore rev 4”). English for all does not solve «Empieza en {label}»: the label of a start is translated.
- **Answer.** Conceded: six messages in two languages. Same remedy: a code and its data.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L793 · `saved:titles-of-proposals` → {band, select, tabular {Spacing: tabular figures} proportional {Spacing: proportional figures} figures {Spacing: figures} lower {Spacing: lowercase, {shape}} other {Spacing: capitals, {shape}}} / {band, select, tabular {Espaciado: cifras tabulares} proportional {Espaciado: cifras proporcionales} figures {Espaciado: cifras} lower {Espaciado: minúsculas, {shape}} other {Espaciado: mayúsculas, {shape}}}

- Translator, high: The title is saved, shown on the card, inside three other messages (preview flag, toast, history) and becomes the history message on acceptance. English for all gives «Propuesta: Brief: use “Libros y prensa” → “Books”»: English words, Spanish data, raw keys.
- **Answer.** Conceded: the title of a proposal travels to four places. Titles made by the lab are saved as a code; those written by an agent stay as written, in English.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The wording was an example; the title is that of L776. Messages: `engine.spacing.group.title`.

#### L794 · `saved:rationales-of-the-spacing-tool` → {calibrated, select, yes {Each side moves toward the white its kind of letter has in professionally spaced fonts. One adjustment for all masters.} other {Each side moves toward the white of the control letters. One adjustment for all masters.}} / {calibrated, select, yes {Cada lado se acerca al blanco que tienen las letras de su forma (rectas, redondas, diagonales) en fuentes con espaciado profesional. Un solo valor para todos los másteres.} other {Cada lado se acerca al blanco de las letras de control. Un solo valor para todos los másteres.}}

- Translator, high: A paragraph of English notation is saved as the reason for a proposal, and the designer has to accept or reject on it.
- **Answer.** Conceded: nobody can decide on notation. The plan must save the numbers and say the reason in words.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.
- **Settled.** The wording was an example; the reason is that of L778. Messages: `engine.spacing.rationale`.

#### L795 · `saved:lineage-of-a-breeding-session` → Picked in generation {generation}: {steps, list}. {count, plural, one {# parameter} other {# parameters}} changed. / Elegida en la generación {generation}: {steps, list}. {count, plural, one {Cambió # parámetro} other {Cambiaron # parámetros}}.

- Translator, high: The reason of the proposal repeats the lineage as prose with translated levels («Media»), participles («activado») and labels of knobs. Two rows of this group are not saved sentences but notes on screen (breeding.ts:67, :92): keys of the interface.
- **Answer.** Conceded: the reason of a proposal is built from translated pieces. The plan must save the steps.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L796 · `saved:titles-of-checks` → Said from the check’s id each time / Se dice a partir del id de la comprobación cada vez

- Translator, high: The titles reach the history through «Lo quiero así: {title}» and are built with a count, a decimal and a master in the middle.
- **Answer.** Conceded: the title must come from the id of the check each time.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L797 · `saved:defaults-that-are-ids-or-legal-text` → {intent, select, texto {Text} titular {Display} other {Experimental}}; All rights reserved; Not set / {intent, select, texto {Texto} titular {Titulares} other {Experimental}}; Todos los derechos reservados; Sin definir

- Translator, medium: «texto» and «titular» are Spanish ids; “All rights reserved” and “NONE” are values that the review compares and the font file carries. As data they are fine; shown raw they are not.
- **Answer.** Conceded: ids are data and stay; the screen prints their labels.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L798 · `saved:text-placed-by-default-in-a-piece` → LETTERING · LIQUID LETTERS

- Translator, medium: «LETTERING · ESPECIE LÍQUIDA» is drawn in the designer’s image. In an English interface it would print Spanish, and once saved it is the designer’s text: it must not change with the interface.
- Use: One text in English for every interface language. The question is the owner's: see ruling 12. / Un solo texto, en inglés, en cualquier idioma de la interfaz. La pregunta es de la persona dueña del producto: ver la decisión 12.
- **Answer.** Which language this text takes depends on how the owner's rule applies to what the designer will sign. Settled by ruling 12 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 12. Basis: The translator’s reading of the source line; the terms decided in this log.
- Reason: As everything else the lab generates: the owner's rule names briefs and exported files explicitly, so an exception is the owner's to grant, not the audit's. What softens it without breaking the rule: offer the starting brief as a suggestion that the designer accepts or replaces, instead of saving it silently.
- Strongest argument against: The translator, in full. On the brief: "Uses, keywords, notes and descriptions are copied into the new project. English on disk gives a Spanish designer a brief in English that agents then quote back, beside keywords in Spanish that the bias of the variations reads by word. After creation this is the designer’s own text, not a text of the lab, so the owner’s rule should not reach it." On the caption: "«LETTERING · ESPECIE LÍQUIDA» is drawn in the designer’s image. In an English interface it would print Spanish, and once saved it is the designer’s text: it must not change with the interface."
- To overrule: "These two texts are the designer's own": the language of the interface at the moment of creation, once, for these two texts alone; saved projects do not change.
- **Question for the owner.** The rule is the owner's, and so is an exception to it.

#### L799 · `saved:starting-text-of-a-brief` → Uses: Books and press. Keywords: classical, calm.

- Translator, high: Uses, keywords, notes and descriptions are copied into the new project. English on disk gives a Spanish designer a brief in English that agents then quote back, beside keywords in Spanish that the bias of the variations reads by word. After creation this is the designer’s own text, not a text of the lab, so the owner’s rule should not reach it.
- Use: One text in English for every interface language. The question is the owner's: see ruling 12. / Un solo texto, en inglés, en cualquier idioma de la interfaz. La pregunta es de la persona dueña del producto: ver la decisión 12.
- **Answer.** The owner's rule makes it English and the brief is the designer's own field. Settled by ruling 12 (ties.md).
- **Decision: amended**, by the orchestrator, ruling 12. Basis: The translator’s reading of the source line; the terms decided in this log.
- Reason: As everything else the lab generates: the owner's rule names briefs and exported files explicitly, so an exception is the owner's to grant, not the audit's. What softens it without breaking the rule: offer the starting brief as a suggestion that the designer accepts or replaces, instead of saving it silently.
- Strongest argument against: The translator, in full. On the brief: "Uses, keywords, notes and descriptions are copied into the new project. English on disk gives a Spanish designer a brief in English that agents then quote back, beside keywords in Spanish that the bias of the variations reads by word. After creation this is the designer’s own text, not a text of the lab, so the owner’s rule should not reach it." On the caption: "«LETTERING · ESPECIE LÍQUIDA» is drawn in the designer’s image. In an English interface it would print Spanish, and once saved it is the designer’s text: it must not change with the interface."
- To overrule: "These two texts are the designer's own": the language of the interface at the moment of creation, once, for these two texts alone; saved projects do not change.
- **Question for the owner.** The rule is the owner's, and so is an exception to it.

#### L800 · `saved:strings-inside-exported-files` → name "Interlocking"; name 3 1 0xC0A "Encadenado" / name 3 1 0xC0A "Encadenado"; name "Interlocking"

- Translator, medium: They leave the lab, so the interface language is the wrong guide. The format says which language each string has: feature names accept one per language, and the specimen page needs its own.
- **Answer.** Conceded: these strings leave with the font, so the format decides: a name for each language where it allows one.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L801 · `extra:lint-merge-key` → Merge by { id, kind: flat | curve, edge: baseline | xHeight | capHeight }; the text is built afterwards from the code. / Fusionar por { id, kind, edge }; el texto se construye después a partir del código.

- Translator, high: Remarks on a drawing are merged by the first word of their Spanish text. It already loses remarks in Spanish, and loses more in English. For remarks without a contour the key is `id:first word`, and both flat-end remarks start with «El», so the second one disappears. In English “The flat end…” and “The curve…” would share “The”.
- **Answer.** Conceded: the first word of a Spanish sentence works as an identifier, and today it already loses remarks. The plan needs a code before any translation.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L802 · `extra:title-parsed-by-weight` → The check carries { id, master, data }. One message per id with {masters, list}: “Closed aperture ({masters, list})”. / La comprobación lleva { id, master, data }. Un mensaje por id con {masters, list}: «Apertura cerrada ({masters, list})».

- Translator, high: The list of checks is grouped by weight by looking for « (Bold)» at the end of the translated title. A language that puts the master first (Japanese, or a Spanish wording such as «En Bold, la apertura está cerrada») stops grouping, silently. One check already escapes because it says «en {master}» without brackets.
- **Answer.** Conceded: a list grouped by reading its own titles breaks with the first translation. The check must carry its master.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L803 · `extra:error-edited-by-text` → throw { code, data, half } / throw { code, data, half }

- Translator, high: An error is changed by replacing its opening words. Any edit of that sentence breaks the replacement without a failing test, and the designer no longer learns which half of the family is to blame.
- **Answer.** Conceded: an error is edited by looking for its first words. It must carry a code.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L804 · `extra:brief-bias-by-words` → Let the person or the agent choose traits from a list of ids (warm, geometric, compact…), shown translated; the free text stays for reading. / Que la persona o el agente elija rasgos de una lista de ids (cálida, geométrica, compacta…), mostrados en su lengua; el texto libre queda para leer.

- Translator, high: The variations are biased by regular expressions with Spanish and English words over the designer’s brief. A brief in German or Polish gets no bias and no notice of it; a Spanish synonym that is not in the list, neither. The behavior of a tool depends on the language somebody writes in.
- **Answer.** Conceded: the brief is read with words of two languages. It is behavior and not copy: the plan must replace it by a choice, or say its limit.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L805 · `extra:group-ids` → ids: proportions, stroke, shape, terminals, spacing, optical, ornament; label from the catalog; a table from the old lock ids to the new. / ids: proportions, stroke, shape, terminals, spacing, optical, ornament; el nombre sale del catálogo; una tabla de los ids antiguos a los nuevos.

- Translator, high: Group headings are identifiers in five files and in saved locks. P028, P029, P030, P031, P032 and P117 rename them; done as copy, the group empties or the lock is lost, with no error.
- **Answer.** Conceded, and it conditions P028 to P032 and P117: neutral ids first, with a table for old locks, and names after.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L806 · `extra:engine-grammar` → The engine returns { code, data }; the messages take {pair, list}, print “rn” and “hi”, and need no article, contraction or agreement. / El motor devuelve { code, data }; los mensajes reciben {pair, list}, imprimen «rn» e «hi» y no necesitan artículo, contracción ni concordancia.

- Translator, high: packages/engine holds Spanish grammar as functions: article by gender (nameOf), «y»/«e» (and), «de el» → «del» (replace), capital letter (sentence), and suffixes «n» and «s». None can be translated, and one is wrong now: the y/e test looks for a leading i and misses «hi», so «rn» y «hi» comes out where Spanish needs «e».
- **Answer.** Conceded: the engine must return data and leave grammar to the messages.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L807 · `extra:label-after-verb` → Reset: {parameter} · Go to: {mode} · {parameter}: out of range ({min, number} to {max, number}) / Restablecer: {parameter} · Ir a: {mode} · {parameter}: fuera de rango (de {min, number} a {max, number})

- Translator, medium: A translated label is put straight after a verb or a preposition in about twenty commands and saved labels: «Restablecer {label}», «Ir a {mode}», «Poner {skin}», «en {panel}», «{param} va de…». Spanish needs an article that depends on the label («el ancho», «las ascendentes»), plural labels break the verb («Ascendentes quedaría fuera»), and German or Polish need a case.
- **Answer.** Conceded: a label after a colon needs no article and no agreement.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L808 · `extra:lowercased-labels` → Whole sentences per case; labels printed as they are in the catalog. / Frases completas por caso; los nombres se imprimen como están en el catálogo.

- Translator, medium: Labels are lowercased in code to fit inside a sentence: «css», «altura de x», «padre a» for «Padre A». German nouns keep their capital, and an acronym or a letter name must never change.
- **Answer.** Conceded: lowercasing by code breaks acronyms and German. Labels are printed as written.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L809 · `extra:catalogue-nested-plural` → Add to the catalog: nested plural/select, {x, list}, {x, number|percent|date|time|relative|unit} and named elements &lt;b&gt;…&lt;/b&gt;, or use a library that has them. / Añadir al catálogo: plural y select anidados, {x, list}, {x, number|percent|date|time|relative|unit} y elementos con nombre &lt;b&gt;…&lt;/b&gt;, o usar una biblioteca que los tenga.

- Translator, high: The typed catalogue that the i18n study prefers does not take a plural inside a choice, lists, dates, units or elements inside a sentence. My rewritten messages need them: 17 with a plural beside or inside a choice, 64 with a list, 31 with elements, 39 with a formatted number, date or unit. Without them, the developer will glue again.
- **Answer.** Conceded as a requirement: the rewritten messages need it. Which library gives it is for the study on internationalization.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L810 · `extra:plural-categories` → {count, plural, one {…} few {…} many {…} other {…}}, with only other required. / {count, plural, one {…} few {…} many {…} other {…}}, con other como única obligatoria.

- Translator, medium: The prototype’s plural type knows one and other. Polish needs few and many, Arabic six forms, Japanese only other; Spanish itself has many in CLDR (1 000 000). Counts that choose a reason (Criadero.tsx:240-Criadero.tsx:241) are not plurals and must not use this type.
- **Answer.** Conceded: only the general form may be required.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L811 · `extra:placeholder-names` → {count}, {glyph}, {master}, {parameter}, {value}, {from}, {to}, {reason} / {count}, {glyph}, {master}, {parameter}, {value}, {from}, {to}, {reason}

- Translator, medium: 229 rows have a placeholder that no translator can read: {0}, {Math}, {toFixed}, {String}, {length2}, {z}. They come from the extraction, but a catalogue generated from it would keep them.
- **Answer.** Conceded: a translator must be able to read every placeholder.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L812 · `extra:one-word-two-roles` → Key by role (button, heading, state, option of a parameter), never by the text. / Clave por función (botón, título, estado, opción de un parámetro), nunca por el texto.

- Translator, medium: Among all the rows, 153 Spanish texts are written in more than one file. Some must be one key; others only look alike and need separate keys, because another language gives them different words. The cases I would separate are in «separate».
- **Answer.** Conceded: one key for each role and not for each text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L813 · `extra:abbreviations` → Own key for each short form, with its long form as accessible name: “L” / “Left sidebearing”. / Clave propia para cada forma corta, con la larga como nombre accesible: «Izq.» / «Espacio lateral izquierdo».

- Translator, medium: Abbreviations are written by hand and in several ways: «izq», «izq.», «Izq.», «margen izq.», «der», «Der.», «lsb», «rsb», «rev», «Nº», «asc/desc», «p. ej.», «G3», «#3». Each language abbreviates differently or not at all.
- **Answer.** Conceded: each short form has its long one as accessible name. The short ones are Left and Right / «Izq.» and «Der.» (P082).
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L814 · `extra:glued-punctuation` → {reason} is a whole sentence with its own stop, and stands beside, not inside. / {reason} es una frase completa con su punto, y va al lado, no dentro.

- Translator, medium: Full stops, colons, spaces and « · » are separate rows or are added by code after a variable: «{why}.», «{label}. ⌘Z», « Solo en…», «Desactualizado · ». A reason that already ends in a full stop gets two, and Japanese and Chinese use another stop.
- **Answer.** Conceded: punctuation belongs to the message.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L815 · `extra:shortcuts` → {shortcut}, printed by one formatter: ⇧⌘Z on a Mac, Ctrl+Shift+Z elsewhere. / {shortcut}, impreso por un solo formateador: ⇧⌘Z en Mac, Ctrl+Mayús+Z en los demás.

- Translator, medium: Shortcuts are written in two ways: {MOD} from the platform, and ⌘ typed in the text, which is wrong on Windows and Linux. Digits, «Espacio» and «⌫» are mixed with words.
- **Answer.** Conceded: ⌘ is false outside a Mac. One formatter prints every shortcut.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L816 · `extra:lang-of-foreign-text` → &lt;span lang="en"&gt;{message}&lt;/span&gt; / &lt;span lang="en"&gt;{message}&lt;/span&gt;

- Translator, medium: The document is lang="es" and holds English that nobody marks: OTS and Font Bakery messages, provider errors, saved messages, names of styles. A screen reader reads them with Spanish sounds.
- **Answer.** Conceded: a voice reads English with Spanish sounds. The plan must mark the language of what is not translated.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L817 · `extra:raw-english-to-people` → { code: "revision-conflict", data: { sent, current }, message: "There is a newer revision (5) than the one you sent (4)." } / La interfaz dice: «Hay una revisión más nueva ({current}) que la que envías ({sent}).», a partir del código.

- Translator, high: The interface shows the server’s `error` string as it comes. So a Spanish designer reads “rev conflict: you sent rev 4, current is 5”, “family: ✖ Too small…”, “glyph … is 9000, out of range”; and an agent reads «Tardó más de 60 s…», «Todavía no: …», «La propuesta ya no encaja…». Each side gets the other’s language.
- **Answer.** Conceded: the largest single fault found. The contract keeps its English text for agents and gains a code, and the interface says its own sentence.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L818 · `extra:missing-terms` → case; segment; gray (American spelling throughout, with license, center); sprout; amount of change: less, medium, more; set; notice; retouch; symmetry; growth / caja (mayúscula o minúscula); tramo; gris; brote; cantidad de cambio: poco, medio, mucho; camada; aviso; retoque; simetría; crecimiento

- Translator, medium: Words that my rewritten messages need and that have no glossary entry in both languages: case (caja), segment (tramo), gray/colour of text (gris), sprout and skeleton form (brote, esqueleto), level of change (menos, media, más), generation set (camada), notice, retouch (retoque), symmetry (simetría, espejo), growth (crecimiento), handle against knob (tirador, mando, perilla).
- **Answer.** Conceded: the words are needed. American spelling throughout; «gris» only in the detail of notices.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L819 · `locale:release.ts:163` → &lt;html lang="{typeface language}"&gt;; lang on each sample / &lt;html lang="{lengua de la tipografía}"&gt;; lang en cada muestra

- Translator, high: The specimen is lang="es" and holds two languages in one paragraph.
- **Answer.** Conceded: the specimen takes the first language of the typeface, and each sample marks its own.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L820 · `locale:index.html:2` → &lt;html lang="en"&gt;, set by the script that reads the preference / &lt;html lang="es"&gt;, puesto por el script que lee la preferencia

- Translator, medium: Fixed before any code runs.
- **Answer.** Conceded: the page must declare the language in use before anything is drawn.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L821 · `locale:AgentPanel.tsx:28` → {when, relativeTime}: 5 min ago; then {when, date}: Dec 24 / {when, relativeTime}: hace 5 min; después {when, date}: 24 dic

- Translator, medium: toLocaleDateString("es") after a hand-made «hace N h»; Math.round gives «hace 60 min» and «hace 24 h».
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L822 · `locale:Trash.tsx:135` → Deleted {when, dateTime} / Eliminada el {when, dateTime}

- Translator, medium: A formatted date is glued beside the name.
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L823 · `locale:judge.ts:201` → {when, dateTime} · one shared rule / {when, dateTime} · una sola regla

- Translator, medium: Day and hour shown only if it is not today; the rule differs from persistence.ts:64 (more than 12 hours).
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L824 · `locale:limits.ts:7` → {value, number} (1.35) / {value, number} (1,35)

- Translator, high: 1,35 here and 1.35 in the toast of store.ts:260 for the same limit of the same parameter.
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L825 · `locale:persistence.ts:64` → Some changes were never saved ({when, dateTime}). / Hay cambios que no llegaron a guardarse ({when, dateTime}).

- Translator, high: The result enters «Hay cambios de las {hour}», which only fits an hour after one o’clock: «de las 24 dic, 14:32», «de las 01:05».
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L826 · `locale:store.ts:203` → (first language of the typeface; if there is none, that of the interface) / (primera lengua de la tipografía; si no hay, la de la interfaz)

- Translator, medium: The language of the sample text defaults to Spanish for every typeface.
- **Answer.** Conceded: Spanish is assumed for whoever speaks another language. It is behavior: the plan must take the first language from that of the interface, let it be edited, and leave saved typefaces alone.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L827 · `locale:store.ts:312` → { kind: "auto", at } → Snapshot, {at, time} / { kind: "auto", at } → Instantánea de las {at, time}

- Translator, high: The hour is saved inside the label of the snapshot.
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L828 · `locale:Release.tsx:32` → {when, dateTime} / {when, dateTime}

- Translator, medium: Only the hour: a release of yesterday reads as one of today.
- **Answer.** Conceded: dates and times are written by hand, each in its way. One rule for all, printed by the locale; what is saved is the moment, never its text.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L829 · `locale:project.ts:91` → languages: [language of the interface], editable / languages: [lengua de la interfaz], editable

- Translator, medium: A new typeface is born with Spanish as its language, whatever the person speaks; it decides the coverage checks and the sample texts.
- **Answer.** Conceded: Spanish is assumed for whoever speaks another language. It is behavior: the plan must take the first language from that of the interface, let it be edited, and leave saved typefaces alone.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L830 · `locale:styles/deco/presets.ts:93` → languages: [language of the interface], editable / languages: [lengua de la interfaz], editable

- Translator, medium: A new typeface is born with Spanish as its language, whatever the person speaks; it decides the coverage checks and the sample texts.
- **Answer.** Conceded: Spanish is assumed for whoever speaks another language. It is behavior: the plan must take the first language from that of the interface, let it be edited, and leave saved typefaces alone.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L831 · `locale:styles/fractura/presets.ts:45` → languages: [language of the interface], editable / languages: [lengua de la interfaz], editable

- Translator, medium: A new typeface is born with Spanish as its language, whatever the person speaks; it decides the coverage checks and the sample texts.
- **Answer.** Conceded: Spanish is assumed for whoever speaks another language. It is behavior: the plan must take the first language from that of the interface, let it be edited, and leave saved typefaces alone.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L832 · `locale:styles/organic/presets.ts:69` → languages: [language of the interface], editable / languages: [lengua de la interfaz], editable

- Translator, medium: A new typeface is born with Spanish as its language, whatever the person speaks; it decides the coverage checks and the sample texts.
- **Answer.** Conceded: Spanish is assumed for whoever speaks another language. It is behavior: the plan must take the first language from that of the interface, let it be edited, and leave saved typefaces alone.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L833 · `format:decimals` → {value, number} → 1.35 / {value, number} → 1,35

- Translator, high: toFixed() prints a decimal point in Spanish: sliders, line height, blend, limits, ratios and angles of the checks and of the remarks, summary of a proposal, saved undo labels.
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L834 · `format:percent` → {ratio, percent} → 40% / {ratio, percent} → 40 %

- Translator, medium: «40%» in Tools.tsx, Variations.tsx and checks.ts, «±12 %» in breeding.ts, «{n} %» in solve.ts: with and without space. Intl gives a no-break space in Spanish and none in English.
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L835 · `format:units` → {bytes, kilobyte} → 12.3 kB; {size} px; {seconds, second} → 5 sec / {bytes, kilobyte} → 12,3 kB; {size} px; {seconds, second} → 5 s

- Translator, medium: KB for 1024 bytes, computed twice on screen with different rounding and twice for agents. px, em, ms, s and u are typed after the number.
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L836 · `format:lists` → {names, list} → Light, Regular, and Bold / {names, list} → Light, Regular y Bold

- Translator, high: Lists joined with « y », «, y », «, » and «; » in six places; only one of them turns «y» into «e», and it has a hole. Intl.ListFormat("es") does it («Light e Italic») and adds the serial comma in English, but only over bare names: «rn» y «hi» comes out wrong if the quotes are already on. Format first and quote each element with formatToParts (run in bun: «rn» e «hi»).
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L837 · `format:cut-lists` → {shown, list} and {count} more / {shown, list} y {count} más

- Translator, medium: A long list ends in «…», « … (+3)», « … (+3 letras)» or «y 3 más», according to the file.
- **Answer.** Conceded: numbers, units and lists are written by hand, with two results for one value on the same screen. The locale prints them.
- **Decision: recorded for the plan**. Basis: The translator’s reading of the source line; owner’s rule that saved data does not change.

#### L838 · `format:coordinates` → x 120, y 45 / x 120, y 45

- Translator, medium: «120,45» is a pair of coordinates in English and one decimal number in Spanish.
- **Answer.** Conceded: in Spanish «120,45» is one number.
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.

#### L839 · `extra:length` → Short form for the place, long form for the hint, as two keys. / Forma corta para el sitio y larga para la ayuda, en dos claves.

- Translator, medium: 67 terms and proposals are more than 40 % longer in one language. The places at risk are the tab bar, the four grades over the canvas, the row of lock buttons, the labels of sliders and «Izq.» / «Der.».
- **Answer.** Conceded: a short form for the place and a long one for the hint. The decided labels were kept short where the space is (P002, P082).
- **Decision: amended**. Basis: The translator’s reading of the source line; the terms decided in this log.


### Low objections, by pattern

#### L840 · `low: hints of parameters` · (each with its own wording)

- 36 objections on 36 targets, listed with their wording in `review-log.json`. By reviewer: Type designer (Spanish) 17, Type designer (English) 19.
- **Answer.** Conceded as wording of the hint: it says what the number does and which way it goes. The labels are those decided above.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
- **Settled.** Two wordings listed here were wrong. Hand-cut is the name of that setting of the skin, and the slant of the liquid letters is not in degrees, so its hint says what it does.

#### L841 · `low: plain words` · (each with its own wording)

- 24 objections on 24 targets, listed with their wording in `review-log.json`. By reviewer: First-time user 24.
- **Answer.** Conceded where the plainer words say the same; a trade term stays when the glossary keeps it, explained in the hint.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
- **Settled.** Three wordings listed here gave way to the ones used elsewhere: the unsafe SVG (as in L844), the variants left out, and the typeface that is being exported (L410). The sentence about counters stood beside the wrong row; it is engine.judge.leftOut.counters.

#### L842 · `low: habits of other editors` · (each with its own wording)

- 24 objections on 24 targets, listed with their wording in `review-log.json`. By reviewer: User of another editor 24.
- **Answer.** Noted: the names of other editors become search aliases of the command palette. The labels do not change for a habit of one program.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
- **Settled.** The name of the card and of the command is that of names.md, without the names of the tools: OTS and Font Bakery stay in the description and as search aliases.

#### L843 · `low: wording of a message` · (each with its own wording)

- 8 objections on 8 targets, listed with their wording in `review-log.json`. By reviewer: Translator 8.
- **Answer.** Conceded as wording: the reviewer's text is taken once it has passed through the decided vocabulary; no term changes.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.

#### L844 · `low: plural and pieces` · (each with its own wording)

- 20 objections on 20 targets, listed with their wording in `review-log.json`. By reviewer: Translator 20.
- **Answer.** Conceded: small cases of the same faults as above (sentences in pieces, plurals and agreement by hand). They are repaired with the same rule, one whole message with named placeholders.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
- **Settled.** The tooltip of the mode tabs goes, as it repeats the name in view, and Forms of “{char}” says the position of the letter.

#### L845 · `low: data and format` · (no wording: behavior or note)

- 11 objections on 11 targets, listed with their wording in `review-log.json`. By reviewer: Translator 11.
- **Answer.** Conceded: ids before translation, and numbers, dates and lists printed by the locale, as in the entries of higher severity.
- **Decision: recorded for the plan**. Basis: Severity low; the wording of each stands beside its objection.

#### L846 · `low: accessible names` · (each with its own wording)

- 141 objections on 141 targets, listed with their wording in `review-log.json`. By reviewer: Accessibility 141.
- **Answer.** Conceded as details: each control gets a name with its visible words and its object, and the rest of the tooltip becomes its description. No visible term changes.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
- **Settled.** “Sets of whole typefaces”, since a generation is one round and a family can be two typefaces; the skin on the canvas is worded in L665. The arrow of a skin says the value it goes back to.

#### L847 · `low: loss and undo` · (each with its own wording)

- 4 objections on 4 targets, listed with their wording in `review-log.json`. By reviewer: Destructive actions 4.
- **Answer.** Conceded: the message says what is lost and whether it can be undone, as in the entries of higher severity.
- **Decision: amended**. Basis: Severity low; the wording of each stands beside its objection.
