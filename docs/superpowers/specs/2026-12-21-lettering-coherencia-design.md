# Lettering coherente: diseño (2026-12-21)

Estado: **arquitectura A + B aprobada** por el diseñador (2026-12-21). Citas sobre `5c72f8f`.

**Decisiones del diseñador (2026-12-21)**
- Dos espacios, Tipografía y Composición, con el puente «Convertir en tipografía».
- Un control que no cambia nada sobra, y la columna izquierda no debe mostrar una tipografía ajena a la pieza (§2.2, §2.3).
- Lo que falta no sale al exportar. La meta es poder exportar **tipografías completas**: completar el set y promoverlo es el destino de los encargos.
- El repo sigue público por ahora. «Emparentar» familias queda para cuando se entienda su valor.

**Intención.** Lettering es el laboratorio de lo inédito. Lo que ves es lo que puedes usar, nada desaparece en silencio, cada carácter que falta queda encargado, y un experimento que lo merezca puede llegar a ser tipografía.

**No objetivos.** Dibujar contornos a mano, cambiar el aspecto de una pieza guardada, convertir en fuente lo que no cabe en una fuente.

**Método.** Lectura del código, recorrido de una copia de solo lectura y medidas en Bun en un Mac (mediana de 5 renders; PNG, de 3). Lo que es estimación o hipótesis se dice.

## 1. Lettering en el flujo (decide el resto)

### Veredicto de las hipótesis

| Hipótesis | Veredicto | Prueba |
|---|---|---|
| 1. Dos productos bajo una barra | **Confirmada, y con un bug** | En Lettering siguen el rail de la fuente (`App.tsx:122`), los ejes y «Error de compilación» (`TopBar.tsx:205-207`); solo cambia el inspector (`App.tsx:124`). Los botones Deshacer y Rehacer de la barra llaman siempre al historial de la fuente (`TopBar.tsx:216-221`): en Lettering deshicieron un margen de Ritmo y dejaron la pieza igual. ⌘Z sí distingue (`App.tsx`, `useGlobalKeys`) |
| 2. Los experimentos son callejones sin salida | **Cierta para Líquida; matizada para el orgánico** | El orgánico sí llegó a tipografía: es Espina, biblioteca `organic` del motor. Pero **reescrito**: 3.039 líneas en `engine/src/styles/organic` frente a 1.316 en `lettering/src/organic`, sin módulos de forma compartidos. Hoy promover es volver a programar |
| 3. Está en el sitio equivocado | **Confirmada a medias** | Es la tecla 7, tras Release (`store.ts:15`), con el 96 % de tus acciones. Pero ponerlo de pestaña 1 tampoco es correcto: una pieza puede ser obra terminada y no un paso hacia una familia |

### Arquitecturas

| | Qué es | A favor | En contra |
|---|---|---|---|
| **A. Dos espacios** | Tipografía (pestañas 1–6) y Composición, cada uno con su barra, columna, historial y deshacer | Arregla la incoherencia visible; barato | Por sí sola no abre salida a los experimentos |
| **B. Especie como biblioteca** | Una especie puede ser la biblioteca de un proyecto; las pestañas 1–6 la trabajan | Da la salida; reutiliza espaciado, kerning, Lector y Release | Exige contrato de especie y puerta de aptitud |
| **C. Un solo contrato** | Las 5 bibliotecas del motor y las especies, unificadas | Un sistema | Migrar siete dibujantes con dos modelos distintos: glifo aislado con topología fija frente a palabra que se funde. Mucho riesgo, ninguna función nueva |

**Recomendación: A como marco y B como puente, con tu puerta de aptitud.** C se descarta: el puente solo necesita que una especie sepa dar *un glifo aislado*, no que todo comparta modelo.

```
Composición                                   Tipografía
[pieza ▾] [texto] [especie ▾] [acabado]       [familia ▾]  ejes  Fuente real
 letras de  │  lienzo        │ perillas        Tester Glifos Glifo Ritmo Explorar Release
 la pieza   │                │ de la especie
      └──── «Convertir en tipografía…» ──► puerta de aptitud ──► proyecto nuevo
      ◄──── «Componer con esta fuente» ─────────────┘
```

**Encaje técnico de B.** `Drawn.contours` ya acepta contornos hechos (`engine/src/glyphs/types.ts`), así que un `GlyphDef` puede envolver a una especie. `@lab/lettering` importa `@lab/engine`, y al revés sería un ciclo: el motor expone un registro de bibliotecas y la especie se inscribe al arrancar (servidor, web y workers). El motor ramifica por biblioteca en pocos sitios: `project.ts` (`:43`, `:96-99`, `:250`, `:261`, `:266`, `:278`), `params.ts:116-124`, `perception/index.ts:28` y la tabla de calibración; en la web, `lib/engine.ts:20` y `criadero-fuente.ts:89`. El registro absorbe esas ramas sin tocar los dibujantes. El servidor no valida `library` al guardar: habrá que rechazar las desconocidas.

### Puerta de aptitud (tu decisión del 2026-12-21)

Se abre desde la pieza. Muestra cada control con su resultado, la letra culpable dibujada y qué lo arreglaría. Si no pasa, la pieza sigue en Composición sin perder nada.

| Control | Cómo se calcula | Cómo se ve un fallo |
|---|---|---|
| Contorno monocromo | Cada letra **aislada**, en Mono: contorno no vacío y contraformas abiertas. Al lado, la palabra «como pieza» y «como fuente» | «La e se cierra a 16 px» |
| Cobertura | Alfabeto de la especie frente a Latin Core con español | «Faltan 24: se encargan». Es *apta con encargos*; Release queda bloqueado hasta completarlos |
| Legibilidad | `confusionMatrix` del Lector (`perception/confusion.ts:178`), con umbral calibrado contra las familias del laboratorio | El par confundible, superpuesto |
| Maestros compatibles | Mismo número de contornos y de puntos por letra entre maestros. Con un maestro se cumple sin más y se dice: «fuente estática» | «La m tiene 712 y 763 puntos» |
| OTS y Font Bakery | `run_qa` actual, 0 FAIL | El informe |

**Lo que una fuente pierde siempre.** Los puentes, la Fusión entre letras, el ritmo y la alternancia de variantes dependen de la palabra (`liquid/letter.ts:264-292`); un glifo no conoce a sus vecinos. Las variantes pueden volver como alternancia OpenType (`calt`), como ya hace Espina. La fusión entre letras, no.

**Líquida hoy.** Entre Tensión 0,1 y 0,6, las 26 letras conservan el número de contornos y solo 1 conserva el de puntos. Un eje variable exige remuestrear los contornos (hipótesis razonable, sin probar). Por eso la primera Líquida tipográfica sería **estática**. Los contornos trazados tienen entre 394 y 763 puntos por letra; hay que ajustarlos a curvas.

**Acabados.** Plata y Cromo usan desenfoque y luz: no caben en un contorno, y COLRv1 (degradados y capas) solo los aproximaría. Cromo líquido imprime en 2–3 tonos **planos**, así que podría ser una fuente de color por capas; hace falta un spike, y perdería el grano y los reflejos que recorren la palabra. fontTools construye COLRv0 y v1, también variable (`colorLib.builder.buildCOLR`). OT-SVG se descarta por ahora: dos formatos de color duplican el QA. La primera versión es solo mono.

## 2. Tus cuatro cuestiones

Las soluciones 2.1–2.3 valen con cualquiera de las arquitecturas.

### 2.1 Caracteres que no fueron creados

**Causa.** Líquida solo tiene a–z. Lo demás se aparta en `missing` (`liquid/letter.ts:292`), llega a la escena (`liquid/compose.ts:163`) y nadie lo lee. «araña 2026» se dibuja «araa»: 5 de 9 signos desaparecen. No es solo Líquida: el pincel pierde el punto y los dos puntos (`engine-adapter.ts:107` exige trazos), y Cubierta no tiene paréntesis ni comillas.

| Fuente de letras | a–z | A–Z | ñ y tildes (14) | Cifras | Signos (30) |
|---|---|---|---|---|---|
| Líquida | 26 | 26 (como minúsculas) | **0** | **0** | **0** |
| Orgánico | 26 | 26 | 14 | 10 | 28 |
| Lab Sans | 26 | 26 | 14 | 10 | 30 |
| Quebrada, Prisma, Órbita, Sigilo | 26 | 26 | 14 | 10 | 27 |
| Espina | 26 | 26 | 14 | 10 | 24 |
| Cubierta | 26 | 26 | 14 | 10 | 16 |

**Enfoques.** (a) Solo avisar: barato, pero el carácter se sigue perdiendo. (b) Tomar prestada la letra de otra fuente: nada falta, pero mezcla estéticas sin decirlo. (c) **Marcar, encargar y completar la especie (recomendado).**

- **Marcador.** Una ficha punteada con el carácter, en la capa interactiva y no en el dibujo, sobre la unión de sus vecinas. No reserva ancho (cambio al construirlo, 2026-12-21): así ninguna pieza se mueve, ni al marcar la letra ni al quitar la marca.
- **Encargo.** Al guardar una pieza con faltantes, el servidor anota el carácter en `projects/_encargos/<especie>.json`: carácter, piezas que lo piden, fecha y estado (pedido, dibujado, descartado). El guion bajo evita que se confunda con un proyecto. Es idempotente y descartable, y los agentes lo leen por MCP.
- **Exportar** avisa de lo que falta; el marcador no se exporta.
- **Completar Líquida**, por orden de rendimiento: tres diacríticos (agudo, virgulilla y diéresis) dan los 14 caracteres del español, porque la especie es unicase (la í necesita la i sin su llama); luego 10 cifras; luego los signos.

### 2.2 Variaciones que no se pueden aplicar

Hay **dos causas**, y ambas encajan con tu frase:

1. **Botones muertos.** El inspector pinta siempre 4 botones si la fuente no es Líquida (`LetteringInspector.tsx:298`). El pincel solo tiene 2 formas de la «a» y 1 del resto (`organic/skeletons.ts:112` aplica módulo), y las fuentes ignoran `variant`. **De tus 16 clics en «Variante», 13 no cambiaron nada**: los 13 del pincel orgánico.
2. **Alternativas inalcanzables.** La columna izquierda enseña A, A.v1, A.v2, A.ss01 y A.swsh, pero Lettering busca letras solo por carácter (`engine-adapter.ts:45`). Las 95 formas sin código de Espina, 124 de Quebrada y 99 de Cubierta no se pueden usar. Un clic solo cambia el glifo activo de la fuente (`GlyphRail.tsx:39`).

**Enfoques.** (a) Ocultar los botones muertos: honesto, pero quita sin dar. (b) Llevar cada elección al Criadero: potente, pero lento para una letra. (c) **Tira de formas por letra (recomendado).**

- Al elegir una letra ves sus formas **dibujadas**, no numeradas: alternativas de la fuente, esqueletos de Líquida, o esqueletos × seis semillas en el pincel, que es lo que hoy buscas con «Otra».
- Un clic la aplica en vivo y ⌘Z la quita. Con una sola forma no hay control.
- Dato, no geometría: `letters[i].form` (por ejemplo `ss01`) para fuentes; `variant` y `seed`, que ya existen, para las especies.
- Coste por miniatura: el pincel dibuja 5 letras en unos 10 ms y Líquida en unos 120 ms. Van en el worker, con caché.

### 2.3 Columna izquierda ajena a la pieza

**Causa.** `App.tsx:122` monta `GlyphRail` en todos los modos. **Enfoques:** (a) ocultarla: limpio, pero desperdicia el sitio; (b) filtrar el set de la fuente: sigue siendo falso si la pieza es Líquida; (c) **columna propia (recomendado)**:

```
LETRAS DE LA PIEZA            4 de 9
 [a] [r] [a] [ñ·] [a]  ␣  [2·] [0·] [2·] [6·]
FORMAS DE «r»  (letra 2)
 (r)  r  r
ALFABETO DE LÍQUIDA           a–z
 encargados: ñ 0 2 6
```

En Lettering desaparecen además los ejes y el estado de compilación, y Deshacer actúa sobre la pieza. Los ejes solo vuelven, dentro del inspector, si las letras salen de una fuente: `source.location` ya existe y no tiene control.

### 2.4 Qué cuesta

**Un lettering nuevo:** casi nada. Un JSON de 0,9–1,2 KB; cada revisión guardada ocupa unos 4 KB («naswa»: 373 revisiones, 1,5 MB).

| 5 letras | Vista rápida | Completo (SVG) | PNG a 1600 px |
|---|---|---|---|
| Fuente, Mono / Plata | 1 / 1 ms | 0 / 2 ms | 49 / 349 ms |
| Orgánico, Mono / Plata | 10 / 26 ms | 10 / 46 ms | 53 / 647 ms |
| Líquida, Mono / Plata | 120 / 97 ms | 582 / 441 ms | 69 / 919 ms |
| Cromo líquido, cualquiera de las tres | 136–149 ms | 602–735 ms | 307–311 ms |

El PNG se suma al SVG completo. Con 26 letras, Líquida en Mono compone en unos 350 ms.

**Un set completo.** Líquida tiene hoy 26 letras, 51 esqueletos, 116 trazos y 641 puntos clave en la edición 2: unos 2,3 trazos y 12,6 puntos por esqueleto. Latin Core son 308 glifos.

| Conjunto | Dibujo nuevo | Tamaño |
|---|---|---|
| Español: 14 caracteres | 3 diacríticos y una i sin punto | muy pequeño |
| Cifras | 10 esqueletos | ≈ 23 trazos, 126 puntos |
| 30 signos medidos | ≈ 20 esqueletos; el resto son giros o pares | ≈ 45 trazos |
| Resto de Latin Core | sobre todo compuestos (131 acentuadas); nuevos: æ œ ø ð þ ł đ ß y símbolos | ≈ 45 esqueletos |

El orgánico ya cubre el set: solo le faltan «.» y «:». Su coste es de calidad, porque 7 letras están hechas a mano y el resto deriva de Lab Sans.

## 3. Piezas guardadas idénticas

La regla choca con tres mejoras, y se resuelve así:

| Mejora | Por qué rompería | Resolución |
|---|---|---|
| Caracteres nuevos en Líquida | El compás se calcula sobre todas las letras conocidas (`liquid/letter.ts:284`): dibujar la ñ mueve a las demás | **Edición 3** = edición 2 + cobertura. La 1 y la 2 quedan congeladas; «Pasar a la nueva» ya existe |
| Variantes nuevas de una letra | La elección es módulo el número de variantes (`:264`) | Solo en una edición nueva |
| Esqueletos nuevos del pincel | No tiene ediciones, y un esqueleto a mano sustituye al derivado (`sources.ts:13`). Además, tus clics sin efecto dejaron `variant` guardados que despertarían | El pincel gana `edition`; ausente = congelado |

**Cómo se fija.** Durante la migración, los tests comparan el camino antiguo y el nuevo en la misma ejecución. Al borrar el antiguo ya no hay con qué comparar: quedan muestras numéricas (cajas de letras y puntos del contorno) de piezas sintéticas, con tolerancia de 0,05 px y verificadas en los tres sistemas de CI.

## 4. Una estética totalmente diferente

**¿Está preparado el sistema? El dibujo sí; el producto no.** Componer, acabar y criar son piezas reutilizables, pero cada especie está cableada por nombre.

### Qué se toca hoy

**Especie nueva:**
- Paquete: `schema.ts:22` (unión de `source`) y `:142` (su sección), `newComposition` y `mergeComposition`; `compose.ts:31`; `index.ts`; módulo propio; genoma de cría.
- Servidor: `lettering/render.ts:21`, `lettering/specs.ts:18` y `lettering/tools.ts`.
- Web: `lib/lettering.ts` (`sourceFor`, `SourceSpec`, `specFor`), `lettering.worker.ts`, `criadero.worker.ts`, `criadero-lettering.ts:198`, `modes/Lettering.tsx` (selector) y `LetteringInspector.tsx` (perillas, presets y excepciones).
- `AGENTS.md` y tests.

**Acabado nuevo:** `schema.ts:103`, `render.ts`, `pdf.ts`, lista y `isLit` en `modes/Lettering.tsx:17-24`, controles del inspector, `lettering/specs.ts`, `AGENTS.md` y tests.

### Contrato

```ts
type Species<K> = {
  id: string; label: string
  section: string                          // clave en el JSON: 'liquid' no cambia
  editions: { current: number; frozen: number[] }
  alphabet: (edition: number) => Alphabet  // carácter → formas; de aquí salen cobertura y encargos
  knobs: z.ZodObject                       // etiqueta, ayuda y paso en un z.registry tipado → inspector
  presets: Preset<K>[]
  finishes: FinishId[]
  compose: (piece: Composition, knobs: K, opts: ComposeOpts) => Scene
  breed: (piece: Composition) => Breed<Genome>
  glyph?: (char: string, form: number, knobs: K) => Outline[]  // sin esto no hay promoción
}
type Finish = { id: string; label: string; knobs: z.ZodObject; render: (s: Scene, f: Knobs) => Svg; pdf?: PdfPainter; inFont: 'mono' | 'color' | 'no' }
```

El esquema, la descripción para agentes, el selector, el inspector, los workers y el Criadero leen el registro. Las fuentes del laboratorio implementan el mismo `alphabet`, y por eso la cobertura y las formas funcionan igual en las tres. Los metadatos usan `z.registry` de Zod 4, sin dependencias nuevas.

**Demostración, tras tu aprobación:** migrar Líquida y el pincel con los renders fijados según §3.

### Estimación

| | Hoy | Con contrato |
|---|---|---|
| Especie nueva | ≈ 12 archivos compartidos y su módulo; Líquida son 2.058 líneas | Su módulo y una línea de registro: 1 PR (a–z), 1 más para el español y las cifras |
| Acabado nuevo | ≈ 7 archivos y el pintor; Cromo líquido son 655 líneas | 1 módulo, 1 PR |

Referencia: Líquida (edición 1) y Cromo líquido entraron en un solo commit, 55 minutos después del anterior. Lo que no se acorta es tu criterio al mirar las formas.

## 5. Plan de PRs

| # | PR | Resuelve | Depende de |
|---|---|---|---|
| 1 | **Lettering honesto:** Deshacer correcto, fuera ejes y compilación, columna propia, sin botones muertos, aviso de faltantes | Quejas 1 y 3 en parte; bug | — |
| 2 | **Contrato de especie y de acabado**, con Líquida, pincel y fuentes migrados | Nueva estética | 1 |
| 3 | **Formas aplicables en vivo** | Queja 2 | 2 |
| 4 | **Marcadores y encargos** | Queja 1 | 2 |
| 5 | **Líquida, edición 3:** español, cifras y signos | Queja 1 | 2 |
| 6 | **Dos espacios** y puentes de navegación | Flujo | 1 |
| 7 | **Puerta de aptitud** (informe) | Flujo | 2 |
| 8 | **Convertir en tipografía:** Líquida estática | Flujo | 5, 7 |

Aparte, dos PRs de rendimiento: un solo canal de eventos entre pestañas, y un servidor que cancele los renders abandonados y compile Espina sin bloquear.

**Cambio al construirlo (2026-12-21).** La edición 3 de Líquida cubre Latin Core entero (351 caracteres), no solo el español: una vez fusionada queda congelada, y tu objetivo es exportar tipografías completas.

## 6. Decisiones tomadas por mí (corrígelas)

- El encargo se crea solo al guardar, sin botón.
- «Apta con encargos» crea el proyecto, pero bloquea Release.
- La primera promoción es estática y en Mono.
- `variant` guardado en piezas del pincel no despierta nunca.
