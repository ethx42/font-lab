# Reservadas: cómo se cuenta

Fijado antes de abrirlas, con el motor en `1cf95a4`. Completa `protocolo-fase1.md`; no cambia ningún umbral.

- **Fuentes:** Jost, Zilla Slab, Plaster, Jersey 10 y Literata. Peso 400 si hay eje de peso; los demás ejes, en su valor por defecto. 48 letras cada una.
- **Versiones:** la de hoy (`cbfe2a7`, `fase0`), con L1 (`64cb97b`, `l1`) y con L1 y L2 (`1cf95a4`, `l2`). Las dos antiguas reproducen letra a letra los datos guardados de las 6 de trabajo.
- **Decide el par hoy contra L1 y L2.** L1 sola se mide, y sirve para saber de qué ciclo viene cada cambio.
- **20 % y 2 a 1:** sobre las 240 letras juntas. El exceso de más de 3 empeoradas, `edge` (+5 %) y la cuenta de letras más cerca de Lab Sans que de su familia, fuente por fuente.
- **Libertad:** Plaster y Jersey 10 bajan cada una al menos un 20 % de esas letras respecto a hoy.
- **Lector:** uno nuevo, sin contexto, una vez, con nombres neutros y orden al azar.
- **Las 10 del diseñador:** dos por fuente, al azar con semilla 20261222, entre las letras que cambian. Si una fuente tiene menos de dos, se reparten entre las demás. Sin escoger a mano.
- **Fallos:** si una fuente se rompe o cae a las perillas, ese es su resultado. Se puede corregir un guion, nunca el motor.
- **Archivos:** OTS y Font Bakery con dos pesos. Ya sin letras reservadas: OTS pasa en New Rocker, Monoton, Oi y las tres reglas. Font Bakery da un FAIL, `opentype/STAT/ital_axis`, en New Rocker, Oi y Peine: el lab las lee inclinadas y pide su redonda. Se cuenta como FAIL.
