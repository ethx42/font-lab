# Registro de límites

Una entrada por límite. Se corrige, no se borra: lo refutado se queda para no repetirlo. Predicción = probabilidad media de fallo que dio `predecir.ts` a las letras afectadas de cada fuente, o de la fuente entera si fallan casi todas.

## L1. Elige egipcia cuando la fuente es romana
- **Dónde:** EB Garamond. En Bodoni Moda también elige egipcia, pero la romana no la mejora.
- **Causa:** «dato» por la regla del protocolo; en realidad, lectura. La perilla existe, llega, y la n y la H lo muestran. `fitKnobs` descarta la romana si alguna letra dibujada queda peor por área.
- **Predicción:** media de 0,31; falló 0,81. Mal.
- **Evidencia:** lector ciego, Garamond: 18 fallos con egipcia, 0 con romana. Bodoni: 12 y 13. Láminas `ebgaramond-mejor.png` y `sonda-romana.png`.
- **Ojo:** la regla que descarta la romana se puso a propósito en `4a82a79`.
- **Decisión:** corregido con el visto bueno del diseñador, como arreglo aparte y no como capacidad. El sistema lee si el pie dibujado se une al asta en curva (de 0,26 a 0,50 astas en las romanas medidas, 0,02 o menos en egipcias y didonas) y entonces elige romana. Si se une en seco, decide como antes.
- **Resultado:** de las 6 de trabajo solo cambia Garamond, y da la misma versión que el lector ciego dejó en 0 fallos (41 letras mejoran, 0 empeoran). Identidad igual. Falta comprobarlo en las reservadas, con Literata.

## L2. Lo que sale de perillas pierde el tratamiento del trazo
- **Dónde:** New Rocker (quiebres y espolones), Monoton (cuatro hilos), Oi (masa y costados mordidos). En Garamond y Bodoni se ve algo parecido, mezclado con L1.
- **Causa:** perilla.
- **Predicción:** medias de 0,89, 0,93 y 0,99; fallaron 0,71, 1,00 y 0,96. Bien.
- **Evidencia:** con partes fallan 4 de 65; con perillas, 183 de 223.
- **Decisión:** hecho en el ciclo 2 (`81f645c`, `complete/borrow.ts`). Lee entera el asta, la barra y el anillo dibujados y viste con ellos los esqueletos. Entra si hay varios hilos, si el asta hace algo que ninguna perilla dice o si la biblioteca no logra imitar la H ni la O. Con contraste muy alto y serifa en seco, los trazos que suben toman el hilo de la barra. Se apaga con `borrow: false`.
- **Resultado en las 6 de trabajo** (un lector ciego nuevo; `veredictos-ciclo2.json`):

| Fuente | Fallan L1 → L2 | Mejoran / empeoran | `edge` | Cerca de Lab Sans |
|---|---|---|---|---|
| New Rocker | 34 → 5 | 33 / 1 | 26,1 → 26,0 | 28 → 6 |
| Monoton | 48 → 1 | 48 / 0 | 38,3 → 16,5 | 40 → 4 |
| Oi | 46 → 14 | 36 / 10 | 77,8 → 55,7 | 42 → 7 |
| Bodoni Moda | 0 → 0 | 13 / 0 | 13,3 → 13,0 | 9 → 9 |

  Source Sans 3 y EB Garamond no cambian. Identidad igual; tipos y 621 tests pasan.
- **Umbral de Bodoni: no cumplido.** Pedía un fallo menos y este lector no contó ninguno en L1 (los anteriores contaron 19, 17 y 12), así que no podía bajar. Las dudas bajan de 24 a 12. No se repite con otro lector para buscar un pase: decide el diseñador.
- **Falla todavía:** New Rocker a y B J S; Monoton B; Oi a b c e h j m s u B G N S U, donde la masa cierra la letra. Diez de Oi empeoran: ganan familia y pierden lectura.
- **Juicio del diseñador sobre las reglas inventadas:** peine sí, hilo sí, cola no (a, f, e, r, Z). También decidió abrir las reservadas aunque Bodoni no cumpla su umbral.
- **Corrección tras ese juicio:** el remate toma el grueso que tiene el trazo donde lo corta; una curva que sale de un asta no asoma por el otro lado; una diagonal entre dos trazos conserva casi toda el asta; c, e, C y G terminan con el remate dibujado y no con el de las perillas. Es general, así que también mueve algo las otras fuentes con trazo prestado: la tabla de arriba es de antes. `edge` ahora: Oi 56,6, New Rocker 25,7; Monoton y Bodoni igual. Cerca de Lab Sans: Oi 9.
- **Segunda vuelta del diseñador:** cola sí; peine e hilo se mantienen. Motor congelado en `1cf95a4`.
- **Segundo lector ciego, con el motor congelado** (`veredictos-ciclo2b.json`; se repite porque el motor cambió). Fallan L1 → L2, mejoran / empeoran: New Rocker 34 → 6, 35 / 3; Monoton 48 → 1, 48 / 0; Oi 46 → 15, 36 / 8; Bodoni 5 → 2, 13 / 0. Este lector sí ve bajar Bodoni; el primero no contó ningún fallo en L1. En c, e y G de New Rocker, el remate nuevo empeora la letra. Pasan los 621 tests y los tipos.
- **Reservadas abiertas** el 2026-12-22 con el guion de `fb37b50` y el motor `1cf95a4`. Recuento según `protocolo-reservadas.md`. Ya no se toca el motor para mejorarlas.

| Reservada | Letras que cambian (L1 / L2) | `edge` hoy → L1 y L2 | Cerca de Lab Sans |
|---|---|---|---|
| Jost | 0 / 0 | 12,3 → 12,3 | 35 → 35 |
| Zilla Slab | 0 / 0 | 8,2 → 8,2 | 11 → 11 |
| Plaster | 0 / 13 | 35,4 → 36,8 | 29 → 30 |
| Jersey 10 | 0 / 28 | 19,1 → 19,4 | 15 → 10 |
| Literata | 47 / 0 | 12,7 → 14,9 | 12 → 5 |

- **No se cumplen, por medida:** la libertad en Plaster (pedía bajar un 20 % y sube una letra) y el freno de `edge` en Literata (+17 %, con tope de 5 %).
- **Plaster:** L2 no la reconoce como trazo que copiar. Entra por la regla de Bodoni (contraste muy alto y serifa en seco) y sus 13 cambios son hilos finos, no trazo prestado.
- **Literata:** todo su cambio viene de L1.
- **Archivos:** con dos pesos, OTS pasa y Font Bakery no da ningún FAIL en las cinco.
- **Lector ciego** (`veredictos-reservadas.json`), hoy contra L1 y L2; juntas, 51 mejoran y 21 empeoran de 240 (21 %):

| Reservada | Fallan | Dudas | Mejoran / empeoran |
|---|---|---|---|
| jost | 1 → 1 | 6 → 6 | 0 / 0 |
| literata | 4 → 0 | 18 → 4 | 37 / 0 |
| jersey10 | 28 → 28 | 7 → 7 | 14 / 10 |
| plaster | 38 → 40 | 9 → 7 | 0 / 11 |
| zillaslab | 4 → 4 | 6 → 6 | 0 / 0 |

- **Diseñador, a ciegas** (`diez-disenador.json`): prefiere la nueva en 8 de 10. Literata 5 de 5, Jersey 10 2 de 3, Plaster 1 de 2.

### Cierre de la fase 1
- **Se cumplen:** 20 % de letras que mejoran (21 %), 2 a 1 (51 contra 21), 7 de 10 del diseñador (8), la libertad en Jersey 10 y las tres reglas inventadas.
- **No se cumplen:** ninguna fuente con más de 3 empeoradas netas (Plaster, 11), la libertad en Plaster, el freno de `edge` en Literata y Font Bakery sin FAIL (`ital_axis` en New Rocker, Oi y Peine). El conjunto no pasa tal como se fijó.
- **Las tres piezas, por separado:** la romana (L1) mejora Literata 37 a 0. El trazo prestado funciona en las de trabajo y las reglas, y queda en 14 a 10 en Jersey 10, sin bajar los fallos. El hilo fino mejora Bodoni 13 a 0 y empeora Plaster 11 a 0.
- **Matiz de L1 y el trazo prestado:** en las manos con trazo prestado, c, e, C y G de las recetas sí cambian, porque toman el remate dibujado.
- **Decisión del diseñador (2026-12-22):** se quedan L1, aunque se salta el freno de `edge`, y el trazo prestado. El hilo fino queda apagado (`hair`, opción del motor, `false` por defecto) hasta que no confunda una plantilla con una didona; para volver a encenderlo hace falta probarlo en una fuente nueva, porque las reservadas ya están vistas. Con él apagado, Bodoni sale como en L1 y Plaster como hoy: se pierden las 13 mejoras de una y los 11 daños de la otra.

## L3. La j deja un hueco a la izquierda
- **Dónde:** las seis.
- **Causa:** el margen se cuenta desde la punta del gancho, no desde el asta (`drawDotlessJ`).
- **Predicción:** entre 0,34 y 0,60 en las formales. A medias.
- **Evidencia:** el avance de la j es un 56 % mayor que el original en Source Sans 3 y un 28 % en Garamond. El kerning automático lo cierra en parte; en Bodoni, casi del todo. A principio de palabra no actúa.
- **Decisión:** no como capacidad. Corregirlo en el motor cambiaría las fuentes guardadas; al completar, no.

## L4. `edge` no ve lo que ve el ojo
- **Dónde:** Garamond.
- **Causa:** medida.
- **Predicción:** ninguna.
- **Evidencia:** la sonda de L1 quita los 18 fallos de Garamond y `edge` solo baja un 6 %.
- **Decisión:** pendiente. Cambiar la medida va en un ciclo sin cambios de diseño.

## L5. El punto de la i y la j no hereda el trazo
- **Dónde:** New Rocker, Monoton y Oi: sale el punto liso de las perillas.
- **Causa:** dato. Ninguna de las cuatro letras tiene punto.
- **Decisión:** pendiente.

## Refutado
- **«Los fallos se repiten entre tipografías formales y experimentales por la misma causa»** (fase 0). No con la regla registrada: Garamond falla por elegir mal; las experimentales, porque falta la capacidad. Bodoni queda abierta.
- **«Un ajuste con poco error en n, o, H, O anuncia un buen alfabeto»** (fase 0). Garamond tenía un error de 6,4 y fallaron 39 letras.

## Medido, sin cerrar
- **Alcance en Oi.** Con grosor hasta 500 la diferencia baja a la mitad (78 a 39), pero ninguna letra queda bien. Hace falta alcance y algo más.
