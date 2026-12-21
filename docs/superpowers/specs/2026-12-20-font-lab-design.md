# Font Lab — diseño (2026-12-20)

## Intención
Laboratorio para producir **fuentes custom multipropósito (web primero) de máxima compatibilidad y alto grado de diseño de autor**. Un diseñador tipográfico experimenta y decide; agentes (Claude) aceleran el trabajo de foundry (dirección de arte desde un brief, exploración, espaciado/kerning, features, QA, release) sin quitarle autoría.

- **Objetivos**: familia variable `wght` + estáticas, WOFF2 para web, TTF para apps/escritorio; pasa OTS y Font Bakery `universal` sin FAIL; cobertura Latin Core; dashboard de mínima fricción.
- **No-objetivos (v1)**: scripts no latinos, cursivas verdaderas (sí oblicua), hinting manual VTT, color fonts.
- **Anti-objetivos**: que el LLM dibuje Béziers a mano alzada (la investigación lo descarta: <50% reconocibilidad); cambios de agente no visibles o no reversibles; enviar contornos a servicios externos sin decisión del diseñador.

## Enfoques considerados
1. **Paramétrico por esqueletos + expansión de trazo con modulación (elegido)**: geometría determinista, compatibilidad entre masters garantizada por topología fija, el diseñador y los agentes editan la misma fuente (parámetros + deltas). Validado en spike (n o H O a e, 6 variantes) y compilado a TTF/WOFF2/variable con OTS PASS.
2. Integrar Fontra/Glyphs vía MCP: editor maduro, pero los agentes seguirían sin un modelo paramétrico y la experimentación rápida (sliders/variantes) no existe.
3. Generación ML (VecGlypher, difusión): no apta para producción latina (2026).

## Arquitectura
```
packages/engine   TS puro (navegador + Bun): geometría, trazos, parámetros, glifos, proyecto, kerning, IR
pipeline/         Python (uv): fontTools (FontBuilder, cu2qu conjunto, varLib), skia-pathops, OTS, Font Bakery
apps/server       Bun + Hono: proyectos (JSON en projects/), worker Python persistente, SSE, release, QA, agente
apps/mcp          Servidor MCP stdio (Claude Code / Desktop) → cliente delgado del API HTTP
apps/web          React + Vite: dashboard
```
- Fuente de verdad: `projects/<id>/project.json` (tipo `Project` en `packages/engine/src/project.ts`). Historial: `projects/<id>/history/<rev>.json` (snapshot por guardado con autor `designer|agent:<rol>` y mensaje).
- Compilación: el motor produce `FontIR` (`ir.ts`); el worker (`python -m fontlab.worker`, JSON-lines por stdin/stdout) responde `compile_preview`, `build_release`, `qa`.
- Interacción instantánea: el dashboard renderiza SVG directo del motor (60 fps con sliders). La "fuente real" en el navegador (FontFace) se compila en el servidor con debounce (~150 ms) para el tester tipográfico.

## Modelo de autoría (capas, todas compatibles para interpolación)
1. **ADN por master** (`Master.params`, ver `PARAM_SPECS`): proporciones, color, forma, remates, ritmo. Discretos (`terminal`, `serif`) son de familia.
2. **Deltas por glifo** (`GlyphEdit`): `paramDeltas`, `nudges` de nodos del esqueleto (los handles acompañan), `lsb/rsb` deltas.
3. **Kerning**: automático por clases (`kl`/`kr` de cada glifo) + manual (deltas por par).
4. Instancias en cualquier punto del eje: `paramsAt` / `previewIR`.

## Flujo agéntico (roles = etapas de una foundry, con compuertas humanas)
| Etapa | Rol agente | Herramientas | Compuerta del diseñador |
|---|---|---|---|
| Brief → ADN | Director de arte | `get_project`, `set_brief`, `propose_params`, `render_specimen` | Aprueba ADN y glifos de control (n o H O a e) |
| Exploración | Explorador | `generate_variations` (N variantes en rangos), `render_specimen` | Elige / cruza (interpolar dos) |
| Detalle | Dibujante | `set_glyph_edit` (deltas/nudges), `render_glyph` | Correcciones ópticas finales |
| Ritmo | Espaciador/Kerner | `set_kerning`, `run_checks` | Firma pares modelo |
| Ingeniería | Ingeniero | `set_meta`, `set_features`, `build_release` | — |
| QA | Auditor | `run_qa` (OTS + Font Bakery), `run_checks` (lab) | Decide release |

Cada cambio de agente es una **propuesta** (diff de parámetros/ediciones) con explicación; se aplica sólo al aceptar (o en modo autónomo explícito), queda en historial y es reversible. El crítico visual usa `render_specimen` (PNG) — nunca juzga glifos sólo con texto.

Dos superficies para el mismo registro de herramientas: **MCP local** (Claude Code en plan Max, sin API key) y **agente in-app** opcional (`ANTHROPIC_API_KEY` sólo en `.env` del proyecto; si falta, el panel lo explica y todo lo demás funciona).

## API HTTP (apps/server, puerto 4317)
- `GET /api/projects` · `POST /api/projects {family}` · `GET /api/projects/:id` · `PUT /api/projects/:id {project, author, message}` (rev optimista: 409 si `rev` no coincide)
- `GET /api/projects/:id/history` · `POST /api/projects/:id/restore {rev}`
- `POST /api/projects/:id/preview {location}` → `font/ttf` (fuente real para FontFace)
- `POST /api/projects/:id/release` → `{files:[{name,bytes,kind,url}], css, specimenUrl}` en `projects/:id/build/`
- `POST /api/projects/:id/qa` → `{ots:[], fontbakery:[{group,counts,issues}]}`
- `GET /api/projects/:id/render.png?text=&size=&location=` (PNG para crítica visual)
- `GET /api/events` (SSE: `project:updated {id,rev,author}`, `agent:*`)
- `POST /api/projects/:id/proposals` · `POST /api/proposals/:pid/accept|reject` · `GET /api/projects/:id/proposals`
- `POST /api/agent/run {projectId, goal, mode:'propose'|'auto'}` (sólo si hay API key)
- `GET /files/:id/build/...` estáticos de release

## Dashboard (apps/web)
Herramienta profesional densa, oscura/clara, el texto tipográfico es el protagonista. Layout: barra superior (proyecto, eje/instancia, estado de compilación, ⌘K) · riel izquierdo (glifos agrupados, estado) · lienzo central con modos · inspector derecho (ADN agrupado, sliders con valor editable, rango "experimental", por master o instancia) · panel de agente/propuestas plegable.
Modos del lienzo: **Tester** (waterfall, párrafos ES/EN/multilingüe, contextos UI web reales con CSS, cadenas de espaciado, comparación A/B vs snapshot), **Glifos** (grilla), **Glifo** (esqueleto editable + contorno + métricas, deltas por glifo), **Ritmo** (línea de texto con márgenes/kerning arrastrables), **Variaciones** (grilla de variantes, cruzar, adoptar), **Release** (QA, archivos, CSS `@font-face`, tamaños).
Fricción mínima: todo con teclado (⌘K, ⌘Z/⇧⌘Z, flechas ±1/⇧±10), URL compartible del estado del tester, autoguardado, skeleton loaders (no spinners).

## Criterios de compatibilidad (aceptación de release)
OTS PASS en todos los binarios · Font Bakery `universal` 0 FAIL · métricas verticales GF (typo = hhea ≈ 1.2 em con line gap 0, win = bbox de la familia, USE_TYPO_METRICS) · `fsType` 0 (licencias abiertas) u 8 (propietarias) · nombres RIBBI (1/2) + tipográficos (16/17), sólo Windows · `prep` smart dropout + `gasp` (o ttfautohint en estáticas) · WOFF2 como único formato web · variable `wght` con STAT + estáticas · kerning por clases ≤ ~40% del avance · cobertura Latin Core · CSS con `font-display: swap` y fallback con `size-adjust`.
