# The Nature of Code × Font Lab: análisis de aprovechamiento

Fecha: 2026-12-21. Alcance: el motor orgánico de Espina (`packages/engine/src/styles/organic/`) y el módulo de lettering (`packages/lettering/`). La extensión a todas las familias (lectura, industriales, de marca, display, góticas y futuras) está en `naturaleza-para-todas-las-familias.md`, que sustituye a este documento en ese punto.

## 0. Veredicto

El libro sirve, pero no como fuente de estéticas nuevas. Su valor está en tres herramientas concretas que atacan los tres problemas reales que tenemos hoy:

| Problema actual (medido) | Herramienta del libro | Veredicto |
|---|---|---|
| Las ramas invaden las contraformas: E→«6», s→«8», el Regular se ve recargado a 48 px | Fuerzas y steering (caps. 2 y 5): repulsión y evasión de obstáculos | **Probar primero** (spike A) |
| Lotería de semillas: 121 de 162 formas necesitan una semilla buscada entre 150 y 400 candidatas | Selección interactiva y genotipo/fenotipo (cap. 9) | **Después del spike A**, sobre un genotipo continuo y nunca sobre la semilla |
| El temblor es una sinusoide de una sola frecuencia: regular y mecánico | Ruido de Perlin multi-octava (cap. 0) | **Probar** (spike B), barato |
| El WOFF2 variable pesa 2,74 MB | Nada | El libro no ayuda |

L-systems y partículas: o ya los tenemos o no encajan con una fuente variable. **Corrección (revisión adversarial, §9 de `naturaleza-para-todas-las-familias.md`):** descartar autómatas celulares, redes neuronales y neuroevolución fue un error de método, porque se juzgó por las demos del libro y no por el potencial de cada técnica. Las tres tienen usos concretos aquí.

## 1. El libro (datos verificados)

- *The Nature of Code*, Daniel Shiffman, edición 2024 basada en p5.js (No Starch Press, ISBN 978-1-7185-0370-0). La edición de 2012 usaba Processing.
- **Capítulos:** 0 Aleatoriedad, 1 Vectores, 2 Fuerzas, 3 Oscilación, 4 Sistemas de partículas, 5 Agentes autónomos, 6 Librerías de física, 7 Autómatas celulares, 8 Fractales, 9 Computación evolutiva, 10 Redes neuronales, 11 Neuroevolución, y un apéndice de diseño de criaturas.
- **Contenido verificado que nos importa:**
  - Cap. 0: caminatas aleatorias, distribución gaussiana, distribuciones a medida por aceptación-rechazo (Monte Carlo) y ruido de Perlin en 1D y 2D, con octavas.
  - Cap. 3: muelles con la ley de Hooke.
  - Cap. 5: seek, arrive, wander, contención, campos de flujo, seguimiento de trayectorias, flocking y quadtrees.
  - Cap. 8: recursión, árboles deterministas y estocásticos y L-systems deterministas. Las reglas estocásticas solo se mencionan como ejercicio.
  - Cap. 9: genotipo y fenotipo, función de aptitud, cruce, mutación y **selección interactiva**, es decir, el usuario como función de aptitud (ejemplo 9.4).
- **No contiene** colonización de espacio ni reacción-difusión, al menos en los capítulos 7 y 8 que se leyeron. No hay que atribuirle esas técnicas.
- **Licencia:**
  - El texto es CC BY-NC-SA 4.0 (no comercial y compartir igual).
  - La licencia del código de la edición 2024 **no está confirmada**: el repositorio no publica un LICENSE.
  - La edición de 2012 tenía el código bajo LGPL 2.1.
  - **Regla para nosotros:** usar las ideas, que no se pueden registrar con copyright, y no portar código de los ejemplos. Nuestras fuentes pueden salir con OFL o con licencia comercial, y no conviene arrastrar dudas de licencia.

Fuentes: natureofcode.com (introducción, `/random/`, `/oscillation/`, `/autonomous-agents/`, `/physics-libraries/`, `/cellular-automata/`, `/fractals/`, `/genetic-algorithms/`, `/credits/`) y github.com/nature-of-code/noc-book-2023.

## 2. El criterio que discrimina: dos objetivos con restricciones opuestas

Decir que «todo el libro es útil» no es riguroso. Lo que separa lo aprovechable de lo que no son las restricciones de cada destino.

**Motor de Espina (fuente variable)**
- **Topología fija.** Cada glifo tiene un número fijo de contornos y segmentos en todos los masters; los parámetros solo mueven puntos (`organism.ts:15`, test en `organic.test.ts:32`). Sin eso no hay interpolación.
- **Determinismo.** La misma entrada produce la misma salida en el servidor y en el navegador. El hash y el PRNG son propios (`brush.ts:11-22`).
- **Continuidad en los parámetros.** Entre masters, los puntos deben moverse de forma suave. Si un proceso cambia de decisión discreta a mitad del eje («gira a la izquierda» frente a «gira a la derecha»), la mezcla salta o se cruza.
- **El control de organicidad tiene que cumplirse en las esquinas y en las mezclas intermedias.**

⇒ **Solo son admisibles técnicas que desplazan puntos existentes.** Agentes que nacen y mueren, partículas con población variable o simulaciones con un número de iteraciones dependiente de los datos quedan fuera, salvo que se ejecuten una sola vez y su resultado se congele como geometría base.

**Lettering**
- No interpola: cada pieza es única.
- Sí tiene presupuestos de puntos y de tiempo, y exige determinismo (semilla y mismo resultado).

⇒ Aquí sí caben sistemas emergentes, como relajación física, partículas o agentes, siempre dentro del presupuesto.

## 3. Lectura capítulo por capítulo

| Cap. | Técnica | Espina (topología fija) | Lettering | Estado en el código |
|---|---|---|---|---|
| 0 | Ruido de Perlin multi-octava | **Probar.** Reemplaza la sinusoide del temblor sin cambiar el número de puntos | **Probar.** Reemplaza los tres senos sumados del `warpField` | `wobble` (`engine brush.ts:104`) y `tremor` (`lettering brush.ts:16`) son senos de una sola frecuencia |
| 0 | Distribuciones a medida (aceptación-rechazo) | Útil para el reparto de ángulos y largos de rama según la gramática de §2 del análisis de Espina | Igual | Hoy son `mix(a, b, rnd)` uniformes |
| 1–2 | Vectores y fuerzas como campos | **Adoptar como campo de desplazamiento:** repulsión de contraformas aplicada a puntos fijos | **Adoptar** | Ya existe: el motor no tiene evasión de contraformas; el lettering solo invierte el lado o descarta la rama (`letter.ts:125`) |
| 3 | Oscilación y muelles (Hooke) | Marginal | Relajación de telarañas y membranas (opcional) | Las telarañas ya se ven tensas tras la ronda 4 |
| 4 | Sistemas de partículas | Descartar (población variable) | Opcional: esporas y polvo como ornamento | No hay código de partículas |
| 5 | Steering: evasión, contención, seguimiento de trayectorias | **El concepto, sí; el agente, no.** Se aplica como fuerza integrada en un número fijo de pasos sobre puntos fijos | **Adoptar** en el crecimiento de ramas: seek hacia el exterior y huida de las contraformas | Está en el corazón del problema de legibilidad |
| 6 | Física (Matter.js, Toxiclibs) | Descartar la dependencia | Descartar la dependencia; un Verlet propio son unas 50 líneas | Sin uso |
| 7 | Autómatas celulares (incluida la reacción-difusión, que es un AC continuo) | No para contornos interpolables | **Nicho:** textura del grabado y la plata, acabados de impresión, fuentes pixel | Sin uso (ver la revisión adversarial) |
| 8 | Recursión y L-systems | **Ya lo tenemos:** ramificación recursiva en 3 niveles (`organism.ts:250-286`) | Igual (`letter.ts:84-126`) | El libro no aporta más allá de lo implementado |
| 9 | Genotipo/fenotipo, aptitud, cruce, mutación | **Sí, sobre un genotipo continuo**, nunca sobre la semilla entera | Sí | Hoy es búsqueda exhaustiva de semillas (`scripts/espina.ts:200-212`) |
| 9 | **Selección interactiva** | **Adoptar** en el dashboard | **Adoptar** | Encaja con el flujo actual de variaciones y propuestas |
| 10–11 | Redes neuronales y neuroevolución | **Redes neuronales sí, como percepción** (reconocimiento y confusión), nunca como generador de contornos | **Neuroevolución sí, vía CPPN** (genotipo de campos con localidad para el Criadero) | El detector de plantilla no captó E/6 y S/5 en Espina; ver la revisión adversarial |

## 4. Diagnóstico del motor actual a la luz del libro

1. **La legibilidad se arregla a mano porque no hay una fuerza que proteja las contraformas.**
   - En el motor, la densidad solo baja con el peso (`organism.ts:39`). Ningún mecanismo espacial impide que una rama cruce la contraforma de la E o de la S. No encontré lógica de evasión en `organism.ts` ni en `dress.ts`; `depthIn` solo decide cuándo una rama asoma de su madre.
   - En el lettering, `growBranch` invierte el lado o descarta la rama si entra en una zona protegida. Es una decisión discreta: funciona en una pieza única, pero en una fuente variable rompería la continuidad.
   - Los arreglos de las rondas 3 y 4 (rediseñar la E, la S y la Q) fueron correctos, pero tratan el síntoma.
2. **La lotería de semillas es un síntoma de falta de control, no de falta de búsqueda.**
   - `scripts/espina.ts` prueba hasta 150 o 400 semillas por forma y se queda con la primera que pasa el control en todas las esquinas. 121 de 162 formas dependen de eso.
   - Una semilla entera no tiene localidad: la semilla 41 no se parece a la 42, así que mutarla o cruzarla, como enseña el capítulo 9, no tiene sentido.
   - El genotipo correcto ya existe a medias en las sobreescrituras por sitio de `branch` (`site.ang`, `site.len`, `site.w`, `site.bend`).
3. **El temblor es mecánico.**
   - Ambos módulos usan `amp · sin(2π·s/λ + fase)`: una onda de frecuencia única y amplitud constante.
   - El ojo detecta esa periodicidad en trazos largos, y la referencia no la tiene.
   - El ruido de Perlin 1D con 2–3 octavas da un temblor no periódico con el mismo número de puntos. Si se muestrea en la longitud de arco, igual en todos los masters, es continuo por construcción.
4. **El peso del archivo no es asunto del libro.**
   - Lo dominan la cantidad de contornos (telarañas, hilos, nidos) y las variantes `calt`, `ss02` y `swsh`.
   - Se ataca con presupuesto de puntos por nivel, una versión estática para web y quizá una fuente «Texto» sin el nivel 3 de hilos. No hace falta simulación.

## 5. Lente de diseño de autor

- **Riesgo principal: la estética genérica de «sketch de Processing».** Flocking, curvas de Perlin y redes de partículas son reconocibles al instante y diluyen la voz de autor. El libro debe aportar *mecanismos* para cumplir la gramática ya escrita en `analisis-espina.md` (nodo, cintura, látigo, membranas, tres escalas, §8), no estéticas nuevas. Toda propuesta se juzga contra la referencia y la lista §8, no contra las demos del libro.
- **El diseñador escribe las fuerzas y el algoritmo las ejecuta.** Esa es la versión autoral de la generatividad. Un campo de contraformas con «fuerza» y «alcance» es un control de diseño legible: dice «aquí no crece nada», igual que un tipógrafo protege el blanco interno. Es mejor que una semilla, que es opaca.
- **La selección interactiva preserva la autoría.** En el capítulo 9 el usuario es la función de aptitud. Encaja con el principio del laboratorio, «el diseñador es dueño de la fuente»: el sistema propone una camada de 9 a 16 variantes, el diseñador elige padres y la genealogía queda en el historial de propuestas. Así el «gusto» lo pone una persona y no un número.
- **GROW como tiempo.** El eje GROW ya funciona como el tiempo de un crecimiento, con brotes latentes en 0. Formalizarlo como «tiempo de simulación grabado» da un modelo mental claro para el diseñador y para las animaciones de proceso. La aportación del libro aquí es conceptual (caps. 1–3), no de código.

## 6. Lente de ingeniero principal

1. **Fuerzas como campos de desplazamiento, no agentes.**
   - Para el motor, la forma admisible es `p' = p + Σ campos(p, params)` aplicada a los puntos ya muestreados, con un número fijo de pasos de integración (por ejemplo, 8) y una amplitud continua en los parámetros.
   - Nada de ramificar, inventar ni descartar puntos. Así se conservan la topología, el determinismo y la continuidad entre masters.
2. **Endurecer el control antes de optimizar contra él.** Cualquier optimizador, también el genético, explotará los huecos del control de organicidad. Tiene tres conocidos:
   - mide las curvas del motor y no la fuente compilada;
   - la regla que salta tramos puede quedarse corta al medir (el agente de lettering lo vio en la diagonal);
   - la ronda 4 duplicó el presupuesto de contornos para las ligaduras.

   Hay que corregirlos y añadir una medida de legibilidad (confusables E/6, S/5, O/Q, I/l a 48 px con un clasificador simple o un OCR existente) **antes** de cualquier búsqueda automática.
3. **Sin dependencias del libro.**
   - p5.js, Matter.js y Toxiclibs.js exigen DOM o bucles de tiempo real que no encajan en paquetes TS puros y deterministas.
   - Implementaciones propias pequeñas y testeadas: ruido 1D, unas 40 líneas; Verlet, unas 50; campo de repulsión, unas 30.
4. **Determinismo entre motores de JavaScript.**
   - Seguir con PRNG propio y sin `Math.random`.
   - Número de iteraciones fijo, nunca «hasta converger».
   - Cuantizar la salida a unidades de fuente; eso absorbe las diferencias mínimas de `Math.sin` entre V8 y JavaScriptCore.
5. **Rendimiento.**
   - La vista previa del dashboard regenera glifos al mover un control. Un campo sobre unos 2.000 puntos por glifo con 8 pasos cabe en el presupuesto si se cachea por glifo y por parámetros.
   - El genético va fuera de línea o en un worker, nunca en el hilo de la interfaz.
6. **Pruebas.**
   - Las de topología ya existentes.
   - Una prueba de propiedad («para todo punto del espacio de diseño, ninguna rama entra en la contraforma»).
   - Renders de referencia de E, S, Q y 5 a 48 px.
   - El control de organicidad en las 4 esquinas y 5 mezclas.

## 7. Plan propuesto (spikes con criterio de aceptación)

**Spike A: campo de contraformas (caps. 2 y 5).** Prioridad alta.
- **Qué:** un campo de repulsión por glifo definido por las contraformas del esqueleto, que ya existen en el lettering (`Counter`) y habría que declarar en el motor. Desplaza los puntos de ramas e hilos hacia fuera con una caída suave. En el lettering sustituye a «invertir o descartar».
- **Aceptación:**
  - E, S, Q y 5 legibles a 48 px en el Regular.
  - 0 fallos de organicidad en las esquinas y mezclas.
  - El test de topología pasa.
  - Las formas que necesitan semilla buscada bajan de 121 a menos de 60.
  - Render comparativo antes/después revisado por el diseñador.

**Spike B: temblor con ruido coherente (cap. 0).** Prioridad media, coste bajo.
- **Qué:** ruido de gradiente 1D determinista con 2–3 octavas, muestreado en la longitud de arco, en lugar del seno de `wobble` y `tremor`.
- **Aceptación:**
  - Tramos rectos iguales o mejores.
  - Mismo número de puntos.
  - Juicio visual contra la referencia: el trazo se ve menos mecánico.

**Después: «Criadero», selección interactiva (cap. 9).**
- **Qué:** un modo del dashboard que genera una camada de variantes de un glifo o de una pieza de lettering sobre un genotipo continuo (parámetros de sitio por rama, campo e intensidades). El diseñador elige uno o dos padres; cruce y mutación generan la siguiente camada, y cada elección queda como propuesta en el historial.
- **Aceptación:** el diseñador llega en 5 generaciones o menos a una forma que acepta, sin escribir números.
- **Requisito:** el spike A y el control endurecido.

**Opcional:** relajación tipo Verlet para telarañas y membranas del lettering (cap. 3, muelles). Hoy es marginal, porque la ronda 4 ya las dejó tensas.

**Descartado:** las dependencias de física. Los autómatas celulares, las redes neuronales y la neuroevolución quedan **reclasificados** (ver §9 de `naturaleza-para-todas-las-familias.md`).

## 8. Lo que el libro no cubre y conviene saber

- **Colonización de espacio** (Runions et al., 2007) y **crecimiento diferencial** son las técnicas de referencia para ramificación y bordes orgánicos. **No están en el libro.** Si el spike A se queda corto, son el siguiente paso, con las mismas restricciones: en el motor, solo como geometría base congelada.
- Espaciado, kerning, métricas, ingeniería OpenType, hinting y tamaño de archivo quedan fuera de su alcance.
