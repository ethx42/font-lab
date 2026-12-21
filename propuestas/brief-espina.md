# Brief — fuente experimental «Espina» (en cola tras Quebrada)

Referencia del usuario (2026-12-20 21:24): logotipo orgánico estilo black metal sobre negro. Trazos espinosos que se ramifican como raíces o venas, astas que gotean y se afinan en puntas, simetría casi especular, relleno de telaraña o filamentos dentro de las formas y brillo metálico aerografiado. La legibilidad es casi nula. El usuario pide un «experimento bastante atrevido», de alta calidad y diseño de autor, sin replicar la referencia.

## Dirección propuesta
- **Biblioteca nueva `organic`** en `packages/engine/src/styles/organic/`. Mayúsculas display (unicase) con un esqueleto legible: la letra se reconoce a tamaño grande. Sobre ese esqueleto crecen apéndices paramétricos:
  - espinas: púas afiladas en los cambios de dirección y en los extremos;
  - goteos: lágrimas que cuelgan de los horizontales;
  - ramas: filamentos curvos que salen del asta;
  - pies en raíz.
- **Parámetros:**
  - `thorns`: densidad y largo de las espinas;
  - `drip`: largo de los goteos;
  - `branch`: ramificación;
  - `taper`: cuánto se afina el trazo;
  - `chaos`: asimetría con semilla determinista.

  La topología queda fija entre masters: las espinas se escalan y nunca aparecen ni desaparecen.
- **Ejes variables:** `wght` y un eje propio `GROW` (crecimiento: de letra sobria a letra invadida).
- **Capa de autor:**
  - `calt` rota 3 variantes de espinas por letra, para que las letras repetidas nunca sean idénticas;
  - `ss01` «Simetría» da formas especulares para logotipos;
  - `ss02` añade ligaduras ramificadas que enlazan letras vecinas;
  - `swsh` da remates largos al principio y al final de palabra.
- **Opcional atrevido:** una versión de color COLRv1 con degradado metálico que imite el aerógrafo. Los contornos monocromos sirven de respaldo para los navegadores sin COLRv1 (Safari). Antes de prometer nada, verificar el soporte con Context7 y la documentación de fontTools `colorLib`.
- **Español completo:** ¡¿«»€ ÁÉÍÓÚÜÑ. La tilde de la Ñ funciona como una rama espinosa y los acentos como espinas ancladas.

## Calidad y evidencia
- Mismo listón que las demás: OTS PASS, Font Bakery universal 0 FAIL, tsc y tests en verde.
- Láminas blanco sobre negro (como la referencia) en `propuestas/espina-*.png`.
- Video ligero del proceso (MP4 de 8 MB o menos) en `propuestas/espina-proceso.mp4`.
- Proyecto creado por API con id `espina` y cambios como propuestas aceptadas, para que el usuario lo vea en vivo en http://localhost:5317.
- El servidor corre con `bun --watch` (`bun run dev`). No detenerlo.
