# Font Lab: laboratorio tipográfico agéntico

[English](README.md) · Español

Font Lab es un laboratorio para diseñar y publicar fuentes custom: web primero, y también TTF para apps y escritorio. El diseñador decide. Los agentes hacen el trabajo de foundry alrededor de esas decisiones: dirección de arte desde un brief, exploración, correcciones ópticas, espaciado y kerning, ingeniería y QA. Cada cambio de un agente llega como propuesta visible y reversible. Los glifos salen de un motor paramétrico (esqueletos, expansión de trazo, ADN por master), así que todos los masters siguen siendo compatibles para interpolar. También puedes retocar o dibujar cualquier letra, y empezar desde un lienzo vacío. Un agente también puede dibujar, pero solo como propuesta que tú aceptas o rechazas, incluso en modo auto.

Trae tu propio agente: cualquier harness MCP (Claude Code, Codex, Cursor/Grok Build, Copilot, opencode, Gemini, Devin, DeepSeek Harness…) puede manejar el lab. El agente integrado funciona con Anthropic, DeepSeek, OpenAI, OpenRouter, Ollama o cualquier servidor compatible con OpenAI.

![El dashboard: tester con la fuente real compilada, lista de glifos y sliders de ADN del master](propuestas/ui2/ui2-tester-texto.png)

## Inicio rápido (5 minutos)

Necesitas [Bun](https://bun.sh) 1.5+ (actualízalo como lo instalaste: `bun upgrade`, o `brew upgrade bun` con Homebrew) y [uv](https://docs.astral.sh/uv/). uv instala Python 3.12 si falta. Desarrollado y probado en macOS (Apple Silicon).

```sh
bun run setup   # bun install, luego uv sync en pipeline/
bun run dev     # API en http://127.0.0.1:4317, dashboard en http://localhost:5317
```

1. Abre http://localhost:5317. Los proyectos de ejemplo de `projects/` cargan al momento.
2. Mueve los sliders de ADN. El motor redibuja al instante y la "fuente real" (compilada en el servidor) lo sigue.
3. Conecta un agente, de una de dos formas:
   - **Tu harness, sin clave.** Abre el repo en un harness con configuración incluida (tabla de abajo) y aprueba el servidor `font-lab`. Para cualquier otro, ejecuta `bun run mcp:config <harness>`. Luego pide: *«Lista los proyectos, usa quebrada, mira el specimen y propón más contraste en Black»*.
   - **El agente integrado.** Copia `.env.example` a `.env`, pon una clave (por ejemplo `DEEPSEEK_API_KEY`) y lanza una tarea desde el panel Agentes.
4. Revisa las propuestas en el panel Agentes: puedes verlas en el lienzo antes de aceptarlas o rechazarlas.

Verificación: `bunx tsc -p tsconfig.json` · `bunx tsc -p apps/web` · `bun run test`.

## Usar con tu harness

El servidor MCP `font-lab` (`apps/mcp`) es un cliente delgado del API HTTP del lab. Expone las 20 herramientas del lab, las 6 de lettering y además `list_projects`, `use_project`, `list_starts` y `create_project`, así que cambias o empiezas proyectos pidiéndolo, sin editar archivos. Todas las herramientas aceptan también un `project` opcional. El servidor resuelve sus propias rutas, así que funciona desde cualquier directorio. Encuentra el API con `FONTLAB_URL` (las entradas generadas y versionadas lo fijan), o con `PORT` del `.env` del repo.

Las configuraciones de proyecto incluidas usan `bun` y una ruta relativa al repo: abre el harness en la raíz del repo. Si tu editor no encuentra `bun` (las apps con interfaz gráfica no suelen tener `~/.bun/bin` en el PATH), usa `bun run mcp:config <harness> --write`. Instala la entrada en tu configuración de usuario con rutas absolutas, conserva los demás servidores y guarda una copia `.bak` del archivo anterior. Sin `--write`, el comando imprime el fragmento por stdout. Opciones: `--project <id>`, `--mode propose|auto` y `--url <api>` (si no es loopback, añade `--allow-remote`).

| Harness | Config de proyecto (incluida) | Ámbito de usuario | Estado |
|---|---|---|---|
| Claude Code | `.mcp.json` | `bun run mcp:config claude-code` (imprime el JSON para `claude mcp add-json`) | en uso diario ² |
| VS Code / GitHub Copilot | `.mcp.json` (formato portable `mcpServers`) | `bun run mcp:config vscode` | sin probar |
| Cursor / Grok Build | `.cursor/mcp.json` (`${workspaceFolder}`) | `mcp:config cursor --write` → `~/.cursor/mcp.json` | sin probar |
| OpenAI Codex | `.codex/config.toml` (solo proyectos de confianza) | `mcp:config codex --write` → `~/.codex/config.toml` | sin probar |
| opencode | `opencode.jsonc` (`mcp.servers`) | `bun run mcp:config opencode` | sin probar |
| DeepSeek Harness (`dsh`) | `.dsh/font-lab.patch.yml`: ejecuta `dsh web --patch .dsh/font-lab.patch.yml` | `mcp:config dsh --write` → `$DSH_HOME/cordis.patch.yml` | sin probar ¹ |
| Gemini CLI | `.gemini/settings.json` (también carga `AGENTS.md`) | `mcp:config gemini --write` → `~/.gemini/settings.json` | sin probar |
| Antigravity CLI | `.agents/mcp_config.json` | `mcp:config antigravity --write` → `~/.gemini/config/mcp_config.json` | sin probar |
| Devin (antes Windsurf) | `.devin/mcp_config.json` | `mcp:config devin --write` → `~/.config/devin/mcp_config.json` | sin probar |
| Cline | ninguna (Cline no tiene ámbito de proyecto) | `mcp:config cline --write` → `~/.cline/data/settings/cline_mcp_settings.json` | sin probar |
| Claude Desktop | ninguna | `mcp:config claude-desktop --write` | sin probar |
| Zed | ninguna | `bun run mcp:config zed` (pégalo bajo `context_servers`) | sin probar |

El servidor MCP en sí está comprobado por stdio (`initialize` → `tools/list` → `list_projects` → `use_project` → `get_project`). Las filas «sin probar» siguen la documentación actual de cada harness (diciembre de 2026), pero no se han ejecutado. Roo Code cerró en mayo de 2026, así que no aparece.

¹ DeepSeek Harness está en vista previa para desarrolladores (`@deepseek-ai/dsh` 0.3.0-rc). El overlay añade una fila de `@deepseek-ai/dsh-mcp-client`, según el README de ese paquete y la sintaxis de parche `insert` de `@deepseek-ai/dsh-mcp-manager`. dsh carga `AGENTS.md` (y `CLAUDE.md`) del espacio de trabajo por defecto. Con `deepseek-flash` también recibe las imágenes del specimen. Dos puntos están sin verificar: si un overlay puede hacer `insert` de una fila de cliente simple (el ejemplo documentado inserta una fila de servidor del manager) y si los `args` relativos se resuelven desde el directorio donde lanzas `dsh`. Si además importas servidores de Claude Code o Codex desde la interfaz de conectores de dsh, deja solo una copia: dos entradas con el mismo `serverName` no cargan.

² Claude Code usaba este servidor por `.mcp.json` antes de este cambio. La configuración de esta versión la lee `claude mcp get font-lab`, y el servidor pasó la sesión stdio de arriba, pero aún no se ha vuelto a ejecutar dentro de Claude Code. Las sesiones abiertas deben reconectar (y volver a aprobar el servidor del proyecto) para ver `list_projects` y `use_project`.

**Instrucciones para agentes.** [`AGENTS.md`](AGENTS.md) explica a cualquier agente cómo operar el lab: roles, proponer sin sobrescribir, el ciclo render → mirar → criticar, compuertas de QA, y dibujar solo como propuesta. Codex, opencode, Copilot, Cursor, Devin, Antigravity, Zed y dsh lo leen de forma nativa. `CLAUDE.md` lo importa para Claude Code, y `.gemini/settings.json` lo añade para Gemini.

| Variable (en la config del harness) | Uso |
|---|---|
| `FONTLAB_PROJECT` | proyecto activo al empezar (por defecto `demo`); `use_project` lo cambia para la sesión |
| `FONTLAB_MODE` | `propose` (los cambios son propuestas, por defecto) o `auto` (se aplican como revisiones si el servidor arranca con `FONTLAB_ALLOW_AUTO=1`; si no, quedan como propuestas y la respuesta lo dice) |
| `FONTLAB_AUTHOR` | autor que queda en el historial, p. ej. `agent:codex` |
| `FONTLAB_URL` | API del lab (por defecto `http://127.0.0.1:<PORT del .env, o 4317>`); solo loopback salvo `FONTLAB_ALLOW_REMOTE=1` |

**Modelos de DeepSeek en otros harnesses.** DeepSeek documenta cómo configurar Claude Code (con su endpoint compatible con Anthropic), Codex y opencode en sus [guías de integración](https://api-docs.deepseek.com/quick_start/agent_integrations/claude_code/). Pon esas variables solo para una invocación, nunca en el perfil de tu shell: un `ANTHROPIC_*` global anula el login de una suscripción de Claude.

## Proveedores del agente integrado

El panel Agentes (y `POST /api/agent/run {projectId, goal, role, mode}`) ejecuta el ciclo de roles en el servidor. Las claves se leen solo del `.env` del repo, nunca del entorno global, y el archivo se relee en cada tarea, así que no hace falta reiniciar después de añadir una clave. Si hay varias claves, gana la primera en el orden de la tabla, salvo que pongas `FONTLAB_PROVIDER`.

| Proveedor | `.env` | Modelo por defecto | Estado |
|---|---|---|---|
| Anthropic | `ANTHROPIC_API_KEY` | `claude-opus-5-5` | probado con mock |
| DeepSeek | `DEEPSEEK_API_KEY` | `deepseek-flash` (herramientas e imágenes) | probado con mock |
| OpenAI | `OPENAI_API_KEY` | `gpt-6.3-astra` | sin probar |
| OpenRouter | `OPENROUTER_API_KEY` | `~anthropic/claude-sonnet-latest` (`FONTLAB_MODEL` para otros) | sin probar |
| Groq | `GROQ_API_KEY` + `FONTLAB_MODEL` | ninguno | sin probar |
| Mistral | `MISTRAL_API_KEY` + `FONTLAB_MODEL` | ninguno | sin probar |
| Ollama (local) | `FONTLAB_PROVIDER=ollama` + `FONTLAB_MODEL` | ninguno | sin probar |
| Cualquier servidor compatible con OpenAI | `FONTLAB_BASE_URL` + `FONTLAB_MODEL` (+ `FONTLAB_API_KEY`) | ninguno | sin probar |

- Anthropic usa la Messages API con streaming, thinking adaptativo y fallback en el servidor. El resto de proveedores usa function calling de Chat Completions sobre el mismo registro de herramientas. Los renders vuelven al modelo como imágenes en un mensaje de usuario, porque los mensajes de herramienta solo admiten texto. El turno del asistente se reenvía con su `reasoning_content` (DeepSeek lo exige cuando hay herramientas) o `reasoning_details` (OpenRouter).
- Elige un modelo con tool calling y entrada de imagen, porque el agente juzga las letras por sus renders. `deepseek-v4-pro` solo acepta texto. Con un modelo de solo texto, pon `FONTLAB_VISION=0` y el agente trabaja a ciegas.
- "Probado con mock" significa que los tests recorren el ciclo completo contra una imitación local del API. Ningún proveedor se ha ejecutado todavía con una clave real.
- Sin proveedor todo lo demás funciona, y el panel lista estas opciones, incluida la vía MCP.

## Arquitectura

El diagrama Mermaid está en el [README en inglés](README.md#architecture).

| Ruta | Papel |
|---|---|
| `packages/engine` | TypeScript puro (navegador + Bun): geometría, trazos, parámetros, glifos, bibliotecas, kerning, checks, `FontIR` |
| `pipeline/` | Python (uv): fontTools (FontBuilder, cu2qu conjunto, varLib), skia-pathops, OTS, Font Bakery |
| `apps/server` | Bun + Hono: proyectos JSON, historial, propuestas, workers Python persistentes, preview, release, QA, SSE, agente integrado |
| `apps/web` | Dashboard React + Vite: Tester, Glifos, Glifo, Ritmo, Variaciones, Release |
| `apps/mcp` | Servidor MCP stdio sobre el mismo registro de herramientas (`apps/server/src/specs.ts`) |
| `projects/<id>/` | `project.json` (fuente de verdad), `history/<rev>.json`, `proposals.json`, `build/` (no versionado) |

## Bibliotecas de glifos

| Quebrada (`fractura`) | Cubierta (`elastic`) |
|---|---|
| ![Muestra de Quebrada](propuestas/quebrada-muestra.png) | ![Sistema de Cubierta](propuestas/cubierta/cubierta-sistema.png) |
| **Tablero deco (`deco`)** | **Terminales de Sigilo (`deco`)** |
| ![Tablero deco: Prisma, Esténcil, Órbita, Sigilo](propuestas/deco/deco-board.png) | ![Terminales de Sigilo](propuestas/sigilo-terminales.png) |

- **sans** (por defecto): sans paramétrica por esqueletos, `wght` 300–800. Es el proyecto `demo` (Lab Sans).
- **deco**: sistema display unicase geométrico: **Prisma** (con eje `STEN` hasta esténcil), **Órbita** y **Sigilo**.
- **elastic**: **Cubierta**, monolineal elástica con tejados y skyline por `calt`.
- **fractura**: **Quebrada**, fraktur display de pluma ancha a 40°, facetada, `ss01` «Relieve», español completo.
- **organic** (en desarrollo): **Espina**, display experimental espinosa. Ver [el brief](propuestas/brief-espina.md).

## Roles de agente

| Rol | Misión | Herramientas propias | Compuerta del diseñador |
|---|---|---|---|
| Director de arte (`art-director`) | Brief → ADN de la familia, juzgado en n o H O a e | `set_brief`, `propose_params`, `generate_variations`, `set_skin` | aprueba ADN y glifos de control |
| Explorador (`explorer`) | Variantes alrededor de la dirección actual | `generate_variations`, `propose_params`, `set_skin` | elige o cruza |
| Dibujante (`drafter`) | Correcciones ópticas por glifo, y dibujos cuando las perillas no dan la forma | `get_outline`, `set_glyph_edit`, `draw_glyph`, `add_glyph`, `complete_alphabet`, `run_checks` | correcciones finales, cada dibujo |
| Espaciador/Kerner (`spacer`) | Márgenes y kerning manual moderado | `set_glyph_edit`, `set_kerning`, `run_checks` | firma los pares |
| Ingeniero (`engineer`) | Metadatos, features OpenType, release | `set_meta`, `set_features`, `build_release` | — |
| Auditor QA (`qa`) | OTS + Font Bakery, reporta FAIL primero, no cambia el diseño | `run_checks`, `build_release`, `run_qa` | decide el release |

Las propuestas de forma, espaciado y kerning se rechazan hasta que el agente haya mirado un render. Todo queda en el historial con su autor y se puede restaurar.

## Criterios de QA

OTS PASS en todos los binarios y Font Bakery `universal` con 0 FAIL. Métricas verticales según Google Fonts. `fsType` coherente con la licencia. Sin hinting manual. WOFF2 variable con STAT y fallbacks estáticos. CSS con `font-display: swap` y un fallback local con métricas ajustadas. Kerning por clases. Cobertura Latin Core. El detalle completo está en el [README en inglés](README.md#release-qa-and-compatibility-criteria).

## Seguridad por defecto

El API no tiene autenticación y escucha en `127.0.0.1`. Las rutas que modifican exigen JSON y rechazan orígenes ajenos (`FONTLAB_CORS` para añadir más). Los `include` de OpenType se rechazan. Los agentes proponen por defecto, y el modo `auto` exige que el servidor arranque con `FONTLAB_ALLOW_AUTO=1`: sin eso, una herramienta llamada por MCP o HTTP deja una propuesta y lo dice, y el agente integrado también deja propuestas: el dashboard lo dice junto al botón. Las claves se leen solo del `.env` del repo y cada una va solo al host de su proveedor: `FONTLAB_BASE_URL` (solo desde `.env`) selecciona openai-compatible con `FONTLAB_API_KEY`, y una clave exige https fuera de loopback. `bun run share:prep` arranca el lab en solo lectura, para demos públicas por túnel (`cloudflared tunnel --url http://localhost:5317`).

Las entradas MCP ejecutan `bun --cwd=<repo> --no-env-file` con un `FONTLAB_URL` explícito, así que nunca se carga un `bunfig.toml` ni un `.env` del directorio desde el que arranca el agente, y el servidor rechaza un `FONTLAB_URL` que no sea loopback salvo `FONTLAB_ALLOW_REMOTE=1`. Regenera las entradas instaladas antes con `bun run mcp:config <harness> --write`.

## Solución de problemas

| Síntoma | Solución |
|---|---|
| `EADDRINUSE` en 4317 o 5317 | Otro proceso usa el puerto (`lsof -i :4317`). Pon `PORT=4400` en `.env`, vuelve a ejecutar `bun run mcp:config <harness> --write` (las entradas MCP fijan `FONTLAB_URL`; las versionadas dicen 4317) y arranca el dashboard con `LAB_API=http://localhost:4400 bun run web`. |
| Banner «Sin servidor en :4317» | El API está caído: el dashboard usa el motor local y guarda en el navegador. `bun run dev` y el banner desaparece solo. |
| `uv: command not found`, o falla la fuente real o el release | Instala [uv](https://docs.astral.sh/uv/) y ejecuta `bun run setup`. |
| `run_qa` tarda minutos | Font Bakery es lento. Corre en su propio worker, así que el tester sigue respondiendo. |
| Una herramienta MCP dice «server does not answer» | Arranca el lab (`bun run dev`) o apunta `FONTLAB_URL` al API. |
| El harness no muestra `font-lab` | Aprueba el servidor del proyecto, o usa `bun run mcp:config <harness> --write` y reinicia el harness. |
| El panel Agentes dice «Sin configurar» | No hay proveedor en `.env`. `GET /api/agent/status` dice qué falta. |

## Limitaciones conocidas

- Probado solo en macOS con Chromium y WebKit.
- Ningún proveedor del agente integrado se ha ejecutado con una clave real, solo con mocks. La vía MCP con Claude Code es la de uso diario; los demás harnesses están configurados según su documentación, pero sin probar.
- DeepSeek Harness está en vista previa, y su formato de configuración puede cambiar.
- Algunos glifos siguen flojos en los pesos más gruesos.
- Font Bakery da WARN (sin FAIL) en los proyectos incluidos.

## Documentación

[AGENTS.md](AGENTS.md) · [Diseño](docs/superpowers/specs/2026-12-20-font-lab-design.md) · [Informe de investigación](<reports/Laboratorio tipográfico agéntico.md>) · [Notas de investigación](<research_notes/Laboratorio tipográfico agéntico/>) · [Propuestas](propuestas/) · [Stack y fuentes de las configuraciones](.claude/stack.md)
