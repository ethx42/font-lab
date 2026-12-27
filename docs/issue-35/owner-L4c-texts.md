# Deshacer con un solo orden: lo que hace falta que decidas

**Qué es, en cinco líneas.**

- **Un solo orden.** «Deshacer» devuelve siempre lo último que hiciste, sea una letra, un peso, una generación del Criadero o un nodo de la pluma.
- **Una sola fuente.** Las teclas, los botones, la paleta y los mensajes preguntan en el mismo sitio, así que no pueden decir una cosa y hacer otra. Hoy en el Criadero pasa.
- **Es la solución general, no un arreglo del Criadero.** Cada parte del laboratorio guarda sus pasos y un reloj común los ordena. Añadir otra clase de paso es apuntarla en un solo lugar, y si alguien lo olvida, el programa no compila.
- **Los agentes entran igual.** Cuando un agente guarda, su cambio es un paso más, con su nombre, que puedes deshacer como los tuyos.
- **Lo que cuesta:** cuatro cambios pequeños, que se revisan uno a uno y se pueden retirar. Tus proyectos guardados no cambian y la memoria que ocupa es mínima. Como hoy, al recargar la página se pierden los pasos.

Son tres preguntas y los textos. Si estás de acuerdo con todo, basta con «ok a las tres y a los textos».

## Las preguntas

**1. Si cambias la tipografía después de mover el peso, ¿«Deshacer» se acuerda todavía del peso?**
Pones el peso en 650, aplicas una variante del Criadero y pulsas ⌘Z dos veces. La primera devuelve la variante. Hoy la segunda se salta el peso y deshace un cambio más antiguo de la tipografía.
- **a)** Se acuerda: la segunda devuelve el peso. Vale también para el texto de prueba, el tamaño, la interlínea y el tracking. A cambio, alguna vez hará falta un ⌘Z más para llegar a un cambio antiguo de la tipografía.
- **b)** Se queda como hoy.

**Recomiendo la a.** Es lo que significa un solo orden para todo. Sustituye esta frase de la regla que ya aprobaste: «“Lo último” termina con el siguiente cambio de la tipografía (una edición, un deshacer, un rehacer o el guardado de un agente)». Lo demás de esa regla sigue igual: esos pasos terminan al cambiar de modo, de sección del Tester, de máster o de tipografía.

**2. Volver a una generación anterior, ¿es algo que se puede deshacer?**
Hoy, en el Criadero, ⌫ y ⌘Z hacen lo mismo: ir una generación atrás.
- **a)** Sí. ⌫ va atrás y ⌘Z deshace lo último. Si pulsas ⌫ tres veces para mirar, un solo ⌘Z te devuelve a donde estabas trabajando. A cambio, las dos teclas dejan de ser la misma.
- **b)** No. Volver atrás no cuenta como paso, y ⌘Z desharía la última camada que creaste, aunque no la estés viendo.

**Recomiendo la a.**

**3. Si deshaces una variante aplicada y luego creas otra camada, ¿«Rehacer» puede volver a aplicar aquella variante?**
Es algo nuevo, porque hoy las teclas no rehacen una variante en el Criadero.
- **a)** No. Al crear otra camada empiezas otro camino, y lo que habías deshecho ya no se rehace, como en cualquier editor. Si solo miras otra generación u otro peso, sí se puede rehacer.
- **b)** Sí. Lo diría el botón, pero cambiaría tu tipografía con algo que ya habías dejado atrás.

**Recomiendo la a.**

## Lo que además cambia, sin nada que decidir

- **Lo que hoy se pierde en el Criadero, vuelve.** Se podrá deshacer una camada al azar. También las generaciones que se descartan al crear una camada desde una anterior.
- **Con la pluma en la mano,** el botón quitará el último nodo, igual que la tecla. Hoy deshace la última edición de la letra. Y ese nodo se podrá rehacer.
- **En el mensaje de que un agente guardó,** «Deshacer» deshará ese guardado y nada más. Hoy, si después has cambiado algo, deshace lo tuyo. Si ya no puede hacerlo, el botón desaparece y el mensaje se queda. No lleva textos nuevos y va antes que lo demás.

## Los textos

Lo que va entre llaves cambia en cada caso. Ninguno es para un caso especial: el número, la variante y el grupo se rellenan solos, y las palabras son las mismas del botón que hace esa acción. **Mientras los botones no estrenen los nombres que ya decidiste, el paso dirá lo que diga el botón ese día:** por ejemplo, «Nueva tirada» en vez de «Otra camada al azar», o «Color» en vez de «Grosor y contraste».

### Nuevos

Son nombres de pasos. Se leen al pasar por los botones de arriba («Deshacer: Nueva camada, generación 2 (⌘Z)»), en la paleta y, salvo el último, en el mensaje («Se deshizo: Nueva camada, generación 2.»).

| N.º | Cuándo | Español | Inglés | Id |
| --- | --- | --- | --- | --- |
| 1 | Creaste una camada | Nueva camada, generación {n.º} | New set, generation {no.} | `breeding.step.bred` |
| 2 | Pediste otra camada de los mismos padres | Otra camada al azar, generación {n.º} | Another set at random, generation {no.} | `breeding.step.rerolled` |
| 3 | Fuiste a otra generación | Ir a la generación {n.º} | Go to generation {no.} | `breeding.step.went` |
| 4 | Cambiaste cuánto cambian las variantes | Cuánto cambian: {Poco / Medio / Mucho} | Amount of change: {Less / Medium / More} | `breeding.step.amount` |
| 5 | Dejaste algo fijo | Dejar fijo: {grupo o letra} | Keep {group or letter} fixed | `breeding.step.kept` |
| 6 | Dejaste de fijarlo | Dejar de fijar: {grupo o letra} | Stop keeping {group or letter} fixed | `breeding.step.freed` |
| 7 | Tienes la pluma en la mano | Último nodo | Last point | `glyphEditor.step.point` |

El 7 no lleva mensaje, porque el nodo se quita a la vista. Los del Criadero sí, porque dos camadas se parecen mucho y no siempre se nota que algo volvió.

### Cambiados

| N.º | Dónde sale | Antes | Ahora | Inglés: antes → ahora | Id |
| --- | --- | --- | --- | --- | --- |
| 8 | Barra de abajo del Criadero, ya aprobado. Solo cambia este trozo | ⌫ o ⌘Z generación anterior | ⌫ generación anterior · ⌘Z deshacer | ⌫ or ⌘Z previous generation → ⌫ previous generation · ⌘Z undo | `breeding.keys.hint` |
| 9 | Al pasar por el botón de crear camada, ya aprobado. Solo cambia la frase final, que sale si hay generaciones posteriores | Las generaciones posteriores a esta se descartan, y no se puede deshacer. | Las generaciones posteriores a esta se descartan; «Deshacer» las devuelve. | The generations after this one are discarded, and that can’t be undone. → The generations after this one are discarded; “Undo” brings them back. | `breeding.breed.hint` |
| 10 | Al pasar por «Atrás», en el Criadero | Generación anterior (⌫ o ⌘Z) | Generación anterior (⌫) | Previous generation (⌫) | `breeding.generation.previous.action` |
| 11 | Al pasar por «Aplicar», en el Criadero. Es el texto que ya aprobaste, que entra ahora porque el de hoy promete que ⌘Z devuelve la variante, y puede tocarle antes a otra cosa | Cambia la pieza por la elegida en un solo paso: «Deshacer» en el aviso, o ⌘Z, la devuelve con esta camada | Cambia tu {pieza / tipografía} por la variante elegida. Se puede deshacer. | Changes your {piece / typeface} to the variant you picked. You can undo it. | `breeding.apply.button.hint` |

Con el 9 ya no hace falta la pregunta que estaba prevista, «¿Crear una camada nueva desde aquí? Se descartarán las generaciones posteriores.». **Recomiendo quitarla:** es mejor poder deshacer que tener que confirmar.

### Quitados

| N.º | Dónde salía | Texto de hoy | Texto que habías aprobado para sustituirlo | Por qué sobra | Id |
| --- | --- | --- | --- | --- | --- |
| 12 | Criadero de una tipografía, al pulsar «Deshacer» en el mensaje de una variante aplicada | La fuente cambió después de aplicar «{paso}»: deshazlo con ⌘Z. | No se deshizo: después hiciste otros cambios. ⌘Z deshace primero esos y luego «{paso}». (Not undone: you made other changes afterwards. ⌘Z undoes those first, then “{step}”.) | El botón desaparece cuando ya no puede hacerlo, así que nadie llega a leerlo | `breeding.undo.blocked.toast` |
| 13 | Lo mismo, en el Criadero de una pieza | La pieza cambió después de aplicar «{paso}»: deshazlo con ⌘Z en el lienzo. | El mismo | Lo mismo | el mismo |

### Los que no cambian

«Deshacer: {paso} (⌘Z)», «Rehacer: {paso} (⇧⌘Z)», «Se deshizo: {paso}.», «Se rehízo: {paso}.» y la hoja de atajos. Ahora son verdad también en el Criadero y con la pluma. En Windows y Linux se lee Ctrl en lugar de ⌘.
