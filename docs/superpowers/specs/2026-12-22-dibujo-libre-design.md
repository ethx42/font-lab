# Dibujo libre: diseñar cualquier tipografía desde cero

Aprobado por el diseñador el 2026-12-22. Sustituye, para tipografías, la regla «se guardan perillas y semillas, nunca geometría»: **el diseñador dibuja y su dibujo se guarda en la fuente; la IA también puede dibujar, pero solo como propuesta.** Las piezas de Composición siguen sin guardar geometría.

## 1. Objetivo

Que en el mismo sistema quepan una familia editorial de nivel profesional y una fuente experimental que ni se lea. El sistema hace lo repetitivo (los demás pesos, el resto del alfabeto, los acentos, el espaciado, el archivo) y deja las decisiones al diseñador.

**No es objetivo:** competir con Glyphs en cada función; escribir otro estilo cerrado en código.

**Lo que lo haría fallar aunque funcione:** que dibujar obligue a renunciar a las perillas, que los pesos dejen de ser compatibles, o que un cambio de perilla borre un retoque sin avisar.

## 2. Enfoques

| | Qué es | Por qué sí o no |
|---|---|---|
| A | Más estilos en código | Siempre falta uno |
| B | Editor de contornos aparte de las perillas | Pierde pesos automáticos, variaciones y agentes |
| **C** | **Una sola letra con cuatro grados de control** | Elegido: se baja de grado cuando hace falta, letra por letra |

## 3. Los cuatro grados de una letra

1. **Perillas.** Como hoy.
2. **Retoque.** Mover puntos del contorno que dan las perillas. Se guarda como desplazamiento, vale en todos los pesos y sobrevive a los cambios de perilla.
3. **Trazo propio.** Un esqueleto dibujado con la pluma. Grosor, contraste, remates y serifas siguen saliendo de las perillas, así que los pesos salen solos.
4. **Contorno propio.** Libertad total. Hay un dibujo por peso maestro con los mismos puntos.

Se baja de grado con «Convertir en contorno», que parte de lo que se ve y genera el dibujo de todos los pesos a la vez, compatible desde el principio.

### Compatibilidad por construcción

En un contorno, cambiar la **estructura** (añadir o borrar un punto, un contorno, pasar recta a curva) se hace en todos los maestros en la misma operación. Mover puntos afecta solo al peso que se edita, o a todos si el destino es «Todos». No existe forma de dejar dos pesos incompatibles desde la interfaz.

### Cuándo se pierde un retoque

Un retoque se ancla a la estructura del contorno. Las perillas numéricas no la cambian. Las discretas (remate, serifa) sí: el retoque queda **en pausa**, no se borra, y el inspector y las comprobaciones lo dicen. Vuelve solo si vuelve la estructura.

## 4. Modelo

Todo cuelga de `GlyphEdit`, para heredar historial, propuestas, deshacer, comparación y cachés.

```ts
type GlyphEdit = {
  /* …lo de hoy… */
  /** grado 2 */
  retouch?: { sig: string; moves: [contour: number, point: number, dx: number, dy: number][] }
  /** grados 3 y 4 */
  drawing?: Drawing
}
type Drawing =
  | { kind: 'strokes'; strokes: DrawnStroke[]; ref: Frame }
  | { kind: 'outline'; masters: Record<string, OutlineLayer> }
type OutlineLayer = { d: string; lsb: number; rsb: number; slant?: number; spacing?: number }
```

- `d` es un camino SVG cerrado en unidades de fuente, con la y hacia arriba: compacto, legible para personas y el formato que mejor escribe un modelo.
- Las coordenadas son las que se ven. `slant` recuerda la inclinación con la que se dibujó; si la perilla cambia después, solo se inclina la diferencia. Por eso una cursiva real se dibuja tal cual.
- `Frame` son las medidas con las que se dibujó el esqueleto (alturas, ancho, peso): si cambia la altura de x, el esqueleto la sigue por zonas.
- Interpolación: `paramsAt` acompaña los parámetros con la mezcla de maestros; un contorno entre dos pesos es la misma mezcla lineal que hará la fuente variable.
- Un acento hereda el dibujo de su letra base y sus marcas salen de las perillas.

**Lienzo vacío.** `Project.blank?: { kept: string[] }`: solo existen las letras dibujadas o conservadas. Las demás se ven como guía tenue y no salen en la fuente.

**Glifos propios.** `Project.extra?: { name; unicode; category }[]` para alternativas, ligaduras y símbolos. El nombre activa su función OpenType (`a.ss01`, `f_i`, `a.sc`).

**Piel.** `Project.skin?: 'hueso' | …`: viste los trazos de cualquier esqueleto, dibujado o de perillas.

## 5. Completar el alfabeto

1. **Leer las letras dibujadas:** medir alturas, asta, contraste, anchura y cuadratura, y ajustar las perillas hasta que las letras del motor se parezcan a las dibujadas.
2. **Reutilizar partes** donde la forma lo permite (de la n salen m, h, u; de la o y la l salen b, d, p, q).
3. El resto sale de las perillas ajustadas. Todo llega como **propuesta** que se acepta por letra.
4. La IA puede dibujar lo que falte con las mismas herramientas (`get_outline`, `draw_glyph`), viendo el resultado, y siempre como propuesta.

## 6. Texto y experimento

`Brief.intent: 'texto' | 'titular' | 'experimental'`. En una experimental, las comprobaciones de lectura no aparecen; las del archivo, sí.

## 7. Serifas y remates de libro

La serifa egipcia no basta para una romana. Se añade `serif: 'bracket'` con su curva de unión (`serifBracket`) y punta (`serifTip`), por perillas y para todo el alfabeto. Los valores actuales no cambian.

## 8. Rendimiento

- Arrastrar un punto recompone solo ese glifo: presupuesto 8 ms por cuadro. El kerning automático no se recalcula durante el gesto.
- Las claves de caché de dibujos se calculan una vez por objeto, no en cada consulta.
- Ajustar perillas a las letras va en un worker.

## 9. Garantías

- Un proyecto sin dibujos se compila byte a byte igual que antes; se comprueba contra la rama anterior en la misma ejecución.
- Nada escribe en `projects/`. La IA nunca acepta sus propuestas.
- CI: mismos tres sistemas y mismas pruebas, repartidas en paralelo y sin la doble ejecución actual.

## 10. Prueba final

Dos fuentes hechas en un laboratorio de prueba con las mismas herramientas: una romana de libro con su cursiva y una experimental ilegible. OTS correcto y 0 FAIL en Font Bakery en ambas. La calidad la juzga el diseñador.
