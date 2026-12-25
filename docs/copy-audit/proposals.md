# Proposals

178 proposals, each with its outcome: 38 accepted, 105 amended, 15 replaced, 2 withdrawn, 18 recorded for the plan. What applies is the first line under each title (final wording) and the final place where there is one; the draft and its reasons follow, so that one can see what changed. The same content, with every item covered and its flags, is in `proposals.json`; the objections one by one are in `review-log.md`.

- **Outcomes.** *Accepted*: as drafted. *Amended*: the change stands with other words, another place or another reach. *Replaced*: another change takes its place. *Withdrawn*: nothing changes. *Recorded for the plan*: true, but it needs code or a product decision; its wording, if any, is ready.
- **Rulings.** Twelve questions were ties; their rulings are in [review/ties.md](review/ties.md).
- Types: 67 `rename`, 38 `term`, 20 `merge`, 20 `behaviour-note`, 17 `move`, 16 `split`. `term`: a name that is given or kept. `behaviour-note`: a defect that is not copy.
- In brackets, the findings of the map (F01 to F28) and the glossary terms that support each.
- **Contested** marks a proposal whose name or place had a live rival when it was drafted.
- Several labels in one line are separated by a semicolon; each one's item is in `names.md`. Words in braces are placeholders, the same in both languages.
- Ids in saved projects do not change; only what people read.

Changes that must go together:

- Parameters / Parámetros (P027) applies when kerning (P050) and font info (P051) leave the panel.
- Kerning and overall spacing need the side panel of Spacing & kerning (P050, P091, P093).
- The group Ritmo disappears only when slant is in Shape and overall spacing in Spacing & kerning (P031, P032, P091).
- A saved lock covers the parameters of its group: moving parameters between groups needs those locks widened (P029, P030, P046).
- Tester / Pruebas (P004) and the sheets / hojas (P092, P103) change on the same day, or «prueba» names both.
- Glyphs / Glifos (P003), Glyph editor / Editor de glifo (P002) and Glyph list / Lista de glifos (P010) are one change.

## Top bar, modes and navigation

### P001. Mode «Ritmo»

`rename` · **contested**

**Amended.** English: Spacing & kerning. Spanish: Espaciado y kerning.

- **Answer to the objections:** Conceded. Bare «Espaciado» would name the mode, a group, a slider and a proof sheet, and it hides half of what the mode does; the English already names both halves. [L001]
- **Today:** «Ritmo» (`mode.rhythm`, `apps/web/src/lib/store.ts:14`); «Espaciado y kerning. Tab cambia de objetivo, flechas ajustan.» (`mode.rhythm.canvas`, `apps/web/src/modes/Rhythm.tsx:147`)
- **The draft proposed:** English: Spacing & Kerning. Spanish: Espaciado.
- **Why:** Every editor read names this work after spacing and kerning; no source uses rhythm for a tool, and the canvas already exposes itself as «Espaciado y kerning». [F03, spacing-mode]
- **Instead:** «Espaciado y kerning» in Spanish: The form of BirdFont and the exact partner of the English; avoids a third bare «Espaciado». Keep «Ritmo»: A real trade word for the result; short.
- **Strongest objection:** Bare «Espaciado» would name the mode, the parameter and the tester sheet at once, and hides that pairs are kerned here.
- **Confidence:** high against «Ritmo»; medium on the Spanish wording

### P002. Mode «Glifo» (editor)

`rename` · **contested**

**Accepted, ruling 3.** English: Glyph editor. Spanish: Editor de glifo.

- **Short form:** English: Editor. Spanish: Editor.
- **Answer to the objections:** The two neighbours must differ and that holds. With ruling 3 the grid is Glyphs / «Glifos», so the editor takes its full name in both languages, and bare «Editor» is only its short form where the tab is narrow. "Draw" / «Dibujar» would be false for the parametric letters that are only adjusted here, and "Glyph" / «Glifo» brings back the one-letter difference (F10). [L002]
- **Today:** «Glifo» (`mode.glyph`, `apps/web/src/lib/store.ts:13`); «Glifos» (`mode.glyphs`, `apps/web/src/lib/store.ts:12`)
- **The draft proposed:** English: Glyph editor. Spanish: Editor de glifo.
- **Why:** «Glifos» and «Glifo» are neighbours one letter apart (F10); no tool read relies on singular against plural. [F10, glyph-editor]
- **Instead:** «Editor» / Editor: The short form in both studies; does not say of what. «Dibujo»: Not studied.
- **Strongest objection:** Longest tab of the bar; neither Spanish source uses «Editor de glifo», the pair is the study's own.
- **Confidence:** high that the pair must differ; medium on the words

### P003. Mode «Glifos» (overview)

`term` · **contested**

**Amended, ruling 3.** English: Glyphs. Spanish: Glifos.

- **Answer to the objections:** "Font overview" is dropped by everyone who tested it against the glossary: Font is the compiled file here. What remained open was whether the two languages must be literal partners. Settled by ruling 3 (ties.md). [L003]
- **Today:** «Glifos» (`mode.glyphs`, `apps/web/src/lib/store.ts:12`)
- **The draft proposed:** English: Font overview. Spanish: Glifos.
- **Why:** English forbids "Glyphs" beside "Glyph"; Spanish keeps the word because the neighbour changes. [F10, glyph-overview]
- **Instead:** Overview + «Vista general»: No Spanish source for it. Glyphs / «Glifos» in both: Enough once the editor is renamed; "Glyphs" is also a competing editor.
- **Strongest objection:** The two languages stop being partners, and the left column would keep the same Spanish name.
- **Confidence:** medium

### P004. Mode «Tester»

`rename` · **contested**

**Amended, ruling 4.** English: Tester. Spanish: Pruebas.

- **Answer to the objections:** «Probador» does mean fitting room first. It also has two sources and leaves «prueba» free for each sheet inside the mode; «Pruebas» is the better trade word but would name the mode and its sheets. Settled by ruling 4 (ties.md). [L004]
- **Today:** «Tester» (`mode.tester`, `apps/web/src/lib/store.ts:11`)
- **The draft proposed:** English: Tester. Spanish: Probador.
- **Why:** The first tab is an English word in a Spanish interface; «probador de fuentes» has two sources. [F16, tester]
- **Instead:** Keep «Tester»: Known from foundry sites; transparent only to those who use them. «Prueba»: Also a proof or a trial font.
- **Strongest objection:** A «probador» is first a fitting room; the two sources are small and neither is a Spanish-language foundry.
- **Confidence:** medium

### P005. Mode «Release»

`rename` · **contested**

**Amended.** English: Export. Spanish: Exportar.

- **Noun:** English: the export. Spanish: la exportación.
- **Hint:** English: Makes the font files and replaces the previous ones. Spanish: Crea los archivos de fuente y reemplaza los anteriores.
- **Answer to the objections:** The verb stands. Two objections are right: Spanish needs a noun for the result, and the previous files are deleted before the new ones are built (release.ts:208), so the button's hint must say "Replaces the previous files" / «Reemplaza los archivos anteriores». "Check & export" is refused: the checks have their own card and two verbs make a longer tab than any other. [L005]
- **Today:** «Release» (`mode.release`, `apps/web/src/lib/store.ts:16`)
- **The draft proposed:** English: Export. Spanish: Exportar.
- **Why:** Nothing is published: the mode checks and writes files. Both studies recommend the verb of the editors; none uses "release" as the command. [F16, export]
- **Instead:** «Publicación» / Release: Promises what the product does not do. «Generar» / Generate: RoboFont and FontForge; suggests AI today.
- **Strongest objection:** The mode also holds the review, so Export undersells it; agents keep build_release, a second name for one thing.
- **Confidence:** high

### P006. Mode «Variaciones»

`rename` · **contested**

**Amended.** English: Explore. Spanish: Explorar.

- **Answer to the objections:** The missing Spanish is supplied and four reviewers give the same word. "Variations" / «Variaciones» is refused because it names the axis sliders in FontLab and the technology in OpenType. A verb among nouns is no fault: Export is one too. The dangerous part, that applying changes the design, belongs on the Apply button, not in the tab. [L006]
- **Today:** «Variaciones» (`mode.variations`, `apps/web/src/lib/store.ts:15`)
- **The draft proposed:** English: Explore. Spanish: open.
- **Why:** "Variations" means the axis sliders in FontLab and the technology in OpenType. [F11, explore-mode]
- **Instead:** Keep «Variaciones»: The Spanish study did not challenge it. One name with the Criadero: Then the mode needs no name of its own.
- **Strongest objection:** Weak precedent for Explore as a mode name, and no Spanish proposal at all.
- **Confidence:** high on the English collision; low on the label

### P007. Workspace «Composición»

`rename` · **contested**

**Amended, ruling 2.** English: Lettering. Spanish: Lettering.

- **Subtitle:** English: logos and titles drawn as one piece. Spanish: rotulación: logotipos y títulos.
- **Answer to the objections:** «Composición» falls: in the trade it is typesetting. Between «Lettering» and the owner's «Rotulación» the evidence leans to the first and did not settle it. Settled by ruling 2 (ties.md). [L007]
- **Today:** «Composición» (`topbar.workspace.piece`, `apps/web/src/components/TopBar.tsx:213`); «Composición» (`mode.lettering`, `apps/web/src/lib/store.ts:17`); «Componer con esta fuente» (`modebar.compose`, `apps/web/src/components/Chrome.tsx:142`); «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`)
- **The draft proposed:** English: Lettering. Spanish: Lettering.
- **Why:** One activity has three names on screen (F05), and «composición» is typesetting in the trade. [F05, lettering]
- **Instead:** «Rotulación»: Sensible for the owner and equated by three authors in Spain; signs in Mexico, Colombia and the dictionary. Keep «Composición»: Cátedra González does define lettering as a composition.
- **Strongest objection:** An English word enters a Spanish interface that is being cleaned of English words.
- **Confidence:** high in the studies; the owner's preference is open

### P008. «Interpolada» where no instance matches

`rename` · **contested**

**Replaced, ruling 5.** English: Unnamed. Spanish: Sin nombre.

- **Answer to the objections:** Both proposed words fail a test: named instances are interpolated too, and «Entre instancias» is false beyond the last one. "Unnamed" is true at every position. The type designer in Spanish defends today's «Interpolada». Settled by ruling 5 (ties.md). [L008]
- **Today:** «Instancia» (`topbar.axis.instance`, `apps/web/src/components/TopBar.tsx:160`)
- **The draft proposed:** English: Interpolated. Spanish: Entre instancias.
- **Why:** Says where you are instead of how it was calculated (Spanish 65). [axis-position, instance]
- **Instead:** Keep «Interpolada»: The English study finds it enough.
- **Strongest objection:** «Entre instancias» is untrue beyond the last instance.
- **Confidence:** low

### P009. «rev {N}»

`rename` · **contested**

**Replaced.** English: Saved. Spanish: Guardado.

- **Hint:** English: Revision {revision}. Spanish: Revisión {revision}.
- **Answer to the objections:** Conceded. «Versión» is already the metadata field written into the font, and a number in the bar promises a way back that no screen offers: api.restore exists in the client and nothing in the interface calls it. The bar says the state only; the save counter keeps one noun, revision / revisión, in hints and history. [L009]
- **Today:** «Guardado · rev {N} / Cambios sin guardar» (`statusbar.saved`, `apps/web/src/components/Chrome.tsx:60`); «Volver a lo último guardado» (`banner.back`, `apps/web/src/components/Chrome.tsx:43`); «{nombre} · rev {N} / sin guardar / guardando…» (`panel.lt.state`, `apps/web/src/components/LetteringInspector.tsx:36`)
- **The draft proposed:** English: Saved · Revision {N}. Spanish: Guardado · versión {N}.
- **Why:** «rev» is an abbreviation; the studies choose opposite words for the saved state. [F12, revision]
- **Instead:** «revisión {N}»: Keeps «Versión» for the font field. Show no number: No screen can open a revision from it.
- **Strongest objection:** «Versión» is already a metadata field of the font.
- **Confidence:** low

### P010. Left column «Glifos»

`rename`

**Amended.** English: Glyph list; Letters of the piece. Spanish: Lista de glifos; Letras de la pieza.

- **Answer to the objections:** The column needs two names because it holds two things. The button that shows it must take the name of what is inside and expose whether it is open. "Characters" is refused: the column also lists alternates and ligatures, which are not characters. [L010]
- **Today:** «Glifos» (`rail`, `apps/web/src/components/GlyphRail.tsx:111`); «Mostrar u ocultar la columna izquierda» (`topbar.left`, `apps/web/src/components/TopBar.tsx:205`); «Ocultar panel de glifos / Mostrar panel de glifos» (`command.left`, `apps/web/src/components/CommandPalette.tsx:67`)
- **The draft proposed:** English: Glyph list. Spanish: Lista de glifos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The column repeats the name of the mode; its button, tooltip and palette entry use three names, and the palette says «glifos» also when the column holds the letters of a piece. [F10, glyph-overview]
- **Instead:** Keep «Glifos» and rename only the button: Leaves F10 half solved.
- **Strongest objection:** Neither study names the column; one more label to learn.
- **Confidence:** low

### P011. Switch «Espacio de trabajo»

`term`

**Accepted.** English: Workspace. Spanish: Espacio de trabajo.

- **Answer to the objections:** It is only an accessible name, so its length and FontLab's other use of "workspace" do no harm; it must not be printed on screen. [L011]
- **Today:** «Espacio de trabajo» (`topbar.workspace`, `apps/web/src/components/TopBar.tsx:211`)
- **The draft proposed:** English: Workspace. Spanish: Espacio de trabajo. (The english wording is proposed here, not taken from the study.)
- **Why:** The group switches between the typeface and its pieces; no flag, only its options change. [typeface]
- **Instead:** No visible name, as today: It is an accessible name only.
- **Strongest objection:** None known.
- **Confidence:** low

### P012. Workspace «Tipografía»

`term`

**Accepted.** English: Typeface. Spanish: Tipografía.

- **Answer to the objections:** The ambiguity with the discipline is real and disappears beside its neighbour once Lettering carries a subtitle (P007). [L012]
- **Today:** «Tipografía» (`topbar.workspace.type`, `apps/web/src/components/TopBar.tsx:212`)
- **The draft proposed:** English: Typeface. Spanish: Tipografía.
- **Why:** Both studies name the design so and set it against Lettering. [typeface]
- **Instead:** «Fuente» / Font: The file, not the design.
- **Strongest objection:** In general Spanish «tipografía» is also the discipline.
- **Confidence:** high

### P013. «Proyecto», «tipografía», «familia», «fuente» for the thing being designed

`merge`

**Amended.** English: Typeface; Family; Font. Spanish: Tipografía; Familia; Fuente.

- **Use:** English: Typeface: the design. Family: the line in the menu, upright and italic together. Font: the file. Spanish: Tipografía: el diseño. Familia: la línea del menú, redonda y cursiva juntas. Fuente: el archivo.
- **Answer to the objections:** The three-way split stands. The objection about italics is right: one family with an upright and an italic must not be counted as two typefaces, so its halves are called upright and italic. Merging the three nouns into "font" would lose the difference between the design and the file, which this product lives on. [L013]
- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`); «Familia» (`group.meta.family`, `apps/web/src/components/Inspector.tsx:249`); «Nombre de la tipografía» (`dialog.fitness.name`, `apps/web/src/components/FitnessPanel.tsx:57`)
- **The draft proposed:** English: Typeface (the design); Family (the set); Font (the file). Spanish: tipografía; familia; fuente.
- **Why:** Four words for one object in the menu, the metadata and the piece bar; both studies divide them the same way. [typeface, font, family]
- **Instead:** Keep «proyecto» for the container: Honest about the folder, but no other text uses it that way.
- **Strongest objection:** With an upright and an italic, one family is two typefaces: the field «Familia» still names the project.
- **Confidence:** high

### P014. Mode bar «Modos del lienzo»

`term`

**Accepted.** English: Modes. Spanish: Modos.

- **Answer to the objections:** No reviewer objected. [L014]
- **Today:** «Modos del lienzo» (`modebar`, `apps/web/src/components/Chrome.tsx:132`); «1–7 modos · ⌘K comandos · …» (`statusbar.hints`, `apps/web/src/components/Chrome.tsx:73`)
- **The draft proposed:** English: Modes. Spanish: Modos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** An accessible name only. The status bar announces «1–7 modos» over six tabs; the seventh is the workspace switch. [F28, canvas]
- **Instead:** «1–6 modos · 7 lettering»: Keeps the digits as they are.
- **Strongest objection:** The number 7 stays a mode in code.
- **Confidence:** medium

### P015. Top bar, status bar and save banner (no visible names)

`term`

**Replaced.** No wording of its own.

- **Use:** English: No names for the header and the footer; the save text is a status region; the failure banner is an alert. Spanish: La cabecera y el pie van sin nombre; el texto de guardado es una región de estado; el aviso de fallo es una alerta.
- **Answer to the objections:** Conceded. The landmarks already have roles; «Estado» and «Guardado» would promise something false or never announced. [L015]
- **Today:** «[top bar, no visible name]» (`topbar`, `apps/web/src/components/TopBar.tsx:203`); «[status bar, no visible name]» (`statusbar`, `apps/web/src/components/Chrome.tsx:60`); «[save and connection banner, no visible name]» (`banner`, `apps/web/src/components/Chrome.tsx:11`)
- **The draft proposed:** English: (accessible names) Main bar; Status; Saving. Spanish: (nombres accesibles) Barra principal; Estado; Guardado. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three regions without a name for assistive technology; none is needed on screen.
- **Instead:** Leave unnamed: Landmarks are then announced by role only.
- **Strongest objection:** Own wording, not studied.
- **Confidence:** low

### P016. Axis label «Weight (wght)»

`rename`

**Amended.** English: {axis}, {value}. Spanish: {axis}, {value}.

- **Hint:** English: Axis {tag}. Spanish: Eje {tag}.
- **Example:** English: Weight, 400, Regular. Spanish: Peso, 400, Regular.
- **Answer to the objections:** The number is the value of the control and not part of its name; put in the name it would be read twice and announced at every step. The name and the number still sit side by side on screen, formatted by locale. [L016]
- **Today:** «{Weight (wght)}» (`topbar.axis`, `apps/web/src/components/TopBar.tsx:76`); «{axis.name} ({axis.tag})» (`topbar.axis.slider`, `apps/web/src/components/TopBar.tsx:126`); «Valor {tag}» (`topbar.axis.value`, `apps/web/src/components/TopBar.tsx:149`); «Peso» (`mode.tester.weight`, `apps/web/src/modes/Tester.tsx:297`)
- **The draft proposed:** English: Weight 400. Spanish: Peso 400.
- **Why:** The same position is «Weight (wght)», «Peso» and «Valor wght»; both studies label the control with the axis name and leave the tag to the hint. The tester must show the name of the axis it drives, not always «Peso». [F01, F16, weight, axis-position, design-axis]
- **Instead:** Axis name from the font, translated when registered: Covers Width and Slant; custom axes (Stencil, Grow, Roof) have no studied translation. Show the tag: Exact for engineers.
- **Strongest objection:** The names come from the font data and go into exported files: translate the display, never the stored name.
- **Confidence:** high

### P017. Five controls for one position

`merge`

**Amended.** No wording of its own.

- **Use:** English: One position to look at (axis and instance, the same in the top bar and in Tester) and one picker of the master to edit. Spanish: Una sola posición para ver (eje e instancia, la misma en la barra superior y en «Pruebas») y un selector del máster que editas.
- **Final place:** Top bar and Tester (the position); Parameters panel (the master to edit).
- **Answer to the objections:** The merge went one step too far. Seeing a position and choosing what to edit are two things in every editor, and moving weight beside the text is the commonest test, so the tester keeps its slider, linked. [L017]
- **Today:** «Instancia» (`topbar.axis.instance`, `apps/web/src/components/TopBar.tsx:160`); «Peso» (`mode.tester.weight`, `apps/web/src/modes/Tester.tsx:297`)
- **The draft proposed:** English: One axis control; the others removed or linked. Spanish: Un solo control de eje. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Instance select, axis, tester slider, master buttons and letter strip all move the same position; the tester slider repeats the bar above it. [axis-position, instance]
- **Instead:** Keep the tester slider: It is where the eye is when testing text.
- **Strongest objection:** Removing the nearest control slows the most frequent test.
- **Confidence:** medium

### P018. Compile state «Fuente real · KB · ms»

`rename`

**Amended.** English: Font compiled; Font out of date; Compiling the font…; Couldn't compile the font; Font not compiled; Live preview only. Spanish: Fuente compilada; Fuente desactualizada; Compilando la fuente…; No se pudo compilar la fuente; Fuente sin compilar; Solo vista en vivo.

- **Answer to the objections:** All six states get words, each with its noun so that it makes sense alone. "Preview matches the font file" is friendlier but false while the letters shown come from the live preview. The result must reach a status region that exists before its text. [L018]
- **Today:** «Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local» (`topbar.compile`, `apps/web/src/components/TopBar.tsx:184`); «Compilar fuente real ahora» (`command.compile`, `apps/web/src/components/CommandPalette.tsx:71`)
- **The draft proposed:** English: Compiled / Out of date / Compiling…. Spanish: Fuente compilada / Desactualizada / Compilando….
- **Why:** The state exposes the machinery (F14) and reuses the name of a tester choice; the only way to act on «Desactualizada» is hidden in the palette. [F14, F25, compiled-font]
- **Instead:** Show it only when something is wrong: Fewer readings; hides a useful certainty.
- **Strongest objection:** Kilobytes and milliseconds move to a hint; whoever watches them loses a glance.
- **Confidence:** medium

### P019. A visible way to the shortcuts

`move`

**Accepted.** English: Keyboard shortcuts. Spanish: Atajos de teclado.

- **Final place:** A button in the status bar or the project menu; a title and a close button in the dialog.
- **Answer to the objections:** The wording stands. That the dialog never takes focus and is not modal is a defect: the plan must give it focus on opening, a close button and focus back on closing. [L019]
- **Today:** «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «Atajos de teclado» (`command.help`, `apps/web/src/components/CommandPalette.tsx:69`)
- **The draft proposed:** English: Keyboard shortcuts. Spanish: Atajos de teclado. Place: A button in the status bar or in the project menu, and a title and close button in the dialog. (The english wording is proposed here, not taken from the study.)
- **Why:** The sheet opens only with «?» or the palette, and has no title or close button on screen. [F25, F28]
- **Instead:** Leave it to the palette: Expert tools often do.
- **Strongest objection:** One more button in a full bar.
- **Confidence:** medium

### P020. Copy link of the tester only in the palette

`move`

**Amended.** English: Copy link to this view. Spanish: Copiar enlace a esta vista.

- **Final place:** Tester bar.
- **Answer to the objections:** Conceded: in the palette, among other commands, "Copy link" does not say to what. «Prueba» is kept for proof sheets, so the object is the view. [L020]
- **Today:** «Copiar enlace del estado del tester» (`command.share`, `apps/web/src/components/CommandPalette.tsx:70`)
- **The draft proposed:** English: Copy link. Spanish: Copiar enlace. Place: Tester bar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** An action of one mode that the mode does not show. [F25, tester]
- **Instead:** Leave in the palette: Rarely used.
- **Strongest objection:** Crowds the tester bar.
- **Confidence:** medium

### P021. Keys and digits change meaning by mode

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** The plan must stop a stray digit or letter from changing mode while a tool or the canvas is in use, and let single-key shortcuts be turned off. Until then the sheet of shortcuts must say that they act anywhere outside a text field. [L021]
- **Today:** «1 – 7» (`shortcut.modes`, `apps/web/src/App.tsx:50`); «R I B ↵ C» (`shortcut.variations`, `apps/web/src/modes/Variations.tsx:87`); «Rectángulo» (`mode.glyph.tool.rect`, `apps/web/src/lib/drawing.ts:17`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** R and B are tools in the editor and actions in Variations; digits change mode or choose a child. [F25]
- **Instead:** Accept it as modal: Common in editors with tools.
- **Strongest objection:** Moving keys breaks habits.
- **Confidence:** medium

### P022. The project menu ignores Escape

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Confirmed by two reviewers. The plan must close the menu with Escape, move through it with the arrows or stop announcing it as a menu, and return focus to its button. [L022]
- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Only a mouse press outside closes it, and it covers the tool bar. [F28]
- **Strongest objection:** None known.
- **Confidence:** high

### P023. Project menu (carries the family name)

`term`

**Accepted.** English: {family}. Spanish: {family}.

- **Accessible name:** English: {family}, switch typeface. Spanish: {family}, cambiar de tipografía.
- **Answer to the objections:** The visible label stands; the accessible name adds what the button does and still begins with the visible text. [L023]
- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`)
- **The draft proposed:** English: {family name}. Spanish: {nombre de la familia}.
- **Why:** The button shows the open typeface; its tooltip should say typeface, not project. [F28, typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P024. The same project actions in three places

`merge`

**Accepted.** No wording of its own.

- **Use:** English: One entry for each action. Spanish: Una entrada por acción.
- **Final place:** The menu; the row keeps its icon.
- **Answer to the objections:** The only remark concerns the ellipsis, which both languages use before a dialog. [L024]
- **Today:** «Eliminar «{familia}»…» (`menu.project.rowdelete`, `apps/web/src/components/TopBar.tsx:49`); «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» (`menu.project.pair`, `apps/web/src/components/TopBar.tsx:56`)
- **The draft proposed:** English: One entry each in the menu; the row keeps the icon. Spanish: Una entrada por acción. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Delete is in the row, below the list and in the palette; the italic action is in the menu, the export card and the palette.
- **Instead:** Keep the repeats: Each is where someone may look; severity low.
- **Strongest objection:** Removing an entry somebody uses.
- **Confidence:** low

### P025. Command palette

`term`

**Amended.** English: Command palette; Commands, glyphs, modes… Spanish: Paleta de comandos; Comandos, glifos, modos…

- **Use:** English: First the dialog, then the button, seen and heard. Spanish: Primero el diálogo, después el botón, igual a la vista y al oído.
- **Answer to the objections:** The dialog's name stands. The button that opens it has a name without any of its visible words, so speaking what one reads does nothing. [L025]
- **Today:** «Paleta de comandos» (`dialog.palette`, `apps/web/src/components/CommandPalette.tsx:120`)
- **The draft proposed:** English: Command palette. Spanish: Paleta de comandos. (The english wording is proposed here, not taken from the study.)
- **Why:** No flag; not covered by the studies.
- **Strongest objection:** None known.
- **Confidence:** low

### P026. Keyboard shortcuts sheet and group

`term`

**Accepted.** English: Keyboard shortcuts. Spanish: Atajos de teclado.

- **Answer to the objections:** No reviewer objected. [L026]
- **Today:** «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «[keyboard shortcuts, no panel of their own]» (`shortcuts`, `apps/web/src/App.tsx:32`)
- **The draft proposed:** English: Keyboard shortcuts. Spanish: Atajos de teclado. (The english wording is proposed here, not taken from the study.)
- **Why:** No objection to the name; its wording follows the other renames («adoptar», «Lettering»).
- **Strongest objection:** None known.
- **Confidence:** medium

## Parameters panel (today «ADN»)

### P027. Panel «ADN»

`rename` · **contested**

**Amended, ruling 1.** English: Parameters. Spanish: Parámetros.

- **Subtitle:** English: the DNA of your typeface: every letter changes at once. Spanish: el ADN de tu tipografía: cambian todas las letras a la vez.
- **Final place:** Top of the side panel, with its subtitle in view; kerning and font info have left it.
- **Answer to the objections:** Nobody defends DNA as the only name; several miss what it says, that these traits belong to the whole family. The plain name is true only once kerning and font info leave the panel (P050, P051). Settled by ruling 1 (ties.md). [L027]
- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`)
- **The draft proposed:** English: Parameters. Spanish: Parámetros.
- **Why:** Parametric tools call this place parameters; no source in either language uses DNA for controls. The other names for the same things on screen are perillas, parámetro, ajuste and rasgo. [F09, parameters-panel]
- **Instead:** «ADN» as subtitle or section name: «Parámetros: el ADN de tu tipografía»: The Spanish study calls it defensible. Keep «ADN» / DNA: 6 Spanish sources use the metaphor for shared family traits, against 3 for «parámetros»; the owner likes it.
- **Strongest objection:** Loses the most distinctive word of the interface; and the panel also holds skins, kerning and metadata, which are not parameters.
- **Confidence:** medium

### P028. Group «Color»

`rename` · **contested**

**Replaced, ruling 6.** English: Thickness & contrast. Spanish: Grosor y contraste.

- **Answer to the objections:** Conceded that "Stroke" / «Trazo» is worse than «Color»: it is a tool and has no source as a heading. What was open is Weight against Thickness. Settled by ruling 6 (ties.md). [L028]
- **Today:** «Color» (`group.color`, `apps/web/src/components/Inspector.tsx:13`)
- **The draft proposed:** English: Stroke. Spanish: Trazo.
- **Why:** «Color» reads as ink, and real colours exist in the piece inspector; the group holds thickness, contrast and stress. [F09, stroke-group]
- **Instead:** Weight & contrast / «Peso y contraste»: Fallback of both studies; reuses Weight against their own rule. Keep «Color»: A true trade term for the resulting grey.
- **Strongest objection:** «Trazo» is already a tool, a grade and a stroke (F15): it only works if those move first. No source heads a group so.
- **Confidence:** medium against the old name; low on the new

### P029. Group «Remates»

`rename` · **contested**

**Amended.** English: Serifs & terminals. Spanish: Serifas y terminales.

- **Answer to the objections:** The serif choice governs whether the terminal cut acts at all, so it leads. «Remates» and «Terminaciones» are shorter, but the first means serif to half the trade. The heading becomes accurate only with P030, and the group's stored id must stay: it is a lock id. [L029]
- **Today:** «Remates» (`group.remates`, `apps/web/src/components/Inspector.tsx:13`); «Terminal» (`group.remates.knob.terminal`, `packages/engine/src/params.ts:91`)
- **The draft proposed:** English: Terminals & serifs. Spanish: Terminales y serifas.
- **Why:** «Remate» means the serif for some sources and the bare end for others; the group holds both. [F09, terminals-serifs-group, terminal, serif]
- **Instead:** «Terminaciones»: Shorter; Glyphs home and Ares. Keep «Remates»: Short and Spanish.
- **Strongest objection:** Untrue while cuts, stencil and webs stay inside (see the split); three words where there was one.
- **Confidence:** medium

### P030. What is neither terminal nor serif leaves «Remates»

`split` · **contested**

**Amended.** English: Cut width; Stencil; Ornament. Spanish: Ancho del corte; Esténcil; Ornamento.

- **Use:** English: Cut width and Stencil go to Shape. Ornament is a new group: whips, engraved lines, branches, webs, drips, hooks. Spanish: «Ancho del corte» y «Esténcil» pasan a Forma. Ornamento es un grupo nuevo: látigos, líneas grabadas, ramas, telarañas, goteo, ganchos.
- **Final place:** Shape, and a new group Ornament.
- **Answer to the objections:** The open place is closed with the split that two reviewers give. A group called Construction would repeat the parameter Construction, and Growth would repeat the parameter Growth. Moving a knob changes what a saved lock on its group covers, so the plan must migrate or widen old locks. [L030]
- **Today:** «Corte fino» (`group.remates.knob.cutWidth`, `packages/engine/src/params.ts:97`); «Esténcil» (`group.remates.knob.stencil`, `packages/engine/src/params.ts:98`); «Nido» (`group.remates.knob.web`, `packages/engine/src/params.ts:104`); «Telarañas» (`group.remates.knob.webs`, `packages/engine/src/params.ts:108`); and 3 more in the JSON
- **The draft proposed:** English: (open) a group for construction and ornament. Spanish: (por decidir) un grupo de construcción y ornamento. Place: Shape group, or a new group. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Cuts and stencil open the body, webs fill counters. The English study leaves this unresolved. [F09, terminals-serifs-group]
- **Instead:** Cuts and stencil to Shape, webs beside Growth: The places the map points to; no new group. One group per library: Follows what each library shows.
- **Strongest objection:** Neither study names the new group; variations and Criadero locks use the same groups, so locking would change with the move.
- **Confidence:** medium on the split; low on the destination

### P031. «Inclinación» out of «Ritmo»

`move` · **contested**

**Accepted.** English: Slant. Spanish: Inclinación.

- **Final place:** Shape.
- **Answer to the objections:** Placing it with the vertical metrics copies one editor's master settings, where it is a number and not a trait. Under the heading Proportions, heights and width, a lean would be as odd as under spacing. [L031]
- **Today:** «Inclinación» (`group.ritmo.knob.slant`, `packages/engine/src/params.ts:110`)
- **The draft proposed:** English: Slant. Spanish: Inclinación. Place: Shape (Forma).
- **Why:** Slant is a trait of the shape; no editor consulted puts it with spacing. [F09, slant]
- **Instead:** Proportions, with the vertical measures: Editors keep the italic angle with the metrics of the master. Stay, with the group renamed: Then the group mixes two subjects.
- **Strongest objection:** The old group is left with one parameter; the lock groups of the Criadero change too.
- **Confidence:** high on leaving; medium on the destination

### P032. Group «Ritmo» (slant and spacing)

`rename` · **contested**

**Replaced.** No wording of its own.

- **Use:** English: The group disappears. Spanish: El grupo desaparece.
- **Final place:** Its slant goes to Shape (P031) and its overall spacing to Spacing & kerning (P091).
- **Answer to the objections:** Conceded: a heading over a single row of the same name says nothing, and the row leaves anyway. The stored group id stays for old locks. [L032]
- **Today:** «Ritmo» (`group.ritmo`, `apps/web/src/components/Inspector.tsx:13`); «Ritmo» (`group.lt.liquida.rhythm`, `packages/lettering/src/liquid/style.ts:52`)
- **The draft proposed:** English: Spacing. Spanish: Espaciado.
- **Why:** Once slant leaves, only the spacing multiplier remains; «Ritmo» also names the mode and a parameter of the liquid species. [F03, F09, spacing, spacing-mode]
- **Instead:** Dissolve the group and show the parameter in the spacing mode: Follows F03. Keep «Ritmo» here and rename the mode: One use less, still unclear.
- **Strongest objection:** A group and its only parameter with one name.
- **Confidence:** medium

### P033. «Peso (asta)»

`rename` · **contested**

**Amended.** English: Stem thickness. Spanish: Grosor del asta.

- **Answer to the objections:** The change is right and the draft's note was wrong: the compound is attested, with the article. The other two fields it covered are not stems: in the Echo skin, Ring thickness / «Grosor del anillo»; for the chosen points, Thickness at these points / «Grosor en estos nodos». [L033]
- **Today:** «Peso (asta)» (`group.color.knob.weight`, `packages/engine/src/params.ts:83`); «Grosor» (`group.piel.eco.grosor`, `packages/lettering/src/skins/eco.ts:13`); «Grosor ×» (`mode.glyph.points.width`, `apps/web/src/modes/glyph/Tools.tsx:39`)
- **The draft proposed:** English: Stem thickness. Spanish: Grosor de asta.
- **Why:** Four meanings of «Peso», two on screen together with different numbers (F01); both studies keep weight for the axis. [F01, stem-thickness, weight]
- **Instead:** Stem width / «Ancho del asta»: Commoner in Glyphs and FontLab; clashes with Width / «Ancho». «Peso (asta)»: Current; the bracket already tries to separate them.
- **Strongest objection:** The compound «grosor de asta» is in no quoted source: only «asta» and «grosor» apart. Designers look for weight first.
- **Confidence:** high against the old name; low on the Spanish compound

### P034. «Overshoot»

`rename` · **contested**

**Amended.** English: Overshoot. Spanish: Rebasamiento.

- **Hint:** English: How far round letters go past the flat ones, so that they look the same height. Spanish: Cuánto sobresalen las redondas para que parezcan igual de altas (overshoot).
- **Answer to the objections:** The word stands and the hint carries the English that schools teach. [L034]
- **Today:** «Overshoot» (`group.forma.knob.overshoot`, `packages/engine/src/params.ts:88`)
- **The draft proposed:** English: Overshoot. Spanish: Rebasamiento.
- **Why:** An English label among Spanish ones; the Spanish word can be understood at sight. The hint must stop saying «compensación óptica», the name of its neighbour. [F16, overshoot]
- **Instead:** Keep «Overshoot»: Words of Type, HT Letterspacer, UOC, and UPV's own word. «Rebase»: Shorter; Words of Type, Isopixel.
- **Strongest objection:** Trades a word the trade says for one with a single clean source (Glyphs).
- **Confidence:** low on the Spanish label

### P035. «Adelgazamiento en uniones»

`rename` · **contested**

**Amended.** English: Join thickness. Spanish: Grosor en las uniones.

- **Hint:** English: 1 = no thinning; lower = lighter joins. Spanish: 1 = sin adelgazar; menos = unión más clara.
- **Answer to the objections:** The label stands; the objection that the number stays a riddle is met by the hint. A percentage would be clearer still but changes the display of the value: recorded. [L035]
- **Today:** «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`)
- **The draft proposed:** English: Join thickness. Spanish: Grosor en las uniones.
- **Why:** The number is the stroke that is kept: raising «adelgazamiento» thickens the join (F07). [F07, join-thickness]
- **Instead:** Invert the scale and keep Join thinning / «Adelgazamiento»: The trade's verb; alters the meaning of saved values. Joint thickness: Monotype and FontCreator say joint.
- **Strongest objection:** No source for the label in either language.
- **Confidence:** high that they disagree; medium on the words

### P036. «Compensación de curvas»

`rename` · **contested**

**Withdrawn: the draft's change is not made.** English: Curve compensation. Spanish: Compensación de curvas.

- **Hint:** English: How much thicker curves are than straight stems. Spanish: Cuánto más gruesas son las curvas que las astas rectas.
- **Answer to the objections:** Withdrawn. The name that the draft forbids is the heading of exactly this subject in the FontLab manual, and "Curve thickness 1.06" would read as a measure beside "Stem thickness 88". The real fault was the hint of Overshoot, which repeated this name; P034 repairs it. [L036]
- **Today:** «Compensación de curvas» (`group.forma.knob.roundComp`, `packages/engine/src/params.ts:90`)
- **The draft proposed:** English: Curve thickness. Spanish: open.
- **Why:** Compensation of what is only in the hint, and it repeats the hint of Overshoot. [curve-thickness]
- **Instead:** Keep «Compensación de curvas»: No Spanish study entry against it.
- **Strongest objection:** No source for the English name; no Spanish proposal.
- **Confidence:** medium

### P037. Group «Piel»

`term` · **contested**

**Amended, ruling 7.** English: Skin. Spanish: Piel.

- **Line in view:** English: an effect over every letter; your drawing does not change. Spanish: un efecto sobre todas las letras; tu dibujo no cambia.
- **Answer to the objections:** English is settled. In Spanish «piel» is a product name with no trade use and jars with «Hueso»; «tratamiento» is exact and dull. Settled by ruling 7 (ties.md). [L037]
- **Today:** «Piel» (`group.piel`, `apps/web/src/components/SkinSection.tsx:70`)
- **The draft proposed:** English: Skin. Spanish: Piel.
- **Why:** Product name; FontLab's Skin Filter is the one precedent. [skin, finish]
- **Instead:** «Tratamiento»: Fallback of the Spanish study. One word with «Acabado»: The map sees one idea; both studies say a skin changes the outline and a finish the surface.
- **Strongest objection:** In Spanish a newcomer reads skin or leather; «Hueso» as a «piel» is a contradiction in terms.
- **Confidence:** medium in English; low in Spanish

### P038. «Automático por clases»

`rename` · **contested**

**Amended, ruling 8.** English: Automatic kerning: On, Off. Spanish: Kerning automático: Sí, No.

- **Hint:** English: Similar letters share a value, by kerning class; it changes the exported font. Spanish: Las letras parecidas comparten valor, por clases de kerning; cambia la fuente exportada.
- **Answer to the objections:** The label is settled: it must name the switch, and class or group belongs in the hint. Which of the two words was a tie. The two buttons must become one switch with this name. Settled by ruling 8 (ties.md). [L038]
- **Today:** «Automático por clases: Sí / No» (`group.kerning.auto`, `apps/web/src/components/Inspector.tsx:232`)
- **The draft proposed:** English: Automatic, by class. Spanish: Automático por grupos. (The english wording is proposed here, not taken from the study.)
- **Why:** The studies choose class in English and «grupo» in Spanish; the two buttons are exposed only as «Sí» and «No» (F24). [F24, kerning-class]
- **Instead:** Keep «clases»: Same word as the product's documentation and as English.
- **Strongest objection:** «Grupo» also names the parameter groups; evidence is tied in both languages.
- **Confidence:** medium

### P039. «Vendor ID»

`rename` · **contested**

**Amended.** English: Vendor ID. Spanish: Código de la fundición (Vendor ID).

- **Answer to the objections:** Conceded by five reviewers in the same words: the English field name must stay in view because every document and tool prints it. [L039]
- **Today:** «Vendor ID» (`group.meta.vendor`, `apps/web/src/components/Inspector.tsx:249`)
- **The draft proposed:** English: Vendor ID. Spanish: Código de fundición. (The english wording is proposed here, not taken from the study.)
- **Why:** English label with no hint among Spanish ones. [F16, vendor-id]
- **Instead:** Keep «Vendor ID»: The name in the format; the registration forms are in English.
- **Strongest objection:** No primary source for the Spanish name; whoever knows the field will not recognise it without the hint.
- **Confidence:** low

### P040. Metadata field «Versión»

`term` · **contested**

**Accepted.** English: Version. Spanish: Versión.

- **Answer to the objections:** With P009 the word belongs to this field alone, so «Versión de la fuente» is not needed. [L040]
- **Today:** «Versión» (`group.meta.version`, `apps/web/src/components/Inspector.tsx:249`)
- **The draft proposed:** English: Version. Spanish: Versión. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** OpenType calls the field so; the clash is with the saved state and with «Otra versión». [F12, revision]
- **Instead:** «Versión de la fuente»: Needed if the saved state becomes «versión».
- **Strongest objection:** Depends on the decision about revision.
- **Confidence:** medium

### P041. «Slab» and «Romana» as serifs

`rename` · **contested**

**Amended, ruling 9.** English: None; Slab; Bracketed. Spanish: Sin serifa; Egipcia; Con curva.

- **Hint:** English: Bracketed: a curve joins the serif to the stem. Its size is set below; at 0 there is no curve, as in a Didone. Spanish: Con curva: una curva (apófige) une la serifa al asta. Su tamaño se ajusta debajo; a 0 no hay curva, como en una didona.
- **Answer to the objections:** Both names fail somewhere: "Bracketed" at the bracket's own zero, which the Didona start uses, and "Roman" / «Romana» by naming the upright, a genre and a start. Settled by ruling 9 (ties.md). [L041]
- **Today:** «Serifas» (`group.remates.knob.serif`, `packages/engine/src/params.ts:93`)
- **The draft proposed:** English: None, Slab, Bracketed. Spanish: Sin serifa, Egipcia, Romana.
- **Why:** «Slab» here is «Egipcia» in the gallery; «Romana» is also a genre and, in Spanish, the upright. [F16, F22, serif-kinds]
- **Instead:** «Curva» instead of «Romana»: The study's own fallback.
- **Strongest objection:** No source uses «romana» for a serif shape.
- **Confidence:** medium

### P042. «Redonda» and «Redondo» besides the upright

`rename` · **contested**

**Amended.** English: Rounded sans; Round. Spanish: Redondeada; Redondo.

- **Use:** English: First the starting point, then the option of Terminal. Spanish: Primero el punto de partida, después la opción de «Terminal».
- **Answer to the objections:** The missing Spanish is supplied so that «Redonda» is left to the upright alone. «Redondo» is masculine because the option describes «el terminal». [L042]
- **Today:** «Redonda / Cursiva» (`menu.project.half`, `apps/web/src/components/TopBar.tsx:48`); «Terminal» (`group.remates.knob.terminal`, `packages/engine/src/params.ts:91`); «Redonda» (`dialog.starts.redonda`, `packages/lettering/src/starts.ts:39`)
- **The draft proposed:** English: Rounded (start); Round (terminal). Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** The upright has the better claim to the word (Spanish 64); the study asks to rename the other two and gives no names. [F22, upright, terminal]
- **Instead:** Leave the terminal option: masculine and in a list of ends: Low severity.
- **Strongest objection:** No Spanish proposal; the start id stays.
- **Confidence:** high on the clash; low on the names

### P043. «No aplica a esta biblioteca»

`rename` · **contested**

**Amended.** English: Has no effect on the letters of this typeface. Spanish: No cambia las letras de esta tipografía.

- **Answer to the objections:** The Spanish is supplied. The sentence must be the description of the disabled slider, and name the parameter when it appears alone in a toast. [L043]
- **Today:** «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`); «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`)
- **The draft proposed:** English: This parameter has no effect on this typeface's letters. Spanish: open.
- **Why:** Library / «biblioteca» means saved resources; the English study rewrites the refusal without the noun. [F26, library]
- **Instead:** With «sistema»: The Spanish term; one source, low.
- **Strongest objection:** Hides the reason from whoever knows the library.
- **Confidence:** medium

### P044. «Perillas», «ajustes», «parámetro», «rasgo» for one thing

`merge`

**Accepted.** English: Parameter; Adjustment (one letter). Spanish: Parámetro; ajuste (una letra).

- **Answer to the objections:** No reviewer objected. [L044]
- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Perillas» (`mode.glyph.grade.perillas`, `apps/web/src/lib/drawing.ts:139`); «Añadir ajuste de parámetro…» (`group.glyph.addparam`, `apps/web/src/components/Inspector.tsx:186`)
- **The draft proposed:** English: Parameter; Adjustment (one letter). Spanish: parámetro; ajuste (una letra).
- **Why:** Both studies choose one word for the value and another for what one letter adds; «perilla» is a control in much of Latin America and first a small beard in Spain. [parameter, adjustment]
- **Instead:** Keep «perillas» in friendly copy: Warm, regional.
- **Strongest objection:** «Con parámetros» is colder; the agents' documentation still says knobs.
- **Confidence:** high

### P045. Inverting the join scale is not copy

`behaviour-note`

**Accepted.** No wording of its own.

- **Use:** English: Same names in every place; the hints change with the typeface. Spanish: Los mismos nombres en todas partes; las ayudas cambian con la tipografía.
- **Answer to the objections:** The note stands: the stored value does not change; if the scale is ever turned round, only its display may be. [L045]
- **Today:** «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** If the scale were turned round, every saved joinThin would mean its opposite unless only the display is inverted. [F07, join-thickness]
- **Instead:** Invert only what is shown: Saved value untouched; agents and people would then see different numbers.
- **Strongest objection:** Old projects drawn differently. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P046. Optical corrections apart from shape

`move`

**Amended.** English: Optical corrections. Spanish: Correcciones ópticas.

- **Final place:** A group of its own, after Shape.
- **Answer to the objections:** Three reviewers supply the same Spanish. A new group needs a new lock id, and saved locks on Shape must keep covering these parameters. [L046]
- **Today:** «Forma» (`group.forma`, `apps/web/src/components/Inspector.tsx:13`); «Overshoot» (`group.forma.knob.overshoot`, `packages/engine/src/params.ts:88`); «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`); «Compensación de curvas» (`group.forma.knob.roundComp`, `packages/engine/src/params.ts:90`)
- **The draft proposed:** English: Optical corrections. Spanish: open. Place: A group of its own, after Shape.
- **Why:** Overshoot, joins and curve thickness correct what the eye sees; squareness and aperture decide a shape. Metaflop has a group with this name. [F09, overshoot, join-thickness, curve-thickness]
- **Instead:** Leave in Shape, at the end: No sixth heading.
- **Strongest objection:** One more group; the Spanish study names no such heading, and uses «compensación óptica» only as the family of corrections.
- **Confidence:** medium

### P047. Group «Proporciones»

`term`

**Accepted.** English: Proportions. Spanish: Proporciones.

- **Answer to the objections:** Metrics is what Glyphs heads vertical values with, but this group also holds width. [L047]
- **Today:** «Proporciones» (`group.proporciones`, `apps/web/src/components/Inspector.tsx:13`)
- **The draft proposed:** English: Proportions. Spanish: Proporciones.
- **Why:** Says what it holds: heights and width. [proportions-group]
- **Strongest objection:** None known.
- **Confidence:** high in English; medium in Spanish (no entry)

### P048. Group «Forma»

`term`

**Accepted.** English: Shape. Spanish: Forma.

- **Answer to the objections:** The word is broad, and becomes less so once optical corrections and ornament have their own groups. For one letter the word is «formas», always with the letter. [L048]
- **Today:** «Forma» (`group.forma`, `apps/web/src/components/Inspector.tsx:13`)
- **The draft proposed:** English: Shape. Spanish: Forma. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** Holds squareness, aperture and structure; Metaflop has a group "Shape".
- **Instead:** «Curvas»: Excludes construction.
- **Strongest objection:** Vague: every group is about shape.
- **Confidence:** low

### P049. Group «Kerning»

`term`

**Amended.** English: Kerning. Spanish: Kerning.

- **Hint:** English: The gap between two given letters. Spanish: El espacio entre dos letras concretas.
- **Answer to the objections:** The loanword stands; a newcomer needs it explained once, in the hint. [L049]
- **Today:** «Kerning» (`group.kerning`, `apps/web/src/components/Inspector.tsx:230`)
- **The draft proposed:** English: Kerning. Spanish: Kerning.
- **Why:** The usual loanword; «interletraje» means kerning for some and tracking for others. [kerning]
- **Instead:** «Acoplamiento»: In the books, and on the Glyphs home page beside kerning.
- **Strongest objection:** Flagged as English on a Spanish screen; the Spanish count is 7 against 6 after the citation check.
- **Confidence:** medium

### P050. Kerning settings to the mode that kerns

`move`

**Accepted.** English: Kerning. Spanish: Kerning.

- **Final place:** The side panel of Spacing & kerning, with the list of manual pairs.
- **Answer to the objections:** No reviewer objected. [L050]
- **Today:** «Kerning» (`group.kerning`, `apps/web/src/components/Inspector.tsx:230`); «Borrar {N} pares manuales» (`group.kerning.clear`, `apps/web/src/components/Inspector.tsx:241`)
- **The draft proposed:** English: Kerning. Spanish: Kerning. Place: The side panel of the spacing mode, with a list of manual pairs.
- **Why:** The settings are closed under the parameters in all six modes, and the mode that kerns has no sign of them; pairs can be erased all at once but nowhere listed. [F03, F19, kerning, kerning-pair]
- **Instead:** Leave in the panel and open it in that mode: Cheaper.
- **Strongest objection:** Automatic kerning is a family decision and would be out of reach elsewhere.
- **Confidence:** medium

### P051. Metadata out of the parameters panel

`move`

**Replaced.** English: Font info. Spanish: Información de la fuente.

- **Final place:** A place of its own, opened from the typeface menu; each pending line in Export links to its field.
- **Answer to the objections:** Out of the parameters, yes; into Export, no. The three editors keep these fields in Font Info, and the family name is typed on the first day. Export reads the data and links to it. [L051]
- **Today:** «Familia y metadatos» (`group.meta`, `apps/web/src/components/Inspector.tsx:276`)
- **The draft proposed:** English: Family and metadata. Spanish: Familia y metadatos. Place: The export mode, beside the review. (The english wording is proposed here, not taken from the study.)
- **Why:** Export lists licence, vendor code and author as pending, and the fields are in the last closed group of another panel (F13). Metadata is not a parameter. [F13, F19]
- **Instead:** Link each pending line to its field: No move; solves the search. A window of the font: As editors do with Font Info.
- **Strongest objection:** Out of sight while designing; the switch of intended use would move with it.
- **Confidence:** high on the problem; medium on the place

### P052. Name of the group «Familia y metadatos»

`term`

**Replaced.** English: Font info. Spanish: Información de la fuente.

- **Answer to the objections:** The tools do agree on a name, contrary to what the proposal said, and the data goes into the file, so "font" obeys the glossary. [L052]
- **Today:** «Familia y metadatos» (`group.meta`, `apps/web/src/components/Inspector.tsx:276`)
- **The draft proposed:** English: Family and metadata. Spanish: Familia y metadatos. (The english wording is proposed here, not taken from the study.)
- **Why:** Describes its content; neither study proposes a name. [family]
- **Instead:** Font info: What Glyphs calls it.
- **Strongest objection:** None known.
- **Confidence:** low

### P053. «Para qué es» for two fields: the switch

`split`

**Amended.** English: Intended use: Text, Display, Experimental. Spanish: Uso previsto: Texto, Titulares, Experimental.

- **Answer to the objections:** The split stands and «Uso» alone falls. The newcomer's «¿Para qué es?» is kept for the free text (P170): the same question over both fields is the fault being repaired (F06). [L053]
- **Today:** «Para qué es: Texto / Titulares / Experimental» (`group.meta.intent`, `apps/web/src/components/Inspector.tsx:265`); «experimental» (`group.any.experimental`, `apps/web/src/components/ParamRow.tsx:53`)
- **The draft proposed:** English: Intended use: Text, Display, Experimental. Spanish: Uso: Texto, Titulares, Experimental.
- **Why:** The same words name a switch that changes the checks and a free text for agents (F06); the gallery sorts by the same values in other words. [F06, intended-use]
- **Instead:** «¿Para qué es?» as the question above the switch: The Spanish study accepts it.
- **Strongest objection:** «Uso» alone is thin; «experimental» still marks a value zone too.
- **Confidence:** high

### P054. The switch of intended use near what it changes

`move`

**Amended.** English: Intended use. Spanish: Uso previsto.

- **Final place:** In Font info, beside the brief, and when a typeface is created; Export only shows it, with a link.
- **Answer to the objections:** Conceded: text or display is the first decision of a typeface, and a switch beside the checks invites silencing them. What it changes still needs to be seen in Export, so it is shown there. [L054]
- **Today:** «Para qué es: Texto / Titulares / Experimental» (`group.meta.intent`, `apps/web/src/components/Inspector.tsx:265`)
- **The draft proposed:** English: Intended use. Spanish: Uso. Place: Beside the checks, in the export mode.
- **Why:** It decides what the checks demand from inside a closed group of another panel. [F06, F13, intended-use]
- **Instead:** Stay with the metadata, wherever they go: One move instead of two.
- **Strongest objection:** It is a decision of the brief, taken long before exporting.
- **Confidence:** medium

### P055. Metadata field «Diseño»

`rename`

**Amended.** English: Designer. Spanish: Autoría.

- **Answer to the objections:** Three reviewers supply a Spanish that takes a person or a studio and no gender. The pending line reads «Autoría: falta». [L055]
- **Today:** «Diseño» (`group.meta.designer`, `apps/web/src/components/Inspector.tsx:249`)
- **The draft proposed:** English: Designer. Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** It asks for a person and the review says «sin autor».
- **Instead:** «Autor»: The word the review uses.
- **Strongest objection:** None known.
- **Confidence:** medium

### P056. «Restablecer» for the saved value

`rename`

**Replaced.** English: {parameter}: back to {value}, as when you opened it. Spanish: {parameter}: volver a {value}, como al abrirla.

- **Answer to the objections:** The premise was false. The value restored is the one the typeface had on opening: the baseline is set only when a project is opened, so after a save the button undoes saved work. The copy must say what it does today; whether it should return to the saved value is a product decision for the plan. [L056]
- **Today:** «Restablecer {perilla}» (`group.any.reset`, `apps/web/src/components/ParamRow.tsx:74`); «Quitar la piel» (`group.piel.off`, `apps/web/src/components/SkinSection.tsx:60`); «Restablecer vuelve al valor guardado. La franja rayada es zona experimental.» (`panel.dna.footer`, `apps/web/src/components/Inspector.tsx:335`)
- **The draft proposed:** English: Revert to saved. Spanish: Volver a lo guardado.
- **Why:** One verb returns to the saved value here and to a default in skins and pieces; it also appears only on hover. [F12, revert-to-saved]
- **Instead:** «Volver a lo guardado: 88» in the hint: Exact, long.
- **Strongest objection:** A longer label for an icon button.
- **Confidence:** high

### P057. «Restablecer» where there is a default

`term`

**Amended.** English: Reset to default. Spanish: Restablecer.

- **Use:** English: Skins and pieces only. Spanish: Solo en pieles y piezas.
- **Answer to the objections:** Right where a default exists. In the parameter rows it must not survive, because there it means the opening value (P056). [L057]
- **Today:** «Restablecer {perilla}» (`group.any.reset`, `apps/web/src/components/ParamRow.tsx:74`)
- **The draft proposed:** English: Reset to default. Spanish: Restablecer.
- **Why:** Both studies keep the verb for the default value. [F12, reset-to-default]
- **Strongest objection:** People who learnt it as «saved» in this product.
- **Confidence:** high

### P058. The change marker enters the name of the slider

`behaviour-note`

**Recorded for the plan.** English: Changed since you opened it (it was {value}). Spanish: Cambiado desde que la abriste (era {value}).

- **Final place:** The description of the slider.
- **Answer to the objections:** Two corrections. The reviewer did not hear the marker in the slider's name in Chrome, and the code shows an empty titled element inside the label, so tools may compute it either way: the premise is not established. And the sentence is false: it compares with the opening state, not the last save. The plan must expose this text as a description. Not tried here with a screen reader. [L058]
- **Today:** «Modificado respecto a la última versión guardada» (`group.any.modified`, `apps/web/src/components/ParamRow.tsx:51`); «Nudos» (`group.lt.estilo.swell`, `packages/lettering/src/schema.ts:96`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Every changed parameter is announced as «Modificado respecto a la última versión guardada …» (F23). [F23]
- **Instead:** Expose it as a description: Keeps the information.
- **Strongest objection:** None known.
- **Confidence:** high

### P059. Master picker

`rename`

**Amended.** English: Master to edit. Spanish: Máster que editas.

- **Line in view:** English: Your changes apply to {master}. Spanish: Tus cambios se aplican a {master}.
- **Answer to the objections:** The trade word stays. The newcomer's risk is real, that Light and Bold are believed changed too, and is met by a visible sentence. "Being edited" adds nothing to "to edit", since the picker changes on a click. [L059]
- **Today:** «Master a editar: {Light} {Regular} {Bold} Todos» (`panel.dna.target`, `apps/web/src/components/Inspector.tsx:320`); «Editando el master {Regular} en wght 400.» (`panel.dna.note`, `apps/web/src/components/Inspector.tsx:309`); «Modificado respecto a la última versión guardada» (`group.any.modified`, `apps/web/src/components/ParamRow.tsx:51`); «{n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters.» (`mode.rhythm.readout`, `apps/web/src/modes/Rhythm.tsx:184`)
- **The draft proposed:** English: Master to edit. Spanish: Máster que editas. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** «Master», «peso maestro» and «pesos» name one thing; a master may differ in another axis than weight. [F01, F16, master]
- **Instead:** «Maestro»: TypeType, FontForge; none of the Glyphs tutorials. Source: RoboFont, Fontra; "source" already means where the letters of a piece come from.
- **Strongest objection:** Instances keep the same names (Light, Regular, Bold), so the confusion is not only in the word.
- **Confidence:** high on the noun

### P060. «Todos» adds the same amount, not the same value

`behaviour-note`

**Accepted.** English: All. Spanish: Todos.

- **Hint:** English: Adds the same amount to every master. Spanish: Suma lo mismo en cada máster.
- **Final place:** In view, under the picker.
- **Answer to the objections:** Both remarks ask for what the note says. "Delta" goes. [L060]
- **Today:** «Master a editar: {Light} {Regular} {Bold} Todos» (`panel.dna.target`, `apps/web/src/components/Inspector.tsx:320`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Only the tooltip says that the change is a delta on every master. [master]
- **Instead:** Say it in the note under the picker: Copy only.
- **Strongest objection:** None known.
- **Confidence:** high

### P061. Vertical measures named twice

`merge`

**Amended.** English: x-height; Cap height; Ascender; Descender; Baseline. Spanish: Altura de x; Altura de mayúsculas; Ascendentes; Descendentes; Línea base.

- **Hint:** English: Descender: negative; a lower number reaches further down. Spanish: Descendentes: en negativo; con un número menor bajan más.
- **Answer to the objections:** Panel and canvas take the same words, those of the editors. "Descender depth −210" would be a double negative; that the value is a height or a depth goes to the hint. [L061]
- **Today:** «Altura de x» (`group.proporciones.knob.xHeight`, `packages/engine/src/params.ts:78`)
- **The draft proposed:** English: x-height; Cap height; Ascender; Descender; Baseline. Spanish: Altura de x; Altura de mayúsculas; Ascendentes; Descendentes; Línea base.
- **Why:** The panel and the canvas lines use different forms of the same names. [x-height, cap-height, ascender, descender, baseline]
- **Instead:** Short forms on the canvas: Space is tight there.
- **Strongest objection:** Longer labels over the drawing.
- **Confidence:** high

### P062. «Ancho» of the design, of a glyph and of an image

`split`

**Accepted.** English: Width; Advance width; Width in px. Spanish: Ancho; Ancho de avance; Ancho en px.

- **Use:** English: Letters; glyph; piece. Spanish: Letras; glifo; pieza.
- **Answer to the objections:** No reviewer objected. [L062]
- **Today:** «Ancho» (`group.proporciones.knob.width`, `packages/engine/src/params.ts:82`); «Avance» (`group.glyph.advance`, `apps/web/src/components/LetterFields.tsx:66`); «Ancho» (`group.lt.lienzo.width`, `apps/web/src/components/LetteringInspector.tsx:172`)
- **The draft proposed:** English: Width (letters); Advance width (glyph); Width in px (piece). Spanish: Ancho; Ancho de avance; Ancho en px. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three measures under one word; both studies reserve width for the design. [width, advance-width]
- **Instead:** Leave: the place tells them apart: Severity low.
- **Strongest objection:** Longer labels.
- **Confidence:** medium

### P063. «Eje de modulación»

`term`

**Amended.** English: Stress angle. Spanish: Ángulo de modulación.

- **Hint:** English: 0 = vertical; negative = the oblique stress of a broad-nib pen. Spanish: 0 = vertical; negativo = oblicuo, como con pluma ancha.
- **Answer to the objections:** The value is in degrees, and «eje» is already the variation axis in the top bar: one word for two things. «Modulación», the attested part, stays. [L063]
- **Today:** «Eje de modulación» (`group.color.knob.stress`, `packages/engine/src/params.ts:85`)
- **The draft proposed:** English: Stress angle. Spanish: Eje de modulación.
- **Why:** «Modulación» has four sources (one without a link); the English term is not its translation. [stress]
- **Instead:** «Modulación»: The short form; avoids a second «eje».
- **Strongest objection:** «Eje» is also the variation axis of the top bar.
- **Confidence:** high

### P064. Raw values «solid», «line», «grown», «classic»

`rename`

**Amended.** English: Construction: Solid shapes, Single line; Web style: By counter, Classic. Spanish: Construcción: Formas macizas, Una línea; Tipo de telaraña: Según la contraforma, Clásica.

- **Answer to the objections:** The open words are supplied from what the hints already say. "Solid" alone is avoided because it was also proposed for a finish. [L064]
- **Today:** «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`); «Telarañas» (`group.remates.knob.webs`, `packages/engine/src/params.ts:108`)
- **The draft proposed:** English: (open). Spanish: (por decidir).
- **Why:** Four options print code values because they have no label. [F16]
- **Strongest objection:** The values are saved in projects: only the label may change.
- **Confidence:** high on the problem

### P065. «Látigo» and «Grabado» out of «Color»

`move`

**Amended.** English: Whip length; Engraved lines; Swollen joins. Spanish: Largo de los látigos; Líneas grabadas; Uniones hinchadas.

- **Final place:** Ornament; Swollen joins stays.
- **Answer to the objections:** Whips and engraving leave. «Nudo» stays where it is, since its hint calls it a contrast between swollen joins and thin waists, and changes its name: in the trade a «nudo» is the dark spot one removes at a join, and here the swelling is wanted. [L065]
- **Today:** «Látigo» (`group.color.knob.taper`, `packages/engine/src/params.ts:101`); «Grabado» (`group.color.knob.engrave`, `packages/engine/src/params.ts:107`); «Nudo» (`group.color.knob.swell`, `packages/engine/src/params.ts:102`)
- **The draft proposed:** English: (open). Spanish: Látigo; Grabado; Nudo. Place: Terminals, or the group for ornament of the split.
- **Why:** Whips lengthen ends and engraving decorates; neither is weight or contrast. The piece says «Látigos» and «Nudos». [F09, F22, stroke-group]
- **Instead:** Leave engraving, which cuts the stroke, under Stroke: Fits the new name.
- **Strongest objection:** Only some libraries show them; no study covers these names.
- **Confidence:** medium

### P066. «Garra», «Gancho», «Ganchos» and «Garras»

`merge`

**Amended.** English: Hook curl; Sharpened ends. Spanish: Curva del gancho; Puntas afiladas.

- **Answer to the objections:** The label must say curve, because the slider bends and does not add hooks. In Osario the same key bends the horns: its label there is Horn curve / «Curva del cuerno» (see the entry on Osario). [L066]
- **Today:** «Garra» (`group.remates.knob.hook`, `packages/engine/src/params.ts:106`); «Gancho» (`group.piel.espinas.gancho`, `packages/lettering/src/skins/espinas.ts:91`); «Garras» (`group.piel.espinas.garras`, `packages/lettering/src/skins/espinas.ts:92`); «Gancho» (`group.piel.hueso.gancho`, `packages/lettering/src/skins/hueso.ts:25`)
- **The draft proposed:** English: (open). Spanish: Gancho (la curva); Garras (las puntas afiladas). (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** The curve of a hook has three names, and «Garras» is another effect one panel away. [F22]
- **Instead:** Leave each world its words: They seldom meet on screen.
- **Strongest objection:** Own wording; saved keys stay.
- **Confidence:** medium

### P067. «Nido», «Telaraña», «Telarañas»

`merge`

**Amended.** English: Web density; Web style. Spanish: Densidad de la telaraña; Tipo de telaraña.

- **Answer to the objections:** Conceded that one label cannot be right for the key everywhere: in Osario it is how hollow the bone is. Labels must be registered by library. [L067]
- **Today:** «Nido» (`group.remates.knob.web`, `packages/engine/src/params.ts:104`)
- **The draft proposed:** English: (open). Spanish: Telaraña (densidad); Tipo de telaraña. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** One stored key has two names, and a third parameter carries almost the second. [F22]
- **Instead:** Keep «Nido»: Shorter, unexplained.
- **Strongest objection:** Own wording; saved keys stay.
- **Confidence:** medium

### P068. «Caos» and «Azar»

`merge`

**Amended.** English: Irregularity. Spanish: Irregularidad.

- **Answer to the objections:** «Azar» would name a slider and an action, and with a skin on there would be two. The hint describes irregular angles, lengths and curves. [L068]
- **Today:** «Caos» (`group.forma.knob.chaos`, `packages/engine/src/params.ts:109`); «Azar» (`group.piel.espinas.azar`, `packages/lettering/src/skins/espinas.ts:93`)
- **The draft proposed:** English: (open). Spanish: Azar. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** One idea, two words: letters and pieces against skins. [F22]
- **Instead:** Keep both: Different scales of disorder.
- **Strongest objection:** Reads like the action of drawing another at random.
- **Confidence:** low

### P069. «Corte de terminal», «Corte fino», «Cortes», «Fractura», «Gota», «Surco»

`split`

**Amended.** English: Terminal cut; Cut width; Slices; Broken curves; Terminal shape; Inline. Spanish: Corte de terminal; Ancho del corte; Tajos; Curvas quebradas; Forma del terminal; Surco.

- **Hint:** English: Terminal shape: 0 = pen cut, 0.5 = teardrop, 1 = ball. Spanish: Forma del terminal: 0 = corte de pluma, 0,5 = lágrima, 1 = bola.
- **Answer to the objections:** «Fractura» stays only as the name of a start. "Terminal angle" is refused: the value runs from 0 to 1. "Ball" and «Gota» each name one point of the range and are not a pair, so the label names the range and the hint its three stops. The skin leaves the word cut, which already has two parameters. [L069]
- **Today:** «Corte de terminal» (`group.remates.knob.terminalCut`, `packages/engine/src/params.ts:92`); «Cortes» (`group.piel.cortes.cortes`, `packages/lettering/src/skins/cortes.ts:17`); «Fractura» (`group.forma.knob.fracture`, `packages/engine/src/params.ts:99`); «Gota» (`group.remates.knob.ball`, `packages/engine/src/params.ts:115`); and 2 more in the JSON
- **The draft proposed:** English: Terminal cut; Ball terminal; others open. Spanish: Corte de terminal; Corte fino; Cortes; Fractura; Gota; Surco. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** Word families that overlap in low-severity places; the English study names only two of them. [F22, terminal]
- **Instead:** Accept them: the qualifier tells them apart: All flags are low.
- **Strongest objection:** Seven small renames for little gain.
- **Confidence:** low

### P070. The library of a typeface is never shown

`behaviour-note`

**Accepted.** No wording of its own.

- **Use:** English: Never shown. Spanish: No se muestra nunca.
- **Answer to the objections:** No reviewer asked to show it, and four found each proposed noun misleading. The refusal explains itself without it (P043). [L070]
- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It decides which parameters exist and is only met in a refusal (F26). Whether to show it is a decision about the product. [F26, library]
- **Instead:** English: do not show it: Name the choice (Sans, Deco, Blackletter). Spanish: show «Sistema»: With a tooltip.
- **Strongest objection:** Hidden, a refusal stays unexplained.
- **Confidence:** medium

### P071. The whole panel stays open where it does not serve

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed by all. The plan should open the group the task needs in each mode; with P050 and P051 done the panel is already shorter. [L071]
- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Tester» (`mode.tester`, `apps/web/src/lib/store.ts:11`); «Release» (`mode.release`, `apps/web/src/lib/store.ts:16`); «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It fills the right side in the tester, the export mode and the Criadero, while what the task needs is folded 600 to 850 px below (F19). [F19, parameters-panel]
- **Instead:** Open the group of the task in each mode: No change of place.
- **Strongest objection:** Designers do adjust while looking at text.
- **Confidence:** high

## Letter editor and letter adjustments

### P072. Grades «Perillas / Retoque / Trazo / Contorno»

`rename` · **contested**

**Amended.** English: Parametric; Retouched; Custom skeleton; Custom outline. Spanish: Paramétrica; Retocada; Esqueleto propio; Contorno propio.

- **Answer to the objections:** «Con parámetros» breaks the pattern and also describes the third step. The adjectives agree with «letra». Dropping «propio» would lose the point of the scale, whose the drawing is; "Automatic" would hide that the designer sets the parameters. [L072]
- **Today:** «Cuánto decides tú de esta letra» (`mode.glyph.grade`, `apps/web/src/modes/glyph/Grades.tsx:32`); «Trazo» (`mode.glyph.grade.trazo`, `apps/web/src/lib/drawing.ts:141`); «con ajustes / retocada a mano / trazo propio / contorno propio» (`rail.mark`, `apps/web/src/components/GlyphRail.tsx:37`)
- **The draft proposed:** English: Parametric, Retouched, Custom skeleton, Custom outline. Spanish: Con parámetros, Retocada, Esqueleto propio, Contorno propio.
- **Why:** The same four steps have other names in the glyph list, and «Trazo» is also the tool beside them (F15). [F15, drawing-grade]
- **Instead:** Keep the short nouns: They fit the bar; they read as tools.
- **Strongest objection:** Much longer labels in a bar of four buttons; no source for the set.
- **Confidence:** medium

### P073. Show the question over the grades

`rename` · **contested**

**Amended.** English: How this letter is made. Spanish: Cómo está hecha esta letra.

- **Final place:** Over the four buttons.
- **Answer to the objections:** The question must be seen and its answers must fit it. «Origen del dibujo» falls: a retouched letter has no other origin. "Drawn" is kept for what is drawn by hand. [L073]
- **Today:** «Cuánto decides tú de esta letra» (`mode.glyph.grade`, `apps/web/src/modes/glyph/Grades.tsx:32`)
- **The draft proposed:** English: How this letter is drawn. Spanish: Origen del dibujo. (The english wording is proposed here, not taken from the study.)
- **Why:** The question that gives sense to the four buttons is heard only by assistive technology. [F15, drawing-grade]
- **Instead:** Show today's «Cuánto decides tú de esta letra»: Warmer and already written.
- **Strongest objection:** Takes height from the canvas.
- **Confidence:** medium

### P074. Tool «Trazo»

`term` · **contested**

**Accepted.** English: Stroke. Spanish: Trazo.

- **Answer to the objections:** The condition four reviewers set is met: no group and no grade takes the word (P028, P072). [L074]
- **Today:** «Trazo» (`mode.glyph.tool.trazo`, `apps/web/src/lib/drawing.ts:16`)
- **The draft proposed:** English: Stroke. Spanish: Trazo.
- **Why:** The tool draws a stroke; with the grade renamed, the word stays free here. [F15, skeleton-stroke]
- **Instead:** «Esqueleto» / Skeleton: Says what is drawn.
- **Strongest objection:** If the group «Color» becomes «Trazo», the clash returns.
- **Confidence:** medium

### P075. «Guía»: the letter behind yours

`split` · **contested**

**Replaced.** English: Show parametric letter. Spanish: Ver la letra paramétrica.

- **Answer to the objections:** Conceded. In Glyphs the background is a layer the designer enters, fills and swaps; here it is a calculated ghost where nothing can be put. The label names what appears. [L075]
- **Today:** «[view bar, no visible name]» (`mode.glyph.hud`, `apps/web/src/modes/glyph/Tools.tsx:103`); «Guía» (`mode.glyph.hud.guide`, `apps/web/src/modes/glyph/Tools.tsx:116`)
- **The draft proposed:** English: Background. Spanish: Referencia.
- **Why:** A guide is a line for aligning in every editor; and one word covers a ghost and a missing letter. [background-letter]
- **Instead:** «Fondo»: FontForge in Spanish; the sketch uses it.
- **Strongest objection:** The two languages name different aspects; "Reference" is not the English of it.
- **Confidence:** medium

### P076. Panel «Avisos de «{x}»»

`term` · **contested**

**Amended.** English: Effects of the changes on “{glyph}”. Spanish: Efecto de los cambios en «{glyph}».

- **Answer to the objections:** "Your" is false when the panel shows an agent's proposal, and an unquoted one-letter name reads as a word. [L076]
- **Today:** «Avisos de «{x}»» (`panel.note`, `apps/web/src/components/Judge.tsx:72`); «Lo quiero así / Volver a avisar» (`panel.note.want`, `apps/web/src/components/Judge.tsx:79`)
- **The draft proposed:** English: Effects of your changes on {x}. Spanish: Efecto del cambio en {x}.
- **Why:** It holds what the changes made worse or better, not every notice; «Lo quiero así» is kept (it repeats in the export mode, where the whole list is). [F17, effects-of-change, notice]
- **Instead:** Keep «Avisos»: Short; the general word of the Spanish study.
- **Strongest objection:** Long for a floating note.
- **Confidence:** medium

### P077. Other tools

`term`

**Amended.** English: Select; Pen; Rectangle; Ellipse; Background image. Spanish: Selección; Pluma; Rectángulo; Elipse; Imagen de fondo.

- **Answer to the objections:** The first tool selects before it moves, and "Sketch" beside a pen promises a pencil while it only places an image. With P075 «fondo» is free for the image. The Spanish keeps nouns throughout. [L077]
- **Today:** «Herramientas» (`mode.glyph.tools`, `apps/web/src/modes/glyph/Tools.tsx:18`); «Mover» (`mode.glyph.tool.mover`, `apps/web/src/lib/drawing.ts:14`); «Pluma» (`mode.glyph.tool.pluma`, `apps/web/src/lib/drawing.ts:15`); «Rectángulo» (`mode.glyph.tool.rect`, `apps/web/src/lib/drawing.ts:17`); and 3 more in the JSON
- **The draft proposed:** English: Tools: Move, Pen, Rectangle, Ellipse, Sketch. Spanish: Herramientas: Mover, Pluma, Rectángulo, Elipse, Boceto de fondo. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Usual names; no flag on them and no entry in the studies.
- **Strongest objection:** «Fondo» would clash if the background letter took that word.
- **Confidence:** medium

### P078. «Puntos» and «nodos»

`merge`

**Accepted.** English: Point; Skeleton point. Spanish: Nodo; nodo del esqueleto.

- **Answer to the objections:** The pair is kept: handles have their own word in both languages (P079), so "point" here never covers them. The canvas's own name and messages must follow. [L078]
- **Today:** «Puntos elegidos» (`mode.glyph.points`, `apps/web/src/modes/glyph/Tools.tsx:76`); «Restablecer nodos» (`group.glyph.nodes`, `apps/web/src/components/Inspector.tsx:200`)
- **The draft proposed:** English: Point; Skeleton point. Spanish: Nodo; nodo del esqueleto.
- **Why:** Two objects dragged in the same way have two nouns and are never told apart; both studies want one noun with a complement. [point]
- **Instead:** «Punto» in Spanish: FontForge, BirdFont; also a unit and a sign. Node in English: Glyphs and FontLab.
- **Strongest objection:** English and Spanish then use words that look like each other's rivals; many messages change.
- **Confidence:** high in Spanish; medium-high in English

### P079. «Tirador»

`rename`

**Amended.** English: Handle. Spanish: Manejador.

- **Final place:** The tool's hint and the messages; the tool itself is Select (P077).
- **Answer to the objections:** Right word. The proposal listed the tool Move as its item, which must not be renamed Handle. [L079]
- **Today:** «Mover» (`mode.glyph.tool.mover`, `apps/web/src/lib/drawing.ts:14`)
- **The draft proposed:** English: Handle. Spanish: Manejador.
- **Why:** Four type sources against one say «manejador». [handle]
- **Instead:** Keep «tirador»: BirdFont and one line of the Glyphs home page.
- **Strongest objection:** Longer; «tirador» is clear in general Spanish.
- **Confidence:** high

### P080. «{N} nodos» that deletes work

`rename`

**Replaced.** English: Reset {n} moved points. Spanish: Devolver {n} nodos a su sitio.

- **Answer to the objections:** Conceded: in an outline editor "Remove 3 moved points" announces a deletion. The points stay and go back to where the parameters put them. Needs a plural form. [L080]
- **Today:** «{N} nodos» (`mode.glyph.hud.nodes`, `apps/web/src/modes/glyph/Tools.tsx:122`)
- **The draft proposed:** English: Remove {N} moved points. Spanish: Quitar {N} nodos movidos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It reads as a count among view switches and deletes the retouch. [point]
- **Instead:** Move it to the letter adjustments: Where «Restablecer nodos» already is.
- **Strongest objection:** Long in a view bar.
- **Confidence:** high on the problem

### P081. «Guía»: the letter that is not in the font yet

`split`

**Amended.** English: Placeholder. Spanish: Letra provisional.

- **Hint:** English: Not in the font until you draw it. Spanish: No está en la fuente hasta que la dibujes.
- **Answer to the objections:** The Spanish needs its noun. The Glyphs command of the same name does exist, so the claim that the word collides with nothing is wrong; the hint tells them apart. [L081]
- **Today:** «Guía» (`mode.glyph.hud.guide`, `apps/web/src/modes/glyph/Tools.tsx:116`); «Conservar «{x}»» (`mode.glyphs.keep`, `apps/web/src/modes/GlyphsGrid.tsx:60`); «Dejar «{x}» sin dibujar» (`mode.glyphs.drop`, `apps/web/src/modes/GlyphsGrid.tsx:61`); «Conservar la guía» (`mode.glyph.start.keep`, `apps/web/src/modes/glyph/Tools.tsx:70`)
- **The draft proposed:** English: Placeholder. Spanish: Provisional.
- **Why:** It is not exported, and nothing in the word says so. [placeholder-letter]
- **Instead:** Template glyph: RoboFont; "template" is taken.
- **Strongest objection:** No source for the word in either language.
- **Confidence:** medium

### P082. The side space of a letter

`merge`

**Amended.** English: Left; Right. Spanish: Izq.; Der.

- **Line in view:** English: Left sidebearing {value} · adjustment {adjustment}. Spanish: Espacio lateral izquierdo {value} · ajuste {adjustment}.
- **Accessible name:** English: Left sidebearing; Right sidebearing. Spanish: Izq., espacio lateral izquierdo; Der., espacio lateral derecho.
- **Answer to the objections:** The row has room for four characters, so the short form stays visible, and the name starts with it so that dictation finds it. The value and the difference are shown together: a lone 0 tells users of other editors that there is no side space. [L082]
- **Today:** «Izq.» (`group.glyph.left`, `apps/web/src/components/LetterFields.tsx:67`); «Margen izquierdo Δ» (`group.glyph.lsb`, `apps/web/src/components/Inspector.tsx:139`); «Margen derecho Δ» (`group.glyph.rsb`, `apps/web/src/components/Inspector.tsx:149`); «[margin lines on the canvas, no visible name]» (`mode.glyph.canvas.margin`, `apps/web/src/modes/glyph/Canvas.tsx:179`); and 3 more in the JSON
- **The draft proposed:** English: Left / Right sidebearing; Sidebearing adjustment (+5). Spanish: Espacio lateral izquierdo / derecho; ajuste del espacio lateral.
- **Why:** Seven wordings, sometimes for a value and sometimes for a delta (F21). [F21, sidebearing, adjustment]
- **Instead:** «Margen»: Today's word; FontForge and TypeType; suggests a page. «Prosa»: Spain; the RAE uses it for the space built into the font.
- **Strongest objection:** Long: tight places need «Izq.» and «Der.» with a hint.
- **Confidence:** high

### P083. Group «Glifo {n}»

`term`

**Accepted.** English: Glyph {glyph}. Spanish: Glifo {glyph}.

- **Answer to the objections:** No reviewer objected. [L083]
- **Today:** «Glifo {n}» (`group.glyph`, `apps/web/src/components/Inspector.tsx:134`); «Nota para este glifo (la leen también los agentes)» (`group.glyph.note`, `apps/web/src/components/Inspector.tsx:204`)
- **The draft proposed:** English: Glyph {n}. Spanish: Glifo {n}.
- **Why:** Holds what departs from the family in one glyph; «glifo» and «letra» alternate inside. [F10, glyph, adjustment]
- **Instead:** «Ajustes de {n}»: Says what it holds.
- **Strongest objection:** A third «glifo» in one screen.
- **Confidence:** medium

### P084. «Quitar todos los ajustes de {n}»

`rename`

**Amended.** English: Remove all adjustments of “{glyph}”; Remove the parameter adjustments of “{glyph}”. Spanish: Quitar todos los ajustes de «{glyph}»; Quitar los ajustes de parámetros de «{glyph}».

- **Use:** English: First a parametric letter, then a drawn one. Spanish: Primero una letra paramétrica, después una dibujada.
- **Answer to the objections:** Conceded: the proposed label is true only for a letter with its own drawing. For the others it would hide that side spaces and moved points go too. Hint: the drawing, the retouch and the note stay. [L084]
- **Today:** «Quitar todos los ajustes de {n}» (`group.glyph.clear`, `apps/web/src/components/Inspector.tsx:216`)
- **The draft proposed:** English: Remove the parameter adjustments of {n}. Spanish: Quitar los ajustes de parámetros de {n}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It leaves the drawing, the retouch and the note. [adjustment]
- **Instead:** Say it in the hint: Shorter label.
- **Strongest objection:** Longer label.
- **Confidence:** medium

### P085. Adjust a parameter for one letter from the parameter

`move`

**Amended.** English: Adjust in “{glyph}” only. Spanish: Ajustar solo en «{glyph}».

- **Accessible name:** English: Adjust in “{glyph}” only: {parameter}. Spanish: Ajustar solo en «{glyph}»: {parameter}.
- **Final place:** The row of each parameter.
- **Answer to the objections:** Right place. The quotes keep «a», «y» and «o» from reading as words, the English order stops "only" from governing the verb, and the name says which of twenty rows it is. [L085]
- **Today:** «Añadir ajuste de parámetro…» (`group.glyph.addparam`, `apps/web/src/components/Inspector.tsx:186`)
- **The draft proposed:** English: Adjust only in {n}. Spanish: Ajustar solo en {n}. Place: The row of each parameter. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Today it is reached through a select, not from the parameter itself. [adjustment]
- **Instead:** Leave the select: It lists only what applies.
- **Strongest objection:** One more action in each row.
- **Confidence:** low

### P086. «Para revisar» / «Observaciones»

`rename`

**Amended.** English: Drawing notices. Spanish: Avisos del dibujo.

- **Answer to the objections:** The Spanish is right and the English was not its pair: each line is a notice. "Drawing" and not "outline", because a skeleton is judged too. [L086]
- **Today:** «Para revisar» (`group.glyph.notes`, `apps/web/src/components/DrawingNotes.tsx:18`)
- **The draft proposed:** English: Outline checks. Spanish: Avisos del dibujo.
- **Why:** One word away from «Conviene revisar», another list. [F17, outline-checks, notice]
- **Instead:** «Comprobaciones del dibujo»: Partner of the English and of the general word.
- **Strongest objection:** English names the tests, Spanish the messages.
- **Confidence:** medium

### P087. Canvas, points and start groups of the editor

`term`

**Amended.** English: Canvas, “{glyph}”; Start drawing “{glyph}”; Selected points. Spanish: Lienzo de «{glyph}»; Empezar a dibujar «{glyph}»; Nodos elegidos.

- **Answer to the objections:** Both languages keep the letter. The paragraph of keys leaves the name and becomes its description. [L087]
- **Today:** «Lienzo de {n}» (`mode.glyph.canvas`, `apps/web/src/modes/glyph/Canvas.tsx:283`); «Empezar {x}» (`mode.glyph.start`, `apps/web/src/modes/glyph/Tools.tsx:67`); «Puntos elegidos» (`mode.glyph.points`, `apps/web/src/modes/glyph/Tools.tsx:76`)
- **The draft proposed:** English: Canvas; Start {x}; Selected points. Spanish: Lienzo de {n}; Empezar {x}; Nodos elegidos. (The english wording is proposed here, not taken from the study.)
- **Why:** The drawing area is the one use of canvas / «lienzo» both studies keep. [F22, canvas, point]
- **Strongest objection:** None known.
- **Confidence:** medium

### P088. «Invertir»

`rename`

**Amended.** English: Reverse direction. Spanish: Invertir el sentido.

- **Hint:** English: Of the contour. Spanish: Del contorno.
- **Answer to the objections:** The label stands; the hint adds the object that makes it findable and says the effect: ink becomes a hole. [L088]
- **Today:** «Invertir» (`mode.glyph.points.reverse`, `apps/web/src/modes/glyph/Tools.tsx:97`)
- **The draft proposed:** English: Reverse direction. Spanish: Invertir el sentido. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Beside two «Voltear» it reads as a third mirror.
- **Instead:** Only the hint: Low severity.
- **Strongest objection:** Longer.
- **Confidence:** medium

### P089. Buttons «[» and «]»

`rename`

**Accepted.** English: Previous glyph; Next glyph. Spanish: Glifo anterior; Glifo siguiente.

- **Answer to the objections:** No reviewer objected. [L089]
- **Today:** «[» (`mode.glyph.prev`, `apps/web/src/modes/glyph/Grades.tsx:38`)
- **The draft proposed:** English: Previous / Next glyph. Spanish: Glifo anterior / siguiente. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The visible label is the shortcut. [glyph]
- **Instead:** An arrow icon: Same width.
- **Strongest objection:** None known.
- **Confidence:** medium

### P090. The strip changes what is shown, not the master being edited

`behaviour-note`

**Recorded for the plan.** English: Master in view. Spanish: Máster que ves.

- **Answer to the objections:** A note is not enough: Bold can be on screen while Regular changes. The plan must move both, or show the difference where the change is made. Until then the strip is a named group that forms a pair with "Master to edit". [L090]
- **Today:** «{Light} {Regular} {Bold}» (`mode.glyph.strip`, `apps/web/src/modes/glyph/Strip.tsx:12`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It moves the position and leaves «Master a editar» as it was, while the picker moves both. [master, axis-position]
- **Instead:** Move both: One idea of where you are.
- **Strongest objection:** Some may look at Bold while editing Regular on purpose.
- **Confidence:** high

## Spacing mode

### P091. Overall spacing within the spacing mode

`move`

**Amended.** English: Overall spacing. Spanish: Espaciado general.

- **Hint:** English: Multiplies every sidebearing; 1 = as they are. Spanish: Multiplica todos los espacios laterales; 1 = como están.
- **Final place:** Spacing & kerning, beside sidebearings and pairs.
- **Answer to the objections:** The move stands. The parameter needs a name of its own so that it is not the mode's. [L091]
- **Today:** «Espaciado» (`group.ritmo.knob.spacing`, `packages/engine/src/params.ts:111`)
- **The draft proposed:** English: Spacing. Spanish: Espaciado. Place: The spacing mode, beside sidebearings and pairs.
- **Why:** The multiplier is at the foot of the panel, below the fold, also in the mode where spacing is done. Glyphs, FontLab and RoboFont keep this work in one view. [F03, spacing]
- **Instead:** Leave it with the parameters and repeat it there: It is a parameter of each master.
- **Strongest objection:** It would stop being where every other parameter is.
- **Confidence:** medium

### P092. «Espaciado» the parameter and the tester sheet

`split`

**Amended, ruling 4.** English: Spacing sheet. Spanish: Hoja de espaciado.

- **Short form:** English: Spacing. Spanish: Espaciado.
- **Answer to the objections:** «Muestra» is a sample for somebody else; what is checked by eye is a «prueba». With the qualifier it is told apart from the slider and the mode. By ruling 4 it is a sheet / hoja. [L092]
- **Today:** «Espaciado» (`group.ritmo.knob.spacing`, `packages/engine/src/params.ts:111`); «Espaciado» (`mode.tester.section.spacing`, `apps/web/src/modes/Tester.tsx:18`)
- **The draft proposed:** English: Spacing; Spacing proof. Spanish: Espaciado; Muestra de espaciado. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The sheet shows spacing and cannot change it. [F03, spacing, proof]
- **Instead:** Move the sheet into the spacing mode: One «Espaciado» less.
- **Strongest objection:** Own wording for the sheet.
- **Confidence:** medium

### P093. Pairs that nobody can find

`move`

**Accepted.** English: Kerning pairs. Spanish: Pares de kerning.

- **Final place:** A list of pairs in Spacing & kerning.
- **Answer to the objections:** Accepted by all. The list is also the only accessible way to kern. [L093]
- **Today:** «[kerning handle under each pair: a number or a dot, no visible name]» (`mode.rhythm.kern`, `apps/web/src/modes/Rhythm.tsx:173`)
- **The draft proposed:** English: Kerning pairs. Spanish: Pares de kerning. Place: A list of pairs in the spacing mode.
- **Why:** The only way to kern is a faint dot between letters, and there is no list of pairs. [F03, F24, kerning-pair]
- **Instead:** A stronger mark: No list.
- **Strongest objection:** A list is new work, not copy.
- **Confidence:** high on the problem

### P094. Bands and handles without role or name

`behaviour-note`

**Recorded for the plan.** English: Left sidebearing of “{glyph}”, {value}; Kerning of “{first}” and “{second}”, {value}. Spanish: Espacio lateral izquierdo de «{glyph}», {value}; Kerning de «{first}» y «{second}», {value}.

- **Answer to the objections:** Wider than the note says. The canvas also traps Tab, and moving to another target is silent. The plan must let Tab leave, give each target a role and this name, and announce the target and its value. [L094]
- **Today:** «[margin bands of each letter, no visible name]» (`mode.rhythm.band`, `apps/web/src/modes/Rhythm.tsx:164`); «[kerning handle under each pair: a number or a dot, no visible name]» (`mode.rhythm.kern`, `apps/web/src/modes/Rhythm.tsx:173`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** SVG shapes that assistive technology cannot tell apart (F24). [F24]
- **Strongest objection:** None known.
- **Confidence:** high

### P095. Agents can solve spacing and people cannot

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Its absence is named: other editors have an automatic spacing command. New feature, not copy. [L095]
- **Today:** «Ritmo» (`mode.rhythm`, `apps/web/src/lib/store.ts:14`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** solve_spacing has no control in the dashboard (F03). [F03, spacing]
- **Instead:** Ask an agent: Needs a key.
- **Strongest objection:** New feature, not copy.
- **Confidence:** high

## Glyph overview

### P096. Two buttons to add a glyph

`merge`

**Accepted.** English: Add glyph… Spanish: Añadir glifo…

- **Answer to the objections:** No reviewer objected. [L096]
- **Today:** «Añadir glifo» (`rail.add`, `apps/web/src/components/GlyphRail.tsx:128`); «Añadir glifo…» (`mode.glyphs.add`, `apps/web/src/modes/GlyphsGrid.tsx:59`)
- **The draft proposed:** English: Add glyph…. Spanish: Añadir glifo…. (The english wording is proposed here, not taken from the study.)
- **Why:** Both are visible at once in the overview. [glyph]
- **Instead:** Keep both: The list is also there in other modes.
- **Strongest objection:** None known.
- **Confidence:** low

### P097. Counts of glyphs that do not match

`rename`

**Amended.** English: {done} of {total} glyphs ready; {count} glyphs; Coverage of Latin Core: {done} of {total}. Spanish: {done} de {total} glifos listos; {count} glifos; Cobertura de Latin Core: {done} de {total}.

- **Answer to the objections:** "Drawn" would count letters that the lab made while the alphabet dialog uses the same word for drawing by hand, and the two texts would contradict each other. Each count needs a plural form. [L097]
- **Today:** «{305/305} dibujados» (`rail.coverage`, `apps/web/src/components/GlyphRail.tsx:130`); «307 glifos en el juego de caracteres» (`mode.glyphs.count`, `apps/web/src/modes/GlyphsGrid.tsx:55`)
- **The draft proposed:** English: {n} of {m} drawn; {n} glyphs; Coverage of Latin Core: {n} of {m}. Spanish: {n} de {m} dibujados; {n} glifos; Cobertura Latin Core: {n} de {m}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** 305/305, 307 and 290/351 count different sets on one font (F27). [F27, glyph]
- **Instead:** One total: They measure different things.
- **Strongest objection:** Longer readings.
- **Confidence:** medium

### P098. «Completar alfabeto…» opens on a finished alphabet

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. The plan must disable the entry when nothing is missing, and say so. [L098]
- **Today:** «Completar alfabeto…» (`mode.glyphs.complete`, `apps/web/src/modes/GlyphsGrid.tsx:58`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The dialog has nothing to do and asks to draw a letter. [F28]
- **Instead:** Disable it and say why: Keeps the place known.
- **Strongest objection:** None known.
- **Confidence:** high

### P099. Removing: six verbs

`rename`

**Amended.** English: Move to Trash; Delete forever; Remove; Clear; Delete. Spanish: Mover a la papelera; Eliminar para siempre; Quitar; Vaciar; Borrar.

- **Use:** English: A typeface; a typeface in the Trash; something from a set; a list or a field; points of a drawing. Spanish: Una tipografía; una tipografía de la papelera; algo de un conjunto; una lista o un campo; nodos de un dibujo.
- **Answer to the objections:** The families of verbs stand. Bare Delete / «Eliminar» on a button does not: it is the word used both for what can be undone and for what cannot. [L099]
- **Today:** «Quitar «{x}»» (`mode.glyphs.remove`, `apps/web/src/modes/GlyphsGrid.tsx:62`); «Eliminar tipografía…» (`menu.project.delete`, `apps/web/src/components/TopBar.tsx:60`)
- **The draft proposed:** English: Delete (typeface); Remove (from a set); Clear (a text). Spanish: Eliminar; Quitar; Borrar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Quitar, Borrar, Eliminar, Limpiar, Vaciar and Descartar for similar acts; «Eliminar» is reversible in the menu and final in the trash (F20). [F20, trash]
- **Instead:** «Mover a la papelera» in the menu: Both studies give the action; says that it can be undone.
- **Strongest objection:** The studies cover only the trash.
- **Confidence:** medium

### P100. Triangle that leads to three places

`behaviour-note`

**Amended.** English: Show only letters with notices. Spanish: Mostrar solo las letras con aviso.

- **Answer to the objections:** One constant name: today's flips with the pressed state and is announced in opposite senses. That the same mark opens three places is for the plan: always filter. [L100]
- **Today:** «[triangle and number] {N} / Sin comparar» (`rail.notices`, `apps/web/src/components/Judge.tsx:94`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The same count filters the list, opens the export mode or opens the agents panel depending on what it holds. [F17, notice]
- **Instead:** Always filter the list: Predictable.
- **Strongest objection:** None known.
- **Confidence:** high

## Tester

### P101. «Motor» / «Fuente real»

`rename` · **contested**

**Amended.** English: Live preview; Compiled font. Spanish: Vista en vivo; Fuente compilada.

- **Answer to the objections:** Conceded for Spanish. «Vista Rápida» is Apple's name for the feature that opens a file with the space bar, the opposite of this choice. «Dibujo en vivo» is refused because «dibujo» is what the designer draws by hand. [L101]
- **Today:** «Render» (`mode.tester.render`, `apps/web/src/modes/Tester.tsx:260`)
- **The draft proposed:** English: Live preview / Compiled font. Spanish: Vista rápida / Fuente compilada.
- **Why:** They describe the implementation; the person wants to know whether it looks like the exported font (F14). [F14, live-preview, compiled-font]
- **Instead:** «Vista previa»: Usual, and both are previews. Choose automatically: Then no words are needed; loses the comparison.
- **Strongest objection:** «Vista rápida» has no source; only the verb «compilar» is attested.
- **Confidence:** high on dropping «Motor»; low on the Spanish pair

### P102. «Tracking» in the tester and in the piece

`term` · **contested**

**Accepted.** English: Tracking. Spanish: Tracking.

- **Answer to the objections:** No reviewer objected. [L102]
- **Today:** «Tracking» (`mode.tester.tracking`, `apps/web/src/modes/Tester.tsx:298`); «Tracking» (`group.lt.trazado.tracking`, `apps/web/src/components/LetteringInspector.tsx:110`)
- **The draft proposed:** English: Tracking. Spanish: Tracking.
- **Why:** The studies keep the word; «interletraje» and «prosa» have opposite meanings by source. [F16, tracking]
- **Instead:** «Espacio entre letras»: The plainest; long. «Interletraje»: The RAE's usual rendering.
- **Strongest objection:** Flagged as English in a Spanish interface.
- **Confidence:** medium

### P103. Group «Render»

`term`

**Amended, ruling 4.** English: Font shown; Sheet. Spanish: Fuente que ves; Hoja.

- **Answer to the objections:** "Preview with" is half a phrase and doubles with its option "Live preview". The sheets are proofs, a word the glossary already defines and P092 uses. By ruling 4 what is chosen here is a sheet / hoja. [L103]
- **Today:** «Render» (`mode.tester.render`, `apps/web/src/modes/Tester.tsx:260`); «Sección del tester» (`mode.tester.section`, `apps/web/src/modes/Tester.tsx:255`)
- **The draft proposed:** English: Preview with; Sheet. Spanish: Ver con; Hoja. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** «Render» is English and the only name of the switch; «Sección del tester» follows the mode. [F14, F16, live-preview]
- **Instead:** No name: The options explain themselves once renamed.
- **Strongest objection:** Own wording.
- **Confidence:** low

### P104. Three indicators of who draws

`merge`

**Amended.** English: Some letters come from another font: {letters}. Spanish: Algunas letras son de otra fuente: {letters}.

- **Use:** English: One indicator, in the switch, announced. Spanish: Un solo indicador, en el conmutador, que se anuncia.
- **Answer to the objections:** The merge must not lose the warning: a designer could judge a system letter as their own. [L104]
- **Today:** «Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor» (`mode.tester.renderstate`, `apps/web/src/modes/Tester.tsx:268`)
- **The draft proposed:** English: One indicator, in the switch. Spanish: Un solo indicador, en el conmutador. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The switch, a line beside it and the top bar say the same (F14). [F14, live-preview, compiled-font]
- **Strongest objection:** The line also warns of substituted letters.
- **Confidence:** medium

### P105. «A/B» and «Instantánea»

`rename`

**Amended.** English: A/B with the snapshot; Take snapshot. Spanish: A/B con la instantánea; Hacer una instantánea.

- **Hint:** English: Kept in this browser, the last 20. Spanish: Se guarda en este navegador, las 20 últimas.
- **Answer to the objections:** The label now says which side is which, and keeps "A/B" in the name. "Compare" is left to the comparison point (P128): one verb for the two would confuse the two ways of keeping a moment. The hint states the limit. [L105]
- **Today:** «A/B» (`mode.tester.compare`, `apps/web/src/modes/Tester.tsx:272`); «Instantánea» (`mode.tester.snapshot`, `apps/web/src/modes/Tester.tsx:281`); «Viendo: {…} A» (`dialog.criadero.compare.flip`, `apps/web/src/modes/Criadero.tsx:95`)
- **The draft proposed:** English: Compare; Take snapshot. Spanish: Comparar (A/B); Instantánea.
- **Why:** «A/B» does not say which side is which; a camera and «Instantánea» read as a picture. Four ways to keep a moment are never related (F12). [F12, snapshot, comparison-point, revision]
- **Instead:** Keep «A/B»: Short, known by those who test products.
- **Strongest objection:** «Instantánea» still suggests a photo.
- **Confidence:** high

### P106. «Recuperar» for a snapshot and for the trash

`rename`

**Accepted.** English: Go back to the snapshot. Spanish: Volver a la instantánea.

- **Answer to the objections:** "Restore" is kept for the trash, so it cannot serve here. That it replaces the present state goes to the hint, with undo. [L106]
- **Today:** «Recuperar» (`mode.tester.recover`, `apps/web/src/modes/Tester.tsx:280`)
- **The draft proposed:** English: Go back to the snapshot. Spanish: Volver a la instantánea. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** One verb brings back a snapshot and a deleted typeface; the studies keep Restore / «restaurar» for the trash. [F12, snapshot, trash]
- **Instead:** Only change the trash: «Restaurar» is the usual word there.
- **Strongest objection:** Longer.
- **Confidence:** medium

### P107. Size and leading that do nothing

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. The plan must disable each control where it does nothing, with its reason, and correct the caption that prints a wrong number. [L107]
- **Today:** «Tamaño» (`mode.tester.size`, `apps/web/src/modes/Tester.tsx:295`); «Interlínea» (`mode.tester.leading`, `apps/web/src/modes/Tester.tsx:296`); «Cascada» (`mode.tester.section.waterfall`, `apps/web/src/modes/Tester.tsx:15`); «Párrafos» (`mode.tester.section.paragraphs`, `apps/web/src/modes/Tester.tsx:16`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Size has no effect in two sheets and stops at 64 px in a third; leading has none in one and is floored in another, whose caption prints the wrong number (F04). [F04]
- **Instead:** Disable with a reason: Smallest change. Make them work: What the label promises.
- **Strongest objection:** None known.
- **Confidence:** high

### P108. «Faltantes» says it uses no fallback font

`behaviour-note`

**Recorded for the plan.** English: Some letters come from another font: {letters}. Spanish: Algunas letras son de otra fuente: {letters}.

- **Answer to the objections:** Agreed. Until the substitution is fixed the text must stop promising that no other font is used. [L108]
- **Today:** «Faltantes» (`mode.tester.missing`, `apps/web/src/modes/Tester.tsx:300`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** With the compiled font, system letters replace the missing ones. [F16, compiled-font]
- **Strongest objection:** Misleads about coverage.
- **Confidence:** high

### P109. Tracking in two units

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. Convert the display to one unit; the stored value stays. [L109]
- **Today:** «Tracking» (`mode.tester.tracking`, `apps/web/src/modes/Tester.tsx:298`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Per mille here and parts of the em in a piece; both studies ask for one unit. [F16, tracking]
- **Instead:** Convert only the display: Saved pieces untouched.
- **Strongest objection:** Changing the stored unit would alter saved pieces. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P110. Sample texts

`rename`

**Amended.** English: Sample text. Spanish: Texto de muestra.

- **Answer to the objections:** The label stands; «texto de prueba» would sit among sheets called «prueba». The ready texts follow the languages of the typeface, not that of the interface. [L110]
- **Today:** «Escribe para probar… (/nombre inserta un glifo)» (`mode.tester.text`, `apps/web/src/modes/Tester.tsx:286`); «Textos…» (`mode.tester.presets`, `apps/web/src/modes/Tester.tsx:287`)
- **The draft proposed:** English: Sample text; presets in one language. Spanish: Texto de muestra. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Four names for a sample text, and a list that mixes «Pangram EN» with «Pangrama ES». [F16]
- **Instead:** Keep «Texto de prueba»: In the tester it is a test.
- **Strongest objection:** None known.
- **Confidence:** low

### P111. «Nueva tirada» of the adhesion text

`split`

**Accepted.** English: Other words. Spanish: Otras palabras.

- **Answer to the objections:** No reviewer objected. [L111]
- **Today:** «Nueva tirada» (`mode.tester.adhesion`, `apps/web/src/modes/Tester.tsx:190`)
- **The draft proposed:** English: Other words. Spanish: Otras palabras. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The same words redraw designs in the variations mode; a «tirada» is a print run. [F18, randomize]
- **Instead:** Same label as every redraw: One word for one act.
- **Strongest objection:** Own wording.
- **Confidence:** low

## Variations and Criadero

### P112. «Variaciones» and «Criadero» do one job

`merge` · **contested**

**Amended, ruling 10.** English: Explore. Spanish: Explorar.

- **Use:** English: Breeding is inside Explore. Spanish: El Criadero está dentro de «Explorar».
- **Final place:** Explore stays a mode; Breeding opens from it and, for a piece, from the bar of the piece.
- **Answer to the objections:** One vocabulary for both now (P114, P116, P117); merging the tools is product work for the plan. The names follow P006 and P113. [L112]
- **Today:** «Variaciones» (`mode.variations`, `apps/web/src/lib/store.ts:15`); «Variación» (`mode.variations.amount`, `apps/web/src/modes/Variations.tsx:103`)
- **The draft proposed:** English: open. Spanish: open.
- **Why:** Random children, two crossed, one applied: with other words, a number against three levels, and the same five buttons with the opposite sense (F11). [F11, explore-mode, criadero]
- **Instead:** One tool with two depths: One name, one vocabulary. Two tools with shared words: Variant, amount, lock; smaller change.
- **Strongest objection:** A merge is product work; neither study judged it.
- **Confidence:** high on the overlap; low on the solution

### P113. «Criadero»

`term` · **contested**

**Amended, ruling 10.** English: Breeding. Spanish: Criadero.

- **Subtitle:** English: variants from the ones you pick. Spanish: variantes a partir de las que eliges.
- **Answer to the objections:** "Evolve" breaks the sentences that say "in the Criadero" and leaves parents and generations without an image. The newcomer refuses the image itself. Settled by ruling 10 (ties.md). [L113]
- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`); «Criadero» (`mode.variations.criadero`, `apps/web/src/modes/Variations.tsx:114`); «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`); «Variación: Menos / Media / Más» (`panel.criadero.level`, `apps/web/src/modes/Criadero.tsx:264`)
- **The draft proposed:** English: Evolve. Spanish: Criadero.
- **Why:** Product name. English drops the metaphor; Spanish keeps it with a subtitle: «cruza y elige variantes». [F11, criadero]
- **Instead:** One tone: Breed / «Criadero»: The verb is real in this field; odd as a place. «Variantes de tus elegidas» / Variants from your picks: The plain fallback of the English study.
- **Strongest objection:** A farm for animals to a newcomer; and the languages no longer share an image, which the vocabulary around it depends on.
- **Confidence:** low

### P114. «Camada», «cría», «tirada»

`rename` · **contested**

**Amended.** English: Set; Generation; Variant; Parents. Spanish: Camada; Generación; Variante; Padres.

- **Use:** English: Set: those made together. Generation: the round. Spanish: Camada: las que nacen juntas. Generación: la vuelta.
- **Answer to the objections:** English must separate the set from the round as Spanish does, or "another set of the same generation" cannot be said. Each variant's name also says what changed: "Variant 2: Aperture 0.36". [L114]
- **Today:** «Nueva camada ↵» (`panel.criadero.breed`, `apps/web/src/modes/Criadero.tsx:273`); «Actual 1 / Cría {n}» (`panel.criadero.tile`, `apps/web/src/modes/Criadero.tsx:131`); «G0 › G1…» (`panel.criadero.gens`, `apps/web/src/modes/Criadero.tsx:253`); «Cría #{n} junto a su padre» (`dialog.criadero.compare`, `apps/web/src/modes/Criadero.tsx:88`)
- **The draft proposed:** English: Generation; variant; parents. Spanish: Camada; variante; generación; padres.
- **Why:** «Cría» is an animal and «tirada» a print run; «variante» says what one looks at. [F11, F18, generation-vocabulary]
- **Instead:** «Generación» for the set too: One word in both languages.
- **Strongest objection:** «Camada» with «variante» mixes two images.
- **Confidence:** medium

### P115. A new draw: six wordings

`rename` · **contested**

**Replaced, ruling 11.** English: Shuffle the skin; Shuffle this letter; Shuffle the piece. Spanish: Cambiar la piel al azar; Cambiar esta letra al azar; Cambiar la pieza al azar.

- **Hint:** English: keeps your settings. Spanish: conserva los valores.
- **Use:** English: In a grid of variants the same act is “Another set at random”. Spanish: En una cuadrícula de variantes, lo mismo se llama «Otra camada al azar».
- **Final place:** In the Skin group, in the letter group of a piece, and in the bar of the piece.
- **Answer to the objections:** «Otra variante» falls for everyone: it sounds as if it adds one, and it replaces. Randomize or Shuffle was open. Settled by ruling 11 (ties.md). [L115]
- **Today:** «Otra versión» (`group.piel.reroll`, `apps/web/src/components/SkinSection.tsx:59`); «Nueva tirada» (`panel.criadero.reroll`, `apps/web/src/modes/Criadero.tsx:271`); «Otra» (`group.lt.letter.seed`, `apps/web/src/components/LetteringInspector.tsx:237`)
- **The draft proposed:** English: Randomize; More variants (grid). Spanish: Otra variante; otra camada (Criadero).
- **Why:** Nueva tirada, Nueva camada, Otra versión, Otra, Nueva semilla and Otra semilla for one act (F18). [F18, randomize, seed]
- **Instead:** «Al azar»: FontForge's rendering of Randomize.
- **Strongest objection:** «Otra variante» of a skin or of one letter sounds as if it adds one; in the Criadero two buttons still make a litter.
- **Confidence:** medium in English; low in Spanish

### P116. Applying: seven verbs

`merge`

**Amended.** English: Apply; Accept. Spanish: Aplicar; Aceptar.

- **Use:** English: Accept, only for a proposal. Spanish: «Aceptar», solo para una propuesta.
- **Answer to the objections:** The two verbs stand. When a skin is already on, the button says what goes: "Replace {old} with {new}" / «Cambiar {anterior} por {nueva}». [L116]
- **Today:** «Poner {piel}» (`group.piel.apply`, `apps/web/src/components/SkinSection.tsx:53`); «Aplicar» (`mode.variations.apply`, `apps/web/src/modes/Variations.tsx:119`); «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «Vestir con {piel}… / Ajustar la piel {piel}» (`command.skin`, `apps/web/src/components/CommandPalette.tsx:77`)
- **The draft proposed:** English: Apply; Accept (a proposal). Spanish: Aplicar; Aceptar (una propuesta). (The english wording is proposed here, not taken from the study.)
- **Why:** Aplicar, Poner, Vestir con, Aceptar, Adoptar, Conservar and Usar make the person ask whether something else happens (F18). [F18, apply-accept]
- **Instead:** Keep «Poner» and «Quitar» for skins: A natural pair.
- **Strongest objection:** English "Apply" has no entry in its study.
- **Confidence:** medium

### P117. The same group buttons mean «may vary» and «stays fixed»

`split`

**Amended.** English: What may change; What stays fixed. Spanish: Lo que puede cambiar; Lo que se queda fijo.

- **Accessible name:** English: {group} may change; Keep {group} fixed. Spanish: {group} puede cambiar; Dejar fijo: {group}.
- **Answer to the objections:** The labels are needed in each button because the group is heard once. They do not cure the opposite meaning of "pressed": the plan must give both tools one sense. The option texts need ids apart from their labels. [L117]
- **Today:** «Proporciones / Color / Forma / Remates / Ritmo» (`mode.variations.groups`, `apps/web/src/modes/Variations.tsx:106`); «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`)
- **The draft proposed:** English: May change: …; Keep fixed: …. Spanish: Puede variar: …; Dejar fijo: …. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Pressed has opposite senses in the two tools; «Fijar» also pins the comparison point. [F11, comparison-point]
- **Instead:** One sense in both: Solves it at the root; changes behaviour.
- **Strongest objection:** The labels do not cure the opposite states.
- **Confidence:** high on the problem

### P118. Locking a letter also locks the family

`behaviour-note`

**Recorded for the plan.** English: Keeping “{char}” fixed also keeps its thickness, serifs, terminals and heights. Spanish: Al dejar fija la «{char}» también se quedan su grosor, sus serifas y terminales y sus alturas.

- **Final place:** At the click.
- **Answer to the objections:** It must be said at the click, not in a tooltip. [L118]
- **Today:** «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Fixing one letter freezes thickness, terminals, serifs and heights; it is told only in a tooltip and afterwards. [F11]
- **Instead:** Say it before: Copy.
- **Strongest objection:** None known.
- **Confidence:** high

### P119. «Variación»: amount, tile and light

`split`

**Amended.** English: Amount of change; Variant; Light drift. Spanish: Cuánto cambian; Variante; Giro de la luz.

- **Answer to the objections:** The open third use is supplied by two reviewers. «Cantidad de cambio» is stiffer and says no more. [L119]
- **Today:** «Variación» (`mode.variations.amount`, `apps/web/src/modes/Variations.tsx:103`); «Variación» (`group.lt.acabado.variation`, `packages/lettering/src/schema.ts:151`)
- **The draft proposed:** English: Amount of change; variant; (finish) open. Spanish: Cuánto cambian; variante; (acabado) por decidir. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three referents for one word (F22). [F22, generation-vocabulary]
- **Strongest objection:** Own wording.
- **Confidence:** medium

### P120. «Interpolar» two designs

`rename`

**Accepted.** English: Blend. Spanish: Mezclar.

- **Answer to the objections:** The noun for the panel's title is "Blend of {a} and {b}" / «Mezcla de {a} y {b}». [L120]
- **Today:** «Interpolar» (`mode.variations.interp`, `apps/web/src/modes/Variations.tsx:120`)
- **The draft proposed:** English: Blend. Spanish: Mezclar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Interpolating masters is what the axis does.
- **Instead:** Keep «Interpolar»: It is the same operation.
- **Strongest objection:** Own wording; low severity.
- **Confidence:** low

### P121. «La pieza» said of a typeface

`rename`

**Amended.** English: the typeface; the piece. Spanish: la tipografía; la pieza.

- **Use:** English: A whole sentence for each. Spanish: Una frase entera para cada una.
- **Answer to the objections:** Right; the shared text needs a choice inside a whole message, not a spliced noun. [L121]
- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **The draft proposed:** English: typeface. Spanish: la tipografía.
- **Why:** The Criadero of typefaces speaks of «la pieza»; both studies forbid it. [F05, piece, criadero]
- **Strongest objection:** Shared texts need two versions.
- **Confidence:** high

### P122. The parameters stay editable beside the Criadero

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. The panel of the typeface must behave as the inspector of the piece does while breeding. [L122]
- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The piece inspector hides its controls there; the panel of the typeface does not. [F19]
- **Strongest objection:** None known.
- **Confidence:** medium

### P123. Tooltip of «Proponer» sends to a place that does not exist

`rename`

**Replaced.** English: Create a proposal. Spanish: Crear una propuesta.

- **Line in view:** English: Nothing changes until you accept it. Spanish: Nada cambia hasta que la aceptes.
- **Answer to the objections:** The text no longer depends on a place that does not exist yet under that name. While the button is disabled its reason must be in view. [L123]
- **Today:** «Proponer» (`panel.criadero.propose`, `apps/web/src/modes/Criadero.tsx:277`)
- **The draft proposed:** English: Propose: it will wait in Proposals. Spanish: Proponer: espera en Propuestas. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It says «Propuestas» and they are in «Agentes» (F02). [F02, proposals-place, proposal]
- **Instead:** Change the text to «Agentes»: Until the place is renamed.
- **Strongest objection:** Right only once that place is called so.
- **Confidence:** high

### P124. Comparison of a child with its parent

`term`

**Amended.** English: Variant {number} beside its parent; Variant {number} beside the current typeface. Spanish: Variante {number} junto a su padre; Variante {number} junto a la tipografía actual.

- **Answer to the objections:** With the current design as parent today's sentence is false, so there are two messages. The visible title and the name must be the same text, without «#». [L124]
- **Today:** «Cría #{n} junto a su padre» (`dialog.criadero.compare`, `apps/web/src/modes/Criadero.tsx:88`)
- **The draft proposed:** English: Variant {n} beside its parent. Spanish: Variante {n} junto a su padre. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Follows the vocabulary of the Criadero. [generation-vocabulary]
- **Instead:** Keep «Cría»: Consistent with «Camada».
- **Strongest objection:** None known.
- **Confidence:** medium

## Export mode (today «Release»)

### P125. Card «Revisión»

`rename` · **contested**

**Amended.** English: Design checks. Spanish: Comprobaciones del diseño.

- **Answer to the objections:** Conceded: «Comprobaciones» alone contains «Comprobaciones de los archivos». [L125]
- **Today:** «Revisión» (`card.review`, `apps/web/src/components/Review.tsx:110`)
- **The draft proposed:** English: Design checks. Spanish: Comprobaciones.
- **Why:** Three systems judge with overlapping words (F17); both studies keep one for automatic tests. «Revisión» is also a person's act and a saved state. [F17, checks]
- **Instead:** «Revisión»: Current; natural before exporting. «Auditoría»: Patens, TypeType; sounds like inspectors.
- **Strongest objection:** Thin Spanish evidence (1 for, 5 for rivals); the card also mixes the effects of changes.
- **Confidence:** medium

### P126. Card «Control de calidad» / «QA»

`rename` · **contested**

**Amended.** English: File checks. Spanish: Comprobaciones de los archivos.

- **Answer to the objections:** The plural is exact, since each export makes several files. OTS and Font Bakery stay named in the detail. [L126]
- **Today:** «Control de calidad» (`card.qa`, `apps/web/src/modes/Release.tsx:141`); «Ejecutar QA (OTS + Font Bakery)» (`command.qa`, `apps/web/src/components/CommandPalette.tsx:72`); «Ejecutar QA» (`card.qa.run`, `apps/web/src/modes/Release.tsx:143`)
- **The draft proposed:** English: File checks. Spanish: Comprobaciones del archivo.
- **Why:** Five names for one task; quality is a judgement the tools do not make. [F17, checks]
- **Instead:** «QA»: Known to engineers; in the agent role.
- **Strongest objection:** The tools (OTS, Font Bakery) must still be named in the detail.
- **Confidence:** medium

### P127. Levels «Impide publicar / Conviene revisar / Para saber / En orden»

`rename` · **contested**

**Replaced.** English: Blocks export; Worth a look; For your information; OK. Spanish: Impide exportar; Conviene revisar; Para saber; En orden.

- **Answer to the objections:** The Spanish change is withdrawn: today's phrases say what to do, and «Errores» would accuse a deliberate drawing. Only «publicar» becomes «exportar». The tool's own FAIL and WARN stay in the detail. [L127]
- **Today:** «Impide publicar» (`card.review.block`, `apps/web/src/components/Review.tsx:113`); «Conviene revisar» (`card.review.warn`, `apps/web/src/components/Review.tsx:115`)
- **The draft proposed:** English: Blocks export; Worth a look; For your information; OK. Spanish: Errores; Advertencias; Información; Correcto.
- **Why:** «Publicar» goes with «Release»; FAIL and WARN are raw. [F17, severity-scale]
- **Instead:** «Impide exportar» and the other phrases as today: Partners of the English and already understood.
- **Strongest objection:** The two languages would speak in different registers.
- **Confidence:** medium

### P128. «Fijar ahora» / «Desde lo fijado»

`rename` · **contested**

**Replaced.** English: Compare from now on; Compare with when you opened it. Spanish: Comparar desde ahora; Comparar con cuando la abriste.

- **Answer to the objections:** «Marcar este punto» in a program full of points reads as choosing a node, and "pin" says neither what nor why. The verb says what the button does. A note adds that it does not save. [L128]
- **Today:** «Fijar ahora» (`card.review.pin`, `apps/web/src/components/Judge.tsx:52`); «Fijar ahora: comparar los avisos desde aquí» (`command.pin`, `apps/web/src/components/CommandPalette.tsx:65`); «Soltar» (`card.review.unpin`, `apps/web/src/components/Judge.tsx:51`); «Desde que la abriste ({hora}) / Desde lo fijado ({hora})» (`card.review.reference`, `apps/web/src/components/Judge.tsx:50`)
- **The draft proposed:** English: Compared with when you opened it / the pinned state; Pin current state. Spanish: Comparar con: cuando la abriste / el punto marcado; Marcar este punto.
- **Why:** It does not say what is fixed, and «fijar» also locks traits; the palette explains what the button does not. [F12, comparison-point]
- **Instead:** «Fijar punto de comparación»: Keeps the verb, adds the object.
- **Strongest objection:** No primary source for the Spanish labels.
- **Confidence:** medium in English; low in Spanish

### P129. Effects of changes apart from the checks

`split`

**Amended.** English: Effects of the changes; Worse; Better. Spanish: Efecto de los cambios; Peor; Mejor.

- **Answer to the objections:** The split stands. The headings take one grammar, and "your" leaves for the reason given in P076. [L129]
- **Today:** «Revisión» (`card.review`, `apps/web/src/components/Review.tsx:110`); «Empeora / Mejora» (`panel.agents.card.effects`, `apps/web/src/components/Judge.tsx:106`)
- **The draft proposed:** English: Effects of your changes: Worse, Better. Spanish: Efecto del cambio: Empeora, Mejora.
- **Why:** The card mixes static checks with what a change made worse; the same findings are «avisos» on the canvas. [F17, effects-of-change]
- **Instead:** One list, two headings: Keeps a single place to look.
- **Strongest objection:** Two lists before exporting.
- **Confidence:** medium

### P130. Pending lines that lead nowhere

`move`

**Amended.** English: Go to “{field}”. Spanish: Ir a «{field}».

- **Final place:** A link in each pending line, to Font info.
- **Answer to the objections:** Three buttons with the same words cannot be told apart in a list. [L130]
- **Today:** «Conviene revisar» (`card.review.warn`, `apps/web/src/components/Review.tsx:115`)
- **The draft proposed:** English: Go to the field. Spanish: Ir al campo. Place: A link in each pending line. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Licence, code and author are listed without a link to the field (F13). [F13]
- **Instead:** Move the metadata here: Then no link is needed.
- **Strongest objection:** None known.
- **Confidence:** high

### P131. The comparison point near what it governs

`move`

**Amended.** English: Compared with: when you opened it; Compared with: {time}. Spanish: Comparado con: cuando la abriste; Comparado con: {time}.

- **Final place:** Where the effects of the changes are shown.
- **Answer to the objections:** A state, not a command; the command is P128. [L131]
- **Today:** «Fijar ahora» (`card.review.pin`, `apps/web/src/components/Judge.tsx:52`)
- **The draft proposed:** English: Compared with…. Spanish: Comparar con…. Place: Where the effects of changes are shown.
- **Why:** A small grey text in one mode sets what the counts of every other mode mean. [F12, comparison-point]
- **Instead:** Repeat it in the notices: No move.
- **Strongest objection:** Little space where the notices are.
- **Confidence:** medium

### P132. Card «Release web» and button «Generar release»

`rename`

**Amended.** English: Font files; Export fonts. Spanish: Archivos de fuente; Exportar fuentes.

- **Hint:** English: Replaces the files of {date}. Spanish: Reemplaza los archivos del {date}.
- **Answer to the objections:** The names stand. The hint tells the truth of today's code. The plan must build the new set before removing the old one. [L132]
- **Today:** «Release web» (`card.release`, `apps/web/src/modes/Release.tsx:168`); «Generar release» (`card.release.build`, `apps/web/src/modes/Release.tsx:170`)
- **The draft proposed:** English: Font files; Export fonts. Spanish: Archivos de fuente; Exportar fuentes. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The card also makes the TTF for desktop, and mixes two languages. [F16, export]
- **Instead:** «Exportar» for both: One word for tab, card and button.
- **Strongest objection:** Whoever wants only the web files must be told what comes out.
- **Confidence:** high

### P133. «Abrir specimen»

`rename`

**Accepted.** English: Open specimen. Spanish: Abrir espécimen.

- **Answer to the objections:** The accent and the plural «especímenes» are noted for the catalog. [L133]
- **Today:** «Abrir specimen» (`card.release.specimen`, `apps/web/src/modes/Release.tsx:193`)
- **The draft proposed:** English: Open specimen. Spanish: Abrir espécimen. (The english wording is proposed here, not taken from the study.)
- **Why:** The Spanish form is attested by three sources. [F16, specimen]
- **Instead:** «Muestra»: For a quick render.
- **Strongest objection:** None known.
- **Confidence:** high

### P134. Card «Redonda y cursiva»

`term`

**Amended.** English: Upright and italic. Spanish: Redonda y cursiva.

- **Hint:** Spanish: En otros programas: romana e itálica.
- **Answer to the objections:** The pair stands; the hint gives readers in Mexico their words. "Normal" would name the Regular weight. [L134]
- **Today:** «Redonda y cursiva» (`card.pair`, `apps/web/src/modes/Release.tsx:103`)
- **The draft proposed:** English: Upright and italic. Spanish: Redonda y cursiva.
- **Why:** Both studies give the pair in these words. [upright, italic]
- **Instead:** Roman and italic: "Roman" is also a script, a serif and a start.
- **Strongest objection:** None known.
- **Confidence:** high

## Lettering

### P135. Inspector «Lettering»

`term` · **contested**

**Amended.** English: Piece. Spanish: Pieza.

- **Accessible name:** English: Piece parameters. Spanish: Parámetros de la pieza.
- **Answer to the objections:** The title stands. The region needs the longer name because a select on the same screen is also called Piece. [L135]
- **Today:** «Lettering» (`panel.lt`, `apps/web/src/components/LetteringInspector.tsx:35`)
- **The draft proposed:** English: Piece. Spanish: Pieza.
- **Why:** Once the workspace is Lettering, its inspector holds the parameters of one piece; the title would repeat the tab. [F05, lettering, piece]
- **Instead:** Keep «Lettering»: No change. Parameters / «Parámetros»: Partner of the panel of the typeface.
- **Strongest objection:** Own reading of the studies; neither names the inspector.
- **Confidence:** low

### P136. «Fuente de letras»

`split` · **contested**

**Amended.** English: Letters: From a typeface, Organic, Liquid. Spanish: Letras: De una tipografía, Orgánicas, Líquidas.

- **Answer to the objections:** «Letras de: Líquida» is broken Spanish. The options are now whole phrases that agree with «letras». "Font" is avoided as an option because the source is a project, not a file. [L136]
- **Today:** «Orgánico (pincel) / Líquida / {tipografías}» (`panel.lt.bar.source`, `apps/web/src/modes/Lettering.tsx:141`)
- **The draft proposed:** English: Letters from: Font, Organic, Liquid. Spanish: Letras de: …. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** The source may not be a font; species and typefaces share one list without headings. [species]
- **Instead:** «Especie» as the label: The Spanish study keeps the noun; no control shows the word today.
- **Strongest objection:** Own Spanish wording; the Spanish study recommends another solution.
- **Confidence:** medium

### P137. Group «Trazado»

`rename` · **contested**

**Replaced.** English: Layout. Spanish: Disposición.

- **Answer to the objections:** Conceded: the group cannot take the name of its first control. [L137]
- **Today:** «Trazado» (`group.lt.trazado`, `apps/web/src/components/LetteringInspector.tsx:99`)
- **The draft proposed:** English: (open). Spanish: Línea base.
- **Why:** «Trazado» is a vector path in the trade; the group lays out the word. [F15, path, baseline]
- **Instead:** «Recorrido»: The study's other option. «Disposición»: Would also cover tracking, case and mirror; not studied.
- **Strongest objection:** The group also holds tracking, case and symmetry; and its first control is already «Línea base».
- **Confidence:** medium against the old name; low on the new

### P138. Group «Lienzo» of a piece

`rename` · **contested**

**Amended.** English: Artboard. Spanish: Tamaño y margen.

- **Answer to the objections:** «Formato» sits a few centimeters from the buttons that export SVG, PNG and PDF. «Tamaño del lienzo» would bring back «lienzo», kept for the drawing area. [L138]
- **Today:** «Lienzo» (`group.lt.lienzo`, `apps/web/src/components/LetteringInspector.tsx:171`); «Margen» (`group.lt.lienzo.padding`, `apps/web/src/components/LetteringInspector.tsx:174`)
- **The draft proposed:** English: Artboard. Spanish: Formato.
- **Why:** Both studies keep canvas / «lienzo» for the drawing area; its «Margen» is a border, not a sidebearing. [F22, piece-frame, canvas]
- **Instead:** «Tamaño y márgenes»: The study's other option.
- **Strongest objection:** "Artboard" and «Formato» are not partners; both rest on passing remarks or one source.
- **Confidence:** medium in English; low in Spanish

### P139. «Composición» for one work

`merge`

**Accepted.** English: Piece; New piece. Spanish: Pieza; Nueva pieza.

- **Answer to the objections:** Inside the Lettering workspace the noun is enough; outside it, "lettering piece" / «pieza de lettering». [L139]
- **Today:** «{nombre} / + Nueva…» (`panel.lt.bar.piece`, `apps/web/src/modes/Lettering.tsx:118`); «Nombre de la composición» (`panel.lt.empty.name`, `apps/web/src/modes/Lettering.tsx:73`); «Nueva pieza / Componer con {familia}» (`panel.lt.empty`, `apps/web/src/modes/Lettering.tsx:69`); «[bar of the piece, no visible name]» (`panel.lt.bar`, `apps/web/src/modes/Lettering.tsx:117`)
- **The draft proposed:** English: Piece; New piece. Spanish: Pieza; Nueva pieza.
- **Why:** The select and the form say «composición», the column and the messages «pieza» (F05). [F05, piece]
- **Instead:** «Lettering» as a noun: «un lettering»: Common in Spanish speech; the English study forbids "a lettering".
- **Strongest objection:** «Pieza» says nothing alone.
- **Confidence:** high

### P140. Creating a piece hidden in a select

`move`

**Accepted.** English: New piece. Spanish: Nueva pieza.

- **Final place:** A button beside the select.
- **Answer to the objections:** Accepted by all; a select that creates something also fires while one moves through it by keyboard. [L140]
- **Today:** «{nombre} / + Nueva…» (`panel.lt.bar.piece`, `apps/web/src/modes/Lettering.tsx:118`)
- **The draft proposed:** English: New piece. Spanish: Nueva pieza. Place: A button beside the select.
- **Why:** «+ Nueva…» is an option of a list, and nothing says that pieces cannot be renamed, duplicated or deleted. [F20, piece]
- **Instead:** Leave it and explain: Copy only.
- **Strongest objection:** Deleting pieces is new work.
- **Confidence:** medium

### P141. «Crear» stays disabled without a reason

`behaviour-note`

**Recorded for the plan.** English: Use lowercase letters, digits and hyphens, without accents or spaces. Spanish: Usa minúsculas, cifras y guiones, sin acentos ni espacios.

- **Final place:** Beside the field.
- **Answer to the objections:** Agreed. Until any name is accepted and the id derived from it, the rule must be in view and tied to the field. [L141]
- **Today:** «Nombre de la composición» (`panel.lt.empty.name`, `apps/web/src/modes/Lettering.tsx:73`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** A name with accents, spaces or capitals disables the button with no message. [F20, piece]
- **Instead:** Accept the name and derive the id: Best for the person.
- **Strongest objection:** Names are file names in saved projects. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P142. The finish is chosen in one place and adjusted in another

`merge`

**Amended.** English: Finish. Spanish: Acabado.

- **Final place:** Chosen and adjusted in the inspector.
- **Answer to the objections:** The name stands and the split must end: choice and settings together. [L142]
- **Today:** «Mono / Grabado / Plata / Cromo / Cromo líquido» (`panel.lt.bar.finish`, `apps/web/src/modes/Lettering.tsx:147`); «Acabado» (`group.lt.acabado`, `apps/web/src/components/LetteringInspector.tsx:149`)
- **The draft proposed:** English: Finish. Spanish: Acabado.
- **Why:** Both are called «Acabado», at opposite ends of the screen; both studies keep the name. [finish]
- **Instead:** Bring the choice to the inspector: One place.
- **Strongest objection:** The bar loses its quickest control.
- **Confidence:** medium

### P143. Finish «Mono»

`rename`

**Amended.** English: Flat color. Spanish: Color plano.

- **Answer to the objections:** "Solid" is also what the letters of the parameter Construction are, and Silver and Chrome are solid as well. The finish is one flat color. The id mono stays. [L143]
- **Today:** «Mono / Grabado / Plata / Cromo / Cromo líquido» (`panel.lt.bar.finish`, `apps/web/src/modes/Lettering.tsx:147`)
- **The draft proposed:** English: Solid. Spanish: open.
- **Why:** Reads as monospaced or monoline. [F22, finish]
- **Instead:** «Plano»: The word the Spanish study uses when it lists the finishes; not a recommendation.
- **Strongest objection:** The id mono stays.
- **Confidence:** medium

### P144. The seed button: a bare number

`rename`

**Amended.** English: Breed variants (seed {seed}); Shuffle the piece (seed {seed}). Spanish: Criar variantes (semilla {seed}); Cambiar la pieza al azar (semilla {seed}).

- **Use:** English: Two buttons, each with one effect; neither changes when a letter is chosen. Spanish: Dos botones, cada uno con un solo efecto; ninguno cambia al elegir una letra.
- **Final place:** In the bar of the piece: two buttons instead of a number.
- **Answer to the objections:** A button must say what it does, and this one does two things, so today it needs two names. The seed stays in view as a detail. [L144]
- **Today:** «{semilla}» (`panel.lt.bar.seed`, `apps/web/src/modes/Lettering.tsx:152`)
- **The draft proposed:** English: Seed {n}. Spanish: Semilla {n}.
- **Why:** Its exposed name is «11»; one click opens the Criadero or, with a letter chosen, redraws the whole piece (F08). [F08, seed]
- **Instead:** Two buttons: Randomize and Criadero: One effect each.
- **Strongest objection:** The word does not cure the two effects.
- **Confidence:** high

### P145. One button, two effects

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. The plan must make two buttons, one for each effect, and stop the result from depending on whether a letter is chosen. [L145]
- **Today:** «{semilla}» (`panel.lt.bar.seed`, `apps/web/src/modes/Lettering.tsx:152`); «Criadero» (`panel.lt.bar.criadero`, `apps/web/src/modes/Lettering.tsx:160`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** What it does depends on whether a letter happens to be chosen, and the key R does something else. [F08, seed]
- **Instead:** Always redraw; leave the Criadero to its own button: Own suggestion; no source.
- **Strongest objection:** Work can be lost to a click, though it can be undone.
- **Confidence:** high

### P146. «Peso» of a piece

`rename`

**Accepted.** English: Stroke thickness. Spanish: Grosor del trazo.

- **Answer to the objections:** Its rivals moved: the field for chosen points is "Thickness at these points" (P033), so the words name one thing. [L146]
- **Today:** «Peso» (`group.lt.estilo.weight`, `packages/lettering/src/schema.ts:94`)
- **The draft proposed:** English: Stroke thickness. Spanish: Grosor del trazo.
- **Why:** A fraction (0.09) under the word of the axis and, today, of the stem (F01). [F01, stroke-thickness-piece]
- **Instead:** Stroke weight: Figma; brings "weight" back. «Ancho del trazo»: FontForge, BirdFont; «ancho» is taken.
- **Strongest objection:** Short form «Grosor» is also used by a skin.
- **Confidence:** high

### P147. Groups «Estilo» and «Líquida» are the same thing

`merge`

**Amended.** English: Organic letters; Liquid letters. Spanish: Letras orgánicas; Letras líquidas.

- **Answer to the objections:** The heading needs its noun. [L147]
- **Today:** «Estilo» (`group.lt.estilo`, `packages/lettering/src/species/index.ts:45`); «Líquida» (`group.lt.liquida`, `packages/lettering/src/species/index.ts:53`)
- **The draft proposed:** English: {name of the species}. Spanish: {nombre de la especie}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The parameters of a species are titled «Estilo» in one and with its name in the other; «estilo» is a member of a family. [species, style]
- **Instead:** «Estilo» in both: Clashes with the trade term.
- **Strongest objection:** None known.
- **Confidence:** medium

### P148. Names «Orgánico» and «Líquida»

`term`

**Amended.** English: Organic; Liquid. Spanish: Orgánicas; Líquidas.

- **Answer to the objections:** Two genders in one list limp. The plural agrees with «letras», the label above (P136). [L148]
- **Today:** «Líquida» (`group.lt.liquida`, `packages/lettering/src/species/index.ts:53`); «Orgánico (pincel) / Líquida / {tipografías}» (`panel.lt.bar.source`, `apps/web/src/modes/Lettering.tsx:141`)
- **The draft proposed:** English: Organic; Liquid. Spanish: Orgánico; Líquida.
- **Why:** Options named by what they look like; both studies use them. [species]
- **Strongest objection:** Different gender in Spanish.
- **Confidence:** medium

### P149. Two symmetries, two growths, two webs

`split`

**Amended.** English: Growth of this letter; Growth of the piece; Mirror: Off, On; Paired branches. Spanish: Crecimiento de esta letra; Crecimiento de la pieza; Espejo: No, Sí; Ramas en pareja.

- **Answer to the objections:** The scope is written as whole labels, and the two symmetries get two names, since one mirrors the word and the other pairs branches. [L149]
- **Today:** «Espejo: Libre / Simétrico» (`group.lt.trazado.mirror`, `apps/web/src/components/LetteringInspector.tsx:122`); «Crecimiento» (`group.lt.estilo.grow`, `packages/lettering/src/schema.ts:90`); «Extensión» (`group.lt.liquida.extend`, `packages/lettering/src/liquid/style.ts:48`); «Entradas» (`group.lt.liquida.entries`, `packages/lettering/src/liquid/style.ts:49`); and 1 more in the JSON
- **The draft proposed:** English: Say the scope: this letter / the whole piece. Spanish: Decir el ámbito: esta letra / toda la pieza. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** With a letter chosen, two sliders «Crecimiento» and two «Telaraña» are on screen; «Simétrico» and «Simetría» are different things. [F22]
- **Instead:** Headings do it already: If they stay in view.
- **Strongest objection:** Longer labels; not studied.
- **Confidence:** medium

### P150. «Capitular»

`rename`

**Accepted.** English: First letter size. Spanish: Tamaño de la primera letra.

- **Answer to the objections:** «Inicial» alone reads as "at the start" as much as "first letter"; the knob is a size. [L150]
- **Today:** «Capitular» (`group.lt.trazado.lead`, `apps/web/src/components/LetteringInspector.tsx:111`)
- **The draft proposed:** English: First letter size. Spanish: Tamaño de la primera letra. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A «capitular» is a drop cap; this only scales the first letter.
- **Instead:** Keep it: Close, and short.
- **Strongest objection:** Own wording; longer.
- **Confidence:** medium

### P151. Controls active where they do nothing

`behaviour-note`

**Recorded for the plan.** No wording: a defect of behavior for the plan.

- **Answer to the objections:** Agreed. Hide or disable each control where the finish does not use it, and say why. [L151]
- **Today:** «Intensidad» (`group.lt.acabado.intensity`, `apps/web/src/components/LetteringInspector.tsx:150`); «Grano» (`group.lt.acabado.grain`, `apps/web/src/components/LetteringInspector.tsx:151`); «Alcance» (`group.lt.estilo.reach`, `packages/lettering/src/schema.ts:103`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Intensity with Mono, grain with Mono and Engraved, and reach with field at 0 stay active. [F22, finish]
- **Instead:** Hide or disable them: As other finishes do.
- **Strongest objection:** None known.
- **Confidence:** high

### P152. Ways to change the form of a letter

`merge`

**Amended.** English: Forms of “{char}”; Shuffle this letter. Spanish: Formas de «{char}»; Cambiar esta letra al azar.

- **Answer to the objections:** The first half stands. The second follows P115 and says its object. [L152]
- **Today:** «Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa}» (`panel.lt.rail.form`, `apps/web/src/components/FormStrip.tsx:12`); «Otra» (`group.lt.letter.seed`, `apps/web/src/components/LetteringInspector.tsx:237`); «Letra {1} · “{n}”» (`group.lt.letter`, `apps/web/src/components/LetteringInspector.tsx:234`)
- **The draft proposed:** English: Forms of {n}; Randomize. Spanish: Formas de {n}; Otra variante. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Forms, sprout, «Otra» and seed; two of them write the same field. [F18, randomize]
- **Strongest objection:** The studies cover only the draw.
- **Confidence:** medium

### P153. «Encargos»

`rename`

**Amended.** English: Letters to draw. Spanish: Letras por dibujar.

- **Answer to the objections:** "Missing letters" is also what the tester and the coverage report say of characters absent from a font. [L153]
- **Today:** «Encargos: {letra}» (`panel.lt.rail.orders`, `apps/web/src/components/Encargos.tsx:28`)
- **The draft proposed:** English: Missing letters. Spanish: Letras por dibujar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Does not say that nobody has drawn them; and the Spanish brief would be «descripción del encargo». [brief]
- **Instead:** Keep «Encargos: letras por dibujar»: The longer text already in the interface.
- **Strongest objection:** Own wording; the tool is list_commissions.
- **Confidence:** medium

### P154. «Partir de» / «Puntos de partida» of the liquid species

`split`

**Amended.** English: Presets. Spanish: Partir de.

- **Answer to the objections:** The Spanish on screen today is right and stays. It is a verb phrase and never a noun for the gallery, whose title is a question (P167). [L154]
- **Today:** «Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida» (`group.lt.liquida.presets`, `apps/web/src/components/LetteringInspector.tsx:133`)
- **The draft proposed:** English: Presets. Spanish: open.
- **Why:** They set the parameters of something that exists; the gallery starts whole typefaces. [preset, starting-point]
- **Instead:** «Partir de»: The visible words; only the accessible name collides.
- **Strongest objection:** No Spanish word proposed.
- **Confidence:** medium

### P155. «Convertir en tipografía» and «Aptitud»

`merge`

**Accepted.** English: Convert to typeface…; Can it be a typeface? Spanish: Convertir en tipografía…; ¿Puede ser una tipografía?

- **Answer to the objections:** Accepted by all. The dialog's name must be its visible title. [L155]
- **Today:** «Convertir en tipografía…» (`panel.lt.bar.convert`, `apps/web/src/modes/Lettering.tsx:169`); «¿Puede ser una tipografía?» (`dialog.fitness`, `apps/web/src/components/FitnessPanel.tsx:72`)
- **The draft proposed:** English: Convert to typeface…; Can it be a typeface?. Spanish: Convertir en tipografía…; ¿Puede ser una tipografía?. (The english wording is proposed here, not taken from the study.)
- **Why:** One path has a button, a title and an accessible name that differ. [typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P156. «461 ms» and a finish as a state

`rename`

**Amended.** English: Final image ready. Spanish: Imagen final lista.

- **Use:** English: The time of the last draw is removed. Spanish: Se quita el tiempo del último dibujo.
- **Answer to the objections:** «Versión» is taken by the font's field, and what is ready is an image. It must be a status that is announced. [L156]
- **Today:** «{461} ms» (`panel.lt.bar.time`, `apps/web/src/modes/Lettering.tsx:175`); «Plata / Plata (navegador) / Plata: error» (`panel.lt.bar.heavy`, `apps/web/src/modes/Lettering.tsx:176`)
- **The draft proposed:** English: (remove); Final render ready. Spanish: (quitar); Versión final lista. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A bare time serves a developer; the name of the finish means that the final image is ready (F14). [F14, finish]
- **Instead:** Keep the time in a hint: For whoever tunes a piece.
- **Strongest objection:** Own wording; «versión» again.
- **Confidence:** medium

### P157. Stage, conflict and letters of the piece

`term`

**Amended.** English: Piece “{piece}”; Letters of the piece. Spanish: Pieza «{piece}»; Letras de la pieza.

- **Answer to the objections:** The stage takes the name of the piece: "Canvas" would be the third on the page. [L157]
- **Today:** «[stage of the piece, no visible name]» (`panel.lt.stage`, `apps/web/src/modes/Lettering.tsx:256`); «El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios.» (`panel.lt.conflict`, `apps/web/src/modes/Lettering.tsx:373`); «Letras de la pieza» (`panel.lt.rail`, `apps/web/src/components/LetterRail.tsx:18`)
- **The draft proposed:** English: Canvas; (message); Letters of the piece. Spanish: Lienzo; (mensaje); Letras de la pieza. (The english wording is proposed here, not taken from the study.)
- **Why:** The names follow from piece and canvas; «rev» in the conflict follows the decision on revision. [canvas, piece, revision]
- **Strongest objection:** None known.
- **Confidence:** medium

## Proposals and agents

### P158. Proposals in one place called Proposals

`move` · **contested**

**Recorded for the plan.** English: Proposals. Spanish: Propuestas.

- **Final place:** One panel for the typeface or the piece in view, with the author on each card.
- **Answer to the objections:** Name and place are right; the order matters. Accepting on a typeface saves first and can be undone, and accepting on a piece reloads it and empties undo. The plan must make both behave alike before putting them side by side. Until then each place says where the other is. [L158]
- **Today:** «Agentes» (`panel.agents`, `apps/web/src/components/AgentPanel.tsx:167`); «Sin propuestas pendientes» (`panel.agents.empty`, `apps/web/src/components/AgentPanel.tsx:214`); «Propuestas» (`group.lt.propuestas`, `apps/web/src/components/LetteringInspector.tsx:54`)
- **The draft proposed:** English: Proposals. Spanish: Propuestas. Place: One panel for the typeface or the piece in view, with the author on each card.
- **Why:** Those of a typeface are under «Agentes» and those of a piece in its inspector; one says there are none while the other holds one (F02). [F02, proposals-place, proposal]
- **Instead:** Two places, each saying where the other is: No restructuring. Keep the place and add «Propuestas» to its title: Cheap: «Agentes y propuestas».
- **Strongest objection:** The studies support the name, not the merge; two stores lie behind.
- **Confidence:** high on the name; medium on one place

### P159. Panel «Agentes»

`term`

**Amended.** English: Agents. Spanish: Agentes.

- **Line in view:** English: AI assistants that propose changes. Spanish: Asistentes de IA que proponen cambios.
- **Answer to the objections:** The word is the product's and that of the tools; a line explains it to whoever meets it on the first screen. [L159]
- **Today:** «Agentes» (`panel.agents`, `apps/web/src/components/AgentPanel.tsx:167`); «Agente integrado sin configurar» (`panel.agents.setup`, `apps/web/src/components/AgentPanel.tsx:98`)
- **The draft proposed:** English: Agents. Spanish: Agentes. (The english wording is proposed here, not taken from the study.)
- **Why:** Kept only for talking to agents and setting them up. [F02, proposals-place]
- **Instead:** «Asistente»: Not studied.
- **Strongest objection:** Without a key it holds only a set-up text.
- **Confidence:** medium

### P160. Card «Propuesta: {título}»

`term`

**Amended.** English: Proposal: {title}. Spanish: Propuesta: {title}.

- **Accessible name:** English: Accept “{title}”; Reject “{title}”. Spanish: Aceptar «{title}»; Rechazar «{title}».
- **Answer to the objections:** Buttons repeat the title so that each card's can be told apart. Titles made by the lab must be said from a code: "Go back to revision {n}" / «Volver a la revisión {n}» instead of the stored «Restore rev 0». [L160]
- **Today:** «Propuesta: {título}» (`panel.agents.card`, `apps/web/src/components/AgentPanel.tsx:47`)
- **The draft proposed:** English: Proposal: {title}. Spanish: Propuesta: {título}.
- **Why:** Plain word, and the one of the tools; suggestion sounds like advice. [proposal]
- **Instead:** Suggestion / «Sugerencia»: Google Docs; the best-known model.
- **Strongest objection:** No type tool uses it.
- **Confidence:** medium-high in English; medium in Spanish

### P161. Flags over the canvas

`term`

**Amended.** English: Preview of the proposal: {title}. Spanish: Vista previa de la propuesta: {title}.

- **Line in view:** English: For one that restores a revision: This proposal can't be previewed: it goes back to revision {revision} and replaces the whole typeface. Spanish: Si recupera una revisión: Esta propuesta no se puede ver antes: vuelve a la revisión {revision} y reemplaza toda la tipografía.
- **Answer to the objections:** Conceded. The client applies every field of a patch but restore, so the canvas shows the current design under the title of a preview, and the card says that nothing changes. [L161]
- **Today:** «Vista previa de la propuesta: {título}» (`flag.proposal`, `apps/web/src/App.tsx:88`); «Propuesta de lettering de {autor}: {título}» (`flag.ltproposal`, `apps/web/src/modes/Lettering.tsx:381`)
- **The draft proposed:** English: Preview of the proposal: {title}. Spanish: Vista previa de la propuesta: {título}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** One wording for both workspaces. [proposal, preview]
- **Strongest objection:** None known.
- **Confidence:** medium

### P162. Reject where one accepts

`move`

**Recorded for the plan.** English: Accept; Close preview. Spanish: Aceptar; Cerrar la vista previa.

- **Accessible name:** English: Accept “{title}”; Close preview. Spanish: Aceptar «{title}»; Cerrar la vista previa.
- **Use:** English: No Reject on the flag for now. Spanish: Por ahora, sin «Rechazar» en el aviso.
- **Final place:** The card in the panel keeps Reject.
- **Answer to the objections:** Six reviewers want both answers together and one is right about today: rejecting is final, silent and cannot be undone. The plan must add a message with Undo, and then put Reject beside Accept. [L162]
- **Today:** «Aceptar» (`flag.proposal.accept`, `apps/web/src/App.tsx:92`); «Rechazar» (`group.lt.propuestas.reject`, `apps/web/src/components/LetteringInspector.tsx:60`)
- **The draft proposed:** English: Reject. Spanish: Rechazar. Place: The flag over the canvas, beside «Aceptar».
- **Why:** The flag of a typeface's proposal has only «Aceptar»; that of a piece has both, and another place shows an icon. [F02, proposal]
- **Instead:** Leave it out: rejecting deserves the full card: Slower on purpose.
- **Strongest objection:** A rejection by mistake.
- **Confidence:** high

### P163. Two «Agentes» at once

`merge`

**Accepted.** English: Agents. Spanish: Agentes.

- **Use:** English: One button. Spanish: Un solo botón.
- **Answer to the objections:** Accepted by all. [L163]
- **Today:** «Agentes» (`topbar.agents`, `apps/web/src/components/TopBar.tsx:240`); «Agentes» (`panel.agents.tab`, `apps/web/src/components/AgentPanel.tsx:153`)
- **The draft proposed:** English: Agents (one button). Spanish: Agentes (un botón). (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A tab at the edge and a button in the bar do the same, 60 px apart.
- **Instead:** Keep the tab: It is where the panel appears.
- **Strongest objection:** None known.
- **Confidence:** low

### P164. «Autónomo» and «Modo»

`rename`

**Amended.** English: Propose; Apply without asking. Spanish: Proponer; Aplicar sin preguntar.

- **Line in view:** English: New drawings still wait for you. Spanish: Los dibujos nuevos siguen esperando tu decisión.
- **Answer to the objections:** "Write" is about typing in a type program. The pair propose and apply is the product's own, and the note is true: drawings are always proposals. [L164]
- **Today:** «Proponer / Autónomo» (`panel.agents.mode`, `apps/web/src/components/AgentPanel.tsx:193`)
- **The draft proposed:** English: Propose / Write directly. Spanish: Proponer / Escribir sin preguntar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Only the tooltip says that it writes in the font without asking. [proposal]
- **Instead:** Keep «Autónomo» and show the sentence: Known in agent tools.
- **Strongest objection:** Own wording; the tools call it auto.
- **Confidence:** medium

### P165. Roles «Kerner» and «Auditor QA»; «harness», «diff»

`rename`

**Amended.** English: Art direction; Exploration; Drawing; Spacing & kerning; Engineering; Checks. Spanish: Dirección de arte; Exploración; Dibujo; Espaciado y kerning; Ingeniería; Comprobaciones.

- **Answer to the objections:** Naming the task avoids the English, the gender and "QA". Role ids do not change. [L165]
- **Today:** «Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA» (`panel.agents.role`, `apps/web/src/components/AgentPanel.tsx:190`); «Sin propuestas pendientes» (`panel.agents.empty`, `apps/web/src/components/AgentPanel.tsx:214`)
- **The draft proposed:** English: Spacer / kerner; QA auditor. Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** English in Spanish names (F16); «Espaciador / Kerner» follows the owner's documentation. [F16, kerning, checks]
- **Instead:** «Espaciado y kerning»; «Comprobaciones»: Name the task and not the person.
- **Strongest objection:** The roles are named in AGENTS.md; no study covers them.
- **Confidence:** low

### P166. Codes in proposals and checks

`rename`

**Amended.** English: Left sidebearing {from} → {to}; OpenType features. Spanish: Espacio lateral izquierdo {from} → {to}; Funciones OpenType.

- **Accessible name:** English: Left sidebearing: was {from}, now {to}. Spanish: Espacio lateral izquierdo: antes {from}, ahora {to}.
- **Answer to the objections:** Full names on screen, words for the arrow in what is heard. The contract with agents keeps its codes. [L166]
- **Today:** «Propuesta: {título}» (`panel.agents.card`, `apps/web/src/components/AgentPanel.tsx:47`)
- **The draft proposed:** English: Left sidebearing 0 → 5; OpenType features. Spanish: Espacio lateral izquierdo 0 → 5; Funciones OpenType.
- **Why:** Cards print «lsb», «rsb», «features» and brief keys; checks print «delta o nudge» (F16). [F16, sidebearing, opentype-feature]
- **Strongest objection:** Agents may match these texts: change what people read, not the contract.
- **Confidence:** high

## New typeface, italic, trash and dialogs

### P167. Gallery «¿De qué parte tu tipografía?»

`term` · **contested**

**Amended.** English: What does your typeface start from? Spanish: ¿De qué parte tu tipografía?

- **Answer to the objections:** A half phrase does not serve as the title of a dialog, and the question pairs with the Spanish. The dialog must be announced by it. [L167]
- **Today:** «¿De qué parte tu tipografía?» (`dialog.starts`, `apps/web/src/components/Starts.tsx:62`)
- **The draft proposed:** English: Start from…. Spanish: ¿De qué parte tu tipografía?.
- **Why:** A heading avoids the noun on which the studies disagree: Template against «punto de partida». [starting-point]
- **Instead:** Template: English study; an object with a name. «Punto de partida»: Spanish study; names the presets of a species today.
- **Strongest objection:** Agents and documentation still need a noun (list_starts).
- **Confidence:** medium

### P168. Start «Lienzo vacío»

`rename` · **contested**

**Amended.** English: Blank typeface. Spanish: Tipografía vacía.

- **Answer to the objections:** The section already says «Desde cero», so the card says what one gets, as in English. [L168]
- **Today:** «Lienzo vacío» (`dialog.starts.lienzo`, `packages/lettering/src/starts.ts:36`)
- **The draft proposed:** English: Blank typeface. Spanish: Desde cero.
- **Why:** A fourth sense of «lienzo»; both studies drop it. [F22, blank-typeface]
- **Instead:** «En blanco»: Usual for documents.
- **Strongest objection:** The section already has that heading: the card would repeat it.
- **Confidence:** medium

### P169. «Eliminar para siempre»

`rename` · **contested**

**Withdrawn: the draft's change is not made.** English: Delete forever. Spanish: Eliminar para siempre.

- **Answer to the objections:** The Spanish change is withdrawn: «para siempre» is plainer, is already on screen and is the exact pair of "forever". The visible label must stay whole inside the name: "Delete forever “{family}”" / «Eliminar para siempre «{family}»». [L169]
- **Today:** «Eliminar para siempre…» (`dialog.trash.erase`, `apps/web/src/components/Trash.tsx:193`)
- **The draft proposed:** English: Delete forever. Spanish: Eliminar definitivamente.
- **Why:** The words of the Google Drive help in each language. [F20, trash]
- **Instead:** Keep «para siempre»: Clearer, and the literal partner of the English.
- **Strongest objection:** Gains little.
- **Confidence:** low

### P170. «¿Para qué es?»: the free text

`split`

**Amended.** English: What is this typeface for? Spanish: ¿Para qué es esta tipografía?

- **Noun:** English: brief. Spanish: brief.
- **Answer to the objections:** Conceded: «encargo» leaves out whoever works on an idea of their own. The question stays with the free text; the switch is now «Uso previsto» (P053). [L170]
- **Today:** «¿Para qué es? (opcional; guía a los agentes)» (`dialog.starts.purpose`, `apps/web/src/components/Starts.tsx:80`)
- **The draft proposed:** English: Brief. Spanish: Descripción del encargo.
- **Why:** It is a text for the agents, not the switch that changes the checks (F06). [F06, brief]
- **Instead:** Keep the question and rename only the switch: Friendlier; the English study keeps "What is this typeface for?" as the prompt.
- **Strongest objection:** Longer and more formal; «encargo» already names missing letters.
- **Confidence:** high

### P171. Sections «Para leer», «Para titulares», «Experimentales»

`rename`

**Accepted.** English: For text; For display; Experimental. Spanish: Para texto; Para titulares; Experimentales.

- **Answer to the objections:** «Para leer» is warmer, but the sections sort by the values of the switch, and saying them in other words was the fault. [L171]
- **Today:** «Desde cero / Para leer / Para titulares / Experimentales» (`dialog.starts.section`, `apps/web/src/components/Starts.tsx:10`)
- **The draft proposed:** English: For text; For display; Experimental. Spanish: Para texto; Para titulares; Experimentales. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** They sort by the values of the switch in other words. [F06, intended-use]
- **Instead:** Keep «Para leer»: «Lectura» is good in a sentence.
- **Strongest objection:** «Para texto» is flatter.
- **Confidence:** medium

### P172. Starts that share a name with something else

`split`

**Amended.** English: Neutral sans; Humanist sans; Rounded sans; Slab serif; Old-style serif; Didone; Condensed sans; Blackletter; Prisma; Órbita; Sigilo; Espina; Osario. Spanish: Neutra; Humanista; Redondeada; Egipcia; Romana; Didona; Condensada; Fractura; Prisma; Órbita; Sigilo; Espina; Osario.

- **Use:** English: The last five are names and do not change. Spanish: Los cinco últimos son nombres y no cambian. Solo «Redonda» pasa a «Redondeada».
- **Answer to the objections:** Conceded: most are classes with an English name that every type designer uses. In Spanish it is the parameters and options that give way. Ids stay. [L172]
- **Today:** «Osario» (`dialog.starts.osario`, `packages/lettering/src/starts.ts:49`); «Sigilos» (`group.lt.estilo.sigils`, `packages/lettering/src/schema.ts:100`); «Fractura» (`dialog.starts.fractura`, `packages/lettering/src/starts.ts:47`); «Romana» (`dialog.starts.romana`, `packages/lettering/src/starts.ts:41`); and 1 more in the JSON
- **The draft proposed:** English: (open). Spanish: Osario, Sigilo, Fractura, Romana, Egipcia.
- **Why:** «Osario» is the skin «Hueso»; «Sigilo», «Fractura», «Romana» are also parameters or options. [F22, starting-point]
- **Instead:** Leave them: proper names in a gallery: Low severity.
- **Strongest objection:** Ids are saved; no study covers proper names.
- **Confidence:** low

### P173. Italic dialog

`term`

**Amended.** English: Create italic; Pair with its upright. Spanish: Crear cursiva; Emparejar con su redonda.

- **Answer to the objections:** "Join" is where strokes meet, and «Unir» suggests that two become one. The dialog and Slant must each mention the other: Slant gives an oblique, not an italic. [L173]
- **Today:** «Crear cursiva / Unir con su redonda» (`dialog.italic`, `apps/web/src/components/Italic.tsx:77`); «Inclinación» (`group.ritmo.knob.slant`, `packages/engine/src/params.ts:110`); «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» (`menu.project.pair`, `apps/web/src/components/TopBar.tsx:56`)
- **The draft proposed:** English: Create italic / Join with its upright. Spanish: Crear cursiva / Unir con su redonda. (The english wording is proposed here, not taken from the study.)
- **Why:** The pair is right; the dialog and the parameter Slant should each say that the other exists (slant gives an oblique). [italic, upright, slant]
- **Strongest objection:** None known.
- **Confidence:** high

### P174. Delete dialog

`term`

**Amended.** English: Move “{family}” to Trash. Spanish: Mover «{family}» a la papelera.

- **Answer to the objections:** The button keeps the family. The softer verb is safe only while the notice about pieces stays above it. [L174]
- **Today:** «Eliminar tipografía» (`dialog.delete`, `apps/web/src/components/Trash.tsx:111`); «Eliminar «{familia}»» (`dialog.delete.go`, `apps/web/src/components/Trash.tsx:128`)
- **The draft proposed:** English: Move to Trash. Spanish: Mover a la papelera.
- **Why:** The action can be undone, and both studies give these words. [F20, trash]
- **Instead:** Keep «Eliminar tipografía»: Direct; the trash is explained inside.
- **Strongest objection:** In a dialog about the pieces that use it, the softer verb may hide the effect.
- **Confidence:** medium

### P175. Trash dialog

`term`

**Amended.** English: Trash; Restore. Spanish: Papelera; Restaurar.

- **Line in view:** English: “{family}” is back as {id}, because another typeface uses {oldId}. Spanish: «{family}» está de vuelta como {id}, porque otra tipografía usa {oldId}.
- **Answer to the objections:** The words stand. "Restore" is not always "as it was": when the id is taken it comes back under another, and today's toast says nothing of it. [L175]
- **Today:** «Papelera» (`dialog.trash`, `apps/web/src/components/Trash.tsx:184`); «Recuperar» (`dialog.trash.restore`, `apps/web/src/components/Trash.tsx:192`)
- **The draft proposed:** English: Trash; Restore. Spanish: Papelera; Restaurar.
- **Why:** Same word in both studies and every general tool. [F20, trash]
- **Instead:** Bin: British English.
- **Strongest objection:** The folder _papelera keeps its name.
- **Confidence:** high

### P176. Trash visible before it holds anything

`move`

**Accepted.** English: Trash. Spanish: Papelera.

- **Final place:** Always in the project menu, with its count.
- **Answer to the objections:** No reviewer objected. [L176]
- **Today:** «Papelera» (`menu.project.trash`, `apps/web/src/components/TopBar.tsx:63`)
- **The draft proposed:** English: Trash. Spanish: Papelera. Place: Always in the project menu, with its count.
- **Why:** Whoever looks for it before deleting finds it only in the palette. [F20, trash]
- **Instead:** Leave it absent: Shorter menu.
- **Strongest objection:** An empty place in the menu.
- **Confidence:** low

### P177. Empty lab screen

`term`

**Accepted.** English: No typefaces yet. Spanish: No hay ninguna tipografía.

- **Answer to the objections:** No reviewer objected. [L177]
- **Today:** «No hay ninguna tipografía» (`emptylab`, `apps/web/src/components/Trash.tsx:205`)
- **The draft proposed:** English: No typefaces yet. Spanish: No hay ninguna tipografía. (The english wording is proposed here, not taken from the study.)
- **Why:** No flag. [typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P178. Dialogs «Completar alfabeto» and «Añadir glifo»

`term`

**Amended.** English: Complete the alphabet; Add glyph. Spanish: Completar el alfabeto; Añadir glifo.

- **Answer to the objections:** The article is needed in Spanish, and in English it stops "complete" from reading as an adjective. "Add character" is false for alternates and ligatures; the field shows examples, among them €. [L178]
- **Today:** «Completar alfabeto» (`dialog.complete`, `apps/web/src/components/Complete.tsx:138`); «Añadir glifo» (`dialog.addglyph`, `apps/web/src/components/AddGlyph.tsx:50`); «{letra}: dibujada / de partes / de perillas» (`dialog.complete.tile`, `apps/web/src/components/Complete.tsx:65`); «Nombre» (`dialog.addglyph.name`, `apps/web/src/components/AddGlyph.tsx:54`)
- **The draft proposed:** English: Complete alphabet; Add glyph. Spanish: Completar alfabeto; Añadir glifo. (The english wording is proposed here, not taken from the study.)
- **Why:** The names say the task; inside, «de perillas» follows the change to parameters and the name field needs examples in view. [glyph, parameter]
- **Instead:** «Completar letras»: Not only the alphabet.
- **Strongest objection:** None known.
- **Confidence:** medium
