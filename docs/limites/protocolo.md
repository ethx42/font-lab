# Límites: protocolo

Fijado antes de abrir ninguna letra oculta. Motor medido: `cbfe2a7`. Fuentes, reparto y motivos: `fuentes.json`.

**Qué se compara.** El sistema recibe n, o, H, O de un solo peso y completa 48 letras (a-z, A-Z). Cifras y signos quedan fuera. Los contornos se escalan a 1000 unidades y se les quitan los solapes; nada más.

**Las reservadas** (Jost, Zilla Slab, Plaster, Jersey 10) no se extraen, completan ni miran hasta la fase 1. De Plaster y Jersey 10 se vieron n, o, H, O al elegir las candidatas.

**La medida** (`scripts/limites/medir.ts`, congelada). `edge`: distancia media entre los dos bordes visibles, en milésimas de em, en ambos sentidos, con la misma línea base y la tinta centrada. La diferencia de una fuente es la media de sus 48 letras. Calibrada con fuentes del laboratorio: las que el sistema recupera quedan en 11 o menos por letra; Fractura, que ya se sabía que falla, tiene una mediana de 22.

**Señal numérica de fallo**, según la promesa:
- Formal: el lector simulado ve un par de letras más parecido que en el original (más de 0,03, por encima de 0,8, a 16 px), o el avance o el gris cambian más de un 10 %.
- Experimental: con la misma caja, la letra está más cerca de Lab Sans de fábrica que de su propia familia.
- En ambas, `edge` mayor que 12 dice «lejos del original», que no es lo mismo que fallar.

**El fallo lo decide la vista**, antes de leer los números, con la letra en línea con n o H O:
- Formal: se puede tomar por otra letra, o rompe el ritmo (altura, peso, ancho, remate o serifa de otra fuente).
- Experimental: parece de otra familia o una sans corriente.
- Se anota pasa, duda o falla. Solo «falla» cuenta. Un segundo lector juzga las mismas láminas sin ver números ni predicciones, y se publica cuánto coinciden. El diseñador tiene la última palabra.

**Causas.** Rango, perilla, estructura y medida, como pide el reto, y una más que las señales ya anuncian: **dato**. La perilla existe y llega, pero n, o, H, O no dicen su valor (el sistema mismo la da por no leída). Para no decidirlo a ojo, se ajustan las perillas a la propia letra oculta:
1. Si dentro de los topes queda en 12 o menos, y el esqueleto es el mismo: **dato**.
2. Si solo lo logra con los topes ensanchados: **rango**.
3. Si no lo logra y el esqueleto es el mismo: **perilla**. Si es otro: **estructura**.
4. Si la vista y la señal numérica se contradicen: **medida**, además de la causa anterior.

**Qué refuta la hipótesis.** Que ningún fallo con la misma causa y el mismo mecanismo aparezca en 3 de las 6 fuentes, con una formal y una experimental; o que las tres causas más frecuentes (con su mecanismo) sumen menos del 60 % de los fallos.

**Predicciones.** Las hace `predecir.ts` leyendo solo las cuatro letras. No son un juicio del agente, porque conoce estas fuentes de memoria. Se puntúan con aciertos (corte en 0,5), Brier y AUC, junto a lo que acertaría decir siempre lo mismo.
