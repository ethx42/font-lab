# Pieles: qué está comprobado y qué falta

## Comprobado en b12eb49
Los dos `tsc`, 753 pruebas sin fallos (incluye modo auto, `restore`, límites, papelera y copias), identidad con las fuentes anteriores, y dos familias con OTS y Font Bakery en 0 FAIL: Romana con Espinas (variable) y Didona con Hueso (estática), cada una con su cursiva. En el navegador: «Crear cursiva» hereda la piel y una pareja con Eco se exporta sin archivos variables.

## Falta
1. **Texto viejo en Release.** Al guardar una piel, la lista de proyectos del navegador no refresca `fixed`, y el aviso sobre la otra mitad puede ser falso hasta recargar. Los archivos los decide el servidor y salen bien. Mira `saveNow` y el manejador de `project:updated` en `apps/web/src/lib/persistence.ts`: hoy solo copian `rev`.
2. **Error sin explicar.** `TypeError: l is not a function`, dos veces en la versión de producción, al abrir el agente desde la paleta sin ningún agente disponible (503). No se reprodujo en desarrollo. Averigua la causa y si ya estaba en main.
3. **Sin ver en el navegador:** una pareja con una piel distinta en cada mitad, una pareja que vuelve a ser variable, y el botón «Poner».

## Combinaciones flojas (dibujan, pero mal)
Hueso borra el contraste y cierra contraformas en negrita. Cortes desmenuza las cursivas y deja astillas. Facetas es dura en la a y la g cursivas. Mejóralas si se puede sin cambiar las pieles sobre las demás fuentes; si no, que el selector lo avise.

## Trampas
- Si una mitad lleva piel estática, toda la familia sale con un archivo por peso. Es a propósito: mezclar suspende `ital_axis`.
- Lo que mide o compara letras usa `bare(p)`; si no, las viste en el proceso principal.
- Un 8 casi no tiene área neta: su tinta se comprueba por sentido de giro, nunca por área.
