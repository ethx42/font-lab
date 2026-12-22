# Font Lab: análisis adversarial de los módulos

Para el diseñador. Fecha: 2026-12-21. Responde a «cuál está subutilizado, qué valor estratégico tiene cada uno y cómo sacarle el máximo». Criterio: libertad creativa, calidad profesional y baja fricción.

## 0. Lo esencial

1. **Hoy el lab es, en la práctica, un estudio de lettering.** El 96 % de las acciones registradas con tu autoría (359 de 375) están en Lettering. En «naswa» hay 73 tiradas de dados a mano (cambiar una semilla o una variante), 60 de ellas con el pincel orgánico. El Criadero existe para absorber justo ese gesto, pero el orgánico no cría semillas, variantes ni mandos: solo los pesos de la CPPN. Lo probaste una vez (nasqa, G3 #6, 16:59 UTC), no aceptaste el resultado y no hay rastro de que volvieras a usarlo. Tu diagnóstico es correcto (§4.5).
2. **Lo más valioso del lab no se ve.** El Lector Simulado (percepción: color, confusión, blanco percibido, contraformas) es lo único que ningún editor comercial ofrece. En el dashboard no aparece. En el MCP solo llega, indirectamente, el blanco percibido, que usa `solve_spacing`. Color, confusión y contraformas solo salen por un script, como PNG.
3. **La promesa «visible y reversible» no se cumple en la práctica.** El historial del servidor no tiene interfaz. 12 de las 17 propuestas se aceptaron en ≤ 2,5 s, por script. En Espina, 11 de las 12 revisiones de agente entraron sin propuesta.
4. **La materia prima del diseño de autor está escondida o sin usar.** El brief no tiene editor. Hay 0 correcciones por glifo y 0 features propias en 53 instantáneas de 7 proyectos. El solucionador de espaciado calibrado solo existe por MCP.
5. **Calidad web y español.** La Espina variable pesa 2,6 MB en WOFF2 (Lab Sans pesa 36 KB). Líquida solo tiene a–z: «araña» se pinta «araa» y no avisa.

## 1. Método y límites

- **Tres estados del código.** Cada cita lleva el suyo, y sin etiqueta es **[5317]**.
  - **[5317]:** el árbol que sirve :5317, la rama `criadero-liquida` (2aae051, PR #3).
  - **[main]:** `main` local (99a0bc0); `origin/main` va por 5d5db0d (PR #2). En los dos el Criadero solo cría el pincel orgánico, con la misma σ.
  - **[fuentes]:** la rama `criadero-fuentes` (fb4f595). Sus servidores (:5418/:4418) estaban apagados cuando la revisé, así que la juzgo por el código y por la lámina `propuestas/criadero-fuentes.png`.
- **Capturas.** Las saqué con un contexto de navegador propio y bloqueé todo lo que no fuera GET, salvo `/preview` y `/lettering/render`. Están en `producto/ (capturas locales, sin versionar)`. Al cerrar mi contexto, `naswa` seguía en la rev 343 y los proyectos en sus revisiones; las revisiones posteriores son tuyas (ver abajo).
- **Uso.** Lo medí en `projects/*/history`, `projects/*/lettering/history`, `proposals.json`, `build/*.json` y `git log`. Las horas son UTC.
- **Lo que esto no mide.**
  - Lo que no deja rastro: mirar el Tester, renders por MCP, sesiones del Criadero sin «Guardar» o del Ritmo sin cambios.
  - «Sin traza» no equivale a «nunca usado»; donde lo afirmo, lo digo así.
  - Todo el historial abarca unas 23 horas: la primera revisión es del 2026-12-20 a las 23:13 UTC. Un «0 usos» refleja sobre todo lo último que se construyó.
  - «designer» es el autor por defecto al guardar lettering (`apps/server/src/lettering/routes.ts:19`), y algunos «designer» son scripts: la rev 1 de Cubierta llega 28 ms después de crearse. Los mensajes de «naswa» son etiquetas de la UI, así que esas sí son tuyas.
  - **Sin cambios por mi parte:** `find projects -newer producto/01-tester.jpg` (sin `build/`) solo muestra las revs 344–352 de «naswa». Se escribieron entre las 22:13 y las 22:17 UTC, después de cerrar mi contexto (última captura a las 22:03 UTC). Son tu trabajo en vivo: seis de las nueve son cambios de acabado.
  - Las comparaciones con Glyphs, FontLab y Fontra son conocimiento general, no las verifiqué aquí.

## 2. Uso real medido

| Superficie | Tú | Agentes o scripts | Dato |
|---|---|---|---|
| Lettering «naswa» (en espina) | **343 revs** en 5 h 16 min | 0 | 15:36–20:52 |
| Lettering «nasqa» (en demo) | 16 | 1 aceptada, 1 rechazada | más 1 propuesta del Criadero, **abierta** |
| Fuente espina | 13 | 12 (11 sin propuesta) | `scripts/espina.ts:109` hace PUT directo con `author: 'agent:engineer'` |
| Fuente quebrada | 3 | 13 | remates slab/none y fractura |
| demo, cubierta, prisma, órbita, sigilo | 0 | 1 (demo) / 0 | todos siguen en la rev 1 |
| Correcciones por glifo | 0 | 0 | 53 instantáneas revisadas |
| Kerning manual | 0 | 7 pares (quebrada, agent:spacer) | |
| Features OpenType propias | 0 | 0 | `features.extra` vacío en las 53 |
| Propuestas (17) | — | — | 12 resueltas en ≤ 2,5 s (script), 4 a ritmo humano (9–70 s), 1 abierta |
| Agente integrado | — | — | `GET /api/agent/status`: «No agent provider configured» |
| QA y release | — | 7 builds | 6 en un lote (16:20–16:33) y demo a las 17:52: 0 FAIL, OTS PASS |

Lo que más haces en «naswa»:
- 40 «Otra semilla: letra», 17 «Nueva semilla» y 16 «Variante: letra»: 73 tiradas (60 con el pincel orgánico, 10 en Líquida y 3 con fuentes);
- 32 cambios de acabado;
- 20 de Espejo, 10 de ellos en 25 s;
- 19 de Tracking y 17 de Caja;
- 17 presets de Líquida;
- 12 cambios de fuente de letras.

Es selección por tanteo y comparación A/B hecha a mano.

## 3. Ranking de subutilización

| # | Módulo | Valor potencial | Uso real | Causa |
|---|---|---|---|---|
| 1 | Percepción (Lector Simulado) | Muy alto, diferencial | 0 en la UI; en el MCP solo el blanco, a través de `solve_spacing` | **Invisible** |
| 2 | Criadero | Muy alto, diferencial | 1 propuesta abierta frente a 60 tiradas orgánicas a mano | **Limitado** (genoma orgánico) y **desconectado** (escondido; termina en propuesta) |
| 3 | Historial y linaje | Alto | 0: no hay UI | **Invisible** |
| 4 | Brief | Alto (raíz del diseño de autor) | 0 ediciones tuyas | **Invisible y desconectado** |
| 5 | Solucionador de espaciado calibrado | Alto | solo por MCP | **Invisible** |
| 6 | Glifo (correcciones por glifo) | Medio | 0 en 53 instantáneas | **Fricción**: no dice qué corregir |
| 7 | Variaciones | Bajo | 0 adopciones en el historial | **Limitado** (muta parámetros dormidos) y **duplicado** |
| 8 | Panel de agentes | Bajo | sin proveedor | **Desconectado** y sin rol para lettering |
| 9 | Release y QA | Medio | un lote por script | Fricción menor: olvida los resultados al recargar |

## 4. Módulo por módulo

Cada «Provecho» va ordenado por valor sobre esfuerzo.

### 4.1 Tester
- **Para qué:** la fuente real compilada (FontFace) en texto, cascada, párrafos, interfaz y espaciado, con A/B por instantáneas.
- **Valor estratégico:** bajo frente a Glyphs o FontLab, que tienen vistas de texto. Lo propio es la fuente real recompilada en vivo (13 ms) y el A/B.
- **Uso:** sin traza; es de solo lectura.
- **Crítica:**
  - El inspector muestra siempre parámetros que no aplican: «Látigo / Nudo / Grabado: No aplica a esta biblioteca» (`01-tester.jpg`, `13-agentes.jpg`).
  - El panel de agentes, al abrirse, recorta el texto de muestra (`13-agentes.jpg`).
- **Provecho:**
  1. Superponer el mapa de color perceptivo sobre el texto. `perception/colour.ts` ya corre en TS puro.
  2. Ocultar las filas «No aplica».

### 4.2 Glifos y Glifo
- **Para qué:** rejilla, y editor de esqueleto con nudges, deltas de parámetro por glifo, márgenes y una nota para agentes (`03-glifo.jpg`).
- **Valor estratégico:** bajo frente a un editor de contornos, porque aquí no se dibuja, por diseño. A favor: los nudges conservan la compatibilidad entre masters sin disciplina manual.
- **Uso:** 0 correcciones por glifo en 53 instantáneas de 7 proyectos. El rol Dibujante tampoco dejó ninguna.
- **Crítica:** nada te dice qué glifo necesita corrección. El rail no tiene marcas de problema, y «Añadir ajuste de parámetro…» es un desplegable de 30 nombres.
- **Provecho:** marcas en el rail que salgan del Lector (color atípico, par confundible, contraforma cegada). Al pulsarlas se abre Glifo en contexto `nXn` con una propuesta ya calculada.

### 4.3 Ritmo, espaciado y kerning
- **Para qué:** márgenes y kerning sobre HHOHH/nnonn (`04-ritmo.jpg`), kerning automático por perfiles y solucionador por blanco percibido calibrado con Plex, Inter, Noto y Work Sans (`naturaleza-para-todas-las-familias.md` §8).
- **Valor estratégico:** el solucionador es distintivo. En Source Sans, que quedó fuera del ajuste, baja el error de 5,24 a 3,81 u y emite propuestas. FontLab tiene autokern y existe HT Letterspacer, pero ninguno se calibra contra fuentes profesionales.
- **Uso:** `solve_spacing` solo existe en el MCP y en el rol Espaciador (`apps/server/src/tools.ts:191`, `agent.ts:36`). En la UI de Ritmo no hay botón; el único es «Contexto de…» (`Rhythm.tsx:110`). Kerning manual: 7 pares en todo el lab.
- **Crítica:** el mejor activo del módulo es invisible. Ritmo muestra números (82 82, 67 67) sin señalar qué es atípico.
- **Provecho:**
  1. Botón «Equilibrar» en Ritmo: `dryRun`, flechas sobre los márgenes y luego una propuesta.
  2. Colorear los pares atípicos de blanco percibido.

### 4.4 Variaciones
- **Para qué:** 9 mutaciones aleatorias con temperatura, para adoptar, interpolar o cruzar (`05-variaciones.jpg`).
- **Valor estratégico:** bajo. El MAP-Elites prometido en naturaleza §2.6 no existe.
- **Uso:** 0 «Adoptar» en todos los historiales.
- **Crítica:**
  - **Fichas casi iguales.** `Variations.tsx:24-35` muta todos los parámetros numéricos de los grupos activos sin consultar `paramApplies`. En Lab Sans, 14 de los 23 parámetros numéricos de Color, Forma y Remates no tienen efecto (serifa, esténcil, fractura, crecimiento…). Por eso las fichas salen casi iguales y sus leyendas engañan: «Largo de serifa 0.38», «Esténcil 6», «Corte fino 4».
  - **Dos implementaciones.** La herramienta MCP `generate_variations` sí filtra y además usa el brief (`tools.ts:98-133`). La de la UI no.
  - **Sin cambios discretos:** no toca remates ni terminales.
- **Nota:** otro agente investiga un congelamiento al cambiar de pestaña cerca de Variaciones. En una pasada (Lab Sans) no se congeló; no lo depuré.
- **Provecho:**
  1. Ya: filtrar con `paramApplies`.
  2. Sustituirla por el Criadero de fuentes y conservar «interpolar» como una operación de cruce (§5).

### 4.5 Criadero

**Para qué:** selección interactiva. Eliges entre camadas, cruzas y guardas, sin escribir números. Tiene un núcleo común, `packages/engine/src/breed.ts`, y una «especie» por tipo de pieza.

**Valor estratégico:** es el más alto del lab, junto con el Lector. Ni Glyphs, ni FontLab, ni Fontra tienen cría con genotipo y juicio perceptivo. Es la forma más directa de dar libertad con poca fricción.

**Estado real, por rama**

| | Genoma | Dispersa la camada | Descarta | Resultado |
|---|---|---|---|---|
| Orgánico, [main] y [5317] | Solo los pesos de la CPPN, σ 0,015 / 0,03 / 0,08 (`packages/lettering/src/breed.ts:13`; [main] `:10`) | No (`breed.ts:25-29` no tiene `describe`) | No | Fichas indistinguibles: `08-criadero-organico.jpg` (Media) y `09-criadero-organico-mas.jpg` (Más) |
| Líquida, [5317] (PR #3) | 8 mandos, semilla de palabra, semilla y variante por letra (`breed-liquid.ts:13-18`) | Sí (`:158`) | Sí (`:159`) | Variación real y letras fijables: `12-criadero-liquida.jpg` |
| Fuentes, [fuentes] | Un desplazamiento de parámetros, igual en todos los masters (`breed-font.ts:1-4`) | Sí (`lookOf`) | Sí, por percepción: contraformas cegadas, letras que se confunden, color desigual (`breed-font.ts:248`, `:360`) | Variación legible (slab, ancho, cuadratura) y descartes explicados, p. ej. Órbita: descartadas 18 de 32 (`ref-cf-1.jpg`, `ref-cf-3.jpg`) |

**Por qué el orgánico decepciona.** La CPPN solo mueve el ornamento: «Bones, ends and connections stay as the seed draws them» (`schema.ts:83`). Lo que tú buscas a mano son semillas, variantes, Crecimiento, Caos, Látigos y Espejo, y nada de eso está en el genoma.

La secuencia:
- 54 de las 60 tiradas orgánicas son anteriores al primer rastro del Criadero, así que por sí solas no prueban que el Criadero perdiera.
- A las 16:59 UTC lo probaste en «nasqa» y guardaste la G3 #6. Esa propuesta sigue abierta.
- No hay rastro de otro uso, aunque una sesión sin «Guardar» no deja traza. Después hubo 6 tiradas orgánicas más y 78 acciones en Líquida, que no tuvo Criadero hasta las 21:07 UTC (22a950d).

**Crítica transversal**
- **Entrada escondida:** un botón dentro de Lettering y la tecla C (`Lettering.tsx:147`). En [fuentes] es un botón al final de la barra de Variaciones, más la C.
- **Jerga:** σ, CPPN y RD aparecen en los títulos y avisos («σ 0.03», «La CPPN está apagada…», «Textura RD…», `criadero-lettering.ts:51-55`).
- **Salida en dos pasos:** «Guardar como propuesta» y luego aceptarla en otro panel (`Criadero.tsx:181`). Si lo eliges tú, proponértelo a ti mismo es fricción pura.
- **No ves lo que guardas:**
  - «Vista rápida, sin filtros» (`Criadero.tsx:187`): las fichas orgánicas se pintan sin RD.
  - Con la CPPN apagada, la ficha 1 se llama «Actual, con CPPN» y no es tu pieza real (`criadero-lettering.ts:51-54`).
- **Sin ampliar ni comparar:** no se puede abrir una ficha a tamaño real ni ponerla junto a su padre.
- **Linaje perdido:** solo queda como texto en el rationale (`breed.ts:51-60`).
- **Fuentes ([fuentes]):**
  - Solo mueve parámetros de master: ni esqueleto, ni alternativas estructurales (a o g de un piso, cola de la Q).
  - Excluye la orgánica (`criadero-fuente.ts:89`).

**Provecho**
1. **Darle al orgánico el genoma de Líquida.**
   - Genes: mandos del estilo, semilla global, y semilla y variante por letra, con la CPPN como un gen más.
   - Para dispersar la camada: un `describe` con tinta, ramas, extensión e inclinación, como el `gauge` de Líquida.
   - Esfuerzo medio: el patrón ya está hecho en `breed-liquid.ts`.
2. **«R» y el dado abren una camada** en lugar de una sola tirada. Tu hábito se convierte en selección.
3. **Lo que eliges tú se aplica directamente** (con deshacer). La propuesta queda para los agentes.
4. **Espacio para ampliar** una ficha, y A/B contra el padre.
5. **Linaje como árbol** dentro del historial (§4.7).
6. **Fuentes, después del merge:** genes estructurales (alternativas por glifo, nudges de esqueleto) y la orgánica con fichas en workers.

### 4.6 Lettering: pincel orgánico, Líquida y acabados
- **Para qué:** piezas únicas a partir de un proyecto de fuente, del pincel orgánico o de Líquida, con acabados Mono, Grabado, Plata, Cromo y Cromo líquido, y exportación a SVG, PNG o PDF (`07-lettering.jpg`, `10-lettering-naswa.jpg`, `11-lettering-liquida.jpg`).
- **Valor estratégico:** alto y único. Ningún editor tipográfico hace lettering generativo con acabados; eso se hace en Illustrator o a mano. Es donde trabajas.
- **Uso:** 359 acciones, más que todo lo demás junto.
- **Crítica:**
  - **Los rangos se quedan cortos.**
    - En «naswa» están en el máximo Crecimiento, Enlace, Látigos, Telaraña, Seda y Ruido (todos a 1).
    - Tracking está en el tope del slider, 0,5 (`LetteringInspector.tsx:169`), aunque el esquema admite hasta 1 (`schema.ts:48`).
  - **Comparas a mano:** 32 acabados, 20 Espejos y 12 fuentes de letras. El Tester tiene instantáneas A/B (`Tester.tsx:226-262`); Lettering no.
  - **Líquida solo tiene a–z.** El conjunto de esqueletos es `abcdefghijklmnopqrstuvwxyz`: sin ñ, sin tildes y sin cifras. El selector lo dice («Líquida (a–z)»), pero al escribir las letras que faltan se descartan sin aviso (`liquid/letter.ts:289-292`; `liquid.missing` no se lee en `apps/web`). «araña» sale «araa» (`11-lettering-liquida.jpg`), y los candados muestran «A R A A» (`12-criadero-liquida.jpg`). En un lab hecho para el español, esto es un error de calidad.
  - **Chrome que no corresponde:** en Lettering siguen el rail de glifos de la fuente y el slider de masters (`App.tsx:116`; `10-lettering-naswa.jpg`).
  - **La pieza no tiene casa propia.** «naswa» vive en el proyecto espina, usa el pincel orgánico y hoy dice «araña». Reutilizas una pieza en vez de duplicarla.
  - **No llega a las fuentes:** exporta SVG, PNG o PDF (`lettering/specs.ts:63-70`), pero ni un glifo, ni una ligadura, ni COLRv1.
- **Provecho:**
  1. ñ, tildes y cifras en Líquida, y aviso de las letras que faltan (calidad; esfuerzo bajo a medio).
  2. A/B e instantáneas en Lettering (fricción; esfuerzo bajo).
  3. Rangos de la UI iguales a los del esquema, y un modo «más allá» en los mandos (libertad; esfuerzo bajo).
  4. Ocultar el chrome de fuentes en Lettering (fricción; esfuerzo bajo).
  5. «Duplicar» y «Nueva desde esta» (fricción; esfuerzo bajo).
  6. Exportar a fuente (§5; esfuerzo medio-alto).

### 4.7 Propuestas e historial
- **Para qué:** todo cambio de agente llega como propuesta reversible. El historial guarda el autor y permite restaurar.
- **Valor estratégico:** alto en teoría, por la procedencia de cada cambio. Fontra tiene colaboración en vivo, pero ninguno de los tres tiene un flujo de propuestas de agentes.
- **Uso:**
  - **Propuestas:** de 17, 12 se resolvieron en ≤ 2,5 s (siete de ellas exactamente en 2,5 s: un script), 4 a ritmo humano y 1 está abierta.
  - **Atajo directo:** en Espina, 11 de 12 revisiones de agente entraron por PUT directo (`scripts/espina.ts:109`).
  - **Sin interfaz:** `api.history` y `api.restore` existen (`apps/web/src/lib/api.ts:82-83`) y no los llama nadie. Solo queda el deshacer de la sesión (`apps/web/src/lib/store.ts:259`).
- **Crítica:** la garantía central del producto («visible y reversible») depende de una interfaz que no existe y de un flujo que los scripts se saltan.
- **Provecho:**
  1. Una línea de tiempo con miniaturas, autor y «Restaurar». Esfuerzo bajo: el API ya está.
  2. Cerrar el PUT directo con autor de agente, o registrarlo como «auto».
  3. Mostrar las propuestas como fichas A/B frente al estado actual, reutilizando la rejilla del Criadero.

### 4.8 Panel de agentes y roles
- **Para qué:** lanzar seis roles con un proveedor propio; además es la bandeja de propuestas.
- **Valor estratégico:** bajo hoy. El diferencial real está en el MCP.
- **Uso:**
  - Sin proveedor configurado.
  - Según el README, ningún proveedor ha corrido con una clave real. De los 8 de la tabla, 6 están sin probar y los otros 2 solo contra mocks.
  - Los autores `agent:art-director`, `agent:spacer` y `agent:engineer` vienen de sesiones externas o de scripts, no del panel.
- **Crítica:**
  - Ocupa unos 300 px y deja «Lanzar» deshabilitado (`13-agentes.jpg`).
  - Ningún rol cubre lettering, que concentra el 96 % del uso (`agent.ts:17-46`).
- **Provecho:** quedarse con la bandeja de propuestas (útil también para el MCP), con un «pide esto a tu agente» que copie el prompt. Congelar los proveedores.

### 4.9 Servidor MCP
- **Para qué:** que cualquier harness maneje el lab con las mismas herramientas (`apps/server/src/specs.ts`; el cliente son 115 líneas).
- **Valor estratégico:** alto. Es la vía que de verdad se usa (README: Claude Code «in daily use»; autores `agent:claude-code`).
- **Crítica:**
  - Hay configuraciones para 12 harnesses y solo uno está probado: mantenimiento sin uso.
  - Expone lettering, pero no el Criadero, y del Lector solo el blanco a través de `solve_spacing`. Un agente no puede pedir «una camada» ni el informe de color y confusión.
- **Provecho:**
  1. Herramienta `breed`: camada como hoja de contacto, con linaje.
  2. Herramienta `perceive`.
  3. No sumar más harnesses.

### 4.10 Percepción y checks
- **Para qué:**
  - **El Lector** (`packages/engine/src/perception/`, 1.355 líneas):
    - color tipográfico;
    - confusión a 9, 12, 16 y 48 px;
    - blanco percibido;
    - contraformas cegadas;
    - tildes entre pesos.
  - **Checks heurísticos:** `runChecks`, a través de `run_checks`.
- **Valor estratégico:** el más diferencial del lab. La lámina de demo encuentra defectos reales: 5/S con NCC 0,98, «nj» con +85 % de blanco, la ð cerrada a 9 ppem (`ref-percepcion-demo.jpg`).
- **Uso:**
  - El informe completo (color, confusión, contraformas, tildes) solo sale de `scripts/perception.ts`, como PNG en `propuestas/`. Hay 0 referencias en `apps/` [5317].
  - El blanco percibido sí trabaja: `solve_spacing` lo usa (`spacing/solve.ts:8`), pero solo por el MCP. `checks.ts` no usa el Lector.
  - En [fuentes] el Criadero lo usa para descartar crías.
  - `run_checks` no aparece en la UI.
- **Crítica:** invisible. Las láminas estáticas envejecen con cada cambio y nadie las vuelve a generar.
- **Provecho:**
  1. Un panel «Lector» en el dashboard: mapa de color en el Tester, marcas en Glifos y blanco percibido en Ritmo. Valor alto con esfuerzo medio: es TS puro y corre en el navegador.
  2. `perceive` en el MCP.
  3. Informe en Release, que solo bloquea en familias de lectura (naturaleza §5).

### 4.11 OpenType, metadatos y brief
- **Features:** ninguna propia en 53 instantáneas; las de cada biblioteca vienen de su código. Pueden quedarse en el MCP y en el rol Ingeniero.
- **Metadatos:** se editan en el inspector y Release los señala (`06-release.jpg`: licencia sin URL, Vendor NONE, sin autor). Funciona.
- **Brief:**
  - No tiene editor en la UI: solo aparece en los diffs de `lib/proposals.ts`.
  - El de demo está vacío.
  - Alimenta el sesgo de `generate_variations` (`tools.ts:98-109`), pero no la rejilla de la UI ni el Criadero.
- **Crítica:** el brief es la raíz del diseño de autor y no lo ves.
- **Provecho:** editarlo al crear el proyecto y verlo en la cabecera del inspector. Que decida qué grupos y descriptores mueve el Criadero (§5).

### 4.12 QA y release
- **Para qué:** OTS y Font Bakery universal; WOFF2 variable más estáticas, subconjuntos y CSS con fallback métrico.
- **Valor estratégico:** medio. Hay herramientas públicas (fontmake, gftools); aquí el valor es tenerlo integrado en un clic, no ser distinto.
- **Uso:** 7 `qa.json`, todos con 0 FAIL y OTS PASS. Seis se construyeron en un lote de 13 minutos y demo se repitió a las 17:52. No hay rastro de que salieran de la pestaña.
- **Crítica:**
  - **Olvida resultados:** la pestaña no recuerda el último QA al recargar. `useJobs` vive en memoria (`lib/actions.ts:9`) y el `qa.json` del disco no se lee.
  - **QA desactualizado sin aviso:** el de Espina es de la rev 14 y el proyecto va por la 25.
  - **Peso web:** la Espina variable pesa 2,6 MB y sus estáticas entre 300 y 625 KB; Lab Sans variable pesa 36 KB. Para la orgánica, «web first» no se cumple.
- **Provecho:**
  1. Leer el `qa.json` al abrir.
  2. Un presupuesto de peso por familia, con aviso.
  3. Un release propio para lettering: SVG optimizado o COLRv1.

### 4.13 Proyectos y bibliotecas
- **Para qué:** cinco kits paramétricos.
  - sans: Lab Sans;
  - deco: Prisma, Órbita y Sigilo;
  - elastic: Cubierta;
  - fractura: Quebrada;
  - organic: Espina.
- **Valor estratégico:** cada kit es una familia compatible e interpolable desde el primer minuto; en Glyphs habría que dibujarla. Pero son cinco estéticas cerradas, y una nueva exige código: no hay contrato `LibraryModule` (naturaleza §1, §3.3).
- **Uso:** deco ×3 y Cubierta tienen 0 ediciones tuyas desde que se crearon; quebrada 3, espina 13, demo 0.
- **Crítica:**
  - **Creación pobre:** un `prompt()` nativo que siempre crea sans (`TopBar.tsx:28-31`), sin elegir biblioteca ni brief.
  - **Proyectos congelados:** cuatro de los siete son muestras sin tocar.
- **Provecho:** un asistente de creación (nombre, biblioteca, brief y texto de muestra), que es el paso 3 del orden aprobado. Tratar deco y Cubierta como muestras, no como proyectos activos.

### 4.14 Fricción transversal
- **Enlaces que no navegan:** no hay manejador `hashchange` en `apps/web/src`. Pegar un enlace `#/p=…&m=…` o pulsar «atrás» no cambia de pestaña ni de proyecto hasta recargar; me pasó al sacar las capturas 02–04.
- **Creación con `prompt()` nativo** (§4.13).
- **Ruido de interfaz:** las filas «No aplica» (§4.1) y el chrome de fuentes en Lettering (§4.6).

## 5. Conexiones que multiplican el valor

1. **Lector → Criadero.** En [fuentes] el Lector ya descarta crías. Falta:
   - poner la puntuación en cada ficha;
   - poder dirigir la cría («más color», «menos confusión»);
   - en Líquida, sumar la lectura (el reconocedor de 14 fuentes de `analisis-liquido.md` §10) como guarda.
2. **Variaciones y Criadero, una sola superficie, «Explorar».** La rejilla pasa a ser la G0, e interpolar es un cruce con t. `generate_variations` del MCP y el Criadero compartirían el núcleo `breed.ts`.
3. **Criadero → historial.** Cada camada y cada elección es un nodo, y restaurar es volver a una rama. Lo pide la naturaleza §2.6: «la genealogía queda en el historial».
4. **Brief → Criadero y Variaciones.** El brief fija los descriptores y el sesgo, y decide qué grupos se mueven. Es el puente al paso 3 del orden aprobado: fuentes nuevas desde un brief.
5. **Lettering → fuentes.** La dirección fuentes → lettering ya existe (12 cambios de «fuente de letras»). Falta la contraria:
   - las letras de Líquida elegidas en el Criadero, como alternativas de una display;
   - un logotipo como glifo o ligadura de una fuente de marca;
   - los acabados como COLRv1.

   Ese es el camino a las fuentes de marca desde donde ya trabajas.
6. **MCP → Criadero.** Que el agente Explorador proponga camadas en vez de parámetros sueltos, y que elijas tú.
7. **Lector → Glifo y Ritmo.** Marcas que abren el glifo o el par con una propuesta lista. Así Glifo tendría un motivo para usarse.

## 6. Qué parar o recortar

- **El lanzador del agente integrado y los proveedores sin probar:** congelarlos y dejar el panel como bandeja de propuestas.
- **Nuevos harnesses MCP:** no sumar más.
- **Variaciones tal como está:** retirarla cuando entre el Criadero de fuentes. Mientras tanto, filtrar con `paramApplies`.
- **El PUT directo con autor de agente y las aceptaciones por script:** que pasen por propuesta o que queden registrados como «auto».
- **La orgánica como fuente web (2,6 MB):** no invertir más en sus features de fuente. Su valor está en el lettering, las estáticas de display y COLRv1.
- **Las filas «No aplica a esta biblioteca»** del inspector: ocultarlas.
- **Láminas PNG hechas a mano como entregable** (percepción, espaciado): dejarlas cuando exista el panel del Lector.
- **Redes neuronales y autómatas** (naturaleza §9): seguir aparcados, como ya se decidió.

## 7. Hoja de ruta: los próximos 5 movimientos

Respeta el orden aprobado: Líquida, fuentes del lab, fuentes nuevas desde un brief y fuentes externas.

| # | Movimiento | Gana | Esfuerzo |
|---|---|---|---|
| 1 | **El Criadero cría lo que hoy tiras a mano.** Merge del PR #3 (Líquida) y genoma orgánico ampliado (mandos, semillas y variantes, con la CPPN como gen y `describe`). R abre una camada; lo que eliges tú se aplica con deshacer; ampliar una ficha y A/B frente al padre | **Libertad, fricción** | Medio |
| 2 | **Lettering sin cortes.** ñ, tildes y cifras en Líquida, con aviso de las faltantes; instantáneas A/B; rangos de la UI = los del esquema; fuera el chrome de fuentes; «Duplicar» | **Calidad, fricción** | Bajo |
| 3 | **El Criadero de fuentes sustituye a Variaciones** (rama [fuentes]), con la puntuación del Lector en cada ficha e interpolar como cruce | **Libertad, calidad** | Medio (la mayor parte ya existe) |
| 4 | **El Lector en el dashboard.** Mapa de color en el Tester, marcas en Glifos, «Equilibrar» en Ritmo (`solve_spacing` con `dryRun`) y `perceive` y `breed` en el MCP | **Calidad** | Medio |
| 5 | **Historial y brief a la vista.** Línea de tiempo con miniaturas y Restaurar (el API ya está), el linaje del Criadero como árbol, y un asistente de proyecto con biblioteca y brief (prepara el paso 3 del orden) | **Fricción, libertad** | Bajo-medio |

**Sobre el paso 4 del orden aprobado (fuentes externas).** Una fuente de contornos no tiene parámetros que criar. Antes habrá que extraerle un esqueleto, o limitar la cría a lo que sí trae: espaciado, kerning y los ejes que ya tenga.

## Anexo: capturas

En `producto/ (capturas locales, sin versionar)`:

| Archivo | Qué muestra |
|---|---|
| `01-tester.jpg` | Tester |
| `02-glifos.jpg` | Glifos |
| `03-glifo.jpg` | Glifo |
| `04-ritmo.jpg` | Ritmo |
| `05-variaciones.jpg` | Variaciones, con leyendas de parámetros dormidos |
| `06-release.jpg` | Release |
| `07-lettering.jpg` | nasqa |
| `08-criadero-organico.jpg` | Criadero orgánico, nivel Media |
| `09-criadero-organico-mas.jpg` | Criadero orgánico, nivel Más |
| `10-lettering-naswa.jpg` | Pieza naswa |
| `11-lettering-liquida.jpg` | «araña» en Líquida, pintada «araa» |
| `12-criadero-liquida.jpg` | Criadero de Líquida |
| `13-agentes.jpg` | Panel de agentes |
| `ref-cf-0.jpg`, `ref-cf-1.jpg`, `ref-cf-3.jpg` | Recortes de la lámina del Criadero de fuentes |
| `ref-percepcion-demo.jpg` | Lámina de percepción de demo |
