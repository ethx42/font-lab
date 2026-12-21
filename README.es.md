# Font Lab: laboratorio tipográfico agéntico

[English](README.md) · Español

Laboratorio para diseñar y producir fuentes custom (web primero, también TTF para apps y escritorio) con máxima compatibilidad y diseño de autor. El diseñador experimenta y decide. Los agentes (Claude) aceleran el trabajo de foundry: dirección de arte desde un brief, exploración, dibujo fino, espaciado y kerning, ingeniería, QA y release. Cada cambio de agente es una propuesta visible y reversible.

Los glifos no se dibujan a mano alzada. Salen de un motor paramétrico: esqueletos, expansión de trazo y ADN por master. Así todos los masters son compatibles para interpolar, y el diseñador y los agentes editan la misma fuente (parámetros más deltas por glifo).

## Arquitectura

```
packages/engine   TypeScript puro (navegador + Bun): geometría, trazos, parámetros, glifos, bibliotecas, kerning, checks, FontIR
pipeline/         Python (uv): fontTools (FontBuilder, cu2qu conjunto, varLib), skia-pathops, OTS, Font Bakery
apps/server       Bun + Hono (:4317): proyectos JSON, historial, propuestas, worker Python persistente, preview, release, QA, SSE, agente in-app
apps/web          React + Vite (:5317): dashboard (Tester, Glifos, Glifo, Ritmo, Variaciones, Release)
apps/mcp          Servidor MCP stdio: cliente delgado del API HTTP con el mismo registro de herramientas
projects/<id>/    project.json (fuente de verdad), history/<rev>.json, proposals.json, build/ (release)
```

El motor produce un `FontIR`. El worker (`python -m fontlab.worker`, JSON-lines) lo compila a TTF/WOFF2 estáticas y variable, subsets latinos, `fonts.css` y `specimen.html`. El dashboard dibuja SVG directo del motor (instantáneo con sliders) y además carga la "fuente real" compilada en el servidor vía `FontFace`.

## Cómo correr

Requisitos: Bun ≥ 1.3, [uv](https://docs.astral.sh/uv/) y Python ≥ 3.12.

```sh
bun run setup          # bun install + (cd pipeline && uv sync)
bun run dev            # server http://localhost:4317 + dashboard http://localhost:5317
```

- Verificación: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web` y `bun test packages apps/server`.
- `.env` es opcional (copiar `.env.example`). Solo hace falta `ANTHROPIC_API_KEY` para el agente in-app. El server la lee del `.env` del repo, nunca del entorno global. Sin key todo lo demás funciona y el panel de agentes lo explica.
- Proyectos: `POST /api/projects {family}` crea una sans. Para cambiar de biblioteca, `PUT /api/projects/:id` con `library: 'deco' | 'elastic' | 'fractura'`. Los proyectos deco de ejemplo ya vienen en `projects/`.

### MCP (Claude Code)

`.mcp.json` registra el servidor `font-lab` (`bun apps/mcp/src/index.ts`). Necesita el server corriendo. Se configura por entorno, no lo decide el modelo:

| Variable | Uso |
|---|---|
| `FONTLAB_URL` | API del lab (por defecto `http://localhost:4317`) |
| `FONTLAB_PROJECT` | proyecto por defecto (`demo`); cada tool acepta `projectId` |
| `FONTLAB_MODE` | `propose` (cambios como propuestas) o `auto` (se aplican como nuevas revisiones) |
| `FONTLAB_AUTHOR` | autor registrado en el historial |

Herramientas (15, compartidas con el agente in-app): `get_project`, `set_brief`, `propose_params`, `generate_variations`, `set_glyph_edit`, `set_kerning`, `set_meta`, `set_features`, `render_specimen`, `run_checks`, `build_release`, `run_qa`, `list_history`, `list_proposals`, `restore`.

## Flujo agéntico

Los roles son las etapas de una foundry. Todos leen el proyecto y miran renders (`get_project`, `render_specimen`, `list_history`, `list_proposals`) antes de opinar. Cada rol solo recibe las herramientas de su etapa (`apps/server/src/agent.ts`):

| Rol | Misión | Herramientas propias | Compuerta del diseñador |
|---|---|---|---|
| Director de arte (`art-director`) | Brief → ADN de la familia, juzgado en n o H O a e | `set_brief`, `propose_params`, `generate_variations` | aprueba ADN y glifos de control |
| Explorador (`explorer`) | Variantes alrededor de la dirección actual, propone las mejores | `generate_variations`, `propose_params` | elige o cruza |
| Dibujante (`drafter`) | Correcciones ópticas por glifo (deltas, nudges, márgenes) | `set_glyph_edit`, `run_checks` | correcciones finales |
| Espaciador/Kerner (`spacer`) | Ritmo: márgenes y kerning manual moderado | `set_glyph_edit`, `set_kerning`, `run_checks` | firma pares modelo |
| Ingeniero (`engineer`) | Metadatos, features OpenType, release | `set_meta`, `set_features`, `build_release` | — |
| Auditor QA (`qa`) | OTS + Font Bakery, reporta FAIL primero, no cambia el diseño | `run_checks`, `build_release`, `run_qa` | decide el release |

En modo `propose`, cada cambio crea una propuesta con su explicación. El diseñador la previsualiza y la acepta o rechaza en el dashboard. Todo queda en el historial con autor (`designer` o `agent:<rol>`) y se puede restaurar. Hay dos superficies para el mismo registro: MCP local (Claude Code, sin API key) y agente in-app (`POST /api/agent/run {projectId, goal, role, mode}`).

## Bibliotecas de glifos

`Project.library` aplica a toda la familia:

- **sans** (por defecto): sans paramétrica por esqueletos. Charset Latin Core / latin-es, eje `wght` 300–800 con masters Light, Regular y Bold. Es el proyecto `demo` (Lab Sans).
- **deco**: sistema geométrico de display, unicase (`decoProject(id, dirección)` en el motor).
  - **Prisma**: triángulos equiláteros y círculos, astas masivas, cortes a 0°/45°. Ejes `wght` 400–900 y `STEN` 0–100, que pasa de sólida a **Esténcil**.
  - **Órbita**: vértices redondeados, cortes en arco, unicase más legible (`wght` 400–900).
  - **Sigilo**: monolínea de geometría sagrada, de hairline a medium (`wght` 100–500).
- **fractura**: **Quebrada**, fractura de autor para titulares: pluma ancha a 40°, curvas quebradas en facetas, remates en diamante, oblicua de 13° (`wght` 400–900) y `ss01` Relieve (`fracturaProject(id)` en el motor).
- **elastic**: **Cubierta**, monolineal elástica de display: techos, línea de piso compartida y skyline con `calt` (más `ss01`). En un proyecto, el peso controla el trazo, y el ancho y la altura de mayúsculas controlan la caja. Las métricas verticales salen de la tinta. La variable completa `wdth × HGHT × ROOF` (27 masters) se compila con `bun scripts/cubierta.ts build`.

## Criterios de compatibilidad (aceptación de release)

- OTS PASS en todos los binarios (TTF y WOFF2) y Font Bakery `universal` con 0 FAIL. Ambos se corren desde Release, `POST /api/projects/:id/qa` o `run_qa`.
- Métricas verticales según Google Fonts: typo = hhea ≈ 1.2 em con line gap 0, `USE_TYPO_METRICS`, y usWin = bbox de toda la familia (igual en todas las estáticas).
- `fsType` 0 para licencias abiertas y 8 para propietarias. Nombres RIBBI (1/2) más tipográficos (16/17), solo plataforma Windows.
- Sin hinting manual: `prep` con smart dropout y `gasp`.
- WOFF2 como único formato web: variable con STAT y estáticas de respaldo en `@supports not (font-variation-settings: normal)`, más subsets `latin`.
- CSS con `font-display: swap` y un fallback local (Arial/Helvetica) con `size-adjust` y overrides de ascent, descent y line gap, para evitar CLS.
- Kerning por clases, con valores por debajo de ~40 % del avance. Cobertura Latin Core.
- Compatibilidad entre navegadores: las WOFF2 cargadas con `FontFace` deben reproducir los avances del motor en cada master. Verificado en Chromium y WebKit con diferencia de 0 px a 1000 px. Firefox no está probado en esta máquina.

## Documentación

- Diseño: [docs/superpowers/specs/2026-12-20-font-lab-design.md](docs/superpowers/specs/2026-12-20-font-lab-design.md)
- Informe de investigación: [reports/Laboratorio tipográfico agéntico.md](<reports/Laboratorio tipográfico agéntico.md>)
- Notas de investigación (flujo profesional, criterios enterprise, IA paramétrica, toolchain, compatibilidad web, UX): [research_notes/](<research_notes/Laboratorio tipográfico agéntico/>)
- Stack y versiones instaladas: [.claude/stack.md](.claude/stack.md)
