# Relevo: seguir el dibujo libre desde la nube

Para quien continúe sin haber visto la conversación. Diseño aprobado: `../specs/2026-12-22-dibujo-libre-design.md`.

## Qué quiere el diseñador
Crear cualquier tipografía desde cero, de una familia de libro premiada a una experimental casi ilegible, con libertad, calidad máxima, buen rendimiento y sin regresiones. Trabajo autónomo de principio a fin: decide con el diseño y cuéntalo al final. Respuestas en español, simples y breves, con la respuesta primero.

## Reglas en vigor
- El diseñador dibuja y su dibujo se guarda en la fuente. La IA también puede dibujar, solo como propuesta que él acepta. Las piezas de Composición guardan perillas y semillas, nunca geometría.
- Los agentes no escriben en `projects/`, no aceptan ni rechazan propuestas, no cambian a modo `auto`. `projects/` y las imágenes de referencia no se commitean.
- Las fuentes y piezas guardadas salen idénticas: compáralo con `scripts/identity.ts`, código viejo y nuevo en la misma máquina.
- Commits, PR y comentarios sin ninguna atribución a una IA.
- El repositorio es público: nada personal ni claves en él. No cambies su visibilidad.
- Antes de fusionar: `bunx tsc -p tsconfig.json`, `bunx tsc -p apps/web`, `bun run test`, y Linux y Windows en verde. macOS se comprueba en cada fusión a `main` y no retiene los PR: que GitHub no dé máquina no es un fallo; una prueba roja sí, y se arregla antes de seguir.
- Código funcional y breve, pocos comentarios, sin dependencias nuevas sin motivo.

## Ramas, en orden de entrada
1. `dibujo-libre` (PR 23): editor, lienzo vacío, glifos propios, completar alfabeto, papelera. Incluye el CI en paralelo de `ci-paralelo` (PR 22).
2. `dibujo-serif`: Romana, Didona, cursiva real, «Crear cursiva» y exportación de la pareja. Terminada: 611 pruebas, pareja Romana con OTS y Font Bakery 0 FAIL. Falta su PR.
3. `dibujo-piel` (lleva dentro las dos anteriores): cinco pieles con selector. Falta ver pasar sus últimas pruebas, la regla de parejas con piel en QA, una exportación de piel sobre Romana, la identidad y una vuelta en el navegador.

## Después
- **Dos fuentes de prueba**, hechas dentro del sistema en un laboratorio desechable (`FONTLAB_PROJECTS_DIR` y `PORT` aparte): una familia de libro con cursiva y una experimental casi ilegible. OTS y Font Bakery en verde. La calidad la juzga el diseñador: enséñale láminas.
- **Prueba de la IA**: a partir de n, o, H, O dibujadas por él, proponer diez letras más. Él las juzga.
- **Límites conocidos**: en Romana la H negrita es ancha (1,15 a 1,21 veces la O); en la cursiva, mayúsculas y cifras son la romana inclinada; completar alfabeto no sirve aún con góticas; una fuente de una sola letra suspende `opentype/monospace`; Hueso tapa contraformas en negrita y Cortes deja astillas en cursivas.
