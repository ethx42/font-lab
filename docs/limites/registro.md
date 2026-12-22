# Registro de límites

Una entrada por límite. Se corrige, no se borra: lo refutado se queda para no repetirlo. Predicción = probabilidad media de fallo que dio `predecir.ts` a las letras afectadas de cada fuente, o de la fuente entera si fallan casi todas.

## L1. Elige egipcia cuando la fuente es romana
- **Dónde:** EB Garamond, Bodoni Moda.
- **Causa:** «dato» por la regla del protocolo; en realidad, lectura. La perilla existe, llega, y la n y la H lo muestran. `fitKnobs` descarta la romana si alguna letra dibujada queda peor por área.
- **Predicción:** media de 0,31 y 0,25; fallaron 0,81 y 0,40. Mal.
- **Evidencia:** `ebgaramond-mejor.png`, `sonda-romana.png`.
- **Decisión:** pendiente del diseñador. Es una corrección, no una capacidad: no toca ninguna experimental.

## L2. Lo que sale de perillas pierde el tratamiento del trazo
- **Dónde:** New Rocker (quiebres y espolones), Monoton (cuatro hilos), Oi (masa y costados mordidos). En Garamond y Bodoni se ve algo parecido, mezclado con L1.
- **Causa:** perilla.
- **Predicción:** medias de 0,89, 0,93 y 0,99; fallaron 0,71, 1,00 y 0,96. Bien.
- **Evidencia:** con partes fallan 4 de 65; con perillas, 183 de 223.
- **Decisión:** candidata a capacidad, pendiente del diseñador.

## L3. La j deja un hueco a la izquierda
- **Dónde:** las seis.
- **Causa:** espaciado propio de la j en el motor; ninguna perilla lo mueve sola.
- **Predicción:** entre 0,27 y 0,60 en las formales. A medias.
- **Evidencia:** el avance de la j es un 56 % mayor que el original en Source Sans 3 y un 28 % en Garamond.
- **Decisión:** no como capacidad. Corregirlo en el motor cambiaría las fuentes guardadas; al completar, no.

## L4. `edge` no ve lo que ve el ojo
- **Dónde:** Garamond, Bodoni.
- **Causa:** medida.
- **Predicción:** ninguna.
- **Evidencia:** la sonda de L1 mejora mucho a la vista y baja `edge` un 6 % y un 5 %.
- **Decisión:** pendiente. Cambiar la medida va en un ciclo sin cambios de diseño.

## Refutado
- **«Los fallos se repiten entre tipografías formales y experimentales por la misma causa»** (fase 0). Las formales con serifas fallan por elegir mal; las experimentales, porque falta la capacidad.
- **«Un ajuste con poco error en n, o, H, O anuncia un buen alfabeto»** (fase 0). Garamond tenía un error de 6,4 y fallaron 39 letras.
- **«Falta alcance en las perillas»** (fase 0). Solo 1 de 187 fallos se arregla ensanchando los topes.
