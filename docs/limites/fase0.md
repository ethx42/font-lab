# Límites: mapa de la fase 0

Motor `cbfe2a7`. Protocolo en `protocolo.md`; predicciones fijadas en `b6b240e`, antes de abrir las letras ocultas. Veredictos letra a letra, de los dos lectores, en `veredictos-fase0.json`.

**La hipótesis no se sostiene tal como se registró.** Hay pocas causas, pero no son las mismas en las dos promesas: ningún fallo con la misma causa y el mismo mecanismo aparece en una formal y una experimental.

## Medido

| Fuente | Fallan (lector 1 / 2) de 48 | Predicho | Diferencia (`edge`) | Lo mejor que dan las perillas, letra a letra |
|---|---|---|---|---|
| Source Sans 3 | 1 / 1 | 1 | 10,2 | 5,3 |
| EB Garamond | 39 / 20 | 8 | 16,0 | 8,4 |
| Bodoni Moda | 19 / 17 | 6 | 13,3 | 7,3 |
| Oi | 46 / 46 | 48 | 77,8 | 75,7 |
| New Rocker | 34 / 34 | 48 | 26,1 | 23,9 |
| Monoton | 48 / 48 | 48 | 38,3 | 34,5 |

- Los lectores coinciden en el 93 % (kappa 0,85). Casi todo el desacuerdo es Garamond: 19 letras que el primero suspende por la serifa y el segundo deja en duda.
- **De dónde sale la letra pesa más que qué letra es.** De las hechas con partes de las dibujadas fallan 4 de 65; de las hechas con perillas, 183 de 223. Parte de esa diferencia es que las de partes son las fáciles.
- Por letra: la j falla en las 6; k s v w x y A K M N S U V W X Y, en 5; a b d f g h m p q t u z B G J P R Z, en 4; i l r C, en 3; c e D E F I L T, en 2; Q, en 1.

**Causa, por la regla del protocolo (187 fallos):** perilla 107, dato 52, estructura 27, rango 1. En Oi, ensanchar los topes baja la diferencia de 76 a 53, y aun así ninguna de las que fallan entra en 12.

**Mecanismo:** falta el tratamiento del trazo (New Rocker, Monoton) 82, masa (Oi) 46, remate (Garamond, Bodoni) 29, grueso y fino (Garamond, Bodoni) 27, hueco de la j 3 en las formales.

**Predicciones:** 76 % de aciertos (decir siempre «falla» da 65 %), Brier 0,150 (constante, 0,228), AUC 0,89. Solo en las formales: 63 % contra 59 %. La causa se acertó en 34 de 187. El sistema ordena bien las letras, pero se confió en Garamond: predijo 8 fallos y hubo 39.

## Visto

- **Garamond y Bodoni no fallan porque falte algo: el sistema elige mal.** Eligió la egipcia para las dos. Ajustadas a cada letra oculta, las perillas de la romana dan una Garamond reconocible, con su g de dos pisos. En una sonda temporal, ya revertida, obligué al sistema a usar la romana con las mismas cuatro letras: el texto pasa a parecer de la familia (`sonda-romana.png`).
- **En Oi, New Rocker y Monoton sí falta algo.** Las letras con un asta o un anillo dibujados conservan la regla; las demás son una sans lisa.
- La j deja un hueco a su izquierda en las seis. En Source Sans 3 es el único fallo.

## La medida también falla

- En la sonda la mejora salta a la vista y `edge` apenas baja: 16,0 a 15,0 y 13,3 a 12,7. Pesa igual un asta algo corrida que una serifa de otra fuente. **Un umbral del 20 % sobre `edge` mediría lo que no importa.**
- La elección entre egipcia y romana usa ese mismo tipo de error, y por eso se equivoca.
- En formales, la señal de confusión y ritmo da falsas alarmas: 16 en Source Sans 3, donde falla una letra.
- En experimentales, «más cerca de Lab Sans que de su familia» marca 110 de los 128 fallos y ninguna letra que pase.

## Supuesto, sin probar

Que en las cinco fuentes con fallos abundantes haya un problema común: lo que sale de perillas no hereda el tratamiento de las letras dibujadas. Encaja con los datos, pero lo formulé después de verlos.

## Límites de este mapa

Un solo peso por fuente, sin cifras ni signos. Seis fuentes. Los dos lectores son modelos; falta el juicio del diseñador. El primer lector conocía el código y las señales de ajuste. La separación por esqueleto se hizo a ojo.
