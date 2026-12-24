# Proposals (draft)

178 proposals, 49 of them contested: 67 `rename`, 38 `term`, 20 `merge`, 20 `behaviour-note`, 17 `move`, 16 `split`. Each is one change to accept or refute. They come from `glossary.json` and `interface-map.json`; the JSON version (`proposals.json`) lists every item covered, with its flags.

- `term`: a name that is given or kept. `behaviour-note`: a defect that is not copy, recorded and not decided.
- "Open" means that no study gives a name in that language; nothing was translated to fill the gap. Where the wording is this draft's own, the entry says so.
- In brackets, the findings of the map (F01 to F28) and the glossary terms that support each.
- **Contested** marks a proposal whose name or place has a live rival, in the studies, on screen today or in the first opinions that nobody had challenged. A proposal can be contested although both studies agree on the term.
- Ids in saved projects do not change; only what people read.

Some proposals depend on others:

- «Color» to «Trazo» needs the grade and the tool «Trazo» settled first; otherwise it adds a sense to an overloaded word (F15).
- «Remates» to «Terminales y serifas» is only true after its split.
- «Inclinación» leaving «Ritmo» leaves a group with one parameter, which the spacing mode may absorb (F03).
- «Versión» for saved states needs another name for the metadata field.
- The name of «ADN» depends on whether kerning and metadata move out (F13, F19).

## Top bar, modes and navigation

### P001. Mode «Ritmo»

`rename` · **contested**

- **Today:** «Ritmo» (`mode.rhythm`, `apps/web/src/lib/store.ts:14`); «Espaciado y kerning. Tab cambia de objetivo, flechas ajustan.» (`mode.rhythm.canvas`, `apps/web/src/modes/Rhythm.tsx:147`)
- **Proposed:** English: Spacing & Kerning. Spanish: Espaciado.
- **Why:** Every editor read names this work after spacing and kerning; no source uses rhythm for a tool, and the canvas already exposes itself as «Espaciado y kerning». [F03, spacing-mode]
- **Instead:** «Espaciado y kerning» in Spanish: The form of BirdFont and the exact partner of the English; avoids a third bare «Espaciado». Keep «Ritmo»: A real trade word for the result; short.
- **Strongest objection:** Bare «Espaciado» would name the mode, the parameter and the tester sheet at once, and hides that pairs are kerned here.
- **Confidence:** high against «Ritmo»; medium on the Spanish wording

### P002. Mode «Glifo» (editor)

`rename` · **contested**

- **Today:** «Glifo» (`mode.glyph`, `apps/web/src/lib/store.ts:13`); «Glifos» (`mode.glyphs`, `apps/web/src/lib/store.ts:12`)
- **Proposed:** English: Glyph editor. Spanish: Editor de glifo.
- **Why:** «Glifos» and «Glifo» are neighbours one letter apart (F10); no tool read relies on singular against plural. [F10, glyph-editor]
- **Instead:** «Editor» / Editor: The short form in both studies; does not say of what. «Dibujo»: Not studied.
- **Strongest objection:** Longest tab of the bar; neither Spanish source uses «Editor de glifo», the pair is the study's own.
- **Confidence:** high that the pair must differ; medium on the words

### P003. Mode «Glifos» (overview)

`term` · **contested**

- **Today:** «Glifos» (`mode.glyphs`, `apps/web/src/lib/store.ts:12`)
- **Proposed:** English: Font overview. Spanish: Glifos.
- **Why:** English forbids "Glyphs" beside "Glyph"; Spanish keeps the word because the neighbour changes. [F10, glyph-overview]
- **Instead:** Overview + «Vista general»: No Spanish source for it. Glyphs / «Glifos» in both: Enough once the editor is renamed; "Glyphs" is also a competing editor.
- **Strongest objection:** The two languages stop being partners, and the left column would keep the same Spanish name.
- **Confidence:** medium

### P004. Mode «Tester»

`rename` · **contested**

- **Today:** «Tester» (`mode.tester`, `apps/web/src/lib/store.ts:11`)
- **Proposed:** English: Tester. Spanish: Probador.
- **Why:** The first tab is an English word in a Spanish interface; «probador de fuentes» has two sources. [F16, tester]
- **Instead:** Keep «Tester»: Known from foundry sites; transparent only to those who use them. «Prueba»: Also a proof or a trial font.
- **Strongest objection:** A «probador» is first a fitting room; the two sources are small and neither is a Spanish-language foundry.
- **Confidence:** medium

### P005. Mode «Release»

`rename` · **contested**

- **Today:** «Release» (`mode.release`, `apps/web/src/lib/store.ts:16`)
- **Proposed:** English: Export. Spanish: Exportar.
- **Why:** Nothing is published: the mode checks and writes files. Both studies recommend the verb of the editors; none uses "release" as the command. [F16, export]
- **Instead:** «Publicación» / Release: Promises what the product does not do. «Generar» / Generate: RoboFont and FontForge; suggests AI today.
- **Strongest objection:** The mode also holds the review, so Export undersells it; agents keep build_release, a second name for one thing.
- **Confidence:** high

### P006. Mode «Variaciones»

`rename` · **contested**

- **Today:** «Variaciones» (`mode.variations`, `apps/web/src/lib/store.ts:15`)
- **Proposed:** English: Explore. Spanish: open.
- **Why:** "Variations" means the axis sliders in FontLab and the technology in OpenType. [F11, explore-mode]
- **Instead:** Keep «Variaciones»: The Spanish study did not challenge it. One name with the Criadero: Then the mode needs no name of its own.
- **Strongest objection:** Weak precedent for Explore as a mode name, and no Spanish proposal at all.
- **Confidence:** high on the English collision; low on the label

### P007. Workspace «Composición»

`rename` · **contested**

- **Today:** «Composición» (`topbar.workspace.piece`, `apps/web/src/components/TopBar.tsx:213`); «Composición» (`mode.lettering`, `apps/web/src/lib/store.ts:17`); «Componer con esta fuente» (`modebar.compose`, `apps/web/src/components/Chrome.tsx:142`); «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`)
- **Proposed:** English: Lettering. Spanish: Lettering.
- **Why:** One activity has three names on screen (F05), and «composición» is typesetting in the trade. [F05, lettering]
- **Instead:** «Rotulación»: Sensible for the owner and equated by three authors in Spain; signs in Mexico, Colombia and the dictionary. Keep «Composición»: Cátedra González does define lettering as a composition.
- **Strongest objection:** An English word enters a Spanish interface that is being cleaned of English words.
- **Confidence:** high in the studies; the owner's preference is open

### P008. «Interpolada» where no instance matches

`rename` · **contested**

- **Today:** «Instancia» (`topbar.axis.instance`, `apps/web/src/components/TopBar.tsx:160`)
- **Proposed:** English: Interpolated. Spanish: Entre instancias.
- **Why:** Says where you are instead of how it was calculated (Spanish 65). [axis-position, instance]
- **Instead:** Keep «Interpolada»: The English study finds it enough.
- **Strongest objection:** «Entre instancias» is untrue beyond the last instance.
- **Confidence:** low

### P009. «rev {N}»

`rename` · **contested**

- **Today:** «Guardado · rev {N} / Cambios sin guardar» (`statusbar.saved`, `apps/web/src/components/Chrome.tsx:60`); «Volver a lo último guardado» (`banner.back`, `apps/web/src/components/Chrome.tsx:43`); «{nombre} · rev {N} / sin guardar / guardando…» (`panel.lt.state`, `apps/web/src/components/LetteringInspector.tsx:36`)
- **Proposed:** English: Saved · Revision {N}. Spanish: Guardado · versión {N}.
- **Why:** «rev» is an abbreviation; the studies choose opposite words for the saved state. [F12, revision]
- **Instead:** «revisión {N}»: Keeps «Versión» for the font field. Show no number: No screen can open a revision from it.
- **Strongest objection:** «Versión» is already a metadata field of the font.
- **Confidence:** low

### P010. Left column «Glifos»

`rename`

- **Today:** «Glifos» (`rail`, `apps/web/src/components/GlyphRail.tsx:111`); «Mostrar u ocultar la columna izquierda» (`topbar.left`, `apps/web/src/components/TopBar.tsx:205`); «Ocultar panel de glifos / Mostrar panel de glifos» (`command.left`, `apps/web/src/components/CommandPalette.tsx:67`)
- **Proposed:** English: Glyph list. Spanish: Lista de glifos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The column repeats the name of the mode; its button, tooltip and palette entry use three names, and the palette says «glifos» also when the column holds the letters of a piece. [F10, glyph-overview]
- **Instead:** Keep «Glifos» and rename only the button: Leaves F10 half solved.
- **Strongest objection:** Neither study names the column; one more label to learn.
- **Confidence:** low

### P011. Switch «Espacio de trabajo»

`term`

- **Today:** «Espacio de trabajo» (`topbar.workspace`, `apps/web/src/components/TopBar.tsx:211`)
- **Proposed:** English: Workspace. Spanish: Espacio de trabajo. (The english wording is proposed here, not taken from the study.)
- **Why:** The group switches between the typeface and its pieces; no flag, only its options change. [typeface]
- **Instead:** No visible name, as today: It is an accessible name only.
- **Strongest objection:** None known.
- **Confidence:** low

### P012. Workspace «Tipografía»

`term`

- **Today:** «Tipografía» (`topbar.workspace.type`, `apps/web/src/components/TopBar.tsx:212`)
- **Proposed:** English: Typeface. Spanish: Tipografía.
- **Why:** Both studies name the design so and set it against Lettering. [typeface]
- **Instead:** «Fuente» / Font: The file, not the design.
- **Strongest objection:** In general Spanish «tipografía» is also the discipline.
- **Confidence:** high

### P013. «Proyecto», «tipografía», «familia», «fuente» for the thing being designed

`merge`

- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`); «Familia» (`group.meta.family`, `apps/web/src/components/Inspector.tsx:249`); «Nombre de la tipografía» (`dialog.fitness.name`, `apps/web/src/components/FitnessPanel.tsx:57`)
- **Proposed:** English: Typeface (the design); Family (the set); Font (the file). Spanish: tipografía; familia; fuente.
- **Why:** Four words for one object in the menu, the metadata and the piece bar; both studies divide them the same way. [typeface, font, family]
- **Instead:** Keep «proyecto» for the container: Honest about the folder, but no other text uses it that way.
- **Strongest objection:** With an upright and an italic, one family is two typefaces: the field «Familia» still names the project.
- **Confidence:** high

### P014. Mode bar «Modos del lienzo»

`term`

- **Today:** «Modos del lienzo» (`modebar`, `apps/web/src/components/Chrome.tsx:132`); «1–7 modos · ⌘K comandos · …» (`statusbar.hints`, `apps/web/src/components/Chrome.tsx:73`)
- **Proposed:** English: Modes. Spanish: Modos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** An accessible name only. The status bar announces «1–7 modos» over six tabs; the seventh is the workspace switch. [F28, canvas]
- **Instead:** «1–6 modos · 7 lettering»: Keeps the digits as they are.
- **Strongest objection:** The number 7 stays a mode in code.
- **Confidence:** medium

### P015. Top bar, status bar and save banner (no visible names)

`term`

- **Today:** «[top bar, no visible name]» (`topbar`, `apps/web/src/components/TopBar.tsx:203`); «[status bar, no visible name]» (`statusbar`, `apps/web/src/components/Chrome.tsx:60`); «[save and connection banner, no visible name]» (`banner`, `apps/web/src/components/Chrome.tsx:11`)
- **Proposed:** English: (accessible names) Main bar; Status; Saving. Spanish: (nombres accesibles) Barra principal; Estado; Guardado. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three regions without a name for assistive technology; none is needed on screen.
- **Instead:** Leave unnamed: Landmarks are then announced by role only.
- **Strongest objection:** Own wording, not studied.
- **Confidence:** low

### P016. Axis label «Weight (wght)»

`rename`

- **Today:** «{Weight (wght)}» (`topbar.axis`, `apps/web/src/components/TopBar.tsx:76`); «{axis.name} ({axis.tag})» (`topbar.axis.slider`, `apps/web/src/components/TopBar.tsx:126`); «Valor {tag}» (`topbar.axis.value`, `apps/web/src/components/TopBar.tsx:149`); «Peso» (`mode.tester.weight`, `apps/web/src/modes/Tester.tsx:297`)
- **Proposed:** English: Weight 400. Spanish: Peso 400.
- **Why:** The same position is «Weight (wght)», «Peso» and «Valor wght»; both studies label the control with the axis name and leave the tag to the hint. The tester must show the name of the axis it drives, not always «Peso». [F01, F16, weight, axis-position, design-axis]
- **Instead:** Axis name from the font, translated when registered: Covers Width and Slant; custom axes (Stencil, Grow, Roof) have no studied translation. Show the tag: Exact for engineers.
- **Strongest objection:** The names come from the font data and go into exported files: translate the display, never the stored name.
- **Confidence:** high

### P017. Five controls for one position

`merge`

- **Today:** «Instancia» (`topbar.axis.instance`, `apps/web/src/components/TopBar.tsx:160`); «Peso» (`mode.tester.weight`, `apps/web/src/modes/Tester.tsx:297`)
- **Proposed:** English: One axis control; the others removed or linked. Spanish: Un solo control de eje. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Instance select, axis, tester slider, master buttons and letter strip all move the same position; the tester slider repeats the bar above it. [axis-position, instance]
- **Instead:** Keep the tester slider: It is where the eye is when testing text.
- **Strongest objection:** Removing the nearest control slows the most frequent test.
- **Confidence:** medium

### P018. Compile state «Fuente real · KB · ms»

`rename`

- **Today:** «Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local» (`topbar.compile`, `apps/web/src/components/TopBar.tsx:184`); «Compilar fuente real ahora» (`command.compile`, `apps/web/src/components/CommandPalette.tsx:71`)
- **Proposed:** English: Compiled / Out of date / Compiling…. Spanish: Fuente compilada / Desactualizada / Compilando….
- **Why:** The state exposes the machinery (F14) and reuses the name of a tester choice; the only way to act on «Desactualizada» is hidden in the palette. [F14, F25, compiled-font]
- **Instead:** Show it only when something is wrong: Fewer readings; hides a useful certainty.
- **Strongest objection:** Kilobytes and milliseconds move to a hint; whoever watches them loses a glance.
- **Confidence:** medium

### P019. A visible way to the shortcuts

`move`

- **Today:** «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «Atajos de teclado» (`command.help`, `apps/web/src/components/CommandPalette.tsx:69`)
- **Proposed:** English: Keyboard shortcuts. Spanish: Atajos de teclado. Place: A button in the status bar or in the project menu, and a title and close button in the dialog. (The english wording is proposed here, not taken from the study.)
- **Why:** The sheet opens only with «?» or the palette, and has no title or close button on screen. [F25, F28]
- **Instead:** Leave it to the palette: Expert tools often do.
- **Strongest objection:** One more button in a full bar.
- **Confidence:** medium

### P020. Copy link of the tester only in the palette

`move`

- **Today:** «Copiar enlace del estado del tester» (`command.share`, `apps/web/src/components/CommandPalette.tsx:70`)
- **Proposed:** English: Copy link. Spanish: Copiar enlace. Place: Tester bar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** An action of one mode that the mode does not show. [F25, tester]
- **Instead:** Leave in the palette: Rarely used.
- **Strongest objection:** Crowds the tester bar.
- **Confidence:** medium

### P021. Keys and digits change meaning by mode

`behaviour-note`

- **Today:** «1 – 7» (`shortcut.modes`, `apps/web/src/App.tsx:50`); «R I B ↵ C» (`shortcut.variations`, `apps/web/src/modes/Variations.tsx:87`); «Rectángulo» (`mode.glyph.tool.rect`, `apps/web/src/lib/drawing.ts:17`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** R and B are tools in the editor and actions in Variations; digits change mode or choose a child. [F25]
- **Instead:** Accept it as modal: Common in editors with tools.
- **Strongest objection:** Moving keys breaks habits.
- **Confidence:** medium

### P022. The project menu ignores Escape

`behaviour-note`

- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Only a mouse press outside closes it, and it covers the tool bar. [F28]
- **Strongest objection:** None known.
- **Confidence:** high

### P023. Project menu (carries the family name)

`term`

- **Today:** «{the family name}» (`menu.project`, `apps/web/src/components/TopBar.tsx:30`)
- **Proposed:** English: {family name}. Spanish: {nombre de la familia}.
- **Why:** The button shows the open typeface; its tooltip should say typeface, not project. [F28, typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P024. The same project actions in three places

`merge`

- **Today:** «Eliminar «{familia}»…» (`menu.project.rowdelete`, `apps/web/src/components/TopBar.tsx:49`); «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» (`menu.project.pair`, `apps/web/src/components/TopBar.tsx:56`)
- **Proposed:** English: One entry each in the menu; the row keeps the icon. Spanish: Una entrada por acción. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Delete is in the row, below the list and in the palette; the italic action is in the menu, the export card and the palette.
- **Instead:** Keep the repeats: Each is where someone may look; severity low.
- **Strongest objection:** Removing an entry somebody uses.
- **Confidence:** low

### P025. Command palette

`term`

- **Today:** «Paleta de comandos» (`dialog.palette`, `apps/web/src/components/CommandPalette.tsx:120`)
- **Proposed:** English: Command palette. Spanish: Paleta de comandos. (The english wording is proposed here, not taken from the study.)
- **Why:** No flag; not covered by the studies.
- **Strongest objection:** None known.
- **Confidence:** low

### P026. Keyboard shortcuts sheet and group

`term`

- **Today:** «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «[keyboard shortcuts, no panel of their own]» (`shortcuts`, `apps/web/src/App.tsx:32`)
- **Proposed:** English: Keyboard shortcuts. Spanish: Atajos de teclado. (The english wording is proposed here, not taken from the study.)
- **Why:** No objection to the name; its wording follows the other renames («adoptar», «Lettering»).
- **Strongest objection:** None known.
- **Confidence:** medium

## Parameters panel (today «ADN»)

### P027. Panel «ADN»

`rename` · **contested**

- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`)
- **Proposed:** English: Parameters. Spanish: Parámetros.
- **Why:** Parametric tools call this place parameters; no source in either language uses DNA for controls. The other names for the same things on screen are perillas, parámetro, ajuste and rasgo. [F09, parameters-panel]
- **Instead:** «ADN» as subtitle or section name: «Parámetros: el ADN de tu tipografía»: The Spanish study calls it defensible. Keep «ADN» / DNA: 6 Spanish sources use the metaphor for shared family traits, against 3 for «parámetros»; the owner likes it.
- **Strongest objection:** Loses the most distinctive word of the interface; and the panel also holds skins, kerning and metadata, which are not parameters.
- **Confidence:** medium

### P028. Group «Color»

`rename` · **contested**

- **Today:** «Color» (`group.color`, `apps/web/src/components/Inspector.tsx:13`)
- **Proposed:** English: Stroke. Spanish: Trazo.
- **Why:** «Color» reads as ink, and real colours exist in the piece inspector; the group holds thickness, contrast and stress. [F09, stroke-group]
- **Instead:** Weight & contrast / «Peso y contraste»: Fallback of both studies; reuses Weight against their own rule. Keep «Color»: A true trade term for the resulting grey.
- **Strongest objection:** «Trazo» is already a tool, a grade and a stroke (F15): it only works if those move first. No source heads a group so.
- **Confidence:** medium against the old name; low on the new

### P029. Group «Remates»

`rename` · **contested**

- **Today:** «Remates» (`group.remates`, `apps/web/src/components/Inspector.tsx:13`); «Terminal» (`group.remates.knob.terminal`, `packages/engine/src/params.ts:91`)
- **Proposed:** English: Terminals & serifs. Spanish: Terminales y serifas.
- **Why:** «Remate» means the serif for some sources and the bare end for others; the group holds both. [F09, terminals-serifs-group, terminal, serif]
- **Instead:** «Terminaciones»: Shorter; Glyphs home and Ares. Keep «Remates»: Short and Spanish.
- **Strongest objection:** Untrue while cuts, stencil and webs stay inside (see the split); three words where there was one.
- **Confidence:** medium

### P030. What is neither terminal nor serif leaves «Remates»

`split` · **contested**

- **Today:** «Corte fino» (`group.remates.knob.cutWidth`, `packages/engine/src/params.ts:97`); «Esténcil» (`group.remates.knob.stencil`, `packages/engine/src/params.ts:98`); «Nido» (`group.remates.knob.web`, `packages/engine/src/params.ts:104`); «Telarañas» (`group.remates.knob.webs`, `packages/engine/src/params.ts:108`); and 3 more in the JSON
- **Proposed:** English: (open) a group for construction and ornament. Spanish: (por decidir) un grupo de construcción y ornamento. Place: Shape group, or a new group. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Cuts and stencil open the body, webs fill counters. The English study leaves this unresolved. [F09, terminals-serifs-group]
- **Instead:** Cuts and stencil to Shape, webs beside Growth: The places the map points to; no new group. One group per library: Follows what each library shows.
- **Strongest objection:** Neither study names the new group; variations and Criadero locks use the same groups, so locking would change with the move.
- **Confidence:** medium on the split; low on the destination

### P031. «Inclinación» out of «Ritmo»

`move` · **contested**

- **Today:** «Inclinación» (`group.ritmo.knob.slant`, `packages/engine/src/params.ts:110`)
- **Proposed:** English: Slant. Spanish: Inclinación. Place: Shape (Forma).
- **Why:** Slant is a trait of the shape; no editor consulted puts it with spacing. [F09, slant]
- **Instead:** Proportions, with the vertical measures: Editors keep the italic angle with the metrics of the master. Stay, with the group renamed: Then the group mixes two subjects.
- **Strongest objection:** The old group is left with one parameter; the lock groups of the Criadero change too.
- **Confidence:** high on leaving; medium on the destination

### P032. Group «Ritmo» (slant and spacing)

`rename` · **contested**

- **Today:** «Ritmo» (`group.ritmo`, `apps/web/src/components/Inspector.tsx:13`); «Ritmo» (`group.lt.liquida.rhythm`, `packages/lettering/src/liquid/style.ts:52`)
- **Proposed:** English: Spacing. Spanish: Espaciado.
- **Why:** Once slant leaves, only the spacing multiplier remains; «Ritmo» also names the mode and a parameter of the liquid species. [F03, F09, spacing, spacing-mode]
- **Instead:** Dissolve the group and show the parameter in the spacing mode: Follows F03. Keep «Ritmo» here and rename the mode: One use less, still unclear.
- **Strongest objection:** A group and its only parameter with one name.
- **Confidence:** medium

### P033. «Peso (asta)»

`rename` · **contested**

- **Today:** «Peso (asta)» (`group.color.knob.weight`, `packages/engine/src/params.ts:83`); «Grosor» (`group.piel.eco.grosor`, `packages/lettering/src/skins/eco.ts:13`); «Grosor ×» (`mode.glyph.points.width`, `apps/web/src/modes/glyph/Tools.tsx:39`)
- **Proposed:** English: Stem thickness. Spanish: Grosor de asta.
- **Why:** Four meanings of «Peso», two on screen together with different numbers (F01); both studies keep weight for the axis. [F01, stem-thickness, weight]
- **Instead:** Stem width / «Ancho del asta»: Commoner in Glyphs and FontLab; clashes with Width / «Ancho». «Peso (asta)»: Current; the bracket already tries to separate them.
- **Strongest objection:** The compound «grosor de asta» is in no quoted source: only «asta» and «grosor» apart. Designers look for weight first.
- **Confidence:** high against the old name; low on the Spanish compound

### P034. «Overshoot»

`rename` · **contested**

- **Today:** «Overshoot» (`group.forma.knob.overshoot`, `packages/engine/src/params.ts:88`)
- **Proposed:** English: Overshoot. Spanish: Rebasamiento.
- **Why:** An English label among Spanish ones; the Spanish word can be understood at sight. The hint must stop saying «compensación óptica», the name of its neighbour. [F16, overshoot]
- **Instead:** Keep «Overshoot»: Words of Type, HT Letterspacer, UOC, and UPV's own word. «Rebase»: Shorter; Words of Type, Isopixel.
- **Strongest objection:** Trades a word the trade says for one with a single clean source (Glyphs).
- **Confidence:** low on the Spanish label

### P035. «Adelgazamiento en uniones»

`rename` · **contested**

- **Today:** «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`)
- **Proposed:** English: Join thickness. Spanish: Grosor en las uniones.
- **Why:** The number is the stroke that is kept: raising «adelgazamiento» thickens the join (F07). [F07, join-thickness]
- **Instead:** Invert the scale and keep Join thinning / «Adelgazamiento»: The trade's verb; alters the meaning of saved values. Joint thickness: Monotype and FontCreator say joint.
- **Strongest objection:** No source for the label in either language.
- **Confidence:** high that they disagree; medium on the words

### P036. «Compensación de curvas»

`rename` · **contested**

- **Today:** «Compensación de curvas» (`group.forma.knob.roundComp`, `packages/engine/src/params.ts:90`)
- **Proposed:** English: Curve thickness. Spanish: open.
- **Why:** Compensation of what is only in the hint, and it repeats the hint of Overshoot. [curve-thickness]
- **Instead:** Keep «Compensación de curvas»: No Spanish study entry against it.
- **Strongest objection:** No source for the English name; no Spanish proposal.
- **Confidence:** medium

### P037. Group «Piel»

`term` · **contested**

- **Today:** «Piel» (`group.piel`, `apps/web/src/components/SkinSection.tsx:70`)
- **Proposed:** English: Skin. Spanish: Piel.
- **Why:** Product name; FontLab's Skin Filter is the one precedent. [skin, finish]
- **Instead:** «Tratamiento»: Fallback of the Spanish study. One word with «Acabado»: The map sees one idea; both studies say a skin changes the outline and a finish the surface.
- **Strongest objection:** In Spanish a newcomer reads skin or leather; «Hueso» as a «piel» is a contradiction in terms.
- **Confidence:** medium in English; low in Spanish

### P038. «Automático por clases»

`rename` · **contested**

- **Today:** «Automático por clases: Sí / No» (`group.kerning.auto`, `apps/web/src/components/Inspector.tsx:232`)
- **Proposed:** English: Automatic, by class. Spanish: Automático por grupos. (The english wording is proposed here, not taken from the study.)
- **Why:** The studies choose class in English and «grupo» in Spanish; the two buttons are exposed only as «Sí» and «No» (F24). [F24, kerning-class]
- **Instead:** Keep «clases»: Same word as the product's documentation and as English.
- **Strongest objection:** «Grupo» also names the parameter groups; evidence is tied in both languages.
- **Confidence:** medium

### P039. «Vendor ID»

`rename` · **contested**

- **Today:** «Vendor ID» (`group.meta.vendor`, `apps/web/src/components/Inspector.tsx:249`)
- **Proposed:** English: Vendor ID. Spanish: Código de fundición. (The english wording is proposed here, not taken from the study.)
- **Why:** English label with no hint among Spanish ones. [F16, vendor-id]
- **Instead:** Keep «Vendor ID»: The name in the format; the registration forms are in English.
- **Strongest objection:** No primary source for the Spanish name; whoever knows the field will not recognise it without the hint.
- **Confidence:** low

### P040. Metadata field «Versión»

`term` · **contested**

- **Today:** «Versión» (`group.meta.version`, `apps/web/src/components/Inspector.tsx:249`)
- **Proposed:** English: Version. Spanish: Versión. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** OpenType calls the field so; the clash is with the saved state and with «Otra versión». [F12, revision]
- **Instead:** «Versión de la fuente»: Needed if the saved state becomes «versión».
- **Strongest objection:** Depends on the decision about revision.
- **Confidence:** medium

### P041. «Slab» and «Romana» as serifs

`rename` · **contested**

- **Today:** «Serifas» (`group.remates.knob.serif`, `packages/engine/src/params.ts:93`)
- **Proposed:** English: None, Slab, Bracketed. Spanish: Sin serifa, Egipcia, Romana.
- **Why:** «Slab» here is «Egipcia» in the gallery; «Romana» is also a genre and, in Spanish, the upright. [F16, F22, serif-kinds]
- **Instead:** «Curva» instead of «Romana»: The study's own fallback.
- **Strongest objection:** No source uses «romana» for a serif shape.
- **Confidence:** medium

### P042. «Redonda» and «Redondo» besides the upright

`rename` · **contested**

- **Today:** «Redonda / Cursiva» (`menu.project.half`, `apps/web/src/components/TopBar.tsx:48`); «Terminal» (`group.remates.knob.terminal`, `packages/engine/src/params.ts:91`); «Redonda» (`dialog.starts.redonda`, `packages/lettering/src/starts.ts:39`)
- **Proposed:** English: Rounded (start); Round (terminal). Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** The upright has the better claim to the word (Spanish 64); the study asks to rename the other two and gives no names. [F22, upright, terminal]
- **Instead:** Leave the terminal option: masculine and in a list of ends: Low severity.
- **Strongest objection:** No Spanish proposal; the start id stays.
- **Confidence:** high on the clash; low on the names

### P043. «No aplica a esta biblioteca»

`rename` · **contested**

- **Today:** «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`); «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`)
- **Proposed:** English: This parameter has no effect on this typeface's letters. Spanish: open.
- **Why:** Library / «biblioteca» means saved resources; the English study rewrites the refusal without the noun. [F26, library]
- **Instead:** With «sistema»: The Spanish term; one source, low.
- **Strongest objection:** Hides the reason from whoever knows the library.
- **Confidence:** medium

### P044. «Perillas», «ajustes», «parámetro», «rasgo» for one thing

`merge`

- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Perillas» (`mode.glyph.grade.perillas`, `apps/web/src/lib/drawing.ts:139`); «Añadir ajuste de parámetro…» (`group.glyph.addparam`, `apps/web/src/components/Inspector.tsx:186`)
- **Proposed:** English: Parameter; Adjustment (one letter). Spanish: parámetro; ajuste (una letra).
- **Why:** Both studies choose one word for the value and another for what one letter adds; «perilla» is a control in much of Latin America and first a small beard in Spain. [parameter, adjustment]
- **Instead:** Keep «perillas» in friendly copy: Warm, regional.
- **Strongest objection:** «Con parámetros» is colder; the agents' documentation still says knobs.
- **Confidence:** high

### P045. Inverting the join scale is not copy

`behaviour-note`

- **Today:** «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** If the scale were turned round, every saved joinThin would mean its opposite unless only the display is inverted. [F07, join-thickness]
- **Instead:** Invert only what is shown: Saved value untouched; agents and people would then see different numbers.
- **Strongest objection:** Old projects drawn differently. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P046. Optical corrections apart from shape

`move`

- **Today:** «Forma» (`group.forma`, `apps/web/src/components/Inspector.tsx:13`); «Overshoot» (`group.forma.knob.overshoot`, `packages/engine/src/params.ts:88`); «Adelgazamiento en uniones» (`group.forma.knob.joinThin`, `packages/engine/src/params.ts:89`); «Compensación de curvas» (`group.forma.knob.roundComp`, `packages/engine/src/params.ts:90`)
- **Proposed:** English: Optical corrections. Spanish: open. Place: A group of its own, after Shape.
- **Why:** Overshoot, joins and curve thickness correct what the eye sees; squareness and aperture decide a shape. Metaflop has a group with this name. [F09, overshoot, join-thickness, curve-thickness]
- **Instead:** Leave in Shape, at the end: No sixth heading.
- **Strongest objection:** One more group; the Spanish study names no such heading, and uses «compensación óptica» only as the family of corrections.
- **Confidence:** medium

### P047. Group «Proporciones»

`term`

- **Today:** «Proporciones» (`group.proporciones`, `apps/web/src/components/Inspector.tsx:13`)
- **Proposed:** English: Proportions. Spanish: Proporciones.
- **Why:** Says what it holds: heights and width. [proportions-group]
- **Strongest objection:** None known.
- **Confidence:** high in English; medium in Spanish (no entry)

### P048. Group «Forma»

`term`

- **Today:** «Forma» (`group.forma`, `apps/web/src/components/Inspector.tsx:13`)
- **Proposed:** English: Shape. Spanish: Forma. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** Holds squareness, aperture and structure; Metaflop has a group "Shape".
- **Instead:** «Curvas»: Excludes construction.
- **Strongest objection:** Vague: every group is about shape.
- **Confidence:** low

### P049. Group «Kerning»

`term`

- **Today:** «Kerning» (`group.kerning`, `apps/web/src/components/Inspector.tsx:230`)
- **Proposed:** English: Kerning. Spanish: Kerning.
- **Why:** The usual loanword; «interletraje» means kerning for some and tracking for others. [kerning]
- **Instead:** «Acoplamiento»: In the books, and on the Glyphs home page beside kerning.
- **Strongest objection:** Flagged as English on a Spanish screen; the Spanish count is 7 against 6 after the citation check.
- **Confidence:** medium

### P050. Kerning settings to the mode that kerns

`move`

- **Today:** «Kerning» (`group.kerning`, `apps/web/src/components/Inspector.tsx:230`); «Borrar {N} pares manuales» (`group.kerning.clear`, `apps/web/src/components/Inspector.tsx:241`)
- **Proposed:** English: Kerning. Spanish: Kerning. Place: The side panel of the spacing mode, with a list of manual pairs.
- **Why:** The settings are closed under the parameters in all six modes, and the mode that kerns has no sign of them; pairs can be erased all at once but nowhere listed. [F03, F19, kerning, kerning-pair]
- **Instead:** Leave in the panel and open it in that mode: Cheaper.
- **Strongest objection:** Automatic kerning is a family decision and would be out of reach elsewhere.
- **Confidence:** medium

### P051. Metadata out of the parameters panel

`move`

- **Today:** «Familia y metadatos» (`group.meta`, `apps/web/src/components/Inspector.tsx:276`)
- **Proposed:** English: Family and metadata. Spanish: Familia y metadatos. Place: The export mode, beside the review. (The english wording is proposed here, not taken from the study.)
- **Why:** Export lists licence, vendor code and author as pending, and the fields are in the last closed group of another panel (F13). Metadata is not a parameter. [F13, F19]
- **Instead:** Link each pending line to its field: No move; solves the search. A window of the font: As editors do with Font Info.
- **Strongest objection:** Out of sight while designing; the switch of intended use would move with it.
- **Confidence:** high on the problem; medium on the place

### P052. Name of the group «Familia y metadatos»

`term`

- **Today:** «Familia y metadatos» (`group.meta`, `apps/web/src/components/Inspector.tsx:276`)
- **Proposed:** English: Family and metadata. Spanish: Familia y metadatos. (The english wording is proposed here, not taken from the study.)
- **Why:** Describes its content; neither study proposes a name. [family]
- **Instead:** Font info: What Glyphs calls it.
- **Strongest objection:** None known.
- **Confidence:** low

### P053. «Para qué es» for two fields: the switch

`split`

- **Today:** «Para qué es: Texto / Titulares / Experimental» (`group.meta.intent`, `apps/web/src/components/Inspector.tsx:265`); «experimental» (`group.any.experimental`, `apps/web/src/components/ParamRow.tsx:53`)
- **Proposed:** English: Intended use: Text, Display, Experimental. Spanish: Uso: Texto, Titulares, Experimental.
- **Why:** The same words name a switch that changes the checks and a free text for agents (F06); the gallery sorts by the same values in other words. [F06, intended-use]
- **Instead:** «¿Para qué es?» as the question above the switch: The Spanish study accepts it.
- **Strongest objection:** «Uso» alone is thin; «experimental» still marks a value zone too.
- **Confidence:** high

### P054. The switch of intended use near what it changes

`move`

- **Today:** «Para qué es: Texto / Titulares / Experimental» (`group.meta.intent`, `apps/web/src/components/Inspector.tsx:265`)
- **Proposed:** English: Intended use. Spanish: Uso. Place: Beside the checks, in the export mode.
- **Why:** It decides what the checks demand from inside a closed group of another panel. [F06, F13, intended-use]
- **Instead:** Stay with the metadata, wherever they go: One move instead of two.
- **Strongest objection:** It is a decision of the brief, taken long before exporting.
- **Confidence:** medium

### P055. Metadata field «Diseño»

`rename`

- **Today:** «Diseño» (`group.meta.designer`, `apps/web/src/components/Inspector.tsx:249`)
- **Proposed:** English: Designer. Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** It asks for a person and the review says «sin autor».
- **Instead:** «Autor»: The word the review uses.
- **Strongest objection:** None known.
- **Confidence:** medium

### P056. «Restablecer» for the saved value

`rename`

- **Today:** «Restablecer {perilla}» (`group.any.reset`, `apps/web/src/components/ParamRow.tsx:74`); «Quitar la piel» (`group.piel.off`, `apps/web/src/components/SkinSection.tsx:60`); «Restablecer vuelve al valor guardado. La franja rayada es zona experimental.» (`panel.dna.footer`, `apps/web/src/components/Inspector.tsx:335`)
- **Proposed:** English: Revert to saved. Spanish: Volver a lo guardado.
- **Why:** One verb returns to the saved value here and to a default in skins and pieces; it also appears only on hover. [F12, revert-to-saved]
- **Instead:** «Volver a lo guardado: 88» in the hint: Exact, long.
- **Strongest objection:** A longer label for an icon button.
- **Confidence:** high

### P057. «Restablecer» where there is a default

`term`

- **Today:** «Restablecer {perilla}» (`group.any.reset`, `apps/web/src/components/ParamRow.tsx:74`)
- **Proposed:** English: Reset to default. Spanish: Restablecer.
- **Why:** Both studies keep the verb for the default value. [F12, reset-to-default]
- **Strongest objection:** People who learnt it as «saved» in this product.
- **Confidence:** high

### P058. The change marker enters the name of the slider

`behaviour-note`

- **Today:** «Modificado respecto a la última versión guardada» (`group.any.modified`, `apps/web/src/components/ParamRow.tsx:51`); «Nudos» (`group.lt.estilo.swell`, `packages/lettering/src/schema.ts:96`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Every changed parameter is announced as «Modificado respecto a la última versión guardada …» (F23). [F23]
- **Instead:** Expose it as a description: Keeps the information.
- **Strongest objection:** None known.
- **Confidence:** high

### P059. Master picker

`rename`

- **Today:** «Master a editar: {Light} {Regular} {Bold} Todos» (`panel.dna.target`, `apps/web/src/components/Inspector.tsx:320`); «Editando el master {Regular} en wght 400.» (`panel.dna.note`, `apps/web/src/components/Inspector.tsx:309`); «Modificado respecto a la última versión guardada» (`group.any.modified`, `apps/web/src/components/ParamRow.tsx:51`); «{n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters.» (`mode.rhythm.readout`, `apps/web/src/modes/Rhythm.tsx:184`)
- **Proposed:** English: Master to edit. Spanish: Máster que editas. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** «Master», «peso maestro» and «pesos» name one thing; a master may differ in another axis than weight. [F01, F16, master]
- **Instead:** «Maestro»: TypeType, FontForge; none of the Glyphs tutorials. Source: RoboFont, Fontra; "source" already means where the letters of a piece come from.
- **Strongest objection:** Instances keep the same names (Light, Regular, Bold), so the confusion is not only in the word.
- **Confidence:** high on the noun

### P060. «Todos» adds the same amount, not the same value

`behaviour-note`

- **Today:** «Master a editar: {Light} {Regular} {Bold} Todos» (`panel.dna.target`, `apps/web/src/components/Inspector.tsx:320`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Only the tooltip says that the change is a delta on every master. [master]
- **Instead:** Say it in the note under the picker: Copy only.
- **Strongest objection:** None known.
- **Confidence:** high

### P061. Vertical measures named twice

`merge`

- **Today:** «Altura de x» (`group.proporciones.knob.xHeight`, `packages/engine/src/params.ts:78`)
- **Proposed:** English: x-height; Cap height; Ascender; Descender; Baseline. Spanish: Altura de x; Altura de mayúsculas; Ascendentes; Descendentes; Línea base.
- **Why:** The panel and the canvas lines use different forms of the same names. [x-height, cap-height, ascender, descender, baseline]
- **Instead:** Short forms on the canvas: Space is tight there.
- **Strongest objection:** Longer labels over the drawing.
- **Confidence:** high

### P062. «Ancho» of the design, of a glyph and of an image

`split`

- **Today:** «Ancho» (`group.proporciones.knob.width`, `packages/engine/src/params.ts:82`); «Avance» (`group.glyph.advance`, `apps/web/src/components/LetterFields.tsx:66`); «Ancho» (`group.lt.lienzo.width`, `apps/web/src/components/LetteringInspector.tsx:172`)
- **Proposed:** English: Width (letters); Advance width (glyph); Width in px (piece). Spanish: Ancho; Ancho de avance; Ancho en px. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three measures under one word; both studies reserve width for the design. [width, advance-width]
- **Instead:** Leave: the place tells them apart: Severity low.
- **Strongest objection:** Longer labels.
- **Confidence:** medium

### P063. «Eje de modulación»

`term`

- **Today:** «Eje de modulación» (`group.color.knob.stress`, `packages/engine/src/params.ts:85`)
- **Proposed:** English: Stress angle. Spanish: Eje de modulación.
- **Why:** «Modulación» has four sources (one without a link); the English term is not its translation. [stress]
- **Instead:** «Modulación»: The short form; avoids a second «eje».
- **Strongest objection:** «Eje» is also the variation axis of the top bar.
- **Confidence:** high

### P064. Raw values «solid», «line», «grown», «classic»

`rename`

- **Today:** «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`); «Telarañas» (`group.remates.knob.webs`, `packages/engine/src/params.ts:108`)
- **Proposed:** English: (open). Spanish: (por decidir).
- **Why:** Four options print code values because they have no label. [F16]
- **Strongest objection:** The values are saved in projects: only the label may change.
- **Confidence:** high on the problem

### P065. «Látigo» and «Grabado» out of «Color»

`move`

- **Today:** «Látigo» (`group.color.knob.taper`, `packages/engine/src/params.ts:101`); «Grabado» (`group.color.knob.engrave`, `packages/engine/src/params.ts:107`); «Nudo» (`group.color.knob.swell`, `packages/engine/src/params.ts:102`)
- **Proposed:** English: (open). Spanish: Látigo; Grabado; Nudo. Place: Terminals, or the group for ornament of the split.
- **Why:** Whips lengthen ends and engraving decorates; neither is weight or contrast. The piece says «Látigos» and «Nudos». [F09, F22, stroke-group]
- **Instead:** Leave engraving, which cuts the stroke, under Stroke: Fits the new name.
- **Strongest objection:** Only some libraries show them; no study covers these names.
- **Confidence:** medium

### P066. «Garra», «Gancho», «Ganchos» and «Garras»

`merge`

- **Today:** «Garra» (`group.remates.knob.hook`, `packages/engine/src/params.ts:106`); «Gancho» (`group.piel.espinas.gancho`, `packages/lettering/src/skins/espinas.ts:91`); «Garras» (`group.piel.espinas.garras`, `packages/lettering/src/skins/espinas.ts:92`); «Gancho» (`group.piel.hueso.gancho`, `packages/lettering/src/skins/hueso.ts:25`)
- **Proposed:** English: (open). Spanish: Gancho (la curva); Garras (las puntas afiladas). (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** The curve of a hook has three names, and «Garras» is another effect one panel away. [F22]
- **Instead:** Leave each world its words: They seldom meet on screen.
- **Strongest objection:** Own wording; saved keys stay.
- **Confidence:** medium

### P067. «Nido», «Telaraña», «Telarañas»

`merge`

- **Today:** «Nido» (`group.remates.knob.web`, `packages/engine/src/params.ts:104`)
- **Proposed:** English: (open). Spanish: Telaraña (densidad); Tipo de telaraña. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** One stored key has two names, and a third parameter carries almost the second. [F22]
- **Instead:** Keep «Nido»: Shorter, unexplained.
- **Strongest objection:** Own wording; saved keys stay.
- **Confidence:** medium

### P068. «Caos» and «Azar»

`merge`

- **Today:** «Caos» (`group.forma.knob.chaos`, `packages/engine/src/params.ts:109`); «Azar» (`group.piel.espinas.azar`, `packages/lettering/src/skins/espinas.ts:93`)
- **Proposed:** English: (open). Spanish: Azar. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** One idea, two words: letters and pieces against skins. [F22]
- **Instead:** Keep both: Different scales of disorder.
- **Strongest objection:** Reads like the action of drawing another at random.
- **Confidence:** low

### P069. «Corte de terminal», «Corte fino», «Cortes», «Fractura», «Gota», «Surco»

`split`

- **Today:** «Corte de terminal» (`group.remates.knob.terminalCut`, `packages/engine/src/params.ts:92`); «Cortes» (`group.piel.cortes.cortes`, `packages/lettering/src/skins/cortes.ts:17`); «Fractura» (`group.forma.knob.fracture`, `packages/engine/src/params.ts:99`); «Gota» (`group.remates.knob.ball`, `packages/engine/src/params.ts:115`); and 2 more in the JSON
- **Proposed:** English: Terminal cut; Ball terminal; others open. Spanish: Corte de terminal; Corte fino; Cortes; Fractura; Gota; Surco. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** Word families that overlap in low-severity places; the English study names only two of them. [F22, terminal]
- **Instead:** Accept them: the qualifier tells them apart: All flags are low.
- **Strongest objection:** Seven small renames for little gain.
- **Confidence:** low

### P070. The library of a typeface is never shown

`behaviour-note`

- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Construcción» (`group.forma.knob.construction`, `packages/engine/src/params.ts:96`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It decides which parameters exist and is only met in a refusal (F26). Whether to show it is a decision about the product. [F26, library]
- **Instead:** English: do not show it: Name the choice (Sans, Deco, Blackletter). Spanish: show «Sistema»: With a tooltip.
- **Strongest objection:** Hidden, a refusal stays unexplained.
- **Confidence:** medium

### P071. The whole panel stays open where it does not serve

`behaviour-note`

- **Today:** «ADN» (`panel.dna`, `apps/web/src/components/Inspector.tsx:317`); «Tester» (`mode.tester`, `apps/web/src/lib/store.ts:11`); «Release» (`mode.release`, `apps/web/src/lib/store.ts:16`); «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It fills the right side in the tester, the export mode and the Criadero, while what the task needs is folded 600 to 850 px below (F19). [F19, parameters-panel]
- **Instead:** Open the group of the task in each mode: No change of place.
- **Strongest objection:** Designers do adjust while looking at text.
- **Confidence:** high

## Letter editor and letter adjustments

### P072. Grades «Perillas / Retoque / Trazo / Contorno»

`rename` · **contested**

- **Today:** «Cuánto decides tú de esta letra» (`mode.glyph.grade`, `apps/web/src/modes/glyph/Grades.tsx:32`); «Trazo» (`mode.glyph.grade.trazo`, `apps/web/src/lib/drawing.ts:141`); «con ajustes / retocada a mano / trazo propio / contorno propio» (`rail.mark`, `apps/web/src/components/GlyphRail.tsx:37`)
- **Proposed:** English: Parametric, Retouched, Custom skeleton, Custom outline. Spanish: Con parámetros, Retocada, Esqueleto propio, Contorno propio.
- **Why:** The same four steps have other names in the glyph list, and «Trazo» is also the tool beside them (F15). [F15, drawing-grade]
- **Instead:** Keep the short nouns: They fit the bar; they read as tools.
- **Strongest objection:** Much longer labels in a bar of four buttons; no source for the set.
- **Confidence:** medium

### P073. Show the question over the grades

`rename` · **contested**

- **Today:** «Cuánto decides tú de esta letra» (`mode.glyph.grade`, `apps/web/src/modes/glyph/Grades.tsx:32`)
- **Proposed:** English: How this letter is drawn. Spanish: Origen del dibujo. (The english wording is proposed here, not taken from the study.)
- **Why:** The question that gives sense to the four buttons is heard only by assistive technology. [F15, drawing-grade]
- **Instead:** Show today's «Cuánto decides tú de esta letra»: Warmer and already written.
- **Strongest objection:** Takes height from the canvas.
- **Confidence:** medium

### P074. Tool «Trazo»

`term` · **contested**

- **Today:** «Trazo» (`mode.glyph.tool.trazo`, `apps/web/src/lib/drawing.ts:16`)
- **Proposed:** English: Stroke. Spanish: Trazo.
- **Why:** The tool draws a stroke; with the grade renamed, the word stays free here. [F15, skeleton-stroke]
- **Instead:** «Esqueleto» / Skeleton: Says what is drawn.
- **Strongest objection:** If the group «Color» becomes «Trazo», the clash returns.
- **Confidence:** medium

### P075. «Guía»: the letter behind yours

`split` · **contested**

- **Today:** «[view bar, no visible name]» (`mode.glyph.hud`, `apps/web/src/modes/glyph/Tools.tsx:103`); «Guía» (`mode.glyph.hud.guide`, `apps/web/src/modes/glyph/Tools.tsx:116`)
- **Proposed:** English: Background. Spanish: Referencia.
- **Why:** A guide is a line for aligning in every editor; and one word covers a ghost and a missing letter. [background-letter]
- **Instead:** «Fondo»: FontForge in Spanish; the sketch uses it.
- **Strongest objection:** The two languages name different aspects; "Reference" is not the English of it.
- **Confidence:** medium

### P076. Panel «Avisos de «{x}»»

`term` · **contested**

- **Today:** «Avisos de «{x}»» (`panel.note`, `apps/web/src/components/Judge.tsx:72`); «Lo quiero así / Volver a avisar» (`panel.note.want`, `apps/web/src/components/Judge.tsx:79`)
- **Proposed:** English: Effects of your changes on {x}. Spanish: Efecto del cambio en {x}.
- **Why:** It holds what the changes made worse or better, not every notice; «Lo quiero así» is kept (it repeats in the export mode, where the whole list is). [F17, effects-of-change, notice]
- **Instead:** Keep «Avisos»: Short; the general word of the Spanish study.
- **Strongest objection:** Long for a floating note.
- **Confidence:** medium

### P077. Other tools

`term`

- **Today:** «Herramientas» (`mode.glyph.tools`, `apps/web/src/modes/glyph/Tools.tsx:18`); «Mover» (`mode.glyph.tool.mover`, `apps/web/src/lib/drawing.ts:14`); «Pluma» (`mode.glyph.tool.pluma`, `apps/web/src/lib/drawing.ts:15`); «Rectángulo» (`mode.glyph.tool.rect`, `apps/web/src/lib/drawing.ts:17`); and 3 more in the JSON
- **Proposed:** English: Tools: Move, Pen, Rectangle, Ellipse, Sketch. Spanish: Herramientas: Mover, Pluma, Rectángulo, Elipse, Boceto de fondo. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Usual names; no flag on them and no entry in the studies.
- **Strongest objection:** «Fondo» would clash if the background letter took that word.
- **Confidence:** medium

### P078. «Puntos» and «nodos»

`merge`

- **Today:** «Puntos elegidos» (`mode.glyph.points`, `apps/web/src/modes/glyph/Tools.tsx:76`); «Restablecer nodos» (`group.glyph.nodes`, `apps/web/src/components/Inspector.tsx:200`)
- **Proposed:** English: Point; Skeleton point. Spanish: Nodo; nodo del esqueleto.
- **Why:** Two objects dragged in the same way have two nouns and are never told apart; both studies want one noun with a complement. [point]
- **Instead:** «Punto» in Spanish: FontForge, BirdFont; also a unit and a sign. Node in English: Glyphs and FontLab.
- **Strongest objection:** English and Spanish then use words that look like each other's rivals; many messages change.
- **Confidence:** high in Spanish; medium-high in English

### P079. «Tirador»

`rename`

- **Today:** «Mover» (`mode.glyph.tool.mover`, `apps/web/src/lib/drawing.ts:14`)
- **Proposed:** English: Handle. Spanish: Manejador.
- **Why:** Four type sources against one say «manejador». [handle]
- **Instead:** Keep «tirador»: BirdFont and one line of the Glyphs home page.
- **Strongest objection:** Longer; «tirador» is clear in general Spanish.
- **Confidence:** high

### P080. «{N} nodos» that deletes work

`rename`

- **Today:** «{N} nodos» (`mode.glyph.hud.nodes`, `apps/web/src/modes/glyph/Tools.tsx:122`)
- **Proposed:** English: Remove {N} moved points. Spanish: Quitar {N} nodos movidos. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It reads as a count among view switches and deletes the retouch. [point]
- **Instead:** Move it to the letter adjustments: Where «Restablecer nodos» already is.
- **Strongest objection:** Long in a view bar.
- **Confidence:** high on the problem

### P081. «Guía»: the letter that is not in the font yet

`split`

- **Today:** «Guía» (`mode.glyph.hud.guide`, `apps/web/src/modes/glyph/Tools.tsx:116`); «Conservar «{x}»» (`mode.glyphs.keep`, `apps/web/src/modes/GlyphsGrid.tsx:60`); «Dejar «{x}» sin dibujar» (`mode.glyphs.drop`, `apps/web/src/modes/GlyphsGrid.tsx:61`); «Conservar la guía» (`mode.glyph.start.keep`, `apps/web/src/modes/glyph/Tools.tsx:70`)
- **Proposed:** English: Placeholder. Spanish: Provisional.
- **Why:** It is not exported, and nothing in the word says so. [placeholder-letter]
- **Instead:** Template glyph: RoboFont; "template" is taken.
- **Strongest objection:** No source for the word in either language.
- **Confidence:** medium

### P082. The side space of a letter

`merge`

- **Today:** «Izq.» (`group.glyph.left`, `apps/web/src/components/LetterFields.tsx:67`); «Margen izquierdo Δ» (`group.glyph.lsb`, `apps/web/src/components/Inspector.tsx:139`); «Margen derecho Δ» (`group.glyph.rsb`, `apps/web/src/components/Inspector.tsx:149`); «[margin lines on the canvas, no visible name]» (`mode.glyph.canvas.margin`, `apps/web/src/modes/glyph/Canvas.tsx:179`); and 3 more in the JSON
- **Proposed:** English: Left / Right sidebearing; Sidebearing adjustment (+5). Spanish: Espacio lateral izquierdo / derecho; ajuste del espacio lateral.
- **Why:** Seven wordings, sometimes for a value and sometimes for a delta (F21). [F21, sidebearing, adjustment]
- **Instead:** «Margen»: Today's word; FontForge and TypeType; suggests a page. «Prosa»: Spain; the RAE uses it for the space built into the font.
- **Strongest objection:** Long: tight places need «Izq.» and «Der.» with a hint.
- **Confidence:** high

### P083. Group «Glifo {n}»

`term`

- **Today:** «Glifo {n}» (`group.glyph`, `apps/web/src/components/Inspector.tsx:134`); «Nota para este glifo (la leen también los agentes)» (`group.glyph.note`, `apps/web/src/components/Inspector.tsx:204`)
- **Proposed:** English: Glyph {n}. Spanish: Glifo {n}.
- **Why:** Holds what departs from the family in one glyph; «glifo» and «letra» alternate inside. [F10, glyph, adjustment]
- **Instead:** «Ajustes de {n}»: Says what it holds.
- **Strongest objection:** A third «glifo» in one screen.
- **Confidence:** medium

### P084. «Quitar todos los ajustes de {n}»

`rename`

- **Today:** «Quitar todos los ajustes de {n}» (`group.glyph.clear`, `apps/web/src/components/Inspector.tsx:216`)
- **Proposed:** English: Remove the parameter adjustments of {n}. Spanish: Quitar los ajustes de parámetros de {n}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It leaves the drawing, the retouch and the note. [adjustment]
- **Instead:** Say it in the hint: Shorter label.
- **Strongest objection:** Longer label.
- **Confidence:** medium

### P085. Adjust a parameter for one letter from the parameter

`move`

- **Today:** «Añadir ajuste de parámetro…» (`group.glyph.addparam`, `apps/web/src/components/Inspector.tsx:186`)
- **Proposed:** English: Adjust only in {n}. Spanish: Ajustar solo en {n}. Place: The row of each parameter. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Today it is reached through a select, not from the parameter itself. [adjustment]
- **Instead:** Leave the select: It lists only what applies.
- **Strongest objection:** One more action in each row.
- **Confidence:** low

### P086. «Para revisar» / «Observaciones»

`rename`

- **Today:** «Para revisar» (`group.glyph.notes`, `apps/web/src/components/DrawingNotes.tsx:18`)
- **Proposed:** English: Outline checks. Spanish: Avisos del dibujo.
- **Why:** One word away from «Conviene revisar», another list. [F17, outline-checks, notice]
- **Instead:** «Comprobaciones del dibujo»: Partner of the English and of the general word.
- **Strongest objection:** English names the tests, Spanish the messages.
- **Confidence:** medium

### P087. Canvas, points and start groups of the editor

`term`

- **Today:** «Lienzo de {n}» (`mode.glyph.canvas`, `apps/web/src/modes/glyph/Canvas.tsx:283`); «Empezar {x}» (`mode.glyph.start`, `apps/web/src/modes/glyph/Tools.tsx:67`); «Puntos elegidos» (`mode.glyph.points`, `apps/web/src/modes/glyph/Tools.tsx:76`)
- **Proposed:** English: Canvas; Start {x}; Selected points. Spanish: Lienzo de {n}; Empezar {x}; Nodos elegidos. (The english wording is proposed here, not taken from the study.)
- **Why:** The drawing area is the one use of canvas / «lienzo» both studies keep. [F22, canvas, point]
- **Strongest objection:** None known.
- **Confidence:** medium

### P088. «Invertir»

`rename`

- **Today:** «Invertir» (`mode.glyph.points.reverse`, `apps/web/src/modes/glyph/Tools.tsx:97`)
- **Proposed:** English: Reverse direction. Spanish: Invertir el sentido. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Beside two «Voltear» it reads as a third mirror.
- **Instead:** Only the hint: Low severity.
- **Strongest objection:** Longer.
- **Confidence:** medium

### P089. Buttons «[» and «]»

`rename`

- **Today:** «[» (`mode.glyph.prev`, `apps/web/src/modes/glyph/Grades.tsx:38`)
- **Proposed:** English: Previous / Next glyph. Spanish: Glifo anterior / siguiente. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The visible label is the shortcut. [glyph]
- **Instead:** An arrow icon: Same width.
- **Strongest objection:** None known.
- **Confidence:** medium

### P090. The strip changes what is shown, not the master being edited

`behaviour-note`

- **Today:** «{Light} {Regular} {Bold}» (`mode.glyph.strip`, `apps/web/src/modes/glyph/Strip.tsx:12`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** It moves the position and leaves «Master a editar» as it was, while the picker moves both. [master, axis-position]
- **Instead:** Move both: One idea of where you are.
- **Strongest objection:** Some may look at Bold while editing Regular on purpose.
- **Confidence:** high

## Spacing mode

### P091. Overall spacing within the spacing mode

`move`

- **Today:** «Espaciado» (`group.ritmo.knob.spacing`, `packages/engine/src/params.ts:111`)
- **Proposed:** English: Spacing. Spanish: Espaciado. Place: The spacing mode, beside sidebearings and pairs.
- **Why:** The multiplier is at the foot of the panel, below the fold, also in the mode where spacing is done. Glyphs, FontLab and RoboFont keep this work in one view. [F03, spacing]
- **Instead:** Leave it with the parameters and repeat it there: It is a parameter of each master.
- **Strongest objection:** It would stop being where every other parameter is.
- **Confidence:** medium

### P092. «Espaciado» the parameter and the tester sheet

`split`

- **Today:** «Espaciado» (`group.ritmo.knob.spacing`, `packages/engine/src/params.ts:111`); «Espaciado» (`mode.tester.section.spacing`, `apps/web/src/modes/Tester.tsx:18`)
- **Proposed:** English: Spacing; Spacing proof. Spanish: Espaciado; Muestra de espaciado. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The sheet shows spacing and cannot change it. [F03, spacing, proof]
- **Instead:** Move the sheet into the spacing mode: One «Espaciado» less.
- **Strongest objection:** Own wording for the sheet.
- **Confidence:** medium

### P093. Pairs that nobody can find

`move`

- **Today:** «[kerning handle under each pair: a number or a dot, no visible name]» (`mode.rhythm.kern`, `apps/web/src/modes/Rhythm.tsx:173`)
- **Proposed:** English: Kerning pairs. Spanish: Pares de kerning. Place: A list of pairs in the spacing mode.
- **Why:** The only way to kern is a faint dot between letters, and there is no list of pairs. [F03, F24, kerning-pair]
- **Instead:** A stronger mark: No list.
- **Strongest objection:** A list is new work, not copy.
- **Confidence:** high on the problem

### P094. Bands and handles without role or name

`behaviour-note`

- **Today:** «[margin bands of each letter, no visible name]» (`mode.rhythm.band`, `apps/web/src/modes/Rhythm.tsx:164`); «[kerning handle under each pair: a number or a dot, no visible name]» (`mode.rhythm.kern`, `apps/web/src/modes/Rhythm.tsx:173`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** SVG shapes that assistive technology cannot tell apart (F24). [F24]
- **Strongest objection:** None known.
- **Confidence:** high

### P095. Agents can solve spacing and people cannot

`behaviour-note`

- **Today:** «Ritmo» (`mode.rhythm`, `apps/web/src/lib/store.ts:14`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** solve_spacing has no control in the dashboard (F03). [F03, spacing]
- **Instead:** Ask an agent: Needs a key.
- **Strongest objection:** New feature, not copy.
- **Confidence:** high

## Glyph overview

### P096. Two buttons to add a glyph

`merge`

- **Today:** «Añadir glifo» (`rail.add`, `apps/web/src/components/GlyphRail.tsx:128`); «Añadir glifo…» (`mode.glyphs.add`, `apps/web/src/modes/GlyphsGrid.tsx:59`)
- **Proposed:** English: Add glyph…. Spanish: Añadir glifo…. (The english wording is proposed here, not taken from the study.)
- **Why:** Both are visible at once in the overview. [glyph]
- **Instead:** Keep both: The list is also there in other modes.
- **Strongest objection:** None known.
- **Confidence:** low

### P097. Counts of glyphs that do not match

`rename`

- **Today:** «{305/305} dibujados» (`rail.coverage`, `apps/web/src/components/GlyphRail.tsx:130`); «307 glifos en el juego de caracteres» (`mode.glyphs.count`, `apps/web/src/modes/GlyphsGrid.tsx:55`)
- **Proposed:** English: {n} of {m} drawn; {n} glyphs; Coverage of Latin Core: {n} of {m}. Spanish: {n} de {m} dibujados; {n} glifos; Cobertura Latin Core: {n} de {m}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** 305/305, 307 and 290/351 count different sets on one font (F27). [F27, glyph]
- **Instead:** One total: They measure different things.
- **Strongest objection:** Longer readings.
- **Confidence:** medium

### P098. «Completar alfabeto…» opens on a finished alphabet

`behaviour-note`

- **Today:** «Completar alfabeto…» (`mode.glyphs.complete`, `apps/web/src/modes/GlyphsGrid.tsx:58`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The dialog has nothing to do and asks to draw a letter. [F28]
- **Instead:** Disable it and say why: Keeps the place known.
- **Strongest objection:** None known.
- **Confidence:** high

### P099. Removing: six verbs

`rename`

- **Today:** «Quitar «{x}»» (`mode.glyphs.remove`, `apps/web/src/modes/GlyphsGrid.tsx:62`); «Eliminar tipografía…» (`menu.project.delete`, `apps/web/src/components/TopBar.tsx:60`)
- **Proposed:** English: Delete (typeface); Remove (from a set); Clear (a text). Spanish: Eliminar; Quitar; Borrar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Quitar, Borrar, Eliminar, Limpiar, Vaciar and Descartar for similar acts; «Eliminar» is reversible in the menu and final in the trash (F20). [F20, trash]
- **Instead:** «Mover a la papelera» in the menu: Both studies give the action; says that it can be undone.
- **Strongest objection:** The studies cover only the trash.
- **Confidence:** medium

### P100. Triangle that leads to three places

`behaviour-note`

- **Today:** «[triangle and number] {N} / Sin comparar» (`rail.notices`, `apps/web/src/components/Judge.tsx:94`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The same count filters the list, opens the export mode or opens the agents panel depending on what it holds. [F17, notice]
- **Instead:** Always filter the list: Predictable.
- **Strongest objection:** None known.
- **Confidence:** high

## Tester

### P101. «Motor» / «Fuente real»

`rename` · **contested**

- **Today:** «Render» (`mode.tester.render`, `apps/web/src/modes/Tester.tsx:260`)
- **Proposed:** English: Live preview / Compiled font. Spanish: Vista rápida / Fuente compilada.
- **Why:** They describe the implementation; the person wants to know whether it looks like the exported font (F14). [F14, live-preview, compiled-font]
- **Instead:** «Vista previa»: Usual, and both are previews. Choose automatically: Then no words are needed; loses the comparison.
- **Strongest objection:** «Vista rápida» has no source; only the verb «compilar» is attested.
- **Confidence:** high on dropping «Motor»; low on the Spanish pair

### P102. «Tracking» in the tester and in the piece

`term` · **contested**

- **Today:** «Tracking» (`mode.tester.tracking`, `apps/web/src/modes/Tester.tsx:298`); «Tracking» (`group.lt.trazado.tracking`, `apps/web/src/components/LetteringInspector.tsx:110`)
- **Proposed:** English: Tracking. Spanish: Tracking.
- **Why:** The studies keep the word; «interletraje» and «prosa» have opposite meanings by source. [F16, tracking]
- **Instead:** «Espacio entre letras»: The plainest; long. «Interletraje»: The RAE's usual rendering.
- **Strongest objection:** Flagged as English in a Spanish interface.
- **Confidence:** medium

### P103. Group «Render»

`term`

- **Today:** «Render» (`mode.tester.render`, `apps/web/src/modes/Tester.tsx:260`); «Sección del tester» (`mode.tester.section`, `apps/web/src/modes/Tester.tsx:255`)
- **Proposed:** English: Preview with; Sheet. Spanish: Ver con; Hoja. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** «Render» is English and the only name of the switch; «Sección del tester» follows the mode. [F14, F16, live-preview]
- **Instead:** No name: The options explain themselves once renamed.
- **Strongest objection:** Own wording.
- **Confidence:** low

### P104. Three indicators of who draws

`merge`

- **Today:** «Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor» (`mode.tester.renderstate`, `apps/web/src/modes/Tester.tsx:268`)
- **Proposed:** English: One indicator, in the switch. Spanish: Un solo indicador, en el conmutador. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The switch, a line beside it and the top bar say the same (F14). [F14, live-preview, compiled-font]
- **Strongest objection:** The line also warns of substituted letters.
- **Confidence:** medium

### P105. «A/B» and «Instantánea»

`rename`

- **Today:** «A/B» (`mode.tester.compare`, `apps/web/src/modes/Tester.tsx:272`); «Instantánea» (`mode.tester.snapshot`, `apps/web/src/modes/Tester.tsx:281`); «Viendo: {…} A» (`dialog.criadero.compare.flip`, `apps/web/src/modes/Criadero.tsx:95`)
- **Proposed:** English: Compare; Take snapshot. Spanish: Comparar (A/B); Instantánea.
- **Why:** «A/B» does not say which side is which; a camera and «Instantánea» read as a picture. Four ways to keep a moment are never related (F12). [F12, snapshot, comparison-point, revision]
- **Instead:** Keep «A/B»: Short, known by those who test products.
- **Strongest objection:** «Instantánea» still suggests a photo.
- **Confidence:** high

### P106. «Recuperar» for a snapshot and for the trash

`rename`

- **Today:** «Recuperar» (`mode.tester.recover`, `apps/web/src/modes/Tester.tsx:280`)
- **Proposed:** English: Go back to the snapshot. Spanish: Volver a la instantánea. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** One verb brings back a snapshot and a deleted typeface; the studies keep Restore / «restaurar» for the trash. [F12, snapshot, trash]
- **Instead:** Only change the trash: «Restaurar» is the usual word there.
- **Strongest objection:** Longer.
- **Confidence:** medium

### P107. Size and leading that do nothing

`behaviour-note`

- **Today:** «Tamaño» (`mode.tester.size`, `apps/web/src/modes/Tester.tsx:295`); «Interlínea» (`mode.tester.leading`, `apps/web/src/modes/Tester.tsx:296`); «Cascada» (`mode.tester.section.waterfall`, `apps/web/src/modes/Tester.tsx:15`); «Párrafos» (`mode.tester.section.paragraphs`, `apps/web/src/modes/Tester.tsx:16`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Size has no effect in two sheets and stops at 64 px in a third; leading has none in one and is floored in another, whose caption prints the wrong number (F04). [F04]
- **Instead:** Disable with a reason: Smallest change. Make them work: What the label promises.
- **Strongest objection:** None known.
- **Confidence:** high

### P108. «Faltantes» says it uses no fallback font

`behaviour-note`

- **Today:** «Faltantes» (`mode.tester.missing`, `apps/web/src/modes/Tester.tsx:300`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** With the compiled font, system letters replace the missing ones. [F16, compiled-font]
- **Strongest objection:** Misleads about coverage.
- **Confidence:** high

### P109. Tracking in two units

`behaviour-note`

- **Today:** «Tracking» (`mode.tester.tracking`, `apps/web/src/modes/Tester.tsx:298`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Per mille here and parts of the em in a piece; both studies ask for one unit. [F16, tracking]
- **Instead:** Convert only the display: Saved pieces untouched.
- **Strongest objection:** Changing the stored unit would alter saved pieces. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P110. Sample texts

`rename`

- **Today:** «Escribe para probar… (/nombre inserta un glifo)» (`mode.tester.text`, `apps/web/src/modes/Tester.tsx:286`); «Textos…» (`mode.tester.presets`, `apps/web/src/modes/Tester.tsx:287`)
- **Proposed:** English: Sample text; presets in one language. Spanish: Texto de muestra. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Four names for a sample text, and a list that mixes «Pangram EN» with «Pangrama ES». [F16]
- **Instead:** Keep «Texto de prueba»: In the tester it is a test.
- **Strongest objection:** None known.
- **Confidence:** low

### P111. «Nueva tirada» of the adhesion text

`split`

- **Today:** «Nueva tirada» (`mode.tester.adhesion`, `apps/web/src/modes/Tester.tsx:190`)
- **Proposed:** English: Other words. Spanish: Otras palabras. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The same words redraw designs in the variations mode; a «tirada» is a print run. [F18, randomize]
- **Instead:** Same label as every redraw: One word for one act.
- **Strongest objection:** Own wording.
- **Confidence:** low

## Variations and Criadero

### P112. «Variaciones» and «Criadero» do one job

`merge` · **contested**

- **Today:** «Variaciones» (`mode.variations`, `apps/web/src/lib/store.ts:15`); «Variación» (`mode.variations.amount`, `apps/web/src/modes/Variations.tsx:103`)
- **Proposed:** English: open. Spanish: open.
- **Why:** Random children, two crossed, one applied: with other words, a number against three levels, and the same five buttons with the opposite sense (F11). [F11, explore-mode, criadero]
- **Instead:** One tool with two depths: One name, one vocabulary. Two tools with shared words: Variant, amount, lock; smaller change.
- **Strongest objection:** A merge is product work; neither study judged it.
- **Confidence:** high on the overlap; low on the solution

### P113. «Criadero»

`term` · **contested**

- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`); «Criadero» (`mode.variations.criadero`, `apps/web/src/modes/Variations.tsx:114`); «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`); «Variación: Menos / Media / Más» (`panel.criadero.level`, `apps/web/src/modes/Criadero.tsx:264`)
- **Proposed:** English: Evolve. Spanish: Criadero.
- **Why:** Product name. English drops the metaphor; Spanish keeps it with a subtitle: «cruza y elige variantes». [F11, criadero]
- **Instead:** One tone: Breed / «Criadero»: The verb is real in this field; odd as a place. «Variantes de tus elegidas» / Variants from your picks: The plain fallback of the English study.
- **Strongest objection:** A farm for animals to a newcomer; and the languages no longer share an image, which the vocabulary around it depends on.
- **Confidence:** low

### P114. «Camada», «cría», «tirada»

`rename` · **contested**

- **Today:** «Nueva camada ↵» (`panel.criadero.breed`, `apps/web/src/modes/Criadero.tsx:273`); «Actual 1 / Cría {n}» (`panel.criadero.tile`, `apps/web/src/modes/Criadero.tsx:131`); «G0 › G1…» (`panel.criadero.gens`, `apps/web/src/modes/Criadero.tsx:253`); «Cría #{n} junto a su padre» (`dialog.criadero.compare`, `apps/web/src/modes/Criadero.tsx:88`)
- **Proposed:** English: Generation; variant; parents. Spanish: Camada; variante; generación; padres.
- **Why:** «Cría» is an animal and «tirada» a print run; «variante» says what one looks at. [F11, F18, generation-vocabulary]
- **Instead:** «Generación» for the set too: One word in both languages.
- **Strongest objection:** «Camada» with «variante» mixes two images.
- **Confidence:** medium

### P115. A new draw: six wordings

`rename` · **contested**

- **Today:** «Otra versión» (`group.piel.reroll`, `apps/web/src/components/SkinSection.tsx:59`); «Nueva tirada» (`panel.criadero.reroll`, `apps/web/src/modes/Criadero.tsx:271`); «Otra» (`group.lt.letter.seed`, `apps/web/src/components/LetteringInspector.tsx:237`)
- **Proposed:** English: Randomize; More variants (grid). Spanish: Otra variante; otra camada (Criadero).
- **Why:** Nueva tirada, Nueva camada, Otra versión, Otra, Nueva semilla and Otra semilla for one act (F18). [F18, randomize, seed]
- **Instead:** «Al azar»: FontForge's rendering of Randomize.
- **Strongest objection:** «Otra variante» of a skin or of one letter sounds as if it adds one; in the Criadero two buttons still make a litter.
- **Confidence:** medium in English; low in Spanish

### P116. Applying: seven verbs

`merge`

- **Today:** «Poner {piel}» (`group.piel.apply`, `apps/web/src/components/SkinSection.tsx:53`); «Aplicar» (`mode.variations.apply`, `apps/web/src/modes/Variations.tsx:119`); «Atajos de teclado» (`dialog.help`, `apps/web/src/components/Chrome.tsx:161`); «Vestir con {piel}… / Ajustar la piel {piel}» (`command.skin`, `apps/web/src/components/CommandPalette.tsx:77`)
- **Proposed:** English: Apply; Accept (a proposal). Spanish: Aplicar; Aceptar (una propuesta). (The english wording is proposed here, not taken from the study.)
- **Why:** Aplicar, Poner, Vestir con, Aceptar, Adoptar, Conservar and Usar make the person ask whether something else happens (F18). [F18, apply-accept]
- **Instead:** Keep «Poner» and «Quitar» for skins: A natural pair.
- **Strongest objection:** English "Apply" has no entry in its study.
- **Confidence:** medium

### P117. The same group buttons mean «may vary» and «stays fixed»

`split`

- **Today:** «Proporciones / Color / Forma / Remates / Ritmo» (`mode.variations.groups`, `apps/web/src/modes/Variations.tsx:106`); «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`)
- **Proposed:** English: May change: …; Keep fixed: …. Spanish: Puede variar: …; Dejar fijo: …. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Pressed has opposite senses in the two tools; «Fijar» also pins the comparison point. [F11, comparison-point]
- **Instead:** One sense in both: Solves it at the root; changes behaviour.
- **Strongest objection:** The labels do not cure the opposite states.
- **Confidence:** high on the problem

### P118. Locking a letter also locks the family

`behaviour-note`

- **Today:** «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» (`panel.criadero.locks`, `apps/web/src/modes/Criadero.tsx:244`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Fixing one letter freezes thickness, terminals, serifs and heights; it is told only in a tooltip and afterwards. [F11]
- **Instead:** Say it before: Copy.
- **Strongest objection:** None known.
- **Confidence:** high

### P119. «Variación»: amount, tile and light

`split`

- **Today:** «Variación» (`mode.variations.amount`, `apps/web/src/modes/Variations.tsx:103`); «Variación» (`group.lt.acabado.variation`, `packages/lettering/src/schema.ts:151`)
- **Proposed:** English: Amount of change; variant; (finish) open. Spanish: Cuánto cambian; variante; (acabado) por decidir. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Three referents for one word (F22). [F22, generation-vocabulary]
- **Strongest objection:** Own wording.
- **Confidence:** medium

### P120. «Interpolar» two designs

`rename`

- **Today:** «Interpolar» (`mode.variations.interp`, `apps/web/src/modes/Variations.tsx:120`)
- **Proposed:** English: Blend. Spanish: Mezclar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Interpolating masters is what the axis does.
- **Instead:** Keep «Interpolar»: It is the same operation.
- **Strongest objection:** Own wording; low severity.
- **Confidence:** low

### P121. «La pieza» said of a typeface

`rename`

- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **Proposed:** English: typeface. Spanish: la tipografía.
- **Why:** The Criadero of typefaces speaks of «la pieza»; both studies forbid it. [F05, piece, criadero]
- **Strongest objection:** Shared texts need two versions.
- **Confidence:** high

### P122. The parameters stay editable beside the Criadero

`behaviour-note`

- **Today:** «Criadero» (`panel.criadero`, `apps/web/src/modes/Criadero.tsx:252`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** The piece inspector hides its controls there; the panel of the typeface does not. [F19]
- **Strongest objection:** None known.
- **Confidence:** medium

### P123. Tooltip of «Proponer» sends to a place that does not exist

`rename`

- **Today:** «Proponer» (`panel.criadero.propose`, `apps/web/src/modes/Criadero.tsx:277`)
- **Proposed:** English: Propose: it will wait in Proposals. Spanish: Proponer: espera en Propuestas. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** It says «Propuestas» and they are in «Agentes» (F02). [F02, proposals-place, proposal]
- **Instead:** Change the text to «Agentes»: Until the place is renamed.
- **Strongest objection:** Right only once that place is called so.
- **Confidence:** high

### P124. Comparison of a child with its parent

`term`

- **Today:** «Cría #{n} junto a su padre» (`dialog.criadero.compare`, `apps/web/src/modes/Criadero.tsx:88`)
- **Proposed:** English: Variant {n} beside its parent. Spanish: Variante {n} junto a su padre. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Follows the vocabulary of the Criadero. [generation-vocabulary]
- **Instead:** Keep «Cría»: Consistent with «Camada».
- **Strongest objection:** None known.
- **Confidence:** medium

## Export mode (today «Release»)

### P125. Card «Revisión»

`rename` · **contested**

- **Today:** «Revisión» (`card.review`, `apps/web/src/components/Review.tsx:110`)
- **Proposed:** English: Design checks. Spanish: Comprobaciones.
- **Why:** Three systems judge with overlapping words (F17); both studies keep one for automatic tests. «Revisión» is also a person's act and a saved state. [F17, checks]
- **Instead:** «Revisión»: Current; natural before exporting. «Auditoría»: Patens, TypeType; sounds like inspectors.
- **Strongest objection:** Thin Spanish evidence (1 for, 5 for rivals); the card also mixes the effects of changes.
- **Confidence:** medium

### P126. Card «Control de calidad» / «QA»

`rename` · **contested**

- **Today:** «Control de calidad» (`card.qa`, `apps/web/src/modes/Release.tsx:141`); «Ejecutar QA (OTS + Font Bakery)» (`command.qa`, `apps/web/src/components/CommandPalette.tsx:72`); «Ejecutar QA» (`card.qa.run`, `apps/web/src/modes/Release.tsx:143`)
- **Proposed:** English: File checks. Spanish: Comprobaciones del archivo.
- **Why:** Five names for one task; quality is a judgement the tools do not make. [F17, checks]
- **Instead:** «QA»: Known to engineers; in the agent role.
- **Strongest objection:** The tools (OTS, Font Bakery) must still be named in the detail.
- **Confidence:** medium

### P127. Levels «Impide publicar / Conviene revisar / Para saber / En orden»

`rename` · **contested**

- **Today:** «Impide publicar» (`card.review.block`, `apps/web/src/components/Review.tsx:113`); «Conviene revisar» (`card.review.warn`, `apps/web/src/components/Review.tsx:115`)
- **Proposed:** English: Blocks export; Worth a look; For your information; OK. Spanish: Errores; Advertencias; Información; Correcto.
- **Why:** «Publicar» goes with «Release»; FAIL and WARN are raw. [F17, severity-scale]
- **Instead:** «Impide exportar» and the other phrases as today: Partners of the English and already understood.
- **Strongest objection:** The two languages would speak in different registers.
- **Confidence:** medium

### P128. «Fijar ahora» / «Desde lo fijado»

`rename` · **contested**

- **Today:** «Fijar ahora» (`card.review.pin`, `apps/web/src/components/Judge.tsx:52`); «Fijar ahora: comparar los avisos desde aquí» (`command.pin`, `apps/web/src/components/CommandPalette.tsx:65`); «Soltar» (`card.review.unpin`, `apps/web/src/components/Judge.tsx:51`); «Desde que la abriste ({hora}) / Desde lo fijado ({hora})» (`card.review.reference`, `apps/web/src/components/Judge.tsx:50`)
- **Proposed:** English: Compared with when you opened it / the pinned state; Pin current state. Spanish: Comparar con: cuando la abriste / el punto marcado; Marcar este punto.
- **Why:** It does not say what is fixed, and «fijar» also locks traits; the palette explains what the button does not. [F12, comparison-point]
- **Instead:** «Fijar punto de comparación»: Keeps the verb, adds the object.
- **Strongest objection:** No primary source for the Spanish labels.
- **Confidence:** medium in English; low in Spanish

### P129. Effects of changes apart from the checks

`split`

- **Today:** «Revisión» (`card.review`, `apps/web/src/components/Review.tsx:110`); «Empeora / Mejora» (`panel.agents.card.effects`, `apps/web/src/components/Judge.tsx:106`)
- **Proposed:** English: Effects of your changes: Worse, Better. Spanish: Efecto del cambio: Empeora, Mejora.
- **Why:** The card mixes static checks with what a change made worse; the same findings are «avisos» on the canvas. [F17, effects-of-change]
- **Instead:** One list, two headings: Keeps a single place to look.
- **Strongest objection:** Two lists before exporting.
- **Confidence:** medium

### P130. Pending lines that lead nowhere

`move`

- **Today:** «Conviene revisar» (`card.review.warn`, `apps/web/src/components/Review.tsx:115`)
- **Proposed:** English: Go to the field. Spanish: Ir al campo. Place: A link in each pending line. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Licence, code and author are listed without a link to the field (F13). [F13]
- **Instead:** Move the metadata here: Then no link is needed.
- **Strongest objection:** None known.
- **Confidence:** high

### P131. The comparison point near what it governs

`move`

- **Today:** «Fijar ahora» (`card.review.pin`, `apps/web/src/components/Judge.tsx:52`)
- **Proposed:** English: Compared with…. Spanish: Comparar con…. Place: Where the effects of changes are shown.
- **Why:** A small grey text in one mode sets what the counts of every other mode mean. [F12, comparison-point]
- **Instead:** Repeat it in the notices: No move.
- **Strongest objection:** Little space where the notices are.
- **Confidence:** medium

### P132. Card «Release web» and button «Generar release»

`rename`

- **Today:** «Release web» (`card.release`, `apps/web/src/modes/Release.tsx:168`); «Generar release» (`card.release.build`, `apps/web/src/modes/Release.tsx:170`)
- **Proposed:** English: Font files; Export fonts. Spanish: Archivos de fuente; Exportar fuentes. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The card also makes the TTF for desktop, and mixes two languages. [F16, export]
- **Instead:** «Exportar» for both: One word for tab, card and button.
- **Strongest objection:** Whoever wants only the web files must be told what comes out.
- **Confidence:** high

### P133. «Abrir specimen»

`rename`

- **Today:** «Abrir specimen» (`card.release.specimen`, `apps/web/src/modes/Release.tsx:193`)
- **Proposed:** English: Open specimen. Spanish: Abrir espécimen. (The english wording is proposed here, not taken from the study.)
- **Why:** The Spanish form is attested by three sources. [F16, specimen]
- **Instead:** «Muestra»: For a quick render.
- **Strongest objection:** None known.
- **Confidence:** high

### P134. Card «Redonda y cursiva»

`term`

- **Today:** «Redonda y cursiva» (`card.pair`, `apps/web/src/modes/Release.tsx:103`)
- **Proposed:** English: Upright and italic. Spanish: Redonda y cursiva.
- **Why:** Both studies give the pair in these words. [upright, italic]
- **Instead:** Roman and italic: "Roman" is also a script, a serif and a start.
- **Strongest objection:** None known.
- **Confidence:** high

## Lettering

### P135. Inspector «Lettering»

`term` · **contested**

- **Today:** «Lettering» (`panel.lt`, `apps/web/src/components/LetteringInspector.tsx:35`)
- **Proposed:** English: Piece. Spanish: Pieza.
- **Why:** Once the workspace is Lettering, its inspector holds the parameters of one piece; the title would repeat the tab. [F05, lettering, piece]
- **Instead:** Keep «Lettering»: No change. Parameters / «Parámetros»: Partner of the panel of the typeface.
- **Strongest objection:** Own reading of the studies; neither names the inspector.
- **Confidence:** low

### P136. «Fuente de letras»

`split` · **contested**

- **Today:** «Orgánico (pincel) / Líquida / {tipografías}» (`panel.lt.bar.source`, `apps/web/src/modes/Lettering.tsx:141`)
- **Proposed:** English: Letters from: Font, Organic, Liquid. Spanish: Letras de: …. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** The source may not be a font; species and typefaces share one list without headings. [species]
- **Instead:** «Especie» as the label: The Spanish study keeps the noun; no control shows the word today.
- **Strongest objection:** Own Spanish wording; the Spanish study recommends another solution.
- **Confidence:** medium

### P137. Group «Trazado»

`rename` · **contested**

- **Today:** «Trazado» (`group.lt.trazado`, `apps/web/src/components/LetteringInspector.tsx:99`)
- **Proposed:** English: (open). Spanish: Línea base.
- **Why:** «Trazado» is a vector path in the trade; the group lays out the word. [F15, path, baseline]
- **Instead:** «Recorrido»: The study's other option. «Disposición»: Would also cover tracking, case and mirror; not studied.
- **Strongest objection:** The group also holds tracking, case and symmetry; and its first control is already «Línea base».
- **Confidence:** medium against the old name; low on the new

### P138. Group «Lienzo» of a piece

`rename` · **contested**

- **Today:** «Lienzo» (`group.lt.lienzo`, `apps/web/src/components/LetteringInspector.tsx:171`); «Margen» (`group.lt.lienzo.padding`, `apps/web/src/components/LetteringInspector.tsx:174`)
- **Proposed:** English: Artboard. Spanish: Formato.
- **Why:** Both studies keep canvas / «lienzo» for the drawing area; its «Margen» is a border, not a sidebearing. [F22, piece-frame, canvas]
- **Instead:** «Tamaño y márgenes»: The study's other option.
- **Strongest objection:** "Artboard" and «Formato» are not partners; both rest on passing remarks or one source.
- **Confidence:** medium in English; low in Spanish

### P139. «Composición» for one work

`merge`

- **Today:** «{nombre} / + Nueva…» (`panel.lt.bar.piece`, `apps/web/src/modes/Lettering.tsx:118`); «Nombre de la composición» (`panel.lt.empty.name`, `apps/web/src/modes/Lettering.tsx:73`); «Nueva pieza / Componer con {familia}» (`panel.lt.empty`, `apps/web/src/modes/Lettering.tsx:69`); «[bar of the piece, no visible name]» (`panel.lt.bar`, `apps/web/src/modes/Lettering.tsx:117`)
- **Proposed:** English: Piece; New piece. Spanish: Pieza; Nueva pieza.
- **Why:** The select and the form say «composición», the column and the messages «pieza» (F05). [F05, piece]
- **Instead:** «Lettering» as a noun: «un lettering»: Common in Spanish speech; the English study forbids "a lettering".
- **Strongest objection:** «Pieza» says nothing alone.
- **Confidence:** high

### P140. Creating a piece hidden in a select

`move`

- **Today:** «{nombre} / + Nueva…» (`panel.lt.bar.piece`, `apps/web/src/modes/Lettering.tsx:118`)
- **Proposed:** English: New piece. Spanish: Nueva pieza. Place: A button beside the select.
- **Why:** «+ Nueva…» is an option of a list, and nothing says that pieces cannot be renamed, duplicated or deleted. [F20, piece]
- **Instead:** Leave it and explain: Copy only.
- **Strongest objection:** Deleting pieces is new work.
- **Confidence:** medium

### P141. «Crear» stays disabled without a reason

`behaviour-note`

- **Today:** «Nombre de la composición» (`panel.lt.empty.name`, `apps/web/src/modes/Lettering.tsx:73`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** A name with accents, spaces or capitals disables the button with no message. [F20, piece]
- **Instead:** Accept the name and derive the id: Best for the person.
- **Strongest objection:** Names are file names in saved projects. Any change must stay in what is displayed: values and ids in saved projects do not change.
- **Confidence:** high

### P142. The finish is chosen in one place and adjusted in another

`merge`

- **Today:** «Mono / Grabado / Plata / Cromo / Cromo líquido» (`panel.lt.bar.finish`, `apps/web/src/modes/Lettering.tsx:147`); «Acabado» (`group.lt.acabado`, `apps/web/src/components/LetteringInspector.tsx:149`)
- **Proposed:** English: Finish. Spanish: Acabado.
- **Why:** Both are called «Acabado», at opposite ends of the screen; both studies keep the name. [finish]
- **Instead:** Bring the choice to the inspector: One place.
- **Strongest objection:** The bar loses its quickest control.
- **Confidence:** medium

### P143. Finish «Mono»

`rename`

- **Today:** «Mono / Grabado / Plata / Cromo / Cromo líquido» (`panel.lt.bar.finish`, `apps/web/src/modes/Lettering.tsx:147`)
- **Proposed:** English: Solid. Spanish: open.
- **Why:** Reads as monospaced or monoline. [F22, finish]
- **Instead:** «Plano»: The word the Spanish study uses when it lists the finishes; not a recommendation.
- **Strongest objection:** The id mono stays.
- **Confidence:** medium

### P144. The seed button: a bare number

`rename`

- **Today:** «{semilla}» (`panel.lt.bar.seed`, `apps/web/src/modes/Lettering.tsx:152`)
- **Proposed:** English: Seed {n}. Spanish: Semilla {n}.
- **Why:** Its exposed name is «11»; one click opens the Criadero or, with a letter chosen, redraws the whole piece (F08). [F08, seed]
- **Instead:** Two buttons: Randomize and Criadero: One effect each.
- **Strongest objection:** The word does not cure the two effects.
- **Confidence:** high

### P145. One button, two effects

`behaviour-note`

- **Today:** «{semilla}» (`panel.lt.bar.seed`, `apps/web/src/modes/Lettering.tsx:152`); «Criadero» (`panel.lt.bar.criadero`, `apps/web/src/modes/Lettering.tsx:160`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** What it does depends on whether a letter happens to be chosen, and the key R does something else. [F08, seed]
- **Instead:** Always redraw; leave the Criadero to its own button: Own suggestion; no source.
- **Strongest objection:** Work can be lost to a click, though it can be undone.
- **Confidence:** high

### P146. «Peso» of a piece

`rename`

- **Today:** «Peso» (`group.lt.estilo.weight`, `packages/lettering/src/schema.ts:94`)
- **Proposed:** English: Stroke thickness. Spanish: Grosor del trazo.
- **Why:** A fraction (0.09) under the word of the axis and, today, of the stem (F01). [F01, stroke-thickness-piece]
- **Instead:** Stroke weight: Figma; brings "weight" back. «Ancho del trazo»: FontForge, BirdFont; «ancho» is taken.
- **Strongest objection:** Short form «Grosor» is also used by a skin.
- **Confidence:** high

### P147. Groups «Estilo» and «Líquida» are the same thing

`merge`

- **Today:** «Estilo» (`group.lt.estilo`, `packages/lettering/src/species/index.ts:45`); «Líquida» (`group.lt.liquida`, `packages/lettering/src/species/index.ts:53`)
- **Proposed:** English: {name of the species}. Spanish: {nombre de la especie}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** The parameters of a species are titled «Estilo» in one and with its name in the other; «estilo» is a member of a family. [species, style]
- **Instead:** «Estilo» in both: Clashes with the trade term.
- **Strongest objection:** None known.
- **Confidence:** medium

### P148. Names «Orgánico» and «Líquida»

`term`

- **Today:** «Líquida» (`group.lt.liquida`, `packages/lettering/src/species/index.ts:53`); «Orgánico (pincel) / Líquida / {tipografías}» (`panel.lt.bar.source`, `apps/web/src/modes/Lettering.tsx:141`)
- **Proposed:** English: Organic; Liquid. Spanish: Orgánico; Líquida.
- **Why:** Options named by what they look like; both studies use them. [species]
- **Strongest objection:** Different gender in Spanish.
- **Confidence:** medium

### P149. Two symmetries, two growths, two webs

`split`

- **Today:** «Espejo: Libre / Simétrico» (`group.lt.trazado.mirror`, `apps/web/src/components/LetteringInspector.tsx:122`); «Crecimiento» (`group.lt.estilo.grow`, `packages/lettering/src/schema.ts:90`); «Extensión» (`group.lt.liquida.extend`, `packages/lettering/src/liquid/style.ts:48`); «Entradas» (`group.lt.liquida.entries`, `packages/lettering/src/liquid/style.ts:49`); and 1 more in the JSON
- **Proposed:** English: Say the scope: this letter / the whole piece. Spanish: Decir el ámbito: esta letra / toda la pieza. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** With a letter chosen, two sliders «Crecimiento» and two «Telaraña» are on screen; «Simétrico» and «Simetría» are different things. [F22]
- **Instead:** Headings do it already: If they stay in view.
- **Strongest objection:** Longer labels; not studied.
- **Confidence:** medium

### P150. «Capitular»

`rename`

- **Today:** «Capitular» (`group.lt.trazado.lead`, `apps/web/src/components/LetteringInspector.tsx:111`)
- **Proposed:** English: First letter size. Spanish: Tamaño de la primera letra. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A «capitular» is a drop cap; this only scales the first letter.
- **Instead:** Keep it: Close, and short.
- **Strongest objection:** Own wording; longer.
- **Confidence:** medium

### P151. Controls active where they do nothing

`behaviour-note`

- **Today:** «Intensidad» (`group.lt.acabado.intensity`, `apps/web/src/components/LetteringInspector.tsx:150`); «Grano» (`group.lt.acabado.grain`, `apps/web/src/components/LetteringInspector.tsx:151`); «Alcance» (`group.lt.estilo.reach`, `packages/lettering/src/schema.ts:103`)
- **Not copy:** recorded for the plan, not decided.
- **Why:** Intensity with Mono, grain with Mono and Engraved, and reach with field at 0 stay active. [F22, finish]
- **Instead:** Hide or disable them: As other finishes do.
- **Strongest objection:** None known.
- **Confidence:** high

### P152. Ways to change the form of a letter

`merge`

- **Today:** «Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa}» (`panel.lt.rail.form`, `apps/web/src/components/FormStrip.tsx:12`); «Otra» (`group.lt.letter.seed`, `apps/web/src/components/LetteringInspector.tsx:237`); «Letra {1} · “{n}”» (`group.lt.letter`, `apps/web/src/components/LetteringInspector.tsx:234`)
- **Proposed:** English: Forms of {n}; Randomize. Spanish: Formas de {n}; Otra variante. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Forms, sprout, «Otra» and seed; two of them write the same field. [F18, randomize]
- **Strongest objection:** The studies cover only the draw.
- **Confidence:** medium

### P153. «Encargos»

`rename`

- **Today:** «Encargos: {letra}» (`panel.lt.rail.orders`, `apps/web/src/components/Encargos.tsx:28`)
- **Proposed:** English: Missing letters. Spanish: Letras por dibujar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Does not say that nobody has drawn them; and the Spanish brief would be «descripción del encargo». [brief]
- **Instead:** Keep «Encargos: letras por dibujar»: The longer text already in the interface.
- **Strongest objection:** Own wording; the tool is list_commissions.
- **Confidence:** medium

### P154. «Partir de» / «Puntos de partida» of the liquid species

`split`

- **Today:** «Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida» (`group.lt.liquida.presets`, `apps/web/src/components/LetteringInspector.tsx:133`)
- **Proposed:** English: Presets. Spanish: open.
- **Why:** They set the parameters of something that exists; the gallery starts whole typefaces. [preset, starting-point]
- **Instead:** «Partir de»: The visible words; only the accessible name collides.
- **Strongest objection:** No Spanish word proposed.
- **Confidence:** medium

### P155. «Convertir en tipografía» and «Aptitud»

`merge`

- **Today:** «Convertir en tipografía…» (`panel.lt.bar.convert`, `apps/web/src/modes/Lettering.tsx:169`); «¿Puede ser una tipografía?» (`dialog.fitness`, `apps/web/src/components/FitnessPanel.tsx:72`)
- **Proposed:** English: Convert to typeface…; Can it be a typeface?. Spanish: Convertir en tipografía…; ¿Puede ser una tipografía?. (The english wording is proposed here, not taken from the study.)
- **Why:** One path has a button, a title and an accessible name that differ. [typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P156. «461 ms» and a finish as a state

`rename`

- **Today:** «{461} ms» (`panel.lt.bar.time`, `apps/web/src/modes/Lettering.tsx:175`); «Plata / Plata (navegador) / Plata: error» (`panel.lt.bar.heavy`, `apps/web/src/modes/Lettering.tsx:176`)
- **Proposed:** English: (remove); Final render ready. Spanish: (quitar); Versión final lista. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A bare time serves a developer; the name of the finish means that the final image is ready (F14). [F14, finish]
- **Instead:** Keep the time in a hint: For whoever tunes a piece.
- **Strongest objection:** Own wording; «versión» again.
- **Confidence:** medium

### P157. Stage, conflict and letters of the piece

`term`

- **Today:** «[stage of the piece, no visible name]» (`panel.lt.stage`, `apps/web/src/modes/Lettering.tsx:256`); «El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios.» (`panel.lt.conflict`, `apps/web/src/modes/Lettering.tsx:373`); «Letras de la pieza» (`panel.lt.rail`, `apps/web/src/components/LetterRail.tsx:18`)
- **Proposed:** English: Canvas; (message); Letters of the piece. Spanish: Lienzo; (mensaje); Letras de la pieza. (The english wording is proposed here, not taken from the study.)
- **Why:** The names follow from piece and canvas; «rev» in the conflict follows the decision on revision. [canvas, piece, revision]
- **Strongest objection:** None known.
- **Confidence:** medium

## Proposals and agents

### P158. Proposals in one place called Proposals

`move` · **contested**

- **Today:** «Agentes» (`panel.agents`, `apps/web/src/components/AgentPanel.tsx:167`); «Sin propuestas pendientes» (`panel.agents.empty`, `apps/web/src/components/AgentPanel.tsx:214`); «Propuestas» (`group.lt.propuestas`, `apps/web/src/components/LetteringInspector.tsx:54`)
- **Proposed:** English: Proposals. Spanish: Propuestas. Place: One panel for the typeface or the piece in view, with the author on each card.
- **Why:** Those of a typeface are under «Agentes» and those of a piece in its inspector; one says there are none while the other holds one (F02). [F02, proposals-place, proposal]
- **Instead:** Two places, each saying where the other is: No restructuring. Keep the place and add «Propuestas» to its title: Cheap: «Agentes y propuestas».
- **Strongest objection:** The studies support the name, not the merge; two stores lie behind.
- **Confidence:** high on the name; medium on one place

### P159. Panel «Agentes»

`term`

- **Today:** «Agentes» (`panel.agents`, `apps/web/src/components/AgentPanel.tsx:167`); «Agente integrado sin configurar» (`panel.agents.setup`, `apps/web/src/components/AgentPanel.tsx:98`)
- **Proposed:** English: Agents. Spanish: Agentes. (The english wording is proposed here, not taken from the study.)
- **Why:** Kept only for talking to agents and setting them up. [F02, proposals-place]
- **Instead:** «Asistente»: Not studied.
- **Strongest objection:** Without a key it holds only a set-up text.
- **Confidence:** medium

### P160. Card «Propuesta: {título}»

`term`

- **Today:** «Propuesta: {título}» (`panel.agents.card`, `apps/web/src/components/AgentPanel.tsx:47`)
- **Proposed:** English: Proposal: {title}. Spanish: Propuesta: {título}.
- **Why:** Plain word, and the one of the tools; suggestion sounds like advice. [proposal]
- **Instead:** Suggestion / «Sugerencia»: Google Docs; the best-known model.
- **Strongest objection:** No type tool uses it.
- **Confidence:** medium-high in English; medium in Spanish

### P161. Flags over the canvas

`term`

- **Today:** «Vista previa de la propuesta: {título}» (`flag.proposal`, `apps/web/src/App.tsx:88`); «Propuesta de lettering de {autor}: {título}» (`flag.ltproposal`, `apps/web/src/modes/Lettering.tsx:381`)
- **Proposed:** English: Preview of the proposal: {title}. Spanish: Vista previa de la propuesta: {título}. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** One wording for both workspaces. [proposal, preview]
- **Strongest objection:** None known.
- **Confidence:** medium

### P162. Reject where one accepts

`move`

- **Today:** «Aceptar» (`flag.proposal.accept`, `apps/web/src/App.tsx:92`); «Rechazar» (`group.lt.propuestas.reject`, `apps/web/src/components/LetteringInspector.tsx:60`)
- **Proposed:** English: Reject. Spanish: Rechazar. Place: The flag over the canvas, beside «Aceptar».
- **Why:** The flag of a typeface's proposal has only «Aceptar»; that of a piece has both, and another place shows an icon. [F02, proposal]
- **Instead:** Leave it out: rejecting deserves the full card: Slower on purpose.
- **Strongest objection:** A rejection by mistake.
- **Confidence:** high

### P163. Two «Agentes» at once

`merge`

- **Today:** «Agentes» (`topbar.agents`, `apps/web/src/components/TopBar.tsx:240`); «Agentes» (`panel.agents.tab`, `apps/web/src/components/AgentPanel.tsx:153`)
- **Proposed:** English: Agents (one button). Spanish: Agentes (un botón). (Wording proposed here in both languages, not taken from the studies.)
- **Why:** A tab at the edge and a button in the bar do the same, 60 px apart.
- **Instead:** Keep the tab: It is where the panel appears.
- **Strongest objection:** None known.
- **Confidence:** low

### P164. «Autónomo» and «Modo»

`rename`

- **Today:** «Proponer / Autónomo» (`panel.agents.mode`, `apps/web/src/components/AgentPanel.tsx:193`)
- **Proposed:** English: Propose / Write directly. Spanish: Proponer / Escribir sin preguntar. (Wording proposed here in both languages, not taken from the studies.)
- **Why:** Only the tooltip says that it writes in the font without asking. [proposal]
- **Instead:** Keep «Autónomo» and show the sentence: Known in agent tools.
- **Strongest objection:** Own wording; the tools call it auto.
- **Confidence:** medium

### P165. Roles «Kerner» and «Auditor QA»; «harness», «diff»

`rename`

- **Today:** «Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA» (`panel.agents.role`, `apps/web/src/components/AgentPanel.tsx:190`); «Sin propuestas pendientes» (`panel.agents.empty`, `apps/web/src/components/AgentPanel.tsx:214`)
- **Proposed:** English: Spacer / kerner; QA auditor. Spanish: open. (The english wording is proposed here, not taken from the study.)
- **Why:** English in Spanish names (F16); «Espaciador / Kerner» follows the owner's documentation. [F16, kerning, checks]
- **Instead:** «Espaciado y kerning»; «Comprobaciones»: Name the task and not the person.
- **Strongest objection:** The roles are named in AGENTS.md; no study covers them.
- **Confidence:** low

### P166. Codes in proposals and checks

`rename`

- **Today:** «Propuesta: {título}» (`panel.agents.card`, `apps/web/src/components/AgentPanel.tsx:47`)
- **Proposed:** English: Left sidebearing 0 → 5; OpenType features. Spanish: Espacio lateral izquierdo 0 → 5; Funciones OpenType.
- **Why:** Cards print «lsb», «rsb», «features» and brief keys; checks print «delta o nudge» (F16). [F16, sidebearing, opentype-feature]
- **Strongest objection:** Agents may match these texts: change what people read, not the contract.
- **Confidence:** high

## New typeface, italic, trash and dialogs

### P167. Gallery «¿De qué parte tu tipografía?»

`term` · **contested**

- **Today:** «¿De qué parte tu tipografía?» (`dialog.starts`, `apps/web/src/components/Starts.tsx:62`)
- **Proposed:** English: Start from…. Spanish: ¿De qué parte tu tipografía?.
- **Why:** A heading avoids the noun on which the studies disagree: Template against «punto de partida». [starting-point]
- **Instead:** Template: English study; an object with a name. «Punto de partida»: Spanish study; names the presets of a species today.
- **Strongest objection:** Agents and documentation still need a noun (list_starts).
- **Confidence:** medium

### P168. Start «Lienzo vacío»

`rename` · **contested**

- **Today:** «Lienzo vacío» (`dialog.starts.lienzo`, `packages/lettering/src/starts.ts:36`)
- **Proposed:** English: Blank typeface. Spanish: Desde cero.
- **Why:** A fourth sense of «lienzo»; both studies drop it. [F22, blank-typeface]
- **Instead:** «En blanco»: Usual for documents.
- **Strongest objection:** The section already has that heading: the card would repeat it.
- **Confidence:** medium

### P169. «Eliminar para siempre»

`rename` · **contested**

- **Today:** «Eliminar para siempre…» (`dialog.trash.erase`, `apps/web/src/components/Trash.tsx:193`)
- **Proposed:** English: Delete forever. Spanish: Eliminar definitivamente.
- **Why:** The words of the Google Drive help in each language. [F20, trash]
- **Instead:** Keep «para siempre»: Clearer, and the literal partner of the English.
- **Strongest objection:** Gains little.
- **Confidence:** low

### P170. «¿Para qué es?»: the free text

`split`

- **Today:** «¿Para qué es? (opcional; guía a los agentes)» (`dialog.starts.purpose`, `apps/web/src/components/Starts.tsx:80`)
- **Proposed:** English: Brief. Spanish: Descripción del encargo.
- **Why:** It is a text for the agents, not the switch that changes the checks (F06). [F06, brief]
- **Instead:** Keep the question and rename only the switch: Friendlier; the English study keeps "What is this typeface for?" as the prompt.
- **Strongest objection:** Longer and more formal; «encargo» already names missing letters.
- **Confidence:** high

### P171. Sections «Para leer», «Para titulares», «Experimentales»

`rename`

- **Today:** «Desde cero / Para leer / Para titulares / Experimentales» (`dialog.starts.section`, `apps/web/src/components/Starts.tsx:10`)
- **Proposed:** English: For text; For display; Experimental. Spanish: Para texto; Para titulares; Experimentales. (The spanish wording is proposed here or is today's, not taken from the study.)
- **Why:** They sort by the values of the switch in other words. [F06, intended-use]
- **Instead:** Keep «Para leer»: «Lectura» is good in a sentence.
- **Strongest objection:** «Para texto» is flatter.
- **Confidence:** medium

### P172. Starts that share a name with something else

`split`

- **Today:** «Osario» (`dialog.starts.osario`, `packages/lettering/src/starts.ts:49`); «Sigilos» (`group.lt.estilo.sigils`, `packages/lettering/src/schema.ts:100`); «Fractura» (`dialog.starts.fractura`, `packages/lettering/src/starts.ts:47`); «Romana» (`dialog.starts.romana`, `packages/lettering/src/starts.ts:41`); and 1 more in the JSON
- **Proposed:** English: (open). Spanish: Osario, Sigilo, Fractura, Romana, Egipcia.
- **Why:** «Osario» is the skin «Hueso»; «Sigilo», «Fractura», «Romana» are also parameters or options. [F22, starting-point]
- **Instead:** Leave them: proper names in a gallery: Low severity.
- **Strongest objection:** Ids are saved; no study covers proper names.
- **Confidence:** low

### P173. Italic dialog

`term`

- **Today:** «Crear cursiva / Unir con su redonda» (`dialog.italic`, `apps/web/src/components/Italic.tsx:77`); «Inclinación» (`group.ritmo.knob.slant`, `packages/engine/src/params.ts:110`); «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» (`menu.project.pair`, `apps/web/src/components/TopBar.tsx:56`)
- **Proposed:** English: Create italic / Join with its upright. Spanish: Crear cursiva / Unir con su redonda. (The english wording is proposed here, not taken from the study.)
- **Why:** The pair is right; the dialog and the parameter Slant should each say that the other exists (slant gives an oblique). [italic, upright, slant]
- **Strongest objection:** None known.
- **Confidence:** high

### P174. Delete dialog

`term`

- **Today:** «Eliminar tipografía» (`dialog.delete`, `apps/web/src/components/Trash.tsx:111`); «Eliminar «{familia}»» (`dialog.delete.go`, `apps/web/src/components/Trash.tsx:128`)
- **Proposed:** English: Move to Trash. Spanish: Mover a la papelera.
- **Why:** The action can be undone, and both studies give these words. [F20, trash]
- **Instead:** Keep «Eliminar tipografía»: Direct; the trash is explained inside.
- **Strongest objection:** In a dialog about the pieces that use it, the softer verb may hide the effect.
- **Confidence:** medium

### P175. Trash dialog

`term`

- **Today:** «Papelera» (`dialog.trash`, `apps/web/src/components/Trash.tsx:184`); «Recuperar» (`dialog.trash.restore`, `apps/web/src/components/Trash.tsx:192`)
- **Proposed:** English: Trash; Restore. Spanish: Papelera; Restaurar.
- **Why:** Same word in both studies and every general tool. [F20, trash]
- **Instead:** Bin: British English.
- **Strongest objection:** The folder _papelera keeps its name.
- **Confidence:** high

### P176. Trash visible before it holds anything

`move`

- **Today:** «Papelera» (`menu.project.trash`, `apps/web/src/components/TopBar.tsx:63`)
- **Proposed:** English: Trash. Spanish: Papelera. Place: Always in the project menu, with its count.
- **Why:** Whoever looks for it before deleting finds it only in the palette. [F20, trash]
- **Instead:** Leave it absent: Shorter menu.
- **Strongest objection:** An empty place in the menu.
- **Confidence:** low

### P177. Empty lab screen

`term`

- **Today:** «No hay ninguna tipografía» (`emptylab`, `apps/web/src/components/Trash.tsx:205`)
- **Proposed:** English: No typefaces yet. Spanish: No hay ninguna tipografía. (The english wording is proposed here, not taken from the study.)
- **Why:** No flag. [typeface]
- **Strongest objection:** None known.
- **Confidence:** medium

### P178. Dialogs «Completar alfabeto» and «Añadir glifo»

`term`

- **Today:** «Completar alfabeto» (`dialog.complete`, `apps/web/src/components/Complete.tsx:138`); «Añadir glifo» (`dialog.addglyph`, `apps/web/src/components/AddGlyph.tsx:50`); «{letra}: dibujada / de partes / de perillas» (`dialog.complete.tile`, `apps/web/src/components/Complete.tsx:65`); «Nombre» (`dialog.addglyph.name`, `apps/web/src/components/AddGlyph.tsx:54`)
- **Proposed:** English: Complete alphabet; Add glyph. Spanish: Completar alfabeto; Añadir glifo. (The english wording is proposed here, not taken from the study.)
- **Why:** The names say the task; inside, «de perillas» follows the change to parameters and the name field needs examples in view. [glyph, parameter]
- **Instead:** «Completar letras»: Not only the alphabet.
- **Strongest objection:** None known.
- **Confidence:** medium
