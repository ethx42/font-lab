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
- **Decisión:** candidata a capacidad, pendiente del diseñador.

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

## Refutado
- **«Los fallos se repiten entre tipografías formales y experimentales por la misma causa»** (fase 0). No con la regla registrada: Garamond falla por elegir mal; las experimentales, porque falta la capacidad. Bodoni queda abierta.
- **«Un ajuste con poco error en n, o, H, O anuncia un buen alfabeto»** (fase 0). Garamond tenía un error de 6,4 y fallaron 39 letras.

## Medido, sin cerrar
- **Alcance en Oi.** Con grosor hasta 500 la diferencia baja a la mitad (78 a 39), pero ninguna letra queda bien. Hace falta alcance y algo más.
