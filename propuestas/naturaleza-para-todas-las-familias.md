# Naturaleza para todas las familias

Diseño de una capa de simulación que sirva a cualquier familia de Font Lab: orgánica o mecánica, experimental o formal, de lectura o de marca, y a las que existan en el futuro. Amplía `analisis-nature-of-code.md`, que se centraba en Espina. Fecha: 2026-12-21.

## 0. Tesis

Simular la naturaleza en tipografía no significa dibujar enredaderas. Una letra existe dentro de seis sistemas físicos, y cada uno se puede simular:

| Naturaleza | Qué se simula | Qué produce | Familias |
|---|---|---|---|
| **El ojo** | Percepción: desenfoque a distancia de lectura, crowding, sensibilidad al contraste | Medidas de color tipográfico, confusión entre letras y blanco percibido | **Todas**: es la base de lo demás |
| **El medio** | Tinta que se expande, luz que irradia, píxeles que muestrean | Trampas de tinta, eje de grado para modo oscuro, tamaño óptico derivado | Lectura, industriales y de marca |
| **La materia** | Elasticidad: varillas con energía de curvatura mínima; restricciones | Curvas G2 de tensión controlada y coherencia de familia | Industriales, geométricas y de marca |
| **La mano** | Cinemática de una herramienta de escritura con masa y amortiguación | Modulación del trazo y comportamiento de terminales y entradas | Humanistas, caligráficas, góticas y de marca |
| **El azar con estructura** | Ruido coherente, distribuciones de ruido azul y alternancia sin repetición | Imperfección controlada, alternativas y ornamentos sin grumos | Desde amplitud 0 (industrial) hasta la máxima (experimental) |
| **La vida** | Crecimiento y evolución | Ramas, telarañas, membranas, mapas de diseño y selección interactiva | Crecimiento: experimentales. Evolución: **todas** |

El libro de Shiffman cubre bien la vida, el azar y los fundamentos de la mano y la materia (vectores, fuerzas, muelles, agentes). El ojo y el medio vienen de la investigación en legibilidad y de la práctica de las fundiciones, y son lo que hace que esta capa valga para una fuente de lectura de alta precisión.

## 1. Estado actual por familia (leído del código)

| Aspecto | Cómo está hoy | Alcance |
|---|---|---|
| Interfaz de librería | No existe. Hay un `if` por librería en `glyphDefs` (`project.ts:95-102`) y un kit propio en cada una | — |
| Espaciado | Fórmulas por tipo de lado (asta / redondo / diagonal / abierto) con ratios fijos: sans en `build.ts:23` (1 / 0,62 / 0,18 / 0,5); fractura en `styles/fractura/kit.ts:135`; elastic en `styles/elastic/kit.ts:143`; deco con las suyas | Cada librería por su cuenta, **ninguna óptica** |
| Kerning | `autoKern` por perfiles con media potencial, calibrado para dejar los pares de control en 0 (`kerning.ts:69`) | **Todas** las librerías vía `kernFor` (`project.ts:207`) |
| Correcciones ópticas | `joinThin` y `roundComp` en sans y deco; `Vr` solo en sans; overshoot como parámetro | Elastic, fractura y organic no las comparten |
| Curvas | Cúbicas con tangentes promediadas (G1) y cuartos de elipse `KAPPA` (`stroke.ts:59-69, 133`) | Sin continuidad de curvatura |
| Legibilidad | Heurísticas de caja: I/l/1 con el mismo número de contornos y una caja parecida; ancho del 0 frente a la O; relación x/H; apertura; contraforma frente a asta (`checks.ts:181`) | Sin simulación perceptiva |
| Variaciones | Ruido aleatorio por parámetro con semilla `Math.random` por defecto (`tools.ts:107-130`) | Ni mapa ni evolución |
| Raster | resvg solo en el servidor; el motor no tiene rasterizador propio | No se puede medir densidad en el navegador |

**Conclusión:** solo lo que opera sobre **contornos ya construidos** o escribe en el **modelo de ediciones existente** (márgenes, kerning y deltas por glifo) vale hoy para todas las familias. Lo que cambia la geometría dentro de un kit (curvas G2, trampas de tinta, la mano) es opcional por librería. El precio de que sirva para familias futuras es un **contrato de librería** (§3.3).

## 2. Mecanismos, de lo universal a lo particular

### 2.1 El ojo: un lector simulado (universal)

- **Raster perceptivo en TS puro.** Rasterizador de cobertura con antialiasing (unas 100 líneas) más desenfoque gaussiano como función de dispersión del ojo a una distancia de lectura y un tamaño en ppem dados. Corre igual en el servidor y en el navegador.
- **Color tipográfico.** Densidad de tinta percibida por glifo dentro de su contexto (ventanas `nXn`, `HXH`, palabras reales). La varianza entre glifos es el «color desigual» que un tipógrafo ve como manchas. Produce un mapa de calor sobre un texto de prueba.
- **Matriz de confusión.** Correlación de las siluetas desenfocadas entre todos los pares de glifos, a 9, 12 y 16 ppem y a 48 px. Prioriza los pares que la investigación documenta (Bouma 1971: c/e, a/s, i/l/1, rn/m, cl/d, O/0, 5/S, 6/b, ij), pero mide todos los pares. Sustituye a las heurísticas de caja.
- **Blanco percibido.** El blanco de cada par dentro de una banda vertical, medido sobre la imagen desenfocada y no sobre la geometría. Captura lo que el ojo iguala (Kindersley y los métodos de área como HT Letterspacer lo aproximan geométricamente).
- **Referencias:** Bouma (1971) sobre confusiones de letras aisladas; Pelli y Tillman (2008) sobre crowding; Beier, *Reading Letters* (2012).

### 2.2 El medio: tinta, luz y píxel (lectura, industriales y marca)

- **Expansión de tinta e irradiación como dilatación.** Se modelan como desenfoque más umbral. Donde una unión se «llena» por encima del umbral a un tamaño dado, el sistema propone una **trampa de tinta** de la profundidad exacta que el modelo pide, ni más ni menos.
- **Grado (GRAD) para modo oscuro.** El texto claro sobre fondo oscuro se ve más grueso por irradiación. Se simula y se resuelve un ajuste de peso **sin cambiar los avances**, que es la condición de un eje de grado.
- **Tamaño óptico derivado (opsz).** Para cada tamaño (texto pequeño, texto, display) se optimizan los parámetros contra las medidas del ojo a ese tamaño: más espaciado, x más alta, menos contraste y aperturas más abiertas en tamaños pequeños. Las reglas no se escriben a mano; salen de la simulación y se validan contra la práctica documentada (Ahrens y Mugikura, *Size-specific Adjustments to Type Designs*, 2014).

### 2.3 La materia: elasticidad y restricciones (industriales, geométricas y marca)

- **Curvas de energía mínima.** Las curvas se tratan como varillas elásticas: se suavizan minimizando la variación de curvatura (curvas MVC de Moreton y Séquin, 1992; tesis de Levien *From Spiral to Spline*, 2009).
  - **Peine de curvatura** como medida: hoy se pueden detectar los saltos de curvatura en los nodos G1.
  - **Ajuste fino G2** como corrección: mueve manejadores sin añadir puntos, así que conserva la topología.
  - Debe sobrevivir a la conversión a cuadráticas (cu2qu). Se comprueba midiendo, no se supone.
- **Tensión como dial de diseño.** La cuadratura tipo superelipse (Piet Hein) va de circular a industrial cuadrado. Es un control legible para fuentes de marca.
- **Solucionador de restricciones de familia** (dinámica basada en posiciones, Müller et al. 2007). Las restricciones son:
  - astas iguales entre glifos de un master;
  - overshoot y zonas de alineación;
  - compensación entre trazos horizontales y verticales;
  - ángulos de terminal coherentes.

  El solucionador proyecta esas restricciones sobre deltas por glifo y las emite como **propuestas**.

### 2.4 La mano: la herramienta con física (humanistas, caligráficas, góticas y marca)

- **El modelo de Noordzij.** Hoy el motor expande con plumilla ancha a ángulo fijo, lo que Noordzij llama *traslación*. Noordzij (*The Stroke*, 1985) describe tres modelos de contraste: **traslación** (plumilla), **expansión** (pluma flexible, presión) y **rotación**.
- **Los tres como diales continuos.** Se exponen así, y la herramienta recorre el esqueleto como un vehículo con masa y amortiguación (caps. 2, 3 y 5 de Shiffman: arrive y seguimiento de trayectoria). El ancho y el ángulo responden a la velocidad y la curvatura.
- **Resultado:** un único continuo desde lo **industrial** (rígido, contraste constante) hasta lo **caligráfico**. Para una marca, es una «firma de ductus» propia.

### 2.5 El azar con estructura (todas, con amplitud por familia)

- **Ruido coherente** en 1D y 2D con octavas. La amplitud la fija la familia: 0 u en una industrial, 1–3 u en una marca «cálida» o un estilo *Print*, y la escala del trazo en una experimental.
- **Ruido azul (Poisson-disc)** para repartir anclajes, ornamentos y alternativas sin grumos ni huecos.
- **Alternancia sin repetición** formulada como **coloreo de grafos** sobre la ventana de contexto: ninguna letra repite alternativa dentro de una distancia *k*. Generaliza el `calt` de Espina y sirve a cualquier fuente con alternativas tipo manuscrita.

### 2.6 La vida: crecimiento y evolución

- **Crecimiento** (experimentales):
  - ramificación (ya implementada);
  - **colonización de espacio** (Runions et al. 2007), que hace crecer ramas hacia el espacio libre y las aleja de las contraformas por construcción;
  - **crecimiento diferencial** para bordes ondulados;
  - telarañas biológicas (§4).

  En el motor solo se admiten como geometría base congelada o como desplazamiento con topología fija.
- **Evolución** (todas):
  - **CMA-ES** (Hansen): optimización continua de parámetros y deltas contra objetivos del ojo. Ejemplo: color uniforme y confusión menor de X a 12 ppem.
  - **MAP-Elites** (Mouret y Clune 2015): un *atlas* de variantes buenas y distintas entre sí, organizado por dos descriptores elegidos por el diseñador (contraste × ancho, o precisión ↔ calidez). Sustituye al ruido aleatorio de `generate_variations` para el rol Explorer.
  - **Selección interactiva** (Shiffman, cap. 9): el diseñador es la función de aptitud y la genealogía queda en el historial de propuestas.
  - **Genotipo:** los parámetros y deltas, que son continuos. Por eso se empieza por **sans** y no por las semillas de Espina, que no tienen localidad.

## 3. Arquitectura

### 3.1 Tres capas

1. **Medir** (`packages/engine/src/perception/`, nuevo). Opera sobre glifos construidos de cualquier librería. TS puro, sin DOM, determinista.
2. **Resolver.** Solucionadores que escriben **solo** en el modelo de ediciones existente:
   - márgenes izquierdo y derecho;
   - kerning;
   - deltas de parámetros por glifo;
   - empujes de esqueleto.

   Lo que escriben llega como **propuestas** que el diseñador acepta o rechaza. Valen para todas las familias sin tocar sus kits.
3. **Geometría** (opcional por kit). Ajuste fino G2, trampas de tinta, la mano, el campo de contraformas y el ruido. Cada librería declara qué comportamientos acepta.

### 3.2 Principios de ingeniería

- **Determinismo:** PRNG propio, iteraciones fijas y cuantización a unidades de fuente.
- **Topología fija** en lo que se interpola: solo desplazar puntos.
- **Continuidad en los parámetros:** no hay decisiones discretas a mitad de un eje.
- **Valores por defecto intactos:** apagado, cada comportamiento produce una salida **idéntica byte a byte**. Antes de cualquier cambio compartido se hace una instantánea (hash de contornos) de todos los proyectos aprobados.
- **Sin dependencias** de p5, Matter o Toxiclibs; primitivas propias pequeñas y testeadas.
- **Presupuestos:** de puntos por glifo y de tiempo por render. Lo caro (CMA-ES, MAP-Elites) corre en un worker o fuera de línea.
- **Prueba nula:** sobre una fuente aprobada, un solucionador debe proponer casi nada, como `autoKern` deja los pares de control en 0.
- **Verdad de campo:** la capa de medición tiene que **detectar los defectos que ya conocemos**:
  - el «6» de Cubierta que parece «5»;
  - el hueco antes de la «j» en Lab Sans;
  - las contraformas cerradas del Black;
  - la tilde de la Ñ de Sigilo convertida en mancha;
  - la E/6 y la S/5 de Espina a 48 px.

  Si no los detecta, no mide lo que importa.
- **Calibración con maestros:** el espaciado y el color se contrastan con fuentes OFL espaciadas por profesionales (por ejemplo Source Sans 3 o Literata), midiendo el error en unidades. Solo se usan para medir; no se redistribuyen.

### 3.3 Contrato de librería (para las familias futuras)

```ts
type LibraryModule = {
  id: Library
  glyphs: GlyphDef[]
  anatomy: (g: Glyph, def: GlyphDef, c: Ctx) => Anatomy // contraformas, aperturas, astas, uniones, terminales, líneas
  behaviors: BehaviorId[] // qué comportamientos de la capa 3 acepta
}
```

- `anatomy` es el vocabulario común: con él, el campo de contraformas, las trampas de tinta, el ajuste G2 o las telarañas funcionan en una familia nueva sin reescribirse.
- La migración desde el `if` actual a un registro es mecánica y se hace con las instantáneas como red de seguridad.

## 4. Telarañas (el detalle de Espina)

- **Diagnóstico:** se ven clonadas porque todas usan la misma receta (7 radios y 3 anillos por defecto en `nestOf`).
- **Riesgo de la corrección:** cambiar una receta por otra; todas en espiral con el centro alto también se verían clonadas.
- **Diseño:** la forma de cada contraforma elige el tipo:
  - orbe completo en contraformas grandes y cerradas;
  - sector en aperturas abiertas;
  - lámina o maraña en huecos estrechos;
  - un hilo puente o una hebra con rocío entre trazos;
  - nada.
- **Biología dentro de cada tipo:**
  - anclajes sobre el contorno real, repartidos con ruido azul;
  - centro alto con el sector inferior mayor;
  - espiral de captura con zona libre en el centro;
  - de 5 a 11 radios irregulares;
  - relajación como muelles con gravedad común;
  - una edad propia que rompe tramos.
- **Ingeniería:** detrás de un parámetro que por defecto conserva las actuales, con un presupuesto de puntos por glifo. Antes de aprobar se informa de cuánto crece el archivo, cuántas semillas buscadas se rompen y cuántos contornos se añaden.

## 5. Perfiles por familia

| Comportamiento | Lectura / industrial | Marca / autor | Display geométrica (deco) | Gótica (fractura) | Elástica | Orgánica / experimental |
|---|---|---|---|---|---|---|
| Ojo: color, confusión, blanco | **Gate** | **Gate** | Informe | Informe | Informe | Informe |
| Espaciado por equilibrio | **Sí** | **Sí** | Sí | Sí | Sí | Sí, con solapamiento permitido |
| Medio: trampas, grado, opsz | **Sí** | Sí | Opcional | — | — | — |
| Materia: G2 y restricciones | **Sí** | **Sí** | **Sí** (superelipse) | Restricciones | Sí | — |
| Mano: traslación / expansión / rotación | Traslación rígida | Firma de ductus | — | **Traslación y rotación** | Expansión | Expansión extrema |
| Ruido (amplitud) | 0 | 0–3 u | 0 | 0–1 u | Baja | Alta |
| Crecimiento | — | Ornamentos puntuales | — | Filigrana opcional | — | **Sí** |
| Evolución | CMA-ES con objetivos | **Selección interactiva** | MAP-Elites | MAP-Elites | MAP-Elites | Selección interactiva |

## 6. Plan por fases (cada fase entrega imágenes)

**Fase 1: el ojo.** Empieza ya: solo archivos nuevos y riesgo cero.
- **Qué:** raster perceptivo, color, matriz de confusión y blanco percibido, con un informe visual por proyecto (mapa de calor del color, los peores pares de confusión y blancos atípicos).
- **Aceptación:**
  - detecta los defectos conocidos de §3.2;
  - pasa la prueba nula en pares de control;
  - es determinista entre servidor y navegador;
  - genera informes de `demo` (sans) y de una display.

**Fase 2: solucionadores universales.**
- **Qué:** espaciado por equilibrio de blanco percibido, con márgenes que minimizan el kerning que luego haría falta, e igualación de color por deltas de peso por glifo. Todo como propuestas.
- **Aceptación:**
  - antes y después sobre `demo` y sobre una display;
  - error frente a la referencia OFL;
  - el hueco de la «j» se corrige solo.

**Fase 3: materia y medio.**
- **Qué:** peine de curvatura, ajuste fino G2 en sans y deco, trampas de tinta derivadas, eje GRAD y opsz derivado en `demo`.
- **Aceptación:**
  - el salto máximo de curvatura baja en un porcentaje medido;
  - el resultado sobrevive a cu2qu;
  - una cascada de tamaños antes y después.

**Fase 4: la vida para todos.**
- **Qué:** MAP-Elites en `generate_variations`, el «Criadero» (selección interactiva) en el dashboard empezando por sans, el contrato `LibraryModule` y la mano de Noordzij como diales.
- **Cambio de orden: el Criadero empieza por el lettering, no por sans.** La CPPN del lettering es hoy el único genotipo con localidad comprobada (experimento 2: σ 0,03–0,05 mueve un 4–7 % de la tinta, σ 0,8 equivale a un genoma nuevo); en sans esa localidad no se ha medido todavía, y criar sin ella es tirar dados.

**En curso:** pruebas A (campo de contraformas) y B (ruido) en Espina y lettering, y la nueva taxonomía de telarañas. Todo detrás de opciones apagadas.

## 7. Riesgos

- **Optimizar la métrica en lugar del diseño.** Toda medida es parcial. Las medidas ayudan a decidir, no deciden; las propuestas pasan por el diseñador.
- **Homogeneización.** Si todas las familias se optimizan hacia el mismo «color ideal», pierden voz. Por eso los objetivos son por familia y el diseñador fija los descriptores.
- **Coste de cómputo.** El raster y el desenfoque son baratos; CMA-ES y MAP-Elites no. Van en worker o fuera de línea, con caché.
- **Deriva entre motores de JavaScript.** Se mitiga con cuantización e iteraciones fijas.

## 8. Resultado: espaciado calibrado (2026-12-21)

**Cifras tabulares.**
- Antes el motor centraba la tinta de las cifras tabulares e ignoraba lsb/rsb. Ahora la celda no cambia, pero la tinta se mueve (lsbΔ − rsbΔ)/2. Sin deltas, la salida es idéntica byte a byte en los 7 proyectos.
- El solver lo trata como un solo grado de libertad: propone lsb +o y rsb −o, nunca dos lados sueltos. Solo propone si o supera la banda muerta y el 9 % del blanco de 00 (el percentil 95 de lo que dejan las cifras de Source Sans 3, Plex y Noto).
- En `demo`, el 1 se mueve −44 u y el 3 −17 u. El 1 queda equilibrado (+84 % / +30 % → +57 % / +57 % frente a 00 en Regular), pero su exceso total no baja: es la celda. El 7 no se mueve (−6 u). Para quitar ese blanco hace falta `pnum` o cambiar la forma, no espaciado.
- Afecta también a deco, que centra sus cifras igual: Órbita (1, 3, 4), Prisma (1, 4) y Sigilo (1) reciben propuestas de recentrado. El umbral salió de fuentes sans.

**Calibración con espaciado profesional.**
- Fuentes de ajuste: IBM Plex Sans 3.201, Inter 4.001, Noto Sans 2.015 y Work Sans 2.012, en 400 y 700. Source Sans 3 (3.052) queda fuera para probar. Solo se guardan los coeficientes (`packages/engine/src/spacing/calibration.ts`) y las medidas de blanco de la prueba (3,8 KB); ninguna fuente entra al repo.
- El modelo es mínimo. Los lados rectos y redondos se espacian como su propio control (n/H, o/O): es aritmética, no aprendizaje, porque en las fuentes profesionales OO suele ser más suelto que HH. Las clases con sesgo del mismo signo en todas las fuentes reciben un desplazamiento: mayúsculas abiertas +14,8 u, minúsculas abiertas +9,5 u, minúsculas rectas −1,6 u. Las diagonales quedan como estaban porque su sesgo cambia de signo según la fuente (de −26 a +15 u).
- Prueba nula en Source Sans 3, fuera del ajuste: MAE de 5,24 → 3,81 u en Regular y de 6,55 → 4,59 u en Bold. Las cinco familias mejoran al dejarlas fuera por turno (detalle en la lámina). Ninguna tabla por clase baja de unos 3,5 u.
- Las mayúsculas abiertas pierden su sesgo (−18 → −3 u). Las minúsculas abiertas se pasan en Source Sans (−4 → +5 u).
- Con la calibración, un lado solo se propone si es atípico para el ojo y también frente a lo que hacen los profesionales. En Source Sans las propuestas bajan de 5 a 0, pero esta regla se eligió mirando esa fuente: no es una prueba ciega.
- Alcance: activa por defecto solo en `sans`. Fractura, elástica, deco y orgánica siguen con blanco puro (riesgo de homogeneización, §7). Se puede pedir en otra librería con `calibrated: true`.
- Regresiones: `cubierta` 0 propuestas; `quebrada` 24 lados, idéntico; en `demo` la G sigue corregida (−49 → −56 u, igual que la H) y la j sigue en −79 u (su gancho es un problema de forma).
- Láminas: `espaciado-calibrado.png`, `espaciado-demo.png`, `espaciado-quebrada.png`, `espaciado-orbita-display.png`.

## 9. Revisión adversarial: «autómatas celulares, redes neuronales y neuroevolución no resuelven ningún problema que tengamos»

**Veredicto: la afirmación es falsa tal como está escrita.** El error fue de método: se juzgaron las técnicas por las demos del libro (Game of Life, el perceptrón, el pájaro que aprende a volar) y no por su potencial aplicado a nuestros problemas medidos.

**Redes neuronales: falsa. Resuelven un problema que tenemos hoy.**
- **Ya las usamos.** El crítico del ciclo agéntico es un modelo de visión y lenguaje que mira renders («mira antes de juzgar»).
- **El Lector Simulado falló en dos casos** (E/6 y S/5 de Espina, la Ñ de Sigilo), y son justo los casos donde la plantilla falla y el reconocimiento aprendido acierta: lo que importa es si algo «se lee como E», no si las siluetas coinciden píxel a píxel. Un reconocedor pequeño entrenado con letras renderizadas de fuentes OFL daría un margen de reconocimiento por glifo, lo más cercano a la legibilidad humana que se puede medir.
- **Kerning y espaciado.** Hay trabajo previo de kerning con redes (p. ej., atokern, de Simon Cozens). Sirve como segunda opinión, aprendida de espaciados humanos, para validar el Equilibrio de Blancos.
- **Dónde sí acierta la afirmación:** generar contornos con redes (tipo DeepVecFont) choca con la autoría y con la topología fija de la interpolación. No se usa para dibujar.
- **Costes reales:**
  - El motor exige TS puro y determinista, así que la inferencia iría en el pipeline Python como chequeo opcional.
  - El corpus de entrenamiento pesa cientos de MB y el disco es escaso.
  - Los reconocedores entrenados con fuentes convencionales castigan las fuentes display, así que hay que usar márgenes relativos (E frente a 6) y no puntuaciones absolutas.

**Neuroevolución: falsa en su forma concreta más útil.**
- **CPPN evolucionadas con NEAT** (Stanley 2007; Picbreeder, Secretan et al. 2008) son exactamente selección interactiva más un genotipo con **localidad**: mutar un poco los pesos cambia un poco el resultado. Es el problema que tienen nuestras semillas enteras, que no se pueden mutar.
- **Encaje con la fuente variable.** Una CPPN define un **campo continuo y determinista** sobre el plano: ornamentación, distribución de espinas, telarañas, texturas o desplazamientos suaves. Un campo de desplazamiento es compatible con la topología fija de la interpolación.
- **Encaje con el Criadero.** La CPPN es el genotipo ideal para el Criadero aplicado a ornamentos, texturas y sistemas gráficos de marca.
- **Dónde sí acierta la afirmación:** evolucionar redes que controlen la pluma (la mano) es especulativo y caro hoy.

**Autómatas celulares: exagerada. Tienen un nicho real y la propia tesis «El medio» depende de ellos.**
- **Reacción-difusión** (Gray-Scott; Pearson 1993) es un autómata celular continuo. Genera las estrías grabadas de Espina y del acabado Plata como textura que sigue al trazo, rellenos COLRv1 o tramas de marca.
- **Expansión de tinta y papel.** La agregación limitada por difusión y los autómatas probabilísticos sobre una retícula de fibra dan estilos *Print* o *Rough* creíbles. Es «El medio» simulado de verdad, no un desenfoque más umbral.
- **Fuentes pixel.** Las reglas locales de vecindad (familia Scale2x/EPX) son autómatas que derivan familias bitmap o pixel desde los contornos, otra línea de producto.
- **Dónde sí acierta la afirmación:** la salida es raster. Vectorizarla rompe la topología entre masters, así que no sirve para contornos interpolables, solo para estáticas, color, lettering y texturas. Además infla el archivo.

**Clasificación corregida**

| Técnica | Uso | Prioridad |
|---|---|---|
| Red neuronal como **percepción** (reconocedor de letras; segunda opinión de kerning) | Cierra los fallos del Lector Simulado | **Alta** |
| **CPPN y NEAT** + selección interactiva | Genotipo con localidad para el Criadero de ornamentos y texturas | Media-alta |
| **Reacción-difusión** | Texturas de grabado y plata, COLRv1, tramas de marca | Media |
| Autómatas de tinta y papel | Estilos de reproducción *Print* y *Rough* | Media-baja |
| Autómatas pixel | Familias bitmap o pixel | Baja (nueva línea) |
| Red neuronal como **generador** de contornos | — | **Descartado** (autoría y topología) |
| Game of Life y autómatas discretos como generador de glifos | — | **Descartado** (novedad sin legibilidad) |

**Experimentos que lo confirmarían o lo refutarían**
1. **Reconocedor neuronal sobre las tiras de 48 px.** Acepta si pone E/6 y S/5 de Espina en el top 12 y detecta la Ñ de Sigilo donde la plantilla falló. Refuta si no mejora al descriptor topológico que se está construyendo.
2. **CPPN como campo en el lettering** (sin interpolación). Acepta si 5 generaciones de selección convergen en una ornamentación que el diseñador prefiere a la semilla.
3. **Reacción-difusión para las estrías del acabado Plata.** Acepta si, frente a la referencia, se lee más cerca del grabado que la trama actual.

**Resultado del experimento 1 (2026-12-21).** No se confirma con este instrumento.
- **Qué se probó:** el OCR neuronal de macOS (Vision).
- **Qué detectó:**
  - E/6 de Espina: no la marca.
  - S/5: solo en parte, y la fuente de control lo hace igual.
  - La Ñ de Sigilo: no se distingue del ruido del propio reconocedor.
  - Cubierta 6/5: no la marca, aunque la plantilla sí la detectaba.
- **Por qué el instrumento no sirve:** Vision devuelve un único candidato, con una confianza en solo tres niveles (0,3, 0,5 o 1,0) y sin un top-5 real, y no lee la variante ornamental de Espina.
- **Señal nueva:** la lectura de una letra depende de sus vecinas. Entre letras, el 5 se lee S y el 6 se lee G en Espina, y no en la fuente de control.
- **Decisión:** no usar Vision como chequeo. La hipótesis queda abierta para un clasificador de glifos de conjunto cerrado exportado a ONNX, con probabilidades reales, como informe opcional del pipeline Python. Scripts en `scripts/recognizer/`; lámina en `propuestas/reconocedor-experimento.png`.
