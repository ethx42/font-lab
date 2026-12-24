# Interface map of the dashboard

What each part of Font Lab's dashboard is called today, what it changes and where it sits. It describes and flags; it proposes no names. The same data, with source lines, exposed names, positions and evidence, is in `interface-map.json`.

Labels are quoted in Spanish as they appear. Square brackets hold an English description of something without a visible name. Braces mark a value that varies; « / » separates states or options. Marks: (c) read from code only, not seen in the browser.

## Counts

| Kind | Items |
|---|---|
| control | 374 |
| indicator | 39 |
| group | 34 |
| command | 29 |
| panel | 18 |
| shortcut | 18 |
| dialog | 10 |
| menu-item | 7 |
| mode | 7 |
| tool | 6 |
| menu | 1 |
| total | 543 |

| Area | mode | panel | group | control | tool | indicator | other |
|---|---|---|---|---|---|---|---|
| `topbar` | 0 | 1 | 2 | 12 | 0 | 3 | 8 |
| `modebar` | 0 | 1 | 0 | 1 | 0 | 0 | 0 |
| `statusbar` | 0 | 1 | 0 | 1 | 0 | 3 | 0 |
| `banner` | 0 | 1 | 0 | 6 | 0 | 0 | 0 |
| `toasts` | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| `flag.proposal` | 0 | 1 | 0 | 2 | 0 | 0 | 0 |
| `rail` | 0 | 1 | 0 | 5 | 0 | 2 | 0 |
| `panel.dna` | 0 | 1 | 9 | 91 | 0 | 4 | 0 |
| `mode.tester` | 1 | 0 | 2 | 20 | 0 | 1 | 0 |
| `mode.glyphs` | 1 | 0 | 0 | 9 | 0 | 2 | 0 |
| `mode.glyph` | 1 | 1 | 7 | 36 | 6 | 3 | 0 |
| `mode.rhythm` | 1 | 0 | 0 | 6 | 0 | 2 | 0 |
| `mode.variations` | 1 | 0 | 0 | 9 | 0 | 1 | 0 |
| `panel.criadero` | 0 | 1 | 0 | 15 | 0 | 0 | 1 |
| `mode.release` | 1 | 0 | 4 | 12 | 0 | 8 | 0 |
| `mode.lettering` | 1 | 7 | 7 | 84 | 0 | 5 | 0 |
| `panel.agents` | 0 | 1 | 2 | 13 | 0 | 3 | 0 |
| `panel.agents.tab` | 0 | 0 | 0 | 1 | 0 | 0 | 0 |
| `dialog.starts` | 0 | 0 | 0 | 19 | 0 | 1 | 1 |
| `dialog.delete` | 0 | 0 | 0 | 4 | 0 | 0 | 1 |
| `dialog.trash` | 0 | 0 | 0 | 6 | 0 | 0 | 1 |
| `dialog.italic` | 0 | 0 | 0 | 6 | 0 | 0 | 1 |
| `emptylab` | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `dialog.complete` | 0 | 0 | 0 | 7 | 0 | 0 | 1 |
| `dialog.addglyph` | 0 | 0 | 0 | 6 | 0 | 0 | 1 |
| `dialog.fitness` | 0 | 0 | 0 | 3 | 0 | 0 | 1 |
| `dialog.help` | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `dialog.palette` | 0 | 0 | 0 | 0 | 0 | 0 | 30 |
| `shortcuts` | 0 | 0 | 1 | 0 | 0 | 0 | 18 |

Templates count once: a knob's number field and reset, a glyph cell, a palette row.

Not seen in the browser: agent run and proposal cards of a typeface (no provider key, none pending); failed save, conflict, offline and read-only states; release build and QA results; a joined upright and italic pair; trash with content and the erase dialogs; notices of the judge (nothing had got worse); points bar of the letter editor, sketch, empty-canvas controls; a skin put on (its knobs); Líquida pieces, their fitness dialog, and the finish Cromo líquido; the elastic library (no sample project uses it).

## Tree

### [top bar, no visible name]

- [top bar, no visible name] `topbar` (panel, app): Holds project, workspace, axis, compile state, palette, history, theme and agents.
  - «Mostrar u ocultar la columna izquierda» `topbar.left` (control, app): Shows or hides the left column (glyphs, or the letters of the piece).
  - {the family name} `menu.project` (menu, app): Opens the list of typefaces and what can be done with them.
    - {familia} `menu.project.open` (menu-item, app): Saves, then opens another typeface.
    - «Redonda / Cursiva» `menu.project.half` (menu-item, app, c): Opens the upright or the italic of a joined family.
    - Eliminar «{familia}»… `menu.project.rowdelete` (menu-item, app): Asks before moving that typeface to the trash.
    - «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» `menu.project.pair` (menu-item, app): Opens the italic dialog, or the other half when the pair exists.
    - «Nueva tipografía…» `menu.project.new` (menu-item, app): Opens the starting-points gallery.
    - «Eliminar tipografía…» `menu.project.delete` (menu-item, app): Asks before moving the open typeface to the trash.
    - «Papelera» `menu.project.trash` (menu-item, app, c): Opens the trash.
  - «Espacio de trabajo» `topbar.workspace` (group, app): Switches between the typeface and its one-off pieces.
    - «Tipografía» `topbar.workspace.type` (control, app): Returns to the last typeface mode.
    - «Composición» `topbar.workspace.piece` (control, app): Opens the one-off pieces (mode 7).
  - {Weight (wght)} `topbar.axis` (group, view only): The design-space position everything is shown at.
    - «Animar eje» `topbar.axis.play` (control, view only): Sweeps the axis back and forth until stopped.
    - {axis.name} ({axis.tag}) `topbar.axis.slider` (control, view only): Moves the shown position along the axis (location); no master changes.
    - «Master {X} · {n}» `topbar.axis.marks` (indicator, view only): Marks where masters (diamonds) and instances (ticks) sit; not clickable on its own.
    - «Instancia» `topbar.axis.instance` (control, view only): Jumps to the position of a named instance.
    - «Valor {tag}» `topbar.axis.value` (control, view only): Types the axis position.
  - «Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local» `topbar.compile` (indicator, app): Tells whether the font file compiled from the current state is loaded.
  - «Solo lectura» `topbar.readonly` (indicator, app, c): Says that nothing is saved on this server.
  - «Comandos, glifos, modos…» `topbar.palette` (control, app): Opens the command palette.
  - «Deshacer» `topbar.undo` (control, project/family): Undoes the last edit of the typeface, or of the piece in the lettering workspace.
  - «Rehacer» `topbar.redo` (control, project/family): Redoes it.
  - «Cambiar tema» `topbar.theme` (control, app): Switches the interface between dark and light.
  - «Agentes» `topbar.agents` (control, app): Opens the panel with the agent and the proposals of the typeface.

### Modos del lienzo

- «Modos del lienzo» `modebar` (panel, app): Tabs of the typeface workspace; not rendered in the lettering workspace.
  - «Componer con esta fuente» `modebar.compose` (control, app): Opens the new-piece form with this typeface as its letters.

### [status bar, no visible name]

- [status bar, no visible name] `statusbar` (panel, app): Shortcuts of the mode, save state and server state.
  - «1–7 modos · ⌘K comandos · …» `statusbar.hints` (indicator, app): Lists the shortcuts of the current mode.
  - «Guardado · rev {N} / Cambios sin guardar» `statusbar.saved` (indicator, project/family): Save state and revision number.
  - «Guardar» `statusbar.save` (control, project/family, c): Saves the pending changes now (autosave runs anyway).
  - «En vivo / Servidor / Local / Conectando» `statusbar.server` (indicator, app): State of the connection to the lab server.

### [save and connection banner, no visible name]

- [save and connection banner, no visible name] `banner` (panel, project/family, c): Appears on a conflict, a refused save or a missing server.
  - «Usar la del servidor» `banner.theirs` (control, project/family, c): Replaces local changes with the server version.
  - «Mantener la mía» `banner.mine` (control, project/family, c): Saves the local version over the server one.
  - «Descargar copia» `banner.copy` (control, app, c): Downloads the project as a file.
  - «Reintentar» `banner.retry` (control, project/family, c): Tries the save again (or the connection, in the offline banner, line 54).
  - «Volver a lo último guardado» `banner.back` (control, project/family, c): Returns to the last saved state as an undoable edit.
  - Deshacer solo «{x}» `banner.undoletters` (control, letter, c): Takes back only the letters that block the save.

### [toasts, no visible name]

- [toasts, no visible name] `toasts` (indicator, app, c): Says what just happened, sometimes with an action («Deshacer», «Abrir», «Ver», «Recuperar») and «Cerrar».

### Vista previa de la propuesta: {título}

- «Vista previa de la propuesta: {título}» `flag.proposal` (panel, view only, c): Says that the canvas shows a proposal of the typeface.
  - «Salir (esc)» `flag.proposal.exit` (control, view only, c): Stops previewing.
  - «Aceptar» `flag.proposal.accept` (control, project/family, c): Applies the proposal as one undoable step.

### Glifos

- «Glifos» `rail` (panel, app): Every glyph of the set, to pick the current letter.
  - «Buscar glifo  /» `rail.search` (control, app): Filters the cells by name, character or code.
  - «Añadir glifo» `rail.add` (control, app): Opens the add-glyph dialog.
  - {305/305} dibujados `rail.coverage` (indicator, app): Glyphs with an outline over those of the set.
  - «Mayúsculas / Minúsculas / Cifras / Puntuación / Símbolos / Acentuadas / Espacios» `rail.category` (control, app): Folds a category.
  - {glifo} `rail.cell` (control, app): Click chooses the letter; double click opens it in «Glifo».
  - [triangle and number] {N} / Sin comparar `rail.notices` (control, view only, c): Counts the letters that got worse since the reference; filters the column to them, or goes to Release or to Agentes.
  - «con ajustes / retocada a mano / trazo propio / contorno propio» `rail.mark` (indicator, letter, c): A dot that says how far the letter departs from the knobs.

### ADN

- «ADN» `panel.dna` (panel, project/family): All the knobs, skin, kerning and metadata of the typeface; shown in every typeface mode.
  - «Master a editar: {Light} {Regular} {Bold} Todos» `panel.dna.target` (control, view only): Chooses which master the knobs write; naming one also moves the shown position there.
  - «Editando el master {Regular} en wght 400.» `panel.dna.note` (indicator, view only): Says what the knobs will change.
  - «Modificado respecto a la última versión guardada» `group.any.modified` (indicator, master): A point beside the name marks a knob that differs from the saved version.
  - {perilla} valor `group.any.value` (control, master): Types the value of a knob; may go past the slider.
  - «Restablecer {perilla}» `group.any.reset` (control, master, c): Returns a knob to the last saved value; in skins and pieces, to the default.
  - «experimental» `group.any.experimental` (indicator, view only): Marks a value outside the usual range of the knob (hatched band).
  - «Proporciones» `group.proporciones` (group, master): Heights and width of the letters.
    - «Altura de x» `group.proporciones.knob.xHeight` (control, master): Height of the flat lowercase letters.
    - «Altura de mayúsculas» `group.proporciones.knob.capHeight` (control, master): Height of the capitals.
    - «Ascendentes» `group.proporciones.knob.ascender` (control, master): Height of b d f h k l.
    - «Descendentes» `group.proporciones.knob.descender` (control, master): Depth of g j p q y (negative).
    - «Ancho» `group.proporciones.knob.width` (control, master): Multiplier of the width of the letter shapes.
  - «Color» `group.color` (group, master): Stem thickness, contrast and stress.
    - «Peso (asta)» `group.color.knob.weight` (control, master): Thickness of the vertical stems of a master, in units.
    - «Contraste» `group.color.knob.contrast` (control, master): Difference between thick and thin strokes: thin = thick x (1 - value).
    - «Eje de modulación» `group.color.knob.stress` (control, master): Angle of the axis on which strokes thicken.
    - «Látigo» `group.color.knob.taper` (control, master): Length of the whips that leave the ends of strokes.
    - «Nudo» `group.color.knob.swell` (control, master): Swelling of joins against a concave waist.
    - «Grabado» `group.color.knob.engrave` (control, master): Width of the fine lines cut along the thick strokes.
  - «Forma» `group.forma` (group, master): Curves, joins and optical corrections; also library-specific structure.
    - «Cuadratura» `group.forma.knob.squareness` (control, master): Bends round letters from ellipse to rounded square.
    - «Apertura» `group.forma.knob.aperture` (control, master): How open c, e, a and s end.
    - «Overshoot» `group.forma.knob.overshoot` (control, master): How far curves pass the x-height, cap height and baseline, as a share of the height.
    - «Adelgazamiento en uniones» `group.forma.knob.joinThin` (control, master): Share of the thin stroke that remains where arches leave the stem: 1 = no thinning, 0.3 = most.
    - «Compensación de curvas» `group.forma.knob.roundComp` (control, master): Extra thickness of round strokes against straight ones.
    - «Construcción» `group.forma.knob.construction` (control, project/family): Builds deco letters from solid shapes or from one line; for the whole family.
    - «Fractura» `group.forma.knob.fracture` (control, master): Turns curves into broken facets.
    - «Crecimiento» `group.forma.knob.grow` (control, master): How far branches and spines invade the letter.
    - «Caos» `group.forma.knob.chaos` (control, master): Disorder of angles, lengths and curves.
  - «Remates» `group.remates` (group, master): Ends of strokes, serifs, and in some libraries cuts, branches and webs.
    - «Terminal» `group.remates.knob.terminal` (control, project/family): Cuts stroke ends flat or round, for the whole family.
    - «Corte de terminal» `group.remates.knob.terminalCut` (control, master): Angle of a flat cut: from square to the stroke to horizontal.
    - «Serifas» `group.remates.knob.serif` (control, project/family): Chooses no serif, slab or bracketed serif for the whole family.
    - «Largo de serifa» `group.remates.knob.serifLength` (control, master): Length of serifs as a share of the stem.
    - «Grosor de serifa» `group.remates.knob.serifWeight` (control, master): Thickness of serifs as a share of the thin stroke.
    - «Unión de serifa» `group.remates.knob.serifBracket` (control, master): Size of the curve between serif and stem.
    - «Punta de serifa» `group.remates.knob.serifTip` (control, master): Thickness of the tip of the serif.
    - «Gota» `group.remates.knob.ball` (control, master): Ends of a c f g j r y, from pen cut to ball.
    - «Corte fino» `group.remates.knob.cutWidth` (control, master): Width of the cuts that separate the solid shapes of a letter.
    - «Esténcil» `group.remates.knob.stencil` (control, master): Extra gap between the shapes.
    - «Ramas» `group.remates.knob.branch` (control, master): Length of second and third level branches.
    - «Nido» `group.remates.knob.web` (control, master): Density of filaments inside the counters.
    - «Telarañas» `group.remates.knob.webs` (control, project/family): Chooses how webs are built in every counter, for the whole family.
    - «Goteo» `group.remates.knob.drip` (control, master): Length of drips and size of their bulbs.
    - «Garra» `group.remates.knob.hook` (control, master): Curve of the hooks at the tips.
  - «Ritmo» `group.ritmo` (group, master): Slant and overall letter spacing.
    - «Inclinación» `group.ritmo.knob.slant` (control, master): Slants every letter, in degrees; it also leans own outlines.
    - «Espaciado» `group.ritmo.knob.spacing` (control, master): Multiplies the side margins of every letter.
  - «Piel» `group.piel` (group, project/family): A finish over every letter that keeps the drawing underneath.
    - «Sin piel / Facetas / Cortes / Eco / Espinas / Hueso» `group.piel.card` (control, view only): Chooses a skin to look at; nothing is applied until «Poner».
    - «Poner {piel}» `group.piel.apply` (control, project/family, c): Puts the chosen skin on the family.
    - «Otra versión» `group.piel.reroll` (control, project/family, c): Draws the random part of the skin again (new seed).
    - «Quitar la piel» `group.piel.off` (control, project/family, c): Takes the skin off.
    - «Densidad» `group.piel.espinas.densidad` (control, project/family, c): Number of spikes per stroke.
    - «Largo» `group.piel.espinas.largo` (control, project/family, c): Size of the spikes.
    - «Gancho» `group.piel.espinas.gancho` (control, project/family, c): Curves the spikes.
    - «Garras» `group.piel.espinas.garras` (control, project/family, c): Sharpens the ends of the strokes.
    - «Azar» `group.piel.espinas.azar` (control, project/family, c): From regular to wild spikes.
    - «Cortes» `group.piel.cortes.cortes` (control, project/family, c): Number of cuts across the height.
    - «Ángulo» `group.piel.cortes.angulo` (control, project/family, c): Slope of the cuts.
    - «Hueco» `group.piel.cortes.hueco` (control, project/family, c): Air left by each cut.
    - «Desliz» `group.piel.cortes.desliz` (control, project/family, c): Shift of every other slice.
    - «Azar» `group.piel.cortes.azar` (control, project/family, c): From one rule to a different cut per letter.
    - «Filo» `group.piel.facetas.filo` (control, project/family, c): Angle at which the strokes are chiselled.
    - «Bisel» `group.piel.facetas.bisel` (control, project/family, c): How much corner the ends lose.
    - «Pulso» `group.piel.facetas.pulso` (control, project/family, c): From exact template to hand cut.
    - «Anillos» `group.piel.eco.anillos` (control, project/family, c): Repetitions of the outline.
    - «Aire» `group.piel.eco.aire` (control, project/family, c): White between rings.
    - «Grosor» `group.piel.eco.grosor` (control, project/family, c): Ink of the first ring.
    - «Caída» `group.piel.eco.caida` (control, project/family, c): Thins each ring.
    - «Surco» `group.piel.eco.surco` (control, project/family, c): White line engraved in the stem.
    - «Calado» `group.piel.hueso.calado` (control, project/family, c): How hollow the bone is.
    - «Cuernos» `group.piel.hueso.cuernos` (control, project/family, c): How many horns grow from the sides, and how long.
    - «Agujas» `group.piel.hueso.agujas` (control, project/family, c): Lengthens the ends of the strokes.
    - «Gancho» `group.piel.hueso.gancho` (control, project/family, c): Curves the horns.
    - «Barbas» `group.piel.hueso.barbas` (control, project/family, c): Fine spikes on needles and horns.
    - «Azar» `group.piel.hueso.azar` (control, project/family, c): From regular to irregular vertebrae.
  - «Glifo {n}» `group.glyph` (group, letter): What departs from the family in the current letter; in «Glifos», «Glifo» and «Ritmo».
    - «X / Y» `group.glyph.coords` (control, selection/point, c): Moves the chosen points to a typed position.
    - «Avance» `group.glyph.advance` (control, letter, c): Total width of a letter with its own drawing.
    - «Izq.» `group.glyph.left` (control, letter, c): Air at the left of a drawn letter.
    - «Der.» `group.glyph.right` (control, letter, c): Air at the right of a drawn letter.
    - «Para revisar» `group.glyph.notes` (control, selection/point, c): Lists what the drawing proof marks; a click chooses that point.
    - «Margen izquierdo Δ» `group.glyph.lsb` (control, letter): Adds units to the left margin of the letter in every master.
    - «Margen derecho Δ» `group.glyph.rsb` (control, letter): Adds units to the right margin of the letter in every master.
    - {perilla} Δ `group.glyph.delta` (control, letter, c): Adds a delta to one knob for this letter only.
    - «Añadir ajuste de parámetro…» `group.glyph.addparam` (control, letter): Gives this letter its own delta of a family knob.
    - «Restablecer nodos» `group.glyph.nodes` (control, letter, c): Removes the moved skeleton nodes of the letter.
    - «Nota para este glifo (la leen también los agentes)» `group.glyph.note` (control, letter): Stores a note with the letter.
    - «Quitar todos los ajustes de {n}» `group.glyph.clear` (control, letter, c): Clears the deltas of the letter and keeps its drawing and note.
  - «Kerning» `group.kerning` (group, project/family): Automatic kerning of the family.
    - «Automático por clases: Sí / No» `group.kerning.auto` (control, project/family): Turns class kerning on or off.
    - «Fuerza» `group.kerning.strength` (control, project/family): Multiplies the automatic kerning.
    - «Borrar {N} pares manuales» `group.kerning.clear` (control, project/family, c): Deletes every manual pair, undoable.
  - «Familia y metadatos» `group.meta` (group, project/family): Name, author, licence and purpose of the family.
    - «Para qué es: Texto / Titulares / Experimental» `group.meta.intent` (control, project/family): Sets brief.intent, which decides how strict the checks are.
    - «Familia» `group.meta.family` (control, project/family): Renames the family; also the name of the project in the menu.
    - «Diseño» `group.meta.designer` (control, project/family): Stores the name of the designer.
    - «Vendor ID» `group.meta.vendor` (control, project/family): Stores the four-letter foundry code (OS/2).
    - «Versión» `group.meta.version` (control, project/family): Stores the version number of the font file.
    - «Licencia» `group.meta.license` (control, project/family): Stores the licence text.
    - «URL de licencia» `group.meta.licenseUrl` (control, project/family): Stores the licence address.
    - «Descripción» `group.meta.description` (control, project/family): Stores the description of the family.
  - «Restablecer vuelve al valor guardado. La franja rayada es zona experimental.» `panel.dna.footer` (indicator, view only): Explains the reset and the hatched band.

### Tester

- «Tester» `mode.tester` (mode, view only): Sets sample text with the font; writes nothing in it.
  - «Sección del tester» `mode.tester.section` (group, view only): Chooses the sample sheet.
    - «Texto» `mode.tester.section.text` (control, view only): The typed text at a free size and at 48, 24 and 14 px.
    - «Cascada» `mode.tester.section.waterfall` (control, view only): The same text at fixed sizes.
    - «Párrafos» `mode.tester.section.paragraphs` (control, view only): Fixed paragraphs at 22, 15 and 11 px.
    - «Interfaz» `mode.tester.section.ui` (control, view only): A sample web page in light and dark.
    - «Espaciado» `mode.tester.section.spacing` (control, view only): Spacing strings and a text made with the drawn letters.
  - «Render» `mode.tester.render` (group, view only): Chooses who draws the sample: the engine or the compiled file.
    - «Auto» `mode.tester.render.auto` (control, view only): Engine while something moves, compiled font when it is up to date and covers the text.
    - «Motor» `mode.tester.render.engine` (control, view only): Always the drawn preview.
    - «Fuente real» `mode.tester.render.font` (control, view only): Always the compiled font, with system letters for what is missing.
  - «Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor» `mode.tester.renderstate` (indicator, view only): Says which one is on screen.
  - «A/B» `mode.tester.compare` (control, view only): Shows a kept snapshot beside the current font.
  - «Recuperar» `mode.tester.recover` (control, project/family, c): Brings the whole typeface back to the chosen snapshot, undoable.
  - «Instantánea» `mode.tester.snapshot` (control, view only): Keeps the current state in this browser and compares against it.
  - «Escribe para probar… (/nombre inserta un glifo)» `mode.tester.text` (control, view only): The sample text.
  - «Textos…» `mode.tester.presets` (control, view only): Puts a ready-made text in the field.
  - «Tamaño» `mode.tester.size` (control, view only): Size of the sample.
  - «Interlínea» `mode.tester.leading` (control, view only): Line height of the sample.
  - «Peso» `mode.tester.weight` (control, view only): Moves the shown position along the first axis; same state as the axis in the top bar.
  - «Tracking» `mode.tester.tracking` (control, view only): Adds space between letters of the sample only.
  - «Faltantes» `mode.tester.missing` (control, view only): Draws a dashed box for characters without a glyph, or skips them.
  - «Español / English / Multilingüe» `mode.tester.lang` (control, view only): Language of the paragraphs.
  - «Nueva tirada» `mode.tester.adhesion` (control, view only): Builds another text from the drawn letters.

### Glifos

- «Glifos» `mode.glyphs` (mode, app): The whole character set as a grid.
  - «307 glifos en el juego de caracteres» `mode.glyphs.count` (indicator, app): Size of the set; on an empty canvas, how many are done.
  - «Completar alfabeto…» `mode.glyphs.complete` (control, app): Opens the dialog that builds the missing letters from the drawn ones.
  - «Añadir glifo…» `mode.glyphs.add` (control, app): Opens the add-glyph dialog.
  - Conservar «{x}» `mode.glyphs.keep` (control, project/family, c): Counts the guide letter as part of the font.
  - Dejar «{x}» sin dibujar `mode.glyphs.drop` (control, project/family, c): Turns a kept letter back into a guide.
  - Quitar «{x}» `mode.glyphs.remove` (control, project/family, c): Removes a glyph the designer added.
  - {n} avance 574 · izq 67 · der 67 `mode.glyphs.readout` (indicator, app): Width and margins of the chosen letter.
  - «Márgenes» `mode.glyphs.margins` (control, view only): Prints the margins of each letter in its cell.
  - «Tamaño» `mode.glyphs.size` (control, view only): Size of the cells.
  - «Conservar las que faltan» `mode.glyphs.keepall` (control, project/family, c): Keeps every guide letter of a category.
  - {glifo} {avance} `mode.glyphs.cells` (control, app): Click chooses the letter; double click or Enter opens it in «Glifo».

### Glifo

- «Glifo» `mode.glyph` (mode, letter): Editor of one letter.
  - «Cuánto decides tú de esta letra» `mode.glyph.grade` (group, letter): How much of the letter is drawn by hand; each step keeps fewer decisions for the knobs.
    - «Perillas» `mode.glyph.grade.perillas` (control, letter): The letter comes from the knobs; own drawing or retouch is removed.
    - «Retoque» `mode.glyph.grade.retoque` (control, letter): Points moved over the letter of the knobs, which keeps following them.
    - «Trazo» `mode.glyph.grade.trazo` (control, letter): Own skeleton; thickness and ends still come from the knobs.
    - «Contorno» `mode.glyph.grade.contorno` (control, letter): Own outline, one per master; only slant and spacing reach it.
  - «avance 574 · 67 | 67» `mode.glyph.readout` (indicator, letter): Width and margins of the letter.
  - [ `mode.glyph.prev` (control, app): Goes to the previous glyph.
  - «]» `mode.glyph.next` (control, app): Goes to the next glyph.
  - «Toma su cuerpo de {a}» `mode.glyph.base` (control, app, c): Opens the base letter of an accented one.
  - «Retoque en pausa» `mode.glyph.paused` (indicator, letter, c): The retouch does not fit the present structure and is kept aside.
  - Avisos de «{x}» `panel.note` (panel, project/family, c): What changed in this letter against the reference.
    - «Lo quiero así / Volver a avisar» `panel.note.want` (control, project/family, c): Accepts a notice as intended (stored in the project), or lets it speak again.
    - «Aviso anterior / Aviso siguiente» `panel.note.page` (control, view only, c): Steps through the notices.
    - Ir a «{x}» `panel.note.goto` (control, app, c): Opens the other letter of the notice.
  - «Herramientas» `mode.glyph.tools` (group, letter): Drawing tools.
    - «Mover» `mode.glyph.tool.mover` (tool, letter): Chooses and drags points, handles and segments. Key V.
    - «Pluma» `mode.glyph.tool.pluma` (tool, letter): Draws an outline. Key P.
    - «Trazo» `mode.glyph.tool.trazo` (tool, letter): Draws a skeleton that the knobs dress. Key B.
    - «Rectángulo» `mode.glyph.tool.rect` (tool, letter): Draws a rectangle. Key R.
    - «Elipse» `mode.glyph.tool.elipse` (tool, letter): Draws an ellipse. Key O.
    - «Boceto de fondo» `mode.glyph.tool.boceto` (tool, letter): Puts an image behind to trace; kept in this browser.
  - «Boceto» `mode.glyph.sketch` (group, view only, c): Adjusts the background image.
    - «Opacidad» `mode.glyph.sketch.opacity` (control, view only, c): Opacity of the image.
    - «Quitar» `mode.glyph.sketch.remove` (control, view only, c): Removes the image.
    - «Listo» `mode.glyph.sketch.done` (control, view only, c): Returns to «Mover».
  - «Empezar {x}» `mode.glyph.start` (group, letter, c): Offers how to begin an undrawn letter.
    - «Dibujar» `mode.glyph.start.draw` (control, view only, c): Takes the pen.
    - «Con trazos» `mode.glyph.start.strokes` (control, view only, c): Takes the stroke tool.
    - «Conservar la guía» `mode.glyph.start.keep` (control, project/family, c): Accepts the letter of the knobs as it is.
  - «Puntos elegidos» `mode.glyph.points` (group, selection/point, c): Acts on the chosen points.
    - «Esquina / Suave» `mode.glyph.points.type` (control, selection/point, c): Makes the point a corner or a smooth one.
    - «Recta / Curva» `mode.glyph.points.segment` (control, selection/point, c): Turns the segment into a line or a curve.
    - «Grosor ×» `mode.glyph.points.width` (control, selection/point, c): Multiplies the thickness of the stroke at the point.
    - «Automático / Plano / Redondo / Serifa / Serifa izquierda / Serifa derecha» `mode.glyph.points.end` (control, selection/point, c): Chooses how the stroke ends here.
    - «Voltear en horizontal» `mode.glyph.points.fliph` (control, selection/point, c): Mirrors left to right.
    - «Voltear en vertical» `mode.glyph.points.flipv` (control, selection/point, c): Mirrors top to bottom.
    - «Invertir» `mode.glyph.points.reverse` (control, selection/point, c): Reverses the direction: ink becomes hole, or the stroke starts at its other end.
    - «Borrar» `mode.glyph.points.erase` (control, selection/point, c): Deletes the chosen points or contours in every master.
  - «Lienzo de {n}» `mode.glyph.canvas` (group, letter): The letter, dragged directly.
    - [points, handles and nodes on the canvas, no visible name] `mode.glyph.canvas.point` (control, selection/point): Dragging a point of a letter of the knobs creates a retouch; on own drawings it moves the point.
    - [margin lines on the canvas, no visible name] `mode.glyph.canvas.margin` (control, letter): Dragging a side line changes the margin of the letter.
    - «Ascendente / Mayúsculas / Altura x / Línea base / Descendente» `mode.glyph.canvas.metrics` (indicator, view only): Names the metric lines and their values.
  - [view bar, no visible name] `mode.glyph.hud` (group, view only): Zoom and what is drawn around the letter.
    - «−» `mode.glyph.hud.out` (control, view only): Zooms out.
    - «+» `mode.glyph.hud.in` (control, view only): Zooms in.
    - «Encajar» `mode.glyph.hud.fit` (control, view only): Fits the letter in the canvas.
    - «Relleno» `mode.glyph.hud.fill` (control, view only): Shows the letter filled, without points.
    - «Esqueleto» `mode.glyph.hud.bones` (control, view only): Shows the skeleton of the knobs, whose nodes can be dragged.
    - «Guía» `mode.glyph.hud.guide` (control, view only, c): Shows behind the letter the knobs would give.
    - «Otros pesos» `mode.glyph.hud.weights` (control, view only): Shows the other masters behind.
    - «Piel» `mode.glyph.hud.skin` (control, view only, c): Shows the letter with the skin of the family.
    - {N} nodos `mode.glyph.hud.nodes` (control, letter, c): Resets the moved nodes.
  - {Light} {Regular} {Bold} `mode.glyph.strip` (control, view only): Shows the letter in each master and moves there.

### Ritmo

- «Ritmo» `mode.rhythm` (mode, letter): Edits side margins and kerning pairs over a line of text.
  - «Texto (/nombre inserta un glifo)» `mode.rhythm.text` (control, view only): The line being spaced.
  - «Contexto de {n}» `mode.rhythm.context` (control, view only, c): Returns to the line built around the current letter.
  - «Tamaño» `mode.rhythm.size` (control, view only): Size of the line; long lines shrink to fit.
  - «Espaciado y kerning. Tab cambia de objetivo, flechas ajustan.» `mode.rhythm.canvas` (control, letter): The line itself, focused to use the keys; it holds the bands and the kerning handles below.
  - [margin bands of each letter, no visible name] `mode.rhythm.band` (control, letter): Dragging or arrow keys change the left or right margin of that letter in every master.
  - [kerning handle under each pair: a number or a dot, no visible name] `mode.rhythm.kern` (control, project/family): Dragging or arrow keys set the manual kerning of the pair, on top of the class kerning.
  - {n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters. `mode.rhythm.readout` (indicator, view only): Says what is being changed and by how much.
  - «HOHOH / nonon» `mode.rhythm.controls` (indicator, view only): Two control lines that follow every change.

### Variaciones

- «Variaciones» `mode.variations` (mode, project/family): Random relatives of the family, to apply, interpolate or cross.
  - «Nueva tirada» `mode.variations.reroll` (control, view only): Draws eight other variations.
  - «Variación» `mode.variations.amount` (control, view only): How far they may move from the present design (0.05 to 1).
  - «Proporciones / Color / Forma / Remates / Ritmo» `mode.variations.groups` (control, view only): Chooses which groups of knobs may change.
  - «Texto de muestra» `mode.variations.text` (control, view only): Word shown in every tile.
  - «semilla {N} · cruce» `mode.variations.seed` (indicator, view only): Number of the draw.
  - «Criadero» `mode.variations.criadero` (control, app): Enters the breeding view.
  - «Aplicar» `mode.variations.apply` (control, project/family): Writes the parameters of the chosen variation in every master, undoable.
  - «Interpolar» `mode.variations.interp` (control, view only): Shows seven steps between two variations; a click applies one.
  - «Cruzar» `mode.variations.cross` (control, view only): Replaces the tiles with eight mixes of the two chosen.
  - «Diseño actual / {perillas que cambian}» `mode.variations.tile` (control, view only): Chooses a variation; choosing two allows mixing them.

### Criadero

- «Criadero» `panel.criadero` (panel, view only): Breeds generations of children of the typeface or of the piece; opened from «Variaciones» and from a piece.
  - «Salir» `panel.criadero.exit` (control, app): Returns to the canvas.
  - «G0 › G1…» `panel.criadero.gens` (control, view only): Goes to a generation.
  - «Atrás» `panel.criadero.back` (control, view only): Goes back one generation.
  - «Variación: Menos / Media / Más» `panel.criadero.level` (control, view only): How far children may move from their parent.
  - «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» `panel.criadero.locks` (control, view only): Keeps groups of knobs or whole letters as they are in the children.
  - «Nueva tirada» `panel.criadero.reroll` (control, view only): Another litter of the same parents.
  - «Texto de muestra del Criadero» `panel.criadero.text` (control, view only): Word shown in every child (typeface only).
  - «Nueva camada ↵» `panel.criadero.breed` (control, view only): Breeds the chosen one, or crosses two.
  - «Aplicar» `panel.criadero.apply` (control, project/family): Changes the typeface or the piece to the chosen child in one undoable step.
  - «Proponer» `panel.criadero.propose` (control, project/family): Saves the chosen child as a proposal.
  - «Actual 1 / Cría {n}» `panel.criadero.tile` (control, view only): Chooses a child; shift adds a second parent; double click breeds.
  - «Ampliar la {n} junto a su padre» `panel.criadero.zoom` (control, view only): Opens the child beside its parent.
  - «Cría #{n} junto a su padre» `dialog.criadero.compare` (dialog, view only, c): Compares a child with its parent.
    - «Las dos / Alternar» `dialog.criadero.compare.view` (control, view only, c): Side by side or one over the other.
    - «Viendo: {…} A» `dialog.criadero.compare.flip` (control, view only, c): Swaps child and parent.
    - «Cerrar» `dialog.criadero.compare.close` (control, view only, c): Closes it.

### Release

- «Release» `mode.release` (mode, project/family): Reviews the family, runs QA and builds the files.
  - «Revisión» `card.review` (group, project/family): What the lab found in the family: static checks, changes since the reference and metadata.
    - «Impide publicar» `card.review.block` (indicator, project/family, c): What stops a release.
    - «Conviene revisar» `card.review.warn` (indicator, project/family): What deserves a look; each line opens.
    - «Lo quieres así» `card.review.quiet` (indicator, project/family, c): Notices the designer accepted.
    - «Para saber» `card.review.info` (indicator, project/family): Facts without a task.
    - «En orden» `card.review.ok` (indicator, project/family): What is right.
    - «Reintentar» `card.review.retry` (control, app, c): Runs the review again after it failed.
    - «Lo quiero así» `card.review.want` (control, project/family, c): Silences a notice; stored in the project.
    - «Volver a avisar» `card.review.watch` (control, project/family, c): Lets a silenced notice speak again.
    - Abrir «{x}» `card.review.letter` (control, app, c): Opens a letter of the notice in «Glifo».
    - «Desde que la abriste ({hora}) / Desde lo fijado ({hora})» `card.review.reference` (indicator, view only): Moment against which changes are compared.
    - «Fijar ahora» `card.review.pin` (control, app): Makes the present state the reference of the notices, kept in this browser.
    - «Soltar» `card.review.unpin` (control, app, c): Compares again against the state at opening.
  - «Control de calidad» `card.qa` (group, project/family): OTS and Font Bakery on the built files.
    - «Ejecutar QA» `card.qa.run` (control, project/family): Builds if needed and runs both validators (minutes).
    - «Font Bakery · {grupo}» `card.qa.group` (indicator, project/family, c): Results by severity; each opens.
    - «Pedir arreglo al agente» `card.qa.fix` (control, project/family, c): Launches an agent that proposes a fix for that result.
  - «Release web» `card.release` (group, project/family): Builds the font files.
    - «Generar release» `card.release.build` (control, project/family): Writes variable and static files, subsets, CSS and a specimen on the server.
    - [table of built files, no visible name] `card.release.files` (indicator, project/family, c): Files with their sizes.
    - «Copiar CSS @font-face» `card.release.css` (control, app, c): Copies the CSS.
    - «Abrir specimen» `card.release.specimen` (control, app, c): Opens the sample page of the build.
  - «Redonda y cursiva» `card.pair` (group, project/family): Says whether upright and italic ship together.
    - «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» `card.pair.go` (control, app): Opens the italic dialog or the other half.

### Composición

- «Composición» `mode.lettering` (mode, piece (lettering)): One-off pieces made with the letters of a font or of a species.
  - «Nueva pieza / Componer con {familia}» `panel.lt.empty` (panel, piece (lettering)): Form for a new piece.
    - «Nombre de la composición» `panel.lt.empty.name` (control, piece (lettering)): File name of the piece: lowercase, digits, - and _.
    - «Texto» `panel.lt.empty.text` (control, piece (lettering)): Word to draw, up to 40 characters.
    - «Crear» `panel.lt.empty.create` (control, piece (lettering)): Creates the piece.
    - «Cancelar» `panel.lt.empty.cancel` (control, app, c): Returns to the open piece.
  - [bar of the piece, no visible name] `panel.lt.bar` (panel, piece (lettering)): Piece, text, letters, finish, seed and export.
    - {nombre} / + Nueva… `panel.lt.bar.piece` (control, app): Opens another piece or the form for a new one.
    - «Texto» `panel.lt.bar.text` (control, piece (lettering)): Word of the piece.
    - «Orgánico (pincel) / Líquida / {tipografías}» `panel.lt.bar.source` (control, piece (lettering)): Who draws the letters: a species or a typeface of the lab.
    - «Ver tipografía» `panel.lt.bar.opentype` (control, app, c): Opens the typeface of the letters in the other workspace.
    - «Mono / Grabado / Plata / Cromo / Cromo líquido» `panel.lt.bar.finish` (control, piece (lettering)): Chooses the finish.
    - {semilla} `panel.lt.bar.seed` (control, piece (lettering)): Opens the Criadero; with shift or a letter chosen, draws a new seed for the whole piece.
    - «Criadero» `panel.lt.bar.criadero` (control, app): Breeds variants of the piece.
    - «Convertir en tipografía…» `panel.lt.bar.convert` (control, app): Checks whether the letters can become a typeface and creates it.
    - {461} ms `panel.lt.bar.time` (indicator, view only): Time of the last draw in the browser.
    - «Plata / Plata (navegador) / Plata: error» `panel.lt.bar.heavy` (indicator, view only): Whether the full finish has been drawn by the server.
    - «SVG / PNG / PDF» `panel.lt.bar.export` (control, app): Downloads the piece with its full finish.
  - «El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios.» `panel.lt.conflict` (panel, piece (lettering), c): Conflict of the piece.
    - «Usar la del servidor» `panel.lt.conflict.theirs` (control, piece (lettering), c): Replaces the local piece.
    - «Mantener la mía» `panel.lt.conflict.mine` (control, piece (lettering), c): Saves the local piece over it.
  - «Volver al lienzo» `panel.lt.nobrood` (control, app, c): Leaves the Criadero when this piece cannot be bred; the screen gives the reason.
  - «Sin dibujo todavía: {x} · No aparecen en la pieza ni al exportarla.» `panel.lt.missing` (indicator, piece (lettering), c): Characters the species lacks.
  - «Propuesta de lettering de {autor}: {título}» `flag.ltproposal` (panel, view only, c): Says that the canvas shows a proposal of the piece.
    - «Salir» `flag.ltproposal.exit` (control, view only, c): Stops previewing.
    - «Rechazar» `flag.ltproposal.reject` (control, piece (lettering), c): Rejects it.
    - «Aceptar» `flag.ltproposal.accept` (control, piece (lettering), c): Applies it to the piece.
  - «Letras de la pieza» `panel.lt.rail` (panel, one letter of a piece): Letters of the piece, forms of the chosen one and characters asked for.
    - {n} · letra {1} `panel.lt.rail.letter` (control, app): Chooses a letter.
    - Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa} `panel.lt.rail.form` (control, one letter of a piece): Gives the letter another skeleton, growth or alternate.
    - «Encargos: {letra}» `panel.lt.rail.orders` (control, project/family, c): Marks a missing character as wanted or discarded.
  - [stage of the piece, no visible name] `panel.lt.stage` (panel, one letter of a piece): The piece; letters are chosen and dragged on it.
    - [letter on the stage, no visible name] `panel.lt.stage.letter` (control, one letter of a piece): Click chooses a letter, drag moves it.
  - «Lettering» `panel.lt` (panel, piece (lettering)): Knobs of the piece.
    - {nombre} · rev {N} / sin guardar / guardando… `panel.lt.state` (indicator, piece (lettering)): Name and save state of the piece.
    - «Viendo una propuesta; los controles se activan al salir. / En el Criadero: …» `panel.lt.note` (indicator, view only): Says why the knobs are hidden, or what they change.
    - «Propuestas» `group.lt.propuestas` (group, piece (lettering)): Pending proposals of the pieces.
      - «Ver en el lienzo» `group.lt.propuestas.view` (control, view only): Previews the proposal.
      - «Rechazar» `group.lt.propuestas.reject` (control, piece (lettering)): Rejects it.
      - «Aceptar» `group.lt.propuestas.accept` (control, piece (lettering)): Applies it.
    - «Letra {1} · “{n}”» `group.lt.letter` (group, one letter of a piece): Adjustments of the chosen letter.
      - «Otra» `group.lt.letter.seed` (control, one letter of a piece): New seed for this letter only.
      - «Quitar todos los ajustes de la letra (⌫)» `group.lt.letter.reset` (control, one letter of a piece): Clears every adjustment of the letter.
      - «Escala» `group.lt.letter.scale` (control, one letter of a piece): Size of the letter.
      - «Giro» `group.lt.letter.rotate` (control, one letter of a piece): Turns the letter.
      - «Desplazar X» `group.lt.letter.dx` (control, one letter of a piece): Moves it sideways.
      - «Desplazar Y» `group.lt.letter.dy` (control, one letter of a piece): Moves it up or down.
      - «Crecimiento» `group.lt.letter.grow` (control, one letter of a piece): Own growth of this letter, instead of that of the piece.
      - «Telaraña» `group.lt.letter.web` (control, one letter of a piece): Own web of this letter.
    - «Trazado» `group.lt.trazado` (group, piece (lettering)): Baseline, tracking, first letter, case and symmetry.
      - «Línea base: Recta / Arco / Diagonal» `group.lt.trazado.path` (control, piece (lettering)): Shape of the baseline.
      - «Curvatura» `group.lt.trazado.bend` (control, piece (lettering)): Bends the arc up or down.
      - «Ángulo» `group.lt.trazado.angle` (control, piece (lettering), c): Slope of the diagonal.
      - «Tracking» `group.lt.trazado.tracking` (control, piece (lettering)): Space between letters, stored in the piece; negative overlaps them.
      - «Capitular» `group.lt.trazado.lead` (control, piece (lettering)): Scale of the first letter.
      - «Caja: Tal cual / abc / ABC» `group.lt.trazado.case` (control, piece (lettering)): Shows the text as typed, in lowercase or in capitals.
      - «Espejo: Libre / Simétrico» `group.lt.trazado.mirror` (control, piece (lettering)): Mirrors the growth around the word, not the letters.
    - «Estilo» `group.lt.estilo` (group, piece (lettering)): Knobs of the organic brush.
      - «Crecimiento» `group.lt.estilo.grow` (control, piece (lettering)): How much each letter sprouts.
      - «Enlace» `group.lt.estilo.interlock` (control, piece (lettering)): From bridges to hooks between neighbours.
      - «Simetría» `group.lt.estilo.symmetry` (control, piece (lettering)): Mirrored branches; above 0.66 the sigils form an emblem.
      - «Caos» `group.lt.estilo.chaos` (control, piece (lettering)): Drift of angles, lengths and curves.
      - «Peso» `group.lt.estilo.weight` (control, piece (lettering)): Thickness of the main stroke as a fraction of the em.
      - «Látigos» `group.lt.estilo.whip` (control, piece (lettering)): Length of whips at free ends.
      - «Nudos» `group.lt.estilo.swell` (control, piece (lettering)): Thickening of joins.
      - «Telaraña» `group.lt.estilo.web` (control, piece (lettering)): Nests in counters and threads between tips.
      - «Goteo» `group.lt.estilo.drip` (control, piece (lettering)): Drops from low curves.
      - «Ganchos» `group.lt.estilo.hook` (control, piece (lettering)): Final curve of whips and claws.
      - «Sigilos» `group.lt.estilo.sigils` (control, piece (lettering)): Number of loose runes around the piece.
      - «Seda» `group.lt.estilo.silk` (control, piece (lettering)): From one web recipe to webs that follow each counter, older as it rises.
      - «Campo» `group.lt.estilo.field` (control, piece (lettering)): How hard counters push branches out.
      - «Alcance» `group.lt.estilo.reach` (control, piece (lettering)): How far that push goes; no effect with «Campo» at 0.
      - «Ruido» `group.lt.estilo.noise` (control, piece (lettering)): Kind of tremor of the strokes.
    - «Líquida» `group.lt.liquida` (group, piece (lettering), c): Knobs of the liquid species.
      - «Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida» `group.lt.liquida.presets` (control, piece (lettering), c): Sets every knob of the species at once.
      - «Pasar a la nueva» `group.lt.liquida.upgrade` (control, piece (lettering), c): Moves an old piece to the current letters.
      - «Tensión» `group.lt.liquida.tension` (control, piece (lettering), c): Contrast between swollen bellies and thin necks.
      - «Puntas» `group.lt.liquida.tips` (control, piece (lettering), c): Length and sharpness of tips.
      - «Inclinación» `group.lt.liquida.lean` (control, piece (lettering), c): Leans the letters.
      - «Extensión» `group.lt.liquida.extend` (control, piece (lettering), c): Widens the letters.
      - «Entradas» `group.lt.liquida.entries` (control, piece (lettering), c): Swash before the first letter and after the last.
      - «Fusión» `group.lt.liquida.fusion` (control, piece (lettering), c): How much neighbours melt.
      - «Solape» `group.lt.liquida.overlap` (control, piece (lettering), c): How far letters slide over each other.
      - «Ritmo» `group.lt.liquida.rhythm` (control, piece (lettering), c): How much letters differ from each other.
      - «Pie: Sin pie / Con pie» `group.lt.liquida.caption` (control, piece (lettering), c): Adds a small technical line under the word.
      - «Entrada» `group.lt.liquida.caption.lead` (control, piece (lettering), c): Short word before the rule.
      - «Línea 1» `group.lt.liquida.caption.line1` (control, piece (lettering), c): First line of the caption.
      - «Línea 2» `group.lt.liquida.caption.line2` (control, piece (lettering), c): Second line of the caption.
    - «Acabado» `group.lt.acabado` (group, piece (lettering)): Adjusts the finish chosen in the bar.
      - «Intensidad» `group.lt.acabado.intensity` (control, piece (lettering)): Means something else in each finish: more lines, contrast, shine or black.
      - «Grano» `group.lt.acabado.grain` (control, piece (lettering)): Airbrush or paper grain.
      - «Fusión» `group.lt.acabado.fusion` (control, piece (lettering), c): Melts the letters into each other.
      - «Inflado» `group.lt.acabado.inflate` (control, piece (lettering), c): Volume, from plate to balloon.
      - «Negros» `group.lt.acabado.blacks` (control, piece (lettering), c): Solid black in bellies and joins.
      - «Sequedad» `group.lt.acabado.dryness` (control, piece (lettering), c): Worn photocopy edges.
      - «Variación» `group.lt.acabado.variation` (control, piece (lettering), c): Turns the light along the word.
      - «Entorno: Horizonte / Estudio / Ventanas» `group.lt.acabado.env` (control, piece (lettering), c): What the chrome reflects.
      - «Tonos: 2 / 3» `group.lt.acabado.tones` (control, piece (lettering), c): Flat tones of the print.
      - «Tinta» `group.lt.acabado.ink` (control, piece (lettering)): Colour of the letters.
      - «Fondo» `group.lt.acabado.background` (control, piece (lettering)): Colour behind them.
    - «Lienzo» `group.lt.lienzo` (group, piece (lettering)): Size of the exported image; closed by default.
      - «Ancho» `group.lt.lienzo.width` (control, piece (lettering), c): Width in pixels.
      - «Alto» `group.lt.lienzo.height` (control, piece (lettering), c): Height in pixels.
      - «Margen» `group.lt.lienzo.padding` (control, piece (lettering), c): Empty border, as a share of the short side.

### Agentes

- «Agentes» `panel.agents` (panel, project/family): Launches the built-in agent and holds the proposals of the typeface.
  - «Trabajando / Sin servidor / Solo lectura / Sin configurar / Listo» `panel.agents.state` (indicator, app): State of the built-in agent.
  - «Cerrar panel de agentes» `panel.agents.close` (control, app): Closes the panel.
  - Objetivo, p. ej. «más legible a 12 px sin perder carácter» `panel.agents.goal` (control, project/family): What the agent must achieve.
  - «Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA» `panel.agents.role` (control, project/family): Gives the agent the tools of one stage.
  - «Proponer / Autónomo» `panel.agents.mode` (control, project/family): Whether the agent leaves proposals or changes the font directly.
  - «Lanzar» `panel.agents.run` (control, project/family): Starts the agent.
  - «Detener» `panel.agents.stop` (control, project/family, c): Stops it.
  - «Agente integrado sin configurar» `panel.agents.setup` (group, app): Explains keys and the MCP server.
    - «Copiar» `panel.agents.setup.copy` (control, app): Copies the configuration command.
  - «Sin propuestas pendientes» `panel.agents.empty` (indicator, project/family): No proposal of the typeface awaits.
  - «Propuesta: {título}» `panel.agents.card` (group, project/family, c): One proposal: who, why, what changes and what gets worse or better.
    - «Ver en lienzo / Salir» `panel.agents.card.view` (control, view only, c): Previews the proposal on the canvas.
    - «Rechazar» `panel.agents.card.reject` (control, project/family, c): Rejects it.
    - «Aceptar» `panel.agents.card.accept` (control, project/family, c): Applies it as one undoable step.
    - Ver «{x}» en el lienzo (Antes / Después / Sin dibujar / Aún no existe) `panel.agents.card.letter` (control, view only, c): Opens a changed letter with the proposal in view.
    - «Empeora / Mejora» `panel.agents.card.effects` (indicator, view only, c): What the proposal makes worse and better.
  - «Ver resueltas ({N}) / Ocultar resueltas ({N})» `panel.agents.done` (control, view only): Lists proposals already decided.
  - «Limpiar» `panel.agents.clear` (control, app, c): Empties the activity log.

### Agentes

- «Agentes» `panel.agents.tab` (control, app): Vertical tab at the right edge that opens the panel while it is closed.

### ¿De qué parte tu tipografía?

- «¿De qué parte tu tipografía?» `dialog.starts` (dialog, project/family): Gallery of starting points; creates a typeface.
  - «Escribe tu palabra» `dialog.starts.sample` (control, view only): Word drawn in every card.
  - «Desde cero / Para leer / Para titulares / Experimentales» `dialog.starts.section` (indicator, view only): Groups the cards by use.
  - «Lienzo vacío» `dialog.starts.lienzo` (control, view only): Chooses it as starting point. Nothing drawn; a neutral sans as guide.
  - «Neutra» `dialog.starts.neutra` (control, view only): Chooses it as starting point. Clean sans.
  - «Humanista» `dialog.starts.humanista` (control, view only): Chooses it as starting point. Open sans with contrast.
  - «Redonda» `dialog.starts.redonda` (control, view only): Chooses it as starting point. Sans with round ends.
  - «Egipcia» `dialog.starts.egipcia` (control, view only): Chooses it as starting point. Slab serif.
  - «Romana» `dialog.starts.romana` (control, view only): Chooses it as starting point. Bracketed serif for books.
  - «Didona» `dialog.starts.didona` (control, view only): Chooses it as starting point. High contrast, hairline serifs.
  - «Condensada» `dialog.starts.condensada` (control, view only): Chooses it as starting point. Narrow, for posters.
  - «Prisma» `dialog.starts.prisma` (control, view only): Chooses it as starting point. Solid shapes with fine cuts.
  - «Órbita» `dialog.starts.orbita` (control, view only): Chooses it as starting point. Prisma with round corners.
  - «Sigilo» `dialog.starts.sigilo` (control, view only): Chooses it as starting point. One line that draws the letters.
  - «Fractura» `dialog.starts.fractura` (control, view only): Chooses it as starting point. Blackletter.
  - «Espina» `dialog.starts.espina` (control, view only): Chooses it as starting point. Living tissue: the organic library.
  - «Osario» `dialog.starts.osario` (control, view only): Chooses it as starting point. Pierced bone.
  - «Nombre de la familia» `dialog.starts.family` (control, project/family): Name of the new family; the placeholder is the name of the start.
  - «¿Para qué es? (opcional; guía a los agentes)» `dialog.starts.purpose` (control, project/family): Stores free text in the brief (brief.purpose).
  - Crear «{nombre}» `dialog.starts.create` (control, project/family): Creates the typeface and opens it.
  - «Cerrar» `dialog.starts.close` (control, app): Closes the gallery.

### Eliminar tipografía

- «Eliminar tipografía» `dialog.delete` (dialog, project/family): Asks before moving a typeface to the trash and lists the pieces that use it.
  - «Las dos / Solo la redonda / Solo la cursiva» `dialog.delete.half` (control, project/family, c): Which half of a joined family goes.
  - «Cerrar» `dialog.delete.close` (control, app): Closes it.
  - «Cancelar» `dialog.delete.cancel` (control, app): Leaves everything as it is.
  - Eliminar «{familia}» `dialog.delete.go` (control, project/family): Moves it to the trash; can be undone.

### Papelera

- «Papelera» `dialog.trash` (dialog, project/family): Deleted typefaces.
  - «Cerrar» `dialog.trash.close` (control, app): Closes it.
  - «Recuperar» `dialog.trash.restore` (control, project/family, c): Brings the typeface back.
  - «Eliminar para siempre…» `dialog.trash.erase` (control, project/family, c): Asks before erasing it for good.
  - «Vaciar papelera…» `dialog.trash.empty` (control, project/family, c): Asks before erasing all of them.
  - Eliminar «{familia}» para siempre / Eliminar las {N} para siempre `dialog.trash.confirm` (control, project/family, c): Erases for good; cannot be undone.
  - «Cancelar» `dialog.trash.cancel` (control, app, c): Goes back.

### Crear cursiva / Unir con su redonda

- «Crear cursiva / Unir con su redonda» `dialog.italic` (dialog, project/family): Makes an italic from the upright, or joins two existing typefaces.
  - «Recuperarla» `dialog.italic.restore` (control, project/family, c): Brings the other half back from the trash.
  - «¿Ya tienes su cursiva? Únelas / Su redonda es» `dialog.italic.other` (control, view only, c): Chooses the existing half.
  - «Unir» `dialog.italic.join` (control, project/family, c): Joins both as one family.
  - «Cerrar» `dialog.italic.close` (control, app): Closes it.
  - «Cancelar» `dialog.italic.cancel` (control, app): Closes it.
  - «Crear cursiva» `dialog.italic.create` (control, project/family): Creates the italic as a new joined typeface.

### No hay ninguna tipografía

- «No hay ninguna tipografía» `emptylab` (panel, app, c): Screen of a lab without projects: «Nueva tipografía…» and «Papelera ({N})».

### Completar alfabeto

- «Completar alfabeto» `dialog.complete` (dialog, project/family): Builds the missing letters from the drawn ones and lets the designer choose.
  - «Dibuja primero: n o H O» `dialog.complete.first` (control, app): Opens a basic letter to draw it.
  - {Light} {Regular} {Bold} `dialog.complete.weight` (control, view only, c): Weight at which the letters are reviewed.
  - {letra}: dibujada / de partes / de perillas `dialog.complete.tile` (control, view only, c): Includes or leaves out a letter; says where it comes from.
  - «Quitar todas / Marcar todas» `dialog.complete.all` (control, view only, c): Unchecks or checks a category.
  - «Cancelar» `dialog.complete.cancel` (control, app, c): Closes it.
  - «Añadir {N} letras / Aplicar a {N} letras» `dialog.complete.go` (control, project/family, c): Writes the chosen letters in the font.
  - «Cerrar» `dialog.complete.close` (control, app): Closes it.

### Añadir glifo

- «Añadir glifo» `dialog.addglyph` (dialog, project/family): Adds an alternate, a ligature or a character.
  - «Nombre» `dialog.addglyph.name` (control, project/family): Glyph name; it turns the OpenType feature on.
  - «Carácter» `dialog.addglyph.char` (control, project/family): Character typed to get it.
  - «Tipo» `dialog.addglyph.kind` (control, project/family): Category: Mayúscula, Minúscula, Cifra, Puntuación, Símbolo.
  - Empezar con una copia de «{a}» `dialog.addglyph.copy` (control, letter, c): Starts from the base letter.
  - Añadir «{x}» `dialog.addglyph.go` (control, project/family): Adds it.
  - «Cerrar» `dialog.addglyph.close` (control, app): Closes it.

### ¿Puede ser una tipografía?

- «¿Puede ser una tipografía?» `dialog.fitness` (dialog, project/family, c): Report on whether a species piece can become a typeface.
  - «Nombre de la tipografía» `dialog.fitness.name` (control, project/family, c): Name of the new typeface.
  - «Convertir en tipografía» `dialog.fitness.go` (control, project/family, c): Creates the typeface from the piece.
  - «Cerrar» `dialog.fitness.close` (control, app, c): Closes it.

### Atajos de teclado

- «Atajos de teclado» `dialog.help` (dialog, app): Lists the shortcuts.

### Paleta de comandos

- «Paleta de comandos» `dialog.palette` (dialog, app): Searches commands, glyphs, typefaces and modes; a longer text becomes a request to an agent.
  - «Ir a {modo}» `command.mode` (command, app): Goes to a mode.
  - «Deshacer» `command.undo` (command, project/family): Undoes.
  - «Rehacer» `command.redo` (command, project/family): Redoes.
  - «Guardar ahora» `command.save` (command, project/family): Saves now.
  - «Tomar instantánea para comparar A/B» `command.snap` (command, view only): Keeps the state and opens the Tester comparing with it.
  - «Fijar ahora: comparar los avisos desde aquí» `command.pin` (command, app): Pins the reference of the notices.
  - «Tema claro / Tema oscuro» `command.theme` (command, app): Changes the theme.
  - «Ocultar panel de glifos / Mostrar panel de glifos» `command.left` (command, app): Hides or shows the left column.
  - «Mostrar agentes y propuestas / Ocultar agentes» `command.agent` (command, app): Opens or closes the panel.
  - «Atajos de teclado» `command.help` (command, app): Opens the shortcut sheet.
  - «Copiar enlace del estado del tester» `command.share` (command, app): Copies an address with the text, size and position of the Tester.
  - «Compilar fuente real ahora» `command.compile` (command, project/family): Compiles the preview font at once.
  - «Ejecutar QA (OTS + Font Bakery)» `command.qa` (command, project/family): Goes to Release and runs QA.
  - «Generar release (TTF, WOFF2, CSS)» `command.release` (command, project/family): Goes to Release and builds.
  - «Editar todos los masters a la vez» `command.target-all` (command, view only): Points the knobs at every master.
  - «Editar master {X}» `command.target` (command, view only): Points the knobs at a master and moves there.
  - «Ver instancia {X}» `command.instance` (command, view only): Moves the shown position.
  - «Vestir con {piel}… / Ajustar la piel {piel}» `command.skin` (command, view only): Opens the skins with that one chosen.
  - «Quitar la piel» `command.skin-off` (command, project/family, c): Takes the skin off.
  - «Otra versión de la piel» `command.skin-again` (command, project/family, c): New random draw of the skin.
  - «Completar alfabeto…» `command.complete` (command, app): Opens that dialog.
  - «Añadir glifo…» `command.add-glyph` (command, app): Opens that dialog.
  - «Nueva tipografía…» `command.new` (command, app): Opens the gallery.
  - «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» `command.pair` (command, app): Opens the italic dialog or the other half.
  - «Eliminar tipografía…» `command.delete` (command, app): Asks before deleting the open one.
  - «Papelera…» `command.trash` (command, app): Opens the trash.
  - «Abrir {tipografía}» `command.open` (command, app): Opens a typeface.
  - {glifo} `command.glyph` (command, app): Opens a glyph.
  - Pedir a un agente: «{texto}» `command.ask` (command, project/family, c): Launches the agent with that text.

### [keyboard shortcuts, no panel of their own]

- [keyboard shortcuts, no panel of their own] `shortcuts` (group, app): Keys that act without a visible control.
  - «⌘K» `shortcut.palette` (shortcut, app, c): Opens or closes the palette.
  - «⌘Z / ⇧⌘Z / ⌘Y» `shortcut.undo` (shortcut, project/family, c): Undo and redo of the workspace; in the Criadero ⌘Z goes back a generation; with the pen down it takes back a point.
  - «⌘S» `shortcut.save` (shortcut, project/family, c): Saves now.
  - «⌘B» `shortcut.left` (shortcut, app, c): Left column.
  - «⌘J» `shortcut.agents` (shortcut, app, c): Agent panel.
  - «Esc» `shortcut.escape` (shortcut, view only, c): Closes help and leaves a preview; per mode, unselects or leaves the tool.
  - «1 – 7» `shortcut.modes` (shortcut, app, c): Changes mode; in the Criadero 1 – 9 choose a child.
  - «/» `shortcut.search` (shortcut, app, c): Focuses the glyph search.
  - [ ] `shortcut.step` (shortcut, app, c): Previous or next glyph; in a piece, letter.
  - «?» `shortcut.help` (shortcut, app, c): Shortcut sheet.
  - «V P B R O» `shortcut.tools` (shortcut, app, c): Chooses a drawing tool in «Glifo».
  - «Espacio · ⌘+ ⌘− ⌘0» `shortcut.view` (shortcut, view only, c): Filled view while held, drag to pan; zoom and fit.
  - «↵ Tab ←→↑↓ ⇧ ⌫ ⌘A» `shortcut.points` (shortcut, selection/point, c): Choose, step, move by 1 or 10, delete and choose all points.
  - «⌘C ⌘X ⌘V» `shortcut.clipboard` (shortcut, letter, c): Copies, cuts and pastes outlines (also SVG); pasting an image sets the sketch.
  - «Tab ←→ ⇧ ⌥←→» `shortcut.rhythm` (shortcut, letter, c): Next target, change by 1 or 10, other glyph, in «Ritmo».
  - «R I B ↵ C» `shortcut.variations` (shortcut, view only, c): Reroll, interpolate, cross, apply, Criadero, in «Variaciones».
  - «1–9 ⇧ ↵ ⌫ R − + Espacio V A» `shortcut.criadero` (shortcut, view only, c): Choose, second parent, breed, back, reroll, less or more variation, enlarge, view, swap.
  - «R ⇧R C [ ] ⌫ ←→↑↓» `shortcut.piece` (shortcut, one letter of a piece, c): Litter, or a new seed for the chosen letter; single seed, Criadero, letter, reset, move, in a piece.

## Flags by kind

### one-name-two-things (56)

- high: «Composición» `topbar.workspace.piece`. «Composición» names the whole workspace, the open piece (select) and, in Spanish typesetting, setting text; the inspector of the same screen is titled «Lettering». See `mode.lettering`, `panel.lt.bar.piece`, `panel.lt`.
- high: «Peso (asta)» `group.color.knob.weight`. «Peso» is a stem thickness here, the position on the weight axis in the Tester, a stroke fraction in the organic species, and a master or instance in «Otros pesos» and «en todos los pesos». See `mode.tester.weight`, `group.lt.estilo.weight`, `mode.glyph.hud.weights`, `dialog.complete.weight`.
- high: «Remates» `group.remates`. «Remate» means serif for many Spanish readers and end of stroke for others; the group holds «Terminal» and «Serifas», plus cuts, stencil, branches, drips and webs that are neither. See `group.remates.knob.terminal`, `group.remates.knob.serif`, `group.remates.knob.web`.
- high: «Ritmo» `group.ritmo`. «Ritmo» is this group (slant and a multiplier), the mode that edits margins and kerning, and a knob of the species Líquida that varies the letters. See `mode.rhythm`, `group.lt.liquida.rhythm`.
- high: «Para qué es: Texto / Titulares / Experimental» `group.meta.intent`. Here «Para qué es» is a three-way switch that changes the checks (brief.intent); in the new-typeface dialog it is free text for the agents (brief.purpose). See `dialog.starts.purpose`.
- high: «Peso» `mode.tester.weight`. Same word as the knob «Peso (asta)», visible at the same time on the right with another number (400 against 88). See `group.color.knob.weight`.
- high: «Glifos» `mode.glyphs`. «Glifos» and «Glifo» sit side by side and differ by one letter: the set and the editor. «Glifos» is also the left column that repeats the grid. See `mode.glyph`, `rail`, `group.glyph`.
- high: «Trazo» `mode.glyph.grade.trazo`. «Trazo» is this grade, the tool B, a stroke of the skeleton and, as «Trazado», the layout of a piece; all but the last are visible together. See `mode.glyph.tool.trazo`, `group.lt.trazado`.
- high: «Trazo» `mode.glyph.tool.trazo`. Tool and grade share the name and appear together. See `mode.glyph.grade.trazo`.
- high: «Peso» `group.lt.estilo.weight`. Third meaning of «Peso»: a fraction (0.09), against units in the ADN and axis positions in the Tester. See `group.color.knob.weight`, `mode.tester.weight`.
- high: «¿Para qué es? (opcional; guía a los agentes)» `dialog.starts.purpose`. Not the «Para qué es» that changes the checks. See `group.meta.intent`.
- medium: «Redonda / Cursiva» `menu.project.half`. «Redonda» is the upright here and a rounded sans in the starting points. See `dialog.starts.redonda`, `group.remates.knob.terminal`.
- medium: «Eliminar tipografía…» `menu.project.delete`. «Eliminar» is a recoverable move here and an irreversible erase in the trash («Eliminar para siempre…»). See `dialog.trash.erase`, `dialog.delete.go`.
- medium: {305/305} dibujados `rail.coverage`. Three totals for one font on screen: 305/305 here, «307 glifos en el juego de caracteres» in the mode «Glifos» and «Cobertura latin-core: 290/351» in Release. Each counts another set. See `mode.glyphs.count`, `card.review`.
- medium: «Restablecer {perilla}» `group.any.reset`. «Restablecer» returns to the saved value in the ADN and to a fixed default in skins and pieces; the footer explains only the first. See `group.piel.espinas.azar`, `panel.lt`.
- medium: «Grabado» `group.color.knob.engrave`. «Grabado» is a knob of the letters here and a finish of a piece there. See `panel.lt.bar.finish`.
- medium: «Serifas» `group.remates.knob.serif`. Option «Romana» is a kind of serif; in Spanish «romana» also means upright, which this interface calls «Redonda». See `menu.project.half`, `dialog.starts.romana`.
- medium: «Espaciado» `group.ritmo.knob.spacing`. «Espaciado» is this multiplier and a test sheet in the Tester that changes nothing. See `mode.tester.section.spacing`.
- medium: «Garras» `group.piel.espinas.garras`. «Garras» sharpens stroke ends here; the font knob «Garra» curves hooks. See `group.remates.knob.hook`.
- medium: «Espaciado» `mode.tester.section.spacing`. It shows spacing and cannot change it; the knob «Espaciado» changes it and shows nothing. See `group.ritmo.knob.spacing`, `mode.rhythm`.
- medium: «Recuperar» `mode.tester.recover`. «Recuperar» restores a snapshot here and a deleted typeface in the trash. See `dialog.trash.restore`.
- medium: «Tracking» `mode.tester.tracking`. A view setting in per mille here; a stored property of the piece in em in the other workspace. See `group.lt.trazado.tracking`.
- medium: «Lienzo de {n}» `mode.glyph.canvas`. «Lienzo» is the main area, this letter, the size of a piece and the empty starting point. See `group.lt.lienzo`, `dialog.starts.lienzo`.
- medium: «Guía» `mode.glyph.hud.guide`. «guía» is this ghost behind an own drawing and, on an empty canvas, the grey letter that is not in the font yet. See `mode.glyphs.keep`.
- medium: «Variación» `mode.variations.amount`. «Variación» is this amount, one of the tiles («Elige una variación») and a slider of the finish Cromo líquido. See `group.lt.acabado.variation`.
- medium: «Criadero» `panel.criadero`. Texts speak of «la pieza» also when a typeface is bred («aplícala a la pieza», «la pieza actual y sus crías», Criadero.tsx:238 and :257). See `mode.lettering`.
- medium: «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» `panel.criadero.locks`. «Fijar» locks traits here; «Fijar ahora» pins the reference of the notices in Release. See `card.review.pin`.
- medium: «Orgánico (pincel) / Líquida / {tipografías}» `panel.lt.bar.source`. «Fuente de letras» is a source that may not be a font; species and typefaces share one list with no heading. See `dialog.starts`.
- medium: «Crecimiento» `group.lt.estilo.grow`. With a letter chosen, two sliders named «Crecimiento» and two named «Telaraña» are on screen, one for the letter and one for the piece; seen in the browser. See `group.lt.letter.grow`, `group.lt.letter.web`.
- medium: «Variación» `group.lt.acabado.variation`. The light of a finish here; how far children differ in «Variaciones» and the Criadero. See `mode.variations.amount`, `panel.criadero.level`.
- medium: «Redonda» `dialog.starts.redonda`. In this lab «Redonda» is also the upright half of a family with italic. See `menu.project.half`, `card.pair`.
- low: «Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local» `topbar.compile`. «Fuente real» is a compile state here and a render choice in the Tester. See `mode.tester.render.font`.
- low: «experimental» `group.any.experimental`. «experimental» is a value zone here, a purpose in the metadata and a family of starting points. See `group.meta.intent`, `dialog.starts.section`.
- low: «Ancho» `group.proporciones.knob.width`. «Ancho» is a multiplier of the design here and the pixels of the canvas in a piece; the group of a letter's advance is «Ancho y márgenes». See `group.lt.lienzo.width`, `group.glyph.advance`.
- low: «Eje de modulación» `group.color.knob.stress`. «Eje» is also the variation axis of the top bar. See `topbar.axis.play`.
- low: «Fractura» `group.forma.knob.fracture`. «Fractura» is a knob, a library and a starting point. See `dialog.starts.fractura`.
- low: «Terminal» `group.remates.knob.terminal`. Its option «Redondo» shares its word with the starting point «Redonda» and the upright «Redonda». See `dialog.starts.redonda`, `menu.project.half`.
- low: «Corte de terminal» `group.remates.knob.terminalCut`. «Corte» names this angle, the «Corte fino» of deco and the skin «Cortes». See `group.remates.knob.cutWidth`, `group.piel.cortes.cortes`.
- low: «Gota» `group.remates.knob.ball`. «Gota» is a terminal of a roman; «Goteo» is dripping ink in the organic library. See `group.remates.knob.drip`.
- low: «Cortes» `group.piel.cortes.cortes`. Skin and knob share the name; two other knobs are «Corte fino» and «Corte de terminal». See `group.remates.knob.cutWidth`, `group.remates.knob.terminalCut`.
- low: «Grosor» `group.piel.eco.grosor`. Thickness of a ring; stroke thickness is «Peso (asta)» and «Grosor ×». See `group.color.knob.weight`, `mode.glyph.points.width`.
- low: «Nota para este glifo (la leen también los agentes)» `group.glyph.note`. The aside with the comparison notices is a «note» in code and «Avisos de «x»» in the interface; «glifo» and «letra» alternate across this group.
- low: «Versión» `group.meta.version`. «versión» is also a revision («rev»), a skin draw («Otra versión») and a server copy. See `group.piel.reroll`, `statusbar.saved`.
- low: «Nueva tirada» `mode.tester.adhesion`. The same words reroll designs in «Variaciones». See `mode.variations.reroll`.
- low: «Rectángulo» `mode.glyph.tool.rect`. R, B and C change meaning by mode: R rectangle, reroll, litter or new seed; B stroke or cross. See `mode.variations.reroll`, `mode.variations.cross`, `panel.lt.bar.seed`.
- low: «Variaciones» `mode.variations`. «Variaciones» suggests variable-font variations, which are the axis of the top bar. See `topbar.axis.slider`.
- low: «Interpolar» `mode.variations.interp`. Interpolating masters is what the axis does; here it mixes two designs. See `topbar.axis.slider`.
- low: «Viendo: {…} A» `dialog.criadero.compare.flip`. Key A swaps; in the Tester «A/B» compares snapshots. See `mode.tester.compare`.
- low: «Sigilos» `group.lt.estilo.sigils`. «Sigilo» is also a starting point. See `dialog.starts.sigilo`.
- low: «Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida» `group.lt.liquida.presets`. «Puntos de partida» are presets here and whole typefaces in the gallery. See `dialog.starts`.
- low: «Entradas» `group.lt.liquida.entries`. «Entrada» is also a field of the caption below. See `group.lt.liquida.caption.lead`.
- low: «Fusión» `group.lt.liquida.fusion`. The finish Cromo líquido has its own «Fusión», hidden for this species. See `group.lt.acabado.fusion`.
- low: «Margen» `group.lt.lienzo.padding`. «Margen» is a letter's sidebearing in the other workspace. See `group.glyph.lsb`.
- low: «Proponer / Autónomo» `panel.agents.mode`. «Modo» also names the tabs of the canvas. See `modebar`.
- low: «1 – 7» `shortcut.modes`. Digits change mode everywhere but choose a child in the Criadero. See `panel.criadero.tile`.
- low: «R I B ↵ C» `shortcut.variations`. R and B are tools in «Glifo». See `mode.glyph.tool.rect`, `mode.glyph.tool.trazo`.

### two-names-one-thing (51)

- high: {axis.name} ({axis.tag}) `topbar.axis.slider`. The same state is «Weight (wght)» here, «Peso» in the Tester and a plain number in «Valor wght». See `mode.tester.weight`, `topbar.axis.value`.
- high: «Master a editar: {Light} {Regular} {Bold} Todos» `panel.dna.target`. «master» here, «peso maestro» and «pesos» in the letter editor, and the instance names are the same words as the master names. See `mode.glyph.hud.weights`, `mode.glyph.grade.contorno`, `topbar.axis.instance`.
- high: «Izq.» `group.glyph.left`. The side margin is «Margen izquierdo Δ», «Izq.», «aire», «izq», «Márgenes», «lsb» and «Márgenes laterales» depending on the place, sometimes a delta and sometimes the real value. See `group.glyph.lsb`, `mode.glyphs.margins`, `mode.rhythm.band`, `mode.glyph.canvas.margin`.
- high: «A/B» `mode.tester.compare`. Four ways to keep a moment, each with its own words: snapshot («Instantánea», A/B), pinned reference («Fijar ahora»), last saved («Guardado: …») and revision («rev»). See `mode.tester.snapshot`, `card.review.pin`, `statusbar.saved`, `group.any.reset`.
- high: «Revisión» `card.review`. Three systems judge the font with overlapping words: checks («Revisión», «Conviene revisar»), the comparison («avisos», «Empeora/Mejora») and QA («Control de calidad», FAIL/WARN). The first two are mixed in this card; the third is another card. See `card.qa`, `panel.note`, `panel.agents.card.effects`.
- high: «Composición» `mode.lettering`. Composición (tab, select), pieza (messages, column), Lettering (inspector, proposals, help) and logotype words name one thing. See `panel.lt`, `panel.lt.bar.piece`, `panel.lt.rail`, `modebar.compose`.
- medium: {the family name} `menu.project`. The tooltip says «proyecto», every entry inside says «tipografía»; the metadata group says «familia» and the lettering select says «fuente». See `menu.project.new`, `group.meta`, `panel.lt.bar.source`.
- medium: «Componer con esta fuente» `modebar.compose`. One tooltip uses «pieza» and «lettering»; the destination tab is «Composición». See `topbar.workspace.piece`.
- medium: «Volver a lo último guardado» `banner.back`. Going back in time is «Volver a…» here, «Recuperar» in the Tester, «Deshacer» in the top bar and «Restablecer» in the knobs. See `mode.tester.recover`, `group.any.reset`.
- medium: «con ajustes / retocada a mano / trazo propio / contorno propio» `rail.mark`. The four grades are «Perillas / Retoque / Trazo / Contorno» in the editor and «con ajustes / retocada a mano / trazo propio / contorno propio» here. See `mode.glyph.grade`.
- medium: «ADN» `panel.dna`. ADN, perillas, parámetro, ajuste and rasgo all name the knobs. See `mode.glyph.grade.perillas`, `group.glyph.addparam`, `mode.variations.groups`.
- medium: «Terminal» `group.remates.knob.terminal`. The end of a stroke is «Terminal», «Remates», «Cómo termina el trazo» and «puntas» across the interface. See `group.remates`, `mode.glyph.points.end`.
- medium: «Nido» `group.remates.knob.web`. The key `web` is «Nido» in fonts and «Telaraña» in pieces, and «Telarañas» is another font knob. See `group.lt.estilo.web`, `group.remates.knob.webs`.
- medium: «Garra» `group.remates.knob.hook`. Hooks are «Garra» in this font, «Ganchos» in the piece, and «Gancho» in skins, where «Garras» is something else (sharpened stroke ends). See `group.lt.estilo.hook`, `group.piel.espinas.gancho`, `group.piel.espinas.garras`.
- medium: «Piel» `group.piel`. The same idea is «Piel» in a font and «Acabado» in a piece; its verbs are «Poner», «Vestir con», «Quitar» and «Ajustar». See `panel.lt.bar.finish`, `command.skin`.
- medium: «Poner {piel}» `group.piel.apply`. Applying is «Poner», «Vestir con», «Aplicar», «Aceptar», «Adoptar», «Conservar» or «Usar» depending on the place. See `mode.variations.apply`, `panel.agents.card.accept`, `command.skin`, `mode.glyphs.keep`.
- medium: «Otra versión» `group.piel.reroll`. A new random draw is «Otra versión», «Nueva tirada», «Nueva semilla», «Otra semilla», «Otra» and «Nueva camada». See `mode.variations.reroll`, `panel.lt.bar.seed`, `group.lt.letter.seed`, `panel.criadero.breed`.
- medium: «Para revisar» `group.glyph.notes`. Things to look at are «Para revisar», «Conviene revisar», «avisos», «Dibujos con observaciones» and QA «WARN». See `card.review.warn`, `rail.notices`, `card.qa`.
- medium: «Para qué es: Texto / Titulares / Experimental» `group.meta.intent`. Starting points sort by «Para leer / Para titulares / Experimentales», this switch says «Texto / Titulares / Experimental», and creating from one does not fill the other in view. See `dialog.starts.section`.
- medium: «Perillas» `mode.glyph.grade.perillas`. «Perillas» is used here and in messages; the panel that holds them is «ADN» and no knob panel is ever called «Perillas». See `panel.dna`.
- medium: «Espaciado y kerning. Tab cambia de objetivo, flechas ajustan.» `mode.rhythm.canvas`. The exposed name of the canvas is «Espaciado y kerning» while its tab says «Ritmo». See `mode.rhythm`.
- medium: «Variación» `mode.variations.amount`. The same quantity is a number from 0.05 to 1 here and «Menos / Media / Más» in the Criadero. See `panel.criadero.level`.
- medium: «Nueva tirada» `panel.criadero.reroll`. Two buttons in one bar, «Nueva tirada» and «Nueva camada», both give a new litter; the first keeps the parents. See `panel.criadero.breed`.
- medium: «Control de calidad» `card.qa`. «Control de calidad», «QA», «Auditor QA», «OTS» and «Font Bakery» for one task. See `command.qa`, `panel.agents.role`.
- medium: Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa} `panel.lt.rail.form`. Choosing another form of a letter is «Formas», «brote», «Otra» (seed) and «Semilla»; two of them write the same field. See `group.lt.letter.seed`.
- medium: «Espejo: Libre / Simétrico» `group.lt.trazado.mirror`. «Espejo: Simétrico» here and the slider «Simetría» in «Estilo» are two symmetries. See `group.lt.estilo.symmetry`.
- medium: «Fijar ahora: comparar los avisos desde aquí» `command.pin`. The palette explains what the button «Fijar ahora» does not. See `card.review.pin`.
- low: «Mostrar u ocultar la columna izquierda» `topbar.left`. The same column is «la columna izquierda» for assistive tech, «Panel de glifos» in the tooltip and palette, and «Glifos» as a landmark. See `command.left`, `rail`.
- low: «Altura de x» `group.proporciones.knob.xHeight`. The same line is «Altura x» on the canvas; ascender is «Ascendentes» here and «Ascendente» there, capitals «Altura de mayúsculas» and «Mayúsculas». See `mode.glyph.canvas.metrics`.
- low: «Látigo» `group.color.knob.taper`. «Látigo» in the font, «Látigos» in the piece. See `group.lt.estilo.whip`.
- low: «Nudo» `group.color.knob.swell`. «Nudo» in the font, «Nudos» in the piece. See `group.lt.estilo.swell`.
- low: «Caos» `group.forma.knob.chaos`. Randomness is «Caos» in letters and «Azar» in skins. See `group.piel.espinas.azar`.
- low: «Esténcil» `group.remates.knob.stencil`. Knob «Esténcil», axis «Stencil (STEN)». See `topbar.axis.slider`.
- low: «Inclinación» `group.ritmo.knob.slant`. A cursive is made in «Crear cursiva…»; this knob makes an oblique and nothing here says which to use. See `dialog.italic`.
- low: «Gancho» `group.piel.espinas.gancho`. Hooks are «Gancho», «Ganchos» and «Garra» in three places. See `group.remates.knob.hook`, `group.lt.estilo.hook`.
- low: «Azar» `group.piel.espinas.azar`. Randomness is «Azar» in skins and «Caos» in letters and pieces. See `group.forma.knob.chaos`, `group.lt.estilo.chaos`.
- low: «Surco» `group.piel.eco.surco`. A line engraved in the stem is «Surco» here and «Grabado» in the organic library. See `group.color.knob.engrave`.
- low: «Gancho» `group.piel.hueso.gancho`. Hooks again, as in the skin Espinas and the organic library. See `group.piel.espinas.gancho`, `group.remates.knob.hook`.
- low: «Restablecer nodos» `group.glyph.nodes`. «nodos» for the skeleton, «puntos» for the outline, in the same canvas. See `mode.glyph.points`.
- low: «Escribe para probar… (/nombre inserta un glifo)» `mode.tester.text`. Sample text is «Texto de prueba», «Texto de espaciado», «Texto de muestra» and «Palabra de muestra»; each mode keeps its own. See `mode.rhythm.text`, `mode.variations.text`, `dialog.starts.sample`.
- low: Quitar «{x}» `mode.glyphs.remove`. Removing is «Quitar», «Borrar», «Eliminar», «Limpiar», «Vaciar» and «Descartar» across the interface. See `mode.glyph.points.erase`, `dialog.delete.go`, `panel.agents.clear`.
- low: «Grosor ×» `mode.glyph.points.width`. Stroke thickness is «Grosor ×» here and «Peso (asta)» in the ADN. See `group.color.knob.weight`.
- low: «Aplicar» `mode.variations.apply`. The shortcut sheet calls it «adoptar» (Chrome.tsx:152). See `dialog.help`.
- low: «Impide publicar» `card.review.block`. «publicar» here, «Release» and «Generar release» around it. See `card.release.build`.
- low: «Convertir en tipografía…» `panel.lt.bar.convert`. Button «Convertir en tipografía…», dialog «Aptitud como tipografía» titled «¿Puede ser una tipografía?». See `dialog.fitness`.
- low: «Estilo» `group.lt.estilo`. The knobs of a species are titled «Estilo» in one and with the name of the species («Líquida») in the other. See `group.lt.liquida`.
- low: «Extensión» `group.lt.liquida.extend`. Widening is «Ancho» in the ADN. See `group.proporciones.knob.width`.
- low: «Empeora / Mejora» `panel.agents.card.effects`. The same findings are «avisos» in the canvas and «Conviene revisar» in Release. See `panel.note`, `card.review.warn`.
- low: «Osario» `dialog.starts.osario`. The same bone drawing is the skin «Hueso». See `group.piel.card`.
- low: «Nombre de la tipografía» `dialog.fitness.name`. «Nombre de la familia» in the gallery. See `dialog.starts.family`.
- low: «Atajos de teclado» `dialog.help`. It says «adoptar» for the button «Aplicar», and «Lettering» for «Composición». See `mode.variations.apply`, `mode.lettering`.

### label-does-not-match-effect (37)

- high: «Color» `group.color`. «Color» is typographic colour (grey of the text), which a newcomer reads as ink colour; the piece inspector has real colours under «Acabado». See `group.lt.acabado.ink`, `group.lt.acabado.background`.
- high: «Adelgazamiento en uniones» `group.forma.knob.joinThin`. The value runs against the name: raising «Adelgazamiento» makes joins thicker (w: c.H * c.p.joinThin, packages/engine/src/glyphs/control.ts:15).
- high: «Tamaño» `mode.tester.size`. Shown in «Cascada» and «Párrafos», where it changes nothing (both draw fixed sizes, Tester.tsx:67 and :89; checked in the browser, with «Texto» as control); in «Espaciado» it stops at 64 px of 300. See `mode.tester.section.waterfall`, `mode.tester.section.paragraphs`, `mode.tester.section.spacing`.
- high: «Ritmo» `mode.rhythm`. It edits margins and kerning, which every editor calls spacing and kerning; the group «Ritmo» of the ADN is something else and is visible beside it. See `group.ritmo`, `group.kerning`.
- high: «Proponer» `panel.criadero.propose`. Tooltip and message send to «Propuestas», which does not exist by that name for a typeface: they are in «Agentes». See `panel.agents`, `topbar.agents`.
- high: {semilla} `panel.lt.bar.seed`. One click opens the Criadero, or changes every letter of the piece if a letter happens to be chosen, where the key R changes only that letter (Lettering.tsx:338). See `panel.lt.bar.criadero`, `group.lt.letter.seed`.
- high: «Agentes» `panel.agents`. Its name says agents; what the designer must decide here are proposals, including those made alone in the Criadero. See `panel.criadero.propose`, `group.lt.propuestas`.
- high: «Sin propuestas pendientes» `panel.agents.empty`. Shown in the lettering workspace while a proposal of the piece waits in the inspector beside it. See `group.lt.propuestas`.
- medium: [triangle and number] {N} / Sin comparar `rail.notices`. The same count filters the column, changes to Release or opens the agent panel depending on what it holds (Judge.tsx:99-101). See `card.review`, `panel.agents`.
- medium: «Master a editar: {Light} {Regular} {Bold} Todos» `panel.dna.target`. «Todos» applies the same delta to every master, not the same value; only its tooltip says so.
- medium: «Diseño» `group.meta.designer`. «Diseño» asks for a person; the review says «Diseño: sin autor». See `card.review.warn`.
- medium: «Instantánea» `mode.tester.snapshot`. A camera icon and «Instantánea» read as an image; it stores a full copy of the typeface, at most 20, only in this browser.
- medium: «Interlínea» `mode.tester.leading`. Does nothing in «Espaciado» (fixed 1.35 and 1.45, Tester.tsx:184 and :192; checked in the browser); in «Párrafos» values under 1.3 are drawn at 1.3 while the caption prints the typed one (Tester.tsx:91-92). See `mode.tester.section.spacing`, `mode.tester.section.paragraphs`.
- medium: «Completar alfabeto…» `mode.glyphs.complete`. In a family that already has its alphabet it opens a dialog with nothing to do («Dibuja al menos una…»); seen in the browser. See `dialog.complete`.
- medium: {N} nodos `mode.glyph.hud.nodes`. It reads as a count, sits among view switches and deletes work (undoable). See `group.glyph.nodes`.
- medium: {Light} {Regular} {Bold} `mode.glyph.strip`. It moves the shown position but leaves «Master a editar» on the right as it was, while that control moves both. See `panel.dna.target`.
- medium: «Proporciones / Color / Forma / Remates / Ritmo» `mode.variations.groups`. Pressed means «may vary» here; the same five names pressed in the Criadero mean «stay fixed». See `panel.criadero.locks`.
- medium: «Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras}» `panel.criadero.locks`. Fixing one letter also freezes weight, terminals, serifs and heights; told in the tooltip and in a warning after choosing it (criadero-fuente.ts:82).
- medium: «Fijar ahora» `card.review.pin`. «Fijar ahora» does not say what is fixed; without the tooltip it reads as fixing the notices or the date. See `mode.tester.snapshot`, `panel.criadero.locks`.
- medium: «Release web» `card.release`. «Release web» also makes the TTF files for desktop.
- medium: «Trazado» `group.lt.trazado`. It lays out the word; «trazado» also means path or outline, next to «Trazo» in the editor. See `mode.glyph.grade.trazo`.
- medium: «Intensidad» `group.lt.acabado.intensity`. With «Mono» it does nothing («Mono: nada» in its hint) and stays active. See `panel.lt.bar.finish`.
- medium: «Proponer / Autónomo» `panel.agents.mode`. That «Autónomo» writes in the font without asking is said only in its tooltip.
- low: {the family name} `menu.project`. Escape does not close this menu (only a mouse press outside does, TopBar.tsx:26) and while open it covers the tool bar below; seen in the browser.
- low: «1–7 modos · ⌘K comandos · …» `statusbar.hints`. It announces «1–7 modos» but the tab bar shows six; 7 is the «Composición» switch in the top bar. See `modebar`, `topbar.workspace.piece`.
- low: «Quitar todos los ajustes de {n}» `group.glyph.clear`. «todos los ajustes» leaves the drawing, the retouch and the note.
- low: «Peso» `mode.tester.weight`. It always says «Peso» but drives axes[0], whatever that is; the elastic library declares Width first (packages/engine/src/styles/elastic/params.ts:42). No sample project shows it.
- low: «Faltantes» `mode.tester.missing`. The tooltip says «nunca con fuente de reserva», but with the compiled font system letters replace the missing ones (Tester.tsx:267).
- low: [ `mode.glyph.prev`. The visible label is the shortcut, a bare bracket.
- low: «Invertir» `mode.glyph.points.reverse`. «Invertir» beside two «Voltear» buttons reads as a third mirror. See `mode.glyph.points.fliph`.
- low: «Criadero» `panel.criadero`. The ADN panel stays open and editable beside the font Criadero, while the piece inspector hides its controls. See `panel.dna`.
- low: «Nombre de la composición» `panel.lt.empty.name`. A name with accents, spaces or capitals leaves «Crear» disabled with no message. See `panel.lt.empty.create`.
- low: «Rechazar» `group.lt.propuestas.reject`. Icon only; the same decision has words in the other two places. See `panel.agents.card.reject`.
- low: «Capitular» `group.lt.trazado.lead`. «Capitular» is a drop cap; this only scales the first letter.
- low: «Alcance» `group.lt.estilo.reach`. It stays active while «Campo» is 0, where the push is off. See `group.lt.estilo.field`.
- low: «Grano» `group.lt.acabado.grain`. Per its hint it acts in Plata, Cromo and Cromo líquido, yet it is shown with Mono and Grabado. See `panel.lt.bar.finish`.
- low: «Ocultar panel de glifos / Mostrar panel de glifos» `command.left`. It says «glifos» also in the lettering workspace, where the column holds the letters of the piece. See `topbar.left`.

### jargon (31)

- high: «Render» `mode.tester.render`. «Motor» and «Fuente real» describe the implementation; the person wants to know whether it looks like the exported font. See `topbar.compile`.
- medium: «Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local» `topbar.compile`. «Fuente real» (the compiled file) against «Motor» (the drawn preview) is an engine distinction; the size and milliseconds serve a developer. The tooltip exposes the internal name of the preview. See `mode.tester.render`.
- medium: «ADN» `panel.dna`. «ADN» is a metaphor for the parameters; the rest of the interface calls them «perillas», «parámetro» and «ajustes». See `mode.glyph.grade.perillas`, `group.glyph.addparam`.
- medium: «Color» `group.color`. «Color» in this sense is trade jargon.
- medium: «Margen izquierdo Δ» `group.glyph.lsb`. «Δ» asks the reader to know that it is an addition to a computed margin; the margin itself is not shown in this row. See `mode.glyph.readout`.
- medium: «Vendor ID» `group.meta.vendor`. Nothing says what it is or how to get one.
- medium: «Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor» `mode.tester.renderstate`. A second indicator of the same state, beside the buttons and the top bar. See `topbar.compile`.
- medium: Conservar «{x}» `mode.glyphs.keep`. Three states (guide, kept, drawn) that the words «Conservar», «Dejar sin dibujar» and «guía» do not explain without their tooltips. See `mode.glyphs.drop`, `mode.glyph.start.keep`.
- medium: {n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters. `mode.rhythm.readout`. «Δ», «paramétrico» and «masters» in one sentence.
- medium: «Criadero» `mode.variations.criadero`. A house metaphor (criadero, camada, cría, padre, tirada, genes dormidos) that only its tooltip explains. See `panel.criadero`.
- medium: {461} ms `panel.lt.bar.time`. A bare «461 ms» in the bar is a developer reading.
- medium: «Plata / Plata (navegador) / Plata: error» `panel.lt.bar.heavy`. It repeats the name of the finish to mean «the final version is ready».
- medium: «Seda» `group.lt.estilo.silk`. «Seda», «Campo», «Alcance» and «Ruido» name inner mechanisms; the effect is only in long hints. See `group.lt.estilo.field`, `group.lt.estilo.reach`, `group.lt.estilo.noise`.
- medium: «Agente integrado sin configurar» `panel.agents.setup`. «.env», «harness», «MCP» and environment variables fill the panel before any proposal, for every designer without a key.
- medium: {letra}: dibujada / de partes / de perillas `dialog.complete.tile`. «de partes» and «de perillas» need their tooltips.
- medium: «Nombre» `dialog.addglyph.name`. The name decides what is created (a.ss01, f_i, a.sc) and the only guide is a placeholder.
- low: {familia} `menu.project.open`. Each row prints the internal id of the project («demo», «quebrada») beside its name.
- low: «Valor {tag}» `topbar.axis.value`. Only the OpenType tag is exposed.
- low: «Guardado · rev {N} / Cambios sin guardar» `statusbar.saved`. «rev» is an abbreviation for a revision nobody can open from here: revisions have no list in the dashboard.
- low: «En vivo / Servidor / Local / Conectando» `statusbar.server`. «Servidor» and «En vivo» differ only in an event channel (SSE).
- low: {glifo} `rail.cell`. Cells are named with production names (uni0394, Dcroat, oneinferior style) in every language.
- low: «Eje de modulación» `group.color.knob.stress`. Known to type designers, not explained beyond «0 = racional».
- low: «Overshoot» `group.forma.knob.overshoot`. The hint speaks of «compensación óptica de curvas», close to the label of another knob, «Compensación de curvas». See `group.forma.knob.roundComp`.
- low: «Compensación de curvas» `group.forma.knob.roundComp`. Compensation of what is only in the hint.
- low: «Avance» `group.glyph.advance`. «Avance» needs its tooltip; the group is «Ancho y márgenes».
- low: «Nueva tirada» `mode.tester.adhesion`. «Texto de adhesión» is a translation of the trade term «adhesion text».
- low: «semilla {N} · cruce» `mode.variations.seed`. The seed cannot be typed or used here.
- low: «G0 › G1…» `panel.criadero.gens`. «G0» needs its tooltip.
- low: «Encargos: {letra}» `panel.lt.rail.orders`. «Encargos» does not say that they are letters nobody has drawn.
- low: «Otra» `group.lt.letter.seed`. «Semilla global · Otra»: another what is only in the tooltip.
- low: «Caja: Tal cual / abc / ABC» `group.lt.trazado.case`. «Caja» for upper and lower case.

### hidden-or-hard-to-find (21)

- high: «Kerning» `group.kerning`. Closed by default, below the ADN and the skins, in all six modes alike; the mode that kerns pairs has no sign of it. See `mode.rhythm`, `mode.rhythm.kern`.
  - Expected: In the mode where pairs are kerned. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/kerning/), Edit View kerning modes and Window > Kerning, together with the text being kerned; [FontLab 8](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/), Glyph window, Kerning mode, and the Pairs & Phrases panel (Auto-kern button).
- high: «Familia y metadatos» `group.meta`. Last, closed group of the knob panel. The Release review lists licence, vendor ID and author as pending, two panels away. See `card.review.warn`, `mode.release`.
  - Expected: In a window of the font, or in Release, where they are asked for. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/font/), Font Info > Font > General (family name, version, designer), a window of its own opened from the toolbar or Cmd-I; [Glyphs 3](https://handbook.glyphsapp.com/custom-parameter-descriptions/), vendorID and license are parameters of Font Info too.
- high: [kerning handle under each pair: a number or a dot, no visible name] `mode.rhythm.kern`. A pair without kerning shows only a faint dot between letters; it is the only way to kern by hand, and there is no list of pairs. See `group.kerning.clear`.
  - Expected: Here, visible as such, with the list of pairs. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/kerning/), Edit View kerning modes and Window > Kerning, together with the text being kerned; [FontLab 8](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/), Glyph window, Kerning mode, and the Pairs & Phrases panel (Auto-kern button).
- high: «Propuestas» `group.lt.propuestas`. Proposals of a piece are here and those of the typeface in «Agentes»; with one pending here, the open panel beside it says «Sin propuestas pendientes» (seen in the browser). See `panel.agents`, `panel.agents.empty`.
  - Expected: One place for every proposal. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: {axis.name} ({axis.tag}) `topbar.axis.slider`. With a single axis it has no visible label: a track with diamonds and ticks, explained only by hovering; with several, only the tag (wght, GROW).
  - Expected: Where it is, with the axis name visible (with several axes only the tag is printed; with one, nothing). Evidence: [FontLab 8](https://help.fontlab.com/fontlab/8/whats-new/whats-new-07-families-variation/), Variations panel, one slider per axis named after the axis.
- medium: «Aceptar» `flag.proposal.accept`. There is no «Rechazar» beside it: rejecting means opening the Agentes panel, while the flag of a lettering proposal has both. See `flag.ltproposal.reject`, `panel.agents.card.reject`.
  - Expected: Accept and reject together, as in the lettering flag. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Espaciado» `group.ritmo.knob.spacing`. The overall spacing sits at the foot of the ADN, below the fold in every mode, including the mode «Ritmo» where spacing is done. See `mode.rhythm`.
  - Expected: In the mode that edits margins and kerning. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/spacing/), Info box in Edit View and spacing shortcuts in the Text tool; the handbook chapter is «Spacing»; [RoboFont](https://robofont.com/documentation/reference/workspace/space-center/), Space Center, Space Matrix (Width, Left, Right); [FontLab 8](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/), Glyph window, Metrics mode.
- medium: «Borrar {N} pares manuales» `group.kerning.clear`. Manual pairs can be erased all at once but nowhere listed, so nobody sees what is lost. See `mode.rhythm.kern`.
  - Expected: A list of pairs beside the kerning canvas. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/kerning/), Edit View kerning modes and Window > Kerning, together with the text being kerned; [FontLab 8](https://help.fontlab.com/fontlab/8/whats-new/whats-new-06-metrics-kerning/), Glyph window, Kerning mode, and the Pairs & Phrases panel (Auto-kern button).
- medium: «Para qué es: Texto / Titulares / Experimental» `group.meta.intent`. It changes what Release demands, from inside a closed group of another panel. See `card.review`.
  - Expected: Beside the review whose strictness it sets, and in the new-typeface dialog. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Cuánto decides tú de esta letra» `mode.glyph.grade`. The question that gives the four buttons their sense is exposed only to assistive tech; on screen they look like tabs or tools.
  - Expected: Where it is, with its question visible. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Conviene revisar» `card.review.warn`. Lines on licence, vendor ID and author say what is missing but do not lead to the field. See `group.meta`.
  - Expected: A way to the field, or the field itself. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/font/), Font Info > Font > General (family name, version, designer), a window of its own opened from the toolbar or Cmd-I; [Glyphs 3](https://handbook.glyphsapp.com/custom-parameter-descriptions/), vendorID and license are parameters of Font Info too.
- medium: «Fijar ahora» `card.review.pin`. A small grey text at the foot of a card in Release sets what the counts of every other mode mean. See `rail.notices`.
  - Expected: Beside the snapshots, as one way to mark a moment. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: {nombre} / + Nueva… `panel.lt.bar.piece`. Creating a piece is an option inside a select; pieces cannot be renamed, duplicated or deleted from here, and nothing says so.
  - Expected: A visible button for a new piece. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Copiar enlace del estado del tester» `command.share`. Exists only in the palette. See `mode.tester`.
  - Expected: In the Tester. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Papelera» `menu.project.trash`. It is absent while the trash is empty, so a person who looks for it before deleting anything only finds it in the palette. See `command.trash`.
  - Expected: The project menu, always, with its count. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Restablecer {perilla}» `group.any.reset`. It appears only when the pointer or the focus is on the row.
  - Expected: Visible on every changed row. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Añadir ajuste de parámetro…» `group.glyph.addparam`. A knob for one letter is reached through a select, not from the knob itself.
  - Expected: The knob itself, switched to this letter. Evidence: [Prototypo](https://devvv.prototypo.io/academy/individualizing-glyphs), «Individualize parameters»: the same sliders switch to a group of glyphs, in another colour.
- low: «A/B» `mode.tester.compare`. Comparing is offered only in this mode.
  - Expected: Here for text; also while drawing a letter. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/working-with-multiple-fonts/), Edit > Compare Fonts… compares two files or masters in a window of its own.
- low: «Atajos de teclado» `dialog.help`. It has no close button: only Esc, ? or a click outside.
  - Expected: With a visible way out, like the other dialogs. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Atajos de teclado» `command.help`. Reachable only from here or with «?». See `dialog.help`.
  - Expected: A help button. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Compilar fuente real ahora» `command.compile`. Exists only in the palette, while the top bar shows «Desactualizada» without a way to act. See `topbar.compile`.
  - Expected: On the compile indicator. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/export/), File > Export… (Cmd-E); Test Install is in the same dialog.

### english-in-spanish-ui (19)

- high: «Tester» `mode.tester`. The first tab of the application is an English word. See `mode.release`.
- high: «Release» `mode.release`. English tab; inside, «publicar», «Release web», «Generar release», «specimen» and «QA» mix. See `card.review.block`, `card.release`.
- medium: {axis.name} ({axis.tag}) `topbar.axis.slider`. Axis names come from the font file and are English (Weight, Width, Stencil, Grow), the only names this control exposes.
- medium: «Overshoot» `group.forma.knob.overshoot`. English label among Spanish ones.
- medium: «Construcción» `group.forma.knob.construction`. Its two options are the raw code values «solid» and «line» (no entry in DISCRETE_LABEL, Inspector.tsx:23).
- medium: «Serifas» `group.remates.knob.serif`. Option «Slab» beside «Sin serifa» and «Romana»; the starting points call the same thing «Egipcia». See `dialog.starts.egipcia`.
- medium: «Telarañas» `group.remates.knob.webs`. Its options are the raw values «grown» and «classic».
- medium: «Vendor ID» `group.meta.vendor`. English label with no hint; its default «NONE» is English too.
- medium: «Tracking» `mode.tester.tracking`. English label.
- medium: «Generar release» `card.release.build`. Mixed phrase; its command says «Generar release (TTF, WOFF2, CSS)». See `command.release`.
- medium: «Tracking» `group.lt.trazado.tracking`. English label.
- low: «Master a editar: {Light} {Regular} {Bold} Todos» `panel.dna.target`. «master» / «masters» in Spanish sentences.
- low: «Kerning» `group.kerning`. «Kerning» is the usual loanword; listed for the glossary.
- low: «Render» `mode.tester.render`. «Render» is its only name.
- low: «Textos…» `mode.tester.presets`. Options «Handgloves», «Control», «Pangrama ES», «Pangram EN», «Cifras» mix languages.
- low: «Abrir specimen» `card.release.specimen`. «specimen» without its Spanish form.
- low: «Composición» `mode.lettering`. «Lettering» as the title of its inspector. See `panel.lt`.
- low: «Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA» `panel.agents.role`. «Kerner» and «QA» in Spanish role names.
- low: «Sin propuestas pendientes» `panel.agents.empty`. Its text says «harness» and «diff».

### duplicate (16)

- high: «Variaciones» `mode.variations`. «Variaciones» and the «Criadero» inside it do the same (random children, cross two, apply one) with different words, controls and results. See `panel.criadero`.
- medium: «Glifos» `rail`. Its cells and headings repeat the canvas of the mode «Glifos»: same categories, same click and double click. See `mode.glyphs.cells`, `mode.glyphs`.
- medium: «Peso» `mode.tester.weight`. Repeats the axis of the top bar. See `topbar.axis.slider`.
- medium: «Mono / Grabado / Plata / Cromo / Cromo líquido» `panel.lt.bar.finish`. The finish is chosen here and adjusted in a group also called «Acabado» at the foot of the inspector. See `group.lt.acabado`.
- medium: {semilla} `panel.lt.bar.seed`. Without a letter chosen it does the same as «Criadero» beside it. See `panel.lt.bar.criadero`.
- low: Eliminar «{familia}»… `menu.project.rowdelete`. The open typeface can be deleted from its row and from «Eliminar tipografía…» below. See `menu.project.delete`, `command.delete`.
- low: «Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda» `menu.project.pair`. Same action in the Release card «Redonda y cursiva» and the palette. See `card.pair.go`, `command.pair`.
- low: «Instancia» `topbar.axis.instance`. Five ways to reach a weight: this select, the axis, the Tester «Peso», the master buttons and the strip under the letter; plus the palette. See `topbar.axis.slider`, `mode.tester.weight`, `panel.dna.target`, `mode.glyph.strip`, `command.instance`.
- low: «Agentes» `topbar.agents`. A vertical «Agentes» tab at the right edge does the same when the panel is closed, 60 px below this button. See `panel.agents`.
- low: «Añadir glifo» `rail.add`. Also in the mode «Glifos» and in the palette. See `mode.glyphs.add`, `command.add-glyph`.
- low: «Margen izquierdo Δ» `group.glyph.lsb`. Also the bands of «Ritmo» and the margin lines of the letter canvas. See `mode.rhythm.band`, `mode.glyph.canvas.margin`.
- low: «Añadir glifo…» `mode.glyphs.add`. Same as the «+» of the left column, both visible at once. See `rail.add`.
- low: «Lo quiero así / Volver a avisar» `panel.note.want`. Also in the Release review. See `card.review.want`.
- low: [margin lines on the canvas, no visible name] `mode.glyph.canvas.margin`. Third place to change a margin. See `group.glyph.lsb`, `mode.rhythm.band`.
- low: {nombre} · rev {N} / sin guardar / guardando… `panel.lt.state`. The status bar shows a save state too, and Guardar. See `statusbar.saved`.
- low: «Agentes» `panel.agents.tab`. Same action as «Agentes» in the top bar. See `topbar.agents`.

### wrong-group (10)

- high: «Inclinación» `group.ritmo.knob.slant`. Slant is a trait of the shape; no editor consulted puts it with spacing. See `group.ritmo`.
  - Expected: With the proportions or the shape of the letters. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/masters/), Font Info > Masters > Metrics, as «Italic Angle», next to x-height and ascender; not with spacing; [FontLab 8](https://help.fontlab.com/fontlab/8/tutorials/calfonts/6.%20Italics/6b%20Three%20Minute%20Italic%E2%80%99s%20Settings/), Font Info > Font Dimensions, «Italic angle»; [RoboFont](https://robofont.com/documentation/tutorials/making-italic-fonts/), Font Info > General > Dimensions, «Italic Angle»; [Metaflop Modulator](https://www.metaflop.com/modulator), group «Shape», «slanting», beside contrast.
- medium: «Látigo» `group.color.knob.taper`. It lengthens ends; it is not weight or contrast. See `group.remates.knob.hook`.
  - Expected: With the ends of strokes, or in a group of the library. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Forma» `group.forma`. Three optical corrections (overshoot, joins, curves) share a group with shape decisions (squareness, aperture), and a family-wide structure switch and an organic budget join them in some libraries. See `group.forma.knob.overshoot`, `group.forma.knob.joinThin`, `group.forma.knob.roundComp`.
  - Expected: Optical corrections apart from shape. Evidence: [Metaflop Modulator](https://www.metaflop.com/modulator), group «Optical corrections», with aperture, corner and taper; «Shape» is another group; [Glyphs 3](https://handbook.glyphsapp.com/masters/), Font Info > Masters > Metrics: the second field of each metric is its alignment zone (overshoot).
- medium: «Corte fino» `group.remates.knob.cutWidth`. It cuts the body of the letter, not its ends. See `group.forma.knob.construction`.
  - Expected: With construction, in «Forma». No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Esténcil» `group.remates.knob.stencil`. It opens the body of the letter, not its ends. See `group.forma.knob.construction`.
  - Expected: With construction, in «Forma». No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Nido» `group.remates.knob.web`. It fills counters; it has nothing to do with stroke ends. See `group.forma.knob.grow`.
  - Expected: With «Crecimiento» and the other growth knobs. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Telarañas» `group.remates.knob.webs`. It fills counters, not stroke ends.
  - Expected: Next to «Nido». No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- medium: «Familia y metadatos» `group.meta`. Metadata is not a design knob. See `panel.dna`.
  - Expected: In a window of the font, or in Release, where they are asked for. Evidence: [Glyphs 3](https://handbook.glyphsapp.com/font/), Font Info > Font > General (family name, version, designer), a window of its own opened from the toolbar or Cmd-I; [Glyphs 3](https://handbook.glyphsapp.com/custom-parameter-descriptions/), vendorID and license are parameters of Font Info too.
- low: «Grabado» `group.color.knob.engrave`. It decorates the stroke; it sits with weight and contrast.
  - Expected: With decoration, not with weight. No equivalent control was found in the Glyphs 3, FontLab 8 and RoboFont documentation consulted.
- low: «Overshoot» `group.forma.knob.overshoot`. It is an optical correction, not a shape decision. See `group.forma`.
  - Expected: With the other optical corrections, or next to the heights it exceeds. Evidence: [Metaflop Modulator](https://www.metaflop.com/modulator), group «Optical corrections», with aperture, corner and taper; «Shape» is another group; [Glyphs 3](https://handbook.glyphsapp.com/masters/), Font Info > Masters > Metrics: the second field of each metric is its alignment zone (overshoot).

### no-accessible-name (5)

- high: {semilla} `panel.lt.bar.seed`. It is a die and a number; the exposed name is just the number («11»).
- medium: «Modificado respecto a la última versión guardada» `group.any.modified`. The tooltip of the point enters the exposed name of the slider: «Modificado respecto a la última versión guardada Nudos» (seen in the piece inspector), so every changed knob is announced by the same long prefix. See `group.lt.estilo.swell`.
- medium: «Automático por clases: Sí / No» `group.kerning.auto`. The two buttons are exposed as «Sí» and «No» alone: their row is not a named group (Inspector.tsx:233).
- medium: [margin bands of each letter, no visible name] `mode.rhythm.band`. The bands and kerning handles are SVG shapes with no role or name: the canvas exposes one sentence for all of them, and the active one is announced only in the paragraph below.
- low: «Interfaz» `mode.tester.section.ui`. With the drawn preview, the sample buttons and links of the fake page can be focused and expose no name (six buttons in the snapshot mode.tester.ui).

## Concepts

| Concept | In code | Names in use | Collisions |
|---|---|---|---|
| typeface / project / family | Project (packages/engine/src/project.ts), stored in projects/<id>/project.json; meta.family is its visible name | «tipografía» (menu.project.new, dialog.delete, topbar.workspace.type); «proyecto» (menu.project (tooltip), command group «Proyectos»); «familia» (group.meta, dialog.starts.family, panel.lt.empty); «fuente» (panel.lt.bar.source, modebar.compose, topbar.compile) | «fuente» also means the compiled file and the source of the letters of a piece; «familia» also means upright plus italic. |
| upright and italic pair | two projects joined by a pair field (apps/web/src/components/Italic.tsx) | «Redonda / Cursiva» (menu.project.half, card.pair); «mitad implied by «Las dos»» (dialog.delete.half) | «Redonda» is also a starting point and, as «Redondo», a stroke end; «Romana», the other Spanish word for upright, is a serif type. |
| master | masters[]: a full set of params at a location | «master / masters» (panel.dna.target, panel.dna.note, command.target, mode.rhythm.readout); «peso maestro / pesos maestros» (mode.glyph.grade.contorno (tooltip), mode.glyph.hud.weights (tooltip)); «pesos» (mode.glyph.hud.weights, group.glyph.advance (tooltip), dialog.complete.weight) | A family whose masters also differ in another axis (Espina: Sobria, Invadida) has masters that are not weights. Masters and instances share names (Light, Regular, Bold). |
| position in the design space | useStore.location | «Weight (wght)» (topbar.axis.slider); «Valor wght» (topbar.axis.value); «Peso» (mode.tester.weight); «Instancia» (topbar.axis.instance) | «Peso» is also a stem thickness. |
| variation axis | axes[]: tag, name, min, max | «eje» (topbar.axis.play); «Weight, Stencil, Grow, Width, Height, Roof» (topbar.axis.slider) | «Eje de modulación» is another axis. |
| instance | instances[]: a named location | «Instancia» (topbar.axis.instance, command.instance); «Interpolada» (topbar.axis.instance (no match)) | Same names as the masters. |
| stem thickness | params.weight, units | «Peso (asta)» (group.color.knob.weight); «Grosor ×» (mode.glyph.points.width); «el grosor» (mode.glyph.grade.trazo (tooltip), mode.glyph.start.strokes (tooltip)) | «Peso» in five places with four meanings. |
| stroke thickness of a piece | style.weight, fraction of the em | «Peso» (group.lt.estilo.weight) | Same label as the axis position and the stem. |
| contrast | params.contrast; thin = thick x (1 - contrast) | «Contraste» (group.color.knob.contrast); «Tensión» (group.lt.liquida.tension) | «Color» is the group that holds it. |
| stress | params.stress, degrees | «Eje de modulación» (group.color.knob.stress); «eje inclinado» (dialog.starts.humanista (description)) | «Eje». |
| overshoot | params.overshoot, share of the height | «Overshoot» (group.forma.knob.overshoot); «compensación óptica de curvas» (group.forma.knob.overshoot (tooltip)) | Its hint nearly repeats the label «Compensación de curvas», which is params.roundComp. |
| thinning at joins | params.joinThin, share of the thin stroke that is kept | «Adelgazamiento en uniones» (group.forma.knob.joinThin) | The number runs against the word. |
| stroke end | params.terminal, terminalCut; ends[] of a stroke | «Terminal» (group.remates.knob.terminal); «Remates» (group.remates); «Cómo termina el trazo» (mode.glyph.points.end); «puntas» (group.piel.facetas.bisel (tooltip), group.lt.liquida.tips) | «Remate» also means serif. |
| serif | params.serif and its five knobs | «Serifas / serifa» (group.remates.knob.serif); «Slab» (group.remates.knob.serif (option)); «Egipcia» (dialog.starts.egipcia); «Romana» (group.remates.knob.serif (option), dialog.starts.romana) | One construction, two names (Slab, Egipcia); «Romana» as serif and as genre. |
| sidebearing | glyphEdits[g].lsb / rsb: a delta; lsb / rsb of the drawn glyph: a value | «Margen izquierdo Δ / Margen derecho Δ» (group.glyph.lsb, group.glyph.rsb); «Izq. / Der.» (group.glyph.left, group.glyph.right); «aire» (group.glyph.left (tooltip)); «izq / der» (mode.glyphs.readout); «Márgenes» (mode.glyphs.margins); «lsb / rsb» (panel.agents.card (list of changes, lib/proposals.ts:123)) | Deltas and values under almost the same words; «Margen» is also the border of a piece. |
| overall letter spacing | params.spacing, a multiplier of the sidebearings | «Espaciado» (group.ritmo.knob.spacing) | «Espaciado» is also a sheet of the Tester; the mode that spaces is «Ritmo». |
| spacing and kerning by hand | modes/Rhythm.tsx | «Ritmo» (mode.rhythm) | Also a group of the ADN and a knob of Líquida. The agent role for it is «Espaciador / Kerner». |
| kerning | kerning.auto, strength, manual | «Kerning» (group.kerning, mode.rhythm.kern); «pares manuales» (group.kerning.clear); «Kerner» (panel.agents.role) | Settings and pairs are in different panels. |
| tracking | tester.tracking (view) and layout.tracking (stored in a piece) | «Tracking» (mode.tester.tracking, group.lt.trazado.tracking) | One word for a view setting and a design value, in different units. |
| knob / parameter | PARAM_SPECS (packages/engine/src/params.ts) | «ADN» (panel.dna); «perillas» (mode.glyph.grade.perillas); «parámetro» (group.glyph.addparam); «ajuste» (group.glyph, group.glyph.clear); «grupos» (mode.variations.groups) | «ajuste» is also the per-letter delta. |
| glyph / letter | GlyphDef name; glyphEdits key | «glifo» (rail, mode.glyph, mode.glyphs.add); «letra» (mode.glyph.grade, dialog.complete, panel.lt.rail) | Used as synonyms in one panel; «Letra N» is also a slot of a piece. |
| grade of hand drawing | gradeOf(): perillas, retoque, trazo, contorno (apps/web/src/lib/drawing.ts:138) | «Perillas / Retoque / Trazo / Contorno» (mode.glyph.grade); «retocada a mano / trazo propio / contorno propio» (rail.mark, group.glyph) | «Trazo» is also a tool. |
| guide | letter drawn by the knobs when the designer has none, or has their own | «Guía» (mode.glyph.hud.guide); «guía» (mode.glyphs.keep (tooltip), mode.glyph.start.keep) | Two roles: ghost behind a drawing, and stand-in that is not in the font. |
| point / node | outline points; skeleton nodes (nudges) | «puntos» (mode.glyph.points, shortcut.points); «nodos» (group.glyph.nodes, mode.glyph.hud.nodes) | Two objects dragged the same way, two words, never told apart. |
| library | project.library: sans, deco, elastic, fractura, organic, species libraries | «biblioteca» (disabled knobs (tooltip «No aplica a esta biblioteca»), panel.criadero (refusal)) | It decides which knobs exist and is not shown or named anywhere as a property of the typeface. |
| species | packages/lettering/src/species: organic, liquid, font | «Orgánico (pincel)» (panel.lt.bar.source); «Líquida» (panel.lt.bar.source, group.lt.liquida); «Fuente de letras» (panel.lt.bar.source) | The word «especie» is not on screen; the control calls it a source. |
| skin | project.skin: id, seed, knobs | «Piel» (group.piel, mode.glyph.hud.skin); «puesta» (group.piel.card); «Vestir con» (command.skin) | «Cortes» and «Espinas» against «Corte fino», «Espina»; «Hueso» against the start «Osario». |
| finish | comp.finish.kind | «Acabado» (panel.lt.bar.finish, group.lt.acabado) | «Grabado» is a finish and a font knob. Same idea as a skin, under another word. |
| piece / composition | projects/<id>/lettering/<name>.json | «Composición» (topbar.workspace.piece, panel.lt.bar.piece, panel.lt.empty.name); «pieza» (panel.lt.empty, panel.lt.rail, modebar.compose (tooltip)); «Lettering» (panel.lt, flag.ltproposal, dialog.help) | «pieza» is also said of a typeface in the Criadero. |
| starting point | STARTS (packages/lettering/src/starts.ts) | «¿De qué parte tu tipografía?» (dialog.starts); «Desde cero / Para leer / Para titulares / Experimentales» (dialog.starts.section); «Puntos de partida / Partir de» (group.lt.liquida.presets) | The presets of Líquida take the name that the gallery itself does not show. |
| purpose | brief.intent (switch) and brief.purpose (text) | «Para qué es» (group.meta.intent, dialog.starts.purpose); «uso (sections)» (dialog.starts.section) | Two fields, one label. |
| Criadero | packages/engine breeding; apps/web/src/lib/criadero.ts | «Criadero» (mode.variations.criadero, panel.lt.bar.criadero); «camada» (panel.criadero.breed); «tirada» (panel.criadero.reroll, mode.variations.reroll); «cría» (panel.criadero.tile); «generación» (panel.criadero.gens) | Overlaps with «Variaciones». |
| seed / random draw | seed of a skin, a piece, a letter, a litter, a sample text | «semilla» (mode.variations.seed, group.lt.letter.seed); «Nueva tirada» (mode.variations.reroll, panel.criadero.reroll, mode.tester.adhesion); «Otra versión» (group.piel.reroll); «Otra» (group.lt.letter.seed); «{número}» (panel.lt.bar.seed) | One action, five wordings. |
| proposal | proposals of the project (server) and of the lettering store | «propuesta» (panel.agents.card, flag.proposal, group.lt.propuestas, flag.ltproposal); «Agentes» (topbar.agents, panel.agents) | Two stores, two places; the first is titled by who makes them. |
| revision / history | revision number of the server; undo stacks past and future | «rev {N}» (statusbar.saved); «revisiones» (panel.agents.mode (tooltip)); «Deshacer» (topbar.undo) | There is no list of revisions in the dashboard, though agents can read and restore them. |
| last saved state | savedProject | «Guardado: {valor}» (ticks of the sliders (ParamRow.tsx:83)); «lo último guardado» (banner.back); «Restablecer» (group.any.reset) | «Restablecer» elsewhere means default value. |
| snapshot | snapshots in the browser, up to 20 | «Instantánea» (mode.tester.snapshot, command.snap); «A/B» (mode.tester.compare) | A moment to compare with, as is the reference. |
| reference of the notices | useJudge.reference; pinned in the browser | «Desde que la abriste / Desde lo fijado» (card.review.reference); «Fijar ahora / Soltar» (card.review.pin, card.review.unpin); «punto de comparación» (card.review.pin (tooltip)) | «Fijar» also locks traits in the Criadero. |
| checks | packages/engine/src/checks.ts | «Revisión» (card.review); «Impide publicar / Conviene revisar / Para saber / En orden» (card.review) | Shown in one list with the judge. |
| judge | packages/engine/src/judge.ts: what a change makes worse or better | «avisos» (rail.notices, panel.note); «Empeora / Mejora» (panel.agents.card.effects); «Lo quiero así» (card.review.want) | It has no name of its own on screen. |
| drawing proof | lints of an outline | «Para revisar» (group.glyph.notes); «Observaciones» (group.glyph.notes (tooltip)) | One word away from «Conviene revisar». |
| QA | OTS and Font Bakery | «Control de calidad» (card.qa); «QA» (card.qa.run, command.qa, panel.agents.role) | Its severities (FAIL, WARN) are raw. |
| release | build_release | «Release» (mode.release); «Release web» (card.release); «Generar release» (card.release.build); «publicar» (card.review.block) | Nothing is published: files are written on the server. |
| compiled font / preview | TTF compiled by the server; SVG drawn by the engine | «Fuente real» (topbar.compile, mode.tester.render.font, command.compile); «Motor» (mode.tester.render.engine); «Motor local» (topbar.compile) | «fuente» again. |
| trash | projects/_papelera | «Papelera» (menu.project.trash, dialog.trash, command.trash) | «Eliminar» leads to it; «Eliminar para siempre» leaves it. Pieces have no trash and no delete. |
| canvas | main area; canvas of a letter; comp.canvas | «Lienzo» (main landmark (App.tsx:86), mode.glyph.canvas, group.lt.lienzo, panel.agents.card.view); «Lienzo vacío» (dialog.starts.lienzo) | Four referents. |

## Findings

Most consequential first.

### F01. «Peso» has four meanings, two of them on screen together (high)

Stem thickness of a master (88), position on the weight axis (400) and stroke fraction of a piece (0.09); «pesos» also stands for masters. The axis itself is exposed in English as «Weight (wght)».

Items: `group.color.knob.weight`, `mode.tester.weight`, `group.lt.estilo.weight`, `mode.glyph.hud.weights`, `topbar.axis.slider`. Source: `packages/engine/src/params.ts:83`, `apps/web/src/modes/Tester.tsx:297`, `packages/lettering/src/schema.ts:94`, `apps/web/src/modes/glyph/Tools.tsx:117`, `apps/web/src/components/TopBar.tsx:126`. Checked in: browser and code.

### F02. Proposals live in two places, and one says there are none while the other holds one (high)

Those of a typeface are under «Agentes», also when the designer saved them alone from the Criadero; those of a piece are in the inspector «Lettering». In the piece workspace both panels are visible and disagree. The Criadero sends a typeface proposal to «Propuestas», a name that place does not have.

Items: `panel.agents`, `panel.agents.empty`, `group.lt.propuestas`, `panel.criadero.propose`, `flag.proposal.accept`. Source: `apps/web/src/components/AgentPanel.tsx:214`, `apps/web/src/components/LetteringInspector.tsx:54`, `apps/web/src/lib/criadero.ts:265`, `apps/web/src/App.tsx:92`. Checked in: browser (disagreement) and code (message).

### F03. Spacing and kerning are spread over five places and named after rhythm (high)

The multiplier «Espaciado» is a knob at the foot of the ADN; margins are in the group «Glifo», on the letter canvas and in the mode «Ritmo»; pairs are in that mode, their settings in a closed group; the Tester sheet «Espaciado» changes nothing. The automatic spacing that agents have (solve_spacing) has no control. Glyphs, FontLab and RoboFont keep this work in one view.

Items: `mode.rhythm`, `group.ritmo`, `group.ritmo.knob.spacing`, `group.kerning`, `mode.rhythm.kern`, `mode.tester.section.spacing`, `group.glyph.lsb`. Source: `apps/web/src/lib/store.ts:14`, `packages/engine/src/params.ts:111`, `apps/web/src/components/Inspector.tsx:230`, `apps/web/src/modes/Rhythm.tsx:173`, `apps/server/src/specs.ts:244`. Checked in: browser and code.

### F04. Tester controls that do nothing (high)

«Tamaño» has no effect in «Cascada» and «Párrafos» and stops at 64 px in «Espaciado»; «Interlínea» has none in «Espaciado» and is floored at 1.3 in «Párrafos», whose caption prints the lower number. All stay active.

Items: `mode.tester.size`, `mode.tester.leading`, `mode.tester.section.waterfall`, `mode.tester.section.paragraphs`, `mode.tester.section.spacing`. Source: `apps/web/src/modes/Tester.tsx:67`, `apps/web/src/modes/Tester.tsx:91`, `apps/web/src/modes/Tester.tsx:178`, `apps/web/src/modes/Tester.tsx:184`. Checked in: browser, measured with «Texto» as control.

### F05. One-off pieces have three names (high)

«Composición» (tab, select), «pieza» (column, messages) and «Lettering» (inspector, proposals, help). The Criadero also calls a typeface «la pieza».

Items: `mode.lettering`, `topbar.workspace.piece`, `panel.lt`, `panel.lt.rail`, `modebar.compose`, `panel.criadero`. Source: `apps/web/src/lib/store.ts:17`, `apps/web/src/components/LetteringInspector.tsx:35`, `apps/web/src/components/LetterRail.tsx:18`, `apps/web/src/modes/Criadero.tsx:238`. Checked in: browser and code.

### F06. «Para qué es» is two different fields (high)

In the new-typeface dialog it is free text for the agents; in the metadata it is a switch that changes how strict the review is. The switch is in the last, closed group of the knobs.

Items: `group.meta.intent`, `dialog.starts.purpose`, `dialog.starts.section`, `card.review`. Source: `apps/web/src/components/Inspector.tsx:265`, `apps/web/src/components/Starts.tsx:80`. Checked in: browser and code.

### F07. «Adelgazamiento en uniones» works backwards (high)

The value is the share of stroke that is kept: 1 means no thinning. Raising it thickens the joins.

Items: `group.forma.knob.joinThin`. Source: `packages/engine/src/params.ts:89`, `packages/engine/src/glyphs/control.ts:15`. Checked in: code.

### F08. The seed button of a piece is a bare number with two effects (high)

Its exposed name is «11». A click opens the Criadero, or, if a letter is chosen, redraws the whole piece.

Items: `panel.lt.bar.seed`, `panel.lt.bar.criadero`, `group.lt.letter.seed`. Source: `apps/web/src/modes/Lettering.tsx:152`. Checked in: browser (name) and code (effects).

### F09. Group names of the ADN do not predict their contents (high)

«Color» holds stem, contrast and stress; «Remates» holds stroke ends, serifs, and in other libraries cuts, stencil, branches and webs; «Ritmo» holds slant. Editors put the italic angle with the metrics of the master, stems apart, and optical corrections apart.

Items: `group.color`, `group.remates`, `group.ritmo`, `group.ritmo.knob.slant`, `group.remates.knob.stencil`, `group.remates.knob.web`, `group.color.knob.taper`. Source: `packages/engine/src/params.ts:77`, `packages/engine/src/params.ts:110`, `apps/web/src/components/Inspector.tsx:13`. Checked in: browser and code.

### F10. «Glifos» and «Glifo» are neighbours that differ by one letter (high)

Set and editor; the left column, also «Glifos», repeats the first.

Items: `mode.glyphs`, `mode.glyph`, `rail`. Source: `apps/web/src/lib/store.ts:12`, `apps/web/src/lib/store.ts:13`, `apps/web/src/components/GlyphRail.tsx:111`. Checked in: browser.

### F11. «Variaciones» and «Criadero» are two tools for one job (high)

Random children, two parents crossed, one applied. They differ in words (tirada, camada, variación, cría), in controls (number against three levels) and in the meaning of the same five pressed group names: may vary against stays fixed.

Items: `mode.variations`, `panel.criadero`, `mode.variations.groups`, `panel.criadero.locks`, `mode.variations.amount`, `panel.criadero.level`. Source: `apps/web/src/modes/Variations.tsx:106`, `apps/web/src/modes/Criadero.tsx:244`. Checked in: browser and code.

### F12. Four ways to keep a moment, never related to each other (high)

Saved value (ticks, «Restablecer»), snapshot («Instantánea», A/B), pinned reference («Fijar ahora») and server revision («rev»), which cannot be opened.

Items: `group.any.reset`, `mode.tester.snapshot`, `mode.tester.compare`, `card.review.pin`, `statusbar.saved`, `banner.back`. Source: `apps/web/src/components/ParamRow.tsx:83`, `apps/web/src/modes/Tester.tsx:281`, `apps/web/src/components/Judge.tsx:52`, `apps/web/src/components/Chrome.tsx:60`. Checked in: browser and code.

### F13. What Release asks for is hidden in the knob panel (high)

The review lists licence, vendor ID and author as pending; the fields are in the closed last group of the ADN and the lines do not lead there.

Items: `card.review.warn`, `group.meta`, `group.meta.vendor`, `group.meta.designer`, `group.meta.license`. Source: `apps/web/src/components/Inspector.tsx:276`, `apps/web/src/components/Review.tsx:115`. Checked in: browser.

### F14. «Motor» and «Fuente real» expose the implementation (high)

Three indicators and a switch tell which engine draws. The top bar adds kilobytes and milliseconds, the piece bar a bare «461 ms».

Items: `mode.tester.render`, `mode.tester.renderstate`, `topbar.compile`, `panel.lt.bar.time`, `panel.lt.bar.heavy`. Source: `apps/web/src/modes/Tester.tsx:260`, `apps/web/src/components/TopBar.tsx:184`, `apps/web/src/modes/Lettering.tsx:175`. Checked in: browser.

### F15. «Trazo» is a tool and a grade in the same view (high)

Also a skeleton stroke, and «Trazado» is the layout of a piece.

Items: `mode.glyph.grade.trazo`, `mode.glyph.tool.trazo`, `group.lt.trazado`. Source: `apps/web/src/lib/drawing.ts:141`, `apps/web/src/lib/drawing.ts:16`. Checked in: browser.

### F16. English and raw code values in a Spanish interface (medium)

Tester, Release, Overshoot, Tracking, Slab, Vendor ID, Render, specimen, master, Kerner, harness, diff, the axis names, «Pangram EN»; and the option values «solid», «line», «grown», «classic», which are code. Proposals print «lsb 0 → 5», «rsb», «features», «brief.{key}»; checks print «delta o nudge» and «lsb/rsb».

Items: `mode.tester`, `mode.release`, `group.forma.knob.overshoot`, `mode.tester.tracking`, `group.meta.vendor`, `group.forma.knob.construction`, `group.remates.knob.webs`, `topbar.axis.slider`, `panel.agents.empty`, `panel.agents.card`. Source: `apps/web/src/components/Inspector.tsx:23`, `apps/web/src/lib/proposals.ts:123`, `apps/web/src/lib/proposals.ts:171`, `packages/engine/src/checks.ts:156`. Checked in: browser and code.

### F17. Judging speaks three overlapping vocabularies (medium)

Checks, comparison and QA: «Revisión», «Conviene revisar», «avisos», «Para revisar», «Control de calidad», «Lo quiero así», FAIL, WARN.

Items: `card.review`, `card.qa`, `panel.note`, `group.glyph.notes`, `panel.agents.card.effects`, `rail.notices`. Source: `apps/web/src/components/Review.tsx:110`, `apps/web/src/modes/Release.tsx:141`, `apps/web/src/components/DrawingNotes.tsx:19`. Checked in: browser and code.

### F18. Random draws and applying have many verbs (medium)

A new draw: Nueva tirada, Nueva camada, Otra versión, Otra, Nueva semilla. Applying: Aplicar, Poner, Vestir con, Aceptar, adoptar, Conservar.

Items: `mode.variations.reroll`, `panel.criadero.breed`, `group.piel.reroll`, `group.lt.letter.seed`, `mode.variations.apply`, `group.piel.apply`, `dialog.help`. Source: `apps/web/src/modes/Variations.tsx:100`, `apps/web/src/components/SkinSection.tsx:59`, `apps/web/src/components/Chrome.tsx:152`. Checked in: browser and code.

### F19. The whole ADN stays open where it does not serve (medium)

It fills the right side in Tester, Release and the Criadero; what the task needs (metadata in Release, kerning in Ritmo) is folded under it, 600 to 850 px below the fold at 1600 x 1000.

Items: `panel.dna`, `mode.release`, `panel.criadero`, `group.kerning`, `group.meta`. Source: `apps/web/src/components/Inspector.tsx:314`. Checked in: browser.

### F20. «Eliminar» is reversible in one place and final in another; other removals vary (medium)

It moves to the trash from the menu and erases from inside it. Quitar, Borrar, Limpiar, Vaciar and Descartar name the rest. Pieces cannot be deleted, renamed or duplicated, and nothing says so.

Items: `menu.project.delete`, `dialog.trash.erase`, `mode.glyphs.remove`, `mode.glyph.points.erase`, `panel.lt.bar.piece`. Source: `apps/web/src/components/TopBar.tsx:60`, `apps/web/src/components/Trash.tsx:193`, `apps/web/src/modes/Lettering.tsx:118`. Checked in: code; menu seen in the browser.

### F21. Margins are shown as a delta in one row and a value in the next (medium)

«Margen izquierdo Δ», «Izq.», «izq», «Márgenes», «aire», «lsb».

Items: `group.glyph.lsb`, `group.glyph.left`, `mode.glyphs.readout`, `mode.rhythm.readout`. Source: `apps/web/src/components/Inspector.tsx:143`, `apps/web/src/components/LetterFields.tsx:67`. Checked in: browser and code.

### F22. Word families that collide (medium)

«Redonda» (upright, start) and «Redondo» (stroke end); «Romana» (serif, genre); «Corte de terminal», «Corte fino», «Cortes»; «Grabado» (knob, finish); «Garra», «Garras», «Gancho», «Ganchos»; «Nido», «Telaraña», «Telarañas»; «Lienzo» (four referents); «Variación» (amount, tile, light); «Fijar».

Items: `menu.project.half`, `dialog.starts.redonda`, `group.remates.knob.cutWidth`, `group.piel.cortes.cortes`, `group.color.knob.engrave`, `panel.lt.bar.finish`, `group.remates.knob.hook`, `group.piel.espinas.garras`, `group.remates.knob.web`, `group.lt.estilo.web`, `group.lt.lienzo`, `group.lt.acabado.variation`. Source: `packages/engine/src/params.ts:97`, `packages/engine/src/params.ts:104`, `packages/lettering/src/schema.ts:97`, `packages/lettering/src/skins/espinas.ts:92`. Checked in: code.

### F23. Changed knobs are announced by their marker (medium)

The tooltip of the «modified» point becomes part of the slider name: «Modificado respecto a la última versión guardada Nudos».

Items: `group.any.modified`, `group.lt.estilo.swell`. Source: `apps/web/src/components/ParamRow.tsx:51`. Checked in: browser.

### F24. Canvas handles cannot be told apart without sight (medium)

Margin bands and kerning handles in «Ritmo» have no role or name; automatic kerning is exposed as «Sí» and «No» alone.

Items: `mode.rhythm.band`, `mode.rhythm.kern`, `group.kerning.auto`. Source: `apps/web/src/modes/Rhythm.tsx:147`, `apps/web/src/components/Inspector.tsx:233`. Checked in: browser and code.

### F25. Actions that exist only in the palette, and keys that change meaning (medium)

Compiling now and copying the Tester link are nowhere else. R and B are tools in «Glifo», reroll and cross in «Variaciones»; digits change mode or choose a child.

Items: `command.share`, `command.compile`, `command.help`, `shortcut.modes`, `shortcut.tools`, `shortcut.variations`. Source: `apps/web/src/components/CommandPalette.tsx:70`, `apps/web/src/components/CommandPalette.tsx:71`, `apps/web/src/lib/drawing.ts:16`, `apps/web/src/modes/Variations.tsx:87`. Checked in: code.

### F26. The library of a typeface is never shown (low)

It decides which knobs appear and which are refused («No aplica a esta biblioteca»), but no screen says which library a family uses.

Items: `panel.dna`, `group.forma.knob.construction`. Source: `packages/engine/src/params.ts:140`. Checked in: browser and code.

### F27. Several counts of glyphs do not match (low)

In the same font: 305/305 in the column, 307 in the grid, 290/351 in the review.

Items: `rail.coverage`, `mode.glyphs.count`, `card.review`. Source: `apps/web/src/components/GlyphRail.tsx:130`, `apps/web/src/modes/GlyphsGrid.tsx:55`. Checked in: browser.

### F28. Small inconsistencies (low)

The project menu ignores Escape and prints internal ids; the shortcut sheet has no title or close button on screen; the status bar speaks of seven modes over six tabs; «sólo» and «solo» alternate; «Completar alfabeto…» opens on a finished alphabet.

Items: `menu.project`, `menu.project.open`, `dialog.help`, `statusbar.hints`, `mode.glyphs.complete`. Source: `apps/web/src/components/TopBar.tsx:26`, `apps/web/src/components/Chrome.tsx:161`, `packages/engine/src/params.ts:142`. Checked in: browser and code.
