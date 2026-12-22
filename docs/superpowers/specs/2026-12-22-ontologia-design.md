# Ontología del laboratorio: qué existe, cómo se llama y para qué sirve

Análisis del producto completo y las decisiones que salen de él. Continúa `propuestas/analisis-producto.md` (§4.13, §5 y §7, movimientos 3 y 5) y el paso «fuentes nuevas desde un brief» del orden aprobado.

## 1. Lo que existe

| Concepto | Qué es | Dónde vive |
|---|---|---|
| **Tipografía** | Una familia completa: ADN por maestro, ajustes por glifo, ritmo, release | proyecto |
| **Pieza** | Una composición única con sus letras, su trazado y su acabado | proyecto › composición |
| **Biblioteca** | El código que dibuja glifos a partir de perillas | motor y especies |
| **Punto de partida** | Una biblioteca con su espacio de diseño y sus perillas ya puestas | `starts.ts` |
| **Perilla** | Un parámetro que la biblioteca lee | ADN |
| **Variación** | Una tipografía o pieza parecida a la actual, aún sin elegir | Variaciones, Criadero |
| **Propuesta** | Un cambio que espera la decisión del diseñador | proyecto |

Una biblioteca no es un punto de partida. La sans da cinco y la deco tres; Líquida no da ninguno, porque sus perillas viven en una pieza.

## 2. Qué no tenía sentido

1. **No se podía elegir de qué parte una tipografía.** La interfaz pedía un nombre con una ventana del navegador y creaba siempre Lab Sans. Prisma, Órbita, Sigilo, Fractura y Espina solo existían por script, y el MCP no podía crear nada.
2. **Controles que no cambian nada.** Variaciones movía perillas que la biblioteca no lee, y el ADN mostraba filas «No aplica a esta biblioteca».
3. **Identidad en lugar de capacidad.** El código preguntaba «¿qué biblioteca es?» cuando quería saber «¿qué puede hacer?». Osario heredó por eso un texto sobre una pieza que no existía.
4. **Dos nombres para la misma acción.** Nueva tirada, otra tirada y camada; temperatura y variación; adoptar y aplicar.

## 3. Decisiones

- **Un solo registro de puntos de partida.** Cada entrada lleva id, nombre, uso, una frase y cómo se construye. La galería, `POST /api/projects` y el MCP leen esa lista; añadir un estilo es añadir una entrada.
- **La galería ordena por uso**, de leer a experimentar, y dibuja la palabra del diseñador en cada opción. No crea nada hasta que se elige. Con dos clics basta: nombre y propósito son opcionales.
- **Crear no es una propuesta.** No cambia nada existente, así que los agentes pueden hacerlo cuando el diseñador lo pide (`list_starts`, `create_project`). Aceptar, rechazar y el modo automático siguen sin estar en el MCP.
- **Un control que no actúa no se muestra.** Lo que la biblioteca no lee desaparece. Lo que depende de otra perilla sigue visible con su motivo, porque ahí la explicación sirve.
- **Las mismas palabras para lo mismo.** «Nueva tirada» pide otras variaciones, «Variación» dice cuánto se alejan y «Aplicar» se queda con una.

## 4. Lo que se deja fuera, y por qué

- **Líquida y Cubierta en la galería.** Líquida nace de una pieza con «Convertir en tipografía…». Cubierta no tiene una construcción propia en el código, solo un proyecto guardado.
- **Fundir Variaciones y Criadero en una pantalla.** Es la dirección aprobada, pero el Criadero aún no cría Espina, Osario ni Líquida; quitar la rejilla hoy les quitaría su única forma de explorar.
- **Mezclar bibliotecas** (hueso sobre egipcia, por ejemplo). Es el siguiente salto de versatilidad: Osario ya viste los esqueletos de la sans y podría vestir otros.
