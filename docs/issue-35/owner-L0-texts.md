# Lo que hace falta que decidas

Son seis preguntas y 21 textos. Todo es para cuando algo falla; en el uso normal no se nota, y tus proyectos guardados no cambian de formato. Si estás de acuerdo con todo, basta con «ok a las seis y a los textos».

## Las preguntas

**1. Si se daña la unión entre una redonda y su cursiva, ¿qué hace el laboratorio?**
Un archivo pequeño une cada redonda con su cursiva. Si se daña, por ejemplo al juntar dos ramas de Git, hoy el laboratorio cree que no hay cursiva, deja crear otra y la primera se queda suelta.
- **a)** La rehace él solo cuando el archivo dañado todavía demuestra cuál era la otra mitad, y guarda aparte ese archivo. Si no hay prueba, se detiene, te dice cuáles pueden ser y las unes tú (texto 8). Que dos se llamen igual no cuenta como prueba. Solo se detiene crear o unir cursivas; lo demás sigue funcionando.
- **b)** Se queda como hoy.

**Recomiendo la a.**

**2. Si la carpeta de proyectos que indicaste no existe, ¿el laboratorio arranca?**
Solo afecta a quien usa `FONTLAB_PROJECTS_DIR`. Hoy crea ahí una carpeta nueva con una tipografía de ejemplo; si lo que pasaba era que el disco estaba desconectado, acabas con dos carpetas que hay que juntar a mano.
- **a)** No arranca y lo dice (texto 10). A cambio, si la carpeta es nueva, la creas tú antes.
- **b)** La crea, como hoy.

**Recomiendo la a.**

**3. ¿Cuánto puede tardar el laboratorio en parar?**
Normalmente para en menos de una décima de segundo. Solo tarda si otro programa, como un antivirus, retiene los archivos mientras se guarda.
- **a)** Hasta 8 s para parar, y hasta 9 s de espera para el que arranca detrás.
- **b)** Menos tiempo (5 y 6 s), con el riesgo de cortar un guardado que iba a terminar.

**Recomiendo la a.**

**4. Si la tipografía del laboratorio ya no es la que tenías abierta, ¿te pregunta antes de escribir encima?**
Este fallo existe hoy. Si los archivos cambian por debajo (una copia antigua, otra rama de Git), al guardar o al aceptar una propuesta se puede borrar la otra versión sin avisar, porque solo se compara el número de revisión.
- **a)** Se compara también el contenido. Si no coincide y tenías cambios sin guardar, eliges tú con cuál quedarte (texto 1). Si no tenías ninguno, se abre la del laboratorio y la que veías queda en una instantánea, salvo que ya esté en su historial. A cambio, alguna vez puede preguntarte de más.
- **b)** Se queda como hoy.

**Recomiendo la a, y que vaya antes que todo lo demás:** es el único de los seis que puede borrar trabajo sin que nadie se entere.

**5. Si el laboratorio responde pero no puede leer su carpeta, ¿el aviso de que no hay conexión se queda fijo?**
Hoy aparece y desaparece cada 9 s.
- **a)** Se queda fijo, con el motivo, hasta que se pueda trabajar. Entonces se quita solo y se guarda lo pendiente.
- **b)** Se queda como hoy.

**Recomiendo la a.**

**6. ¿Qué ves cuando un guardado tarda?**
Hoy se corta a los 15 s y se da por fallido, aunque el laboratorio lo haya terminado.
- **a)** A los 5 s dice que tarda más de lo normal (texto 19) y sigue esperando, hasta 60 s, mientras el laboratorio dé señales. Si deja de darlas, sale el aviso de siempre en unos 15 s.
- **b)** Se queda como hoy.

**Recomiendo la a.**

## Los textos

Lo que va entre llaves cambia en cada caso. Donde hay varios finales en negrita, solo sale el que toca, sin ese encabezado. Si en el texto 1 no hay diferencias que contar, la frase acaba en «aquí». El texto 8 nombra el botón como se llama hoy, «Unir con su redonda…»; cuando pase a llamarse «Emparejar con su redonda…», cambiará con él.

| N.º | Dónde y cuándo sale | Español | Inglés |
| --- | --- | --- | --- |
| 1 | En la franja de conflicto, cuando la versión del laboratorio es distinta y no es más nueva que la tuya | El laboratorio tiene ahora otra versión de esta tipografía (revisión {n.º}), que no viene de la que tenías aquí: {n} diferencias. | The lab now has another version of this typeface (revision {no.}), which doesn’t come from the one you had here: {n} differences. |
| 2 | Aviso breve, una vez: no tenías nada sin guardar y el laboratorio vuelve con otra versión | El laboratorio tiene ahora otra versión de «{tipografía}». La que tenías aquí está entre las instantáneas de este navegador, que solo guarda las 20 últimas. | The lab now has another version of “{typeface}”. The one you had here is among this browser’s snapshots, which keep only the last 20. |
| 3 | En el Tester: el nombre de esa instantánea | Lo que tenías aquí, {fecha y hora} | What you had here, {date and time} |
| 4 | No sale en pantalla. Lo recibe un programa que intenta guardar sobre otra versión | Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada. | This was made on another version of the document. Read it again before you save. Nothing was changed. |
| 5 | Aviso breve al aceptar una propuesta, si no se puede leer el historial | **Una revisión:** No se sabe si «{propuesta}» ya se aplicó, porque no se puede leer «{archivo}». Ahora no se aplicó nada. Vuelve a intentarlo. Si sigue igual, mira si el cambio ya está hecho; si no lo está, rechaza la propuesta y pide otra.<br>**La carpeta:** No se sabe si «{propuesta}» ya se aplicó, porque no se puede leer la carpeta «{archivo}». Ahora no se aplicó nada. Comprueba que el laboratorio pueda leer esa carpeta y vuelve a intentarlo. | **A revision:** The lab can’t tell whether “{proposal}” was already applied, because “{file}” can’t be read. Nothing was applied now. Try again. If it stays the same, look whether the change is already there; if it isn’t, reject the proposal and ask for another.<br>**The folder:** The lab can’t tell whether “{proposal}” was already applied, because the folder “{file}” can’t be read. Nothing was applied now. Check that the lab can read that folder, then try again. |
| 6 | En pantalla y para los agentes: la carpeta de proyectos estaba y ya no está, o se quedó vacía | La carpeta de proyectos no está en su sitio, o está vacía. Puede que su disco se haya desconectado o que alguien la haya movido. El laboratorio no ha borrado nada. Devuélvela a su sitio y podrás seguir. Si la moviste a propósito, para el laboratorio y arráncalo con la ruta nueva en FONTLAB_PROJECTS_DIR. Si la vaciaste a propósito, basta con pararlo y arrancarlo. | The projects folder isn’t in its place, or is empty. Its disk may have been disconnected, or somebody may have moved it. The lab has deleted nothing. Put it back and you can go on. If you moved it on purpose, stop the lab and start it with the new path in FONTLAB_PROJECTS_DIR. If you emptied it on purpose, just stop it and start it again. |
| 7 | Aviso sobre el trabajo, con el botón «Descargar copia»: la tipografía abierta no está en el laboratorio ni en la papelera | «{tipografía}» ya no está en el laboratorio, y tampoco en la papelera. La tipografía sigue entera en esta ventana: descarga una copia antes de cerrarla. | “{typeface}” is no longer in the lab, nor in the Trash. The typeface is still whole in this window: download a copy before you close it. |
| 8 | En el diálogo de la cursiva, si el laboratorio no pudo rehacer la unión (pregunta 1) | No se sabe si «{tipografía}» ya tiene pareja, porque no se puede leer «{archivo}». No se creó ni se cambió nada, y lo demás sigue funcionando.<br>**El archivo no se deja leer:** Comprueba que el laboratorio pueda leer ese archivo y vuelve a intentarlo.<br>**Está dañado y hay candidatas:** Su pareja puede ser «{una}» o «{otra}». Abre la que sea y elige «Unir con su redonda…»; si está en la papelera, restáurala antes.<br>**Su cursiva está unida a otra:** Su cursiva es «{cursiva}», pero ahora está unida a «{otra redonda}», que puede ser una copia de esta tipografía. Si lo es, muévela a la papelera y vuelve a intentarlo. | The lab can’t tell whether “{typeface}” already has a pair, because “{file}” can’t be read. Nothing was created or changed, and everything else still works.<br>**The file can’t be read:** Check that the lab can read that file, then try again.<br>**It is damaged and there are candidates:** Its pair may be “{one}” or “{another}”. Open the right one and choose “Pair with its upright…”; if it is in the Trash, restore it first.<br>**Its italic is paired with another:** Its italic is “{italic}”, but it is now paired with “{another upright}”, which may be a copy of this typeface. If it is, move it to the Trash and try again. |
| 9 | En la papelera, al restaurar una tipografía | No se pudo restaurar «{tipografía}», porque no se puede leer «{archivo}». Sigue en la papelera. Comprueba que el laboratorio pueda leer ese archivo y vuelve a intentarlo. | “{typeface}” couldn’t be restored, because “{file}” can’t be read. It is still in the Trash. Check that the lab can read that file, then try again. |
| 10 | En la terminal: `FONTLAB_PROJECTS_DIR` nombra una carpeta que no existe (pregunta 2) | [font-lab] la carpeta de proyectos «{ruta}» no existe, y es la que dice FONTLAB_PROJECTS_DIR. Conecta su disco o corrige la ruta. Si es una carpeta nueva, créala antes de arrancar. | [font-lab] the projects folder “{path}” does not exist, and FONTLAB_PROJECTS_DIR names it. Connect its disk or correct the path. If it is a new folder, create it before you start. |
| 11 | En la terminal: otro laboratorio ya usa ese puerto | [font-lab] ya hay un laboratorio{ (solo lectura), si lo es} en {dirección}, {con esta misma carpeta de proyectos / con otra carpeta de proyectos / y no dice con qué carpeta de proyectos}.<br>**Con otra carpeta:** Páralo y vuelve a arrancar, o ten los dos: arranca este con PORT=&lt;número&gt;. Tus agentes siguen con el laboratorio que diga su FONTLAB_URL: para traerlos aquí, mira «Solución de problemas» en README.es.md.<br>**Con la misma, o si no lo dice:** Páralo y vuelve a arrancar. Dos laboratorios con una misma carpeta de proyectos pueden perder lo que guardas. | [font-lab] a lab{ (read-only), if it is} is already running at {address}, {on this same projects folder / on another projects folder / and it does not say on which projects folder}.<br>**On another folder:** Stop it and start again, or have both: start this one with PORT=&lt;number&gt;. Your agents go on with the lab that their FONTLAB_URL names: to bring them here, see “Troubleshooting” in README.md.<br>**On the same one, or if it does not say:** Stop it and start again. Two labs on one projects folder can lose what you save. |
| 12 | En la terminal: el puerto está ocupado y nadie responde | [font-lab] el puerto {puerto} está ocupado y no responde. Se espera {n} segundos, por si aún lo tiene un laboratorio que acaba de parar… | [font-lab] port {port} is in use and does not answer. Waiting {n} seconds, in case a lab that has just stopped still holds it… |
| 13 | En la terminal: el puerto lo tiene otro programa | [font-lab] otro programa está usando el puerto {puerto}. Ciérralo, o arranca el laboratorio con PORT=&lt;número&gt; y cambia FONTLAB_URL para tus agentes: mira «Solución de problemas» en README.es.md. | [font-lab] port {port} is in use by another program. Close it, or start the lab with PORT=&lt;number&gt; and change FONTLAB_URL for your agents: see “Troubleshooting” in README.md. |
| 14 | En la terminal: esa dirección no sirve | [font-lab] no se puede escuchar en {host}:{puerto}. Revisa HOST y PORT. | [font-lab] cannot listen on {host}:{port}. Check HOST and PORT. |
| 15 | En la terminal: `PORT` no es un puerto | [font-lab] PORT es «{valor}», que no es un puerto: escribe un número entero del 1 al 65535. | [font-lab] PORT is “{value}”, which is not a port: write a whole number from 1 to 65535. |
| 16 | En la terminal: cualquier otro fallo al arrancar | [font-lab] el laboratorio no pudo arrancar: {motivo} | [font-lab] the lab could not start: {reason} |
| 17 | Aviso breve al aceptar una propuesta que ya se había aplicado | «{propuesta}» ya se había aplicado, en la revisión {n.º}. No se volvió a aplicar y no cambió nada. | “{proposal}” had already been applied, in revision {no.}. It was not applied again, and nothing was changed. |
| 18 | No sale en pantalla. Lo recibe un programa que envía demasiado | La petición es demasiado grande: el límite es de 1 KB. | The request is too large: the limit is 1 KB. |
| 19 | Junto al nombre, en lugar de «Guardando…», a los 5 s sin respuesta (pregunta 6) | Guardando… Tarda más de lo normal; tus cambios siguen aquí. | Saving… It is taking longer than usual; your changes are still here. |
| 20 | En el menú de tipografías, con «Reintentar»: la lista no se pudo volver a leer | La lista de tipografías puede no estar al día: no se pudo volver a leer. | The list of typefaces may be out of date: it couldn’t be read again. |
| 21 | En una pieza cuya tipografía no está en la lista, con «Reintentar» | Esta pieza usa la tipografía «{tipografía}», que no está en la última lista que se pudo leer. Puede que esa lista no esté al día. | This piece uses the typeface “{typeface}”, which isn’t in the last list that could be read. That list may be out of date. |
