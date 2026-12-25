# Names and places

The final name and place of every item of the interface: what to write, in both languages, and where it goes. It follows from `glossary.md`, `proposals.md` and `review-log.md`; `names.json` has the same, plus the accessible names, the short forms and the forbidden words. The items are those of `interface-map.json`.

543 items: 306 renamed, 44 moved (28 of them renamed too), 217 kept, 2 merged into another, 2 removed. 12 more are new, and 21 names were missing from the map.

- **R** renamed: the Spanish on screen today changes. **M** moved: it goes to another container; an item inside a group that is renamed stays where it was, and one inside a group that moves goes with it. **–** merged or removed. No mark: kept, and its English is new, since the interface has only Spanish today. Shortcuts are not renamed: the keys stay and the row gives the name of what they do.
- Renaming counts words, not punctuation: «Tonos: 2 / 3» and «Tonos: 2, 3» are the same name, but the final text is always the one in the Spanish column.
- The sentences decided with a name (hint, line, subtitle) are in `texts`, in `names.json`, and in brackets here under Why.
- Several texts of one item are separated by a semicolon; after a colon come its options.
- In braces, a placeholder. In square brackets, an item with no name in view today.
- Every move needs code, so none is made by changing texts. Those of the proposals (P158) wait for a panel that does not exist; until then the items stay where they are, with their final words.

## Top bar, modes and status

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `topbar` | [top bar, no visible name] | (no name) | (no name) | [top bar, no visible name] | the same | Over everything, because it holds what does not change with the mode; without a name, which would only be one more thing to hear (P015). |
| **R** | `topbar.left` | Mostrar u ocultar la columna izquierda | Glyph list | Lista de glifos | [top bar, no visible name] › Mostrar u ocultar la columna izquierda | the same | The button sits over the column it opens; in Lettering it is called Letters of the piece / Letras de la pieza (P010). |
|  | `menu.project` | {the family name} | {family} | {family} | [top bar, no visible name] › project menu | the same | First place of the bar: what is open, and the way to change it (P023). |
|  | `menu.project.open` | {familia} | {family} | {family} | [top bar, no visible name] › project menu › {familia} | the same | In the list of typefaces, where one is chosen. |
|  | `menu.project.half` | Redonda / Cursiva | Upright; Italic | Redonda; Cursiva | [top bar, no visible name] › project menu › Redonda / Cursiva | the same | Beside its family, because both are one line of the menu (P013). |
| **R** | `menu.project.rowdelete` | Eliminar «{familia}»… | Move “{family}” to Trash… | Mover «{family}» a la papelera… | [top bar, no visible name] › project menu › Eliminar «{familia}»… | the same | The icon stays in the row of what it deletes; the menu keeps one entry for the open one (P024). |
| **R** | `menu.project.pair` | Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | Create italic…; Pair with its upright…; Open italic; Open upright | Crear cursiva…; Emparejar con su redonda…; Abrir cursiva; Abrir redonda | [top bar, no visible name] › project menu › Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | the same | With the other acts on a whole typeface (P173). |
|  | `menu.project.new` | Nueva tipografía… | New typeface… | Nueva tipografía… | [top bar, no visible name] › project menu › Nueva tipografía… | the same | In the menu of typefaces, where one looks for another. |
| **R** | `menu.project.delete` | Eliminar tipografía… | Move to Trash… | Mover a la papelera… | [top bar, no visible name] › project menu › Eliminar tipografía… | the same | Last of the acts on the open typeface, apart from the everyday ones (P099). |
| **R** | `menu.project.trash` | Papelera | Trash ({count}) | Papelera ({count}) | [top bar, no visible name] › project menu › Papelera | the same | Same menu, but always there and with its count, so that whoever deletes one learns where it went (P176). |
|  | `topbar.workspace` | Espacio de trabajo | Workspace | Espacio de trabajo | [top bar, no visible name] › Espacio de trabajo | the same | A switch that changes everything below it belongs over everything (P011). |
|  | `topbar.workspace.type` | Tipografía | Typeface | Tipografía | [top bar, no visible name] › Espacio de trabajo › Tipografía | the same | First half of the switch (P012). |
| **R** | `topbar.workspace.piece` | Composición | Lettering | Lettering | [top bar, no visible name] › Espacio de trabajo › Composición | the same | Second half of the switch; ruling 2. [subtitle: logos and titles drawn as one piece / rotulación: logotipos y títulos] |
|  | `topbar.axis` | {Weight (wght)} | {axis} | {axis} | [top bar, no visible name] › {Weight (wght)} | the same | In the top bar because it acts in every mode (P016). [hint: Axis {tag} / Eje {tag}] |
| **R** | `topbar.axis.play` | Animar eje | Animate {axis} axis | Animar el eje de {axis} | [top bar, no visible name] › {Weight (wght)} › Animar eje | the same | Beside the slider it moves. |
| **R** | `topbar.axis.slider` | {axis.name} ({axis.tag}) | {axis} | {axis} | [top bar, no visible name] › {Weight (wght)} › {axis.name} ({axis.tag}) | the same | Under its name, which is now in view (P016). [hint: Axis {tag} / Eje {tag}] |
| **R** | `topbar.axis.marks` | Master {X} · {n} | Master {master} · {value} | Máster {master} · {value} | [top bar, no visible name] › {Weight (wght)} › Master {X} · {n} | the same | On the track, at the value each master has. |
|  | `topbar.axis.instance` | Instancia | Instance | Instancia | [top bar, no visible name] › {Weight (wght)} › Instancia | the same | Beside the axis: it names the position. A position without a name reads Unnamed / Sin nombre (ruling 5). [hint: Instances are set by the starting point / Las instancias vienen del punto de partida] |
| **R** | `topbar.axis.value` | Valor {tag} | {axis}, value | {axis}, valor | [top bar, no visible name] › {Weight (wght)} › Valor {tag} | the same | Beside the slider, for whoever knows the number. |
| **R** | `topbar.compile` | Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local | Font compiled; Font out of date; Compiling the font…; Couldn’t compile the font; Font not compiled; Live preview only | Fuente compilada; Fuente desactualizada; Compilando la fuente…; No se pudo compilar la fuente; Fuente sin compilar; Solo vista en vivo | [top bar, no visible name] › Fuente real · {KB} · {ms} / Desactualizada / Compilando / Error de compilación / Sin compilar / Motor local | the same | In view in every mode, because every mode shows the letters (P018). |
|  | `topbar.readonly` | Solo lectura | Read-only | Solo lectura | [top bar, no visible name] › Solo lectura | the same | Beside the state of the font: it limits every mode. |
|  | `topbar.palette` | Comandos, glifos, modos… | Commands, glyphs, modes… | Comandos, glifos, modos… | [top bar, no visible name] › Comandos, glifos, modos… | the same | A search for the whole program goes in the bar that never changes (P025). |
|  | `topbar.undo` | Deshacer | Undo | Deshacer | [top bar, no visible name] › Deshacer | the same | Where every editor has it. |
|  | `topbar.redo` | Rehacer | Redo | Rehacer | [top bar, no visible name] › Rehacer | the same | Beside Undo. |
| **R** | `topbar.theme` | Cambiar tema | Light theme; Dark theme | Tema claro; Tema oscuro | [top bar, no visible name] › Cambiar tema | the same | With the other choices about the program and not about the typeface. |
|  | `topbar.agents` | Agentes | Agents | Agentes | [top bar, no visible name] › Agentes | the same | The only button of the panel now; the tab at the edge goes (P163). |
| **R** | `modebar` | Modos del lienzo | Modes | Modos | Modos del lienzo | the same | A row of tabs over the area they change (P014). |
| **R** | `modebar.compose` | Componer con esta fuente | New piece with this typeface | Nueva pieza con esta tipografía | Modos del lienzo › Componer con esta fuente | the same | At the end of the tabs: it leaves this workspace with the open typeface. |
|  | `statusbar` | [status bar, no visible name] | (no name) | (no name) | [status bar, no visible name] | the same | At the foot, where the state of the work is in view and does not compete with it; without a name (P015). |
| **R** | `statusbar.hints` | 1–7 modos · ⌘K comandos · … | {keys} {action} | {keys} {action} | [status bar, no visible name] › 1–7 modos · ⌘K comandos · … | the same | At the foot, where it helps and does not compete; it changes with the mode. |
| **R** | `statusbar.saved` | Guardado · rev {N} / Cambios sin guardar | Saved; Saving…; Not saved | Guardado; Guardando…; Sin guardar | [status bar, no visible name] › Guardado · rev {N} / Cambios sin guardar | the same | In view in every mode and announced; the revision goes in its hint (P009). [hint: Revision {revision} / Revisión {revision}] |
|  | `statusbar.save` | Guardar | Save | Guardar | [status bar, no visible name] › Guardar | the same | Beside the state it changes. |
| **R** | `statusbar.server` | En vivo / Servidor / Local / Conectando | Connected; Connected, no live updates; Not connected; Connecting… | Conectado; Conectado, sin cambios en vivo; Sin conexión; Conectando… | [status bar, no visible name] › En vivo / Servidor / Local / Conectando | the same | At the foot with the other states. «En vivo» leaves it, because the live preview has that word. |
|  | `banner` | [save and connection banner, no visible name] | (no name) | (no name) | [save and connection banner, no visible name] | the same | Over everything, because work is at risk; an alert without a name (P015). |
| **R** | `banner.theirs` | Usar la del servidor | Use theirs | Usar lo suyo | [save and connection banner, no visible name] › Usar la del servidor | the same | In the notice that asks the question. |
| **R** | `banner.mine` | Mantener la mía | Keep mine | Conservar lo mío | [save and connection banner, no visible name] › Mantener la mía | the same | In the notice that asks the question. |
| **R** | `banner.copy` | Descargar copia | Download a copy | Descargar una copia | [save and connection banner, no visible name] › Descargar copia | the same | In the notice, before a choice that loses one of the two. |
|  | `banner.retry` | Reintentar | Try again | Reintentar | [save and connection banner, no visible name] › Reintentar | the same | In the notice of what failed. |
| **R** | `banner.back` | Volver a lo último guardado | Revert to saved | Volver a lo guardado | [save and connection banner, no visible name] › Volver a lo último guardado | the same | Only here, where there is something saved to go back to; its hint says that it discards changes and can be undone. |
|  | `banner.undoletters` | Deshacer solo «{x}» | Undo only “{glyph}” | Deshacer solo «{glyph}» | [save and connection banner, no visible name] › Deshacer solo «{x}» | the same | In the notice that names the letter. |
|  | `toasts` | [toasts, no visible name] | (no name) | (no name) | [toasts, no visible name] | the same | At the foot of the area where one works; announced, without a name. |
|  | `flag.proposal` | Vista previa de la propuesta: {título} | Preview of the proposal: {title} | Vista previa de la propuesta: {title} | Vista previa de la propuesta: {título} | the same | Over the canvas it changes (P161). [line: For one that goes back to a revision: This proposal can’t be previewed: it reverts to revision {revision} and replaces the whole typeface. / Si vuelve a una revisión: Esta propuesta no tiene vista previa: vuelve a la revisión {revision} y reemplaza toda la tipografía.] |
| **R** | `flag.proposal.exit` | Salir (esc) | Close preview | Cerrar la vista previa | Vista previa de la propuesta: {título} › Salir (esc) | the same | In the notice of the preview (P162). |
|  | `flag.proposal.accept` | Aceptar | Accept | Aceptar | Vista previa de la propuesta: {título} › Aceptar | the same | In the notice, for whoever decides while looking; Reject stays in the card until it can be undone (P162). |

## Glyph list

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `rail` | Glifos | Glyph list | Lista de glifos | Glifos | the same | At the left of every mode, to pick the letter without leaving (P010). |
|  | `rail.search` | Buscar glifo  / | Search glyphs | Buscar glifo | Glifos › Buscar glifo  / | the same | Over the list it filters. |
|  | `rail.add` | Añadir glifo | Add glyph… | Añadir glifo… | Glifos › Añadir glifo | the same | At the head of the list, where the reviewer from another editor expects it (P096). |
| **R** | `rail.coverage` | {305/305} dibujados | {done} of {total} glyphs ready | {done} de {total} glifos listos | Glifos › {305/305} dibujados | the same | Over the list it counts (P097). |
|  | `rail.category` | Mayúsculas / Minúsculas / Cifras / Puntuación / Símbolos / Acentuadas / Espacios | Uppercase; Lowercase; Figures; Punctuation; Symbols; Accented; Spaces | Mayúsculas; Minúsculas; Cifras; Puntuación; Símbolos; Acentuadas; Espacios | Glifos › Mayúsculas / Minúsculas / Cifras / Puntuación / Símbolos / Acentuadas / Espacios | the same | Headings of the list. |
|  | `rail.cell` | {glifo} | {glyph} | {glyph} | Glifos › {glifo} | the same | In its category; its hint says how to open it in the glyph editor. |
| **R** | `rail.notices` | [triangle and number] {N} / Sin comparar | Show only letters with notices | Mostrar solo las letras con aviso | Glifos › [triangle and number] {N} / Sin comparar | the same | Over the list it filters (P100). |
| **R** | `rail.mark` | con ajustes / retocada a mano / trazo propio / contorno propio | With adjustments; Retouched; Custom skeleton; Custom outline | Con ajustes; Retocada; Esqueleto propio; Contorno propio | Glifos › con ajustes / retocada a mano / trazo propio / contorno propio | the same | On the letter it describes, with the words of the glyph editor (P072). |

## Parameters

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `panel.dna` | ADN | Parameters | Parámetros | ADN | the same | Beside the letters in every mode, since any mode may ask for a change; subtitle in ruling 1. [subtitle: the DNA of your typeface: every letter changes at once / el ADN de tu tipografía: cambian todas las letras a la vez] |
| **R** | `panel.dna.target` | Master a editar: {Light} {Regular} {Bold} Todos | Master to edit: {masters}, All | Máster que editas: {masters}, Todos | ADN › Master a editar: {Light} {Regular} {Bold} Todos | the same | Over the parameters it governs (P059). [hint: Adds the same amount to every master / Suma lo mismo en cada máster] |
| **R** | `panel.dna.note` | Editando el master {Regular} en wght 400. | Your changes apply to {master}, at {position}. | Tus cambios se aplican a {master}, en {position}. | ADN › Editando el master {Regular} en wght 400. | the same | Under the picker, in view. |
| **R** | `group.any.modified` | Modificado respecto a la última versión guardada | Changed since you opened it (it was {value}) | Cambiado desde que la abriste (era {value}) | ADN › Modificado respecto a la última versión guardada | the same | On the row that changed; said as the description of the slider (P058). |
| **R** | `group.any.value` | {perilla} valor | {parameter}, exact value | {parameter}, valor exacto | ADN › {perilla} valor | the same | At the end of its row. |
| **R** | `group.any.reset` | Restablecer {perilla} | {parameter}: back to {value}, as when you opened it | {parameter}: volver a {value}, como al abrirla | ADN › Restablecer {perilla} | the same | In the row, in view while the value is changed (P056). |
|  | `group.any.experimental` | experimental | Experimental | Experimental | ADN › experimental | the same | On the row, only when the value leaves the usual range. |
|  | `group.proporciones` | Proporciones | Proportions | Proporciones | ADN › Proporciones | the same | First group: the craft starts with the heights (P047). |
|  | `group.proporciones.knob.xHeight` | Altura de x | x-height | Altura de x | ADN › Proporciones › Altura de x | the same | With the heights and the width, the first thing set in a design; no reviewer looked for it elsewhere. |
|  | `group.proporciones.knob.capHeight` | Altura de mayúsculas | Cap height | Altura de mayúsculas | ADN › Proporciones › Altura de mayúsculas | the same | With the heights and the width, the first thing set in a design; no reviewer looked for it elsewhere. |
|  | `group.proporciones.knob.ascender` | Ascendentes | Ascender | Ascendentes | ADN › Proporciones › Ascendentes | the same | With the heights and the width, the first thing set in a design; no reviewer looked for it elsewhere. |
|  | `group.proporciones.knob.descender` | Descendentes | Descender | Descendentes | ADN › Proporciones › Descendentes | the same | With the heights and the width, the first thing set in a design; no reviewer looked for it elsewhere. [hint: Descender: negative; a lower number reaches further down / Descendentes: en negativo; con un número menor bajan más] |
|  | `group.proporciones.knob.width` | Ancho | Width | Ancho | ADN › Proporciones › Ancho | the same | With the heights and the width, the first thing set in a design; no reviewer looked for it elsewhere. |
| **R** | `group.color` | Color | Thickness & contrast | Grosor y contraste | ADN › Color | the same | Second group, after the heights, as in the craft; ruling 6. |
| **R** | `group.color.knob.weight` | Peso (asta) | Stem thickness | Grosor del asta | ADN › Color › Peso (asta) | the same | With the other parameters that say how thick the strokes are. |
|  | `group.color.knob.contrast` | Contraste | Contrast | Contraste | ADN › Color › Contraste | the same | With the other parameters that say how thick the strokes are. |
| **R** | `group.color.knob.stress` | Eje de modulación | Stress angle | Ángulo de modulación | ADN › Color › Eje de modulación | the same | With the other parameters that say how thick the strokes are. [hint: 0 = vertical; negative = the oblique stress of a broad-nib pen / 0 = vertical; negativo = oblicuo, como con pluma ancha] |
| **R M** | `group.color.knob.taper` | Látigo | Whip length | Largo de los látigos | ADN › Color › Látigo | Parameters › Ornament | It adds an ornament and does not set the thickness of the strokes (P065). |
| **R** | `group.color.knob.swell` | Nudo | Swollen joins | Uniones hinchadas | ADN › Color › Nudo | the same | It changes how thick a stroke is where it joins, so it stays with thickness (P065). [hint: How much joins swell and waists narrow, like bone / Cuánto se hinchan las uniones y se estrechan las cinturas, como en un hueso] |
| **R M** | `group.color.knob.engrave` | Grabado | Engraved lines | Líneas grabadas | ADN › Color › Grabado | Parameters › Ornament | It adds lines, an ornament, and does not set the thickness of the strokes (P065). |
|  | `group.forma` | Forma | Shape | Forma | ADN › Forma | the same | Third group, now without the optical corrections (P046, P048). |
|  | `group.forma.knob.squareness` | Cuadratura | Squareness | Cuadratura | ADN › Forma › Cuadratura | the same | With the parameters that say how the letters are built. [hint: From round to squarish / De redonda a cuadrada] |
|  | `group.forma.knob.aperture` | Apertura | Aperture | Apertura | ADN › Forma › Apertura | the same | With the parameters that say how the letters are built. |
| **R M** | `group.forma.knob.overshoot` | Overshoot | Overshoot | Rebasamiento | ADN › Forma › Overshoot | Parameters › Optical corrections | It is an optical correction, and gets a group with the other two; Shape is about how letters are built (P046). [hint: How far round letters go past the flat ones, so that they look the same height / Cuánto sobresalen las redondas para que parezcan igual de altas (overshoot)] |
| **R M** | `group.forma.knob.joinThin` | Adelgazamiento en uniones | Join thickness | Grosor en las uniones | ADN › Forma › Adelgazamiento en uniones | Parameters › Optical corrections | An optical correction: it keeps the joins from looking dark (P046). [hint: 1 = no thinning; lower = lighter joins / 1 = sin adelgazar; menos = unión más clara] |
| **M** | `group.forma.knob.roundComp` | Compensación de curvas | Curve compensation | Compensación de curvas | ADN › Forma › Compensación de curvas | Parameters › Optical corrections | An optical correction: curves are drawn thicker so that they look alike (P046). [hint: How much thicker curves are than straight stems / Cuánto más gruesas son las curvas que las astas rectas] |
|  | `group.forma.knob.construction` | Construcción | Construction | Construcción | ADN › Forma › Construcción | the same | With the parameters that say how the letters are built. |
| **R** | `group.forma.knob.fracture` | Fractura | Broken curves | Curvas quebradas | ADN › Forma › Fractura | the same | With the parameters that say how the letters are built. |
|  | `group.forma.knob.grow` | Crecimiento | Growth | Crecimiento | ADN › Forma › Crecimiento | the same | With the parameters that say how the letters are built. |
| **R** | `group.forma.knob.chaos` | Caos | Irregularity | Irregularidad | ADN › Forma › Caos | the same | With the parameters that say how the letters are built. [hint: How far angles, lengths and curves stray from order / Cuánto se apartan de la regla los ángulos, los largos y las curvas] |
| **R** | `group.remates` | Remates | Serifs & terminals | Serifas y terminales | ADN › Remates | the same | Fourth group, with only what its name says once the rest has left (P029, P030). |
|  | `group.remates.knob.terminal` | Terminal: Plano / Redondo | Terminal: Flat, Round | Terminal: Plano, Redondo | ADN › Remates › Terminal | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
|  | `group.remates.knob.terminalCut` | Corte de terminal | Terminal cut | Corte de terminal | ADN › Remates › Corte de terminal | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
| **R** | `group.remates.knob.serif` | Serifas: Sin serifa / Slab / Romana | Serifs: None, Slab, Bracketed | Serifas: Sin serifa, Egipcia, Con curva | ADN › Remates › Serifas | the same | First of the group, because it decides which of the others act; ruling 9. [hint: Bracketed: a curve joins the serif to the stem. Its size is set below; at 0 there is no curve, as in a Didone. / Con curva: una curva (apófige) une la serifa al asta. Su tamaño se ajusta debajo; a 0 no hay curva, como en una didona.] |
| **R** | `group.remates.knob.serifLength` | Largo de serifa | Serif length | Largo de la serifa | ADN › Remates › Largo de serifa | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
| **R** | `group.remates.knob.serifWeight` | Grosor de serifa | Serif thickness | Grosor de la serifa | ADN › Remates › Grosor de serifa | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
| **R** | `group.remates.knob.serifBracket` | Unión de serifa | Serif bracket | Curva de la serifa | ADN › Remates › Unión de serifa | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
| **R** | `group.remates.knob.serifTip` | Punta de serifa | Serif tip thickness | Grosor de la punta de la serifa | ADN › Remates › Punta de serifa | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. |
| **R** | `group.remates.knob.ball` | Gota | Terminal shape | Forma del terminal | ADN › Remates › Gota | the same | With what decides how a stroke ends; it acts only with some of the serifs or terminals, and its hint says which. [hint: Terminal shape: 0 = pen cut, 0.5 = teardrop, 1 = ball / Forma del terminal: 0 = corte de pluma, 0,5 = lágrima, 1 = bola] |
| **R M** | `group.remates.knob.cutWidth` | Corte fino | Cut width | Ancho del corte | ADN › Remates › Corte fino | Parameters › Shape | It says how the letters are cut, not how a stroke ends (P030). |
| **M** | `group.remates.knob.stencil` | Esténcil | Stencil | Esténcil | ADN › Remates › Esténcil | Parameters › Shape | It says how the letters are cut, not how a stroke ends (P030). |
| **R M** | `group.remates.knob.branch` | Ramas | Branch length | Largo de las ramas | ADN › Remates › Ramas | Parameters › Ornament | An ornament and not the end of a stroke; it gets a group with the others (P030). |
| **R M** | `group.remates.knob.web` | Nido | Web density | Densidad de la telaraña | ADN › Remates › Nido | Parameters › Ornament | An ornament and not the end of a stroke; beside its style (P030, P067). |
| **R M** | `group.remates.knob.webs` | Telarañas | Web style: By counter, Classic | Tipo de telaraña: Según la contraforma, Clásica | ADN › Remates › Telarañas | Parameters › Ornament | An ornament; beside the density it goes with (P030, P067). |
| **M** | `group.remates.knob.drip` | Goteo | Drips | Goteo | ADN › Remates › Goteo | Parameters › Ornament | An ornament and not the end of a stroke (P030). |
| **R M** | `group.remates.knob.hook` | Garra | Hook curl | Curva del gancho | ADN › Remates › Garra | Parameters › Ornament | An ornament and not the end of a stroke (P030, P066). |
| – | `group.ritmo` | Ritmo | (removed) | (removed) | ADN › Ritmo | (removed) | Its two parameters have places of their own: slant changes the letters, overall spacing is spacing (P031, P032, P091). |
| **M** | `group.ritmo.knob.slant` | Inclinación | Slant | Inclinación | ADN › Ritmo › Inclinación | Parameters › Shape | It changes the letters and not their spacing; the only other parameter of its group goes too (P031). |
| **R M** | `group.ritmo.knob.spacing` | Espaciado | Overall spacing | Espaciado general | ADN › Ritmo › Espaciado | Spacing & kerning › Side panel | It is spacing, and there it stands beside the sidebearings and the pairs (P091). [hint: Multiplies every sidebearing; 1 = as they are / Multiplica todos los espacios laterales; 1 = como están] |
| **R** | `panel.dna.footer` | Restablecer vuelve al valor guardado. La franja rayada es zona experimental. | The arrow goes back to the value it had when you opened the typeface. The striped area is experimental. | La flecha vuelve al valor que tenía al abrir la tipografía. La zona rayada es experimental. | ADN › Restablecer vuelve al valor guardado. La franja rayada es zona experimental. | the same | At the foot of the rows it explains. |

## Skin

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `group.piel` | Piel | Skin | Piel | ADN › Piel | the same | In the Parameters panel, last: it goes over everything above it; its line is always in view (ruling 7). [line: an effect over every letter; your drawing does not change / un efecto sobre todas las letras; tu dibujo no cambia] |
| **R** | `group.piel.card` | Sin piel / Facetas / Cortes / Eco / Espinas / Hueso | No skin; Facets; Slices; Echo; Spikes; Bone | Sin piel; Facetas; Tajos; Eco; Espinas; Hueso | ADN › Piel › Sin piel / Facetas / Cortes / Eco / Espinas / Hueso | the same | In its group, with a sample of each. |
| **R** | `group.piel.apply` | Poner {piel} | Apply {skin}; Replace {oldSkin} with {skin} | Aplicar {skin}; Reemplazar {oldSkin} por {skin} | ADN › Piel › Poner {piel} | the same | Under the samples: choosing only shows, this button applies (P116). |
| **R** | `group.piel.reroll` | Otra versión | Shuffle the skin | Cambiar la piel al azar | ADN › Piel › Otra versión | the same | Beside the settings of the skin; its hint: keeps your settings (ruling 11). [hint: keeps your settings / conserva los ajustes] |
|  | `group.piel.off` | Quitar la piel | Remove skin | Quitar la piel | ADN › Piel › Quitar la piel | the same | In its group, beside the skin that is on. |
| **R** | `group.piel.espinas.densidad` | Densidad | Spike density | Densidad de las púas | ADN › Piel › Densidad | the same | With the other settings of the skin Spikes, in view only while it is on. |
| **R** | `group.piel.espinas.largo` | Largo | Spike length | Largo de las púas | ADN › Piel › Largo | the same | With the other settings of the skin Spikes, in view only while it is on. |
| **R** | `group.piel.espinas.gancho` | Gancho | Spike curl | Curva de las púas | ADN › Piel › Gancho | the same | With the other settings of the skin Spikes, in view only while it is on. |
| **R** | `group.piel.espinas.garras` | Garras | Sharpened ends | Puntas afiladas | ADN › Piel › Garras | the same | With the other settings of the skin Spikes, in view only while it is on. [hint: How far stroke ends are drawn to a point / Cuánto se afilan los extremos de los trazos] |
| **R** | `group.piel.espinas.azar` | Azar | Irregularity | Irregularidad | ADN › Piel › Azar | the same | With the other settings of the skin Spikes, in view only while it is on. |
| **R** | `group.piel.cortes.cortes` | Cortes | Number of slices | Número de tajos | ADN › Piel › Cortes | the same | With the other settings of the skin Slices, in view only while it is on. |
| **R** | `group.piel.cortes.angulo` | Ángulo | Slice angle | Ángulo de los tajos | ADN › Piel › Ángulo | the same | With the other settings of the skin Slices, in view only while it is on. |
| **R** | `group.piel.cortes.hueco` | Hueco | Gap | Separación | ADN › Piel › Hueco | the same | With the other settings of the skin Slices, in view only while it is on. |
| **R** | `group.piel.cortes.desliz` | Desliz | Offset | Desplazamiento | ADN › Piel › Desliz | the same | With the other settings of the skin Slices, in view only while it is on. [hint: How far every other slice shifts / Cuánto se desplaza una rebanada de cada dos] |
| **R** | `group.piel.cortes.azar` | Azar | Irregularity | Irregularidad | ADN › Piel › Azar | the same | With the other settings of the skin Slices, in view only while it is on. |
| **R** | `group.piel.facetas.filo` | Filo | Facet shape | Forma de las facetas | ADN › Piel › Filo | the same | With the other settings of the skin Facets, in view only while it is on. [hint: Low = one diamond cut; 0.75 = octagon; high = nearly square / Bajo = un solo corte de diamante; 0,75 = octógono; alto = casi cuadrada] |
|  | `group.piel.facetas.bisel` | Bisel | Bevel | Bisel | ADN › Piel › Bisel | the same | With the other settings of the skin Facets, in view only while it is on. |
| **R** | `group.piel.facetas.pulso` | Pulso | Hand-cut | Corte a mano | ADN › Piel › Pulso | the same | With the other settings of the skin Facets, in view only while it is on. [hint: 0 = exact template; 1 = cut by hand, each different / 0 = plantilla exacta; 1 = cortado a mano, cada uno distinto] |
|  | `group.piel.eco.anillos` | Anillos | Rings | Anillos | ADN › Piel › Anillos | the same | With the other settings of the skin Echo, in view only while it is on. |
| **R** | `group.piel.eco.aire` | Aire | Ring spacing | Espacio entre anillos | ADN › Piel › Aire | the same | With the other settings of the skin Echo, in view only while it is on. |
| **R** | `group.piel.eco.grosor` | Grosor | Ring thickness | Grosor del anillo | ADN › Piel › Grosor | the same | With the other settings of the skin Echo, in view only while it is on. |
| **R** | `group.piel.eco.caida` | Caída | Ring evenness | Igualdad de los anillos | ADN › Piel › Caída | the same | With the other settings of the skin Echo, in view only while it is on. [hint: 1 = all alike; lower = each ring thinner / 1 = todos iguales; menos = cada anillo más fino] |
|  | `group.piel.eco.surco` | Surco | Inline | Surco | ADN › Piel › Surco | the same | With the other settings of the skin Echo, in view only while it is on. [hint: White line inside the stem, as a share of its thickness / Línea blanca dentro del asta, en proporción a su grosor] |
|  | `group.piel.hueso.calado` | Calado | Hollowness | Calado | ADN › Piel › Calado | the same | With the other settings of the skin Bone, in view only while it is on. |
|  | `group.piel.hueso.cuernos` | Cuernos | Horns | Cuernos | ADN › Piel › Cuernos | the same | With the other settings of the skin Bone, in view only while it is on. |
|  | `group.piel.hueso.agujas` | Agujas | Needles | Agujas | ADN › Piel › Agujas | the same | With the other settings of the skin Bone, in view only while it is on. |
| **R** | `group.piel.hueso.gancho` | Gancho | Horn curve | Curva del cuerno | ADN › Piel › Gancho | the same | With the other settings of the skin Bone, in view only while it is on. |
|  | `group.piel.hueso.barbas` | Barbas | Barbs | Barbas | ADN › Piel › Barbas | the same | With the other settings of the skin Bone, in view only while it is on. |
| **R** | `group.piel.hueso.azar` | Azar | Irregularity | Irregularidad | ADN › Piel › Azar | the same | With the other settings of the skin Bone, in view only while it is on. |

## The selected glyph

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `group.glyph` | Glifo {n} | Glyph {glyph} | Glifo {glyph} | ADN › Glifo {n} | the same | Under the parameters of the whole typeface: first what all letters share, then what this one changes (P083). |
|  | `group.glyph.coords` | X / Y | X; Y | X; Y | ADN › Glifo {n} › X / Y | the same | In the group of the letter being drawn; exact numbers for what is dragged on the canvas. |
| **R** | `group.glyph.advance` | Avance | Advance width | Ancho de avance | ADN › Glifo {n} › Avance | the same | In the group of the letter, first of its measures (P062). |
|  | `group.glyph.left` | Izq. | Left | Izq. | ADN › Glifo {n} › Izq. | the same | At the left of the pair, as the side it changes (P082). |
|  | `group.glyph.right` | Der. | Right | Der. | ADN › Glifo {n} › Der. | the same | At the right of the pair (P082). |
| **R** | `group.glyph.notes` | Para revisar | Drawing notices | Avisos del dibujo | ADN › Glifo {n} › Para revisar | the same | In the group of the letter it speaks of (P086). |
| **R** | `group.glyph.lsb` | Margen izquierdo Δ | Left sidebearing, adjustment | Espacio lateral izquierdo, ajuste | ADN › Glifo {n} › Margen izquierdo Δ | the same | With the other adjustments of the letter; the value and what is added to it stand together (P082). |
| **R** | `group.glyph.rsb` | Margen derecho Δ | Right sidebearing, adjustment | Espacio lateral derecho, ajuste | ADN › Glifo {n} › Margen derecho Δ | the same | With the other adjustments of the letter (P082). |
| **R** | `group.glyph.delta` | {perilla} Δ | Adjustment of {parameter} | Ajuste de {parameter} | ADN › Glifo {n} › {perilla} Δ | the same | In the group of the letter: here one sees all that this letter changes. |
| **R M** | `group.glyph.addparam` | Añadir ajuste de parámetro… | Adjust in “{glyph}” only | Ajustar solo en «{glyph}» | ADN › Glifo {n} › Añadir ajuste de parámetro… | Parameters › row of each parameter | The parameter is in front of whoever wants to change it for one letter; a list of names in another group makes them look for it twice (P085). |
| **R** | `group.glyph.nodes` | Restablecer nodos | Reset {count} moved points | Devolver {count} nodos a su sitio | ADN › Glifo {n} › Restablecer nodos | the same | In the group of the letter, beside what it undoes (P080). |
| **R** | `group.glyph.note` | Nota para este glifo (la leen también los agentes) | Note on “{glyph}” (agents read it too) | Nota sobre «{glyph}» (la leen también los agentes) | ADN › Glifo {n} › Nota para este glifo (la leen también los agentes) | the same | In the group of the letter it speaks of. |
| **R** | `group.glyph.clear` | Quitar todos los ajustes de {n} | Remove all adjustments of “{glyph}”; Remove the parameter adjustments of “{glyph}” | Quitar todos los ajustes de «{glyph}»; Quitar los ajustes de parámetros de «{glyph}» | ADN › Glifo {n} › Quitar todos los ajustes de {n} | the same | Last in its group, after everything it removes (P084). |

## Kerning and font info

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **M** | `group.kerning` | Kerning | Kerning | Kerning | ADN › Kerning | Spacing & kerning › Side panel | Pairs are made in that mode and three reviewers looked for this there; it is not a parameter (P050). [hint: The gap between two given letters / El espacio entre dos letras concretas] |
| **R M** | `group.kerning.auto` | Automático por clases: Sí / No | Automatic kerning: On, Off | Kerning automático: Sí, No | ADN › Kerning › Automático por clases: Sí / No | Spacing & kerning › Side panel › Kerning | With the pairs it completes; ruling 8. [hint: Similar letters share a value, by kerning class; it changes the exported font / Las letras parecidas comparten valor, por clases de kerning; cambia la fuente exportada] |
| **R M** | `group.kerning.strength` | Fuerza | Strength of automatic kerning | Fuerza del kerning automático | ADN › Kerning › Fuerza | Spacing & kerning › Side panel › Kerning | Under the switch it depends on. |
| **R M** | `group.kerning.clear` | Borrar {N} pares manuales | Remove {count} manual pairs | Quitar {count} pares manuales | ADN › Kerning › Borrar {N} pares manuales | Spacing & kerning › Side panel › Kerning | Beside the list of pairs: nobody should remove what cannot be seen (P050, P093). |
| **R M** | `group.meta` | Familia y metadatos | Font info | Información de la fuente | ADN › Familia y metadatos | Typeface menu | Neither a parameter nor part of the export: a place of its own from the typeface menu, as in other editors (P051). |
| **R M** | `group.meta.intent` | Para qué es: Texto / Titulares / Experimental | Intended use: Text, Display, Experimental | Uso previsto: Texto, Titulares, Experimental | ADN › Familia y metadatos › Para qué es: Texto / Titulares / Experimental | Typeface menu › Font info | Beside the brief, and asked for when a typeface is created; Export shows it with a link (P054). |
| **R M** | `group.meta.family` | Familia | Family name | Nombre de la familia | ADN › Familia y metadatos › Familia | Typeface menu › Font info | With the rest of what the file says about itself. |
| **R M** | `group.meta.designer` | Diseño | Designer | Autoría | ADN › Familia y metadatos › Diseño | Typeface menu › Font info | With the rest of what the file says about itself (P055). |
| **R M** | `group.meta.vendor` | Vendor ID | Vendor ID | Código de la fundición (Vendor ID) | ADN › Familia y metadatos › Vendor ID | Typeface menu › Font info | With the rest of what the file says about itself (P039). |
| **M** | `group.meta.version` | Versión | Version | Versión | ADN › Familia y metadatos › Versión | Typeface menu › Font info | With the rest of what the file says about itself; the only thing called version (P040). |
| **M** | `group.meta.license` | Licencia | License | Licencia | ADN › Familia y metadatos › Licencia | Typeface menu › Font info | With the rest of what the file says about itself. |
| **R M** | `group.meta.licenseUrl` | URL de licencia | License URL | URL de la licencia | ADN › Familia y metadatos › URL de licencia | Typeface menu › Font info | Under the license. |
| **M** | `group.meta.description` | Descripción | Description | Descripción | ADN › Familia y metadatos › Descripción | Typeface menu › Font info | With the rest of what the file says about itself. |

## Tester

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.tester` | Tester | Tester | Pruebas | Tester | the same | First tab: seeing text is what one does most; ruling 4. |
| **R** | `mode.tester.section` | Sección del tester | Sheet | Hoja | Tester › Sección del tester | the same | Over the sample it changes (P103). |
|  | `mode.tester.section.text` | Texto | Text | Texto | Tester › Sección del tester › Texto | the same | One of the sheets, with the others. |
|  | `mode.tester.section.waterfall` | Cascada | Waterfall | Cascada | Tester › Sección del tester › Cascada | the same | One of the sheets, with the others. |
|  | `mode.tester.section.paragraphs` | Párrafos | Paragraphs | Párrafos | Tester › Sección del tester › Párrafos | the same | One of the sheets, with the others. |
|  | `mode.tester.section.ui` | Interfaz | Interface | Interfaz | Tester › Sección del tester › Interfaz | the same | One of the sheets, with the others. |
|  | `mode.tester.section.spacing` | Espaciado | Spacing | Espaciado | Tester › Sección del tester › Espaciado | the same | One of the sheets, with the others. |
| **R** | `mode.tester.render` | Render | Font shown | Fuente que ves | Tester › Render | the same | In the bar of the sample, since only here one can choose (P103). |
| **R** | `mode.tester.render.auto` | Auto | Automatic | Automática | Tester › Render › Auto | the same | One of the three answers to which font is shown, with the others. |
| **R** | `mode.tester.render.engine` | Motor | Live preview | Vista en vivo | Tester › Render › Motor | the same | One of the three answers to which font is shown, with the others. |
| **R** | `mode.tester.render.font` | Fuente real | Compiled font | Fuente compilada | Tester › Render › Fuente real | the same | One of the three answers to which font is shown, with the others. |
| – | `mode.tester.renderstate` | Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor | Some letters come from another font: {letters, list, quoted} | Algunas letras son de otra fuente: {letters, list, quoted} | Tester › Mostrando fuente real / Mostrando motor / Fuente real (con sustituciones) / Motor (la fuente real no cubre esta sección) / A/B con motor | (merged in) Tester › Font shown | One indicator instead of two that say the same: the switch says which font is shown, and this warns when it is not the whole truth (P104). |
| **R** | `mode.tester.compare` | A/B | A/B with the snapshot | A/B con la instantánea | Tester › A/B | the same | In the bar of the sample: comparing needs the text (P105). |
| **R** | `mode.tester.recover` | Recuperar | Go back to the snapshot | Volver a la instantánea | Tester › Recuperar | the same | Beside the snapshot it uses (P106). |
| **R** | `mode.tester.snapshot` | Instantánea | Take snapshot | Hacer una instantánea | Tester › Instantánea | the same | Beside the comparison it serves; from any other mode, the palette offers it (P105). [hint: Kept in this browser, the last 20 / Se guarda en este navegador, las 20 últimas] |
| **R** | `mode.tester.text` | Escribe para probar… (/nombre inserta un glifo) | Sample text | Texto de muestra | Tester › Escribe para probar… (/nombre inserta un glifo) | the same | At the head of the mode, over what it writes (P110). |
| **R** | `mode.tester.presets` | Textos… | Sample texts… | Textos de muestra… | Tester › Textos… | the same | Beside the field it fills. |
|  | `mode.tester.size` | Tamaño | Size | Tamaño | Tester › Tamaño | the same | In the bar of the sample: it changes only how the sample is seen. |
|  | `mode.tester.leading` | Interlínea | Line height | Interlínea | Tester › Interlínea | the same | In the bar of the sample: it changes only how the sample is seen. |
| **R** | `mode.tester.weight` | Peso | {axis} | {axis} | Tester › Peso | the same | A second place for the same position: moving weight beside the text is the commonest test (P017). |
|  | `mode.tester.tracking` | Tracking | Tracking | Tracking | Tester › Tracking | the same | In the bar of the sample: it changes only how the sample is seen. |
| **R** | `mode.tester.missing` | Faltantes | Show characters without a drawing | Mostrar los caracteres sin dibujar | Tester › Faltantes | the same | In the bar of the sample: it changes only how the sample is seen. |
| **R** | `mode.tester.lang` | Español / English / Multilingüe | Sample language: Spanish, English, Multilingual | Idioma de la muestra: Español, Inglés, Multilingüe | Tester › Español / English / Multilingüe | the same | Only on the sheet of paragraphs, the one that has languages. |
| **R** | `mode.tester.adhesion` | Nueva tirada | Other words | Otras palabras | Tester › Nueva tirada | the same | Only on the sheet made with the drawn letters (P111). |

## Glyphs

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `mode.glyphs` | Glifos | Glyphs | Glifos | Glifos | the same | Second tab, beside the glyph editor that opens from it; ruling 3. |
| **R** | `mode.glyphs.count` | 307 glifos en el juego de caracteres | {count} glyphs | {count} glifos | Glifos › 307 glifos en el juego de caracteres | the same | At the head of the grid it counts. |
| **R** | `mode.glyphs.complete` | Completar alfabeto… | Complete the alphabet… | Completar el alfabeto… | Glifos › Completar alfabeto… | the same | Where one sees what is missing (P178). |
|  | `mode.glyphs.add` | Añadir glifo… | Add glyph… | Añadir glifo… | Glifos › Añadir glifo… | the same | The same act as in the glyph list, for whoever is looking at the grid (P096). |
|  | `mode.glyphs.keep` | Conservar «{x}» | Keep “{glyph}” | Conservar «{glyph}» | Glifos › Conservar «{x}» | the same | In the bar of the chosen letter. |
|  | `mode.glyphs.drop` | Dejar «{x}» sin dibujar | Leave “{glyph}” undrawn | Dejar «{glyph}» sin dibujar | Glifos › Dejar «{x}» sin dibujar | the same | In the bar of the chosen letter. [hint: Not in the font until you draw it / No está en la fuente hasta que la dibujes] |
|  | `mode.glyphs.remove` | Quitar «{x}» | Remove “{glyph}” | Quitar «{glyph}» | Glifos › Quitar «{x}» | the same | In the bar of the chosen letter; only for a glyph the designer added. |
| **R** | `mode.glyphs.readout` | {n} avance 574 · izq 67 · der 67 | {glyph} · advance width {advance} · left {left} · right {right} | {glyph} · ancho de avance {advance} · izq. {left} · der. {right} | Glifos › {n} avance 574 · izq 67 · der 67 | the same | In the bar of the chosen letter. |
| **R** | `mode.glyphs.margins` | Márgenes | Show sidebearings | Ver los espacios laterales | Glifos › Márgenes | the same | In the bar of the grid it changes. |
| **R** | `mode.glyphs.size` | Tamaño | Cell size | Tamaño de celda | Glifos › Tamaño | the same | In the bar of the grid it changes. |
| **R** | `mode.glyphs.keepall` | Conservar las que faltan | Keep the remaining placeholders | Conservar las provisionales que faltan | Glifos › Conservar las que faltan | the same | At the head of the category it completes. |
|  | `mode.glyphs.cells` | {glifo} {avance} | {glyph} {advance} | {glyph} {advance} | Glifos › {glifo} {avance} | the same | In its category, as in the glyph list. |

## Glyph editor

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.glyph` | Glifo | Glyph editor | Editor de glifo | Glifo | the same | Beside Glyphs, from which one comes; short form Editor (rulings 3 and P002). |
| **R** | `mode.glyph.grade` | Cuánto decides tú de esta letra | How this letter is made | Cómo está hecha esta letra | Glifo › Cuánto decides tú de esta letra | the same | Over the canvas, and now with its question in view (P073). |
| **R** | `mode.glyph.grade.perillas` | Perillas | Parametric | Paramétrica | Glifo › Cuánto decides tú de esta letra › Perillas | the same | One of the four steps of how the letter is made, in their order. |
| **R** | `mode.glyph.grade.retoque` | Retoque | Retouched | Retocada | Glifo › Cuánto decides tú de esta letra › Retoque | the same | One of the four steps of how the letter is made, in their order. |
| **R** | `mode.glyph.grade.trazo` | Trazo | Custom skeleton | Esqueleto propio | Glifo › Cuánto decides tú de esta letra › Trazo | the same | One of the four steps of how the letter is made, in their order. |
| **R** | `mode.glyph.grade.contorno` | Contorno | Custom outline | Contorno propio | Glifo › Cuánto decides tú de esta letra › Contorno | the same | One of the four steps of how the letter is made, in their order. |
| **R** | `mode.glyph.readout` | avance 574 · 67 \| 67 | advance width {advance} · {left} \| {right} | ancho de avance {advance} · {left} \| {right} | Glifo › avance 574 · 67 \| 67 | the same | Over the letter it measures. |
|  | `mode.glyph.prev` | [ | [ | [ | Glifo › [ | the same | At the side of the letter; the key is printed on the button (P089). |
|  | `mode.glyph.next` | ] | ] | ] | Glifo › ] | the same | At the side of the letter (P089). |
| **R** | `mode.glyph.base` | Toma su cuerpo de {a} | Base glyph: {glyph} | Glifo base: {glyph} | Glifo › Toma su cuerpo de {a} | the same | Over the canvas of the letter that depends on it. |
|  | `mode.glyph.paused` | Retoque en pausa | Retouch on hold | Retoque en pausa | Glifo › Retoque en pausa | the same | Over the canvas, where one would look for the retouch that is not seen. |
| **R** | `panel.note` | Avisos de «{x}» | Effects of the changes on “{glyph}” | Efecto de los cambios en «{glyph}» | Glifo › Avisos de «{x}» | the same | Beside the letter it speaks of (P076). |
|  | `panel.note.want` | Lo quiero así / Volver a avisar | Keep it this way; Notify me again | Lo quiero así; Volver a avisar | Glifo › Avisos de «{x}» › Lo quiero así / Volver a avisar | the same | In the notice it answers. |
|  | `panel.note.page` | Aviso anterior / Aviso siguiente | Previous notice; Next notice | Aviso anterior; Aviso siguiente | Glifo › Avisos de «{x}» › Aviso anterior / Aviso siguiente | the same | In the panel whose notices it turns. |
|  | `panel.note.goto` | Ir a «{x}» | Go to “{glyph}” | Ir a «{glyph}» | Glifo › Avisos de «{x}» › Ir a «{x}» | the same | In the notice that names the other letter. |
| **R** | `mode.glyph.tools` | Herramientas | Drawing tools | Herramientas de dibujo | Glifo › Herramientas | the same | At the side of the canvas, as in every editor (P077). |
| **R** | `mode.glyph.tool.mover` | Mover | Select | Selección | Glifo › Herramientas › Mover | the same | With the drawing tools, where every editor has it. |
|  | `mode.glyph.tool.pluma` | Pluma | Pen | Pluma | Glifo › Herramientas › Pluma | the same | With the drawing tools, where every editor has it. |
|  | `mode.glyph.tool.trazo` | Trazo | Stroke | Trazo | Glifo › Herramientas › Trazo | the same | With the drawing tools, where every editor has it. |
|  | `mode.glyph.tool.rect` | Rectángulo | Rectangle | Rectángulo | Glifo › Herramientas › Rectángulo | the same | With the drawing tools, where every editor has it. |
|  | `mode.glyph.tool.elipse` | Elipse | Ellipse | Elipse | Glifo › Herramientas › Elipse | the same | With the drawing tools, where every editor has it. |
| **R** | `mode.glyph.tool.boceto` | Boceto de fondo | Background image | Imagen de fondo | Glifo › Herramientas › Boceto de fondo | the same | Last of the tools: it puts something to draw over (P077). |
| **R** | `mode.glyph.sketch` | Boceto | Background image options | Opciones de la imagen de fondo | Glifo › Boceto | the same | Over the canvas, only while there is an image. |
|  | `mode.glyph.sketch.opacity` | Opacidad | Opacity | Opacidad | Glifo › Boceto › Opacidad | the same | With the image it changes, only while there is one. |
|  | `mode.glyph.sketch.remove` | Quitar | Remove | Quitar | Glifo › Boceto › Quitar | the same | With the image it changes, only while there is one. |
|  | `mode.glyph.sketch.done` | Listo | Done | Listo | Glifo › Boceto › Listo | the same | With the image it changes, only while there is one. |
| **R** | `mode.glyph.start` | Empezar {x} | Start drawing “{glyph}” | Empezar a dibujar «{glyph}» | Glifo › Empezar {x} | the same | On the empty canvas, which is what it answers (P087). |
| **R** | `mode.glyph.start.draw` | Dibujar | Draw the outline | Dibujar el contorno | Glifo › Empezar {x} › Dibujar | the same | On the empty canvas, with the other ways of starting. |
| **R** | `mode.glyph.start.strokes` | Con trazos | Draw the skeleton | Dibujar el esqueleto | Glifo › Empezar {x} › Con trazos | the same | On the empty canvas, with the other ways of starting. |
| **R** | `mode.glyph.start.keep` | Conservar la guía | Keep the placeholder | Conservar la provisional | Glifo › Empezar {x} › Conservar la guía | the same | On the empty canvas, with the other ways of starting. |
| **R** | `mode.glyph.points` | Puntos elegidos | Selected points | Nodos elegidos | Glifo › Puntos elegidos | the same | Beside the canvas, only while there are points selected (P087). |
|  | `mode.glyph.points.type` | Esquina / Suave | Corner; Smooth | Esquina; Suave | Glifo › Puntos elegidos › Esquina / Suave | the same | Beside the canvas, only while there are points selected. |
|  | `mode.glyph.points.segment` | Recta / Curva | Line; Curve | Recta; Curva | Glifo › Puntos elegidos › Recta / Curva | the same | Beside the canvas, only while there are points selected. |
| **R** | `mode.glyph.points.width` | Grosor × | Thickness ×{factor} | Grosor ×{factor} | Glifo › Puntos elegidos › Grosor × | the same | Beside the canvas, only while there are points selected. |
| **R** | `mode.glyph.points.end` | Automático / Plano / Redondo / Serifa / Serifa izquierda / Serifa derecha | Stroke end: Automatic, Flat, Round, Serif, Left serif, Right serif | Cómo acaba el trazo: Automático, Plano, Redondo, Serifa, Serifa izquierda, Serifa derecha | Glifo › Puntos elegidos › Automático / Plano / Redondo / Serifa / Serifa izquierda / Serifa derecha | the same | Beside the canvas, only while there are points selected. |
|  | `mode.glyph.points.fliph` | Voltear en horizontal | Flip horizontally | Voltear en horizontal | Glifo › Puntos elegidos › Voltear en horizontal | the same | Beside the canvas, only while there are points selected. |
|  | `mode.glyph.points.flipv` | Voltear en vertical | Flip vertically | Voltear en vertical | Glifo › Puntos elegidos › Voltear en vertical | the same | Beside the canvas, only while there are points selected. |
| **R** | `mode.glyph.points.reverse` | Invertir | Reverse direction | Invertir el sentido | Glifo › Puntos elegidos › Invertir | the same | Beside the other changes to the selected points (P088). [hint: Of the contour / Del contorno] |
|  | `mode.glyph.points.erase` | Borrar | Delete | Borrar | Glifo › Puntos elegidos › Borrar | the same | Beside the canvas, only while there are points selected. |
|  | `mode.glyph.canvas` | Lienzo de {n} | Canvas, “{glyph}” | Lienzo de «{glyph}» | Glifo › Lienzo de {n} | the same | The center of the mode (P087). |
| **R** | `mode.glyph.canvas.point` | [points, handles and nodes on the canvas, no visible name] | Point {number} of {total}, {kind} | Nodo {number} de {total}, {kind} | Glifo › Lienzo de {n} › [points, handles and nodes on the canvas, no visible name] | the same | On the letter: one drags what one sees. |
| **R** | `mode.glyph.canvas.margin` | [margin lines on the canvas, no visible name] | Left sidebearing; Right sidebearing | Espacio lateral izquierdo; Espacio lateral derecho | Glifo › Lienzo de {n} › [margin lines on the canvas, no visible name] | the same | On the canvas too: every editor lets one drag the side of a letter (P082). |
| **R** | `mode.glyph.canvas.metrics` | Ascendente / Mayúsculas / Altura x / Línea base / Descendente | Ascender; Cap height; x-height; Baseline; Descender | Ascendentes; Altura de mayúsculas; Altura de x; Línea base; Descendentes | Glifo › Lienzo de {n} › Ascendente / Mayúsculas / Altura x / Línea base / Descendente | the same | At the height of each line (P061). |
| **R** | `mode.glyph.hud` | [view bar, no visible name] | Letter view | Vista de la letra | Glifo › [view bar, no visible name] | the same | In a corner of the canvas it changes. |
|  | `mode.glyph.hud.out` | − | − | − | Glifo › [view bar, no visible name] › − | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
|  | `mode.glyph.hud.in` | + | + | + | Glifo › [view bar, no visible name] › + | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
|  | `mode.glyph.hud.fit` | Encajar | Fit | Encajar | Glifo › [view bar, no visible name] › Encajar | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
|  | `mode.glyph.hud.fill` | Relleno | Filled | Relleno | Glifo › [view bar, no visible name] › Relleno | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
|  | `mode.glyph.hud.bones` | Esqueleto | Skeleton | Esqueleto | Glifo › [view bar, no visible name] › Esqueleto | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
| **R** | `mode.glyph.hud.guide` | Guía | Show parametric letter | Ver la letra paramétrica | Glifo › [view bar, no visible name] › Guía | the same | With the other things drawn behind the letter (P075). |
| **R** | `mode.glyph.hud.weights` | Otros pesos | Other masters | Otros másteres | Glifo › [view bar, no visible name] › Otros pesos | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. |
|  | `mode.glyph.hud.skin` | Piel | Skin | Piel | Glifo › [view bar, no visible name] › Piel | the same | In the corner of the canvas with the other choices of what is seen; none of them changes the letter. [line: an effect over every letter; your drawing does not change / un efecto sobre todas las letras; tu dibujo no cambia] |
| **R** | `mode.glyph.hud.nodes` | {N} nodos | Reset {count} moved points | Devolver {count} nodos a su sitio | Glifo › [view bar, no visible name] › {N} nodos | the same | Beside the skeleton whose points it resets (P080). |
| **R** | `mode.glyph.strip` | {Light} {Regular} {Bold} | {master} | {master} | Glifo › {Light} {Regular} {Bold} | the same | Under the letter: the same one in every master, to compare (P090). |

## Spacing & kerning

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.rhythm` | Ritmo | Spacing & kerning | Espaciado y kerning | Ritmo | the same | After the glyph editor: one spaces what is drawn (P001). |
| **R** | `mode.rhythm.text` | Texto (/nombre inserta un glifo) | Spacing text | Texto de espaciado | Ritmo › Texto (/nombre inserta un glifo) | the same | At the head of the mode, over what it writes. |
| **R** | `mode.rhythm.context` | Contexto de {n} | Text around “{glyph}” | Texto alrededor de «{glyph}» | Ritmo › Contexto de {n} | the same | Beside the field it fills. |
| **R** | `mode.rhythm.size` | Tamaño | Text size | Tamaño del texto | Ritmo › Tamaño | the same | In the bar of the mode: it changes only how the text is seen. |
| **R** | `mode.rhythm.canvas` | Espaciado y kerning. Tab cambia de objetivo, flechas ajustan. | Spacing & kerning. Tab goes to the next target; the arrow keys adjust. | Espaciado y kerning. Tab pasa al siguiente; las flechas ajustan. | Ritmo › Espaciado y kerning. Tab cambia de objetivo, flechas ajustan. | the same | The center of the mode. |
| **R** | `mode.rhythm.band` | [margin bands of each letter, no visible name] | Left sidebearing of “{glyph}”, {value}; Right sidebearing of “{glyph}”, {value} | Espacio lateral izquierdo de «{glyph}», {value}; Espacio lateral derecho de «{glyph}», {value} | Ritmo › [margin bands of each letter, no visible name] | the same | On the letter whose side it moves (P094). |
| **R** | `mode.rhythm.kern` | [kerning handle under each pair: a number or a dot, no visible name] | Kerning of “{first}” and “{second}”, {value} | Kerning de «{first}» y «{second}», {value} | Ritmo › [kerning handle under each pair: a number or a dot, no visible name] | the same | Under the pair it moves; the list of pairs stands at the side (P093, P094). |
| **R** | `mode.rhythm.readout` | {n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters. | “{glyph}”: left sidebearing {value} · adjustment {adjustment}, in every master | «{glyph}»: espacio lateral izquierdo {value} · ajuste {adjustment}, en todos los másteres | Ritmo › {n}: margen izquierdo Δ 0 sobre el espaciado paramétrico. Afecta a todos los masters. | the same | Under the line, where one looks while dragging. |
| **R** | `mode.rhythm.controls` | HOHOH / nonon | Control lines: HOHOH; nonon | Líneas de control: HOHOH; nonon | Ritmo › HOHOH / nonon | the same | Under the text: they follow each change. |

## Explore and Breeding

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.variations` | Variaciones | Explore | Explorar | Variaciones | the same | After the tools for one letter: it changes the whole typeface (P006). |
| **R** | `mode.variations.reroll` | Nueva tirada | Another set at random | Otra camada al azar | Variaciones › Nueva tirada | the same | Over the grid it changes (P115). |
| **R** | `mode.variations.amount` | Variación | Amount of change | Cuánto cambian | Variaciones › Variación | the same | Over the grid it governs (P119). |
| **R** | `mode.variations.groups` | Proporciones / Color / Forma / Remates / Ritmo | What may change: Proportions, Thickness & contrast, Shape, Optical corrections, Serifs & terminals, Ornament, Overall spacing | Lo que puede cambiar: Proporciones, Grosor y contraste, Forma, Correcciones ópticas, Serifas y terminales, Ornamento, Espaciado general | Variaciones › Proporciones / Color / Forma / Remates / Ritmo | the same | Over the grid it governs, with the names of the groups of the panel (P117). [optionAccessibleName: {group} may change / {group} puede cambiar] |
|  | `mode.variations.text` | Texto de muestra | Sample text | Texto de muestra | Variaciones › Texto de muestra | the same | Over the grid whose samples it writes (P110). |
| **R** | `mode.variations.seed` | semilla {N} · cruce | Seed {seed} | Semilla {seed} | Variaciones › semilla {N} · cruce | the same | Beside the button that changes it. |
|  | `mode.variations.criadero` | Criadero | Breeding | Criadero | Variaciones › Criadero | the same | In the bar of Explore, the mode it continues; ruling 10. [subtitle: variants from the ones you pick / variantes a partir de las que eliges] |
|  | `mode.variations.apply` | Aplicar | Apply | Aplicar | Variaciones › Aplicar | the same | In the bar, for the variant chosen (P116). |
| **R** | `mode.variations.interp` | Interpolar | Blend | Mezclar | Variaciones › Interpolar | the same | In the bar, for the two variants chosen (P120). |
|  | `mode.variations.cross` | Cruzar | Cross | Cruzar | Variaciones › Cruzar | the same | Beside Blend: the other thing to do with two. |
|  | `mode.variations.tile` | Diseño actual / {perillas que cambian} | Current design; {changes} | Diseño actual; {changes} | Variaciones › Diseño actual / {perillas que cambian} | the same | In the grid; the current design first, to compare. |
|  | `panel.criadero` | Criadero | Breeding | Criadero | Criadero | the same | In the place of the canvas, because it needs all of it; ruling 10. [subtitle: variants from the ones you pick / variantes a partir de las que eliges] |
|  | `panel.criadero.exit` | Salir | Exit | Salir | Criadero › Salir | the same | At the head of the view. |
| **R** | `panel.criadero.gens` | G0 › G1… | G{number} | G{number} | Criadero › G0 › G1… | the same | At the head: the way back. |
| **R** | `panel.criadero.back` | Atrás | Previous generation | Generación anterior | Criadero › Atrás | the same | Beside the generations (P114). |
| **R** | `panel.criadero.level` | Variación: Menos / Media / Más | Amount of change: Less, Medium, More | Cuánto cambian: Poco, Medio, Mucho | Criadero › Variación: Menos / Media / Más | the same | Over the grid it governs (P119). |
| **R** | `panel.criadero.locks` | Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras} | What stays fixed: {groups}, {letters} | Lo que se queda fijo: {groups}, {letters} | Criadero › Fijar: Proporciones, Color, Forma, Remates, Ritmo, {letras} | the same | Over the grid it governs (P117). [optionAccessibleName: Keep {group} fixed / Dejar fijo: {group}] |
| **R** | `panel.criadero.reroll` | Nueva tirada | Another set at random | Otra camada al azar | Criadero › Nueva tirada | the same | Over the grid, as in Explore (P115). |
| **R** | `panel.criadero.text` | Texto de muestra del Criadero | Sample text | Texto de muestra | Criadero › Texto de muestra del Criadero | the same | Over the grid whose samples it writes (P110). |
| **R** | `panel.criadero.breed` | Nueva camada ↵ | New set from your picks | Nueva camada con tus elegidas | Criadero › Nueva camada ↵ | the same | The main act of the view, beside what is picked (P114). |
|  | `panel.criadero.apply` | Aplicar | Apply | Aplicar | Criadero › Aplicar | the same | At the foot, for the variant chosen (P116). |
| **R** | `panel.criadero.propose` | Proponer | Create a proposal | Crear una propuesta | Criadero › Proponer | the same | Beside Apply: the other way to keep a variant (P123). [line: Nothing changes until you accept it. / Nada cambia hasta que la aceptes.] |
| **R** | `panel.criadero.tile` | Actual 1 / Cría {n} | Current; Variant {number} | Actual; Variante {number} | Criadero › Actual 1 / Cría {n} | the same | In the grid, with the current one first. |
| **R** | `panel.criadero.zoom` | Ampliar la {n} junto a su padre | Enlarge variant {number} beside its parent | Ampliar la variante {number} junto a su padre | Criadero › Ampliar la {n} junto a su padre | the same | On the variant it enlarges. |
| **R** | `dialog.criadero.compare` | Cría #{n} junto a su padre | Variant {number} beside its parent | Variante {number} junto a su padre | Criadero › Cría #{n} junto a su padre | the same | Over the grid from which it was opened (P124). |
| **R** | `dialog.criadero.compare.view` | Las dos / Alternar | Side by side; One in place of the other | Las dos juntas; Una en el sitio de la otra | Criadero › Cría #{n} junto a su padre › Las dos / Alternar | the same | In the comparison it governs. |
| **R** | `dialog.criadero.compare.flip` | Viendo: {…} A | Showing: {what} | Viendo: {what} | Criadero › Cría #{n} junto a su padre › Viendo: {…} A | the same | In the comparison it governs. |
|  | `dialog.criadero.compare.close` | Cerrar | Close | Cerrar | Criadero › Cría #{n} junto a su padre › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |

## Export

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.release` | Release | Export | Exportar | Release | the same | Last tab: the end of the work (P005). [hint: Exports the variable font and every instance, as TTF and WOFF2 / Exporta la fuente variable y todas las instancias, en TTF y WOFF2] |
| **R** | `card.review` | Revisión | Design checks | Comprobaciones del diseño | Release › Revisión | the same | First card: what to look at before exporting (P125). |
| **R** | `card.review.block` | Impide publicar | Blocks export | Impide exportar | Release › Revisión › Impide publicar | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.warn` | Conviene revisar | Worth a look | Conviene revisar | Release › Revisión › Conviene revisar | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.quiet` | Lo quieres así | Kept this way | Lo quieres así | Release › Revisión › Lo quieres así | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.info` | Para saber | For your information | Para saber | Release › Revisión › Para saber | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.ok` | En orden | OK | En orden | Release › Revisión › En orden | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.retry` | Reintentar | Try again | Reintentar | Release › Revisión › Reintentar | the same | In the card of the design checks, in order of what must be done first. |
|  | `card.review.want` | Lo quiero así | Keep it this way | Lo quiero así | Release › Revisión › Lo quiero así | the same | In the notice it answers, as in the glyph editor. |
|  | `card.review.watch` | Volver a avisar | Notify me again | Volver a avisar | Release › Revisión › Volver a avisar | the same | In the notice it answers, as in the glyph editor. |
| **R** | `card.review.letter` | Abrir «{x}» | Go to “{glyph}” | Ir a «{glyph}» | Release › Revisión › Abrir «{x}» | the same | In the notice that names the letter; the same words as in the glyph editor. |
| **R M** | `card.review.reference` | Desde que la abriste ({hora}) / Desde lo fijado ({hora}) | Compared with: when you opened it; Compared with: {time} | Comparado con: cuando la abriste; Comparado con: {time} | Release › Revisión › Desde que la abriste ({hora}) / Desde lo fijado ({hora}) | where the effects of the changes are shown | It belongs to the effects of the changes, wherever they are read (P131). |
| **R M** | `card.review.pin` | Fijar ahora | Compare from now on | Comparar desde ahora | Release › Revisión › Fijar ahora | where the effects of the changes are shown | Beside what it is compared with (P128, P131). |
| **R M** | `card.review.unpin` | Soltar | Compare with when you opened it | Comparar con cuando la abriste | Release › Revisión › Soltar | where the effects of the changes are shown | Beside what it is compared with (P128, P131). |
| **R** | `card.qa` | Control de calidad | File checks | Comprobaciones de los archivos | Release › Control de calidad | the same | Second card: it needs the files (P126); its line names OTS and Font Bakery. |
| **R** | `card.qa.run` | Ejecutar QA | Check the files | Comprobar los archivos | Release › Control de calidad › Ejecutar QA | the same | In its card (P126). |
|  | `card.qa.group` | Font Bakery · {grupo} | Font Bakery · {group} | Font Bakery · {group} | Release › Control de calidad › Font Bakery · {grupo} | the same | In the card of the file checks, with the name its tool gives it. |
| **R** | `card.qa.fix` | Pedir arreglo al agente | Ask an agent to fix it | Pedir a un agente que lo arregle | Release › Control de calidad › Pedir arreglo al agente | the same | In the result it is about. |
| **R** | `card.release` | Release web | Font files | Archivos de fuente | Release › Release web | the same | Third card, after the two that check (P132). |
| **R** | `card.release.build` | Generar release | Export fonts | Exportar fuentes | Release › Release web › Generar release | the same | In its card; its hint says which files it replaces (P132). [hint: Makes the font files and replaces the previous ones / Crea los archivos de fuente y reemplaza los anteriores] [hint2: Replaces the files of {date} / Reemplaza los archivos del {date}] |
| **R** | `card.release.files` | [table of built files, no visible name] | {file}, {size} | {file}, {size} | Release › Release web › [table of built files, no visible name] | the same | Under the button that makes them. |
| **R** | `card.release.css` | Copiar CSS @font-face | Copy the CSS for a website | Copiar el CSS para una web | Release › Release web › Copiar CSS @font-face | the same | Beside the files it loads. |
| **R** | `card.release.specimen` | Abrir specimen | Open specimen | Abrir espécimen | Release › Release web › Abrir specimen | the same | Beside the files it shows (P133). |
|  | `card.pair` | Redonda y cursiva | Upright and italic | Redonda y cursiva | Release › Redonda y cursiva | the same | In Export, because it says whether both go out together (P134). |
| **R** | `card.pair.go` | Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | Create italic…; Pair with its upright…; Open italic; Open upright | Crear cursiva…; Emparejar con su redonda…; Abrir cursiva; Abrir redonda | Release › Redonda y cursiva › Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | the same | The same act as in the menu, where its lack is noticed (P173). |

## Lettering

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
| **R** | `mode.lettering` | Composición | Lettering | Lettering | Composición | the same | A workspace of its own: pieces are not the typeface; ruling 2. [subtitle: logos and titles drawn as one piece / rotulación: logotipos y títulos] |
| **R** | `panel.lt.empty` | Nueva pieza / Componer con {familia} | New piece; New piece with “{family}” | Nueva pieza; Nueva pieza con «{family}» | Composición › Nueva pieza / Componer con {familia} | the same | In the place of the canvas, while there is nothing to show (P139). |
| **R** | `panel.lt.empty.name` | Nombre de la composición | Piece name | Nombre de la pieza | Composición › Nueva pieza / Componer con {familia} › Nombre de la composición | the same | In the form that creates the piece, in the order one answers. |
| **R** | `panel.lt.empty.text` | Texto | Text of the piece | Texto de la pieza | Composición › Nueva pieza / Componer con {familia} › Texto | the same | In the form that creates the piece, in the order one answers. |
|  | `panel.lt.empty.create` | Crear | Create | Crear | Composición › Nueva pieza / Componer con {familia} › Crear | the same | In the form that creates the piece, in the order one answers. |
|  | `panel.lt.empty.cancel` | Cancelar | Cancel | Cancelar | Composición › Nueva pieza / Componer con {familia} › Cancelar | the same | In the form that creates the piece, in the order one answers. |
|  | `panel.lt.bar` | [bar of the piece, no visible name] | (no name) | (no name) | Composición › [bar of the piece, no visible name] | the same | Over the piece it governs; without a name of its own. |
| **R** | `panel.lt.bar.piece` | {nombre} / + Nueva… | {piece} | {piece} | Composición › [bar of the piece, no visible name] › {nombre} / + Nueva… | the same | First of the bar: which one is open. A new one has a button beside it (P139, P140). |
| **R** | `panel.lt.bar.text` | Texto | {text} | {text} | Composición › [bar of the piece, no visible name] › Texto | the same | Beside the piece whose word it is. |
| **R** | `panel.lt.bar.source` | Orgánico (pincel) / Líquida / {tipografías} | Letters: From a typeface, Organic, Liquid | Letras: De una tipografía, Orgánicas, Líquidas | Composición › [bar of the piece, no visible name] › Orgánico (pincel) / Líquida / {tipografías} | the same | Beside the word: what draws it (P136). |
| **R** | `panel.lt.bar.opentype` | Ver tipografía | Open the typeface | Abrir la tipografía | Composición › [bar of the piece, no visible name] › Ver tipografía | the same | Beside the letters that come from it. |
| **R M** | `panel.lt.bar.finish` | Mono / Grabado / Plata / Cromo / Cromo líquido | Finish: Flat color, Engraved, Silver, Chrome, Liquid chrome | Acabado: Color plano, Grabado, Plata, Cromo, Cromo líquido | Composición › [bar of the piece, no visible name] › Mono / Grabado / Plata / Cromo / Cromo líquido | Lettering › Piece › Finish | Chosen where it is adjusted: today one picks it in a bar and changes it in a panel (P142). |
| **R** | `panel.lt.bar.seed` | {semilla} | Shuffle the piece (seed {seed}) | Cambiar la pieza al azar (semilla {seed}) | Composición › [bar of the piece, no visible name] › {semilla} | the same | In the bar, with one effect only; the other goes to its own button (P144, P145). [hint: keeps your settings / conserva los valores] |
|  | `panel.lt.bar.criadero` | Criadero | Breeding | Criadero | Composición › [bar of the piece, no visible name] › Criadero | the same | In the bar of the piece it breeds; ruling 10. [subtitle: variants from the ones you pick / variantes a partir de las que eliges] |
|  | `panel.lt.bar.convert` | Convertir en tipografía… | Convert to typeface… | Convertir en tipografía… | Composición › [bar of the piece, no visible name] › Convertir en tipografía… | the same | Last of the bar: it leaves with the piece to the other workspace (P155). |
| – | `panel.lt.bar.time` | {461} ms | (removed) | (removed) | Composición › [bar of the piece, no visible name] › {461} ms | (removed) | It speaks of the program, not of the piece (P156). |
| **R** | `panel.lt.bar.heavy` | Plata / Plata (navegador) / Plata: error | Final image ready; Drawing the final image…; Couldn’t draw the final image | Imagen final lista; Dibujando la imagen final…; No se pudo dibujar la imagen final | Composición › [bar of the piece, no visible name] › Plata / Plata (navegador) / Plata: error | the same | Beside the export that uses that image (P156). |
| **R** | `panel.lt.bar.export` | SVG / PNG / PDF | Export SVG; Export PNG; Export PDF | Exportar SVG; Exportar PNG; Exportar PDF | Composición › [bar of the piece, no visible name] › SVG / PNG / PDF | the same | At the end of the bar, as in any editor of images. |
| **R** | `panel.lt.conflict` | El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios. | “{piece}” changed in another place | «{piece}» cambió en otro sitio | Composición › El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios. | the same | Over the piece whose work is at risk. |
| **R** | `panel.lt.conflict.theirs` | Usar la del servidor | Use theirs | Usar lo suyo | Composición › El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios. › Usar la del servidor | the same | In the notice that asks the question. |
| **R** | `panel.lt.conflict.mine` | Mantener la mía | Keep mine | Conservar lo mío | Composición › El servidor tiene la rev {N} de “{nombre}”, que no incluye tus últimos cambios. › Mantener la mía | the same | In the notice that asks the question. |
|  | `panel.lt.nobrood` | Volver al lienzo | Back to the canvas | Volver al lienzo | Composición › Volver al lienzo | the same | On the empty screen, as its way out. |
| **R** | `panel.lt.missing` | Sin dibujo todavía: {x} · No aparecen en la pieza ni al exportarla. | Not drawn yet: {characters}. They are not in the piece or in its exports. | Sin dibujar todavía: {characters}. No salen en la pieza ni al exportarla. | Composición › Sin dibujo todavía: {x} · No aparecen en la pieza ni al exportarla. | the same | Over the piece that lacks them. |
| **R** | `flag.ltproposal` | Propuesta de lettering de {autor}: {título} | Preview of the proposal by {author}: {title} | Vista previa de la propuesta de {author}: {title} | Composición › Propuesta de lettering de {autor}: {título} | the same | Over the piece it changes (P161). [line: For one that goes back to a revision: This proposal can’t be previewed: it reverts to revision {revision} and replaces the whole typeface. / Si vuelve a una revisión: Esta propuesta no tiene vista previa: vuelve a la revisión {revision} y reemplaza toda la tipografía.] |
| **R** | `flag.ltproposal.exit` | Salir | Close preview | Cerrar la vista previa | Composición › Propuesta de lettering de {autor}: {título} › Salir | the same | In the notice of the preview (P162). |
|  | `flag.ltproposal.reject` | Rechazar | Reject | Rechazar | Composición › Propuesta de lettering de {autor}: {título} › Rechazar | the same | In the notice, as today; it leaves with the rule of P162 if rejecting is still final. |
|  | `flag.ltproposal.accept` | Aceptar | Accept | Aceptar | Composición › Propuesta de lettering de {autor}: {título} › Aceptar | the same | In the notice, for whoever decides while looking. |
|  | `panel.lt.rail` | Letras de la pieza | Letters of the piece | Letras de la pieza | Composición › Letras de la pieza | the same | At the left, in the place of the glyph list (P010, P157). |
| **R** | `panel.lt.rail.letter` | {n} · letra {1} | {char} | {char} | Composición › Letras de la pieza › {n} · letra {1} | the same | In the order of the word. |
| **R** | `panel.lt.rail.form` | Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa} | Forms of “{char}” (letter {position}): Skeleton {number}, Sprout {number}; Form {number}; Base | Formas de «{char}» (letra {position}): Esqueleto {number}, Brote {number}; Forma {number}; Base | Composición › Letras de la pieza › Formas de «{n}»: Esqueleto {v}, brote {k} / Forma {v} / Base, {alternativa} | the same | Under the letters, for the one chosen (P152). |
| **R** | `panel.lt.rail.orders` | Encargos: {letra} | Letters to draw | Letras por dibujar | Composición › Letras de la pieza › Encargos: {letra} | the same | Under the letters: what the word asks for and nobody has drawn (P153). |
| **R** | `panel.lt.stage` | [stage of the piece, no visible name] | Piece “{piece}” | Pieza «{piece}» | Composición › [stage of the piece, no visible name] | the same | The center of the workspace (P157). |
| **R** | `panel.lt.stage.letter` | [letter on the stage, no visible name] | {char}, letter {position} | {char}, letra {position} | Composición › [stage of the piece, no visible name] › [letter on the stage, no visible name] | the same | On the piece: one drags what one sees. |
| **R** | `panel.lt` | Lettering | Piece | Pieza | Composición › Lettering | the same | At the right, in the place of the parameters of a typeface (P135). |
| **R** | `panel.lt.state` | {nombre} · rev {N} / sin guardar / guardando… | {piece} · Saved; {piece} · Saving…; {piece} · Not saved | {piece} · Guardada; {piece} · Guardando…; {piece} · Sin guardar | Composición › Lettering › {nombre} · rev {N} / sin guardar / guardando… | the same | At the head of the panel of the piece it speaks of. |
| **R** | `panel.lt.note` | Viendo una propuesta; los controles se activan al salir. / En el Criadero: … | You are looking at a proposal; the controls come back when you close the preview. In “Breeding”: pick variants on the canvas. | Estás viendo una propuesta; los controles vuelven al cerrar la vista previa. En «Criadero»: elige variantes en el lienzo. | Composición › Lettering › Viendo una propuesta; los controles se activan al salir. / En el Criadero: … | the same | In the place of the controls it replaces. |
| **M** | `group.lt.propuestas` | Propuestas | Proposals | Propuestas | Composición › Lettering › Propuestas | Proposals | One place for every proposal, whoever made it; until that panel exists it stays in the panel of the piece (P158). |
| **M** | `group.lt.propuestas.view` | Ver en el lienzo | See on canvas | Ver en el lienzo | Composición › Lettering › Propuestas › Ver en el lienzo | Proposals | On its card, wherever the card is (P158). |
| **M** | `group.lt.propuestas.reject` | Rechazar | Reject | Rechazar | Composición › Lettering › Propuestas › Rechazar | Proposals | On its card, wherever the card is (P158). |
| **M** | `group.lt.propuestas.accept` | Aceptar | Accept | Aceptar | Composición › Lettering › Propuestas › Aceptar | Proposals | On its card, wherever the card is (P158). |
|  | `group.lt.letter` | Letra {1} · “{n}” | Letter {position} · “{char}” | Letra {position} · «{char}» | Composición › Lettering › Letra {1} · “{n}” | the same | First group while a letter is chosen: what is chosen comes first. |
| **R** | `group.lt.letter.seed` | Otra | Shuffle this letter | Cambiar esta letra al azar | Composición › Lettering › Letra {1} · “{n}” › Otra | the same | In the group of the letter it changes; ruling 11. [hint: keeps your settings / conserva los valores] |
| **R** | `group.lt.letter.reset` | Quitar todos los ajustes de la letra (⌫) | Remove all adjustments of this letter | Quitar todos los ajustes de esta letra | Composición › Lettering › Letra {1} · “{n}” › Quitar todos los ajustes de la letra (⌫) | the same | In the group of the letter it changes. |
|  | `group.lt.letter.scale` | Escala | Scale | Escala | Composición › Lettering › Letra {1} · “{n}” › Escala | the same | In the group of the chosen letter: it acts on that one only. |
|  | `group.lt.letter.rotate` | Giro | Rotation | Giro | Composición › Lettering › Letra {1} · “{n}” › Giro | the same | In the group of the chosen letter: it acts on that one only. |
| **R** | `group.lt.letter.dx` | Desplazar X | Move X | Mover en X | Composición › Lettering › Letra {1} · “{n}” › Desplazar X | the same | In the group of the chosen letter: it acts on that one only. |
| **R** | `group.lt.letter.dy` | Desplazar Y | Move Y | Mover en Y | Composición › Lettering › Letra {1} · “{n}” › Desplazar Y | the same | In the group of the chosen letter: it acts on that one only. |
| **R** | `group.lt.letter.grow` | Crecimiento | Growth of this letter | Crecimiento de esta letra | Composición › Lettering › Letra {1} · “{n}” › Crecimiento | the same | In the group of the letter, with its whole name, since the piece has its own (P149). [hint: Replaces the growth of the piece here / Aquí sustituye al crecimiento de la pieza] |
| **R** | `group.lt.letter.web` | Telaraña | Webs of this letter | Telarañas de esta letra | Composición › Lettering › Letra {1} · “{n}” › Telaraña | the same | In the group of the letter, with its whole name, since the piece has its own (P149). [hint: Replaces the webs of the piece here / Aquí sustituyen a las telarañas de la pieza] |
| **R** | `group.lt.trazado` | Trazado | Layout | Disposición | Composición › Lettering › Trazado | the same | After the letter: how the word is placed (P137). |
|  | `group.lt.trazado.path` | Línea base: Recta / Arco / Diagonal | Baseline: Straight, Arc, Diagonal | Línea base: Recta, Arco, Diagonal | Composición › Lettering › Trazado › Línea base: Recta / Arco / Diagonal | the same | With what places the word: the line, the space and the size. |
|  | `group.lt.trazado.bend` | Curvatura | Curvature | Curvatura | Composición › Lettering › Trazado › Curvatura | the same | With what places the word: the line, the space and the size. |
|  | `group.lt.trazado.angle` | Ángulo | Angle | Ángulo | Composición › Lettering › Trazado › Ángulo | the same | With what places the word: the line, the space and the size. |
|  | `group.lt.trazado.tracking` | Tracking | Tracking | Tracking | Composición › Lettering › Trazado › Tracking | the same | With what places the word: the line, the space and the size. |
| **R** | `group.lt.trazado.lead` | Capitular | First letter size | Tamaño de la primera letra | Composición › Lettering › Trazado › Capitular | the same | With what places the word: the line, the space and the size. [hint: 1 = same as the rest / 1 = como las demás] |
| **R** | `group.lt.trazado.case` | Caja: Tal cual / abc / ABC | Letter case: As typed, abc, ABC | Mayúsculas y minúsculas: Como se escribe, abc, ABC | Composición › Lettering › Trazado › Caja: Tal cual / abc / ABC | the same | With what places the word: the line, the space and the size. |
| **R** | `group.lt.trazado.mirror` | Espejo: Libre / Simétrico | Mirror: Off, On | Espejo: No, Sí | Composición › Lettering › Trazado › Espejo: Libre / Simétrico | the same | With what places the word: the line, the space and the size. [hint: Mirrors the growth around the word; the letters do not change / Refleja el crecimiento alrededor de la palabra; las letras no cambian] |
| **R** | `group.lt.estilo` | Estilo | Organic letters | Letras orgánicas | Composición › Lettering › Estilo | the same | After the layout, only for a piece with those letters (P147). |
| **R** | `group.lt.estilo.grow` | Crecimiento | Growth of the piece | Crecimiento de la pieza | Composición › Lettering › Estilo › Crecimiento | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.interlock` | Enlace | Type of link | Tipo de enlace | Composición › Lettering › Estilo › Enlace | the same | With the values that only organic letters have. [hint: Low: narrow bridges between letters. High: tips that cross and hook / Bajo: puentes estrechos entre letras. Alto: puntas que se cruzan y se enganchan] |
| **R** | `group.lt.estilo.symmetry` | Simetría | Paired branches | Ramas en pareja | Composición › Lettering › Estilo › Simetría | the same | With the values that only organic letters have. [hint: Mirrors the branches. Above 0.66 the sigils form an emblem / Refleja las ramas. Por encima de 0,66 los sigilos forman un emblema] |
| **R** | `group.lt.estilo.chaos` | Caos | Irregularity | Irregularidad | Composición › Lettering › Estilo › Caos | the same | With the values that only organic letters have. [hint: How far angles, lengths and curves stray from order / Cuánto se apartan de la regla los ángulos, los largos y las curvas] |
| **R** | `group.lt.estilo.weight` | Peso | Stroke thickness | Grosor del trazo | Composición › Lettering › Estilo › Peso | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.whip` | Látigos | Whip length | Largo de los látigos | Composición › Lettering › Estilo › Látigos | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.swell` | Nudos | Swollen joins | Uniones hinchadas | Composición › Lettering › Estilo › Nudos | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.web` | Telaraña | Web density | Densidad de la telaraña | Composición › Lettering › Estilo › Telaraña | the same | With the values that only organic letters have. |
|  | `group.lt.estilo.drip` | Goteo | Drips | Goteo | Composición › Lettering › Estilo › Goteo | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.hook` | Ganchos | Hook curl | Curva del gancho | Composición › Lettering › Estilo › Ganchos | the same | With the values that only organic letters have. |
|  | `group.lt.estilo.sigils` | Sigilos | Sigils | Sigilos | Composición › Lettering › Estilo › Sigilos | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.silk` | Seda | Web variety | Variedad de las telarañas | Composición › Lettering › Estilo › Seda | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.field` | Campo | Clear counters | Despejar las contraformas | Composición › Lettering › Estilo › Campo | the same | With the values that only organic letters have. |
| **R** | `group.lt.estilo.reach` | Alcance | Reach | Distancia | Composición › Lettering › Estilo › Alcance | the same | With the values that only organic letters have. [hint: How far beyond each counter “Clear counters” pushes / Hasta dónde empuja «Despejar las contraformas» fuera de cada una] |
| **R** | `group.lt.estilo.noise` | Ruido | Natural tremor | Temblor natural | Composición › Lettering › Estilo › Ruido | the same | With the values that only organic letters have. |
| **R** | `group.lt.liquida` | Líquida | Liquid letters | Letras líquidas | Composición › Lettering › Líquida | the same | After the layout, only for a piece with those letters (P147). |
| **R** | `group.lt.liquida.presets` | Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida | Presets: Balanced, Thread, Mercury, Sway, Spikes, Melted | Valores de partida: Equilibrada, Hilo, Mercurio, Vaivén, Púas, Fundida | Composición › Lettering › Líquida › Partir de: Equilibrada / Hilo / Mercurio / Vaivén / Púas / Fundida | the same | First of its group: it sets all the others (P154). |
| **R** | `group.lt.liquida.upgrade` | Pasar a la nueva | Switch to the new edition | Pasar a la edición nueva | Composición › Lettering › Líquida › Pasar a la nueva | the same | In its group, only for a piece with the old letters. |
| **R** | `group.lt.liquida.tension` | Tensión | Contrast | Contraste | Composición › Lettering › Líquida › Tensión | the same | With the values that only liquid letters have. |
|  | `group.lt.liquida.tips` | Puntas | Tips | Puntas | Composición › Lettering › Líquida › Puntas | the same | With the values that only liquid letters have. |
|  | `group.lt.liquida.lean` | Inclinación | Slant | Inclinación | Composición › Lettering › Líquida › Inclinación | the same | With the values that only liquid letters have. |
| **R** | `group.lt.liquida.extend` | Extensión | Width | Ancho | Composición › Lettering › Líquida › Extensión | the same | With the values that only liquid letters have. |
| **R** | `group.lt.liquida.entries` | Entradas | Swashes | Florituras | Composición › Lettering › Líquida › Entradas | the same | With the values that only liquid letters have. |
| **R** | `group.lt.liquida.fusion` | Fusión | Letter fusion | Fusión de las letras | Composición › Lettering › Líquida › Fusión | the same | With the values that only liquid letters have. |
|  | `group.lt.liquida.overlap` | Solape | Overlap | Solape | Composición › Lettering › Líquida › Solape | the same | With the values that only liquid letters have. |
| **R** | `group.lt.liquida.rhythm` | Ritmo | Difference between letters | Diferencia entre letras | Composición › Lettering › Líquida › Ritmo | the same | With the values that only liquid letters have. |
| **R** | `group.lt.liquida.caption` | Pie: Sin pie / Con pie | Caption: Without caption, With caption | Pie de la pieza: Sin pie, Con pie | Composición › Lettering › Líquida › Pie: Sin pie / Con pie | the same | Last of its group: it is under the word. |
| **R** | `group.lt.liquida.caption.lead` | Entrada | Lead-in | Palabra inicial | Composición › Lettering › Líquida › Entrada | the same | With the values that only liquid letters have. [hint: Short word before the rule / Palabra corta antes de la raya] |
|  | `group.lt.liquida.caption.line1` | Línea 1 | Line 1 | Línea 1 | Composición › Lettering › Líquida › Línea 1 | the same | With the values that only liquid letters have. |
|  | `group.lt.liquida.caption.line2` | Línea 2 | Line 2 | Línea 2 | Composición › Lettering › Líquida › Línea 2 | the same | With the values that only liquid letters have. |
|  | `group.lt.acabado` | Acabado | Finish | Acabado | Composición › Lettering › Acabado | the same | After the letters: first the shape, then its surface (P142). |
| **R** | `group.lt.acabado.intensity` | Intensidad | Line density; Finish contrast; Shine; Black reflections | Densidad de las líneas; Contraste del acabado; Brillo; Reflejos negros | Composición › Lettering › Acabado › Intensidad | the same | With the values of the finish, and only those the chosen one uses. |
|  | `group.lt.acabado.grain` | Grano | Grain | Grano | Composición › Lettering › Acabado › Grano | the same | With the values of the finish, and only those the chosen one uses. |
| **R** | `group.lt.acabado.fusion` | Fusión | Finish fusion | Fusión del acabado | Composición › Lettering › Acabado › Fusión | the same | With the values of the finish, and only those the chosen one uses. |
|  | `group.lt.acabado.inflate` | Inflado | Inflation | Inflado | Composición › Lettering › Acabado › Inflado | the same | With the values of the finish, and only those the chosen one uses. |
| **R** | `group.lt.acabado.blacks` | Negros | Shadow mass | Sombras macizas | Composición › Lettering › Acabado › Negros | the same | With the values of the finish, and only those the chosen one uses. |
| **R** | `group.lt.acabado.dryness` | Sequedad | Worn edges | Bordes gastados | Composición › Lettering › Acabado › Sequedad | the same | With the values of the finish, and only those the chosen one uses. [hint: Frays the edges of the tones, like a tired photocopy / Desgasta los bordes de los tonos, como una fotocopia cansada] |
| **R** | `group.lt.acabado.variation` | Variación | Light drift | Giro de la luz | Composición › Lettering › Acabado › Variación | the same | With the values of the finish, and only those the chosen one uses. |
|  | `group.lt.acabado.env` | Entorno: Horizonte / Estudio / Ventanas | Surroundings: Horizon, Studio, Windows | Entorno: Horizonte, Estudio, Ventanas | Composición › Lettering › Acabado › Entorno: Horizonte / Estudio / Ventanas | the same | With the values of the finish, and only those the chosen one uses. |
|  | `group.lt.acabado.tones` | Tonos: 2 / 3 | Tones: 2, 3 | Tonos: 2, 3 | Composición › Lettering › Acabado › Tonos: 2 / 3 | the same | With the values of the finish, and only those the chosen one uses. |
|  | `group.lt.acabado.ink` | Tinta | Ink | Tinta | Composición › Lettering › Acabado › Tinta | the same | With the values of the finish, and only those the chosen one uses. |
| **R** | `group.lt.acabado.background` | Fondo | Background color | Color de fondo | Composición › Lettering › Acabado › Fondo | the same | With the values of the finish, and only those the chosen one uses. |
| **R** | `group.lt.lienzo` | Lienzo | Artboard | Tamaño y margen | Composición › Lettering › Lienzo | the same | Last group: it is set once and seldom touched (P138). |
| **R** | `group.lt.lienzo.width` | Ancho | Width in px | Ancho en px | Composición › Lettering › Lienzo › Ancho | the same | With the size and the edges of the piece. |
| **R** | `group.lt.lienzo.height` | Alto | Height in px | Alto en px | Composición › Lettering › Lienzo › Alto | the same | With the size and the edges of the piece. |
|  | `group.lt.lienzo.padding` | Margen | Margin | Margen | Composición › Lettering › Lienzo › Margen | the same | With the size and the edges of the piece. |

## Agents and proposals

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `panel.agents` | Agentes | Agents | Agentes | Agentes | the same | At the right, opened from the top bar; it keeps the conversation with the agent, and the proposals go to their own panel (P158, P159). [line: AI assistants that propose changes / Asistentes de IA que proponen cambios] |
| **R** | `panel.agents.state` | Trabajando / Sin servidor / Solo lectura / Sin configurar / Listo | Working…; Not connected; Read-only; Not set up; Ready | Trabajando…; Sin conexión; Solo lectura; Sin configurar; Listo | Agentes › Trabajando / Sin servidor / Solo lectura / Sin configurar / Listo | the same | At the head of the panel it speaks of. |
| **R** | `panel.agents.close` | Cerrar panel de agentes | Close | Cerrar | Agentes › Cerrar panel de agentes | the same | At the head of the panel it closes. |
| **R** | `panel.agents.goal` | Objetivo, p. ej. «más legible a 12 px sin perder carácter» | Goal, for example “easier to read at 12 px without losing character” | Objetivo, por ejemplo «más legible a 12 px sin perder carácter» | Agentes › Objetivo, p. ej. «más legible a 12 px sin perder carácter» | the same | First field: what the agent must do. |
| **R** | `panel.agents.role` | Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA | Art direction; Exploration; Drawing; Spacing & kerning; Engineering; Checks | Dirección de arte; Exploración; Dibujo; Espaciado y kerning; Ingeniería; Comprobaciones | Agentes › Director de arte / Explorador / Dibujante / Espaciador / Kerner / Ingeniero / Auditor QA | the same | Beside the goal (P165). |
| **R** | `panel.agents.mode` | Proponer / Autónomo | Propose; Apply without asking | Proponer; Aplicar sin preguntar | Agentes › Proponer / Autónomo | the same | Beside the goal, before starting (P164). [line: New drawings still wait for you. / Los dibujos nuevos siguen esperando tu decisión.] |
| **R** | `panel.agents.run` | Lanzar | Start | Empezar | Agentes › Lanzar | the same | Under what it starts. |
|  | `panel.agents.stop` | Detener | Stop | Detener | Agentes › Detener | the same | In the place of Start while it works. |
| **R** | `panel.agents.setup` | Agente integrado sin configurar | The built-in agent is not set up | El agente integrado está sin configurar | Agentes › Agente integrado sin configurar | the same | In the place of the form that cannot be used yet. |
| **R** | `panel.agents.setup.copy` | Copiar | Copy command | Copiar el comando | Agentes › Agente integrado sin configurar › Copiar | the same | Beside the command it copies. |
| **M** | `panel.agents.empty` | Sin propuestas pendientes | No proposals waiting | Sin propuestas pendientes | Agentes › Sin propuestas pendientes | Proposals | In the place of the list it explains; it moves with it (P158). |
| **M** | `panel.agents.card` | Propuesta: {título} | Proposal: {title} | Propuesta: {title} | Agentes › Propuesta: {título} | Proposals | One place for every proposal; until that panel exists it stays in the panel of agents (P158, P160). |
| **R M** | `panel.agents.card.view` | Ver en lienzo / Salir | See on canvas; Close preview | Ver en el lienzo; Cerrar la vista previa | Agentes › Propuesta: {título} › Ver en lienzo / Salir | Proposals › Card of a proposal | On its card, wherever the card is (P158). |
| **M** | `panel.agents.card.reject` | Rechazar | Reject | Rechazar | Agentes › Propuesta: {título} › Rechazar | Proposals › Card of a proposal | On its card, wherever the card is (P158). |
| **M** | `panel.agents.card.accept` | Aceptar | Accept | Aceptar | Agentes › Propuesta: {título} › Aceptar | Proposals › Card of a proposal | On its card, wherever the card is (P158). |
| **R M** | `panel.agents.card.letter` | Ver «{x}» en el lienzo (Antes / Después / Sin dibujar / Aún no existe) | See “{glyph}” on canvas: Before, After, Not drawn, Does not exist yet | Ver «{glyph}» en el lienzo: Antes, Después, Sin dibujar, Aún no existe | Agentes › Propuesta: {título} › Ver «{x}» en el lienzo (Antes / Después / Sin dibujar / Aún no existe) | Proposals › Card of a proposal | On the card of the change it shows. |
| **R M** | `panel.agents.card.effects` | Empeora / Mejora | Worse; Better | Peor; Mejor | Agentes › Propuesta: {título} › Empeora / Mejora | Proposals › Card of a proposal | On the card, before deciding (P129). |
| **R M** | `panel.agents.done` | Ver resueltas ({N}) / Ocultar resueltas ({N}) | Show {count} resolved proposals; Hide {count} resolved proposals | Ver {count} propuestas resueltas; Ocultar {count} propuestas resueltas | Agentes › Ver resueltas ({N}) / Ocultar resueltas ({N}) | Proposals | Under the ones that wait (P158). |
| **R** | `panel.agents.clear` | Limpiar | Clear activity | Vaciar la actividad | Agentes › Limpiar | the same | Beside the activity it clears. |
| – | `panel.agents.tab` | Agentes | (removed) | (removed) | Agentes | (merged in) Top bar › Agents | The button of the top bar does the same and is always in view (P163). |

## Dialogs

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `dialog.starts` | ¿De qué parte tu tipografía? | What does your typeface start from? | ¿De qué parte tu tipografía? | ¿De qué parte tu tipografía? | the same | A dialog over the lab: it can be opened with no typeface (P167). |
| **R** | `dialog.starts.sample` | Escribe tu palabra | Sample word | Palabra de muestra | ¿De qué parte tu tipografía? › Escribe tu palabra | the same | Over the samples it writes. |
| **R** | `dialog.starts.section` | Desde cero / Para leer / Para titulares / Experimentales | From scratch; For text; For display; Experimental | Desde cero; Para texto; Para titulares; Experimentales | ¿De qué parte tu tipografía? › Desde cero / Para leer / Para titulares / Experimentales | the same | Headings of the gallery (P171). |
| **R** | `dialog.starts.lienzo` | Lienzo vacío | Blank typeface | Tipografía vacía | ¿De qué parte tu tipografía? › Lienzo vacío | the same | First, for whoever comes to draw (P168). |
|  | `dialog.starts.neutra` | Neutra | Neutral sans | Neutra | ¿De qué parte tu tipografía? › Neutra | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.humanista` | Humanista | Humanist sans | Humanista | ¿De qué parte tu tipografía? › Humanista | the same | In the gallery, under the use it was made for. |
| **R** | `dialog.starts.redonda` | Redonda | Rounded sans | Redondeada | ¿De qué parte tu tipografía? › Redonda | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.egipcia` | Egipcia | Slab serif | Egipcia | ¿De qué parte tu tipografía? › Egipcia | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.romana` | Romana | Old-style serif | Romana | ¿De qué parte tu tipografía? › Romana | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.didona` | Didona | Didone | Didona | ¿De qué parte tu tipografía? › Didona | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.condensada` | Condensada | Condensed sans | Condensada | ¿De qué parte tu tipografía? › Condensada | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.prisma` | Prisma | Prisma | Prisma | ¿De qué parte tu tipografía? › Prisma | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.orbita` | Órbita | Órbita | Órbita | ¿De qué parte tu tipografía? › Órbita | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.sigilo` | Sigilo | Sigilo | Sigilo | ¿De qué parte tu tipografía? › Sigilo | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.fractura` | Fractura | Blackletter | Fractura | ¿De qué parte tu tipografía? › Fractura | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.espina` | Espina | Espina | Espina | ¿De qué parte tu tipografía? › Espina | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.osario` | Osario | Osario | Osario | ¿De qué parte tu tipografía? › Osario | the same | In the gallery, under the use it was made for. |
|  | `dialog.starts.family` | Nombre de la familia | Family name | Nombre de la familia | ¿De qué parte tu tipografía? › Nombre de la familia | the same | At the foot, after choosing. |
| **R** | `dialog.starts.purpose` | ¿Para qué es? (opcional; guía a los agentes) | What is this typeface for? | ¿Para qué es esta tipografía? | ¿De qué parte tu tipografía? › ¿Para qué es? (opcional; guía a los agentes) | the same | Beside the name: asked once, and kept in Font info (P170). |
|  | `dialog.starts.create` | Crear «{nombre}» | Create “{family}” | Crear «{family}» | ¿De qué parte tu tipografía? › Crear «{nombre}» | the same | Last, after everything it uses. |
|  | `dialog.starts.close` | Cerrar | Close | Cerrar | ¿De qué parte tu tipografía? › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
| **R** | `dialog.delete` | Eliminar tipografía | Move “{family}” to Trash | Mover «{family}» a la papelera | Eliminar tipografía | the same | Over the lab, before something that is not everyday (P174). |
|  | `dialog.delete.half` | Las dos / Solo la redonda / Solo la cursiva | Both; Only the upright; Only the italic | Las dos; Solo la redonda; Solo la cursiva | Eliminar tipografía › Las dos / Solo la redonda / Solo la cursiva | the same | In the question it answers, before anything moves. |
|  | `dialog.delete.close` | Cerrar | Close | Cerrar | Eliminar tipografía › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
|  | `dialog.delete.cancel` | Cancelar | Cancel | Cancelar | Eliminar tipografía › Cancelar | the same | Beside the act it avoids. |
| **R** | `dialog.delete.go` | Eliminar «{familia}» | Move “{family}” to Trash | Mover «{family}» a la papelera | Eliminar tipografía › Eliminar «{familia}» | the same | In the question it answers, before anything moves. |
|  | `dialog.trash` | Papelera | Trash | Papelera | Papelera | the same | Opened from the typeface menu, where one deletes (P175). |
|  | `dialog.trash.close` | Cerrar | Close | Cerrar | Papelera › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
| **R** | `dialog.trash.restore` | Recuperar | Restore | Restaurar | Papelera › Recuperar | the same | On the row of what it restores (P175). |
|  | `dialog.trash.erase` | Eliminar para siempre… | Delete forever… | Eliminar para siempre… | Papelera › Eliminar para siempre… | the same | On the row of what it erases. |
| **R** | `dialog.trash.empty` | Vaciar papelera… | Empty Trash… | Vaciar la papelera… | Papelera › Vaciar papelera… | the same | At the foot, apart from the rows. |
|  | `dialog.trash.confirm` | Eliminar «{familia}» para siempre / Eliminar las {N} para siempre | Delete “{family}” forever; Delete all {count} forever | Eliminar «{family}» para siempre; Eliminar las {count} para siempre | Papelera › Eliminar «{familia}» para siempre / Eliminar las {N} para siempre | the same | In the question that comes before what cannot be undone. |
|  | `dialog.trash.cancel` | Cancelar | Cancel | Cancelar | Papelera › Cancelar | the same | Beside the act it avoids. |
| **R** | `dialog.italic` | Crear cursiva / Unir con su redonda | Create italic; Pair with its upright | Crear cursiva; Emparejar con su redonda | Crear cursiva / Unir con su redonda | the same | Opened from the menu and from Export, for the open typeface (P173). |
| **R** | `dialog.italic.restore` | Recuperarla | Restore it | Restaurarla | Crear cursiva / Unir con su redonda › Recuperarla | the same | In the notice that says it is in the Trash. |
| **R** | `dialog.italic.other` | ¿Ya tienes su cursiva? Únelas / Su redonda es | Already have its italic? Pair them; Its upright is | ¿Ya tienes su cursiva? Emparéjalas; Su redonda es | Crear cursiva / Unir con su redonda › ¿Ya tienes su cursiva? Únelas / Su redonda es | the same | In the dialog, in the order one answers. |
| **R** | `dialog.italic.join` | Unir | Pair | Emparejar | Crear cursiva / Unir con su redonda › Unir | the same | In the dialog, in the order one answers. |
|  | `dialog.italic.close` | Cerrar | Close | Cerrar | Crear cursiva / Unir con su redonda › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
|  | `dialog.italic.cancel` | Cancelar | Cancel | Cancelar | Crear cursiva / Unir con su redonda › Cancelar | the same | Beside the act it avoids. |
|  | `dialog.italic.create` | Crear cursiva | Create italic | Crear cursiva | Crear cursiva / Unir con su redonda › Crear cursiva | the same | In the dialog, in the order one answers. |
|  | `emptylab` | No hay ninguna tipografía | No typefaces yet | No hay ninguna tipografía | No hay ninguna tipografía | the same | In the place of everything, with the two ways out (P177). |
| **R** | `dialog.complete` | Completar alfabeto | Complete the alphabet | Completar el alfabeto | Completar alfabeto | the same | Opened from the grid where one sees what is missing (P178). |
|  | `dialog.complete.first` | Dibuja primero: n o H O | Draw first: n o H O | Dibuja primero: n o H O | Completar alfabeto › Dibuja primero: n o H O | the same | In the dialog, in the order one decides: what is missing, which letters, add. |
| **R** | `dialog.complete.weight` | {Light} {Regular} {Bold} | Master to review: {masters} | Máster que revisas: {masters} | Completar alfabeto › {Light} {Regular} {Bold} | the same | In the dialog, in the order one decides: what is missing, which letters, add. |
| **R** | `dialog.complete.tile` | {letra}: dibujada / de partes / de perillas | {glyph}: drawn; {glyph}: from parts; {glyph}: from the parameters | {glyph}: dibujada; {glyph}: hecha con partes; {glyph}: hecha con los parámetros | Completar alfabeto › {letra}: dibujada / de partes / de perillas | the same | In the dialog, in the order one decides: what is missing, which letters, add. |
| **R** | `dialog.complete.all` | Quitar todas / Marcar todas | Select none; Select all | No elegir ninguna; Elegir todas | Completar alfabeto › Quitar todas / Marcar todas | the same | In the dialog, in the order one decides: what is missing, which letters, add. |
|  | `dialog.complete.cancel` | Cancelar | Cancel | Cancelar | Completar alfabeto › Cancelar | the same | Beside the act it avoids. |
| **R** | `dialog.complete.go` | Añadir {N} letras / Aplicar a {N} letras | Add {count} letters | Añadir {count} letras | Completar alfabeto › Añadir {N} letras / Aplicar a {N} letras | the same | In the dialog, in the order one decides: what is missing, which letters, add. |
|  | `dialog.complete.close` | Cerrar | Close | Cerrar | Completar alfabeto › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
|  | `dialog.addglyph` | Añadir glifo | Add glyph | Añadir glifo | Añadir glifo | the same | Opened from the list and from the grid (P178). |
|  | `dialog.addglyph.name` | Nombre | Name | Nombre | Añadir glifo › Nombre | the same | In the dialog, in the order one answers. |
|  | `dialog.addglyph.char` | Carácter | Character | Carácter | Añadir glifo › Carácter | the same | In the dialog, in the order one answers. |
|  | `dialog.addglyph.kind` | Tipo | Kind | Tipo | Añadir glifo › Tipo | the same | In the dialog, in the order one answers. |
|  | `dialog.addglyph.copy` | Empezar con una copia de «{a}» | Start from a copy of “{glyph}” | Empezar con una copia de «{glyph}» | Añadir glifo › Empezar con una copia de «{a}» | the same | In the dialog, in the order one answers. |
|  | `dialog.addglyph.go` | Añadir «{x}» | Add “{glyph}” | Añadir «{glyph}» | Añadir glifo › Añadir «{x}» | the same | In the dialog, in the order one answers. |
|  | `dialog.addglyph.close` | Cerrar | Close | Cerrar | Añadir glifo › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
|  | `dialog.fitness` | ¿Puede ser una tipografía? | Can it be a typeface? | ¿Puede ser una tipografía? | ¿Puede ser una tipografía? | the same | Opened from the bar of the piece it examines (P155). |
| **R** | `dialog.fitness.name` | Nombre de la tipografía | Family name | Nombre de la familia | ¿Puede ser una tipografía? › Nombre de la tipografía | the same | In the dialog, after the answer it depends on. |
|  | `dialog.fitness.go` | Convertir en tipografía | Convert to typeface | Convertir en tipografía | ¿Puede ser una tipografía? › Convertir en tipografía | the same | In the dialog, after the answer it depends on. |
|  | `dialog.fitness.close` | Cerrar | Close | Cerrar | ¿Puede ser una tipografía? › Cerrar | the same | In the corner of the dialog, where one looks for the way out. |
|  | `dialog.help` | Atajos de teclado | Keyboard shortcuts | Atajos de teclado | Atajos de teclado | the same | Over the lab, with a button that opens it, a title and a way out (P019). |

## Command palette

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `dialog.palette` | Paleta de comandos | Command palette | Paleta de comandos | Paleta de comandos | the same | Over the lab, from the top bar or its key (P025). |
|  | `command.mode` | Ir a {modo} | Go to: {mode} | Ir a: {mode} | Paleta de comandos › Ir a {modo} | the same | In the command palette, with the same words as the button that does it. |
|  | `command.undo` | Deshacer | Undo | Deshacer | Paleta de comandos › Deshacer | the same | In the command palette, with the same words as the button that does it. |
|  | `command.redo` | Rehacer | Redo | Rehacer | Paleta de comandos › Rehacer | the same | In the command palette, with the same words as the button that does it. |
|  | `command.save` | Guardar ahora | Save now | Guardar ahora | Paleta de comandos › Guardar ahora | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.snap` | Tomar instantánea para comparar A/B | Take snapshot | Hacer una instantánea | Paleta de comandos › Tomar instantánea para comparar A/B | the same | In the command palette, with the same words as the button that does it. [hint: Kept in this browser, the last 20 / Se guarda en este navegador, las 20 últimas] |
| **R** | `command.pin` | Fijar ahora: comparar los avisos desde aquí | Compare from now on | Comparar desde ahora | Paleta de comandos › Fijar ahora: comparar los avisos desde aquí | the same | In the command palette, with the same words as the button that does it. |
|  | `command.theme` | Tema claro / Tema oscuro | Light theme; Dark theme | Tema claro; Tema oscuro | Paleta de comandos › Tema claro / Tema oscuro | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.left` | Ocultar panel de glifos / Mostrar panel de glifos | Hide glyph list; Show glyph list | Ocultar la lista de glifos; Mostrar la lista de glifos | Paleta de comandos › Ocultar panel de glifos / Mostrar panel de glifos | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.agent` | Mostrar agentes y propuestas / Ocultar agentes | Show agents; Hide agents | Mostrar los agentes; Ocultar los agentes | Paleta de comandos › Mostrar agentes y propuestas / Ocultar agentes | the same | In the command palette, with the same words as the button that does it. |
|  | `command.help` | Atajos de teclado | Keyboard shortcuts | Atajos de teclado | Paleta de comandos › Atajos de teclado | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.share` | Copiar enlace del estado del tester | Copy link to this view | Copiar enlace a esta vista | Paleta de comandos › Copiar enlace del estado del tester | the same | In the palette, and also in the bar of Tester, whose text and size it copies (P020). |
| **R** | `command.compile` | Compilar fuente real ahora | Compile the font now | Compilar la fuente ahora | Paleta de comandos › Compilar fuente real ahora | the same | In the palette, and also on the state of the font that it changes. |
| **R** | `command.qa` | Ejecutar QA (OTS + Font Bakery) | Check the files | Comprobar los archivos | Paleta de comandos › Ejecutar QA (OTS + Font Bakery) | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.release` | Generar release (TTF, WOFF2, CSS) | Export fonts | Exportar fuentes | Paleta de comandos › Generar release (TTF, WOFF2, CSS) | the same | In the command palette, with the same words as the button that does it. [hint: Makes the font files and replaces the previous ones / Crea los archivos de fuente y reemplaza los anteriores] |
| **R** | `command.target-all` | Editar todos los masters a la vez | Edit all masters at once | Editar todos los másteres a la vez | Paleta de comandos › Editar todos los masters a la vez | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.target` | Editar master {X} | Edit master {master} | Editar el máster {master} | Paleta de comandos › Editar master {X} | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.instance` | Ver instancia {X} | Show instance {instance} | Ver la instancia {instance} | Paleta de comandos › Ver instancia {X} | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.skin` | Vestir con {piel}… / Ajustar la piel {piel} | Apply skin: {skin}…; Adjust skin: {skin} | Aplicar la piel: {skin}…; Ajustar la piel: {skin} | Paleta de comandos › Vestir con {piel}… / Ajustar la piel {piel} | the same | In the command palette, with the same words as the button that does it. [line: an effect over every letter; your drawing does not change / un efecto sobre todas las letras; tu dibujo no cambia] |
|  | `command.skin-off` | Quitar la piel | Remove skin | Quitar la piel | Paleta de comandos › Quitar la piel | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.skin-again` | Otra versión de la piel | Shuffle the skin | Cambiar la piel al azar | Paleta de comandos › Otra versión de la piel | the same | In the command palette, with the same words as the button that does it. [hint: keeps your settings / conserva los ajustes] |
| **R** | `command.complete` | Completar alfabeto… | Complete the alphabet… | Completar el alfabeto… | Paleta de comandos › Completar alfabeto… | the same | In the command palette, with the same words as the button that does it. |
|  | `command.add-glyph` | Añadir glifo… | Add glyph… | Añadir glifo… | Paleta de comandos › Añadir glifo… | the same | In the command palette, with the same words as the button that does it. |
|  | `command.new` | Nueva tipografía… | New typeface… | Nueva tipografía… | Paleta de comandos › Nueva tipografía… | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.pair` | Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | Create italic…; Pair with its upright…; Open italic; Open upright | Crear cursiva…; Emparejar con su redonda…; Abrir cursiva; Abrir redonda | Paleta de comandos › Crear cursiva… / Unir con su redonda… / Abrir cursiva / Abrir redonda | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.delete` | Eliminar tipografía… | Move to Trash… | Mover a la papelera… | Paleta de comandos › Eliminar tipografía… | the same | In the command palette, with the same words as the button that does it. |
| **R** | `command.trash` | Papelera… | Trash ({count}) | Papelera ({count}) | Paleta de comandos › Papelera… | the same | In the command palette, with the same words as the button that does it. |
|  | `command.open` | Abrir {tipografía} | Open: {family} | Abrir: {family} | Paleta de comandos › Abrir {tipografía} | the same | In the command palette, with the same words as the button that does it. |
|  | `command.glyph` | {glifo} | {glyph} | {glyph} | Paleta de comandos › {glifo} | the same | In the command palette, with the same words as the button that does it. |
|  | `command.ask` | Pedir a un agente: «{texto}» | Ask an agent: “{text}”… | Pedir a un agente: «{text}»… | Paleta de comandos › Pedir a un agente: «{texto}» | the same | In the command palette, with the same words as the button that does it. |

## Keyboard

| | Item | Today | English | Spanish | Place today | Final place | Why |
|---|---|---|---|---|---|---|---|
|  | `shortcuts` | [keyboard shortcuts, no panel of their own] | (no name) | (no name) | [keyboard shortcuts, no panel of their own] | the same | Not a place but a set of keys; the sheet that lists them is the dialog Keyboard shortcuts. |
|  | `shortcut.palette` | ⌘K | Command palette | Paleta de comandos | [keyboard shortcuts, no panel of their own] › ⌘K | the same | ⌘K opens search in most programs; FontLab uses it for another thing, and the reviewer from another editor accepts it. |
|  | `shortcut.undo` | ⌘Z / ⇧⌘Z / ⌘Y | Undo; Redo | Deshacer; Rehacer | [keyboard shortcuts, no panel of their own] › ⌘Z / ⇧⌘Z / ⌘Y | the same | The keys of every program. |
|  | `shortcut.save` | ⌘S | Save now | Guardar ahora | [keyboard shortcuts, no panel of their own] › ⌘S | the same | The key of every program. |
|  | `shortcut.left` | ⌘B | Glyph list | Lista de glifos | [keyboard shortcuts, no panel of their own] › ⌘B | the same | The key of the left column in code editors; free in font editors. |
|  | `shortcut.agents` | ⌘J | Agents | Agentes | [keyboard shortcuts, no panel of their own] › ⌘J | the same | Harmless clash with other editors, accepted as it is. |
|  | `shortcut.escape` | Esc | Close; Close preview; Leave the tool | Cerrar; Cerrar la vista previa; Dejar la herramienta | [keyboard shortcuts, no panel of their own] › Esc | the same | The key for leaving, in every program. |
|  | `shortcut.modes` | 1 – 7 | Go to a mode | Ir a un modo | [keyboard shortcuts, no panel of their own] › 1 – 7 | the same | The keys follow the order of the tabs; they must not act while a tool is in use (P021). |
|  | `shortcut.search` | / | Search glyphs | Buscar glifo | [keyboard shortcuts, no panel of their own] › / | the same | Same key as in FontLab; the browser takes ⌘F. |
|  | `shortcut.step` | [ ] | Previous glyph; Next glyph | Glifo anterior; Glifo siguiente | [keyboard shortcuts, no panel of their own] › [ ] | the same | Close to the keys of FontLab, and printed on the buttons. |
|  | `shortcut.help` | ? | Keyboard shortcuts | Atajos de teclado | [keyboard shortcuts, no panel of their own] › ? | the same | The usual key for help; it needs a button too (P019). |
|  | `shortcut.tools` | V P B R O | Select; Pen; Stroke; Rectangle; Ellipse | Selección; Pluma; Trazo; Rectángulo; Elipse | [keyboard shortcuts, no panel of their own] › V P B R O | the same | The letters stay: V and P are those of drawing programs. |
|  | `shortcut.view` | Espacio · ⌘+ ⌘− ⌘0 | Filled; Zoom in; Zoom out; Fit | Relleno; Acercar; Alejar; Encajar | [keyboard shortcuts, no panel of their own] › Espacio · ⌘+ ⌘− ⌘0 | the same | The keys of drawing programs. |
|  | `shortcut.points` | ↵ Tab ←→↑↓ ⇧ ⌫ ⌘A | Next point; Move; Delete; Select all | Nodo siguiente; Mover; Borrar; Elegir todo | [keyboard shortcuts, no panel of their own] › ↵ Tab ←→↑↓ ⇧ ⌫ ⌘A | the same | The keys of drawing programs. |
|  | `shortcut.clipboard` | ⌘C ⌘X ⌘V | Copy; Cut; Paste | Copiar; Cortar; Pegar | [keyboard shortcuts, no panel of their own] › ⌘C ⌘X ⌘V | the same | The keys of every program. |
|  | `shortcut.rhythm` | Tab ←→ ⇧ ⌥←→ | Next target; Adjust; Another glyph | Pasar al siguiente; Ajustar; Otro glifo | [keyboard shortcuts, no panel of their own] › Tab ←→ ⇧ ⌥←→ | the same | In Spacing & kerning, on its canvas. |
|  | `shortcut.variations` | R I B ↵ C | Another set at random; Blend; Cross; Apply; Breeding | Otra camada al azar; Mezclar; Cruzar; Aplicar; Criadero | [keyboard shortcuts, no panel of their own] › R I B ↵ C | the same | In Explore; the letters stay, and the hint names the act. |
|  | `shortcut.criadero` | 1–9 ⇧ ↵ ⌫ R − + Espacio V A | Choose variant {number}; New set from your picks; Previous generation; Another set at random; Less change; More change | Elegir la variante {number}; Nueva camada con tus elegidas; Generación anterior; Otra camada al azar; Menos cambio; Más cambio | [keyboard shortcuts, no panel of their own] › 1–9 ⇧ ↵ ⌫ R − + Espacio V A | the same | In Breeding, on its grid. |
|  | `shortcut.piece` | R ⇧R C [ ] ⌫ ←→↑↓ | Shuffle this letter; Shuffle the piece; Breeding; Previous letter; Next letter; Remove adjustments; Move | Cambiar esta letra al azar; Cambiar la pieza al azar; Criadero; Letra anterior; Letra siguiente; Quitar los ajustes; Mover | [keyboard shortcuts, no panel of their own] › R ⇧R C [ ] ⌫ ←→↑↓ | the same | In Lettering; one key, one effect, whether or not a letter is chosen (P145). |

## New controls

The decisions ask for them and the map does not have them.

| English | Spanish | Place | Why |
|---|---|---|---|
| Optical corrections | Correcciones ópticas | Parameters, after Shape | Overshoot, join thickness and curve compensation: a chapter of every manual (P046). |
| Ornament | Ornamento | Parameters, after Serifs & terminals | Whips, engraved lines, branches, webs, drips and hooks: added to the letter, not part of how a stroke ends (P030, P065). |
| Font info… | Información de la fuente… | Typeface menu | The way into Font info (P051). |
| What is this typeface for? | ¿Para qué es esta tipografía? | Font info, beside Intended use | The brief is asked when a typeface is created and has to be editable afterwards (P054, P170). |
| Proposals | Propuestas | A panel of its own | Every proposal, of the typeface or of the piece in view, with its author (P158). Recorded for the plan. |
| Kerning pairs | Pares de kerning | Spacing & kerning › Side panel | The list of manual pairs, so that nobody removes what cannot be seen (P093). |
| Keyboard shortcuts | Atajos de teclado | Status bar | Until now only a key opened that sheet (P019). |
| Skip to canvas | Saltar al lienzo | First stop of the Tab key | Whoever moves by keyboard crosses the whole list of glyphs to reach the canvas (L396). |
| Copy link to this view | Copiar enlace a esta vista | Tester | The link keeps the text and the size of this bar (P020). |
| New piece | Nueva pieza | Lettering, beside the list of pieces | A command is not one of the pieces of a list (P140). |
| Breed variants (seed {seed}) | Criar variantes (semilla {seed}) | Bar of the piece | The second effect that the seed button had; one button, one effect (P144). |
| Go to “{field}” | Ir a «{field}» | Export, in each notice about font info | The notice says what is missing; this takes one to its field (P130). |

## Other names

Items that the interface map does not list one by one and that need a name. The headings of the parameter groups in Explore, Breeding and the checks use the names of the groups of Parameters.

| Name | English | Spanish | Place | Why |
|---|---|---|---|---|
| `palette.group.modes` | Modes | Modos | Command palette, heading of a group | The names of the modes stand under it. |
| `palette.group.edit` | Edit | Edición | Command palette, heading of a group | Commands on the drawing and the history. |
| `palette.group.view` | View | Vista | Command palette, heading of a group | What is shown, never what is saved. |
| `palette.group.share` | Share | Compartir | Command palette, heading of a group | The link to the view. |
| `palette.group.export` | Export | Exportar | Command palette, heading of a group | «Producción» today: the same word as the mode those commands belong to. |
| `palette.group.parameters` | Parameters | Parámetros | Command palette, heading of a group | The name of the panel. |
| `palette.group.instances` | Instances | Instancias | Command palette, heading of a group | The term of the glossary. |
| `palette.group.skin` | Skin | Piel | Command palette, heading of a group | The term of the glossary. |
| `palette.group.typefaces` | Typefaces | Tipografías | Command palette, heading of a group | Projects are typefaces for a person. |
| `palette.group.glyphs` | Glyphs | Glifos | Command palette, heading of a group | The name of the mode. |
| `palette.group.agent` | Agent | Agente | Command palette, heading of a group | One command: ask an agent. |
| `fitness.verdict` | Yes; Yes, with letters to draw; Not yet | Sí; Sí, con letras por dibujar; Todavía no | Lettering › Can it be a typeface?, verdict | It answers whether the piece can become a typeface. |
| `fitness.status` | OK; Worth a look; Blocks conversion; Checked in Export | En orden; Conviene revisar; Impide convertirla; Se comprueba en Exportar | Lettering › Can it be a typeface?, state of each check | The words of the design checks, and one of its own for what stops the conversion. |
| `piece.finish.flat.intensity` | Intensity | Intensidad | Lettering › Finish, with Flat color | The other finishes name what the control does; with Flat color it does nothing and the plan hides it (P151). |
| `spacing.sidePanel` | Spacing options | Opciones de espaciado | Spacing & kerning, accessible name of the side panel | The findability test found it without a name. It holds Overall spacing, Kerning and Kerning pairs; the word panel is left out, as in every region. |
| `mix` | share of each master | parte de cada máster | Errors about a parameter called mix | A key of the data that no control shows, so a person reads what it means and agents get the key. |
| `osario.knob.taper` | Needles | Agujas | Parameters › Ornament, in Osario, label of the parameter taper | It draws the needles in which the strokes end: how long they are. The name of the same control in the skin Bone (`parameters.skin.bone.needles.label`); the general label describes something that Osario does not draw (B019). |
| `osario.knob.branch` | Horns | Cuernos | Parameters › Ornament, in Osario, label of the parameter branch | How many horns grow from the sides of the bone, and how big they are. The name of the same control in the skin Bone (`parameters.skin.bone.horns.label`); the general label describes something that Osario does not draw (B019). |
| `osario.knob.web` | Hollowness | Calado | Parameters › Ornament, in Osario, label of the parameter web | How much the bone is hollowed out, and how many of its cells are open. The name of the same control in the skin Bone (`parameters.skin.bone.hollowness.label`); the general label describes something that Osario does not draw (B019). |
| `osario.knob.engrave` | Barbs | Barbas | Parameters › Ornament, in Osario, label of the parameter engrave | The fine spikes on needles and horns. The name of the same control in the skin Bone (`parameters.skin.bone.barbs.label`); the general label describes something that Osario does not draw (B019). |
| `osario.knob.hook` | Horn curve | Curva del cuerno | Parameters › Ornament, in Osario, label of the parameter hook | How much the horns curve; 0 leaves them straight. The name of the same control in the skin Bone (`parameters.skin.bone.hornCurve.label`); the general label describes something that Osario does not draw (B019). |

## Labels that repeat, and why

A script lists every label that occurs for more than one item. These stay.

| Why | English | Spanish |
|---|---|---|
| The same act, in its button and in the command palette | Undo, Redo, New typeface…, Move to Trash…, Trash, Add glyph…, Complete the alphabet…, Take snapshot, Compare from now on, Check the files, Export fonts, Shuffle the skin, Remove skin, Light theme, Dark theme, Keyboard shortcuts, and the acts of upright and italic | Deshacer, Rehacer, Nueva tipografía…, Mover a la papelera…, Papelera, Añadir glifo…, Completar el alfabeto…, Hacer una instantánea, Comparar desde ahora, Comprobar los archivos, Exportar fuentes, Cambiar la piel al azar, Quitar la piel, Tema claro, Tema oscuro, Atajos de teclado, y las de redonda y cursiva |
| The button and the panel or dialog it opens | Glyph list, Agents, Lettering, Breeding, Trash, Create italic, Convert to typeface, Add glyph, Complete the alphabet, Move “{family}” to Trash | Lista de glifos, Agentes, Lettering, Criadero, Papelera, Crear cursiva, Convertir en tipografía, Añadir glifo, Completar el alfabeto, Mover «{family}» a la papelera |
| The same control shown in two places | {axis} (top bar, Tester); Skin (group, Letter view); Reset {count} moved points; Keep it this way; Notify me again; Go to “{glyph}”; Sample text; Amount of change; Another set at random | {axis} (barra superior, Pruebas); Piel (grupo, Vista de la letra); Devolver {count} nodos a su sitio; Lo quiero así; Volver a avisar; Ir a «{glyph}»; Texto de muestra; Cuánto cambian; Otra camada al azar |
| The same idea in the typeface and in the piece, never on one screen | Contrast, Width, Slant, Irregularity, Whip length, Swollen joins, Web density, Drips, Hook curl, Tracking | Contraste, Ancho, Inclinación, Irregularidad, Largo de los látigos, Uniones hinchadas, Densidad de la telaraña, Goteo, Curva del gancho, Tracking |
| Buttons that mean the same everywhere; the accessible name adds the object where there is more than one | Accept, Reject, Apply, Cancel, Close, Close preview, Try again, Use theirs, Keep mine, See on canvas | Aceptar, Rechazar, Aplicar, Cancelar, Cerrar, Cerrar la vista previa, Reintentar, Usar lo suyo, Conservar lo mío, Ver en el lienzo |
| The measure and its line on the canvas | x-height, Cap height, Ascender, Descender; Left sidebearing, Right sidebearing | Altura de x, Altura de mayúsculas, Ascendentes, Descendentes; Espacio lateral izquierdo, Espacio lateral derecho |
| The skin has an Irregularity and so has the typeface, in one panel | Irregularity; accessible name Irregularity of the skin | Irregularidad; nombre accesible, Irregularidad de la piel |
| The mark in the glyph list and the step of the glyph editor | Retouched, Custom skeleton, Custom outline | Retocada, Esqueleto propio, Contorno propio |
| The name of a mode is also the role of the agent that works in it | Spacing & kerning | Espaciado y kerning |
| One word, two things, told apart by their heading. The weakest repetitions of the set | Experimental (use, values out of range, section of the gallery); Text (intended use, sheet); Automatic (font shown, stroke end); Baseline (metric, path of a piece); Spikes (skin; preset of the liquid letters, which Spanish tells apart: Espinas, Púas) | Texto (uso previsto, hoja); Línea base (medida, trazado de una pieza); Experimental (uso, valores fuera de lo habitual); Egipcia (serifa, punto de partida; en inglés, Slab serif es el punto de partida y Slab la opción); Recta (segmento, línea base); Listo (botón, estado del agente) |
| One word in Spanish, a state and a name in English | Font compiled (the state in the top bar, beside Font not compiled); Compiled font (the option in Tester, and the term) | Fuente compilada |
| The same act on one thing or on several | Select all (blocks of the alphabet; points of a drawing) | Elegir todas (bloques del alfabeto), Elegir todo (nodos del dibujo) |

## Forbidden words that appear in a label, and why

The same script looks for every word that a term forbids. It finds these; in each the word names something else.

| Word | Forbidden for | Items | What it is here |
|---|---|---|---|
| "another" | randomize | 7 | An ordinary word (another set, another glyph, another font). |
| "automatic" | drawing-grade | 4 | Kerning, choice of font and stroke end that the lab decides; not a way of drawing. |
| "axis" | stress, skeleton-stroke | 5 | A design axis, its own name; forbidden for the stress and for the skeleton. |
| "background" | background-letter | 4 | The image or the color behind; the letter behind is Compare with. |
| "base" | starting-point | 2 | The base glyph of a composite, and a base form. |
| "breed" | species | 1 | Its final verb; forbidden for a species. |
| "cancel" | undo | 5 | Leaves a dialog; undoes nothing. |
| "category" | intended-use | 1 | The blocks of the character set. |
| "clear" | reset-to-default | 2 | Clear counters (open), and Clear activity (empty a list). |
| "color" | stroke-group | 3 | Of the piece; the group of the typeface is Thickness & contrast. |
| "control" | parameter | 1 | Control lines, the proof strings of the trade. |
| "cut" | style | 4 | The cut of a terminal or of a slice, and the clipboard; never a style. |
| "draw" | glyph-editor | 5 | The act; forbidden as the name of the mode. |
| "finish" | terminal, skin | 4 | Its final name; forbidden for a skin and a terminal. |
| "hook" | anchor | 2 | The ornament. |
| "info" | severity-scale | 2 | Font info; not a level of notice. |
| "kerning" | tracking | 8 | Its final name; forbidden for tracking. |
| "line" | path | 5 | A straight segment, a line of text, a line of the engraving. |
| "manual" | drawing-grade | 2 | Pairs set by hand; not a way of drawing. |
| "margin" | sidebearing | 1 | Of the canvas of a piece; of a glyph it is a sidebearing. |
| "parameter" | design-axis | 5 | Its final name; forbidden for an axis. |
| "part" | component | 1 | An ordinary word. |
| "piece" | component | 18 | The final name of the piece; forbidden only for a component. |
| "revert" | undo | 1 | Goes back to what is saved, not one step. |
| "review" | checks | 1 | What the reader does with a master. |
| "round" | upright | 2 | The form of a stroke end. |
| "set" | family | 7 | A set of variants, or set up; never a family. |
| "shape" | outline | 4 | The general word, of a letter, a terminal or a facet; not the outline. |
| "skin" | finish | 12 | Its final name; forbidden for a finish. |
| "slant" | stress | 2 | The parameter; forbidden for the stress. |
| "snapshot" | revision | 4 | Its final name; forbidden for a revision. |
| "stress" | contrast | 1 | The stress itself, by its angle. |
| "stroke" | stroke-group | 4 | The stroke itself, or the tool that draws one. |
| "style" | finish, skin | 2 | The kind of a web, and the class Old-style. |
| "theme" | starting-point, preset, skin | 2 | Light and dark of the program. |
| "tip" | terminal | 1 | The end of a serif. |
| "to review" | outline-checks | 1 | What the reader does with a master. |
| "typeface" | font | 15 | The final name of the typeface; forbidden only for the font file. |
| "variant" | style, instance, alternate | 5 | A result of Explore or Breeding, its final sense. |
| "version" | snapshot | 1 | The version number written in the font. |
| «advance» | advance-width | 3 | Solo el nombre interno del marcador. |
| «ajuste» | preset | 4 | La diferencia de una letra con la familia, su sentido final. |
| «carácter» | parameters-panel | 2 | Lo que se teclea, y la personalidad de una letra en el ejemplo. |
| «color» | stroke-group | 3 | El de la pieza; el grupo de la tipografía es «Grosor y contraste». |
| «compensación» | kerning | 1 | La de las curvas; no es kerning. |
| «controles» | checks | 1 | Los mandos en pantalla. |
| «copia» | instance, revision, snapshot | 2 | Una copia del trabajo o de un glifo, en sentido corriente. |
| «corte» | style | 3 | El de un terminal o el de una piel; nunca un estilo. |
| «código» | seed | 1 | El de la fundición. |
| «dibujar» | glyph-editor | 10 | La acción; prohibido como nombre del modo. |
| «efecto» | finish | 1 | Lo que hace un cambio en otras letras. |
| «eje» | skeleton-stroke | 1 | El eje de diseño. |
| «enlace» | ligature | 3 | La dirección de una vista, y la unión entre letras de una pieza; no es una ligadura. |
| «espina» | skeleton-stroke | 1 | Nombre propio de un punto de partida. |
| «final» | terminal, extreme-point | 1 | La imagen definitiva. |
| «fuente» | typeface | 8 | El archivo compilado, que es su sentido final. |
| «grosor» | contrast | 9 | El grosor mismo; prohibido para el contraste. |
| «información» | severity-scale | 2 | Los datos de la fuente; no es un nivel de aviso. |
| «instantánea» | revision | 4 | Nombre final; prohibido para una revisión. |
| «kerning» | tracking | 8 | Nombre final; prohibido para el tracking. |
| «letra» | typeface | 13 | La letra; prohibido para la tipografía. |
| «margen» | sidebearing | 2 | El del lienzo de una pieza; en un glifo es espacio lateral. |
| «master» | master | 4 | Solo el nombre interno del marcador; la palabra visible es «máster». |
| «masters» | master | 2 | Solo el nombre interno del marcador; la palabra visible es «máster». |
| «modulación» | contrast | 1 | La modulación misma, por su ángulo. |
| «muestra» | instance | 6 | El texto de muestra; no es una instancia. |
| «nota» | effects-of-change | 1 | La que se escribe sobre un glifo. |
| «pareja» | kerning-pair | 1 | Ramas que crecen de dos en dos; el kerning usa «par». |
| «pie» | serif | 1 | El texto que va debajo de una pieza. |
| «pieza» | component | 17 | Nombre final de la pieza; prohibido solo para un componente. |
| «puntuación» | effects-of-change | 1 | Los signos de puntuación. |
| «recta» | upright | 2 | Un segmento o una línea base sin curva; el estilo es «redonda». |
| «seed» | seed | 3 | Solo el nombre interno del marcador. |
| «semilla» | starting-point | 3 | La semilla del azar, su sentido final. |
| «separación» | spacing | 1 | La que queda entre las rebanadas de la piel. |
| «skin» | skin | 2 | Solo el nombre interno del marcador; la palabra visible es «piel». |
| «tamaño» | width | 5 | El tamaño; no es el ancho. |
| «tema» | skin | 2 | Claro y oscuro, del programa. |
| «tipo» | character-letter | 3 | Clase de una cosa, en sentido corriente. |
| «tipografía» | font | 16 | Nombre final de la tipografía; prohibido solo para el archivo de fuente. |
| «trazo» | stroke-group | 4 | El trazo mismo o la herramienta que lo dibuja. |
| «usar» | apply-accept | 2 | Decide entre dos versiones; no aplica ni acepta nada. |
| «variante» | style, alternate | 5 | Resultado de Explorar o del Criadero, su sentido final. |
| «versión» | alternate, snapshot | 1 | El número de versión que lleva la fuente. |

## Terms

The definitions, the forbidden words and the sources are in `glossary.md`. "Today" lists the words now in use for the term, on screen or in the texts for agents; the same word can stand for several terms, so replace by meaning.

| English | Spanish | Today |
|---|---|---|
| Typeface | Tipografía | «proyecto», "project" |
| Font | Fuente |  |
| Family | Familia tipográfica (short: Familia) | «familia» |
| Style | Estilo |  |
| Master | Máster (plural: másteres) (short: Máster) | «master», «masters», «maestro», «maestros», «pesos», "weight", "weights" |
| Instance | Instancia |  |
| Axis | Eje |  |
| Variable font; Static font | Fuente variable; Fuente estática | «eje variable» |
| Glyph | Glifo | «glifos» |
| Character; Letter | Carácter; Letra |  |
| Alternate glyph (short: Alternate) | Glifo alternativo (short: Alternativa) | «alternativa» |
| Ligature | Ligadura |  |
| Small caps | Versalitas | «versalita» |
| OpenType feature | Función OpenType | «features», «feature» |
| Upright | Redonda | «redondo» |
| Italic | Cursiva |  |
| Vendor ID | Código de la fundición (Vendor ID) | «vendor id» |
| Weight | Peso | «pesos», «weight» |
| Stem thickness | Grosor del asta | «peso (asta)», «grosor», "weight", "stem" |
| Contrast | Contraste |  |
| Stress angle (short: Stress) | Ángulo de modulación (short: Modulación) | «eje de modulación» |
| Terminal | Terminal (el terminal) | «puntas», «cómo termina el trazo» |
| Serif | Serifa | «serifas», «remate» |
| Serifs & terminals | Serifas y terminales | «remates» |
| None; Slab; Bracketed | Sin serifa; Egipcia; Con curva | «slab», «romana» |
| Counter | Contraforma | «contraformas» |
| Aperture | Apertura |  |
| Overshoot | Rebasamiento | «overshoot» |
| Curve compensation | Compensación de curvas | "roundComp" |
| x-height | Altura de x | «altura x» |
| Cap height | Altura de mayúsculas |  |
| Ascender | Ascendentes | «ascendente» |
| Descender | Descendentes | «descendente» |
| Baseline | Línea base |  |
| Width | Ancho |  |
| Proportions | Proporciones |  |
| Slant | Inclinación |  |
| Thickness & contrast | Grosor y contraste | «color» |
| Join thickness | Grosor en las uniones | «adelgazamiento en uniones» |
| Advance width (short: Advance) | Ancho de avance (short: Avance) | «avance», «ancho y márgenes», "advance" |
| Vertical metrics | Métricas verticales | «medidas verticales» |
| Left sidebearing; Right sidebearing (short: Left; Right) | Espacio lateral izquierdo; Espacio lateral derecho (short: Izq.; Der.) | «margen», «márgenes», «lsb», «rsb», «izq.», «der.», «aire», "lsb", "rsb" |
| Overall spacing | Espaciado general | «espaciado» |
| Spacing & kerning | Espaciado y kerning | «ritmo», "rhythm" |
| Kerning | Kerning | «kerner» |
| Kerning pair | Par de kerning (short: Par) | «pares», «par» |
| Kerning class | Clase de kerning | «clases» |
| Tracking | Tracking |  |
| Outline; Contour | Contorno de la letra; Contorno |  |
| Path | Trazado |  |
| Point; Skeleton point | Nodo; Nodo del esqueleto | «punto», «puntos», «nodos» |
| Handle | Manejador | «tirador», «tiradores» |
| Extreme point | Punto extremo | «extremo», «extremos» |
| Anchor | Ancla |  |
| Component | Componente |  |
| Skeleton; Stroke | Esqueleto; Trazo |  |
| Parametric; Retouched; Custom skeleton; Custom outline | Paramétrica; Retocada; Esqueleto propio; Contorno propio | «perillas», «retoque», «retocada a mano», «trazo propio», «con ajustes» |
| Parametric letter | Letra paramétrica | «guía», "guide", "reference" |
| Placeholder | Letra provisional (short: Provisional) | «guía», "guide" |
| Canvas | Lienzo |  |
| Artboard | Tamaño y margen | «lienzo» |
| Glyphs | Glifos |  |
| Glyph editor (short: Editor) | Editor de glifo (short: Editor) | «glifo» |
| Tester | Pruebas | «tester» |
| Preview | Vista previa |  |
| Sheet | Hoja | «prueba», "proof" |
| Waterfall | Cascada |  |
| Specimen | Espécimen | «specimen» |
| Export | Exportar; la exportación | «release», «publicar», "release", "build" |
| Live preview | Vista en vivo | «motor», «motor local», "engine" |
| Compiled font | Fuente compilada | «fuente real» |
| Proposal | Propuesta | «propuestas» |
| Proposals | Propuestas | «agentes» |
| Revision | Revisión | «rev», «revisiones», «versión», "rev" |
| Undo | Deshacer |  |
| Trash | Papelera |  |
| Starting point | Punto de partida | «puntos de partida», «partir de», "start", "starts" |
| Preset | Valores de partida | «partir de», «puntos de partida», "start" |
| Blank typeface | Tipografía vacía | «lienzo vacío», «desde cero», "empty canvas" |
| Parameter | Parámetro | «perillas», «ajuste», "knob", "knobs", "param", "params" |
| Adjustment | Ajuste | «ajustes», "delta", "deltas" |
| Axis position | Posición en el eje | «peso», «interpolada» |
| Intended use | Uso previsto | «para qué es» |
| Brief | Brief | «para qué es» |
| Seed | Semilla |  |
| Shuffle | Cambiar al azar | «nueva tirada», «otra versión», «otra», «otra semilla», «nueva semilla», «nueva camada», "re-seed" |
| Snapshot | Instantánea | «a/b», «recuperar» |
| Revert to saved | Volver a lo guardado | «restablecer», «volver a lo último guardado», «valor guardado» |
| Reset to default | Restablecer |  |
| Explore | Explorar | «variaciones» |
| Apply; Accept | Aplicar; Aceptar | «poner», «adoptar», «conservar», «vestir con», "adopt" |
| Checks | Comprobaciones | «revisión», «control de calidad», «qa», "QA" |
| Blocks export; Worth a look; For your information; OK | Impide exportar; Conviene revisar; Para saber; En orden | «impide publicar», «fail», «warn», "fail", "warning" |
| Drawing notices | Avisos del dibujo | «para revisar», «observaciones» |
| Notice | Aviso | «avisos» |
| Effects of the changes | Efecto de los cambios | «empeora», «mejora», «lo quiero así» |
| Compared with | Comparado con | «desde que la abriste», «desde lo fijado», «fijar ahora», «soltar» |
| Lettering | Lettering | «composición», "composition" |
| Piece | Pieza | «piezas», «composición», "composition" |
| Stroke thickness | Grosor del trazo | «peso», "weight" |
| Finish | Acabado | «mono», «grabado», "mono" |
| Parameters | Parámetros | «adn», "DNA" |
| Skin | Piel |  |
| Skin settings | Ajustes de la piel | «valores de la piel», "knobs of the skin" |
| Cut; Slice | Tajo; Rebanada | «cortes» |
| Drawing system (not shown) | Sistema de dibujo (no se muestra) | «biblioteca» |
| Letters | Letras | «especie», «fuente de letras» |
| Breeding | Criadero |  |
| Set; Generation; Variant; Parents | Camada; Generación; Variante; Padres | «cría», «crías», «tirada», «padre», "litter" |

## Writing rules

1. One thing has one name in each language, the one in `terms`. A word in `forbidden` is forbidden for that term; it can be the right name of another (Skin is forbidden for a finish).
2. `replaces` lists the words of today for a term. The same word can stand for several terms today («peso», «ajuste», «prueba», «partir de»): replace by meaning, with the item or the source line at hand, never by search.
3. The label of an item is the one in `places`. Several texts of one item (its states, its options) are separated by a semicolon; after a colon come the options, separated by commas.
4. Sentence case in labels, buttons, headings and menus, in both languages: Spacing & kerning, Espaciado y kerning. Trash is the only English noun kept with a capital inside a sentence. No capitals after a colon in Spanish, except in a name.
5. American spelling in English (color, gray, center, license, behavior). Neutral Spanish: tú, no «vosotros», no «ordenador»; «solo» without an accent.
6. Each language is written for its reader and not translated word by word. The pair must do the same job, not share the same grammar.
7. “ ” in English, « » in Spanish; inside another quotation, ‘ ’ in English and “ ” in Spanish. No straight quotes in what a person reads. The marks are part of the message and never of the placeholder. The one exception is a list of names inside a sentence: the list format puts the marks of the language around each name, because the message cannot.
8. A letter, a glyph, a family, a piece, a file or a view named inside a sentence goes in quotation marks: “{glyph}” / «{glyph}», “{family}” / «{family}». So does the glyph that opens a line of undo or of the history (“{glyph}”: move points) and an item of a list inside a sentence. No marks when it stands alone in its field or cell, in a heading of the kind Glyph {glyph}, in a readout or in the name of a cell. A control named by its label keeps the capital of the label and takes no marks when the sentence is made for it: Adjustment of {parameter}.
9. The accessible name starts with the words in view and adds the object: Accept “{title}”. No role words (button, slider, panel, tab), no key, no state: role, shortcut and state have attributes of their own. The rest of the tooltip is the description. Containers that say nothing (top bar, status bar) have no name.
10. Every count is an ICU plural (one, other), with the noun inside each branch and # for the number. Never “(s)” and never a number stuck to a noun outside the message.
11. Spanish agrees with the noun that is in the sentence: letra feminine, glifo masculine, tipografía feminine, terminal and máster masculine. Where the noun changes, a select with whole sentences; never a word spliced in («{x}» guardado/a). With an unknown noun, rephrase to avoid the participle.
12. A message is one whole sentence with named placeholders. No sentence built from pieces, and no article outside the placeholder’s sentence.
13. Placeholders have one English name, the same in both languages, and both languages use the same ones. Selects have the same keys in both.
14. Numbers, percentages, dates, times, lists and file sizes go through Intl with the language of the interface: 0.36 / 0,36; 12% / 12 %. Font units are called units / unidades; pixels px, always with their number; coordinates x {x}, y {y}, without grouping. The version of the font (1.000) and a seed are data and are printed as they are. Seconds in a sentence are a plural with the word: {seconds, plural, one {# second} other {# seconds}}.
15. … at the end of a command or button that asks for something more before acting, and in a state that is still going on. Never three dots.
16. Apply / Aplicar: a variant, a skin, a finish. Accept / Aceptar: only a proposal. Keep it this way / Lo quiero así: a notice. Move to Trash / Mover a la papelera: a typeface. Delete forever / Eliminar para siempre: from the Trash. Remove / Quitar: something from a set. Delete / Borrar: points of a drawing. Clear / Vaciar: a list. Reset to default / Restablecer: only where a default exists. Restore / Restaurar: only a typeface from the Trash. Revert to this revision / Volver a esta revisión: an earlier revision.
17. A label of undo and a line of the history name the act with a verb (in Spanish, the infinitive): “{glyph}”: remove the adjustment of {parameter} / «{glyph}»: quitar el ajuste de {parameter}. When only a value changed, they name the thing: Ink / Tinta. The past is for what nobody would undo by that name: Created, Undid, Went back to the snapshot.
18. Spanish uses the preterite for what just happened (No se guardó nada, Se creó la propuesta) and the perfect only for what holds until now (Tu tipografía no ha cambiado, Todavía no ha cambiado nada).
19. What a person reads in English says couldn’t and can’t. Text only for agents says could not and cannot.
20. The keys come from the formatter, never typed in the message: {mod}, {shift} and {alt} are ⌘ ⇧ ⌥ on a Mac and Ctrl, Shift, Alt elsewhere. Written against another key they are one combination, and the formatter adds the + that the words need: {mod}Z is ⌘Z or Ctrl+Z.
21. A message about an act that loses something says what is lost and whether it can be undone, as the code does today.
22. An error says what happened, whether something was saved, and what to do next, without codes. The code goes in the detail.
23. Never translated: glyph names (a.ss01), ids and keys, sample texts, brand and product names (Font Lab, OTS, Font Bakery, Prisma, Órbita, Sigilo, Espina, Osario), names of masters, instances and styles written in the font (Regular, Bold Italic), names that people write, code, commands and CSS.
24. Ids in saved projects do not change: parameters, groups (they are the ids of saved locks), skins, finishes, species, libraries, roles, `_papelera`. Only what is read changes.
25. The names of the registered axes are translated in the interface (Weight / Peso) and stay in English in the font. The tag goes in the hint, never in the label. The axes of the lab (Stencil, Height, Roof, Growth) follow the same rule: translated in the interface, English in the font. An axis that a person names is shown as they wrote it, in every language.
26. Text only for agents, and whatever the lab writes into files, briefs and proposals, is in English in every interface language (ruling 12). It uses the English terms of this list. In the Spanish that waits for that rule to change, the person who designs is «quien diseña».
27. A text in the other language carries its lang. The interface declares its own.
28. The command palette also finds the forbidden and foreign words people bring («remate», «itálica», «métricas», "metrics"), but never shows them as names.
29. Wording written in this pass and not seen by the reviewers is marked in `note`: the four states of the connection, the note under the master picker and eight accessible names. An empty `replaces` means that the word of today stays.
