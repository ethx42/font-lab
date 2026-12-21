# Espina: análisis estético de la referencia (ingeniería inversa)

Referencia: logotipo orgánico, plata sobre negro, compuesto en diagonal desde arriba a la izquierda hacia abajo a la derecha. Solo la primera letra (una E/F alta) se lee claramente; el resto se disuelve en un solo organismo. Captura del usuario del 2026-12-20 a las 23:18; pedir una copia si no está en `propuestas/ref-espina.png`.

## 1. Lo que la hace rica (y lo que le faltó al primer intento)
El primer intento eran letras rígidas de palo con púas rectas pegadas: geometría con decoración encima. La referencia funciona al revés: la letra **es** tejido vivo. Cada trazo es carne, tendón o cera derretida que crece, se estira y se ramifica. No hay ni un segmento recto ni un grosor constante.

## 2. Gramática del trazo (trazo primario)
- **Perfil de grosor no uniforme:**
  - nace con un nodo hinchado (1,4–1,8× el grosor base) en uniones y arranques;
  - se estrecha a media distancia (cintura ≈ 0,6×), con bordes **cóncavos**, como hueso o tendón;
  - termina en un **látigo**: un afinamiento larguísimo, de 5 a 15 veces el grosor, que llega a hilo (2–4 u en un em de 1000).
- **Curvatura continua (G2):** todo es spline. Las astas «rectas» de la E tienen una ligera curva y cintura. Los látigos dibujan S y terminan en **ganchos o garras** que se curvan hacia atrás (60–120° en el último 15 %).
- **Extensión fuera de la caja:** los látigos sobresalen un 30–60 % de la altura de mayúscula por arriba y por abajo, y lateralmente invaden a las vecinas. Las letras se montan entre sí a propósito.

## 3. Uniones: membranas, no ángulos
Donde una rama sale de un asta no hay vértice: hay una **membrana cóncava** tipo ala de murciélago o aleta, con un radio de entalle de 2 a 4 veces el grosor local. Las uniones parecen raíces, venas o neuronas (dendritas). Esto es lo que da la sensación orgánica; sin membranas, todo parece clavado.

## 4. Taxonomía del ornamento (3 escalas)
| Escala | Grosor relativo | Elementos |
|---|---|---|
| Primaria | 1 | El esqueleto de la letra: astas, brazos y panzas, carnosos y con cintura |
| Secundaria | 0,3–0,5 | Ramas curvas a 25–55° de la tangente del padre, que se alejan curvándose cada vez más; púas en pares simétricos en los brazos, como una corona de espinas; goteos |
| Terciaria | 0,02–0,05 | Hilos, látigos, telaraña y pelusa en las puntas |

Relación entre el trazo grueso y el hilo: **25:1 o más**. Sin la escala terciaria no hay riqueza.

- **Ramificación recursiva:** 3 niveles. En cada nivel, largo × 0,55–0,7 y grosor × 0,45–0,6. Algunas puntas se **bifurcan** en 2 o 3 púas finas.
- **Nidos:** dentro de contraformas y membranas hay marañas de hilos (decenas o cientos de curvas finísimas al azar, como telaraña o pelo enredado), con focos densos: arriba al centro, dentro de la panza abajo a la izquierda, y en las bulbas de abajo a la derecha.
- **Goteos y bulbas:** lágrimas que cuelgan con pedúnculo fino. Hay una bulba grande abajo a la derecha con un nido dentro, y estalactitas de pelo que caen de los horizontales.
- **Micro-sigilos:** pequeños glifos simétricos tipo runa flotan sobre la composición (arriba a la izquierda). Sirven como acentos u ornamentos sueltos.

## 5. Simetría y composición
- **Simetría local:** pares de púas, sigilos y las cruces de los brazos de la E.
- **Composición global:** asimétrica y diagonal, con mucho espacio negativo.
- **Lectura:** la primera letra se lee, las siguientes se funden. En la fuente, las palabras deben formar un organismo: cuando el `calt` elige variantes, los látigos de una letra deben **entrelazarse** con los de la vecina.

## 6. Acabado (render)
- **Volumen:** grafito o plata aerografiada, con brillo en el eje del trazo y bordes más oscuros, que lo hace ver tubular y cromado.
- **Estrías:** finísimas, siguen la dirección del trazo, como un grabado.
- **En contornos monocromos:** el volumen se traduce en **estrías caladas**. Son 2–4 cortes finos (≈4–8 u) dentro de los trazos gruosos, paralelos al eje y afinados en los extremos, con estética de grabado. Es la versión monocroma del brillo.
- **Versión opcional COLRv1:** un degradado plata radial/lineal por trazo. Lleva contornos monocromos de respaldo para navegadores sin COLRv1 y se distribuye como archivo aparte.

## 7. Reglas de ingeniería para el motor
1. **Constructor de pincel orgánico:** en vez de reutilizar el trazo de pluma, hacer uno propio:
   - una línea central en spline cúbica G2;
   - muestreo denso;
   - normales;
   - desplazamiento con un perfil w(t) (nodo, cintura, látigo);
   - reajuste a cúbicas suaves (tipo Schneider) o salida como spline densa.

   No debe producir autointersecciones en las puntas.
2. **Membranas** como contornos extra (triángulos curvos de lados cóncavos) que solapan el asta y la rama; `removeOverlaps` las funde.
3. **Ramificación L-system determinista** por glifo (semilla = nombre del glifo), con ángulo, decaimiento y curvatura medidos según el apartado 4, ganchos y horquillas en las puntas.
4. **Nidos:** paseo aleatorio suave dentro de una elipse de la contraforma; 20–60 hilos por nido, cada uno como trazo afinado y cerrado. Tope de unos 150 contornos por glifo.
5. **Estrías caladas** en los trazos de grosor mayor que X (parámetro `engrave`).
6. **Topología fija:** el número de ramas, hilos y estrías es fijo por glifo. Los parámetros solo escalan largo y grosor, nunca añaden ni quitan elementos. `GROW` va de una letra sobria (ramas mínimas) a una letra invadida.
7. **Avances y solapes:** el avance se basa en el esqueleto, y los látigos sobresalen libremente. El solape entre letras forma parte del diseño.
8. **Parámetros:**
   - `grow`, `taper` (largo del látigo), `swell` (nodo y cintura);
   - `branch` (niveles y densidad), `web` (densidad de nido), `drip`, `hook` (curvatura de puntas), `engrave`;
   - `chaos` (semilla).

## 8. Criterio de aceptación visual (lado a lado con la referencia, blanco sobre negro)
- [ ] Ningún tramo recto de más del 10 % de la altura de mayúscula. Las astas tienen cintura y curva.
- [ ] Relación entre grueso e hilo de 25:1 o más. Hay escala terciaria visible a 200 px.
- [ ] Cada letra tiene 3 niveles de rama, membranas en todas las uniones y puntas en gancho o bifurcadas.
- [ ] Hay nidos de filamentos en las contraformas, y goteos o bulbas.
- [ ] Una palabra en mayúsculas forma un organismo continuo, con látigos entrelazados.
- [ ] Un diseñador la reconocería «de la familia» de la referencia sin ser una copia.
- [ ] OTS sin errores y 0 FAIL en Font Bakery universal (WARN aceptables, documentados).
