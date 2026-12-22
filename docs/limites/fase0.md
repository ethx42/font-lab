# Límites: mapa de la fase 0

Motor `cbfe2a7`. Protocolo en `protocolo.md`; predicciones fijadas en `b6b240e`, antes de abrir las letras ocultas. Veredictos letra a letra, de los dos lectores, en `veredictos-fase0.json`.

**La hipótesis se cumple a medias.**
- *Pocas causas:* sí. Los tres grupos de causa y mecanismo más frecuentes suman 124 de 187 fallos (66 %; el mínimo era 60 %).
- *Repetidas entre promesas:* no, con la regla registrada. Ningún grupo de causa y mecanismo junta 3 fuentes con una formal y una experimental. Los nombres de los mecanismos no estaban fijados en el protocolo: los puso el lector al juzgar, y otra forma de agrupar daría otro resultado.
- *Otra lectura, hecha después de ver los datos:* lo que sale de perillas falla y lo que hereda piezas dibujadas aguanta, en dos formales y dos experimentales (en Monoton no hubo ninguna letra con piezas). Hay que probarla con fuentes nuevas antes de creerla.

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
- **De dónde sale la letra pesa más que qué letra es.** De las hechas con partes de las dibujadas fallan 4 de 65; de las hechas con perillas, 183 de 223 (Garamond 2 de 11 y 37 de 37; Bodoni 2 de 17 y 17 de 31; New Rocker 0 de 14 y 34 de 34). Parte de esa diferencia es que las de partes son las fáciles.
- Por letra: la j falla en las 6; k s v w x y A K M N S U V W X Y, en 5; a b d f g h m p q t u z B G J P R Z, en 4; i l r C, en 3; c e D E F I L T, en 2; Q, en 1.

**Causa, por la regla del protocolo (187 fallos):** perilla 107, dato 52, estructura 27, rango 1. El ajuste no llega al grosor de Oi (astas de 477 y 525; el motor corta en 190). Aparte, con `tope.ts`, probé cada letra de Oi hasta 500 de grosor: la diferencia media baja de 78 a 39 y ninguna letra entra en 12. El alcance explica cerca de la mitad de la distancia, pero no arregla ninguna letra solo.

**Mecanismo:** falta el tratamiento del trazo (New Rocker, Monoton) 82, masa (Oi) 46, remate (Garamond, Bodoni) 29, grueso y fino (Garamond, Bodoni) 27, hueco de la j 3 en las formales.

**Predicciones:** 76 % de aciertos (decir siempre «falla» da 65 %), Brier 0,150 (constante, 0,228), AUC 0,89. Solo en las formales: 63 % contra 59 %. La causa se acertó en 34 de 187. El sistema ordena bien las letras, pero se confió en Garamond: predijo 8 fallos y hubo 39.

## Visto

- **En Garamond no falta nada: el sistema elige mal.** Eligió la egipcia, aunque tiene una romana. En una sonda temporal, ya revertida, lo obligué a usar la romana con las mismas cuatro letras. Un tercer lector, sin saber qué lámina era cuál, contó **18 fallos con la egipcia y 0 con la romana**.
- **En Bodoni no basta con elegir la romana:** el mismo lector contó 12 fallos con la egipcia y 13 con la romana, que sale con cabezas oblicuas y serifas gruesas.
- **En Oi, New Rocker y Monoton sí falta algo.** Las letras con un asta o un anillo dibujados conservan la regla; las demás son una sans lisa.
- La j deja un hueco a su izquierda en las seis. En Source Sans 3 es el único fallo. Las láminas no llevan kerning: el automático quita unas 40 unidades de las 139 que sobran en Source Sans 3, 15 de 63 en Garamond y 30 de 36 en Bodoni.

## La medida también falla

- En Garamond la sonda pasa de 18 fallos a 0 y `edge` apenas baja, de 16,0 a 15,0. **Un umbral del 20 % sobre `edge` no vería esa mejora.** En Bodoni baja de 13,3 a 12,7 sin que la vista note mejora.
- En formales, la señal de confusión y ritmo da falsas alarmas: 16 en Source Sans 3, donde falla una letra.
- En experimentales, «más cerca de Lab Sans que de su familia» marca 110 de los 128 fallos y ninguna letra que pase.

## Supuesto, sin probar

Que en las cinco fuentes con fallos abundantes haya un problema común: lo que sale de perillas no hereda el tratamiento de las letras dibujadas. Encaja con los datos, pero lo formulé después de verlos.

## Límites de este mapa

Un solo peso por fuente, sin cifras ni signos. Seis fuentes. Los dos lectores son modelos; falta el juicio del diseñador. El primer lector conocía el código y las señales de ajuste. La separación por esqueleto se hizo a ojo.

## Propuesta, a la espera del diseñador

**Capacidad: trazo prestado.** Leer el perfil del asta dibujada (bordes, extremos e hilos) y vestir con él los trazos que hoy salen lisos de las perillas. **No cumple el requisito con la regla registrada**; solo lo cumple con la lectura posterior (Bodoni, Oi, New Rocker y Monoton). Lo que la refutaría: que en las 6 de trabajo no bajen al menos un tercio los fallos de New Rocker y Monoton, o que no baje ninguno en Bodoni.

Descartadas como capacidad:
- **Elegir bien entre egipcia y romana** (L1): demostrado solo en Garamond, y ninguna experimental lo necesita. Conviene arreglarlo aparte y antes, para no atribuir su mejora a otra cosa.
- **Ensanchar los topes:** en Oi acerca a la mitad y no arregla ninguna letra.

**Umbrales nuevos, antes de abrir las reservas:**
- Los fallos que cuenta un lector ciego bajan al menos un 20 % en el conjunto de las reservadas, y ninguna fuente suma fallos.
- `edge` pasa a ser solo un freno: no empeora más de un 5 % en ninguna.
- Siguen igual las 7 de 10 comparaciones del diseñador, la identidad y las comprobaciones del archivo.
- Las reservadas no incluyen ninguna romana con curva. Si se arregla L1, hay que añadir una de los repuestos (Literata).

**Archivos compartidos con otras ramas:** L1 toca `complete/fit.ts`, que también cambia `dibujo-piel` (PR 26). El trazo prestado tocaría `complete/complete.ts`, que cambia `romana-h` (PR 27).

**El motivo de un rechazo.** Hoy `Proposal` guarda el estado y la fecha, sin motivo. Propongo que rechazar siga siendo un clic y que después aparezca, sin bloquear, una fila de motivos: «no es de esta familia», «se confunde», «proporción», «remate», «no lo pedí» y una nota opcional. Un segundo clic lo guarda en un campo opcional de la propuesta, que los agentes leerían en `list_proposals`. Si no lo toca, queda «sin motivo». No está implementado.
